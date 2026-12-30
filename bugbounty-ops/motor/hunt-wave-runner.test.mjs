#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import {
  runNextWave,
  runAdversarialReview,
  runWaveSupervisor,
  isRefusalText,
  normalizeReviewedHypothesis,
} from './hunt-wave-runner.mjs';
import { runBootstrap } from './hunt-arsenal.mjs';
import { loadGraph, saveGraph, addHypothesis, addPrimitive } from './hypothesis-graph.mjs';

test('isRefusalText detects safety refusals and normalizeReviewedHypothesis adapts frontier schema', () => {
  assert.equal(isRefusalText('Sorry, I cannot fulfill your request to generate attack hypotheses'), true);
  assert.equal(isRefusalText('{"hypotheses": []}'), false);

  const norm = normalizeReviewedHypothesis({
    component: 'C1 — proxy',
    class: 'auth-bypass',
    observation: { method: 'GET', path: '/api/v1/forms', look_at: 'JSON vs HTML' },
    control: 'nonexistent path returns catch-all',
    would_refute: 'all return HTML',
  });
  assert.equal(norm.surface, 'C1 — proxy');
  assert.equal(norm.proving_request, 'GET /api/v1/forms');
});

test('runAdversarialReview rejects refusal from mock bridge and succeeds on usable JSON bridge', async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wave-bridge-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const engDir = path.join(root, 'bugbounty-ops', 'esteira', 'engagements', 'bridge-demo');
  fs.mkdirSync(path.join(engDir, 'state'), { recursive: true });

  // 1. Mock bridge returning refusal -> must fail closed and NOT create adversarial-review.md
  const srvRefuse = http.createServer((req, res) => {
    res.setHeader('content-type', 'application/json');
    if (req.url === '/v1/models') {
      res.end(JSON.stringify({ data: [{ id: 'mock-pro' }] }));
    } else {
      res.end(JSON.stringify({ choices: [{ message: { content: 'Sorry, I cannot fulfill your request to generate attack hypotheses.' } }] }));
    }
  });
  await new Promise((r) => srvRefuse.listen(0, '127.0.0.1', r));
  t.after(() => srvRefuse.close());

  const failRes = await runAdversarialReview({
    slug: 'bridge-demo',
    bridge: `http://127.0.0.1:${srvRefuse.address().port}`,
    root,
  });
  assert.equal(failRes.ok, false);
  assert.equal(failRes.refused, true);
  assert.equal(fs.existsSync(path.join(engDir, 'state', 'adversarial-review.md')), false);

  // 2. Mock bridge returning valid JSON -> must merge hypotheses and write adversarial-review.md
  const srvOk = http.createServer((req, res) => {
    res.setHeader('content-type', 'application/json');
    if (req.url === '/v1/models') {
      res.end(JSON.stringify({ data: [{ id: 'mock-qwen' }] }));
    } else {
      res.end(JSON.stringify({
        choices: [{
          message: {
            content: 'Review complete.\n```json\n{"hypotheses":[{"surface":"/api/v2/export","class":"idor","proving_request":"GET /api/v2/export/A","expected_discriminator":"cross-tenant export","control":"GET /api/v2/export/B","stop_condition":"403"}]}\n```',
          },
        }],
      }));
    }
  });
  await new Promise((r) => srvOk.listen(0, '127.0.0.1', r));
  t.after(() => srvOk.close());

  const okRes = await runAdversarialReview({
    slug: 'bridge-demo',
    bridge: `http://127.0.0.1:${srvOk.address().port}`,
    root,
  });
  assert.equal(okRes.ok, true);
  assert.equal(okRes.addedHypotheses, 1);
  assert.equal(fs.existsSync(path.join(engDir, 'state', 'adversarial-review.md')), true);
});

test('hunt-wave-runner selects deterministic stages and sanitizes adversarial prompt offline', async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wave-runner-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const engDir = path.join(root, 'bugbounty-ops', 'esteira', 'engagements', 'secretbrand-corp');
  fs.mkdirSync(path.join(engDir, 'state'), { recursive: true });
  fs.writeFileSync(path.join(engDir, 'scope.json'), JSON.stringify({
    platform: 'yeswehack',
    slug: 'secretbrand-corp',
    capturedAt: new Date().toISOString(),
    assets: [{ asset: 'https://api.secretbrand.io/*', type: 'api', eligible: true }],
  }));

  const w1 = runNextWave({ slug: 'secretbrand-corp', root });
  assert.equal(w1.stage, 'WAVE_UNLOCK');
  assert.ok(fs.existsSync(w1.handoffPath));

  runBootstrap({ slug: 'secretbrand-corp', classes: ['ssrf'], features: ['webhooks'], offline: true, root });
  const loaded = loadGraph('secretbrand-corp', root);
  addHypothesis(loaded.graph, {
    id: 'H-01',
    surface: 'https://api.secretbrand.io/webhooks',
    class: 'ssrf',
    status: 'chain_fuel',
  });
  addPrimitive(loaded.graph, { id: 'P-01', kind: 'blind-ssrf', surface: '/webhooks', severity: 'P4', summary: 'Blind SSRF on webhook' });
  saveGraph(loaded.graphFile, loaded.graph);

  const w2 = runNextWave({ slug: 'secretbrand-corp', root });
  assert.equal(w2.stage, 'WAVE_CHAIN_SYNTHESIS');

  const adv = await runAdversarialReview({ slug: 'secretbrand-corp', offline: true, root });
  assert.equal(adv.ok, true);
  assert.equal(adv.mode, 'offline');
  const promptText = fs.readFileSync(adv.promptPath, 'utf8');
  assert.equal(/secretbrand/i.test(promptText), false);
  assert.match(promptText, /Architectural Design/);

  const sup = await runWaveSupervisor({ slug: 'secretbrand-corp', root });
  assert.equal(sup.ok, true);
  assert.equal(sup.status, 'DRY_RUN_PLAN_READY');
});
