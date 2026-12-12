const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

async function tabTo(page, target) {
  for (let i = 0; i < 70; i++) {
    if (await target.evaluate(el => el === document.activeElement)) {
      assert.ok(await target.evaluate(el => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none'));
      return;
    }
    await page.keyboard.press('Tab');
  }
  assert.fail('Could not reach '+await target.innerText()+' using Tab');
}

async function followSourceByKeyboard(page, headline) {
  const filteredURL = page.url();
  const storyURL = await headline.evaluate(el => el.href);
  await tabTo(page, headline);
  await page.keyboard.press('Enter');
  await page.waitForURL(storyURL);
  const source = page.locator('main .article-body a[href^="https://"]').first();
  await tabTo(page, source);
  const official = await source.evaluate(el => el.href);
  // Exercise the authored destination without sending validation traffic to the source.
  const match = url => url.href === official;
  await page.context().route(match, route => route.fulfill({contentType:'text/plain', body:'Editorial source destination'}));
  try {
    if ((await source.getAttribute('target')) === '_blank') {
      const [tab] = await Promise.all([page.waitForEvent('popup'), page.keyboard.press('Enter')]);
      await tab.waitForURL(official);
      await tab.close();
    } else {
      await page.keyboard.press('Enter');
      await page.waitForURL(official);
      await page.goBack();
      assert.equal(page.url(), storyURL);
    }
  } finally {
    await page.context().unroute(match);
  }
  await page.goBack();
  assert.equal(page.url(), filteredURL);
  assert.equal(await headline.evaluate(el => el.href), storyURL);
  assert.ok(await headline.isVisible());
}

async function verifyArchiveNavigation(page, base, desk) {
  await page.goto(new URL('/' + desk + '.html', base).href, {waitUntil:'networkidle'});
  const cards = page.locator('.grid.cards-3 > .card');
  const visible = page.locator('.grid.cards-3 > .card:visible');
  const firstTitle = await visible.first().locator('h3 a').innerText();
  const firstDate = await visible.first().locator('time').getAttribute('datetime');
  const total = await cards.count();
  const destinations = await cards.locator('h3 a[href]').evaluateAll(links => links.map(link => link.href));
  assert.equal(destinations.length, total);
  assert.equal(new Set(destinations).size, total);
  assert.equal(await cards.locator('time[datetime]').count(), total);
  assert.equal(await visible.count(), Math.min(total, 20));
  if (total > 20) {
    const next = page.getByRole('link', {name:'Next page'});
    const direct = new URL(await next.getAttribute('href'), page.url());
    assert.equal(direct.searchParams.get('page'), '2');
    await page.goto(direct.href);
    assert.match(await page.locator('#archive-results').innerText(), /Showing 21/);
    const secondTitle = await visible.first().locator('h3 a').innerText();
    await visible.first().locator('h3 a').click();
    await page.goBack();
    assert.equal(await visible.first().locator('h3 a').innerText(), secondTitle);
  }
  const form = page.getByRole('search', {name:'Search ' + desk});
  await form.getByRole('searchbox').fill(firstTitle);
  await form.getByRole('button', {name:'Show results'}).click();
  assert.equal(new URL(page.url()).searchParams.get('q'), firstTitle);
  await page.reload();
  assert.equal(await visible.first().locator('h3 a').innerText(), firstTitle);
  if (firstDate.length === 10) {
    await form.getByLabel('From', {exact:true}).fill(firstDate);
    await form.getByLabel('Through', {exact:true}).fill(firstDate);
    await form.getByRole('button', {name:'Show results'}).click();
    assert.equal(await visible.first().locator('time').getAttribute('datetime'), firstDate);
  }
  if (desk === 'news') {
    // A 640 CSS-pixel viewport exercises desktop reflow equivalent to 200%
    // browser zoom at 1280 pixels. The native browser zoom is unchanged.
    const viewport = page.viewportSize();
    for (const testWidth of [390, 780, 1280, 640]) {
      await page.setViewportSize({width:testWidth, height:viewport.height});
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      assert.ok(await form.locator('input, select, button').evaluateAll(controls => controls.every(el => {
        const box = el.getBoundingClientRect();
        return box.left >= 0 && box.right <= innerWidth + 1;
      })));
    }
    await page.setViewportSize(viewport);
    await page.locator('#archive-results').focus();
    await followSourceByKeyboard(page, visible.first().locator('h3 a'));
  }
  await form.getByRole('searchbox').fill('zzzz-no-archive-match-zzzz');
  await form.getByRole('button', {name:'Show results'}).click();
  assert.equal(await visible.count(), 0);
  await form.getByRole('link', {name:'Clear filters'}).click();
  assert.equal(await visible.count(), Math.min(total, 20));
}

module.exports = async function verifyCardArtwork(browser, base, out, axePath) {
  const results = [];
  for (const width of [390, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    let blockApp = true;
    const requests = [];
    await context.addInitScript(() => { window.CUAIInternalTraffic = true; });
    await context.route('**/*', route => {
      const req = route.request(), url = new URL(req.url());
      requests.push(url.pathname);
      if (url.origin !== new URL(base).origin || !['GET', 'HEAD'].includes(req.method()) || blockApp && url.pathname === '/assets/app.js') return route.abort();
      return route.continue();
    });
    try {
      const page = await context.newPage();
      const errors = []; page.on('pageerror', error => errors.push(error.message));
      await page.goto(new URL('/news.html', base).href, { waitUntil: 'networkidle' });
      const coldImages = await page.evaluate(() => {
        const resources = performance.getEntriesByType('resource').filter(entry => entry.initiatorType === 'img');
        return { requests:resources.length, transferBytes:resources.reduce((n, entry) => n + entry.transferSize, 0) };
      });
      const authored = await page.locator('.grid.cards-3 .card').evaluateAll(cards => cards.map(card => ({ title: card.querySelector('h3')?.textContent, images: [...card.querySelectorAll('img')].map(img => img.getAttribute('src')), links: [...card.querySelectorAll('a')].filter(a => !a.closest('.institute-banner')).map(a => a.getAttribute('href')) })));
      blockApp = false;
      await page.reload({ waitUntil: 'networkidle' });
      await page.evaluate(() => Promise.all([...document.images].map(image => { image.loading = 'eager'; return image.decode().catch(() => {}); })));
      const rendered = await page.locator('.grid.cards-3 .card').evaluateAll(cards => cards.map(card => ({ title: card.querySelector('h3')?.textContent, images: [...card.querySelectorAll('img')].map(img => img.getAttribute('src')), links: [...card.querySelectorAll('a')].filter(a => !a.closest('.institute-banner')).map(a => a.getAttribute('href')) })));
      assert.deepEqual(rendered, authored, 'runtime must preserve authored images, titles and destinations without inventing artwork');
      const textIndices = authored.flatMap((card, i) => card.images.length ? [] : [i]);
      assert.ok(textIndices.length > 0, 'real legacy text-card cohort required');
      assert.equal(await page.locator('.card--text-only').count(), textIndices.length);
      const inspect = () => page.evaluate(() => ({ overflow: document.documentElement.scrollWidth > innerWidth, broken: [...document.images].filter(i => !i.complete || !i.naturalWidth).map(i => i.getAttribute('src')), placeholders: [...document.images].filter(i => /Articalimage[1-5]\.svg(?:$|[?#])/i.test(i.src)).map(i => i.getAttribute('src')) }));
      const normal = await inspect(); assert.equal(normal.overflow, false); assert.deepEqual(normal.broken, []); assert.deepEqual(normal.placeholders, []);
      await page.addScriptTag({ path: axePath });
      const violations = await page.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } })).violations.map(v => v.id));
      assert.deepEqual(violations, []);
      const cohort = page.locator('.grid.cards-3 .card').nth(textIndices[0]);
      const textPage = 1 + Math.floor(textIndices[0] / 20);
      if (textPage > 1) await page.goto(new URL('/news.html?page=' + textPage + '#archive-results', base).href, { waitUntil: 'networkidle' });
      await cohort.scrollIntoViewIfNeeded(); await page.screenshot({ path: path.join(out, `card-artwork-text-${width}.png`) });
      // Genuine 404 response on an authored image: degraded UX must remain useful,
      // but the failed asset must remain observable to the normal broken-image gate.
      await page.goto(new URL('/news.html', base).href, { waitUntil: 'networkidle' });
      const first = authored.findIndex(card => card.images.length);
      const src = new URL(authored[first].images[0], base).href;
      await context.route(src, route => route.fulfill({ status: 404, headers: { 'Cache-Control': 'no-store' }, contentType: 'text/plain', body: 'Expected isolated image-error fixture' }));
      await page.reload({ waitUntil: 'networkidle' });
      await page.evaluate(() => Promise.all([...document.images].map(image => { image.loading = 'eager'; return image.decode().catch(() => {}); })));
      const card = page.locator('.grid.cards-3 .card').nth(first);
      assert.equal(await card.getAttribute('data-artwork-state'), 'unavailable');
      assert.ok((await card.getAttribute('class')).includes('card--text-only'));
      assert.equal(await card.locator('img').getAttribute('src'), authored[first].images[0]);
      assert.equal(await card.locator('img').isVisible(), false);
      assert.equal(await card.locator('.card-image').isVisible(), false);
      assert.equal(await card.locator('h3').textContent(), authored[first].title);
      assert.deepEqual(await card.locator('a').evaluateAll(links => links.map(a => a.getAttribute('href'))), authored[first].links);
      // The same authored image can also lead the edition. Every copy must
      // report the failure, and all of them must recover without a route change.
      const affected = page.locator('img[src="'+authored[first].images[0]+'"]');
      const copies = await affected.count();
      assert.ok(copies >= 1);
      const negative = await inspect(); assert.equal(negative.overflow, false); assert.deepEqual(negative.broken, Array(copies).fill(authored[first].images[0])); assert.deepEqual(negative.placeholders, []);
      await card.scrollIntoViewIfNeeded(); await page.screenshot({ path: path.join(out, `card-artwork-404-${width}.png`) });
      await context.unroute(src);
      await affected.evaluateAll(images => Promise.all(images.map(image => {
        image.src=image.getAttribute('src');
        return image.decode();
      })));
      await page.waitForFunction(index => {
        const card = document.querySelectorAll('.grid.cards-3 .card')[index];
        return card.dataset.artworkState === 'authored' && card.querySelector('img').naturalWidth > 0 && !card.querySelector('img').hidden;
      }, first);
      const recovered = await inspect(); assert.deepEqual(recovered.broken, []); assert.equal(recovered.overflow, false);
      assert.equal(await card.locator('.card-image').isVisible(), true);
      assert.equal(await page.locator('.card--text-only').count(), textIndices.length);
      assert.equal(requests.some(src => /Articalimage[1-5]\.svg$/i.test(src)), false);
      assert.deepEqual(errors, []);
      for (const desk of ['news', 'insights']) await verifyArchiveNavigation(page, base, desk);
      results.push({ width, coldImages, normal, textIndices, authoredImageCount: authored.reduce((n, c) => n + c.images.length, 0), expected404: negative, recovered, errors, violations, noPlaceholderRequests: true });
      console.log(`Card artwork ${width}: PASS (authored art preserved, text-only cohort, expected404 observed, no placeholder substitution)`);
    } finally { await context.close(); }
  }
  fs.writeFileSync(path.join(out, 'card-artwork-results.json'), JSON.stringify(results, null, 2));
};
