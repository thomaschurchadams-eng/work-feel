const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const app = fs.readFileSync(path.join(__dirname, '../assets/app.js'), 'utf8');
const sample = app.slice(app.indexOf('  const alertsData = ['), app.indexOf('  const parseAlertDate'));
const functions = app.slice(app.indexOf('  const easternDay'), app.indexOf('  const archiveAlerts ='));
const context = vm.createContext({});
vm.runInContext(sample + functions, context);
const evaluate = expression => vm.runInContext(expression, context);

test('verified deadlines lead in chronological order and extensions explain the change', () => {
  const ids = evaluate(`orderByDeadline(alertsData, Date.parse('2026-12-16T12:59:00Z')).slice(0,4).map(n=>n.slug)`);
  assert.deepEqual(Array.from(ids), ['ncua-thirteenth-deregulation-reserve-conversion-share-notice', 'fincen-sdtm-filing-relief-service-disruption-november-2026', 'fedline-assurance-program-attestation-december-31', 'fincen-beneficial-owner-customer-due-diligence-proposal']);
  assert.match(evaluate("alertsData.find(n=>n.slug === 'fincen-sdtm-filing-relief-service-disruption-november-2026').notice.change"), /Nov|FIN-2026-R002/);
});
test('the date in a past consultation is marked passed even when closure is unknown', () => {
  assert.equal(evaluate("noticeStatus(alertsData.find(n=>n.slug.startsWith('nacha-first')),Date.parse('2026-12-12T14:00:00Z'))"), 'passed');
});
test('a day-only deadline stays qualified on its stated date, and unknown dates never imply open', () => {
  const date = "Date.parse('2026-12-31T18:01:00Z')";
  assert.equal(evaluate("noticeStatus({notice:{kind:'deadline',date:'2026-12-31',checkedOn:'2026-12-12'}},"+date+")"),'confirm');
  assert.equal(evaluate("noticeStatus({notice:{kind:'deadline',date:'2026-12-31'}},"+date+")"),'listed');
  assert.equal(evaluate("noticeStatus({},"+date+")"),'archive');
});
test('a service window passes at the Eastern cutoff, without waiting for midnight', () => {
  const row="alertsData.find(n=>n.slug.startsWith('cuanswers-december-9'))";
  assert.equal(evaluate('noticeStatus('+row+",Date.parse('2026-12-16T12:59:59Z'))"),'service');
  assert.equal(evaluate('noticeStatus('+row+",Date.parse('2026-12-16T13:00:00Z'))"),'passed');
});

test('Publisher 2.0 preserves original publication on a sourced extension and rejects an impossible date', async () => {
  const {compile,ledgerPath,digest} = await import('../scripts/publisher-2.mjs');
  const item = {id:'example-filing',event:'example-filing-date',desk:'Alert',reviewed:digest('initial'),
    headline:'Revised filing date for participating issuers',deck:'The notice changes the filing date.',
    audience:'Participating issuers',action:'File the annual return.',beat:'Compliance',
    paragraphs:['A notice names the participating issuers.','The agency lists the filing date.'],
    takeaway:'Check the notice.',urgency:'The deadline is December 16.',
    sources:[{url:'https://example.org/notice',publisher:'Example issuer',date:'2026-12-11'}],
    timing:{kind:'deadline',date:'2026-12-16',checkedOn:'2026-12-12'}};
  const state = {'assets/app.js':'  const alertsData = [\n];', [ledgerPath]:JSON.stringify({writer:'publisher-2',stories:[]})};
  const batch={base:'1'.repeat(40),at:'2026-12-12T15:00:00Z',edition:'2026-12-12',items:[item]};
  const read = key => state[key] || '';
  Object.assign(state,compile(batch,read));
  const original=JSON.parse(state[ledgerPath]).stories[0];
  const revised={...item,reviewed:digest('extension'),parent:original.revision,notice:'The agency extended its deadline.',
    sources:[...item.sources,{url:'https://example.org/extension',publisher:'Example issuer',date:'2026-12-12'}],
    urgency:'The deadline is December 21.',timing:{...item.timing,date:'2026-12-21',sourceIndex:1,change:'Moved from December 16 to December 21.'}};
  const update=compile({...batch,at:'2026-12-12T16:00:00Z',items:[revised]},read);
  const record=JSON.parse(update[ledgerPath]).stories[0];
  assert.equal(record.original,original.original);
  assert.match(record.alertLine,/Moved from December 16/);
  assert.match(record.alertLine,/2026-12-21/);
  assert.equal(record.corrections.length,1);
  assert.equal(record.source,original.source);
  assert.match(record.alertLine,/https:\/\/example\.org\/extension/);
  assert.throws(()=>compile({...batch,items:[{...revised,timing:{...revised.timing,date:'2026-12-32'}}]},read));
});

test('shareable upcoming filter and passed-date controls work on the archive', () => {
  let clock=Date.parse('2026-12-16T12:59:00Z');
  class ReviewDate extends Date {
    constructor(...args) { super(...(args.length ? args : [clock])); }
    static now() {return clock;}
  }
  const events={}, nodes={};
  const select = name => nodes[name] ||= {value:'all', checked:false, innerHTML:'', textContent:'',
    addEventListener(type,fn) {events[name+type]=fn;}};
  const location = new URL('https://example.test/alerts/?view=upcoming');
  const tab = vm.createContext({Date:ReviewDate,URL,URLSearchParams,
    document:{querySelector:select},
    window:{location,history:{replaceState(_s,_t,url){location.href=url.href;}},addEventListener(){}}});
  select('#alert-search').value='';
  const slice=(start,end)=>app.slice(app.indexOf(start),app.indexOf(end));
  vm.runInContext(slice('  const alertsData = [','  const renderAlertsTicker')+
    slice('  const alertsList','  // End of the Alerts archive'),tab);
  const cards=select('#alerts-list');
  assert.equal(select('#alert-view').value,'upcoming');
  assert.equal((cards.innerHTML.match(/class="card alert-card"/g)||[]).length,4);
  assert.match(cards.innerHTML,/Official deadline notice/);
  assert.doesNotMatch(cards.innerHTML,/Nacha first-party/);
  select('#alert-view').value='passed'; events['#alert-viewchange']();
  assert.equal(location.searchParams.get('view'),'passed');
  assert.match(cards.innerHTML,/Nacha first-party/);
  assert.match(cards.innerHTML,/<details><summary>Original reporting/);
  select('#alert-view').value='service'; events['#alert-viewchange']();
  assert.match(cards.innerHTML,/December 16 test/);
  assert.match(cards.innerHTML,/7–8 a.m. Eastern/);
  clock=Date.parse('2026-12-16T13:00:00Z'); events['#alert-viewchange']();
  assert.match(cards.innerHTML,/No upcoming service windows/);
  clock=Date.parse('2027-01-22T18:00:00Z');
  select('#alert-view').value='upcoming'; events['#alert-viewchange']();
  assert.match(cards.innerHTML,/No verified upcoming deadlines/);
  assert.doesNotMatch(cards.innerHTML,/Upcoming deadline<|FinCEN|FedLine/);
});

test('a missing issuer zone never retires the printed date early in Pacific or Hawaii time', () => {
  const record="alertsData.find(n=>n.slug.startsWith('fedline-assurance'))";
  for (const time of ['2026-12-31T20:01:00-08:00','2026-12-31T23:59:59-10:00','2027-01-01T00:01:00-05:00']) {
    assert.equal(evaluate('noticeStatus('+record+',Date.parse('+JSON.stringify(time)+'))'),'confirm');
  }
  assert.equal(evaluate('noticeStatus('+record+",Date.parse('2027-01-01T12:00:00Z'))"),'passed');
  assert.doesNotMatch(evaluate('noticeLabels.confirm'),/today|open/i);
});

test('one exact NCUA cutoff applies to readers in every US timezone', () => {
  const record="alertsData.find(n=>n.slug.startsWith('ncua-thirteenth'))";
  for (const time of ['2026-12-21T23:59:00-05:00','2026-12-21T20:59:00-08:00','2026-12-21T18:59:00-10:00']) {
    const cutoff=Date.parse(time);
    assert.equal(evaluate('noticeStatus('+record+','+(cutoff-1)+')'),'upcoming');
    assert.equal(evaluate('noticeStatus('+record+','+cutoff+')'),'passed');
  }
});

test('an already open homepage drops an expired service window and retains truthful recency', () => {
  let clock=Date.parse('2026-12-09T12:59:00Z');
  class ReaderDate extends Date {
    constructor(...args) {super(...(args.length ? args : [clock]));}
    static now(){return clock;}
  }
  const row={slug:'connection-test',headline:'Connections switch during a service test',label:'Service',
    summary:'Clients may see interruptions.',impact:'Check connection status.',sourceName:'Example network',
    sourceUrl:'https://example.org/status',date:'2026-12-08',publishedAt:'2026-12-08T15:00:00Z',
    publicationEvidence:'https://example.org/receipt',
    notice:{kind:'service',date:'2026-12-09',endsAt:'2026-12-09T08:00:00-05:00',timeLabel:'7–8 a.m. Eastern',
      checkedOn:'2026-12-08',audience:'Participating institutions',action:'Check service status.'}};
  const home={},handlers={};
  let delay;
  const tab=vm.createContext({Date:ReaderDate,URL,URLSearchParams,
    document:{querySelector:id=>id==='#latest-alert' ? home : null},
    window:{setTimeout(_callback,ms){delay=ms;return 1;},clearTimeout(){},addEventListener(name,callback){handlers[name]=callback;}}});
  const slice=(start,end)=>app.slice(app.indexOf(start),app.indexOf(end));
  vm.runInContext('const alertsData='+JSON.stringify([row])+';\n'+slice('  // Maintained by the weekday operating cycle.','  const normalizePath')+
    slice('  const alertsList','  // End of the Alerts archive'),tab);
  assert.match(home.innerHTML,/Connections switch/);
  assert.equal(delay,60000);
  clock+=61000;
  handlers.focus();
  assert.doesNotMatch(home.innerHTML,/Connections switch|No new Alerts/);
  assert.match(home.innerHTML,/Recent notices are in the archive/);
  clock+=4*86400000;
  handlers.pageshow();
  assert.match(home.innerHTML,/No new Alerts in the past 72 hours/);
});
