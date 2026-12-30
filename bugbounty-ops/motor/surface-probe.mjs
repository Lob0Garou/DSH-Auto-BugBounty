#!/usr/bin/env node
// surface-probe.mjs — Fase F1.5: sonda tecnica de transporte, baseline e sessao viva.
//
// Resolve cedo as cinco armadilhas recorrentes medidas em campanhas reais:
//   1. TLS fingerprint de fetch bloqueado por Cloudflare onde curl.exe passa
//   2. 401 global de middleware antes do roteamento
//   3. SPA catch-all 200 HTML mascarando rotas inexistentes
//   4. Controlador que devolve envelope generico em GET mas executa em POST
//   5. Validacao real de sessao (Conta A / Conta B) vs anonimo, sem gravar segredos em disco
//
// Uso:
//   node bugbounty-ops/motor/surface-probe.mjs --target <slug> --url <https://host> \
//     [--cookie-a <hdr>] [--cookie-b <hdr>] [--auth-check-path </me>] [--dry-run] [--root <dir>]

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolveEngagementPath } from '../lib/engagement-paths.mjs';
import { inspectScope } from '../esteira/lib/engagement.mjs';
import { scopeFor } from '../esteira/lib/preflight.mjs';
import { scopePolicy } from '../esteira/lib/scope-policy.mjs';

const DEFAULT_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

function isCloudflareChallenge(res) {
  if (!res) return false;
  const headersStr = JSON.stringify(res.headers || {});
  return [403, 503].includes(Number(res.status))
    && (/cf-mitigated/i.test(headersStr) || /Just a moment|Attention Required|cf-challenge/i.test(String(res.body || '')));
}

function parseCurlResponse(raw) {
  const normalized = String(raw || '').replace(/\r\n/g, '\n');
  const sections = normalized.split('\n\n');
  let headerIdx = -1;
  for (let i = 0; i < sections.length; i++) {
    if (/^HTTP\/\d(?:\.\d)?\s+\d{3}/i.test(sections[i].trimStart())) headerIdx = i;
  }
  if (headerIdx < 0) return { client: 'curl.exe', status: 0, headers: {}, body: normalized, bytes: Buffer.byteLength(normalized, 'utf8'), contentType: '' };
  const headerLines = sections[headerIdx].split('\n');
  const statusMatch = /^HTTP\/\d(?:\.\d)?\s+(\d{3})/i.exec(headerLines[0] || '');
  const status = statusMatch ? Number(statusMatch[1]) : 0;
  const headers = {};
  for (const line of headerLines.slice(1)) {
    const idx = line.indexOf(':');
    if (idx > 0) headers[line.slice(0, idx).trim().toLowerCase()] = line.slice(idx + 1).trim();
  }
  const body = sections.slice(headerIdx + 1).join('\n\n');
  return {
    client: 'curl.exe',
    status,
    headers,
    body,
    bytes: Buffer.byteLength(body, 'utf8'),
    contentType: headers['content-type'] || '',
  };
}

function createDefaultTransport() {
  return {
    async fetchRequest(reqUrl, { method = 'GET', headers = {} } = {}) {
      const res = await fetch(reqUrl, {
        method,
        headers,
        redirect: 'manual',
        signal: AbortSignal.timeout(15000),
      });
      const body = await res.text();
      const hdrs = Object.fromEntries(res.headers.entries());
      return {
        client: 'fetch',
        status: res.status,
        headers: hdrs,
        body,
        bytes: Buffer.byteLength(body, 'utf8'),
        contentType: hdrs['content-type'] || '',
      };
    },
    async curlRequest(reqUrl, { method = 'GET', headers = {} } = {}) {
      const bin = process.platform === 'win32' ? 'curl.exe' : 'curl';
      const args = ['-sS', '-i', '-X', method, '--max-time', '15'];
      for (const [k, v] of Object.entries(headers || {})) args.push('-H', `${k}: ${v}`);
      args.push(reqUrl);
      const r = spawnSync(bin, args, { encoding: 'utf8' });
      if (r.error || r.status !== 0) {
        return { error: r.error?.message || r.stderr || `curl exit ${r.status}`, client: 'curl.exe', status: 0, headers: {}, body: '', bytes: 0, contentType: '' };
      }
      return parseCurlResponse(r.stdout);
    },
  };
}

export async function probeSurface({
  slug,
  url,
  root = process.cwd(),
  cookieA = null,
  cookieB = null,
  authCheckPath = null,
  dryRun = false,
  transport = null,
} = {}) {
  if (!slug || !url) {
    const err = new Error('usage: surface-probe.mjs --target <slug> --url <https://host>');
    err.exitCode = 4;
    throw err;
  }

  let parsedUrl;
  try { parsedUrl = new URL(url); } catch {
    const err = new Error(`invalid target url: ${url}`);
    err.exitCode = 4;
    throw err;
  }

  const estDir = path.join(root, 'bugbounty-ops', 'esteira');
  const scope = scopeFor(estDir, slug);
  const scopeCheck = inspectScope(scope);
  if (!scope || !scopeCheck.ok) {
    const err = new Error(scope ? `escopo invalido para ${slug}: ${scopeCheck.problems.join('; ')}` : `sem escopo anexado para ${slug}`);
    err.exitCode = 2;
    throw err;
  }

  const allows = scopePolicy(scope);
  if (!allows(parsedUrl.href)) {
    const err = new Error(`URL fora do escopo capturado: ${parsedUrl.href}`);
    err.exitCode = 4;
    throw err;
  }

  const authUrl = authCheckPath ? new URL(authCheckPath, parsedUrl.origin).href : null;
  if (authUrl && !allows(authUrl)) {
    const err = new Error(`auth-check-path fora do escopo capturado: ${authUrl}`);
    err.exitCode = 4;
    throw err;
  }

  const outPath = resolveEngagementPath(slug, 'state/transport.json', { root, estDir });
  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  if (dryRun) {
    const result = {
      schema: 'transport/v1',
      target: slug,
      url: parsedUrl.href,
      origin: parsedUrl.origin,
      dry_run: true,
      preferred_client: null,
      cloudflare_tls_block: null,
      nonexistent_baseline: null,
      sessions: null,
      probedAt: new Date().toISOString(),
    };
    fs.writeFileSync(outPath, JSON.stringify(result, null, 2) + '\n', 'utf8');
    return { ok: true, outPath, result };
  }

  const client = transport || createDefaultTransport();
  const baseHeaders = { 'user-agent': DEFAULT_UA, accept: 'application/json, text/html;q=0.9' };
  const homeFetch = await client.fetchRequest(parsedUrl.href, { method: 'GET', headers: baseHeaders });
  const cfBlocked = isCloudflareChallenge(homeFetch);

  let preferredClient = 'fetch';
  let homeObserved = homeFetch;
  if (cfBlocked && typeof client.curlRequest === 'function') {
    const homeCurl = await client.curlRequest(parsedUrl.href, { method: 'GET', headers: baseHeaders });
    if (!homeCurl.error && !isCloudflareChallenge(homeCurl) && homeCurl.status > 0) {
      preferredClient = 'curl.exe';
      homeObserved = homeCurl;
    }
  }

  const execReq = preferredClient === 'curl.exe' && typeof client.curlRequest === 'function'
    ? client.curlRequest
    : client.fetchRequest;

  const ncSegment = `__nc_${crypto.randomBytes(4).toString('hex')}`;
  const originNc = new URL(`/${ncSegment}`, parsedUrl.origin).href;
  const scopedBase = parsedUrl.href.endsWith('/') ? parsedUrl.href : `${parsedUrl.href}/`;
  const prefixNc = new URL(ncSegment, scopedBase).href;
  const ncUrl = allows(originNc) ? originNc : (allows(prefixNc) ? prefixNc : null);

  let nonexistentBaseline = null;
  if (ncUrl) {
    const ncGet = await execReq(ncUrl, { method: 'GET', headers: baseHeaders });
    const ncPost = await execReq(ncUrl, { method: 'POST', headers: { ...baseHeaders, 'content-type': 'application/x-www-form-urlencoded' } });
    nonexistentBaseline = {
      url: ncUrl,
      get: { status: ncGet.status, bytes: ncGet.bytes ?? 0, content_type: ncGet.contentType || '' },
      post: { status: ncPost.status, bytes: ncPost.bytes ?? 0, content_type: ncPost.contentType || '' },
      global_401_gate: ncGet.status === 401,
      spa_catch_all_200: ncGet.status === 200 && /text\/html/i.test(ncGet.contentType || ''),
      method_diverges: ncGet.status !== ncPost.status || Math.abs((ncGet.bytes ?? 0) - (ncPost.bytes ?? 0)) > 64,
    };
  }

  let sessions = null;
  if (authUrl) {
    const anonRes = await execReq(authUrl, { method: 'GET', headers: baseHeaders });
    const checkSession = async (cookie) => {
      if (!cookie) return null;
      const res = await execReq(authUrl, { method: 'GET', headers: { ...baseHeaders, cookie } });
      return {
        status: res.status,
        bytes: res.bytes ?? 0,
        alive: res.status === 200 && String(res.body || '') !== String(anonRes.body || ''),
      };
    };
    const resA = await checkSession(cookieA);
    const resB = await checkSession(cookieB);
    sessions = {
      auth_check_url: authUrl,
      anon: { status: anonRes.status, bytes: anonRes.bytes ?? 0 },
      account_a: resA,
      account_b: resB,
      account_a_alive: resA ? resA.alive : null,
      account_b_alive: resB ? resB.alive : null,
    };
  }

  const result = {
    schema: 'transport/v1',
    target: slug,
    url: parsedUrl.href,
    origin: parsedUrl.origin,
    dry_run: false,
    preferred_client: preferredClient,
    cloudflare_tls_block: cfBlocked,
    home: {
      status: homeObserved.status,
      bytes: homeObserved.bytes ?? 0,
      content_type: homeObserved.contentType || '',
    },
    nonexistent_baseline: nonexistentBaseline,
    sessions,
    probedAt: new Date().toISOString(),
  };

  fs.writeFileSync(outPath, JSON.stringify(result, null, 2) + '\n', 'utf8');
  return { ok: true, outPath, result };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const opt = (k, d = null) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
  const has = (k) => argv.includes(k);
  try {
    const out = await probeSurface({
      slug: opt('--target'),
      url: opt('--url'),
      root: path.resolve(opt('--root', process.cwd())),
      cookieA: opt('--cookie-a'),
      cookieB: opt('--cookie-b'),
      authCheckPath: opt('--auth-check-path'),
      dryRun: has('--dry-run'),
    });
    console.log(JSON.stringify(out.result, null, 2));
    console.error(`[surface-probe] gravado em ${out.outPath}`);
  } catch (err) {
    console.error(`[surface-probe] ${err.message}`);
    process.exit(err.exitCode || 1);
  }
}
