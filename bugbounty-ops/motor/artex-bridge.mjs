#!/usr/bin/env node
// bugbounty-ops/motor/artex-bridge.mjs — ponte oficial entre o BaaRai/ARTEX self-hosted
// (http://127.0.0.1:8787) e a esteira deepseek-harness (target-radar / bug-hunt-engine /
// neon-force --swarm / bug-bounty-submission).
//
// Comandos:
//   artex status                                      verifica /api/health, /api/auth/status e tarefas
//   artex tasks                                       lista tarefas ativas no ARTEX
//   artex login [--username ARTEX] --password <pwd>   autentica e salva JWT local em .artex-session.json
//   artex sync-scope <slug> [--create-task]           envia scope.json do radar/scope-first para o ARTEX (e anexa state/credentials.local.json + contaA/B.har se existirem)
//   artex sync-credentials <slug> --task <id> [--file <json>]  envia credenciais locais para task_credentials de uma task existente
//   artex pull-har <slug> [--host <h>] [--out <nome>] exporta trafego MITM do ARTEX para artifacts/*.har
//   artex pull-findings <slug> [--task <id>]          puxa findings + trafego vinculado para artifacts/
//   artex import-har <arquivo.har>                    importa um HAR local para o proxy/indice do ARTEX
//   artex metrics                                     exibe uso de CPU/RAM/disco do container ARTEX
//   artex context-summary                             exibe telemetria de contexto e cache hit rate dos LLMs
//   artex cleanup-findings --scope <filtered|all|selected> [--task <id>] [--severity <s>] [--ids 1,2]
//   artex mcp-status                                  exibe configuracao e tokens do servidor MCP (/mcp)
//   artex mcp-enable [--off]                          habilita (ou desabilita) o servidor MCP (/mcp)
//   artex mcp-token <nome> [--scopes read,task:create,task:control]  cria token Bearer artex_mcp_...
//
// Variaveis de ambiente opcionais:
//   ARTEX_URL=http://127.0.0.1:8787
//   ARTEX_TOKEN=<jwt>

import fs from 'node:fs';
import path from 'node:path';
import { resolveEngagementDir } from '../lib/engagement-paths.mjs';

const BASE_URL = (process.env.ARTEX_URL || 'http://127.0.0.1:8787').replace(/\/+$/, '');
const SESSION_FILE = path.resolve('bugbounty-ops/motor/.artex-session.json');

function loadToken() {
  if (process.env.ARTEX_TOKEN) return process.env.ARTEX_TOKEN.trim();
  if (!fs.existsSync(SESSION_FILE)) return '';
  try {
    const data = JSON.parse(fs.readFileSync(SESSION_FILE, 'utf8'));
    return String(data.token || '').trim();
  } catch { return ''; }
}

function saveToken(token, username = 'ARTEX') {
  fs.mkdirSync(path.dirname(SESSION_FILE), { recursive: true });
  fs.writeFileSync(SESSION_FILE, JSON.stringify({ url: BASE_URL, username, token, savedAt: new Date().toISOString() }, null, 2), 'utf8');
}

async function api(method, endpoint, { body, raw = false, auth = true } = {}) {
  const headers = { Accept: raw ? '*/*' : 'application/json' };
  if (auth) {
    const tok = loadToken();
    if (tok) headers.Authorization = 'Bearer ' + tok;
  }
  let payload;
  if (body !== undefined) {
    payload = typeof body === 'string' ? body : JSON.stringify(body);
    headers['Content-Type'] = 'application/json';
  }
  let res;
  try {
    res = await fetch(BASE_URL + endpoint, { method, headers, body: payload });
  } catch (err) {
    throw new Error('ARTEX inacessivel em ' + BASE_URL + ' (' + err.message + '). Suba com: cd tools/artex && docker compose up -d');
  }
  const text = await res.text();
  if (!res.ok) {
    throw new Error(method + ' ' + endpoint + ' -> HTTP ' + res.status + ': ' + text.slice(0, 300));
  }
  if (raw) return text;
  if (!text.trim()) return null;
  try { return JSON.parse(text); } catch { return text; }
}

function parseOpts(args) {
  const opts = {};
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--create-task') opts.createTask = true;
    else if (a === '--username') opts.username = args[++i];
    else if (a === '--password') opts.password = args[++i];
    else if (a === '--host') opts.host = args[++i];
    else if (a === '--out') opts.out = args[++i];
    else if (a === '--task') opts.task = args[++i];
    else if (a === '--scope') opts.scope = args[++i];
    else if (a === '--severity') opts.severity = args[++i];
    else if (a === '--status') opts.status = args[++i];
    else if (a === '--ids') opts.ids = args[++i];
    else if (a === '--scopes') opts.scopes = args[++i];
    else if (a === '--file') opts.file = args[++i];
    else if (a === '--off') opts.off = true;
    else if (!a.startsWith('--') && !opts.subject) opts.subject = a;
  }
  return opts;
}

function readScopeAssets(slug, engDir) {
  const candidates = [
    path.join(engDir, 'state', 'scope.json'),
    path.join(engDir, 'scope.json'),
    path.resolve('bugbounty-ops/scopes', slug, 'scope.json'),
  ];
  for (const c of candidates) {
    if (!fs.existsSync(c)) continue;
    try {
      const data = JSON.parse(fs.readFileSync(c, 'utf8'));
      const assets = Array.isArray(data.assets) ? data.assets
        : Array.isArray(data.in_scope) ? data.in_scope
        : Array.isArray(data.scope) ? data.scope : [];
      return { file: c, data, assets };
    } catch { /* tenta proximo */ }
  }
  return { file: null, data: null, assets: [] };
}

// A Bugcrowd asset is prose: "Acme APIs - a.acme.example/api". Sent as one
// string, ARTEX classifies it as a keyword (it contains spaces), which means the
// company scope ends up with ZERO domain/IP/CIDR rules: coverage reports a
// denominator of 1 and the target gate has nothing to match a host against.
// So each asset is sent twice — its parseable network form as domain/cidr, and
// the literal label as keyword, which is what keeps the capture traceable back
// to the platform's own wording.
const HOST_IN_TEXT = /(?:^|[\s(])((?:\*\.)?(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63})(?=[/\s),:]|$)/gi;
const CIDR_IN_TEXT = /(?:^|[\s(])((?:\d{1,3}\.){3}\d{1,3}\/\d{1,2})(?=[\s),]|$)/g;

function scopeEntries(scopeItems) {
  const out = [];
  const seen = new Set();
  const push = (kind, value) => {
    const key = kind + '|' + value.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ kind, value });
  };
  for (const raw of scopeItems) {
    const s = String(raw);
    push('keyword', s);
    const cidrs = s.match(CIDR_IN_TEXT) || [];
    for (const c of cidrs) push('cidr', c.trim());
    const hosts = s.match(HOST_IN_TEXT) || [];
    for (const h of hosts) {
      const host = h.trim().toLowerCase();
      // An IPv4 inside a CIDR is not a hostname; the CIDR rule already covers it.
      if (/^\d/.test(host) && !/\.\d$/.test(host)) continue;
      if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) continue;
      // ParseScopeLine accepts a wildcard only on a REGISTRABLE domain
      // ("*.example.com"); a deeper one ("*.services.example.com") is rejected and
      // — with reset:true — takes the whole scope write down with it. Those keep
      // only the keyword rule, and their exact host stays listed in the goal and
      // in SCOPE.md, which is where the program's enumeration constraint lives.
      if (host.startsWith('*.')) {
        const labels = host.slice(2).split('.');
        if (labels.length !== 2) continue;
      }
      push('domain', host);
    }
  }
  return out;
}

function extractScopeStrings(assets) {
  const out = new Set();
  for (const a of assets) {
    if (typeof a === 'string' && a.trim()) out.add(a.trim());
    else if (a && typeof a === 'object') {
      const val = a.asset || a.target || a.host || a.url || a.identifier || a.name;
      if (typeof val === 'string' && val.trim()) out.add(val.trim());
    }
  }
  return [...out];
}

// Builds a host matcher straight from the asset strings, keeping every wildcard
// form the platforms actually publish. scopeEntries() drops any "*." rule whose
// base has more than two labels, which silently removes "*.acme.example" and
// leaves only patterns such as "prod-*.acme.example" that its exact/subdomain
// comparison can never match — every captured entry was then discarded as
// out-of-scope. Here "*." matches the apex and any depth of subdomain, and a
// bare "*" inside a label matches one label ("prod-*" covers "prod-global-vecna").
function scopeHostMatcher(assets) {
  const patterns = [];
  const seen = new Set();
  for (const raw of extractScopeStrings(assets)) {
    // Platforms publish assets as a label plus the host, e.g. "Acme Services -
    // *.services.acme.example". Keeping only the whole label meant the whitespace
    // check below dropped it, so every *.services.acme.example capture was filed
    // as out-of-scope and no traffic bound to any finding. Split first and keep
    // the tokens that look like hosts.
    const tokens = /\s/.test(String(raw)) ? String(raw).split(/\s+/) : [String(raw)];
    for (const token of tokens) {
    const s = String(token).trim().toLowerCase()
      .replace(/^[a-z][a-z0-9+.-]*:\/\//, '')
      .replace(/\/.*$/, '')
      .replace(/^\.+|\.+$/g, '');
    if (!s.includes('.') || /\s/.test(s) || seen.has(s)) continue;
    if (/^\d{1,3}(\.\d{1,3}){3}/.test(s)) continue;
    seen.add(s);
    patterns.push(s);
    }
  }
  const regexes = patterns.map((p) => {
    let body;
    if (p.startsWith('*.')) {
      body = '(?:[^.]+\.)*' + escapeRegex(p.slice(2));
    } else {
      body = escapeRegex(p).replace(/\*/g, '[^.]*');
    }
    return new RegExp('^' + body + '$', 'i');
  });
  return (host) => {
    const h = String(host || '').toLowerCase();
    if (!h) return false;
    return regexes.some((re) => re.test(h));
  };
}

function extractCredentialDomain(entry, fallbackHosts = []) {
  const candidates = [entry?.domain, entry?.host, entry?.url, entry?.login_url];
  for (const raw of candidates) {
    const s = String(raw || '').trim();
    if (!s) continue;
    try {
      const u = s.includes('://') ? new URL(s) : new URL('https://' + s);
      if (u.hostname) return u.hostname.toLowerCase();
    } catch {
      const cleaned = s.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '').replace(/\/.*$/, '').trim().toLowerCase();
      if (cleaned) return cleaned;
    }
  }
  return fallbackHosts[0] ? String(fallbackHosts[0]).trim().toLowerCase() : '';
}

function readEngagementCredentials(engDir, fallbackHosts = [], explicitFile = null) {
  const candidates = explicitFile
    ? [path.resolve(explicitFile)]
    : [
        path.join(engDir, 'state', 'credentials.local.json'),
        path.join(engDir, 'state', 'credentials.json'),
        path.join(engDir, 'credentials.local.json'),
        path.join(engDir, 'credentials.json'),
        path.join(engDir, 'artifacts', 'credentials.local.json'),
        path.join(engDir, 'artifacts', 'credentials.json'),
      ];
  const files = [];
  const credentials = [];
  const seen = new Set();

  for (const file of candidates) {
    if (!fs.existsSync(file)) continue;
    let data;
    try {
      data = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch {
      continue;
    }
    const entries = Array.isArray(data)
      ? data
      : Array.isArray(data?.credentials)
        ? data.credentials
        : Array.isArray(data?.accounts)
          ? data.accounts
          : [];
    if (!entries.length) continue;
    files.push(file);
    const sharedHeader = typeof data?.required_request_header === 'string' ? data.required_request_header.trim() : '';
    for (const entry of entries) {
      if (!entry || typeof entry !== 'object') continue;
      const domain = extractCredentialDomain(entry, fallbackHosts);
      const username = String(entry.username || entry.email || '').trim();
      const password = String(entry.password || '').trim();
      if (!domain || !username) continue;
      const key = domain + '|' + username.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const noteParts = [
        entry.note ? String(entry.note).trim() : '',
        entry.role ? 'role=' + String(entry.role).trim() : '',
        entry.tenant ? 'tenant=' + String(entry.tenant).trim() : '',
        entry.login_url ? 'login=' + String(entry.login_url).trim() : '',
        entry.status ? 'status=' + String(entry.status).trim() : '',
        sharedHeader ? 'header=' + sharedHeader : '',
      ].filter(Boolean);
      credentials.push({
        domain,
        username,
        password,
        note: noteParts.join(' | '),
      });
    }
    if (!explicitFile) break;
  }
  return { files, credentials };
}

function escapeRegex(s) {
  return String(s).replace(/[.+^${}()|[\]\\]/g, '\\$&');
}

async function cmdStatus() {
  const health = await api('GET', '/api/health', { auth: false });
  const authStatus = await api('GET', '/api/auth/status', { auth: false });
  console.log('[artex] URL: ' + BASE_URL);
  console.log('[artex] health: ' + JSON.stringify(health));
  console.log('[artex] auth  : ' + JSON.stringify(authStatus));
  const tok = loadToken();
  if (!tok) {
    console.log('[artex] sessao: sem token salvo. Rode: artex login --password <sua_senha>');
    return;
  }
  try {
    const tasks = await api('GET', '/api/tasks');
    const stats = await api('GET', '/api/exploration/findings/stats');
    const taskCount = Array.isArray(tasks) ? tasks.length : (Array.isArray(tasks?.tasks) ? tasks.tasks.length : '?');
    console.log('[artex] tasks : ' + taskCount);
    console.log('[artex] stats : ' + JSON.stringify(stats));
  } catch (err) {
    console.log('[artex] token invalido/expirado: ' + err.message);
  }
}

async function cmdTasks() {
  const res = await api('GET', '/api/tasks');
  const tasks = Array.isArray(res) ? res : (res?.tasks || []);
  if (!tasks.length) { console.log('[tasks] nenhuma task ativa no ARTEX'); return; }
  for (const t of tasks.slice(0, 20)) {
    console.log('- [' + t.id + '] ' + (t.name || t.title || '?') + ' | status=' + (t.status || t.state || '?') + ' | company=' + (t.company_id ?? '?'));
  }
}

async function cmdLogin(opts) {
  const username = opts.username || 'ARTEX';
  const password = opts.password || process.env.ARTEX_PASSWORD;
  if (!password) {
    console.error('uso: artex login [--username ARTEX] --password <senha>');
    process.exit(4);
  }
  const res = await api('POST', '/api/auth/login', { auth: false, body: { username, password } });
  const token = res?.token || res?.access_token;
  if (!token) throw new Error('resposta de login sem token: ' + JSON.stringify(res));
  saveToken(token, username);
  console.log('[login] autenticado como ' + username + '; sessao salva em ' + SESSION_FILE);
}

async function cmdSyncScope(slug, opts) {
  if (!slug) { console.error('uso: artex sync-scope <slug> [--create-task]'); process.exit(4); }
  const engDir = resolveEngagementDir(slug, { root: process.cwd() });
  const { file, assets } = readScopeAssets(slug, engDir);
  if (!file || !assets.length) {
    throw new Error('scope.json nao encontrado ou vazio para ' + slug + ' (rode target-radar resolve --exec primeiro)');
  }
  const scopeItems = extractScopeStrings(assets);
  const entries = scopeEntries(scopeItems);
  const targets = entries.filter((e) => e.kind !== 'keyword').map((e) => e.value);
  const hostTargets = entries.filter((e) => e.kind === 'domain').map((e) => e.value);
  const cidrs = entries.filter((e) => e.kind === 'cidr').map((e) => e.value);
  console.log(
    '[scope] ' + file + ' (' + scopeItems.length + ' ativos -> ' + entries.length + ' regras: ' +
    hostTargets.length + ' domain, ' + cidrs.length + ' cidr, ' +
    (entries.length - hostTargets.length - cidrs.length) + ' keyword)',
  );

  const companiesRes = await api('GET', '/api/companies');
  const companies = Array.isArray(companiesRes) ? companiesRes : (companiesRes?.companies || []);
  let company = companies.find((c) => String(c.name || '').toLowerCase() === slug.toLowerCase());
  if (!company) {
    company = await api('POST', '/api/companies', { body: { name: slug } });
    console.log('[artex] company criada: id=' + (company?.id ?? '?') + ' name=' + slug);
  } else {
    console.log('[artex] company existente: id=' + company.id + ' name=' + company.name);
  }

  const companyId = company?.id;
  if (companyId) {
    // reset:true — the platform scope is the authority. Without it a re-sync
    // appended a second copy of every asset and the company scope grew on each
    // run instead of tracking the current capture.
    const res = await api('POST', '/api/companies/' + companyId + '/scope', {
      body: { scope: entries, reset: true, reason: 'bugcrowd scope ' + slug + ' capturado em ' + new Date().toISOString() },
    });
    console.log(
      '[artex] escopo sincronizado em /api/companies/' + companyId + '/scope (' +
      (res?.added ?? '?') + ' adicionados, ' + (res?.skipped ?? 0) + ' ignorados, ' +
      (res?.invalid ?? 0) + ' invalidos)',
    );
    if (Array.isArray(res?.errors) && res.errors.length) console.log('[artex] erros de escopo: ' + res.errors.slice(0, 5).join(' | '));
  }

  if (opts.createTask) {
    const { files: credFiles, credentials } = readEngagementCredentials(engDir, hostTargets);
    if (credentials.length) {
      console.log('[creds] anexando ' + credentials.length + ' conta(s) de ' + credFiles.join(', '));
    }
    const goal =
      'Explorar os ativos autorizados do programa ' + slug + ' (' +
      (targets.length ? targets.slice(0, 10).join(', ') : 'sem host literal') +
      ') priorizando EXCLUSIVAMENTE falhas P1/P2 reais (BOLA/IDOR cross-account, BFLA, AuthZ, Business Logic, Race Conditions, SSRF). ' +
      'Regras obrigatorias: (1) usar playwright-cli para percorrer fluxos autenticados e carregar a skill api-security (nao ficar preso apenas em api-recon pre-auth); ' +
      '(2) exigir prova A x B (2 contas distintas) para BOLA/IDOR/AuthZ e Before -> Mutate -> Verify-After para escrita; ' +
      '(3) vincular o trafego HTTP bruto (bind_finding_traffic) com poe_level >= 3; ' +
      '(4) NAO registrar findings low/P5/by-design (versao/commit hash em /api/version, chaves publicas client-side sem prova de chamada privilegiada, rotas publicas de onboarding/signup, existence oracles isolados sem cadeia de ATO). ' +
      'Se faltarem 2 contas autenticadas em task_credentials para testar AuthZ/BOLA, sinalizar via ask_operator em vez de inventar BOLA pre-auth.';
    const task = await api('POST', '/api/tasks', {
      body: {
        name: 'BB ' + slug,
        goal,
        // The API reads `company_ids` (a list) — `company_id` is silently ignored,
        // which is how an earlier task ended up linked to no company at all and
        // therefore carrying no scope for the gate or the coverage view.
        company_ids: companyId ? [Number(companyId)] : undefined,
        scope: scopeItems,
        credentials: credentials.length ? credentials : undefined,
      },
    });
    console.log('[artex] task criada: ' + JSON.stringify(task?.id ?? task));
    for (const harName of ['contaA.har', 'contaB.har']) {
      const harPath = path.join(engDir, 'artifacts', harName);
      if (!fs.existsSync(harPath)) continue;
      try {
        const harRaw = fs.readFileSync(harPath, 'utf8');
        if (!harRaw.trim()) continue;
        const imp = await api('POST', '/api/traffic/import/har', { body: harRaw });
        console.log('[har  ] importado ' + harName + ': ' + JSON.stringify(imp));
      } catch (err) {
        console.warn('[har  ] aviso ao importar ' + harName + ': ' + err.message);
      }
    }
  }
}

async function cmdSyncCredentials(slug, opts) {
  if (!slug || !opts.task) {
    console.error('uso: artex sync-credentials <slug> --task <id> [--file <arquivo.json>]');
    process.exit(4);
  }
  const engDir = resolveEngagementDir(slug, { root: process.cwd() });
  const { assets } = readScopeAssets(slug, engDir);
  const scopeItems = extractScopeStrings(assets);
  const hostTargets = scopeEntries(scopeItems).filter((e) => e.kind === 'domain').map((e) => e.value);
  const { files, credentials } = readEngagementCredentials(engDir, hostTargets, opts.file || null);
  if (!credentials.length) {
    throw new Error('nenhuma credencial encontrada para ' + slug + ' em ' + engDir);
  }
  let saved = 0;
  for (const cred of credentials) {
    await api('POST', '/api/tasks/' + encodeURIComponent(opts.task) + '/credentials', { body: cred });
    saved++;
  }
  console.log('[creds] ' + saved + ' credencial(is) sincronizada(s) na task #' + opts.task + ' a partir de ' + files.join(', '));
}

async function cmdPullHar(slug, opts) {
  if (!slug) { console.error('uso: artex pull-har <slug> [--host <host>] [--out contaA.har]'); process.exit(4); }
  const engDir = resolveEngagementDir(slug, { root: process.cwd() });
  const artDir = path.join(engDir, 'artifacts');
  fs.mkdirSync(artDir, { recursive: true });

  const qs = opts.host ? '?host=' + encodeURIComponent(opts.host) : '';
  const harRaw = await api('GET', '/api/traffic/export/har' + qs, { raw: true });
  const outName = opts.out || 'artex-traffic.har';
  const outPath = path.join(artDir, outName.endsWith('.har') ? outName : outName + '.har');

  // The proxy records EVERY host this machine reaches, so an unfiltered export
  // drops another engagement's traffic into this one's receipts: the first
  // acme pull landed 66 entries belonging to a different target and zero
  // belonging to acme. Scope decides what counts as evidence, so the HAR is
  // filtered against this engagement's own scope before it is written.
  let har;
  try { har = JSON.parse(harRaw); } catch { fs.writeFileSync(outPath, harRaw, 'utf8'); console.log('[har  ] salvo em ' + outPath + ' (nao-JSON, sem filtro)'); return; }
  const entries = har?.log?.entries;
  if (!Array.isArray(entries)) { fs.writeFileSync(outPath, harRaw, 'utf8'); console.log('[har  ] salvo em ' + outPath + ' (HAR sem log.entries, sem filtro)'); return; }

  const { assets } = readScopeAssets(slug, engDir);
  const inScope = scopeHostMatcher(assets);
  const kept = entries.filter((x) => {
    try { return inScope(new URL(x.request?.url || '').hostname); } catch { return false; }
  });
  const dropped = entries.length - kept.length;
  har.log.entries = kept;
  fs.writeFileSync(outPath, JSON.stringify(har, null, 1), 'utf8');
  console.log(
    '[har  ] salvo em ' + outPath + ' (' + kept.length + ' entradas no escopo, ' + dropped +
    ' descartadas de hosts fora do scope.json)',
  );
  if (!kept.length) {
    console.log('[har  ] nenhum trafego do alvo capturado ainda: navegue o alvo com o proxy do ARTEX em http://127.0.0.1:8788');
    return;
  }
  const target0 = resolveEngagementDir(slug, { root: process.cwd() });
  console.log('[next ] pronto para: neon force ' + slug + ' --swarm --anon --apply  (' + target0 + ')');
}

async function cmdImportHar(harFile) {
  if (!harFile || !fs.existsSync(harFile)) {
    console.error('uso: artex import-har <arquivo.har>');
    process.exit(4);
  }
  const raw = fs.readFileSync(harFile, 'utf8');
  const res = await api('POST', '/api/traffic/import/har', { body: raw });
  console.log('[import] ' + JSON.stringify(res));
}

async function cmdPullFindings(slug, opts) {
  if (!slug) { console.error('uso: artex pull-findings <slug> [--task <id>]'); process.exit(4); }
  const engDir = resolveEngagementDir(slug, { root: process.cwd() });
  const artDir = path.join(engDir, 'artifacts');
  fs.mkdirSync(artDir, { recursive: true });

  const qs = opts.task ? '?task_id=' + encodeURIComponent(opts.task) : '';
  const res = await api('GET', '/api/exploration/findings' + qs);
  const findings = Array.isArray(res) ? res : (res?.findings || res?.items || []);

  const enriched = [];
  for (const f of findings) {
    let traffic = null;
    try { traffic = await api('GET', '/api/exploration/findings/' + encodeURIComponent(f.id) + '/traffic'); } catch { /* opcional */ }
    enriched.push({ ...f, traffic_bindings: traffic });
  }

  const outJson = path.join(artDir, 'artex-findings.json');
  fs.writeFileSync(outJson, JSON.stringify({ pulledAt: new Date().toISOString(), count: enriched.length, findings: enriched }, null, 2), 'utf8');
  console.log('[find ] ' + outJson + ' (' + enriched.length + ' findings)');

  const ctxPath = path.join(artDir, 'dsh-context.md');
  const summaryLines = [
    '',
    '## Findings importados do ARTEX (' + new Date().toISOString() + ')',
    '',
  ];
  for (const f of enriched.slice(0, 30)) {
    const sev = f.severity || f.risk || '?';
    const title = f.title || f.name || f.summary || ('Finding #' + f.id);
    const status = f.verification_status || f.status || '?';
    const bindings = Array.isArray(f.traffic_bindings?.bindings) ? f.traffic_bindings.bindings.length : 0;
    summaryLines.push('- [ARTEX-' + f.id + ' | ' + sev + ' | ' + status + ' | traffic=' + bindings + '] ' + title);
  }
  fs.appendFileSync(ctxPath, summaryLines.join('\n') + '\n', 'utf8');
  console.log('[ctx  ] resumo anexado em ' + ctxPath);
}

async function cmdMetrics() {
  const m = await api('GET', '/api/system/metrics');
  console.log(JSON.stringify(m, null, 2));
}

async function cmdContextSummary() {
  const s = await api('GET', '/api/llm/context/summary');
  console.log(JSON.stringify(s, null, 2));
}

async function cmdCleanupFindings(opts) {
  const body = { scope: opts.scope || 'filtered' };
  if (opts.ids) body.ids = opts.ids.split(',').map((x) => Number(x.trim())).filter((n) => n > 0);
  if (opts.task) body.task_id = String(opts.task);
  if (opts.severity) body.severity = String(opts.severity);
  if (opts.status) body.status = String(opts.status);
  const res = await api('DELETE', '/api/exploration/findings', { body });
  console.log(JSON.stringify(res, null, 2));
}

async function cmdMcpStatus() {
  const settings = await api('GET', '/api/mcp-server/settings');
  const tokens = await api('GET', '/api/mcp-server/tokens');
  console.log(JSON.stringify({ settings, tokens: tokens?.tokens || [] }, null, 2));
}

async function cmdMcpEnable(opts) {
  const res = await api('PUT', '/api/mcp-server/settings', { body: { enabled: !opts.off } });
  console.log(JSON.stringify(res, null, 2));
}

async function cmdMcpToken(name, opts) {
  if (!name) { console.error('uso: artex mcp-token <nome> [--scopes read,task:create,task:control]'); process.exit(4); }
  const scopes = (opts.scopes || 'read,task:create,task:control').split(',').map((s) => s.trim()).filter(Boolean);
  const res = await api('POST', '/api/mcp-server/tokens', { body: { name, scopes } });
  console.log(JSON.stringify(res, null, 2));
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const opts = parseOpts(rest);
  if (cmd === 'status') await cmdStatus();
  else if (cmd === 'tasks') await cmdTasks();
  else if (cmd === 'login') await cmdLogin(opts);
  else if (cmd === 'sync-scope') await cmdSyncScope(opts.subject, opts);
  else if (cmd === 'sync-credentials') await cmdSyncCredentials(opts.subject, opts);
  else if (cmd === 'pull-har') await cmdPullHar(opts.subject, opts);
  else if (cmd === 'pull-findings') await cmdPullFindings(opts.subject, opts);
  else if (cmd === 'import-har') await cmdImportHar(opts.subject);
  else if (cmd === 'metrics') await cmdMetrics();
  else if (cmd === 'context-summary') await cmdContextSummary();
  else if (cmd === 'cleanup-findings') await cmdCleanupFindings(opts);
  else if (cmd === 'mcp-status') await cmdMcpStatus();
  else if (cmd === 'mcp-enable') await cmdMcpEnable(opts);
  else if (cmd === 'mcp-token') await cmdMcpToken(opts.subject, opts);
  else {
    console.error('uso: artex status | tasks | login --password <pwd> | sync-scope <slug> [--create-task] | sync-credentials <slug> --task <id> [--file <json>] | pull-har <slug> [--host h] [--out f.har] | pull-findings <slug> [--task id] | import-har <f.har> | metrics | context-summary | cleanup-findings | mcp-status | mcp-enable [--off] | mcp-token <nome>');
    process.exit(4);
  }
}

main().catch((err) => { console.error('erro: ' + err.message); process.exit(1); });
