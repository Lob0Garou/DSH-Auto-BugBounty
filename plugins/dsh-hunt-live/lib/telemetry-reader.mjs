import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

export const DEFAULT_HARNESS_ROOT = path.join(os.homedir(), 'Desktop', 'Yuri', 'deepseek-harness');

function readJsonSafe(file, fallback = null) {
  try {
    if (!fs.existsSync(file)) return fallback;
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function readJsonlSafe(file, maxLines = 120) {
  try {
    if (!fs.existsSync(file)) return [];
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean);
    const slice = lines.slice(-maxLines);
    const out = [];
    for (const line of slice) {
      try {
        out.push(JSON.parse(line));
      } catch {
        // ignore malformed trailing line during concurrent append
      }
    }
    return out;
  } catch {
    return [];
  }
}

function isPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err?.code === 'EPERM';
  }
}

export function computeLiveness(liveStatus, staleAfterMs = 12000) {
  if (!liveStatus || !liveStatus.active) return 'IDLE';
  const hbMs = Date.parse(liveStatus.heartbeatAt || liveStatus.startedAt || '');
  const ageMs = Number.isFinite(hbMs) ? Date.now() - hbMs : Infinity;
  if (!isPidAlive(liveStatus.pid) || ageMs > staleAfterMs) return 'STALE';
  return 'LIVE';
}

function safeAssetFolder(assetId) {
  return String(assetId || '').replace(/[^a-z0-9._-]+/gi, '_');
}

function normalizePathForCompare(p) {
  const resolved = path.resolve(p);
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
}

function readZone1Counters({ harnessRoot, program, dataDir }) {
  let hypotheses = 0;
  let primitives = 0;
  let findings = 0;
  let inboxLeads = 0;

  // Count leads currently staged in deep-hunt inbox/
  const inboxRoot = path.join(dataDir, 'inbox');
  if (fs.existsSync(inboxRoot)) {
    try {
      inboxLeads = fs
        .readdirSync(inboxRoot, { withFileTypes: true })
        .filter((d) => d.isDirectory() && fs.existsSync(path.join(inboxRoot, d.name, 'draft.json'))).length;
    } catch {
      inboxLeads = 0;
    }
  }

  // Optionally aggregate Zone 1 graph/findings from matching engagement dir (strictly read-only)
  if (program) {
    const engDir = path.join(harnessRoot, 'bugbounty-ops', 'esteira', 'engagements', String(program));
    const graph = readJsonSafe(path.join(engDir, 'state', 'hypothesis-graph.json'), null);
    if (graph && typeof graph === 'object') {
      if (Array.isArray(graph.hypotheses)) {
        hypotheses = graph.hypotheses.length;
        primitives += graph.hypotheses.filter((h) => String(h?.status || '').toLowerCase() === 'chain_fuel').length;
      }
      if (Array.isArray(graph.primitives)) {
        primitives += graph.primitives.length;
      }
    }
    const fRows = readJsonlSafe(path.join(engDir, 'state', 'findings.jsonl'), 500);
    findings = fRows.length;
  }

  return { hypotheses, primitives, findings, inboxLeads };
}

function formatFallbackEvent(ev) {
  const p = ev?.payload || {};
  const t = String(ev?.eventType || 'EVENT');
  let stage = 'INFO';
  let level = 'info';
  let msg = '';
  if (t === 'PACKET_SEALED') {
    stage = 'SEAL';
    msg = `${ev.caseId || ''} v${String(p.version || 0).padStart(4, '0')} sha=${String(p.packetSha256 || '').slice(0, 10)}${p.reused ? ' (reused)' : ''}`;
  } else if (t === 'REVIEW_STARTED') {
    stage = 'REVIEW';
    msg = `${ev.caseId || ''} v${String(p.version || 0).padStart(4, '0')} -> [${(p.slots || []).join(', ')}]`;
  } else if (t === 'DECISION_RECORDED') {
    stage = 'DECIDE';
    level = p.outcome === 'ADVANCE' ? 'ok' : p.outcome === 'MODEL_DECLINED' ? 'err' : p.outcome === 'HOLD' ? 'warn' : 'info';
    msg = `${ev.caseId || ''} v${String(p.version || 0).padStart(4, '0')} -> ${p.outcome} (${p.reason || ''})`;
  } else if (t === 'INGEST_HOLD') {
    stage = 'INGEST';
    level = 'warn';
    msg = `${ev.caseId || ''} HOLD (${(p.lintErrors || []).map((e) => e.code).join(', ')})`;
  } else if (t === 'ASSET_INITIALIZED') {
    stage = 'INIT';
    msg = `${ev.assetId || p.asset || ''} initialized`;
  } else {
    stage = t.slice(0, 8);
    msg = `${ev.caseId || ev.assetId || ''} ${JSON.stringify(p).slice(0, 100)}`;
  }
  return {
    ts: ev.ts || '',
    stage,
    level,
    assetId: ev.assetId || null,
    caseId: ev.caseId || null,
    message: msg.trim(),
  };
}

/**
 * Strictly read-only telemetry loader for `dsh-hunt-live`.
 * Never opens state.sqlite or mutates any file in deep-hunt/data.
 */
export function loadLiveTelemetryState({
  harnessRoot = DEFAULT_HARNESS_ROOT,
  assetId = null,
  maxEvents = 80,
} = {}) {
  const dhRoot = path.join(harnessRoot, 'bugbounty-ops', 'deep-hunt');
  const dataDir = path.join(dhRoot, 'data');

  const routes = readJsonSafe(path.join(dhRoot, 'routes.json'), {});
  const live = readJsonSafe(path.join(dataDir, 'live-status.json'), null);
  const board = readJsonSafe(path.join(dataDir, 'board-snapshot.json'), null);
  const liveness = computeLiveness(live);

  const allAssets = Array.isArray(board?.assets) ? board.assets : [];
  const allCases = Array.isArray(board?.cases) ? board.cases : [];

  // Resolve focused asset: explicit param -> active live asset -> asset with most recent case -> first asset
  let selectedAsset = null;
  if (assetId) {
    selectedAsset = allAssets.find((a) => a.assetId === assetId) || null;
  }
  if (!selectedAsset && liveness === 'LIVE' && live?.assetId) {
    selectedAsset = allAssets.find((a) => a.assetId === live.assetId) || null;
  }
  if (!selectedAsset && allCases.length > 0) {
    selectedAsset = allAssets.find((a) => a.assetId === allCases[0].assetId) || allAssets[0] || null;
  }
  if (!selectedAsset) {
    selectedAsset = allAssets[0] || null;
  }

  const scopedCases = selectedAsset
    ? allCases.filter((c) => c.assetId === selectedAsset.assetId)
    : allCases;

  const z2Counts = {
    sealed: scopedCases.filter((c) => (c.latestVersion || 0) > 0).length,
    reviewing: 0,
    advance: 0,
    hold: 0,
    archive: 0,
    declined: 0,
  };
  for (const c of scopedCases) {
    const st = String(c.status || '').toUpperCase();
    if (st === 'REVIEWING') z2Counts.reviewing++;
    else if (st === 'ADVANCE') z2Counts.advance++;
    else if (st === 'HOLD') z2Counts.hold++;
    else if (st === 'ARCHIVE') z2Counts.archive++;
    else if (st === 'MODEL_DECLINED') z2Counts.declined++;
  }

  const z1Counts = readZone1Counters({
    harnessRoot,
    program: selectedAsset?.program || null,
    dataDir,
  });

  // Read live telemetry stream (with clean fallback to board.recentEvents when telemetry-events.jsonl hasn't been written yet)
  let events = readJsonlSafe(path.join(dataDir, 'telemetry-events.jsonl'), maxEvents);
  if (events.length === 0 && Array.isArray(board?.recentEvents)) {
    events = [...board.recentEvents].reverse().map(formatFallbackEvent).slice(-maxEvents);
  }
  if (selectedAsset) {
    const assetFiltered = events.filter((e) => !e.assetId || e.assetId === selectedAsset.assetId);
    if (assetFiltered.length > 0) events = assetFiltered;
  }

  // Configured slot definitions (always visible even when IDLE)
  const configuredSlots = {
    reviewer_a: {
      model: routes?.slots?.reviewer_a?.model || 'gpt-6.2-astra',
      destination: routes?.slots?.reviewer_a?.destination_tier || 'magpie_remote',
      effort: routes?.slots?.reviewer_a?.reasoning_effort || null,
      endpoint: routes?.slots?.reviewer_a?.endpoint || null,
    },
    reviewer_b: {
      model: routes?.slots?.reviewer_b?.model || 'glm-5.3-flash-uncensored-3.05bpw',
      destination: routes?.slots?.reviewer_b?.destination_tier || 'colab_remote',
      effort: routes?.slots?.reviewer_b?.reasoning_effort || null,
      endpoint: routes?.slots?.reviewer_b?.endpoint || null,
    },
  };

  return {
    ok: true,
    readOnlyMirror: true,
    generatedAt: new Date().toISOString(),
    protocolVersion: routes?.protocol_version || live?.protocolVersion || 'v1.1.3',
    rubricVersion: routes?.rubric_version || live?.rubricVersion || 'v1.1.0',
    liveness,
    liveStatus: live,
    configuredSlots,
    assets: allAssets,
    selectedAssetId: selectedAsset?.assetId || null,
    selectedAsset,
    funnel: {
      z1: z1Counts,
      z2: z2Counts,
    },
    cases: scopedCases,
    events,
  };
}

/**
 * Loads full version trail + A/B parsed reviews + decision + packet manifest for a single case (read-only).
 */
export function loadCaseDetail({
  harnessRoot = DEFAULT_HARNESS_ROOT,
  assetId,
  caseId,
  version = null,
}) {
  if (!assetId || !caseId) throw new Error('assetId and caseId are required');
  const casesRoot = path.resolve(harnessRoot, 'bugbounty-ops', 'deep-hunt', 'data', 'cases');
  const caseDir = path.resolve(casesRoot, safeAssetFolder(assetId), String(caseId));
  const rel = path.relative(normalizePathForCompare(casesRoot), normalizePathForCompare(caseDir));
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error('Case path outside deep-hunt/data/cases');
  }
  if (!fs.existsSync(caseDir)) {
    return { ok: true, found: false, versions: [], activeVersion: null };
  }

  const verDirs = fs
    .readdirSync(caseDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && /^v\d{4}$/.test(d.name))
    .map((d) => ({ name: d.name, num: Number(d.name.slice(1)) }))
    .sort((a, b) => a.num - b.num);

  const versions = verDirs.map((vd) => {
    const revDir = path.join(caseDir, vd.name, 'reviews');
    const dec = readJsonSafe(path.join(revDir, 'decision.json'), null);
    const ra = readJsonSafe(path.join(revDir, 'reviewer_a.json'), null);
    const rb = readJsonSafe(path.join(revDir, 'reviewer_b.json'), null);
    return {
      version: vd.num,
      tag: vd.name,
      outcome: dec?.outcome || null,
      reason: dec?.reason || null,
      packetSha256: dec?.packetSha256 || ra?.packetSha256 || rb?.packetSha256 || null,
      payloadParityOk: dec?.payloadParityOk ?? null,
      slotA: ra ? { status: ra.status, verdict: ra.verdict, impactTier: ra.impactTier, actualModel: ra.actualModel, durationMs: ra.durationMs } : null,
      slotB: rb ? { status: rb.status, verdict: rb.verdict, impactTier: rb.impactTier, actualModel: rb.actualModel, durationMs: rb.durationMs } : null,
    };
  });

  const targetNum = Number(version) > 0 ? Number(version) : (versions[versions.length - 1]?.version || null);
  if (!targetNum) {
    return { ok: true, found: true, versions, activeVersion: null };
  }

  const verTag = `v${String(targetNum).padStart(4, '0')}`;
  const verPath = path.join(caseDir, verTag);
  const manifest = readJsonSafe(path.join(verPath, 'packet', 'manifest.json'), null);
  const decision = readJsonSafe(path.join(verPath, 'reviews', 'decision.json'), null);
  const reviewerA = readJsonSafe(path.join(verPath, 'reviews', 'reviewer_a.json'), null);
  const reviewerB = readJsonSafe(path.join(verPath, 'reviews', 'reviewer_b.json'), null);

  return {
    ok: true,
    found: true,
    assetId,
    caseId,
    versions,
    activeVersion: {
      version: targetNum,
      tag: verTag,
      manifest,
      decision,
      reviewerA,
      reviewerB,
    },
  };
}

/**
 * Strictly path-confined read-only reader for sanitized files inside `<case>/vNNNN/packet/`.
 */
export function readPacketArtifact({
  harnessRoot = DEFAULT_HARNESS_ROOT,
  assetId,
  caseId,
  version,
  packetFile,
  maxBytes = 48 * 1024,
}) {
  if (!assetId || !caseId || !version || !packetFile) {
    throw new Error('assetId, caseId, version, and packetFile are required');
  }
  const casesRoot = path.resolve(harnessRoot, 'bugbounty-ops', 'deep-hunt', 'data', 'cases');
  const packetDir = path.resolve(
    casesRoot,
    safeAssetFolder(assetId),
    String(caseId),
    `v${String(Number(version)).padStart(4, '0')}`,
    'packet',
  );
  const relPacket = path.relative(normalizePathForCompare(casesRoot), normalizePathForCompare(packetDir));
  if (!relPacket || relPacket.startsWith('..') || path.isAbsolute(relPacket) || !fs.existsSync(packetDir)) {
    throw new Error('Packet directory not found or out of bounds');
  }

  const realPacketDir = fs.realpathSync(packetDir);
  if (path.isAbsolute(packetFile)) throw new Error('Absolute artifact path forbidden');
  const target = path.resolve(realPacketDir, String(packetFile));
  const relRaw = path.relative(normalizePathForCompare(realPacketDir), normalizePathForCompare(target));
  if (!relRaw || relRaw.startsWith('..') || path.isAbsolute(relRaw)) {
    throw new Error('Artifact path escapes packet/');
  }
  if (!fs.existsSync(target)) throw new Error('Artifact not found');
  const realTarget = fs.realpathSync(target);
  const relReal = path.relative(normalizePathForCompare(realPacketDir), normalizePathForCompare(realTarget));
  if (!relReal || relReal.startsWith('..') || path.isAbsolute(relReal)) {
    throw new Error('Artifact symlink escapes packet/');
  }

  const buf = fs.readFileSync(realTarget);
  const truncated = buf.length > maxBytes;
  const content = (truncated ? buf.subarray(0, maxBytes) : buf).toString('utf8');
  return {
    ok: true,
    packetFile: String(packetFile),
    bytes: buf.length,
    truncated,
    content,
  };
}
