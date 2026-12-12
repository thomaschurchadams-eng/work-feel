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
          return {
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
  const failures = results.filter(row => row.status !== 200 || !row.themed || !row.masthead);
  const overflow = results.filter(row => row.overflow > 1);
  console.log('CUAI reader coverage', files.length, 'pages,',results.length,'views,',failures.length,
    'theme or masthead failures,',overflow.length,'possible overflows',JSON.stringify(overflow.slice(0,6)));
  assert.equal(failures.length, 0, JSON.stringify(failures.slice(0,8)));
};
