import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  parseFeedXml,
  evaluateArticle,
  deduplicateMethods,
  runFresh45Harvest,
} from './harvest-fresh-45d.mjs';

const NOW = Date.parse('2026-12-04T12:00:00Z');

test('parseFeedXml extracts RSS 2.0 and Atom entries cleanly', () => {
  const rss = `<?xml version="1.0"?><rss><channel><item>
    <title><![CDATA[Bypassing OAuth redirect_uri via Path Normalization]]></title>
    <link>https://medium.com/infosec-writeups/oauth-bypass-123?source=rss</link>
    <pubDate>Tue, 25 Nov 2026 10:00:00 GMT</pubDate>
    <category><![CDATA[oauth]]></category>
    <content:encoded><![CDATA[<p>GET /oauth/authorize?redirect_uri=https://app.test/../evil returned 302 Location: https://evil.test?code=abc</p>]]></content:encoded>
  </item></channel></rss>`;

  const items = parseFeedXml(rss, { slug: 'medium-oauth', medium: true, weight: 1.2 });
  assert.equal(items.length, 1);
  assert.equal(items[0].url, 'https://medium.com/infosec-writeups/oauth-bypass-123');
  assert.match(items[0].body, /GET \/oauth\/authorize/);
});

test('evaluateArticle rejects slop, stale articles (>45d), and truncated Medium paywalls, while keeping deep technical write-ups', () => {
  const deepBody = `${'GET /api/v2/invoices/42 HTTP/2\nAuthorization: Bearer eyJ...\n403 Forbidden on v2, switched to POST /api/v1/invoices/42 with X-Org-Id: victim -> 200 OK cross-tenant IDOR and privilege escalation chain. '.repeat(12)}`;

  const good = evaluateArticle({
    feed: 'medium-idor',
    medium: true,
    weight: 1.2,
    title: 'Cross-Tenant BOLA via /v1 Fallback and X-Org-Id Header Swap',
    url: 'https://medium.com/test/bola-v1',
    pubDate: '2026-11-20T00:00:00Z',
    categories: ['idor'],
    body: deepBody,
  }, { now: NOW, days: 45 });
  assert.equal(good.keep, true);
  assert.ok(good.method.classes.includes('idor'));
  assert.ok(good.method.tech_score >= 4);

  const slop = evaluateArticle({
    feed: 'medium-bug-bounty',
    medium: true,
    title: 'How I Found My First Bug Bounty: Missing Security Headers',
    url: 'https://medium.com/test/slop',
    pubDate: '2026-11-28T00:00:00Z',
    body: deepBody,
  }, { now: NOW, days: 45 });
  assert.equal(slop.keep, false);
  assert.equal(slop.reason, 'slop-or-low-sev-title');

  const stale = evaluateArticle({
    feed: 'medium-idor',
    medium: true,
    title: 'Old IDOR Writeup',
    url: 'https://medium.com/test/old',
    pubDate: '2026-08-01T00:00:00Z',
    body: deepBody,
  }, { now: NOW, days: 45 });
  assert.equal(stale.keep, false);
  assert.match(stale.reason, /^outside-window/);

  const paywalled = evaluateArticle({
    feed: 'medium-idor',
    medium: true,
    title: 'Account Takeover via OAuth State Fixation',
    url: 'https://medium.com/test/paywall',
    pubDate: '2026-11-28T00:00:00Z',
    body: 'Short intro about OAuth. Continue reading on Medium... Become a member to read.',
  }, { now: NOW, days: 45 });
  assert.equal(paywalled.keep, false);
});

test('deduplicateMethods removes URL duplicates and near-duplicate titles against core catalog', () => {
  const core = [{ title: 'Body-vs-Token Identity Mismatch (BOLA/IDOR)', gate_bypassed: 'trusts user_id in JSON body' }];
  const cands = [
    { method: { source_url: 'https://a.test/1', title: 'Body-vs-Token Identity Mismatch BOLA IDOR', gate_bypassed: 'trusts user_id in JSON body' } },
    { method: { source_url: 'https://a.test/2', title: 'HTTP/2 Request Smuggling via Trailer Headers', gate_bypassed: 'proxy forwards malformed h2 trailer' } },
    { method: { source_url: 'https://a.test/2', title: 'Duplicate URL Entry', gate_bypassed: 'anything' } },
  ];
  const unique = deduplicateMethods(cands, core);
  assert.equal(unique.length, 1);
  assert.equal(unique[0].method.source_url, 'https://a.test/2');
});

test('runFresh45Harvest writes curated fresh-45d.jsonl and corpus digests from mocked feed', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fresh45-'));
  try {
    const outJsonl = path.join(tmp, 'fresh-45d.jsonl');
    const outCorpusDir = path.join(tmp, 'corpus');
    const xml = `<?xml version="1.0"?><rss><channel><item>
      <title>GraphQL Batching Bypassing Single-Use Coupon Entitlement</title>
      <link>https://blog.example.test/graphql-race-coupon</link>
      <pubDate>Thu, 26 Nov 2026 12:00:00 GMT</pubDate>
      <content:encoded><![CDATA[${'POST /graphql HTTP/2 Authorization: Bearer token race condition coupon double-spend billing bypass with single-packet parallel mutations returning 200 OK. '.repeat(8)}]]></content:encoded>
    </item></channel></rss>`;

    const res = await runFresh45Harvest({
      feeds: [{ slug: 'test-blog', url: 'https://blog.example.test/rss', medium: false, weight: 1.4 }],
      days: 45,
      outJsonl,
      coreJsonl: null,
      outCorpusDir,
      fetcher: () => xml,
      now: NOW,
    });
    assert.equal(res.stats.acceptedFinal, 1);
    assert.ok(fs.existsSync(outJsonl));
    const lines = fs.readFileSync(outJsonl, 'utf8').trim().split('\n');
    assert.equal(lines.length, 1);
    const parsed = JSON.parse(lines[0]);
    assert.ok(parsed.classes.includes('graphql'));
    assert.ok(parsed.classes.includes('race-condition'));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
