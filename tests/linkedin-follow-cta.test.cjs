const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');
const source=fs.readFileSync('assets/app.js','utf8');
function fixture({mobile=false,internal=false,webdriver=false,local=false}={}){
 const events=[],observers=[],links=['navigation','home_hero','article_end','footer_reader'].map(placement=>({dataset:{linkedinPlacement:placement},listeners:{},addEventListener(k,fn){this.listeners[k]=fn;}}));
 const document={visibilityState:'visible',body:{classList:{contains:c=>c==='page-home'}},querySelectorAll:()=>links};
 const window={CUAIInternalTraffic:internal,location:{hostname:'creditunionainews.com'},localStorage:{getItem:()=>local?'true':null},gtag:(...args)=>events.push(args),matchMedia:()=>({matches:mobile})};
 const code=source.slice(source.indexOf('    const sendEvent ='),source.indexOf('    // House promotion'));
 vm.runInNewContext(code,{window,document,navigator:{webdriver},IntersectionObserver:class{constructor(callback){this.callback=callback;observers.push(this);}observe(link){this.link=link;}}});
 return{events,observers,links,document};
}
test('follow exposure requires 50% visibility; deduplicated per placement; clicks remain intent',()=>{const f=fixture();const o=f.observers[0];o.callback([{isIntersecting:false,intersectionRatio:0}]);o.callback([{isIntersecting:true,intersectionRatio:.49}]);assert.equal(f.events.length,0);o.callback([{isIntersecting:true,intersectionRatio:.5}]);o.callback([{isIntersecting:true,intersectionRatio:1}]);f.links[0].listeners.click();assert.equal(f.events.length,2);assert.equal(f.events[0][1],'linkedin_follow_cta_view');assert.equal(f.events[1][1],'linkedin_follow_cta_click');assert.equal(f.events[0][2].placement,'header');assert.deepEqual(Object.keys(f.events[0][2]).sort(),['measurement_version','page_type','placement','variant']);});
test('mobile closed navigation does not get a view; open gets mobile placement',()=>{const f=fixture({mobile:true});assert.equal(f.events.length,0);f.observers[0].callback([{isIntersecting:true,intersectionRatio:1}]);assert.equal(f.events[0][2].placement,'mobile_menu');});
test('hidden tabs and internal/bot/local-storage checks cannot become reader demand',()=>{const f=fixture();f.document.visibilityState='hidden';f.observers[0].callback([{isIntersecting:true,intersectionRatio:1}]);assert.equal(f.events.length,0);for(const config of [{internal:true},{webdriver:true},{local:true}]){const x=fixture(config);x.links[0].listeners.click();x.observers[0].callback([{isIntersecting:true,intersectionRatio:1}]);assert.equal(x.events.length,0);}});
test('LinkedIn and reading reminders describe their destinations',()=>{
 const home=fs.readFileSync('index.html','utf8');
 assert.match(home,/data-linkedin-placement="home_hero"/);
 assert.match(source,/data-linkedin-placement="footer_reader" href="https:\/\/www.linkedin.com\/company\/creditunionai-news\/"/);
 assert.match(source,/link.href = '\/newsletter.html#reminder-title'/);
 assert.match(source,/link.textContent = 'Set a reading reminder'/);
 assert.match(source,/Report a correction/);
 assert.match(source,/cuai-house-commercial/);
});

test('follow promos never inflate generic outbound or editorial source events',()=>assert.ok(source.includes("!link.hasAttribute('data-linkedin-placement')")));
