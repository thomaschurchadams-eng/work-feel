'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {openQueue,reconcile,claim,finish}=require('../scripts/publisher-preparation/preparation.cjs');
const {runEdition}=require('../scripts/publisher-preparation/run-edition.cjs');
const {sourceReview}=require('../scripts/publisher-preparation/source.cjs');
const {selectPackets}=require('../scripts/publisher-preparation/read-packets.cjs');
const edition='2026-12-01', revision='1'.repeat(40);
const notes=require('../automation/publisher-preparation/reviews/2026-12-01.json');
const lead=n=>({candidateId:n.id,eventKey:n.eventKey,sourceUrl:n.frozenSource,sourcePublishedAt:n.inventoryDate});
const records=notes.map(lead);
const state={current:{date:edition,updatedAt:edition+'T15:00:00Z',status:'in-progress',regularPublicationSlots:[],
  candidateEvaluations:records.map((r,i)=>({...r,status:i>=6?'backup-qualified':'qualified-pending-editorial-review'})),
  discoveryCoverage:{date:edition,completeCoverage:true,candidateCount:records.length,candidateInventory:records}}};
const reviewFile=path.resolve(__dirname,'../automation/publisher-preparation/reviews/'+edition+'.json');
function setup(t) {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cuai-prepare-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  return {database:path.join(dir,'cache.sqlite'),edition,revision,state,coverage:[],reviews:reviewFile};
}
test('parallel publisher recovers a killed worker and retains one decision across duplicate delivery',async t=>{
  const p=setup(t),children=[],claimed=[],events=[];
  let released=false;
  const results=await runEdition({...p,leaseMs:2000,onEvent:event=>events.push(event),onClaim(child,message) {
    if(released){child.send('finish');return;}
    children.push(child);claimed.push(message.claimed);
    if(children.length===3){released=true;child.kill('SIGKILL');children.slice(0,2).forEach(c=>c.send('finish'));}
  }});
  assert.equal(new Set(claimed).size,3);
  assert.equal(Math.max(...events.map(e=>e.simultaneousClaims)),3);
  assert.equal(events.filter(e=>e.stage==='recorded').length,notes.length);
  assert.equal(results.length,9);
  assert.equal(results.filter(r=>r.decision==='hold').length,3);
  assert.deepEqual(await runEdition(p),results);
  const db=openQueue(p.database);
  t.after(()=>db.close());
  assert.equal(db.prepare('select attempts from research where candidate=?').get(claimed[2]).attempts,2);
  assert.ok(results.every(r=>r.liveCredit===0));
});
test('expired workers and changed source evidence cannot commit a packet',t=>{
  const p=setup(t),db=openQueue(p.database);t.after(()=>db.close());
  reconcile(db,state,[],edition,revision);
  const first=claim(db,edition,100,20),second=claim(db,edition,120,20);
  assert.equal(finish(db,first,notes[0],121),false);
  assert.throws(()=>finish(db,second,{...notes[0],eventKey:'different'},121),/unverified/);
  assert.equal(finish(db,second,notes[0],121),true);
});
test('reader excludes assigned candidates, changed identities and older editions',()=>{
  const packets=notes.map(n=>({lead:lead(n),review:n,decision:n.decision,edition,liveCredit:0}));
  const lines=packets.map(p=>'time CUAI_PREP_PACKET '+JSON.stringify(p));
  const log=lines.concat('time CUAI_PREP_COMPLETE '+JSON.stringify({count:9,edition,revision,liveCredit:0})).join('\n');
  const live=structuredClone(state);live.current.regularPublicationSlots.push({evidence:{articleSelection:records[0]}});
  live.current.discoveryCoverage.candidateInventory[2].sourcePublishedAt='2025-10-01';
  const out=selectPackets(log,live,{articles:[records[3]]});
  assert.equal(out.length,6);
  assert.equal(out.filter(p=>p.priority==='backup-qualified').length,3);
  live.current.date='2026-12-02';assert.deepEqual(selectPackets(log,live,{articles:[]}),[]);
});
test('unreviewed sources get a real bounded read or an actionable browser handoff',async()=>{
  const seen=[];
  const fetchPage=async url=>{seen.push(url.href);return new Response('<html><title>Publisher update</title></html>',{headers:{'content-type':'text/html'}});};
  const first=await sourceReview(records[0],{request:fetchPage,domains:['cuinsight.com']});
  assert.equal(first.sourceTitle,'Publisher update');assert.equal(first.decision,'needs-editorial-review');
  const other=await sourceReview({...records[0],sourceUrl:'https://unregistered.example/a'},{request:fetchPage,domains:['cuinsight.com']});
  assert.equal(other.decision,'needs-source-read');assert.equal(seen.length,1);
  const redirect=async()=>new Response(null,{status:302,headers:{location:'http://localhost/'}}); 
  assert.equal((await sourceReview(records[0],{request:redirect,domains:['cuinsight.com']})).decision,'needs-source-read');
});
