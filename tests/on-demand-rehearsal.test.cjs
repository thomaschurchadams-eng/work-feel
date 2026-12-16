const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const file = path.join(__dirname, '..', '.github', 'workflows', 'cuai-on-demand-rehearsal.yml');
const source = fs.readFileSync(file, 'utf8');

test('incident rehearsal is explicitly manual and not scheduled or a production writer', () => {
  assert.match(source, /^on:\n  workflow_dispatch:/m);
  assert.doesNotMatch(source, /^  (schedule|push|pull_request|repository_dispatch|workflow_run):/m);
  assert.match(source, /^permissions:\n  contents: read/m);
  assert.match(source, /persist-credentials: false/);
  assert.match(source, /fetch-depth: 0/);
  assert.match(source, /ref: \$\{\{ github\.sha \}\}/);
  for (const forbidden of [
    /contents: write/, /id-token: write/, /\$\{\{\s*secrets\./,
    /run-secure-operations/, /api\/buffer/, /vercel deploy/,
    /upload-artifact/, /create-pull-request/
  ]) assert.doesNotMatch(source, forbidden);
});

test('isolated replay covers the existing News, LinkedIn and goal contract failures', () => {
  for (const name of ['news', 'linkedin', 'goals']) {
    assert.match(source, new RegExp('^            ' + name + '\\)', 'm'));
  }
  for (const fixture of [
    'tests/editorial-discovery.test.cjs',
    'tests/publisher-write-ordering.test.cjs',
    'tests/daily-cycle-guards.test.cjs',
    'tests/buffer-history-exclusion.test.cjs',
    'tests/buffer-recovery-endpoints.test.cjs',
    'tests/buffer-recovery-attempt.test.cjs',
    'tests/prepare-linkedin-event.test.cjs',
    'tests/operational-policy.test.cjs',
    'tests/loop-outcome-contract.test.cjs'
  ]) assert.match(source, new RegExp(fixture.replaceAll('.', '\\.'), 'g'));
  assert.match(source, /private-regression-pass-only/);
  assert.match(source, /public-delivery-and-owner-acceptance=unverified/);
});
