const test = require('node:test');
const assert = require('node:assert/strict');
const { prepare } = require('../scripts/prepare-linkedin-event.cjs');
const { distribution } = require('../automation/media-policy.json');

function sample() {
  const now = Date.parse('2026-12-04T19:00:00Z');
  const articleUrl = 'https://creditunionainews.com/news/sample-event.html';
  const id = 'linkedin-test-event';
  const distributionUrl = `${articleUrl}?utm_source=linkedin&utm_medium=organic_social&utm_campaign=cuai_news&utm_content=${id}`;
  const imageUrl = 'https://creditunionainews.com/assets/sample-event.jpg';
  const copyLead = 'Test the new procedure with an after-hours decision.';
  const item = { id, platform: 'linkedin', status: 'queued', contentKind: 'article', eventId: 'test-event', parentPublicationId: 'sample-event', articleUrl, imageUrl, imageAlt: 'Sample', distributionUrl, trackingStatus: 'utm-tagged', copy: `${copyLead} ${distributionUrl}`, scheduledFor: '2026-12-05T12:30:00-05:00' };
  const channelId = distribution.channelId;
  const seen = '2026-12-04T18:59:00Z';
  const inventory = { channelId, channelQueuePaused: false, complete: true, error: null, startedAt: seen, observedAt: seen, commitSha: 'a'.repeat(40), recordCount: 1, records: [{id: 'past', channelId, status: 'sent', sentAt: '2026-11-18T20:30:00Z', canonicalUrls: [], requiresReview: true}] };
  return { now, queue: {items: []}, review: { item, copyLead, reviewedEventBoundary: '2026-12-03T00:00:00Z', boundaryBasis: 'The primary source and dated index identify this new bulletin.', sourceUrls: ['https://example.org/issue','https://example.org/index'] }, receipt: {status: 200, data: {ok: true, channel: {id: channelId, service: 'linkedin', name: distribution.channelName}, reservationInventory: inventory}}, articleHtml: `<link rel="canonical" href="${articleUrl}"><meta property="og:image" content="${imageUrl}">` };
}
test('preparation binds the reviewed event and preserves unresolved history', () => {
  const fixture = sample();
  const before = structuredClone(fixture);
  const result = prepare(fixture);
  assert.equal(result.proof.canonicalUrl, fixture.review.item.articleUrl);
  assert.match(result.proof.history.idSetSha256, /^[a-f0-9]{64}$/);
  assert.deepEqual(before, fixture);
});
test('active, overlapping or missing inventory and existing claims cannot prepare another send', () => {
  for (const change of [x => x.receipt.data.reservationInventory.records[0].status = 'draft', x => x.receipt.data.reservationInventory.records[0].sentAt = x.review.reviewedEventBoundary, x => x.receipt.data.reservationInventory.complete = false, x => x.queue.items.push(x.review.item), x => x.review.item.distributionUrl += '&test=1', x => x.receipt.data.reservationInventory.records[0].canonicalUrls.push(x.review.item.articleUrl)]) {
    const fixture = sample(); change(fixture); assert.throws(() => prepare(fixture));
  }
});
