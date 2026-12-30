import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { queryMethods } from './query.mjs';
import { inspectMethodsConsulted } from '../../esteira/lib/preflight.mjs';

test('queryMethods ranks matching classes, features, and barriers first', () => {
  const res = queryMethods({
    features: ['multi-tenant', 'workspace'],
    classes: ['idor'],
    barrier: 'uuid',
    limit: 5,
  });
  assert.ok(res.totalCatalog >= 20);
  assert.equal(res.returned, 5);
  assert.equal(res.methods[0].id, 'm-02');
});

test('CLI --target persists state/methods_consulted.json compatible with preflight', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'methods-query-'));
  try {
    const engDir = path.join(tmp, 'bugbounty-ops', 'esteira', 'engagements', 'demo-target');
    fs.mkdirSync(path.join(engDir, 'state'), { recursive: true });
    execFileSync(
      process.execPath,
      [
        path.resolve('bugbounty-ops/motor/methods/query.mjs'),
        '--features', 'oauth-github,spa',
        '--classes', 'oauth',
        '--target', 'demo-target',
        '--root', tmp,
        '--json',
      ],
      { encoding: 'utf8' }
    );
    const inspected = inspectMethodsConsulted(path.join(engDir, 'state'));
    assert.equal(inspected.exists, true);
    assert.ok(inspected.count > 0);
    assert.ok(inspected.consultedAt);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
