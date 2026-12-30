import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  normalizeRoute,
  computeFingerprint,
  classifyOverlap,
  clusterCandidates,
  computeDuplicateClock,
  buildPriorArtIndex,
  evaluateCandidate,
} from './prior-art-gate.mjs';

test('normalizeRoute collapses UUIDs, hex IDs, and numeric segments into :id', () => {
  assert.equal(normalizeRoute('https://api.example.com/v2/invoices/99412/download?raw=1'), '/v2/invoices/:id/download');
  assert.equal(normalizeRoute('/orgs/550e8400-e29b-41d4-a716-446655440000/files/abcdef0123456789/'), '/orgs/:id/files/:id');
});

test('computeFingerprint produces identical structuralHash across reworded titles on the same normalized route/sink/class', () => {
  const a = computeFingerprint({
    host: 'api.acme.test',
    route: '/v1/invoices/12345',
    param_or_sink: 'invoice_id',
    cwe: 'CWE-639',
    title: 'Cross-tenant IDOR reading invoice PDF',
    root_cause: 'Missing tenant ownership check on invoice_id lookup',
    likely_closing_fix: 'Enforce req.user.orgId === invoice.orgId in invoice controller',
  });
  const b = computeFingerprint({
    host: 'https://api.acme.test',
    route: '/v1/invoices/99999/',
    param_or_sink: 'invoice_id',
    cwe: 'CWE-639',
    title: 'Account B can view Account A billing document',
    root_cause: 'Invoice endpoint fails to verify org ownership',
    likely_closing_fix: 'Check orgId ownership in invoice controller',
  });
  assert.equal(a.structuralHash, b.structuralHash);
  const ov = classifyOverlap(a, { fingerprint: b });
  assert.equal(ov.overlap, 'same-root');
});

test('classifyOverlap distinguishes same-symptom-different-root when route matches but root cause and fix differ', () => {
  const cand = computeFingerprint({
    host: 'app.acme.test',
    route: '/api/v2/projects/:id/export',
    param_or_sink: 'format',
    cwe: 'CWE-918',
    root_cause: 'Server-side headless browser fetches attacker webhook URL during PDF export',
    likely_closing_fix: 'Restrict outbound egress and block RFC1918 destinations in PDF renderer',
  });
  const prior = computeFingerprint({
    host: 'app.acme.test',
    route: '/api/v2/projects/:id/export',
    param_or_sink: 'project_id',
    cwe: 'CWE-639',
    root_cause: 'Missing project membership check allows cross-tenant CSV download',
    likely_closing_fix: 'Verify user belongs to project workspace before exporting CSV',
  });
  const ov = classifyOverlap(cand, { fingerprint: prior });
  assert.equal(ov.overlap, 'same-symptom-different-root');
});

test('clusterCandidates collapses same-root variants while keeping distinct bugs separate', () => {
  const clusters = clusterCandidates([
    { id: 'c1', host: 'api.acme.test', route: '/v1/files/10', param_or_sink: 'file_id', cwe: 'CWE-639', root_cause: 'No tenant check on file lookup' },
    { id: 'c2', host: 'api.acme.test', route: '/v1/files/22', param_or_sink: 'file_id', cwe: 'CWE-639', root_cause: 'No tenant check on file lookup' },
    { id: 'c3', host: 'api.acme.test', route: '/v1/webhooks', param_or_sink: 'callback_url', cwe: 'CWE-918', root_cause: 'Unfiltered SSRF to cloud metadata' },
  ]);
  assert.equal(clusters.length, 2);
  assert.deepEqual(clusters[0].ids, ['c1', 'c2']);
  assert.deepEqual(clusters[1].ids, ['c3']);
});

test('computeDuplicateClock marks shallow single-account old surface HIGH and fresh A×B chained surface LOW', () => {
  const shallow = computeDuplicateClock({
    dupScore: 80,
    assetAgeDays: 600,
    scannerDetectable: true,
    authRequired: false,
    isolatedLowSev: true,
  });
  assert.equal(shallow.clock, 'HIGH');
  assert.equal(shallow.recommendation, 'CHAIN_OR_SKIP');

  const deepAxB = computeDuplicateClock({
    dupScore: 30,
    assetAgeDays: 14,
    requiresTwoAccounts: true,
    revokedCollaborator: true,
    multiStepLogic: true,
    isChained: true,
  });
  assert.equal(deepAxB.clock, 'LOW');
  assert.equal(deepAxB.recommendation, 'GREEN_LIGHT');
});

test('buildPriorArtIndex + evaluateCandidate triggers HOLD_DUPLICATE on known same-root and GREEN_LIGHT on fresh A×B bug', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'prior-art-'));
  try {
    fs.mkdirSync(path.join(tmp, 'state'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'scope.json'), JSON.stringify({
      capturedAt: new Date().toISOString(),
      stats: { last90: 25, resolved: 40 },
      assets: [{ name: 'api.acme.test', eligible: true, created_at: new Date().toISOString() }],
      knownIssues: {
        captured: true,
        items: [
          {
            id: 'KI-1',
            asset: 'api.acme.test',
            endpoint: '/v1/invoices/77',
            class: 'CWE-639',
            title: 'Cross-tenant invoice download IDOR',
            fix: 'Check orgId in invoice controller',
          },
        ],
      },
    }));

    const index = await buildPriorArtIndex({ engagementDir: tmp, targetSlug: 'acme', lessonsPath: null, save: true });
    assert.equal(index.itemCount, 1);
    assert.ok(fs.existsSync(path.join(tmp, 'state', 'prior-art-index.json')));

    const dupEval = evaluateCandidate({
      candidate: {
        host: 'api.acme.test',
        route: '/v1/invoices/88',
        cwe: 'CWE-639',
        root_cause: 'Cross-tenant invoice download IDOR',
        likely_closing_fix: 'Check orgId in invoice controller',
      },
      priorArtIndex: index,
    });
    assert.equal(dupEval.verdict, 'HOLD_DUPLICATE');
    assert.equal(dupEval.overlap, 'same-root');

    const freshEval = evaluateCandidate({
      candidate: {
        host: 'api.acme.test',
        route: '/v2/collaborators/tokens/replay',
        param_or_sink: 'ws_token',
        cwe: 'CWE-613',
        root_cause: 'Revoked collaborator websocket token remains valid for private project mutations',
        likely_closing_fix: 'Invalidate active collaborator tokens on member removal',
        requiresTwoAccounts: true,
        revokedCollaborator: true,
        isNewFeature90d: true,
      },
      priorArtIndex: index,
    });
    assert.equal(freshEval.verdict, 'GREEN_LIGHT');
    assert.equal(freshEval.overlap, 'unrelated');
    assert.equal(freshEval.duplicateClock.clock, 'LOW');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
