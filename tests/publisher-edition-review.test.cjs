const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const test = require('node:test');

test('edition sheet uses the requested News revisions and keeps repeats advisory', async () => {
  const { editionReview } = await import('../scripts/build-publisher-2.mjs');
  const events = [];
  const revisions = {};
  const phrase = 'Look at the transfer timeouts before committing to a change.';
  function approve(id, headline, desk = 'News') {
    // Alphabetical keys match the reviewed packet digest produced by the operator.
    const packet = {deck: headline, headline, paragraphs: ['Opening about ' + id, phrase],
      sources: [], takeaway: 'Check with ' + id};
    const revision = createHash('sha256').update(JSON.stringify(packet)).digest('hex');
    events.push({type: 'seen', desk, story: id}, {type: 'prepared', story: id, packet},
      {type: 'reviewed', story: id, packet_sha256: revision});
    revisions[id] = revision;
  }
  approve('alpha', 'Reviewed Alpha');
  approve('beta', 'Reviewed Beta');
  approve('alert', 'Urgent Alert', 'Alert');
  approve('held', 'Held');
  delete revisions.held;
  approve('corrupt', 'Unmatched revision');
  events.find(event => event.story === 'corrupt' && event.packet).packet.deck = 'Changed';
  events.push({type: 'prepared', story: 'alpha', packet: {headline: 'Later unapproved copy'}});
  const prior = [{desk: 'News', id: 'beta', original: '2026-12-13T01:00:00Z', reviewed: revisions.beta}];
  delete revisions.beta;
  const result = editionReview({date: '2026-12-12', events}, revisions, prior);
  assert.deepEqual(result.rows.map(row => row.headline), ['Reviewed Beta', 'Reviewed Alpha']);
  assert.deepEqual(result.paragraph_counts, {2: 2});
  assert.deepEqual(result.source_counts, {0: 2});
  assert.equal(result.rows[1].revision, revisions.alpha);
  assert.deepEqual(result.repeated_wording, [
    {location: 'ending', wording: 'look at the transfer timeouts before', stories: ['beta', 'alpha']}
  ]);
});
