'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {execFileSync} = require('node:child_process');
const {runEdition} = require('./run-edition.cjs');
const read = file => JSON.parse(fs.readFileSync(file,'utf8'));
const privateDir = '.publisher-preparation';
const state = read('automation/daily-cycle-state.json');
const day = state.current;
const today = new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const ready = today === day.date && day.status === 'in-progress' && day.discoveryCoverage?.completeCoverage === true && Array.isArray(day.candidateEvaluations);
const revision = execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const reviews = 'automation/publisher-preparation/reviews/' + today + '.json';
const notes = fs.existsSync(reviews) ? fs.readFileSync(reviews) : Buffer.alloc(0);
const hash = crypto.createHash('sha256').update(JSON.stringify([day.date,day.discoveryCoverage?.candidateInventory,day.candidateEvaluations])).update(notes).digest('hex');
async function main() {
  fs.mkdirSync(privateDir,{recursive:true});
  if (process.argv[2] === 'identify') {
    fs.appendFileSync(process.env.GITHUB_OUTPUT,'ready='+ready+'\nedition='+today+'\nkey='+hash+'\n');
    return;
  }
  if (!ready) return;
  const coverage = read('automation/coverage-ledger.json').articles;
  const startedAt = new Date().toISOString();
  const events = [];
  const receipts = await runEdition({database:path.join(privateDir,'queue.sqlite'),state,coverage,edition:today,revision,reviews,
    onEvent: event => events.push(event)});
  const timing = {startedAt,finishedAt:new Date().toISOString(),peakSimultaneousClaims:Math.max(0,...events.map(e=>e.simultaneousClaims)),
    newReceipts:events.filter(e=>e.stage==='recorded').length};
  const rank = new Map(day.candidateEvaluations.map(item=>[item.candidateId,item.status]));
  const packets = receipts.map(receipt=>({...receipt,priority:rank.get(receipt.lead.candidateId)}));
  const result = {edition:today,revision,workerLimit:3,owner:'daily-publisher',liveCredit:0,timing,events,packets};
  fs.writeFileSync(path.join(privateDir,'manifest.json'),JSON.stringify(result,null,2)+'\n');
  // The existing publisher can read job logs even when artifact downloads are unavailable.
  console.log('CUAI_PREP_TIMING '+JSON.stringify(timing));
  for (const packet of packets) console.log('CUAI_PREP_PACKET '+JSON.stringify(packet));
  console.log('CUAI_PREP_COMPLETE '+JSON.stringify({edition:today,revision,count:packets.length,liveCredit:0}));
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
