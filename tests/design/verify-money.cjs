const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { launchOptions } = require('../../lib/browser-readiness.cjs');

const root = path.resolve(__dirname, '../..');
const money = path.join(root, 'money');
const feed = JSON.parse(fs.readFileSync(path.join(money, 'feed.json'), 'utf8'));
const output = path.join(root, 'design-results', 'money');
const origin = 'http://money.test';
const types = { '.html': 'text/html', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };

async function serveCandidate(route) {
  const url = new URL(route.request().url());
  if (url.origin !== origin || !url.pathname.startsWith('/money/')) return route.abort();
  const pathname = decodeURIComponent(url.pathname);
  const file = path.resolve(root, '.' + pathname, pathname.endsWith('/') ? 'index.html' : '');
  if (!file.startsWith(money + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    return route.fulfill({ status: 404, body: 'Missing candidate file' });
  }
  return route.fulfill({ path: file, contentType: types[path.extname(file)] || 'application/octet-stream' });
}

async function checkPage(page) {
  assert.equal(await page.locator('h1').count(), 1);
  await page.evaluate(async () => {
    await Promise.all(Array.from(document.images, image => image.decode()));
    if (document.documentElement.scrollWidth > innerWidth + 1) throw Error('Page exceeds viewport width');
    if (Array.from(document.images).some(image => !image.alt.trim())) throw Error('Missing image description');
  });
}

async function review() {
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch(launchOptions());
  try {
    for (const width of [390, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 1000 } });
      await context.route('**/*', serveCandidate);
      const page = await context.newPage();
      const home = origin + '/money/';
      assert.equal((await page.goto(home)).status(), 200);
      await checkPage(page);
      assert((await page.locator('header').innerText()).includes(new Date(feed.edition_date + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })));
      const feedLink = await page.locator('head link[type="application/json"]').getAttribute('href');
      const delivered = await page.evaluate(async url => (await fetch(url)).json(), feedLink);
      assert.deepEqual(delivered, feed);
      await page.screenshot({ path: path.join(output, 'home-' + width + '.png'), fullPage: true });
      for (const item of feed.items) {
        await page.getByRole('link', { name: item.title, exact: true }).click();
        assert.equal(new URL(page.url()).pathname, item.path);
        await checkPage(page);
        assert.equal(await page.locator('h1').innerText(), item.title);
        assert.equal(await page.locator('main img').getAttribute('src'), item.image.path);
        const text = await page.locator('main').innerText();
        for (const paragraph of [item.summary, ...item.paragraphs, item.takeaway]) assert(text.includes(paragraph), item.title);
        const sources = await page.locator('main a[href^="https://"]').evaluateAll(links => links.map(link => link.href));
        assert.deepEqual(sources, item.sources);
        assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), item.url);
        await page.screenshot({ path: path.join(output, item.id + '-' + width + '.png'), fullPage: true });
        await page.getByRole('link', { name: 'Back to the edition' }).click();
        assert.equal(page.url(), home);
      }
      console.log('Verified edition, feed and ' + feed.items.length + ' reader journeys at ' + width + 'px');
      await context.close();
    }
  } finally {
    await browser.close();
  }
}

review().catch(error => { console.error(error); process.exitCode = 1; });
