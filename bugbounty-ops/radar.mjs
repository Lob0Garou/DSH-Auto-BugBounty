#!/usr/bin/env node
/**
 * radar.mjs — target radar for bug bounty program selection.
 *
 * Joins three public datasets into one candidate record per program:
 *   - bug-bounty-roi (TommyClawd)   -> economics: avg payout, participants, triage speed
 *   - bounty-watch   (abdulsalam)   -> freshness: hunt score, scope list, change feed
 *   - bbscope        (sw33tLie)     -> authoritative live scope (optional, needs creds)
 *
 * Emits a ranked shortlist plus the kill reasons for everything rejected.
 * The score is ORDINAL. It orders candidates; it does not predict money.
 *
 * Usage:
 *   node bugbounty-ops/radar.mjs list [--limit 15] [--platform h1,bc]
 *                                     [--min-avg 500] [--max-participants 300]
 *                                     [--vdp] [--json] [--explain]
 *   node bugbounty-ops/radar.mjs new  [--days 14] [--platform h1]
 *   node bugbounty-ops/radar.mjs show <key>
 *   node bugbounty-ops/radar.mjs refresh
 *
 * Stdlib only. No auth required for any source.
 */

import fs from 'node:fs';
import path from 'node:path';

import { writeTargetJson } from './lib/target-handoff.mjs';

// ---------------------------------------------------------------- constants

const CACHE_DIR = path.resolve('.cache/radar');

const SOURCES = {
  roiH1: {
    url: 'https://raw.githubusercontent.com/TommyClawd/bug-bounty-roi/HEAD/research/hackerone-full-dataset.json',
    file: 'roi-hackerone.json',
    ttlH: 24,
  },
  roiBc: {
    url: 'https://raw.githubusercontent.com/TommyClawd/bug-bounty-roi/HEAD/research/bugcrowd-full-dataset.json',
    file: 'roi-bugcrowd.json',
    ttlH: 24,
  },
  bwPrograms: {
    url: 'https://abdulsalam-create.github.io/bounty-watch/data/programs.json',
    file: 'bw-programs.json',
    ttlH: 2,
  },
  bwChanges: {
    url: 'https://abdulsalam-create.github.io/bounty-watch/data/changes.json',
    file: 'bw-changes.json',
    ttlH: 2,
  },
};

// HackenProof não está no bounty-watch nem no bug-bounty-roi. Ele entra por um
// coletor próprio (`hackenproof.mjs`), que grava o cache já normalizado no mesmo
// formato dos outros registros.
//
// O motivo de valer a pena: HackenProof é a ÚNICA das cinco plataformas que
// publica, por programa, o tempo de triagem declarado (`sla.time_to_triage`) e a
// média paga MEDIDA (`total_rewards / valid_reports_count`). Medido em
// 2026-11-11: 288 de 289 programas vivos têm SLA; 267 de 289 têm pagamento
// total. Em Bugcrowd, o `response_efficiency_percentage` do dataset vinha null em
// 227 de 227 — ou seja, "tempo de resposta" era um eixo cego do radar até agora.
//
// O cache é OPCIONAL: se o coletor não rodou, o radar funciona exatamente como
// antes e simplesmente não inclui a plataforma.
const HP_CACHE = path.join(CACHE_DIR, 'hp-programs.json');

// Score weights. Change these, not the formula, when the ranking feels wrong.
const W = {
  payExp: 0.85, // payout is sub-linear: $50k is not 10x better than $5k
  triageBase: 0.5, // a program that ignores reports still costs a block
  triageSpan: 0.7, // 0.5 .. 1.2 multiplier
  triageNeutral: 0.8, // used when response efficiency is unknown
  freshFloor: 0.55, // stale-but-paying programs stay visible
  surfaceFloor: 0.85, // surface shape breaks ties; it must not bury a $10k program
  payCap: 5000, // log scale ceiling
  matHalf: 400, // resolved reports at which maturity halves
  matExp: 0.3,
  econUnknownDiscount: 0.8, // no economics data must not outrank known-good economics
  proofFloor: 0.7, // proof cost breaks ties; it must not reorder the whole list
  throughputFloor: 0.6, // a backed-up queue is a discount, not a death sentence
};

// A program that receives reports and does not resolve them is a duplicate factory.
// 1,164 reports in 90 days with 1 resolved means your report is one of 1,164 in a queue
// nobody empties — worse than a saturated program, because there is no signal at all.
const FLOOD = { minReports: 300, maxThroughput: 0.15 };

// Hosts that are not production. Staging means no real users, which means a bug can be
// proven without a victim, a second account or a legal argument.
const NONPROD = /(^|[.\/-])(dev|develop|staging|stage|stg|qa|uat|test|testing|sandbox|preprod|pre-prod|demo|beta|lab|internal|int|homolog)([.\/-]|$)/i;

// Priors taken from the live datasets (medians over 581 scored programs).
// Used only when a program has no ROI row, and always flagged in the output.
const PRIOR = { avgBounty: 275, participants: 97 };

const HARD = {
  saturatedParticipants: 400,
  saturatedResolved: 150,
  shallowDepth: 0.15,
  shallowScope: 2,
};

// ---------------------------------------------------------------- utilities

const args = process.argv.slice(2);
const cmd = args[0] || 'list';

function flag(name, fallback = undefined) {
  const i = args.indexOf('--' + name);
  if (i === -1) return fallback;
  const v = args[i + 1];
  if (v === undefined || v.startsWith('--')) return true;
  return v;
}
function has(name) {
  return args.includes('--' + name);
}
function num(v, d) {
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
}
function clamp(x, lo, hi) {
  return Math.max(lo, Math.min(hi, x));
}
function daysSince(iso) {
  if (!iso) return null;
  const t = Date.parse(iso.length === 10 ? iso + 'T00:00:00Z' : iso);
  if (!Number.isFinite(t)) return null;
  return Math.floor((Date.now() - t) / 86400000);
}
function mid(lo, hi) {
  if (lo && hi) return (lo + hi) / 2;
  return lo || hi || 0;
}

// ---------------------------------------------------------------- cache

function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}

async function load(name) {
  const src = SOURCES[name];
  const dest = path.join(CACHE_DIR, src.file);
  const force = cmd === 'refresh' || has('refresh');

  if (!force && fs.existsSync(dest)) {
    const ageH = (Date.now() - fs.statSync(dest).mtimeMs) / 3600000;
    if (ageH < src.ttlH) {
      return JSON.parse(fs.readFileSync(dest, 'utf8'));
    }
  }

  process.stderr.write(`[radar] fetching ${name} ... `);
  const res = await fetch(src.url, { headers: { 'user-agent': 'radar/1.0' } });
  if (!res.ok) {
    process.stderr.write(`HTTP ${res.status}\n`);
    if (fs.existsSync(dest)) {
      process.stderr.write(`[radar] using stale cache for ${name}\n`);
      return JSON.parse(fs.readFileSync(dest, 'utf8'));
    }
    throw new Error(`cannot fetch ${name}: HTTP ${res.status}`);
  }
  const text = await res.text();
  ensureDir(CACHE_DIR);
  fs.writeFileSync(dest, text);
  process.stderr.write(`${(text.length / 1024).toFixed(0)}KB\n`);
  return JSON.parse(text);
}

// ---------------------------------------------------------------- normalize

function platformOf(key) {
  return key.split(':')[0];
}

function programUrl(platform, slug) {
  switch (platform) {
    case 'h1':
      return `https://hackerone.com/${slug}`;
    case 'bc':
      return `https://bugcrowd.com/engagements/${slug}`;
    case 'it': {
      const [company, handle] = slug.split('/');
      return `https://www.intigriti.com/programs/${company}/${handle}/detail`;
    }
    case 'ywh':
      return `https://yeswehack.com/programs/${slug}`;
    case 'hp':
      return `https://hackenproof.com/programs/${slug}`;
    default:
      return '';
  }
}

/** Surface depth from the literal scope list. Wildcards dominate: they are unbounded. */
function surfaceDepth(scope) {
  let w = 0;
  let d = 0;
  let u = 0;
  let m = 0;
  for (const raw of scope || []) {
    const s = String(raw).trim().toLowerCase();
    if (!s) continue;
    if (s.startsWith('*.')) w++;
    else if (s.startsWith('http')) {
      if (/apps\.apple\.com|play\.google\.com/.test(s)) m++;
      else u++;
    } else if (/^[\d.]+(\/\d+)?$/.test(s)) d += 0.5;
    else if (s.includes('.')) d++;
  }
  // Surface is a count, not a shape. A wildcard is worth roughly 20 enumerated hosts
  // (it usually resolves to dozens), but 460 listed hosts is not "shallow" and must not
  // rank below two wildcards that may both be dead.
  const assets = w * 20 + d + u + m;
  const volume = Math.log10(1 + assets) / Math.log10(1 + 200);
  const wildcardBonus = 1 + 0.2 * (Math.min(w, 3) / 3);
  return { depth: clamp(volume * wildcardBonus, 0, 1), w, d, u, m, assets };
}

/**
 * How cheaply can a finding here be proven by one operator, alone?
 * Non-prod hosts and enumerated API paths are the two shapes where impact is a single
 * request. Wildcard consumer estates and mobile apps need a victim or a device.
 */
function proofEase(scope) {
  const sc = (scope || []).map(String);
  if (!sc.length) return 0.5;
  const nonProd = sc.filter((s) => NONPROD.test(s)).length / sc.length;
  const apiPath = sc.filter((s) => /^https?:\/\/[^/]+\/.+/.test(s)).length / sc.length;
  const mobile = sc.filter((s) => /apps\.apple\.com|play\.google\.com/.test(s)).length / sc.length;
  return clamp(0.5 * nonProd + 0.3 * apiPath + 0.2 * (1 - mobile), 0, 1);
}

/**
 * HackenProof entra como fonte opcional. O coletor `hackenproof.mjs` já entrega
 * registros normalizados, então aqui só é preciso encaixá-los no mesmo shape dos
 * programas de bounty-watch — com uma diferença importante: os campos de economia
 * são MEDIDOS, não estimados, e o triage vem do SLA declarado em vez de um
 * percentual de eficiência que ninguém publica.
 */
function loadHackenProof() {
  if (!fs.existsSync(HP_CACHE)) return null;
  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(HP_CACHE, 'utf8'));
  } catch {
    return null;
  }
  const out = new Map();
  for (const [key, p] of Object.entries(raw.programs || {})) {
    if (!p.active) continue;
    const scope = p.scope || [];
    const resolved = p.validReports ?? null;
    const participants = null; // hacker_ranks_count conta premiados, não participantes
    out.set(key, {
      key,
      platform: 'hp',
      slug: p.slug,
      name: p.name || p.slug,
      url: p.url || `https://hackenproof.com/programs/${p.slug}`,
      bounty: p.bounty ? 1 : 0,
      scope,
      hunt: null,
      parts: {},
      first: p.publishedDate || null,
      upd: p.updatedAt || null,
      paused: false,
      // MEDIDO: total_rewards / valid_reports_count
      econ: p.avgBounty != null ? 'known' : 'unknown',
      avgBounty: p.avgBounty ?? null,
      maxBounty: p.maxBounty ?? null,
      participants,
      resolved,
      reports90: null,
      responseEff: null,
      // dias de triagem declarados no SLA do programa
      triageDays: p.triageDays ?? null,
      rewardDays: p.rewardDays ?? null,
      // gate de entrada: reputação em PONTOS, não em dinheiro
      minReputation: p.minReputation ?? 0,
      submissionCost: p.submissionCost ?? 0,
      pocRequired: Boolean(p.pocRequired),
      state: p.state || null,
      roiScore: null,
      sources: ['hackenproof'],
    });
  }
  return out;
}

function build(roi, bw, pausedSet) {
  const out = new Map();

  // bounty-watch is the spine: it covers h1, bc, it, ywh and carries the scope list.
  for (const [key, p] of Object.entries(bw)) {
    out.set(key, {
      key,
      platform: platformOf(key),
      slug: key.slice(key.indexOf(':') + 1),
      name: p.name || key,
      url: p.url || programUrl(platformOf(key), key.slice(key.indexOf(':') + 1)),
      bounty: p.bounty ? 1 : 0,
      scope: p.scope || [],
      hunt: num(p.hunt, 0),
      parts: p.parts || {},
      first: p.first || null,
      upd: p.upd || null,
      paused: pausedSet.has(key),
      // economics, filled below when the program is also in the ROI dataset
      econ: 'unknown',
      avgBounty: null,
      maxBounty: null,
      participants: null,
      resolved: null,
      reports90: null,
      responseEff: null,
      state: null,
      roiScore: null,
      sources: ['bounty-watch'],
    });
  }

  // ROI rows carry the economics. Match on the same platform:slug key.
  for (const [key, r] of Object.entries(roi)) {
    const rec = out.get(key);
    if (!rec) continue;
    const lo = num(r.average_bounty_lower_amount, 0);
    const hi = num(r.average_bounty_upper_amount, 0);
    const top = num(r.top_bounty_upper_amount, 0);
    rec.maxBounty = top || num(r.maxReward, 0) || null;
    // Bugcrowd rows carry no average bounty and no participant count, only a ceiling.
    // Derive a bounded estimate so a $3M program does not rank like a $500 one, and
    // never let it pass as measured data.
    const fromAvg = mid(lo, hi);
    const fromMax = rec.maxBounty
      ? Math.min(PRIOR.avgBounty * (1 + Math.log10(1 + rec.maxBounty / 1000)), 1500)
      : 0;
    rec.avgBounty = fromAvg || fromMax;
    rec.participants = num(r.participants_count, null);
    rec.resolved = num(r.resolved_report_count, null);
    rec.reports90 = num(r.reports_received_last_90_days, null);
    rec.responseEff = r.response_efficiency_percentage != null ? num(r.response_efficiency_percentage, null) / 100 : null;
    rec.state = r.submission_state || null;
    rec.roiScore = num(r.roi_score, null);
    rec.sources.push('bug-bounty-roi');
    rec.econ = fromAvg > 0 ? 'known' : fromMax > 0 ? 'estimated' : 'unknown';
    if (rec.bounty === 0 && r.offers_bounties) rec.bounty = 1;
  }

  return out;
}

// ---------------------------------------------------------------- score

function score(rec) {
  const { depth, w, d, u, m, assets } = surfaceDepth(rec.scope);
  const known = rec.econ === 'known';
  const hasPay = rec.econ !== 'unknown';

  const avg = hasPay ? rec.avgBounty : PRIOR.avgBounty;
  const pay = clamp(Math.log10(1 + avg) / Math.log10(1 + W.payCap), 0, 1.4);

  const eff = rec.responseEff;
  // HackenProof publica o SLA em DIAS, não um percentual de eficiência. Traduzir
  // dias para a mesma escala é o único jeito de a plataforma competir de igual
  // para igual com HackerOne, onde `responseEff` existe de verdade.
  //   1-2 dias -> 1.0   3 dias -> 0.85   7 dias -> 0.6   14+ dias -> 0.4
  const slaScore = (d) => (d == null ? null : clamp(1 - Math.log10(1 + d / 2) / 2, 0.3, 1));
  const effEff = eff != null ? eff : slaScore(rec.triageDays);
  const triage = effEff == null ? W.triageNeutral : W.triageBase + W.triageSpan * clamp(effEff, 0, 1);

  // hunt score with its reward component removed: reward is already counted in `pay`,
  // and its surface component is already counted in `depth`. No double counting.
  const p = rec.parts || {};
  const nrSum = 0.34 * num(p.fresh, 0.5) + 0.24 * num(p.momentum, 0) + 0.1 * num(p.unsaturated, 0.5);
  const huntNR = clamp(nrSum / 0.68, 0, 1);
  const fresh = W.freshFloor + (1 - W.freshFloor) * huntNR;

  // How picked-over the program already is. Resolved reports beat participant count:
  // 500 resolved reports means 500 bugs already gone.
  const maturity = rec.resolved == null ? 0.85 : 1 / Math.pow(1 + rec.resolved / W.matHalf, W.matExp);

  // Guardrails, not core terms.
  const lowPay = known && avg < 300 ? Math.pow(avg / 300, 0.8) : 1; // $120 avg is not worth a block
  const headline = known && avg < 500 && rec.maxBounty > avg * 10 ? 0.7 : 1; // advertises $100k, pays $300
  const surface = W.surfaceFloor + (1 - W.surfaceFloor) * depth;

  // What fraction of the incoming report stream does this program actually process?
  // gitlab resolves 2102 of 3830 -> healthy. banco_plata resolves 1 of 1165 -> a queue.
  const r90 = rec.reports90;
  const throughput = r90 == null || rec.resolved == null ? null : rec.resolved / (rec.resolved + r90);
  const processed = throughput == null ? 0.8 : W.throughputFloor + (1 - W.throughputFloor) * throughput;

  const participants = rec.participants ?? PRIOR.participants;
  const comp = Math.sqrt(participants + 1);
  const econDisc = known ? 1 : rec.econ === 'estimated' ? 0.9 : W.econUnknownDiscount;
  const ease = proofEase(rec.scope);
  const proof = W.proofFloor + (1 - W.proofFloor) * ease;

  const raw =
    (Math.pow(pay, W.payExp) * triage * fresh * maturity * lowPay * headline * surface * proof * processed * econDisc) /
    comp;

  return {
    raw,
    pay,
    triage,
    fresh,
    maturity,
    lowPay,
    headline,
    surface,
    depth,
    comp,
    participants,
    surfaceCounts: { w, d, u, m, assets },
    ease,
    proof,
    processed,
    throughput,
    avg,
    known,
  };
}

function verdict(rec, s, opts) {
  const kill = [];
  if (!opts.vdp && rec.bounty === 0) kill.push('no-bounty');
  if (rec.paused) kill.push('paused');
  if (rec.state && /paused|suspended|closed/i.test(rec.state)) kill.push(`state:${rec.state}`);
  if (!rec.scope.length) kill.push('no-scope');
  if (opts.minAvg && s.avg < opts.minAvg) kill.push(`avg<${opts.minAvg}`);
  if (opts.maxParticipants && s.participants > opts.maxParticipants) kill.push(`participants>${opts.maxParticipants}`);
  if (s.participants >= HARD.saturatedParticipants && (rec.resolved || 0) >= HARD.saturatedResolved) kill.push('saturated');
  if (s.depth < HARD.shallowDepth && rec.scope.length <= HARD.shallowScope) kill.push('shallow-surface');
  if (opts.econOnly && !s.known) kill.push('no-economics');
  if (opts.cheapProof && s.ease < 0.3) kill.push('expensive-proof');
  // Gate de reputação: 170 de 289 programas do HackenProof exigem 50+ pontos.
  // Uma conta nova tem 0, então reportar ali devolve erro de permissão, não fila.
  if ((rec.minReputation ?? 0) > 0 && !opts.rep) kill.push(`min-reputation>${rec.minReputation}`);
  // PoC obrigatório é custo de bloco: o programa recusa o report sem um.
  if (rec.pocRequired && opts.noPoc) kill.push('poc-required');
  // Tempo de triagem como filtro duro. Só faz sentido quando o dado é declarado
  // (HackenProof) — em HackerOne o equivalente é `responseEff`, já coberto pelo score.
  if (opts.maxTriage && rec.triageDays != null && rec.triageDays > opts.maxTriage)
    kill.push(`triage>${opts.maxTriage}d`);
  if (rec.reports90 != null && rec.reports90 > FLOOD.minReports && (s.throughput ?? 1) < FLOOD.maxThroughput)
    kill.push('duplicate-flood');
  return kill;
}

function why(rec, s) {
  const bits = [];
  const sc = s.surfaceCounts;
  if (s.known) bits.push(`avg $${Math.round(s.avg).toLocaleString('en-US')}`);
  else if (rec.econ === 'estimated') bits.push(`est. $${Math.round(s.avg).toLocaleString('en-US')} from max`);
  else bits.push('economics unknown');
  if (rec.participants != null) bits.push(`${rec.participants} hunters`);
  if (sc.w) bits.push(`${sc.w} wildcard${sc.w > 1 ? 's' : ''}`);
  if (sc.d || sc.u) bits.push(`${Math.round(sc.d + sc.u)} flat assets`);
  if (sc.m) bits.push(`${sc.m} mobile`);
  const age = daysSince(rec.upd || rec.first);
  if (age != null) bits.push(age === 0 ? 'changed today' : `changed ${age}d ago`);
  if (rec.responseEff != null) bits.push(`${Math.round(rec.responseEff * 100)}% triage eff`);
  if (rec.reports90 === 0) bits.push('0 reports/90d');
  else if (rec.reports90 != null && s.throughput != null)
    bits.push(`${rec.reports90} r/90d, ${Math.round(s.throughput * 100)}% processed`);
  return bits.join(' · ');
}

// ---------------------------------------------------------------- output

function pad(s, n) {
  s = String(s);
  return s.length >= n ? s.slice(0, n) : s + ' '.repeat(n - s.length);
}
function padL(s, n) {
  s = String(s);
  return s.length >= n ? s.slice(0, n) : ' '.repeat(n - s.length) + s;
}
function money(v) {
  if (!v) return '-';
  if (v >= 1000) return '$' + Math.round(v / 1000) + 'k';
  return '$' + Math.round(v);
}

// ---------------------------------------------------------------- main

const LONG = { h1: 'hackerone', bc: 'bugcrowd', it: 'intigriti', ywh: 'yeswehack', hp: 'hackenproof' };

async function main() {
  // ------------------------------------------------------------- doctor
  if (cmd === 'doctor') {
    const { execSync } = await import('node:child_process');
    const run = (c) => {
      try {
        return execSync(c, { stdio: ['ignore', 'pipe', 'ignore'], timeout: 15000 }).toString().trim();
      } catch {
        return null;
      }
    };
    console.log('\nRADAR DOCTOR\n');
    for (const [name, src] of Object.entries(SOURCES)) {
      const f = path.join(CACHE_DIR, src.file);
      if (!fs.existsSync(f)) {
        console.log(`  ${pad(name, 12)} MISSING — will fetch on first run (ttl ${src.ttlH}h)`);
        continue;
      }
      const ageH = (Date.now() - fs.statSync(f).mtimeMs) / 3600000;
      const state = ageH < src.ttlH ? 'fresh' : 'stale';
      console.log(`  ${pad(name, 12)} ${state} (${ageH.toFixed(1)}h old, ttl ${src.ttlH}h)`);
    }
    const docker = run('docker info --format "{{.ServerVersion}}"');
    const go = run('go version');
    const bin = run('bbscope --help');
    console.log('\n  bbscope (optional enrichment):');
    console.log(`    docker daemon  ${docker ? 'UP (' + docker + ')' : 'DOWN — start Docker Desktop'}`);
    console.log(`    go toolchain   ${go ? go : 'absent'}`);
    console.log(`    bbscope binary ${bin ? 'present' : 'absent'}`);
    if (docker) {
      console.log('\n    next: docker run --rm -v ~/.bbscope.yaml:/root/.bbscope.yaml ghcr.io/sw33tlie/bbscope:latest poll bc --public-only -b -o tu');
    } else if (go) {
      console.log('\n    next: go install github.com/sw33tLie/bbscope/v2@latest');
    } else {
      console.log('\n    neither is available. The radar still works: bounty-watch supplies scope for h1/bc/it/ywh.');
      console.log('    bbscope is only needed for private programs, real Bugcrowd scope (public data is redacted),');
      console.log('    and `db get wildcards` for recon handoff.');
    }
    console.log('');
    return;
  }

  const [roiH1, roiBc, bwPrograms, bwChanges] = await Promise.all([
    load('roiH1'),
    load('roiBc'),
    load('bwPrograms'),
    load('bwChanges'),
  ]);

  const roi = {};
  for (const p of roiH1.programs || []) roi['h1:' + p.handle] = p;
  for (const p of roiBc.programs || []) {
    const slug = (p.briefUrl || '').split('/').filter(Boolean).pop();
    if (slug) roi['bc:' + slug] = p;
  }

  const pausedSet = new Set(Object.keys(bwPrograms.paused || {}));
  const programs = build(roi, bwPrograms.programs || {}, pausedSet);
  // HackenProof é opcional e não sobrescreve nada: programas dele não existem
  // nos outros datasets, então não há colisão de chave.
  const hp = loadHackenProof();
  if (hp) for (const [k, v] of hp) programs.set(k, v);

  const platformFilter = flag('platform')
    ? String(flag('platform'))
        .split(',')
        .map((s) => s.trim())
    : null;

  // ------------------------------------------------------------- resolve
  if (cmd === 'resolve') {
    // O valor de uma flag não é consulta: sem isso, `resolve core --platform hp`
    // virava a busca literal "core hp" e não achava nada.
    const FREE = new Set(['platform', 'limit', 'days']); // flags que consomem o próximo argumento
    const words = [];
    for (let i = 1; i < args.length; i += 1) {
      const a = args[i];
      if (a.startsWith('--')) {
        if (FREE.has(a.slice(2))) i += 1;
        continue;
      }
      words.push(a);
    }
    const query = words.join(' ').trim();
    if (!query) {
      console.error('usage: radar.mjs resolve <name|slug|key> [--platform hp] [--exec] [--json]');
      process.exit(4);
    }
    const q = query.toLowerCase();
    const tokens = (str) => str.split(/[\s\-_\/.:]+/).filter(Boolean);
    // Substring matching on names is a trap: "nba" is inside "coinbase".
    // Match whole tokens, token prefixes, or the query as a phrase.
    const matches = (r) => {
      const name = r.name.toLowerCase();
      const slug = r.slug.toLowerCase();
      if (r.key.toLowerCase() === q || slug === q || name === q) return true;
      if (q.includes(' ') && name.includes(q)) return true;
      return tokens(slug).some((t) => t.startsWith(q)) || tokens(name).some((t) => t.startsWith(q));
    };
    const hits = [...programs.values()].filter(matches).filter((r) => !platformFilter || platformFilter.includes(r.platform));
    // exact key/slug/name first, then prefix, then substring; eligible before dead
    const rank = (r) => {
      const name = r.name.toLowerCase();
      const slug = r.slug.toLowerCase();
      const exact = r.key.toLowerCase() === q || slug === q || name === q ? 0 : slug.startsWith(q) || name.startsWith(q) ? 1 : 2;
      return exact;
    };
    hits.sort((a, b) => rank(a) - rank(b) || a.name.length - b.name.length);

    if (!hits.length) {
      console.error(`no program matches "${query}".`);
      console.error('try a shorter fragment, or pass the platform explicitly: radar.mjs list --platform bc');
      console.error('note: Immunefi is not covered by bounty-watch, so it cannot be resolved here.');
      process.exit(4);
    }
    if (hits.length > 1) {
      const exact = hits.filter((r) => rank(r) === 0);
      if (exact.length !== 1) {
        console.error(`"${query}" matches ${hits.length} programs — be more specific:`);
        const withState = hits.map((r) => {
          const k = verdict(r, score(r), { vdp: false, econOnly: false, cheapProof: false, minAvg: 0, maxParticipants: 0, rep: true, noPoc: false, maxTriage: 0 });
          return { r, k };
        });
        withState.sort((a, b) => a.k.length - b.k.length || a.r.name.length - b.r.name.length);
        for (const { r, k } of withState.slice(0, 10)) {
          console.error(`  ${r.key.padEnd(34)} ${r.name.slice(0, 40).padEnd(42)} ${k.length ? 'DEAD: ' + k.join(',') : 'eligible'}`);
        }
        process.exit(3);
      }
      hits.length = 0;
      hits.push(exact[0]);
    }

    const rec = hits[0];
    const long = LONG[rec.platform];
    const killList = verdict(rec, score(rec), { vdp: false, econOnly: false, cheapProof: false, minAvg: 0, maxParticipants: 0, rep: true, noPoc: false, maxTriage: 0 });
    const dead = killList.length ? { key: rec.key, kill: killList } : null;
    const command = long ? `node bugbounty-ops/scope-first.mjs ${long} ${rec.slug}` : null;

    if (has('json')) {
      console.log(JSON.stringify({ key: rec.key, name: rec.name, platform: rec.platform, longPlatform: long, slug: rec.slug, url: rec.url, status: dead ? 'dead' : 'eligible', kill: dead ? dead.kill : [], command }, null, 2));
    } else {
      console.log(`\n${rec.name}  ->  ${rec.key}\n`);
      console.log(`  platform   ${long || rec.platform}`);
      console.log(`  slug       ${rec.slug}`);
      console.log(`  url        ${rec.url}`);
      console.log(`  status     ${dead ? 'DEAD — ' + dead.kill.join(', ') : 'eligible'}`);
      if (command) console.log(`  command    ${command}`);
      console.log('');
    }
    if (dead && !has('force')) {
      console.error(`[radar] refusing to capture a dead program (${dead.kill.join(',')}). pass --force to override.`);
      process.exit(5);
    }
    // Handoff only with --exec: choosing a target is an explicit act, so a bare
    // `resolve` (a lookup) must not leave a target.json behind.
    if (has('exec')) {
      // Written before the spawn so the handoff survives a failing capture: the
      // engine can then report the blocker instead of refusing to start for
      // lack of input.
      const reasonBits = [rec.hunt ? `HuntScore ${rec.hunt}` : 'HuntScore unknown'];
      if (dead) reasonBits.push(`forçado: ${dead.kill.join(',')}`);
      writeTargetJson(process.cwd(), {
        platform: long || rec.platform,
        slug: rec.slug,
        // Intigriti and YesWeHack slug programs as `org/handle`; the engagement
        // directory takes the handle and scope-first gets the verbatim slug.
        programSlug: rec.slug,
        reason: reasonBits.join('; '),
        // The radar does not know registration/KYC/test-account facts. Passing
        // {} leaves all three keys null for the engine to fill in phase F2.
        identity: {},
        // null stays null: an unknown count must not read as a measured zero.
        metrics: {
          hunters: rec.participants,
          // `rec.hunt` is already coerced to 0 by build() when HuntDeck has no
          // data, so 0 here means "unknown", not "scored zero". The reason line
          // says "HuntScore unknown" — keep the two fields agreeing.
          hunt_score: rec.hunt || null,
          paid_90d: rec.reports90,
          resolved: rec.resolved,
        },
      });
      if (!long) {
        console.error(`[radar] no scope-first mapping for platform ${rec.platform}`);
        process.exit(1);
      }
      const { spawnSync } = await import('node:child_process');
      const r = spawnSync(process.execPath, ['bugbounty-ops/scope-first.mjs', long, rec.slug], { stdio: 'inherit' });
      process.exit(r.status ?? 1);
    }
    return;
  }

  const scoped = [...programs.values()].filter((r) => !platformFilter || platformFilter.includes(r.platform));

  // ------------------------------------------------------------- new feed
  if (cmd === 'new') {
    const days = num(flag('days'), 14);
    const cutoff = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
    const fresh = (bwChanges || []).filter(
      (c) => c.d >= cutoff && (c.t === 'new' || c.t === 'scope+') && (c.f === undefined || c.f === 'scope'),
    );
    const rows = [];
    for (const c of fresh) {
      const rec = programs.get(c.k);
      if (!rec) continue;
      if (platformFilter && !platformFilter.includes(rec.platform)) continue;
      // Default to paid programs: a VDP scope addition is fresh surface with no payout.
      if (!has('vdp') && !rec.bounty) continue;
      const s = score(rec);
      rows.push({ rec, s, change: c });
    }
    rows.sort((a, b) => b.s.raw - a.s.raw);

    if (has('json')) {
      console.log(JSON.stringify(rows.map(({ rec, s, change }) => ({ ...rec, score: s.raw, change })), null, 2));
      return;
    }

    console.log(
      `\nFRESH SURFACE — ${rows.length} paid change(s) in the last ${days}d (new program or in-scope addition)` +
        (has('vdp') ? ' [VDPs included]' : ' [VDPs excluded — pass --vdp to see them]') +
        '\n',
    );
    console.log(
      pad('#', 4) + pad('PLAT', 6) + pad('PROGRAM', 38) + padL('AVG', 7) + padL('HUNT', 6) + '  WHAT CHANGED',
    );
    console.log('-'.repeat(110));
    rows.slice(0, num(flag('limit'), 40)).forEach(({ rec, s, change }, i) => {
      const what = change.t === 'new' ? `new program · ${change.x || ''}` : `scope+ ${(change.a || []).slice(0, 2).join(', ')}`;
      console.log(
        pad(i + 1, 4) +
          pad(rec.platform, 6) +
          pad(rec.name, 38) +
          padL(money(s.avg), 7) +
          padL(Math.round(rec.hunt), 6) +
          '  ' +
          what.slice(0, 60),
      );
    });
    if (!rows.length) console.log('(nothing new — widen --days or drop --platform)');
    console.log('');
    return;
  }

  // ------------------------------------------------------------- show
  if (cmd === 'show') {
    const key = args[1];
    const needle = String(key).toLowerCase();
    const rec =
      programs.get(key) ||
      [...programs.values()].find(
        (r) =>
          r.slug === key ||
          r.name.toLowerCase() === needle ||
          r.slug.toLowerCase().includes(needle) ||
          r.name.toLowerCase().includes(needle),
      );
    if (!rec) {
      console.error(`not found: ${key}`);
      process.exit(1);
    }
    const s = score(rec);
    console.log(JSON.stringify({ ...rec, score: s }, null, 2));
    return;
  }

  // ------------------------------------------------------------- list
  const opts = {
    vdp: has('vdp'),
    econOnly: has('econ-only'),
    cheapProof: has('cheap-proof'),
    // --rep eu-tenho: mantenho programas com gate de reputação (conta já pontuada)
    // --no-poc:      mata programa que exige PoC para aceitar o report
    rep: has('rep'),
    noPoc: has('no-poc'),
    minAvg: num(flag('min-avg'), 0),
    maxParticipants: num(flag('max-participants'), 0),
    maxTriage: num(flag('max-triage'), 0),
  };

  const scored = scoped.map((rec) => ({ rec, s: score(rec) }));
  const kept = [];
  const killed = [];
  const manual = [];
  for (const row of scored) {
    const kill = verdict(row.rec, row.s, opts);
    const sc = row.s.surfaceCounts;
    const enumerable = sc.w + sc.d + sc.u + sc.m > 0;
    // Scope written as prose ("Any Citigroup owned asset") cannot be ranked, but it is
    // often the largest surface on the platform. Never discard it silently.
    if (!enumerable && row.rec.scope.length > 0 && !kill.some((k) => k === 'no-bounty' || k === 'paused')) {
      manual.push(row);
      continue;
    }
    if (kill.length) killed.push({ ...row, kill });
    else kept.push(row);
  }

  kept.sort((a, b) => b.s.raw - a.s.raw);
  const max = kept.length ? kept[0].s.raw : 1;
  for (const k of kept) k.score = Math.round((k.s.raw / max) * 100);

  if (has('json')) {
    console.log(
      JSON.stringify(
        {
          generated: new Date().toISOString(),
          sources: { roi: 'bug-bounty-roi', freshness: 'bounty-watch', live_scope: 'bbscope (not polled)' },
          kept: kept.map(({ rec, s, score }) => ({ ...rec, score, components: s })),
          killed: killed.map(({ rec, s, kill }) => ({ key: rec.key, name: rec.name, kill })),
        },
        null,
        2,
      ),
    );
    return;
  }

  const limit = num(flag('limit'), 15);
  console.log(`\nTARGET RADAR — ${kept.length} eligible of ${scored.length} programs (${killed.length} killed)\n`);
  console.log(
    pad('#', 4) +
      pad('SCORE', 6) +
      pad('PLAT', 6) +
      pad('PROGRAM', 34) +
      padL('AVG', 7) +
      padL('MAX', 7) +
      padL('HUNT', 6) +
      padL('HUNTERS', 8) +
      padL('PROOF', 6) +
      '  WHY',
  );
  console.log('-'.repeat(146));
  kept.slice(0, limit).forEach(({ rec, s, score }, i) => {
    console.log(
      pad(i + 1, 4) +
        pad(score, 6) +
        pad(rec.platform, 6) +
        pad(rec.name, 34) +
        padL(s.known ? money(s.avg) : '~' + money(s.avg), 7) +
        padL(money(rec.maxBounty), 7) +
        padL(Math.round(rec.hunt), 6) +
        padL(rec.participants != null ? s.participants : '?', 8) +
        padL(Math.round(s.ease * 100), 6) +
        '  ' +
        why(rec, s),
    );
  });

  if (has('explain')) {
    console.log('\nCOMPONENTS (pay / triage / fresh / depth / competition)\n');
    kept.slice(0, limit).forEach(({ rec, s }) => {
      console.log(
        pad(rec.key, 44) +
          `pay ${s.pay.toFixed(2)}  triage ${s.triage.toFixed(2)}  fresh ${s.fresh.toFixed(2)}  mat ${s.maturity.toFixed(2)}  proc ${s.processed.toFixed(2)}  surf ${s.surface.toFixed(2)}  proof ${s.proof.toFixed(2)}  guard ${(s.lowPay * s.headline).toFixed(2)}  /sqrt(${s.participants})`,
      );
    });
  }

  if (manual.length) {
    manual.sort((a, b) => b.rec.hunt - a.rec.hunt);
    console.log(`\nMANUAL REVIEW — ${manual.length} program(s) whose scope is prose, not assets. Open the page; the radar cannot rank these.\n`);
    manual.slice(0, 10).forEach(({ rec }) => {
      const joined = (rec.scope || []).join(' ');
      const what = /█/.test(joined)
        ? 'REDACTED in public data — poll with bbscope to enumerate'
        : '"' + String(rec.scope[0] || '').slice(0, 60) + '"';
      console.log('  ' + pad(rec.platform, 5) + pad(rec.name, 34) + padL('hunt ' + Math.round(rec.hunt), 9) + '  ' + what);
    });
  }

  const killCounts = {};
  for (const k of killed) for (const r of k.kill) killCounts[r] = (killCounts[r] || 0) + 1;
  console.log('\nKILLED: ' + Object.entries(killCounts).sort((a, b) => b[1] - a[1]).map(([r, n]) => `${r}=${n}`).join('  '));

  const knownCount = kept.filter((k) => k.s.known).length;
  console.log(
    `\nData: ROI ${Object.keys(roi).length} programs · bounty-watch ${Object.keys(bwPrograms.programs || {}).length} programs (updated ${bwPrograms.updated || '?'})`,
  );
  console.log(
    `Economics known for ${knownCount}/${kept.length} eligible. '~$' and '?' mean the prior ($${PRIOR.avgBounty} avg, ${PRIOR.participants} hunters), discounted 20%.`,
  );
  console.log('Next: pick one, then run scope-first on it. Score is ordinal — read WHY, not the number.\n');
}

main().catch((e) => {
  console.error('[radar] ' + e.message);
  process.exit(1);
});
