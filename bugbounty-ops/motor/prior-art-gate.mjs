#!/usr/bin/env node
/**
 * bugbounty-ops/motor/prior-art-gate.mjs — Pre-PoC & Pre-Submission Duplicate / Prior-Art Gate.
 *
 * Combines four proven industry patterns into one deterministic local CLI:
 *   1. Structural Fingerprint (DefectDojo + Bounty Operator): stable SHA-256 over normalized
 *      host, route (IDs collapsed to :id), parameter/sink, CWE/class, root_cause, broken_invariant,
 *      and likely_closing_fix — resilient to LLM wording variance.
 *   2. Self-Dupe / Same-Root-Cause Clustering (Open-Kritt dedupe_step_3 / root_bug clusters):
 *      clusters overlapping candidates before paying full PoC/verification cost.
 *   3. Local + Public Prior-Art Index: ingests scope.json knownIssues, lessons.jsonl,
 *      REPORTS/desk-state.json, local disclosure dumps (e.g. reddelexc/hackerone-reports),
 *      docs-crawl changelogs, and optional live GHSA / OSV.dev APIs (--online) for detected stack packages.
 *   4. Duplicate Clock (Collision Velocity): scores LOW / MEDIUM / HIGH likelihood of private
 *      platform duplication from objective surface signals (asset age, program dupScore,
 *      single-account vs A×B multi-account, scanner detectability, chained vs isolated).
 *
 * Usage (from deepseek-harness root):
 *   node bugbounty-ops/motor/prior-art-gate.mjs index --target <slug> [--disclosures <path>] [--stack pkg@ver,...] [--online] [--root <dir>] [--json]
 *   node bugbounty-ops/motor/prior-art-gate.mjs check --target <slug> --input <candidate.json> [--root <dir>] [--json]
 *   node bugbounty-ops/motor/prior-art-gate.mjs cluster --target <slug> [--input <findings.jsonl>] [--root <dir>] [--json]
 *
 * Exit codes (for `check`):
 *   0 = GREEN_LIGHT or DIFFERENTIATE_FIRST (proceed; DIFFERENTIATE_FIRST requires 1st-paragraph diff)
 *   2 = HOLD_DUPLICATE (same-root prior art or self-dupe cluster collision)
 *   3 = CHAIN_OR_SKIP (HIGH Duplicate Clock on isolated/shallow candidate — chain or skip)
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolveEngagementDir } from '../lib/engagement-paths.mjs';
import { dupScore, assetFreshness } from '../esteira/lib/dedup.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const DEFAULT_LESSONS_PATH = path.join(HERE, 'memory', 'lessons.jsonl');

const STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'in', 'into', 'is', 'it',
  'of', 'on', 'or', 'that', 'the', 'this', 'to', 'via', 'with', 'without', 'through',
  'de', 'da', 'do', 'das', 'dos', 'em', 'na', 'no', 'nas', 'nos', 'para', 'por', 'com', 'sem',
  'um', 'uma', 'os', 'as', 'que', 'seu', 'sua',
]);

function readJsonSafe(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  } catch {
    return null;
  }
}

function readJsonlSafe(file) {
  if (!file || !fs.existsSync(file)) return [];
  const rows = [];
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const t = line.trim();
    if (!t) continue;
    try { rows.push(JSON.parse(t)); } catch { /* skip malformed */ }
  }
  return rows;
}

export function normalizeHost(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return '';
  try {
    const u = s.includes('://') ? new URL(s) : new URL(`https://${s}`);
    return u.hostname.toLowerCase();
  } catch {
    const m = s.match(/([a-z0-9][a-z0-9-]*(?:\.[a-z0-9-]+)+)/i);
    return m ? m[1].toLowerCase() : s;
  }
}

export function normalizeRoute(raw) {
  let s = String(raw || '').trim();
  if (!s) return '';
  try {
    if (s.includes('://')) s = new URL(s).pathname;
  } catch { /* keep as path */ }
  s = s.split('?')[0].split('#')[0].toLowerCase();
  s = s.replace(/\/+/g, '/');
  // Collapse UUIDs, hex hashes (>=8 chars), and numeric path segments into :id
  s = s
    .replace(/\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?=\/|$)/gi, '/:id')
    .replace(/\/[0-9a-f]{12,}(?=\/|$)/gi, '/:id')
    .replace(/\/\d+(?=\/|$)/g, '/:id');
  return s.length > 1 && s.endsWith('/') ? s.slice(0, -1) : s;
}

export function tokenize(text) {
  const out = new Set();
  for (const raw of String(text || '').toLowerCase().match(/[a-z0-9_]+/g) || []) {
    if (raw.length < 2 || STOPWORDS.has(raw)) continue;
    out.add(raw);
  }
  return out;
}

export function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const tok of a) if (b.has(tok)) inter++;
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

/**
 * Structural fingerprint (DefectDojo + Bounty Operator 4-axis model).
 * Resilient to LLM prose rephrasing while separating distinct root causes on the same endpoint.
 */
export function computeFingerprint(candidate = {}) {
  const host = normalizeHost(candidate.host || candidate.asset || candidate.url || '');
  const route = normalizeRoute(candidate.route || candidate.endpoint || candidate.url || '');
  const method = String(candidate.method || '').trim().toUpperCase();
  const paramOrSink = String(candidate.param_or_sink || candidate.param || candidate.sink || '').trim().toLowerCase();
  const cweOrClass = String(candidate.cwe || candidate.class || candidate.weakness || '').trim().toLowerCase();
  const rootCause = String(candidate.root_cause || candidate.rootCause || candidate.rootCauseId || '').trim();
  const brokenInvariant = String(candidate.broken_invariant || candidate.invariant || '').trim();
  const likelyClosingFix = String(candidate.likely_closing_fix || candidate.closingFix || '').trim();

  const structuralKey = [
    host,
    route,
    paramOrSink,
    cweOrClass,
  ].join('|');

  const structuralHash = crypto.createHash('sha256').update(structuralKey).digest('hex').slice(0, 16);

  const rootTokens = tokenize([rootCause, brokenInvariant, likelyClosingFix].join(' '));
  const surfaceTokens = tokenize([host, route, paramOrSink, cweOrClass, candidate.title || ''].join(' '));

  return {
    host,
    route,
    method,
    param_or_sink: paramOrSink,
    cwe_or_class: cweOrClass,
    root_cause: rootCause,
    broken_invariant: brokenInvariant,
    likely_closing_fix: likelyClosingFix,
    structuralKey,
    structuralHash,
    rootTokens: [...rootTokens],
    surfaceTokens: [...surfaceTokens],
  };
}

/**
 * Classify overlap between a candidate fingerprint and a prior-art or sibling item.
 * Returns { overlap: 'same-root' | 'same-symptom-different-root' | 'unrelated', score, reasons }.
 */
export function classifyOverlap(candFp, priorItem) {
  const priorFp = priorItem.fingerprint || computeFingerprint(priorItem);
  const reasons = [];

  const sameHost = Boolean(candFp.host && priorFp.host && candFp.host === priorFp.host);
  const sameRoute = Boolean(candFp.route && priorFp.route && candFp.route === priorFp.route);
  const sameParam = Boolean(candFp.param_or_sink && priorFp.param_or_sink && candFp.param_or_sink === priorFp.param_or_sink);
  const sameClass = Boolean(
    candFp.cwe_or_class && priorFp.cwe_or_class
    && (candFp.cwe_or_class === priorFp.cwe_or_class
      || candFp.cwe_or_class.includes(priorFp.cwe_or_class)
      || priorFp.cwe_or_class.includes(candFp.cwe_or_class)),
  );

  const exactHash = Boolean(candFp.host && candFp.route && candFp.cwe_or_class && candFp.structuralHash === priorFp.structuralHash);

  const candRootSet = new Set(candFp.rootTokens || []);
  const priorRootSet = new Set(priorFp.rootTokens || []);
  const rootSim = jaccard(candRootSet, priorRootSet);

  const candFixSet = tokenize(candFp.likely_closing_fix);
  const priorFixSet = tokenize(priorFp.likely_closing_fix);
  const fixSim = jaccard(candFixSet, priorFixSet);

  const candSurfSet = new Set(candFp.surfaceTokens || []);
  const priorSurfSet = new Set(priorFp.surfaceTokens || []);
  const surfSim = jaccard(candSurfSet, priorSurfSet);

  if (exactHash) reasons.push('exact-structural-hash');
  if (sameHost) reasons.push('same-host');
  if (sameRoute) reasons.push('same-route');
  if (sameParam) reasons.push('same-param-or-sink');
  if (sameClass) reasons.push('same-class');
  if (fixSim >= 0.45) reasons.push(`shared-closing-fix(${fixSim.toFixed(2)})`);
  if (rootSim >= 0.45) reasons.push(`shared-root-cause(${rootSim.toFixed(2)})`);

  // Same root cause: exact structural match, OR same closing fix on same host/class,
  // OR strong root-cause overlap on same host/route.
  const isSameRoot = exactHash
    || (fixSim >= 0.5 && (sameHost || sameClass || sameRoute))
    || (rootSim >= 0.55 && (sameHost || sameClass))
    || (sameHost && sameRoute && sameClass && (!candFp.param_or_sink || !priorFp.param_or_sink || sameParam) && rootSim >= 0.25);

  if (isSameRoot) {
    const score = Math.min(1, Math.max(exactHash ? 0.98 : 0, fixSim, rootSim, sameRoute && sameClass ? 0.8 : 0.65));
    return { overlap: 'same-root', score: Math.round(score * 1000) / 1000, reasons };
  }

  // Same symptom / surface, different root cause:
  // shares host+route or host+class or moderate surface overlap, without sharing root/closing fix.
  const isSameSymptom = (sameHost && sameRoute)
    || (sameHost && sameClass && surfSim >= 0.3)
    || (surfSim >= 0.45 && (sameHost || sameClass));

  if (isSameSymptom) {
    const score = Math.round(Math.max(surfSim, sameRoute ? 0.55 : 0.35) * 1000) / 1000;
    return { overlap: 'same-symptom-different-root', score, reasons };
  }

  return { overlap: 'unrelated', score: Math.round(Math.max(surfSim, rootSim) * 1000) / 1000, reasons };
}

/**
 * Open-Kritt style candidate clustering by root cause before investing in full PoCs.
 */
export function clusterCandidates(candidates = []) {
  const clusters = [];
  for (let i = 0; i < candidates.length; i++) {
    const cand = candidates[i];
    const id = cand.id || cand.finding_id || `cand-${i + 1}`;
    const fp = computeFingerprint(cand);

    let placed = false;
    for (const cl of clusters) {
      const ov = classifyOverlap(fp, { fingerprint: cl.canonicalFingerprint });
      if (ov.overlap === 'same-root') {
        cl.ids.push(id);
        cl.reasons.push(`${id}: ${ov.reasons.join(',')}`);
        placed = true;
        break;
      }
    }
    if (!placed) {
      clusters.push({
        clusterId: `cluster-${clusters.length + 1}`,
        canonicalId: id,
        structuralHash: fp.structuralHash,
        root_bug: fp.root_cause || cand.title || fp.structuralKey,
        canonicalFingerprint: fp,
        ids: [id],
        reasons: [],
      });
    }
  }
  return clusters.map(({ canonicalFingerprint: _cf, ...rest }) => rest);
}

/**
 * Duplicate Clock (Bounty Operator concept + dedup.mjs saturation signals).
 * Estimates probability that an un-disclosed private report already exists for this candidate.
 */
export function computeDuplicateClock(signals = {}) {
  let score = 45; // neutral baseline when surface age/depth are unknown
  const facts = [];

  const dupRiskNum = Number.isFinite(signals.dupScore) ? signals.dupScore : null;
  if (dupRiskNum !== null) {
    if (dupRiskNum >= 70) { score += 20; facts.push(`program-saturation-high(dupScore=${dupRiskNum})`); }
    else if (dupRiskNum >= 45) { score += 8; facts.push(`program-saturation-medium(dupScore=${dupRiskNum})`); }
    else { score -= 12; facts.push(`program-saturation-low(dupScore=${dupRiskNum})`); }
  }

  const assetAge = Number.isFinite(signals.assetAgeDays) ? signals.assetAgeDays : null;
  if (signals.isNewFeature90d === true || (assetAge !== null && assetAge <= 90)) {
    score -= 22;
    facts.push(assetAge !== null ? `fresh-surface(age=${assetAge}d)` : 'fresh-feature-90d');
  } else if (assetAge !== null && assetAge >= 365) {
    score += 15;
    facts.push(`old-surface(age=${assetAge}d)`);
  }

  if (signals.scannerDetectable === true) {
    score += 22;
    facts.push('scanner-detectable-surface');
  }
  if (signals.authRequired === false) {
    score += 12;
    facts.push('unauthenticated-public-surface');
  }
  if (signals.oneLineFix === true) {
    score += 10;
    facts.push('trivial-one-line-fix');
  }
  if (signals.isolatedLowSev === true) {
    score += 15;
    facts.push('isolated-low-severity');
  }

  // Factors that sharply reduce private duplicate probability
  if (signals.requiresTwoAccounts === true) {
    score -= 22;
    facts.push('two-account-axb-boundary');
  }
  if (signals.revokedCollaborator === true) {
    score -= 10;
    facts.push('revoked-collaborator-replay');
  }
  if (signals.multiStepLogic === true) {
    score -= 14;
    facts.push('multi-step-business-logic');
  }
  if (signals.isChained === true) {
    score -= 18;
    facts.push('compound-vulnerability-chain');
  }

  score = Math.max(0, Math.min(100, Math.round(score)));
  const clock = score >= 70 ? 'HIGH' : score >= 40 ? 'MEDIUM' : 'LOW';
  const recommendation = clock === 'HIGH'
    ? (signals.isChained ? 'DIFFERENTIATE_FIRST' : 'CHAIN_OR_SKIP')
    : 'GREEN_LIGHT';

  return { clock, score, recommendation, facts };
}

/**
 * Optional online lookup against free public advisory APIs (GHSA + OSV.dev).
 * Fail-open on network errors so offline/airgapped runs never stall.
 */
export async function fetchPublicAdvisories(stackSpecs = [], { timeoutMs = 8000 } = {}) {
  const entries = [];
  const warnings = [];
  for (const spec of stackSpecs.slice(0, 8)) {
    const [pkgRaw, versionRaw] = String(spec || '').split('@');
    const pkg = pkgRaw.trim();
    const version = (versionRaw || '').trim();
    if (!pkg) continue;

    // 1. OSV.dev public query API
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeoutMs);
      const body = version ? { package: { name: pkg }, version } : { package: { name: pkg } };
      const res = await fetch('https://api.osv.dev/v1/query', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        for (const v of (data.vulns || []).slice(0, 10)) {
          entries.push({
            source: 'osv.dev',
            id: v.id,
            title: v.summary || v.id,
            class: (v.database_specific?.cwe_ids || []).join(',') || 'cve',
            root_cause: v.summary || v.details?.slice(0, 240) || '',
            param_or_sink: pkg,
            url: `https://osv.dev/vulnerability/${v.id}`,
          });
        }
      }
    } catch (err) {
      warnings.push(`osv.dev(${pkg}): ${err?.message || 'fetch failed'}`);
    }

    // 2. GitHub Advisory Database public REST API
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeoutMs);
      const url = `https://api.github.com/advisories?affects=${encodeURIComponent(pkg)}&per_page=8`;
      const res = await fetch(url, {
        headers: { accept: 'application/vnd.github+json', 'user-agent': 'dsh-prior-art-gate' },
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const list = await res.json();
        if (Array.isArray(list)) {
          for (const adv of list) {
            entries.push({
              source: 'ghsa',
              id: adv.ghsa_id || adv.cve_id,
              title: adv.summary || adv.ghsa_id,
              class: (adv.cwes || []).map((c) => c.cwe_id).join(',') || 'cve',
              root_cause: adv.summary || '',
              param_or_sink: pkg,
              url: adv.html_url || adv.url,
            });
          }
        }
      }
    } catch (err) {
      warnings.push(`ghsa(${pkg}): ${err?.message || 'fetch failed'}`);
    }
  }
  return { entries, warnings };
}

function loadLocalDisclosures(disclosuresPath, targetSlug = '') {
  if (!disclosuresPath || !fs.existsSync(disclosuresPath)) return [];
  const raw = fs.readFileSync(disclosuresPath, 'utf8');
  const slugLower = String(targetSlug || '').toLowerCase();
  const out = [];

  if (disclosuresPath.endsWith('.json')) {
    const parsed = readJsonSafe(disclosuresPath);
    const arr = Array.isArray(parsed) ? parsed : (parsed?.reports || parsed?.items || []);
    for (const r of arr) {
      const hay = JSON.stringify(r).toLowerCase();
      if (slugLower && !hay.includes(slugLower)) continue;
      out.push({
        source: 'local-disclosures',
        id: r.id || r.url || 'disclosed',
        title: r.title || r.summary || '',
        host: r.host || r.asset || '',
        route: r.route || r.endpoint || '',
        class: r.weakness || r.cwe || r.class || '',
        root_cause: r.root_cause || r.title || '',
        url: r.url || r.link || '',
      });
    }
  } else if (disclosuresPath.endsWith('.jsonl')) {
    for (const r of readJsonlSafe(disclosuresPath)) {
      const hay = JSON.stringify(r).toLowerCase();
      if (slugLower && !hay.includes(slugLower)) continue;
      out.push({
        source: 'local-disclosures',
        id: r.id || r.url || 'disclosed',
        title: r.title || r.summary || '',
        host: r.host || r.asset || '',
        route: r.route || r.endpoint || '',
        class: r.weakness || r.cwe || r.class || '',
        root_cause: r.root_cause || r.title || '',
        url: r.url || r.link || '',
      });
    }
  } else {
    // Markdown list (e.g. reddelexc/hackerone-reports TOP/program markdown)
    for (const line of raw.split(/\r?\n/)) {
      if (slugLower && !line.toLowerCase().includes(slugLower)) continue;
      const m = line.match(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/);
      if (m) {
        out.push({
          source: 'local-disclosures-md',
          id: m[2],
          title: m[1],
          root_cause: m[1],
          url: m[2],
        });
      }
    }
  }
  return out;
}

/**
 * Build <engagementDir>/state/prior-art-index.json from local & optional online sources.
 */
export async function buildPriorArtIndex({
  engagementDir,
  targetSlug = '',
  lessonsPath = DEFAULT_LESSONS_PATH,
  disclosuresPath = null,
  stackSpecs = [],
  online = false,
  save = true,
} = {}) {
  const items = [];
  const sourcesChecked = [];
  const warnings = [];

  // 1. scope.json knownIssues & program saturation
  const scopePath = path.join(engagementDir, 'scope.json');
  const scope = readJsonSafe(scopePath);
  let programDupRisk = null;
  if (scope) {
    sourcesChecked.push('scope.json');
    const stats = scope.stats || {};
    const assets = Array.isArray(scope.assets) ? scope.assets : [];
    const fresh = assetFreshness(assets);
    programDupRisk = {
      ...dupScore({
        reports90d: Number.isFinite(stats.last90) ? stats.last90 : null,
        resolved: Number.isFinite(stats.resolved) ? stats.resolved : null,
        eligibleAssets: assets.filter((a) => a?.eligible !== false).length || assets.length || 1,
        newestAssetAgeDays: fresh.newestAssetAgeDays,
        newAssets30d: fresh.newAssets30d,
      }),
      freshness: fresh,
    };

    const ki = scope.knownIssues || scope.stats?.knownIssues;
    const kiList = Array.isArray(ki) ? ki : (ki?.items || ki?.issues || ki?.known || []);
    for (let idx = 0; idx < kiList.length; idx++) {
      const it = kiList[idx];
      const text = typeof it === 'string'
        ? it
        : [it.title, it.desc, it.description, it.vrt, it.category, it.asset].filter(Boolean).join(' ');
      items.push({
        source: 'scope-known-issues',
        id: it?.id || `ki-${idx + 1}`,
        title: it?.title || text.slice(0, 120),
        host: it?.asset || '',
        route: it?.endpoint || it?.route || '',
        class: it?.class || it?.vrt || it?.category || '',
        root_cause: text,
        likely_closing_fix: it?.fix || '',
        fingerprint: computeFingerprint({
          host: it?.asset || '',
          route: it?.endpoint || it?.route || '',
          class: it?.class || it?.vrt || it?.category || '',
          root_cause: text,
          likely_closing_fix: it?.fix || '',
          title: it?.title || text.slice(0, 120),
        }),
      });
    }
  }

  // 2. lessons.jsonl (historical duplicate / rejected / accepted lessons)
  if (lessonsPath && fs.existsSync(lessonsPath)) {
    sourcesChecked.push('lessons.jsonl');
    for (const row of readJsonlSafe(lessonsPath)) {
      const text = row.title || [row.barrier, row.door, row.reason, ...(row.chain || [])].filter(Boolean).join(' ');
      const entry = {
        source: 'lessons.jsonl',
        id: row.id || `${row.campaign || 'lesson'}:${row.recordedAt || ''}`,
        outcome: row.outcome || null,
        title: text,
        host: row.target || '',
        route: row.route || row.endpoint || '',
        class: row.class || row.weakness || '',
        root_cause: row.root_cause || row.reason || text,
        likely_closing_fix: row.closing_fix || '',
      };
      entry.fingerprint = computeFingerprint(entry);
      items.push(entry);
    }
  }

  // 3. state/duplicate-base.jsonl if present inside engagement
  const dupBasePath = path.join(engagementDir, 'state', 'duplicate-base.jsonl');
  if (fs.existsSync(dupBasePath)) {
    sourcesChecked.push('state/duplicate-base.jsonl');
    for (const row of readJsonlSafe(dupBasePath)) {
      const entry = {
        source: 'duplicate-base',
        id: row.id || row.report_id || 'dup-base',
        title: row.title || '',
        host: row.host || row.asset || '',
        route: row.route || row.endpoint || '',
        param_or_sink: row.param_or_sink || row.param || '',
        class: row.class || row.cwe || row.weakness || '',
        root_cause: row.root_cause || row.rootCause || row.title || '',
        broken_invariant: row.broken_invariant || '',
        likely_closing_fix: row.likely_closing_fix || row.fix || '',
        url: row.url || '',
      };
      entry.fingerprint = computeFingerprint(entry);
      items.push(entry);
    }
  }

  // 4. Local disclosure dump (e.g. reddelexc/hackerone-reports)
  if (disclosuresPath) {
    const disc = loadLocalDisclosures(disclosuresPath, targetSlug);
    sourcesChecked.push(`disclosures:${path.basename(disclosuresPath)}`);
    for (const d of disc) {
      d.fingerprint = computeFingerprint(d);
      items.push(d);
    }
  }

  // 5. Optional live public advisory APIs (GHSA + OSV.dev)
  if (online && stackSpecs.length > 0) {
    sourcesChecked.push('osv.dev', 'ghsa');
    const fetched = await fetchPublicAdvisories(stackSpecs);
    warnings.push(...fetched.warnings);
    for (const e of fetched.entries) {
      e.fingerprint = computeFingerprint(e);
      items.push(e);
    }
  }

  const index = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    target: targetSlug || path.basename(engagementDir),
    sourcesChecked,
    programDupRisk,
    itemCount: items.length,
    warnings,
    items,
  };

  if (save) {
    const stateDir = path.join(engagementDir, 'state');
    fs.mkdirSync(stateDir, { recursive: true });
    fs.writeFileSync(path.join(stateDir, 'prior-art-index.json'), JSON.stringify(index, null, 2) + '\n', 'utf8');
  }

  return index;
}

/**
 * Evaluate a single candidate BEFORE spending heavy PoC effort (Open-Kritt dedupe_step_3 pattern).
 */
export function evaluateCandidate({
  candidate,
  priorArtIndex = null,
  existingCandidates = [],
} = {}) {
  const fingerprint = computeFingerprint(candidate);

  // 1. Check self-dupe / same-root against active engagement candidates/findings
  const selfMatches = [];
  for (const other of existingCandidates || []) {
    if (candidate.id && other.id && candidate.id === other.id) continue;
    const otherFp = other.fingerprint || computeFingerprint(other);
    const ov = classifyOverlap(fingerprint, { fingerprint: otherFp });
    if (ov.overlap !== 'unrelated') {
      selfMatches.push({
        id: other.id || other.finding_id || 'existing',
        title: other.title || '',
        overlap: ov.overlap,
        score: ov.score,
        reasons: ov.reasons,
      });
    }
  }
  selfMatches.sort((a, b) => b.score - a.score);

  // 2. Check prior-art index
  const priorMatches = [];
  for (const item of priorArtIndex?.items || []) {
    const ov = classifyOverlap(fingerprint, item);
    if (ov.overlap !== 'unrelated') {
      priorMatches.push({
        source: item.source,
        id: item.id,
        title: item.title || '',
        overlap: ov.overlap,
        score: ov.score,
        reasons: ov.reasons,
        url: item.url || null,
      });
    }
  }
  priorMatches.sort((a, b) => b.score - a.score);

  // 3. Compute Duplicate Clock
  const clockSignals = {
    dupScore: candidate.dupScore ?? priorArtIndex?.programDupRisk?.risk ?? null,
    assetAgeDays: candidate.assetAgeDays ?? priorArtIndex?.programDupRisk?.freshness?.newestAssetAgeDays ?? null,
    isNewFeature90d: candidate.isNewFeature90d === true,
    requiresTwoAccounts: candidate.requiresTwoAccounts === true,
    revokedCollaborator: candidate.revokedCollaborator === true,
    scannerDetectable: candidate.scannerDetectable === true,
    multiStepLogic: candidate.multiStepLogic === true,
    isChained: candidate.isChained === true,
    isolatedLowSev: candidate.isolatedLowSev === true || /^P[45]$/i.test(String(candidate.severity || '')),
    authRequired: candidate.authRequired,
    oneLineFix: candidate.oneLineFix === true,
  };
  const duplicateClock = computeDuplicateClock(clockSignals);

  // 4. Overall overlap & verdict
  const allMatches = [...selfMatches, ...priorMatches];
  const topSameRoot = allMatches.find((m) => m.overlap === 'same-root') || null;
  const topSameSymptom = allMatches.find((m) => m.overlap === 'same-symptom-different-root') || null;

  let overlap = 'unrelated';
  let verdict = 'GREEN_LIGHT';
  let action = 'Proceed to full prove-it and evidence capture.';

  if (topSameRoot) {
    overlap = 'same-root';
    verdict = 'HOLD_DUPLICATE';
    action = `STOP before heavy PoC: matches same root cause as "${topSameRoot.id}" (${topSameRoot.reasons.join(', ')}). Only proceed if you prove a distinct root cause whose fix does not overlap.`;
  } else if (duplicateClock.clock === 'HIGH' && !clockSignals.isChained && !clockSignals.requiresTwoAccounts) {
    overlap = topSameSymptom ? 'same-symptom-different-root' : 'unrelated';
    verdict = 'CHAIN_OR_SKIP';
    action = `HIGH Duplicate Clock (${duplicateClock.score}/100): do NOT spend PoC time submitting isolated. Record as chain_fuel=true to combine into P1/P2/P3 or rotate to fresher/A×B surface.`;
  } else if (topSameSymptom) {
    overlap = 'same-symptom-different-root';
    verdict = 'DIFFERENTIATE_FIRST';
    action = `Shares surface/symptom with "${topSameSymptom.id}" but distinct root cause. State explicitly in paragraph 1 why the prior fix/known-issue does not close this root cause.`;
  }

  return {
    verdict,
    overlap,
    action,
    duplicateClock,
    structuralHash: fingerprint.structuralHash,
    fingerprint: {
      host: fingerprint.host,
      route: fingerprint.route,
      param_or_sink: fingerprint.param_or_sink,
      cwe_or_class: fingerprint.cwe_or_class,
      root_cause: fingerprint.root_cause,
      broken_invariant: fingerprint.broken_invariant,
      likely_closing_fix: fingerprint.likely_closing_fix,
    },
    sourcesChecked: priorArtIndex?.sourcesChecked || [],
    selfMatches: selfMatches.slice(0, 5),
    priorMatches: priorMatches.slice(0, 5),
    blindSpots: [
      'Private/undisclosed platform submissions are never visible locally.',
      'A recent fix PR or internal ticket may exist without public advisory.',
    ],
  };
}

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) args[k] = true;
      else { args[k] = next; i++; }
    } else {
      args._.push(a);
    }
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const cmd = args._[0];
  if (!cmd || !['index', 'check', 'cluster'].includes(cmd)) {
    console.error('Usage: node prior-art-gate.mjs <index|check|cluster> --target <slug> [--input <file>] [--disclosures <path>] [--stack a@1,b] [--online] [--root <dir>] [--json]');
    process.exit(1);
  }

  const root = args.root ? path.resolve(args.root) : ROOT;
  const slug = args.target;
  if (!slug) {
    console.error('Missing --target <slug>');
    process.exit(1);
  }
  const engagementDir = resolveEngagementDir(slug, { root });

  if (cmd === 'index') {
    const stackSpecs = typeof args.stack === 'string'
      ? args.stack.split(',').map((s) => s.trim()).filter(Boolean)
      : [];
    const idx = await buildPriorArtIndex({
      engagementDir,
      targetSlug: slug,
      disclosuresPath: typeof args.disclosures === 'string' ? path.resolve(args.disclosures) : null,
      stackSpecs,
      online: Boolean(args.online),
      save: true,
    });
    if (args.json) console.log(JSON.stringify(idx, null, 2));
    else console.log(`prior-art-index saved (${idx.itemCount} items, sources=${idx.sourcesChecked.join(',') || 'none'})`);
    process.exit(0);
  }

  if (cmd === 'cluster') {
    const srcFile = typeof args.input === 'string'
      ? path.resolve(args.input)
      : path.join(engagementDir, 'state', 'findings.jsonl');
    const rows = srcFile.endsWith('.json') ? (readJsonSafe(srcFile) || []) : readJsonlSafe(srcFile);
    const clusters = clusterCandidates(Array.isArray(rows) ? rows : []);
    if (args.json) console.log(JSON.stringify({ total: rows.length, clusters }, null, 2));
    else console.log(`Clustered ${rows.length} candidate(s) into ${clusters.length} root-cause cluster(s).`);
    process.exit(0);
  }

  if (cmd === 'check') {
    if (!args.input) {
      console.error('Missing --input <candidate.json>');
      process.exit(1);
    }
    const candidate = readJsonSafe(path.resolve(args.input));
    if (!candidate) {
      console.error(`Unable to read candidate JSON: ${args.input}`);
      process.exit(1);
    }
    const idxPath = path.join(engagementDir, 'state', 'prior-art-index.json');
    const priorArtIndex = readJsonSafe(idxPath) || await buildPriorArtIndex({ engagementDir, targetSlug: slug, save: false });
    const existing = readJsonlSafe(path.join(engagementDir, 'state', 'findings.jsonl'));
    const result = evaluateCandidate({ candidate, priorArtIndex, existingCandidates: existing });

    if (args.json) console.log(JSON.stringify(result, null, 2));
    else {
      console.log(`Verdict: ${result.verdict} | Overlap: ${result.overlap} | Duplicate Clock: ${result.duplicateClock.clock} (${result.duplicateClock.score}/100)`);
      console.log(`Action: ${result.action}`);
    }

    if (result.verdict === 'HOLD_DUPLICATE') process.exit(2);
    if (result.verdict === 'CHAIN_OR_SKIP') process.exit(3);
    process.exit(0);
  }
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCli) {
  main().catch((err) => {
    console.error(err?.stack || String(err));
    process.exit(1);
  });
}
