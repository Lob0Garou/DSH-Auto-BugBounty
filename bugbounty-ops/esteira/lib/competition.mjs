// Competicao — o criterio que faltava para escolher ONDE gastar as duas semanas.
//
// O banco de 132 hipoteses ordena o QUE testar. Nada ordenava ONDE testar: o
// `buildQueue` lia a campanha e a espec, e o campo `saturation` do template
// ("baixa|media|alta") nunca era lido por ninguem. Resultado medido nos 26
// escopos capturados: alvo com 4.252 submissoes nos ultimos 90 dias entrava na
// fila com o mesmo peso de alvo com 12, e o operador gastava o orcamento de
// tempo no primeiro.
//
// O indice aqui NAO e' probabilidade de achar bug — e' densidade de concorrencia
// ja medida pelo proprio programa (submissoes, resolvidos, hall of fame, known
// issues). Ele responde uma pergunta so': "quantos pesquisadores ja passaram
// por este ativo antes de mim, nos ultimos 90 dias?".
//
// Funcao pura: sem rede, sem disco, sem relogio alem do `now` injetado.

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

/** Numero que o escopo declara, venha ele como numero, string com $/virgula ou objeto. */
function num(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (v && typeof v === 'object') return num(v.value ?? v.count ?? v.total);
  if (typeof v !== 'string') return null;
  let s = v.replace(/[^\d.,]/g, '');
  if (!s) return null;
  const lastComma = s.lastIndexOf(',');
  const lastDot = s.lastIndexOf('.');
  if (lastComma >= 0 && lastDot >= 0) {
    // Ambos presentes: o ULTIMO delimita os centavos ("1.500,00" ou "1,500.00").
    s = lastComma > lastDot
      ? s.replace(/\./g, '').replace(',', '.')
      : s.replace(/,/g, '');
  } else if (lastComma >= 0) {
    // So' virgula. Grupo de 3 digitos depois da virgula ate' o fim = milhar
    // ("3,500"); qualquer outro caso e' decimal ("3,5").
    s = /,\d{3}$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
  } else if (lastDot >= 0) {
    // So' ponto, mesma regra espelhada: "7.000" e' sete mil, "1.2" e' um e dois.
    s = /\.\d{3}$/.test(s) && !/\.\d{3}\./.test(s) ? s.replace(/\./g, '') : s;
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Faixa declarada do programa, normalizada para numero. Aceita P1..P5, low..critical e `faixa`. */
export function rewardBand(rewards) {
  if (!rewards || typeof rewards !== 'object') return null;
  const flat = [];
  let min = null;
  const push = (v, allowZero = false) => {
    const arr = Array.isArray(v) ? v : [v];
    for (const x of arr) {
      const n = num(x);
      if (n == null) continue;
      if (n > 0) flat.push(n);
      if ((n > 0 || allowZero) && (min == null || n < min)) min = n;
    }
  };
  if (Array.isArray(rewards) || ('min' in rewards && !('P1' in rewards))) {
    push(rewards.min, true); push(rewards.max);
  } else if (Array.isArray(rewards.faixa)) {
    // YesWeHack devolve `{faixa:[min,max], _currency:[...]}` — sem `min`/`max`
    // nomeados e sem tiers. Ler so' `min`/`max` deixava 8 escopos sem faixa.
    push(rewards.faixa[0], true); push(rewards.faixa[1]);
  } else {
    for (const [k, v] of Object.entries(rewards)) if (!k.startsWith('_')) push(v);
  }
  if (min == null && !flat.length) return null;
  return {
    min: min ?? Math.min(...flat),
    max: flat.length ? Math.max(...flat) : null,
    currency: rewards.currency || rewards._currency?.[0] || null,
  };
}

/**
 * Contadores de saturacao que cada plataforma realmente expoe.
 *
 * bugcrowd:  stats.counters.rewardedVulnerabilities / averagePayout, stats.hallOfFame,
 *            stats.knownIssues {unique,total}
 * hackerone: stats.resolved, stats.last90 (submissoes nos ultimos 90 dias),
 *            stats.responseEfficiency, rewards {min,max,avgUpper}
 * intigriti: stats.submissionCount, stats.acceptedSubmissionCount, stats.averagePayout
 * yeswehack: stats.submissions / stats.reports (quando presentes)
 *
 * Ausente e' ausente: nao vira zero, porque zero seria "ninguem testou" — o
 * oposto da verdade quando o programa so nao publica o numero.
 */
export function saturationSignals(scope) {
  const s = scope?.stats || {};
  const c = s.counters || {};
  const per90 = num(s.last90);
  const submissions = num(s.submissionCount) ?? num(s.submissions) ?? num(s.reports)
    ?? num(s.reportsCount);
  const resolved = num(s.resolved);
  const rewarded = num(c.rewardedVulnerabilities) ?? num(s.acceptedSubmissionCount);
  const hof = num(s.hallOfFame);
  const knownIssues = s.knownIssues && typeof s.knownIssues === 'object'
    ? num(s.knownIssues.total) ?? num(s.knownIssues.unique) : null;
  // YesWeHack publica `avgPerAsset` — media de reports por alvo, que e' o sinal
  // mais honesto de saturacao por ativo que qualquer plataforma entrega hoje.
  const avgPerAsset = num(s.avgPerAsset);
  return { per90, submissions, resolved, rewarded, hof, knownIssues, avgPerAsset };
}

/**
 * Densidade de concorrencia, 0 (ninguem) a 1 (saturado).
 *
 * Cada sinal entra normalizado por um teto que separa os escopos que ja vimos em
 * dois grupos claros: abaixo de ~50 o programa e' pequeno, acima de ~2.000 nos
 * ultimos 90 dias o ativo esta com fila. Os pesos somam 1 e o resultado e' a
 * media dos sinais presentes — sinal ausente nao puxa para baixo.
 */
export function competitionIndex(scope, { now = Date.now() } = {}) {
  const sig = saturationSignals(scope);
  const parts = [];
  const reasons = [];
  const add = (name, value, ceiling, weight, label) => {
    if (value == null) return;
    const n = clamp(value / ceiling, 0, 1);
    parts.push({ name, value, normalized: n, weight });
    reasons.push(`${label}=${value} (${(n * 100).toFixed(0)}% do teto)`);
  };
  add('per90', sig.per90, 2000, 0.45, 'submissoes/90d');
  add('submissions', sig.submissions, 2000, 0.30, 'submissoes');
  add('resolved', sig.resolved, 3000, 0.15, 'resolvidos');
  add('avgPerAsset', sig.avgPerAsset, 200, 0.35, 'reports/ativo');
  add('knownIssues', sig.knownIssues, 300, 0.10, 'known issues');
  add('hof', sig.hof, 300, 0.10, 'hall of fame');
  add('rewarded', sig.rewarded, 300, 0.10, 'pagas');

  const wsum = parts.reduce((t, p) => t + p.weight, 0);
  const raw = wsum ? parts.reduce((t, p) => t + p.normalized * p.weight, 0) / wsum : null;

  // `saturation` do template e' declaracao humana; entra como ancora, nao como
  // verdade. Quando o numero medido discorda da declaracao, quem manda e' o
  // numero e o relatorio diz que discordou.
  const declared = String(scope?.saturation || '').trim().toLowerCase();
  const declaredLevel = /^(baixa|baixo|low)$/.test(declared) ? 0.2
    : /^(m[ée]dia|medio|medium)$/.test(declared) ? 0.5
      : /^(alta|alto|high)$/.test(declared) ? 0.8 : null;
  const conflict = raw != null && declaredLevel != null && Math.abs(raw - declaredLevel) > 0.34;

  const index = raw == null ? declaredLevel : raw;
  const level = index == null ? 'desconhecida'
    : index >= 0.66 ? 'alta' : index >= 0.33 ? 'média' : 'baixa';
  return {
    index: index == null ? null : Number(index.toFixed(3)),
    level,
    declared: declared || null,
    conflict,
    signals: sig,
    reasons,
    // Idade do escopo muda a leitura do indice: HoF de 8 meses atras nao diz
    // nada sobre a fila desta semana.
    ageDays: Number.isFinite(Date.parse(scope?.capturedAt))
      ? Math.floor((now - Date.parse(scope.capturedAt)) / 86400000) : null,
  };
}

/** Severidade maxima que o ativo aceita. `null` = sem teto declarado. */
export function assetCap(url, assets = []) {
  let best = null;
  let host = null;
  try { host = new URL(url).hostname.toLowerCase(); } catch { return null; }
  for (const a of Array.isArray(assets) ? assets : []) {
    const raw = String(a?.asset || '').trim();
    if (!raw) continue;
    const wildcard = /^\*\./.test(raw);
    const hostPart = raw.replace(/^https?:\/\//i, '').replace(/^\*\./, '').split(/[/?#]/)[0].toLowerCase();
    if (!hostPart) continue;
    const match = wildcard ? host === hostPart || host.endsWith(`.${hostPart}`) : host === hostPart;
    if (!match) continue;
    const cap = String(a?.maxSeverity || '').trim().toLowerCase();
    const tier = /critical|p1/.test(cap) ? 'P1'
      : /high|p2/.test(cap) ? 'P2'
        : /medium|p3/.test(cap) ? 'P3'
          : /low|p4/.test(cap) ? 'P4'
            : /info|none|p5/.test(cap) ? 'P5' : null;
    if (!tier) continue;
    if (!best || tier < best) best = tier;
  }
  return best;
}

/**
 * Rebaixa a severidade declarada para o teto do ativo.
 * Severidade acima do teto nao e' otimismo: e' rejeicao garantida com o texto
 * "this asset is rated medium". O achado continua valendo; a faixa e' que mente.
 */
export function capSeverity(severity, url, assets) {
  const cap = assetCap(url, assets);
  if (!cap || !severity) return { severity, cap, capped: false, reason: null };
  // Comparacao por RANK, nao por string: `'P1' <= 'P3'` e' verdadeiro em ordem
  // alfabetica, e era assim que o teto `medium` deixava passar um P1 declarado.
  const rank = (t) => (/^P[1-5]$/.test(String(t || '')) ? Number(String(t)[1]) : 99);
  // rank menor = mais severo. Declarar algo MAIS severo que o teto e' o unico
  // caso que rebaixa; declarar igual ou abaixo do teto passa intacto.
  if (rank(severity) >= rank(cap)) return { severity, cap, capped: false, reason: null };
  return {
    severity: cap, cap, capped: true,
    reason: `teto do ativo ${(() => { try { return new URL(url).hostname; } catch { return url; } })()} é ${cap} — declaração ${severity} rebaixada`,
  };
}
