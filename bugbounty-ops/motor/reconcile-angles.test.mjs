import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { reconcile, planAngle } from './reconcile-angles.mjs';

function root() {
  const r = fs.mkdtempSync(path.join(os.tmpdir(), 'reconcile-'));
  const dir = path.join(r, 'bugbounty-ops/esteira/engagements/demo/state');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'angles.json'), JSON.stringify({
    target: 'demo',
    angles: [
      { angle_id: 'A1', surface: 'https://a.ex.com', discriminator: 'd1', control: 'c', stop_condition: 's', class: 'idor', proving_request: 'GET https://a.ex.com/x' },
      { angle_id: 'A2', surface: 'https://b.ex.com', discriminator: 'd2', control: 'c', stop_condition: 's' },
      { angle_id: 'A3', surface: 'https://c.ex.com', expected_discriminator: 'd3', discriminator: 'd3', control: 'c', stop_condition: 's', class: 'ssrf', proving_request: 'GET https://c.ex.com/y' },
    ],
  }));
  return r;
}

test('renomeia onde falta expected_discriminator e nao toca quem tem os dois', () => {
  const r = root();
  const out = reconcile({ root: r, apply: true });
  const after = JSON.parse(fs.readFileSync(path.join(r, 'bugbounty-ops/esteira/engagements/demo/state/angles.json'), 'utf8'));
  assert.equal(out.renamed, 2);
  assert.equal(after.angles[0].expected_discriminator, 'd1');
  assert.equal(after.angles[2].expected_discriminator, 'd3');
});

test('sem --apply nao escreve', () => {
  const r = root();
  const file = path.join(r, 'bugbounty-ops/esteira/engagements/demo/state/angles.json');
  const raw = fs.readFileSync(file, 'utf8');
  reconcile({ root: r, apply: false });
  assert.equal(fs.readFileSync(file, 'utf8'), raw);
});

test('worklist nomeia class e proving_request faltantes', () => {
  const r = root();
  const out = reconcile({ root: r, apply: false });
  const a2 = out.worklist.find((w) => w.angle_id === 'A2');
  assert.ok(a2.missing.includes('class'));
  assert.ok(a2.missing.includes('proving_request'));
  assert.equal(out.worklist.find((w) => w.angle_id === 'A1'), undefined, 'angulo completo nao entra na worklist');
});

test('idempotente', () => {
  const r = root();
  const first = reconcile({ root: r, apply: true });
  const second = reconcile({ root: r, apply: true });
  assert.equal(first.renamed, 2);
  assert.equal(second.renamed, 0);
});

test('planAngle propoe class pelo classOf sem escrever', () => {
  const p = planAngle({ angle_id: 'X', surface: 'https://x', hypothesis: 'IDOR em /payouts/{id} por falta de checagem de vínculo' });
  assert.equal(p.proposedClass, 'idor');
  assert.ok(p.missing.includes('class'));
});
