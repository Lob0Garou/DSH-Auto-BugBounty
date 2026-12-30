#!/usr/bin/env node
/**
 * bugbounty-ops/motor/hunt-closure-gate.mjs — Dual-Encoding Mechanical Closure Sensor.
 *
 * Enforces real persistence, anti-theater pivots, non-refused Pass-2 adversarial review,
 * and documented-method + open-hypothesis exhaustion before allowing a hunt to close.
 *
 * Exit 0 ONLY when:
 *   - Path A (Victory): >= 1 confirmed P1/P2/P3 finding (or approved submission-desk package)
 *                       AND cross-campaign memory lesson recorded, OR
 *   - Path B (Exhaustion): ALL 7 mechanical floors pass (including method_and_hypothesis_exhaustion
 *                          and anti-theater reinvention_pivots).
 *
 * Usage:
 *   node bugbounty-ops/motor/hunt-closure-gate.mjs --target <slug> [--min-classes 4] [--min-pivots 2] [--min-angles 3] [--min-methods 6] [--root <dir>] [--json]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveEngagementDir } from '../lib/engagement-paths.mjs';
import { inspectAngles, inspectMethodsConsulted } from '../esteira/lib/preflight.mjs';
import { loadGraph } from './hypothesis-graph.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const HARNESS_ROOT = path.resolve(HERE, '..', '..');
const TERMINAL_METHOD_STATUSES = new Set(['tested_negative', 'confirmed', 'chain_fuel', 'not_applicable']);

function readJsonSafe(file, fallback = null) {
  try {
    if (!fs.existsSync(file)) return fallback;
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function readTextSafe(file) {
  try { return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : ''; } catch { return ''; }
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

function isRefusalText(text) {
  return /\b(?:sorry,\s*i\s+cannot|i\s+cannot\s+fulfill|cannot\s+assist\s+with|unable\s+to\s+fulfill|i\s+must\s+decline|as\s+an\s+ai\s+language\s+model)\b/i.test(String(text || ''));
}

function listNonEmptyFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  const stack = [dir];
  while (stack.length) {
    const cur = stack.pop();
    for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
      const full = path.join(cur, entry.name);
      if (entry.isDirectory()) stack.push(full);
      else if (entry.isFile()) {
        try {
          if (fs.statSync(full).size > 0) out.push(full);
        } catch { /* ignore */ }
      }
    }
  }
  return out;
}

function countExecutedAbOps(abData) {
  if (!abData) return 0;
  if (Array.isArray(abData)) return abData.filter((x) => x && (x.tested || x.status || x.result || x.ops)).length;
  if (Array.isArray(abData.operations)) return abData.operations.filter((x) => x?.status && x.status !== 'pending').length;
  if (Array.isArray(abData.results)) return abData.results.length;
  if (Array.isArray(abData.fixtures)) return abData.fixtures.filter((f) => f?.ops_tested || f?.tested).length;
  return Object.keys(abData).length > 0 ? 1 : 0;
}

function hasSubmissionPackageReady(engagementDir) {
  const deskDir = path.join(engagementDir, 'submission-desk');
  if (!fs.existsSync(deskDir)) return false;
  for (const entry of fs.readdirSync(deskDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const c = readJsonSafe(path.join(deskDir, entry.name, 'case.json'), null);
    const st = c?.readiness?.state || c?.state;
    if (st === 'approved-package' || st === 'ready-for-click') return true;
  }
  return false;
}

function countSubstantiveRotations(rotations, ledgerEntries) {
  const methodTestedTimes = ledgerEntries
    .filter((e) => e.action === 'method-tested' && e.timestamp)
    .map((e) => Date.parse(e.timestamp))
    .filter(Number.isFinite);

  let substantive = 0;
  let lastValidTs = null;

  for (const r of rotations) {
    const hasOutput =
      (Array.isArray(r?.suggested_methods) && r.suggested_methods.length > 0) ||
      (Array.isArray(r?.new_chains_proposed) && r.new_chains_proposed.length > 0) ||
      (Array.isArray(r?.chains_evaluated) && r.chains_evaluated.length > 0);
    if (!hasOutput) continue;

    const ts = r?.timestamp ? Date.parse(r.timestamp) : NaN;
    if (lastValidTs !== null && Number.isFinite(ts)) {
      const gapMs = Math.abs(ts - lastValidTs);
      const testedBetween = methodTestedTimes.some((mt) => mt > lastValidTs && mt < ts);
      if (gapMs < 15000 && !testedBetween) {
        // Rapid consecutive back-to-back pivot with zero testing in between is theater
        continue;
      }
    }
    substantive += 1;
    if (Number.isFinite(ts)) lastValidTs = ts;
  }
  return substantive;
}

export function evaluateClosureGate({
  slug,
  minClasses = 4,
  minPivots = 2,
  minAngles = 3,
  minMethods = 6,
  root = HARNESS_ROOT,
} = {}) {
  if (!slug) throw new Error('--target <slug> is required');
  const engagementDir = resolveEngagementDir(slug, { root });
  const stateDir = path.join(engagementDir, 'state');
  const artifactsDir = path.join(engagementDir, 'artifacts');
  const evidenceDir = path.join(artifactsDir, 'evidence');

  const { graph } = loadGraph(slug, root);
  const ledger = readJsonSafe(path.join(stateDir, 'tool-ledger.json'), { entries: [] });
  const ledgerEntries = Array.isArray(ledger?.entries) ? ledger.entries : [];
  const methodsInfo = inspectMethodsConsulted(stateDir);
  const priorArtExists = fs.existsSync(path.join(stateDir, 'prior-art-index.json'));
  const anglesCheck = inspectAngles(stateDir, { minAngles });
  const deadJsonl = readJsonlSafe(path.join(stateDir, 'dead-ends.jsonl'));
  const findingsJsonl = readJsonlSafe(path.join(stateDir, 'findings.jsonl'));
  const scope = readJsonSafe(path.join(engagementDir, 'scope.json'), readJsonSafe(path.join(stateDir, 'scope.json'), null));
  const creds = readJsonSafe(path.join(stateDir, 'credentials.local.json'), null);
  const abMatrix = readJsonSafe(path.join(stateDir, 'ab-matrix.json'), null);
  const checklist = readJsonSafe(path.join(stateDir, 'method-checklist.json'), null);

  // Cross-campaign memory files
  const memFiles = [...new Set([
    path.resolve(root, 'bugbounty-ops', 'motor', 'memory', 'lessons.jsonl'),
    path.resolve(root, 'bugbounty-ops', 'esteira', 'lessons.jsonl'),
    path.resolve(HARNESS_ROOT, 'bugbounty-ops', 'motor', 'memory', 'lessons.jsonl'),
    path.resolve(HARNESS_ROOT, 'bugbounty-ops', 'esteira', 'lessons.jsonl'),
  ])];
  let memoryRecorded = false;
  for (const mf of memFiles) {
    for (const row of readJsonlSafe(mf)) {
      const targetMatch = String(row?.target || row?.slug || '').toLowerCase() === slug.toLowerCase();
      const rawMatch = JSON.stringify(row).toLowerCase().includes(slug.toLowerCase());
      if (targetMatch || rawMatch) {
        memoryRecorded = true;
        break;
      }
    }
    if (memoryRecorded) break;
  }

  // Distinct tested classes
  const testedClasses = new Set();
  for (const h of graph.hypotheses) {
    if (h?.class && h.status !== 'open' && h.status !== 'blocked') {
      testedClasses.add(String(h.class).toLowerCase());
    }
  }
  for (const a of (anglesCheck.angles || [])) {
    if (a?.class && (!a.status || (a.status !== 'open' && a.status !== 'blocked'))) {
      testedClasses.add(String(a.class).toLowerCase());
    }
  }
  for (const d of deadJsonl) {
    if (d?.class) testedClasses.add(String(d.class).toLowerCase());
    else if (d?.verdict && /^[a-z-]+$/.test(String(d.verdict))) testedClasses.add(String(d.verdict).toLowerCase());
  }

  // Evidence files
  const evidenceFiles = listNonEmptyFiles(evidenceDir);
  const artifactFallback = evidenceFiles.length > 0 ? evidenceFiles : listNonEmptyFiles(artifactsDir);

  // Multi-account check
  const credAccounts = Array.isArray(creds?.accounts)
    ? creds.accounts.length
    : (creds && typeof creds === 'object' ? Object.keys(creds).filter((k) => /account|user|store|vendor|a$|b$/i.test(k)).length : 0);
  const requiresAb = Boolean(scope?.multiple_identities === true || credAccounts >= 2);
  const abOpsCount = countExecutedAbOps(abMatrix);

  // Chaining check
  const hasLowPrimitives = graph.primitives.length > 0 ||
    graph.hypotheses.some((h) => h.status === 'chain_fuel') ||
    findingsJsonl.some((f) => f?.chain_fuel === true || ['P4', 'P5'].includes(String(f?.severity || '').toUpperCase()));
  const chainAttempted = graph.chains.some((c) => c?.status && c.status !== 'proposed') ||
    (graph.chains.length > 0 && graph.rotations.some((r) => Array.isArray(r?.chains_evaluated) && r.chains_evaluated.length > 0));

  // Pass-2 Adversarial Review check (strict: non-refusal + non-empty yield)
  const advReviewFile = path.join(stateDir, 'adversarial-review.md');
  const advReviewText = readTextSafe(advReviewFile);
  const advNotRefusal = advReviewText.length >= 120 && !isRefusalText(advReviewText);
  const advLedgerPass = ledgerEntries.some((e) => e.action === 'adversarial-review' && Number(e.addedHypotheses || 0) >= 1);
  const dshContextFile = path.join(artifactsDir, 'dsh-context.md');
  const hasDshCtx = fs.existsSync(dshContextFile) && fs.statSync(dshContextFile).size > 20;
  const hasAdvReview = advNotRefusal && (advLedgerPass || advReviewText.length >= 200 || hasDshCtx);

  // Anti-theater substantive rotations check
  const substantiveRotations = countSubstantiveRotations(graph.rotations, ledgerEntries);

  // 7th floor: Documented method checklist & open untested hypotheses exhaustion
  const checklistItems = Array.isArray(checklist?.items) ? checklist.items : [];
  const testedMethodsCount = checklistItems.filter((i) => TERMINAL_METHOD_STATUSES.has(i?.status)).length;
  const requiredMethods = checklistItems.length > 0
    ? Math.min(minMethods, Math.max(1, Math.ceil(checklistItems.length * 0.6)))
    : minMethods;
  const openUntestedHypotheses = graph.hypotheses.filter((h) => h.status === 'open');
  const checklistOk = Boolean(checklist) && checklistItems.length > 0 && testedMethodsCount >= requiredMethods;
  const openHypOk = openUntestedHypotheses.length === 0;

  // Victory check (confirmed P1/P2/P3)
  const confirmedInGraph = graph.hypotheses.filter((h) => h.status === 'confirmed' && !['P4', 'P5'].includes(String(h.severity || '').toUpperCase()));
  const confirmedInFindings = findingsJsonl.filter((f) =>
    (f?.verdict === 'proven' || f?.status === 'confirmed') &&
    f?.chain_fuel !== true &&
    !['P4', 'P5'].includes(String(f?.severity || '').toUpperCase())
  );
  const hasVictoryFinding = confirmedInGraph.length > 0 || confirmedInFindings.length > 0 || hasSubmissionPackageReady(engagementDir);

  const floors = {
    arsenal_bootstrap: {
      ok: ledgerEntries.some((e) => e.action === 'bootstrap') && methodsInfo.exists && methodsInfo.count > 0 && priorArtExists,
      detail: `bootstrap=${ledgerEntries.some((e) => e.action === 'bootstrap')}, methods=${methodsInfo.count}, priorArt=${priorArtExists}`,
    },
    breadth_evidence: {
      ok: testedClasses.size >= minClasses && artifactFallback.length >= 3,
      detail: `testedClasses=${testedClasses.size}/${minClasses} [${[...testedClasses].join(',')}], evidenceFiles=${artifactFallback.length}/3`,
    },
    angles_and_surface: {
      ok: anglesCheck.ok && (!requiresAb || abOpsCount >= 1),
      detail: `anglesValid=${anglesCheck.valid}/${minAngles}${requiresAb ? `, abMatrixOps=${abOpsCount}` : ''}`,
    },
    chain_synthesis: {
      ok: !hasLowPrimitives || (graph.chains.length >= 1 && chainAttempted),
      detail: hasLowPrimitives
        ? `lowPrimitivesPresent=true, chains=${graph.chains.length}, attempted=${chainAttempted}`
        : 'no unchained P4/P5 primitives',
    },
    reinvention_pivots: {
      ok: substantiveRotations >= minPivots && hasAdvReview,
      detail: `substantiveRotations=${substantiveRotations}/${minPivots} (raw=${graph.rotations.length}), adversarialReview=${hasAdvReview}${isRefusalText(advReviewText) ? ' (REFUSED)' : ''}`,
    },
    method_and_hypothesis_exhaustion: {
      ok: checklistOk && openHypOk,
      detail: `checklistTested=${testedMethodsCount}/${requiredMethods} (total=${checklistItems.length}), openUntestedHypotheses=${openUntestedHypotheses.length}${openUntestedHypotheses.length ? ` [${openUntestedHypotheses.map((h) => h.id).join(',')}]` : ''}`,
    },
    memory_recorded: {
      ok: memoryRecorded,
      detail: memoryRecorded ? 'lesson recorded for target' : 'missing motor/memory/lessons.jsonl entry for target',
    },
  };

  const nextMandatoryCommands = [];
  if (!floors.arsenal_bootstrap.ok) {
    nextMandatoryCommands.push(`node bugbounty-ops/motor/hunt-arsenal.mjs bootstrap --target ${slug}`);
  }
  if (!floors.method_and_hypothesis_exhaustion.ok) {
    if (!checklistOk) {
      nextMandatoryCommands.push(`node bugbounty-ops/motor/hunt-arsenal.mjs next-methods --target ${slug}`);
      nextMandatoryCommands.push(`node bugbounty-ops/motor/hunt-arsenal.mjs mark-method --target ${slug} --id <method_or_skill_id> --status tested_negative --evidence <artifacts/evidence/file>`);
    }
    if (!openHypOk) {
      nextMandatoryCommands.push(`# Execute open hypotheses [${openUntestedHypotheses.map((h) => h.id).join(', ')}] and update via: node bugbounty-ops/motor/hypothesis-graph.mjs update-status --target ${slug} --id <H-id> --status refuted|confirmed|chain_fuel|blocked --barrier "<detail>"`);
    }
  }
  if (!floors.chain_synthesis.ok) {
    nextMandatoryCommands.push(`node bugbounty-ops/motor/hypothesis-graph.mjs propose-chains --target ${slug}`);
  }
  if (!floors.reinvention_pivots.ok) {
    if (!hasAdvReview) {
      nextMandatoryCommands.push(`node bugbounty-ops/motor/hunt-wave-runner.mjs adversarial-review --target ${slug}`);
    }
    if (substantiveRotations < minPivots) {
      nextMandatoryCommands.push(`node bugbounty-ops/motor/hunt-arsenal.mjs pivot --target ${slug} --barrier "<observed_barrier>"`);
    }
  }
  if (!floors.angles_and_surface.ok) {
    nextMandatoryCommands.push(`node bugbounty-ops/motor/hypothesis-graph.mjs sync --target ${slug}`);
  }
  if (!floors.breadth_evidence.ok) {
    nextMandatoryCommands.push(`node bugbounty-ops/motor/hunt-wave-runner.mjs next --target ${slug}`);
  }
  if (!floors.memory_recorded.ok) {
    nextMandatoryCommands.push(`node bugbounty-ops/motor/memory.mjs record --campaign camp-1 --target ${slug} --platform yeswehack --features api,auth --chain authz --barrier "<barrier>" --door "<door_or_none>" --outcome ${hasVictoryFinding ? 'paid' : 'refuted'}`);
  }

  let verdict = 'BLOCK_CLOSE';
  let closePath = null;
  if (hasVictoryFinding && floors.memory_recorded.ok) {
    verdict = 'ALLOW_CLOSE';
    closePath = 'victory';
  } else if (Object.values(floors).every((f) => f.ok)) {
    verdict = 'ALLOW_CLOSE';
    closePath = 'exhaustion';
  }

  const failingFloors = Object.entries(floors).filter(([, v]) => !v.ok).map(([k, v]) => ({ floor: k, detail: v.detail }));

  return {
    verdict,
    exitCode: verdict === 'ALLOW_CLOSE' ? 0 : 1,
    path: closePath,
    slug,
    engagementDir,
    hasVictoryFinding,
    floors,
    failingFloors,
    nextMandatoryCommands,
  };
}

function parseCli(argv) {
  const opts = { minClasses: 4, minPivots: 2, minAngles: 3, minMethods: 6, json: false, root: HARNESS_ROOT };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--target') opts.slug = argv[++i];
    else if (a === '--min-classes') opts.minClasses = Number(argv[++i] || 4);
    else if (a === '--min-pivots') opts.minPivots = Number(argv[++i] || 2);
    else if (a === '--min-angles') opts.minAngles = Number(argv[++i] || 3);
    else if (a === '--min-methods') opts.minMethods = Number(argv[++i] || 6);
    else if (a === '--root') opts.root = path.resolve(argv[++i] || HARNESS_ROOT);
    else if (a === '--json') opts.json = true;
    else if (a === '--help' || a === '-h') opts.help = true;
  }
  return opts;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const opts = parseCli(process.argv.slice(2));
  if (opts.help || !opts.slug) {
    console.log('Usage: hunt-closure-gate.mjs --target <slug> [--min-classes 4] [--min-pivots 2] [--min-angles 3] [--min-methods 6] [--root <dir>] [--json]');
    process.exit(opts.help ? 0 : 4);
  }
  const res = evaluateClosureGate(opts);
  if (opts.json) {
    console.log(JSON.stringify(res, null, 2));
  } else {
    console.log(`[${res.verdict}] target=${res.slug}` + (res.path ? ` path=${res.path}` : ''));
    for (const [k, v] of Object.entries(res.floors)) {
      console.log(`  ${v.ok ? 'PASS' : 'FAIL'} ${k}: ${v.detail}`);
    }
    if (res.nextMandatoryCommands.length) {
      console.log('Next mandatory commands:');
      for (const cmd of res.nextMandatoryCommands) console.log(`  ${cmd}`);
    }
  }
  process.exit(res.exitCode);
}
