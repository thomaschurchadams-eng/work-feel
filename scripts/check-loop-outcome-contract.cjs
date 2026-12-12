#!/usr/bin/env node
// Read-only consistency guard: policy alignment is not live activation or delivery proof.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function inspect(root=path.resolve(__dirname,'..')){
 const read=(p)=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
 const config=read('automation/loop-outcome-contract.json');
 const rules=read('automation/publishing-rules.json'),social=read('automation/media-policy.json');
 assert.equal(config.schemaVersion,1);assert.equal(config.authority.noNewAuthority,true);
 const news=config.cases.news,linkedin=config.cases.linkedin,ev=config.cases.evolution,a=config.cases.audience;
 assert.equal(news.dailyTarget,rules.standardCycle.morningArticleCycle.dailyTargetAndMaximum,'News per-day target drift');
 assert.equal(news.weeklyOuterMaximum,rules.standardCycle.morningArticleCycle.weeklyMaximum,'News weekly maximum drift');
 assert.equal(news.consecutiveDayReliabilityTarget,7);
 assert.equal(news.everyDayCheck,true);assert.equal(news.requiresWeekend,true);
 assert.equal(linkedin.weeklyQualifiedPublicTarget,rules.weeklyTargets.linkedinPosts,'LinkedIn weekly goal drift');
 assert.equal(linkedin.maximumPerEasternDay,social.distribution.maximumPerDay,'LinkedIn daily cap drift');
 assert.equal(linkedin.maximumPerMondaySundayWeek,social.distribution.maximumPerWeek,'LinkedIn weekly cap drift');
 assert.equal(linkedin.noFiller,true);assert.equal(ev.weeklyRecommendations,3);
 assert.equal(ev.routineUseRequiresComparableJobs,2);assert.equal(ev.noWeeklyInstallQuota,true);
 assert.deepEqual(a.monthlyTargets.map(x=>[x.date,x.activeUsers,x.searchClicks]),[['2026-12-31',3000,200],['2027-01-31',4000,300],['2027-02-28',5000,450]]);
 assert.equal(a.fridayCheckpoints.length,12);let prev='';
 for(const p of a.fridayCheckpoints){assert.match(p.date,/^20\d\d-\d\d-\d\d$/);assert.ok(!prev||p.date>prev,'nonmonotonic Friday checkpoints');assert.ok(Number.isInteger(p.activeUsers)&&Number.isInteger(p.searchClicks));prev=p.date;}
 assert.equal(a.requiresCompleteComparableSourceWindows,true);assert.equal(a.unknownIsNotZero,true);
 assert.equal(config.crossLoop.automaticModelSwitchingAuthorized,false);
 assert.equal(config.crossLoop.automaticSpendingAuthorized,false);
 const goals=fs.readFileSync(path.join(root,'automation/agent-system/CUAI_GOALS.md'),'utf8');
 const cadence=fs.readFileSync(path.join(root,'automation/agent-system/CUAI_OUTPUT_CADENCE.md'),'utf8');
 assert.match(goals,/Approved operating scorecard — December 10, 2026/);
 assert.match(cadence,/Two distinct verification checkpoints/);
 return {result:'source-consistent',schemaVersion:config.schemaVersion,cases:Object.keys(config.cases),checkedTargets:4,taskConsumptionVerified:false,publicDeliveryVerified:false,recoveryVerified:false};
}
if(require.main===module){try{console.log(JSON.stringify(inspect(),null,2));}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={inspect};
