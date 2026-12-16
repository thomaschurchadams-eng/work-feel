const test = require('node:test');
const assert = require('node:assert/strict');
const { mapReport, reportEvidence } = require('../api/ga4-metrics')._test;

test('GA4 normalization preserves completeness and thresholding evidence', () => {
  const mapped = mapReport({
    dimensionHeaders: [{ name: 'eventName' }],
    metricHeaders: [{ name: 'eventCount' }],
    rows: [{ dimensionValues: [{ value: 'cai_banner_click' }], metricValues: [{ value: '3' }] }],
    rowCount: 1,
    metadata: {
      currencyCode: 'USD',
      timeZone: 'America/New_York',
      dataLossFromOtherRow: true,
      subjectToThresholding: true,
      samplingMetadatas: [{ samplesReadCount: '10', samplingSpaceSize: '100' }],
      schemaRestrictionResponse: { activeMetricRestrictions: [] },
      emptyReason: 'fixture'
    }
  });
  assert.equal(mapped.rows[0].eventCount, 3);
  assert.equal(mapped.metadata.subjectToThresholding, true);
  assert.equal(mapped.metadata.dataLossFromOtherRow, true);
  assert.deepEqual(mapped.metadata.samplingMetadatas, [{ samplesReadCount: '10', samplingSpaceSize: '100' }]);
  assert.deepEqual(reportEvidence(mapped), { rowCount: 1, metadata: mapped.metadata });
});

test('omitted GA4 completeness flags retain the API default of false', () => {
  const mapped = mapReport({ rows: [] });
  assert.equal(mapped.metadata.subjectToThresholding, false);
  assert.equal(mapped.metadata.dataLossFromOtherRow, false);
  assert.deepEqual(mapped.metadata.samplingMetadatas, []);
});

const { publicationReports } = require('../lib/publication-reports.cjs');

test('family report uses separate server-side audience filters, with independent family totals', async () => {
  const calls = [];
  const output = await publicationReports(async requests => {
    assert.ok(requests.length <= 5);
    calls.push(...requests);
    return requests.map(() => ({ rows: [], rowCount: 0, metadata: { subjectToThresholding: false } }));
  });
  assert.equal(output.status, 'available');
  assert.equal(calls.length, 19);
  const exactMarket = key => calls[key].dimensionFilter.filter.inListFilter.values;
  assert.deepEqual(exactMarket(0), ['creditunionainews.com','www.creditunionainews.com','atlanta.creditunionainews.com','dfw.creditunionainews.com','portland.creditunionainews.com']);
  assert.deepEqual(exactMarket(6), ['atlanta.creditunionainews.com']);
  assert.deepEqual(exactMarket(8), ['dfw.creditunionainews.com']);
  assert.deepEqual(exactMarket(10), ['portland.creditunionainews.com']);
  assert.equal(calls[1].dimensions[0].name, 'sessionDefaultChannelGroup');
  const [newsHost, outsideMoney] = calls[2].dimensionFilter.andGroup.expressions;
  const [moneyHost, money] = calls[4].dimensionFilter.andGroup.expressions;
  assert.deepEqual(newsHost, moneyHost);
  assert.deepEqual(outsideMoney.notExpression, money);
  const re = new RegExp('^' + money.filter.stringFilter.value + '$');
  assert.ok(re.test('/money') && re.test('/money/') && re.test('/money/latest/'));
  assert.equal(re.test('/moneybags'), false);
  assert.deepEqual(output.reports.familyAudience.rows, []);
  assert.ok(calls.every(r => r.dateRanges.map(d=>d.name).join(',') === 'sevenDay,twentyEightDay'));
});

test('sponsor selections cannot be inferred from old or inherited content groups',async () => {
  const output = await publicationReports(async requests => requests.map(request => {
    const rows = request.dimensions?.[0]?.name === 'contentGroup' ? [
      { dateRange: 'sevenDay', contentGroup: 'Sponsorship inquiry · CUAI Local · Atlanta', eventCount: 2 },
      { dateRange: 'sevenDay', contentGroup: 'CUAI Money', eventCount: 3 },
      { dateRange: 'sevenDay', contentGroup: '(not set)', eventCount: 4 },
      { dateRange: 'twentyEightDay', contentGroup: 'other-inherited-content', eventCount: 5 }
    ] : [];
    return { rows, rowCount: rows.length, metadata: {} };
  }));
  const report = output.reports.sponsorshipInquiryIntents;
  assert.ok(report.allRowsReturned);
  assert.deepEqual(report.rows, [
    { dateRange: 'sevenDay', selectedAudience: 'CUAI Local · Atlanta', eventCount: 2 },
    { dateRange: 'sevenDay', selectedAudience: 'Unattributed', eventCount: 7 },
    { dateRange: 'twentyEightDay', selectedAudience: 'Unattributed', eventCount: 5 }
  ]);
});

test('failed and truncated publication breakdowns preserve uncertainty and healthy reports',async () => {
  let n = 0;
  const output = await publicationReports(async requests => {
    if (n++ === 1) throw Object.assign(Error('omitted report'), { code: 'ga4_data_api_error' });
    return requests.map(() => ({ rows: [], rowCount: 1, metadata: { subjectToThresholding: true } }));
  });
  assert.equal(output.status,'partial');
  assert.equal(output.failures.atlantaAudience, 'ga4_data_api_error');
  assert.equal(output.reports.atlantaAudience, undefined);
  assert.equal(output.reports.familyAudience.allRowsReturned, false);
  assert.equal(output.reports.familyAudience.metadata.subjectToThresholding, true);
});

test('multi-range completeness respects GA4 group counts, the request limit and the raw referral groups', async () => {
  const ranges = ['sevenDay', 'twentyEightDay'];
  const rowsFor = (name, values) => ranges.flatMap(dateRange =>
    values.map(value => ({ dateRange, [name]: value, eventCount: 1 })));
  const output = await publicationReports(async requests => requests.map(request => {
    const field = request.dimensions?.[0].name;
    let rows = [], rowCount = 0;
    if (field === 'sessionDefaultChannelGroup') {
      rows = rowsFor(field, ['Direct', 'Organic Search']);
      rowCount = 2;
    } else if (field === 'pageReferrer') {
      rows = rowsFor(field, ['https://creditunionainews.com/money/a', 'https://creditunionainews.com/money/b']);
      rowCount = 2;
    } else if (field === 'hostName') {
      const groups = Array.from({ length: Number(request.limit) / 2 }, (_, i) => 'group-' + i);
      rows = rowsFor(field, groups);
      rowCount = Number(request.limit);
    } else if (field === 'contentGroup') {
      rows = rowsFor(field, Array.from({ length: Number(request.limit) }, (_, i) => 'group-' + i));
      rowCount = Number(request.limit) + 1;
    }
    return { rows, rowCount, metadata: {} };
  }));
  assert.equal(output.reports.familyAcquisition.allRowsReturned, true);
  assert.equal(output.reports.newsReferredViews.rows.length, 2);
  assert.equal(output.reports.newsReferredViews.allRowsReturned, true);
  assert.equal(output.reports.citySponsorshipEntries.allRowsReturned, false);
  assert.equal(output.reports.sponsorshipInquiryIntents.allRowsReturned, false);
});

test('referral aggregation distinguishes Money, city and redacted main origin without returning URLs', async () => {
  const refs = [
    ['https://creditunionainews.com/money/a-story/?x=private', 2],
    ['https://www.creditunionainews.com/', 3], ['https://creditunionainews.com/news/reader.html', 1],
    ['https://dfw.creditunionainews.com/stories/an-article/', 4], ['https://attacker.example/', 22],
    ['https://atlanta.creditunionainews.com/', 17], ['malformed', 1]
  ];
  const out = await publicationReports(async requests => requests.map(r => {
    const rows = r.dimensions?.[0].name === 'pageReferrer'
      ? refs.map(([pageReferrer,eventCount])=>({dateRange:'sevenDay',pageReferrer,eventCount})) : [];
    return { rows, rowCount: rows.length, metadata: {} };
  }));
  const report = out.reports.atlantaReferredViews;
  assert.deepEqual(Object.fromEntries(report.rows.map(row=>[row.source,row.pageViews])), { money:2, 'main-unknown':3, news:1, dfw:4 });
  assert.ok(report.rows.every(row => row.destination === 'atlanta'));
  assert.doesNotMatch(JSON.stringify(out.reports), /private|attacker|an-article|reader.html/);
});
