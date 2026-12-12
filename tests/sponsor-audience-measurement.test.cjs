const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const campaign = fs.readFileSync('assets/app.js', 'utf8');
const handler = campaign.slice(campaign.indexOf('    let inquirySent = false;'),
  campaign.indexOf('    const path = window.location.pathname;', campaign.indexOf('    let inquirySent = false;')));
const audienceScript = fs.readFileSync('assets/sponsor-audience.js', 'utf8');

test('inquiry uses the selected audience and market at click time and counts it once', () => {
  const clicks = [];
  const sent = [];
  const audience = { addEventListener(type, fn) { this.onChange = fn; } };
  const market = {
    options: [{ value: '', textContent: 'Help me choose a market' }, { value: 'dfw', textContent: 'Dallas–Fort Worth' }],
    addEventListener(type, fn) { this.onChange = fn; }
  };
  const fields = { 'sponsor-audience': audience, 'sponsor-market': market,
    'sponsor-market-field': {}, 'sponsorship-approach': {}, 'sponsor-news-example': {},
    'sponsor-news-extras': {}, 'sponsor-pilot': {}, 'sponsor-pilot-title': {}, 'sponsor-pilot-description': {}, 'sponsor-availability': {}, 'sponsor-inquiry-fields': {} };
  const links = Array.from({ length: 2 }, () => ({
    dataset: {}, getAttribute: () => 'mailto:info@example.test',
    addEventListener(type, fn) { clicks.push(fn); }
  }));
  const document = { getElementById: id => fields[id], querySelectorAll: () => links };
  const window = { location: { search: '?publication=money', hash: '' } };
  vm.runInNewContext(audienceScript, { document, window, URLSearchParams });
  vm.runInNewContext(handler, { document, sendEvent: (name, params) => sent.push([name, params]) });
  assert.equal(links[0].dataset.sponsorAudience, 'money');
  audience.value = 'local';
  audience.onChange();
  assert.equal(links[0].dataset.sponsorAudience, 'local');
  market.value = 'dfw';
  market.onChange();
  assert.equal(fields['sponsor-pilot'].hidden, false);
  assert.equal(fields['sponsor-pilot-title'].textContent, 'Ask about a pilot with Dallas–Fort Worth');
  assert.equal(fields['sponsorship-approach'].hidden, true);
  assert.equal(fields['sponsor-news-example'].hidden, true);
  assert.equal(fields['sponsor-news-extras'].hidden, true);
  clicks.forEach(click => click());
  assert.equal(sent.length, 1);
  assert.equal(sent[0][0], 'cuai_sponsor_inquiry_intent');
  assert.equal(sent[0][1].content_group, 'Sponsorship inquiry · CUAI Local · Dallas–Fort Worth');
  assert.deepEqual(Object.keys(sent[0][1]).sort(), ['campaign_id', 'content_group', 'placement']);
});

test('a contact link without a recognized selection sends no audience or free text', () => {
  for (const label of [undefined, 'unknown@example.test', 'constructor']) {
    let click;
    let payload;
    const link = { dataset: { sponsorAudience: label }, addEventListener(type, fn) { click = fn; } };
    vm.runInNewContext(handler, { document: { querySelectorAll: () => [link] },
      sendEvent: (name, params) => { payload = params; } });
    click();
    assert.deepEqual(Object.keys(payload).sort(), ['campaign_id', 'placement']);
  }
});
