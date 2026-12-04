// The weekend observation has only a Buffer reader and the existing sent-state
// reconciler. It cannot create, reschedule or replay a provider submission.
async function checkWeekendSent({readBuffer, saveBuffer, reconcileSent, queue, now = Date.now()}) {
  const response = await readBuffer();
  saveBuffer(response);
  if (response.status !== 200 || response.data?.ok !== true || !Array.isArray(response.data.posts)) {
    return {reconciled:0, outstanding:[], error:response.data?.error || 'buffer_readback_unavailable'};
  }
  const due = queue.items.filter(item => item.platform === 'linkedin' && item.status === 'scheduled' &&
    Number.isFinite(Date.parse(item.scheduledFor)) && Date.parse(item.scheduledFor) <= now);
  const publicPosts = response.data.posts.filter(post =>
    /^https:\/\/www\.linkedin\.com\/feed\/update\/urn:li:(?:share|activity|ugcPost):\d+\/?$/.test(post.externalLink) &&
    Number.isFinite(Date.parse(post.sentAt)) && Date.parse(post.sentAt) <= now);
  const reconciled = response.data.channel?.id && response.data.channel?.name
    ? await reconcileSent({...response,data:{...response.data,posts:publicPosts}}) : 0;
  // Other readback modes may reconcile held videos too; zero matching due
  // receipts is a useful alarm even if the source read itself succeeded.
  const outstanding = due.filter(item => !publicPosts.some(post =>
    item.postId && post.postId === item.postId && post.itemId === item.id && post.articleUrl === item.articleUrl &&
    post.distributionUrl === item.distributionUrl && post.scheduledFor === item.scheduledFor &&
    response.data.channel?.id === item.channelId && response.data.channel?.name === item.channelName &&
    (item.mediaType !== 'video' || post.videoAttached === true))).map(item => item.id);
  return {reconciled, outstanding, error:outstanding.length ? 'past_due_linkedin_delivery_unverified' : null};
}
module.exports = {checkWeekendSent};
