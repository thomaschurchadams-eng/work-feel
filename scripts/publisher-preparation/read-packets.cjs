'use strict';
const repo = 'thomaschurchadams-eng/work-feel';
function selectPackets(log, state, coverage) {
  const current = state.current;
  if (current.status !== 'in-progress') return [];
  const readLines = label => log.split(/\r?\n/).filter(line => line.includes(' '+label+' ') || line.startsWith(label+' '))
    .map(line => JSON.parse(line.slice(line.indexOf(label+' ')+label.length+1)));
  const [end] = readLines('CUAI_PREP_COMPLETE');
  if (!end || end.edition !== current.date) return [];
  const packets = readLines('CUAI_PREP_PACKET');
  if (end.count !== packets.length || !/^[a-f0-9]{40}$/.test(end.revision) || end.liveCredit !== 0) throw Error('incomplete parallel preparation');
  const slots = current.regularPublicationSlots || [];
  const used = [...coverage.articles,...slots.map(slot => slot.evidence?.articleSelection || {})];
  const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const events = new Set(used.map(r => norm(r.eventKey)));
  const urls = new Set(used.map(r => r.sourceUrl));
  const ids = new Set(slots.map(s => s.evidence?.articleSelection?.candidateId));
  const inventory = current.discoveryCoverage.candidateInventory;
  const out = [];
  for (const candidate of current.candidateEvaluations) {
    if (!['selected','qualified-pending-editorial-review','backup-qualified'].includes(candidate.status)) continue;
    const lead=inventory.find(r=>r.candidateId===candidate.candidateId);
    const packet=packets.find(p=>p.lead?.candidateId===candidate.candidateId);
    if (!lead || !packet || packet.edition!==current.date || packet.liveCredit!==0 ||
        packet.lead.eventKey!==lead.eventKey || packet.lead.sourceUrl!==lead.sourceUrl ||
        packet.lead.sourcePublishedAt!==lead.sourcePublishedAt || candidate.sourceUrl!==lead.sourceUrl ||
        candidate.sourcePublishedAt!==lead.sourcePublishedAt || ids.has(lead.candidateId) ||
        events.has(norm(lead.eventKey)) || urls.has(lead.sourceUrl)) continue;
    const review=packet.review;
    if (!review || packet.decision!==review.decision || review.eventKey!==lead.eventKey ||
        review.id!==lead.candidateId || review.frozenSource!==lead.sourceUrl ||
        review.inventoryDate!==lead.sourcePublishedAt || !review.sources?.includes(lead.sourceUrl)) continue;
    if (review.decision==='prepare' && review.sourceDate!==lead.sourcePublishedAt) continue;
    events.add(norm(lead.eventKey)); urls.add(lead.sourceUrl); ids.add(lead.candidateId);
    out.push({...packet,priority:candidate.status});
  }
  return out;
}
async function readPublisherPreparation({tools,state,coverage}) {
  function unpack(r) {
    let body=r.structuredContent ?? r.content;
    if (Array.isArray(body)) body=JSON.parse(body[0].text);
    body=body.structuredContent ?? body;
    if (!body.content) throw Error('publisher research read unavailable');
    return body.content;
  }
  const get=async p=>JSON.parse(unpack(await tools.mcp__codex_apps__github_fetch({url:'https://api.github.com/repos/'+repo+'/'+p})));
  const runs=await get('actions/runs?branch=main&event=push&per_page=80');
  for (const run of runs.workflow_runs.filter(r=>r.name==='CUAI parallel article preparation' && r.head_branch==='main' && r.conclusion==='success')) {
    if (Date.parse(run.created_at) < Date.parse(state.current.date+'T00:00:00Z')) break;
    const jobs=await get('actions/runs/'+run.id+'/jobs?per_page=10');
    const job=jobs.jobs.find(j=>j.name==='prepare' && j.conclusion==='success');
    if (!job) continue;
    const log=unpack(await tools.mcp__codex_apps__github_fetch_workflow_job_logs({repo_full_name:repo,job_id:job.id}));
    const packets=selectPackets(log,state,coverage);
    if (packets.length) return {run:run.id,job:job.id,packets,liveCredit:0};
  }
  return {packets:[],liveCredit:0};
}
module.exports={readPublisherPreparation,selectPackets};
