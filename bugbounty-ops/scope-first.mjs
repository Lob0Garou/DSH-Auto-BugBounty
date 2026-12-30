#!/usr/bin/env node
// scope-first.mjs — passo OBRIGATÓRIO antes de qualquer caça em programa de plataforma.
// Captura o escopo VIGENTE (não a memória) e escreve SCOPE.md + scope.json.
//
// uso:
//   node scope-first.mjs bugcrowd acme-ogbb
//   node scope-first.mjs https://bugcrowd.com/engagements/acme-ogbb
//   node scope-first.mjs hackerone example-program
//   node scope-first.mjs hackerone https://hackerone.com/example-program --out ./scopes
//
// exit codes:
//   0  escopo capturado com >=1 ativo elegível  -> caça liberada
//   2  nenhum escopo público (legend/privado/locked) -> caça NÃO liberada
//   1  erro de captura

import fs from 'node:fs';
import path from 'node:path';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const argv = process.argv.slice(2);
const flagOut = argv.indexOf('--out');
const OUT_ROOT = flagOut >= 0 ? argv[flagOut + 1] : path.join('bugbounty-ops', 'scopes');
const args = argv.filter((a, i) => a !== '--out' && i !== flagOut + 1 || flagOut < 0);
let [rawPlatform, rawTarget] = args;
if (!rawTarget && /^https?:\/\//i.test(rawPlatform || '')) { rawTarget = rawPlatform; rawPlatform = null; }
const argsOk = Boolean(rawTarget && (rawPlatform || /^https?:\/\//i.test(rawTarget)));
if (!argsOk) console.error('uso: node scope-first.mjs <bugcrowd|hackerone|intigriti> <slug|company/handle|url> [--out DIR]');

const nowUtc = new Date().toISOString();
const get = async (url, accept = 'text/html,application/json') => {
  const r = await fetch(url, { headers: { 'user-agent': UA, accept, 'accept-language': 'en-US,en;q=0.9' } });
  return { status: r.status, ct: r.headers.get('content-type') || '', body: await r.text(), url: r.url };
};
const attrUnescape = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const strip = (h) => String(h || '')
  .replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|li|h\d|tr|div|ol|ul)>/gi, '\n').replace(/<li>/gi, '• ')
  .replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const usd = (c) => (c == null ? null : (c / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }));

// ---------------------------------------------------------------- BUG CROWD
async function bugcrowd(slug) {
  const page = await get(`https://bugcrowd.com/engagements/${slug}`);
  if (page.status !== 200) throw new Error(`engagement page ${page.status}`);
  const html = page.body;
  const anchor = html.indexOf('data-api-endpoints="');
  if (anchor < 0) throw new Error('data-api-endpoints ausente (programa privado ou slug inválido)');
  const from = anchor + 'data-api-endpoints="'.length;
  const eps = JSON.parse(attrUnescape(html.slice(from, html.indexOf('"', from))));
  const docUrl = eps?.engagementBriefApi?.getBriefVersionDocument;
  if (!docUrl) throw new Error('endpoint do brief ausente');
  const doc = JSON.parse((await get(`https://bugcrowd.com${docUrl}.json`, 'application/json')).body);
  const brief = doc?.data?.brief;
  const groups = doc?.data?.scope || [];

  // a tabela "Target Information | URL | Description | Focus Area(s)" vive no descriptionHtml do grupo
  const meta = {};
  for (const g of groups) {
    const trs = [...String(g.descriptionHtml || '').matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)];
    for (const tr of trs) {
      const cells = [...tr[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((m) => strip(m[1]));
      if (cells.length < 3) continue;
      const key = (cells[0] || cells[1] || '').trim();
      if (!key || /^target information$/i.test(key)) continue;
      meta[key] = { desc: cells[2] || null, focus: cells[3] || null };
    }
  }
  const metaLookup = (name, uri) => {
    const k = Object.keys(meta).find((x) => (name && x.includes(name)) || (uri && x.includes(uri)));
    return k ? meta[k] : null;
  };

  const assets = [];
  const outOfScope = [];
  for (const g of groups) {
    for (const t of g.targets || []) {
      const m2 = metaLookup(t.name, t.uri);
      const row = {
        asset: t.name || t.uri || '',
        type: t.category || 'other',
        eligible: Boolean(g.inScope),
        maxSeverity: null,
        instruction: [m2?.desc, m2?.focus ? ('foco: ' + m2.focus) : null].filter(Boolean).join(' — ') || strip(t.description) || null,
        tags: (t.tags || []).map((x) => x.name),
      };
      if (g.inScope) assets.push(row); else outOfScope.push(row);
    }
  }

  const inGroup = groups.find((g) => g.inScope);
  const rr = inGroup?.rewardRange || null;
  const rewards = rr ? {
    P1: [usd(rr.p1MinCents), usd(rr.p1MaxCents)],
    P2: [usd(rr.p2MinCents), usd(rr.p2MaxCents)],
    P3: [usd(rr.p3MinCents), usd(rr.p3MaxCents)],
    P4: [usd(rr.p4MinCents), usd(rr.p4MaxCents)],
    P5: [usd(rr.p5MinCents), usd(rr.p5MaxCents)],
  } : null;

  const stats = {};
  try { stats.counters = JSON.parse((await get(`https://bugcrowd.com/engagements/${slug}/statistics`, 'application/json')).body); } catch { /* opcional */ }
  try {
    const hof = JSON.parse((await get(`https://bugcrowd.com/engagements/${slug}/hall_of_fames.json`, 'application/json')).body);
    stats.hallOfFame = hof?.pagination_meta?.totalCount ?? null;
  } catch { /* opcional */ }
  try {
    const ki = await get(`https://bugcrowd.com/engagements/${slug}/engagement_known_issues.json`, 'application/json');
    stats.knownIssues = ki.status === 200 ? JSON.parse(ki.body) : { locked: true, status: ki.status };
  } catch { /* opcional */ }

  // The policy that governs a submission covers both prose fields. Capturing only
  // `description` produced a 1.5 KB rulesRaw with no exclusions section, and the
  // triage gate reads rulesRaw as the authoritative policy: it then reported every
  // real capture as truncated and blocked the case for a gap the platform never had.
  const policyText = [strip(brief?.description), strip(brief?.targetsOverview)].filter(Boolean).join('\n');
  const text = policyText;
  const exclusions = text.split('\n').filter((l) => /out of scope|not in scope|will not be|excluded|ineligible|exception|do not/i.test(l)).slice(0, 40);

  return {
    platform: 'bugcrowd',
    slug,
    url: `https://bugcrowd.com/engagements/${slug}`,
    name: brief?.name || slug,
    state: doc?.data?.engagement?.state || null,
    participation: doc?.data?.engagementConfiguration?.participation || null,
    safeHarbor: brief?.safeHarborStatus?.status || null,
    vrt: doc?.vrtVersion || doc?.data?.vrtVersion || null,
    assets,
    outOfScope,
    rewards,
    stats,
    exclusions,
    // The cap has to exceed the real policy length. A 4000-character slice of a
    // 10 KB brief lands mid-sentence, and a slice that ends exactly at the limit is
    // read downstream as "truncated" — the gate then refuses the case on evidence
    // the platform did provide. 40 KB covers every Bugcrowd brief seen so far.
    rulesRaw: policyText.slice(0, 40000),
    capturedAt: nowUtc,
  };
}

// --------------------------------------------------------------- HACKER ONE
async function hackerone(handle) {
  const Q = `query($h:String!){ team(handle:$h){ handle name state offers_bounties currency minimum_bounty
    maximum_bounty_table_value average_bounty_upper_amount response_efficiency_percentage triage_active
    resolved_report_count reports_received_last_90_days policy
    structured_scopes(first:500){ edges { node { asset_identifier asset_type eligible_for_bounty eligible_for_submission max_severity instruction archived_at created_at updated_at } } } } }`;
  const r = await fetch('https://hackerone.com/graphql', {
    method: 'POST',
    headers: { 'user-agent': UA, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ query: Q, variables: { h: handle } }),
  });
  const j = await r.json();
  if (j.errors) throw new Error(JSON.stringify(j.errors).slice(0, 300));
  const t = j.data?.team;
  if (!t) throw new Error('programa inexistente ou privado');
  const nodes = (t.structured_scopes?.edges || []).map((e) => e.node);
  // archived_at != null => o ativo saiu do escopo publico (o HackerOne deixa de
  // renderizar a linha na policy). Sem este filtro o SCOPE.md infla a lista com
  // ativos que o formulario de submissao nem oferece.
  const live = nodes.filter((n) => !n.archived_at);
  const assets = live.filter((n) => n.eligible_for_submission !== false).map((n) => ({
    asset: n.asset_identifier, type: n.asset_type, eligible: Boolean(n.eligible_for_bounty),
    maxSeverity: n.max_severity || null, instruction: n.instruction || null, tags: [],
    // Data por ativo = o sinal de duplicata que importa: ativo criado ontem está
    // vazio de relatórios, mesmo num programa saturado.
    created_at: n.created_at || null, updated_at: n.updated_at || null,
  }));
  const outOfScope = live.filter((n) => n.eligible_for_submission === false).map((n) => ({
    asset: n.asset_identifier, type: n.asset_type, eligible: false, maxSeverity: n.max_severity || null,
    instruction: n.instruction || null, tags: [],
  }));
  const archived = nodes.filter((n) => n.archived_at).map((n) => ({
    asset: n.asset_identifier, type: n.asset_type, archivedAt: n.archived_at,
    wasEligible: Boolean(n.eligible_for_bounty), maxSeverity: n.max_severity || null,
  }));
  return {
    platform: 'hackerone',
    slug: handle,
    url: `https://hackerone.com/${handle}`,
    name: t.name || handle,
    state: t.state || null,
    participation: t.offers_bounties ? 'bounty' : 'vdp',
    safeHarbor: null,
    vrt: null,
    assets,
    outOfScope,
    archived,
    rewards: t.maximum_bounty_table_value ? {
      min: t.minimum_bounty, max: t.maximum_bounty_table_value, avgUpper: t.average_bounty_upper_amount, currency: t.currency || 'USD',
    } : null,
    stats: {
      resolved: t.resolved_report_count, last90: t.reports_received_last_90_days,
      responseEfficiency: t.response_efficiency_percentage, triage: t.triage_active,
    },
    exclusions: strip(t.policy).split(/\n|•/).filter((l) => /out of scope|not in scope|excluded|ineligible/i.test(l)).slice(0, 40),
    rulesRaw: strip(t.policy).slice(0, 4000),
    capturedAt: nowUtc,
  };
}

// ----------------------------------------------------------------- INTIGRITI
// A listagem publica e' Stencil (render no cliente); o dado real vem de
//   GET https://app.intigriti.com/api/core/public/programs/<companyHandle>/<handle>
// que responde 200 application/json sem autenticacao e traz assetsCollection,
// bountyTables, inScopes/outOfScopes e as metricas de exposicao.
// typeId nao tem semantica estavel entre programas (o mesmo id ja veio como
// hostname num programa e como IP em outro). O rotulo sai da FORMA do ativo;
// o typeId so entra como fallback.
const IG_TYPE_FALLBACK = { 1: 'domain', 2: 'url', 3: 'api', 4: 'cidr', 5: 'mobile', 6: 'mobile', 7: 'wildcard' };
const igType = (name, typeId) => {
  const s = String(name || '').trim();
  // "→" e' como o Intigriti escreve ativo de cliente ("<conta> → Latest Browser
  // Extension"); o typeId nesse caso vem 6 e viraria "mobile", mandando o recon
  // para app store em vez de extensao/desktop.
  if (/\u2192/.test(s) || /\b(extension|cli|desktop app|mobile app)\b/i.test(s)) return 'client';
  if (/^\*\./.test(s) || /\*/.test(s)) return 'wildcard';
  if (/^\d{1,3}(\.\d{1,3}){3}\/\d{1,2}$/.test(s)) return 'cidr';
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(s)) return 'ip';
  if (/^https?:\/\//i.test(s)) return 'url';
  if (/[?&=]/.test(s) || /\/[^/]+\//.test(s)) return 'url-path';
  if (/^[a-z0-9.-]+\.[a-z]{2,}\/?$/i.test(s)) return 'domain';
  return IG_TYPE_FALLBACK[typeId] || `type${typeId}`;
};
const IG_BAND_KEYS = [[0.1, 3.9, 'low'], [4, 6.9, 'medium'], [7, 8.9, 'high'], [9, 9.4, 'critical'], [9.5, 10, 'exceptional']];
const igBand = (lo, hi) => {
  for (const [a, b, name] of IG_BAND_KEYS) if (Math.abs(lo - a) < 0.05 && Math.abs(hi - b) < 0.05) return name;
  return `${lo}-${hi}`;
};

async function intigriti(slug) {
  const [co, h] = String(slug).split('/');
  if (!co || !h) throw new Error('use intigriti <companyHandle>/<handle>');
  const r = await get(`https://app.intigriti.com/api/core/public/programs/${co}/${h}`, 'application/json');
  if (r.status !== 200) throw new Error(`programa ${co}/${h} respondeu ${r.status} (privado, inexistente ou handle errado)`);
  const j = JSON.parse(r.body);

  // ativos: assetsCollection[].content.assetsAndGroups[] e' o GRUPO; o alvo literal
  // mora em grupo.assets[]. Ler so o grupo grava "Example API" como ativo, perde
  // o alvo (https://events.example.com/api/) e — pior — registra o grupo
  // "Out of Scope Assets" como elegivel a bounty, autorizando o que o programa
  // exclui. Grupo OOS vira ativo inelegivel em outOfScope.
  const seen = new Set();
  const assets = [];
  const oosAssets = [];
  for (const blk of j.assetsCollection || []) {
    for (const g of blk?.content?.assetsAndGroups || []) {
      const groupName = String(g?.name || '').trim();
      const groupOos =
        /out\s*of\s*scope/i.test(groupName) ||
        (Array.isArray(g?.assets) && g.assets.length > 0 && g.assets.every((x) => x?.bountyTierId === 5));
      const rows = (Array.isArray(g?.assets) && g.assets.length ? g.assets : [g]).map((x) => ({
        name: String(x?.name || '').trim(),
        typeId: x?.typeId,
        description: x?.description || null,
        bountyTierId: x?.bountyTierId ?? null,
        kickback: Boolean(x?.isKickbackEnabled),
      }));
      for (const r of rows) {
        if (!r.name || seen.has(r.name)) continue;
        seen.add(r.name);
        const row = {
          asset: r.name,
          type: igType(r.name, r.typeId),
          eligible: !groupOos,
          maxSeverity: null,
          instruction: r.description,
          bountyTierId: r.bountyTierId,
          kickback: r.kickback,
        };
        (groupOos ? oosAssets : assets).push(row);
      }
    }
  }

  // faixas de bounty: bountyTables[].content.bountyRows[] -> {currency, bands}
  const rewards = {};
  let currency = null;
  for (const t of j.bountyTables || []) {
    const c = t?.content;
    if (!c) continue;
    currency = currency || c.currency;
    for (const row of c.bountyRows || []) {
      for (const band of row.bountyRanges || []) {
        const key = igBand(band.minScore, band.maxScore);
        const lo = band.minBounty?.value;
        const hi = band.maxBounty?.value;
        if (lo == null && hi == null) continue;
        const prev = rewards[key] || [Infinity, -Infinity];
        rewards[key] = [Math.min(prev[0], lo ?? Infinity), Math.max(prev[1], hi ?? -Infinity)];
      }
    }
  }
  for (const k of Object.keys(rewards)) {
    rewards[k] = rewards[k].map((v) => (Number.isFinite(v) ? v : null));
  }

  const md = (arr) => (arr || []).map((x) => strip(x?.content?.content)).filter(Boolean).join('\n\n');

  return {
    platform: 'intigriti',
    slug: `${co}/${h}`,
    url: `https://app.intigriti.com/programs/${co}/${h}/detail`,
    name: j.name || h,
    state: j.status === 3 ? 'public' : `status ${j.status}`,
    participation: j.confidentialityLevel === 4 ? 'public' : `confidentiality ${j.confidentialityLevel}`,
    safeHarbor: null,
    vrt: null,
    assets,
    outOfScope: (() => {
      // a API repete colecoes; dedup pelo texto inteiro normalizado (varios
      // blocos compartilham a primeira frase e divergem depois — cortar na
      // primeira linha esconderia a diferenca)
      const seen = new Set();
      const rows = [];
      for (const x of j.outOfScopes || []) {
        const txt = strip(x?.content?.content).replace(/\s+/g, ' ').trim();
        if (!txt || seen.has(txt)) continue;
        seen.add(txt);
        rows.push({
          asset: txt.length > 220 ? `${txt.slice(0, 217)}…` : txt,
          type: 'texto', eligible: false, maxSeverity: null, instruction: null,
        });
      }
      return [...oosAssets, ...rows];
    })(),
    rewards: Object.keys(rewards).length
      ? { ...rewards, _currency: [currency, currency] }
      : null,
    stats: {
      averagePayout: j.averagePayout || null,
      submissionCount: j.submissionCount ?? null,
      acceptedSubmissionCount: j.acceptedSubmissionCount ?? null,
      lastActivity: (j.lastActivity || []).length,
      assetsInCollection: assets.length,
    },
    exclusions: strip(md(j.outOfScopes)).split('\n').filter((l) => l.trim().length > 3).slice(0, 40),
    rulesRaw: md(j.inScopes).slice(0, 4000),
    capturedAt: nowUtc,
  };
}

// ---------------------------------------------------------------- yeswehack
// API publica: GET https://api.yeswehack.com/programs/<slug>
// Campos uteis medidos em 2026-11-05:
//   programa: name, type, status, public, bounty, reports_count, bounty_reward_min/max,
//             scopes[], out_of_scope, qualifying_vulnerability, reward_grid_*,
//             last_update_at, restricted_ips, account_access, report_submission_cost
//   asset:    {scope, scope_type, scope_type_name, asset_value, report_count}
//
// `report_count` POR ATIVO e o melhor sinal anti-duplicata de qualquer plataforma
// que ja medimos — melhor que o HackerOne, que so da created_at.
const YWH_TYPES = {
  'web-application': 'web', 'api': 'api', 'mobile-application-android': 'android',
  'mobile-application-ios': 'ios', 'native-application': 'desktop', 'ip-range': 'cidr',
  'wildcard': 'wildcard', 'domain': 'domain', 'hardware': 'hardware', 'other': 'other',
};

async function yeswehack(slug) {
  const r = await get(`https://api.yeswehack.com/programs/${slug}`, 'application/json');
  if (r.status !== 200) throw new Error(`programa ${slug} respondeu ${r.status} (privado, arquivado ou slug errado)`);
  const j = JSON.parse(r.body);

  const assets = (j.scopes || []).map((s) => ({
    asset: String(s.scope || '').trim(),
    type: YWH_TYPES[s.scope_type] || s.scope_type || 'outro',
    eligible: true,
    maxSeverity: s.asset_value || null,
    instruction: null,
    // report_count por ativo = saturacao medida, nao estimada
    reportCount: s.report_count ?? null,
    created_at: null,
    updated_at: null,
  })).filter((a) => a.asset);

  // faixas: reward_grid_<band> -> array de {reward, ...} ou objeto
  const rewards = {};
  let currency = null;
  const bands = [['critical', 'reward_grid_critical'], ['high', 'reward_grid_high'],
    ['medium', 'reward_grid_medium'], ['low', 'reward_grid_low'], ['very low', 'reward_grid_very_low']];
  for (const [name, key] of bands) {
    const grid = j[key];
    if (!grid) continue;
    const walk = (node, seenCur) => {
      const cur = node?.currency || seenCur;
      if (node?.currency) currency = currency || node.currency;
      if (typeof node?.reward === 'number') return { lo: node.reward, hi: node.reward, cur };
      let lo = Infinity, hi = -Infinity;
      for (const v of Object.values(node || {})) {
        if (v && typeof v === 'object') {
          const sub = walk(v, cur);
          if (sub) { lo = Math.min(lo, sub.lo); hi = Math.max(hi, sub.hi); }
        }
      }
      return Number.isFinite(lo) ? { lo, hi, cur } : null;
    };
    const w = walk(grid, null);
    if (w) rewards[name] = [w.lo, w.hi];
  }
  if (j.bounty_reward_max != null && Object.keys(rewards).length === 0) {
    rewards['faixa'] = [j.bounty_reward_min ?? null, j.bounty_reward_max];
  }

  const txt = (v) => (typeof v === 'string' ? strip(v) : Array.isArray(v) ? v.map(txt).filter(Boolean).join('\n') : '');

  return {
    platform: 'yeswehack',
    slug,
    url: `https://yeswehack.com/programs/${slug}`,
    name: j.title || slug,
    state: j.archived ? 'arquivado' : j.disabled ? 'desativado' : j.public ? 'público' : 'privado',
    participation: j.type || null,
    safeHarbor: null,
    vrt: null,
    assets,
    outOfScope: (Array.isArray(j.out_of_scope) ? j.out_of_scope : [])
      .map(txt).filter(Boolean).map((t) => ({ asset: t.slice(0, 220), type: 'texto', eligible: false, maxSeverity: null, instruction: null })),
    rewards: Object.keys(rewards).length ? { ...rewards, _currency: [currency || 'EUR', currency || 'EUR'] } : null,
    stats: {
      reportsCount: j.reports_count ?? null,
      reportsImported: j.reports_imported_count ?? null,
      scopesCount: j.scopes_count ?? null,
      reportCountPerScope: j.report_count_per_scope ?? null,
      lastUpdateAt: j.last_update_at ?? null,
      submissionCost: j.report_submission_cost ?? null,
      hacktivity: Boolean(j.hacktivity),
      hallOfFame: Boolean(j.hall_of_fame),
      assetsInCollection: assets.length,
      // media de relatorios por ativo, quando o programa declara o total
      avgPerAsset: (j.reports_count && assets.length) ? Math.round((j.reports_count / assets.length) * 100) / 100 : null,
    },
    exclusions: txt(j.out_of_scope).split('\n').filter((l) => l.trim().length > 3).slice(0, 40),
    rulesRaw: (txt(j.rules) || strip(String(j.rules_html || '').replace(/<[^>]+>/g, ' '))).slice(0, 4000),
    capturedAt: nowUtc,
  };
}

// ------------------------------------------------------------------ RENDER
function render(m) {
  const L = [];
  const eligible = m.assets.filter((a) => a.eligible);
  L.push(`# SCOPE — ${m.name}`);
  L.push('');
  L.push(`- plataforma: **${m.platform}** (${m.slug})`);
  L.push(`- fonte: ${m.url}`);
  L.push(`- capturado: ${m.capturedAt}`);
  L.push(`- estado: ${m.state ?? 'n/d'} · participação: ${m.participation ?? 'n/d'}${m.safeHarbor ? ` · safe harbor: ${m.safeHarbor}` : ''}${m.vrt ? ` · VRT: ${m.vrt}` : ''}`);
  L.push(`- **ativos no escopo: ${m.assets.length} (elegíveis a bounty: ${eligible.length})**`);
  L.push('');
  if (m.rewards) {
    L.push('## Recompensas');
    if (m.platform === 'hackerone') {
      L.push(`mín ${m.rewards.min ?? '-'} · máx ${m.rewards.max ?? '-'} · média superior ${m.rewards.avgUpper ?? '-'} ${m.rewards.currency || ''}`);
    } else {
      L.push('| severidade (score) | faixa |');
      L.push('|---|---|');
      for (const [k, v] of Object.entries(m.rewards)) {
        if (k.startsWith('_')) continue;
        const cur = m.rewards._currency?.[0] ? ` ${m.rewards._currency[0]}` : '';
        L.push(`| ${k} | ${v[0] ?? '—'} – ${v[1] ?? '—'}${cur} |`);
      }
    }
    L.push('');
  }
  L.push('## In scope');
  L.push('| # | ativo | tipo | bounty | sev. máx | instrução |');
  L.push('|---|---|---|---|---|---|');
  m.assets.forEach((a, i) => L.push(`| ${i + 1} | \`${a.asset}\` | ${a.type} | ${a.eligible ? 'sim' : 'não'} | ${a.maxSeverity ?? '-'} | ${(a.instruction || '-').replace(/\s+/g, ' ').replace(/\|/g, '/').slice(0, 160)} |`));
  L.push('');
  if (m.outOfScope.length) {
    L.push('## Out of scope (explícito)');
    for (const a of m.outOfScope) L.push(`- \`${a.asset}\` (${a.type})`);
    L.push('');
  }
  if (m.archived?.length) {
    L.push('## Entradas arquivadas (não usar como âncora)');
    L.push('O HackerOne guarda estas entradas mas deixou de renderizá-las na policy; o formulário de submissão não as oferece. **Arquivar a entrada não prova que o domínio saiu do escopo** — é uma pergunta separada, que este capturador não responde. Para um host que também caia sob um wildcard ativo, a cobertura é interpretação sujeita a triagem, não consequência do `archived_at`. Na dúvida, ancorar o relatório num ativo explícito e vivo.');
    L.push('');
    for (const a of m.archived) L.push(`- \`${a.asset}\` (${a.type}) — arquivado em ${a.archivedAt.slice(0, 10)}${a.wasEligible ? '' : ' · não elegível'}`);
    L.push('');
  }
  if (m.stats && Object.keys(m.stats).length) {
    L.push('## Exposição / saturação');
    L.push('```json');
    L.push(JSON.stringify(m.stats, null, 1));
    L.push('```');
    L.push('');
  }
  if (m.exclusions.length) {
    L.push('## Exclusões / inelegibilidades detectadas');
    for (const e of m.exclusions) L.push(`- ${e.slice(0, 300)}`);
    L.push('');
  }
  L.push('## Regras (texto do programa, bruto)');
  L.push('```');
  L.push(m.rulesRaw);
  L.push('```');
  return L.join('\n');
}

// -------------------------------------------------------------------- MAIN
if (!argsOk) process.exitCode = 1; else try {
  let platform = rawPlatform;
  let target = rawTarget;
  const asUrl = (() => { try { return new URL(rawTarget); } catch { return null; } })();
  if (asUrl) {
    platform = /bugcrowd\.com$/.test(asUrl.hostname) ? 'bugcrowd'
      : /hackerone\.com$/.test(asUrl.hostname) ? 'hackerone'
        : /yeswehack\.com$/.test(asUrl.hostname) ? 'yeswehack'
          : /intigriti\.com$/.test(asUrl.hostname) ? 'intigriti' : platform;
    const seg = asUrl.pathname.split('/').filter(Boolean);
    // intigriti: /programs/<companyHandle>/<handle>/detail -> "co/handle"
    target = platform === 'intigriti' && seg[0] === 'programs'
      ? `${seg[1]}/${seg[2]}`
      : seg.pop();
  }
  const model = platform === 'bugcrowd' ? await bugcrowd(target)
    : platform === 'hackerone' ? await hackerone(target)
      : platform === 'intigriti' ? await intigriti(target)
        : platform === 'yeswehack' ? await yeswehack(target)
          : null;
  if (!model) throw new Error(`plataforma não suportada: ${platform} (use bugcrowd|hackerone|intigriti|yeswehack)`);

  const dirName = `${model.platform}-${String(model.slug).replace(/[^a-z0-9.-]+/gi, '-')}`;
  const dir = path.join(OUT_ROOT, dirName);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'scope.json'), JSON.stringify(model, null, 1));
  fs.writeFileSync(path.join(dir, 'SCOPE.md'), render(model));

  const eligible = model.assets.filter((a) => a.eligible).length;
  // OPEN exige ativo vivo E elegível a bounty. Só "assets.length > 0" abria o
  // gate em programa cujo único conteúdo são ativos inelegíveis, e escondia
  // captura de programa privado/locked.
  // O estado vem localizado por plataforma ("público" no YesWeHack); testar só
  // /public/i travava o gate em todo programa YesWeHack mesmo com escopo vivo.
  //
  // Bugcrowd: `engagement.state` é a FASE do ciclo de vida (draft/in_progress/
  // paused/stopped), não um selo de visibilidade. Todo programa Bugcrowd público
  // capturado lê `in_progress` — estado visto em engajamentos anteriores — então
  // `public` nunca aparecia e o gate travava programa pago vivo.
  // A visibilidade real é `participation: open`, e a captura já provou que a
  // página e o brief foram lidos: se fossem privados, o fetch teria falhado antes.
  const publicState =
    model.platform === 'bugcrowd'
      ? model.participation === 'open' && !/^(draft|paused|stopped|archived)$/i.test(String(model.state || ''))
      : !model.state || /public|público/i.test(String(model.state));
  const gate = eligible > 0 && publicState ? 'OPEN' : 'LOCKED';
  const reasons = [];
  if (model.assets.length === 0) reasons.push('nenhum ativo vivo');
  else if (eligible === 0) reasons.push('nenhum ativo elegível a bounty');
  if (!publicState) {
    reasons.push(
      model.platform === 'bugcrowd'
        ? `programa não aberto (participação ${model.participation}, fase ${model.state})`
        : `estado não público (${model.state})`,
    );
  }
  console.log(`SCOPE-FIRST ${gate} | ${model.platform}:${model.slug} | ativos=${model.assets.length} elegíveis=${eligible}${reasons.length ? ` | motivo=${reasons.join('; ')}` : ''}`);
  if (model.rewards && model.platform === 'bugcrowd') console.log(`faixas: ${Object.entries(model.rewards).map(([k, v]) => `${k} ${v[0] ?? '—'}–${v[1] ?? '—'}`).join(' · ')}`);
  if (model.stats?.hallOfFame != null) console.log(`exposição: HoF=${model.stats.hallOfFame} · pagas=${model.stats.counters?.rewardedVulnerabilities ?? '-'} · média=${model.stats.counters?.averagePayout ?? '-'}`);
  if (model.stats?.knownIssues?.unique != null) console.log(`known issues: ${model.stats.knownIssues.unique} únicos / ${model.stats.knownIssues.total} entradas`);
  if (model.stats?.knownIssues?.locked) console.log('known issues: requer sessão autenticada (capture pelo browser)');
  console.log(`escrito: ${path.join(dir, 'SCOPE.md')}`);
  if (gate !== 'OPEN') { console.error('GATE: nenhum ativo público capturado — NÃO iniciar caça.'); process.exitCode = 2; }
} catch (e) {
  console.error(`SCOPE-FIRST ERRO: ${e.message}`);
  process.exitCode = 1;
}
