'use strict';
const fs = require('node:fs');
const {openQueue,claim,finish} = require('./preparation.cjs');
const {sourceReview} = require('./source.cjs');
const [dbPath,edition,reviewFile] = process.argv.slice(2);
const db = openQueue(dbPath);
const task = claim(db,edition,Date.now(),Number(process.env.CUAI_RESEARCH_LEASE_MS || 60000));
if (!task) { db.close(); process.exit(0); }

async function complete() {
  try {
    const notes = reviewFile && fs.existsSync(reviewFile) ? JSON.parse(fs.readFileSync(reviewFile,'utf8')) : [];
    const lead = task.lead;
    const review = notes.find(row => row.id === lead.candidateId && row.eventKey === lead.eventKey &&
      row.frozenSource === lead.sourceUrl && row.inventoryDate === lead.sourcePublishedAt) || await sourceReview(lead);
    if (!finish(db,task,review,Date.now())) throw Error('research lease expired or was superseded');
    if (process.send) process.send({completed:lead.candidateId});
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    db.close();
    if (process.connected) process.disconnect();
  }
}
if (process.send) {
  process.once('message', complete);
  process.send({claimed:task.lead.candidateId,lease:task.lease,event:task.event});
} else complete();
