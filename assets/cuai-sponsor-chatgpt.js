// Count a public sponsorship-page click, not an agent session or inquiry.
(() => {
  'use strict';
  const link = document.querySelector('[data-cuai-sponsor-chatgpt]');
  if (!link) return;

  let reported = false;
  link.addEventListener('click', () => {
    if (reported || !['creditunionainews.com', 'www.creditunionainews.com'].includes(window.location.hostname)) return;
    let internal = navigator.webdriver === true || window.CUAIInternalTraffic === true;
    try { internal ||= window.localStorage.getItem('cuai_internal_traffic') === 'true'; } catch { /* other guards still apply */ }
    if (internal || typeof window.gtag !== 'function') return;

    window.gtag('event', 'cuai_sponsor_chatgpt_click', {
      campaign_id: 'cuai_chatgpt_growth_pilot',
      placement: 'sponsorship_hero',
      measurement_version: 'publication-v2'
    });
    reported = true;
  });
})();
