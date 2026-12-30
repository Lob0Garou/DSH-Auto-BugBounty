#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { loadBoardState, updateChainStatus, normalizeTier } from './board-data.mjs';

test('normalizeTier maps P1..P5 and semantic strings accurately', () => {
  assert.equal(normalizeTier('P1'), 'CRITICAL');
  assert.equal(normalizeTier('P2'), 'HIGH');
  assert.equal(normalizeTier('P3'), 'MEDIUM');
  assert.equal(normalizeTier('P4'), 'LOW');
  assert.equal(normalizeTier('P5'), 'INFO');
  assert.equal(normalizeTier('', { cls: 'auth-bypass', status: 'confirmed' }), 'HIGH');
});

test('loadBoardState ingests graph + markdown tables, builds Low->Critical items and pairwise chaining lines, and persists status updates', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vuln-board-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.mkdirSync(path.join(dir, 'state'), { recursive: true });

  fs.writeFileSync(path.join(dir, 'state', 'hypothesis-graph.json'), JSON.stringify({
    version: 1,
    slug: 'demo',
    wave: 2,
    surfaces: [],
    hypotheses: [
      {
        id: 'H-01',
        surface: 'updateApplication.redirectURI',
        class: 'open-redirect',
        status: 'chain_fuel',
        expected_discriminator: 'Persists arbitrary redirectURI without scheme validation',
      },
      {
        id: 'H-02',
        surface: '/oauth/authorize',
        class: 'oauth',
        status: 'testing',
        expected_discriminator: 'Honors pre-registered redirectURI during code grant',
      },
    ],
    primitives: [
      {
        id: 'P-01',
        kind: 'blind-ssrf',
        surface: '/api/webhooks',
        severity: 'P4',
        summary: 'Distinguishes delivered vs failed internal hosts',
      },
    ],
    chains: [],
    rotations: [],
  }));

  // Also simulate legacy markdown row like Example C2
  fs.writeFileSync(path.join(dir, 'state', 'hypotheses.md'), [
    '# Hypotheses',
    '| ID | Surface / Class | Hypothesis | Status | Evidence |',
    '|---|---|---|---|---|',
    '| C2 | GraphQL schema oracle | Hints leak query field names | **CONFIRMED / P5 chain fuel** | oracle-unauth.md |',
  ].join('\n'));

  const board = loadBoardState(dir);
  assert.equal(board.totalVulns, 4);
  assert.ok(board.counts.LOW >= 1);
  assert.ok(board.counts.INFO >= 1);
  assert.ok(board.chains.length >= 2);
  assert.ok(board.chains.some((c) => c.escalatedTier === 'CRITICAL'));
  assert.ok(board.chains.some((c) => c.escalatedTier === 'HIGH'));

  const firstChain = board.chains[0];
  const updated = updateChainStatus(dir, {
    chainId: firstChain.id,
    fromId: firstChain.fromId,
    toId: firstChain.toId,
    title: firstChain.title,
    escalatedTier: firstChain.escalatedTier,
    rationale: firstChain.rationale,
    status: 'testing',
  });
  const reloaded = updated.chains.find((c) => c.id === firstChain.id);
  assert.equal(reloaded.status, 'testing');
});

test('loadBoardState skips refuted findings and auto-links empty hunt-* folder from session_projcache with overrideDir support', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vuln-auto-'));
  const dshHome = fs.mkdtempSync(path.join(os.tmpdir(), 'vuln-dsh-'));
  t.after(() => {
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(dshHome, { recursive: true, force: true });
  });

  const estEng = path.join(root, 'bugbounty-ops', 'esteira', 'engagements');
  const huntDir = path.join(estEng, 'hunt-20261207-9999-test');
  const realDir = path.join(estEng, 'acme-real-target');
  const otherDir = path.join(estEng, 'beta-other-target');
  fs.mkdirSync(path.join(huntDir, 'state'), { recursive: true });
  fs.mkdirSync(path.join(realDir, 'state'), { recursive: true });
  fs.mkdirSync(path.join(otherDir, 'state'), { recursive: true });

  // Self-pointing workspace-link as created by dsh-new-hunt
  fs.writeFileSync(
    path.join(huntDir, 'state', 'workspace-link.json'),
    JSON.stringify({ canonicalSlug: 'hunt-20261207-9999-test', canonicalDir: huntDir }, null, 2),
    'utf8'
  );

  // Real engagement has 1 confirmed + 1 refuted finding
  fs.writeFileSync(
    path.join(realDir, 'state', 'findings.jsonl'),
    [
      JSON.stringify({ id: 'F-REAL-1', class: 'ssrf', severity: 'P2', status: 'confirmed', title: 'Confirmed SSRF' }),
      JSON.stringify({ id: 'D-REFUTED-1', class: 'idor', severity: 'P3', status: 'refuted', title: 'Refuted IDOR' }),
    ].join('\n') + '\n',
    'utf8'
  );

  fs.writeFileSync(
    path.join(otherDir, 'state', 'findings.jsonl'),
    JSON.stringify({ id: 'F-BETA-1', class: 'oauth', severity: 'P1', status: 'confirmed', title: 'Beta OAuth ATO' }) + '\n',
    'utf8'
  );

  // Mock session_projcache pointing the session from huntDir to realDir
  const sessDir = path.join(dshHome, 'storages', 'session_projcache', 'sessions');
  fs.mkdirSync(sessDir, { recursive: true });
  fs.writeFileSync(
    path.join(sessDir, 'session-abc-123.json'),
    JSON.stringify({
      record: {
        rows: [
          { path: path.join(huntDir, 'AGENTS.md') },
          { path: path.join(realDir, 'state', 'findings.jsonl') },
          { path: path.join(realDir, 'artifacts', 'evidence') },
        ],
      },
    }),
    'utf8'
  );

  const autoBoard = loadBoardState(huntDir, { harnessRoot: root, sessionId: 'abc-123', dshHome });
  assert.equal(autoBoard.slug, 'acme-real-target');
  assert.equal(autoBoard.totalVulns, 1, 'refuted finding must be excluded');
  assert.equal(autoBoard.vulns[0].id, 'F-REAL-1');
  assert.ok(Array.isArray(autoBoard.availableEngagements));
  assert.equal(autoBoard.availableEngagements.length, 2);

  // Auto-healed workspace-link.json should now point to realDir
  const healed = JSON.parse(fs.readFileSync(path.join(huntDir, 'state', 'workspace-link.json'), 'utf8'));
  assert.equal(healed.canonicalSlug, 'acme-real-target');
  assert.equal(path.resolve(healed.canonicalDir), path.resolve(realDir));

  // overrideDir jumps straight to beta-other-target
  const overrideBoard = loadBoardState(huntDir, { harnessRoot: root, sessionId: 'abc-123', dshHome, overrideDir: otherDir });
  assert.equal(overrideBoard.slug, 'beta-other-target');
  assert.equal(overrideBoard.vulns[0].id, 'F-BETA-1');
});

test('loadBoardState includes read-only deepHunt snapshot when board-snapshot.json exists', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vuln-dh-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const dhData = path.join(root, 'bugbounty-ops', 'deep-hunt', 'data');
  fs.mkdirSync(dhData, { recursive: true });
  fs.writeFileSync(
    path.join(dhData, 'board-snapshot.json'),
    JSON.stringify({
      schemaVersion: '1.0.0',
      readOnlyMirror: true,
      generatedAt: '2026-12-10T05:00:00.000Z',
      assets: [{ assetId: 'demo::api', asset: 'api.example.com', status: 'ACTIVE', exhaustion: { cleanRoundsUsed: 1, maxRounds: 4 } }],
      cases: [
        { caseId: 'CASE-1', assetId: 'demo::api', status: 'ADVANCE', latestVersion: 1, reviews: [] },
        { caseId: 'CASE-2', assetId: 'demo::api', status: 'HOLD', latestVersion: 1, holdReason: 'INSUFFICIENT_EVIDENCE', decision: { followups: ['Attach doc => flips verdict'] } },
      ],
    }),
    'utf8',
  );

  const board = loadBoardState(root, { harnessRoot: root });
  assert.ok(board.deepHunt);
  assert.equal(board.deepHunt.readOnlyMirror, true);
  assert.equal(board.deepHunt.assets.length, 1);
  assert.equal(board.deepHunt.cases.length, 2);
  assert.equal(board.deepHunt.counts.ADVANCE, 1);
  assert.equal(board.deepHunt.counts.HOLD, 1);
});
