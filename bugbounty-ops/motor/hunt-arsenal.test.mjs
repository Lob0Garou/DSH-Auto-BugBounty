#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { runBootstrap, runPivot, selectCbhSkills, getNextMethods, markMethod } from './hunt-arsenal.mjs';
import { loadGraph, saveGraph, addHypothesis, addPrimitive } from './hypothesis-graph.mjs';

test('selectCbhSkills returns focused fintech/graphql skills without bloating context', (t) => {
  const localCbh = path.resolve(import.meta.dirname, '..', '..', 'vendor', 'Claude-BugHunter');
  let cbhRoot = localCbh;
  if (!fs.existsSync(path.join(localCbh, 'cbh', 'data', 'skill_index.json'))) {
    cbhRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cbh-idx-'));
    t.after(() => fs.rmSync(cbhRoot, { recursive: true, force: true }));
    fs.mkdirSync(path.join(cbhRoot, 'cbh', 'data'), { recursive: true });
    fs.writeFileSync(path.join(cbhRoot, 'cbh', 'data', 'skill_index.json'), JSON.stringify({
      skills: {
        'hunt-fintech-graphql': 'Hunt fintech GraphQL balance, wallet, payments, and ledger mutations',
        'hunt-graphql': 'Generic GraphQL introspection and mutation testing',
        'hunt-clickjacking': 'UI framing checks',
      },
    }));
  }
  const hits = selectCbhSkills({ classes: ['graphql'], features: ['fintech', 'payments'], limit: 4, cbhRoot });
  assert.ok(hits.length > 0);
  assert.ok(hits.length <= 4);
  assert.ok(hits.some((h) => h.name === 'hunt-fintech-graphql' || h.name === 'hunt-graphql'));
});

test('runBootstrap auto-infers classes, creates method-checklist.json, next-methods/mark-method enforce evidence, and runPivot never returns empty', (t) => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'arsenal-test-'));
  t.after(() => fs.rmSync(tmpRoot, { recursive: true, force: true }));

  const engDir = path.join(tmpRoot, 'bugbounty-ops', 'esteira', 'engagements', 'demo-arsenal');
  fs.mkdirSync(path.join(engDir, 'state'), { recursive: true });
  fs.writeFileSync(path.join(engDir, 'scope.json'), JSON.stringify({
    platform: 'yeswehack',
    slug: 'demo-arsenal',
    capturedAt: new Date().toISOString(),
    assets: [
      { asset: 'https://api.demo-arsenal.example/graphql', type: 'api', eligible: true },
      { asset: 'https://auth.demo-arsenal.example/oauth/authorize', type: 'api', eligible: true },
    ],
    knownIssues: [{ title: 'Self-XSS on bio', url: 'https://example.test/1' }],
  }));

  // Bootstrap WITHOUT explicit --classes/--features must auto-infer graphql & oauth!
  const boot = runBootstrap({
    slug: 'demo-arsenal',
    stack: ['express@4.18.0'],
    offline: true,
    root: tmpRoot,
  });
  assert.equal(boot.ok, true);
  assert.ok(boot.classes.includes('graphql'));
  assert.ok(boot.classes.includes('oauth'));
  assert.ok(boot.checklistTotal >= 5);
  assert.ok(fs.existsSync(path.join(engDir, 'state', 'method-checklist.json')));
  assert.ok(fs.existsSync(path.join(engDir, 'state', 'methods_consulted.json')));

  const nextRes = getNextMethods({ slug: 'demo-arsenal', limit: 3, root: tmpRoot });
  assert.ok(nextRes.pending.length >= 1);

  assert.throws(() => markMethod({ slug: 'demo-arsenal', id: nextRes.pending[0].id, status: 'tested_negative', root: tmpRoot }), /evidence|reason/i);
  const marked = markMethod({
    slug: 'demo-arsenal',
    id: nextRes.pending[0].id,
    status: 'tested_negative',
    evidence: 'artifacts/evidence/m1.json',
    root: tmpRoot,
  });
  assert.equal(marked.testedCount, 1);

  const loaded = loadGraph('demo-arsenal', tmpRoot);
  addHypothesis(loaded.graph, {
    id: 'H-01',
    surface: '/api/orders',
    class: 'idor',
    status: 'refuted',
    barrier: 'UUID check strict',
  });
  addPrimitive(loaded.graph, {
    id: 'P-01',
    kind: 'blind-ssrf',
    surface: '/api/webhooks',
    severity: 'P4',
    summary: 'Accepts metadata IP without check',
  });
  saveGraph(loaded.graphFile, loaded.graph);

  const piv = runPivot({
    slug: 'demo-arsenal',
    barrier: 'example-api-key-secret-portal-turnstile-grid-token-rejected',
    offline: true,
    root: tmpRoot,
  });
  assert.equal(piv.ok, true);
  assert.equal(piv.wave, 2);
  assert.ok(piv.closedClasses.includes('idor'));
  assert.ok(piv.suggestedMethodsCount >= 3);
  assert.ok(piv.newChainsProposed >= 1);
  assert.ok(fs.existsSync(path.join(engDir, 'state', 'pivot-pack.md')));

  const ledger = JSON.parse(fs.readFileSync(path.join(engDir, 'state', 'tool-ledger.json'), 'utf8'));
  assert.equal(ledger.entries.length, 3);
  assert.deepEqual(ledger.entries.map((e) => e.action), ['bootstrap', 'method-tested', 'pivot']);
});
