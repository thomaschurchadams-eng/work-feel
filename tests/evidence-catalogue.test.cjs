'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { buildCatalogue } = require('../lib/evidence-catalogue.cjs');
const base = { sourceRevision: 'f544e59042167caf54753a7e4fb53d895e1045cb', observedAt: '2026-12-10T17:00:00Z' };
const news = () => ({ id: 'loanpro-demo', title: 'LoanPro previews hardship repayment agent', url: '/news/loanpro-demo.html', publishedAt: '2026-12-02', sourcePublishedAt: '2026-12-01', sourceUrl: 'https://example.org/announcement', eventKey: 'loanpro-demo', sourceLimit: 'Demonstration, not measured production outcomes.', functions: ['lending-collections'], technologies: ['agents-automation'] });
const money = () => ({ id: 'card-statement', title: 'Read the three-year repayment line', url: 'https://creditunionainews.com/money/2026-12-10/card-statement/', edition_date: '2026-12-10', source_date: '2026-12-09', primary_topic: 'Borrowing', source_records: [{ url: 'https://example.org/consumer', date: '2026-12-09' }], sources: ['https://example.org/consumer'] });
function build(extra = {}) { return buildCatalogue({ ...base, ...extra }); }

test('repeated builds are byte-identical, deeply frozen and leave inputs untouched', () => {
  const coverage = { articles: [news()] }, snapshot = structuredClone(coverage);
  const a = build({ coverage }), b = build({ coverage });
  assert.equal(JSON.stringify(a), JSON.stringify(b));
  assert.deepEqual(coverage, snapshot);
  assert.ok(Object.isFrozen(a.records[0].provenance));
  assert.throws(() => { a.records[0].title = 'changed'; }, TypeError);
  assert.equal(a.records[0].claimLimit.present, true);
  assert.equal(a.records[0].claimLimit.reference.field, 'sourceLimit');
  assert.ok(!JSON.stringify(a).includes('Demonstration, not measured production outcomes.'));
});
test('source observation never becomes source verification or commercial permission', () => {
  const a = build({ coverage: { articles: [news()] } }).records[0];
  assert.equal(a.freshness.sourceReverifiedThisRun, false);
  assert.equal(a.freshness.daysSinceRecordedSourceDate, 9);
  assert.equal(a.rights.status, 'unknown');
  assert.equal(a.rights.commercialReuse, 'unassessed');
});
test('missing legacy provenance stays missing and malformed dates are not normalized', () => {
  const legacy = news(); delete legacy.sourceUrl; delete legacy.sourcePublishedAt; delete legacy.eventKey;
  legacy.publishedAt = '2026-11-23 GMT-0500';
  const a = build({ coverage: { articles: [legacy] } });
  assert.equal(a.records.length, 1);
  assert.equal(a.records[0].publicationDate.normalized, null);
  assert.equal(a.records[0].publicationDate.recorded, legacy.publishedAt);
  assert.deepEqual(a.records[0].completeness.missing, ['source-url', 'source-date', 'event-key']);
  assert.equal(a.summary.completeRecordedSourceProvenance, 0);
});
test('invalid and credential-bearing URLs fail closed while another input still works', () => {
  const row = news(); row.sourceUrl = 'javascript:alert(1)';
  const a = build({ coverage: { articles: [row, { ...news(), id: 'evil', url: 'https://evil.example/story' }] }, moneyFeed: { items: [money()] } });
  assert.equal(a.summary.records, 2);
  assert.equal(a.summary.quarantinedRecords, 1);
  assert.ok(a.issues.some(x => x.code === 'invalid-source-url'));
  assert.equal(a.records.find(x => x.publication === 'cuai-news').sourceReferences.length, 0);
  const bad = news(); bad.sourceUrl = 'https://user:password@example.org/private';
  assert.equal(build({ coverage: { articles: [bad] } }).records[0].sourceReferences.length, 0);
});
test('impossible source dates retain unknown normalized value', () => {
  const row = news(); row.sourcePublishedAt = '2026-02-30';
  const a = build({ coverage: { articles: [row] } });
  assert.equal(a.records[0].sourceDate.normalized, null);
  assert.equal(a.records[0].sourceReferences[0].date.normalized, null);
  assert.equal(a.summary.completeRecordedSourceProvenance, 0);
});
test('the same event can support distinct stories and products without losing provenance', () => {
  const first = news(), second = { ...news(), id: 'loanpro-followup', url: '/news/loanpro-followup.html' };
  const consumer = { ...money(), event_key: first.eventKey };
  const a = build({ coverage: { articles: [first, second] }, moneyFeed: { items: [consumer] } });
  assert.equal(a.records.length, 3);
  assert.equal(a.eventGroups.length, 1);
  assert.equal(a.eventGroups[0].recordIds.length, 3);
});
test('exact duplicate rows are idempotent; conflicting identity does not use first-wins', () => {
  const row = news();
  const a = build({ coverage: { articles: [row, structuredClone(row)] } });
  assert.equal(a.records.length, 1); assert.equal(a.summary.duplicateInputRecords, 1);
  const changed = { ...row, title: 'Incompatible revision' };
  const b = build({ coverage: { articles: [row, changed] } });
  const c = build({ coverage: { articles: [changed, row] } });
  assert.equal(b.records.length, 0); assert.equal(c.records.length, 0);
  assert.deepEqual(b.quarantined, c.quarantined);
});
test('canonical URL aliases cannot create two article identities', () => {
  const row = news(), alias = { ...row, id: 'alias', url: row.url + '?utm_source=test#section' };
  const a = build({ coverage: { articles: [row, alias] } });
  assert.equal(a.records.length, 0);
  assert.equal(a.summary.quarantinedRecords, 2);
});
test('Money source dates remain recorded dates, source duplicate references count once', () => {
  const a = build({ moneyFeed: { items: [money()] } });
  const record = a.records[0];
  assert.equal(record.sourceDate.basis, 'source-date-as-recorded');
  assert.equal(record.sourceReferences.length, 1);
  assert.equal(record.publicationDate.basis, 'edition-date-as-recorded');
  assert.equal(record.rights.status, 'unknown');
});
test('explicit Money student-loan material is excluded without pretending semantic review', () => {
  const bad = { ...money(), id: 'parent-plus', title: 'Compare Parent PLUS loans' };
  const a = build({ moneyFeed: { items: [bad, money()] } });
  assert.equal(a.records.length, 1);
  assert.equal(a.quarantined[0].reason, 'money-editorial-exclusion');
  assert.ok(a.records[0].policy.moneyEditorialReview.includes('explicit-term-screen-only'));
  assert.ok(!JSON.stringify(a).includes(bad.title));
});
test('held vendor is retained only as held, with old review dates and evidence labels', () => {
  const vendor = { id: 'held-vendor', name: 'Held Vendor', lastReviewed: '2026-07-19', promotionStatus: 'withheld-pending-source-verification', signals: [{ date: '2026-07-19', sourceUrl: 'https://example.org/vendor', evidenceLevel: 'vendor-claim', summary: 'Do not copy this text.' }] };
  const a = build({ vendorRegistry: { vendors: [vendor] } });
  assert.equal(a.records[0].heldFromPromotion, true);
  assert.equal(a.records[0].sourceReferences[0].evidenceLevel, 'vendor-claim');
  assert.equal(a.records[0].lastReviewed.recorded, '2026-07-19');
  assert.equal(a.summary.heldVendorRecords, 1);
  assert.ok(!JSON.stringify(a).includes(vendor.signals[0].summary));
});
test('invalid or missing input degrades independently; common provenance must be exact', () => {
  const a = build({ coverage: { articles: 'broken' }, moneyFeed: { items: [money()] } });
  assert.equal(a.records.length, 1);
  assert.equal(a.inputs.coverage.status, 'invalid');
  assert.equal(a.inputs.vendorRegistry.status, 'unavailable');
  assert.equal(build({ coverage: { version: 99, articles: [news()] } }).inputs.coverage.status, 'invalid');
  assert.throws(() => buildCatalogue({ sourceRevision: 'main', observedAt: base.observedAt }), /commit SHA/);
  assert.throws(() => buildCatalogue({ sourceRevision: base.sourceRevision }), /timestamp/);
});
