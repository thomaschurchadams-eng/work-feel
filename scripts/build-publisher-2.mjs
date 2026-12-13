// Run in a clean, pinned checkout. Input stays outside the public repository.
import fs from 'node:fs';
import { Buffer } from 'node:buffer';
import path from 'node:path';
import { compile, digest, imagePath, ledgerPath } from './publisher-2.mjs';
import assert from 'node:assert/strict';

function reviewedHash(packet) {
  const sorted = value => Array.isArray(value) ? value.map(sorted) : value && typeof value === 'object'
    ? Object.fromEntries(Object.keys(value).sort().map(key => [key, sorted(value[key])])) : value;
  return digest(JSON.stringify(sorted(packet)));
}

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
    assert.equal(reviewedHash(packet),approval.packet_sha256,'Reviewed packet changed');
    const item = { id, event:seen.event_key, desk:seen.desk, reviewed:approval.packet_sha256,
      headline:packet.headline, deck:packet.deck, paragraphs:packet.paragraphs, beat:packet.beat,
      audience:packet.audience, takeaway:packet.takeaway,
      sources:packet.sources.map(({publisher,date,url})=>({publisher,date,url})) };
    if(release.artwork_only){
      assert.ok(item.desk==='News' && projection.visuals[id] && release.parents?.[id],'Missing artwork or published parent');
      item.artworkOnly=true;
      item.parent=release.parents[id];
    }else if(approval.type==='correction_reviewed' && release.parents?.[id]){
      item.parent=release.parents[id];
      item.notice=approval.notice;
    }
    if(item.desk==='Alert'){
      item.action=packet.action;
      item.urgency=packet.urgency;
      if (packet.timing) {
        const {kind,date,checkedOn,endsAt,timeLabel,change,sourceIndex}=packet.timing;
        item.timing={kind,date,checkedOn};
        if (endsAt) item.timing.endsAt=endsAt;
        if (timeLabel) item.timing.timeLabel=timeLabel;
        if (change) item.timing.change=change;
        if (sourceIndex !== undefined) item.timing.sourceIndex=sourceIndex;
      }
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

// This sheet compares every reviewed News packet in the edition, including earlier
// batches. It is private review evidence and never enters compile() or the public ledger.
export function editionReview(journal, selected, ledgerStories = []) {
  const easternDate = new Intl.DateTimeFormat('sv-SE', {timeZone: 'America/New_York'});
  const reviewed = new Map(ledgerStories
    .filter(story => story.desk === 'News' && easternDate.format(new Date(story.original)) === journal.date)
    .map(story => [story.id, story.reviewed]));
  for (const [id, revision] of Object.entries(selected)) reviewed.set(id, revision);
  const stories = new Map();
  for (const event of journal.events) {
    if (event.type === 'seen' && event.desk === 'News') {
      stories.set(event.story, {});
    }
    const story = stories.get(event.story);
    if (!story) continue;
    if (event.packet) story.latestPacket = event.packet;
    if (['reviewed', 'correction_reviewed'].includes(event.type) &&
        reviewed.has(event.story) && event.packet_sha256 === reviewed.get(event.story) &&
        story.latestPacket && reviewedHash(story.latestPacket) === event.packet_sha256) {
      story.approvedPacket = story.latestPacket;
    }
  }
  const rows = [];
  const phrases = new Map();
  const paragraphCounts = {};
  const sourceCounts = {};
  for (const [id, revision] of reviewed) {
    const packet = stories.get(id)?.approvedPacket;
    if (!packet || !Array.isArray(packet.paragraphs) || !packet.paragraphs.length) continue;
    const opening = packet.paragraphs[0];
    const ending = packet.paragraphs.at(-1);
    const sources = Array.isArray(packet.sources) ? packet.sources.filter(Boolean)
      .map(({publisher, date, url}) => ({publisher, date, url})) : [];
    rows.push({
      id, revision, headline: packet.headline, deck: packet.deck,
      opening, ending, takeaway: packet.takeaway, paragraph_count: packet.paragraphs.length,
      sources
    });
    paragraphCounts[packet.paragraphs.length] = (paragraphCounts[packet.paragraphs.length] || 0) + 1;
    sourceCounts[sources.length] = (sourceCounts[sources.length] || 0) + 1;
    // Exact wording is a prompt for an editor. Shared terminology is often appropriate.
    for (const [location, copy] of Object.entries({opening, ending, takeaway: packet.takeaway})) {
      const words = String(copy || '').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
      const length = 6;
      for (let i = 0; i + length <= words.length; i++) {
        const key = location + '|' + words.slice(i, i + length).join(' ');
        if (!phrases.has(key)) phrases.set(key, new Set());
        phrases.get(key).add(id);
      }
    }
  }
  // Keep one example per field and set of stories, even for a repeated full paragraph.
  const examples = new Map();
  for (const [key, ids] of phrases) {
    if (ids.size < 2) continue;
    const [location, wording] = key.split('|');
    const group = JSON.stringify([location, ...ids]);
    if (!examples.has(group)) examples.set(group, {location, wording, stories: [...ids]});
  }
  return {
    edition: journal.date, paragraph_counts: paragraphCounts, source_counts: sourceCounts,
    rows, repeated_wording: [...examples.values()]
  };
}

// Diagnostics only. Preserve order, check against the deployed archive and
// previously accepted stories, and never write a silently shortened release.
export function preflight(input, read) {
  const accepted=[], held=[];
  let lastAccepted;
  assert.equal(input.journal.mode,'ordinary');
  const ids=input.release.ids;
  assert.ok(Array.isArray(ids) && ids.length>0);
  const desks=new Set(input.journal.events.filter(x=>x.type==='seen' && ids.includes(x.story)).map(x=>x.desk));
  assert.equal(desks.size,1,'Separate News and Alerts');
  for(const id of ids){
    try {
      lastAccepted = prepare({...input,release:{...input.release,ids:[...accepted,id]}},read);
      accepted.push(id);
    } catch(error) {
      if(error.code && error.code!=='ERR_ASSERTION') throw error;
      held.push({id,reason:error.message.slice(0,180)});
    }
  }
  const result = {accepted,held};
  if (desks.has('News')) {
    const ledgerStories = lastAccepted ? JSON.parse(lastAccepted[ledgerPath]).stories : [];
    result.edition_review = editionReview(input.journal, input.projection?.reviewed || {}, ledgerStories);
  }
  return result;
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
