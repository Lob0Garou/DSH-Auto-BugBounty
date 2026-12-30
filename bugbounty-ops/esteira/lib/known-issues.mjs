// known-issues.mjs — o que o programa JA premiou, extraido de verdade.
//
// Historico do defeito: o `doFindings` fazia
//
//     const knownClasses = Object.keys(knownIssues).filter((k) => knownIssues[k])
//
// e `knownIssues` no escopo do Bugcrowd e' `{unique, total, locked, source,
// capturedAt}`. `Object.keys` devolve os nomes dos CONTADORES, nunca as classes.
// O filtro mantinha `unique` e `total` (numeros > 0) e jogava "unique"/"total"
// dentro do `duplicateRisk`, que faz `blob.includes(k)` — substring contra a
// descricao da hipotese. Resultado medido: nenhum aviso de duplicata jamais
// apareceu por classe, e quando aparecesse seria por acidente de substring.
//
// No Immunefi o campo e' um ARRAY `[{desc, link, at, track}]`: `Object.keys`
// devolvia `['0','1','2',...]` e o aviso disparava em qualquer hipotese cujo
// texto contivesse o algarismo — ruido puro.
//
// A extracao certa: pegar o TEXTO de cada known issue e casar o vocabulario de
// classe contra ele. Ver `lib/bridge.mjs` CLASSES para o vocabulario canonico.

import { CLASSES } from './bridge.mjs';

export function knownIssuesCaptured(value) {
  if (!value || value.locked || value.captured === false) return false;
  if (Number.isInteger(value.unique) && value.unique > 0) return true;
  const recorded = Number.isFinite(Date.parse(value.capturedAt)) && typeof value.source === 'string' && Boolean(value.source.trim());
  if (value.unique === 0 && recorded) return true;
  return value.captured === true && Number.isFinite(Date.parse(value.capturedAt))
    && typeof value.source === 'string' && Boolean(value.source.trim())
    && ['items', 'issues', 'known', 'list', 'data'].some((key) => Array.isArray(value[key]));
}

export function normalizeKnownIssuesCapture(payload, { status, source, capturedAt = new Date().toISOString() }) {
  if (status !== 200) return { locked: true, status, captured: false, source, capturedAt };
  if (payload?.locked) return { ...payload, captured: false, source, capturedAt };
  const list = Array.isArray(payload) ? payload : ['items', 'issues', 'known', 'list', 'data', 'engagement_known_issues']
    .map((key) => payload?.[key]).find(Array.isArray);
  if (list) return { ...(Array.isArray(payload) ? {} : payload), items: list,
    unique: Number.isInteger(payload?.unique) && payload.unique >= 0 ? payload.unique : list.length,
    captured: true, source, capturedAt };
  if (Number.isInteger(payload?.unique) && payload.unique >= 0) return { ...payload, captured: true, source, capturedAt };
  return { captured: false, status, source, capturedAt, reason: 'unrecognized-known-issues-payload' };
}

/**
 * Sinonimos. As plataformas escrevem o nome da classe por extenso ("Authentication
 * bypass on the admin panel"), nunca no identificador curto do nosso vocabulario
 * ("auth-bypass"). Casar so' o identificador com hifen trocado por espaco perdia
 * a maioria das entradas reais — o teste pegou exatamente esse caso.
 *
 * Ausente daqui = casa apenas a forma literal (com `-` ou espaco).
 */
const ALIASES = {
  'auth-bypass': ['auth(?:entication|orization)?[ -]?bypass', 'authz bypass', 'bypass de autentica'],
  'idor': ['idor', 'insecure direct object reference', 'bola', 'object level authori'],
  'xss': ['xss', 'cross[ -]site scripting'],
  'sqli': ['sqli', 'sql injection', 'sql injection'],
  'nosqli': ['nosql injection', 'nosqli'],
  'ssrf': ['ssrf', 'server[ -]side request forgery'],
  'ssti': ['ssti', 'template injection', 'server[ -]side template'],
  'rce': ['rce', 'remote code execution', 'command injection', 'code execution'],
  'lfi': ['lfi', 'local file inclusion', 'path traversal', 'directory traversal'],
  'xxe': ['xxe', 'xml external entit'],
  'csrf': ['csrf', 'cross[ -]site request forgery'],
  'cors': ['cors', 'cross[ -]origin'],
  'open-redirect': ['open redirect', 'unvalidated redirect'],
  'jwt': ['jwt', 'json web token'],
  'oauth': ['oauth'],
  'saml': ['saml'],
  'session': ['session fixation', 'session hijack', 'session management'],
  'mfa': ['mfa', '2fa', 'two[ -]factor', 'multi[ -]factor'],
  'ato': ['ato', 'account takeover', 'account compromise'],
  'brute-force': ['brute[ -]force', 'credential stuffing', 'password spraying'],
  'business-logic': ['business logic', 'logic flaw', 'logic error'],
  'mass-assignment': ['mass assignment', 'auto[ -]binding', 'over[ -]posting'],
  'race-condition': ['race condition', 'toctou', 'time[ -]of[ -]check'],
  'file-upload': ['unrestricted file upload', 'file upload', 'arbitrary file write'],
  'prototype-pollution': ['prototype pollution'],
  'deserialization': ['deseriali[sz]ation', 'insecure deseriali'],
  'graphql': ['graphql', 'introspection'],
  'api-misconfig': ['misconfigur', 'misconfig'],
  'host-header': ['host header', 'host injection'],
  'crlf': ['crlf', 'header injection', 'response splitting'],
  'cache-poison': ['cache poison'],
  'web-cache-deception': ['cache deception'],
  'dom': ['dom[ -]based', 'dom xss'],
  'websocket': ['websocket', 'socket\\.io'],
  'source-leak': ['source code disclosure', 'source leak', 'source code exposure', 'information disclosure'],
  'cloud-misconfig': ['cloud misconfig', 's3 bucket', 'public bucket'],
};

/** Formas documentadas dos `knownIssues` por plataforma. */
function entries(v) {
  if (!v) return [];
  if (Array.isArray(v)) return v;
  if (typeof v !== 'object') return [];
  // `{unique, total, locked, source, capturedAt}` — contadores, nao classes.
  // Ha uma excecao util: bugcrowd as vezes anexa a lista crua em `.items`,
  // `.issues` ou `.known`. Se existir, e' dela que saem as classes.
  for (const k of ['items', 'issues', 'known', 'list', 'data', 'titles', 'descriptions']) {
    if (Array.isArray(v[k])) return v[k];
  }
  return [];
}

/** Texto de uma entrada, qualquer que seja a forma. */
function textOf(e) {
  if (e == null) return '';
  if (typeof e === 'string') return e;
  if (typeof e !== 'object') return String(e);
  return [e.desc, e.description, e.title, e.name, e.track, e.category, e.class, e.vrt, e.link, e.url]
    .filter((x) => typeof x === 'string' && x.trim())
    .join(' ');
}

/**
 * Classes ja premiadas no programa.
 *
 * Devolve `{ classes, count, source, note }`:
 *  - `classes`: subconjunto de `CLASSES` que aparece no texto das known issues.
 *  - `count`:   quantas known issues foram lidas (0 quando so' havia contadores).
 *  - `source`:  de onde veio (`entries` = lista real, `counters` = so' numero).
 *
 * `count > 0 && classes.length === 0` significa "leu as entradas e nenhuma casa
 * com o vocabulario" — diferente de "nao ha known issues". O relatorio precisa
 * distinguir as duas coisas, senao a ausencia de aviso vira falsa tranquilidade.
 */
export function knownClassesFrom(knownIssues) {
  const list = entries(knownIssues);
  if (!list.length) {
    const total = knownIssues && typeof knownIssues === 'object'
      ? Number(knownIssues.total ?? knownIssues.unique ?? 0) || 0 : 0;
    return {
      classes: [], count: 0, total,
      source: total ? 'counters' : 'none',
      note: total
        ? `${total} known issue(s) declaradas como contagem — a plataforma nao expoe o texto aqui; checar a mao na pagina do programa`
        : null,
    };
  }
  const found = new Set();
  for (const e of list) {
    const blob = textOf(e).toLowerCase();
    if (!blob) continue;
    for (const c of CLASSES) {
      const pats = ALIASES[c] || [c.replace(/-/g, '[- ]')];
      if (pats.some((p) => new RegExp(`\\b${p}\\b`).test(blob))) found.add(c);
    }
  }
  const classes = [...found];
  return {
    classes,
    count: list.length,
    total: list.length,
    source: 'entries',
    note: classes.length === 0 && list.length > 0
      ? `${list.length} entrada(s) lidas e nenhuma casa com o vocabulario de classe — ler a mao antes de assumir ineditismo`
      : null,
  };
}
