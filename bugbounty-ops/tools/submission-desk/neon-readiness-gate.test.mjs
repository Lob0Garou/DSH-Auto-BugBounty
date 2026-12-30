import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createCase, writeJson } from './case.mjs';
import { REVIEW_CATEGORIES } from './validate.mjs';
import { buildPackage } from './package.mjs';
import { loadLeaves } from './vrt-guard.mjs';
import { runNeonReadinessGate, scrubSensitive } from './neon-readiness-gate.mjs';

async function createSyntheticP3Case({ skipPackage = false } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'neon-gate-test-'));
  const sourceDir = path.join(root, 'sources');
  fs.mkdirSync(sourceDir, { recursive: true });
  const programUrl = 'https://bugcrowd.com/example-program';
  const scope = {
    url: programUrl,
    capturedAt: new Date().toISOString(),
    programRegime: { restrictive: false },
    knownIssues: { captured: true, source: 'synthetic-fixture', items: [] },
    assets: [{ target: 'app.example.test', eligible: true }],
  };
  writeJson(path.join(sourceDir, 'scope.json'), scope);
  fs.writeFileSync(path.join(sourceDir, 'SCOPE.md'), `# Scope\n- capturado: ${scope.capturedAt}\n- asset: app.example.test\n`);
  fs.writeFileSync(path.join(sourceDir, 'policy.txt'), 'Test accounts only; no destructive testing.\n');
  fs.writeFileSync(
    path.join(sourceDir, 'wire.txt'),
    [
      'GET /api/v1/invoices/1002 HTTP/1.1',
      'Host: app.example.test',
      'Authorization: Bearer test-token-b',
      '',
      'HTTP/1.1 200 OK',
      'Content-Type: application/json',
      '',
      '{"id":"1002","owner":"account-a","total":42}',
      '',
    ].join('\n')
  );

  const p3Leaf = loadLeaves().find((l) => l.severity === 'P3' && !/non-?sensitive|informational/i.test(l.path));
  assert.ok(p3Leaf, 'Expected a real P3 VRT leaf in vrt-taxonomy.json');

  const evidence = [{ source: 'wire', lines: [1, 8] }];
  const values = {
    title: 'IDOR in /api/v1/invoices/{id} allows Account B to read Account A invoice',
    description: 'Expected: 403 Forbidden for Account B.\nObserved: 200 OK returning Account A invoice.\n```http\nGET /api/v1/invoices/1002 HTTP/1.1\nHost: app.example.test\n```',
    impact: 'An authenticated user can read another user invoice by iterating sequential IDs.',
    asset: 'app.example.test',
    weakness: 'CWE-639',
    severity: 'P3',
    defensibleFloor: 'P3',
    platformVrt: p3Leaf.id,
    rootCauseId: 'idor-sequential-invoice-read',
  };

  const input = {
    sourceRoots: [sourceDir],
    sources: [
      ['scope.json', 'scope'],
      ['SCOPE.md', 'policy'],
      ['policy.txt', 'policy'],
      ['wire.txt', 'evidence'],
    ].map(([name, kind]) => ({
      id: name === 'wire.txt' ? 'wire' : name,
      kind,
      path: path.join(sourceDir, name),
    })),
    authorContext: 'author-fixture',
    discovererContext: 'discoverer-fixture',
    rootCause: 'Missing object ownership check on sequential invoice endpoint',
    claims: [
      {
        id: 'C1',
        text: 'Account B reads Account A invoice 1002 while unauthenticated control is denied',
        status: 'demonstrated',
        environment: 'synthetic',
        actors: ['account-a', 'account-b'],
        runIds: ['run1'],
        limits: [],
        evidence,
      },
    ],
    fields: Object.fromEntries(Object.entries(values).map(([key, value]) => [key, { value, claimIds: ['C1'] }])),
    attachments: [{ source: 'wire', path: 'receipts/wire.txt' }],
    semanticChecks: REVIEW_CATEGORIES.map((category) => ({ category, status: 'pass', evidence })),
    triageGate: {
      rootCauseId: 'idor-sequential-invoice-read',
      counterargumentEvidence: evidence,
      strongestCounterargument: 'Invoice IDs might be shared intentionally across team members',
      counterargumentResolution: 'Account A and Account B belong to separate unrelated tenants in captured wire receipt',
    },
  };

  const inputPath = path.join(root, 'input.json');
  writeJson(inputPath, input);
  const c = createCase({ engagementDir: root, platform: 'bugcrowd', programUrl, findingId: 'F-test-neon', inputPath });
  if (!skipPackage) {
    const pack = await buildPackage({ caseDir: c.caseDir, revisionId: c.revisionId });
    assert.equal(pack.issues.some((x) => x.status !== 'pass'), false, JSON.stringify(pack.issues));
  }
  return { root, c };
}

test('1. mechanical pre-check blocks before Neon dispatch when package is missing', async (t) => {
  const { root, c } = await createSyntheticP3Case({ skipPackage: true });
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const res = await runNeonReadinessGate({ caseDir: c.caseDir, minFloor: 'P3' });
  assert.equal(res.exitCode, 1);
  assert.equal(res.verdict, 'NEEDS_FIX');
  assert.ok(res.correction_plan.some((x) => x.id === 'MECH-MANIFEST'));
  assert.ok(fs.existsSync(res.correctionPlanPath));
});

test('2. Neon NEEDS_FIX response generates structured engine/submission correction_plan', async (t) => {
  const { root, c } = await createSyntheticP3Case();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const respFile = path.join(root, 'neon-resp.md');
  fs.writeFileSync(
    respFile,
    [
      '```json',
      JSON.stringify({
        verdict: 'NEEDS_FIX',
        defensible_floor: 'P3',
        duplicate_basis: 'distinct-root-cause',
        summary: 'Missing negative control wire receipt for unauthenticated request.',
        categories: REVIEW_CATEGORIES.map((category) => ({
          category,
          status: category === 'controls-chain' ? 'fail' : 'pass',
          reason: category === 'controls-chain' ? 'Missing negative control wire capture' : 'ok',
        })),
        reproduction: { status: 'pass', reason: 'Steps are clear' },
        correction_plan: [
          {
            id: 'FIX-1',
            severity: 'blocking',
            owner: 'engine',
            category: 'controls-chain',
            gap: 'Unauthenticated control receipt missing',
            exact_action: 'Capture raw 401/403 wire response without Authorization header',
            verification_check: 'Attach negative-control.res.txt and re-package',
          },
        ],
      }),
      '```',
    ].join('\n')
  );

  const res = await runNeonReadinessGate({ caseDir: c.caseDir, responseFile: respFile, minFloor: 'P3' });
  assert.equal(res.exitCode, 1);
  assert.equal(res.verdict, 'NEEDS_FIX');
  assert.ok(res.correction_plan.some((x) => x.id === 'FIX-1' && x.owner === 'engine'));
  const planMd = fs.readFileSync(res.correctionPlanPath, 'utf8');
  assert.match(planMd, /Engine \/ Proof Fixes/);
  assert.match(planMd, /FIX-1/);
});

test('3. fail-closed enforcement: P4 floor downgraded from READY to NEEDS_FIX; same-root-cause forced to REJECT', async (t) => {
  const { root, c } = await createSyntheticP3Case();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const p4ClaimingReady = path.join(root, 'resp-p4.md');
  fs.writeFileSync(
    p4ClaimingReady,
    '```json\n' +
      JSON.stringify({
        verdict: 'READY',
        defensible_floor: 'P4',
        duplicate_basis: 'distinct-root-cause',
        summary: 'Only low-impact metadata exposed.',
        categories: REVIEW_CATEGORIES.map((category) => ({ category, status: 'pass', reason: 'ok' })),
        reproduction: { status: 'pass', reason: 'ok' },
        correction_plan: [],
      }) +
      '\n```'
  );

  const r1 = await runNeonReadinessGate({ caseDir: c.caseDir, responseFile: p4ClaimingReady, minFloor: 'P3' });
  assert.equal(r1.exitCode, 1);
  assert.equal(r1.verdict, 'NEEDS_FIX');
  assert.ok(r1.correction_plan.some((x) => x.id === 'FLOOR-ESCALATE'));

  const dupResp = path.join(root, 'resp-dup.md');
  fs.writeFileSync(
    dupResp,
    '```json\n' +
      JSON.stringify({
        verdict: 'READY',
        defensible_floor: 'P3',
        duplicate_basis: 'same-root-cause',
        summary: 'Same root cause as prior report.',
        categories: REVIEW_CATEGORIES.map((category) => ({ category, status: 'pass', reason: 'ok' })),
        reproduction: { status: 'pass', reason: 'ok' },
        correction_plan: [],
      }) +
      '\n```'
  );

  const r2 = await runNeonReadinessGate({ caseDir: c.caseDir, responseFile: dupResp, minFloor: 'P3' });
  assert.equal(r2.exitCode, 2);
  assert.equal(r2.verdict, 'REJECT');
});

test('4. full READY + --record-review reaches approved-package on valid P3 fixture', async (t) => {
  const { root, c } = await createSyntheticP3Case();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const readyResp = path.join(root, 'resp-ready.md');
  fs.writeFileSync(
    readyResp,
    '```json\n' +
      JSON.stringify({
        verdict: 'READY',
        defensible_floor: 'P3',
        duplicate_basis: 'distinct-root-cause',
        summary: 'Complete A vs B proof with sequential ID acquisition and raw wire receipts.',
        categories: REVIEW_CATEGORIES.map((category) => ({ category, status: 'pass', reason: 'verified' })),
        reproduction: { status: 'pass', reason: 'reproducible from written steps' },
        correction_plan: [],
      }) +
      '\n```'
  );

  const res = await runNeonReadinessGate({
    caseDir: c.caseDir,
    responseFile: readyResp,
    minFloor: 'P3',
    record: true,
  });
  assert.equal(res.exitCode, 0);
  assert.equal(res.verdict, 'READY');
  assert.equal(res.readinessState.state, 'approved-package', JSON.stringify(res.readinessState.blockers));
  assert.deepEqual(res.readinessState.blockers, []);
});

test('5. priorArtCheck same-root blocks mechanically before Neon dispatch', async (t) => {
  const { root, c } = await createSyntheticP3Case();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const revPath = path.join(c.caseDir, 'revisions', c.revisionId, 'revision.json');
  const rev = JSON.parse(fs.readFileSync(revPath, 'utf8'));
  rev.input.triageGate.priorArtCheck = {
    overlap: 'same-root',
    closestMatch: 'KI-1',
    duplicateClock: 'HIGH',
  };
  fs.writeFileSync(revPath, JSON.stringify(rev, null, 2));

  const res = await runNeonReadinessGate({ caseDir: c.caseDir, minFloor: 'P3' });
  assert.equal(res.exitCode, 1);
  assert.equal(res.verdict, 'NEEDS_FIX');
  assert.ok(res.correction_plan.some((x) => x.id === 'TRIAGE-triage:prior-art-overlap'));
});

test('6. scrubSensitive and UTF-8 brief preserve placeholders, cookie names, and em-dashes without self-sabotage', async (t) => {
  assert.equal(scrubSensitive('Authorization: Bearer <KEY>'), 'Authorization: Bearer <KEY>');
  assert.equal(scrubSensitive('Cookie: session=<COOKIE>'), 'Cookie: session=<COOKIE>');
  assert.equal(scrubSensitive('Authorization: Bearer sk_live_1234567890abcdef'), 'Authorization: Bearer <TOKEN>');
  assert.equal(scrubSensitive('Cookie: session=realSecretCookieValue12345'), 'Cookie: session=<COOKIE>');

  const { root, c } = await createSyntheticP3Case();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const revPath = path.join(c.caseDir, 'revisions', c.revisionId, 'revision.json');
  const rev = JSON.parse(fs.readFileSync(revPath, 'utf8'));
  rev.input.fields.description.value += '\nStep 2 — Replay with `Authorization: Bearer <KEY>` → `Cookie: session=<COOKIE>`';
  fs.writeFileSync(revPath, JSON.stringify(rev, null, 2));

  const dryRes = await runNeonReadinessGate({ caseDir: c.caseDir, dry: true });
  const briefText = fs.readFileSync(dryRes.briefPath, 'utf8');
  assert.match(briefText, /Step 2 — Replay/);
  assert.match(briefText, /Authorization: Bearer <KEY>/);
  assert.match(briefText, /Cookie: session=<COOKIE>/);
});

test('7. pipeline/editorial nitpicks and auth-gated knownIssues 401 become advisory_notes (READY) when core P3 proof passes', async (t) => {
  const { root, c } = await createSyntheticP3Case({ skipPackage: true });
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const revPath = path.join(c.caseDir, 'revisions', c.revisionId, 'revision.json');
  const rev = JSON.parse(fs.readFileSync(revPath, 'utf8'));
  rev.input.triageGate.duplicateRiskAccepted = true;
  rev.input.triageGate.blindCoverageReason = 'Bugcrowd known-issues endpoint returned HTTP 401 without session';
  fs.writeFileSync(revPath, JSON.stringify(rev, null, 2));
  await buildPackage({ caseDir: c.caseDir, revisionId: c.revisionId });

  const pedanticResp = path.join(root, 'resp-pedantic.md');
  fs.writeFileSync(
    pedanticResp,
    [
      '# Resposta Neon',
      '',
      '- modelo: gemini-4-hydrogen-high',
      '',
      '---',
      '```json',
      JSON.stringify({
        verdict: 'NEEDS_FIX',
        defensible_floor: 'P3',
        duplicate_basis: 'distinct-root-cause',
        summary: 'Core privilege escalation P3 proven, but sanitization shows [REDACTED] and 8 eventos vs 4 entregas.',
        categories: REVIEW_CATEGORIES.map((category) => {
          if (category === 'documentation-prior-art') {
            return { category, status: 'fail', reason: 'knownIssues returned HTTP 401 without session (cobertura cega)' };
          }
          if (category === 'sanitization') {
            return { category, status: 'fail', reason: 'Steps display Authorization: [REDACTED] and Cookie: <COOKIE>' };
          }
          if (category === 'claim-report') {
            return { category, status: 'fail', reason: 'Passo 5 cita 8 entregas para 8 tipos de evento, mas wire registra 4 entregas' };
          }
          if (category === 'form-conformance') {
            return { category, status: 'fail', reason: "Perda de codificacao com '?' no lugar de travessoes e 'verificacoes'" };
          }
          return { category, status: 'pass', reason: 'verified in wire' };
        }),
        reproduction: { status: 'fail', reason: 'Passos exibem Authorization: [REDACTED] e 8 entregas vs 4 entregas' },
        correction_plan: [
          {
            id: 'FIX-1',
            severity: 'blocking',
            owner: 'submission',
            category: 'sanitization',
            gap: 'Authorization: [REDACTED] no Passo 2',
            exact_action: 'Trocar por Bearer <KEY>',
            verification_check: 'Header visivel',
          },
        ],
      }),
      '```',
    ].join('\n')
  );

  const res = await runNeonReadinessGate({
    caseDir: c.caseDir,
    responseFile: pedanticResp,
    minFloor: 'P3',
    record: true,
  });
  assert.equal(res.exitCode, 0);
  assert.equal(res.verdict, 'READY');
  assert.equal(res.model, 'gemini-4-hydrogen-high');
  assert.equal(res.requestedModel, 'gemini-4-neon-high');
  assert.ok(res.advisory_notes.length >= 3);
  assert.equal(res.readinessState.state, 'approved-package');
});

test('8. severity inflation over proven P3 emits ready_if_aligned_to_floor fast-track guidance', async (t) => {
  const { root, c } = await createSyntheticP3Case({ skipPackage: true });
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const p2Leaf = loadLeaves().find((l) => l.severity === 'P2');
  assert.ok(p2Leaf);
  const revPath = path.join(c.caseDir, 'revisions', c.revisionId, 'revision.json');
  const rev = JSON.parse(fs.readFileSync(revPath, 'utf8'));
  rev.input.fields.severity.value = 'P2';
  rev.input.fields.defensibleFloor.value = 'P2';
  rev.input.fields.platformVrt.value = p2Leaf.id;
  fs.writeFileSync(revPath, JSON.stringify(rev, null, 2));
  await buildPackage({ caseDir: c.caseDir, revisionId: c.revisionId });

  const p3FloorResp = path.join(root, 'resp-p2-vs-p3.md');
  fs.writeFileSync(
    p3FloorResp,
    '```json\n' +
      JSON.stringify({
        verdict: 'NEEDS_FIX',
        defensible_floor: 'P3',
        duplicate_basis: 'distinct-root-cause',
        summary: 'SSRF internal oracle and first-token reflection prove P3, not P2.',
        categories: REVIEW_CATEGORIES.map((category) => ({
          category,
          status: category === 'impact-severity' ? 'fail' : 'pass',
          reason: category === 'impact-severity' ? 'Sustains P3 rather than P2' : 'ok',
        })),
        reproduction: { status: 'pass', reason: 'ok' },
        correction_plan: [],
      }) +
      '\n```'
  );

  const res = await runNeonReadinessGate({ caseDir: c.caseDir, responseFile: p3FloorResp, minFloor: 'P3' });
  assert.equal(res.exitCode, 1);
  assert.equal(res.verdict, 'NEEDS_FIX');
  assert.equal(res.ready_if_aligned_to_floor, 'P3');
  const planMd = fs.readFileSync(res.correctionPlanPath, 'utf8');
  assert.match(planMd, /FAST-TRACK DISPONIVEL/);
});
