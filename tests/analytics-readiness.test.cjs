const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {reconcile}=require('../lib/analytics-reconciliation.cjs');
const source=()=>({ok:true,propertyId:'520110560',generatedAt:'2026-11-03T12:00:00Z',windows:{sevenDay:{days:7,events:[{eventName:'cai_banner_impression',eventCount:100},{eventName:'cai_banner_click',eventCount:4},{eventName:'cai_bn_click_hdr_v1a',eventCount:4}],reportEvidence:{events:{metadata:{timeZone:'America/New_York'}}}}}});
const destination=()=>({...source(),propertyId:'538586591',windows:{sevenDay:{...source().windows.sevenDay,reportEvidence:{...source().windows.sevenDay.reportEvidence,acquisition:{rowCount:2}},acquisition:[{sessionSource:'creditunionainews',sessionMedium:'site_banner',sessionCampaignName:'cai_current_readiness_sep2026',sessions:3},{sessionSource:'creditunionainews',sessionMedium:'site_banner',sessionCampaignName:'other',sessions:99}]}}});
test('offline join keeps raw generic and cell events separate; absent CAI or exclusions are unknown demand',()=>{const r=reconcile({cuai:source()});assert.equal(r.rawObserved.genericBannerClicks,4);assert.equal(r.rawObserved.cellClicks,4);assert.equal(r.rawObserved.attributedDestinationSessions,null);assert.equal(r.externalDemand.verified,false);assert.equal(r.externalDemand.bannerClicks,null);assert.ok(r.gaps.length);});
test('matched aggregate fixtures require correct properties, dates, campaign and auditable exclusion record',()=>{const cuai=source(),cai=destination();const raw=reconcile({cuai,cai});assert.equal(raw.rawObserved.attributedDestinationSessions,3);assert.equal(raw.externalDemand.verified,false);const evidence={providerReportsVerified:true,reportReference:'TEST FIXTURE only; not live proof',sourceProperty:'520110560',destinationProperty:'538586591',range:raw.sourceRange};assert.equal(reconcile({cuai,cai,exclusionEvidence:evidence}).externalDemand.eligibleForReview,true);assert.equal(reconcile({cuai,cai,exclusionEvidence:evidence}).externalDemand.verified,false);cai.generatedAt='2026-11-04T12:00:00Z';assert.equal(reconcile({cuai,cai,exclusionEvidence:evidence}).rawObserved.attributedDestinationSessions,null);assert.throws(()=>reconcile({cuai:destination()}),/CUAI source/);assert.throws(()=>reconcile({cuai:source(),cai:source()}),/CAI destination/);});
test('malformed and duplicate event counts cannot silently inflate demand',()=>{const c=source();c.windows.sevenDay.events.push({...c.windows.sevenDay.events[1]});assert.throws(()=>reconcile({cuai:c}),/duplicate/);const n=source();n.windows.sevenDay.events[1].eventCount=-1;assert.throws(()=>reconcile({cuai:n}),/invalid/);});
const app=fs.readFileSync('assets/app.js','utf8');
function sender({hostname='creditunionainews.com',webdriver=false,marker=false}={}){const calls=[];const text=app.slice(app.indexOf('    const sendEvent ='),app.indexOf('\n\n    const body =',app.indexOf('    const sendEvent =')));const c=vm.createContext({navigator:{webdriver},window:{location:{hostname},localStorage:{getItem:()=>marker?'true':null},gtag:(...args)=>calls.push(args)}});vm.runInContext(text+'\nsendEvent("cai_banner_click", {content_path:"/alerts/"});',c);return calls;}
test('known internal, automated and loopback publication tests are suppressed before gtag',()=>{for(const args of [{hostname:'127.0.0.1'},{hostname:'localhost'},{webdriver:true},{marker:true}])assert.equal(sender(args).length,0);assert.equal(sender().length,1);assert.equal(sender()[0][2].measurement_version,'publication-v2');});
test('confirmed signup is never emitted by browser or inferred from a mailto/local storage request',()=>{assert.doesNotMatch(app,/sendEvent\(['"]newsletter_subscription_confirmed/);assert.doesNotMatch(app,/Thanks for subscribing/);assert.ok(app.includes('your subscription is not confirmed'));const schema=JSON.parse(fs.readFileSync('automation/analytics-measurement.json'));assert.match(schema.events.newsletter_subscription_confirmed,/UNCONNECTED/);assert.ok(schema.events.roi_calculation_complete);});
test('CUAI reporting rejects accidental use of the CAI property without attempting authentication',()=>{const api=fs.readFileSync('api/ga4-metrics.js','utf8');const snippet=api.slice(api.indexOf('function loadConfig()'),api.indexOf('async function getAccessToken'));for(const id of ['520110560','538586591']){const c=vm.createContext({process:{env:{GA4_PROPERTY_ID:id}},parseServiceAccount:()=>({clientEmail:'fixture',privateKey:'fixture'})});const config=vm.runInContext(snippet+'\nloadConfig()',c);assert.equal(config.ok,id==='520110560');}assert.ok(api.includes('eventsRequested: CUAI_EVENTS'));});
test('scoped tag bootstrap never loads automatic GA on private or internal previews',()=>{const code=fs.readFileSync('assets/measurement-bootstrap.js','utf8');for(const scenario of [{host:'127.0.0.1',internal:false},{host:'preview.example',internal:false},{host:'www.creditunionainews.com',internal:true},{host:'www.creditunionainews.com',internal:false}]){const scripts=[],calls=[],root={navigator:{webdriver:scenario.internal},location:{hostname:scenario.host},localStorage:{getItem:()=>null},gtag:(...args)=>calls.push(args)};vm.runInNewContext(code,{window:root,document:{createElement:()=>({}),head:{appendChild:s=>scripts.push(s)}}});assert.equal(scripts.length,scenario.host==='www.creditunionainews.com'&&!scenario.internal?1:0);assert.equal(calls.length,scripts.length?2:0);if(scripts.length)assert.equal(scripts[0].src,'https://www.googletagmanager.com/gtag/js?id=G-RF6EFK06G5');}});

test('explicit export dates take precedence over generatedAt; mismatched windows are not joined',()=>{const c=source(),d=destination();d.windows.sevenDay.startDate='2026-10-01';d.windows.sevenDay.endDate='2026-10-07';assert.equal(reconcile({cuai:c,cai:d}).rawObserved.attributedDestinationSessions,null);});

test('legacy incident article and reusable template use only the guarded measurement bootstrap',()=>{
  for(const path of ['news/ncua-q3-2026-loans-outpace-shares.html','news/article-template.html']){
    const html=fs.readFileSync(path,'utf8');
    assert.equal((html.match(/<script src="\/assets\/measurement-bootstrap\.js"><\/script>/g)||[]).length,1,path);
    assert.doesNotMatch(html,/googletagmanager\.com\/gtag\/js|gtag\(\s*['"]config['"]/i,path);
  }
});
test('measurement bootstrap excludes internal markers, privacy requests, previews and webdriver; production config stays single',()=>{
  const code=fs.readFileSync('assets/measurement-bootstrap.js','utf8');
  for(const scenario of [
    {host:'localhost'}, {host:'preview.example'}, {host:'creditunionainews.com',webdriver:true},
    {host:'creditunionainews.com',marker:true}, {host:'creditunionainews.com',storage:true},
    {host:'creditunionainews.com',privacy:true}, {host:'creditunionainews.com',disabled:true},
    {host:'creditunionainews.com',expected:true},{host:'www.creditunionainews.com',expected:true}
  ]){
    const scripts=[],calls=[];
    const root={navigator:{webdriver:!!scenario.webdriver,globalPrivacyControl:!!scenario.privacy},
      CUAIInternalTraffic:!!scenario.marker,location:{hostname:scenario.host},
      localStorage:{getItem:()=>scenario.storage?'true':null},'ga-disable-G-RF6EFK06G5':!!scenario.disabled,
      gtag:(...args)=>calls.push(args)};
    const ctx=vm.createContext({window:root,document:{createElement:()=>({}),head:{appendChild:s=>scripts.push(s)}}});
    vm.runInContext(code,ctx);vm.runInContext(code,ctx);
    assert.equal(scripts.length,scenario.expected?1:0,JSON.stringify(scenario));
    assert.equal(calls.filter(c=>c[0]==='config').length,scenario.expected?1:0);
  }
});
