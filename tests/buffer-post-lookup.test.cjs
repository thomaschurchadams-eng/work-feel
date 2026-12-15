const test = require('node:test');
const assert = require('node:assert/strict');
const { lookupPost, checkPost } = require('../scripts/lookup-buffer-post.cjs');
const { distribution } = require('../automation/media-policy.json');

const receipt = {
  postId: 'aaaaaaaaaaaaaaaaaaaaaaaa',
  sentMinute: '2026-12-14T12:30-05:00',
  publicLink: 'https://www.linkedin.com/feed/update/urn:li:share:12345/',
  distributionUrl: 'https://creditunionainews.com/news/example.html?utm_source=linkedin&utm_content=example'
};
const post = {
  id: receipt.postId, channelId: distribution.channelId, channelService: 'linkedin',
  status: 'sent', sentAt: '2026-12-14T17:30:59.987Z',
  externalLink: receipt.publicLink.slice(0, -1),
  metadata: { linkAttachment: { url: 'https://lnkd.in/example', expandedUrl: receipt.distributionUrl } }
};

function reply(payload) {
  return async () => ({ ok: true, json: async () => payload });
}

test('one read compares the sent item with the owner receipt', async () => {
  let calls = 0;
  const result = await checkPost(receipt, 'test-key', async (url, options) => {
    calls++;
    assert.equal(url, 'https://api.buffer.com');
    assert.equal(options.redirect, 'error');
    const body = JSON.parse(options.body);
    assert.match(body.query, /^query CuaiPostReceipt/);
    assert.doesNotMatch(body.query, /mutation|metrics|posts\s*\(/);
    assert.deepEqual(body.variables, { id: receipt.postId });
    return reply({ data: { post } })();
  });
  assert.equal(calls, 1);
  assert.equal(result.matched, true);
});

test('scheduled, wrong minute, wrong permalink or incomplete card cannot match', async () => {
  for (const [field, change] of [
    ['sent', { status: 'scheduled' }],
    ['sentMinute', { sentAt: '2026-12-14T17:31:00Z' }],
    ['permalink', { externalLink: receipt.publicLink + '?other=1' }],
    ['destination', { metadata: null }],
    ['destination', { metadata: { linkAttachment: { url: receipt.distributionUrl + '2' } } }]
  ]) {
    const actual = await checkPost(receipt, 'test-key', reply({ data: { post: { ...post, ...change } } }));
    assert.equal(actual.matched, false);
    assert.equal(actual.checks[field], false);
  }
});

test('reject another channel, another post, partial errors and missing records', async () => {
  for (const change of [{ channelId: 'other' }, { channelService: 'facebook' }, { id: 'other' }]) {
    await assert.rejects(checkPost(receipt, 'test-key', reply({ data: { post: { ...post, ...change } } })),
      /identity_mismatch/);
  }
  for (const payload of [{ data: { post: null } }, { data: { post }, errors: [{ message: 'test' }] }]) {
    await assert.rejects(checkPost(receipt, 'test-key', reply(payload)), /unavailable/);
  }
});

test('absent credential and invalid inputs fail before network access', async () => {
  const never = () => assert.fail('unexpected provider request');
  await assert.rejects(checkPost(receipt, '', never), /missing_buffer_posts_read_key/);
  await assert.rejects(checkPost({ ...receipt, postId: 'all' }, 'test-key', never), /invalid_receipt_identity/);
});

test('ID-only lookup returns sent evidence without requiring a known permalink', async () => {
  const actual = await lookupPost(post.id, 'test-key', reply({ data: { post } }));
  assert.equal(actual.publicLink, post.externalLink);
  assert.equal(actual.destination, receipt.distributionUrl);
  const pending = await lookupPost(post.id, 'test-key', reply({ data: { post: { ...post, status: 'scheduled' } } }));
  assert.equal(pending.publicLink, null);
  assert.equal(pending.destination, null);
});
