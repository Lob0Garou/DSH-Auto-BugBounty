#!/usr/bin/env node
/**
 * bugbounty-ops/motor/methods/query.mjs — Query curated bug bounty methods by features, classes, and barrier.
 *
 * Usage (from deepseek-harness root):
 *   node bugbounty-ops/motor/methods/query.mjs [--features f1,f2] [--classes c1,c2] [--barrier "<observed>"] [--target <slug>] [--limit 15] [--json]
 *
 * Loads every *.jsonl catalog under bugbounty-ops/motor/methods/ (e.g. core-p1p2.jsonl, x.jsonl).
 * When --target <slug> is provided, persists state/methods_consulted.json in the resolved engagement directory
 * so check-angles.mjs --require-methods and preflight.mjs pass deterministically.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveEngagementPath } from '../../lib/engagement-paths.mjs';
import { loadCbhDisclosedMethods } from './cbh-disclosed-loader.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..');

function splitList(val) {
  if (!val) return [];
  return String(val)
    .split(/[,;\s]+/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

const TOKEN_STOPWORDS = new Set(['the', 'and', 'for', 'not', 'are', 'but', 'with', 'from', 'lost', 'can', 'via']);

function tokenize(text) {
  const chunks = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9:/_-]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const out = new Set();
  for (const ch of chunks) {
    if (ch.length >= 2 && !TOKEN_STOPWORDS.has(ch)) out.add(ch);
    for (const sub of ch.split(/[-_/.:]+/)) {
      if (sub.length >= 2 && !TOKEN_STOPWORDS.has(sub)) out.add(sub);
    }
  }
  return [...out];
}

export function loadMethods(methodsDir = HERE, { includeCbh = true, root = ROOT } = {}) {
  const rows = [];
  if (fs.existsSync(methodsDir)) {
    const files = fs.readdirSync(methodsDir).filter((f) => f.endsWith('.jsonl')).sort();
    for (const f of files) {
      const full = path.join(methodsDir, f);
      const lines = fs.readFileSync(full, 'utf8').split(/\r?\n/);
      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          rows.push({ ...JSON.parse(line), _file: f });
        } catch {
          // skip malformed line
        }
      }
    }
  }
  if (includeCbh && methodsDir === HERE) {
    rows.push(...loadCbhDisclosedMethods({ root }));
  }
  return rows;
}

export function queryMethods({
  features = [],
  classes = [],
  barrier = '',
  limit = 15,
  methodsDir = HERE,
  includeCbh = true,
  root = ROOT,
} = {}) {
  const all = loadMethods(methodsDir, { includeCbh, root });
  const featSet = new Set(Array.isArray(features) ? features.map((x) => x.toLowerCase()) : splitList(features));
  const clsSet = new Set(Array.isArray(classes) ? classes.map((x) => x.toLowerCase()) : splitList(classes));
  const barrierTokens = tokenize(barrier);

  const scored = all.map((m) => {
    let score = 0;
    const mClasses = (m.classes || []).map((x) => String(x).toLowerCase());
    const mFeatures = (m.features || []).map((x) => String(x).toLowerCase());
    const mBarriers = (m.barrier_tags || []).map((x) => String(x).toLowerCase());
    const haystack = `${m.title || ''} ${m.gate_bypassed || ''} ${m.discriminator || ''} ${m.quote || ''} ${mBarriers.join(' ')}`.toLowerCase();

    for (const c of clsSet) {
      if (mClasses.includes(c)) score += 6;
      else if (haystack.includes(c)) score += 2;
    }
    for (const f of featSet) {
      if (mFeatures.includes(f)) score += 4;
      else if (haystack.includes(f)) score += 1.5;
    }
    for (const b of barrierTokens) {
      if (mBarriers.includes(b)) score += 5;
      else if (haystack.includes(b)) score += 2;
    }
    // Slight baseline so unfiltered queries still return high-signal P1/P2 methods in order
    if (featSet.size === 0 && clsSet.size === 0 && barrierTokens.length === 0) score = 1;
    // Small recency boost (+0.5) for fresh curated methods published within 45 days
    if (score > 0 && m.published_at) {
      const pubMs = Date.parse(m.published_at);
      if (Number.isFinite(pubMs) && (Date.now() - pubMs) <= 45 * 86400000) {
        score += 0.5;
      }
    }
    return { ...m, _score: Number(score.toFixed(2)) };
  });

  const filtered = scored
    .filter((m) => m._score > 0)
    .sort((a, b) => (b._score - a._score) || String(a.id).localeCompare(String(b.id)))
    .slice(0, Math.max(1, limit));

  return {
    totalCatalog: all.length,
    returned: filtered.length,
    methods: filtered.map(({ _file, ...rest }) => rest),
  };
}

function parseArgs(argv) {
  const opts = { features: [], classes: [], barrier: '', target: null, limit: 15, json: false, includeCbh: true, root: ROOT };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--features') opts.features.push(...splitList(argv[++i]));
    else if (a === '--classes') opts.classes.push(...splitList(argv[++i]));
    else if (a === '--barrier') opts.barrier = String(argv[++i] || '');
    else if (a === '--target') opts.target = argv[++i] || null;
    else if (a === '--limit') opts.limit = Number(argv[++i] || 15);
    else if (a === '--root') opts.root = path.resolve(argv[++i] || ROOT);
    else if (a === '--no-cbh') opts.includeCbh = false;
    else if (a === '--json') opts.json = true;
    else if (a === '--help' || a === '-h') opts.help = true;
  }
  return opts;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log('Usage: node bugbounty-ops/motor/methods/query.mjs [--features f1,f2] [--classes c1,c2] [--barrier "<text>"] [--target <slug>] [--limit 15] [--json]');
    process.exit(0);
  }

  const res = queryMethods({
    features: opts.features,
    classes: opts.classes,
    barrier: opts.barrier,
    limit: opts.limit,
    includeCbh: opts.includeCbh,
    root: opts.root,
  });

  let savedTo = null;
  if (opts.target) {
    const estDir = path.join(opts.root, 'bugbounty-ops', 'esteira');
    const outPath = resolveEngagementPath(opts.target, 'state/methods_consulted.json', { root: opts.root, estDir });
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    const record = {
      slug: opts.target,
      consultedAt: new Date().toISOString(),
      query: { features: opts.features, classes: opts.classes, barrier: opts.barrier || null },
      catalogSize: res.totalCatalog,
      count: res.methods.length,
      methods: res.methods.map((m) => ({
        id: m.id,
        title: m.title,
        classes: m.classes,
        features: m.features,
        gate_bypassed: m.gate_bypassed,
        discriminator: m.discriminator,
        escalation_to: m.escalation_to || null,
        ref: m.ref,
        score: m._score,
      })),
    };
    fs.writeFileSync(outPath, JSON.stringify(record, null, 2) + '\n', 'utf8');
    savedTo = outPath;
  }

  if (opts.json) {
    console.log(JSON.stringify({ ...res, savedTo }, null, 2));
  } else {
    console.log(`methods catalog: ${res.totalCatalog} · matched: ${res.returned}` + (savedTo ? ` · saved: ${savedTo}` : ''));
    for (const m of res.methods) {
      console.log(`- [${m.id}] (score=${m._score}) ${m.title}`);
      console.log(`  classes=${(m.classes || []).join(',')} | features=${(m.features || []).join(',')}`);
      console.log(`  gate: ${m.gate_bypassed}`);
      console.log(`  discriminator: ${m.discriminator}`);
    }
  }
}
