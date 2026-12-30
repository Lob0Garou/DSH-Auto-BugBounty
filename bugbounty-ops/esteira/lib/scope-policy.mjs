/**
 * Compile the structured allowlist once for a sweep or deepening pass.
 *
 * Bugcrowd entrega o ativo como rotulo em prosa — `Acme MCP - mcp.acme.example`,
 * tipo `other`. A versao anterior descartava o tipo `other`, descartava o que nao
 * parseava como URL e por isso compilava o escopo do Acme inteiro para zero
 * host: toda URL legitima virava "fora do escopo" e o motor parava em exit 4.
 *
 * Duas regras novas, ambas restritivas — so ampliam o reconhecimento do que o
 * programa JA declarou, nunca inventam host:
 *   1. quando o ativo nao parseia, extrai host/URL de dentro do rotulo;
 *   2. host sem esquema COM caminho vale como prefixo (`a.acme.example/api`
 *      autoriza a arvore da API, nao apenas o caminho exato).
 * Tipo `cidr` continua sem representacao em URL e e' ignorado; `mobile` e os
 * app-store ids tambem.
 */
const NON_HTTP_TYPES = /^(mobile|cidr|google_play_app_id|apple_store_app_id)$/i;

/** Um host plausivel dentro de um rotulo: `host.tld`, `*.host.tld`, com caminho opcional. */
const HOST_TOKEN = /(?:\*\.)?(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}(?::\d{2,5})?(?:\/[^\s,;)"]*)?/gi;

function labelCandidates(raw) {
  // So entra em cena quando o ativo bruto nao e' um host/URL por si. O rotulo do
  // Bugcrowd sempre tem "Nome - host"; pegar todos os tokens cobre variacoes.
  const out = [];
  for (const m of raw.matchAll(HOST_TOKEN)) {
    if (m[0] && !out.includes(m[0])) out.push(m[0]);
  }
  return out;
}

function compileOne(raw) {
  const explicit = /^https?:\/\//i.test(raw);
  const wildcardHost = /^(?:https?:\/\/)?\*\./i.test(raw);
  const candidate = raw.replace(/^(https?:\/\/)?\*\./i, '$1');
  try {
    const slashPrefix = candidate.endsWith('/*');
    const url = new URL((explicit ? '' : 'https://') + (slashPrefix ? candidate.slice(0, -1) : candidate));
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password ||
        url.href.includes('*') || url.hash || /%2f|%5c|%25/i.test(url.pathname)) return null;
    // `/*` sempre foi prefixo. Host sem esquema com caminho concreto tambem passa a
    // ser: o programa lista `a.acme.example/api`, nao um verbo nem um recurso exato.
    const prefix = slashPrefix || (!explicit && url.pathname !== '/');
    return [{ url, explicit, prefix, wildcardHost }];
  } catch { return null; }
}

export function scopePolicy({ assets = [], outOfScope = [] } = {}) {
  const compile = (entries, { fromLabel = false } = {}) => entries.flatMap(({ asset, type }) => {
    if (type && NON_HTTP_TYPES.test(type)) return [];
    const raw0 = String(asset ?? '').trim();
    if (!raw0) return [];
    const direct = compileOne(raw0);
    if (direct) {
      // `ip` vem como `1.2.3.4/32`: o /NN nao e' caminho, e' mascara.
      if (/^ip$/i.test(type || '')) {
        const host = raw0.split('/')[0];
        const one = compileOne(host);
        return one || direct;
      }
      return direct;
    }
    if (!fromLabel) return [];
    return labelCandidates(raw0).flatMap((token) => compileOne(token) || []);
  });
  const allowed = compile(assets, { fromLabel: true });
  const denied = compile(outOfScope, { fromLabel: true });
  const matches = (u, { url, explicit, prefix, wildcardHost }) =>
    (!explicit || u.protocol === url.protocol) &&
    (wildcardHost ? u.hostname.endsWith('.' + url.hostname) : u.hostname === url.hostname) &&
    u.port === url.port && (!url.search || url.search === u.search) &&
    (prefix ? u.pathname.startsWith(url.pathname) :
      !explicit && url.pathname === '/' ? true : u.pathname === url.pathname);
  const check = (value) => {
    try {
      const u = new URL(value);
      return ['http:', 'https:'].includes(u.protocol) && !u.username && !u.password &&
        !/%2f|%5c|%25/i.test(u.pathname) &&
        allowed.some((r) => matches(u, r)) && !denied.some((r) => matches(u, r));
    } catch { return false; }
  };
  // Diagnostico para o operador: quantos hosts o escopo realmente compila.
  check.rules = allowed;
  check.denied = denied;
  return check;
}
