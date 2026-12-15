// Exercise new routes from memory only. No fixture is ever written into the site.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const {execFileSync} = require('node:child_process');

module.exports = async function verifyPublisher(browser, base, out) {
  const {compile, digest, ledgerPath, batchPath, imagePath} = await import('../../scripts/publisher-2.mjs');
  const origin = new URL(base).origin;
  assert.ok(['localhost','127.0.0.1'].includes(new URL(base).hostname));
  const read = file=>fs.readFileSync(file,'utf8');
  const original = {};
  const overlay = {};
  const source = file=>overlay[file] ?? read(file);
  const stamp = new Date().toISOString();
  const edition = new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(new Date(stamp));
  const baseSha = execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
  const make = n=>({
    id:'trial-story-'+n,event:'trial-event-'+n,desk:'News',path:'/news/trial-story-'+n+'.html',reviewed:digest(String(n)),
    headline:'Trial '+n+' examines a change in member service hours',deck:'The private test covers a change to the service schedule.',
    audience:'branch managers',beat:'Service operations',takeaway:'Verify the member notice against the branch calendar.',
    paragraphs:['The training calendar lists a change to member service hours.','This controlled exercise checks the article and its source.'],
    sources:[{url:'https://example.invalid/notice/'+n,date:edition,publisher:'Training calendar'}],
    description:'A desktop and mobile rehearsal of a change to the member service schedule.',topics:['Member service'],
    attributes:{'data-section':'news','data-editorial-function':'member-service','data-technology':'industry-development',
      'data-content-format':'reported-news','data-audience':'functional-leader','data-maturity':'practical-now'},
    related:[{path:'/news/ncua-q3-2026-loans-outpace-shares.html',anchor:'Quarterly data'},
      {path:'/news/first-tech-temenos-loan-origination.html',anchor:'Lending technology'}]
  });
  const news=Array.from({length:10},(_,n)=>make(n));
  const example=fs.readFileSync('assets/briefings/news.webp');
  news[0].image={sha256:digest(example),caption:'Training example',alt:'News briefing illustration',credit:'CUAI'};
  const samplePath=imagePath(news[0]).slice(1);
  // Exercise deadline priority even when the source tree already has an upcoming notice.
  const urgent={...make(11),desk:'Alert',action:'Confirm the branch contact.',urgency:'Before the training session opens.',
    timing:{kind:'deadline',date:edition,checkedOn:edition},exception:{source:'https://example.invalid/notice/11',trigger:'Before the training session opens.',reason:'Private deadline exercise.'}};
  const build=items=>compile({at:stamp,base:baseSha,edition,items},source);
  const routes=execFileSync('git',['ls-files','*.html'],{encoding:'utf8'}).trim().split('\n').filter(file=>
    !file.startsWith('tests/') && !file.startsWith('templates/') && !['subscribe.html','newsletter-log.html','news/article-template.html'].includes(file));
  for (const file of routes) original[file]=digest(fs.readFileSync(file));
  const response = {edition,baseSha,legacyRoutes:routes.length,checks:[]};
  const contexts=[];
  try{
    for(const width of [390,1440]){
      const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
      await context.addInitScript(()=>{window.CUAIInternalTraffic=true;});
      await context.route('**/*',async route=>{
        const url=new URL(route.request().url());
        if(url.origin!==origin) return route.abort();
        const file=url.pathname.slice(1) || 'index.html';
        if(file===samplePath) return route.fulfill({status:200,contentType:'image/webp',body:example});
        if(Object.hasOwn(overlay,file))return route.fulfill({status:200,contentType:file.endsWith('.js')?'application/javascript':'text/html; charset=utf-8',body:overlay[file]});
        return route.continue();
      });
      contexts.push({width,context,page:await context.newPage()});
    }
    // Exercise the real published edition before any synthetic overlay or example artwork is applied.
    const ledger = JSON.parse(read(ledgerPath)).stories.filter(s=>s.desk==='News');
    const easternDate = at=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(new Date(at));
    const latest = ledger.map(s=>easternDate(s.original)).sort().pop();
    const current = ledger.filter(s=>easternDate(s.original)===latest);
    for (const {page,width} of contexts) {
      for (const route of ['/','/news.html']) {
        await page.goto(origin+route);
        const front = page.locator('#daily-edition');
        assert.equal(await front.locator('.edition-lead').count(),1);
        assert.equal(await front.locator('.edition-support').count(),Math.min(2,current.length-1));
        assert.equal(await front.locator('.edition-card').count(),Math.max(0,current.length-3));
        const columns = await front.locator('.edition-upper').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length);
        assert.equal(columns,width===390 || current.length===1 ? 1 : 2);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
        for (const img of await front.locator('img').all()) {
          await img.scrollIntoViewIfNeeded();
          await img.evaluate(el=>el.decode());
          assert.ok(await img.evaluate(el=>el.naturalWidth>0 && el.alt && getComputedStyle(el).objectFit==='contain'));
        }
        assert.equal(await front.locator('img').count(),current.filter(s=>s.visual).length);
        await front.locator('.edition-upper').screenshot({path:path.join(out,'edition-'+(route==='/'?'home':'news')+'-'+width+'.png')});
        for (const row of current) {
          await front.locator('a[href="'+row.path+'"]').click();
          const full=page.locator('#read-'+row.id);
          assert.ok(await full.isVisible());
          assert.equal(new URL(page.url()).hash,'#read-'+row.id);
          assert.equal(await full.locator('header h2').innerText(),row.headline);
          assert.equal(await full.getAttribute('data-revision'),String(row.revision));
          assert.ok(await full.locator('.article-body > p').count()>=2);
          if (row.visual) assert.ok((await full.locator('figcaption').innerText()).includes(' · '));
          await full.locator('.edition-canonical').click();
          assert.equal(new URL(page.url()).pathname,row.path);
          assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://creditunionainews.com'+row.path);
          await page.goto(origin+route);
        }
        response.checks.push({width,route,liveEdition:latest,articles:current.length});
      }
    }
    assert.throws(()=>build([{...news[0],sources:[]}]));

    const alertOnly=build([urgent]);
    assert.deepEqual(Object.keys(alertOnly).sort(),['assets/app.js',batchPath,ledgerPath].sort());
    Object.assign(overlay,alertOnly);
    // Yesterday's date-only deadlines can still be current before noon UTC.
    // Exercise the synthetic same-day deadline after that window on both readers.
    const exerciseTime = new Date(Math.max(Date.parse(stamp), Date.parse(edition+'T18:00:00Z')));
    for(const {page} of contexts){
      await page.clock.setFixedTime(exerciseTime);
      await page.goto(base);
      const anchor='/alerts/#'+urgent.id;
      await page.locator('#latest-alert a[href="'+anchor+'"]').first().waitFor({timeout:5000});
      assert.ok(await page.locator('#alerts-ticker a[href="'+anchor+'"]').count());
      await page.locator('#latest-alert a[href="'+anchor+'"]').first().click();
      await page.locator('#'+urgent.id).waitFor({timeout:5000});
      assert.ok((await page.locator('#'+urgent.id).innerText()).includes(urgent.action));
    }
    response.urgentDuringNewsHold=true;
    await require('./publisher-2-transaction.cjs')(compile,news,urgent,edition,stamp,samplePath,example);
    const changes=build(news);
    assert.ok(!Object.keys(changes).some(f=>/^(money|local)\//.test(f)));
    Object.assign(overlay,changes);
    assert.throws(()=>build(news),'A repeated release was accepted');
    const hiddenRoutes=routes.filter(file=>!['news.html','index.html'].includes(file));
    const checkPreserved = async () => {
      for(const file of hiddenRoutes)assert.equal(digest(source(file)),original[file],file);
      for (const file of ['index.html','news.html']){
        const current = read(file);
        const region = /<!-- edition:start -->([\s\S]*?)<!-- edition:end -->/;
        const edition = current.match(region);
        assert.ok(edition, 'Missing previous daily edition');
        const updated = source(file);
        const retained = updated.replace(region, '');
        for (const match of current.replace(region, '').matchAll(/href="([^"]+)"/g)) {
          assert.ok(retained.includes(match[0]), 'Lost '+match[1]);
        }
        // The next edition can replace a chart and its citation. Every
        // former lead and supporting story must still be reachable below it.
        for (const match of edition[1].split('</section>')[0].matchAll(/href="(\/news\/[^"#?]+\.html)"/g)) {
          assert.ok(retained.includes(match[0]), 'Former edition story lost from archive: '+match[1]);
        }
      }
    };
    const walkArchive = async label => {
      const inventory=[];
      // Fetch the actual retained routes through loopback. Inspect injected entry pages
      // through the same in-memory browser route used to exercise edition delivery.
      const request=contexts[0].context.request;
      for(let start=0; start<routes.length; start+=6){
        const rows=await Promise.all(routes.slice(start,start+6).map(async file=>{
          const url=new URL('/'+file.replace(/(^|\/)index\.html$/,'$1'),origin).href;
          const result=await request.get(url,{maxRedirects:0});
          assert.equal(result.status(),200,url);
          assert.equal(result.url(),url);
          const body=await result.body();
          assert.equal(digest(body),original[file],url);
          await result.dispose();
          const html=source(file);
          const extract=(content,re)=>content.match(re)?.[1] || null;
          const canonical=/<link[^>]+rel=["']canonical["'][^>]*href=["']([^"']+)/i;
          const heading=/<h1[^>]*>([^]*?)<\/h1>/i;
          assert.equal(extract(html,canonical),extract(read(file),canonical),url);
          if(file==='index.html'||file==='news.html'){
            // Only these two headings rotate. Match the first story for this
            // Eastern edition, including an earlier group on a refill day.
            const first=JSON.parse(source(ledgerPath)).stories.find(s=>s.desk==='News' &&
              new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(new Date(s.original))===edition);
            assert.ok(first,'Expected an edition lead');
            const title=first.headline.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
              .replaceAll('"','&quot;').replaceAll("'",'&#39;');
            assert.equal(extract(html,heading),'<a href="'+first.path+'">'+title+'</a>',url);
            assert.equal((html.match(/<h1\b/g)||[]).length,1,url);
            assert.ok(html.includes('<time datetime="'+edition+'">'),url);
            assert.ok(html.includes('<title>'+extract(read(file),/<title>(.*?)<\/title>/)+'</title>'),url);
          }else{
            assert.equal(extract(html,heading),extract(read(file),heading),url);
          }
          return {url,status:200,canonical:extract(html,canonical),heading:extract(html,heading),hash:digest(html)};
        }));
        inventory.push(...rows);
      }
      fs.writeFileSync(path.join(out,'publisher-2-'+label+'.json'),JSON.stringify(inventory,null,2));
      return digest(JSON.stringify(inventory));
    };
    await checkPreserved();
    await walkArchive('candidate');
    for(const {width,page} of contexts) {
      await page.goto(base);
      assert.equal(await page.locator('[data-publisher-story^="trial-story-"]').count(),10);
      for(const item of news) {
        const link=page.locator('#daily-edition a[href="'+item.path+'"]');
        assert.equal(await link.innerText(),item.headline);
        assert.ok(await link.isVisible());
      }
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await page.locator('.home-archive summary').click();
      await page.locator('[data-publisher-story="'+news[0].id+'"] a').click();
      for(const item of news){
        await page.goto(origin+'/news.html');
        const entry=page.locator('#daily-edition a[href="'+item.path+'"]');
        assert.equal(await entry.innerText(),item.headline);
        await entry.click();
        const full=page.locator('#read-'+item.id);
        assert.equal(await full.locator('header h2').innerText(),item.headline);
        await full.locator('.edition-canonical').click();
        assert.equal(await page.locator('h1').innerText(),item.headline);
        if(item.image)assert.ok(await page.locator('.article-hero').evaluate(i=>{
          const box=i.getBoundingClientRect();
          return i.complete && i.naturalWidth>0 && box.left>=0 && box.right<=innerWidth+1;
        }));
        assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://creditunionainews.com'+item.path);
        assert.equal(await page.locator('.article-body p').first().innerText(),item.paragraphs[0]);
        assert.equal(await page.locator('script[src="/assets/measurement-bootstrap.js"]').count(),1);
        assert.equal(await page.locator('script[src*="googletagmanager"]').count(),0);
        for(const target of ['/money/','/local/','/sponsorships/','/about.html'])assert.ok(await page.locator('a[href="'+target+'"]').count(),target);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
        assert.ok(source('sitemap.xml').includes(item.path) && source('news-sitemap.xml').includes(item.path));
      }
      await page.screenshot({path:path.join(out,'publisher-2-article-'+width+'.png'),fullPage:true});
      response.checks.push({width,fullJourneys:news.length});
    }
    const replacement={...news[0],artworkOnly:true,parent:1,image:{...news[0].image,sha256:digest('replacement artwork')}};
    const repair=items=>compile({edition,base:baseSha,at:new Date(Date.parse(stamp)+1000).toISOString(),items},source);
    const artwork=JSON.parse(repair([replacement])[ledgerPath]).stories.find(row=>row.id===replacement.id);
    assert.equal(artwork.original,stamp);
    assert.equal(artwork.revision,2);
    assert.deepEqual(artwork.corrections,[]);
    assert.throws(()=>repair([{...replacement,paragraphs:['Different facts.',...replacement.paragraphs.slice(1)]}]));
    assert.throws(()=>repair([{...replacement,parent:0}]));
    assert.throws(()=>repair([{...replacement,image:news[0].image}]));
    const amend={...news[0],parent:1,notice:'The training calendar now has a new time.',reviewed:digest('corrected'),
      paragraphs:['The corrected notice confirms the time.',news[0].paragraphs[1]]};
    const edit=compile({edition,base:baseSha,at:new Date().toISOString(),items:[amend]},source);
    // A correction now changes the complete copy inside both entry pages.
    // The uncorrected edition cannot be the reference for a successful switchback.
    const amendedArticle=new RegExp('<article class="edition-full" id="read-'+amend.id+'"[^]*?</article>');
    for (const file of ['index.html','news.html']) {
      const previous=source(file);
      assert.equal(previous.match(amendedArticle)?.length,1);
      assert.ok(edit[file].match(amendedArticle)?.[0].includes(amend.notice));
      assert.equal(previous.replace(amendedArticle,''),edit[file].replace(amendedArticle,''));
    }
    Object.assign(overlay,edit);
    const resumed=JSON.parse(source(ledgerPath)).stories.filter(s=>s.id===amend.id);
    assert.equal(resumed.length,1);
    assert.equal(resumed[0].original,stamp);
    assert.equal(resumed[0].revision,2);
    assert.throws(()=>build([amend]));
    // Return to the original shell while retaining all accepted content and current desk versions.
    const journal = [alertOnly,changes,edit].map(fileSet=>JSON.stringify(fileSet));
    const heldDigest = digest(source(ledgerPath));
    const correctedInventory=await walkArchive('accepted-correction');
    for(const name of Object.keys(overlay)) delete overlay[name];
    assert.ok(!source(ledgerPath).includes(amend.id));
    for(const change of journal) Object.assign(overlay,JSON.parse(change));
    assert.equal(digest(source(ledgerPath)),heldDigest);
    assert.throws(()=>build(news));
    const restored = overlay;
    for (const item of news) assert.ok(restored[item.path.slice(1)].includes(item.headline));
    await checkPreserved();
    for(const {page} of contexts) {
      await page.goto(base);
      await page.locator('#latest-alert a[href="/alerts/#'+urgent.id+'"]').first().waitFor({timeout:5000});
      assert.equal(await page.locator('[data-publisher-story^="trial-story-"]').count(),10);
      await page.locator('#daily-edition a[href="'+amend.path+'"]').click();
      const corrected=page.locator('#read-'+amend.id);
      assert.ok((await corrected.locator('.correction-notice').innerText()).includes(amend.notice));
      assert.equal(await corrected.locator('.article-body > p').first().innerText(),amend.paragraphs[0]);
      await corrected.locator('.edition-canonical').click();
      assert.ok((await page.locator('.correction-notice').innerText()).includes(amend.notice));
      assert.equal(await page.locator('.article-body p').first().innerText(),amend.paragraphs[0]);
    }
    assert.equal(await walkArchive('switchback'),correctedInventory);
    response.verifiedCorrectionAndReplay=true;
    response.unchangedSourcePages=hiddenRoutes.length;
    fs.writeFileSync(path.join(out,'publisher-2-review.json'),JSON.stringify(response,null,2));
    console.log('Publisher 2.0 exercised ten standalone News routes, an independent Alert and a correction; preserved '+hiddenRoutes.length+' existing source pages.');
  }finally{
    for(const {context} of contexts) await context.close();
  }
};
