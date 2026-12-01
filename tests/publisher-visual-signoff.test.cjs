const test = require('node:test');
const assert = require('node:assert/strict');
const { validateNewVisualSignoff } = require('../lib/publisher-write-plan.cjs');

const receipt = { visualReviewedAt: '2026-12-01T14:45:45Z' };
const record = (status, terminalAcceptance) => ({
  date: '2026-12-01',
  regularPublicationSlots: [{ slot: 3, status, evidence: { terminalAcceptance } }]
});

test('new visual acceptance cannot leave a story waiting for validation', () => {
  for (const status of ['pending-validation', 'late-validation']) {
    assert.throws(() => validateNewVisualSignoff(record(status), record(status, receipt)),
      /persist-validated-stage-with-new-visual-signoff/);
  }
});
test('an ordinary pending observation and a correctly staged sign-off can proceed', () => {
  const pending = record('pending-validation');
  validateNewVisualSignoff(pending, pending);
  validateNewVisualSignoff(pending, record('validated', receipt));
});
test('an unchanged historical receipt can be read and repaired', () => {
  const historical = record('pending-validation', receipt);
  validateNewVisualSignoff(historical, historical);
  validateNewVisualSignoff(historical, record('validated', receipt));
});
