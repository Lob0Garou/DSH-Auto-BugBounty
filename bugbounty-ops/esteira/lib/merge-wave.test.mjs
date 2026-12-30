import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { mergeWave } from './merge-wave.mjs';

function mk() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mergewave-'));
  fs.mkdirSync(path.join(dir, 'state'), { recursive: true });
  return dir;
}

function waveFile(dir, name, spec) {
  const file = path.join(dir, name);
  fs.writeFileSync(file, JSON.stringify(spec, null, 2));
  return file;
}

const finding = (i) => ({
  title: `hipotese ${i}`,
  alvo: 'https://api.ex.com',
  class: 'idor',
  kind: 'hypothesis',
  proving_request: 'GET https://api.ex.com/x',
});

test('external-manual e aceito e entra no ledger', () => {
  const dir = mk();
  const file = waveFile(dir, 'wave3-frontier.json', {
    wave: 3, route: 'external-manual', model: 'gpt-5', specialist: 'frontier',
    findings: [finding(1)], intel: [], dead_ends: [],
  });
  const res = mergeWave({ engagementDir: dir, files: [file], lock: { mode: 'inherit-chat' }, slug: 'demo', wave: 3, dryRun: true });
  assert.equal(res.refused, 0);
  assert.equal(res.added.hypotheses, 1);
});

test('external-manual sem model e recusado', () => {
  const dir = mk();
  const file = waveFile(dir, 'wave3-frontier.json', {
    wave: 3, route: 'external-manual', specialist: 'frontier',
    findings: [finding(1)], intel: [], dead_ends: [],
  });
  const res = mergeWave({ engagementDir: dir, files: [file], lock: { mode: 'inherit-chat' }, slug: 'demo', wave: 3, dryRun: true });
  assert.equal(res.refused, 1);
  assert.equal(res.added.hypotheses, 0);
});

test('rota herdada continua presa a trava', () => {
  const dir = mk();
  const file = waveFile(dir, 'wave3-frontier.json', {
    wave: 3, route: 'inherit-chat', model: 'outro-modelo', specialist: 'recon',
    findings: [finding(1)], intel: [], dead_ends: [],
  });
  const pinned = { mode: 'pinned', provider: 'p', model: 'esperado' };
  assert.equal(mergeWave({ engagementDir: dir, files: [file], lock: pinned, slug: 'demo', wave: 3, dryRun: true }).refused, 1);
  assert.equal(mergeWave({ engagementDir: dir, files: [file], lock: { mode: 'inherit-chat' }, slug: 'demo', wave: 3, dryRun: true }).refused, 0);
});

test('merge recusa blocked_reason sem gravar o item e aceita o finding limpo', (t) => {
  const dir = mk();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const stateDir = path.join(dir, 'state');
  const file = waveFile(dir, 'wave3-example.json', {
    wave: 3,
    route: 'external-manual',
    model: 'declared-model',
    findings: [
      { ...finding(1), angle_id: 'blocked-angle', blocked_reason: 'falta aprovação' },
      finding(2),
    ],
  });

  const result = mergeWave({ engagementDir: dir, files: [file], lock: { mode: 'inherit-chat' }, slug: 'demo', wave: 3 });

  assert.equal(result.refused, 1);
  assert.equal(result.added.hypotheses, 1);
  assert.match(result.refusals[0].reason, /blocked-angle.*blocked_reason/);
  const ledger = fs.readFileSync(path.join(stateDir, 'hypotheses.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
  assert.deepEqual(ledger.map((row) => row.probe), [finding(2).title]);
});

test('merge records the declared model in every new ledger origin', (t) => {
  const dir = mk();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const lock = { mode: 'inherit-chat' };
  for (const wave of [1, 2, 3]) {
    const file = waveFile(dir, `wave${wave}-example.json`, {
      wave, route: 'inherit-chat', specialist: 'example',
      model: `declared-${wave}`, findings: [{ title: `observation ${wave}` }],
      dead_ends: [{ title: `discarded ${wave}` }],
    });
    const result = mergeWave({ engagementDir: dir, files: [file], lock, slug: 'demo', wave });
    assert.equal(result.refused, 0);
  }
  const ledger = fs.readFileSync(path.join(dir, 'state', 'hypotheses.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
  assert.deepEqual(ledger.map(({ origem }) => origem), [1, 2, 3].flatMap((wave) =>
    Array(2).fill(`wave${wave}/example [model="declared-${wave}"]`)));
});

test('merge refuses inherited routes without a declared model', (t) => {
  const dir = mk();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = waveFile(dir, 'wave1-example.json', {
    wave: 1, route: 'inherit-chat', model: '  ', findings: [{ title: 'observation' }],
  });
  const result = mergeWave({ engagementDir: dir, files: [file], lock: { mode: 'inherit-chat' }, slug: 'demo', wave: 1 });
  assert.equal(result.refused, 1);
  assert.deepEqual(fs.readdirSync(path.join(dir, 'state')), []);
});

test('model provenance preserves deduplication against old origins', (t) => {
  const dir = mk();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const ledger = path.join(dir, 'state', 'hypotheses.jsonl');
  const existing = JSON.stringify({
    id: 'H-01', titulo: 'observation', origem: 'wave1/example', alvo: 'existing-host', receipt: 'existing-receipt',
  }) + '\n';
  fs.writeFileSync(ledger, existing);
  const file = waveFile(dir, 'wave1-example.json', {
    wave: 1, route: 'inherit-chat', model: 'declared', specialist: 'example', findings: [{ title: 'observation' }],
  });
  const result = mergeWave({ engagementDir: dir, files: [file], lock: { mode: 'inherit-chat' }, slug: 'demo', wave: 1 });
  assert.equal(result.skipped, 1);
  assert.equal(fs.readFileSync(ledger, 'utf8'), existing);
});
