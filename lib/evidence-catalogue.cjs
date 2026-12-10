'use strict';

// Read-only adapters. No fetching, publication, enrichment, model calls or writes.
const { createHash } = require('node:crypto');
const ORIGIN = 'https://creditunionainews.com';
const INPUT_PATHS = Object.freeze({
  coverage: 'automation/coverage-ledger.json',
  moneyFeed: 'money/latest/feed.json',
  vendorRegistry: 'automation/vendor-registry.json',
});
const EVIDENCE_LEVELS = new Set(['primary', 'corroborated', 'reported', 'vendor-claim']);
const MONEY_EXCLUSION = /\b(?:student[\s-]*loans?|education[\s-]*(?:debt|loans?)|parent\s+(?:plus|loans?)|federal\s+student\s+aid|fafsa|pslf)\b/i;

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(k => [k, canonical(value[k])]));
  return value;
}
function digest(value) { return createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex'); }
function freeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const item of Object.values(value)) freeze(item);
    Object.freeze(value);
  }
  return value;
}
function text(value, max = 500) { return typeof value === 'string' && value.trim() && value.trim().length <= max ? value.trim() : null; }
function tags(value) { return [...new Set((Array.isArray(value) ? value : []).map(x => text(x, 120)).filter(Boolean))].sort(); }
function safeUrl(value, article = false) {
  if (!text(value, 4096) || /[\u0000-\u0020\\]/.test(value)) return null;
  try {
    const url = article ? new URL(value, ORIGIN) : new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || !url.hostname) return null;
    if (article && (url.origin !== ORIGIN || value.startsWith('//') || /(?:^|\/)\.\.(?:\/|$)|%2e|%2f|%5c/i.test(value))) return null;
    return article ? url.origin + url.pathname : value;
  } catch { return null; }
}
function dateValue(value, basis) {
  const recorded = text(value, 100);
  if (!recorded) return { recorded: null, normalized: null, basis, status: 'missing' };
  const day = /^\d{4}-\d{2}-\d{2}$/.test(recorded);
  const instant = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(recorded);
  const parsed = day ? new Date(recorded + 'T00:00:00Z') : new Date(recorded);
  const validCalendarDay = Number.isFinite(new Date(recorded.slice(0, 10) + 'T00:00:00Z').getTime()) && new Date(recorded.slice(0, 10) + 'T00:00:00Z').toISOString().slice(0, 10) === recorded.slice(0, 10);
  if ((!day && !instant) || !Number.isFinite(parsed.getTime()) || !validCalendarDay) return { recorded, normalized: null, basis, status: 'invalid-or-ambiguous' };
  return { recorded, normalized: day ? recorded : parsed.toISOString(), basis, status: 'recorded-not-reverified' };
}
function age(date, observedAt) {
  if (!date.normalized) return null;
  return Math.floor((Date.parse(observedAt) - Date.parse(date.normalized)) / 86400000);
}

/**
 * Build a deterministic internal reference asset from owned structured records.
 * observedAt must be explicit: observing an input does not reverify its sources.
 * Missing/invalid individual inputs degrade independently; configuration fails closed.
 */
function buildCatalogue({ coverage, moneyFeed, moneyHistory = [], vendorRegistry, sourceRevision, observedAt } = {}) {
  if (!/^[a-f0-9]{40}$/i.test(sourceRevision || '')) throw new TypeError('sourceRevision must be an exact 40-character Git commit SHA');
  const observed = dateValue(observedAt, 'catalogue-observation');
  if (!observed.normalized || !observed.normalized.includes('T')) throw new TypeError('observedAt must be an explicit ISO timestamp with timezone');
  const observedIso = observed.normalized;
  const inputs = {};
  const candidates = [];
  const issues = [];
  const quarantined = [];
  const moneyExcludedIds = new Set();
  const historyCoverage = { mode: 'snapshot-only', suppliedSnapshots: Array.isArray(moneyHistory) ? moneyHistory.length : null, acceptedSnapshots: 0, completeArchive: false };
  const issue = (input, id, code, field) => issues.push({ input, recordId: id || null, code, field: field || null });
  const quarantine = (input, id, code) => { quarantined.push({ input, recordId: id || null, reason: code }); issue(input, id, code); };
  function rows(name, input, key, repositoryPath = INPUT_PATHS[name]) {
    if (input == null) { inputs[name] = { path: repositoryPath, status: 'unavailable', sha256: null, recordCount: null }; return []; }
    const version = key === 'items' ? input.schema_version : input.version;
    if (!input || typeof input !== 'object' || !Array.isArray(input[key]) || (version !== undefined && version !== 1)) {
      inputs[name] = { path: repositoryPath, status: 'invalid', sha256: digest(input), recordCount: null };
      issue(name, null, 'invalid-input-schema', key); return [];
    }
    inputs[name] = { path: repositoryPath, status: 'available', sha256: digest(input), recordCount: input[key].length };
    return input[key];
  }
  function provenance(input, row, id) {
    // Shared repository/revision/path/input hash live once in the manifest.
    return { input, recordId: id, recordSha256: digest(row) };
  }
  function sources(input, id, rawSources) {
    const byUrl = new Map();
    for (const raw of rawSources) {
      const source = typeof raw === 'string' ? { url: raw } : raw;
      if (!source || typeof source !== 'object') { issue(input, id, 'invalid-source-reference'); continue; }
      const url = safeUrl(source.url);
      if (!url) { issue(input, id, 'invalid-source-url', 'sources'); continue; }
      const sourceDate = dateValue(source.date, source.dateBasis || 'source-date-as-recorded');
      if (sourceDate.status === 'invalid-or-ambiguous') issue(input, id, 'invalid-or-ambiguous-date', 'source-date');
      const reference = { url, date: sourceDate, evidenceLevel: EVIDENCE_LEVELS.has(source.evidenceLevel) ? source.evidenceLevel : 'unknown' };
      const prior = byUrl.get(url);
      if (!prior) byUrl.set(url, reference);
      else if (prior.date.recorded && reference.date.recorded && prior.date.recorded !== reference.date.recorded) {
        prior.date = { recorded: null, normalized: null, basis: 'conflicting-recorded-dates', status: 'conflict' };
        issue(input, id, 'conflicting-source-dates', 'source-date');
      } else if (!prior.date.recorded && reference.date.recorded && prior.date.status !== 'conflict') prior.date = reference.date;
      if (prior && prior.evidenceLevel !== reference.evidenceLevel && reference.evidenceLevel !== 'unknown') {
        prior.evidenceLevel = prior.evidenceLevel === 'unknown' ? reference.evidenceLevel : 'mixed-recorded-evidence';
      }
    }
    return [...byUrl.values()].sort((a, b) => a.url.localeCompare(b.url));
  }
  function coverageRow(input, row, money = false) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) return quarantine(input, null, 'invalid-record');
    const id = text(row.id, 200), title = text(row.title), articleUrl = safeUrl(row.url || row.path, true);
    if (!id || !/^[a-z0-9][a-z0-9._-]*$/i.test(id) || !title || !articleUrl) return quarantine(input, id, 'invalid-identity-title-or-article-url');
    // This catches explicit prohibited terms, not every semantic paraphrase.
    // The existing Money publisher remains responsible for its full editorial gate.
    if (money && MONEY_EXCLUSION.test([row.id, row.title, row.summary, row.primary_topic, row.topic].filter(x => typeof x === 'string').join(' '))) {
      moneyExcludedIds.add(id);
      return quarantine(input, id, 'money-editorial-exclusion');
    }
    const refs = money
      ? [...(Array.isArray(row.source_records) ? row.source_records : []), ...(Array.isArray(row.sources) ? row.sources : [])]
      : row.sourceUrl ? [{ url: row.sourceUrl, date: row.sourcePublishedAt, dateBasis: 'source-publication-date-as-recorded' }] : [];
    const sourceReferences = sources(input, id, refs);
    const publicationDate = dateValue(money ? row.edition_date : row.publishedAt, money ? 'edition-date-as-recorded' : 'publication-date-as-recorded');
    const sourceDate = dateValue(money ? row.source_date : row.sourcePublishedAt, money ? 'source-date-as-recorded' : 'source-publication-date-as-recorded');
    for (const [field, d] of [['publication-date', publicationDate], ['source-date', sourceDate]]) if (d.status === 'invalid-or-ambiguous') issue(input, id, 'invalid-or-ambiguous-date', field);
    const eventKey = text(row.eventKey || row.event_key, 1000);
    const claimLimitPresent = !!text(row.sourceLimit, 10000);
    const missing = [];
    if (!sourceReferences.length) missing.push('source-url');
    if (!sourceDate.normalized) missing.push('source-date');
    if (!eventKey) missing.push('event-key');
    if (!money && !claimLimitPresent) missing.push('claim-limit');
    const p = provenance(input, row, id);
    candidates.push({
      id: `${money ? 'cuai-money' : 'cuai-news'}:${id}`, publication: money ? 'cuai-money' : 'cuai-news', kind: 'recorded-coverage-reference',
      recordId: id, title, articleUrl, eventKey, section: text(money ? row.primary_topic || row.topic : row.section, 100),
      functions: tags(row.functions), technologies: tags(row.technologies), publicationDate, sourceDate, sourceReferences,
      claimLimit: { present: claimLimitPresent, reference: claimLimitPresent ? { input, recordId: id, field: 'sourceLimit' } : null },
      completeness: { missing, completeRecordedSourceProvenance: sourceReferences.length > 0 && !!sourceDate.normalized && !!eventKey && (money || claimLimitPresent) },
      freshness: { sourceReverifiedThisRun: false, daysSinceRecordedSourceDate: age(sourceDate, observedIso), sourceCurrency: 'not-assessed' },
      rights: { status: 'unknown', commercialReuse: 'unassessed' },
      policy: { moneyEditorialReview: money ? 'inherited-publisher-policy; explicit-term-screen-only' : 'not-applicable' },
      provenance: p,
    });
  }
  for (const row of rows('coverage', coverage, 'articles')) coverageRow('coverage', row);
  for (const row of rows('moneyFeed', moneyFeed, 'items')) coverageRow('moneyFeed', row, true);
  // A dated feed is an independent repository input, never relabeled as latest.
  // Dated paths determine snapshot precedence, not a story's publication/source date.
  if (!Array.isArray(moneyHistory)) issue('moneyHistory', null, 'invalid-history-input');
  else {
    const byPath = new Map();
    for (const snapshot of moneyHistory) {
      const repositoryPath = snapshot && typeof snapshot === 'object' ? snapshot.repositoryPath : null;
      const match = typeof repositoryPath === 'string' && /^money\/(\d{4}-\d{2}-\d{2})\/feed\.json$/.exec(repositoryPath);
      if (!match || !dateValue(match[1], 'snapshot-path-date').normalized) {
        quarantine('moneyHistory', null, 'invalid-history-path'); continue;
      }
      if (!byPath.has(repositoryPath)) byPath.set(repositoryPath, []);
      byPath.get(repositoryPath).push(snapshot);
    }
    for (const [repositoryPath, snapshots] of [...byPath.entries()].sort(([a], [b]) => a.localeCompare(b))) {
      const snapshotDate = repositoryPath.slice(6, 16), input = 'moneyHistory:' + snapshotDate;
      if (snapshots.length > 1) {
        inputs[input] = { path: repositoryPath, status: 'invalid', sha256: null, recordCount: null, snapshotDate, conflictingInputHashes: snapshots.map(x => digest(x.feed ?? null)).sort() };
        quarantine(input, null, 'duplicate-history-path'); continue;
      }
      const feed = snapshots[0].feed;
      if (feed && feed.edition_date !== undefined && feed.edition_date !== snapshotDate) {
        inputs[input] = { path: repositoryPath, status: 'invalid', sha256: digest(feed), recordCount: null, snapshotDate };
        quarantine(input, null, 'history-edition-date-mismatch'); continue;
      }
      const items = rows(input, feed, 'items', repositoryPath);
      inputs[input].snapshotDate = snapshotDate;
      if (inputs[input].status === 'available') {
        historyCoverage.acceptedSnapshots++;
        for (const row of items) coverageRow(input, row, true);
      }
    }
  }
  if (historyCoverage.acceptedSnapshots) historyCoverage.mode = 'supplied-dated-snapshots';
  for (const row of rows('vendorRegistry', vendorRegistry, 'vendors')) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) { quarantine('vendorRegistry', null, 'invalid-record'); continue; }
    const id = text(row.id, 200), title = text(row.name);
    if (!id || !/^[a-z0-9][a-z0-9._-]*$/i.test(id) || !title || !Array.isArray(row.signals)) { quarantine('vendorRegistry', id, 'invalid-vendor-identity-or-signals'); continue; }
    const sourceReferences = sources('vendorRegistry', id, row.signals.map(s => s && ({ url: s.sourceUrl, date: s.date, dateBasis: 'signal-date-as-recorded', evidenceLevel: s.evidenceLevel })));
    const lastReviewed = dateValue(row.lastReviewed, 'source-review-date-as-recorded');
    if (lastReviewed.status === 'invalid-or-ambiguous') issue('vendorRegistry', id, 'invalid-or-ambiguous-date', 'lastReviewed');
    const promotionStatus = text(row.promotionStatus, 150) || 'not-assessed';
    candidates.push({
      id: `cuai-intelligence:vendor:${id}`, publication: 'cuai-intelligence', kind: 'vendor-reference', recordId: id, title,
      articleUrl: null, eventKey: null, category: text(row.category, 150), functions: tags(row.functions), technologies: tags(row.technologies),
      sourceReferences, lastReviewed, promotionStatus, heldFromPromotion: promotionStatus.startsWith('withheld'),
      freshness: { sourceReverifiedThisRun: false, daysSinceRecordedReview: age(lastReviewed, observedIso), sourceCurrency: 'not-assessed' },
      rights: { status: 'unknown', commercialReuse: 'unassessed' }, provenance: provenance('vendorRegistry', row, id),
    });
  }
  // Conflicting identities are quarantined; order never decides which claim wins.
  const byId = new Map();
  let duplicateInputRecords = 0;
  for (const row of candidates) {
    if (!byId.has(row.id)) byId.set(row.id, []);
    const bucket = byId.get(row.id);
    if (bucket.some(prior => digest(prior) === digest(row))) duplicateInputRecords++;
    else bucket.push(row);
  }
  let records = [];
  for (const [id, bucket] of byId) {
    if (bucket[0].publication === 'cuai-money') {
      if (moneyExcludedIds.has(bucket[0].recordId)) {
        quarantine('cuai-money', id, 'money-editorial-exclusion-in-snapshot'); continue;
      }
      const distinctInputs = new Set(bucket.map(x => x.provenance.input));
      const distinctUrls = new Set(bucket.map(x => x.articleUrl));
      // Revision selection is allowed only across snapshots, never contradictory
      // rows inside the same input or two canonical articles sharing an ID.
      if (distinctInputs.size !== bucket.length || distinctUrls.size !== 1) {
        quarantine('cuai-money', id, 'conflicting-record-identity');
        quarantined.at(-1).revisions = bucket.map(x => ({ ...x.provenance, repositoryPath: inputs[x.provenance.input].path })).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
        continue;
      }
      const ordered = [...bucket].sort((a, b) => {
        const aInput = a.provenance.input, bInput = b.provenance.input;
        if (aInput === 'moneyFeed') return bInput === 'moneyFeed' ? 0 : -1;
        if (bInput === 'moneyFeed') return 1;
        return inputs[bInput].snapshotDate.localeCompare(inputs[aInput].snapshotDate);
      });
      const selected = ordered[0];
      selected.history = {
        selectionRule: 'latest-feed-when-present-otherwise-latest-validated-dated-path',
        selectedInput: selected.provenance.input,
        presentInLatestFeed: distinctInputs.has('moneyFeed'),
        currentPublicationStatus: 'not-reverified',
        hasDifferentRevisions: new Set(bucket.map(x => x.provenance.recordSha256)).size > 1,
        revisions: ordered.map(x => ({ ...x.provenance, repositoryPath: inputs[x.provenance.input].path, snapshotDate: inputs[x.provenance.input].snapshotDate || null, selected: x === selected })),
      };
      records.push(selected);
    } else if (bucket.length > 1) quarantine(bucket[0].publication, id, 'conflicting-record-identity');
    else records.push(bucket[0]);
  }
  const byArticle = new Map();
  for (const row of records) if (row.articleUrl) {
    const key = row.publication + '|' + row.articleUrl;
    if (!byArticle.has(key)) byArticle.set(key, []);
    byArticle.get(key).push(row.id);
  }
  const conflictingUrls = new Set([...byArticle.values()].filter(ids => ids.length > 1).flat());
  records = records.filter(row => {
    if (!conflictingUrls.has(row.id)) return true;
    quarantine(row.publication, row.id, 'conflicting-canonical-article-identity');
    quarantined.at(-1).revisions = row.history ? row.history.revisions : [{ ...row.provenance, repositoryPath: inputs[row.provenance.input].path }];
    return false;
  }).sort((a, b) => a.id.localeCompare(b.id));
  const eventGroups = new Map();
  for (const row of records) if (row.eventKey) {
    if (!eventGroups.has(row.eventKey)) eventGroups.set(row.eventKey, []);
    eventGroups.get(row.eventKey).push(row.id);
  }
  const sortRows = rows => rows.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  const coverageRecords = records.filter(x => x.kind === 'recorded-coverage-reference');
  return freeze({
    schemaVersion: 1, asset: 'cuai-evidence-catalogue', intendedUse: 'internal-reference', repository: 'thomaschurchadams-eng/work-feel', observedAt: observedIso, sourceRevision: sourceRevision.toLowerCase(),
    inputDigest: digest(inputs), inputs, moneyHistoryCoverage: historyCoverage, records,
    eventGroups: [...eventGroups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([eventKey, recordIds]) => ({ eventKey, recordIds })),
    summary: {
      records: records.length, recordsByPublication: records.reduce((o, x) => { o[x.publication] = (o[x.publication] || 0) + 1; return o; }, {}),
      sourceLinkedCoverageRecords: coverageRecords.filter(x => x.sourceReferences.length).length,
      completeRecordedSourceProvenance: coverageRecords.filter(x => x.completeness.completeRecordedSourceProvenance).length,
      coverageRecordsWithGaps: coverageRecords.filter(x => x.completeness.missing.length).length,
      heldVendorRecords: records.filter(x => x.heldFromPromotion).length,
      historicalMoneyRecordsAbsentFromLatest: records.filter(x => x.publication === 'cuai-money' && !x.history.presentInLatestFeed).length,
      moneyRecordsWithDifferentRevisions: records.filter(x => x.publication === 'cuai-money' && x.history.hasDifferentRevisions).length,
      duplicateInputRecords, quarantinedRecords: quarantined.length, issues: issues.length,
      unavailableInputs: Object.entries(inputs).filter(([, v]) => v.status !== 'available').map(([k]) => k),
    },
    issues: sortRows(issues), quarantined: sortRows(quarantined),
    limitations: [
      'Selected editorial coverage, not a representative adoption or market dataset.',
      'Input records and source dates are inherited; original sources and live publication were not reverified.',
      'Source rights and commercial reuse permission are unknown; no third-party article bodies or images are copied.',
      'Dates retain their recorded meaning; missing, invalid and ambiguous dates remain unresolved.',
      'Money history covers only supplied validated dated feeds. Absence from latest is not deletion or current-publication evidence; complete archive coverage is unverified.',
      'Local, CAI, audience analytics and customer information are outside this initial input set.',
      'No publishing, model promotion, permission change, purchase or customer outcome is implied.',
    ],
  });
}

module.exports = { buildCatalogue, INPUT_PATHS };
