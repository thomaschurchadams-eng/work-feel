// Run in a clean, pinned checkout. Input stays outside the public repository.
import fs from 'node:fs';
import { Buffer } from 'node:buffer';
import path from 'node:path';
import { compile, digest, imagePath } from './publisher-2.mjs';
import assert from 'node:assert/strict';

export function prepare(input, read) {
  const { journal, projection, search, visuals, release } = input;
  assert.equal(journal.date,projection.edition);
  assert.equal(journal.mode,'ordinary');
  const images = {};
  const items = release.ids.map(id=>{
    const rows = journal.events.filter(row=>row.story===id);
    const seen = rows.find(row=>row.type==='seen');
    const approval = rows.filter(row=>['reviewed','correction_reviewed'].includes(row.type)).pop();
    assert.ok(approval && approval.packet_sha256===projection.reviewed[id], 'Missing approval for '+id);
    const packet = rows.slice(0,rows.indexOf(approval)+1).filter(row=>row.packet).pop().packet;
    const sorted = obj => Array.isArray(obj) ? obj.map(sorted) : obj && typeof obj==='object' ?
        Object.fromEntries(Object.keys(obj).sort().map(k=>[k,sorted(obj[k])])) : obj;
    assert.equal(digest(JSON.stringify(sorted(packet))),approval.packet_sha256,'Reviewed packet changed');
    const item = { id, event:seen.event_key, desk:seen.desk, reviewed:approval.packet_sha256,
      headline:packet.headline, deck:packet.deck, paragraphs:packet.paragraphs, beat:packet.beat,
      audience:packet.audience, takeaway:packet.takeaway,
      sources:packet.sources.map(({publisher,date,url})=>({publisher,date,url})) };
    if(approval.type==='correction_reviewed' && release.parents?.[id]){
      item.parent=release.parents[id];
      item.notice=approval.notice;
    }
    if(item.desk==='Alert'){
      item.action=packet.action;
      item.urgency=packet.urgency;
      const exception=approval.urgent_exception;
      if(exception) item.exception={source:exception.source_url,trigger:exception.deadline_or_trigger,reason:exception.reason};
    }else{
      const meta=projection.search_analytics.ready[id];
      assert.ok(meta && meta.revision===item.reviewed && search[id].revision===item.reviewed);
      assert.equal(meta.stable_story_id,id);
      Object.assign(item,{path:meta.path,attributes:meta.body_attributes,description:meta.description,
        topics:search[id].topics,related:search[id].related.map(({path,anchor})=>({path,anchor}))});
      const image=visuals[id];
      if(projection.visuals[id]){
        assert.equal(image.article_revision,item.reviewed);
        assert.equal(image.sha256,projection.visuals[id].sha256);
        const bytes=Buffer.from(image.webp,'base64');
        assert.equal(digest(bytes),image.sha256);
        assert.equal(bytes.toString('ascii',8,12),'WEBP');
        item.image={sha256:image.sha256,caption:image.caption,alt:image.alt,credit:image.credit};
        images[imagePath(item).slice(1)]=bytes;
      }
    }
    return item;
  });
  const batch={base:release.base,at:release.at,edition:release.edition,items};
  const files=compile(batch,read);
  return {...files,...images};
}

// Diagnostics only. Preserve order, check against the deployed archive and
// previously accepted stories, and never write a silently shortened release.
export function preflight(input, read) {
  const accepted=[], held=[];
  assert.equal(input.journal.mode,'ordinary');
  const ids=input.release.ids;
  assert.ok(Array.isArray(ids) && ids.length>0);
  const desks=new Set(input.journal.events.filter(x=>x.type==='seen' && ids.includes(x.story)).map(x=>x.desk));
  assert.equal(desks.size,1,'Separate News and Alerts');
  for(const id of ids){
    try {
      prepare({...input,release:{...input.release,ids:[...accepted,id]}},read);
      accepted.push(id);
    } catch(error) {
      if(error.code && error.code!=='ERR_ASSERTION') throw error;
      held.push({id,reason:error.message.slice(0,180)});
    }
  }
  return {accepted,held};
}

if (typeof process!=='undefined' && process.argv[1]?.endsWith('/build-publisher-2.mjs')) {
  const [input,output] = process.argv.slice(2);
  assert.ok(input && output, 'Usage: node scripts/build-publisher-2.mjs private-input.json empty-output-directory');
  const packet=JSON.parse(fs.readFileSync(input,'utf8'));
  const read=file=>fs.readFileSync(file,'utf8');
  if(output==='--check'){
    console.log(JSON.stringify(preflight(packet,read)));
    process.exit(0);
  }
  const files=prepare(packet,read);
  fs.mkdirSync(output,{recursive:true});
  assert.equal(fs.readdirSync(output).length,0,'Use an empty staging directory');
  for(const [file,value] of Object.entries(files)){
    const target=path.join(output,file);
    fs.mkdirSync(path.dirname(target),{recursive:true});
    fs.writeFileSync(target,value,{flag:'wx'});
  }
  console.log(JSON.stringify(Object.keys(files)));
}
