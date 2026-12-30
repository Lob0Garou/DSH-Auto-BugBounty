#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { inspectAngles } from '../esteira/lib/preflight.mjs';
import {
  emptyGraph,
  addSurface,
  addHypothesis,
  updateHypothesisStatus,
  addPrimitive,
  proposeChains,
  syncToLegacyState,
  summarizeGraph,
  loadGraph,
  saveGraph,
} from './hypothesis-graph.mjs';

test('hypothesis-graph lifecycle: add surfaces, hypotheses, primitives, chains, and sync passes inspectAngles', (t) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hg-test-'));
  t.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));

  const graph = emptyGraph('demo-target');
  addSurface(graph, { name: 'https://auth.demo.example/oauth/authorize', kind: 'auth', ops: 5, auth: 'ab' });
  addSurface(graph, { name: 'https://api.demo.example/graphql', kind: 'graphql', ops: 42, auth: 'ab' });

  addHypothesis(graph, {
    id: 'H-01',
    surface: '/oauth/authorize',
    class: 'oauth',
    oracle: 'auth-matrix',
    proving_request: 'GET https://auth.demo.example/oauth/authorize?redirect_uri=https://evil.example',
    expected_discriminator: '302 Location points to evil.example with authorization code',
    control: 'GET https://auth.demo.example/oauth/authorize?redirect_uri=https://demo.example/cb',
    stop_condition: '400 invalid_redirect_uri returned for external origin',
  });
  addHypothesis(graph, {
    id: 'H-02',
    surface: '/api/v1/orders/{id}',
    class: 'idor',
    oracle: 'auth-matrix',
    proving_request: 'GET https://api.demo.example/api/v1/orders/A-1',
    expected_discriminator: 'Account B reads Account A order PII',
    control: 'GET https://api.demo.example/api/v1/orders/B-1',
    stop_condition: '403/404 ownership mismatch across GET and batch',
  });
  addHypothesis(graph, {
    id: 'H-03',
    surface: '/api/v1/webhooks',
    class: 'ssrf',
    oracle: 'differential-read',
    proving_request: 'POST https://api.demo.example/api/v1/webhooks',
    expected_discriminator: 'Webhook delivery differentiates closed vs open internal port',
    control: 'POST https://api.demo.example/api/v1/webhooks with invalid host',
    stop_condition: 'Target rejects RFC1918/metadata at save time',
  });

  updateHypothesisStatus(graph, {
    id: 'H-02',
    status: 'refuted',
    barrier: 'UUID ownership enforced across REST + batch',
    evidence_files: ['artifacts/evidence/h02-idor.json'],
  });
  updateHypothesisStatus(graph, {
    id: 'H-03',
    status: 'chain_fuel',
    summary: 'Blind SSRF reachability oracle confirmed (P4)',
    evidence_files: ['artifacts/evidence/h03-ssrf.json'],
  });

  addPrimitive(graph, {
    id: 'P-01',
    kind: 'unvalidated-redirect-uri',
    surface: 'updateApplication.redirectURI',
    severity: 'P5',
    summary: 'Persists arbitrary redirectURI schemes',
  });
  addPrimitive(graph, {
    id: 'P-02',
    kind: 'blind-ssrf',
    surface: '/api/v1/webhooks',
    severity: 'P4',
    summary: 'Delivered vs failed internal port oracle',
  });

  const proposed = proposeChains(graph);
  assert.ok(proposed.length >= 2);
  assert.ok(proposed.some((c) => c.suggested_class === 'oauth'));
  assert.ok(proposed.some((c) => c.rule === 'multi-primitive-compound'));

  const syncRes = syncToLegacyState(tmpDir, graph);
  assert.equal(syncRes.anglesValid, 3);

  const angleCheck = inspectAngles(path.join(tmpDir, 'state'), { minAngles: 3 });
  assert.equal(angleCheck.ok, true);
  assert.equal(fs.existsSync(path.join(tmpDir, 'state', 'dead-ends.jsonl')), true);
  assert.equal(fs.existsSync(path.join(tmpDir, 'state', 'findings.jsonl')), true);

  const summary = summarizeGraph(graph);
  assert.equal(summary.hypothesesCount, 3);
  assert.deepEqual(summary.closedClasses, ['idor']);
  assert.equal(summary.primitivesCount, 2);
});

test('loadGraph reconciles legacy nodes[] + lastReview.confirmedFindings into hypotheses[], surfaces[], primitives[], and closedClasses', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'hg-reconcile-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const engDir = path.join(root, 'bugbounty-ops', 'esteira', 'engagements', 'legacy-nodes');
  fs.mkdirSync(path.join(engDir, 'state'), { recursive: true });
  fs.writeFileSync(path.join(engDir, 'state', 'hypothesis-graph.json'), JSON.stringify({
    version: 1,
    slug: 'legacy-nodes',
    wave: 2,
    surfaces: [],
    primitives: [],
    chains: [],
    rotations: [],
    lastReview: {
      confirmedFindings: ['F2 Example travel-rule wildcard CORS at preflight layer'],
    },
    nodes: [
      {
        id: 'H2',
        surface: 'Grid console/api',
        asset: ['app.example.test', 'api.example.test'],
        hypothesis: 'IDOR cross-tenant',
        status: 'run-refuted-no-idor',
        classes: ['idor'],
      },
      {
        id: 'H4',
        surface: 'Webhooks (ConsoleUpdateWebhooksSettings)',
        asset: ['hooks.example.test'],
        hypothesis: 'SSRF via webhook URL',
        status: 'candidate',
        chain_fuel: true,
        classes: ['ssrf', 'webhook'],
      },
    ],
  }));

  const loaded = loadGraph('legacy-nodes', root);
  const summary = summarizeGraph(loaded.graph);
  assert.equal(summary.hypothesesCount, 2);
  assert.ok(summary.closedClasses.includes('idor'));
  assert.ok(summary.surfacesCount >= 3);
  assert.ok(summary.primitivesCount >= 2);
  assert.ok(summary.openHypotheses.length === 0 || loaded.graph.hypotheses.some((h) => h.id === 'H4' && h.status === 'chain_fuel'));
});
