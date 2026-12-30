#!/usr/bin/env node
/**
 * bugbounty-ops/motor/hunt-arsenal.mjs — Unified Knowledge, Library, Memory & Discovery Aggregator.
 *
 * Orchestrates all local hunting libraries, corpora, fresh-45d research, memory lessons,
 * prior-art index, regression-diff, doors analysis, CBH 85-skill routing, and the persistent
 * documented-method execution checklist (`state/method-checklist.json`).
 *
 * Subcommands:
 *   bootstrap    --target <slug> [--classes c1,c2] [--features f1,f2] [--stack pkg@ver,...] [--refresh-45d] [--offline] [--root <dir>] [--json]
 *   pivot        --target <slug> --barrier "<observed>" [--classes c1,c2] [--features f1,f2] [--offline] [--root <dir>] [--json]
 *   next-methods --target <slug> [--limit 5] [--root <dir>] [--json]
 *   mark-method  --target <slug> --id <id> --status <tested_negative|confirmed|chain_fuel|not_applicable> [--evidence <f>] [--reason "<txt>"] [--root <dir>] [--json]
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolveEngagementDir, resolveEngagementPath } from '../lib/engagement-paths.mjs';
import { queryMethods } from './methods/query.mjs';
import { loadGraph, saveGraph, proposeChains, syncToLegacyState, summarizeGraph } from './hypothesis-graph.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const HARNESS_ROOT = path.resolve(HERE, '..', '..');
const TERMINAL_METHOD_STATUSES = new Set(['tested_negative', 'confirmed', 'chain_fuel', 'not_applicable']);

function nowIso() {
  return new Date().toISOString();
}

function splitList(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((v) => String(v).trim().toLowerCase()).filter(Boolean);
  return String(val).split(/[,;\s]+/).map((s) => s.trim().toLowerCase()).filter(Boolean);
}

function readJsonSafe(file, fallback = null) {
  try {
    if (!fs.existsSync(file)) return fallback;
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function readJsonlSafe(file) {
  if (!fs.existsSync(file)) return [];
  const rows = [];
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (!line.trim()) continue;
    try { rows.push(JSON.parse(line)); } catch { /* ignore */ }
  }
  return rows;
}

export function appendToolLedger(engagementDir, entry) {
  const ledgerPath = path.join(engagementDir, 'state', 'tool-ledger.json');
  fs.mkdirSync(path.dirname(ledgerPath), { recursive: true });
  const current = readJsonSafe(ledgerPath, { entries: [] });
  const entries = Array.isArray(current?.entries) ? current.entries : [];
  entries.push({ ...entry, timestamp: nowIso() });
  fs.writeFileSync(ledgerPath, JSON.stringify({ entries }, null, 2) + '\n', 'utf8');
  return ledgerPath;
}

export function inferTargetProfile(engagementDir, graph) {
  const classes = new Set();
  const features = new Set();
  const textParts = [];

  for (const h of (graph?.hypotheses || [])) {
    if (h?.class) classes.add(String(h.class).toLowerCase());
    if (h?.surface) textParts.push(h.surface);
    if (h?.summary) textParts.push(h.summary);
  }
  for (const s of (graph?.surfaces || [])) {
    if (s?.name) textParts.push(s.name);
    if (s?.kind) features.add(String(s.kind).toLowerCase());
  }
  for (const sf of [path.join(engagementDir, 'scope.json'), path.join(engagementDir, 'state', 'scope.json')]) {
    const sc = readJsonSafe(sf, null);
    if (!sc) continue;
    if (sc.policyText) textParts.push(String(sc.policyText).slice(0, 2000));
    for (const a of (sc.assets || [])) {
      textParts.push(String(a?.asset || a?.identifier || a?.description || ''));
      if (a?.type) features.add(String(a.type).toLowerCase());
    }
    break;
  }
  const transport = readJsonSafe(path.join(engagementDir, 'state', 'transport.json'), null);
  if (transport) textParts.push(JSON.stringify(transport).slice(0, 800));
  const docsCrawl = path.join(engagementDir, 'artifacts', 'docs-crawl');
  if (fs.existsSync(docsCrawl)) {
    try { textParts.push(fs.readdirSync(docsCrawl).slice(0, 40).join(' ')); } catch { /* ignore */ }
  }

  const blob = textParts.join(' ').toLowerCase();
  const patterns = [
    [/graphql|introspection/, 'graphql', 'graphql'],
    [/oauth|oidc|sso|saml/, 'oauth', 'oauth-github'],
    [/webhook|callback|url|fetch/, 'ssrf', 'webhooks'],
    [/idor|tenant|customer|card|account|payout|invoice|wallet|ledger/, 'idor', 'fintech'],
    [/hmac|api[-_ ]key|signature|jwt|token|widget/, 'auth-bypass', 'api-gateway'],
    [/cors|access-control-allow/, 'cors', 'spa'],
    [/upload|avatar|export|csv|pdf/, 'file-upload', 'export'],
    [/billing|coupon|checkout|payment|quote|transfer/, 'business-logic', 'payments'],
    [/apk|mobile|android|ios/, null, 'mobile-api'],
  ];
  for (const [re, cls, feat] of patterns) {
    if (!re.test(blob)) continue;
    if (cls) classes.add(cls);
    if (feat) features.add(feat);
  }
  if (classes.size === 0) {
    classes.add('idor');
    classes.add('auth-bypass');
    classes.add('business-logic');
  }
  if (features.size === 0) {
    features.add('api-gateway');
  }
  return { classes: [...classes], features: [...features] };
}

export function selectCbhSkills({ classes = [], features = [], barrier = '', excludeNames = [], limit = 6, harnessRoot = HARNESS_ROOT, cbhRoot: customCbhRoot = null } = {}) {
  const cbhRoot = customCbhRoot ? path.resolve(customCbhRoot) : path.join(harnessRoot, 'vendor', 'Claude-BugHunter');
  const idxPath = path.join(cbhRoot, 'cbh', 'data', 'skill_index.json');
  const idx = readJsonSafe(idxPath, null);
  if (!idx || !idx.skills) return [];

  const exclude = new Set(excludeNames.map((s) => String(s).toLowerCase()));
  const rawTokens = [
    ...splitList(classes),
    ...splitList(features),
    ...String(barrier || '').toLowerCase().replace(/[^a-z0-9_-]+/g, ' ').split(/[-_\s]+/),
  ];
  const tokens = [...new Set(rawTokens.filter((t) => t && t.length >= 3))];

  const scored = [];
  for (const [name, desc] of Object.entries(idx.skills)) {
    if (exclude.has(name.toLowerCase())) continue;
    const nLower = name.toLowerCase();
    const dLower = String(desc || '').toLowerCase();
    let score = 0;
    for (const tok of tokens) {
      if (nLower.includes(tok)) score += 6;
      if (dLower.includes(tok)) score += 2;
    }
    if (barrier && nLower === 'exploit-completion') score += 4;
    if (score > 0) {
      const skillFile = path.join(cbhRoot, 'skills', name, 'SKILL.md');
      scored.push({
        name,
        score,
        skillPath: fs.existsSync(skillFile) ? skillFile : null,
        summary: String(desc || '').slice(0, 180),
      });
    }
  }

  return scored
    .sort((a, b) => (b.score - a.score) || a.name.localeCompare(b.name))
    .slice(0, limit);
}

export function queryCrossCampaignMemory({ features = [], classes = [], harnessRoot = HARNESS_ROOT, root = HARNESS_ROOT } = {}) {
  const tokens = new Set([...splitList(features), ...splitList(classes)]);
  const files = [
    path.join(root, 'bugbounty-ops', 'motor', 'memory', 'winners.jsonl'),
    path.join(root, 'bugbounty-ops', 'motor', 'memory', 'lessons.jsonl'),
    path.join(root, 'bugbounty-ops', 'esteira', 'lessons.jsonl'),
    path.join(harnessRoot, 'bugbounty-ops', 'motor', 'memory', 'winners.jsonl'),
    path.join(harnessRoot, 'bugbounty-ops', 'motor', 'memory', 'lessons.jsonl'),
    path.join(harnessRoot, 'bugbounty-ops', 'esteira', 'lessons.jsonl'),
  ];
  const seen = new Set();
  const hits = [];

  for (const f of files) {
    const resolved = path.resolve(f);
    if (seen.has(resolved) || !fs.existsSync(resolved)) continue;
    seen.add(resolved);
    for (const row of readJsonlSafe(resolved)) {
      const text = JSON.stringify(row).toLowerCase();
      let score = 0;
      for (const tok of tokens) {
        if (text.includes(tok)) score += 2;
      }
      if (tokens.size === 0 || score > 0) {
        hits.push({
          source: path.basename(resolved),
          target: row.target || row.source_target || row.slug || '?',
          outcome: row.outcome || (resolved.includes('winners') ? 'winner' : 'lesson'),
          barrier: row.barrier || '',
          door: row.door || row.payload_pattern || '',
          score: score + (resolved.includes('winners') ? 3 : 0),
        });
      }
    }
  }

  return hits.sort((a, b) => b.score - a.score).slice(0, 6);
}

function runNodeTool(scriptAbsPath, args, cwd) {
  if (!fs.existsSync(scriptAbsPath)) return { ok: false, skipped: true, reason: 'script_missing' };
  const res = spawnSync(process.execPath, [scriptAbsPath, ...args], {
    cwd,
    encoding: 'utf8',
    timeout: 25000,
    windowsHide: true,
  });
  return {
    ok: res.status === 0,
    status: res.status,
    stdout: String(res.stdout || '').trim().slice(0, 1200),
    stderr: String(res.stderr || '').trim().slice(0, 600),
  };
}

function buildSearchQueries({ slug, stack = [], classes = [], barrier = '', closedClasses = [] }) {
  const activeClasses = classes.filter((c) => !closedClasses.includes(c));
  const cls = activeClasses[0] || classes[0] || 'auth-bypass';
  const stackStr = stack.slice(0, 2).join(' ');
  const queries = [];
  if (barrier) {
    queries.push({ tool: 'mcp-hackerone', call: `search_disclosed_reports(query="${cls} ${barrier}")` });
    queries.push({ tool: 'web_search / firecrawl', query: `"${cls}" "${barrier}" ${stackStr} bug bounty writeup`.trim() });
  } else {
    queries.push({ tool: 'mcp-hackerone', call: `get_program_scope(handle="${slug}")` });
    queries.push({ tool: 'mcp-hackerone', call: `search_disclosed_reports(query="${cls} ${stackStr}")` });
  }
  queries.push({ tool: 'web_search / github', query: `${stackStr || slug} ${cls} advisory bypass CVE`.trim() });
  return queries;
}

function mergeMethodChecklist(engagementDir, slug, { methods = [], skills = [] }) {
  const file = path.join(engagementDir, 'state', 'method-checklist.json');
  const existing = readJsonSafe(file, { slug, updatedAt: nowIso(), items: [] });
  const byId = new Map();
  for (const item of (existing.items || [])) {
    if (item?.id) byId.set(item.id, item);
  }

  for (const m of methods) {
    if (!m?.id || byId.has(m.id)) continue;
    byId.set(m.id, {
      id: m.id,
      kind: 'method',
      title: m.title,
      classes: (m.classes || []).map((c) => String(c).toLowerCase()),
      gate_bypassed: m.gate_bypassed || '',
      discriminator: m.discriminator || '',
      ref: m.ref || '',
      status: 'pending',
      evidence: null,
      reason: null,
      addedAt: nowIso(),
      updatedAt: nowIso(),
    });
  }

  for (const s of skills) {
    const id = `cbh-skill:${s.name}`;
    if (byId.has(id)) continue;
    byId.set(id, {
      id,
      kind: 'cbh-skill',
      title: `Playbook ${s.name}`,
      name: s.name,
      skillPath: s.skillPath || null,
      classes: [s.name.replace(/^hunt-/, '').toLowerCase()],
      discriminator: s.summary || '',
      status: 'pending',
      evidence: null,
      reason: null,
      addedAt: nowIso(),
      updatedAt: nowIso(),
    });
  }

  const data = {
    slug,
    updatedAt: nowIso(),
    items: [...byId.values()],
  };
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n', 'utf8');
  return { file, items: data.items };
}

function mergeMethodsConsulted(methodsConsultedPath, slug, queryObj, totalCatalog, newMethods, note = null) {
  const existing = readJsonSafe(methodsConsultedPath, null);
  const byId = new Map();
  for (const m of (existing?.methods || [])) {
    if (m?.id) byId.set(m.id, m);
  }
  for (const m of newMethods) {
    if (!m?.id) continue;
    byId.set(m.id, {
      id: m.id,
      title: m.title,
      classes: m.classes,
      features: m.features,
      gate_bypassed: m.gate_bypassed,
      discriminator: m.discriminator,
      ref: m.ref,
      score: m._score ?? m.score ?? 1,
    });
  }
  const merged = [...byId.values()];
  const history = Array.isArray(existing?.rotationsHistory) ? existing.rotationsHistory : [];
  if (note) history.push({ at: nowIso(), query: queryObj, addedOrMatched: newMethods.map((m) => m.id), note });

  fs.mkdirSync(path.dirname(methodsConsultedPath), { recursive: true });
  fs.writeFileSync(methodsConsultedPath, JSON.stringify({
    slug,
    consultedAt: nowIso(),
    query: queryObj,
    catalogSize: totalCatalog,
    count: merged.length,
    methods: merged,
    rotationsHistory: history,
  }, null, 2) + '\n', 'utf8');
  return merged.length;
}

export function runBootstrap({
  slug,
  classes = [],
  features = [],
  stack = [],
  refresh45d = false,
  offline = false,
  root = HARNESS_ROOT,
} = {}) {
  if (!slug) throw new Error('--target <slug> is required');
  const engagementDir = resolveEngagementDir(slug, { root });
  const estDir = path.join(root, 'bugbounty-ops', 'esteira');
  const stateDir = path.join(engagementDir, 'state');
  fs.mkdirSync(stateDir, { recursive: true });
  fs.mkdirSync(path.join(engagementDir, 'artifacts', 'evidence'), { recursive: true });

  const { graphFile, graph, existed } = loadGraph(slug, root);
  if (!existed || graph.hypotheses.length > 0 || graph.surfaces.length > 0) {
    saveGraph(graphFile, graph);
    syncToLegacyState(engagementDir, graph);
  }

  // Auto-infer profile when classes/features are omitted
  const inferred = inferTargetProfile(engagementDir, graph);
  const effClasses = splitList(classes).length ? splitList(classes) : inferred.classes;
  const effFeatures = splitList(features).length ? splitList(features) : inferred.features;

  const freshJsonl = path.join(HARNESS_ROOT, 'bugbounty-ops', 'motor', 'methods', 'fresh-45d.jsonl');
  let fresh45Status = { ok: true, action: 'cached', path: freshJsonl };
  const stale = !fs.existsSync(freshJsonl) || (Date.now() - fs.statSync(freshJsonl).mtimeMs) > 48 * 3600 * 1000;
  if (!offline && (refresh45d || stale)) {
    const harvestRes = runNodeTool(path.join(HARNESS_ROOT, 'bugbounty-ops', 'tools', 'harvest-fresh-45d.mjs'), ['--json'], HARNESS_ROOT);
    fresh45Status = { ok: harvestRes.ok, action: 'harvested', status: harvestRes.status };
  }

  const methodsDir = path.join(HARNESS_ROOT, 'bugbounty-ops', 'motor', 'methods');
  const methodsRes = queryMethods({
    classes: effClasses,
    features: effFeatures,
    barrier: '',
    limit: 15,
    methodsDir,
    includeCbh: true,
    root: HARNESS_ROOT,
  });
  const methodsConsultedPath = resolveEngagementPath(slug, 'state/methods_consulted.json', { root, estDir });
  mergeMethodsConsulted(
    methodsConsultedPath,
    slug,
    { features: effFeatures, classes: effClasses, barrier: null },
    methodsRes.totalCatalog,
    methodsRes.methods,
    'bootstrap'
  );

  const memoryHits = queryCrossCampaignMemory({ features: effFeatures, classes: effClasses, root });
  const cbhSkills = selectCbhSkills({ classes: effClasses, features: effFeatures, limit: 6 });

  const checklist = mergeMethodChecklist(engagementDir, slug, {
    methods: methodsRes.methods,
    skills: cbhSkills,
  });

  const priorArtArgs = ['index', '--target', slug, '--root', root, '--json'];
  if (stack.length) priorArtArgs.push('--stack', stack.join(','));
  if (!offline && stack.length) priorArtArgs.push('--online');
  const priorArtRes = runNodeTool(path.join(HARNESS_ROOT, 'bugbounty-ops', 'motor', 'prior-art-gate.mjs'), priorArtArgs, root);
  const regRes = runNodeTool(path.join(HARNESS_ROOT, 'bugbounty-ops', 'motor', 'regression-diff.mjs'), ['--target', slug, '--root', root, '--json'], root);
  const intelRes = runNodeTool(path.join(HARNESS_ROOT, 'bugbounty-ops', 'motor', 'intel.mjs'), ['collect', slug], HARNESS_ROOT);

  const scopePy = path.join(HARNESS_ROOT, 'vendor', 'Claude-BugHunter', 'engine', 'scope.py');
  const searchSuggestions = buildSearchQueries({ slug, stack, classes: effClasses });

  const briefLines = [
    `# Arsenal Brief — ${slug}`,
    '',
    `- **Generated:** ${nowIso()}`,
    `- **Inferred/Selected Classes:** ${effClasses.join(', ')}`,
    `- **Methods Catalog:** ${methodsRes.totalCatalog} patterns searched (${checklist.items.length} tracked in \`state/method-checklist.json\`)`,
    `- **Prior-Art Gate Index:** ${priorArtRes.ok ? 'indexed (`state/prior-art-index.json`)' : `status=${priorArtRes.status}`}`,
    `- **Regression Diff:** ${regRes.ok ? 'updated (`REGRESSION.md`)' : `status=${regRes.status}`}`,
    `- **CBH Scope Validator:** ${fs.existsSync(scopePy) ? `available (${scopePy})` : 'not installed'}`,
    '',
    '## Top Methods to Seed Hypotheses',
    ...methodsRes.methods.slice(0, 6).map((m) => `- **[${m.id}]** ${m.title} — *gate:* ${m.gate_bypassed} | *discriminator:* ${m.discriminator}`),
    '',
    '## On-Demand CBH Specialist Playbooks (read only if surface matches)',
    ...(cbhSkills.length
      ? cbhSkills.map((s) => `- **${s.name}** (score=${s.score}): \`${s.skillPath || 'unavailable'}\` — ${s.summary}`)
      : ['- (none matched supplied classes/features)']),
    '',
    '## Cross-Campaign Memory Matches',
    ...(memoryHits.length
      ? memoryHits.map((h) => `- [${h.outcome}] ${h.target}: barrier="${h.barrier}" -> door="${h.door}"`)
      : ['- (no prior matching campaign lessons recorded yet)']),
    '',
    '## Next Action: Exhaust Documented Methods',
    `- Pull pending methods: \`node bugbounty-ops/motor/hunt-arsenal.mjs next-methods --target ${slug}\``,
    `- Mark tested: \`node bugbounty-ops/motor/hunt-arsenal.mjs mark-method --target ${slug} --id <id> --status tested_negative --evidence <file>\``,
    '',
    '## Suggested Live Discovery Queries (`mcp-hackerone` / `firecrawl-local` / web)',
    ...searchSuggestions.map((q) => `- [${q.tool}] ${q.call || q.query}`),
    '',
  ];
  const briefPath = path.join(stateDir, 'arsenal-brief.md');
  fs.writeFileSync(briefPath, briefLines.join('\n'), 'utf8');

  const receipt = {
    action: 'bootstrap',
    classes: effClasses,
    features: effFeatures,
    stack,
    methodsCatalog: methodsRes.totalCatalog,
    methodsReturned: methodsRes.methods.length,
    checklistTotal: checklist.items.length,
    cbhSkills: cbhSkills.map((s) => s.name),
    memoryHits: memoryHits.length,
    fresh45Status: fresh45Status.action,
    priorArtIndexed: priorArtRes.ok,
    regressionDiffOk: regRes.ok,
    intelCollected: intelRes.ok,
    briefPath,
  };
  appendToolLedger(engagementDir, receipt);
  return { ok: true, engagementDir, briefPath, ...receipt };
}

export function runPivot({
  slug,
  barrier = '',
  classes = [],
  features = [],
  offline = false,
  root = HARNESS_ROOT,
} = {}) {
  if (!slug) throw new Error('--target <slug> is required');
  if (!barrier) throw new Error('--barrier "<observed>" is required');

  const engagementDir = resolveEngagementDir(slug, { root });
  const estDir = path.join(root, 'bugbounty-ops', 'esteira');
  const stateDir = path.join(engagementDir, 'state');
  fs.mkdirSync(stateDir, { recursive: true });

  const { graphFile, graph } = loadGraph(slug, root);
  const summary = summarizeGraph(graph);

  // Identify already-closed classes so we force genuine lateral reinvention
  const closedClasses = new Set(summary.closedClasses);
  const deadJsonl = readJsonlSafe(path.join(stateDir, 'dead-ends.jsonl'));
  for (const d of deadJsonl) {
    if (d?.class && (!d.verdict || d.verdict === 'refuted')) closedClasses.add(String(d.class).toLowerCase());
  }

  const inferred = inferTargetProfile(engagementDir, graph);
  const effClasses = splitList(classes).length ? splitList(classes) : inferred.classes;
  const effFeatures = splitList(features).length ? splitList(features) : inferred.features;

  const newChains = proposeChains(graph);

  const methodsDir = path.join(HARNESS_ROOT, 'bugbounty-ops', 'motor', 'methods');
  const rawMethods = queryMethods({
    classes: effClasses.filter((c) => !closedClasses.has(c)),
    features: effFeatures,
    barrier,
    limit: 25,
    methodsDir,
    includeCbh: true,
    root: HARNESS_ROOT,
  });

  // Fallback to unexplored catalog/pending checklist if barrier returned sparse hits
  const candidateMap = new Map();
  for (const m of rawMethods.methods) candidateMap.set(m.id, m);
  if (candidateMap.size < 4) {
    const broader = queryMethods({
      classes: effClasses.filter((c) => !closedClasses.has(c)),
      features: effFeatures,
      barrier: '',
      limit: 25,
      methodsDir,
      includeCbh: true,
      root: HARNESS_ROOT,
    });
    for (const m of broader.methods) {
      if (!candidateMap.has(m.id)) candidateMap.set(m.id, { ...m, _score: (m._score || 1) * 0.8 });
    }
  }

  const rotatedMethods = [...candidateMap.values()]
    .map((m) => {
      const overlapsClosed = (m.classes || []).length > 0 && (m.classes || []).every((c) => closedClasses.has(String(c).toLowerCase()));
      return { ...m, _pivotScore: overlapsClosed ? (m._score || 1) * 0.35 : (m._score || 1) + 2 };
    })
    .sort((a, b) => b._pivotScore - a._pivotScore)
    .slice(0, 8);

  const doorsRes = runNodeTool(path.join(HARNESS_ROOT, 'bugbounty-ops', 'motor', 'doors.mjs'), ['--target', slug, '--report', '--root', root], root);

  const cbhSkills = selectCbhSkills({
    classes: [...effClasses, ...rotatedMethods.flatMap((m) => m.classes || [])].filter((c) => !closedClasses.has(c)),
    features: effFeatures,
    barrier,
    limit: 6,
  });

  // Persist discovered methods into method-checklist and methods_consulted
  mergeMethodChecklist(engagementDir, slug, { methods: rotatedMethods, skills: cbhSkills });
  const methodsConsultedPath = resolveEngagementPath(slug, 'state/methods_consulted.json', { root, estDir });
  mergeMethodsConsulted(
    methodsConsultedPath,
    slug,
    { features: effFeatures, classes: effClasses, barrier },
    rawMethods.totalCatalog,
    rotatedMethods,
    `pivot:${barrier}`
  );

  const searchQueries = buildSearchQueries({
    slug,
    classes: rotatedMethods.flatMap((m) => m.classes || []).length ? rotatedMethods.flatMap((m) => m.classes || []) : effClasses,
    barrier,
    closedClasses: [...closedClasses],
  });

  const nextWave = Number(graph.wave || 1) + 1;
  graph.wave = nextWave;
  graph.rotations.push({
    wave: nextWave,
    timestamp: nowIso(),
    trigger_barrier: barrier,
    closed_classes_avoided: [...closedClasses],
    tools_invoked: ['queryMethods', 'doors.mjs', 'proposeChains', 'cbh-skill-index', 'method-checklist'],
    new_chains_proposed: newChains.map((c) => c.id),
    suggested_methods: rotatedMethods.slice(0, 5).map((m) => m.id),
    suggested_skills: cbhSkills.map((s) => s.name),
  });
  saveGraph(graphFile, graph);
  syncToLegacyState(engagementDir, graph);

  const pivotLines = [
    `# Pivot Pack — ${slug} (Wave ${nextWave})`,
    '',
    `- **Barrier Observed:** ${barrier}`,
    `- **Closed Classes (DO NOT REPEAT):** ${[...closedClasses].join(', ') || '(none yet)'}`,
    `- **New Chains Proposed:** ${newChains.length} (total in graph: ${graph.chains.length})`,
    '',
    '## Fresh Pivot Methods (prioritizing unexplored classes)',
    ...rotatedMethods.slice(0, 6).map((m) => `- **[${m.id}]** (${(m.classes || []).join(',')}) ${m.title} → *discriminator:* ${m.discriminator}`),
    '',
    '## Chaining Candidates in Graph',
    ...(graph.chains.length
      ? graph.chains.map((c) => `- **${c.id}** [${c.status}] → ${c.target_impact}: ${c.proving_plan}`)
      : ['- (no P4/P5 primitives registered yet)']),
    '',
    '## CBH Playbooks for Next Angle',
    ...(cbhSkills.length ? cbhSkills.map((s) => `- **${s.name}**: \`${s.skillPath || 'n/a'}\``) : ['- (none matched)']),
    '',
    '## External Research Queries for New Methods/Vectors',
    ...searchQueries.map((q) => `- [${q.tool}] ${q.call || q.query}`),
    '',
    '## Next Mandatory Step',
    `1. Inspect pending methods: \`node "${HARNESS_ROOT}\\bugbounty-ops\\motor\\hunt-arsenal.mjs" next-methods --target ${slug}\``,
    `2. Execute each method against open surfaces, save evidence in \`artifacts/evidence/\`, and record via \`mark-method\`.`,
    `3. Run Pass-2 Adversarial Review: \`node "${HARNESS_ROOT}\\bugbounty-ops\\motor\\hunt-wave-runner.mjs" adversarial-review --target ${slug}${offline ? ' --offline' : ''}\``,
    '',
  ];
  const pivotPath = path.join(stateDir, 'pivot-pack.md');
  fs.writeFileSync(pivotPath, pivotLines.join('\n'), 'utf8');

  const receipt = {
    action: 'pivot',
    wave: nextWave,
    barrier,
    closedClasses: [...closedClasses],
    newChainsProposed: newChains.length,
    suggestedMethodsCount: rotatedMethods.slice(0, 5).length,
    cbhSkills: cbhSkills.map((s) => s.name),
    doorsOk: doorsRes.ok,
    pivotPath,
  };
  appendToolLedger(engagementDir, receipt);
  return { ok: true, engagementDir, pivotPath, rotatedMethods: rotatedMethods.slice(0, 6), cbhSkills, ...receipt };
}

export function getNextMethods({ slug, limit = 5, root = HARNESS_ROOT } = {}) {
  if (!slug) throw new Error('--target <slug> is required');
  const engagementDir = resolveEngagementDir(slug, { root });
  const { graph } = loadGraph(slug, root);
  const summary = summarizeGraph(graph);
  const closedClasses = new Set(summary.closedClasses);

  const checklistFile = path.join(engagementDir, 'state', 'method-checklist.json');
  const checklist = readJsonSafe(checklistFile, { slug, items: [] });
  const items = Array.isArray(checklist?.items) ? checklist.items : [];

  const pending = items
    .filter((i) => i.status === 'pending')
    .sort((a, b) => {
      const aClosed = (a.classes || []).every((c) => closedClasses.has(c)) ? 1 : 0;
      const bClosed = (b.classes || []).every((c) => closedClasses.has(c)) ? 1 : 0;
      if (aClosed !== bClosed) return aClosed - bClosed;
      return a.kind === 'cbh-skill' && b.kind !== 'cbh-skill' ? -1 : 0;
    })
    .slice(0, limit);

  const testedCount = items.filter((i) => TERMINAL_METHOD_STATUSES.has(i.status)).length;
  return {
    ok: true,
    slug,
    checklistFile,
    totalItems: items.length,
    testedCount,
    pendingCount: items.filter((i) => i.status === 'pending').length,
    pending,
  };
}

export function markMethod({ slug, id, status, evidence = null, reason = null, root = HARNESS_ROOT } = {}) {
  if (!slug || !id || !status) throw new Error('--target, --id, and --status are required');
  if (!TERMINAL_METHOD_STATUSES.has(status)) {
    throw new Error(`Invalid status "${status}". Expected one of: ${[...TERMINAL_METHOD_STATUSES].join(', ')}`);
  }
  const ev = evidence ? String(evidence).trim() : '';
  const rsn = reason ? String(reason).trim() : '';
  if (status === 'not_applicable' && rsn.length < 10) {
    throw new Error('not_applicable requires --reason with at least 10 characters');
  }
  if (status !== 'not_applicable' && !ev && rsn.length < 10) {
    throw new Error(`${status} requires --evidence <file> or --reason (>= 10 chars)`);
  }

  const engagementDir = resolveEngagementDir(slug, { root });
  const checklistFile = path.join(engagementDir, 'state', 'method-checklist.json');
  const checklist = readJsonSafe(checklistFile, { slug, updatedAt: nowIso(), items: [] });
  const items = Array.isArray(checklist?.items) ? checklist.items : [];
  let item = items.find((i) => i.id === id);
  if (!item) {
    item = { id, kind: id.startsWith('cbh-skill:') ? 'cbh-skill' : 'method', title: id, classes: [], addedAt: nowIso() };
    items.push(item);
  }
  item.status = status;
  item.evidence = ev || item.evidence || null;
  item.reason = rsn || item.reason || null;
  item.testedAt = nowIso();
  item.updatedAt = nowIso();

  fs.mkdirSync(path.dirname(checklistFile), { recursive: true });
  fs.writeFileSync(checklistFile, JSON.stringify({ slug, updatedAt: nowIso(), items }, null, 2) + '\n', 'utf8');

  appendToolLedger(engagementDir, {
    action: 'method-tested',
    methodId: id,
    status,
    evidence: ev || null,
  });

  const testedCount = items.filter((i) => TERMINAL_METHOD_STATUSES.has(i.status)).length;
  return {
    ok: true,
    slug,
    item,
    testedCount,
    totalItems: items.length,
    pendingCount: items.filter((i) => i.status === 'pending').length,
  };
}

function parseCli(argv) {
  const cmd = argv[0];
  const opts = { json: false, offline: false, refresh45d: false, limit: 5, root: HARNESS_ROOT };
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--target') opts.target = argv[++i];
    else if (a === '--classes') opts.classes = splitList(argv[++i]);
    else if (a === '--features') opts.features = splitList(argv[++i]);
    else if (a === '--stack') opts.stack = splitList(argv[++i]);
    else if (a === '--barrier') opts.barrier = argv[++i] || '';
    else if (a === '--id') opts.id = argv[++i] || '';
    else if (a === '--status') opts.status = argv[++i] || '';
    else if (a === '--evidence') opts.evidence = argv[++i] || '';
    else if (a === '--reason') opts.reason = argv[++i] || '';
    else if (a === '--limit') opts.limit = Number(argv[++i] || 5);
    else if (a === '--root') opts.root = path.resolve(argv[++i] || HARNESS_ROOT);
    else if (a === '--refresh-45d') opts.refresh45d = true;
    else if (a === '--offline') opts.offline = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--help' || a === '-h') opts.help = true;
  }
  return { cmd, opts };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { cmd, opts } = parseCli(process.argv.slice(2));
  if (!cmd || opts.help) {
    console.log('Usage: hunt-arsenal.mjs <bootstrap|pivot|next-methods|mark-method> --target <slug> [...]');
    process.exit(0);
  }
  try {
    let res;
    if (cmd === 'bootstrap') {
      res = runBootstrap({
        slug: opts.target,
        classes: opts.classes,
        features: opts.features,
        stack: opts.stack,
        refresh45d: opts.refresh45d,
        offline: opts.offline,
        root: opts.root,
      });
    } else if (cmd === 'pivot') {
      res = runPivot({
        slug: opts.target,
        barrier: opts.barrier,
        classes: opts.classes,
        features: opts.features,
        offline: opts.offline,
        root: opts.root,
      });
    } else if (cmd === 'next-methods') {
      res = getNextMethods({ slug: opts.target, limit: opts.limit, root: opts.root });
    } else if (cmd === 'mark-method') {
      res = markMethod({
        slug: opts.target,
        id: opts.id,
        status: opts.status,
        evidence: opts.evidence,
        reason: opts.reason,
        root: opts.root,
      });
    } else {
      throw new Error(`unknown subcommand "${cmd}"`);
    }
    console.log(JSON.stringify(res, null, 2));
  } catch (err) {
    console.error(`hunt-arsenal error: ${err.message}`);
    process.exit(1);
  }
}
