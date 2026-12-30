// bugbounty-ops/motor/memory.test.mjs
// CLI-level tests for the bug bounty learning memory. Every test spawns the real
// process against a throwaway MOTOR_MEMORY_DIR, so the assertions cover the bytes
// written to disk and the JSONL that query prints — no mocks, no internal imports.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const memory = new URL('./memory.mjs', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

function memoryDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'memory-'));
  fs.writeFileSync(path.join(dir, 'lessons.jsonl'), '');
  fs.writeFileSync(path.join(dir, 'winners.jsonl'), '');
  return dir;
}

function run(args, dir) {
  try {
    const out = execFileSync(process.execPath, [memory, ...args], {
      env: { ...process.env, MOTOR_MEMORY_DIR: dir },
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return { code: 0, out };
  } catch (e) {
    return { code: e.status, out: (e.stdout || '') + (e.stderr || '') };
  }
}

function jsonl(file) {
  return fs.readFileSync(file, 'utf8')
    .split('\n')
    .filter((line) => line.trim())
    .map((line) => JSON.parse(line));
}

function query(dir, features, extra = []) {
  const r = run(['query', '--features', features, ...extra], dir);
  assert.equal(r.code, 0, r.out);
  return r.out.split('\n').filter((line) => line.trim()).map((line) => JSON.parse(line));
}

function record(dir, extra = []) {
  return run([
    'record',
    '--campaign', 'camp-1',
    '--target', 'acme.test',
    '--platform', 'bugcrowd',
    '--features', 'cloudflare,nextjs',
    '--chain', 'recon,auth',
    '--barrier', 'waf',
    '--door', 'origin-ip',
    '--outcome', 'duplicate',
    ...extra,
  ], dir);
}

function promote(dir, features, extra = []) {
  return run([
    'promote',
    '--campaign', 'camp-1',
    '--target', 'acme.test',
    '--features', features,
    '--chain', 'recon,auth',
    '--payload-pattern', 'X-Forwarded-Host: evil',
    '--barrier-door-map', 'waf=origin-ip',
    ...extra,
  ], dir);
}

test('record grava lesson com os campos do contrato', () => {
  const dir = memoryDir();
  assert.equal(record(dir, ['--bounty', '1500', '--novel']).code, 0);
  assert.equal(record(dir).code, 0);

  const [paid, plain] = jsonl(path.join(dir, 'lessons.jsonl'));
  assert.equal(paid.campaign, 'camp-1');
  assert.equal(paid.target, 'acme.test');
  assert.equal(paid.platform, 'bugcrowd');
  assert.deepEqual(paid.profile_features, ['cloudflare', 'nextjs']);
  assert.deepEqual(paid.chain, ['recon', 'auth']);
  assert.equal(paid.barrier, 'waf');
  assert.equal(paid.door, 'origin-ip');
  assert.equal(paid.outcome, 'duplicate');
  assert.equal(paid.bounty, 1500);
  assert.equal(paid.novel, true);
  assert.ok(Date.parse(paid.recordedAt), 'recordedAt must be an ISO timestamp');

  assert.equal(plain.bounty, null);
  assert.equal(plain.novel, false);
});

test('promote --novel grava weight 2; sem --novel grava weight 1', () => {
  const dir = memoryDir();
  assert.equal(promote(dir, 'cloudflare,nextjs', ['--novel']).code, 0);
  assert.equal(promote(dir, 'wordpress,php').code, 0);

  const [novel, plain] = jsonl(path.join(dir, 'winners.jsonl'));
  assert.equal(novel.weight, 2);
  assert.equal(plain.weight, 1);
  assert.deepEqual(novel.fingerprint, ['cloudflare', 'nextjs']);
  assert.deepEqual(novel.chain, ['recon', 'auth']);
  assert.equal(novel.payload_pattern, 'X-Forwarded-Host: evil');
  assert.deepEqual(novel.barrier_door_map, { waf: 'origin-ip' });
  assert.equal(novel.source_campaign, 'camp-1');
  assert.equal(novel.source_target, 'acme.test');
  assert.equal(novel.bounty, null);
  assert.ok(Date.parse(novel.recordedAt));
});

test('query ordena winners por peso*overlap, depois lessons, refuted por último', () => {
  const dir = memoryDir();

  // Winner A: same features as the query, novel -> weight 2 -> score 2.
  assert.equal(promote(dir, 'cloudflare,nextjs,multi_tenant', [
    '--campaign', 'camp-a', '--target', 'a.test', '--novel',
  ]).code, 0);
  // Winner B: disjoint features -> score 0, but winners still rank first.
  assert.equal(promote(dir, 'wordpress,php,mysql', [
    '--campaign', 'camp-b', '--target', 'b.test',
  ]).code, 0);
  // Lesson C: duplicate, overlap 2/3.
  assert.equal(record(dir, [
    '--campaign', 'camp-c', '--target', 'c.test',
    '--features', 'cloudflare,nextjs', '--outcome', 'duplicate',
  ]).code, 0);
  // Lesson D: refuted, same overlap as C, must still land last.
  assert.equal(record(dir, [
    '--campaign', 'camp-d', '--target', 'd.test',
    '--features', 'cloudflare,nextjs', '--outcome', 'refuted',
  ]).code, 0);

  const rows = query(dir, 'cloudflare,nextjs,multi_tenant');
  assert.deepEqual(rows.map((r) => r.kind), ['winner', 'winner', 'lesson', 'lesson']);
  // Winners carry source_target, lessons carry target — normalise for the order check.
  assert.deepEqual(rows.map((r) => r.target ?? r.source_target), ['a.test', 'b.test', 'c.test', 'd.test']);
  assert.equal(rows[0].score, 2);
  assert.equal(rows[1].score, 0);
  assert.ok(Math.abs(rows[2].score - 2 / 3) < 1e-9, `unexpected score ${rows[2].score}`);
  assert.ok(Math.abs(rows[3].score - 2 / 3) < 1e-9, `unexpected score ${rows[3].score}`);
  assert.equal(rows[3].outcome, 'refuted');
});

test('query em memória vazia → exit 0 e nenhuma saída', () => {
  const dir = memoryDir();
  const r = run(['query', '--features', 'cloudflare'], dir);
  assert.equal(r.code, 0, r.out);
  assert.equal(r.out, '');
});

test('record com --outcome inválido → exit 1 e nada gravado', () => {
  const dir = memoryDir();
  const r = record(dir, ['--outcome', 'maybe']);
  assert.equal(r.code, 1, r.out);
  assert.deepEqual(jsonl(path.join(dir, 'lessons.jsonl')), []);
});

test('query com linha JSONL malformada → exit 2', () => {
  const dir = memoryDir();
  fs.writeFileSync(path.join(dir, 'lessons.jsonl'), '{ not json');
  const r = run(['query', '--features', 'cloudflare'], dir);
  assert.equal(r.code, 2, r.out);
});

test('query respeita --limit', () => {
  const dir = memoryDir();
  assert.equal(promote(dir, 'cloudflare,nextjs', ['--target', 'a.test']).code, 0);
  assert.equal(promote(dir, 'cloudflare,nextjs', ['--target', 'b.test']).code, 0);
  assert.equal(promote(dir, 'cloudflare,nextjs', ['--target', 'c.test']).code, 0);

  const rows = query(dir, 'cloudflare,nextjs', ['--limit', '2']);
  assert.equal(rows.length, 2);
});
