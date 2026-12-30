/**
 * radar-intel.mjs — memoria historica, perfil de regime de conta e enriquecimento do handoff.
 */

import fs from 'node:fs';
import path from 'node:path';

const SHORT_PLATFORM = {
  hackerone: 'h1',
  bugcrowd: 'bc',
  intigriti: 'it',
  yeswehack: 'ywh',
  hackenproof: 'hp',
};

const LONG_PLATFORM = {
  h1: 'hackerone',
  bc: 'bugcrowd',
  it: 'intigriti',
  ywh: 'yeswehack',
  hp: 'hackenproof',
};

const IGNORED_MEMORY_TARGETS = new Set(['radar', 'engine', 'local-teste']);

export const DEFAULT_ACCOUNT_PROFILE = {
  hackerone: { signal: null, trial_reports_available: null },
  bugcrowd: { mbb_slots_7d: null },
  yeswehack: { credits: null, max_submission_cost: null },
  hackenproof: { reputation: 0 },
  kyc_available: null,
};

function readJsonlSafe(file) {
  if (!fs.existsSync(file)) return [];
  const rows = [];
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const t = line.trim();
    if (!t) continue;
    try { rows.push(JSON.parse(t)); } catch { /* ignora linha corrompida */ }
  }
  return rows;
}

function emptyEntry(key) {
  return {
    key,
    closed: false,
    closedAt: null,
    closedSummary: null,
    lessonsCount: 0,
    winnersCount: 0,
    structuralBlockers: [],
    lastOutcome: null,
    lastBarrier: null,
    lastDoor: null,
    lastRecordedAt: null,
  };
}

function keysForMemoryRecord(rawTarget, platform) {
  const raw = String(rawTarget || '').trim().toLowerCase();
  if (!raw || IGNORED_MEMORY_TARGETS.has(raw)) return [];
  const out = new Set([raw]);
  const shortPlat = SHORT_PLATFORM[String(platform || '').toLowerCase()] || String(platform || '').toLowerCase();
  const colonIdx = raw.indexOf(':');
  if (colonIdx > 0) {
    const pfx = raw.slice(0, colonIdx);
    const slug = raw.slice(colonIdx + 1);
    const shortPfx = SHORT_PLATFORM[pfx] || pfx;
    const longPfx = LONG_PLATFORM[pfx] || pfx;
    if (slug && !IGNORED_MEMORY_TARGETS.has(slug)) {
      out.add(`${shortPfx}:${slug}`);
      out.add(`${longPfx}:${slug}`);
      out.add(slug);
    }
  } else if (shortPlat) {
    out.add(`${shortPlat}:${raw}`);
    const longPlat = LONG_PLATFORM[shortPlat] || shortPlat;
    out.add(`${longPlat}:${raw}`);
  }
  return [...out];
}

function mergeIntoKey(map, keys, updater) {
  for (const k of keys) {
    if (!map.has(k)) map.set(k, emptyEntry(k));
    updater(map.get(k));
  }
}

function detectStructuralBlockers(text) {
  const out = [];
  if (/kyc.*(obrig|requer|bloque|necess|ausent|required)|requer kyc|kyc_required[:=]\s*true/i.test(text)) {
    out.push('kyc');
  }
  return out;
}

/**
 * Carrega historico local de `lessons.jsonl`, `winners.jsonl` e `CLOSED.md` das
 * duas raizes de engajamento.
 */
export function loadTargetMemory(root) {
  const byKey = new Map();
  const memDir = path.join(root, 'bugbounty-ops', 'motor', 'memory');

  for (const row of readJsonlSafe(path.join(memDir, 'lessons.jsonl'))) {
    const keys = keysForMemoryRecord(row.target, row.platform);
    if (!keys.length) continue;
    const blockers = detectStructuralBlockers(`${row.barrier || ''} ${(row.profile_features || []).join(' ')}`);
    mergeIntoKey(byKey, keys, (entry) => {
      entry.lessonsCount++;
      for (const b of blockers) if (!entry.structuralBlockers.includes(b)) entry.structuralBlockers.push(b);
      const ts = row.recordedAt || null;
      if (!entry.lastRecordedAt || (ts && ts >= entry.lastRecordedAt)) {
        entry.lastRecordedAt = ts;
        entry.lastOutcome = row.outcome || entry.lastOutcome;
        entry.lastBarrier = row.barrier || entry.lastBarrier;
        entry.lastDoor = row.door || entry.lastDoor;
      }
    });
  }

  for (const row of readJsonlSafe(path.join(memDir, 'winners.jsonl'))) {
    const keys = keysForMemoryRecord(row.target, row.platform);
    if (!keys.length) continue;
    mergeIntoKey(byKey, keys, (entry) => {
      entry.winnersCount++;
      const ts = row.recordedAt || row.promotedAt || null;
      if (ts && (!entry.lastRecordedAt || ts >= entry.lastRecordedAt)) entry.lastRecordedAt = ts;
    });
  }

  for (const base of [
    path.join(root, 'bugbounty-ops', 'esteira', 'engagements'),
    path.join(root, 'bugbounty-ops', 'engagements'),
  ]) {
    if (!fs.existsSync(base)) continue;
    for (const dirEntry of fs.readdirSync(base, { withFileTypes: true })) {
      if (!dirEntry.isDirectory()) continue;
      const closedPath = path.join(base, dirEntry.name, 'CLOSED.md');
      if (!fs.existsSync(closedPath)) continue;
      const raw = fs.readFileSync(closedPath, 'utf8');
      const headingSlug = raw.match(/^#\s*Encerrado\s*[—-]\s*`([^`]+)`/im)?.[1]?.trim().toLowerCase();
      const closedAt = raw.match(/Data de encerramento:\*\*\s*(\S+)/i)?.[1] || null;
      const decision = raw.match(/Decis[aã]o do operador:\*\*\s*(.+)/i)?.[1]?.trim() || 'encerrado localmente';
      const blockers = detectStructuralBlockers(raw);
      const allKeys = new Set([
        ...keysForMemoryRecord(dirEntry.name, null),
        ...(headingSlug ? keysForMemoryRecord(headingSlug, null) : []),
      ]);
      mergeIntoKey(byKey, allKeys, (entry) => {
        entry.closed = true;
        entry.closedAt ||= closedAt;
        entry.closedSummary ||= decision;
        if (!entry.structuralBlockers.includes('closed')) entry.structuralBlockers.push('closed');
        for (const b of blockers) if (!entry.structuralBlockers.includes(b)) entry.structuralBlockers.push(b);
      });
    }
  }

  return byKey;
}

export function lookupTargetHistory(memoryMap, rec, nowMs = Date.now()) {
  if (!memoryMap || !rec) return null;
  const plat = String(rec.platform || '').toLowerCase();
  const shortPlat = SHORT_PLATFORM[plat] || plat;
  const longPlat = LONG_PLATFORM[shortPlat] || plat;
  const slug = String(rec.slug || '').toLowerCase();
  const candidates = [
    String(rec.key || '').toLowerCase(),
    shortPlat && slug ? `${shortPlat}:${slug}` : null,
    longPlat && slug ? `${longPlat}:${slug}` : null,
    slug,
  ].filter(Boolean);

  for (const key of candidates) {
    const hit = memoryMap.get(key);
    if (hit) {
      const parsed = hit.lastRecordedAt ? Date.parse(hit.lastRecordedAt) : NaN;
      const daysAgo = Number.isFinite(parsed) ? Math.max(0, Math.floor((nowMs - parsed) / 86400000)) : null;
      return { ...hit, daysAgo };
    }
  }
  return null;
}

export function loadAccountProfile(root) {
  const file = path.join(root, 'bugbounty-ops', 'account-profile.json');
  if (!fs.existsSync(file)) return structuredClone(DEFAULT_ACCOUNT_PROFILE);
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    return {
      hackerone: { ...DEFAULT_ACCOUNT_PROFILE.hackerone, ...(parsed.hackerone || {}) },
      bugcrowd: { ...DEFAULT_ACCOUNT_PROFILE.bugcrowd, ...(parsed.bugcrowd || {}) },
      yeswehack: { ...DEFAULT_ACCOUNT_PROFILE.yeswehack, ...(parsed.yeswehack || {}) },
      hackenproof: { ...DEFAULT_ACCOUNT_PROFILE.hackenproof, ...(parsed.hackenproof || {}) },
      kyc_available: parsed.kyc_available ?? DEFAULT_ACCOUNT_PROFILE.kyc_available,
    };
  } catch {
    return structuredClone(DEFAULT_ACCOUNT_PROFILE);
  }
}

export function evaluateAccountRegime(rec, profile, history = null, opts = {}) {
  const kills = [];
  const badges = [];
  const warnings = [];
  const plat = String(rec?.platform || '').toLowerCase();
  const slug = String(rec?.slug || '');

  if (history?.closed) {
    badges.push('[CLOSED]');
    if (!opts.revisit && !opts.force) kills.push('closed-engagement');
  }
  if (history?.winnersCount > 0) {
    badges.push('[WINNER]');
  } else if (history?.lessonsCount > 0) {
    badges.push(history.daysAgo != null ? `[HIST:${history.daysAgo}d]` : '[HIST]');
  }

  if ((plat === 'bc' || plat === 'bugcrowd') && /-mbb$/i.test(slug)) {
    badges.push('[MBB]');
    warnings.push('regime:mbb-6-per-7d');
    if (profile?.bugcrowd?.mbb_slots_7d === 0) kills.push('mbb-cap-exhausted');
  }

  if ((plat === 'ywh' || plat === 'yeswehack') && (rec?.submissionCost ?? 0) > 0) {
    badges.push(`[COST:${rec.submissionCost}]`);
    const maxCost = profile?.yeswehack?.max_submission_cost;
    if (maxCost != null && rec.submissionCost > maxCost) kills.push(`submission-cost>${maxCost}`);
  }

  if (plat === 'h1' || plat === 'hackerone') {
    const sig = profile?.hackerone?.signal;
    if (sig != null && sig < 1) {
      warnings.push('h1-signal<1-trial-risk');
      if (rec?.minSignal != null && rec.minSignal > sig) kills.push('signal-gate');
    }
  }

  const needsKyc = Boolean(rec?.kycRequired || history?.structuralBlockers?.includes('kyc'));
  if (needsKyc) {
    warnings.push('kyc-required');
    if (profile?.kyc_available === false) kills.push('kyc-required');
  }

  return { kills, badges, warnings };
}

export function extractScopeHandoffHints(scopeModel, nowMs = Date.now()) {
  const assets = Array.isArray(scopeModel?.assets) ? scopeModel.assets : [];
  const thirtyDaysMs = 30 * 86400000;
  const normalized = assets
    .filter((a) => a && a.asset && a.eligible !== false)
    .map((a) => {
      const tsRaw = a.created_at || a.addedAt || a.updated_at || null;
      const ts = tsRaw ? Date.parse(tsRaw) : NaN;
      const fresh = Number.isFinite(ts) && (nowMs - ts) <= thirtyDaysMs;
      const wildcard = String(a.asset).includes('*');
      return {
        asset: a.asset,
        type: a.type || 'other',
        fresh,
        created_at: a.created_at || a.addedAt || null,
        maxSeverity: a.maxSeverity || a.publishedLabel || null,
        _rank: (fresh ? 100 : 0) + (wildcard ? 20 : 0),
        _ts: Number.isFinite(ts) ? ts : 0,
      };
    });
  normalized.sort((a, b) => b._rank - a._rank || b._ts - a._ts);
  const focus_assets = normalized.slice(0, 10).map(({ _rank, _ts, ...rest }) => rest);

  const text = [
    scopeModel?.rulesRaw,
    scopeModel?.rulesOfEngagement?.text,
    ...(Array.isArray(scopeModel?.exclusions) ? scopeModel.exclusions : []),
    ...(Array.isArray(scopeModel?.nonQualifyingVulnerability) ? scopeModel.nonQualifyingVulnerability : []),
  ].filter(Boolean).join('\n');

  const identity_hints = {
    intigriti_me_required: Boolean(scopeModel?.rulesOfEngagement?.intigritiMeRequired) || /@intigriti\.me\b/i.test(text),
    bugcrowdninja_mentioned: /@bugcrowdninja\.com\b|bugcrowdninja/i.test(text),
    self_signup_mentioned: /\b(self[- ]signup|public registration|create your own account|sign up with)\b/i.test(text),
    credentials_mentioned: /\b(get credentials|test credentials|test account(?:s)? provided|credentials provided)\b/i.test(text),
    kyc_mentioned: Boolean(scopeModel?.stats?.kycRequired || scopeModel?.stats?.requireKyc) || /\bkyc\b/i.test(text),
    submission_cost: scopeModel?.stats?.submissionCost ?? scopeModel?.stats?.submission_cost ?? null,
  };

  const verifiedIdentity = {
    kyc_required: (scopeModel?.stats?.kycRequired === true || scopeModel?.stats?.requireKyc === true) ? true : null,
  };

  return { focus_assets, identity_hints, verifiedIdentity };
}
