'use strict';

const { distribution } = require('../automation/media-policy.json');

// Keep this operation fixed. The caller supplies the post ID, never a GraphQL document.
const QUERY = `query CuaiPostReceipt($id: PostId!) {
  post(input: { id: $id }) {
    id channelId channelService status sentAt externalLink
    metadata { ... on LinkedInPostMetadata { linkAttachment { url expandedUrl } } }
  }
}`;

function publicPostUrl(value) {
  const match = /^https:\/\/(?:www\.)?linkedin\.com\/feed\/update\/(urn:li:(?:share|ugcPost|activity):\d+)\/?$/.exec(value);
  return match ? match[1] : null;
}

function validateReceipt(receipt) {
  if (!publicPostUrl(receipt.publicLink))
    throw new Error('invalid_receipt_identity');
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(Z|[+-]\d{2}:\d{2})$/.test(receipt.sentMinute) ||
      !Number.isFinite(Date.parse(receipt.sentMinute))) throw new Error('invalid_receipt_minute');
  const article = new URL(receipt.distributionUrl);
  if (article.origin !== 'https://creditunionainews.com' || article.username || article.password ||
      article.searchParams.get('utm_source') !== 'linkedin') throw new Error('invalid_receipt_destination');
}

async function lookupPost(postId, readKey, request = fetch) {
  if (!/^[a-f0-9]{24}$/.test(postId)) throw new Error('invalid_receipt_identity');
  if (!readKey) throw new Error('missing_buffer_posts_read_key');
  const response = await request('https://api.buffer.com', {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
    headers: { Authorization: 'Bearer ' + readKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: QUERY, variables: { id: postId } })
  });
  if (!response.ok) throw new Error('buffer_http_' + response.status);
  const result = await response.json();
  if (result.errors?.length || !result.data?.post) throw new Error('buffer_post_unavailable');
  const post = result.data.post;
  if (post.id !== postId || post.channelId !== distribution.channelId ||
      post.channelService !== 'linkedin') throw new Error('buffer_post_identity_mismatch');

  if (typeof post.status !== 'string' || !post.status) throw new Error('buffer_post_unavailable');
  const card = post.metadata?.linkAttachment;
  return {
    id: postId,
    status: post.status,
    sentAt: post.status === 'sent' ? post.sentAt ?? null : null,
    publicLink: post.status === 'sent' && publicPostUrl(post.externalLink) ? post.externalLink : null,
    destination: post.status === 'sent' ? card?.expandedUrl || card?.url || null : null
  };
}

function comparePost(post, receipt) {
  const sentTime = typeof post.sentAt === 'string' ? Date.parse(post.sentAt) : NaN;
  const checks = {
    sent: post.status === 'sent',
    sentMinute: Math.floor(sentTime / 60000) === Math.floor(Date.parse(receipt.sentMinute) / 60000),
    permalink: publicPostUrl(post.publicLink) === publicPostUrl(receipt.publicLink),
    destination: post.destination === receipt.distributionUrl
  };
  return { matched: Object.values(checks).every(Boolean), checks };
}

async function checkPost(receipt, readKey, request = fetch) {
  validateReceipt(receipt);
  return comparePost(await lookupPost(receipt.postId, readKey, request), receipt);
}

if (require.main === module) {
  const receipt = {
    postId: process.env.RECEIPT_POST_ID,
    sentMinute: process.env.RECEIPT_SENT_MINUTE,
    publicLink: process.env.RECEIPT_PUBLIC_LINK,
    distributionUrl: process.env.RECEIPT_DESTINATION
  };
  const key = process.env.BUFFER_POSTS_READ_KEY;
  const compare = Boolean(receipt.sentMinute || receipt.publicLink || receipt.distributionUrl);
  const run = compare ? checkPost(receipt, key) : lookupPost(receipt.postId, key);
  run.then(result => {
    if (compare) {
      console.log(JSON.stringify(result));
      process.exitCode = result.matched ? 0 : 1;
    } else {
      // Keep article tracking parameters and unpublished content out of job logs.
      const { id, status, sentAt, publicLink } = result;
      console.log(JSON.stringify({ id, status, sentAt, publicLink }));
    }
  }).catch(error => {
    // Provider bodies, URLs, content and credentials do not belong in the run log.
    const reason = /^(missing_buffer_posts_read_key|invalid_receipt_\w+|buffer_http_\d{3}|buffer_post_(unavailable|identity_mismatch))$/.test(error.message)
      ? error.message : 'lookup_unavailable';
    console.error(reason);
    process.exitCode = 1;
  });
}

module.exports = { lookupPost, checkPost };
