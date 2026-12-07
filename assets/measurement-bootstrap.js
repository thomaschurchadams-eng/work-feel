// Reuse the existing CUAI tag only on its production host. No private/test page views.
(function (root) {
  'use strict';
  const measurement = 'G-RF6EFK06G5';
  let internal = root.navigator.webdriver === true || root.CUAIInternalTraffic === true ||
    root.navigator.globalPrivacyControl === true || root['ga-disable-' + measurement] === true;
  try { internal ||= root.localStorage.getItem('cuai_internal_traffic') === 'true'; } catch { /* other guards remain */ }
  if (internal || !['creditunionainews.com', 'www.creditunionainews.com'].includes(root.location.hostname)) return;
  if (root.CUAIMeasurementConfigured) return;
  root.CUAIMeasurementConfigured = true;
  root.dataLayer = root.dataLayer || [];
  root.gtag = root.gtag || function () { root.dataLayer.push(arguments); };
  root.gtag('js', new Date());
  const tags = document.currentScript && document.currentScript.dataset;
  if (tags && tags.publication === 'money') {
    const params = { content_group: 'CUAI Money' };
    if (tags.primaryTopic) params.primary_topic = tags.primaryTopic;
    root.gtag('config', measurement, params);
  } else if (tags && tags.publication === 'local-directory') {
    root.gtag('config', measurement, { content_group: 'CUAI Local directory' });
  } else {
    root.gtag('config', measurement);
  }
  if (tags && tags.existingGoogleTag === 'true') return;
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurement;
  document.head.appendChild(script);
})(window);
