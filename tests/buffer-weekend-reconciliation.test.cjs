const test = require('node:test');
const assert = require('node:assert/strict');
const {checkWeekendSent} = require('../lib/buffer-weekend-reconciliation.cjs');
const seen = '2026-12-05T17:30:02Z';
const item = {platform:'linkedin', status:'scheduled', id:'slot', postId:'provider-id', channelId:'company',
  channelName:'News', articleUrl:'article', distributionUrl:'tagged', scheduledFor:'2026-12-05T17:30:00Z'};
const post = {...item, itemId:item.id, externalLink:'https://www.linkedin.com/feed/update/urn:li:share:123', sentAt:seen};
async function run(posts, status=200) {
  const calls=[];
  const response={status,data:{ok:status===200,channel:{id:'company',name:'News'},posts}};
  const result=await checkWeekendSent({readBuffer:async()=>{calls.push('read');return response;},
    saveBuffer:()=>calls.push('save'),reconcileSent:async()=>{calls.push('reconcile');return posts[0]===post?1:0;},
    queue:{items:[item]},now:Date.parse('2026-12-05T17:45:00Z')});
  return {result,calls};
}
test('weekend delivery check reconciles a sent receipt or surfaces an unresolved slot with zero sends',async()=>{
  assert.deepEqual(await run([post]),{result:{reconciled:1,outstanding:[],error:null},calls:['read','save','reconcile']});
  for (const records of [[],[{...post,postId:'another'}],[{...post,externalLink:null}],[{...post,distributionUrl:'wrong'}]]) {
    const check=await run(records);
    assert.deepEqual(check.result.outstanding,['slot']);
    assert.equal(check.result.error,'past_due_linkedin_delivery_unverified');
  }
  assert.deepEqual((await run([],503)).calls,['read','save']);
});
