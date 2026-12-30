#!/usr/bin/env node
/**
 * bugbounty-ops/motor/hypothesis-graph.mjs — Directed Hypothesis, Primitive & Chaining Graph Engine.
 *
 * Single source of truth at `<engagementDir>/state/hypothesis-graph.json`.
 * Synchronizes cleanly into legacy files so every existing gate (`check-angles.mjs`,
 * `doors.mjs`, `preflight.mjs`, and compact markdown mirrors) stays consistent:
 *   - state/angles.json
 *   - state/dead-ends.jsonl
 *   - state/findings.jsonl
 *   - state/hypotheses.md
 *   - state/dead-ends.md
 *
 * Usage:
 *   node bugbounty-ops/motor/hypothesis-graph.mjs init --target <slug>
 *   node bugbounty-ops/motor/hypothesis-graph.mjs add-surface --target <slug> --name <name> [--kind <kind>] [--ops N] [--auth none|single|ab]
 *   node bugbounty-ops/motor/hypothesis-graph.mjs add-hypothesis --target <slug> --json '<obj>' | --file <path>
 *   node bugbounty-ops/motor/hypothesis-graph.mjs update-status --target <slug> --id <H-id> --status <status> [--barrier "<txt>"] [--evidence f1,f2]
 *   node bugbounty-ops/motor/hypothesis-graph.mjs add-primitive --target <slug> --kind <kind> --surface <surface> --severity <P4|P5> --summary "<txt>" [--evidence f1]
 *   node bugbounty-ops/motor/hypothesis-graph.mjs propose-chains --target <slug> [--json]
 *   node bugbounty-ops/motor/hypothesis-graph.mjs sync --target <slug>
 *   node bugbounty-ops/motor/hypothesis-graph.mjs summary --target <slug> [--json]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveEngagementDir } from '../lib/engagement-paths.mjs';
import { CLASSES, classOf } from '../esteira/lib/bridge.mjs';

const VALID_STATUSES = new Set(['open', 'testing', 'confirmed', 'chain_fuel', 'refuted', 'blocked']);
const PROBE_VERB_RE = /^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\s+\S+/i;

function nowIso() {
  return new Date().toISOString();
}

function splitCsv(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
  return String(val).split(',').map((s) => s.trim()).filter(Boolean);
}

export function graphPathFor(slug, root = process.cwd()) {
  const engagementDir = resolveEngagementDir(slug, { root });
  return {
    engagementDir,
    stateDir: path.join(engagementDir, 'state'),
    graphFile: path.join(engagementDir, 'state', 'hypothesis-graph.json'),
  };
}

export function emptyGraph(slug) {
  return {
    version: 1,
    slug,
    updatedAt: nowIso(),
    wave: 1,
    surfaces: [],
    hypotheses: [],
    primitives: [],
    chains: [],
    rotations: [],
  };
}

function mapLegacyNodeStatus(rawStatus, isChainFuel = false) {
  const s = String(rawStatus || '').toLowerCase();
  if (/refuted|closed/.test(s)) return 'refuted';
  if (/blocked/.test(s)) return 'blocked';
  if (isChainFuel) return 'chain_fuel';
  if (/confirmed|proven/.test(s)) return 'confirmed';
  return 'open';
}

export function reconcileGraphWithDisk(engagementDir, graph) {
  let addedHypotheses = 0;
  let addedSurfaces = 0;
  let addedPrimitives = 0;

  const existingH = new Set(graph.hypotheses.map((h) => h.id));
  const existingS = new Set(graph.surfaces.map((s) => String(s.name || '').toLowerCase()));
  const existingP = new Set(graph.primitives.map((p) => `${p.id}::${p.kind}::${p.surface}`.toLowerCase()));
  const existingPIds = new Set(graph.primitives.map((p) => p.id));

  const ensureSurface = (name, kind = 'api') => {
    const clean = String(name || '').trim();
    if (!clean || existingS.has(clean.toLowerCase())) return;
    existingS.add(clean.toLowerCase());
    graph.surfaces.push({ name: clean, kind, ops: 0, auth: 'unknown', addedAt: nowIso() });
    addedSurfaces += 1;
  };

  // 0. Normalize any pre-existing freeform statuses/classes already in graph.hypotheses[]
  for (const h of graph.hypotheses) {
    if (!h || typeof h !== 'object') continue;
    if (!h.class || !CLASSES.includes(String(h.class).toLowerCase())) {
      const firstCls = Array.isArray(h.classes) ? h.classes[0] : h.class;
      h.class = normalizeHypothesisClass(firstCls, `${h.surface || ''} ${h.hypothesis || ''} ${h.note || ''}`);
    }
    if (!VALID_STATUSES.has(h.status)) {
      h.status = mapLegacyNodeStatus(h.status, Boolean(h.chain_fuel));
    }
    if (h.chain_fuel === true && !existingPIds.has(h.id)) {
      existingPIds.add(h.id);
      graph.primitives.push({
        id: h.id,
        kind: h.class || 'business-logic',
        surface: String(h.surface || h.id),
        severity: 'P4',
        summary: String(h.note || h.hypothesis || h.surface || h.id).slice(0, 220),
        evidence_files: [],
        source_hypothesis_id: h.id,
        chained: false,
        addedAt: nowIso(),
      });
      addedPrimitives += 1;
    }
  }

  // 1. Reconcile legacy `nodes[]` entries into `hypotheses[]`, `surfaces[]`, `primitives[]`
  if (Array.isArray(graph.nodes)) {
    for (const node of graph.nodes) {
      if (!node || typeof node !== 'object') continue;
      const assets = Array.isArray(node.asset) ? node.asset : (node.asset ? [node.asset] : []);
      for (const a of assets) ensureSurface(a, Array.isArray(node.classes) && node.classes.includes('graphql') ? 'graphql' : 'api');
      if (node.surface) ensureSurface(node.surface);

      const id = String(node.id || '').trim();
      const rawClasses = Array.isArray(node.classes) ? node.classes : (node.class ? [node.class] : []);
      const normClass = normalizeHypothesisClass(rawClasses[0], `${node.surface || ''} ${node.hypothesis || ''} ${node.note || ''}`);
      const status = mapLegacyNodeStatus(node.status, Boolean(node.chain_fuel));

      if (id && !existingH.has(id)) {
        existingH.add(id);
        graph.hypotheses.push({
          id,
          wave: Number(graph.wave || 1),
          surface: String(node.surface || assets[0] || id),
          class: normClass,
          oracle: 'differential-read',
          proving_request: String(node.proving_request || ''),
          expected_discriminator: String(node.hypothesis || '').slice(0, 240),
          control: String(node.control || ''),
          stop_condition: String(node.stop_condition || node.gate || node.note || '').slice(0, 240),
          status,
          barrier: status === 'refuted' || status === 'blocked' ? String(node.gate || node.note || node.status || '').slice(0, 240) : null,
          evidence_files: splitCsv(node.evidence_files),
          summary: String(node.note || node.gate || node.hypothesis || '').slice(0, 240),
          updatedAt: nowIso(),
        });
        addedHypotheses += 1;
      }

      if (node.chain_fuel === true || String(node.status || '').toLowerCase() === 'candidate-finding') {
        const pid = id || nextId(graph.primitives, 'P');
        const key = `${pid}::${normClass}::${node.surface || ''}`.toLowerCase();
        if (!existingPIds.has(pid) && !existingP.has(key)) {
          existingPIds.add(pid);
          existingP.add(key);
          graph.primitives.push({
            id: pid,
            kind: normClass,
            surface: String(node.surface || assets[0] || pid),
            severity: 'P4',
            summary: String(node.note || node.hypothesis || node.surface || pid).slice(0, 220),
            evidence_files: [],
            source_hypothesis_id: id || null,
            chained: false,
            addedAt: nowIso(),
          });
          addedPrimitives += 1;
        }
      }
    }
  }

  // 2. Reconcile `lastReview.confirmedFindings[]` as primitives if not already represented
  const confirmedList = graph.lastReview?.confirmedFindings;
  if (Array.isArray(confirmedList)) {
    confirmedList.forEach((txt, idx) => {
      const str = String(txt || '').trim();
      if (!str) return;
      const mId = str.match(/^([A-Z]\d+)\b/);
      const pid = mId ? mId[1] : `REV-${idx + 1}`;
      if (existingPIds.has(pid)) return;
      existingPIds.add(pid);
      const cls = normalizeHypothesisClass('', str);
      graph.primitives.push({
        id: pid,
        kind: cls,
        surface: str.slice(0, 90),
        severity: /\bCORS\b/i.test(str) ? 'P4' : 'P3',
        summary: str.slice(0, 220),
        evidence_files: [],
        source_hypothesis_id: null,
        chained: false,
        addedAt: nowIso(),
      });
      addedPrimitives += 1;
    });
  }

  // 3. Seed eligible assets from scope.json when surfaces are still empty
  if (engagementDir && graph.surfaces.length === 0) {
    const scopeCandidates = [
      path.join(engagementDir, 'scope.json'),
      path.join(engagementDir, 'state', 'scope.json'),
    ];
    for (const sf of scopeCandidates) {
      if (!fs.existsSync(sf)) continue;
      try {
        const sc = JSON.parse(fs.readFileSync(sf, 'utf8'));
        for (const a of (sc?.assets || [])) {
          if (a?.eligible === false) continue;
          const label = String(a?.asset || a?.identifier || '').trim();
          if (label) ensureSurface(label, String(a?.type || 'api').toLowerCase());
        }
        break;
      } catch { /* ignore malformed scope */ }
    }
  }

  return {
    changed: addedHypotheses > 0 || addedSurfaces > 0 || addedPrimitives > 0,
    addedHypotheses,
    addedSurfaces,
    addedPrimitives,
  };
}

export function loadGraph(slug, root = process.cwd()) {
  const { engagementDir, stateDir, graphFile } = graphPathFor(slug, root);
  if (!fs.existsSync(graphFile)) {
    const graph = emptyGraph(slug);
    reconcileGraphWithDisk(engagementDir, graph);
    return { engagementDir, stateDir, graphFile, graph, existed: false };
  }
  const raw = JSON.parse(fs.readFileSync(graphFile, 'utf8'));
  const base = emptyGraph(slug);
  const graph = {
    ...base,
    ...raw,
    surfaces: Array.isArray(raw?.surfaces) ? raw.surfaces : [],
    hypotheses: Array.isArray(raw?.hypotheses) ? raw.hypotheses : [],
    primitives: Array.isArray(raw?.primitives) ? raw.primitives : [],
    chains: Array.isArray(raw?.chains) ? raw.chains : [],
    rotations: Array.isArray(raw?.rotations) ? raw.rotations : [],
  };
  reconcileGraphWithDisk(engagementDir, graph);
  return { engagementDir, stateDir, graphFile, graph, existed: true };
}

export function saveGraph(graphFile, graph) {
  graph.updatedAt = nowIso();
  fs.mkdirSync(path.dirname(graphFile), { recursive: true });
  fs.writeFileSync(graphFile, JSON.stringify(graph, null, 2) + '\n', 'utf8');
  return graphFile;
}

export function normalizeHypothesisClass(rawClass, fallbackText = '') {
  const c = String(rawClass || '').trim().toLowerCase();
  if (CLASSES.includes(c)) return c;
  const alias = {
    'bola': 'idor',
    'authz': 'idor',
    'broken-access-control': 'idor',
    'logic': 'business-logic',
    'command-injection': 'rce',
    'template-injection': 'ssti',
    'jwt-crypto': 'jwt',
    'upload': 'file-upload',
    'account-takeover': 'ato',
  };
  if (alias[c]) return alias[c];
  const resolved = classOf({ class: c, hypothesis: fallbackText, tested: fallbackText });
  return resolved || (c || 'business-logic');
}

function nextId(list, prefix) {
  const used = new Set(list.map((item) => item?.id));
  let idx = list.length + 1;
  while (used.has(`${prefix}-${String(idx).padStart(2, '0')}`)) idx += 1;
  return `${prefix}-${String(idx).padStart(2, '0')}`;
}

export function addSurface(graph, surfaceInput) {
  const name = String(surfaceInput?.name || '').trim();
  if (!name) throw new Error('surface name is required');
  const existing = graph.surfaces.find((s) => s.name === name);
  if (existing) {
    Object.assign(existing, {
      ...(surfaceInput.kind ? { kind: surfaceInput.kind } : {}),
      ...(surfaceInput.ops !== undefined ? { ops: Number(surfaceInput.ops) } : {}),
      ...(surfaceInput.auth ? { auth: surfaceInput.auth } : {}),
      updatedAt: nowIso(),
    });
    return existing;
  }
  const entry = {
    name,
    kind: surfaceInput.kind || 'api',
    ops: Number(surfaceInput.ops || 0),
    auth: surfaceInput.auth || 'none',
    addedAt: nowIso(),
  };
  graph.surfaces.push(entry);
  return entry;
}

export function addHypothesis(graph, input) {
  const surface = String(input?.surface || '').trim();
  if (!surface) throw new Error('hypothesis.surface is required');
  const id = String(input?.id || '').trim() || nextId(graph.hypotheses, 'H');
  const cls = normalizeHypothesisClass(input?.class, `${input?.title || ''} ${input?.expected_discriminator || ''}`);
  const status = VALID_STATUSES.has(input?.status) ? input.status : 'open';
  const entry = {
    id,
    wave: Number(input?.wave || graph.wave || 1),
    surface,
    class: cls,
    oracle: String(input?.oracle || 'differential-read'),
    proving_request: String(input?.proving_request || '').trim(),
    expected_discriminator: String(input?.expected_discriminator || '').trim(),
    control: String(input?.control || '').trim(),
    stop_condition: String(input?.stop_condition || '').trim(),
    status,
    barrier: input?.barrier ? String(input.barrier).trim() : null,
    evidence_files: splitCsv(input?.evidence_files),
    source_method_id: input?.source_method_id || null,
    parent_id: input?.parent_id || null,
    chain_inputs: splitCsv(input?.chain_inputs),
    updatedAt: nowIso(),
  };
  const idx = graph.hypotheses.findIndex((h) => h.id === id);
  if (idx >= 0) graph.hypotheses[idx] = { ...graph.hypotheses[idx], ...entry };
  else graph.hypotheses.push(entry);
  return entry;
}

export function updateHypothesisStatus(graph, { id, status, barrier = null, evidence_files = [], summary = null }) {
  if (!VALID_STATUSES.has(status)) {
    throw new Error(`invalid status "${status}"; expected one of ${[...VALID_STATUSES].join(', ')}`);
  }
  const h = graph.hypotheses.find((item) => item.id === id);
  if (!h) throw new Error(`hypothesis "${id}" not found`);
  h.status = status;
  if (barrier !== null && barrier !== undefined) h.barrier = String(barrier).trim() || null;
  const ev = splitCsv(evidence_files);
  if (ev.length) h.evidence_files = [...new Set([...(h.evidence_files || []), ...ev])];
  if (summary) h.summary = String(summary).trim();
  h.updatedAt = nowIso();
  return h;
}

export function addPrimitive(graph, input) {
  const kind = String(input?.kind || '').trim().toLowerCase();
  const surface = String(input?.surface || '').trim();
  if (!kind || !surface) throw new Error('primitive requires kind and surface');
  const id = String(input?.id || '').trim() || nextId(graph.primitives, 'P');
  const entry = {
    id,
    kind,
    surface,
    severity: String(input?.severity || 'P4').toUpperCase(),
    summary: String(input?.summary || kind).trim(),
    evidence_files: splitCsv(input?.evidence_files),
    source_hypothesis_id: input?.source_hypothesis_id || null,
    chained: Boolean(input?.chained),
    addedAt: nowIso(),
  };
  const idx = graph.primitives.findIndex((p) => p.id === id);
  if (idx >= 0) graph.primitives[idx] = { ...graph.primitives[idx], ...entry };
  else graph.primitives.push(entry);
  return entry;
}

const CHAIN_RULES = [
  {
    id: 'redirect-oauth-ato',
    matchPrim: /redirect|open-redirect|redirect_uri|redirecturi/i,
    matchSurface: /oauth|sso|authorize|login|auth|app/i,
    suggested_class: 'oauth',
    target_impact: 'P1/P2 ATO via authorization-code / token exfiltration',
    proving_plan: 'Test whether persisted/lax redirect_uri is honored on /authorize, SSO callback, or partner app install flow with controlled test account B.',
  },
  {
    id: 'blind-ssrf-internal-oracle',
    matchPrim: /ssrf|webhook|callback|url-fetch/i,
    matchSurface: /.*/,
    suggested_class: 'ssrf',
    target_impact: 'P2/P3 Internal Service / Metadata Access or Verified Port/Service Reachability',
    proving_plan: 'Pivot blind webhook/SSRF oracle to distinguish 2xx delivered vs retry vs failed on internal hostnames, redirect 302 hops, or alternate parser schemes.',
  },
  {
    id: 'schema-oracle-to-authz',
    matchPrim: /schema|introspection|graphql|oracle/i,
    matchSurface: /.*/,
    suggested_class: 'graphql',
    target_impact: 'P1/P2 Cross-Tenant BOLA / Unauthenticated Mutation / Sensitive Read',
    proving_plan: 'Convert leaked field/argument names from schema oracle into executable queries/mutations tested under unauth, cross-tenant Account B, and batch array forms.',
  },
  {
    id: 'read-leak-to-write-or-revoke',
    matchPrim: /idor|info-leak|leak|uuid|read/i,
    matchSurface: /.*/,
    suggested_class: 'idor',
    target_impact: 'P2 Cross-Tenant State Mutation / Revoked Member Replay',
    proving_plan: 'Use lawfully obtained victim object ID (or revoked collaborator flow) to test PUT/PATCH/DELETE, clone, nested attachment, and batch endpoints.',
  },
  {
    id: 'partial-auth-to-bypass',
    matchPrim: /token|widget|parser|session|jwt|hmac/i,
    matchSurface: /auth|token|session|widget|api/i,
    suggested_class: 'auth-bypass',
    target_impact: 'P1/P2 Authentication / Signature Verification Bypass',
    proving_plan: 'Compare secondary token parser behavior across sibling endpoints, version prefixes (/v0 vs /v1), alg confusion, and malformed bearer/hmac mixes.',
  },
  {
    id: 'csv-upload-xss-escalation',
    matchPrim: /csv|formula|upload|self-xss|html|svg/i,
    matchSurface: /.*/,
    suggested_class: 'xss',
    target_impact: 'P2/P3 Cross-User Execution / Admin Export Trigger',
    proving_plan: 'Chain low-priv writer or upload into admin/victim viewer, SVG/HTML same-origin execution, or spreadsheet formula evaluation via controlled canary.',
  },
];

export function proposeChains(graph) {
  const existingKeys = new Set(graph.chains.map((c) => `${c.suggested_class}::${(c.inputs || []).slice().sort().join(',')}`));
  const surfaceText = graph.surfaces.map((s) => `${s.name} ${s.kind}`).join(' ');
  const created = [];

  for (const prim of graph.primitives) {
    const primText = `${prim.kind} ${prim.surface} ${prim.summary}`;
    for (const rule of CHAIN_RULES) {
      if (!rule.matchPrim.test(primText)) continue;
      if (!rule.matchSurface.test(`${surfaceText} ${prim.surface}`)) continue;
      const key = `${rule.suggested_class}::${prim.id}`;
      if (existingKeys.has(key)) continue;
      existingKeys.add(key);
      const chain = {
        id: nextId(graph.chains, 'C'),
        rule: rule.id,
        inputs: [prim.id],
        target_impact: rule.target_impact,
        suggested_class: rule.suggested_class,
        proving_plan: rule.proving_plan,
        status: 'proposed',
        createdAt: nowIso(),
      };
      graph.chains.push(chain);
      created.push(chain);
    }
  }

  // Cross-primitive synthesis if >= 2 primitives exist
  if (graph.primitives.length >= 2) {
    const allIds = graph.primitives.map((p) => p.id).sort();
    const key = `compound::${allIds.join(',')}`;
    if (!existingKeys.has(key)) {
      const chain = {
        id: nextId(graph.chains, 'C'),
        rule: 'multi-primitive-compound',
        inputs: allIds,
        target_impact: 'P1/P2 Compound Chain across collected primitives (Pass-2 Adversarial Target)',
        suggested_class: 'business-logic',
        proving_plan: `Combine [${graph.primitives.map((p) => `${p.id}:${p.kind}@${p.surface}`).join(' + ')}] into a single end-to-end cross-boundary exploit chain.`,
        status: 'proposed',
        createdAt: nowIso(),
      };
      graph.chains.push(chain);
      created.push(chain);
    }
  }

  return created;
}

export function syncToLegacyState(engagementDir, graph) {
  const stateDir = path.join(engagementDir, 'state');
  fs.mkdirSync(stateDir, { recursive: true });

  // 1. state/angles.json (compatible with inspectAngles in esteira/lib/preflight.mjs)
  const validAngles = graph.hypotheses
    .filter((h) =>
      h.surface &&
      CLASSES.includes(String(h.class || '').toLowerCase()) &&
      PROBE_VERB_RE.test(String(h.proving_request || '')) &&
      h.expected_discriminator &&
      h.control &&
      h.stop_condition
    )
    .map((h) => ({
      angle_id: h.id,
      surface: h.surface,
      class: h.class.toLowerCase(),
      proving_request: h.proving_request,
      expected_discriminator: h.expected_discriminator,
      control: h.control,
      stop_condition: h.stop_condition,
      status: h.status,
    }));
  fs.writeFileSync(path.join(stateDir, 'angles.json'), JSON.stringify({ angles: validAngles }, null, 2) + '\n', 'utf8');

  // 2. state/dead-ends.jsonl (preserves existing lines + syncs graph refuted/blocked nodes)
  const deadEndsFile = path.join(stateDir, 'dead-ends.jsonl');
  const existingDeadIds = new Set();
  const deadLines = [];
  if (fs.existsSync(deadEndsFile)) {
    for (const raw of fs.readFileSync(deadEndsFile, 'utf8').split(/\r?\n/)) {
      if (!raw.trim()) continue;
      deadLines.push(raw);
      try {
        const obj = JSON.parse(raw);
        if (obj?.id) existingDeadIds.add(obj.id);
      } catch {
        // preserve line as-is
      }
    }
  }
  for (const h of graph.hypotheses.filter((x) => x.status === 'refuted' || x.status === 'blocked')) {
    if (existingDeadIds.has(h.id)) continue;
    existingDeadIds.add(h.id);
    deadLines.push(JSON.stringify({
      id: h.id,
      surface: h.surface,
      class: h.class,
      tested: h.proving_request || h.expected_discriminator || h.class,
      measured: h.barrier || h.summary || `status=${h.status}`,
      verdict: h.status,
      evidence: (h.evidence_files || []).join(', ') || undefined,
      reopen_on: h.status === 'blocked' ? (h.barrier || 'credential_or_prerequisite_unlocked') : undefined,
    }));
  }
  if (deadLines.length > 0 || !fs.existsSync(deadEndsFile)) {
    fs.writeFileSync(deadEndsFile, deadLines.length ? deadLines.join('\n') + '\n' : '', 'utf8');
  }

  // 3. state/findings.jsonl (syncs confirmed and chain_fuel entries)
  const findingsFile = path.join(stateDir, 'findings.jsonl');
  const existingFindingIds = new Set();
  const findingLines = [];
  if (fs.existsSync(findingsFile)) {
    for (const raw of fs.readFileSync(findingsFile, 'utf8').split(/\r?\n/)) {
      if (!raw.trim()) continue;
      findingLines.push(raw);
      try {
        const obj = JSON.parse(raw);
        if (obj?.id) existingFindingIds.add(obj.id);
      } catch {
        // preserve
      }
    }
  }
  for (const h of graph.hypotheses.filter((x) => x.status === 'confirmed' || x.status === 'chain_fuel')) {
    if (existingFindingIds.has(h.id)) continue;
    existingFindingIds.add(h.id);
    findingLines.push(JSON.stringify({
      id: h.id,
      surface: h.surface,
      class: h.class,
      verdict: h.status === 'confirmed' ? 'proven' : 'chain_fuel',
      chain_fuel: h.status === 'chain_fuel',
      evidence_files: h.evidence_files || [],
      updatedAt: h.updatedAt,
    }));
  }
  for (const p of graph.primitives) {
    if (existingFindingIds.has(p.id)) continue;
    existingFindingIds.add(p.id);
    findingLines.push(JSON.stringify({
      id: p.id,
      surface: p.surface,
      class: p.kind,
      severity: p.severity,
      chain_fuel: true,
      summary: p.summary,
      evidence_files: p.evidence_files || [],
    }));
  }
  if (findingLines.length > 0) {
    fs.writeFileSync(findingsFile, findingLines.join('\n') + '\n', 'utf8');
  }

  // 4. Compact Markdown mirrors: state/hypotheses.md and state/dead-ends.md
  const hLines = [
    `# Hypotheses — ${graph.slug} (wave ${graph.wave})`,
    '',
    '| ID | Surface / Class | Status | Request / Discriminator | Evidence |',
    '|---|---|---|---|---|',
  ];
  for (const h of graph.hypotheses) {
    const req = (h.proving_request || h.expected_discriminator || '').replace(/\|/g, '\\|').slice(0, 120);
    const ev = (h.evidence_files || []).join(', ') || (h.barrier || '—');
    hLines.push(`| ${h.id} | ${h.surface} (${h.class}) | ${h.status} | ${req} | ${String(ev).replace(/\|/g, '\\|').slice(0, 80)} |`);
  }
  if (graph.chains.length) {
    hLines.push('', '## Chaining Proposals', '');
    for (const c of graph.chains) {
      hLines.push(`- **${c.id}** [${c.status}] (${c.inputs.join(' + ')}) → ${c.target_impact}: ${c.proving_plan}`);
    }
  }
  fs.writeFileSync(path.join(stateDir, 'hypotheses.md'), hLines.join('\n') + '\n', 'utf8');

  const closedH = graph.hypotheses.filter((x) => x.status === 'refuted' || x.status === 'blocked');
  const dLines = [
    `# Dead Ends — ${graph.slug}`,
    '',
    '> Synced from state/hypothesis-graph.json. Do NOT repeat closed vectors without new info.',
    '',
  ];
  for (const h of closedH) {
    dLines.push(`- **${h.id} (${h.class} @ ${h.surface}) [${h.status}]:** ${h.barrier || h.stop_condition || 'closed'}`);
  }
  if (!closedH.length) dLines.push('- (none yet)');
  fs.writeFileSync(path.join(stateDir, 'dead-ends.md'), dLines.join('\n') + '\n', 'utf8');

  return {
    anglesValid: validAngles.length,
    deadEndsCount: deadLines.length,
    findingsCount: findingLines.length,
  };
}

export function summarizeGraph(graph) {
  const byStatus = {};
  const byClass = {};
  const closedClasses = new Set();
  for (const h of graph.hypotheses) {
    if (!h) continue;
    const cls = h.class || 'unknown';
    byStatus[h.status] = (byStatus[h.status] || 0) + 1;
    byClass[cls] = (byClass[cls] || 0) + 1;
    if (h.status === 'refuted' && h.class) closedClasses.add(String(h.class).toLowerCase());
  }
  return {
    slug: graph.slug,
    wave: graph.wave,
    surfacesCount: graph.surfaces.length,
    hypothesesCount: graph.hypotheses.length,
    distinctClasses: Object.keys(byClass),
    closedClasses: [...closedClasses],
    byStatus,
    primitivesCount: graph.primitives.length,
    chainsCount: graph.chains.length,
    rotationsCount: graph.rotations.length,
    openHypotheses: graph.hypotheses.filter((h) => h.status === 'open' || h.status === 'testing').map((h) => ({
      id: h.id, class: h.class, surface: h.surface, status: h.status, proving_request: h.proving_request,
    })),
    primitives: graph.primitives.map((p) => ({ id: p.id, kind: p.kind, surface: p.surface, severity: p.severity })),
    chains: graph.chains.map((c) => ({ id: c.id, status: c.status, suggested_class: c.suggested_class, target_impact: c.target_impact })),
  };
}

function parseCli(argv) {
  const cmd = argv[0];
  const opts = { json: false, root: process.cwd() };
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--target') opts.target = argv[++i];
    else if (a === '--root') opts.root = path.resolve(argv[++i] || process.cwd());
    else if (a === '--json') opts.json = true;
    else if (a === '--json-input' || a === '--data') opts.data = argv[++i];
    else if (a === '--file') opts.file = argv[++i];
    else if (a.startsWith('--')) {
      const k = a.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('--')) { opts[k] = next; i++; }
      else opts[k] = true;
    }
  }
  return { cmd, opts };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { cmd, opts } = parseCli(process.argv.slice(2));
  if (!cmd || opts.help || cmd === '--help') {
    console.log('Usage: hypothesis-graph.mjs <init|add-surface|add-hypothesis|update-status|add-primitive|propose-chains|sync|summary> --target <slug> [...]');
    process.exit(0);
  }
  if (!opts.target) {
    console.error('--target <slug> is required');
    process.exit(4);
  }

  const { engagementDir, graphFile, graph } = loadGraph(opts.target, opts.root);

  try {
    let out;
    if (cmd === 'init') {
      saveGraph(graphFile, graph);
      const syncRes = syncToLegacyState(engagementDir, graph);
      out = { ok: true, graphFile, ...syncRes };
    } else if (cmd === 'add-surface') {
      const entry = addSurface(graph, { name: opts.name, kind: opts.kind, ops: opts.ops, auth: opts.auth });
      saveGraph(graphFile, graph);
      out = { ok: true, surface: entry };
    } else if (cmd === 'add-hypothesis') {
      const rawJson = opts.file ? fs.readFileSync(path.resolve(opts.root, opts.file), 'utf8') : (opts.data || (typeof opts.json === 'string' ? opts.json : null));
      if (!rawJson) throw new Error('pass --file <json> or --data \'{"surface":...}\'');
      const payload = JSON.parse(rawJson);
      const items = Array.isArray(payload) ? payload : [payload];
      const added = items.map((item) => addHypothesis(graph, item));
      saveGraph(graphFile, graph);
      const syncRes = syncToLegacyState(engagementDir, graph);
      out = { ok: true, added, ...syncRes };
    } else if (cmd === 'update-status') {
      const updated = updateHypothesisStatus(graph, {
        id: opts.id,
        status: opts.status,
        barrier: opts.barrier ?? null,
        evidence_files: splitCsv(opts.evidence),
        summary: opts.summary ?? null,
      });
      saveGraph(graphFile, graph);
      const syncRes = syncToLegacyState(engagementDir, graph);
      out = { ok: true, updated, ...syncRes };
    } else if (cmd === 'add-primitive') {
      const prim = addPrimitive(graph, {
        id: opts.id,
        kind: opts.kind,
        surface: opts.surface,
        severity: opts.severity,
        summary: opts.summary,
        evidence_files: splitCsv(opts.evidence),
        source_hypothesis_id: opts['from-hypothesis'] || opts.hypothesis || null,
      });
      const chains = proposeChains(graph);
      saveGraph(graphFile, graph);
      const syncRes = syncToLegacyState(engagementDir, graph);
      out = { ok: true, primitive: prim, proposedChains: chains, ...syncRes };
    } else if (cmd === 'propose-chains') {
      const chains = proposeChains(graph);
      saveGraph(graphFile, graph);
      const syncRes = syncToLegacyState(engagementDir, graph);
      out = { ok: true, newlyProposed: chains.length, totalChains: graph.chains.length, chains: graph.chains, ...syncRes };
    } else if (cmd === 'sync') {
      saveGraph(graphFile, graph);
      const syncRes = syncToLegacyState(engagementDir, graph);
      out = { ok: true, graphFile, ...syncRes };
    } else if (cmd === 'summary') {
      out = summarizeGraph(graph);
    } else {
      throw new Error(`unknown command "${cmd}"`);
    }

    if (opts.json === true) {
      console.log(JSON.stringify(out, null, 2));
    } else {
      console.log(JSON.stringify(out, null, 2));
    }
  } catch (err) {
    console.error(`hypothesis-graph error: ${err.message}`);
    process.exit(1);
  }
}
