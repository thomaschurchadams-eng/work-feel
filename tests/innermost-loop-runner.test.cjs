'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { run } = require('../scripts/run-innermost-loop.cjs');
const sha = v => createHash('sha256').update(v).digest('hex');
function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cuai-internal-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const coverage = JSON.stringify({ version: 1, articles: [{ id: 'demo', title: 'A reported demo', url: '/news/demo.html', publishedAt: '2026-12-01', sourceUrl: 'https://example.com/demo', sourcePublishedAt: '2026-12-01', eventKey: 'demo', sourceLimit: 'A demonstration, not measured deployment.' }] });
  fs.writeFileSync(path.join(dir, 'coverage.json'), coverage);
  const manifest = { sourceRevision: 'a'.repeat(40), observedAt: '2026-12-10T16:30:00Z', inputs: { coverage: { path: 'coverage.json', sha256: sha(coverage), repositoryPath: 'automation/coverage-ledger.json' } } };
  const mp = path.join(dir, 'manifest.json'); fs.writeFileSync(mp, JSON.stringify(manifest));
  return { dir, manifest, mp, out: path.join(dir, 'asset.json'), coverage };
}
test('real runner builds, replays byte-identically and does not mutate inputs', t => {
  const f = fixture(t), args = ['--manifest', f.mp, '--output', f.out];
  const first = run(args), bytes = fs.readFileSync(f.out);
  const replay = run([...args, '--expected-output-sha', first.outputSha256]);
  assert.equal(first.status, 'built'); assert.equal(replay.status, 'unchanged');
  assert.equal(replay.outputSha256, first.outputSha256);
  assert.equal(fs.readFileSync(path.join(f.dir, 'coverage.json'), 'utf8'), f.coverage);
  assert.deepEqual(fs.readFileSync(f.out), bytes);
  const asset = JSON.parse(bytes);
  assert.equal(Object.keys(asset.generatorProvenance.fileSha256).length, 3);
  assert.equal(asset.generatorProvenance.commit, null);
  assert.equal(first.externalCalls, 0); assert.equal(first.publisherWrites, 0);
});
test('unknown overwrite, stale expected digest and active writer lease preserve bytes', t => {
  const f = fixture(t), args = ['--manifest', f.mp, '--output', f.out]; const first = run(args);
  assert.throws(() => run(args), /requires --expected/);
  assert.throws(() => run([...args, '--expected-output-sha', 'b'.repeat(64)]), /changed/);
  f.manifest.observedAt = '2026-12-11T16:30:00Z'; fs.writeFileSync(f.mp, JSON.stringify(f.manifest));
  fs.writeFileSync(f.out + '.lock', 'existing writer');
  assert.throws(() => run([...args, '--expected-output-sha', first.outputSha256]), /EEXIST/);
  assert.equal(sha(fs.readFileSync(f.out)), first.outputSha256);
  assert.equal(fs.readFileSync(f.out + '.lock', 'utf8'), 'existing writer');
});
test('digest mismatch fails before a new asset, other absent sources remain explicit unknowns', t => {
  const f = fixture(t), args = ['--manifest', f.mp, '--output', f.out];
  const result = run(args); const asset = JSON.parse(fs.readFileSync(f.out));
  assert.deepEqual(asset.provenance.unavailableInputs.map(x => x.name), ['moneyFeed','vendorRegistry']);
  assert.equal(asset.scope.localMarkets.dfw, 'not-ingested');
  fs.writeFileSync(path.join(f.dir, 'coverage.json'), '{}');
  assert.throws(() => run([...args, '--expected-output-sha', result.outputSha256]), /digest mismatch/);
  assert.equal(sha(fs.readFileSync(f.out)), result.outputSha256);
});
test('outputs inside deployed repository or through an existing symlink are refused', t => {
  const f = fixture(t);
  const publicPath = path.join(__dirname, '..', 'unsafe-generated-asset.json');
  assert.throws(() => run(['--manifest', f.mp, '--output', publicPath]), /outside/);
  fs.writeFileSync(f.out, 'prior'); const link = path.join(f.dir, 'link.json'); fs.symlinkSync(f.out, link);
  assert.throws(() => run(['--manifest', f.mp, '--output', link]), /symlink/);
  assert.equal(fs.readFileSync(f.out, 'utf8'), 'prior');
});
test('input, manifest and hardlink aliases cannot be used as output', t => {
  const f = fixture(t), input = path.join(f.dir, 'coverage.json');
  const alias = path.join(f.dir, 'alias.json'); fs.linkSync(input, alias);
  for (const output of [input, f.mp, alias]) {
    const bytes = fs.readFileSync(output);
    assert.throws(() => run(['--manifest', f.mp, '--output', output, '--expected-output-sha', sha(bytes)]), /must not replace/);
    assert.deepEqual(fs.readFileSync(output), bytes);
  }
});

test('dated Money input bytes retain their paths and cannot silently disappear on refresh', t => {
  const f = fixture(t);
  const history = JSON.stringify({ schema_version: 1, edition_date: '2026-12-01', items: [{ id: 'old-money', title: 'An older savings report', path: '/money/saving/old-money.html', edition_date: '2026-12-01', sources: ['https://example.com/savings'] }] });
  const historyFile = path.join(f.dir, 'money-history.json'); fs.writeFileSync(historyFile, history);
  f.manifest.inputs.moneyHistory_20261201 = { path: 'money-history.json', sha256: sha(history), repositoryPath: 'money/2026-12-01/feed.json' };
  fs.writeFileSync(f.mp, JSON.stringify(f.manifest));
  const args = ['--manifest', f.mp, '--output', f.out];
  const first = run(args), bytes = fs.readFileSync(f.out), asset = JSON.parse(bytes);
  assert.equal(asset.provenance.snapshots.moneyHistory_20261201.repositoryPath, 'money/2026-12-01/feed.json');
  assert.equal(asset.scope.moneyHistory.suppliedDatedFeeds, 1);
  assert.equal(asset.scope.moneyHistory.completeArchiveVerified, false);
  assert.equal(asset.catalogue.records.some(x => x.id === 'cuai-money:old-money'), true);
  assert.equal(asset.catalogue.summary.historicalMoneyRecordsAbsentFromLatest, 1);
  delete f.manifest.inputs.moneyHistory_20261201; fs.writeFileSync(f.mp, JSON.stringify(f.manifest));
  assert.throws(() => run([...args, '--expected-output-sha', first.outputSha256]), /history paths are missing/);
  assert.deepEqual(fs.readFileSync(f.out), bytes);
});

test('unavailable or mismatched dated Money inputs preserve the existing asset', t => {
  const f = fixture(t), args = ['--manifest', f.mp, '--output', f.out]; const first = run(args);
  const bytes = fs.readFileSync(f.out);
  f.manifest.inputs.moneyHistory_20261201 = { path: 'absent.json', sha256: 'c'.repeat(64), repositoryPath: 'money/2026-12-01/feed.json' };
  fs.writeFileSync(f.mp, JSON.stringify(f.manifest));
  assert.throws(() => run([...args, '--expected-output-sha', first.outputSha256]), /history input unavailable/);
  assert.deepEqual(fs.readFileSync(f.out), bytes);
  fs.writeFileSync(path.join(f.dir, 'absent.json'), '{}');
  assert.throws(() => run([...args, '--expected-output-sha', first.outputSha256]), /digest mismatch/);
  assert.deepEqual(fs.readFileSync(f.out), bytes);
  f.manifest.inputs.moneyHistory_20261201.sha256 = sha('{}'); fs.writeFileSync(f.mp, JSON.stringify(f.manifest));
  assert.throws(() => run([...args, '--expected-output-sha', first.outputSha256]), /history snapshots invalid/);
  assert.deepEqual(fs.readFileSync(f.out), bytes);
});
