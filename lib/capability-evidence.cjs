'use strict';

// Evidence completeness is not authorization. This module cannot call models,
// change permissions, write to a provider, deploy or authenticate a receipt.
const { createHash } = require('node:crypto');
const SHA256 = /^[a-f0-9]{64}$/;
const nonempty = v => typeof v === 'string' && v.trim().length > 0;
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const same = (a, b) => nonempty(a) && a === b;

function assessCapability(candidate, current) {
  const reasons = [];
  const c = candidate || {};
  const ctx = current || {};
  const result = (decision, extra = {}) => Object.freeze({
    schemaVersion: 1, candidateId: c.id || null, decision,
    reasons: Object.freeze([...reasons]), authorizationGranted: false,
    receiptAuthenticityVerified: false,
    interpretation: 'Evidence-shape check only; the existing owner verifies referenced evidence and retains release authority.',
    ...extra
  });
  if (!nonempty(c.id) || !nonempty(c.owner) || !nonempty(c.kind)) reasons.push('candidate-identity-or-owner-missing');
  if (!['model', 'tool', 'workflow', 'data-product'].includes(c.kind)) reasons.push('unsupported-candidate-kind');
  if (!nonempty(c.sourceReference) || !nonempty(c.candidateVersion) || !nonempty(c.baselineVersion)) reasons.push('versioned-source-missing');
  if (!same(c.baselineVersion, ctx.baselineVersion)) reasons.push('baseline-changed-or-unknown');
  if (!SHA256.test(c.inputDigest || '') || !same(c.inputDigest, ctx.inputDigest)) reasons.push('input-changed-or-unknown');
  if (!SHA256.test(c.contractDigest || '') || !same(c.contractDigest, ctx.contractDigest)) reasons.push('evaluation-contract-changed-or-unknown');
  if (!nonempty(c.rollbackReference)) reasons.push('rollback-missing');
  if (c.permissionChange !== false || c.newAccount !== false || c.newSpend !== false) reasons.push('outside-existing-private-authority');
  if (!c.availability || c.availability.accessVerified !== true || !nonempty(c.availability.evidenceReference)) reasons.push('availability-unverified');
  if (!c.budget || c.budget.withinExistingAllowance !== true || !nonempty(c.budget.evidenceReference)) reasons.push('resource-evidence-missing');
  if (reasons.length) return result('blocked');
  const evaluation = c.evaluation;
  if (!evaluation) return result('ready-for-private-trial');
  if (!same(evaluation.candidateVersion, c.candidateVersion) || !same(evaluation.baselineVersion, c.baselineVersion) || !same(evaluation.inputDigest, c.inputDigest) || !same(evaluation.contractDigest, c.contractDigest)) reasons.push('evaluation-version-mismatch');
  if (!nonempty(evaluation.evidenceReference) || !Number.isInteger(evaluation.heldOutCases) || evaluation.heldOutCases < 1 || evaluation.failureCasesIncluded !== true) reasons.push('representative-evaluation-missing');
  const m = evaluation.metrics;
  if (!Array.isArray(m) || !m.length || m.some(x => !nonempty(x.name) || !['higher','lower'].includes(x.direction) || !Number.isFinite(x.baseline) || !Number.isFinite(x.candidate) || typeof x.guardrail !== 'boolean')) reasons.push('metrics-missing-or-invalid');
  if (reasons.length) return result('blocked');
  if (!m.some(x => x.guardrail)) { reasons.push('quality-guardrail-missing'); return result('blocked'); }
  const delta = x => (x.candidate - x.baseline) * (x.direction === 'higher' ? 1 : -1);
  if (m.some(x => x.guardrail && delta(x) < 0) || evaluation.seriousRegression !== false) {
    reasons.push('quality-or-serious-regression'); return result('keep-baseline');
  }
  if (!m.some(x => delta(x) > 0)) { reasons.push('no-measured-improvement'); return result('keep-baseline'); }
  const r = c.independentReview;
  if (!r || !nonempty(r.reviewer) || !nonempty(c.builder) || r.reviewer === c.builder || r.accepted !== true || !same(r.candidateVersion, c.candidateVersion) || !same(r.inputDigest, c.inputDigest) || !same(r.contractDigest, c.contractDigest) || !nonempty(r.evidenceReference)) {
    reasons.push('independent-exact-version-review-missing'); return result('blocked');
  }
  // Adoption and recurring execution are deliberately not writable states here.
  return result('ready-for-owner-adoption-review', { evaluationDigest: digest(evaluation) });
}

function reviewLedger(ledger, contextById = {}) {
  if (!ledger || !Array.isArray(ledger.entries)) throw new Error('Expected the existing improvement ledger entries array');
  const seen = new Set();
  return ledger.entries.filter(e => e && e.capabilityTrial).map(e => {
    if (!nonempty(e.id) || seen.has(e.id)) throw new Error('Missing or duplicate improvement ID');
    seen.add(e.id);
    return assessCapability({ ...e.capabilityTrial, id: e.id, owner: e.owner }, contextById[e.id]);
  });
}

module.exports = { assessCapability, reviewLedger };
