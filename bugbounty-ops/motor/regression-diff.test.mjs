import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { diffSnapshots, runRegressionDiff } from './regression-diff.mjs';

test('diffSnapshots flags high-signal 403->200 flips, new endpoints, and doc changes', () => {
  const prev = {
    hosts: ['app.example.com'],
    transport: { preferred_client: 'curl.exe', global_401_gate: false, spa_catch_all_200: false },
    endpoints: { 'GET https://app.example.com/api/admin': 403 },
    docs: { 'changelog.md': 'aaa111' },
  };
  const curr = {
    hosts: ['app.example.com', 'api-v2.example.com'],
    transport: { preferred_client: 'curl.exe', global_401_gate: false, spa_catch_all_200: false },
    endpoints: {
      'GET https://app.example.com/api/admin': 200,
      'POST https://app.example.com/api/export': 201,
    },
    docs: { 'changelog.md': 'bbb222', 'roles.md': 'ccc333' },
  };

  const diff = diffSnapshots(prev, curr);
  assert.equal(diff.hasChanges, true);
  assert.equal(diff.highSignalFlips.length, 1);
  assert.equal(diff.highSignalFlips[0].from, 403);
  assert.equal(diff.highSignalFlips[0].to, 200);
  assert.equal(diff.newEndpoints.length, 1);
  assert.deepEqual(diff.newHosts, ['api-v2.example.com']);
  assert.deepEqual(diff.newDocs, ['roles.md']);
  assert.deepEqual(diff.changedDocs, ['changelog.md']);
});

test('runRegressionDiff creates baseline then detects delta on second run', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reg-diff-'));
  try {
    const engDir = path.join(tmp, 'bugbounty-ops', 'esteira', 'engagements', 'demo-reg');
    fs.mkdirSync(path.join(engDir, 'artifacts', 'docs-crawl'), { recursive: true });
    fs.mkdirSync(path.join(engDir, 'state'), { recursive: true });
    fs.writeFileSync(path.join(engDir, 'scope.json'), JSON.stringify({ inScope: ['app.example.com'] }));
    fs.writeFileSync(path.join(engDir, 'artifacts', 'docs-crawl', 'api.md'), '# v1');

    const r1 = runRegressionDiff({ slug: 'demo-reg', root: tmp });
    assert.equal(r1.prevName, null);
    assert.ok(fs.existsSync(r1.reportPath));

    fs.writeFileSync(path.join(engDir, 'artifacts', 'docs-crawl', 'api.md'), '# v2 new endpoint');
    const r2 = runRegressionDiff({ slug: 'demo-reg', root: tmp });
    assert.ok(r2.prevName);
    assert.equal(r2.diff.hasChanges, true);
    assert.deepEqual(r2.diff.changedDocs, ['api.md']);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
