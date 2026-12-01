'use strict';
const path=require('node:path');
const fs=require('node:fs');
const {fork}=require('node:child_process');
const {once}=require('node:events');
const {setTimeout:delay}=require('node:timers/promises');
const {openQueue,reconcile}=require('./preparation.cjs');

async function runEdition({database, state, coverage, edition, revision, reviews, workers=3, onClaim, onEvent, leaseMs=60000}) {
  const db=openQueue(database);
  if (!Number.isInteger(workers) || workers < 1 || workers > 3) throw Error('one to three research workers required');
  const active=new Set();
  let workerError;
  const claimedByWorker=new Map();
  try {
    if (reconcile(db,state,coverage,edition,revision)==='older-delivery') return [];
    for (;;) {
      if (workerError) throw workerError;
      const now=Date.now();
      const available=db.prepare(`SELECT COUNT(*) AS n FROM research WHERE edition=? AND eligible=1
        AND receipt IS NULL AND (lease IS NULL OR until_ms<=?)`).get(edition,now).n;
      const count=Math.min(workers-active.size,available);
      for (let i=0;i<count;i++) {
        const child=fork(path.join(__dirname,'worker.cjs'),[database,edition,reviews],
          {silent:false,env:{...process.env,CUAI_RESEARCH_LEASE_MS:String(leaseMs)}});
        active.add(child);
        child.on('message',m=>{
          if (m.claimed) {
            claimedByWorker.set(child,m.claimed);
            onEvent?.({stage:'claimed',candidateId:m.claimed,simultaneousClaims:claimedByWorker.size,at:new Date().toISOString()});
            if (onClaim) onClaim(child,m); else child.send('finish');
          } else if (m.completed) {
            claimedByWorker.delete(child);
            onEvent?.({stage:'recorded',candidateId:m.completed,simultaneousClaims:claimedByWorker.size,at:new Date().toISOString()});
          }
        });
        child.once('exit',(code,signal)=>{
          active.delete(child);
          claimedByWorker.delete(child);
          if (code !== 0 && signal !== 'SIGKILL') workerError=new Error('Source worker failed; its unacknowledged claim remains recoverable.');
        });
      }
      const unfinished=db.prepare('SELECT COUNT(*) AS n FROM research WHERE edition=? AND eligible=1 AND receipt IS NULL').get(edition).n;
      if (!unfinished && !active.size) break;
      // A dead worker's claim becomes eligible without a new run or operator.
      if (active.size) {
        await Promise.race([...active].map(child=>once(child,'exit')));
      } else {
        const next=db.prepare('SELECT MIN(until_ms) AS t FROM research WHERE edition=? AND eligible=1 AND receipt IS NULL').get(edition).t;
        await delay(Math.max(10,Math.min(500,(next||now)-now)));
      }
    }
    return db.prepare('SELECT receipt FROM research WHERE edition=? AND eligible=1 ORDER BY priority').all(edition).map(r=>JSON.parse(r.receipt));
  } finally {
    for (const child of active) child.kill();
    db.close();
  }
}
module.exports={runEdition};
if (require.main===module) {
  const [database,stateFile,coverageFile,reviews,revision]=process.argv.slice(2);
  const read=file=>JSON.parse(fs.readFileSync(file));
  const state=read(stateFile);
  runEdition({database,state,coverage:read(coverageFile),edition:state.current.date,revision,reviews}).then(items=>{
    console.log(JSON.stringify(items,null,2));
  }).catch(e=>{console.error(e.message);process.exitCode=1;});
}
