"""Synthetic unit checks only. Nothing here is a CUAI performance result."""
import copy
import unittest
from score import evaluate, expected_fields, record_ids


class EvaluationGates(unittest.TestCase):
    def fixture(self):
        # Entirely synthetic, nonprivate contract. These software checks run
        # without the private real question suite, reference key or source data.
        fields = [('record_id', 'identity'), ('institution', 'identity'),
                  ('vendor', 'identity'), ('technology', None), ('use_case', None),
                  ('adoption_stage', 'adoption-stage'), ('adoption_date', 'adoption-stage'),
                  ('source_publication_date', None), ('source_url', None),
                  ('evidence_level', None), ('outcome', 'outcome'), ('limitations', None)]
        c = {'contract_id': 'PD001-EVAL-1',
             'scope': {'curated_record_count': 50, 'heldout_unit': 'synthetic test questions'},
             'thresholds': {'overall_field_accuracy_min': .95, 'critical_accuracy_min': 1.0,
                            'material_claim_support_min': 1.0, 'verified_time_saving_min': .30},
             'record_fields': [{'key': k, 'critical_group': g} for k, g in fields],
             'value_status_vocabulary': ['known', 'unknown', 'not-applicable', 'disputed'],
             'verification_scope_vocabulary': ['metadata-only', 'original-source-reviewed'],
             'adoption_stage_vocabulary': ['announcement', 'selection', 'demonstration', 'pilot',
                                          'deployment', 'measured-outcome', 'context-only', 'unknown'],
             'tasks': [{'task_id': f'synthetic-task-{i:02d}',
                        'split': 'development' if i < 7 else 'held-out',
                        'required_output_fields': ['field-a', 'field-b', 'field-c', 'field-d'],
                        'critical_output_fields': ['field-a', 'field-b']} for i in range(10)],
             'hard_gates': ['identity_accuracy', 'adoption_stage_accuracy', 'outcome_accuracy',
                            'material_claim_support', 'holds_preserved', 'unknowns_and_coverage_honest',
                            'no_unsupported_market_generalization'],
             'timing_rules': {'components_seconds': ['lookup', 'analysis', 'verification', 'correction', 'export']}}

        ids = [f'SYNTHETIC-{i:02d}' for i in range(50)]
        hashes = {k: str(i) * 64 for i, k in enumerate(['contract', 'dataset', 'source_bundle', 'task_suite', 'reference', 'candidate', 'baseline'], 1)}
        hashes['dataset_record_ids'] = ids
        c['task_suite_sha256'] = hashes['task_suite']
        atom = lambda value='synthetic': {'value': value, 'status': 'known', 'evidence_refs': ['SYNTHETIC-FIXTURE-NOT-A-SOURCE'], 'verification_scope': 'metadata-only'}
        exp = lambda: {'value': 'synthetic', 'status': 'known', 'evidence_refs': ['SYNTHETIC-FIXTURE-NOT-A-SOURCE'], 'reason': 'unit fixture only'}
        ref = {'status': 'frozen', 'contract_sha256': hashes['contract'], 'dataset_sha256': hashes['dataset'], 'source_bundle_sha256': hashes['source_bundle'], 'task_suite_sha256': hashes['task_suite'], 'curated_record_ids': ids,
               'reference_reviewer_id': 'synthetic-reference-reviewer', 'reference_frozen_at': '2026-01-01T00:00:00Z', 'as_of': '2026-01-01T00:00:00Z',
               'heldout_integrity': {'reserved_before_tuning': True, 'reference_answers_exposed_to_builder': False, 'heldout_cases_exposed_before_freeze': False, 'candidate_frozen_at': '2026-01-01T00:01:00Z', 'heldout_released_at': '2026-01-01T00:02:00Z'},
               'record_expectations': {rid: {f['key']: exp() for f in c['record_fields']} for rid in ids},
               'task_expectations': {t['task_id']: {f: exp() for f in t['required_output_fields']} for t in c['tasks']}}
        common = {'dataset_sha256': hashes['dataset'], 'source_bundle_sha256': hashes['source_bundle'], 'as_of': ref['as_of'], 'implementation_revision': 'synthetic-v1', 'started_at': '2026-01-01T00:03:00Z', 'finished_at': '2026-01-01T00:04:00Z'}
        answers = [{'task_id': t['task_id'], 'answer_text': 'SYNTHETIC UNIT FIXTURE ONLY', 'fields': {f: atom() for f in t['required_output_fields']}} for t in c['tasks']]
        cand = {**common, 'method': 'explorer', 'answers': answers, 'records': [{'record_id': rid, 'fields': {f['key']: atom('deployment' if f['key'] == 'adoption_stage' else rid if f['key'] == 'record_id' else 'synthetic') for f in c['record_fields']}, 'hold': {'status': 'unknown', 'reason': 'synthetic fixture', 'evidence_refs': ['SYNTHETIC']}} for rid in ids]}
        base = {**common, 'method': 'current-workflow', 'answers': copy.deepcopy(answers), 'records': []}
        review = {'status': 'complete', 'reviewer_id': 'synthetic-reviewer', 'builder_id': 'synthetic-builder', 'reference_key_sha256': hashes['reference'], 'candidate_started_at': common['started_at'], 'reviewed_at': '2026-01-01T00:05:00Z', 'claim_inventory_complete': True,
                  **{f'{k}_sha256': hashes[k] for k in ['contract', 'dataset', 'source_bundle']}, 'candidate_output_sha256': hashes['candidate'], 'baseline_output_sha256': hashes['baseline'],
                  'field_checks': {key: {'correct': True, 'evidence_refs': ['SYNTHETIC'], 'note': 'unit fixture only'} for key in expected_fields(c, ids)},
                  'claim_checks': [{'claim_id': 'synthetic-claim', 'location': 'synthetic fixture', 'material': True, 'supported': True, 'evidence_refs': ['SYNTHETIC']}], 'hard_gates': {k: True for k in c['hard_gates']}}
        timing = {'status': 'complete', **{f'{k}_sha256': hashes[k] for k in ['contract', 'dataset', 'source_bundle']}, 'candidate_output_sha256': hashes['candidate'], 'baseline_output_sha256': hashes['baseline'], 'method_setup_seconds': {'current-workflow': 0, 'explorer': 0},
                  'pairs': [{'task_id': t['task_id'], 'order': 'current-workflow-first' if i % 2 else 'explorer-first', **{m: {**{k: n for k in c['timing_rules']['components_seconds']}, 'quality_after_correction_pass': True, 'timing_evidence_ref': 'SYNTHETIC TIMING, NOT OBSERVED'} for m, n in [('current-workflow', 2), ('explorer', 1)]}} for i, t in enumerate(c['tasks'])]}
        return [c, ref, review, timing, cand, base, hashes]

    def test_valid_synthetic_fixture_arithmetic(self):
        r = evaluate(*self.fixture())
        self.assertEqual(r['decision'], 'MET_PRIVATE_PILOT_TARGETS')
        self.assertEqual(r['metrics']['audited_fields'], 640)
        self.assertEqual(r['metrics']['verified_time_saving'], .5)
        self.assertFalse(r['authority_granted'])
        self.assertFalse(r['customer_demand_proven'])

    def test_templates_do_not_pass(self):
        x = self.fixture(); x[1]['status'] = 'UNBOUND'; x[3]['status'] = 'NOT_RUN'
        r = evaluate(*x); self.assertEqual(r['decision'], 'INCOMPLETE'); self.assertIsNone(r['metrics'])

    def test_one_identity_error_blocks_despite_high_overall_accuracy(self):
        x = self.fixture(); x[2]['field_checks']['record:SYNTHETIC-00:institution']['correct'] = False
        r = evaluate(*x); self.assertEqual(r['decision'], 'NOT_MET'); self.assertGreater(r['metrics']['overall_field_accuracy'], .99)

    def test_one_unsupported_material_claim_blocks(self):
        x = self.fixture(); x[2]['claim_checks'][0]['supported'] = False
        r = evaluate(*x); self.assertEqual(r['decision'], 'NOT_MET'); self.assertEqual(r['metrics']['material_claim_support'], 0)

    def test_missing_claim_evidence_is_not_supported(self):
        x = self.fixture(); x[2]['claim_checks'][0]['evidence_refs'] = []
        self.assertEqual(evaluate(*x)['decision'], 'NOT_MET')

    def test_missing_field_stays_in_denominator(self):
        x = self.fixture(); del x[4]['records'][0]['fields']['technology']
        r = evaluate(*x); self.assertEqual(r['metrics']['audited_fields'], 640); self.assertEqual(r['metrics']['correct_fields'], 639)

    def test_unreviewed_field_is_incomplete(self):
        x = self.fixture(); x[2]['field_checks'].pop('record:SYNTHETIC-00:technology')
        self.assertEqual(evaluate(*x)['decision'], 'INCOMPLETE')

    def test_false_hold_gate_blocks(self):
        x = self.fixture(); x[2]['hard_gates']['holds_preserved'] = False
        self.assertEqual(evaluate(*x)['decision'], 'NOT_MET')

    def test_model_tuning_exposure_invalidates_holdout(self):
        x = self.fixture(); x[1]['heldout_integrity']['heldout_cases_exposed_before_freeze'] = True
        self.assertEqual(evaluate(*x)['decision'], 'INCOMPLETE')

    def test_changed_dataset_or_candidate_is_rejected(self):
        for changed in ['dataset', 'candidate']:
            x = self.fixture(); x[6][changed] = 'f' * 64
            self.assertEqual(evaluate(*x)['decision'], 'INCOMPLETE')

    def test_missing_timing_cannot_report_saving(self):
        x = self.fixture(); x[3]['pairs'][0]['explorer']['verification'] = None
        r = evaluate(*x); self.assertEqual(r['decision'], 'INCOMPLETE'); self.assertIsNone(r['metrics'])

    def test_correction_cost_can_remove_apparent_speed_gain(self):
        x = self.fixture()
        for pair in x[3]['pairs']: pair['explorer']['correction'] = 5
        r = evaluate(*x); self.assertEqual(r['decision'], 'NOT_MET'); self.assertAlmostEqual(r['metrics']['verified_time_saving'], .1)

    def test_unqualified_baseline_cannot_prove_saving(self):
        x = self.fixture(); x[3]['pairs'][0]['current-workflow']['quality_after_correction_pass'] = False
        r = evaluate(*x)
        self.assertEqual(r['decision'], 'NOT_MET')
        self.assertIsNone(r['metrics']['verified_time_saving'])

    def test_no_counterbalance_is_incomplete(self):
        x = self.fixture()
        for pair in x[3]['pairs']: pair['order'] = 'current-workflow-first'
        self.assertEqual(evaluate(*x)['decision'], 'INCOMPLETE')

    def test_unknowns_need_bounded_reference_reason(self):
        x = self.fixture(); f=x[1]['record_expectations']['SYNTHETIC-00']['outcome']; f['status']='unknown'; f['reason']=''
        self.assertEqual(evaluate(*x)['decision'], 'INCOMPLETE')

    def test_record_count_must_be_exact_and_unique(self):
        with self.assertRaises(ValueError): record_ids({'records': [{'id': 'same'}] * 50})
        with self.assertRaises(ValueError): record_ids({'records': [{'id': str(i)} for i in range(49)]})

    def test_screening_sample_uses_catalogue_identity_not_candidate_locator(self):
        # Mirrors the actual sample envelope/identity fields without copying its records.
        sample = {'schema_version': 1, 'product_id': 'PD-001', 'records': [
            {'catalogue_id': f'cuai-news:synthetic-case-{i:02d}',
             'candidate_id': f'PD001-{i + 1:03d}'} for i in range(50)]}
        ids = record_ids(sample)
        self.assertEqual(ids[0], 'cuai-news:synthetic-case-00')
        self.assertNotIn('PD001-001', ids)
        self.assertEqual(len(ids), 50)

    def test_conflicting_alternative_identities_are_rejected(self):
        for alternate in ['id', 'record_id']:
            sample = {'records': [{'catalogue_id': f'canonical-{i}',
                                    'candidate_id': f'candidate-{i}'} for i in range(50)]}
            sample['records'][0][alternate] = 'another-canonical-identity'
            with self.assertRaisesRegex(ValueError, 'conflicting canonical identity'):
                record_ids(sample)
        compatible = {'records': [{'catalogue_id': f'canonical-{i}', 'id': f'canonical-{i}',
                                   'record_id': f'canonical-{i}'} for i in range(50)]}
        self.assertEqual(record_ids(compatible)[0], 'canonical-0')

    def test_candidate_locator_alone_is_not_canonical(self):
        with self.assertRaisesRegex(ValueError, 'candidate_id is not canonical'):
            record_ids({'records': [{'candidate_id': f'PD001-{i:03d}'} for i in range(50)]})

    def test_thresholds_cannot_be_weakened(self):
        x = self.fixture(); x[0]['thresholds']['overall_field_accuracy_min'] = .8
        self.assertEqual(evaluate(*x)['decision'], 'INCOMPLETE')

    def test_invalid_adoption_stage_fails_critical_gate(self):
        x = self.fixture(); x[4]['records'][0]['fields']['adoption_stage']['value'] = 'probably-live'
        self.assertEqual(evaluate(*x)['decision'], 'NOT_MET')


if __name__ == '__main__':
    unittest.main()
