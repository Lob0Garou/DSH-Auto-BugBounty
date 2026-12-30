#!/usr/bin/env node
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseDisclosedMarkdown, loadCbhDisclosedMethods } from './cbh-disclosed-loader.mjs';
import { queryMethods } from './query.mjs';

test('parseDisclosedMarkdown extracts structured pattern fields and H1 ref', () => {
  const sample = `# hunt-oauth — Pattern Library

## Cited Public Examples

### Redirect URI path-traversal token leak
- **Source:** OAuth redirect leak (<https://hackerone.com/reports/123456>, $5,000).
- **Pattern shape:** Prefix-only redirect_uri validation allows /../ traversal to an open redirect.
- **Key trick:** Test dot-segments, @userinfo, and backslash normalization in redirect_uri.
- **Why it matters:** Leaks authorization codes or access tokens cross-origin.
`;
  const rows = parseDisclosedMarkdown(sample, 'hunt-oauth.md');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].id, 'cbh:oauth:01');
  assert.ok(rows[0].classes.includes('oauth'));
  assert.equal(rows[0].ref, 'https://hackerone.com/reports/123456');
  assert.match(rows[0].discriminator, /dot-segments/i);
});

test('loadCbhDisclosedMethods returns empty array gracefully when directory is missing', () => {
  const rows = loadCbhDisclosedMethods({ disclosedDir: 'Z:\\definitely-does-not-exist-cbh-dir' });
  assert.deepEqual(rows, []);
});

test('queryMethods splits hyphenated barrier slugs into sub-tokens so real methods match', () => {
  const res = queryMethods({
    barrier: 'example-api-key-secret-portal-turnstile-grid-token-rejected',
    limit: 5,
  });
  assert.ok(res.methods.length > 0);
});
