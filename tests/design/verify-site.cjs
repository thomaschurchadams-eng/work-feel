const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright-core');
const { launchOptions, revision, cachePath, cacheSnapshot } = require('../../lib/browser-readiness.cjs');
const { reviewRoutes } = require('../../lib/design-review-routes.cjs');
const axePath = require.resolve('axe-core/axe.min.js');
const contract = require('./contracts.json');
const caiBannerPlan = require('../../automation/cai-banner-experiment.json');
const root = path.resolve(__dirname, '../..');
const out = path.join(root, 'design-results');
fs.mkdirSync(out, { recursive: true });

async function serve() {
  const types = { '.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.png':'image/png', '.jpg':'image/jpeg', '.svg':'image/svg+xml', '.m4a':'audio/mp4' };
  const server = http.createServer((req, res) => {
    let file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
    if (!file.startsWith(root + path.sep) && file !== root) { res.writeHead(403).end(); return; }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404).end(); return; }
    res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return { server, url: `http://127.0.0.1:${server.address().port}` };
}

(async () => {
  const routes = reviewRoutes(root, contract.routes);
  const reviewedRevision = revision(root);
  const cacheBefore = cacheSnapshot(cachePath());
  fs.writeFileSync(path.join(out, 'review-input.json'), JSON.stringify({ ...reviewedRevision, routes, cacheBefore }, null, 2));
  // Launch before opening the loopback server, so a missing browser cannot leave it running.
  const browser = await chromium.launch(launchOptions());
  const local = process.env.CUAI_DESIGN_BASE_URL ? null : await serve();
  const base = process.env.CUAI_DESIGN_BASE_URL || local.url;
  const results = [];
  try {
    for (const route of routes) {
      const widths = ['/topics.html','/topics/payments.html','/intelligence/regulatory-watch.html'].includes(route) ? [320,390,1024,1440] : [390,1440];
      for (const width of widths) {
        const context = await browser.newContext({ viewport:{width,height:width < 700 ? 844 : 1000}, reducedMotion:'reduce' });
        await context.addInitScript(() => { try { localStorage.setItem('cuai_cai_banner_variant_2026_09','v1a_current_training'); } catch { /* Third-party opaque frames have no local storage. */ } });
        await context.route('**/*', request => {
          const req = request.request();
          if (!['GET','HEAD'].includes(req.method())) return request.abort();
          if (new URL(req.url()).origin !== new URL(base).origin) return request.abort();
          return request.continue();
        });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        const response = await page.goto(new URL(route, base).href, { waitUntil:'networkidle' });
        await page.evaluate(() => Promise.all([...document.images].map(image => { image.loading='eager'; return image.decode().catch(() => {}); })));
        await page.evaluate(() => document.fonts.ready);
        const facts = await page.evaluate(() => {
          const title = document.querySelector('h1');
          const titleSize = title ? parseFloat(getComputedStyle(title).fontSize) : 0;
          const overruns = [];
          for (const heading of document.querySelectorAll('.card h2,.card h3')) {
            const box = heading.closest('.card').getBoundingClientRect();
            if (!box.width) continue;
            const range = document.createRange(); range.selectNodeContents(heading);
            for (const line of range.getClientRects()) if (line.right > box.right+2 || line.left < box.left-2) overruns.push(heading.textContent.trim());
          }
          const ordinary = [...document.querySelectorAll('body[data-section="topics"] .card h2,.intelligence-record h2')].map(h => parseFloat(getComputedStyle(h).fontSize));
          return { newsletterCtaCount:[...document.querySelectorAll('.article-cta a[href], .article-newsletter-cta a[href]')].filter(link => new URL(link.href, document.baseURI).pathname === '/newsletter.html').length, blank:!document.body.innerText.trim(), mainCount:document.querySelectorAll('main').length, h1Count:document.querySelectorAll('h1').length, titleSize, ordinaryCardSizes:ordinary, primaryNavigation:[...document.querySelectorAll('header nav a')].map(a => a.textContent.trim()), overflow:document.documentElement.scrollWidth>innerWidth, overruns, brokenImages:[...document.images].filter(i => !i.complete || !i.naturalWidth).map(i => i.getAttribute('src')), sponsorCount:document.querySelectorAll('[data-cai-banner-placement="sitewide_header"]').length, rejectedBoilerplate:['Opens your email app. An inquiry does not book a placement or commit you to a purchase.','No form submission, booking or payment takes place here.'].filter(text=>document.body.innerText.includes(text)), houseCampaignCount:document.querySelectorAll('.cuai-house-campaign').length, sponsorEmail:[...document.querySelectorAll('.cuai-house-campaign .cuai-campaign-email')].map(a=>({text:a.textContent.trim(),href:a.getAttribute('href'),visible:a.getClientRects().length>0})) };
        });
        let menuPassed = true;
        if (width < 700) {
          await page.locator('.nav-toggle').click();
          menuPassed = await page.locator('.nav-toggle').getAttribute('aria-expanded') === 'true' && await page.locator('#primary-navigation').isVisible();
          await page.keyboard.press('Escape');
          menuPassed = menuPassed && await page.locator('.nav-toggle').getAttribute('aria-expanded') === 'false';
        }
        let trackerPassed = true;
        if (route.includes('/intelligence/vendors') || route.includes('/intelligence/regulatory-watch')) {
          const vendor = route.includes('/intelligence/vendors');
          const registry = JSON.parse(fs.readFileSync(path.join(root, 'automation', vendor ? 'vendor-registry.json' : 'regulatory-watch.json'), 'utf8'));
          const expected = (vendor ? registry.vendors.filter(record=>!record.promotionStatus?.startsWith('withheld')) : registry.records).map(record=>record.id).sort();
          const actual = await page.locator('.intelligence-record:visible').evaluateAll(cards=>cards.map(card=>card.dataset.recordId).sort());
          trackerPassed = JSON.stringify(actual) === JSON.stringify(expected)
            && await page.locator('.intelligence-record').count() === expected.length
            && await page.locator('main input[type="search"]').count() === (vendor ? 1 : 0)
            && !/Review dates apply|Partial catch-up reviewed|Review scope and history|Evidence labels|public vendor records|regulatory watch records|Earlier developments remain|Tracker-only update|This editorial tracker is not legal advice|tracker initialized|existing (?:newsroom )?(?:coverage|reporting|analysis) (?:tracks|of|on)/i.test(await page.locator('main').innerText())
            && await page.locator('.intelligence-record .intelligence-dates').count() === expected.length;
          if (vendor) {
            const search = page.getByRole('searchbox', {name: 'Search by company, product or capability'});
            const name = await page.locator('#vendor-grid .card-title').first().innerText();
            await search.fill(name);
            trackerPassed = trackerPassed && await page.locator('#vendor-grid .intelligence-record:visible').count() >= 1;
            await search.fill('a-company-with-no-matching-record');
            trackerPassed = trackerPassed && await page.locator('#vendor-grid .intelligence-record:visible').count() === 0
              && (await page.locator('#vendor-result-count').innerText()).startsWith('No vendors match.');
            await search.fill('');
            trackerPassed = trackerPassed && await page.locator('#vendor-grid .intelligence-record:visible').count() === expected.length;
          }
          const density = await page.locator('.intelligence-record').evaluateAll(cards => cards.map(card => ({
            dateCount: card.querySelectorAll('time').length,
            reviewed: card.querySelector('.intelligence-dates').textContent.startsWith('Reviewed '),
            links: [...card.querySelectorAll('.actions a')].map(a=>({height:a.getBoundingClientRect().height,fontSize:parseFloat(getComputedStyle(a).fontSize)}))
          })));
          const columns = await page.locator('.card-grid').evaluate(grid=>getComputedStyle(grid).gridTemplateColumns.split(' ').length);
          trackerPassed = trackerPassed && columns === (width <= 760 ? 1 : 2)
            && density.every(card=>card.dateCount===1 && card.reviewed && card.links.every(link=>link.height>=44 && link.fontSize>=14));
          const source = page.locator('.intelligence-record .actions a[target="_blank"]').first();
          await source.focus();
          trackerPassed = trackerPassed && await source.evaluate(link=>link === document.activeElement && link.href.startsWith('https://'));
        }
        let transcriptPassed = true;
        if (route.startsWith('/episodes/')) {
          await page.locator('summary').focus(); await page.keyboard.press('Enter');
          transcriptPassed = await page.locator('details').getAttribute('open') !== null;
          await page.keyboard.press('Enter');
        }
        await page.addScriptTag({ path:axePath });
        const accessibility = await page.evaluate(async () => {
          const result = await axe.run(document, { runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa'] } });
          return result.violations.map(v => ({ id:v.id, impact:v.impact, description:v.description, nodes:v.nodes.map(n => ({target:n.target,summary:n.failureSummary})) }));
        });
        const failed = [];
        if (response.status() !== 200 || facts.blank || facts.mainCount !== 1 || facts.h1Count !== 1) failed.push('page-structure');
        if (JSON.stringify(facts.primaryNavigation) !== JSON.stringify(contract.primaryNavigation)) failed.push('canonical-navigation');
        if (await page.locator('.footer-links a[href="/episodes.html"]').count()) failed.push('episodes-in-footer');
        if (facts.titleSize < contract.pageTitleMinimumPx || facts.ordinaryCardSizes.some(n => n > contract.ordinaryCardTitleMaximumPx || n >= facts.titleSize)) failed.push('typography-hierarchy');
        if (facts.overflow || facts.overruns.length) failed.push('text-layout');
        if (facts.brokenImages.length || errors.length) failed.push('images-or-page-errors');
        if (!menuPassed || !trackerPassed || !transcriptPassed) failed.push('interaction');
        if (accessibility.length) failed.push('accessibility');
        if (facts.newsletterCtaCount > 1) failed.push('duplicate-newsletter-cta');
        if (caiBannerPlan.status === 'paused' && await page.locator('.institute-banner, [data-cai-banner-placement]').count() !== 0) failed.push('paused-cai-banner-present');
        if (caiBannerPlan.status === 'active' && facts.sponsorCount !== 1) failed.push('active-cai-banner-missing');
        if (facts.rejectedBoilerplate.length) failed.push('rejected-visitor-copy');
        if (facts.houseCampaignCount !== 1 || facts.sponsorEmail.length !== 1 || facts.sponsorEmail[0].text !== 'info@creditunionainews.com' || facts.sponsorEmail[0].href !== 'mailto:info@creditunionainews.com?subject=CUAI%20sponsorship%20inquiry' || !facts.sponsorEmail[0].visible) failed.push('sitewide-campaign-contact');
        await page.evaluate(() => { document.activeElement?.blur(); scrollTo(0,0); });
        const name = (route === '/' ? 'home' : route.replace(/[^a-z0-9]/gi,'-')) + '-' + width;
        await page.screenshot({ path:path.join(out,name+'.png'), fullPage:true, animations:'disabled' });
        // A shifted image can stay inside the viewport and pass every overflow check.
        // Expand the actual reader after capturing the default, closed page.
        const inline = route === '/' || route === '/news.html';
        if (inline) {
          const reader = page.locator('#complete-edition');
          if (await reader.getAttribute('open') === null) await reader.locator('summary').click();
        }
        const storyImages = page.locator('.edition-full .article-body img.article-hero, .article-shell[data-story-id] .article-body img.article-hero');
        facts.storyImages = await storyImages.evaluateAll(images => images.map(image => {
          const body = image.closest('.article-body');
          const figure = image.closest('figure');
          const column = body.querySelector(':scope > p').getBoundingClientRect();
          const box = image.getBoundingClientRect();
          const aligned = [image, figure, figure?.querySelector('figcaption')].every(element => {
            const rect = element?.getBoundingClientRect();
            return rect && rect.width > 0 && rect.height > 0 &&
              Math.abs(rect.left - column.left) <= 2 && Math.abs(rect.right - column.right) <= 2;
          });
          return {src:image.getAttribute('src'), left:box.left, right:box.right,
            textLeft:column.left, textRight:column.right,
            passed:aligned && image.naturalWidth > 0 && box.left >= -1 && box.right <= innerWidth + 1};
        }));
        if (inline && facts.storyImages.length !== await page.locator('#daily-edition img').count()) failed.push('edition-image-count');
        if (facts.storyImages.some(image => !image.passed)) failed.push('story-image-alignment');
        results.push({route,width,httpStatus:response.status(),facts,menuPassed,trackerPassed,transcriptPassed,accessibility,errors,failed,screenshot:name+'.png'});
        fs.writeFileSync(path.join(out,'results.json'), JSON.stringify({base,...reviewedRevision,routes,contractVersion:contract.version,results},null,2));
        console.log(`${route} ${width}: ${failed.length ? 'FAIL '+failed.join(', ') : 'PASS'}`);
        await context.close();
      }
    }
    await require('./verify-card-artwork.cjs')(browser, base, out, axePath);
    await require('./verify-alerts.cjs')(browser, base, out, axePath);
    await require('./verify-date-header.cjs')(browser, base, out);
    await require('./verify-analytics-journeys.cjs')(browser, base, out, axePath);
    await require('./verify-table-lore.cjs')(browser, base, out, axePath);
    if (local && process.env.CUAI_DESIGN_BASE_REF) {
      const changedFiles = require('node:child_process').execFileSync('git',
        ['diff','--name-only',process.env.CUAI_DESIGN_BASE_REF+'...HEAD'], {encoding:'utf8'}).split('\n');
      if (changedFiles.some(file => ['assets/styles.css','tests/design/verify-reader.cjs'].includes(file))) {
        await require('./verify-reader.cjs')(browser, base, out);
      }
      if (changedFiles.some(file=>/publisher-2|^tests\/design\/verify-site\.cjs$/.test(file))) {
        await require('./verify-publisher-2.cjs')(browser, base, out);
      }
    }
  } finally { await browser.close(); if (local) await new Promise(resolve => local.server.close(resolve)); }
  const failures = results.filter(r => r.failed.length);
  const cacheAfter = cacheSnapshot(cachePath());
  const unchanged = cacheBefore.fingerprint === cacheAfter.fingerprint;
  fs.writeFileSync(path.join(out, 'review-completion.json'), JSON.stringify({ ...reviewedRevision, routes, renderedChecks: results.length, failedChecks: failures.length, cacheAfter, cacheUnchanged: unchanged, cardArtwork: 'completed', alerts: 'completed', analyticsJourneys: 'completed' }, null, 2));
  if (!unchanged) throw new Error('browser-cache-changed-during-rendered-acceptance');
  console.log(`${results.length} rendered checks; ${failures.length} failed. Evidence: design-results/`);
  if (failures.length) process.exitCode = 1;
})().catch(error => { console.error(error); process.exitCode = 1; });
