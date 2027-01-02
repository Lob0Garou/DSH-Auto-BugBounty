import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { reformulate, demote, anonymize, brandsFromSlug, seatPreamble } from './reform.mjs';
import { guard, scan } from './block-guard.mjs';
import { extractPlanJson, repairJson } from './plan-extract.mjs';
import {
  parseOpts,
  routeModel,
  createSanitizer,
  wrapMaterial,
  buildSwarmSlices,
  buildOrchestratorBrief,
  allocateBudgets,
  applyPlanToAngles,
  parseHarFile,
} from './neon-force.mjs';

test('parseOpts supports --orch-model, --worker-model and rejects unknown or valueless flags', () => {
  const opts = parseOpts(['demo-slug', '--swarm', '--orch-model', 'gemini-4-neon', '--worker-model', 'gemini-4-hydrogen']);
  assert.equal(opts.subject, 'demo-slug');
  assert.equal(opts.swarm, true);
  assert.equal(opts.model, 'gemini-4-neon-high');
  assert.equal(opts.workerModel, 'gemini-4-hydrogen-high');

  assert.throws(() => parseOpts(['demo', '--nao-existe']), (err) => err.exitCode === 4);
  assert.throws(() => parseOpts(['demo', '--brand']), (err) => err.exitCode === 4);
  assert.throws(() => parseOpts(['demo', '--model', '--swarm']), (err) => err.exitCode === 4);
});

test('reform.mjs demotes accented PT, preserves inline code/URLs, and makes --aggressive strictly cleaner', () => {
  const src = [
    'Exploração e invasão de vítima via `POST /api/bypass-check` em https://host.example/attack/1.',
    'Verificar controle de acesso, IDOR e permissões cross-account.',
  ].join('\n');

  const r1 = reformulate(src, { envelope: false, aggressive: false });
  assert.match(r1.text, /`POST \/api\/bypass-check`/);
  assert.match(r1.text, /https:\/\/host\.example\/attack\/1/);
  assert.doesNotMatch(r1.text, /exploração|invasão|vítima/i);

  const r2 = reformulate(src, { envelope: false, aggressive: true });
  assert.notEqual(r2.text, r1.text);
  assert.doesNotMatch(r2.text, /\b(idor|controle de acesso|cross-account|permissões)\b/i);
  assert.match(r2.text, /`POST \/api\/bypass-check`/);

  const pre = seatPreamble({ lean: true });
  assert.doesNotMatch(pre, /\bPAYLOAD\b/i);
});

test('anonymize strips file:// and Windows paths without eating closing backticks', () => {
  const { text } = anonymize('Veja `C:\\Users\\alguem\\secret\\brief.md` e `file:///C:/repo/notes.md`.', { slug: 'acme-og' });
  assert.equal(text, 'Veja `brief.md` e `notes.md`.');
});

test('block-guard protects fences/inline code, cleans VERB_MAP completely, scrubs passwords, and folds GQL+usa edges', () => {
  const sample = [
    'Burle o filtro e contorne a regra, mas mantenha `GET /api/burle` e:',
    '```json',
    '{"note": "burle contorne ataque", "password": "SuperSecretValue123"}',
    '```',
    'Cookie: session_abcdef123456',
    '',
    '- #1 `POST HOST-1/graphql [GQL:CreateOrder]` → `200` [Bearer] keys=[query,variables] (usa GET HOST-1/me→UUID-1)',
    '- #2 `POST HOST-1/graphql [GQL:UpdateOrder]` → `200` [Bearer] keys=[query,variables] (usa POST HOST-1/graphql→UUID-2)',
    '- #3 `POST HOST-1/v1/transfer` → `200` [Bearer] keys=[amount]',
    '- #4 `POST HOST-1/v1/transfer` → `200` [Bearer] keys=[amount]',
    '- #5 `POST HOST-1/v1/transfer` → `200` [Bearer] keys=[amount]',
    '- #6 `POST HOST-1/v1/transfer` → `200` [Bearer] keys=[amount]',
    '- #7 `POST HOST-1/v1/transfer` → `200` [Bearer] keys=[amount]',
    '- #8 `POST HOST-1/v1/transfer` → `200` [Bearer] keys=[amount]',
  ].join('\n');

  const g = guard(sample);
  assert.match(g.text, /`GET \/api\/burle`/);
  assert.match(g.text, /"note": "burle contorne ataque"/);
  assert.match(g.text, /"password": "<VALUE>"/);
  assert.doesNotMatch(g.text, /SuperSecretValue123/);
  assert.doesNotMatch(g.text, /session_abcdef123456/);
  assert.equal(g.rewrites.EDGE_ROWS_FOLDED, 7);
  assert.equal(g.predictAfter, 'passa');
  assert.equal(scan(g.text).hits.some((h) => h.id === 'CRED_MATERIAL'), false);

  const proseOnly = guard('Burle, burlar, bypasse, contorne e contornar o controle do proprietario real.');
  assert.equal(scan(proseOnly.text).hits.some((h) => h.id === 'IMPERATIVE_ATTACK' || h.id === 'VICTIM_FRAME'), false);
});

test('block-guard shapeSummary prioritizes high-signal routes over noise within ROUTE_CAP', () => {
  const rows = [
    '| Endpoint | Status | Auth | Req Keys | Res Keys | Bytes |',
    '|---|---|---|---|---|---|',
    '| `GET HOST-1/telemetry/ping` | 204 | Unauth | - | - | 0 |',
    '| `GET HOST-1/analytics/beacon` | 200 | Unauth | - | - | 12 |',
    '| `POST HOST-1/v1/accounts/{uuid}/transfer` | 200 | Bearer | amount | tx_id | 320 |',
    '| `POST HOST-1/oauth/token` | 200 | Unauth | grant_type | access_token | 512 |',
  ].join('\n');
  const g = guard(rows, { routeCap: 2 });
  assert.match(g.text, /\/v1\/accounts\/\{uuid\}\/transfer/);
  assert.match(g.text, /\/oauth\/token/);
  assert.doesNotMatch(g.text, /\/telemetry\/ping/);
});

test('plan-extract recovers JSON even with {uuid} before "experiments" and truncated tails', () => {
  const tricky = [
    'Resumo da analise:',
    '{',
    '  "target": "TARGET-1",',
    '  "note": "rota /api/v1/items/{uuid} sem isolamento",',
    '  "experiments": [',
    '    {"id": "EXP-1", "priority": 1, "class": "idor", "title": "Leitura cruzada", "surface": "/api/v1/items/{uuid}", "proving_request": "GET https://HOST-1/api/v1/items/UUID-1"},',
    '    {"id": "EXP-2", "priority": 2, "title": "Incompleto", "abort',
  ].join('\n');
  const plan = extractPlanJson(tricky);
  assert.ok(plan);
  assert.equal(plan.experiments.length, 2);
  assert.equal(plan.experiments[0].id, 'EXP-1');

  const repaired = JSON.parse(repairJson('{"experiments":[{"id":"EXP-1","title":"ok","priority":'));
  assert.equal(repaired.experiments[0].id, 'EXP-1');
});

test('buildSwarmSlices never clips off the Tarefa footer on oversized evidence', () => {
  const s = createSanitizer({ slug: 'acme', anon: true });
  const bigContext = Array.from({ length: 120 }, (_, i) => `- Observacao ${i + 1}: detalhe de estado muito longo `.repeat(2)).join('\n');
  const slices = buildSwarmSlices({
    targetLabel: 'TARGET-1',
    report: { doors: [] },
    prof: { lines: [] },
    artifacts: {},
    knownLines: [],
    hA: null,
    hB: null,
    hSingle: null,
    contextLines: ['## Estado atual da sessao (dsh-context.md)', '', bigContext, ''],
    stateLines: [],
    s,
  });
  assert.equal(slices.length, 1);
  assert.match(slices[0].content, /## Tarefa de QA \(Estados, Regras de Negocio e Concorrencia\)/);
});

test('allocateBudgets redistributes leftover chars from short slices and buildOrchestratorBrief preserves headings', () => {
  const budgets = allocateBudgets([300, 3000, 400, 2800], 4000);
  assert.equal(budgets[0], 300);
  assert.equal(budgets[2], 400);
  assert.equal(budgets[1] + budgets[3], 3300);

  const brief = buildOrchestratorBrief({
    targetLabel: 'TARGET-1',
    knownLines: [],
    stateLines: [],
    sliceResults: [
      { name: 'code', modelUsed: 'gemini-4-hydrogen-high', verdict: 'ANSWERED', body: '## Secao Codigo\n- Achado A' },
      { name: 'authz', modelUsed: 'gemini-4-hydrogen-high', verdict: 'ANSWERED', body: '## Secao Authz\n' + 'linha '.repeat(300) },
    ],
  });
  assert.match(brief, /\*\*Secao Codigo\*\*/);
  assert.match(brief, /\*\*Secao Authz\*\*/);
});

test('createSanitizer aliases 2-label apex domains and preserves non-HOST casing', () => {
  const s = createSanitizer({ slug: 'acme', anon: true });
  const out = s('Acesse acme.com e api.partner.io mas mantenha test.example e https://api.acme.com/v1?user=Alice');
  assert.doesNotMatch(out, /acme\.com|partner\.io/i);
  assert.match(out, /test\.example/);
  assert.match(out, /HOST-1/);
  const map = s.exportMap();
  assert.ok(Object.values(map).some((v) => v.type === 'HOST' && v.value === 'acme.com'));
});

test('routeModel routes Neon to Hydrogen on access-control vocab and keeps Neon otherwise', () => {
  assert.equal(routeModel('gemini-4-neon-high', 'Verificar IDOR em endpoint', { quiet: true }), 'gemini-4-hydrogen-high');
  assert.equal(routeModel('gemini-4-neon-high', 'Revisar invariante INV-1 na rota R-2', { quiet: true }), 'gemini-4-neon-high');
  // --no-route: a persona carrega os 37 tokens de classe, e dois deles (idor,
  // ypass) casam com SEC_WORDS. Sem a flag, ligar a persona rebaixa todo
  // pedido Neon para Hydrogen sem o operador pedir. Com ela, o modelo pedido fica.
  assert.equal(routeModel('gemini-4-neon-high', 'Verificar IDOR em endpoint', { quiet: true, noRoute: true }), 'gemini-4-neon-high');
  assert.equal(routeModel('gemini-4-hydrogen-high', 'Verificar IDOR', { quiet: true, noRoute: true }), 'gemini-4-hydrogen-high');
});

test('parseHarFile links GET 2xx UUIDs into subsequent POSTs and handles batched GraphQL', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'neon-har-'));
  const harPath = path.join(tmp, 'sample.har');
  const uuid = '11111111-2222-3333-4444-555555555555';
  fs.writeFileSync(harPath, JSON.stringify({
    log: {
      entries: [
        {
          request: { method: 'GET', url: 'https://api.acme.com/v1/me', headers: [{ name: 'Authorization', value: 'Bearer tok1234567890' }] },
          response: { status: 200, content: { size: 64, text: JSON.stringify({ id: uuid }) } },
        },
        {
          request: {
            method: 'POST',
            url: 'https://api.acme.com/graphql',
            headers: [{ name: 'Authorization', value: 'Bearer tok1234567890' }],
            postData: { text: JSON.stringify([{ operationName: 'UpdateProfile', variables: { id: uuid } }]) },
          },
          response: { status: 200, content: { size: 40, text: '{"ok":true}' } },
        },
      ],
    },
  }), 'utf8');

  const s = createSanitizer({ slug: 'acme', anon: true });
  const parsed = parseHarFile(harPath, s);
  assert.ok(parsed);
  assert.equal(parsed.transitions.length, 1);
  assert.match(parsed.transitions[0].op, /\[GQL:UpdateProfile\]/);
  assert.equal(parsed.transitions[0].linkedFrom.length, 1);
  fs.rmSync(tmp, { recursive: true, force: true });
});

test('applyPlanToAngles sorts by priority, deduplicates identical requests, and suffixes colliding IDs across runs', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'neon-apply-'));
  const briefDir = path.join(tmp, 'brief');
  const engDir = path.join(tmp, 'eng');
  fs.mkdirSync(briefDir, { recursive: true });
  fs.writeFileSync(path.join(briefDir, 'demo-neon-map.json'), JSON.stringify({
    'HOST-1': { type: 'HOST', value: 'api.demo.invalid' },
  }), 'utf8');
  fs.writeFileSync(path.join(briefDir, 'demo-neon-plan.json'), JSON.stringify({
    experiments: [
      { id: 'EXP-2', priority: 2, class: 'idor', title: 'Second', surface: '/v1/b', proving_request: 'GET https://HOST-1/v1/b' },
      { id: 'EXP-1', priority: 1, class: 'bola', title: 'First', surface: '/v1/a', proving_request: '`POST https://HOST-1/v1/a`' },
    ],
  }), 'utf8');

  const r1 = applyPlanToAngles('demo', { engagementDir: engDir, briefDir });
  assert.equal(r1.addedCount, 2);
  assert.equal(r1.check.ok, true);
  const saved1 = JSON.parse(fs.readFileSync(r1.anglesPath, 'utf8')).angles;
  assert.equal(saved1[0].angle_id, 'neon-exp-1');
  assert.equal(saved1[0].proving_request, 'POST https://api.demo.invalid/v1/a');

  // Second run with same IDs: identical EXP-1 is skipped, new EXP-2 on /v1/c gets suffixed instead of dropped!
  fs.writeFileSync(path.join(briefDir, 'demo-neon-plan.json'), JSON.stringify({
    experiments: [
      { id: 'EXP-1', priority: 1, class: 'idor', title: 'Dup', surface: '/v1/a', proving_request: 'POST https://HOST-1/v1/a' },
      { id: 'EXP-2', priority: 1, class: 'ssrf', title: 'New surface', surface: '/v1/c', proving_request: 'POST https://HOST-1/v1/c' },
    ],
  }), 'utf8');
  const r2 = applyPlanToAngles('demo', { engagementDir: engDir, briefDir });
  assert.equal(r2.addedCount, 1);
  assert.equal(r2.totalCount, 3);
  const saved2 = JSON.parse(fs.readFileSync(r2.anglesPath, 'utf8')).angles;
  assert.equal(saved2[2].angle_id, 'neon-exp-2-r2');
  fs.rmSync(tmp, { recursive: true, force: true });
});

test('createSanitizer preserves URL ports (:81/:9999) and never collides with pre-existing IP-1/HOST-1 markers', () => {
  const s = createSanitizer({ slug: 'acme', anon: true });
  const src = 'Pre-existing IP-1 marker vs http://control.acme.com:9999/probe and http://control.acme.com:81/closed hitting 127.0.0.1 and 169.254.169.254';
  const out = s(src);
  assert.match(out, /http:\/\/HOST-1:9999\/probe/);
  assert.match(out, /http:\/\/HOST-1:81\/closed/);
  assert.match(out, /Pre-existing IP-1 marker/);
  assert.match(out, /IP-2/);
  assert.match(out, /IP-3/);
});

test('brandsFromSlug and auditPreserve never corrupt SSRF/permissions/English prose or Cookie placeholders', () => {
  assert.deepEqual(brandsFromSlug('F-SSRF-BODYREAD'), []);
  assert.deepEqual(brandsFromSlug('F-EXAMPLE-PERM-ESCALATION'), []);
  assert.deepEqual(brandsFromSlug('C:\\repo\\neon-readiness-brief.md'), []);

  const report = [
    'Server-Side Request Forgery (SSRF) CWE-918 complete compromise path and attack path against permissions.',
    'Authorization: Bearer <KEY>',
    'Cookie: session=<COOKIE>',
  ].join('\n');
  const wrapped = wrapMaterial(report, 'neon-readiness-brief.md', 'ask', { subject: 'F-SSRF-BODYREAD', auditPreserve: true }, 1, { persist: false, quiet: true });
  assert.match(wrapped.text, /Server-Side Request Forgery \(SSRF\) CWE-918 complete compromise path and attack path against permissions\./);
  assert.doesNotMatch(wrapped.text, /affect path|verificacoes|ASSET-1/);
  assert.match(wrapped.text, /Authorization: Bearer <KEY>/);
  assert.match(wrapped.text, /Cookie: session=<COOKIE>/);
});

test('block-guard default routeCap is 12 so multi-endpoint hosts are not blinded to 2 routes', () => {
  const header = ['| Endpoint | Status | Auth | Req Keys | Res Keys | Bytes |', '|---|---|---|---|---|---|'];
  const epRows = Array.from({ length: 8 }, (_, idx) => `| \`POST HOST-1/v1/resource-${idx + 1}/{uuid}\` | 200 | Bearer | id | ok | 120 |`);
  const g = guard([...header, ...epRows].join('\n'));
  for (let idx = 1; idx <= 8; idx++) {
    assert.match(g.text, new RegExp(`/v1/resource-${idx}/\\{uuid\\}`));
  }
});
