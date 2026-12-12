const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

// Exercise the actual historical documents as well as current templates.
// Money and Local have independent designs. Redirects, fixtures and templates
// have no reader view. The interactive checks in verify-site run separately.
module.exports = async function verifyReader(browser, base, out) {
  const root = path.resolve(__dirname, '../..');
  const files = execFileSync('git', ['ls-files', '-z', '*.html'], {cwd: root, encoding:'utf8'})
    .split('\0').filter(file => file && !/^(?:money\/|local\/|templates\/|tests\/|subscribe\.html$|newsletter-log\.html$|news\/article-template\.html$)/.test(file));
  assert.ok(files.includes('index.html') && files.includes('alerts/index.html') && files.some(file => file.startsWith('news/')));
  const origin = new URL(base).origin;
  const results = [];
  const context = await browser.newContext({ javaScriptEnabled: false, serviceWorkers:'block' });
  try {
    await context.route('**/*', route => {
      const req = route.request();
      return req.method() === 'GET' && new URL(req.url()).origin === origin &&
        ['document','stylesheet','font'].includes(req.resourceType()) ? route.continue() : route.abort();
    });
    const page = await context.newPage();
    for (const file of files) {
      const response = await page.goto(new URL('/'+file,base).href,{waitUntil:'load'});
      for (const width of [390, 1440]) {
        await page.setViewportSize({width,height:900});
        const facts = await page.evaluate(() => {
          const nav = document.querySelector('.site-header .navbar');
          const box = nav?.getBoundingClientRect();
          // Both the archived callout and calculator once inherited white
          // copy on a paper background. Check their rendered color pairs.
          const luminance = color => {
            const [r,g,b] = color.match(/[0-9.]+/g).slice(0,3).map(component => {
              const c = Number(component) / 255;
              return c <= 0.04045 ? c/12.92 : ((c+0.055)/1.055)**2.4;
            });
            return r*0.2126 + g*0.7152 + b*0.0722 + 0.05;
          };
          const text = document.querySelectorAll('.intro-note p, .article-newsletter-cta :is(p,h2,a)');
          const readable = [...text].every(node => {
            if (!node.getClientRects().length) return true;
            let surface = node;
            while (surface && getComputedStyle(surface).backgroundColor === 'rgba(0, 0, 0, 0)') surface = surface.parentElement;
            if (!surface) return false;
            const fg = luminance(getComputedStyle(node).color);
            const bg = luminance(getComputedStyle(surface).backgroundColor);
            return Math.max(fg/bg,bg/fg) >= 4.5;
          });
          return {
            editionWidth: document.querySelector('#daily-edition')?.getBoundingClientRect().width,
            readable,
            themed: !!getComputedStyle(document.documentElement).getPropertyValue('--reader-width').trim(),
            masthead: !!box?.height && box.left >= -1 && box.right <= innerWidth+1 &&
              getComputedStyle(nav).borderBottomStyle === 'double',
            overflow: Math.max(0, document.documentElement.scrollWidth-innerWidth)
          };
        });
        results.push({file, width, status:response.status(), ...facts});
      }
    }
  } finally { await context.close(); }
  fs.writeFileSync(path.join(out,'reader-coverage.json'), JSON.stringify(results));
  const failures = results.filter(row => row.status !== 200 || !row.themed || !row.masthead || !row.readable);
  const overflow = results.filter(row => row.overflow > 1);
  console.log('CUAI reader coverage', files.length, 'pages,',results.length,'views,',failures.length,
    'theme, masthead or callout contrast failures,',overflow.length,'possible overflows',JSON.stringify(overflow.slice(0,6)));
  assert.equal(failures.length, 0, JSON.stringify(failures.slice(0,8)));
  // An old News card can contain hidden article prose. It must never
  // cause the whole edition to inherit the narrower article width.
  for (const width of [390, 1440]) {
    const measure = file => results.find(row => row.file === file && row.width === width)?.editionWidth;
    const home = measure('index.html'), news = measure('news.html');
    console.log('CUAI edition widths', {width, home, news});
    assert.ok(home > 0 && Math.abs(home - news) <= 1, 'News and home edition widths differ at ' + width);
  }
};
