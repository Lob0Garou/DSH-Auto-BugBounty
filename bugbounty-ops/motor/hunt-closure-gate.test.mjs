#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { evaluateClosureGate } from './hunt-closure-gate.mjs';
import { emptyGraph, addHypothesis, addPrimitive, proposeChains, saveGraph, syncToLegacyState } from './hypothesis-graph.mjs';

function makeTmpEngagement(t, slug = 'gate-demo') {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'closure-gate-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const engDir = path.join(root, 'bugbounty-ops', 'esteira', 'engagements', slug);
  fs.mkdirSync(path.join(engDir, 'state'), { recursive: true });
  fs.mkdirSync(path.join(engDir, 'artifacts', 'evidence'), { recursive: true });
  return { root, engDir, slug };
}

function recordMemoryLesson(root, slug, outcome = 'refuted') {
  const memDir = path.join(root, 'bugbounty-ops', 'motor', 'memory');
  fs.mkdirSync(memDir, { recursive: true });
  fs.appendFileSync(
    path.join(memDir, 'lessons.jsonl'),
    JSON.stringify({ campaign: 'test-camp', target: slug, outcome }) + '\n',
    'utf8'
  );
}

function seedChecklist(engDir, slug, total = 8, tested = 6) {
  const items = [];
  for (let i = 1; i <= total; i++) {
    items.push({
      id: `m-0${i}`,
      kind: 'method',
      title: `Method ${i}`,
      status: i <= tested ? 'tested_negative' : 'pending',
      evidence: i <= tested ? `artifacts/evidence/m${i}.json` : null,
    });
  }
  fs.writeFileSync(path.join(engDir, 'state', 'method-checklist.json'), JSON.stringify({ slug, items }));
}

test('fresh engagement returns BLOCK_CLOSE (exit 1) with actionable commands', (t) => {
  const { root, slug } = makeTmpEngagement(t, 'fresh-target');
  const res = evaluateClosureGate({ slug, root });
  assert.equal(res.verdict, 'BLOCK_CLOSE');
  assert.equal(res.exitCode, 1);
  assert.ok(res.failingFloors.some((f) => f.floor === 'arsenal_bootstrap'));
  assert.ok(res.failingFloors.some((f) => f.floor === 'method_and_hypothesis_exhaustion'));
});

test('refused adversarial-review.md and empty 2-second pivots FAIL reinvention_pivots floor', (t) => {
  const { root, engDir, slug } = makeTmpEngagement(t, 'theater-target');
  const stateDir = path.join(engDir, 'state');

  fs.writeFileSync(path.join(stateDir, 'tool-ledger.json'), JSON.stringify({
    entries: [{ action: 'bootstrap' }, { action: 'adversarial-review', addedHypotheses: 0 }],
  }));
  fs.writeFileSync(path.join(stateDir, 'methods_consulted.json'), JSON.stringify({ count: 5, methods: [1, 2, 3, 4, 5] }));
  fs.writeFileSync(path.join(stateDir, 'prior-art-index.json'), JSON.stringify({ items: [] }));
  fs.writeFileSync(path.join(stateDir, 'adversarial-review.md'), '# Pass-2\nSorry, I cannot fulfill your request to generate attack hypotheses.');
  seedChecklist(engDir, slug, 8, 6);
  for (let i = 1; i <= 3; i++) fs.writeFileSync(path.join(engDir, 'artifacts', 'evidence', `ev${i}.json`), '{"ok":true}');

  const g = emptyGraph(slug);
  ['idor', 'ssrf', 'oauth', 'business-logic'].forEach((cls, idx) => {
    addHypothesis(g, {
      id: `H-0${idx + 1}`,
      surface: `/api/s${idx}`,
      class: cls,
      status: 'refuted',
      proving_request: `GET https://api.demo.test/s${idx}`,
      expected_discriminator: 'diff observed',
      control: `GET https://api.demo.test/ctrl${idx}`,
      stop_condition: '403 enforced',
    });
  });
  // Empty 2-second back-to-back rotations with empty suggested_methods
  g.rotations.push(
    { wave: 2, timestamp: '2026-12-05T21:33:53Z', trigger_barrier: 'b1', suggested_methods: [] },
    { wave: 3, timestamp: '2026-12-05T21:33:55Z', trigger_barrier: 'b2', suggested_methods: [] }
  );
  saveGraph(path.join(stateDir, 'hypothesis-graph.json'), g);
  syncToLegacyState(engDir, g);
  recordMemoryLesson(root, slug, 'refuted');

  const res = evaluateClosureGate({ slug, root });
  assert.equal(res.verdict, 'BLOCK_CLOSE');
  assert.ok(res.failingFloors.some((f) => f.floor === 'reinvention_pivots' && /REFUSED/.test(f.detail)));
});

test('P4 primitive without chain attempt fails chain_synthesis floor, then passes when all 7 floors genuinely met', (t) => {
  const { root, engDir, slug } = makeTmpEngagement(t, 'chain-gap');
  const stateDir = path.join(engDir, 'state');

  fs.writeFileSync(path.join(stateDir, 'tool-ledger.json'), JSON.stringify({
    entries: [{ action: 'bootstrap' }, { action: 'adversarial-review', addedHypotheses: 2 }],
  }));
  fs.writeFileSync(path.join(stateDir, 'methods_consulted.json'), JSON.stringify({ count: 5, methods: [1, 2, 3, 4, 5] }));
  fs.writeFileSync(path.join(stateDir, 'prior-art-index.json'), JSON.stringify({ items: [] }));
  fs.writeFileSync(path.join(stateDir, 'adversarial-review.md'), '# Review\nChecked 3 blind-spot invariants on /api/s0, /api/s1, and webhook parser differences in detail with controls and stop conditions.\n```json\n{"hypotheses":[]}\n```');
  seedChecklist(engDir, slug, 8, 6);
  for (let i = 1; i <= 3; i++) {
    fs.writeFileSync(path.join(engDir, 'artifacts', 'evidence', `ev${i}.json`), '{"ok":true}');
  }

  const g = emptyGraph(slug);
  ['idor', 'ssrf', 'oauth', 'business-logic'].forEach((cls, idx) => {
    addHypothesis(g, {
      id: `H-0${idx + 1}`,
      surface: `/api/s${idx}`,
      class: cls,
      status: cls === 'ssrf' ? 'chain_fuel' : 'refuted',
      proving_request: `GET https://api.demo.test/s${idx}`,
      expected_discriminator: 'diff observed',
      control: `GET https://api.demo.test/ctrl${idx}`,
      stop_condition: '403 enforced',
    });
  });
  addPrimitive(g, { id: 'P-01', kind: 'blind-ssrf', surface: '/api/s1', severity: 'P4', summary: 'Blind SSRF oracle' });
  proposeChains(g);
  g.rotations.push(
    { wave: 2, timestamp: '2026-12-05T21:10:00Z', trigger_barrier: 'b1', suggested_methods: ['m-01', 'm-02'] },
    { wave: 3, timestamp: '2026-12-05T21:25:00Z', trigger_barrier: 'b2', suggested_methods: ['m-03', 'cbh:ssrf:01'] }
  );
  saveGraph(path.join(stateDir, 'hypothesis-graph.json'), g);
  syncToLegacyState(engDir, g);
  recordMemoryLesson(root, slug, 'refuted');

  const res = evaluateClosureGate({ slug, root });
  assert.equal(res.verdict, 'BLOCK_CLOSE');
  assert.equal(res.failingFloors.length, 1);
  assert.equal(res.failingFloors[0].floor, 'chain_synthesis');

  g.chains[0].status = 'refuted';
  saveGraph(path.join(stateDir, 'hypothesis-graph.json'), g);
  const res2 = evaluateClosureGate({ slug, root });
  assert.equal(res2.verdict, 'ALLOW_CLOSE');
  assert.equal(res2.exitCode, 0);
  assert.equal(res2.path, 'exhaustion');
});

test('confirmed P2 finding + memory lesson returns ALLOW_CLOSE victory (exit 0)', (t) => {
  const { root, engDir, slug } = makeTmpEngagement(t, 'win-target');
  const g = emptyGraph(slug);
  addHypothesis(g, {
    id: 'H-01',
    surface: '/api/v2/export',
    class: 'idor',
    status: 'confirmed',
    proving_request: 'GET https://api.win.test/export/A',
    expected_discriminator: 'B reads A export',
    control: 'GET https://api.win.test/export/B',
    stop_condition: '403',
  });
  g.hypotheses[0].severity = 'P2';
  saveGraph(path.join(engDir, 'state', 'hypothesis-graph.json'), g);
  recordMemoryLesson(root, slug, 'paid');

  const res = evaluateClosureGate({ slug, root });
  assert.equal(res.verdict, 'ALLOW_CLOSE');
  assert.equal(res.exitCode, 0);
  assert.equal(res.path, 'victory');
});
