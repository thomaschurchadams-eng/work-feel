// Prepare a reviewed article for the existing sender. This command has no network or write path.
const fs = require('node:fs');
const { canonical, idDigest, requiresEventProof, sha256 } = require('../lib/buffer-history-exclusion.cjs');
const {matchesPublicHistory} = require('../lib/buffer-public-history.cjs');
const { checkCapacity, validateSchedule } = require('../lib/media-slots.cjs');
const { distribution } = require('../automation/media-policy.json');

function requireCheck(condition, reason) {
  if (!condition) throw new Error(reason);
}

function prepare({ review, receipt, articleHtml, queue, now = Date.now() }) {
  const { item, sourceUrls, boundaryBasis, reviewedEventBoundary } = review;
  const inventory = receipt?.data?.reservationInventory;
  requireCheck(receipt?.status === 200 && receipt.data.ok === true && receipt.data.channel?.id === distribution.channelId && receipt.data.channel?.service === 'linkedin' && receipt.data.channel?.name === distribution.channelName, 'approved_channel_receipt_required');
  requireCheck(inventory?.complete === true && inventory.error === null && inventory.channelId === distribution.channelId && inventory.channelQueuePaused === false && Array.isArray(inventory.records) && inventory.records.length > 0 && inventory.records.length === inventory.recordCount, 'complete_unpaused_inventory_required');
  const snapshotTime = Date.parse(inventory.observedAt);
  requireCheck(snapshotTime <= now && now - snapshotTime <= 24 * 3600000 && Date.parse(inventory.startedAt) <= snapshotTime && snapshotTime - Date.parse(inventory.startedAt) <= 60000, 'recent_preparation_receipt_required');
  requireCheck(Array.isArray(queue.items) && !queue.items.some(entry => entry.reconciliationRequired || ['queued', 'sending', 'blocked'].includes(entry.status)), 'reconcile_outstanding_attempt_first');
  requireCheck(item?.platform === 'linkedin' && item.status === 'queued' && item.contentKind === 'article' && /^linkedin-[a-z0-9-]+$/.test(item.id) && canonical(item.articleUrl) === item.articleUrl && item.eventId && item.parentPublicationId && !item.postId && !item.reconciliationRequired && typeof item.imageUrl === 'string' && /^https:\/\/creditunionainews\.com\/assets\/[a-z0-9._-]+\.(?:jpe?g|png|webp)$/.test(item.imageUrl), 'reviewed_article_identity_required');
  requireCheck(!queue.items.some(entry => entry.id === item.id || entry.eventId === item.eventId || entry.parentPublicationId === item.parentPublicationId || canonical(entry.articleUrl) === item.articleUrl), 'linkedin_publication_duplicate');
  requireCheck(!requiresEventProof(item), 'existing_event_proof_requires_reconciliation');
  requireCheck(typeof review.copyLead === 'string' && review.copyLead.trim().length >= 20 && typeof boundaryBasis === 'string' && boundaryBasis.trim().length >= 20 && Array.isArray(sourceUrls) && new Set(sourceUrls.map(raw => new URL(raw).href.split('#')[0])).size >= 2 && sourceUrls.every(raw => { const u = new URL(raw); return u.protocol === 'https:' && !u.username && !u.password; }), 'independent_event_review_required');
  const boundary = Date.parse(reviewedEventBoundary);
  requireCheck(Number.isFinite(boundary) && boundary <= now, 'reviewed_event_boundary_invalid');
  requireCheck(typeof articleHtml === 'string' && articleHtml.includes('href="' + item.articleUrl + '"') && articleHtml.includes(item.imageUrl) && typeof item.imageAlt === 'string' && item.imageAlt.trim(), 'live_article_and_hero_required');
  const slot = validateSchedule(item.scheduledFor, item, undefined, now);
  requireCheck(!slot.error, slot.error);
  const capacity = checkCapacity(slot.date, queue.items, inventory.records);
  requireCheck(!capacity.error, capacity.error);
  const rows = inventory.records;
  requireCheck(rows.every(p => p.status === 'sent' && Number.isFinite(Date.parse(p.sentAt))), 'active_or_overlapping_history_requires_review');
  requireCheck(matchesPublicHistory({records:rows, floor:boundary, reviewedDistinctFrom:review.reviewedDistinctFrom,
    queue:queue.items, proofs:distribution.reviewedEventExclusions, candidate:item, reviewedAt:now}), 'active_or_overlapping_history_requires_review');
  const proof = {
    candidateId: item.id, status: 'reviewed-new-event', eventId: item.eventId,
    parentPublicationId: item.parentPublicationId, canonicalUrl: item.articleUrl,
    articleSha256: sha256(articleHtml), reviewedAt: new Date(now).toISOString(),
    expiresAt: new Date(Math.min(now + 3 * 86400000, Date.parse(item.scheduledFor))).toISOString(),
    reviewedEventBoundary, boundaryBasis, sourceUrls,
    history: {recordCount: rows.length, idSetSha256: idDigest(rows), latestSentAt: new Date(Math.max(...rows.map(p => Date.parse(p.sentAt)))).toISOString()},
    ...(review.reviewedDistinctFrom?.length ? {reviewedDistinctFrom:review.reviewedDistinctFrom} : {}),
    copyLead: review.copyLead
  };
  // A saved observation prepares a proof. The sender re-reads Buffer before acting.
  const distributionUrl = new URL(item.articleUrl);
  distributionUrl.search = new URLSearchParams({utm_source:'linkedin', utm_medium:'organic_social', utm_campaign:'cuai_news', utm_content:item.id});
  requireCheck(item.trackingStatus === 'utm-tagged' && item.distributionUrl === distributionUrl.href && item.copy === review.copyLead + ' ' + item.distributionUrl, 'copy_or_tracking_mismatch');
  requireCheck(new Set(rows.map(p => p.id)).size === rows.length && rows.every(p => typeof p.id === 'string' && p.id.length > 0 && p.channelId === inventory.channelId && Array.isArray(p.canonicalUrls) && typeof p.requiresReview === 'boolean') && /^[a-f0-9]{40}$/.test(inventory.commitSha), 'invalid_history_snapshot');
  requireCheck(!rows.some(p => p.canonicalUrls.includes(item.articleUrl)), 'linkedin_provider_destination_duplicate');
  return { item, proof };
}

if (require.main === module) {
  try {
    const [reviewFile, receiptFile, articleFile, queueFile] = process.argv.slice(2);
    requireCheck(queueFile, 'usage: node scripts/prepare-linkedin-event.cjs review.json buffer-metrics.json live.html social-queue.json');
    const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'));
    const result = prepare({review: readJson(reviewFile), receipt: readJson(receiptFile), articleHtml: fs.readFileSync(articleFile, 'utf8'), queue: readJson(queueFile)});
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
module.exports = { prepare };
