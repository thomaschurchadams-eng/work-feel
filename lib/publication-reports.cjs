const mainHosts = ['creditunionainews.com', 'www.creditunionainews.com'];
const cities = ['atlanta', 'dfw', 'portland'];
const cityHosts = cities.map(city => city + '.creditunionainews.com');
const hostFilter = hosts => ({
  filter: { fieldName: 'hostName', inListFilter: { values: hosts, caseSensitive: false } }
});
const moneyPath = {
  filter: { fieldName: 'pagePath', stringFilter: { matchType: 'FULL_REGEXP', value: '/money(/.*)?', caseSensitive: true } }
};
const segments = {
  family: hostFilter([...mainHosts, ...cityHosts]),
  news: { andGroup: { expressions: [hostFilter(mainHosts), { notExpression: moneyPath }] } },
  money: { andGroup: { expressions: [hostFilter(mainHosts), moneyPath] } },
  ...Object.fromEntries(cities.map((city, i) => [city, hostFilter([cityHosts[i]])]))
};

const dateRanges = [
  { name: 'sevenDay', startDate: '6daysAgo', endDate: 'today' },
  { name: 'twentyEightDay', startDate: '27daysAgo', endDate: 'today' }
];
const sponsorGroups = [
  'CUAI News', 'CUAI Money', 'CUAI Local · Atlanta', 'CUAI Local · Dallas–Fort Worth',
  'CUAI Local · Portland', 'CUAI Local · Multiple markets', 'CUAI Local'
];
const metrics = names => names.map(name => ({ name }));
const audienceMetrics = metrics(['activeUsers', 'newUsers', 'screenPageViews', 'sessions', 'engagedSessions', 'engagementRate']);
const channelMetrics = metrics(['sessions', 'engagedSessions']);
const entryEvent = 'cuai_sponsor_entry_click';
const inquiryEvent = 'cuai_sponsor_inquiry_intent';
function eventFilter(name, host) {
  return { andGroup: { expressions: [host, {
    filter: { fieldName: 'eventName', stringFilter: { matchType: 'EXACT', value: name, caseSensitive: true } }
  }] } };
}

function referralHost(hosts) {
  const alternation = hosts.map(h => h.replaceAll('.', '[.]')).join('|');
  return { filter: { fieldName: 'pageReferrer', stringFilter: {
    matchType: 'FULL_REGEXP', value: 'https?://(' + alternation + ')([/?#].*)?', caseSensitive: false
  } } };
}
const moneyReferrer = { filter: { fieldName: 'pageReferrer', stringFilter: {
  matchType: 'FULL_REGEXP', value: 'https?://(www[.])?creditunionainews[.]com/money([/?#].*)?', caseSensitive: true
} } };

function referredViews(destination, filter) {
  let otherPublishers;
  if (destination === 'news') {
    otherPublishers = { orGroup: { expressions: [moneyReferrer, referralHost(cityHosts)] } };
  } else if (destination === 'money') {
    otherPublishers = { andGroup: { expressions: [referralHost([...mainHosts, ...cityHosts]), { notExpression: moneyReferrer }] } };
  } else {
    const otherHosts = [...mainHosts, ...cityHosts.filter(host => host !== destination + '.creditunionainews.com')];
    otherPublishers = referralHost(otherHosts);
  }
  return {
    dimensionFilter: { andGroup: { expressions: [eventFilter('page_view', filter), otherPublishers] } },
    dimensions: [{ name: 'pageReferrer' }], metrics: [{ name: 'eventCount' }],
    orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }], limit: '1000'
  };
}

function referralPublication(referrer, destination) {
  let url;
  try { url = new URL(referrer); } catch { return null; }
  if (!['http:', 'https:'].includes(url.protocol)) return null;
  if (mainHosts.includes(url.hostname)) {
    // A cross-subdomain browser may send the main origin alone for either News or Money.
    if (url.pathname === '/' && cities.includes(destination)) return 'main-unknown';
    return /^\/money(\/|$)/.test(url.pathname) ? 'money' : 'news';
  }
  const index = cityHosts.indexOf(url.hostname);
  return index === -1 ? null : cities[index];
}

function referralSummary(report, destination) {
  const groups = new Map();
  for (const { dateRange, pageReferrer, eventCount } of report.rows) {
    const source = referralPublication(pageReferrer, destination);
    if (!source || source === destination) continue;
    const key = dateRange + '|' + source;
    const item = groups.get(key) || { dateRange, source, destination, pageViews: 0 };
    item.pageViews += eventCount;
    groups.set(key, item);
  }
  return { ...report, rows: [...groups.values()] };
}

function publicRequests() {
  const requests = [];
  for (const [segment, dimensionFilter] of Object.entries(segments)) {
    requests.push([segment + 'Audience', { dimensionFilter, metrics: audienceMetrics }]);
    requests.push([segment + 'Acquisition', {
      dimensionFilter, dimensions: [{ name: 'sessionDefaultChannelGroup' }], metrics: channelMetrics
    }]);
  }
  requests.push(['citySponsorshipEntries', {
    dimensionFilter: eventFilter(entryEvent, hostFilter(cityHosts)),
    dimensions: [{ name: 'hostName' }], metrics: [{ name: 'eventCount' }]
  }], ['sponsorshipInquiryIntents', {
    dimensionFilter: eventFilter(inquiryEvent, hostFilter(mainHosts)),
    dimensions: [{ name: 'contentGroup' }], metrics: [{ name: 'eventCount' }]
  }]);
  for (const [destination, filter] of Object.entries(segments)) {
    if (destination !== 'family') requests.push([destination + 'ReferredViews', referredViews(destination, filter)]);
  }
  return requests.map(([key, body]) => [key, { dateRanges, limit: '300', ...body }]);
}

function inquiryAudience(report) {
  // The selection is stamped on the inquiry event itself; old/inherited page groups have no attribution.
  const byRange = new Map();
  const groups = new Map(sponsorGroups.map(group => ['Sponsorship inquiry · ' + group, group]));
  for (const { dateRange, contentGroup, eventCount } of report.rows) {
    const selectedAudience = groups.get(contentGroup) || 'Unattributed';
    const key = dateRange + '|' + selectedAudience;
    const item = byRange.get(key) || { dateRange, selectedAudience, eventCount: 0 };
    item.eventCount += eventCount;
    byRange.set(key, item);
  }
  return { ...report, rows: [...byRange.values()] };
}

function allRowsReturned(report, request) {
  const { rowCount, rows } = report;
  const limit = Number(request.limit);
  if (rowCount > limit || rows.length < rowCount) return false;
  if (rows.length === rowCount && rows.length < limit) return true;
  // Multi-range GA4 responses can count dimension groups once and return one row per group per range.
  // At the request limit, repeated groups alone cannot prove that every group was returned.
  const dimensions = request.dimensions || [];
  if (!dimensions.length) return rows.length === rowCount;
  const distinctGroups = new Set(rows.map(row => JSON.stringify(dimensions.map(({ name }) => row[name]))));
  return distinctGroups.size === rowCount;
}

async function publicationReports(fetchBatch) {
  const requests = publicRequests();
  const reports = {};
  const failures = {};
  const signal = AbortSignal.timeout(7000);
  // GA4 accepts five reports per batch. Separate this optional breakdown from the legacy source result.
  for (let offset = 0; offset < requests.length; offset += 5) {
    const batch = requests.slice(offset, offset + 5);
    try {
      const results = await fetchBatch(batch.map(([, body]) => body), signal);
      if (results.length !== batch.length) throw Error('incomplete_ga4_batch_response');
      batch.forEach(([key, request], index) => {
        const report = results[index];
        const complete = allRowsReturned(report, request);
        let grouped = report;
        if (key === 'sponsorshipInquiryIntents') grouped = inquiryAudience(report);
        if (key.endsWith('ReferredViews')) grouped = referralSummary(report, key.slice(0, -'ReferredViews'.length));
        reports[key] = { ...grouped, allRowsReturned: complete };
      });
    } catch (error) {
      for (const [key] of batch) failures[key] = error.code || error.message;
    }
  }
  return {
    status: !Object.keys(failures).length ? 'available' : (Object.keys(reports).length ? 'partial' : 'unavailable'),
    dateRanges, reports, failures,
    scope: 'Family includes only the production main and three city hosts. News is the main site outside /money, including shared directory and sponsorship pages. Five audiences and acquisition rows can overlap. Use familyAudience for the deduplicated family total.',
    coverage: 'Both rolling windows include the current partial day. Empty rows mean no matching rows returned; unavailable, thresholded, sampled or incomplete reports cannot establish zero. Compare local readership only from each edition’s instrumentation date.',
    exclusions: 'Preview hosts are outside these queries. Publisher-side internal markers and browser automation can suppress collection. Historic internal or developer filter effectiveness requires separate property evidence.',
    journeys: 'Referred views count inbound page views with an observed CUAI publication referrer. They do not measure unique readers or complete paths. Browsers can omit referrers; a bare parent origin for a city visit is main-unknown. Truncated reports are partial. Only aggregate origin/destination labels leave the reporting service.',
    sponsorship: 'City site-to-sponsorship clicks, inquiry email opens by selected audience, received inquiries and sales are separate. (Unattributed includes legacy links.) These reports contain only the first two measures.'
  };
}

module.exports = { publicationReports };
