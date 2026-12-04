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

test('a later sent article can be identified only by a public readback of its exact receipt', () => {
  const {excludeHistoricalSent} = require('../lib/buffer-history-exclusion.cjs');
  const prior = distribution.reviewedEventExclusions.at(-1);
  function secondDay() {
    const data = sample();
    const url = new URL(prior.canonicalUrl);
    url.search = new URLSearchParams({utm_source:'linkedin',utm_medium:'organic_social',utm_campaign:'cuai_news',utm_content:prior.candidateId});
    const post = {id:prior.candidateId, platform:'linkedin', status:'sent', postId:'provider-2', channelId:distribution.channelId,
      articleUrl:prior.canonicalUrl, eventId:prior.eventId, parentPublicationId:prior.parentPublicationId, distributionUrl:url.href,
      copy:prior.copyLead+' '+url.href, scheduledFor:'2026-12-04T17:30:00Z', bufferDueAt:'2026-12-04T17:30:00Z', sentAt:'2026-12-04T17:30:01Z', externalLink:'https://www.linkedin.com/feed/update/urn:li:share:1234567890'};
    data.queue.items.push(post);
    data.receipt.data.reservationInventory.recordCount++;
    data.receipt.data.reservationInventory.records.push({id:post.postId, channelId:post.channelId, status:'sent', dueAt:post.bufferDueAt,
      sentAt:post.sentAt, canonicalUrls:[], requiresReview:true});
    data.review.reviewedDistinctFrom=[{postId:post.postId, publicLink:post.externalLink, distributionUrl:post.distributionUrl,
      checkedAt:'2026-12-04T18:00:00Z', basis:'Public article covers the FedNow bulletin; the new fixture covers a distinct test event.'}];
    return data;
  }
  function send(data, result) {
    const inventory = structuredClone(data.receipt.data.reservationInventory);
    inventory.startedAt = inventory.observedAt = new Date(data.now-3000).toISOString();
    return excludeHistoricalSent({proofs:[...distribution.reviewedEventExclusions,result.proof],item:result.item,
      queue:[...data.queue.items,result.item],articleHtml:data.articleHtml,commitSha:inventory.commitSha,inventory,now:data.now});
  }
  const valid=secondDay(), ready=prepare(valid);
  assert.equal(send(valid,ready).ok,true);
  for(const alter of [
    x=>delete x.review.reviewedDistinctFrom,
    x=>x.review.reviewedDistinctFrom[0].distributionUrl=x.review.item.distributionUrl,
    x=>x.review.reviewedDistinctFrom[0].publicLink+='1',
    x=>x.review.reviewedDistinctFrom[0].checkedAt='2026-12-04T12:00:00Z',
    x=>x.review.reviewedDistinctFrom.push(x.review.reviewedDistinctFrom[0]),
    x=>x.queue.items[0].externalLink=null,
    x=>x.queue.items[0].status='scheduled',
    x=>x.queue.items[0].copy+=' altered',
    x=>x.queue.items[0].channelId='wrong',
    x=>x.queue.items[0].sentAt='2026-12-04T17:31:01Z',
    x=>x.queue.items[0].id='unreviewed-story',
    x=>x.queue.items.push({...x.queue.items[0],id:'another-claim'}),
    x=>x.review.item.eventId=prior.eventId,
    x=>x.receipt.data.reservationInventory.records[1].canonicalUrls=['https://creditunionainews.com/news/another-story.html'],
    x=>x.receipt.data.reservationInventory.records[1].status='scheduled'
  ]) {
    const changed=secondDay(); alter(changed); assert.throws(()=>prepare(changed));
  }
  valid.queue.items[0].externalLink=null;
  assert.ok(send(valid,ready).error);
});
