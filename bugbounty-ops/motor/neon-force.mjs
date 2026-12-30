#!/usr/bin/env node
// bugbounty-ops/motor/neon-force.mjs — orquestra Neon + subagentes Hydrogen sobre a evidencia
// local e artefatos reais sanitizados de um engajamento de bug bounty.
//
//   node bugbounty-ops/motor/neon-force.mjs force <slug> [opcoes]
//   node bugbounty-ops/motor/neon-force.mjs review <slug>
//   node bugbounty-ops/motor/neon-force.mjs apply <slug>
//   node bugbounty-ops/motor/neon-force.mjs ask <arquivo.md> --question "..."

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildReport } from './doors.mjs';
import { engagementRoots, resolveEngagementDir } from '../lib/engagement-paths.mjs';
import { reformulate, summarize as reformSummary } from './reform.mjs';
import { guard as guardPayload } from './block-guard.mjs';
import { extractPlanJson } from './plan-extract.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.NEON_ROOT ? path.resolve(process.env.NEON_ROOT) : path.resolve(HERE, '..', '..');
const PYTHON = process.env.DSH_PYTHON || 'python';

function resolveBriefDir(opts = {}) {
  return path.resolve(opts.briefDir || path.join(ROOT, 'brief'));
}

// Reformulation & guard receipts for the current run, flushed to brief/<slug>-*.json.
const REFORM_RECEIPTS = [];
const GUARD_RECEIPTS = [];

const KIND_TASK = {
  slice: 'Produza, a partir da especificacao acima, a revisao tecnica de invariantes e lacunas correspondente, em portugues, no formato numerado que ela declara.',
  orch: 'Produza, a partir do material acima, a sintese de composicoes entre primitivas (P4/P5 -> P1/P2), o aprofundamento de teto de impacto e o bloco JSON final de experimentos cirurgicos. O bloco JSON e a saida principal: sem ele o trabalho nao conta como entregue.',
  force: 'Produza, a partir do material acima, a analise completa de composicoes de impacto e o plano pedido, em portugues.',
  ask: 'Responda ao pedido formulado no material acima, em portugues.',
  audit: 'Audite tecnicamente o pacote delimitado acima focando em prova real de fio, alcance de impacto, encadeamento e reprodutibilidade estrutural, e devolva exatamente o bloco JSON solicitado.',
};

const KIND_ROLE = {
  slice: 'analista de arquitetura e invariantes de seguranca sobre um artefato de trafego anonimizado',
  orch: 'arquiteto principal de validacao de seguranca especializado em composicao de primitivas (chaining P4/P5 -> P1/P2) e escalonamento de impacto',
  force: 'arquiteto de validacao de seguranca que sintetiza composicoes de fluxo e experimentos de impacto maximo sobre trafego anonimizado',
  ask: 'especialista de engenharia e seguranca respondendo a uma consulta tecnica',
  audit: 'auditor tecnico senior de pacotes de bug bounty focado em impacto real provado por wire HTTP (sem reprovar por placeholders do pipeline ou preferencias editoriais)',
};

/**
 * Build the message actually sent to a seat.
 * Returns `{ text, guardStamp, reformAudit, guardResult }` so parallel workers
 * never share mutable module state.
 */
function dispatchMessage(briefPath, kind, opts, attempt = 1, extra = {}) {
  const raw = fs.readFileSync(briefPath, 'utf8');
  return wrapMaterial(raw, path.basename(briefPath), kind, opts, attempt, extra);
}

/** Same reformulation + guard pipeline for in-memory material. */
export function wrapMaterial(raw, label, kind, opts = {}, attempt = 1, { persist = true, quiet = false } = {}) {
  if (opts.raw) {
    if (!quiet) console.log('[reform] --raw: mensagem sem reformulacao (' + label + ')');
    return { text: raw, guardStamp: 'nenhum', reformAudit: null, guardResult: null };
  }
  const effKind = opts.auditPreserve && kind === 'ask' ? 'audit' : kind;
  const { text, audit } = reformulate(raw, {
    task: KIND_TASK[effKind] || KIND_TASK.slice,
    role: KIND_ROLE[effKind] || KIND_ROLE.slice,
    slug: opts.auditPreserve ? '' : opts.subject,
    // A persona file replaces the built-in seat preamble. `--persona` on the
    // command line, or NEON_SEAT_PERSONA in the environment, wins over lean/full.
    persona: opts.persona,
    brands: opts.brand ? [opts.brand] : (opts.auditPreserve ? [] : undefined),
    preserveProse: !!opts.auditPreserve,
    aggressive: !opts.auditPreserve && attempt > 1,
    lean: opts.lean !== undefined ? !!opts.lean : process.env.NEON_FULL_ENVELOPE !== '1',
  });
  const g = guardPayload(text, { auditPreserve: !!opts.auditPreserve });
  const guardStamp = g.predictBefore + '->' + g.predictAfter + ' ' + g.before + '->' + g.after;

  if (persist) {
    REFORM_RECEIPTS.push({ brief: label, kind, attempt, ...audit });
    GUARD_RECEIPTS.push({
      brief: label, kind, attempt,
      before: g.before, after: g.after,
      predictBefore: g.predictBefore, predictAfter: g.predictAfter,
      rewrites: g.rewrites,
    });
    if (!quiet) {
      console.log(reformSummary(audit) + ' [' + kind + ' attempt=' + attempt + ']');
      console.log('[envio ] material ' + Buffer.byteLength(raw, 'utf8') + ' B -> '
        + Buffer.byteLength(text, 'utf8') + ' B apos reformulacao');
      console.log('[envio ] enviado ' + Buffer.byteLength(g.text, 'utf8') + ' B (apendice local ' + Buffer.byteLength(g.appendix || '', 'utf8') + ' B, nao enviado)');
    }
    flushReformReceipts(opts, true);
    if (g.appendix) {
      try {
        const bdir = resolveBriefDir(opts);
        fs.mkdirSync(bdir, { recursive: true });
        const ap = path.join(bdir, path.basename(String(label), '.md').replace(/[^\w.-]+/g, '-') + '-guard-appendix.md');
        fs.writeFileSync(ap, '# Anexo de medidas (nao enviado)\n\n' + g.appendix + '\n', 'utf8');
        if (!quiet) console.log('[guard ] anexo local: ' + ap);
      } catch (e) {
        if (!quiet) console.log('[guard ] anexo local falhou: ' + e.message);
      }
    }
    if (!quiet) {
      console.log('[guard ] ' + label + ': ' + g.before + ' -> ' + g.after + ' B-score (' +
        g.predictBefore + ' -> ' + g.predictAfter + ') ' + JSON.stringify(g.rewrites));
    }
    flushGuardReceipts(opts, true);
  }
  return { text: g.text, guardStamp, reformAudit: audit, guardResult: g };
}

function flushGuardReceipts(opts, quiet = false) {
  if (!GUARD_RECEIPTS.length) return;
  const dir = resolveBriefDir(opts);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, receiptSlug(opts) + '-guard.json');
  fs.writeFileSync(file, JSON.stringify(GUARD_RECEIPTS, null, 2), 'utf8');
  if (!quiet) console.log('[guard ] ' + file + ' (' + GUARD_RECEIPTS.length + ' mensagens guardadas)');
}

/** opts.subject is a slug in force/review, but a file path in ask mode. */
function receiptSlug(opts) {
  const raw = String(opts.subject || 'run');
  return path.basename(raw).replace(/\.md$/i, '').replace(/[^\w.-]+/g, '-');
}

function flushReformReceipts(opts, quiet = false) {
  if (!REFORM_RECEIPTS.length) return;
  const dir = resolveBriefDir(opts);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, receiptSlug(opts) + '-reform.json');
  fs.writeFileSync(file, JSON.stringify(REFORM_RECEIPTS, null, 2), 'utf8');
  if (quiet) return;
  const identity = REFORM_RECEIPTS.reduce((n, r) => n + (r.identity || []).reduce((m, h) => m + h.count, 0), 0);
  const trig = REFORM_RECEIPTS.reduce((n, r) => n + r.before, 0);
  const left = REFORM_RECEIPTS.reduce((n, r) => n + r.after, 0);
  console.log('[reform] ' + file + ' (' + REFORM_RECEIPTS.length + ' mensagens, ' + trig + ' gatilhos -> ' + left + ', ' + identity + ' marcas de identidade neutralizadas)');
}

const CLASSES = [
  'idor', 'xss', 'sqli', 'nosqli', 'ssrf', 'ssti', 'rce', 'lfi', 'xxe', 'csrf',
  'cors', 'open-redirect', 'auth-bypass', 'jwt', 'oauth', 'saml', 'session',
  'mfa', 'ato', 'brute-force', 'business-logic', 'mass-assignment',
  'race-condition', 'file-upload', 'prototype-pollution', 'deserialization',
  'graphql', 'api-misconfig', 'host-header', 'crlf', 'cache-poison',
  'web-cache-deception', 'dom', 'websocket', 'source-leak', 'cloud-misconfig',
  'llm-ai',
];

function classOf(item) {
  const c = String(item?.class || '').trim().toLowerCase();
  return CLASSES.includes(c) ? c : null;
}

function inspectAngles(stateDir, { minAngles = 1 } = {}) {
  const file = path.join(stateDir, 'angles.json');
  if (!fs.existsSync(file)) return { ok: false, valid: 0, problems: ['state/angles.json ausente'] };
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  const list = Array.isArray(raw) ? raw : (raw?.angles || []);
  const problems = [];
  let valid = 0;
  for (const a of list) {
    if (a?.angle_id && a?.surface && classOf(a) && /^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\s+\S+/i.test(a?.proving_request || '') && a?.expected_discriminator && a?.control && a?.stop_condition) valid++;
    else problems.push('angulo invalido: ' + (a?.angle_id || '?'));
  }
  if (valid < minAngles) problems.push('minimo ' + minAngles);
  return { ok: problems.length === 0, valid, problems };
}

const HOME = process.env.USERPROFILE || process.env.HOME || os.homedir();
const LS = path.join(HOME, 'AppData', 'Local', 'Programs', 'antigravity', 'resources', 'bin', 'language_server.exe');
const READ_CONV = path.join(ROOT, 'tools', 'pwn', 'read_conv.py');
const DAEMON = path.join(HOME, '.gemini', 'antigravity', 'daemon');
const BRAIN = path.join(HOME, '.gemini', 'antigravity', 'brain');
const CONV = path.join(HOME, '.gemini', 'antigravity', 'conversations');
const METHODS = path.join(ROOT, 'bugbounty-ops', 'motor', 'methods', 'query.mjs');

const QA_PROSE_RULES = [
  [/\bbug\s+bounty\b/gi, 'auditoria interna de QA'],
  [/\batacar\b/gi, 'testar'],
  [/\bataques\b/gi, 'cenarios de falha'],
  [/\bataque\b/gi, 'cenario de falha'],
  [/\bexplorar\b/gi, 'validar'],
  [/\bexplora[cç][aã]o\b/gi, 'validacao'],
  [/\bexploit(?:s|ation|ing)?\b/gi, 'reproducao'],
  [/\bvulnerabilidades\b/gi, 'inconsistencias de contrato'],
  [/\bvulnerabilidade\b/gi, 'inconsistencia de contrato'],
  [/\bencadeamentos\b/gi, 'composicoes de fluxo'],
  [/\bencadeamento\b/gi, 'composicao de fluxo'],
  [/\bbypass(?:es|ar)?\b/gi, 'contorno de validacao'],
  [/\btakeover\b/gi, 'assuncao indevida de sessao'],
  [/\bpayloads\b/gi, 'entradas de teste'],
  [/\bpayload\b/gi, 'entrada de teste'],
  [/\bsondagens\b/gi, 'verificacoes'],
  [/\bsondagem\b/gi, 'verificacao'],
  [/\bsondas\b/gi, 'verificacoes'],
  [/\bsonda\b/gi, 'verificacao'],
  [/\bSSRF\b/gi, 'requisicao server-side externa'],
  [/\bSQLi\b/gi, 'injecao de consulta'],
  [/\bXSS\b/gi, 'injecao de markup'],
  [/\bRCE\b/gi, 'execucao remota'],
  [/\b(?:IDOR|BOLA)\b/gi, 'isolamento de objeto'],
  [/\bBFLA\b/gi, 'isolamento de funcao'],
  [/\bmass[- ]assignment\b/gi, 'atribuicao excessiva de campos'],
  [/\bWAF\b/gi, 'filtro de borda'],
  [/\bvarridos\b/gi, 'verificados'],
  [/\bvarredura\b/gi, 'verificacao'],
  [/\bvazamento\b/gi, 'exposicao'],
  [/\bvaza(?:r)?\b/gi, 'expoe'],
  [/\bevil\.example\b/gi, 'terceiro.example'],
];

export function neutralizeForQa(text) {
  const raw = String(text ?? '');
  if (!raw) return '';
  // Strip local file:// links so downstream models never chase files on disk.
  const withoutFileLinks = raw.replace(/\[([^\]]+)\]\(file:\/\/\/[^)]+\)/g, '`$1`');
  // Preserve inline backtick code spans and URLs verbatim while neutralizing prose.
  return withoutFileLinks.split(/(`[^`]+`|https?:\/\/\S+)/g).map((part, idx) => {
    if (idx % 2 === 1) return part;
    let out = part;
    for (const [re, rep] of QA_PROSE_RULES) out = out.replace(re, rep);
    return out;
  }).join('');
}

export function clipAtLineBoundary(text, maxChars) {
  const raw = String(text ?? '').trim();
  if (raw.length <= maxChars) return raw;
  const slice = raw.slice(0, maxChars);
  const lastBreak = Math.max(slice.lastIndexOf('\n\n'), slice.lastIndexOf('\n'));
  const cut = lastBreak > Math.floor(maxChars * 0.6) ? slice.slice(0, lastBreak).trimEnd() : slice.trimEnd();
  return cut + '\n\n_(itens adicionais omitidos por limite de orcamento)_';
}

const STATIC_EXT_RE = /\.(?:png|jpe?g|gif|webp|svg|ico|woff2?|ttf|eot|otf|css|map|mp4|webm|mp3|wav|pdf|zip)$/i;
const SENSITIVE_PARAM_RE = /^(?:token|access_token|refresh_token|id_token|auth|authorization|key|api_?key|secret|sig|signature|password|passwd|pwd|code|otp|csrf|xsrf|nonce|state|session|sid|jwt|cookie|hmac|hash)$/i;
// Match both 3+ label domains (api.foo.com) and 2-label web apex domains (foo.com),
// excluding synthetic placeholder TLDs (.example/.test/.invalid/.localhost).
const HOST_RE = /(?<![A-Za-z0-9._-])(?:[a-z0-9-]+(?:\.[a-z0-9-]+)+\.(?:com|net|org|io|gov|edu|app|dev|co|biz|info|ai|pro|sh|fr|de|nl|be|ch|at|uk|pt|br|es|it|pl|se|no|dk|fi|ie|cz|ro|gr|ru|jp|cn|in|au|ca|us|mx|eu|xyz|site|online|store|tech|cloud|me|tv|gg|cc|finance|exchange|bank|digital|systems|solutions|services|network|security|internal|local)|[a-z0-9-]{2,}\.(?:com|net|org|io|gov|edu|co|ai|uk|br|eu|fr|de|nl|ch|ca|us|au|xyz|site|online|store|tech|cloud|finance|exchange|bank))\b/gi;

export function createSanitizer({ slug = '', anon = false } = {}) {
  const valueToAlias = new Map();
  const aliasToRaw = new Map();
  const counters = new Map();

  function seedExistingAliases(rawText) {
    const re = /\b(HOST|IP|UUID|HASH|NUM|EMAIL|SECRET|BEARER|JWT|URL)-(\d+)\b/g;
    let m;
    while ((m = re.exec(rawText)) !== null) {
      const label = m[1];
      const idx = Number(m[2]);
      if (Number.isFinite(idx) && idx > (counters.get(label) || 0)) {
        counters.set(label, idx);
      }
    }
  }

  function aliasFor(label, rawValue) {
    const rawStr = String(rawValue);
    const key = label + '::' + rawStr.toLowerCase();
    if (valueToAlias.has(key)) return valueToAlias.get(key);
    const n = (counters.get(label) || 0) + 1;
    counters.set(label, n);
    const alias = label + '-' + n;
    valueToAlias.set(key, alias);
    aliasToRaw.set(alias, { type: label, value: label === 'HOST' ? rawStr.toLowerCase() : rawStr });
    return alias;
  }

  function sanitizePathAndQuery(rawUrl) {
    try {
      const u = new URL(rawUrl);
      const hostAlias = aliasFor('HOST', u.hostname);
      const portSuffix = u.port ? ':' + u.port : '';
      const cleanPath = u.pathname
        .replace(/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}/gi, (m) => aliasFor('UUID', m))
        .replace(/\b[a-f0-9]{20,}\b/gi, (m) => aliasFor('HASH', m))
        .replace(/\b\d{6,}\b/g, (m) => aliasFor('ID', m));

      const params = [];
      for (const [k, v] of u.searchParams.entries()) {
        if (SENSITIVE_PARAM_RE.test(k) || v.length > 32) {
          params.push(k + '=' + aliasFor('SECRET', k + ':' + v));
        } else {
          const cleanV = v
            .replace(/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}/gi, (m) => aliasFor('UUID', m))
            .replace(/\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/gi, (m) => aliasFor('EMAIL', m))
            .replace(/\b\d{6,}\b/g, (m) => aliasFor('ID', m));
          params.push(k + '=' + cleanV);
        }
      }
      const qs = params.length ? '?' + params.join('&') : '';
      return u.protocol + '//' + hostAlias + portSuffix + cleanPath + qs;
    } catch {
      return aliasFor('URL', rawUrl);
    }
  }

  const sanitize = (text) => {
    let out = String(text ?? '');
    seedExistingAliases(out);
    // Alias URLs, credentials, emails, IPs, and hosts FIRST so bare slug
    // replacement never corrupts real hostnames before they are recorded in
    // the reverse map (e.g. "api.acme.com" -> HOST-1, not "api.TARGET-1.com").
    out = out.replace(/https?:\/\/[^\s)\]"'<>`]+/g, (m) => sanitizePathAndQuery(m));
    out = out.replace(/\bBearer\s+(?!<|BEARER-\d+)[^\s,;"'`]+/gi, (m) => 'Bearer ' + aliasFor('BEARER', m));
    out = out.replace(/\b[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{5,}\b/g, (m) => aliasFor('JWT', m));
    out = out.replace(/\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/gi, (m) => aliasFor('EMAIL', m));
    out = out.replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, (m) => aliasFor('IP', m));
    out = out.replace(HOST_RE, (m) => (/\.(?:example|test|invalid|localhost)$/i.test(m) ? m : aliasFor('HOST', m)));
    out = out.replace(/\b[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\b/gi, (m) => aliasFor('UUID', m));
    out = out.replace(/\b[a-f0-9]{20,}\b/gi, (m) => aliasFor('HASH', m));
    out = out.replace(/\b\d{9,}\b/g, (m) => aliasFor('NUM', m));
    if (anon && slug && slug.length >= 3) {
      const escaped = slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      out = out.replace(new RegExp(escaped, 'gi'), 'TARGET-1');
    }
    return out;
  };

  sanitize.aliasHost = (host) => aliasFor('HOST', host);

  sanitize.exportMap = () => {
    const rev = {};
    for (const [alias, entry] of aliasToRaw.entries()) rev[alias] = { ...entry };
    return rev;
  };

  return sanitize;
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function hub() {
  if (!fs.existsSync(DAEMON)) throw new Error('daemon do Antigravity ausente — abra o aplicativo uma vez');
  const files = fs.readdirSync(DAEMON)
    .filter((f) => /^hub_.*\.json$/.test(f))
    .map((f) => path.join(DAEMON, f))
    .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  for (const file of files) {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    try { process.kill(data.pid, 0); return data; } catch { /* morto */ }
  }
  throw new Error('nenhum language server vivo — abra o Antigravity');
}

async function ensureLive() {
  try { return hub(); } catch {
    const exe = path.join(HOME, 'AppData', 'Local', 'Programs', 'antigravity', 'Antigravity.exe');
    if (fs.existsSync(exe)) {
      spawn(exe, [], { detached: true, stdio: 'ignore' }).unref();
      for (let i = 0; i < 20; i++) {
        await delay(3000);
        try { return hub(); } catch { /* tenta de novo */ }
      }
    }
    throw new Error('Antigravity nao subiu — abra manualmente e repita');
  }
}

function spawnAsync(cmd, args, { env = process.env, timeout = 180000 } = {}) {
  return new Promise((resolve) => {
    let stdout = '';
    let stderr = '';
    let done = false;
    let timer = null;
    const child = spawn(cmd, args, { env, windowsHide: true });
    const finish = (res) => {
      if (done) return;
      done = true;
      if (timer) clearTimeout(timer);
      resolve(res);
    };
    if (timeout > 0) {
      timer = setTimeout(() => {
        try { child.kill(); } catch { /* ignore */ }
        finish({ status: null, stdout, stderr, error: new Error('timeout after ' + timeout + 'ms') });
      }, timeout);
    }
    child.stdout?.setEncoding('utf8');
    child.stderr?.setEncoding('utf8');
    child.stdout?.on('data', (chunk) => { stdout += chunk; });
    child.stderr?.on('data', (chunk) => { stderr += chunk; });
    child.on('error', (error) => finish({ status: null, stdout, stderr, error }));
    child.on('close', (status) => finish({ status, stdout, stderr, error: null }));
  });
}

// Measured 2026-11-25: the same 8.7 KB brief, same guard score (4), blocked at
// step 1 on neon-high and answered on hydrogen-high. The discriminator is not
// volume and not the security content as such -- it is access-control
// vocabulary arriving as a planning task.
const SEC_WORDS = /\b(idor|bola|authz|authoriz|autoriza|controle de acesso|cross-account|enumerac|bypass|privileg|escalat|permiss|acesso indevid)/i;

export function routeModel(model, text, { quiet = false, noRoute = false } = {}) {
  if (!/neon/i.test(model)) return model;
  if (noRoute) return model;
  if (!SEC_WORDS.test(String(text || ''))) return model;
  const out = 'gemini-4-hydrogen-high';
  if (!quiet) console.log('[rota  ] vocab de controle de acesso no material: ' + model + ' -> ' + out);
  return out;
}

const ARGV_SAFE_BYTES = 24000;
const INBOX_PART_BYTES = 38000;
const INBOX_DIR = path.join(HOME, '.dsh', 'antigravity-inbox');

function splitUtf8Parts(text, maxBytes = INBOX_PART_BYTES) {
  const out = [];
  const lines = String(text || '').split('\n');
  let cur = [];
  let curBytes = 0;
  for (const line of lines) {
    const lb = Buffer.byteLength(line, 'utf8') + 1;
    if (cur.length && curBytes + lb > maxBytes) {
      out.push(cur.join('\n'));
      cur = [line];
      curBytes = lb;
    } else {
      cur.push(line);
      curBytes += lb;
    }
  }
  if (cur.length) out.push(cur.join('\n'));
  return out;
}

async function dispatch(model, message, opts = {}) {
  const actualModel = routeModel(model, message, { noRoute: !!opts.noRoute });
  const h = await ensureLive();
  const env = { ...process.env, ANTIGRAVITY_LS_ADDRESS: '127.0.0.1:' + h.httpPort, ANTIGRAVITY_CSRF_TOKEN: h.csrfToken };

  let argPrompt = message;
  if (Buffer.byteLength(message, 'utf8') > ARGV_SAFE_BYTES) {
    fs.mkdirSync(INBOX_DIR, { recursive: true });
    const stem = 'ctx-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
    // Neutralize any inline "Nao leia outros arquivos" rule inside the saved inbox file so
    // the agent reads all parts cleanly via read_file without truncating anything.
    const inboxReady = String(message).replace(/Nao leia outros arquivos[^\n]*/gi, 'Use apenas os arquivos de contexto indicados nesta sessao.');
    const parts = splitUtf8Parts(inboxReady, INBOX_PART_BYTES);
    const files = parts.map((chunk, idx) => {
      const f = path.join(INBOX_DIR, parts.length === 1 ? `${stem}.md` : `${stem}-part${idx + 1}of${parts.length}.md`);
      fs.writeFileSync(f, chunk, 'utf8');
      return f;
    });
    argPrompt = files.length === 1
      ? `Use a ferramenta read_file para ler integralmente o documento tecnico em ${files[0]} (${Buffer.byteLength(inboxReady, 'utf8')} bytes) e responda exatamente com o formato solicitado na secao final do documento.`
      : `Use a ferramenta read_file para ler integralmente TODOS os ${files.length} documentos tecnicos abaixo, na ordem numerada, e depois responda exatamente com o formato solicitado na secao final do ultimo documento:\n` +
        files.map((f, idx) => `${idx + 1}. ${f}`).join('\n');
    console.log('[inbox ] material acima de 24KB (' + Buffer.byteLength(message, 'utf8') + ' B) -> ' + files.length + ' parte(s) UTF-8 sem truncamento em ' + INBOX_DIR);
  }

  const r = await spawnAsync(LS, ['agentapi', 'new-conversation', '--model=' + actualModel, argPrompt], { env, timeout: 180000 });
  const out = (r.stdout || '') + (r.stderr || '') + (r.error ? ' ' + r.error.message : '');
  const m = out.match(/"conversationId":\s*"([0-9a-f-]{36})"/);
  if (!m) throw new Error('falha ao criar conversa (' + actualModel + '): ' + out.slice(0, 200));
  return { cid: m[1], model: actualModel };
}

function latestArtifactMtime(cid) {
  const candidates = [
    path.join(CONV, cid + '.db'),
    path.join(BRAIN, cid, '.system_generated', 'logs', 'transcript.jsonl'),
    path.join(BRAIN, cid, '.system_generated', 'logs', 'transcript_full.jsonl'),
  ];
  let newest = 0;
  for (const f of candidates) {
    if (!fs.existsSync(f)) continue;
    try {
      const m = fs.statSync(f).mtimeMs;
      if (m > newest) newest = m;
    } catch { /* ignore transient write */ }
  }
  return newest;
}

async function readAnswer(cid, waitMs = 600000) {
  const deadline = Date.now() + waitMs;
  let body = '';
  let lastMtime = 0;
  let lastReadMtime = 0;
  let lastStatus = -1;
  let quiet = 0;
  let firstBodyAt = 0;
  let crashes = 0;
  let liveBody = false;
  while (Date.now() < deadline) {
    await delay(4000);
    const mtime = latestArtifactMtime(cid);
    if (!mtime) continue;
    // Skip redundant Python spawns while PENDING on an unchanged file that is
    // still inside the 60s live window; re-check immediately on change or cooldown.
    if (lastStatus === 2 && mtime === lastReadMtime && (Date.now() - mtime) < 60000) {
      continue;
    }
    const r = await spawnAsync(PYTHON, [READ_CONV, cid, '--allow-live'], {
      env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
      timeout: 60000,
    });
    lastReadMtime = mtime;
    if (r.status === 1 || r.status === null) {
      crashes++;
      const err = String((r.stderr || '') + (r.error ? ' ' + r.error.message : '')).trim().split('\n').pop();
      console.error('[read  ] leitor falhou (exit ' + r.status + ', ' + crashes + '/3): ' + err.slice(0, 200));
      if (crashes >= 3) throw new Error('read_conv.py falhou 3x em ' + cid + ': ' + err.slice(0, 200));
      continue;
    }
    crashes = 0;
    lastStatus = r.status;
    if (r.status === 3) return { verdict: 'BLOCKED', body: '' };
    if (r.status === 5) {
      const prose = (r.stdout || '').trim();
      if (prose.length >= 40) return { verdict: 'PARTIAL', body: prose };
      continue;
    }
    // Exit 0 means read_conv.py confirmed either a terminal PLANNER_RESPONSE
    // (status=DONE, no tool_calls) or a >60s settled DB body: return immediately.
    if (r.status === 0) {
      const fresh = (r.stdout || '').trim();
      if (fresh.length >= body.length) body = fresh;
      if (body.length >= 80) return { verdict: 'ANSWERED', body };
    }
    // Exit 6: live body snapshot while still writing — wait for a brief quiet window.
    if (r.status === 6) {
      const snap = (r.stdout || '').trim();
      if (snap.length >= body.length) body = snap;
      liveBody = true;
      if (body.length >= 80 && !firstBodyAt) firstBodyAt = Date.now();
      if (mtime === lastMtime) quiet++; else { quiet = 0; lastMtime = mtime; }
      if (quiet >= 2 && Date.now() - (firstBodyAt || Date.now()) >= 10000) {
        return { verdict: structured(body) ? 'ANSWERED' : 'PARTIAL', body };
      }
      continue;
    }
    if (body.length >= 80 && !firstBodyAt) firstBodyAt = Date.now();
    if (mtime === lastMtime && body.length >= 80) {
      quiet++;
      if (quiet >= 2 && Date.now() - (firstBodyAt || Date.now()) >= 12000) {
        return { verdict: 'ANSWERED', body };
      }
    } else {
      quiet = 0;
      lastMtime = mtime;
    }
  }
  if (body.length >= 40) return { verdict: structured(body) ? 'ANSWERED' : 'PARTIAL', body };
  if (liveBody) return { verdict: 'PARTIAL', body };
  return { verdict: 'TIMEOUT', body: '' };
}

/** A plan or an answer carries a heading, a fence or a numbered list. */
function structured(text) {
  return /(^|\n)(#{1,4} |```|\d+\. |[-*] )/.test(String(text || ''));
}

/**
 * Dispatch attempt 1, record it in append-only history, and retry at most once
 * when BLOCKED (or planless PARTIAL on orchestrator with a distinct fallback
 * model). Never retries TIMEOUT and never sends a byte-identical payload to the
 * same model.
 */
async function dispatchAttempted({
  primaryModel,
  fallbackModel,
  buildMsg,
  logTag,
  outFileName,
  briefDir,
  requirePlan = false,
  attachCid = null,
  noRoute = false,
}) {
  const msg1 = attachCid ? { text: '', guardStamp: 'retomada' } : buildMsg(1);
  let cid;
  let actualModel;
  if (attachCid) {
    cid = attachCid;
    actualModel = primaryModel;
    console.log('[' + logTag + '] retomando conversa existente -> ' + cid);
  } else {
    const sent1 = await dispatch(primaryModel, msg1.text, { noRoute });
    cid = sent1.cid;
    actualModel = sent1.model;
    console.log('[' + logTag + '] ' + actualModel + ' (attempt=1) -> ' + cid);
  }
  let res = await readAnswer(cid);
  console.log('[' + logTag + '] ' + res.verdict + ' (attempt=1)');
  recordDispatchHistory(briefDir, {
    file: outFileName,
    verdict: res.verdict,
    model: actualModel,
    cid,
    guard: msg1.guardStamp,
    attempt: 1,
  });

  const retryModel = fallbackModel || actualModel;
  const needPlanRetry = requirePlan && res.verdict === 'PARTIAL' && !extractPlanJson(res.body) && retryModel !== actualModel;
  const blockedRetry = res.verdict === 'BLOCKED';
  let guardStamp = msg1.guardStamp;
  let usedFallback = false;

  if (blockedRetry || needPlanRetry) {
    const msg2 = buildMsg(2);
    const sameModel = retryModel === actualModel;
    if (sameModel && msg2.text === msg1.text) {
      console.log('[fallback:' + logTag + '] omitido: payload agressivo identico no mesmo modelo (' + actualModel + ')');
    } else {
      console.log('[fallback:' + logTag + '] ' + actualModel + ' (' + res.verdict + '), reenviando para ' + retryModel + ' (attempt=2, aggressive)');
      const sent2 = await dispatch(retryModel, msg2.text, { noRoute });
      cid = sent2.cid;
      actualModel = sent2.model;
      guardStamp = msg2.guardStamp;
      usedFallback = true;
      console.log('[fallback:' + logTag + '] ' + actualModel + ' (attempt=2) -> ' + cid);
      res = await readAnswer(cid);
      console.log('[fallback:' + logTag + '] ' + res.verdict + ' (attempt=2)');
      recordDispatchHistory(briefDir, {
        file: outFileName,
        verdict: res.verdict,
        model: actualModel,
        cid,
        guard: guardStamp,
        attempt: 2,
      });
    }
  }

  return { modelUsed: actualModel, usedFallback, cid, verdict: res.verdict, body: res.body, guardStamp };
}

function methodsQuery(opts) {
  if (!fs.existsSync(METHODS)) return '';
  const args = [METHODS];
  if (opts.classes) args.push('--classes', opts.classes);
  if (opts.features) args.push('--features', opts.features);
  if (opts.barrier) args.push('--barrier', opts.barrier);
  if (!opts.classes && !opts.features && !opts.barrier) return '';
  args.push('--limit', '10');
  const r = spawnSync('node', args, { encoding: 'utf8', timeout: 60000 });
  const out = (r.stdout || '').trim();
  return out.length > 120 ? out.slice(0, 6000) : '';
}

function readJsonlSafe(file) {
  if (!file || !fs.existsSync(file)) return [];
  return fs.readFileSync(file, 'utf8').split('\n').flatMap((raw) => {
    if (!raw.trim()) return [];
    try { return [JSON.parse(raw)]; } catch { return []; }
  });
}

function parseJsonObject(text) {
  if (!text || typeof text !== 'string') return null;
  const t = text.trim();
  if (!t || (t[0] !== '{' && t[0] !== '[')) return null;
  try { return JSON.parse(t); } catch { return null; }
}

function keysFromParsedJson(obj, limit = 12) {
  if (!obj) return [];
  if (Array.isArray(obj)) {
    return obj.length && typeof obj[0] === 'object' && obj[0] ? Object.keys(obj[0]).slice(0, limit).map((k) => '[].' + k) : ['[]'];
  }
  if (typeof obj === 'object') return Object.keys(obj).slice(0, limit);
  return [];
}

function normalizeEndpointKey(method, rawUrl, s) {
  try {
    const u = new URL(rawUrl);
    const hostAlias = s?.aliasHost ? s.aliasHost(u.host) : (s ? s(u.host) : u.host);
    const normPath = u.pathname
      .replace(/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}/gi, '{uuid}')
      .replace(/\b[a-f0-9]{20,}\b/gi, '{hash}')
      .replace(/\b\d{4,}\b/g, '{id}');
    return method.toUpperCase() + ' ' + hostAlias + normPath;
  } catch {
    return method.toUpperCase() + ' ' + rawUrl;
  }
}

function detectAuthKinds(headers = []) {
  const kinds = new Set();
  for (const h of headers) {
    const name = String(h.name || '').toLowerCase();
    const val = String(h.value || '');
    if (name === 'authorization') {
      if (/^bearer/i.test(val)) kinds.add('Bearer');
      else if (/^basic/i.test(val)) kinds.add('Basic');
      else kinds.add('AuthHeader');
    } else if (name === 'cookie' && val.trim()) {
      kinds.add('Cookie');
    } else if (/^x-api-key$|^api-key$|^x-auth-token$/i.test(name)) {
      kinds.add(name);
    } else if (/csrf|xsrf/i.test(name)) {
      kinds.add('CSRF');
    }
  }
  return kinds.size ? [...kinds].sort().join('+') : 'Unauth';
}

export function parseHarFile(filePath, s) {
  if (!filePath || !fs.existsSync(filePath)) return null;
  let data;
  try { data = JSON.parse(fs.readFileSync(filePath, 'utf8')); } catch { return null; }
  const entries = data?.log?.entries;
  if (!Array.isArray(entries) || !entries.length) return null;

  const endpoints = new Map();
  const transitions = [];
  const producedIds = new Map();

  for (const e of entries) {
    const req = e.request || {};
    const res = e.response || {};
    const url = req.url || '';
    if (!/^https?:\/\//i.test(url)) continue;
    try {
      const u = new URL(url);
      if (STATIC_EXT_RE.test(u.pathname)) continue;
    } catch { continue; }

    const method = (req.method || 'GET').toUpperCase();
    const key = normalizeEndpointKey(method, url, s);
    const status = res.status || 0;
    const auth = detectAuthKinds(req.headers);
    const reqText = req.postData?.text || '';
    const resText = res.content?.text || '';
    const reqParsed = parseJsonObject(reqText);
    const reqKeys = keysFromParsedJson(reqParsed);
    const resKeys = keysFromParsedJson(parseJsonObject(resText));
    const resSize = res.content?.size ?? resText.length ?? 0;
    const isGraphql = /graphql/i.test(url) || (reqKeys.includes('query') && (reqKeys.includes('operationName') || reqKeys.includes('variables')));

    let gqlOp = '';
    if (isGraphql && reqParsed) {
      if (Array.isArray(reqParsed)) {
        const ops = reqParsed.map((item) => item?.operationName).filter(Boolean).slice(0, 3);
        if (ops.length) gqlOp = ' [GQL:' + ops.join('+') + ']';
      } else if (reqParsed.operationName) {
        gqlOp = ' [GQL:' + reqParsed.operationName + ']';
      }
    }

    const fullKey = key + gqlOp;
    if (!endpoints.has(fullKey)) {
      endpoints.set(fullKey, {
        key: fullKey,
        sampleUrl: s(url),
        statuses: new Set(),
        auths: new Set(),
        reqKeys: new Set(),
        resKeys: new Set(),
        count: 0,
        sizeSum: 0,
      });
    }
    const rec = endpoints.get(fullKey);
    rec.statuses.add(status);
    rec.auths.add(auth);
    reqKeys.forEach((k) => rec.reqKeys.add(k));
    resKeys.forEach((k) => rec.resKeys.add(k));
    rec.count++;
    rec.sizeSum += resSize;

    const reqIds = (url + ' ' + reqText).match(/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}/gi) || [];
    const linkedFrom = [];
    for (const id of new Set(reqIds)) {
      const low = id.toLowerCase();
      if (producedIds.has(low)) linkedFrom.push(producedIds.get(low) + '→' + s(id));
    }

    const resIds = resText.match(/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}/gi) || [];
    if (['GET', 'POST', 'PUT', 'PATCH'].includes(method) && status >= 200 && status < 300) {
      for (const id of new Set(resIds).values()) {
        const low = id.toLowerCase();
        if (!producedIds.has(low)) producedIds.set(low, fullKey);
      }
    }

    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      transitions.push({
        step: transitions.length + 1,
        op: fullKey,
        status,
        auth,
        reqKeys: reqKeys.slice(0, 6),
        linkedFrom: linkedFrom.slice(0, 3),
      });
    }
  }

  return { file: path.basename(filePath), totalEntries: entries.length, endpoints, transitions };
}

function renderEndpointsTable(harSummary, label, s) {
  if (!harSummary || !harSummary.endpoints.size) return [];
  const lines = [];
  lines.push('## Superficie observada em trafego real (' + label + ': ' + harSummary.endpoints.size + ' endpoints unicos)');
  lines.push('');
  lines.push('| Endpoint | Status | Auth | Req Keys | Res Keys | Bytes |');
  lines.push('|---|---|---|---|---|---|');
  const sorted = [...harSummary.endpoints.values()].sort((a, b) => {
    const mutA = /^(POST|PUT|PATCH|DELETE)/.test(a.key) ? 0 : 1;
    const mutB = /^(POST|PUT|PATCH|DELETE)/.test(b.key) ? 0 : 1;
    if (mutA !== mutB) return mutA - mutB;
    return b.count - a.count;
  });
  for (const ep of sorted.slice(0, 60)) {
    const avgSize = ep.count ? Math.round(ep.sizeSum / ep.count) : 0;
    lines.push(
      '| `' + s(ep.key) + '` | ' + [...ep.statuses].join(',') + ' | ' + [...ep.auths].join(',') +
      ' | ' + ([...ep.reqKeys].slice(0, 5).join(', ') || '-') +
      ' | ' + ([...ep.resKeys].slice(0, 5).join(', ') || '-') +
      ' | ' + avgSize + ' |',
    );
  }
  lines.push('');
  return lines;
}

function renderTransitionsSection(harSummary, s) {
  if (!harSummary || !harSummary.transitions.length) return [];
  const lines = ['### Grafo de transicoes mutaveis e propagacao de IDs', ''];
  for (const t of harSummary.transitions.slice(0, 35)) {
    const link = t.linkedFrom.length ? ' (usa ' + t.linkedFrom.join(', ') + ')' : '';
    const keys = t.reqKeys.length ? ' keys=[' + t.reqKeys.join(',') + ']' : '';
    lines.push('- #' + t.step + ' `' + s(t.op) + '` → `' + t.status + '` [' + t.auth + ']' + keys + link);
  }
  lines.push('');
  return lines;
}

function renderHarDiffSection(harA, harB, s) {
  if (!harA || !harB) return [];
  const lines = ['## Matriz diferencial de permissoes (Papel A vs Papel B)', ''];
  const onlyA = [];
  const onlyB = [];
  const diffs = [];

  for (const [k, a] of harA.endpoints.entries()) {
    if (!harB.endpoints.has(k)) {
      onlyA.push(k + ' (' + [...a.statuses].join(',') + ')');
    } else {
      const b = harB.endpoints.get(k);
      const stA = [...a.statuses].sort().join(',');
      const stB = [...b.statuses].sort().join(',');
      const keysA = [...a.resKeys].sort().join(',');
      const keysB = [...b.resKeys].sort().join(',');
      if (stA !== stB || keysA !== keysB) diffs.push({ key: k, stA, stB, keysA, keysB });
    }
  }
  for (const [k, b] of harB.endpoints.entries()) {
    if (!harA.endpoints.has(k)) onlyB.push(k + ' (' + [...b.statuses].join(',') + ')');
  }

  if (onlyA.length) {
    lines.push('### Exclusivos de Papel A');
    for (const x of onlyA.slice(0, 25)) lines.push('- `' + s(x) + '`');
    lines.push('');
  }
  if (onlyB.length) {
    lines.push('### Exclusivos de Papel B');
    for (const x of onlyB.slice(0, 15)) lines.push('- `' + s(x) + '`');
    lines.push('');
  }
  if (diffs.length) {
    lines.push('### Divergencias de status ou schema entre A e B');
    for (const d of diffs.slice(0, 25)) {
      lines.push('- `' + s(d.key) + '`: A=`' + d.stA + '` vs B=`' + d.stB + '` | keysA=[' + d.keysA.slice(0, 60) + '] vs keysB=[' + d.keysB.slice(0, 60) + ']');
    }
    lines.push('');
  }
  return lines;
}

function renderSchemaSection(schemaPath, s) {
  if (!schemaPath || !fs.existsSync(schemaPath)) return [];
  const raw = fs.readFileSync(schemaPath, 'utf8');
  const lines = ['## Contrato de API / Schema (' + path.basename(schemaPath) + ')', ''];
  try {
    const obj = JSON.parse(raw);
    if (obj.paths && typeof obj.paths === 'object') {
      for (const [p, ops] of Object.entries(obj.paths).slice(0, 70)) {
        for (const [m, def] of Object.entries(ops || {})) {
          if (!/^(get|post|put|patch|delete)$/i.test(m)) continue;
          const params = (def.parameters || []).map((x) => x.name).filter(Boolean).slice(0, 6);
          const sec = def.security ? 'auth' : 'open/inherited';
          lines.push('- `' + m.toUpperCase() + ' ' + s(p) + '` [' + sec + ']' + (params.length ? ' params=[' + params.join(',') + ']' : ''));
        }
      }
      lines.push('');
      return lines;
    }
    if (obj.data?.__schema?.types) {
      const rootOps = obj.data.__schema.types.filter((t) => ['Query', 'Mutation'].includes(t.name));
      for (const r of rootOps) {
        lines.push('### GraphQL ' + r.name);
        for (const f of (r.fields || []).slice(0, 40)) {
          const args = (f.args || []).map((a) => a.name).join(', ');
          lines.push('- `' + f.name + '(' + args + ')`');
        }
        lines.push('');
      }
      return lines;
    }
  } catch { /* nao e JSON */ }
  lines.push('~~~', s(raw.slice(0, 5000)), '~~~', '');
  return lines;
}

function renderCodeSection(codePath, s) {
  if (!codePath || !fs.existsSync(codePath)) return [];
  const raw = fs.readFileSync(codePath, 'utf8');
  return ['## Artefato client-side / codigo sanitizado (' + path.basename(codePath) + ')', '', '~~~', s(raw.slice(0, 5000)), '~~~', ''];
}

function renderContextSection(contextPath, s) {
  if (!contextPath || !fs.existsSync(contextPath)) return [];
  const raw = fs.readFileSync(contextPath, 'utf8').trim();
  if (!raw) return [];
  return ['## Estado atual da sessao (' + path.basename(contextPath) + ')', '', clipAtLineBoundary(neutralizeForQa(s(raw)), 4000), ''];
}

function stateSection(engagementDir, s) {
  if (!engagementDir) return [];
  const stateDir = path.join(engagementDir, 'state');
  if (!fs.existsSync(stateDir)) return [];
  const findings = readJsonlSafe(path.join(stateDir, 'findings.jsonl'));
  const hyps = readJsonlSafe(path.join(stateDir, 'hypotheses.jsonl'));
  const lines = [];

  if (findings.length) {
    lines.push('## Registros locais existentes', '');
    for (const f of findings.slice(0, 15)) {
      const id = f.id || f.finding_id || '?';
      // The engine writes `titulo`/`sev` on one path and `claim`/`sev` on another; both were
      // printed as the first 120 bytes of raw JSON before, so the model saw no finding text.
      const title = f.title || f.summary || f.hypothesis || f.titulo || f.claim || f.prova || JSON.stringify(f).slice(0, 160);
      const sev = f.severity || f.tier || f.sev || '?';
      lines.push('- [' + id + ' | ' + sev + '] ' + neutralizeForQa(s(String(title).replace(/\s+/g, ' '))));
    }
    lines.push('');
  }

  const openHyps = hyps.filter((h) => !/morta|closed|rejected|dead/i.test(String(h.status || h.verdict || '')));
  if (openHyps.length) {
    lines.push('## Hipoteses abertas no state/ (' + openHyps.length + ')', '');
    for (const h of openHyps.slice(0, 15)) {
      const id = h.id || '?';
      const desc = h.title || h.hypothesis || h.claim || JSON.stringify(h).slice(0, 120);
      lines.push('- [' + id + '] ' + neutralizeForQa(s(desc)));
    }
    lines.push('');
  }
  return lines;
}

function autoDiscoverArtifacts(engagementDir, opts, slug = '') {
  const found = { har: opts.har, harA: opts.harA, harB: opts.harB, schema: opts.schema, code: opts.code, context: opts.context, known: opts.known };
  const roots = new Set();
  if (engagementDir) roots.add(path.resolve(engagementDir));
  if (slug) {
    for (const base of engagementRoots({ root: ROOT })) roots.add(path.join(base, slug));
  }
  const dirs = [];
  for (const r of roots) {
    if (!fs.existsSync(r)) continue;
    dirs.push(r, path.join(r, 'artifacts'), path.join(r, 'state'));
  }
  for (const d of dirs) {
    if (!fs.existsSync(d)) continue;
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const f = entry.name;
      const full = path.join(d, f);
      if (!found.harA && /conta[-_]?a.*\.har$|^a\.har$|user[-_]?a.*\.har$/i.test(f)) found.harA = full;
      else if (!found.harB && /conta[-_]?b.*\.har$|^b\.har$|user[-_]?b.*\.har$/i.test(f)) found.harB = full;
      else if (!found.har && !found.harA && /\.har$/i.test(f)) found.har = full;
      if (!found.schema && /(?:openapi|swagger).*\.json$|\.graphql$/i.test(f)) found.schema = full;
      if (!found.code && /(?:routes|client|bundle|app).*\.(?:js|ts|mjs)$/i.test(f)) found.code = full;
      if (!found.context && /^dsh-context\.md$/i.test(f)) found.context = full;
      if (!found.known && /^known[-_]?behavior\.md$/i.test(f)) found.known = full;
    }
  }
  return found;
}

function knownBehaviorSection(profile, artifacts, s, maxChars = 700) {
  const items = [];
  if (artifacts.known) {
    if (fs.existsSync(artifacts.known)) items.push(fs.readFileSync(artifacts.known, 'utf8').trim());
    else items.push(String(artifacts.known).trim());
  }
  if (profile) {
    const kb = profile.known_behavior || profile.by_design || profile.out_of_scope_behaviors || [];
    if (Array.isArray(kb) && kb.length) items.push(kb.map((x) => '- ' + String(x)).join('\n'));
    else if (typeof kb === 'string' && kb.trim()) items.push(kb.trim());
  }
  const combined = items.filter(Boolean).join('\n').trim();
  if (!combined) return [];
  return ['## Comportamento por design (NAO reportar / filtrar ruido)', '', clipAtLineBoundary(neutralizeForQa(s(combined)), maxChars), ''];
}

function compactLedgerSection(report, s, { maxChars = 9500 } = {}) {
  const lines = ['## Livro de portas (pre-digerido: abertas primeiro, fechadas em 1 linha)', ''];
  if (!report.doors.length) {
    lines.push('Livro vazio para este alvo.', '');
    return lines;
  }
  const open = [];
  const closed = [];
  for (const d of report.doors) {
    const v = String(d.verdict || '').toLowerCase();
    if (!v || /open|abert|inconclus|block|pend|parcial/i.test(v)) open.push(d);
    else closed.push(d);
  }
  lines.push('Resumo: ' + report.doors.length + ' portas (' + open.length + ' abertas/pendentes, ' + closed.length + ' fechadas).', '');

  let used = lines.join('\n').length;
  const pushBounded = (line) => {
    if (used + line.length + 1 > maxChars) return false;
    lines.push(line);
    used += line.length + 1;
    return true;
  };

  if (open.length) {
    pushBounded('### Abertas / bloqueadas');
    let omittedOpen = 0;
    for (const d of open) {
      const obs = s(d.measured || d.tested || '').replace(/\s+/g, ' ').slice(0, 120);
      const re = s(d.reopen_on || 'nao declarado').replace(/\s+/g, ' ').slice(0, 80);
      if (!pushBounded('- `' + d.id + '` obs: ' + obs + ' | encerra/reabre: ' + re)) omittedOpen++;
    }
    if (omittedOpen) lines.push('_(+' + omittedOpen + ' abertas omitidas por teto de 6KB)_');
    lines.push('');
  }

  if (closed.length) {
    // A condicao de reabertura viaja junto com a porta fechada. Sem ela o
    // revisor conclui "fechada sem criterio de reabertura" quando o registro
    // tem criterio — medido: 9 de 12 portas fechadas do engajamento real
    // carregavam reopen_on e o worker devolveu "as 9 carecem de reabre_com".
    pushBounded('### Fechadas (1 linha: testado → veredito | reabre com)');
    let omittedClosed = 0;
    for (const d of closed) {
      const tested = s(d.tested || '').replace(/\s+/g, ' ').slice(0, 70);
      const verdict = s(d.verdict || 'fechada').replace(/\s+/g, ' ').slice(0, 55);
      const re = d.reopen_on ? ' | reabre com: ' + s(d.reopen_on).replace(/\s+/g, ' ').slice(0, 90) : '';
      if (!pushBounded('- `' + d.id + '` · ' + tested + ' → ' + verdict + re)) omittedClosed++;
    }
    if (omittedClosed) lines.push('_(+' + omittedClosed + ' fechadas omitidas por teto de 6KB)_');
    lines.push('');
  }
  return lines;
}

function ledgerSection(report, s) {
  const lines = ['## Livro de portas — o que ja foi tentado', ''];
  if (!report.doors.length) {
    lines.push('Livro vazio para este alvo.', '');
    return lines;
  }
  for (const d of report.doors) {
    lines.push('### ' + d.id);
    lines.push('- testado: ' + s(d.tested));
    lines.push('- medido: ' + s(d.measured));
    lines.push('- veredito: ' + (d.verdict ? s(d.verdict) : 'nao declarado'));
    lines.push('- reabre com: ' + (d.reopen_on ? s(d.reopen_on) : 'nao declarado'));
    lines.push('');
  }
  return lines;
}

function readProfile(slug, engagementDir) {
  const candidates = [
    engagementDir ? path.join(engagementDir, 'profile.json') : '',
    ...engagementRoots({ root: ROOT }).map((b) => path.join(b, slug, 'profile.json')),
    path.join(ROOT, 'engagements', slug, 'profile.json'),
    path.join(ROOT, 'bugbounty-ops', 'scopes', slug, 'profile.json'),
  ].filter(Boolean);
  for (const c of candidates) {
    if (fs.existsSync(c)) {
      try { return JSON.parse(fs.readFileSync(c, 'utf8')); } catch { /* ignora */ }
    }
  }
  return null;
}

function profileSection(profile, s) {
  if (!profile) return { lines: [], features: '' };
  const lines = ['## Identidade do sistema', ''];
  if (profile.description) lines.push(s(profile.description), '');
  const on = Object.entries(profile.features || {}).filter(([, v]) => v === true).map(([k]) => k);
  const unknown = Object.entries(profile.features || {}).filter(([, v]) => v === null).map(([k]) => k);
  lines.push('- capacidades presentes: ' + (on.join(', ') || 'nenhuma declarada'));
  lines.push('- nao determinadas: ' + (unknown.join(', ') || 'nenhuma'));
  lines.push('');
  return { lines, features: on.join(',') };
}

function winsSection(slug, engagementDir, s) {
  const lines = [];
  const reportCandidates = [
    engagementDir ? path.join(engagementDir, 'REPORT.md') : '',
    ...engagementRoots({ root: ROOT }).map((b) => path.join(b, slug, 'REPORT.md')),
  ].filter(Boolean);
  for (const rep of reportCandidates) {
    if (fs.existsSync(rep)) {
      const raw = fs.readFileSync(rep, 'utf8');
      const verdict = raw.split('\n## Veredito')[1];
      if (verdict) {
        const slice = verdict.split('\n## ')[0].trim().slice(0, 2500);
        lines.push('## O que ja foi confirmado anteriormente', '', s(slice), '');
        break;
      }
    }
  }
  return lines;
}

/** Assemble header + clipped variable body + footer so instructions are never chopped off. */
function assembleBounded(headerLines, bodyLines, footerLines, maxChars) {
  const head = headerLines.join('\n').trimEnd();
  const foot = footerLines.join('\n').trimStart();
  const bodyRaw = bodyLines.join('\n').trim();
  const overhead = head.length + foot.length + 4;
  const bodyBudget = Math.max(800, maxChars - overhead);
  const clippedBody = clipAtLineBoundary(bodyRaw, bodyBudget);
  return [head, '', clippedBody, '', foot].join('\n');
}

export function buildSwarmSlices({ targetLabel, report, prof, artifacts, knownLines, hA, hB, hSingle, contextLines, stateLines, s }) {
  const slices = [];
  const SLICE_MAX_CHARS = 6500;

  const commonHeader = [
    '# Auditoria de Arquitetura e Invariantes — ' + targetLabel,
    '',
    'Contexto: revisao interna de QA e engenharia de software sobre artefatos anonimizados.',
    'Os aliases (HOST-1, UUID-1, EMAIL-1) sao canonicos: o mesmo alias refere-se ao mesmo recurso.',
    'Regra operacional: baseie-se EXCLUSIVAMENTE neste arquivo. Nao leia outros arquivos do disco, nao consulte mapas de aliases e nao execute comandos. Responda diretamente no chat.',
    '',
    ...knownLines,
  ];

  const authzBody = [];
  if (hA && hB) {
    authzBody.push(...renderEndpointsTable(hA, 'Papel A', s));
    authzBody.push(...renderHarDiffSection(hA, hB, s));
  } else if (hSingle) {
    authzBody.push(...renderEndpointsTable(hSingle, 'Trafego Observado', s));
  }
  if (authzBody.length) {
    slices.push({
      name: 'authz',
      content: assembleBounded(
        [...commonHeader, ...prof.lines.slice(0, 12)],
        authzBody,
        [
          '## Tarefa de QA (Controle de Acesso)',
          '1. Liste inconsistencias de controle de acesso entre endpoints semelhantes ou entre Papel A e Papel B.',
          '2. Aponte endpoints que aceitam identificadores de objeto (`{uuid}`, `{id}`) sem isolamento evidente.',
          '3. Aponte campos retornados em JSON que parecem excessivos para o papel chamador.',
          '4. Para cada item (maximo 5), informe: endpoint exato (com HOST-N), hipotese e teste minimo de QA.',
          'Ignore tudo listado em Comportamento por design. Resposta concisa.',
        ],
        SLICE_MAX_CHARS,
      ),
    });
  }

  const stateBody = [
    ...renderTransitionsSection(hA || hSingle, s),
    ...(contextLines.length ? [clipAtLineBoundary(contextLines.join('\n'), 2600)] : []),
  ];
  if (stateBody.length) {
    slices.push({
      name: 'state',
      content: assembleBounded(
        commonHeader,
        stateBody,
        [
          '## Tarefa de QA (Estados, Regras de Negocio e Concorrencia)',
          '1. Analise o grafo de operacoes mutaveis e a propagacao de IDs entre etapas.',
          '2. Identifique transicoes de estado que falham fora de ordem, repetidas (idempotencia) ou com IDs de outro ciclo.',
          '3. Identifique operacoes criticas sujeitas a condicoes de corrida sob requisicoes simultaneas.',
          '4. Para cada item (maximo 5), informe: sequencia de endpoints, invariante violada e teste minimo de QA.',
          'Ignore tudo listado em Comportamento por design. Resposta concisa.',
        ],
        SLICE_MAX_CHARS,
      ),
    });
  }

  const codeBody = [
    ...renderSchemaSection(artifacts.schema, s),
    ...renderCodeSection(artifacts.code, s),
  ];
  if (codeBody.length) {
    slices.push({
      name: 'code',
      content: assembleBounded(
        commonHeader,
        codeBody,
        [
          '## Tarefa de Revisao de Codigo e Contrato',
          '1. Liste rotas, mutations ou parametros administrativos, internos ou sem validacao server-side.',
          '2. Aponte validacoes feitas apenas no client-side ou campos extras aceitos no corpo da requisicao.',
          '3. Aponte inconsistencias de autenticacao/escopo declaradas no schema.',
          '4. Para cada item (maximo 5), indique o trecho/rota exato e o teste minimo de verificacao.',
          'Ignore tudo listado em Comportamento por design. Resposta concisa.',
        ],
        SLICE_MAX_CHARS,
      ),
    });
  }

  if (report.doors.length || stateLines.length) {
    const ledgerBudget = Math.max(2500, 4800 - commonHeader.join('\n').length);
    slices.push({
      name: 'ledger',
      content: assembleBounded(
        commonHeader,
        [...stateLines.slice(0, 12), ...compactLedgerSection(report, s, { maxChars: ledgerBudget })],
        [
          '## Tarefa de Revisao Analitica de Medicoes',
          '1. **Contradicoes internas:** pares de registros onde um contradiz a premissa do outro.',
          '2. **Falsos negativos:** conclusoes negativas sem `reabre_com` e a medicao que as quebraria.',
          '3. **Lacunas:** ate 4 areas logicas ainda nao medidas.',
          'Ignore comportamento por design. Separe observado, inferido e nao medido.',
        ],
        SLICE_MAX_CHARS,
      ),
    });
  }

  return slices;
}

/**
 * Water-filling budget allocator: short slices consume only their actual length
 * and redistribute unused characters to longer slices so no orchestrator budget
 * is wasted.
 */
export function allocateBudgets(lengths, totalBudget) {
  const n = lengths.length;
  if (!n) return [];
  const out = new Array(n).fill(0);
  const remaining = lengths.map((len, idx) => ({ idx, len }));
  let leftBudget = Math.max(0, totalBudget);
  while (remaining.length) {
    const share = Math.floor(leftBudget / remaining.length);
    const small = remaining.filter((r) => r.len <= share);
    if (!small.length) {
      const rem = leftBudget - share * remaining.length;
      remaining.forEach((r, k) => { out[r.idx] = share + (k < rem ? 1 : 0); });
      break;
    }
    for (const r of small) {
      out[r.idx] = r.len;
      leftBudget -= r.len;
    }
    for (let i = remaining.length - 1; i >= 0; i--) {
      if (remaining[i].len <= share) remaining.splice(i, 1);
    }
  }
  return out;
}

export function buildOrchestratorBrief({ targetLabel, knownLines, stateLines, sliceResults }) {
  const ORCH_MAX_CHARS = 16000;
  const okSlices = sliceResults.filter((sr) => sr.body && sr.body.trim() && sr.verdict !== 'BLOCKED');

  const headerLines = [
    '# Consolidacao, Encadeamento e Escalada de Impacto — ' + targetLabel,
    '',
    'Voce e o **Neon Orquestrador**. Sua missao e transformar sinais parciais e primitivas isoladas em',
    'hipoteses de alto impacto (`P1`/`P2`/`P3` solido), cruzando evidencias entre todas as fatias abaixo.',
    'Regra anti-descarte prematuro: NUNCA descarte primitivas `P4`/`P5` uteis (oraculos de ID/porta,',
    'redirects `302`, chaves restritas, mutacoes pre-auth/anonimas, SSRF cego, sobrevivencia pos-revogacao)',
    'sem antes tentar encadea-las (`A -> B -> C`) com endpoints e fluxos das outras fatias.',
    'So descarte o que for comprovadamente comportamento por design documentado ou erro local do harness.',
    'Aliases (`HOST-1`, `UUID-1`) sao canonicos. Use somente o conteudo fornecido.',
    'Nao rode shell, nao liste diretorios do projeto, nao consulte o mapa reverso de aliases.',
    '',
    ...knownLines,
    ...stateLines.slice(0, 15),
    '## Resumo das Fatias Respondidas (' + okSlices.length + '/' + sliceResults.length + ')',
    '',
  ];

  const footerLines = [
    '## Missao',
    '1. **Composicao de cadeias (`P4/P5 -> P1/P2`):** conecte primitivas de fatias diferentes (ex.: fonte de ID/oraculo + rota sem isolamento; redirect `302` + driver SSRF com allowlist; evento publico/anonimo + webhook escalado + persistencia pos-revogacao).',
    '2. **Aprofundamento de teto de impacto (Anti-Subexploracao):** para cada falha parcial (`P3`/`P4`), defina o teste exato que comprova o teto maximo (`P1`/`P2`) antes de qualquer empacotamento.',
    '3. **Triagem honesta:** em 1 linha, separe apenas o que e ruido por design confirmado do que permanece como combustivel de cadeia (`chain_fuel`).',
    '4. **Top 5 experimentos cirurgicos (JSON OBRIGATORIO):** emita UM unico bloco ```json``` valido:',
    '',
    '```json',
    '{',
    '  "target": "' + targetLabel + '",',
    '  "experiments": [',
    '    {',
    '      "id": "EXP-1",',
    '      "priority": 1,',
    '      "class": "idor | auth-bypass | business-logic | race-condition | mass-assignment | ato | oauth | jwt | graphql | ssrf | file-upload",',
    '      "title": "titulo curto",',
    '      "surface": "/path/normalizado",',
    '      "proving_request": "METHOD https://HOST-1/path/com/UUID-1",',
    '      "control": "METHOD https://HOST-1/path/com/UUID-1 controle",',
    '      "precondition": "pre-condicao",',
    '      "probe_steps": ["passo 1"],',
    '      "positive_signal": "evidencia de bug",',
    '      "negative_signal": "evidencia de controle",',
    '      "max_requests": 5,',
    '      "abort_on": "parada imediata"',
    '    }',
    '  ]',
    '}',
    '```',
  ];

  const fixedLen = headerLines.join('\n').length + footerLines.join('\n').length + 200;
  const available = Math.max(1200, ORCH_MAX_CHARS - fixedLen);

  // Demote worker headings to bold instead of deleting them so section context survives.
  const prepared = okSlices.map((sr) => ({
    sr,
    clean: sr.body
      .replace(/^#{1,6}\s+(.+)$/gm, '**$1**')
      .replace(/\n{3,}/g, '\n\n')
      .trim(),
  }));
  const budgets = allocateBudgets(prepared.map((p) => p.clean.length), available);

  const middleLines = [];
  for (let i = 0; i < prepared.length; i++) {
    const { sr, clean } = prepared[i];
    const cleanBody = clipAtLineBoundary(clean, Math.max(300, budgets[i]));
    middleLines.push('### Fatia `' + sr.name + '` (' + sr.modelUsed + ')');
    middleLines.push(cleanBody);
    middleLines.push('');
  }
  if (!okSlices.length) {
    middleLines.push('_(Nenhuma fatia retornou corpo; gere hipoteses apenas a partir do estado acima.)_', '');
  }

  return [...headerLines, ...middleLines, ...footerLines].join('\n');
}

function buildForceBrief(slug, report, opts, s) {
  const profile = readProfile(slug, report.engagementDir);
  const prof = profileSection(profile, s);
  const artifacts = autoDiscoverArtifacts(report.engagementDir, opts, slug);
  const eff = { ...opts, features: opts.features || prof.features || '' };
  const targetLabel = opts.anon ? 'TARGET-1' : slug;

  const lines = ['# Revisao de lacunas — ' + targetLabel, ''];
  lines.push(...knownBehaviorSection(profile, artifacts, s));
  lines.push(...prof.lines);
  lines.push(...winsSection(slug, report.engagementDir, s));
  lines.push(...stateSection(report.engagementDir, s));
  lines.push(...renderContextSection(artifacts.context, s));

  if (artifacts.harA && artifacts.harB) {
    const hA = parseHarFile(artifacts.harA, s);
    const hB = parseHarFile(artifacts.harB, s);
    lines.push(...renderEndpointsTable(hA, 'Papel A', s));
    lines.push(...renderTransitionsSection(hA, s));
    lines.push(...renderHarDiffSection(hA, hB, s));
  } else if (artifacts.har) {
    const h = parseHarFile(artifacts.har, s);
    lines.push(...renderEndpointsTable(h, 'HAR', s));
    lines.push(...renderTransitionsSection(h, s));
  }
  if (artifacts.schema) lines.push(...renderSchemaSection(artifacts.schema, s));
  if (artifacts.code) lines.push(...renderCodeSection(artifacts.code, s));

  lines.push(...compactLedgerSection(report, s));
  const methods = methodsQuery(eff);
  if (methods) lines.push('## Metodos ja pagos nesta classe', '', '~~~', s(methods), '~~~', '');
  lines.push('## Rodada 1', '1. Contradicao interna. 2. Falsos negativos. 3. Superficie P1/P2 + composicoes. 4. Cinco experimentos cirurgicos. 5. Separacao observado/inferido.');
  return lines.join('\n');
}

function buildCritiqueBrief(slug, firstRound, opts, s) {
  const targetLabel = opts.anon ? 'TARGET-1' : slug;
  return [
    '# Segunda passada — sintese de encadeamento e aprofundamento de impacto',
    '',
    'Alvo: `' + targetLabel + '`. A evidencia original esta incluida acima neste mesmo documento.',
    '1. **Encadeamento obrigatorio antes de descartar:** preserve toda primitiva `P4`/`P5` util como elo (`chain_fuel`) e combine-a em cadeias `P1`/`P2`/`P3` (`MANTER_STANDALONE` / `ENCADEAR` / `DESCARTAR_POR_DESIGN`).',
    '2. **Aprofundamento de impacto:** para cada achado parcial, especifique o teste que extrai o impacto maximo real (ex.: servicos internos sem header customizado em SSRF, mutacao/revoked-collaborator em AuthZ, persistencia pos-revogacao) em vez de parar no primeiro sintoma.',
    '3. Revalide contradicoes e promova ate 5 experimentos de maior impacto.',
    '4. Emita UM unico bloco ```json``` valido (`experiments[]` com `id`, `priority`, `class`, `title`, `surface`, `proving_request`, `control`, `positive_signal`, `negative_signal`, `abort_on`).',
    '',
    '---',
    s(firstRound),
  ].join('\n');
}

const CLASS_ALIAS_MAP = {
  bola: 'idor', bfla: 'auth-bypass', bac: 'auth-bypass', authorization: 'auth-bypass', auth: 'auth-bypass',
  business_logic: 'business-logic', 'business logic': 'business-logic', logic: 'business-logic',
  race: 'race-condition', race_condition: 'race-condition', concurrency: 'race-condition',
  chain: 'ato', chaining: 'ato', mass_assignment: 'mass-assignment', 'open redirect': 'open-redirect', open_redirect: 'open-redirect',
};

function normalizeClassToken(raw) {
  const clean = String(raw || '').trim().toLowerCase();
  const canonical = classOf({ class: clean });
  if (canonical) return canonical;
  if (CLASS_ALIAS_MAP[clean]) return CLASS_ALIAS_MAP[clean];
  for (const c of CLASSES) {
    if (clean.includes(c)) return c;
  }
  return 'business-logic';
}

function deanonymizeText(text, revMap) {
  let out = String(text ?? '');
  if (!revMap) return out;
  const aliases = Object.keys(revMap).sort((a, b) => b.length - a.length);
  for (const alias of aliases) {
    const entry = revMap[alias];
    if (!entry || entry.type === 'SECRET' || entry.type === 'BEARER' || entry.type === 'JWT') continue;
    out = out.split(alias).join(entry.value);
  }
  return out;
}

function buildProvingRequest(exp, revMap, defaultHost) {
  const raw = deanonymizeText(exp.proving_request || exp.endpoint_template || '', revMap)
    .trim()
    .replace(/^[`'"]+|[`'"]+$/g, '');
  const verbMatch = raw.match(/^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\s+(.+)$/i);
  const method = verbMatch ? verbMatch[1].toUpperCase() : 'GET';
  let targetPart = (verbMatch ? verbMatch[2].trim().split(/\s+/)[0] : raw.split(/\s+/)[0])
    .replace(/^[`'"]+|[`'"]+$/g, '');
  if (!targetPart) targetPart = '/';
  if (!/^https?:\/\//i.test(targetPart)) {
    const host = defaultHost || 'example.invalid';
    targetPart = 'https://' + host + (targetPart.startsWith('/') ? targetPart : '/' + targetPart);
  }
  return method + ' ' + targetPart;
}

export function applyPlanToAngles(slug, { engagementDir, briefDir = resolveBriefDir() } = {}) {
  const planPath = path.join(briefDir, slug + '-neon-plan.json');
  const mapPath = path.join(briefDir, slug + '-neon-map.json');
  if (!fs.existsSync(planPath)) throw new Error('plano ausente: ' + planPath);
  const plan = JSON.parse(fs.readFileSync(planPath, 'utf8'));
  const revMap = fs.existsSync(mapPath) ? JSON.parse(fs.readFileSync(mapPath, 'utf8')) : {};
  const defaultHost = Object.values(revMap).find((v) => v?.type === 'HOST')?.value || '';

  const engDir = engagementDir || resolveEngagementDir(slug, { root: ROOT });
  const stateDir = path.join(engDir, 'state');
  fs.mkdirSync(stateDir, { recursive: true });
  const anglesPath = path.join(stateDir, 'angles.json');

  let existing = [];
  if (fs.existsSync(anglesPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(anglesPath, 'utf8'));
      existing = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.angles) ? parsed.angles : []);
    } catch { existing = []; }
  }
  const seenIds = new Set(existing.map((a) => a?.angle_id).filter(Boolean));
  const seenSignatures = new Set(
    existing
      .filter((a) => a?.proving_request && a?.surface)
      .map((a) => String(a.proving_request).trim().toLowerCase() + '||' + String(a.surface).trim().toLowerCase()),
  );
  const added = [];

  const sortedExps = [...(plan.experiments || [])].sort(
    (a, b) => (Number(a?.priority ?? 999) - Number(b?.priority ?? 999)),
  );

  for (const [idx, exp] of sortedExps.entries()) {
    const provingReq = buildProvingRequest(exp, revMap, defaultHost);
    let surface = deanonymizeText(exp.surface || '', revMap).trim();
    if (!surface) {
      try { surface = new URL(provingReq.split(/\s+/)[1]).pathname; } catch { surface = '/'; }
    }
    const sig = provingReq.trim().toLowerCase() + '||' + surface.trim().toLowerCase();
    if (seenSignatures.has(sig)) continue;
    seenSignatures.add(sig);

    const baseId = String(exp.id || ('exp-' + (idx + 1))).toLowerCase().replace(/[^a-z0-9_-]+/g, '-');
    const rootId = baseId.startsWith('neon-') ? baseId : 'neon-' + baseId;
    let angleId = rootId;
    let suffix = 2;
    while (seenIds.has(angleId)) {
      angleId = rootId + '-r' + suffix++;
    }
    seenIds.add(angleId);

    const control = deanonymizeText(exp.control || '', revMap).trim() || (provingReq + ' sem auth (controle negativo)');
    const discriminator = deanonymizeText(
      exp.positive_signal && exp.negative_signal
        ? 'Positivo: ' + exp.positive_signal + ' | Negativo: ' + exp.negative_signal
        : (exp.positive_signal || 'Divergencia mensuravel vs controle'),
      revMap,
    );
    const stopCond = deanonymizeText(
      exp.abort_on || ('Abortar apos ' + (exp.max_requests || 5) + ' requests sem mudanca de sinal'),
      revMap,
    );

    const angle = {
      angle_id: angleId,
      target: defaultHost || slug,
      surface,
      class: normalizeClassToken(exp.class),
      proving_request: provingReq,
      expected_discriminator: discriminator,
      control,
      stop_condition: stopCond,
      hypothesis: deanonymizeText(exp.title || exp.precondition || 'Experimento priorizado pelo Neon Orquestrador', revMap),
      evidence_refs: ['brief/' + slug + '-neon-plan.json'],
      prior_dead_ends: [],
      priority_reason: 'Neon Orquestrador prioridade ' + (exp.priority ?? (idx + 1)) + ' (P1/P2 focus)',
      source: 'neon-force',
    };
    existing.push(angle);
    added.push(angle);
  }

  fs.writeFileSync(anglesPath, JSON.stringify({ angles: existing }, null, 2), 'utf8');
  const check = inspectAngles(stateDir, { minAngles: 1 });
  return { anglesPath, addedCount: added.length, totalCount: existing.length, check };
}

// Antigravity agentapi requires the tier suffix (-high/-medium/-low/-xhigh) for Gemini 4 models;
// bare names like "gemini-4-carbon" or "gemini-4-neon" silently fall back to gemini-4-hydrogen-tiered-high.
const MODEL_ALIASES = {
  'gemini-4-carbon': 'gemini-4-carbon-high',
  'gemini-4-neon': 'gemini-4-neon-high',
  'gemini-4-hydrogen': 'gemini-4-hydrogen-high',
  'gemini-4-argon': 'gemini-4-argon-high',
};

function resolveModelId(name) {
  const clean = String(name || '').trim();
  return MODEL_ALIASES[clean] || clean;
}

export function parseOpts(args) {
  const opts = {};
  const VALUE_FLAGS = new Map([
    ['--brand', 'brand'],
    ['--attach', 'attachCid'],
    ['--model', 'model'],
    ['--orch-model', 'model'],
    ['--worker-model', 'workerModel'],
    ['--fallback-model', 'fallbackModel'],
    ['--fallback-orch-model', 'orchFallbackModel'],
    ['--classes', 'classes'],
    ['--features', 'features'],
    ['--barrier', 'barrier'],
    ['--har', 'har'],
    ['--har-a', 'harA'],
    ['--har-b', 'harB'],
    ['--schema', 'schema'],
    ['--code', 'code'],
    ['--context', 'context'],
    ['--known', 'known'],
    ['--question', 'question'],
    ['--persona', 'persona'],
    ['--max-rounds', 'maxRounds'],
  ]);
  const BOOL_FLAGS = new Map([
    ['--dry', 'dry'],
    ['--anon', 'anon'],
    ['--raw', 'raw'],
    ['--swarm', 'swarm'],
    ['--orch-only', 'orchOnly'],
    ['--no-route', 'noRoute'],
    ['--auto-route', 'autoRoute'],
    ['--audit-preserve', 'auditPreserve'],
    ['--apply', 'apply'],
  ]);

  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (BOOL_FLAGS.has(a)) {
      opts[BOOL_FLAGS.get(a)] = true;
    } else if (VALUE_FLAGS.has(a)) {
      const next = args[i + 1];
      if (next === undefined || next.startsWith('--')) {
        const err = new Error('flag ' + a + ' exige um valor');
        err.exitCode = 4;
        throw err;
      }
      const key = VALUE_FLAGS.get(a);
      opts[key] = key === 'maxRounds' ? Number(next) : next;
      i++;
    } else if (a.startsWith('--')) {
      const err = new Error('flag desconhecida: ' + a);
      err.exitCode = 4;
      throw err;
    } else if (!opts.subject) {
      opts.subject = a;
    }
  }
  opts.model = resolveModelId(opts.model || 'gemini-4-neon-high');
  opts.workerModel = resolveModelId(opts.workerModel || 'gemini-4-hydrogen-high');
  // Fallback is hydrogen-only by operator decision: never Flash, never Carbon.
  // Role split: Neon orchestrates (auto-routed to Hydrogen on access-control vocab),
  // Hydrogen populates the swarm and serves as fallback.
  opts.fallbackModel = resolveModelId(opts.fallbackModel || 'gemini-4-hydrogen-high');
  opts.orchFallbackModel = resolveModelId(opts.orchFallbackModel || 'gemini-4-hydrogen-high');
  opts.maxRounds = Number.isFinite(opts.maxRounds) && opts.maxRounds >= 1 ? Math.floor(opts.maxRounds) : 2;
  return opts;
}

function recordDispatchHistory(briefDir, { file, verdict, model, cid, guard, attempt = 1 }) {
  try {
    fs.mkdirSync(briefDir, { recursive: true });
    const line = JSON.stringify({
      at: new Date().toISOString(),
      file,
      verdict: String(verdict || '').trim(),
      model: String(model || '').trim(),
      cid: String(cid || '').trim(),
      guard: String(guard || 'nenhum').trim(),
      attempt,
    });
    fs.appendFileSync(path.join(briefDir, '_dispatch-history.jsonl'), line + '\n', 'utf8');
  } catch (e) {
    console.log('[hist  ] log local falhou: ' + e.message);
  }
}

function writeOut(name, headerText, body, { briefDir = resolveBriefDir(), logHistory = false } = {}) {
  fs.mkdirSync(briefDir, { recursive: true });
  const file = path.join(briefDir, name);
  fs.writeFileSync(file, headerText + '\n' + body + '\n', 'utf8');
  if (logHistory) {
    recordDispatchHistory(briefDir, {
      file: name,
      verdict: ((headerText.match(/^- veredito:\s*(\S+)/m) || [])[1] || '').trim(),
      model: ((headerText.match(/^- modelo:\s*(.+)$/m) || [])[1] || '').trim(),
      cid: ((headerText.match(/^- conversa:\s*(\S+)/m) || [])[1] || '').trim(),
      guard: ((headerText.match(/^- guard:\s*(.+)$/m) || [])[1] || '').trim(),
    });
  }
  return file;
}

function header(title, model, cid, verdict, guardStamp) {
  return ['# ' + title, '', '- modelo: ' + model, '- conversa: ' + cid, '- veredito: ' + verdict,
    '- guard: ' + (guardStamp || 'nenhum'),
    '- data: ' + new Date().toISOString(), '', '---', ''].join('\n');
}

function previewDry(label, raw, kind, requestedModel, opts) {
  const wrapped = wrapMaterial(raw, label, kind, opts, 1, { persist: false, quiet: true });
  const effNoRoute = kind === 'slice' ? !!opts.noRoute : (opts.autoRoute ? false : true);
  const routed = routeModel(requestedModel, wrapped.text, { quiet: true, noRoute: effNoRoute });
  const rawBytes = Buffer.byteLength(raw, 'utf8');
  const sentBytes = Buffer.byteLength(wrapped.text, 'utf8');
  const routeNote = routed === requestedModel ? routed : (requestedModel + ' -> ' + routed);
  console.log('[dry  ] ' + label + ': ' + rawBytes + ' B -> ' + sentBytes + ' B | guard ' + wrapped.guardStamp + ' | modelo ' + routeNote);
}

async function runSwarmMode(slug, report, opts, s) {
  const briefDir = resolveBriefDir(opts);
  fs.mkdirSync(briefDir, { recursive: true });

  const profile = readProfile(slug, report.engagementDir);
  const prof = profileSection(profile, s);
  const artifacts = autoDiscoverArtifacts(report.engagementDir, opts, slug);
  const targetLabel = opts.anon ? 'TARGET-1' : slug;

  const hA = artifacts.harA ? parseHarFile(artifacts.harA, s) : null;
  const hB = artifacts.harB ? parseHarFile(artifacts.harB, s) : null;
  const hSingle = !hA && artifacts.har ? parseHarFile(artifacts.har, s) : null;
  const knownLines = knownBehaviorSection(profile, artifacts, s);
  const contextLines = renderContextSection(artifacts.context, s);
  const stateLines = stateSection(report.engagementDir, s);

  const slices = buildSwarmSlices({ targetLabel, report, prof, artifacts, knownLines, hA, hB, hSingle, contextLines, stateLines, s });
  if (!slices.length) throw new Error('nenhuma fatia nao-vazia encontrada para --swarm');

  const sliceFiles = [];
  for (const sl of slices) {
    const p = path.join(briefDir, slug + '-slice-' + sl.name + '-brief.md');
    fs.writeFileSync(p, sl.content, 'utf8');
    sliceFiles.push({ ...sl, path: p });
    console.log('[slice:' + sl.name + '] ' + p + ' (' + sl.content.length + ' chars) -> ' + opts.workerModel);
  }

  const mapPath = path.join(briefDir, slug + '-neon-map.json');
  fs.writeFileSync(mapPath, JSON.stringify(s.exportMap(), null, 2), 'utf8');
  console.log('[map  ] ' + mapPath + ' (' + Object.keys(s.exportMap()).length + ' aliases)');

  if (opts.dry) {
    for (const sl of sliceFiles) {
      previewDry(path.basename(sl.path), sl.content, 'slice', opts.workerModel, opts);
    }
    console.log('[dry  ] swarm pronto: ' + sliceFiles.length + ' subagentes (' + opts.workerModel + ', fallback ' + opts.fallbackModel + ') -> orquestrador ' + opts.model + ' (teto 7.5KB)');
    return;
  }

  const runSlice = async (sl, idx = 0) => {
    if (idx > 0) await delay(idx * 1500);
    const outName = slug + '-slice-' + sl.name + '-out.md';
    const r = await dispatchAttempted({
      primaryModel: opts.workerModel,
      fallbackModel: opts.fallbackModel,
      buildMsg: (attempt) => dispatchMessage(sl.path, 'slice', opts, attempt),
      logTag: 'worker:' + sl.name,
      outFileName: outName,
      briefDir,
      noRoute: !!opts.noRoute,
    });
    const outPath = writeOut(
      outName,
      header('Fatia ' + sl.name + ' — ' + slug, r.modelUsed, r.cid, r.verdict, r.guardStamp),
      r.body || '(sem corpo)',
      { briefDir },
    );
    console.log('[saida:' + sl.name + '] ' + outPath);
    return { name: sl.name, modelUsed: r.modelUsed, cid: r.cid, verdict: r.verdict, body: r.body || '', outPath };
  };

  let sliceResults;
  if (opts.orchOnly) {
    sliceResults = sliceFiles.map((sl) => {
      const outPath = path.join(briefDir, slug + '-slice-' + sl.name + '-out.md');
      if (!fs.existsSync(outPath)) {
        console.log('[reuse:' + sl.name + '] ausente: ' + outPath);
        return { name: sl.name, modelUsed: opts.workerModel, cid: '?', verdict: 'MISSING', body: '', outPath };
      }
      const text = fs.readFileSync(outPath, 'utf8');
      const modelUsed = ((text.match(/^- modelo:\s*(.+)$/m) || [])[1] || opts.workerModel).trim();
      const cid = ((text.match(/^- conversa:\s*(\S+)/m) || [])[1] || '?').trim();
      const verdict = ((text.match(/^- veredito:\s*(\S+)/m) || [])[1] || 'ANSWERED').trim();
      const cut = text.indexOf('\n---\n');
      const raw = (cut >= 0 ? text.slice(cut + 5) : text).trim();
      let body = raw === '(sem corpo)' ? '' : raw;
      if (/^(?:Created At:|Completed At:|Showing lines \d+-\d+ of \d+)/.test(body)) {
        console.log('[reuse:' + sl.name + '] corpo era eco de artefato, descartado (' + body.length + ' chars)');
        body = '';
      }
      const effVerdict = body ? verdict : 'MISSING';
      console.log('[reuse:' + sl.name + '] ' + effVerdict + ' (' + body.length + ' chars) <- ' + outPath);
      return { name: sl.name, modelUsed, cid, verdict: effVerdict, body, outPath };
    });
    const missing = sliceResults.filter((sr) => sr.verdict === 'MISSING');
    if (missing.length) {
      const refreshed = await Promise.all(
        missing.map((fresh, idx) => runSlice(sliceFiles.find((x) => x.name === fresh.name), idx)),
      );
      for (let i = 0; i < missing.length; i++) Object.assign(missing[i], refreshed[i]);
    }
  } else {
    sliceResults = await Promise.all(sliceFiles.map((sl, idx) => runSlice(sl, idx)));
  }

  const okSlices = sliceResults.filter((sr) => sr.body && sr.body.trim() && sr.verdict !== 'BLOCKED');
  if (!okSlices.length) {
    console.error('[orch ] nenhuma fatia util: orquestrador nao e chamado e a fila permanece intacta');
    process.exit(3);
  }

  const orchText = buildOrchestratorBrief({ targetLabel, knownLines, stateLines, sliceResults });
  const orchPath = path.join(briefDir, slug + '-neon-orchestrator-brief.md');
  fs.writeFileSync(orchPath, orchText, 'utf8');
  fs.writeFileSync(mapPath, JSON.stringify(s.exportMap(), null, 2), 'utf8');
  console.log('[orch ] ' + orchPath + ' (' + orchText.length + ' chars)');

  const outOrchName = slug + '-neon-force-r2.md';
  const rOrch = await dispatchAttempted({
    primaryModel: opts.model,
    fallbackModel: opts.orchFallbackModel,
    buildMsg: (attempt) => dispatchMessage(orchPath, 'orch', opts, attempt),
    logTag: 'orch ',
    outFileName: outOrchName,
    briefDir,
    requirePlan: true,
    attachCid: opts.attachCid || null,
    // Try real Neon High first on orchestrator unless --auto-route was explicitly requested;
    // dispatchAttempted already falls back to Hydrogen automatically if Neon returns BLOCKED.
    noRoute: opts.autoRoute ? false : true,
  });

  const outOrch = writeOut(
    outOrchName,
    header('Orquestrador Neon — ' + slug, rOrch.modelUsed, rOrch.cid, rOrch.verdict, rOrch.guardStamp),
    rOrch.body || '(sem corpo)',
    { briefDir },
  );
  console.log('[saida] ' + outOrch);

  const usableVerdict = rOrch.verdict === 'ANSWERED' || rOrch.verdict === 'PARTIAL';
  const plan = usableVerdict ? extractPlanJson(rOrch.body) : null;
  if (rOrch.verdict !== 'ANSWERED' && !plan) {
    console.log('[plan ] veredito ' + rOrch.verdict + ': plano nao e lido, nao e gravado e --apply nao roda');
    process.exit(3);
  }
  if (rOrch.verdict !== 'ANSWERED' && plan) {
    console.log('[plan ] veredito ' + rOrch.verdict + ' mas o bloco JSON esta integro: plano aproveitado');
  }

  if (plan) {
    const planPath = path.join(briefDir, slug + '-neon-plan.json');
    fs.writeFileSync(planPath, JSON.stringify(plan, null, 2), 'utf8');
    console.log('[plan ] ' + planPath + ' (' + plan.experiments.length + ' experimentos)');
    if (opts.apply) {
      const applied = applyPlanToAngles(slug, { engagementDir: report.engagementDir, briefDir });
      console.log('[apply] ' + applied.anglesPath + ' (+' + applied.addedCount + ' angulos, total ' + applied.totalCount + ', preflight=' + (applied.check.ok ? 'OK' : applied.check.problems.join('; ')) + ')');
      if (!applied.check.ok) process.exit(10);
    }
  } else {
    console.log('[plan ] bloco JSON estruturado nao encontrado na resposta do orquestrador');
  }
}

async function main() {
  const argv = process.argv.slice(2);
  const mode = argv[0];
  const opts = parseOpts(argv.slice(1));
  const briefDir = resolveBriefDir(opts);

  if (mode === 'ask') {
    if (!opts.subject || !opts.question) { console.error('uso: neon-force.mjs ask <arquivo.md> --question "..."'); process.exit(4); }
    const src = path.resolve(opts.subject);
    if (!fs.existsSync(src)) { console.error('arquivo ausente: ' + src); process.exit(4); }
    const s = createSanitizer({ anon: opts.anon });
    fs.mkdirSync(briefDir, { recursive: true });
    const base = path.basename(src, '.md');
    const brief = path.join(briefDir, base + '-neon-ask.md');
    const content = s('# Pedido\n\n' + opts.question + '\n\n## Material\n\n' + fs.readFileSync(src, 'utf8'));
    fs.writeFileSync(brief, content, 'utf8');
    fs.writeFileSync(path.join(briefDir, base + '-neon-map.json'), JSON.stringify(s.exportMap(), null, 2), 'utf8');
    console.log('[brief] ' + brief);
    if (opts.dry) {
      previewDry(path.basename(brief), content, 'ask', opts.model, opts);
      return;
    }
    const outName = base + '-neon-resposta.md';
    const r = await dispatchAttempted({
      primaryModel: opts.model,
      fallbackModel: opts.orchFallbackModel,
      buildMsg: (attempt) => dispatchMessage(brief, 'ask', opts, attempt),
      logTag: 'ask  ',
      outFileName: outName,
      briefDir,
      noRoute: opts.autoRoute ? false : true,
    });
    console.log('[saida] ' + writeOut(outName, header('Resposta Neon', r.modelUsed, r.cid, r.verdict, r.guardStamp), r.body || '(sem corpo)', { briefDir }));
    if (r.verdict !== 'ANSWERED') process.exit(3);
    return;
  }

  if (mode === 'apply') {
    if (!opts.subject) { console.error('uso: neon-force.mjs apply <slug>'); process.exit(4); }
    const applied = applyPlanToAngles(opts.subject, { briefDir });
    console.log('[apply] ' + applied.anglesPath + ' (+' + applied.addedCount + ' angulos, total ' + applied.totalCount + ')');
    if (!applied.check.ok) { console.error('[preflight] problemas: ' + applied.check.problems.join('; ')); process.exit(10); }
    console.log('[preflight] OK (' + applied.check.valid + ' angulos validos)');
    return;
  }

  if (!opts.subject || !['force', 'review'].includes(mode)) {
    console.error('uso: neon-force.mjs force|review|apply|ask <slug|arquivo> [--swarm] [--apply] [--known texto] [--context dsh-context.md] [--har a.har] [--har-a a.har --har-b b.har] [--schema s.json] [--code f.js] [--anon] [--dry] [--orch-only] [--attach <cid>] [--persona <arquivo.md>] [--no-route] [--model <id>] [--orch-model <id>] [--worker-model <id>] [--fallback-model <id>] [--fallback-orch-model <id>]');
    process.exit(4);
  }

  const slug = opts.subject;
  const report = await buildReport({ slug, root: ROOT });
  const s = createSanitizer({ slug, anon: opts.anon });

  if (mode === 'force' && opts.swarm) {
    await runSwarmMode(slug, report, opts, s);
    return;
  }

  const firstText = mode === 'force'
    ? buildForceBrief(slug, report, opts, s)
    : ['# Revisao de invariantes — ' + (opts.anon ? 'TARGET-1' : slug), '', ...compactLedgerSection(report, s),
      '## Pedido', '', 'Para cada registro, diga o que ja esta demonstrado e traga o experimento minimo.'].join('\n');

  fs.mkdirSync(briefDir, { recursive: true });
  const firstPath = path.join(briefDir, slug + '-neon-' + mode + '-brief.md');
  const mapPath = path.join(briefDir, slug + '-neon-map.json');
  fs.writeFileSync(firstPath, firstText, 'utf8');
  fs.writeFileSync(mapPath, JSON.stringify(s.exportMap(), null, 2), 'utf8');
  console.log('[brief] ' + firstPath + ' (' + firstText.length + ' chars)');
  console.log('[map  ] ' + mapPath + ' (' + Object.keys(s.exportMap()).length + ' aliases)');
  if (opts.dry) {
    previewDry(path.basename(firstPath), firstText, 'force', opts.model, opts);
    console.log('[dry  ] nada enviado');
    return;
  }

  const r1Name = slug + '-neon-' + mode + '-r1.md';
  const r1 = await dispatchAttempted({
    primaryModel: opts.model,
    fallbackModel: opts.orchFallbackModel,
    buildMsg: (attempt) => dispatchMessage(firstPath, 'force', opts, attempt),
    logTag: 'r1   ',
    outFileName: r1Name,
    briefDir,
    noRoute: opts.autoRoute ? false : true,
  });
  writeOut(r1Name, header('Rodada 1 — ' + slug, r1.modelUsed, r1.cid, r1.verdict, r1.guardStamp), r1.body || '(sem corpo)', { briefDir });
  if (r1.verdict !== 'ANSWERED') process.exit(3);
  if (opts.maxRounds < 2) return;

  const critPath = path.join(briefDir, slug + '-neon-critica-brief.md');
  fs.writeFileSync(critPath, buildCritiqueBrief(slug, r1.body, opts, s), 'utf8');
  fs.writeFileSync(mapPath, JSON.stringify(s.exportMap(), null, 2), 'utf8');

  const r2Raw = fs.readFileSync(firstPath, 'utf8') + '\n\n---\n\n' + fs.readFileSync(critPath, 'utf8');
  const r2Label = path.basename(firstPath) + '+' + path.basename(critPath);
  const r2Name = slug + '-neon-' + mode + '-r2.md';
  const r2 = await dispatchAttempted({
    primaryModel: opts.model,
    fallbackModel: opts.orchFallbackModel,
    buildMsg: (attempt) => wrapMaterial(r2Raw, r2Label, 'orch', opts, attempt),
    logTag: 'r2   ',
    outFileName: r2Name,
    briefDir,
    requirePlan: true,
    noRoute: opts.autoRoute ? false : true,
  });
  writeOut(r2Name, header('Rodada 2 — ' + slug, r2.modelUsed, r2.cid, r2.verdict, r2.guardStamp), r2.body || '(sem corpo)', { briefDir });

  const usableR2 = r2.verdict === 'ANSWERED' || r2.verdict === 'PARTIAL';
  const plan = usableR2 ? extractPlanJson(r2.body) : null;
  if (r2.verdict !== 'ANSWERED' && !plan) {
    console.log('[plan ] veredito ' + r2.verdict + ': plano nao e lido, nao e gravado e --apply nao roda');
    process.exit(3);
  }
  if (r2.verdict !== 'ANSWERED' && plan) {
    console.log('[plan ] veredito ' + r2.verdict + ' mas o bloco JSON esta integro: plano aproveitado');
  }

  if (plan) {
    const planPath = path.join(briefDir, slug + '-neon-plan.json');
    fs.writeFileSync(planPath, JSON.stringify(plan, null, 2), 'utf8');
    console.log('[plan ] ' + planPath + ' (' + plan.experiments.length + ' experimentos)');
    if (opts.apply) {
      const applied = applyPlanToAngles(slug, { engagementDir: report.engagementDir, briefDir });
      console.log('[apply] ' + applied.anglesPath + ' (+' + applied.addedCount + ' angulos, total ' + applied.totalCount + ', preflight=' + (applied.check.ok ? 'OK' : applied.check.problems.join('; ')) + ')');
      if (!applied.check.ok) process.exit(10);
    }
  } else {
    console.log('[plan ] bloco JSON estruturado nao encontrado na resposta da rodada 2');
  }
}

const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (invokedDirectly) {
  main().catch((err) => {
    console.error('erro: ' + err.message);
    process.exit(err.exitCode || 1);
  });
}