'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { assessCapability, reviewLedger } = require('../lib/capability-evidence.cjs');
const context = { baselineVersion: 'incumbent-v1', inputDigest: 'a'.repeat(64), contractDigest: 'b'.repeat(64) };
function candidate() {
  return { id: 'test-workflow', owner: 'cuai-operating-system', kind: 'workflow', builder: 'builder',
    sourceReference: 'https://example.com/versioned-source', candidateVersion: 'candidate-v2', ...context,
    rollbackReference: 'incumbent-v1', permissionChange: false, newAccount: false, newSpend: false,
    availability: { accessVerified: true, evidenceReference: 'local-included-runtime-receipt' },
    budget: { withinExistingAllowance: true, evidenceReference: 'no-network-local-run' },
    evaluation: { candidateVersion: 'candidate-v2', ...context, evidenceReference: 'same-input-evaluation', heldOutCases: 3, failureCasesIncluded: true, seriousRegression: false,
      metrics: [{ name: 'supported-answers', direction: 'higher', baseline: 8, candidate: 9, guardrail: true }, { name: 'elapsed-ms', direction: 'lower', baseline: 20, candidate: 18, guardrail: false }] },
    independentReview: { reviewer: 'independent-reviewer', accepted: true, candidateVersion: 'candidate-v2', inputDigest: context.inputDigest, contractDigest: context.contractDigest, evidenceReference: 'review-receipt' }
  };
}
test('positive comparison only becomes an owner-review candidate, never authorization or adoption', () => {
  const result = assessCapability(candidate(), context);
  assert.equal(result.decision, 'ready-for-owner-adoption-review');
  assert.equal(result.authorizationGranted, false);
  assert.equal(result.receiptAuthenticityVerified, false);
});
test('unavailable model and unverified allowance are blocked before trial', () => {
  for (const key of ['availability', 'budget']) { const c = candidate(); delete c[key]; assert.equal(assessCapability(c, context).decision, 'blocked'); }
});
test('new spending, accounts or authority cannot be adopted by the comparator', () => {
  for (const key of ['permissionChange', 'newAccount', 'newSpend']) { const c = candidate(); c[key] = true; assert.equal(assessCapability(c, context).decision, 'blocked'); }
});
test('changed baseline, data or contract invalidates the old comparison', () => {
  for (const key of ['baselineVersion', 'inputDigest', 'contractDigest']) {
    assert.equal(assessCapability(candidate(), { ...context, [key]: 'changed' }).decision, 'blocked');
    const c = candidate(); c.evaluation[key] = 'changed'; assert.equal(assessCapability(c, context).decision, 'blocked');
  }
});
test('quality regression overrides faster execution; a tie keeps incumbent', () => {
  const c = candidate(); c.evaluation.metrics[0].candidate = 7;
  assert.equal(assessCapability(c, context).decision, 'keep-baseline');
  for (const metric of c.evaluation.metrics) metric.candidate = metric.baseline;
  assert.equal(assessCapability(c, context).decision, 'keep-baseline');
});
test('self review, stale review and no failure/held-out cases do not qualify', () => {
  for (const change of [c => c.independentReview.reviewer = c.builder, c => c.independentReview.inputDigest = 'changed', c => c.evaluation.heldOutCases = 0, c => c.evaluation.failureCasesIncluded = false]) {
    const c = candidate(); change(c); assert.equal(assessCapability(c, context).decision, 'blocked');
  }
});
test('private trial can begin without claiming results; missing quality metric cannot promote', () => {
  const c = candidate(); delete c.evaluation; assert.equal(assessCapability(c, context).decision, 'ready-for-private-trial');
  const d = candidate(); d.evaluation.metrics = [d.evaluation.metrics[1]]; assert.equal(assessCapability(d, context).decision, 'blocked');
});
test('existing ledger history remains untouched and duplicate trial IDs fail', () => {
  const ledger = { entries: [{ id: 'legacy', status: 'completed' }, { id: 'trial', owner: 'cuai-operating-system', capabilityTrial: candidate() }] };
  const before = JSON.stringify(ledger);
  assert.equal(reviewLedger(ledger, { trial: context }).length, 1);
  assert.equal(JSON.stringify(ledger), before);
  ledger.entries.push(ledger.entries[1]); assert.throws(() => reviewLedger(ledger, {}), /duplicate/);
});
