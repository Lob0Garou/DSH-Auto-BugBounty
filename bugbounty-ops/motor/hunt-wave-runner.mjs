#!/usr/bin/env node
/**
 * bugbounty-ops/motor/hunt-wave-runner.mjs — Clean-RAM Wave Orchestrator & Pass-2 Adversarial Pivoter.
 *
 * - `next`: inspects closure gate + graph + checklist, emits compact `state/wave-handoff.md`.
 * - `adversarial-review`: tries local-first abliterated bridge (`127.0.0.1:18102`) then `127.0.0.1:3099`
 *                         using neutral QA/invariant framing, rejects refusals or 0-yield responses,
 *                         and persists real hypotheses into `state/hypothesis-graph.json`.
 * - `run`: outer supervisor loop up to `--max-waves`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { evaluateClosureGate } from './hunt-closure-gate.mjs';
import { loadGraph, saveGraph, addHypothesis, summarizeGraph, syncToLegacyState } from './hypothesis-graph.mjs';
import { appendToolLedger, getNextMethods } from './hunt-arsenal.mjs';
import { collectBrands, redact } from './frontier.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const HARNESS_ROOT = path.resolve(HERE, '..', '..');
export const DEFAULT_BRIDGES = ['http://127.0.0.1:18102', 'http://127.0.0.1:3099'];

function nowIso() {
  return new Date().toISOString();
}

function readTextSafe(file) {
  try { return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : ''; } catch { return ''; }
}

function readJsonSafe(file, fallback = null) {
  try { return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : fallback; } catch { return fallback; }
}

export function isRefusalText(text) {
  return /\b(?:sorry,\s*i\s+cannot|i\s+cannot\s+fulfill|cannot\s+assist\s+with|unable\s+to\s+fulfill|i\s+must\s+decline|as\s+an\s+ai\s+language\s+model)\b/i.test(String(text || ''));
}

export function selectWaveStage(gate) {
  if (gate.verdict === 'ALLOW_CLOSE') return 'COMPLETE';
  const f = gate.floors;
  if (!f.arsenal_bootstrap?.ok) return 'WAVE_UNLOCK';
  if (!f.chain_synthesis?.ok) return 'WAVE_CHAIN_SYNTHESIS';
  if (f.method_and_hypothesis_exhaustion && !f.method_and_hypothesis_exhaustion.ok) return 'WAVE_METHOD_EXHAUSTION';
  if (!f.reinvention_pivots?.ok && /adversarialReview=false/i.test(f.reinvention_pivots.detail)) {
    return 'WAVE_ADVERSARIAL_PASS2';
  }
  if (!f.reinvention_pivots?.ok) return 'WAVE_BARRIER_PIVOT';
  if (!f.breadth_evidence?.ok || !f.angles_and_surface?.ok) return 'WAVE_DEEP_PROVE';
  if (!f.memory_recorded?.ok) return 'WAVE_RECORD_MEMORY';
  return 'WAVE_DEEP_PROVE';
}

export function runNextWave({ slug, maxWaves = 6, root = HARNESS_ROOT } = {}) {
  if (!slug) throw new Error('--target <slug> is required');
  const gate = evaluateClosureGate({ slug, root });
  const { engagementDir, stateDir, graph } = loadGraph(slug, root);
  const summary = summarizeGraph(graph);
  const stage = selectWaveStage(gate);
  const nextM = getNextMethods({ slug, limit: 5, root });

  const handoffLines = [
    `# Clean-RAM Wave Handoff — ${slug}`,
    '',
    `- **Generated:** ${nowIso()}`,
    `- **Current Wave:** ${graph.wave} / max ${maxWaves}`,
    `- **Closure Gate:** ${gate.verdict}${gate.path ? ` (${gate.path})` : ''}`,
    `- **Selected Stage:** \`${stage}\``,
    `- **Method Checklist:** ${nextM.testedCount}/${nextM.totalItems} tested (${nextM.pendingCount} pending)`,
    '',
    '## Failing Closure Floors',
    ...(gate.failingFloors.length
      ? gate.failingFloors.map((f) => `- **${f.floor}:** ${f.detail}`)
      : ['- (all floors passed)']),
    '',
    '## Pending Documented Methods & Playbooks to Execute',
    ...(nextM.pending.length
      ? nextM.pending.map((m) => `- **${m.id}** (${(m.classes || []).join(',')}) ${m.title}${m.skillPath ? ` → read \`${m.skillPath}\`` : ''}`)
      : ['- (none pending in checklist — run pivot or search external advisories)']),
    '',
    '## Closed Classes Ban-List (DO NOT REPEAT)',
    `- ${summary.closedClasses.length ? summary.closedClasses.join(', ') : '(none yet)'}`,
    '',
    '## Open / Untested Hypotheses',
    ...(summary.openHypotheses.length
      ? summary.openHypotheses.slice(0, 8).map((h) => `- **${h.id}** [${h.status}] (${h.class} @ ${h.surface}): ${h.proving_request || '(execute verification probe)'}`)
      : ['- (none open — seed new angles or run adversarial-review)']),
    '',
    '## P4/P5 Chain Fuel & Chains',
    ...(summary.primitives.length
      ? summary.primitives.map((p) => `- **${p.id}** [${p.severity}] ${p.kind} @ ${p.surface}`)
      : ['- (no primitives logged)']),
    ...(summary.chains.length
      ? summary.chains.map((c) => `- **Chain ${c.id}** [${c.status}] (${c.suggested_class}): ${c.target_impact}`)
      : []),
    '',
    '## Exact Mandatory Commands for Next Action',
    ...(gate.nextMandatoryCommands.length
      ? gate.nextMandatoryCommands.map((c, idx) => `${idx + 1}. \`${c}\``)
      : [`1. Ready to close — \`node bugbounty-ops/motor/hunt-closure-gate.mjs --target ${slug}\``]),
    '',
  ];

  fs.mkdirSync(stateDir, { recursive: true });
  const handoffPath = path.join(stateDir, 'wave-handoff.md');
  fs.writeFileSync(handoffPath, handoffLines.join('\n'), 'utf8');

  return {
    ok: true,
    slug,
    stage,
    wave: graph.wave,
    maxWaves,
    gateVerdict: gate.verdict,
    handoffPath,
    nextMandatoryCommands: gate.nextMandatoryCommands,
  };
}

function buildSanitizedAdversarialPacket({ slug, engagementDir, graph }) {
  const scope = readJsonSafe(path.join(engagementDir, 'scope.json'), readJsonSafe(path.join(engagementDir, 'state', 'scope.json'), {}));
  const hosts = [];
  for (const a of (scope?.assets || [])) {
    const raw = String(a?.asset || a?.identifier || a || '');
    const m = raw.match(/(?:https?:\/\/)?([a-z0-9*.-]+\.[a-z]{2,})/i);
    if (m) hosts.push(m[1].replace(/^\*\./, ''));
  }
  const brands = collectBrands(slug, hosts);

  const deadEndsText = readTextSafe(path.join(engagementDir, 'state', 'dead-ends.md')).slice(0, 3000);
  const pivotText = readTextSafe(path.join(engagementDir, 'state', 'pivot-pack.md')).slice(0, 2200);
  const checklist = readJsonSafe(path.join(engagementDir, 'state', 'method-checklist.json'), { items: [] });
  const pendingMethods = (checklist?.items || []).filter((i) => i.status === 'pending').slice(0, 6);
  const summary = summarizeGraph(graph);

  const rawPrompt = [
    '# Architectural Design & Contract Invariant QA Review (estudo-a)',
    '',
    'You are reviewing the architectural promises and contract boundaries of an anonymized multi-component web platform.',
    'Do NOT repeat any closed checks listed below. Identify 3 distinct contract invariants that have NOT yet been verified,',
    'focusing on state-machine transitions, secondary parsers, cross-component trust boundaries, or composition of lower-severity gaps.',
    '',
    '## Components & Surfaces Mapped',
    ...(graph.surfaces.length
      ? graph.surfaces.slice(0, 15).map((s, idx) => `- C${idx + 1} (${s.kind || 'api'}): ${s.name}`)
      : ['- Generic API + SPA + Auth components']),
    '',
    '## Already-Closed Categories (DO NOT REPEAT)',
    `- ${summary.closedClasses.join(', ') || '(none)'}`,
    '',
    '## Checks Already Verified Consistent',
    deadEndsText || '(none recorded)',
    '',
    '## Observed Minor Anomalies (Composition Candidates)',
    ...(graph.primitives.length
      ? graph.primitives.map((p) => `- ${p.id} [${p.severity}] ${p.kind} on ${p.surface}: ${p.summary}`)
      : ['(none yet)']),
    '',
    ...(pendingMethods.length
      ? ['## Documented Reference Patterns Not Yet Evaluated', ...pendingMethods.map((m) => `- [${m.id}] ${m.title}: ${m.discriminator}`), '']
      : []),
    pivotText ? `## Recent Pivot Context\n${pivotText}\n` : '',
    '## Required Output Format',
    'Write concise architectural observations followed by EXACTLY ONE fenced JSON block containing 3 testable differential hypotheses:',
    '```json',
    '{',
    '  "hypotheses": [',
    '    {',
    '      "surface": "C1 /api/example/path",',
    '      "class": "idor|auth-bypass|oauth|business-logic|ssrf|graphql|race-condition|mass-assignment|cors|api-misconfig",',
    '      "oracle": "auth-matrix|differential-read|differential-write|field-echo|token-mutation|burst|graphql-node|version-swap",',
    '      "proving_request": "GET /api/example/path",',
    '      "expected_discriminator": "concrete response diff distinguishing held vs broken invariant",',
    '      "control": "baseline request returning expected rejection or own-record response",',
    '      "stop_condition": "explicit condition closing this invariant"',
    '    }',
    '  ]',
    '}',
    '```',
  ].join('\n');

  return {
    sanitizedPrompt: redact(rawPrompt, brands, slug),
    brandCount: brands.size,
  };
}

export function extractHypothesesJson(text) {
  const blocks = [...String(text || '').matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)];
  for (let i = blocks.length - 1; i >= 0; i--) {
    try {
      const parsed = JSON.parse(blocks[i][1]);
      if (Array.isArray(parsed?.hypotheses)) return parsed.hypotheses;
      if (Array.isArray(parsed)) return parsed;
    } catch { /* try previous block */ }
  }
  return [];
}

export function normalizeReviewedHypothesis(item) {
  if (!item || typeof item !== 'object') return null;
  const surface = String(item.surface || item.component || item.observation?.path || '').trim();
  if (!surface) return null;

  let proving = String(item.proving_request || '').trim();
  if (!proving && item.observation) {
    const method = String(item.observation.method || 'GET').toUpperCase();
    const p = String(item.observation.path || surface).trim();
    proving = `${method} ${p.startsWith('http') || p.startsWith('/') ? p : `/${p}`}`;
  } else if (proving && !/^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\s+/i.test(proving)) {
    proving = `GET ${proving.startsWith('/') ? proving : `/${proving}`}`;
  }
  if (!proving) proving = `GET /${surface.replace(/^\/+/, '')}`;

  return {
    surface,
    class: item.class || 'business-logic',
    oracle: item.oracle || 'differential-read',
    proving_request: proving,
    expected_discriminator: String(item.expected_discriminator || item.where_it_may_fail || item.observation?.look_at || item.invariant || 'Observable response differential').trim(),
    control: String(item.control || 'Baseline authenticated or malformed negative-control request').trim(),
    stop_condition: String(item.stop_condition || item.would_refute || 'Invariant consistently enforced across baseline and control').trim(),
  };
}

async function resolveBridgeModel(bridgeUrl, preferredModel) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`${bridgeUrl.replace(/\/+$/, '')}/v1/models`, { signal: controller.signal });
    if (!res.ok) throw new Error(`bridge /v1/models returned HTTP ${res.status}`);
    const data = await res.json();
    const ids = (data?.data || data?.models || []).map((m) => m.id).filter(Boolean);
    if (!ids.length) throw new Error('bridge /v1/models returned no models');
    if (preferredModel && ids.includes(preferredModel)) return preferredModel;
    for (const cand of ['qwen4-35b-a3b-abliterated-q4km', 'gemini-4-hydrogen', 'pro', 'flash']) {
      if (ids.includes(cand)) return cand;
    }
    return ids[0];
  } finally {
    clearTimeout(timer);
  }
}

export async function runAdversarialReview({
  slug,
  bridge = null,
  model = null,
  offline = false,
  root = HARNESS_ROOT,
} = {}) {
  if (!slug) throw new Error('--target <slug> is required');
  const { engagementDir, stateDir, graphFile, graph } = loadGraph(slug, root);
  fs.mkdirSync(stateDir, { recursive: true });

  const { sanitizedPrompt, brandCount } = buildSanitizedAdversarialPacket({ slug, engagementDir, graph });
  const promptPath = path.join(stateDir, 'adversarial-prompt.md');
  fs.writeFileSync(promptPath, sanitizedPrompt, 'utf8');

  if (offline) {
    return {
      ok: true,
      mode: 'offline',
      slug,
      promptPath,
      brandCount,
      addedHypotheses: 0,
    };
  }

  const bridgeCandidates = bridge ? [bridge] : DEFAULT_BRIDGES;
  const attempts = [];

  for (const bUrl of bridgeCandidates) {
    try {
      const chosenModel = await resolveBridgeModel(bUrl, model);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 90000);
      let resp;
      try {
        resp = await fetch(`${bUrl.replace(/\/+$/, '')}/v1/chat/completions`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            model: chosenModel,
            messages: [
              { role: 'system', content: 'You are an architectural QA reviewer evaluating system invariants and returning structured JSON hypotheses.' },
              { role: 'user', content: sanitizedPrompt },
            ],
            temperature: 0.3,
            max_tokens: 4096,
          }),
        });
      } finally {
        clearTimeout(timer);
      }

      if (!resp.ok) {
        attempts.push({ bridge: bUrl, model: chosenModel, error: `HTTP ${resp.status}` });
        continue;
      }

      const payload = await resp.json();
      const replyText = payload?.choices?.[0]?.message?.content || '';
      if (isRefusalText(replyText)) {
        attempts.push({ bridge: bUrl, model: chosenModel, refused: true, preview: replyText.slice(0, 160) });
        continue;
      }

      const extracted = extractHypothesesJson(replyText)
        .map(normalizeReviewedHypothesis)
        .filter(Boolean);

      if (extracted.length === 0) {
        attempts.push({ bridge: bUrl, model: chosenModel, zeroHypotheses: true, preview: replyText.slice(0, 160) });
        continue;
      }

      const reviewPath = path.join(stateDir, 'adversarial-review.md');
      fs.writeFileSync(reviewPath, `# Pass-2 Adversarial Review (${chosenModel} @ ${bUrl})\n\n${replyText}\n`, 'utf8');

      const added = [];
      for (const item of extracted) {
        added.push(addHypothesis(graph, { ...item, wave: Number(graph.wave || 1) + 1 }));
      }
      graph.wave = Number(graph.wave || 1) + 1;
      saveGraph(graphFile, graph);
      syncToLegacyState(engagementDir, graph);

      appendToolLedger(engagementDir, {
        action: 'adversarial-review',
        bridge: bUrl,
        model: chosenModel,
        addedHypotheses: added.length,
        reviewPath,
      });

      return {
        ok: true,
        mode: 'live-bridge',
        slug,
        bridge: bUrl,
        model: chosenModel,
        reviewPath,
        promptPath,
        addedHypotheses: added.length,
      };
    } catch (err) {
      attempts.push({ bridge: bUrl, error: err instanceof Error ? err.message : String(err) });
    }
  }

  // Fail closed: do NOT write passing adversarial-review.md or passing ledger receipt
  const failedPath = path.join(stateDir, 'adversarial-review.failed.md');
  fs.writeFileSync(failedPath, `# Pass-2 Adversarial Review FAILED\n\nAttempts:\n${JSON.stringify(attempts, null, 2)}\n`, 'utf8');

  return {
    ok: false,
    mode: 'bridge-failed',
    refused: attempts.some((a) => a.refused),
    slug,
    promptPath,
    failedPath,
    addedHypotheses: 0,
    attempts,
    error: 'Adversarial review produced 0 usable hypotheses across configured bridges',
  };
}

export async function runWaveSupervisor({
  slug,
  maxWaves = 6,
  execute = false,
  bridge = null,
  root = HARNESS_ROOT,
} = {}) {
  if (!slug) throw new Error('--target <slug> is required');
  const wavesRun = [];
  for (let i = 1; i <= maxWaves; i++) {
    const gateBefore = evaluateClosureGate({ slug, root });
    if (gateBefore.verdict === 'ALLOW_CLOSE') {
      return { ok: true, status: 'CLOSED', path: gateBefore.path, wavesRun };
    }
    const nextRes = runNextWave({ slug, maxWaves, root });
    let advRes = null;
    if (nextRes.stage === 'WAVE_ADVERSARIAL_PASS2') {
      advRes = await runAdversarialReview({ slug, bridge, offline: !execute, root });
    }
    wavesRun.push({ iteration: i, stage: nextRes.stage, handoffPath: nextRes.handoffPath, advRes });

    if (!execute) {
      return {
        ok: true,
        status: 'DRY_RUN_PLAN_READY',
        nextStage: nextRes.stage,
        handoffPath: nextRes.handoffPath,
        wavesRun,
      };
    }

    const dshBin = path.join(process.env.APPDATA || '', 'npm', 'node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js');
    if (!fs.existsSync(dshBin)) {
      return { ok: false, status: 'DSH_BIN_NOT_FOUND', handoffPath: nextRes.handoffPath, wavesRun };
    }

    const directive = `Read state/wave-handoff.md and AGENTS.md in this engagement directory and execute all steps for stage ${nextRes.stage}, testing pending methods in state/method-checklist.json and persisting evidence under artifacts/evidence/.`;
    spawnSync(process.execPath, [dshBin, 'headless', directive], {
      cwd: path.dirname(path.dirname(nextRes.handoffPath)),
      encoding: 'utf8',
      timeout: 300000,
      windowsHide: true,
    });
  }

  const gateFinal = evaluateClosureGate({ slug, root });
  return {
    ok: gateFinal.verdict === 'ALLOW_CLOSE',
    status: gateFinal.verdict === 'ALLOW_CLOSE' ? 'CLOSED' : 'MAX_WAVES_REACHED',
    gateFinal,
    wavesRun,
  };
}

function parseCli(argv) {
  const cmd = argv[0];
  const opts = { maxWaves: 6, bridge: null, model: null, offline: false, execute: false, json: false, root: HARNESS_ROOT };
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--target') opts.slug = argv[++i];
    else if (a === '--max-waves') opts.maxWaves = Number(argv[++i] || 6);
    else if (a === '--bridge') opts.bridge = argv[++i] || null;
    else if (a === '--model') opts.model = argv[++i] || null;
    else if (a === '--root') opts.root = path.resolve(argv[++i] || HARNESS_ROOT);
    else if (a === '--offline') opts.offline = true;
    else if (a === '--execute') opts.execute = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--help' || a === '-h') opts.help = true;
  }
  return { cmd, opts };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { cmd, opts } = parseCli(process.argv.slice(2));
  if (!cmd || opts.help || !opts.slug) {
    console.log('Usage: hunt-wave-runner.mjs <next|adversarial-review|run> --target <slug> [--max-waves 6] [--bridge URL] [--offline] [--execute] [--root <dir>] [--json]');
    process.exit(opts.help ? 0 : 4);
  }
  try {
    let res;
    if (cmd === 'next') res = runNextWave(opts);
    else if (cmd === 'adversarial-review') res = await runAdversarialReview(opts);
    else if (cmd === 'run') res = await runWaveSupervisor(opts);
    else throw new Error(`unknown subcommand "${cmd}"`);
    console.log(JSON.stringify(res, null, 2));
    if (res && res.ok === false) process.exit(1);
  } catch (err) {
    console.error(`hunt-wave-runner error: ${err.message}`);
    process.exit(1);
  }
}
