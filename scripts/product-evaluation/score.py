#!/usr/bin/env python3
"""PD-001: offline evaluation arithmetic and evidence-completeness checks.

No network, model calls or source verification. Independent human/model reviewers
must inspect actual frozen evidence before filling the review. Synthetic unit
fixtures test this program; they are not product benchmark results.
"""
import argparse
from datetime import datetime
import hashlib
import json
import math
from pathlib import Path
import sys


def sha_bytes(data):
    return hashlib.sha256(data).hexdigest()


def read_json(path):
    raw = Path(path).read_bytes()
    return json.loads(raw), sha_bytes(raw)


def nonempty(v):
    return isinstance(v, str) and bool(v.strip())


def refs_ok(v):
    return isinstance(v, list) and bool(v) and all(nonempty(x) for x in v)


def digest_ok(v):
    return isinstance(v, str) and len(v) == 64 and all(c in '0123456789abcdef' for c in v)


def number(v):
    return not isinstance(v, bool) and isinstance(v, (float, int)) and math.isfinite(v) and v >= 0


def instant(v):
    if not nonempty(v):
        raise ValueError('missing timestamp')
    x = datetime.fromisoformat(v.replace('Z', '+00:00'))
    if x.tzinfo is None:
        raise ValueError('timestamp requires timezone')
    return x


def indexed(rows, key):
    if not isinstance(rows, list):
        return {}, False
    out = {}
    for row in rows:
        if not isinstance(row, dict) or not nonempty(row.get(key)) or row[key] in out:
            return {}, False
        out[row[key]] = row
    return out, True


def expected_fields(contract, record_ids):
    out = {}
    for rid in record_ids:
        for f in contract['record_fields']:
            out[f'record:{rid}:{f["key"]}'] = {'scope': 'records', 'critical': bool(f['critical_group']), 'record_id': rid, 'field': f['key']}
    for task in contract['tasks']:
        for field in task['required_output_fields']:
            out[f'task:{task["task_id"]}:{field}'] = {'scope': task['split'], 'critical': field in task['critical_output_fields'], 'task_id': task['task_id'], 'field': field}
    return out


def evaluate(contract, reference, review, timing, candidate, baseline, hashes):
    """All objects plus hashes of their actual file bytes. Never authenticates receipts."""
    errors, failures = [], []
    result = {'schema_version': 1, 'product_id': 'PD-001', 'decision': 'INCOMPLETE', 'errors': errors, 'failed_gates': failures,
              'metrics': None, 'authority_granted': False, 'customer_demand_proven': False,
              'interpretation': 'Offline completeness and arithmetic over independent review attestations. Sources and reviewer identities are not authenticated by this script.'}
    try:
        if contract.get('contract_id') != 'PD001-EVAL-1' or contract.get('scope', {}).get('curated_record_count') != 50:
            errors.append('unsupported-contract-or-record-count')
        required_thresholds = {'overall_field_accuracy_min': .95, 'critical_accuracy_min': 1.0, 'material_claim_support_min': 1.0, 'verified_time_saving_min': .30}
        if any(not number(contract.get('thresholds', {}).get(k)) or contract['thresholds'][k] < v for k, v in required_thresholds.items()):
            errors.append('contract-weakens-required-target')
        if reference.get('status') != 'frozen' or review.get('status') != 'complete' or timing.get('status') != 'complete':
            errors.append('evaluation-not-completed')
        for label, obj in [('reference', reference), ('review', review), ('timing', timing)]:
            for field, actual in [('contract_sha256', hashes.get('contract')), ('dataset_sha256', hashes.get('dataset')), ('source_bundle_sha256', hashes.get('source_bundle'))]:
                if not digest_ok(actual) or obj.get(field) != actual:
                    errors.append(f'{label}-{field}-mismatch-or-missing')
        if reference.get('task_suite_sha256') != hashes.get('task_suite') or contract.get('task_suite_sha256') != hashes.get('task_suite'):
            errors.append('task-suite-mismatch')
        if review.get('reference_key_sha256') != hashes.get('reference'):
            errors.append('reference-key-mismatch')
        for label, obj in [('review', review), ('timing', timing)]:
            for field, actual in [('candidate_output_sha256', hashes.get('candidate')), ('baseline_output_sha256', hashes.get('baseline'))]:
                if not digest_ok(actual) or obj.get(field) != actual:
                    errors.append(f'{label}-{field}-mismatch-or-missing')
        for label, obj in [('candidate', candidate), ('baseline', baseline)]:
            if obj.get('dataset_sha256') != hashes.get('dataset') or obj.get('source_bundle_sha256') != hashes.get('source_bundle'):
                errors.append(f'{label}-source-mismatch')
            if obj.get('as_of') != reference.get('as_of') or not nonempty(obj.get('implementation_revision')):
                errors.append(f'{label}-asof-or-revision-missing')
        if candidate.get('method') != 'explorer' or baseline.get('method') != 'current-workflow':
            errors.append('comparison-method-mismatch')
        if not nonempty(review.get('reviewer_id')) or not nonempty(review.get('builder_id')) or review['reviewer_id'] == review['builder_id']:
            errors.append('independent-reviewer-missing')
        if not nonempty(reference.get('reference_reviewer_id')) or reference['reference_reviewer_id'] == review.get('builder_id'):
            errors.append('independent-reference-reviewer-missing')
        integrity = reference.get('heldout_integrity', {})
        if integrity.get('reserved_before_tuning') is not True or integrity.get('reference_answers_exposed_to_builder') is not False or integrity.get('heldout_cases_exposed_before_freeze') is not False:
            errors.append('heldout-integrity-unverified-or-exposed')
        try:
            if not (instant(reference.get('reference_frozen_at')) <= instant(integrity.get('candidate_frozen_at')) <= instant(integrity.get('heldout_released_at')) <= instant(candidate.get('started_at')) <= instant(candidate.get('finished_at')) <= instant(review.get('reviewed_at'))):
                errors.append('freeze-release-run-review-order-invalid')
            if instant(review.get('candidate_started_at')) != instant(candidate.get('started_at')):
                errors.append('review-run-start-mismatch')
            if not (instant(reference.get('reference_frozen_at')) <= instant(baseline.get('started_at')) <= instant(baseline.get('finished_at')) <= instant(review.get('reviewed_at'))):
                errors.append('baseline-run-order-invalid')
        except (ValueError, TypeError):
            errors.append('timestamps-missing-invalid-or-naive')
        ids = reference.get('curated_record_ids')
        if not isinstance(ids, list) or len(ids) != 50 or len(set(ids)) != 50 or any(not nonempty(x) for x in ids):
            errors.append('reference-must-bind-50-unique-records')
            return result
        if set(ids) != set(hashes.get('dataset_record_ids', [])):
            errors.append('reference-records-do-not-match-dataset')
        task_ids = [t['task_id'] for t in contract['tasks']]
        if len(task_ids) != 10 or len(set(task_ids)) != 10 or sum(t['split'] == 'held-out' for t in contract['tasks']) != 3:
            errors.append('invalid-task-split')
        expected = expected_fields(contract, ids)
        # Reference answers contain actual expected values or explicit bounded unknowns.
        for key, info in expected.items():
            group = reference.get('record_expectations', {}) if 'record_id' in info else reference.get('task_expectations', {})
            item_id = info.get('record_id', info.get('task_id'))
            exp = group.get(item_id, {}).get(info['field'])
            if not isinstance(exp, dict) or 'value' not in exp or exp.get('status') not in contract['value_status_vocabulary'] or not refs_ok(exp.get('evidence_refs')) or (exp.get('status') == 'known' and exp.get('value') is None):
                errors.append('reference-answer-incomplete:' + key)
            elif exp['status'] != 'known' and not nonempty(exp.get('reason')):
                errors.append('reference-unknown-reason-missing:' + key)
        checks = review.get('field_checks', {})
        if not isinstance(checks, dict) or set(checks) != set(expected):
            errors.append('independent-field-audit-incomplete-or-extra-fields')
        else:
            for key, check in checks.items():
                if not isinstance(check, dict) or not isinstance(check.get('correct'), bool) or not refs_ok(check.get('evidence_refs')):
                    errors.append('field-review-unfinished:' + key)
        if review.get('claim_inventory_complete') is not True:
            errors.append('material-claim-inventory-unverified')
        claims = review.get('claim_checks')
        if not isinstance(claims, list) or not claims:
            errors.append('claim-audit-missing')
        else:
            seen_claims = set()
            for claim in claims:
                if not isinstance(claim, dict) or not nonempty(claim.get('claim_id')) or claim.get('claim_id') in seen_claims or not nonempty(claim.get('location')) or not isinstance(claim.get('material'), bool) or not isinstance(claim.get('supported'), bool):
                    errors.append('claim-review-unfinished-or-duplicate')
                else:
                    seen_claims.add(claim['claim_id'])
        gates = review.get('hard_gates', {})
        if not isinstance(gates, dict) or any(not isinstance(gates.get(k), bool) for k in contract['hard_gates']):
            errors.append('hard-gate-review-incomplete')
        pairs, pair_ok = indexed(timing.get('pairs'), 'task_id')
        if not pair_ok or set(pairs) != set(task_ids):
            errors.append('timing-requires-all-10-paired-tasks')
        setup = timing.get('method_setup_seconds', {})
        for method in ['current-workflow', 'explorer']:
            if not number(setup.get(method)):
                errors.append('setup-time-unmeasured:' + method)
        orders = set()
        for task_id, pair in pairs.items():
            order = pair.get('order')
            if order not in ['current-workflow-first', 'explorer-first']:
                errors.append('timing-order-unrecorded:' + task_id)
            else:
                orders.add(order)
            for method in ['current-workflow', 'explorer']:
                times = pair.get(method, {})
                if not isinstance(times, dict) or any(not number(times.get(k)) for k in contract['timing_rules']['components_seconds']) or not nonempty(times.get('timing_evidence_ref')):
                    errors.append('timing-evidence-unmeasured:' + task_id + ':' + method)
                elif sum(times[k] for k in contract['timing_rules']['components_seconds']) <= 0:
                    errors.append('zero-total-task-time:' + task_id + ':' + method)
                if not isinstance(times.get('quality_after_correction_pass'), bool):
                    errors.append('matched-task-quality-unreviewed:' + task_id + ':' + method)
                elif not times['quality_after_correction_pass']:
                    failures.append('matched-task-quality-failed:' + task_id + ':' + method)
        if len(orders) != 2:
            errors.append('timing-not-counterbalanced')
        records, records_ok = indexed(candidate.get('records'), 'record_id')
        answers, answers_ok = indexed(candidate.get('answers'), 'task_id')
        base_answers, base_ok = indexed(baseline.get('answers'), 'task_id')
        if not records_ok or not answers_ok or not base_ok:
            errors.append('malformed-or-duplicate-output-identities')
        elif set(base_answers) != set(task_ids) or any(not nonempty(x.get('answer_text')) for x in base_answers.values()):
            errors.append('baseline-task-output-incomplete')
        if set(records) - set(ids) or set(answers) - set(task_ids):
            errors.append('candidate-output-outside-frozen-scope')
        if errors:
            return result
        # Missing candidate fields stay in the full fixed denominator and are wrong.
        groups = {s: {'correct': 0, 'total': 0} for s in ['records', 'development', 'held-out']}
        correct = critical_correct = critical_total = 0
        unknown_reference_fields = 0
        status_counts = {}
        for key, info in expected.items():
            row = records.get(info['record_id'], {}) if 'record_id' in info else answers.get(info['task_id'], {})
            atom = row.get('fields', {}).get(info['field'])
            structurally_valid = isinstance(atom, dict) and 'value' in atom and atom.get('status') in contract['value_status_vocabulary'] and atom.get('verification_scope') in contract['verification_scope_vocabulary'] and isinstance(atom.get('evidence_refs'), list) and (atom.get('status') != 'known' or atom.get('value') is not None)
            if structurally_valid and info.get('field') == 'adoption_stage' and atom['status'] == 'known' and atom['value'] not in contract['adoption_stage_vocabulary']:
                structurally_valid = False
            ok = structurally_valid and checks[key]['correct']
            groups[info['scope']]['total'] += 1
            groups[info['scope']]['correct'] += int(ok)
            correct += int(ok)
            if info['critical']:
                critical_total += 1
                critical_correct += int(ok)
                if not ok:
                    failures.append('critical-field-inaccurate:' + key)
            group = reference['record_expectations'] if 'record_id' in info else reference['task_expectations']
            ident = info.get('record_id', info.get('task_id'))
            ref_status = group[ident][info['field']]['status']
            unknown_reference_fields += int(ref_status == 'unknown')
            if ref_status not in status_counts: status_counts[ref_status] = {'correct': 0, 'total': 0}
            status_counts[ref_status]['total'] += 1
            status_counts[ref_status]['correct'] += int(ok)
        material = [c for c in claims if c['material']]
        if not material:
            errors.append('no-material-claims-audited')
            return result
        supported = sum(c['supported'] is True and refs_ok(c.get('evidence_refs')) for c in material)
        for k in contract['hard_gates']:
            if gates[k] is not True:
                failures.append('hard-gate-failed:' + k)
        if any(not isinstance(row.get('hold'), dict) or row['hold'].get('status') not in ['held', 'not-held', 'unknown'] or not nonempty(row['hold'].get('reason')) or not isinstance(row['hold'].get('evidence_refs'), list) for row in records.values()):
            failures.append('hold-state-missing-or-invalid')
        totals = {m: setup[m] + sum(sum(p[m][k] for k in contract['timing_rules']['components_seconds']) for p in pairs.values()) for m in ['current-workflow', 'explorer']}
        saving = 1 - totals['explorer'] / totals['current-workflow']
        accuracy = correct / len(expected)
        support_rate = supported / len(material)
        if accuracy < contract['thresholds']['overall_field_accuracy_min']:
            failures.append('overall-field-accuracy-below-target')
        if support_rate < contract['thresholds']['material_claim_support_min']:
            failures.append('material-claim-support-below-target')
        qualified_saving = saving if not failures else None
        if qualified_saving is None:
            failures.append('verified-time-saving-unavailable-quality-failed')
        elif qualified_saving + 1e-12 < contract['thresholds']['verified_time_saving_min']:
            failures.append('verified-time-saving-below-target')
        result['metrics'] = {'overall_field_accuracy': accuracy, 'correct_fields': correct, 'audited_fields': len(expected), 'critical_accuracy': critical_correct / critical_total,
                             'critical_fields': critical_total, 'by_scope': {k: {**v, 'accuracy': v['correct'] / v['total']} for k, v in groups.items()},
                             'reference_unknown_fields': unknown_reference_fields, 'by_reference_status': {k: {**v, 'accuracy': v['correct'] / v['total']} for k, v in status_counts.items()}, 'material_claim_support': support_rate, 'material_claims': len(material),
                             'supported_material_claims': supported, 'workflow_seconds': totals, 'observed_time_difference': saving, 'verified_time_saving': qualified_saving,
                             'heldout_unit': contract['scope']['heldout_unit']}
        result['decision'] = 'NOT_MET' if failures else 'MET_PRIVATE_PILOT_TARGETS'
        return result
    except (KeyError, TypeError, ValueError, ZeroDivisionError) as exc:
        errors.append('malformed-evaluation-input:' + str(exc))
        return result


def record_ids(dataset):
    rows = dataset if isinstance(dataset, list) else dataset.get('records', dataset.get('catalogue', {}).get('records', []))
    if not isinstance(rows, list):
        raise ValueError('dataset needs a records array')
    ids = []
    for row in rows:
        if not isinstance(row, dict):
            raise ValueError('every dataset record must be an object')
        # PD-001 screening uses catalogue_id for canonical lineage. candidate_id
        # is a pilot display/selection locator and must never replace that identity.
        if 'catalogue_id' in row:
            canonical = row['catalogue_id']
        elif 'id' in row:
            canonical = row['id']
        else:
            canonical = row.get('record_id')
        if not nonempty(canonical):
            raise ValueError('record requires catalogue_id, id or record_id; candidate_id is not canonical')
        for alternate in ('id', 'record_id'):
            if alternate in row and row[alternate] != canonical:
                raise ValueError('conflicting canonical identity fields: ' + alternate)
        ids.append(canonical)
    if len(ids) != 50 or len(set(ids)) != 50:
        raise ValueError('dataset must contain exactly 50 distinct record IDs')
    return ids


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--contract', default=str(Path(__file__).with_name('contract.json')))
    ap.add_argument('--dataset', required=True)
    ap.add_argument('--source-bundle', required=True, help='Frozen local evidence bundle or its manifest; bytes are hashed, no sources fetched')
    ap.add_argument('--reference')
    ap.add_argument('--review')
    ap.add_argument('--timing')
    ap.add_argument('--candidate-output')
    ap.add_argument('--baseline-output')
    ap.add_argument('--scaffold-reference', action='store_true')
    ap.add_argument('--output', help='Optional NEW output file; refuses overwrite')
    a = ap.parse_args()
    try:
        contract, ch = read_json(a.contract)
        dataset, dh = read_json(a.dataset)
        ids = record_ids(dataset)
        sbh = sha_bytes(Path(a.source_bundle).read_bytes())
        directory = Path(a.contract).parent
        th = sha_bytes((directory/'development-tasks.json').read_bytes() + (directory/'heldout-tasks.json').read_bytes())
        if a.scaffold_reference:
            out, _ = read_json(directory/'reference-key.template.json')
            out.update(contract_sha256=ch, dataset_sha256=dh, source_bundle_sha256=sbh, task_suite_sha256=th, curated_record_ids=ids)
            empty = lambda: {'value': None, 'status': None, 'evidence_refs': [], 'reason': None}
            out['record_expectations'] = {rid: {f['key']: empty() for f in contract['record_fields']} for rid in ids}
            out['task_expectations'] = {t['task_id']: {f: empty() for f in t['required_output_fields']} for t in contract['tasks']}
        else:
            names = ['reference', 'review', 'timing', 'candidate_output', 'baseline_output']
            if any(not getattr(a, n) for n in names):
                raise ValueError('evaluation requires --reference --review --timing --candidate-output --baseline-output')
            ref, rh = read_json(a.reference)
            review, _ = read_json(a.review)
            timing, _ = read_json(a.timing)
            cand, cdh = read_json(a.candidate_output)
            base, bdh = read_json(a.baseline_output)
            out = evaluate(contract, ref, review, timing, cand, base, {'contract': ch, 'dataset': dh, 'source_bundle': sbh, 'task_suite': th, 'reference': rh, 'candidate': cdh, 'baseline': bdh, 'dataset_record_ids': ids})
        rendered = json.dumps(out, ensure_ascii=False, indent=2) + '\n'
        if a.output:
            with Path(a.output).open('x', encoding='utf-8') as handle:
                handle.write(rendered)
        else:
            sys.stdout.write(rendered)
        return 0 if a.scaffold_reference or out['decision'] == 'MET_PRIVATE_PILOT_TARGETS' else 2
    except (OSError, json.JSONDecodeError, ValueError) as exc:
        sys.stderr.write('PD-001 evaluation incomplete: ' + str(exc) + '\n')
        return 2


if __name__ == '__main__':
    raise SystemExit(main())
