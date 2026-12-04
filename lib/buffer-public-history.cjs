// Positive identification for a previously reviewed, delivered article that was
// sent after the next story's source event. Any unidentified row stays held.
const {distribution} = require('../automation/media-policy.json');

function matchesPublicHistory({records, floor, reviewedDistinctFrom, queue, proofs, candidate, reviewedAt}) {
  const overlap = records.filter(row => Date.parse(row.sentAt) >= floor);
  const reviews = reviewedDistinctFrom === undefined ? [] : reviewedDistinctFrom;
  if (!Array.isArray(reviews) || reviews.length !== overlap.length ||
      new Set(reviews.map(review => review?.postId)).size !== overlap.length) return false;

  return overlap.every(row => {
    const evidence = reviews.find(review => review?.postId === row.id);
    const claims = queue.filter(item => item.postId === row.id || item.bufferPostId === row.id);
    if (!evidence || claims.length !== 1) return false;
    const previous = claims[0];
    const priorProof = proofs.find(proof => proof.candidateId === previous.id);
    if (!priorProof || priorProof.status !== 'reviewed-new-event' || previous.postId !== row.id ||
        (previous.bufferPostId && previous.bufferPostId !== row.id) || previous.id === candidate.id || previous.platform !== 'linkedin' ||
        previous.status !== 'sent' || previous.reconciliationRequired || previous.channelId !== distribution.channelId ||
        row.channelId !== distribution.channelId || row.status !== 'sent' || !Array.isArray(row.canonicalUrls) ||
        row.canonicalUrls.some(url => url !== previous.articleUrl) ||
        !Number.isFinite(Date.parse(previous.bufferDueAt)) || Date.parse(row.dueAt) !== Date.parse(previous.bufferDueAt) ||
        !Number.isFinite(Date.parse(previous.sentAt)) || Date.parse(previous.sentAt) !== Date.parse(row.sentAt)) return false;

    const expected = new URL(priorProof.canonicalUrl);
    expected.search = new URLSearchParams({utm_source:'linkedin', utm_medium:'organic_social',
      utm_campaign:'cuai_news', utm_content:previous.id});
    const checkedAt = Date.parse(evidence.checkedAt);
    return previous.eventId === priorProof.eventId && previous.parentPublicationId === priorProof.parentPublicationId &&
      previous.articleUrl === priorProof.canonicalUrl && previous.distributionUrl === expected.href &&
      previous.copy === priorProof.copyLead + ' ' + expected.href &&
      previous.eventId !== candidate.eventId && previous.parentPublicationId !== candidate.parentPublicationId &&
      previous.articleUrl !== candidate.articleUrl &&
      evidence.distributionUrl === expected.href && evidence.publicLink === previous.externalLink &&
      /^https:\/\/www\.linkedin\.com\/feed\/update\/urn:li:(?:share|activity|ugcPost):\d+\/?$/.test(evidence.publicLink) &&
      Number.isFinite(checkedAt) && checkedAt >= Date.parse(row.sentAt) && checkedAt <= reviewedAt &&
      typeof evidence.basis === 'string' && evidence.basis.trim().length >= 25;
  });
}
module.exports = {matchesPublicHistory};
