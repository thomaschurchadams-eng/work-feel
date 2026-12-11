'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const guards = require('../lib/daily-cycle-guards.cjs');
const rules = require('../automation/publishing-rules.json');
const baseRevision = '75acd4e1f493047defab8122e1444985741309e3';
const approval = 'tom-2026-12-11-website-supplement';
const time = '2026-12-11T15:00:00Z';
const receipt = 'https://github.com/thomaschurchadams-eng/work-feel/issues/160#issuecomment-7619528935';
const source = {"candidateId":"first-tech-temenos-loan-origination","eventKey":"first-tech-temenos-loan-origination","sourceUrl":"https://www.temenos.com/press_release/first-technology-federal-credit-union-selects-temenos-to-modernize-lending-platform/","sourcePublishedAt":"2026-12-10"};
const state = JSON.parse(execFileSync('git',['show',baseRevision+':automation/daily-cycle-state.json'],{encoding:'utf8',maxBuffer:32*1024*1024}));
function snapshot(current) {
  const { alertCount, afternoonSupplement, ...rest } = structuredClone(current);
  rest.publications = rest.publications.filter(row => row.type === 'article');
  return rest;
}
function prepared() {
  const item = structuredClone(state);
  item.current.afternoonSupplement = { approval, owner:'daily-publisher', closedMorningReceipt:receipt, openedAt:time, morningSnapshot:snapshot(state.current), candidateInventory:[source] };
  item.current.regularPublicationSlots[7] = {slot:8,status:'prepared',accountableOwner:'daily-publisher',nextReviewAt:time,candidateTitle:'First Tech loan origination selection',url:'https://creditunionainews.com/news/first-tech-temenos-loan-origination.html',evidence:{articleSelection:source,afternoonSupplement:{approval,preparedAt:time}}};
  return item;
}
test('December 11 supplements the exact seven original articles within its dated grant', () => {
  assert.equal(guards.inspectAfternoonSourceInventory(state.current,[source],time).approval,approval);
  assert.doesNotThrow(()=>guards.validateStatePreservation(state,prepared(),rules));
  for (const invalid of ['2026-12-11T13:59:00Z','2026-12-12T05:00:00Z']) assert.throws(()=>guards.inspectAfternoonSourceInventory(state.current,[source],invalid), /window is not open/);
  const changed=prepared(); changed.current.afternoonSupplement.morningSnapshot.shortfall.live=10;
  assert.throws(()=>guards.validateStatePreservation(state,changed,rules),/immutable/);
  const missing=prepared(); delete missing.current.afternoonSupplement;
  assert.throws(()=>guards.validateStatePreservation(state,missing,rules));
  const dup=state.current.discoveryCoverage.candidateInventory[0];
  assert.throws(()=>guards.inspectAfternoonSourceInventory(state.current,[dup],time),/repeats a frozen/);
});
