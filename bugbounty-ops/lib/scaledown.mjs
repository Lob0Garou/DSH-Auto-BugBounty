#!/usr/bin/env node
/**
 * bugbounty-ops/lib/scaledown.mjs — sanitized ScaleDown CDM helper & CLI
 * for bug-bounty recon, HAR triage (ARTEX/MITM), context compression, and
 * wave/doc summarization.
 *
 * All outbound payloads pass through secret/session redaction (cookies,
 * Authorization headers, JWTs, sensitive query params) by default.
 *
 * Commands:
 *   node bugbounty-ops/lib/scaledown.mjs ping
 *   node bugbounty-ops/lib/scaledown.mjs classify [--preset http-signal|scope-triage] [--file <path>]
 *   node bugbounty-ops/lib/scaledown.mjs extract  [--preset js-recon|scope-rules|api-surface] [--file <path>]
 *   node bugbounty-ops/lib/scaledown.mjs compress --prompt "<q>" [--rate auto|0.5] [--file <path>]
 *   node bugbounty-ops/lib/scaledown.mjs summarize [--instructions "<instr>"] [--max-tokens 1000] [--file <path>]
 *   node bugbounty-ops/lib/scaledown.mjs triage-har <file.har> [--limit 40] [--concurrency 4] [--min-confidence 0.5]
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const SCALEDOWN_BASE_URL = (process.env.SCALEDOWN_API_URL || 'https://api.scaledown.ai').replace(/\/+$/, '');
export const DEFAULT_TIMEOUT_MS = 15_000;
export const SUMMARIZE_MAX_TOKENS_CAP = 1000;

const SENSITIVE_HEADER_RE = /^(cookie|set-cookie|authorization|proxy-authorization|x-api-key|x-auth-token|x-csrf-token|x-xsrf-token|x-session-id|api-key)$/i;
const SENSITIVE_QUERY_RE = /^(token|access_token|id_token|refresh_token|api_key|apikey|key|secret|password|passwd|pwd|sig|signature|auth|session|session_id|jwt|code)$/i;
const STATIC_ASSET_EXT_RE = /\.(css|png|jpe?g|gif|webp|svg|ico|woff2?|ttf|eot|otf|mp4|webm|mp3|wav|map)(\?|$)/i;
const STATIC_MIME_RE = /^(image\/|font\/|audio\/|video\/|text\/css)/i;

/** Built-in classification presets for /v1/scaledown (classify-1). */
export const CLASSIFY_PRESETS = {
  'http-signal': {
    signal: {
      type: 'choice',
      instructions: 'Classify this sanitized HTTP request/response summary for bug bounty triage.',
      criteria: {
        bola_idor: 'Object/user/tenant ID in path, query, or body returning or mutating resource data.',
        authz_bfla: 'Admin, privileged, role, or sensitive state-changing action.',
        ssrf_redirect: 'URL, callback, webhook, host, or redirect parameter processed by backend.',
        business_logic: 'Pricing, quota, billing, coupon, invite, workflow state, or race-prone transition.',
        info_leak: 'Verbose stack trace, internal host/IP, debug config, or unexpected sensitive fields.',
        waf_or_auth_block: '401/403/429/WAF challenge or generic login redirect without leak.',
        noise: 'Routine static, telemetry, analytics, healthcheck, or low-value UI metadata.',
      },
    },
    priority: {
      type: 'score',
      instructions: 'Rate bug bounty investigation priority from 0 (ignore) to 3 (high P1/P2 lead).',
      criteria: ['ignore', 'low', 'medium', 'high'],
    },
  },
  'scope-triage': {
    surface: {
      type: 'choice',
      instructions: 'Classify this bug bounty program scope entry or change-feed item.',
      criteria: {
        high_value_api: 'API, GraphQL, auth/SSO, payment, admin, or multi-tenant SaaS application.',
        wildcard_web: 'Wildcard domain or broad web surface with likely shadow/staging hosts.',
        mobile_or_desktop: 'Mobile app, thick client, SDK, or binary target.',
        low_value_marketing: 'Static marketing site, blog, docs, or redirect-only domain.',
        out_of_scope_or_noise: 'Explicitly excluded, informational-only, or VDP without bounty.',
      },
    },
    worth_hunting: {
      type: 'noul',
      instructions: 'Does this scope item look worth spending a focused P1/P2 hunting block on?',
    },
  },
};

/** Built-in extraction schemas for /v1/chat/completions (extract-1). */
export const EXTRACT_PRESETS = {
  'js-recon': {
    name: 'js_recon_surface',
    schema: {
      type: 'object',
      properties: {
        api_endpoints: { type: 'array', items: { type: 'string' }, description: 'REST or RPC URL paths, API routes, and backend endpoint templates.' },
        graphql_operations: { type: 'array', items: { type: 'string' }, description: 'GraphQL query, mutation, or subscription names and operation fields.' },
        auth_and_headers: { type: 'array', items: { type: 'string' }, description: 'Custom HTTP header names, auth schemes, role names, or permission flags.' },
        feature_flags: { type: 'array', items: { type: 'string' }, description: 'Feature flag names, beta toggles, or internal/debug switches.' },
        internal_hosts: { type: 'array', items: { type: 'string' }, description: 'Staging, dev, internal, S3 bucket, or third-party service hostnames/URLs.' },
      },
    },
  },
  'scope-rules': {
    name: 'bounty_scope_rules',
    schema: {
      type: 'object',
      properties: {
        in_scope_assets: { type: 'array', items: { type: 'string' }, description: 'Domains, wildcards, apps, or APIs explicitly in scope.' },
        out_of_scope_assets: { type: 'array', items: { type: 'string' }, description: 'Domains, paths, or vulnerability classes explicitly excluded.' },
        special_requirements: { type: 'array', items: { type: 'string' }, description: 'Required custom headers, test account rules, rate limits, or NDA constraints.' },
      },
    },
  },
  'api-surface': {
    name: 'api_surface_entities',
    schema: {
      type: 'object',
      properties: {
        endpoints: { type: 'array', items: { type: 'string' }, description: 'HTTP method and path pairs.' },
        id_parameters: { type: 'array', items: { type: 'string' }, description: 'Object, user, account, org, or tenant identifier parameter names.' },
        url_parameters: { type: 'array', items: { type: 'string' }, description: 'Callback, webhook, redirect, or external URL parameter names.' },
      },
    },
  },
};

/**
 * Resolve SCALEDOWN_API_KEY from environment or ~/.dsh/.env.
 * Never logs or throws the raw key.
 */
export function resolveApiKey(envPath = path.join(os.homedir(), '.dsh', '.env')) {
  const fromEnv = process.env.SCALEDOWN_API_KEY?.trim();
  if (fromEnv && !/^https?:\/\//i.test(fromEnv)) return fromEnv;
  if (!fs.existsSync(envPath)) return null;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const m = line.match(/^\s*SCALEDOWN_API_KEY\s*=\s*(.+?)\s*$/);
    if (!m) continue;
    const raw = m[1].replace(/^['"]|['"]$/g, '').trim();
    if (raw && !/^https?:\/\//i.test(raw)) return raw;
  }
  return null;
}

/**
 * Redact secrets, session cookies, Bearer tokens, and JWTs from arbitrary text
 * before sending it to an external API.
 */
export function sanitizeText(input) {
  if (typeof input !== 'string' || input.length === 0) return '';
  let out = input;
  // Redact Authorization / Cookie / API-key header lines
  out = out.replace(
    /^(\s*(?:cookie|set-cookie|authorization|proxy-authorization|x-api-key|x-auth-token|x-csrf-token|x-xsrf-token)\s*:\s*).+$/gim,
    '$1[REDACTED]',
  );
  // Redact Bearer tokens inline
  out = out.replace(/\b(Bearer\s+)[A-Za-z0-9\-._~+/]+=*/gi, '$1[REDACTED]');
  // Redact JWTs (header.payload.signature)
  out = out.replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, '[REDACTED_JWT]');
  // Redact sensitive query params in URLs
  out = out.replace(
    /([?&](?:token|access_token|id_token|refresh_token|api_key|apikey|key|secret|password|passwd|sig|signature|auth|session|session_id|jwt)=)[^&\s"'<>]+/gi,
    '$1[REDACTED]',
  );
  return out;
}

/** Redact sensitive query params from a URL string. */
export function sanitizeUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    for (const key of [...u.searchParams.keys()]) {
      if (SENSITIVE_QUERY_RE.test(key)) u.searchParams.set(key, '[REDACTED]');
    }
    return u.toString();
  } catch {
    return sanitizeText(String(rawUrl || ''));
  }
}

/**
 * Build a compact, sanitized text summary of one HAR entry for triage.
 * Returns null for static asset noise.
 */
export function summarizeHarEntry(entry, maxBodyChars = 800) {
  const req = entry?.request;
  const res = entry?.response;
  if (!req?.url) return null;
  const mime = String(res?.content?.mimeType || '');
  if (STATIC_ASSET_EXT_RE.test(req.url) || STATIC_MIME_RE.test(mime)) return null;

  const method = String(req.method || 'GET').toUpperCase();
  const safeUrl = sanitizeUrl(req.url);
  const status = res?.status ?? 0;

  const reqHeaderNames = (req.headers || [])
    .map((h) => String(h.name || ''))
    .filter((n) => n && !SENSITIVE_HEADER_RE.test(n))
    .slice(0, 12);
  const hasAuth = (req.headers || []).some((h) => /^(cookie|authorization|x-api-key|x-auth-token)$/i.test(String(h.name || '')));

  const reqBody = sanitizeText(String(req.postData?.text || '')).slice(0, maxBodyChars);
  const resBody = sanitizeText(String(res?.content?.text || '')).slice(0, maxBodyChars);

  const lines = [
    `${method} ${safeUrl} -> HTTP ${status} (${mime || 'unknown'})`,
    `auth_present=${hasAuth} headers=[${reqHeaderNames.join(', ')}]`,
  ];
  if (reqBody) lines.push(`req_body: ${reqBody}`);
  if (resBody) lines.push(`res_body: ${resBody}`);
  return {
    method,
    url: safeUrl,
    status,
    mime,
    summary: lines.join('\n'),
  };
}

/** Internal JSON POST helper with x-api-key and hard timeout. */
async function postJson(endpointPath, body, { apiKey, baseUrl = SCALEDOWN_BASE_URL, timeoutMs = DEFAULT_TIMEOUT_MS, fetchImpl = fetch } = {}) {
  const key = apiKey || resolveApiKey();
  if (!key) {
    throw new Error('SCALEDOWN_API_KEY not found in process.env or ~/.dsh/.env');
  }
  const url = `${baseUrl.replace(/\/+$/, '')}${endpointPath}`;
  const res = await fetchImpl(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': key,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`ScaleDown ${endpointPath} -> HTTP ${res.status}: ${text.slice(0, 300)}`);
  }
  return JSON.parse(text);
}

/** Call POST /v1/scaledown (classify-1). */
export async function classify(text, questions, opts = {}) {
  const safeText = opts.raw ? text : sanitizeText(text);
  return postJson('/v1/scaledown', {
    model: opts.model || 'classify-1',
    state: { text: safeText },
    questions,
  }, opts);
}

/** Call POST /v1/chat/completions with extract-1. */
export async function extract(text, jsonSchemaSpec, opts = {}) {
  const safeText = opts.raw ? text : sanitizeText(text);
  const messages = [];
  if (opts.instructions) messages.push({ role: 'system', content: opts.instructions });
  messages.push({ role: 'user', content: safeText });
  return postJson('/v1/chat/completions', {
    model: opts.model || 'extract-1',
    messages,
    response_format: {
      type: 'json_schema',
      json_schema: jsonSchemaSpec,
    },
  }, opts);
}

/** Call POST /compress/raw/. */
export async function compress(contextText, prompt, opts = {}) {
  const safeContext = opts.raw ? contextText : sanitizeText(contextText);
  const rate = opts.rate ?? 'auto';
  return postJson('/compress/raw/', {
    context: safeContext,
    prompt,
    scaledown: { rate },
  }, opts);
}

/** Call POST /v1/chat/completions with summarize-1 (capped at 1000 tokens). */
export async function summarize(text, opts = {}) {
  const safeText = opts.raw ? text : sanitizeText(text);
  const messages = [];
  if (opts.instructions) messages.push({ role: 'system', content: opts.instructions });
  messages.push({ role: 'user', content: safeText });
  const maxTokens = Math.min(SUMMARIZE_MAX_TOKENS_CAP, Math.max(32, Number(opts.maxTokens) || SUMMARIZE_MAX_TOKENS_CAP));
  return postJson('/v1/chat/completions', {
    model: opts.model || 'summarize-1',
    messages,
    max_tokens: maxTokens,
  }, opts);
}

/**
 * Triage an ARTEX/browser HAR file using classify-1 with bounded concurrency.
 * Returns entries sorted by priority score descending.
 */
export async function triageHar(harObject, opts = {}) {
  const entries = Array.isArray(harObject?.log?.entries) ? harObject.log.entries : [];
  const limit = Number(opts.limit) || 40;
  const concurrency = Math.max(1, Math.min(8, Number(opts.concurrency) || 4));
  const minConfidence = Number(opts.minConfidence ?? 0);

  const candidates = [];
  const seen = new Set();
  for (const entry of entries) {
    const item = summarizeHarEntry(entry, opts.maxBodyChars || 800);
    if (!item) continue;
    // Deduplicate identical method + host + pathname + status
    let dedupeKey = `${item.method} ${item.url} ${item.status}`;
    try {
      const u = new URL(item.url);
      dedupeKey = `${item.method} ${u.origin}${u.pathname} ${item.status}`;
    } catch { /* keep raw */ }
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    candidates.push(item);
    if (candidates.length >= limit) break;
  }

  const results = [];
  let cursor = 0;
  async function worker() {
    while (cursor < candidates.length) {
      const idx = cursor++;
      const item = candidates[idx];
      try {
        const res = await classify(item.summary, CLASSIFY_PRESETS['http-signal'], { ...opts, raw: true });
        const sig = res?.answers?.signal;
        const prio = res?.answers?.priority;
        if (typeof sig?.confidence === 'number' && sig.confidence < minConfidence) continue;
        results.push({
          method: item.method,
          url: item.url,
          status: item.status,
          signal: sig?.choice || 'unknown',
          confidence: sig?.confidence ?? 0,
          priorityScore: prio?.score ?? 0,
          usage: res?.usage,
        });
      } catch (err) {
        results.push({
          method: item.method,
          url: item.url,
          status: item.status,
          signal: 'error',
          confidence: 0,
          priorityScore: -1,
          error: err.message,
        });
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, candidates.length) }, () => worker()));
  results.sort((a, b) => b.priorityScore - a.priorityScore || b.confidence - a.confidence);
  return {
    totalEntries: entries.length,
    triaged: candidates.length,
    results,
  };
}

function readInput(filePath) {
  if (filePath) return fs.readFileSync(filePath, 'utf8');
  return fs.readFileSync(0, 'utf8');
}

function parseArgs(argv) {
  const pos = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('--')) {
        flags[key] = next;
        i++;
      } else {
        flags[key] = true;
      }
    } else {
      pos.push(a);
    }
  }
  return { cmd: pos[0] || 'help', pos: pos.slice(1), flags };
}

async function main() {
  const { cmd, pos, flags } = parseArgs(process.argv.slice(2));
  if (cmd === 'help' || flags.help) {
    console.log([
      'Usage: node bugbounty-ops/lib/scaledown.mjs <command> [options]',
      '  ping                                                Test SCALEDOWN_API_KEY against /v1/scaledown',
      '  classify [--preset http-signal|scope-triage] [--file <f>]',
      '  extract  [--preset js-recon|scope-rules|api-surface] [--file <f>]',
      '  compress --prompt "<q>" [--rate auto|0.5] [--file <f>]',
      '  summarize [--instructions "<instr>"] [--max-tokens 1000] [--file <f>]',
      '  triage-har <file.har> [--limit 40] [--concurrency 4] [--min-confidence 0.5]',
    ].join('\n'));
    return;
  }

  if (cmd === 'ping') {
    const t0 = Date.now();
    const res = await classify('GET /api/v1/users/42 -> HTTP 200 {"email":"a@b.com"}', CLASSIFY_PRESETS['http-signal']);
    console.log(JSON.stringify({ ok: true, latencyMs: Date.now() - t0, model: res.model, answers: res.answers, usage: res.usage }, null, 2));
    return;
  }

  if (cmd === 'classify') {
    const text = readInput(flags.file || pos[0]);
    const presetName = flags.preset || 'http-signal';
    const questions = flags.questions ? JSON.parse(flags.questions) : CLASSIFY_PRESETS[presetName];
    if (!questions) throw new Error(`Unknown preset: ${presetName}`);
    const res = await classify(text, questions);
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  if (cmd === 'extract') {
    const text = readInput(flags.file || pos[0]);
    const presetName = flags.preset || 'js-recon';
    const schema = flags.schema ? JSON.parse(flags.schema) : EXTRACT_PRESETS[presetName];
    if (!schema) throw new Error(`Unknown preset: ${presetName}`);
    const res = await extract(text, schema, { instructions: flags.instructions });
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  if (cmd === 'compress') {
    if (!flags.prompt) throw new Error('--prompt is required for compress');
    const text = readInput(flags.file || pos[0]);
    const rate = flags.rate && flags.rate !== 'auto' ? Number(flags.rate) : 'auto';
    const res = await compress(text, flags.prompt, { rate });
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  if (cmd === 'summarize') {
    const text = readInput(flags.file || pos[0]);
    const res = await summarize(text, { instructions: flags.instructions, maxTokens: flags['max-tokens'] });
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  if (cmd === 'triage-har') {
    const harPath = flags.file || pos[0];
    if (!harPath) throw new Error('HAR file path is required');
    const har = JSON.parse(fs.readFileSync(harPath, 'utf8'));
    const out = await triageHar(har, {
      limit: flags.limit,
      concurrency: flags.concurrency,
      minConfidence: flags['min-confidence'],
    });
    console.log(JSON.stringify(out, null, 2));
    return;
  }

  throw new Error(`Unknown command: ${cmd}`);
}

const isEntrypoint = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isEntrypoint) {
  main().catch((err) => {
    console.error(`[scaledown] ${err.message}`);
    process.exit(1);
  });
}
