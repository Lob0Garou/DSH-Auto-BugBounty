import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  extractHostAndPath,
  extractScopeEntries,
  renderPolicyYaml,
  syncAfrogScope,
} from './afrog-scope.mjs';

test('extractHostAndPath normalizes URLs, wildcards, CIDRs and rejects prose/global wildcards', () => {
  assert.deepEqual(extractHostAndPath('https://*.acme.example'), { host: '*.acme.example', path: null });
  assert.deepEqual(extractHostAndPath('https://api.acme.com:8443/v1/admin'), { host: 'api.acme.com', path: '/v1/admin' });
  assert.deepEqual(extractHostAndPath('10.20.0.0/16'), { host: '10.20.0.0/16', path: null });
  assert.equal(extractHostAndPath('Any internal, staging, or development services.'), null);
  assert.equal(extractHostAndPath('*'), null);
  assert.equal(extractHostAndPath('0.0.0.0/0'), null);
  assert.equal(extractHostAndPath('api.*.acme.com'), null);
});

test('extractScopeEntries separates eligible allowHosts from outOfScope denyHosts and deny always wins', () => {
  const scope = {
    slug: 'demo-corp',
    assets: [
      { asset: '*.demo.com', eligible: true },
      { asset: 'https://api.demo.com', eligible: true },
      { asset: 'staging.demo.com', eligible: false },
    ],
    outOfScope: [
      { asset: 'Social engineering against staff', eligible: false },
      { asset: 'shop.demo.com', eligible: false },
      { asset: 'https://api.demo.com/internal-reset', eligible: false },
    ],
  };
  const res = extractScopeEntries(scope);
  assert.deepEqual(res.allowHosts, ['*.demo.com', 'api.demo.com']);
  assert.deepEqual(res.denyHosts, ['shop.demo.com', 'staging.demo.com']);
  assert.ok(res.denyPaths.includes('/internal-reset'));
  assert.ok(res.denyPaths.includes('/logout'));
});

test('renderPolicyYaml forces readonly when allowHosts is empty and always denies act.brute', () => {
  const emptyYaml = renderPolicyYaml({ mode: 'full', oob: true, allowHosts: [] });
  assert.match(emptyYaml, /mode: readonly/);
  assert.match(emptyYaml, /destructive: false/);
  assert.match(emptyYaml, /- "act\.brute"/);

  const safeYaml = renderPolicyYaml({ mode: 'safe', allowHosts: ['*.demo.com'], denyHosts: ['shop.demo.com'], budgetRequests: 400 });
  assert.match(safeYaml, /mode: safe/);
  assert.match(safeYaml, /requests: 400/);
  assert.match(safeYaml, /- "\*\.demo\.com"/);
  assert.match(safeYaml, /- "shop\.demo\.com"/);
  assert.match(safeYaml, /- "act\.brute"/);
});

test('syncAfrogScope merges multiple concurrent targets, resets to readonly, and fails closed on empty scope', (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'afrog-scope-test-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

  const dshAfrogDir = path.join(tmp, 'dsh-afrog');
  const scopeA = path.join(tmp, 'a-scope.json');
  const scopeB = path.join(tmp, 'b-scope.json');
  const scopeEmpty = path.join(tmp, 'empty-scope.json');

  fs.writeFileSync(scopeA, JSON.stringify({ slug: 'target-a', assets: [{ asset: '*.alpha.example', eligible: true }], outOfScope: [{ asset: 'status.alpha.example' }] }));
  fs.writeFileSync(scopeB, JSON.stringify({ slug: 'target-b', assets: [{ asset: 'api.beta.example', eligible: true }], outOfScope: [] }));
  fs.writeFileSync(scopeEmpty, JSON.stringify({ slug: 'empty', assets: [{ asset: 'Some prose only', eligible: true }] }));

  assert.throws(() => syncAfrogScope({ scopePath: scopeEmpty, dshAfrogDir, reload: false }), (err) => err.exitCode === 2);

  const rA = syncAfrogScope({ scopePath: scopeA, outPath: path.join(tmp, 'a-policy.yaml'), dshAfrogDir, reload: false });
  assert.equal(rA.ok, true);
  assert.deepEqual(rA.allowHosts, ['*.alpha.example']);

  const rB = syncAfrogScope({ scopePath: scopeB, outPath: path.join(tmp, 'b-policy.yaml'), dshAfrogDir, reload: false });
  assert.deepEqual(rB.mergedActiveSlugs, ['target-a', 'target-b']);
  assert.deepEqual(rB.mergedAllowHosts, ['*.alpha.example', 'api.beta.example']);

  const sharedYaml = fs.readFileSync(rB.sharedPolicyPath, 'utf8');
  assert.match(sharedYaml, /"\*\.alpha\.example"/);
  assert.match(sharedYaml, /"api\.beta\.example"/);
  assert.match(sharedYaml, /"status\.alpha\.example"/);

  const rReset = syncAfrogScope({ reset: true, dshAfrogDir, reload: false });
  assert.equal(rReset.mode, 'readonly');
  assert.match(fs.readFileSync(rReset.sharedPolicyPath, 'utf8'), /mode: readonly/);
});
