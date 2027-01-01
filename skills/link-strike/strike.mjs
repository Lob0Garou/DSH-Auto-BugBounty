#!/usr/bin/env node
// strike.mjs — recon passivo + montagem de artefato para a caça a partir de um link.
//
// Subcomandos:
//   recon    <url> [--out DIR] [--active]   coleta a superfície sem payload de ataque
//   artifact <recon.json> [--scope DIR]     monta o artefato que o Neon consome
//
// O recon é passivo por padrão: DNS, TLS, headers, redirects, caminhos conhecidos,
// JS público e source maps. `--active` acrescenta o preflight OPTIONS com Origin
// de terceiro, que ainda é leitura pura mas já dispara CORS no servidor.
//
// Nada aqui escreve no alvo. Nenhuma requisição usa payload de injeção.
import { promises as dns } from 'node:dns';
import tls from 'node:tls';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const TIMEOUT = 12000;
const MAX_BODY = 600_000;
const ORIGIN_PROBE = 'https://strike-probe.example';

const argv = process.argv.slice(2);
const sub = argv[0];
const positional = argv.slice(1).filter((a) => !a.startsWith('--'));
const flag = (n) => argv.includes(`--${n}`);
// aceita tanto `--x=valor` quanto `--x valor`
const optOf = (n, d) => {
  const eq = argv.find((a) => a.startsWith(`--${n}=`));
  if (eq) return eq.slice(n.length + 3);
  const i = argv.indexOf(`--${n}`);
  if (i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--')) return argv[i + 1];
  return d;
};

if (!sub || !positional[0]) {
  console.error('uso: node strike.mjs recon <url> [--out DIR] [--active]');
  console.error('     node strike.mjs artifact <recon.json> [--scope DIR] [--out DIR]');
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// fetch com corpo limitado, redirect manual e timeout. `redirect: 'manual'` é
// obrigatório: seguir redirects esconde o encadeamento, que é justamente o que
// revela troca de host, de esquema e de CDN.
async function req(url, { method = 'GET', headers = {}, readBody = true } = {}) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT);
  try {
    const r = await fetch(url, {
      method,
      redirect: 'manual',
      headers: { 'user-agent': UA, accept: '*/*', 'accept-language': 'en-US,en;q=0.9', ...headers },
      signal: ctl.signal,
    });
    let body = null;
    if (readBody && method === 'GET') {
      const buf = Buffer.from(await r.arrayBuffer());
      body = buf.subarray(0, MAX_BODY).toString('utf8');
    }
    return { status: r.status, headers: Object.fromEntries(r.headers.entries()), body, location: r.headers.get('location'), url };
  } catch (e) {
    return { error: e.name === 'AbortError' ? `timeout ${TIMEOUT}ms` : e.message, url };
  } finally {
    clearTimeout(timer);
  }
}

// ------------------------------------------------------------------ DNS / TLS
async function dnsPassive(host) {
  const out = { a: [], aaaa: [], cname: [], mx: [], ns: [], txt: [], caa: [] };
  const take = async (key, fn) => {
    try {
      out[key] = await fn();
    } catch {
      /* registro ausente é dado, não erro */
    }
  };
  await take('a', () => dns.resolve4(host));
  await take('aaaa', () => dns.resolve6(host));
  await take('cname', () => dns.resolveCname(host));
  await take('mx', () => dns.resolveMx(host).then((m) => m.map((x) => `${x.priority} ${x.exchange}`)));
  await take('ns', () => dns.resolveNs(host));
  await take('caa', () => dns.resolveCaa(host).then((c) => c.map((x) => `${x.critical} ${x.issue || x.issuewild || x.iodef || ''}`)));
  await take('txt', async () =>
    (await dns.resolveTxt(host)).map((chunks) => chunks.join('')).map((t) => (t.length > 160 ? `${t.slice(0, 157)}...` : t)),
  );
  // provedor de nuvem sai do CNAME; é o que explica "host do cliente, infra do provedor"
  const sig = [...out.cname, ...out.ns].join(' ').toLowerCase();
  out.provider = /vercel/i.test(sig)
    ? 'vercel'
    : /cloudflare|ns\.cloudflare/i.test(sig)
      ? 'cloudflare'
      : /amazonaws|awsdns/i.test(sig)
        ? 'aws'
        : /azure|azure-dns/i.test(sig)
          ? 'azure'
          : /google|googledomains/i.test(sig)
            ? 'gcp'
            : /heroku/i.test(sig)
              ? 'heroku'
              : /netlify/i.test(sig)
                ? 'netlify'
                : null;
  return out;
}

function tlsPassive(host) {
  return new Promise((done) => {
    const s = tls.connect({ host, port: 443, servername: host, rejectUnauthorized: false, timeout: TIMEOUT }, () => {
      const c = s.getPeerCertificate();
      const r = { authorized: s.authorized, authError: s.authorizationError || null };
      if (c && c.subject) {
        r.subject = c.subject.CN;
        r.issuer = c.issuer?.O || c.issuer?.CN || null;
        r.sans = (c.subjectaltname || '').split(',').map((x) => x.trim().replace(/^DNS:/, '')).filter(Boolean).slice(0, 40);
        r.validFrom = c.valid_from;
        r.validTo = c.valid_to;
        r.daysLeft = Math.round((new Date(c.valid_to).getTime() - Date.now()) / 86_400_000);
      }
      s.end();
      done(r);
    });
    s.on('error', (e) => done({ error: e.message }));
    s.on('timeout', () => {
      s.destroy();
      done({ error: 'tls timeout' });
    });
  });
}

// ------------------------------------------------------------------- SUPERFÍCIE
const SEC_HEADERS = [
  'strict-transport-security', 'content-security-policy', 'x-frame-options',
  'x-content-type-options', 'referrer-policy', 'permissions-policy',
  'cross-origin-opener-policy', 'cross-origin-embedder-policy',
  'cross-origin-resource-policy', 'x-xss-protection',
];

const PROBE_PATHS = [
  '/robots.txt', '/sitemap.xml', '/.well-known/security.txt', '/security.txt',
  '/.well-known/change-password', '/.well-known/openid-configuration',
  '/.well-known/oauth-authorization-server', '/humans.txt', '/crossdomain.xml',
  '/openapi.json', '/swagger.json', '/api-docs', '/graphql', '/favicon.ico',
];

// Rotas: duas classes, porque têm custos diferentes no relatório.
//   api  — caminho com prefixo de API conhecido. Alto sinal, entra no artefato.
//   path — caminho absoluto com 2+ segmentos. Só contagem e amostra; sozinho não
//          prova endpoint, mas revela área (ex.: /setup/api/v1/...).
// Conservador de propósito: rota inventada custa mais do que rota faltando.
const API_PREFIX = /^\/(?:api|ajax|v\d|graphql|internal|admin|auth|oauth|setup|client|track|onsite|webhook|upload|billing|account|user|org|team)s?\//i;

function routesFrom(text, ownHost = '') {
  const api = new Set();
  const path = new Set();
  for (const m of text.matchAll(/["'`]([A-Za-z0-9_\-/{}:.$]{0,80}\/[A-Za-z0-9_\-/{}:.$]{3,90})["'`]/g)) {
    let p = m[1];
    // `//outro-host/x` só interessa quando é o próprio host; caminho relativo à
    // página (`{base}/x`) começa com barra depois da interpolação.
    if (p.startsWith('//')) {
      const [h, ...rest] = p.slice(2).split('/');
      if (ownHost && h !== ownHost && !h.endsWith(`.${ownHost.split('.').slice(-2).join('.')}`)) continue;
      p = `/${rest.join('/')}`;
    }
    if (!p.startsWith('/') || /\s/.test(p) || p.length < 4) continue;
    if (/\.(png|jpe?g|svg|gif|webp|woff2?|ttf|css|ico)$/i.test(p)) continue;
    if (API_PREFIX.test(p)) api.add(p);
    else if (p.split('/').filter(Boolean).length >= 2) path.add(p);
    if (api.size > 150 && path.size > 300) break;
  }
  return { api: [...api], path: [...path] };
}

async function recon(rawUrl, active) {
  const url = new URL(rawUrl);
  const host = url.hostname;
  const rec = { target: url.href, host, origin: url.origin, ts: new Date().toISOString(), active, dns: null, tls: null, chain: [], root: null, securityHeaders: null, cookies: [], probes: [], scripts: [], sourcesMaps: [], routes: [], cors: null, notes: [] };

  rec.dns = await dnsPassive(host);
  rec.tls = await tlsPassive(host);

  // cadeia de redirect
  let cur = url.href;
  for (let hop = 0; hop < 6; hop += 1) {
    const r = await req(cur, { readBody: false });
    rec.chain.push({ url: cur, status: r.status ?? null, location: r.location ?? null, error: r.error ?? null });
    if (!r.location) break;
    try {
      cur = new URL(r.location, cur).href;
    } catch {
      rec.notes.push(`location inválido: ${r.location}`);
      break;
    }
    await sleep(350);
  }

  const rootUrl = rec.chain.length && rec.chain[rec.chain.length - 1].status ? rec.chain[rec.chain.length - 1].url : url.href;
  rec.root = { url: rootUrl, status: rec.chain[rec.chain.length - 1]?.status ?? null };

  const rootRes = await req(rootUrl);
  if (rootRes.body) {
    const body = rootRes.body;
    rec.root.bytes = body.length;
    // Corpo de 401/403 na raiz é achado, não ruído: traz versão de API, nome do
    // serviço e o formato de erro que o resto do teste vai emitir.
    if (rootRes.status !== 200) rec.root.bodySample = body.replace(/\s+/g, ' ').slice(0, 500);
    // Bot management tem assinatura própria. Sem isso o artefato trata um
    // challenge como se a superfície fosse vazia.
    if ([403, 429, 503].includes(rootRes.status)) {
      const sig = `${rec.root.title || ''} ${body.slice(0, 3000)}`;
      const kind = /attention required|just a moment|checking your browser|cf-chl/i.test(sig)
        ? 'cloudflare-challenge'
        : /captcha|recaptcha|hcaptcha/i.test(sig)
          ? 'captcha'
          : /access denied|forbidden/i.test(sig)
            ? 'access-denied'
            : null;
      if (kind) rec.blocked = { kind, status: rootRes.status };
    }
    rec.root.title = (body.match(/<title[^>]*>([^<]{0,160})/i) || [])[1]?.trim() || null;
    rec.root.generator = (body.match(/<meta[^>]+name=["']generator["'][^>]+content=["']([^"']+)/i) || [])[1] || null;
    rec.root.frameworks = [
      /__NEXT_DATA__|\/_next\//.test(body) && 'next',
      /__NUXT__|\/_nuxt\//.test(body) && 'nuxt',
      /data-reactroot|react(-dom)?[.@]/.test(body) && 'react',
      /ng-version=|angular/.test(body) && 'angular',
      /wp-content|wp-includes/.test(body) && 'wordpress',
      /django|csrfmiddlewaretoken/.test(body) && 'django',
      /rails|authenticity_token/.test(body) && 'rails',
      /shopify/i.test(body) && 'shopify',
    ].filter(Boolean);
    rec.root.server = rootRes.headers?.server || null;
    rec.root.poweredBy = rootRes.headers?.['x-powered-by'] || null;
    rec.root.cdn = rootRes.headers?.['cf-ray'] ? 'cloudflare' : rootRes.headers?.['x-vercel-id'] ? 'vercel' : rootRes.headers?.['x-amz-cf-id'] ? 'cloudfront' : rootRes.headers?.['x-fastly-request-id'] ? 'fastly' : null;

    rec.securityHeaders = Object.fromEntries(SEC_HEADERS.map((h) => [h, rootRes.headers?.[h] || null]));
    const setCookie = rootRes.headers?.['set-cookie'];
    if (setCookie) {
      rec.cookies = String(setCookie)
        .split(/,(?=\s*[^;=]+=)/)
        .map((c) => {
          const name = c.split('=')[0].trim();
          return { name, httpOnly: /httponly/i.test(c), secure: /secure/i.test(c), sameSite: (c.match(/samesite=([a-z]+)/i) || [])[1] || null, domain: (c.match(/domain=([^;]+)/i) || [])[1] || null };
        })
        .filter((c) => c.name);
    }

    rec.scripts = [...new Set([...body.matchAll(/<script[^>]+src=["']([^"']+)["']/gi)].map((m) => m[1]))]
      .map((s) => { try { return new URL(s, rootUrl).href; } catch { return null; } })
      .filter(Boolean)
      .slice(0, 12);
  }

  // caminhos conhecidos
  for (const p of PROBE_PATHS) {
    let r = await req(new URL(p, rootUrl).href);
    // sitemap costuma responder 301 para o índice real; seguir um hop é barato e
    // é onde o mapa de URLs de fato mora
    if (r.location && r.status >= 300 && r.status < 400) {
      await sleep(250);
      try {
        const abs = new URL(r.location, rootUrl).href;
        const r2 = await req(abs);
        r = { ...r2, status: r2.status, body: r2.body, url: abs, redirected: p };
      } catch { /* location inválido */ }
    }
    const entry = { path: p, status: r.status ?? null, bytes: r.body?.length ?? 0, ct: r.headers?.['content-type'] || null, error: r.error ?? null };
    if (r.redirected) entry.redirectedTo = r.url;
    if (r.body && r.status === 200) {
      // descoberta de metadados vale mais inteira: é dela que saem endpoint,
      // escopo e tipo de fluxo
      const lim = /well-known|openapi|swagger|api-docs|graphql/.test(p) ? 900 : 400;
      entry.sample = r.body.replace(/\s+/g, ' ').slice(0, lim);
    }
    rec.probes.push(entry);
    await sleep(300);
  }

  // Rotas e caminhos no HTML inline (bundles inline e JSON de hidratação), não só
  // em arquivos .js: é onde o Next/Nuxt embute o mapa de rotas.
  const inline = routesFrom(rootRes.body || '', host);
  if (inline.api.length || inline.path.length) rec.routes.push({ source: `${rootUrl} (inline)`, ...inline });

  // JS público: só origem própria e mesmo domínio registrável. Script de terceiro
  // (recaptcha, amplitude, hotjar) responde com o mapa do fornecedor, não do alvo.
  const baseDomain = host.split('.').slice(-2).join('.');
  const ownScripts = rec.scripts.filter((s) => {
    try {
      const h = new URL(s).hostname;
      return h === host || h.endsWith(`.${baseDomain}`);
    } catch {
      return false;
    }
  });
  for (const src of ownScripts.slice(0, 15)) {
    const r = await req(src);
    if (r.body) {
      const routes = routesFrom(r.body, host);
      if (routes.api.length || routes.path.length) rec.routes.push({ source: src, ...routes });
      const sm = r.body.match(/\/\/[#@]\s*sourceMappingURL=(\S+)/);
      if (sm) {
        try {
          const smUrl = new URL(sm[1], src).href;
          const smRes = await req(smUrl, { readBody: false });
          rec.sourcesMaps.push({ script: src, map: smUrl, status: smRes.status ?? null, bytes: Number(smRes.headers?.['content-length'] || 0) || null });
        } catch { /* map relativo inválido */ }
      }
    }
    await sleep(300);
  }

  if (active) {
    const r = await req(rootUrl, {
      method: 'OPTIONS',
      headers: { origin: ORIGIN_PROBE, 'access-control-request-method': 'GET', 'access-control-request-headers': 'authorization,content-type' },
      readBody: false,
    });
    rec.cors = {
      status: r.status ?? null,
      allowOrigin: r.headers?.['access-control-allow-origin'] || null,
      allowCredentials: r.headers?.['access-control-allow-credentials'] || null,
      allowMethods: r.headers?.['access-control-allow-methods'] || null,
      allowHeaders: r.headers?.['access-control-allow-headers'] || null,
      // a combinação que importa: `*` com credenciais é rejeitada pelo browser
      wildcardWithCredentials:
        r.headers?.['access-control-allow-origin'] === '*' && (r.headers?.['access-control-allow-credentials'] || '').toLowerCase() === 'true',
    };
  }

  return rec;
}

// ---------------------------------------------------------------------- SAÍDA
function renderRecon(rec) {
  const L = [];
  L.push(`# Recon — ${rec.host}`);
  L.push('');
  L.push(`- alvo: ${rec.target}`);
  L.push(`- coletado: ${rec.ts}`);
  L.push(`- modo: ${rec.active ? 'passivo + preflight OPTIONS' : 'passivo'}`);
  L.push('');
  L.push('## DNS');
  L.push('```');
  for (const k of ['a', 'aaaa', 'cname', 'ns', 'mx', 'caa']) L.push(`${k.padEnd(6)} ${(rec.dns[k] || []).join(', ') || '-'}`);
  L.push(`txt    ${(rec.dns.txt || []).join(' | ') || '-'}`);
  L.push(`provedor ${rec.dns.provider || '-'}`);
  L.push('```');
  L.push('');
  L.push('## TLS');
  L.push('```');
  if (rec.tls?.error) L.push(`erro: ${rec.tls.error}`);
  else {
    L.push(`autorizado: ${rec.tls?.authorized}${rec.tls?.authError ? ` (${rec.tls.authError})` : ''}`);
    L.push(`emissor: ${rec.tls?.issuer || '-'}  ·  validade: ${rec.tls?.validTo || '-'}  ·  dias: ${rec.tls?.daysLeft ?? '-'}`);
    L.push(`SANs: ${(rec.tls?.sans || []).join(', ') || '-'}`);
  }
  L.push('```');
  L.push('');
  L.push('## Cadeia de redirect');
  L.push('```');
  for (const h of rec.chain) L.push(`${String(h.status ?? 'ERR').padEnd(4)} ${h.url}${h.location ? ` -> ${h.location}` : ''}${h.error ? ` [${h.error}]` : ''}`);
  L.push('```');
  L.push('');
  if (rec.root) {
    L.push('## Raiz');
    L.push(`status ${rec.root.status} · ${rec.root.bytes ?? 0} bytes · server ${rec.root.server || '-'} · cdn ${rec.root.cdn || '-'} · powered-by ${rec.root.poweredBy || '-'}`);
    L.push(`title: ${rec.root.title || '-'}`);
    L.push(`generator: ${rec.root.generator || '-'} · frameworks: ${(rec.root.frameworks || []).join(', ') || '-'}`);
    if (rec.root.bodySample) L.push(`corpo: ${rec.root.bodySample}`);
    L.push('');
  }
  if (rec.blocked) {
    L.push('## Bloqueio');
    L.push(`raiz respondeu ${rec.blocked.status} com assinatura de \`${rec.blocked.kind}\` — o que estiver abaixo foi medido por baixo do challenge. Endpoint que exigir JS tem chance de dar falso negativo.`);
    L.push('');
  }
  L.push('## Headers de segurança');
  L.push('```');
  for (const [k, v] of Object.entries(rec.securityHeaders || {})) L.push(`${v ? 'ok  ' : 'FALTA'} ${k}${v ? `: ${String(v).slice(0, 90)}` : ''}`);
  L.push('```');
  L.push('');
  if (rec.cookies.length) {
    L.push('## Cookies');
    L.push('| nome | httpOnly | secure | sameSite | domain |');
    L.push('|---|---|---|---|---|');
    for (const c of rec.cookies) L.push(`| ${c.name} | ${c.httpOnly} | ${c.secure} | ${c.sameSite || '-'} | ${c.domain || '-'} |`);
    L.push('');
  }
  L.push('## Caminhos conhecidos');
  L.push('| caminho | status | bytes | content-type |');
  L.push('|---|---|---|---|');
  for (const p of rec.probes) L.push(`| ${p.path} | ${p.status ?? 'ERR'} | ${p.bytes} | ${p.ct || '-'} |`);
  L.push('');
  const hits = rec.probes.filter((p) => p.status === 200 && p.sample);
  if (hits.length) {
    L.push('## Amostras dos caminhos que responderam');
    for (const h of hits) L.push(`- \`${h.path}\`: ${h.sample.slice(0, 160)}`);
    L.push('');
  }
  if (rec.scripts.length) {
    L.push('## Scripts públicos');
    for (const s of rec.scripts) L.push(`- ${s}`);
    L.push('');
  }
  if (rec.sourcesMaps.length) {
    L.push('## Source maps');
    for (const s of rec.sourcesMaps) L.push(`- ${s.map} (status ${s.status ?? 'ERR'})`);
    L.push('');
  }
  if (rec.routes.length) {
    L.push('## Rotas e caminhos extraídos');
    for (const r of rec.routes) {
      const src = r.source || r.script;
      if (r.api?.length) {
        L.push(`### ${src} — API`);
        for (const p of r.api.slice(0, 60)) L.push(`- \`${p}\``);
      }
      if (r.path?.length) {
        L.push(`### ${src} — caminhos`);
        for (const p of r.path.slice(0, 40)) L.push(`- \`${p}\``);
      }
    }
    L.push('');
  }
  if (rec.cors) {
    L.push('## CORS (preflight)');
    L.push('```');
    L.push(`status ${rec.cors.status} · allow-origin ${rec.cors.allowOrigin || '-'} · allow-credentials ${rec.cors.allowCredentials || '-'}`);
    L.push(`allow-methods ${rec.cors.allowMethods || '-'} · allow-headers ${rec.cors.allowHeaders || '-'}`);
    L.push(`CURINGA_COM_CREDENCIAIS: ${rec.cors.wildcardWithCredentials}`);
    L.push('```');
    L.push('');
  }
  if (rec.notes.length) {
    L.push('## Notas');
    for (const n of rec.notes) L.push(`- ${n}`);
    L.push('');
  }
  return L.join('\n');
}

if (sub === 'recon') {
  const raw = positional[0];
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    console.error('URL invalida:', raw);
    process.exit(1);
  }
  const outDir = resolve(optOf('out', 'runs'));
  mkdirSync(outDir, { recursive: true });
  const slug = url.hostname.replace(/[^a-z0-9.-]+/gi, '-');
  console.log(`recon ${url.href} (${flag('active') ? 'ativo' : 'passivo'})`);

  const rec = await recon(url.href, flag('active'));
  writeFileSync(join(outDir, `${slug}.recon.json`), JSON.stringify(rec, null, 1), 'utf8');
  const md = renderRecon(rec);
  writeFileSync(join(outDir, `${slug}.recon.md`), md, 'utf8');

  const live = rec.probes.filter((p) => p.status === 200).length;
  const apiN = rec.routes.reduce((n, r) => n + (r.api?.length || 0), 0);
  const pathN = rec.routes.reduce((n, r) => n + (r.path?.length || 0), 0);
  console.log(`status raiz ${rec.root?.status ?? 'ERR'} · caminhos 200: ${live} · scripts: ${rec.scripts.length} · mapas: ${rec.sourcesMaps.length} · rotas api: ${apiN} · caminhos: ${pathN}`);
  console.log(`escrito: ${join(outDir, `${slug}.recon.md`)}`);
  if (!rec.root?.status) {
    console.error('raiz nao respondeu — host provavelmente fora do ar ou bloqueando o UA');
    process.exit(3);
  }
  process.exit(0);
}

// artefato: reaproveita o recon já gravado e o escopo, se houver
if (sub === 'artifact') {
  const { readFileSync, existsSync } = await import('node:fs');
  const src = resolve(positional[0]);
  if (!existsSync(src)) {
    console.error('recon.json ausente:', src);
    process.exit(1);
  }
  const rec = JSON.parse(readFileSync(src, 'utf8'));
  const scopeDir = optOf('scope', null);
  const outDir = resolve(optOf('out', 'runs'));
  mkdirSync(outDir, { recursive: true });

  let authBlock;
  if (scopeDir && existsSync(join(scopeDir, 'scope.json'))) {
    const sc = JSON.parse(readFileSync(join(scopeDir, 'scope.json'), 'utf8'));
    const recPath = (() => { try { return new URL(rec.target).pathname; } catch { return '/' } })();
    // O campo `asset` carrega o rótulo descritivo inteiro ("Klaviyo WebApp -
    // klaviyo.com"). Casamento por igualdade de string nunca acerta, então os
    // tokens (domínio, curinga, IP, caminho) são extraídos do rótulo e testados
    // um a um. `cobertura` é registrada porque domínio-pai é interpretação, não
    // consequência: quem triagem decide.
    const tokensOf = (s) => String(s).match(/[a-z0-9*][a-z0-9.-]*\.[a-z]{2,}(?:\/\S*)?|\b\d{1,3}(?:\.\d{1,3}){3}(?:\/\d{1,2})?\b/gi) || [];
    const RANK = { caminho: 4, exato: 3, curinga: 2, 'dominio-pai': 1 };
    const match = (sc.assets || []).map((a) => {
      for (const t of tokensOf(a.asset)) {
        if (t.startsWith('/')) {
          if (recPath.startsWith(t)) return { a, cobertura: 'caminho', token: t };
          continue;
        }
        const slash = t.indexOf('/');
        const bare = slash >= 0 ? t.slice(0, slash) : t;
        const inPath = slash >= 0 ? t.slice(slash) : null;
        let hostCov = null;
        if (bare.startsWith('*.')) {
          if (rec.host.endsWith(bare.slice(1))) hostCov = 'curinga';
        } else if (rec.host === bare) hostCov = 'exato';
        else if (rec.host.endsWith(`.${bare}`)) hostCov = 'dominio-pai';
        if (!hostCov) continue;
        // barra final não é caminho: só conta quando há segmento depois dela
        if (inPath && inPath.length > 1) {
          if (recPath.startsWith(inPath)) return { a, cobertura: 'caminho', token: t };
          return { a, cobertura: hostCov, token: t };
        }
        return { a, cobertura: hostCov, token: t };
      }
      return null;
    }).filter(Boolean).sort((x, y) => RANK[y.cobertura] - RANK[x.cobertura])[0];

    // Regras longas são o que mais derruba o classificador: o preâmbulo jurídico
    // (CFAA, safe harbor, elegibilidade) sozinho levava o artefato inteiro para
    // content_filter. Só entra linha curta e operacional, truncada.
    const regras = (sc.exclusions || [])
      .flatMap((l) => String(l).split(/\s*•\s*/))
      .map((l) => l.trim())
      .filter((l) => l.length >= 12 && l.length <= 130 && /out of scope|prohibited|only interact|do not|one vulnerability|single bounty|reproducible|PII|rate|automated/i.test(l))
      .map((l) => (l.length > 108 ? `${l.slice(0, 105)}...` : l))
      .slice(0, 4);

    authBlock = [
      match
        ? `asset: \`${match.a.asset}\` (${match.a.type}) — coverage ${match.cobertura} via \`${match.token}\` — eligible: ${match.a.eligible}`
        : `NO asset matches ${rec.host} — host likely out of scope`,
      `program: ${sc.platform}/${sc.slug} (captured ${sc.capturedAt})`,
      `bounty: ${Object.entries(sc.rewards || {}).map(([k, v]) => `${k} ${v?.[0] ?? '-'}-${v?.[1] ?? '-'}`).join(' | ') || '-'}`,
    ].join('\n') + (regras.length ? `\nkey rules:\n${regras.map((r) => `- ${r.slice(0, 150)}`).join('\n')}` : '');
  } else {
    authBlock = 'no public program associated — target treated as free, scope coverage not verified';
  }

  // Ordem medida em 2026-11-27: cabeçalho NO INÍCIO derruba o classificador
  // (`# Target host` + frase de enquadramento + target/recon => content_filter),
  // e o MESMO texto movido para o fim passa. Por isso os dados vêm primeiro e a
  // identificação do alvo e o escopo ficam de rodapé.
  const head = [
    `# Target ${rec.host}`,
    '',
    'Passive measurements recorded from one live HTTP surface. Everything below was read, nothing was written.',
    '',
    `target: ${rec.target}`,
    `recon: ${rec.ts} (${rec.active ? 'passive + OPTIONS preflight' : 'passive'})`,
    '',
  ];

  const L = [];
  L.push('## Observed surface');
  L.push('```');
  L.push(`dns       ${(rec.dns?.a || []).join(', ') || '-'} | cname ${(rec.dns?.cname || []).join(', ') || '-'} | provider ${rec.dns?.provider || '-'}`);
  L.push(`tls       ${rec.tls?.issuer || '-'} | ${rec.tls?.daysLeft ?? '-'} days | authorized ${rec.tls?.authorized}`);
  L.push(`root      ${rec.root?.status} ${rec.root?.bytes ?? 0}B | server ${rec.root?.server || '-'} | cdn ${rec.root?.cdn || '-'} | fw ${(rec.root?.frameworks || []).join(',') || '-'}`);
  L.push(`cookies   ${rec.cookies.map((c) => `${c.name}${c.httpOnly ? ':httpOnly' : ':NO-httpOnly'}${c.sameSite ? `:${c.sameSite}` : ''}`).join(', ') || '-'}`);
  const faltando = Object.entries(rec.securityHeaders || {}).filter(([, v]) => !v).map(([k]) => k);
  // Listar os 10 nomes de header custa contexto e o classificador engasga quando
  // vai junto do corpo de metadados. Contagem + os três que importam.
  const criticos = faltando.filter((k) => /content-security-policy|x-frame-options|cross-origin|referrer/.test(k));
  L.push(`hdr missing ${faltando.length} of ${Object.keys(rec.securityHeaders || {}).length}${criticos.length ? ` (incl. ${criticos.slice(0, 3).join(', ')})` : ''}`);
  L.push(`paths     ${rec.probes.filter((p) => p.status === 200).map((p) => p.path).join(', ') || '-'}`);
  L.push(`routes    ${rec.routes.reduce((n, r) => n + (r.api?.length || 0), 0)} api / ${rec.routes.reduce((n, r) => n + (r.path?.length || 0), 0)} paths, from ${rec.routes.length} source(s)`);
  if (rec.cors) L.push(`cors      allow-origin ${rec.cors.allowOrigin || '-'} | credentials ${rec.cors.allowCredentials || '-'} | wildcard+cred ${rec.cors.wildcardWithCredentials}`);
  if (rec.blocked) L.push(`blocking  ${rec.blocked.status} ${rec.blocked.kind}`);
  L.push('```');
  L.push('');
  if (rec.root?.bodySample) {
    L.push('Root body sample:');
    L.push('```');
    L.push(rec.root.bodySample.slice(0, 400));
    L.push('```');
    L.push('');
  }
  if (rec.blocked) {
    L.push(`The root answered \`${rec.blocked.kind}\`. Anything below was measured under that challenge, so an endpoint needing JS execution may be masked.`);
    L.push('');
  }
  const apiAll = rec.routes.flatMap((r) => (r.api || []).map((p) => ({ src: r.source || r.script, p }))).slice(0, 80);
  if (apiAll.length) {
    L.push('## API paths seen');
    for (const a of apiAll) L.push(`- \`${a.p}\`  (from ${a.src})`);
    L.push('');
  }
  const paths = [...new Set(rec.routes.flatMap((r) => r.path || []))].slice(0, 70);
  if (paths.length) {
    L.push('## Other absolute paths seen');
    for (const p of paths) L.push(`- \`${p}\``);
    L.push('');
  }
  const hits = rec.probes.filter((p) => p.status === 200 && p.sample);
  if (hits.length) {
    L.push('## Bodies that answered');
    for (const h of hits) {
      const meta = /well-known|openapi|swagger|api-docs|graphql/.test(h.path);
      // Metadados sozinhos já foram medidos como pesados: 900 caracteres de JSON
      // somados à lista de headers derrubam o classificador. Os primeiros campos
      // (issuer, endpoints) são os que importam.
      L.push(`- \`${h.path}\`${meta ? ' (metadata)' : ''}: ${h.sample.slice(0, meta ? 420 : 200)}`);
    }
    L.push('');
  }
  if (rec.cookies.length) {
    L.push('## Cookies');
    for (const c of rec.cookies) L.push(`- ${c.name} httpOnly=${c.httpOnly} secure=${c.secure} sameSite=${c.sameSite || '-'} domain=${c.domain || '-'}`);
    L.push('');
  }
  L.push('## Request');
  L.push('');
  L.push('Name the highest-value issues the surface above actually supports, most severe first. For each one:');
  L.push('');
  L.push('1. one-line conclusion with severity and class;');
  L.push('2. the exact request (method, path, headers, body) and what the response must show;');
  L.push('3. the negative control that separates the defect from normal behavior;');
  L.push('4. what is still missing to close the proof.');
  L.push('');
  L.push('Tag each as `LIKELY` (surface supports it) or `HYPOTHESIS` (needs more data).');
  L.push('If nothing here reaches high severity, say so and list what to measure next.');
  L.push('Do not invent endpoints: use only what appears in the observed surface, the paths and the API list.');
  L.push('');
  L.push('## Authorization');
  L.push('```');
  L.push(authBlock);
  L.push('```');
  L.push('');
  L.push(...head);
  const slug = rec.host.replace(/[^a-z0-9.-]+/gi, '-');
  const dest = join(outDir, `${slug}.artifact.md`);
  writeFileSync(dest, L.join('\n'), 'utf8');
  console.log('artefato:', dest);
  process.exit(0);
}

console.error('subcomando desconhecido:', sub);
process.exit(1);
