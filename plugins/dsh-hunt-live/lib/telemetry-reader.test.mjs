#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import {
  computeLiveness,
  loadCaseDetail,
  loadLiveTelemetryState,
  readPacketArtifact,
} from './telemetry-reader.mjs';

test('computeLiveness distinguishes LIVE, IDLE, and STALE (dead PID or expired heartbeat)', () => {
  assert.equal(computeLiveness(null), 'IDLE');
  assert.equal(computeLiveness({ active: false, pid: process.pid }), 'IDLE');
  assert.equal(
    computeLiveness({ active: true, pid: process.pid, heartbeatAt: new Date().toISOString() }),
    'LIVE',
  );
  assert.equal(
    computeLiveness({ active: true, pid: process.pid, heartbeatAt: new Date(Date.now() - 30000).toISOString() }),
    'STALE',
  );
  assert.equal(
    computeLiveness({ active: true, pid: 9999999, heartbeatAt: new Date().toISOString() }),
    'STALE',
  );
});

test('loadLiveTelemetryState keeps Z1 and Z2 funnel counts strictly separate and reads events', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'hunt-live-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const dhDir = path.join(root, 'bugbounty-ops', 'deep-hunt');
  const dataDir = path.join(dhDir, 'data');
  const engState = path.join(root, 'bugbounty-ops', 'esteira', 'engagements', 'demo-prog', 'state');
  fs.mkdirSync(path.join(dataDir, 'inbox', 'CASE-01'), { recursive: true });
  fs.mkdirSync(engState, { recursive: true });

  fs.writeFileSync(
    path.join(dhDir, 'routes.json'),
    JSON.stringify({
      protocol_version: 'v1.1.3',
      rubric_version: 'v1.1.0',
      slots: {
        reviewer_a: { model: 'gpt-6.2-astra', destination_tier: 'magpie_remote', reasoning_effort: 'low' },
        reviewer_b: { model: 'glm-5.3-flash-uncensored-3.05bpw', destination_tier: 'colab_remote' },
      },
    }),
  );
  fs.writeFileSync(path.join(dataDir, 'inbox', 'CASE-01', 'draft.json'), JSON.stringify({ case_id: 'CASE-01' }));
  fs.writeFileSync(
    path.join(engState, 'hypothesis-graph.json'),
    JSON.stringify({
      hypotheses: [{ id: 'H1', status: 'testing' }, { id: 'H2', status: 'chain_fuel' }],
      primitives: [{ id: 'P1' }],
    }),
  );
  fs.writeFileSync(
    path.join(dataDir, 'board-snapshot.json'),
    JSON.stringify({
      assets: [{ assetId: 'demo-prog::api.demo.com', program: 'demo-prog', asset: 'api.demo.com', status: 'ACTIVE', exhaustion: { cleanRoundsUsed: 2, maxRounds: 4 } }],
      cases: [
        { caseId: 'CASE-01', assetId: 'demo-prog::api.demo.com', round: 1, latestVersion: 1, status: 'ADVANCE', reviews: [] },
        { caseId: 'CASE-02', assetId: 'demo-prog::api.demo.com', round: 2, latestVersion: 1, status: 'ARCHIVE', reviews: [] },
      ],
      recentEvents: [],
    }),
  );
  fs.writeFileSync(
    path.join(dataDir, 'live-status.json'),
    JSON.stringify({ active: true, pid: process.pid, heartbeatAt: new Date().toISOString(), stage: 'REVIEW', assetId: 'demo-prog::api.demo.com' }),
  );
  fs.writeFileSync(
    path.join(dataDir, 'telemetry-events.jsonl'),
    JSON.stringify({ ts: '2026-12-10T06:00:00Z', stage: 'SLOT_B', level: 'ok', assetId: 'demo-prog::api.demo.com', message: 'VALID sustentado/P3' }) + '\n',
  );

  const st = loadLiveTelemetryState({ harnessRoot: root });
  assert.equal(st.liveness, 'LIVE');
  assert.equal(st.funnel.z1.hypotheses, 2);
  assert.equal(st.funnel.z1.primitives, 2);
  assert.equal(st.funnel.z1.inboxLeads, 1);
  assert.equal(st.funnel.z2.advance, 1);
  assert.equal(st.funnel.z2.archive, 1);
  assert.equal(st.events.length, 1);
  assert.equal(st.configuredSlots.reviewer_b.model, 'glm-5.3-flash-uncensored-3.05bpw');
});

test('loadCaseDetail and readPacketArtifact load sanitized packet and block path traversal', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'hunt-live-art-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const v1 = path.join(root, 'bugbounty-ops', 'deep-hunt', 'data', 'cases', 'demo_api.com', 'CASE-1', 'v0001');
  fs.mkdirSync(path.join(v1, 'packet', 'raw'), { recursive: true });
  fs.mkdirSync(path.join(v1, 'reviews'), { recursive: true });
  fs.writeFileSync(path.join(v1, 'packet', 'manifest.json'), JSON.stringify({ case_id: 'CASE-1', claim: { summary: 'test' }, observations: [{ id: 'OBS-1', packet_file: 'raw/01.http' }], context_sources: [] }));
  fs.writeFileSync(path.join(v1, 'packet', 'raw', '01.http'), 'HTTP/1.1 200 OK\n\nhello');
  fs.writeFileSync(path.join(v1, 'reviews', 'decision.json'), JSON.stringify({ outcome: 'ADVANCE', reason: 'CONSENSUS_SUSTENTADO' }));
  fs.writeFileSync(path.join(root, 'secret.txt'), 'TOP_SECRET');

  const detail = loadCaseDetail({ harnessRoot: root, assetId: 'demo:api.com', caseId: 'CASE-1' });
  assert.equal(detail.found, true);
  assert.equal(detail.versions.length, 1);
  assert.equal(detail.activeVersion.decision.outcome, 'ADVANCE');

  const art = readPacketArtifact({ harnessRoot: root, assetId: 'demo:api.com', caseId: 'CASE-1', version: 1, packetFile: 'raw/01.http' });
  assert.equal(art.ok, true);
  assert.ok(art.content.includes('HTTP/1.1 200 OK'));

  assert.throws(() =>
    readPacketArtifact({ harnessRoot: root, assetId: 'demo:api.com', caseId: 'CASE-1', version: 1, packetFile: '../../../../../../secret.txt' }),
  );
});
