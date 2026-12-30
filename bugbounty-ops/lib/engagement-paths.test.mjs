#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { bindWorkspaceLink, resolveEngagementDir } from './engagement-paths.mjs';

test('bindWorkspaceLink resolves umbrella hunt-* workspace slug to canonical target engagement dir without breaking legacy lookup', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ep-link-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const estEng = path.join(root, 'bugbounty-ops', 'esteira', 'engagements');
  const huntDir = path.join(estEng, 'hunt-20261205-demo');
  const targetDir = path.join(estEng, 'acme-public');
  fs.mkdirSync(huntDir, { recursive: true });
  fs.mkdirSync(targetDir, { recursive: true });

  bindWorkspaceLink(huntDir, 'acme-public');

  const resolvedFromHunt = resolveEngagementDir('hunt-20261205-demo', { root, allowEnv: false });
  assert.equal(resolvedFromHunt, path.resolve(targetDir));

  const resolvedDirect = resolveEngagementDir('acme-public', { root, allowEnv: false });
  assert.equal(resolvedDirect, path.resolve(targetDir));
});
