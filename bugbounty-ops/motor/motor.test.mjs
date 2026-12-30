// bugbounty-ops/motor/motor.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const motor = fileURLToPath(new URL('./motor.mjs', import.meta.url));

function run(args, env = {}) {
  try {
    const out = execFileSync(process.execPath, [motor, ...args], {
      env: { ...process.env, ...env },
      encoding: 'utf8',
    });
    return { code: 0, out };
  } catch (e) {
    return { code: e.status, out: (e.stdout || '') + (e.stderr || '') };
  }
}

test('verify sem trava → exit 3', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'motor-'));
  const r = run(['verify'], { MOTOR_LOCK_PATH: path.join(dir, 'motor.json') });
  assert.equal(r.code, 3);
});

test('pin grava trava e verify com expect igual → exit 0', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'motor-'));
  const lock = path.join(dir, 'motor.json');
  assert.equal(run(['pin', '--provider', 'codex', '--model', 'gpt-6.1-sol'], { MOTOR_LOCK_PATH: lock }).code, 0);
  const saved = JSON.parse(fs.readFileSync(lock, 'utf8'));
  assert.equal(saved.provider, 'codex');
  assert.ok(Date.parse(saved.pinnedAt));
  assert.equal(saved.pinnedBy, process.env.DSH_SESSION_ID || 'operator');
  const r = run(['verify', '--provider', 'codex', '--model', 'gpt-6.1-sol'], { MOTOR_LOCK_PATH: lock });
  assert.equal(r.code, 0);
});

test('verify com expect divergente → exit 5', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'motor-'));
  const lock = path.join(dir, 'motor.json');
  run(['pin', '--provider', 'codex', '--model', 'gpt-6.1-sol'], { MOTOR_LOCK_PATH: lock });
  const r = run(['verify', '--provider', 'mistral', '--model', 'zai-glm-5-3-flash'], { MOTOR_LOCK_PATH: lock });
  assert.equal(r.code, 5);
});

test('verify com provider divergente e sem model → exit 5', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'motor-'));
  const lock = path.join(dir, 'motor.json');
  run(['pin', '--provider', 'codex', '--model', 'gpt-6.1-sol'], { MOTOR_LOCK_PATH: lock });
  const r = run(['verify', '--provider', 'mistral'], { MOTOR_LOCK_PATH: lock });
  assert.equal(r.code, 5);
});

test('verify com model divergente e sem provider → exit 5', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'motor-'));
  const lock = path.join(dir, 'motor.json');
  run(['pin', '--provider', 'codex', '--model', 'gpt-6.1-sol'], { MOTOR_LOCK_PATH: lock });
  const r = run(['verify', '--model', 'zai-glm-5-3-flash'], { MOTOR_LOCK_PATH: lock });
  assert.equal(r.code, 5);
});

test('verify sem flags em trava válida → exit 0', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'motor-'));
  const lock = path.join(dir, 'motor.json');
  run(['pin', '--provider', 'codex', '--model', 'gpt-6.1-sol'], { MOTOR_LOCK_PATH: lock });
  const r = run(['verify'], { MOTOR_LOCK_PATH: lock });
  assert.equal(r.code, 0);
});

test('trava malformada → exit 4', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'motor-'));
  const lock = path.join(dir, 'motor.json');
  fs.writeFileSync(lock, '{ provider: oops');
  const r = run(['verify'], { MOTOR_LOCK_PATH: lock });
  assert.equal(r.code, 4);
});
