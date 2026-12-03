/* CUAI reader follow pilot; loaded only by opted-in News articles. */
(function () {
  'use strict';
  const allowed = new Set(['lending', 'fraud']);
  const measurement = (event, topic) => {
    if (!['creditunionainews.com', 'www.creditunionainews.com'].includes(location.hostname)) return;
    let internal = navigator.webdriver === true || window.CUAIInternalTraffic === true;
    try { internal ||= window.localStorage.getItem('cuai_internal_traffic') === 'true'; } catch { /* Other guards still apply. */ }
    if (internal || typeof window.gtag !== 'function') return;
    window.gtag('event', event, {
      placement: 'article_end', topic, variant: 'follow-chatgpt-pilot-v1', measurement_version: 'publication-v2'
    });
  };

  for (const panel of document.querySelectorAll('details[data-cuai-follow-topic]')) {
    const topic = panel.dataset.cuaiFollowTopic;
    const prompt = panel.querySelector('[data-cuai-follow-prompt]');
    const copy = panel.querySelector('[data-cuai-follow-copy]');
    const status = panel.querySelector('[data-cuai-follow-status]');
    if (!allowed.has(topic) || !prompt || !copy || !status) continue;
    let opened = false;
    panel.addEventListener('toggle', () => {
      if (!panel.open || opened) return;
      opened = true;
      measurement('cuai_follow_prompt_open', topic);
    });
    if (typeof navigator.clipboard?.writeText !== 'function') continue;
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(prompt.textContent.trim());
      } catch {
        status.textContent = 'Could not copy automatically. Select and copy the prompt above.';
        return;
      }
      status.textContent = 'Prompt copied.';
      measurement('cuai_follow_prompt_copy', topic);
    });
  }
})();
