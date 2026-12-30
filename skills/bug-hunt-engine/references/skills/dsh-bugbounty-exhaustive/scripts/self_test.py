"""Offline acceptance checks for coverage bookkeeping, never target traffic."""
import importlib.util
import json
import tempfile
import unittest
import subprocess
import sys
import hashlib
from pathlib import Path

sys.dont_write_bytecode = True

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / 'scripts/hunt_ledger.py'
spec = importlib.util.spec_from_file_location('hunt_ledger', SCRIPT)
ledger = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ledger)


class CoverageTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.config = dict(campaign_id='offline-fixture', authorization_ref='fixture only',
                           allowed_origins=['https://app.example.test'],
                           excluded_path_prefixes=['/production'],
                           limits=dict(max_surfaces=8, max_mixed_tasks=30, max_chain_length=3))
        self.db = ledger.Campaign.create(self.root/'campaign.sqlite', self.config)
        self.addCleanup(self.db.close)
        self.evidence = self.root/'evidence.txt'
        self.evidence.write_text('Synthetic baseline, negative control and observation. No target tested.')
        self.surface = self.add_surface('anonymous')

    def add_surface(self, role):
        return self.db.add_surface(dict(url='https://app.example.test/api/item',
                                        context=dict(role=role, version='v1'), reason='fixture'))

    def ready(self, task, kind='test'):
        self.db.assess(dict(task_id=task, state='ready', kind=kind,
                            reason='fixture applies', oracle='Expected access boundary holds',
                            prerequisites='Only synthetic artifacts'))

    def result(self, task, state):
        self.db.record(dict(task_id=task, state=state, reason='synthetic result',
                            observed='Synthetic observation', evidence=['evidence.txt'],
                            controls=dict(baseline='evidence.txt', negative='evidence.txt'),
                            reproduced=True))

    def test_all_two_thousand_and_first_success_does_not_complete(self):
        tasks = self.db.tasks(self.surface)
        self.assertEqual(len(tasks), 2000)
        self.ready(tasks[0]['id'])
        self.result(tasks[0]['id'], 'confirmed')
        status = self.db.status()
        self.assertFalse(status['complete'])
        self.assertEqual(status['states']['pending'], 1999)

    def test_new_context_reopens_all_and_duplicate_is_idempotent(self):
        other = self.add_surface('member')
        self.assertNotEqual(other, self.surface)
        self.assertEqual(self.add_surface('member'), other)
        self.assertEqual(len(self.db.tasks(other)), 2000)
        self.assertEqual(self.db.status()['total'], 4000)

    def test_scope_and_caps_do_not_silently_finish(self):
        for url in ['https://app.example.test.evil.test/', 'https://other.example.test/',
                    'https://app.example.test/production/data',
                    'https://app.example.test/%70roduction/data',
                    'https://user:password@app.example.test/']:
            with self.assertRaises(ValueError):
                self.db.add_surface(dict(url=url, context={}, reason='fixture'))
        self.assertFalse(self.db.status()['complete'])

    def test_errors_and_missing_artifacts_are_not_negative(self):
        task = self.db.tasks(self.surface)[0]['id']
        self.ready(task)
        with self.assertRaises(ValueError):
            self.db.record(dict(task_id=task, state='confirmed', reason='HTTP 200',
                                evidence=[], observed='200', reproduced=True, controls={}))
        self.result(task, 'inconclusive')
        self.assertFalse(self.db.status()['complete'])

    def test_pairs_preserve_direction_and_do_not_replace_baseline(self):
        tasks = self.db.tasks(self.surface)
        for task in tasks[:2]:
            self.ready(task['id'])
        self.db.generate_pairs(self.surface)
        mixed = self.db.tasks(self.surface, 'mixed')
        self.assertEqual(len(mixed), 2)
        self.assertEqual(mixed[0]['methods'], list(reversed(mixed[1]['methods'])))
        self.assertEqual(self.db.generate_pairs(self.surface)['created'], 0)
        self.assertEqual(len(self.db.tasks(self.surface, 'baseline')), 2000)

    def test_false_completion_without_branch_review_is_rejected(self):
        self.assertIn('unreviewed_surfaces', self.db.status())
        self.assertEqual(self.db.status()['unreviewed_surfaces'], 1)
        with self.assertRaises(ValueError):
            self.db.review(dict(surface_id=self.surface, reason='', evidence=[]))

    def test_lost_evidence_reopens_completion(self):
        task = self.db.tasks(self.surface)[0]['id']
        self.ready(task)
        self.result(task, 'not_reproduced')
        self.evidence.write_text('Changed artifact')
        self.assertGreater(self.db.status()['invalid_evidence'], 0)

    def test_atomic_exclusion_needs_proof_and_pending_is_not_zero(self):
        task = self.db.tasks(self.surface)[0]['id']
        with self.assertRaises(ValueError):
            self.db.assess(dict(task_id=task, state='not_applicable', kind='test',
                                reason='not seen', evidence=[]))
        self.db.assess(dict(task_id=task, state='blocked', kind='test',
                            reason='Second controlled identity unavailable'))
        self.assertEqual(self.db.status()['states']['blocked'], 1)
        self.assertFalse(self.db.status()['complete'])

    def test_complete_requires_every_disposition_and_review(self):
        for task in self.db.tasks(self.surface):
            self.db.assess(dict(task_id=task['id'], state='not_applicable', kind='test',
                                reason='Synthetic fixture has no executable surface', evidence=['evidence.txt']))
        self.assertFalse(self.db.status()['complete'])
        self.db.review(dict(surface_id=self.surface, reason='Fixture closure',
                            branch_review='No further synthetic nodes',
                            higher_order_review='No applicable technical methods', evidence=['evidence.txt']))
        self.assertTrue(self.db.status()['complete'])

    def test_mix_cap_preserves_missing_pairs_and_manual_chain(self):
        for task in self.db.tasks(self.surface)[:3]:
            self.ready(task['id'])
        self.db.config['limits']['max_mixed_tasks'] = 1
        result = self.db.generate_pairs(self.surface)
        self.assertTrue(result['capped'])
        self.assertEqual(self.db.status()['unmaterialized_ordered_pairs'], 5)
        with self.assertRaises(ValueError):
            self.db.add_mix(dict(surface_id=self.surface, methods=['001', '002', '003'],
                                 hypothesis='Synthetic causal chain', preconditions='Fixture only',
                                 oracle='Synthetic condition'))
        self.assertEqual(len(self.db.status()['deferred_candidate_events']), 1)

    def test_procedure_cannot_stand_in_for_technical_result(self):
        task = self.db.tasks(self.surface)[0]['id']
        self.ready(task)
        with self.assertRaises(ValueError):
            self.result(task, 'documented')

    def test_evidence_cannot_escape_campaign(self):
        with self.assertRaises(ValueError):
            self.db.artifacts(['../outside.txt'])

    def test_chain_length_cap_preserves_candidate(self):
        tasks = self.db.tasks(self.surface)
        for task in tasks[:4]:
            self.ready(task['id'])
        with self.assertRaises(ValueError):
            self.db.add_mix(dict(surface_id=self.surface, methods=['001', '002', '003', '004'],
                                 hypothesis='Synthetic extension', preconditions='Fixture only',
                                 oracle='Synthetic condition'))
        self.assertEqual(len(self.db.status()['deferred_candidate_events']), 1)

    def test_mixed_candidate_requires_compatibility_and_component_controls(self):
        for task in self.db.tasks(self.surface)[:2]:
            self.ready(task['id'])
        self.db.generate_pairs(self.surface)
        task = self.db.tasks(self.surface, 'mixed')[0]
        with self.assertRaises(ValueError):
            self.ready(task['id'], kind='procedure')
        with self.assertRaises(ValueError):
            self.ready(task['id'])
        self.db.assess(dict(task_id=task['id'], state='ready', kind='test',
                            reason='Synthetic causal relationship', hypothesis='Synthetic only',
                            compatibility='Synthetic shared object', oracle='Synthetic invariant',
                            prerequisites='Fixture only'))
        with self.assertRaises(ValueError):
            self.result(task['id'], 'confirmed')
        self.db.record(dict(task_id=task['id'], state='confirmed', reason='Synthetic proof',
                            observed='Synthetic boundary observation', evidence=['evidence.txt'],
                            methods=task['methods'], reproduced=True,
                            controls=dict(baseline='evidence.txt', negative='evidence.txt',
                                          component_1='evidence.txt', component_2='evidence.txt')))
        self.assertEqual(self.db.status()['states']['confirmed'], 1)

    def test_surface_cap_and_state_survive_reopening(self):
        self.db.config['limits']['max_surfaces'] = 1
        with self.assertRaises(ValueError):
            self.add_surface('member')
        other = ledger.Campaign(self.db.path)
        try:
            self.assertEqual(len(other.tasks()), 2000)
            self.assertEqual(len(other.status()['deferred_candidate_events']), 1)
        finally:
            other.close()

    def test_cli_resume_and_status_exit_code(self):
        status = subprocess.run([sys.executable, str(SCRIPT), 'status', '--db', str(self.db.path)],
                                capture_output=True, text=True, encoding='utf-8')
        self.assertEqual(status.returncode, 2, status.stderr)
        self.assertFalse(json.loads(status.stdout)['complete'])
        next_page = subprocess.run([sys.executable, str(SCRIPT), 'next', '--db', str(self.db.path),
                                    '--limit', '3', '--layer', 'baseline'],
                                   capture_output=True, text=True, encoding='utf-8')
        self.assertEqual(next_page.returncode, 0, next_page.stderr)
        self.assertEqual(len(json.loads(next_page.stdout)), 3)

    def test_missing_baseline_obligation_cannot_close(self):
        task = self.db.tasks(self.surface)[0]['id']
        with self.db.conn:
            self.db.conn.execute('DELETE FROM tasks WHERE id=?', (task,))
        self.assertGreater(self.db.status()['invalid_baseline_obligations'], 0)
        self.assertFalse(self.db.status()['complete'])

    def test_both_corpora_have_complete_independent_namespaces(self):
        cards = ledger.catalog()
        expected = {f'{i:03d}' for i in range(1, 1001)} | {f'M{i:04d}' for i in range(1, 1001)}
        self.assertEqual(len(cards), 2000)
        self.assertEqual({c['id'] for c in cards}, expected)
        self.assertEqual(sum(c['corpus'] == 'original' for c in cards), 1000)
        self.assertEqual(sum(c['corpus'] == 'methods-v2' for c in cards), 1000)

    def test_cross_corpus_pairs_and_longer_chain_are_independent(self):
        for method in ['001', 'M0001', 'M1000']:
            self.ready(self.surface+':'+method)
        self.db.generate_pairs(self.surface)
        pairs = {tuple(t['methods']) for t in self.db.tasks(self.surface, 'mixed')}
        self.assertEqual(len(pairs), 6)
        self.assertIn(('001', 'M0001'), pairs)
        self.assertIn(('M0001', '001'), pairs)
        self.assertIn(('M0001', 'M1000'), pairs)
        mixed = self.db.add_mix(dict(surface_id=self.surface, methods=['M0001', '001', 'M1000'],
                                    hypothesis='Synthetic cross-layer causal chain',
                                    preconditions='Local fixture only', oracle='Synthetic invariant'))
        self.assertEqual(self.db.task_row(mixed)['layer'], 'mixed')
        stats = self.db.status()['ordered_pair_coverage']
        self.assertEqual(stats['expected_cross_corpus'], 4)
        self.assertEqual(stats['materialized_cross_corpus'], 4)

    def test_closing_original_layer_leaves_entire_new_layer_pending(self):
        for task in self.db.tasks(self.surface):
            if task['methods'][0].startswith('M'):
                continue
            self.db.assess(dict(task_id=task['id'], state='not_applicable', kind='test',
                                reason='Synthetic original-layer exclusion', evidence=['evidence.txt']))
        self.db.review(dict(surface_id=self.surface, reason='Synthetic review',
                            branch_review='Fixture only', higher_order_review='No causal edges yet',
                            evidence=['evidence.txt']))
        status = self.db.status()
        self.assertFalse(status['complete'])
        self.assertEqual(status['corpus_coverage']['original']['states']['not_applicable'], 1000)
        self.assertEqual(status['corpus_coverage']['methods-v2']['states']['pending'], 1000)

    def test_new_layer_first_success_and_last_id_stay_accounted(self):
        self.ready(self.surface+':M0001')
        self.result(self.surface+':M0001', 'confirmed')
        self.assertFalse(self.db.status()['complete'])
        self.assertEqual(self.db.task_row(self.surface+':M1000')['state'], 'pending')
        with self.db.conn:
            self.db.conn.execute('DELETE FROM tasks WHERE id=?', (self.surface+':M1000',))
        self.assertGreater(self.db.status()['invalid_baseline_obligations'], 0)

    def test_cli_explicit_new_ids_and_layer_pagination(self):
        for args, expected in [(['--id', 'm0001'], 'M0001'),
                               (['--id', '1'], '001'),
                               (['--corpus', 'methods-v2', '--offset', '999', '--limit', '1'], 'M1000')]:
            result = subprocess.run([sys.executable, str(SCRIPT), 'cards', *args],
                                    capture_output=True, text=True, encoding='utf-8')
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertEqual(json.loads(result.stdout)[0]['id'], expected)

    def legacy_fixture(self):
        with self.db.conn:
            for task in self.db.tasks():
                if task['layer'] == 'baseline' and task['methods'][0].startswith('M'):
                    self.db.conn.execute('DELETE FROM tasks WHERE id=?', (task['id'],))
            self.db.conn.execute("UPDATE meta SET value=? WHERE key='catalog_hash'",
                                 (ledger.manifest()['extension_from']['campaign_catalog_hash'],))

    def test_explicit_extension_preserves_original_database_and_history(self):
        self.add_surface('member')
        first = self.surface+':001'
        self.ready(first)
        self.result(first, 'confirmed')
        self.legacy_fixture()
        originals = [tuple(r) for r in self.db.conn.execute('SELECT * FROM tasks ORDER BY seq')]
        history = [tuple(r) for r in self.db.conn.execute('SELECT * FROM events ORDER BY seq')]
        before = hashlib.sha256(self.db.path.read_bytes()).hexdigest()
        output = self.root/'extended.sqlite'
        result = ledger.extend_campaign(self.db.path, output)
        self.assertEqual(result['added_obligations'], 2000)
        self.assertEqual(hashlib.sha256(self.db.path.read_bytes()).hexdigest(), before)
        extended = ledger.Campaign(output)
        try:
            self.assertEqual(len(extended.tasks()), 4000)
            self.assertEqual(extended.task_row(first)['state'], 'confirmed')
            rows = [tuple(r) for r in extended.conn.execute('SELECT * FROM tasks ORDER BY seq')]
            self.assertEqual(rows[:len(originals)], originals)
            events = [tuple(r) for r in extended.conn.execute('SELECT * FROM events ORDER BY seq')]
            self.assertEqual(events[:len(history)], history)
            self.assertEqual(extended.status()['unreviewed_surfaces'], 2)
            self.assertEqual(extended.status()['corpus_coverage']['methods-v2']['states']['pending'], 2000)
        finally:
            extended.close()

    def test_unknown_or_incomplete_legacy_catalog_refuses_extension(self):
        self.legacy_fixture()
        with self.db.conn:
            self.db.conn.execute('DELETE FROM tasks WHERE id=?', (self.surface+':1000',))
        with self.assertRaises(ValueError):
            ledger.extend_campaign(self.db.path, self.root/'incomplete.sqlite')
        self.assertFalse((self.root/'incomplete.sqlite').exists())
        with self.db.conn:
            self.db.conn.execute("UPDATE meta SET value='unknown' WHERE key='catalog_hash'")
        with self.assertRaises(ValueError):
            ledger.extend_campaign(self.db.path, self.root/'unknown.sqlite')
        self.assertFalse((self.root/'unknown.sqlite').exists())


if __name__ == '__main__':
    unittest.main(verbosity=2)


