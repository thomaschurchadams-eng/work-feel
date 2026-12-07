const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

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
    ...fs.readdirSync('.').filter(name => name.startsWith('insight-') && name.endsWith('.html')),
    ...htmlFiles('news'), ...htmlFiles('money'), ...htmlFiles('topics')
  ];
  for (const file of files) {
    const html = fs.readFileSync(file, 'utf8');
    assert.equal((html.match(/<script\b[^>]*\bsrc="\/assets\/measurement-bootstrap\.js"/g) || []).length, 1, file);
    assert.doesNotMatch(html, /googletagmanager\.com\/gtag\/js/, file);
  }
});

test('the production bootstrap runs once and respects an explicit opt-out', () => {
  const source = fs.readFileSync('assets/measurement-bootstrap.js', 'utf8');
  for (const optedOut of [false, true]) {
    const window = { navigator: {}, location: { hostname: 'creditunionainews.com' },
      localStorage: { getItem: () => null }, 'ga-disable-G-RF6EFK06G5': optedOut };
    const scripts = [];
    const document = { currentScript: { dataset: {} }, createElement: () => ({}),
      head: { appendChild: script => scripts.push(script) } };
    vm.runInNewContext(source, { window, document });
    vm.runInNewContext(source, { window, document });
    assert.equal(scripts.length, optedOut ? 0 : 1);
    const commands = (window.dataLayer || []).filter(command => command[0] === 'config');
    assert.equal(commands.length, optedOut ? 0 : 1);
  }
});
