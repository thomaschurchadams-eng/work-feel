const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createHash } = require('node:crypto');
const { reviewedEventExclusions } = require('../automation/media-policy.json').distribution;

function htmlFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return htmlFiles(file);
    return entry.name.endsWith('.html') ? [file] : [];
  });
}

test('News and Money articles, the Local directory and publisher templates have one guarded tag', () => {
  const files = [
    'index.html', 'local/index.html', 'templates/news-article.html', 'templates/insight-article.html',
    ...htmlFiles('money'), ...htmlFiles('topics')
  ];
  for (const file of files) {
    const html = fs.readFileSync(file, 'utf8');
    assert.equal((html.match(/<script\b[^>]*\bsrc="\/assets\/measurement-bootstrap\.js"/g) || []).length, 1, file);
    assert.doesNotMatch(html, /googletagmanager\.com\/gtag\/js/, file);
  }
});

test('archived article routes can deliver their certified HTML with guarded measurement', () => {
  const config = JSON.parse(fs.readFileSync('vercel.json', 'utf8'));
  for (const route of ['/news/:path*', '/:story(insight-[^/]+)']) {
    const rule = config.headers.find(entry => entry.source === route);
    assert.ok(rule?.headers.some(header => header.key === 'Content-Security-Policy'
      && header.value === "script-src-elem 'self' https://www.googletagmanager.com"), route);
  }
  const archived = [...htmlFiles('news'), ...fs.readdirSync('.').filter(file => /^insight-.*\.html$/.test(file))];
  for (const file of archived) {
    const html = fs.readFileSync(file, 'utf8');
    const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
    const runnableInline = scripts.filter(([, attrs]) => !/\bsrc\s*=|application\/ld\+json/i.test(attrs));
    const direct = scripts.filter(([, attrs]) => attrs.includes('https://www.googletagmanager.com/gtag/js?id=G-RF6EFK06G5'));
    const guarded = scripts.filter(([, attrs]) => attrs.includes('/assets/measurement-bootstrap.js'));
    assert.equal(direct.length + guarded.length, 1, file);
    assert.equal(runnableInline.length, direct.length, file);
    if (direct.length) {
      assert.match(runnableInline[0][2], /gtag\(['"]config['"],\s*['"]G-RF6EFK06G5['"]/i, file);
      assert.match(html, /src="(?:\/|\.\.\/)?assets\/(app|site)\.js"/, file);
    }
    const proof = reviewedEventExclusions.find(entry => entry.canonicalUrl && new URL(entry.canonicalUrl).pathname === '/' + file);
    if (proof?.articleSha256) assert.equal(createHash('sha256').update(html).digest('hex'), proof.articleSha256, file);
  }
});

test('the production bootstrap runs once and respects an explicit opt-out', () => {
  const source = fs.readFileSync('assets/measurement-bootstrap.js', 'utf8');
  for (const { optedOut, existingTag } of [
    { optedOut: false, existingTag: false }, { optedOut: false, existingTag: true },
    { optedOut: true, existingTag: false }, { optedOut: true, existingTag: true }
  ]) {
    const window = { navigator: {}, location: { hostname: 'creditunionainews.com' },
      localStorage: { getItem: () => null }, 'ga-disable-G-RF6EFK06G5': optedOut };
    const scripts = [];
    const document = { currentScript: { dataset: { existingGoogleTag: String(existingTag) } }, createElement: () => ({}),
      head: { appendChild: script => scripts.push(script) } };
    vm.runInNewContext(source, { window, document });
    vm.runInNewContext(source, { window, document });
    assert.equal(scripts.length, optedOut || existingTag ? 0 : 1);
    const commands = (window.dataLayer || []).filter(command => command[0] === 'config');
    assert.equal(commands.length, optedOut ? 0 : 1);
  }
});
