'use strict';
const { DatabaseSync } = require('node:sqlite');
const { randomUUID } = require('node:crypto');
const normalize = text => String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

function openQueue(path) {
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA busy_timeout=8000;
    CREATE TABLE IF NOT EXISTS day (edition TEXT PRIMARY KEY, updated TEXT NOT NULL, revision TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS research (
      edition TEXT NOT NULL, event TEXT NOT NULL, candidate TEXT NOT NULL, identity TEXT NOT NULL,
      priority INTEGER NOT NULL, eligible INTEGER NOT NULL DEFAULT 1, lease TEXT, until_ms INTEGER,
      receipt TEXT, attempts INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (edition, event), UNIQUE (edition, candidate)
    );`);
  return db;
}

function transaction(db, operation) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const value = operation();
    db.exec('COMMIT');
    return value;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

// Input comes from the publisher's dated scorer. Research starts as soon as the
// inventory exists, including when the first preparation write is in review.
function reconcile(db, state, coverage, edition, revision) {
  const current = state.current;
  const seenAt = Date.parse(current.updatedAt);
  if (current.date !== edition || !Number.isFinite(seenAt) || !/^[0-9a-f]{40}$/.test(revision)) {
    throw Error('invalid snapshot identity');
  }
  const inventory = current.discoveryCoverage;
  const slots = current.regularPublicationSlots;
  if (current.status === 'in-progress' && (!inventory?.completeCoverage || inventory.date !== edition ||
      !Array.isArray(inventory.candidateInventory) || inventory.candidateCount !== inventory.candidateInventory.length)) {
    throw Error('incomplete scorer inventory');
  }
  const assignedIds = new Set(slots.map(slot => slot.evidence?.articleSelection?.candidateId));
  const used = [...coverage, ...slots.map(slot => slot.evidence?.articleSelection || {})];
  const events = new Set(used.map(row => normalize(row.eventKey)));
  const sources = new Set(used.map(row => row.sourceUrl));
  return transaction(db, () => {
    const earlier = db.prepare('SELECT * FROM day WHERE edition=?').get(edition);
    const stamp = new Date(seenAt).toISOString();
    if (earlier && earlier.updated > stamp) return 'older-delivery';
    // Publication state can be unchanged across unrelated canonical commits. The caller supplies a fresh canonical snapshot.
    db.prepare('INSERT OR REPLACE INTO day VALUES (?,?,?)').run(edition,stamp,revision);
    db.prepare('UPDATE research SET eligible=0 WHERE edition=?').run(edition);
    if (current.status === 'in-progress') {
      for (const [position, evaluation] of current.candidateEvaluations.entries()) {
        if (!['selected','qualified-pending-editorial-review','backup-qualified'].includes(evaluation.status) ||
            assignedIds.has(evaluation.candidateId)) continue;
        const lead = inventory.candidateInventory.find(row => row.candidateId === evaluation.candidateId);
        if (!lead || lead.sourceUrl !== evaluation.sourceUrl || lead.sourcePublishedAt !== evaluation.sourcePublishedAt) throw Error('changed scorer identity');
        const event = normalize(lead.eventKey);
        if (!event || events.has(event) || sources.has(lead.sourceUrl)) continue;
        const identity = JSON.stringify({candidateId:lead.candidateId,eventKey:lead.eventKey,sourceUrl:lead.sourceUrl,sourcePublishedAt:lead.sourcePublishedAt});
        const row = db.prepare('SELECT identity FROM research WHERE edition=? AND event=?').get(edition,event);
        if (row && row.identity !== identity) throw Error('source or event identity changed');
        db.prepare(`INSERT INTO research(edition,event,candidate,identity,priority) VALUES(?,?,?,?,?)
          ON CONFLICT(edition,event) DO UPDATE SET eligible=1,priority=excluded.priority`).run(edition,event,lead.candidateId,identity,position);
        events.add(event);
        sources.add(lead.sourceUrl);
      }
    }
    db.prepare('UPDATE research SET lease=NULL,until_ms=NULL WHERE edition=? AND eligible=0').run(edition);
    return 'reconciled';
  });
}

function claim(db, edition, now, leaseMs) {
  if (!Number.isFinite(now) || !Number.isSafeInteger(leaseMs) || leaseMs <= 0) throw Error('invalid lease');
  return transaction(db, () => {
    const row = db.prepare(`SELECT * FROM research WHERE edition=? AND eligible=1 AND receipt IS NULL
      AND (lease IS NULL OR until_ms<=?) ORDER BY priority LIMIT 1`).get(edition,now);
    if (!row) return;
    const lease = randomUUID();
    db.prepare('UPDATE research SET lease=?,until_ms=?,attempts=attempts+1 WHERE edition=? AND event=?').run(lease,now+leaseMs,edition,row.event);
    return {edition,event:row.event,lease,lead:JSON.parse(row.identity)};
  });
}

function finish(db, task, review, now) {
  const lead = task.lead;
  if (review.id !== lead.candidateId || review.eventKey !== lead.eventKey || review.inventoryDate !== lead.sourcePublishedAt || review.frozenSource !== lead.sourceUrl ||
      !review.sources.includes(lead.sourceUrl) || !review.summary?.trim() ||
      !['hold','prepare','needs-editorial-review','needs-source-read'].includes(review.decision)) throw Error('unverified source review');
  if (review.decision === 'prepare' && (review.sourceDate !== lead.sourcePublishedAt || !review.title || !review.audience || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(review.slug))) throw Error('incomplete preparation or date mismatch');
  const receipt = {edition:task.edition,event:task.event,lead,decision:review.decision,review,liveCredit:0};
  const result = db.prepare(`UPDATE research SET receipt=?,lease=NULL,until_ms=NULL WHERE edition=? AND event=?
    AND lease=? AND eligible=1 AND until_ms>? AND receipt IS NULL`).run(JSON.stringify(receipt),task.edition,task.event,task.lease,now);
  return result.changes === 1;
}

module.exports = {openQueue,reconcile,claim,finish};
