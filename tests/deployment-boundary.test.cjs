const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const repositoryRoot = path.resolve(__dirname, '..');

test('Vercel serves the restricted public artifact', () => {
  const vercel = JSON.parse(fs.readFileSync(path.join(repositoryRoot, 'vercel.json'), 'utf8'));
  const packageJson = JSON.parse(fs.readFileSync(path.join(repositoryRoot, 'package.json'), 'utf8'));

  assert.equal(vercel.buildCommand, 'npm run build');
  assert.equal(vercel.outputDirectory, 'dist');
  assert.equal(packageJson.scripts.build, 'node scripts/build-public-site.mjs');
});

test('the public manifest preserves site routes and rejects source files', async (t) => {
  const {
    PUBLIC_DIRECTORIES,
    PUBLIC_PATH_EXCLUSIONS,
    PUBLIC_ROOT_FILES,
    buildPublicSite,
    isPublicRootFile
  } = await import('../scripts/build-public-site.mjs');
  const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cuai-public-build-'));
  const outputDirectory = path.join(fixtureRoot, 'generated-public');
  t.after(() => fs.rmSync(fixtureRoot, { recursive: true, force: true }));

  for (const fileName of PUBLIC_ROOT_FILES) {
    fs.writeFileSync(path.join(fixtureRoot, fileName), `public:${fileName}`);
  }
  fs.writeFileSync(path.join(fixtureRoot, 'insight-public-example.html'), 'public insight');

  for (const directory of PUBLIC_DIRECTORIES) {
    fs.mkdirSync(path.join(fixtureRoot, directory), { recursive: true });
    fs.writeFileSync(path.join(fixtureRoot, directory, 'public-file.txt'), `public:${directory}`);
  }

  for (const privatePath of [
    '.github/workflows/private.yml',
    'api/health.js',
    'automation/commercial/sponsor-pipeline.md',
    'automation/finance/cuai-pnl.json',
    'automation/social-queue.json',
    'drafts/unpublished.md',
    'lib/operations-auth.js',
    'review/LOCAL-REVIEW.md',
    'scripts/private-task.mjs',
    'templates/news-article.html',
    'tests/private-fixture.json'
  ]) {
    fs.mkdirSync(path.dirname(path.join(fixtureRoot, privatePath)), { recursive: true });
    fs.writeFileSync(path.join(fixtureRoot, privatePath), `private:${privatePath}`);
  }
  fs.writeFileSync(path.join(fixtureRoot, 'news/article-template.html'), 'private template');
  fs.writeFileSync(path.join(fixtureRoot, 'package.json'), '{"private":true}');
  fs.writeFileSync(path.join(fixtureRoot, 'package-lock.json'), '{"lockfileVersion":3}');

  await buildPublicSite({ repositoryRoot: fixtureRoot, outputDirectory });

  for (const fileName of PUBLIC_ROOT_FILES) {
    assert.equal(fs.existsSync(path.join(outputDirectory, fileName)), true, fileName);
  }
  for (const directory of PUBLIC_DIRECTORIES) {
    assert.equal(fs.existsSync(path.join(outputDirectory, directory, 'public-file.txt')), true, directory);
  }
  assert.equal(fs.existsSync(path.join(outputDirectory, 'insight-public-example.html')), true);

  for (const privatePath of [
    '.github/workflows/private.yml',
    'api/health.js',
    'automation/commercial/sponsor-pipeline.md',
    'automation/finance/cuai-pnl.json',
    'automation/social-queue.json',
    'drafts/unpublished.md',
    'lib/operations-auth.js',
    'review/LOCAL-REVIEW.md',
    'scripts/private-task.mjs',
    'templates/news-article.html',
    'tests/private-fixture.json',
    'news/article-template.html',
    'package.json',
    'package-lock.json'
  ]) {
    assert.equal(fs.existsSync(path.join(outputDirectory, privatePath)), false, privatePath);
    assert.equal(fs.existsSync(path.join(fixtureRoot, privatePath)), true, `source retained: ${privatePath}`);
  }

  assert.equal(isPublicRootFile('insight-public-example.html'), true);
  assert.equal(isPublicRootFile('social-queue.json'), false);
  assert.equal(PUBLIC_PATH_EXCLUSIONS.includes('news/article-template.html'), true);
});
