import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeText,
  sanitizeUrl,
  summarizeHarEntry,
  classify,
  summarize,
  triageHar,
  CLASSIFY_PRESETS,
} from './scaledown.mjs';

test('sanitizeText redacts cookies, authorization headers, Bearer tokens, JWTs, and sensitive query params', () => {
  const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTYifQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
  const raw = [
    'GET https://target.example/api?id=42&access_token=secret123&page=1',
    'Authorization: Bearer super_secret_token_999',
    'Cookie: session=abc123; sid=xyz',
    `X-Custom: ${jwt}`,
  ].join('\n');

  const clean = sanitizeText(raw);
  assert.doesNotMatch(clean, /super_secret_token_999/);
  assert.doesNotMatch(clean, /abc123/);
  assert.doesNotMatch(clean, /secret123/);
  assert.doesNotMatch(clean, /SflKxwRJSMe/);
  assert.match(clean, /id=42/);
  assert.match(clean, /page=1/);
  assert.match(clean, /\[REDACTED\]/);
  assert.match(clean, /\[REDACTED_JWT\]/);
});

test('sanitizeUrl redacts sensitive params while preserving path and non-sensitive params', () => {
  const out = sanitizeUrl('https://api.example.com/v1/orders/99?org=acme&api_key=leak123&token=tok999');
  assert.match(out, /org=acme/);
  assert.doesNotMatch(out, /leak123/);
  assert.doesNotMatch(out, /tok999/);
});

test('summarizeHarEntry filters static assets and redacts auth headers/bodies', () => {
  const staticEntry = {
    request: { method: 'GET', url: 'https://cdn.example.com/app.css' },
    response: { status: 200, content: { mimeType: 'text/css', text: 'body{}' } },
  };
  assert.equal(summarizeHarEntry(staticEntry), null);

  const apiEntry = {
    request: {
      method: 'POST',
      url: 'https://api.example.com/v1/users/42?token=secret',
      headers: [
        { name: 'Authorization', value: 'Bearer topsecret' },
        { name: 'Content-Type', value: 'application/json' },
      ],
      postData: { text: '{"role":"admin","jwt":"eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTYifQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c"}' },
    },
    response: {
      status: 200,
      content: { mimeType: 'application/json', text: '{"ok":true,"user_id":42}' },
    },
  };
  const summary = summarizeHarEntry(apiEntry);
  assert.ok(summary);
  assert.doesNotMatch(summary.summary, /topsecret/);
  assert.doesNotMatch(summary.summary, /secret/);
  assert.doesNotMatch(summary.summary, /SflKxwRJSMe/);
  assert.match(summary.summary, /auth_present=true/);
  assert.match(summary.summary, /POST https:\/\/api\.example\.com\/v1\/users\/42/);
});

test('classify sends x-api-key to /v1/scaledown with classify-1 and sanitized state', async () => {
  let captured;
  const mockFetch = async (url, init) => {
    captured = { url, headers: init.headers, body: JSON.parse(init.body) };
    return {
      ok: true,
      text: async () => JSON.stringify({
        model: 'classify-1',
        answers: { signal: { type: 'choice', choice: 'bola_idor', confidence: 0.91 } },
      }),
    };
  };

  const res = await classify('Cookie: sid=leak\nGET /api/users/42', CLASSIFY_PRESETS['http-signal'], {
    apiKey: 'sd_test_key',
    fetchImpl: mockFetch,
  });

  assert.equal(captured.url, 'https://api.scaledown.ai/v1/scaledown');
  assert.equal(captured.headers['x-api-key'], 'sd_test_key');
  assert.equal(captured.body.model, 'classify-1');
  assert.doesNotMatch(captured.body.state.text, /sid=leak/);
  assert.equal(res.answers.signal.choice, 'bola_idor');
});

test('summarize caps max_tokens at 1000', async () => {
  let capturedBody;
  const mockFetch = async (_url, init) => {
    capturedBody = JSON.parse(init.body);
    return { ok: true, text: async () => JSON.stringify({ choices: [{ message: { content: 'short' } }] }) };
  };
  await summarize('long text', { apiKey: 'sd_test_key', maxTokens: 8192, fetchImpl: mockFetch });
  assert.equal(capturedBody.model, 'summarize-1');
  assert.equal(capturedBody.max_tokens, 1000);
});

test('triageHar deduplicates, filters static noise, and sorts by priorityScore desc', async () => {
  const har = {
    log: {
      entries: [
        { request: { method: 'GET', url: 'https://t.example/logo.png' }, response: { status: 200, content: { mimeType: 'image/png' } } },
        { request: { method: 'GET', url: 'https://t.example/health' }, response: { status: 200, content: { mimeType: 'application/json', text: '{"ok":1}' } } },
        { request: { method: 'PUT', url: 'https://t.example/api/admin/users/7' }, response: { status: 200, content: { mimeType: 'application/json', text: '{"role":"admin"}' } } },
        { request: { method: 'PUT', url: 'https://t.example/api/admin/users/7?x=1' }, response: { status: 200, content: { mimeType: 'application/json', text: '{"role":"admin"}' } } },
      ],
    },
  };

  const mockFetch = async (_url, init) => {
    const body = JSON.parse(init.body);
    const isAdmin = body.state.text.includes('/api/admin/users/7');
    return {
      ok: true,
      text: async () => JSON.stringify({
        model: 'classify-1',
        answers: {
          signal: { type: 'choice', choice: isAdmin ? 'authz_bfla' : 'noise', confidence: 0.9 },
          priority: { type: 'score', score: isAdmin ? 2.8 : 0.1, confidence: 0.9 },
        },
      }),
    };
  };

  const out = await triageHar(har, { apiKey: 'sd_test_key', fetchImpl: mockFetch });
  assert.equal(out.totalEntries, 4);
  assert.equal(out.triaged, 2); // logo.png filtered, duplicate PUT deduplicated
  assert.equal(out.results[0].signal, 'authz_bfla');
  assert.equal(out.results[1].signal, 'noise');
});
