// check-waves.test.mjs — a trava cobrada nas ondas do enxame.
//
// O que isto tranca: `motor.mjs verify` protege a sessao, nao a onda. Um
// especialista que rodou em outro modelo grava o proprio `wave*.json` e nada
// quebra — o arquivo existe, o campo `model` esta la, e ninguem compara. Este
// gate compara, e o exit code e' a interface.

import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const repo = path.resolve(import.meta.dirname, '..', '..');
const CHECK = path.join(repo, 'bugbounty-ops', 'motor', 'check-waves.mjs');
const TMP = [];
after(() => { for (const d of TMP) fs.rmSync(d, { recursive: true, force: true }); });

const SLUG = 'alvo';

/** Raiz descartavel com trava e (opcionalmente) ondas. */
function mkRoot({ lock = true, waves = [] } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'checkwaves-'));
  TMP.push(root);
  if (lock) {
    const dir = path.join(root, 'bugbounty-ops', 'motor');
    fs.mkdirSync(dir, { recursive: true });
    const data = lock === true ? {
      provider: 'mistral-custom', model: 'deepseek-v4-1-flash-1017',
      pinnedAt: new Date().toISOString(), pinnedBy: 'test',
    } : lock;
    fs.writeFileSync(path.join(dir, 'motor.json'), JSON.stringify(data, null, 2) + '\n');
  }
  const swarm = path.join(root, 'bugbounty-ops', 'engagements', SLUG, 'swarm');
  fs.mkdirSync(swarm, { recursive: true });
  for (const [name, body] of waves) {
    fs.writeFileSync(path.join(swarm, name), typeof body === 'string' ? body : JSON.stringify(body, null, 2));
  }
  return root;
}

/** Roda o gate com cwd na raiz sintetica (o script resolve a partir de cwd). */
function run(root, args = ['--target', SLUG]) {
  const r = spawnSync(process.execPath, [CHECK, ...args], {
    cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
  });
  if (r.error) throw r.error;
  return { code: r.status, out: r.stdout, err: r.stderr };
}

test('sem trava → exit 3', () => {
  const r = run(mkRoot({ lock: false }));
  assert.equal(r.code, 3);
  assert.match(r.err, /sem trava de modelo/);
});

test('sem --target → exit 4 com uso', () => {
  const r = run(mkRoot(), []);
  assert.equal(r.code, 4);
  assert.match(r.err, /--target e obrigatorio/);
});

test('argumento desconhecido → exit 4', () => {
  const r = run(mkRoot(), ['--target', SLUG, '--verbose']);
  assert.equal(r.code, 4);
  assert.match(r.err, /argumento desconhecido/);
});

test('zero ondas → exit 0 e o numero aparece', () => {
  const r = run(mkRoot());
  assert.equal(r.code, 0, r.err);
  assert.match(r.out, /0 onda\(s\) registrada\(s\)/, 'verde vazio tem que ser visivel');
});

test('onda dentro da trava → exit 0', () => {
  const root = mkRoot({
    waves: [['wave0-auth-session.json', { wave: 0, specialist: 'auth-session', model: 'deepseek-v4-1-flash-1017' }]],
  });
  const r = run(root);
  assert.equal(r.code, 0, r.err);
  assert.match(r.out, /declarações de rota e modelo válidas/);
});

test('onda em outro modelo → exit 1 com o nome do arquivo', () => {
  const root = mkRoot({
    waves: [
      ['wave0-auth-session.json', { wave: 0, specialist: 'auth-session', model: 'deepseek-v4-1-flash-1017' }],
      ['wave1-logic-money.json', { wave: 1, specialist: 'logic-money', model: 'gpt-6.1-sol' }],
    ],
  });
  const r = run(root);
  assert.equal(r.code, 1);
  assert.match(r.err, /wave1-logic-money\.json: model gpt-6\.1-sol != trava deepseek-v4-1-flash-1017/);
  // A onda correta nao pode aparecer como problema.
  assert.ok(!/FORA DA TRAVA wave0/.test(r.err), 'a onda dentro da trava nao e acusada');
});

test('onda sem campo model → exit 1 (passar calado e o pior caso)', () => {
  const root = mkRoot({ waves: [['wave0-intel.json', { wave: 0, specialist: 'intel' }]] });
  const r = run(root);
  assert.equal(r.code, 1);
  assert.match(r.err, /sem campo `model`/);
});

test('provider divergente com model igual → exit 1', () => {
  const root = mkRoot({
    waves: [['wave0-edge-infra.json', {
      wave: 0, specialist: 'edge-infra', provider: 'openai', model: 'deepseek-v4-1-flash-1017',
    }]],
  });
  const r = run(root);
  assert.equal(r.code, 1);
  assert.match(r.err, /provider openai != trava mistral-custom/);
});

test('JSON ilegivel → exit 1', () => {
  const root = mkRoot({ waves: [['wave0-mobile-api.json', '{ nao e json']] });
  const r = run(root);
  assert.equal(r.code, 1);
  assert.match(r.err, /JSON ilegivel/);
});

test('arquivo fora do padrao wave<N>-<slug>.json e ignorado', () => {
  const root = mkRoot({
    waves: [
      ['wave0-auth-session.json', { wave: 0, specialist: 'auth-session', model: 'deepseek-v4-1-flash-1017' }],
      ['notas.txt', 'texto solto'],
      ['README.md', '# nada'],
    ],
  });
  const r = run(root);
  assert.equal(r.code, 0, r.err);
  assert.match(r.out, /1 onda\(s\)/);
});

test('external-manual passa com model declarado, mesmo com trava pinned', () => {
  const root = mkRoot({ waves: [['wave3-frontier.json', {
    wave: 3, route: 'external-manual', model: 'gpt-5', specialist: 'frontier', findings: [],
  }]] });
  const r = run(root);
  assert.equal(r.code, 0, r.err);
  assert.match(r.out, /declarações de rota e modelo válidas/);
});

test('external-manual sem model → exit 1', () => {
  const root = mkRoot({ waves: [['wave3-frontier.json', {
    wave: 3, route: 'external-manual', specialist: 'frontier', findings: [],
  }]] });
  const r = run(root);
  assert.equal(r.code, 1, r.out + r.err);
  assert.match(r.err, /sem campo `model`/);
});

test('inherit-chat checks the route and requires a nonblank model declaration', () => {
  const lock = { mode: 'inherit-chat' };
  const route = 'inherit-chat';
  const invalid = run(mkRoot({ lock, waves: [
    ['wave1-missing.json', { route }],
    ['wave2-blank.json', { route, model: '  ' }],
    ['wave3-type.json', { route, model: 42 }],
    ['wave4-route.json', { model: 'declared-a' }],
  ] }));
  assert.equal(invalid.code, 1);
  for (const file of ['wave1-missing.json', 'wave2-blank.json', 'wave3-type.json']) {
    assert.ok(invalid.err.includes(`${file}: sem campo \`model\``), invalid.err);
  }
  assert.match(invalid.err, /wave4-route\.json: rota declarada.*inherit-chat/);
  assert.doesNotMatch(invalid.err, /spawn fora/);

  const valid = run(mkRoot({ lock, waves: [
    ['wave1-example.json', { route, model: 'declared-a' }],
    ['wave2-example.json', { route, model: 'declared-b' }],
  ] }));
  assert.equal(valid.code, 0, valid.err);
  assert.match(valid.out, /declarações de rota e modelo válidas/);
  assert.doesNotMatch(valid.out, /rodaram/);
});
