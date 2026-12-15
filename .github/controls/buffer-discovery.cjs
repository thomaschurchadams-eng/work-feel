'use strict';

// A fixed, read-only positive control. Only aggregate coverage and comparison flags leave this process.
const { createHash } = require('node:crypto');
const { distribution } = require('../../automation/media-policy.json');
const queue = require('../../automation/social-queue.json').items;
const { readInventory } = require('../../lib/buffer-inventory.cjs');
const { lookupPost } = require('../../scripts/lookup-buffer-post.cjs');
const canonical = 'https://creditunionainews.com/news/cbx-vehicle-loan-interest-year-end.html';
const publicLink = 'https://www.linkedin.com/feed/update/urn:li:share:7538294441480982528/';
const destination = canonical + '?utm_source=linkedin&utm_medium=organic_social&utm_campaign=cuai_news&utm_content=linkedin-cbx-vehicle-loan-interest-year-end-2026-12-14';
const expectedDigest = 'd997e0b97247203b0c44a1171ef5246835b3bb210e13cfaaadf723061ba7046c';
const key = process.env.BUFFER_POSTS_READ_KEY;

async function query(document, variables, signal) {
  const res = await fetch('https://api.buffer.com', { method:'POST', redirect:'error', signal,
    headers:{ 'Content-Type':'application/json', Authorization:'Bearer ' + key },
    body:JSON.stringify({ query:document, variables }) });
  if (!res.ok) throw new Error('provider_http_' + res.status);
  const response = await res.json();
  if (response.errors?.length || !response.data) throw new Error('provider_query_unavailable');
  return response.data;
}

async function main() {
  if (!key) throw new Error('credential_missing');
  // Bootstrap the organization from a DIFFERENT known public post with the same posts:read key.
  const older = queue.find(row => row.id === 'linkedin-inclusiv-hope-mortgage-pool-forward-flow-2026-12-05'
    && row.channelId === distribution.channelId && row.status === 'sent');
  if (!older?.postId) throw new Error('historical_channel_seed_missing');
  const scope = await query(`query DuplicateScope($id: PostId!) {
    post(input:{id:$id}) { channelId channel { id organizationId service displayName isQueuePaused } }
  }`, {id:older.postId}, AbortSignal.timeout(10000));
  const channel = scope.post?.channel;
  if (scope.post?.channelId !== distribution.channelId || channel?.id !== distribution.channelId ||
      channel.service !== 'linkedin') throw new Error('channel_mismatch');
  const inventory = await readInventory(query,{organizationId:channel.organizationId,channel,commitSha:process.env.GITHUB_SHA});
  const matches = inventory.records.filter(row => row.canonicalUrls.includes(canonical));
  const evidence = { operation:'buffer_destination_discovery', enumerated:inventory.complete,
    pages:inventory.pagesRead, records:inventory.recordCount, canonicalMatches:matches.length,
    ambiguousRecords:inventory.records.filter(row => row.requiresReview).length,
    negativeClearance:false, senderInvoked:false };
  if (matches.length === 1) {
    const found = await lookupPost(matches[0].id,key);
    evidence.idMatched = createHash('sha256').update(found.id).digest('hex') === expectedDigest;
    evidence.sent = found.status === 'sent';
    evidence.minuteMatched = Math.floor(Date.parse(found.sentAt)/60000) === Date.parse('2026-12-14T17:30:00Z')/60000;
    evidence.taggedDestinationMatched = found.destination === destination;
    evidence.permalinkMatched = String(found.publicLink || '').replace(/\/$/,'') === publicLink.slice(0,-1);
    evidence.duplicate = evidence.idMatched && evidence.sent && evidence.minuteMatched &&
      evidence.taggedDestinationMatched && evidence.permalinkMatched;
  }
  if (inventory.error) evidence.inventoryError = inventory.error;
  console.log(JSON.stringify(evidence));
  if (!(inventory.complete && evidence.duplicate)) process.exitCode = 1;
}
main().catch(e => {
  const reason = /^(provider_http_\d{3}|provider_query_unavailable|channel_mismatch|credential_missing|historical_channel_seed_missing|buffer_[a-z_]+)$/.test(e.message) ? e.message : 'read_unavailable';
  console.log(JSON.stringify({operation:'buffer_destination_discovery',reason,negativeClearance:false,senderInvoked:false}));
  process.exitCode=1;
});
