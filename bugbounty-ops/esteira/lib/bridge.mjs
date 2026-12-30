// Bridge: sinal da Shadow Hunt -> hipotese -> spec da ProofRail.
//
// O problema que isto resolve, em uma frase: a Shadow Hunt termina com JSONL de
// trilhas e a ProofRail comeca com `replay-<slug>.json`; ninguem traduz um no
// outro, entao a esteira fica em `sem-spec` e o operador escreve spec a mao.
//
// Regras duras herdadas da doutrina das duas skills:
//   - hipotese existe so com endpoint + classe + sinal observado. Sem sinal, nao
//     entra: vira pendencia de medicao, nao spec.
//   - ACHADO sem receipt nao emite spec executavel: emite spec marcada
//     `evidence_missing`, que o `check` acusa. Fingir prova e' o erro que a
//     ProofRail inteira existe para impedir.
//   - spec sem `severity` nao fecha objetivo (severity.mjs). Este modulo SEMPRE
//     declara uma, e declara a BASE: `class-default` quando infere da classe,
//     `program-tier` quando o programa declara faixa, `operator` quando o
//     operador disse no turno. A esteira nao promove nada sozinha.
//   - nada sai do escopo: cada passo passa por `scopePolicy().allows()` antes de
//     virar spec. Request fora da fronteira nao e' recusado no replay, e' nao
//     escrito aqui.
//
// Funcoes puras sobre dados; sem rede, sem relogio alem do `now` injetado.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { scopePolicy } from './scope-policy.mjs';

// As 37 classes que o strategist recuperado aceita. Fora daqui nao vira
// hipotese: classe desconhecida e' especulacao com nome.
export const CLASSES = [
  'idor', 'xss', 'sqli', 'nosqli', 'ssrf', 'ssti', 'rce', 'lfi', 'xxe', 'csrf',
  'cors', 'open-redirect', 'auth-bypass', 'jwt', 'oauth', 'saml', 'session',
  'mfa', 'ato', 'brute-force', 'business-logic', 'mass-assignment',
  'race-condition', 'file-upload', 'prototype-pollution', 'deserialization',
  'graphql', 'api-misconfig', 'host-header', 'crlf', 'cache-poison',
  'web-cache-deception', 'dom', 'websocket', 'source-leak', 'cloud-misconfig',
  'llm-ai',
];

// Classe -> tier PROPOSTO, na ordem em que o programa paga. Nao e' veredito de
// severidade: e' chute informado, e a spec diz que e' chute (`severity_basis`).
const CLASS_TIER = [
  [/\b(rce|ssti|deseriali[sz]ation|lfi|xxe|sqli|nosqli)\b/, 'P1'],
  [/\b(ato|auth-bypass|jwt|saml|mfa|session|source-leak|cloud-misconfig)\b/, 'P1'],
  [/\b(idor|mass-assignment|ssrf|business-logic|race-condition|graphql)\b/, 'P2'],
  [/\b(xss|dom|file-upload|prototype-pollution|cache-poison|web-cache-deception)\b/, 'P2'],
  [/\b(csrf|oauth|brute-force|api-misconfig|host-header|crlf|websocket)\b/, 'P3'],
  [/\b(open-redirect|cors)\b/, 'P4'],
  [/\b(llm-ai)\b/, 'P3'],
];

// Orcamento de requests por classe. Classe de estado precisa de dois bracos;
// reflexao precisa de um. Estes numeros sao teto de spec, nao de engajamento.
const CLASS_BUDGET = {
  'race-condition': 12,
  'web-cache-deception': 10,
  'cache-poison': 10,
  'business-logic': 10,
  'mass-assignment': 8,
  'idor': 8,
  'ssrf': 8,
};

// Oráculo por classe: qual leitura determina o veredito.
//
// O contrato e' 37 classes, e o `classOf` promete que qualquer uma delas vira
// hipotese. Faltavam 10 aqui: elas caíam no fallback `differential-read`, que
// para `brute-force` e `prototype-pollution` e' o oraculo errado — burstmede
// repeticao, field-echo mede persistencia, e um read nao prova nenhum dos dois.
// Resultado pratico: a spec saia com o oraculo que nunca ia dar `proven`, e a
// hipotese morria de "inconclusivo" em vez de morrer por fato.
//
// Os valores so' podem ser os 8 oraculos que o motor realmente implementa
// (Strix-Benchmark/scripts/lib/oracles.mjs): differential-read, differential-write,
// auth-matrix, field-echo, token-mutation, burst, graphql-node, version-swap.
const CLASS_ORACLE = {
  'idor': 'auth-matrix',
  'ato': 'auth-matrix',
  'auth-bypass': 'auth-matrix',
  'jwt': 'token-mutation',
  'saml': 'auth-matrix',
  'session': 'auth-matrix',
  'mfa': 'auth-matrix',
  'oauth': 'auth-matrix',
  'mass-assignment': 'field-echo',
  'business-logic': 'differential-write',
  'race-condition': 'burst',
  'file-upload': 'field-echo',
  'prototype-pollution': 'field-echo',
  'xss': 'differential-read',
  'dom': 'differential-read',
  'sqli': 'differential-read',
  'nosqli': 'differential-read',
  'ssrf': 'differential-read',
  'ssti': 'differential-read',
  'lfi': 'differential-read',
  'rce': 'differential-read',
  'xxe': 'differential-read',
  'deserialization': 'differential-read',
  'source-leak': 'differential-read',
  'cloud-misconfig': 'differential-read',
  'api-misconfig': 'version-swap',
  'graphql': 'graphql-node',
  'csrf': 'differential-write',
  'cors': 'differential-read',
  'open-redirect': 'differential-read',
  'host-header': 'differential-read',
  'crlf': 'differential-read',
  'cache-poison': 'differential-read',
  'web-cache-deception': 'differential-read',
  'websocket': 'differential-read',
  'brute-force': 'burst',
  'llm-ai': 'differential-read',
};

/** Os oraculos que o motor implementa. Lista fechada, importada do motor real. */
export const ORACLES = [
  'differential-read', 'differential-write', 'auth-matrix', 'field-echo',
  'token-mutation', 'burst', 'graphql-node', 'version-swap',
];

const HUNTABLE = new Set(CLASSES);

/** `y0` normalizado: uuid, hex longo, inteiro e hash viram `{id}`. */
export function normalizeRoute(value) {
  const s = String(value || '').trim();
  if (!s) return '';
  let out = s;
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://placeholder.invalid${s.startsWith('/') ? '' : '/'}${s}`);
    out = u.pathname + (u.search || '');
  } catch {
    out = s.replace(/^https?:\/\/[^/]+/i, '');
  }
  return out
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '{id}')
    .replace(/[0-9a-f]{24,}/gi, '{hash}')
    .replace(/\/\d+(?=\/|$|\?)/g, '/{id}')
    .replace(/[?&]([^=&]+)=\d+/g, '?$1={n}&')
    .replace(/[?&]$/, '')
    .replace(/&{2,}/g, '&')
    .replace(/\?&/, '?');
}

/** Aliases que a tripulacao usa na `trilha`/`eixo` e que nomeiam classe. */
const ALIASES = {
  bola: 'idor',
  idor: 'idor',
  segredo: 'source-leak',
  segredos: 'source-leak',
  acesso: 'auth-bypass',
  auth: 'auth-bypass',
  dinheiro: 'business-logic',
  money: 'business-logic',
  logica: 'business-logic',
  'logica-de-negocio': 'business-logic',
  ia: 'llm-ai',
  ai: 'llm-ai',
  js: 'dom',
  rede: 'api-misconfig',
  net: 'api-misconfig',
  seguranca: 'api-misconfig',
};

// Mapeia vocabulario legado do swarm/taxonomy apenas quando declarado em campo explicito de classe.
const EXPLICIT_CLASS_ALIASES = {
  authorization: 'auth-bypass',
  'secret-exposure': 'source-leak',
  'info-disclosure': 'api-misconfig',
  'prompt-injection': 'llm-ai',
  'path-traversal': 'lfi',
  'template-injection': 'ssti',
  'cache-poisoning': 'cache-poison',
  'rate-limit': 'brute-force',
  payment: 'business-logic',
  'request-smuggling': 'host-header',
  'subdomain-takeover': 'cloud-misconfig',
  injection: 'sqli',
};

/** Classe declarada, ou inferida do id/statement/trilha. Nunca inventa. */
export function classOf(h) {
  // `classe` e' o campo que o corpus em portugues usa; sem ele aqui, hipotese
  // com classe canonica escrita a mao era recusada por "classe fora das 37" e a
  // fila caia para o que so' tinha alias na trilha. Mesmo defeito de rotulo que
  // a licao 9, em outro campo: ler os quatro nomes.
  const explicit = String(h?.class || h?.bugClass || h?.bug_class || h?.classe || '').trim().toLowerCase();
  if (HUNTABLE.has(explicit)) return explicit;
  if (ALIASES[explicit]) return ALIASES[explicit];
  if (EXPLICIT_CLASS_ALIASES[explicit]) return EXPLICIT_CLASS_ALIASES[explicit];

  const blob = [h?.id, h?.statement, h?.hipotese, h?.hypothesis, h?.trilha, h?.trail, h?.eixo]
    .filter(Boolean).join(' ').toLowerCase();

  // trilha/eixo nomeia a familia: T-BOLA e' idor, T-SEGREDOS e' source-leak.
  for (const token of blob.split(/[^a-z0-9-]+/).filter(Boolean)) {
    const alias = ALIASES[token.replace(/^t-/, '')];
    if (alias) return alias;
  }
  for (const c of CLASSES) if (new RegExp(`\\b${c.replace('-', '[- ]')}\\b`).test(blob)) return c;
  return null;
}

/** Resolve URL completa quando target/alvo vier como hostname + surface separado. */
export function resolveEndpoint(row) {
  const direct = String(row?.endpoint || row?.url || '').trim();
  if (direct) return direct;
  const base = String(row?.alvo || row?.target || '').trim();
  const surface = String(row?.surface || '').trim();
  if (/^https?:\/\//i.test(base)) {
    if (surface.startsWith('/')) {
      try {
        const u = new URL(base);
        if (u.pathname === '/' || !u.pathname) return new URL(surface, u.origin).href;
      } catch { /* mantem base */ }
    }
    return base;
  }
  if (/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(base)) {
    if (surface.startsWith('/')) return `https://${base}${surface}`;
    if (/^https?:\/\//i.test(surface)) return surface;
    const probeUrl = String(row?.proving_request || row?.probe || '').match(/https?:\/\/[^\s'"<>),]+/i)?.[0];
    if (probeUrl) return probeUrl;
  }
  return base;
}

/** Chave de dedupe: rota normalizada + classe. Dois ids do mesmo objeto = uma hipotese. */
export function signalKey(endpoint, bugClass) {
  const route = normalizeRoute(endpoint);
  return crypto.createHash('sha256').update(`${route}|${bugClass}`).digest('hex').slice(0, 24);
}

/** Parametro que a hipotese nomeia: campo explicito, senao o primeiro da query, senao path. */
export function paramOf(h, endpoint) {
  const named = String(h?.param || h?.parametro || '').trim();
  if (named) return named;
  try {
    const u = new URL(endpoint);
    const keys = [...u.searchParams.keys()];
    if (keys.length) return keys[0];
    const parts = u.pathname.split('/').filter(Boolean);
    const idx = parts.findIndex((p, i) => i > 0 && /^\d+$/.test(p));
    if (idx > 0) return `path:${parts[idx - 1]}`;
  } catch { /* rota sem query: sem parametro nomeado e' honesto */ }
  return null;
}

export function proposedTier(bugClass) {
  for (const [re, tier] of CLASS_TIER) if (re.test(bugClass || '')) return tier;
  return null;
}

export function oracleFor(bugClass) {
  const o = CLASS_ORACLE[bugClass];
  if (o) return o;
  // Fallback continua existindo, mas nao silencioso: se o mapa e o vocabulario
  // divergirem de novo, `leaks()` abaixo acusa no teste em vez de gerar spec com
  // oraculo que nunca da `proven`.
  return 'differential-read';
}

/** Classes do vocabulario sem oraculo explicito. Vazio = contrato cumprido. */
export function unmappedClasses() {
  return CLASSES.filter((c) => !CLASS_ORACLE[c]);
}

/** Orcamentos por classe, para o teste conferir que nao apontam para o vazio. */
export function classOracleMap() {
  return { ...CLASS_ORACLE };
}

export function budgetFor(bugClass) {
  return CLASS_BUDGET[bugClass] || 6;
}

/** Le um .jsonl tolerando linha torta. Linha ruim e' reportada, nao engolida. */
export function readJsonl(file) {
  const rows = [];
  const bad = [];
  let raw;
  try { raw = fs.readFileSync(file, 'utf8'); } catch { return { rows, bad, exists: false }; }
  raw.split(/\r?\n/).forEach((line, i) => {
    const t = line.trim();
    if (!t) return;
    try { rows.push(JSON.parse(t)); } catch { bad.push({ line: i + 1, text: t.slice(0, 120) }); }
  });
  return { rows, bad, exists: true };
}

const REJECTED = /^(morta|dead|refutad|descartad|inv[aá]lid)/i;

// As duas skills contam em direcoes OPOSTAS. Na shadow-hunt `T3` e o topo
// (dinheiro, segredo vivo, cross-tenant) e `T1` e observacao isolada; na
// ProofRail `P1` e o topo e `P5` nao paga. Traduzir isto errado inverte a fila
// inteira — o `T1` do hunter passa na frente do `T3` e a esteira roda spec fraca
// primeiro. A traducao e explicita e o campo `tier_basis` diz que ela aconteceu.
const TIER_FROM_T = { T3: 'P1', T2: 'P2', T1: 'P3' };

/** `T3` do hunter -> `P1` da esteira. Ja em `P` volta como veio. */
export function tierFromHunter(raw) {
  const s = String(raw || '').trim().toUpperCase();
  if (/^P[1-5]$/.test(s)) return s;
  return TIER_FROM_T[s] || null;
}

/**
 * Bloco 1 — sinal vira hipotese.
 *
 * Le os dois formatos que existem em disco:
 *   hunter:  {id, trilha, alvo, probe, sinal, veredito, receipt, posicao}
 *   finding: {id, sev, eixo, titulo, prova, nivel, posicao, alvo, receipt}
 *
 * Recusa (e nomeia o motivo) quando:
 *   - a classe nao e' uma das 37;
 *   - nao ha endpoint;
 *   - o veredito e' MORTA/refutada: dead-end nao vira spec, vira licao;
 *   - o sinal esta' vazio: "interessante" nao e' evidencia.
 */
export function toHypothesis(row, ctx = {}) {
  const bugClass = classOf(row);
  const endpoint = resolveEndpoint(row);
  const verdict = String(row?.veredito || row?.verdict || row?.status || '').trim();
  // `titulo` do findings.jsonl e' o sinal em prosa; `sinal` do hunter ja e curto.
  const signal = String(row?.sinal || row?.signal || row?.titulo || row?.statement || row?.hypothesis || '').trim();
  const missing = [];
  if (!bugClass) missing.push('classe fora das 37');
  if (!endpoint) missing.push('sem endpoint');
  if (!signal) missing.push('sem sinal observado');
  if (verdict && REJECTED.test(verdict)) missing.push('veredito MORTA: dead-end nao vira spec');

  const rawProving = String(row?.proving_request || '').trim();
  const rawProbe = String(row?.probe || '').trim();
  const probe = (rawProving && parseProbe(rawProving, endpoint)) ? rawProving : (rawProbe || null);
  const rawNeg = String(row?.negative_request || '').trim()
    || (row?.control && parseProbe(String(row.control), endpoint) ? String(row.control).trim() : '');

  const hunterTier = tierFromHunter(row?.sev || row?.tier);
  const key = bugClass && endpoint ? signalKey(endpoint, bugClass) : null;
  return {
    id: String(row?.id || key || '').slice(0, 32),
    key,
    class: bugClass,
    endpoint,
    param: paramOf(row, endpoint),
    verdict: verdict || null,
    signal: signal || null,
    probe,
    negative_probe: rawNeg || null,
    attack_identity: String(row?.attack_identity || '').trim() || null,
    // `prova` do findings.jsonl carrega path de receipt com sha256 embutido.
    receipt: String(row?.receipt || row?.prova || row?.evidence || '').trim() || null,
    // Nivel de prova declarado pelo hunter: nao promove severidade, so' registra.
    proof_level: String(row?.nivel || row?.level || '').trim() || null,
    position: String(row?.posicao || row?.position || '').trim() || null,
    confidence: row?.confidence ?? null,
    trilha: row?.trilha || row?.trail || row?.eixo || null,
    eligible: missing.length === 0,
    missing,
    // Tier do hunter vence o chute por classe: ele viu o impacto, a tabela nao.
    tier: hunterTier || (bugClass ? proposedTier(bugClass) : null),
    tier_basis: hunterTier ? `hunter-${String(row?.sev || row?.tier).toUpperCase()}` : 'class-default',
    oracle: bugClass ? oracleFor(bugClass) : null,
    budget: bugClass ? budgetFor(bugClass) : null,
    context: ctx,
  };
}

/**
 * Bloco 2 — dedupe e ordenacao.
 *
 * Duas linhas que normalizam para a mesma rota e classe sao UMA hipotese com
 * variantes, nao duas specs. A mais informativa sobrevive (a que tem receipt,
 * depois a que tem probe, depois a primeira).
 */
export function dedupe(list) {
  const byKey = new Map();
  const merged = [];
  // Qual variante representa a hipotese: a que tem mais informacao PROVADA. Um
  // registro CONFIRMADO e com tier declarado vale mais que um SOBE com probe —
  // senao a fila herda o tier do chute por classe e perde o do hunter.
  const score = (x) =>
    (x.receipt ? 4 : 0)
    + (/confirm|achado|proven/i.test(x.verdict || '') ? 3 : 0)
    + (x.tier_basis && x.tier_basis !== 'class-default' ? 2 : 0)
    + (x.probe ? 1 : 0);
  for (const h of list) {
    if (!h.key) { merged.push(h); continue; }
    const prev = byKey.get(h.key);
    if (!prev) { byKey.set(h.key, h); merged.push(h); continue; }
    // A variante perdedora vai para a lista da vencedora — nunca para a sua
    // propria. Empurrar `h` dentro de `prev.variants` antes de comparar fazia a
    // representante carregar a si mesma como variante.
    const keep = prev.variants || [];
    if (score(h) > score(prev)) {
      h.variants = [...keep, { ...prev, variants: undefined }];
      const i = merged.indexOf(prev);
      if (i >= 0) merged[i] = h; else merged.push(h);
      byKey.set(h.key, h);
    } else {
      prev.variants = [...keep, { ...h, variants: undefined }];
    }
  }
  return merged;
}

/** Peso de fila, na mesma logica dos outros modulos: classe + programa + dinheiro. */
export function rankKey(h, { instructions = '', money = false } = {}) {
  const tierRankValue = { P1: 1, P2: 2, P3: 3, P4: 4 }[h.tier] ?? 9;
  let score = 100 - tierRankValue * 10;
  const instr = String(instructions || '').toLowerCase();
  if (instr && new RegExp(`\\b${String(h.class || '').replace('-', '[- ]')}\\b`).test(instr)) score += 30;
  if (money && /billing|payment|checkout|invoice|subscription|order|fatura|pagamento/i.test(`${h.endpoint} ${h.signal}`)) score += 12;
  if (h.receipt) score += 6;
  return score;
}

/**
 * Bloco 3 — hipotese vira spec replay/v2.
 *
 * Honestidade estrutural: os `steps` saem do `probe` registrado, verbatim, quando
 * ele for parseavel como request. Quando nao for, a spec sai com
 * `steps: []` e `blocked_reason: 'probe-nao-executavel'` — o `check` acusa e
 * ninguem roda uma spec vazia achando que ela prova algo.
 */
export function toSpec(h, { program, scope, now = new Date().toISOString() } = {}) {
  const allows = scope ? scopePolicy(scope) : null;
  const steps = [];
  const base = { schema: 'replay/v2', program: program || null, hypothesis: h.signal, oracle: h.oracle, severity: h.tier, severity_basis: h.tier_basis, budget: { max_requests: h.budget || 6 }, fixtures: {}, steps, generated_at: now, signal_id: h.id, trail: h.trilha, variants: (h.variants || []).map((v) => v.id) };

  const parsed = parseProbe(h.probe, h.endpoint);
  if (parsed) {
    const parsedNeg = h.negative_probe ? parseProbe(h.negative_probe, h.endpoint) : null;
    if (parsedNeg) {
      base.steps = [
        { id: 'pos', phase: 'positive', identity: parsed.identity || 'A', request: parsed.request },
        { id: 'neg', phase: 'negative', identity: parsedNeg.identity || 'B', request: parsedNeg.request },
        { id: 'atk', phase: 'attack', identity: parsed.identity === 'anon' ? 'anon' : (h.attack_identity || 'anon'), request: { ...parsed.request, headers: { ...(parsed.request.headers || {}), ...(parsed.attackHeaders || {}) } } },
      ];
      base.assertions = { pos: { status_in: [200] }, neg: { status_in: [401, 403, 404] }, atk: { status_in: [200] } };
    } else {
      base.steps = [
        { id: 'pos', phase: 'positive', identity: parsed.identity || 'A', request: parsed.request },
        { id: 'atk', phase: 'attack', identity: 'anon', request: { ...parsed.request, headers: { ...(parsed.request.headers || {}), ...(parsed.attackHeaders || {}) } } },
      ];
      base.assertions = { pos: { status_in: [200] }, atk: { status_in: [200] } };
    }
  } else if (h.endpoint && /^https?:\/\//i.test(h.endpoint)) {
    // Sem probe escrito, ainda da' para montar os dois bracos de leitura: a MESMA
    // URL com a identidade A e anonima. O metodo e' GET (o unico que a evidencia
    // curta sustenta). Isto e' reconstrucao, nao o request gravado, e a spec diz
    // isso em `steps_synthesized`. O controle negativo NAO e' inventado: a spec
    // sai sem ele e o `check` cobra o passo que falta.
    const req = { method: 'GET', url: h.endpoint, headers: { 'user-agent': 'Mozilla/5.0 Chrome/131', accept: 'application/json' } };
    base.steps = [
      { id: 'pos', phase: 'positive', identity: 'A', request: req, synthesized: true },
      { id: 'atk', phase: 'attack', identity: 'anon', request: req, synthesized: true },
    ];
    base.steps_synthesized = true;
    base.needs_control = true;
  } else {
    base.blocked_reason = 'probe-nao-executavel';
    base.steps = [];
  }

  // Cada passo e' conferido contra o escopo ANTES de virar spec. Request fora da
  // fronteira nunca chega ao replay, que so' recusaria em runtime.
  if (allows) {
    const out = [...new Set(base.steps.filter((s) => !allows(s.request.url)).map((s) => s.request.url))];
    if (out.length) {
      base.out_of_scope = out;
      base.steps = base.steps.filter((s) => allows(s.request.url));
      if (!base.steps.length) base.blocked_reason = 'fora-do-escopo';
    }
  }

  // ACHADO sem receipt nao e' prova. A spec existe para ser corrigida, e o nome
  // diz isso: quem ler a fila ve o que falta, nao um achado.
  if (h.verdict && /achado/i.test(h.verdict) && !h.receipt) {
    base.evidence_missing = true;
  }
  return base;
}

/** `GET /rota sem cookie` -> {request}. So' o que o probe realmente declara. */
export function parseProbe(probe, endpoint) {
  const p = String(probe || '').trim();
  if (!p) return null;
  const m = /^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\s+(\S+)/i.exec(p);
  if (!m) return null;
  const [, method, target] = m;
  let url = target;
  if (!/^https?:\/\//i.test(url)) {
    if (!/^https?:\/\//i.test(endpoint)) return null;
    const u = new URL(endpoint);
    url = new URL(target.startsWith('/') ? target : `/${target}`, u.origin).href;
  }
  return {
    request: { method: method.toUpperCase(), url, headers: { 'user-agent': 'Mozilla/5.0 Chrome/131', accept: 'application/json' } },
    identity: /sem cookie|anon|anonymous|sem sessao|sem sessão/i.test(p) ? 'anon' : 'A',
  };
}

/** Checagens de sanidade de uma spec, sem rodar nada. */
export function checkSpec(spec) {
  const fails = [];
  if (spec.schema !== 'replay/v2') fails.push('schema deve ser replay/v2');
  if (!spec.severity) fails.push('severity ausente: provado nunca fecha objetivo');
  if (!/^P[1-5]$/.test(String(spec.severity || ''))) fails.push(`severity invalida: ${spec.severity}`);
  if (spec.severity === 'P5') fails.push('P5 nao e recompensado: spec nao fecha objetivo');
  if (!Array.isArray(spec.steps) || !spec.steps.length) fails.push(`sem passos (${spec.blocked_reason || 'motivo nao declarado'})`);
  if (spec.steps?.length) {
    const phases = new Set(spec.steps.map((s) => s.phase));
    if (!phases.has('positive')) fails.push('sem passo positive: o juiz nao tem contra o que comparar');
    if (!phases.has('negative')) fails.push('sem passo negative: o juiz nao tem controle');
    if (!phases.has('attack')) fails.push('sem passo attack: nada prova o efeito');
    for (const s of spec.steps) if (!s.request?.url) fails.push(`passo ${s.id} sem url`);
  }
  if (spec.evidence_missing) fails.push('ACHADO sem receipt: registrar a evidencia antes de rodar');
  if (spec.needs_control) fails.push('sem passo negative: falta o controle que nega — escrever a mao antes de rodar');
  if (spec.out_of_scope?.length) fails.push(`${spec.out_of_scope.length} passo(s) fora do escopo removido(s)`);
  return { ok: fails.length === 0, fails };
}

/** Pauta em markdown: a proxima spec e' a primeira linha, nao a que esta na mao. */
export function renderQueue(list, ctx = {}) {
  const ranked = [...list].sort((a, b) => rankKey(b, ctx) - rankKey(a, ctx));
  const L = [];
  L.push('| # | peso | classe | tier | trilha | endpoint | veredito | falta |');
  L.push('|---|------|--------|------|--------|----------|----------|-------|');
  ranked.forEach((h, i) => {
    L.push(`| ${i + 1} | ${rankKey(h, ctx)} | ${h.class || '—'} | ${h.tier || '—'} | ${h.trilha || '—'} | \`${normalizeRoute(h.endpoint) || '—'}\` | ${h.verdict || '—'} | ${h.missing.join('; ') || 'nada'} |`);
  });
  return L.join('\n');
}

/** Nome de arquivo da spec: `replay-<slug>.json`, irmas `.n`. */
export function specName(slug, index) {
  const base = String(slug || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return index === 0 ? `replay-${base}.json` : `replay-${base}.${index}.json`;
}

export default {
  CLASSES, normalizeRoute, classOf, signalKey, paramOf, proposedTier, oracleFor,
  budgetFor, readJsonl, toHypothesis, dedupe, rankKey, toSpec, parseProbe,
  checkSpec, renderQueue, specName,
};
