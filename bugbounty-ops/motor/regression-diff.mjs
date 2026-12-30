#!/usr/bin/env node
/**
 * bugbounty-ops/motor/regression-diff.mjs — Deterministic snapshot diff engine for continuous bug hunting.
 *
 * Usage (from deepseek-harness root):
 *   node bugbounty-ops/motor/regression-diff.mjs --target <slug> [--no-save] [--root <dir>] [--json]
 *
 * Pure-function diff over local engagement snapshots (no HTTP, no LLM judgment):
 *   - Status-code flips (especially 403/401 -> 200)
 *   - New routes/endpoints (from HAR, OpenAPI, GraphQL, routes.js)
 *   - New or changed docs/changelog files (from artifacts/docs-crawl/)
 *   - New in-scope hosts/assets
 *   - Transport/WAF edge drift (state/transport.json)
 *
 * Writes <engagementDir>/REGRESSION.md and stores snapshots in <engagementDir>/state/snapshots/.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolveEngagementDir } from '../lib/engagement-paths.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');

const sha1Short = (buf) => crypto.createHash('sha1').update(buf).digest('hex').slice(0, 12);

function readJsonSafe(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function collectHarEndpoints(harFile, endpointsMap) {
  const har = readJsonSafe(harFile);
  const entries = har?.log?.entries;
  if (!Array.isArray(entries)) return;
  for (const e of entries) {
    const method = String(e?.request?.method || 'GET').toUpperCase();
    const rawUrl = String(e?.request?.url || '');
    const status = Number(e?.response?.status || 0);
    if (!rawUrl) continue;
    try {
      const u = new URL(rawUrl);
      const key = `${method} ${u.origin}${u.pathname}`;
      if (!endpointsMap[key] || (status && status < endpointsMap[key])) {
        endpointsMap[key] = status || endpointsMap[key] || 0;
      }
    } catch {
      // ignore invalid URL
    }
  }
}

function collectOpenApiEndpoints(file, endpointsMap) {
  const spec = readJsonSafe(file);
  if (!spec?.paths || typeof spec.paths !== 'object') return;
  for (const [route, ops] of Object.entries(spec.paths)) {
    if (!ops || typeof ops !== 'object') continue;
    for (const method of Object.keys(ops)) {
      if (!/^(get|post|put|patch|delete|head|options)$/i.test(method)) continue;
      const key = `${method.toUpperCase()} ${route}`;
      if (!(key in endpointsMap)) endpointsMap[key] = 0;
    }
  }
}

function collectDocsCrawl(docsDir) {
  const out = {};
  if (!fs.existsSync(docsDir)) return out;
  const stack = [docsDir];
  while (stack.length) {
    const cur = stack.pop();
    for (const ent of fs.readdirSync(cur, { withFileTypes: true })) {
      const full = path.join(cur, ent.name);
      if (ent.isDirectory()) stack.push(full);
      else if (/\.(md|txt|json)$/i.test(ent.name)) {
        const rel = path.relative(docsDir, full).split(path.sep).join('/');
        out[rel] = sha1Short(fs.readFileSync(full));
      }
    }
  }
  return out;
}

function extractScopeHosts(scopeObj) {
  const hosts = new Set();
  const scan = (val) => {
    if (!val) return;
    if (typeof val === 'string') {
      const matches = val.match(/(?:\*\.)?[a-z0-9][a-z0-9.-]+\.[a-z]{2,}/gi);
      if (matches) for (const m of matches) hosts.add(m.toLowerCase());
    } else if (Array.isArray(val)) {
      for (const item of val) scan(item);
    } else if (typeof val === 'object') {
      for (const k of ['inScope', 'in_scope', 'assets', 'targets', 'hosts', 'domains', 'target', 'identifier', 'host', 'url']) {
        if (k in val) scan(val[k]);
      }
    }
  };
  scan(scopeObj);
  return [...hosts].sort();
}

export function buildSnapshot(engagementDir) {
  const artifactsDir = path.join(engagementDir, 'artifacts');
  const stateDir = path.join(engagementDir, 'state');

  const scope = readJsonSafe(path.join(engagementDir, 'scope.json'));
  const transport = readJsonSafe(path.join(stateDir, 'transport.json'));

  const endpoints = {};
  if (fs.existsSync(artifactsDir)) {
    for (const f of fs.readdirSync(artifactsDir)) {
      const full = path.join(artifactsDir, f);
      if (/\.har$/i.test(f)) collectHarEndpoints(full, endpoints);
      else if (/openapi|swagger/i.test(f) && /\.json$/i.test(f)) collectOpenApiEndpoints(full, endpoints);
    }
  }

  const docs = collectDocsCrawl(path.join(artifactsDir, 'docs-crawl'));
  const hosts = extractScopeHosts(scope);

  return {
    capturedAt: new Date().toISOString(),
    hosts,
    transport: transport
      ? {
          preferred_client: transport.preferred_client || null,
          global_401_gate: Boolean(transport.global_401_gate),
          spa_catch_all_200: Boolean(transport.spa_catch_all_200),
        }
      : null,
    endpoints,
    docs,
  };
}

export function diffSnapshots(prev, curr) {
  const prevHosts = new Set(prev?.hosts || []);
  const currHosts = new Set(curr?.hosts || []);
  const newHosts = [...currHosts].filter((h) => !prevHosts.has(h)).sort();
  const removedHosts = [...prevHosts].filter((h) => !currHosts.has(h)).sort();

  const prevEp = prev?.endpoints || {};
  const currEp = curr?.endpoints || {};
  const newEndpoints = [];
  const statusFlips = [];
  const highSignalFlips = [];

  for (const [k, st] of Object.entries(currEp)) {
    if (!(k in prevEp)) {
      newEndpoints.push({ endpoint: k, status: st });
    } else if (prevEp[k] !== st && st !== 0 && prevEp[k] !== 0) {
      const flip = { endpoint: k, from: prevEp[k], to: st };
      statusFlips.push(flip);
      if ((prevEp[k] === 401 || prevEp[k] === 403 || prevEp[k] === 404) && st >= 200 && st < 300) {
        highSignalFlips.push(flip);
      }
    }
  }

  const prevDocs = prev?.docs || {};
  const currDocs = curr?.docs || {};
  const newDocs = [];
  const changedDocs = [];
  for (const [doc, hash] of Object.entries(currDocs)) {
    if (!(doc in prevDocs)) newDocs.push(doc);
    else if (prevDocs[doc] !== hash) changedDocs.push(doc);
  }

  const transportDrift = JSON.stringify(prev?.transport || null) !== JSON.stringify(curr?.transport || null)
    ? { from: prev?.transport || null, to: curr?.transport || null }
    : null;

  const hasChanges = Boolean(
    newHosts.length ||
    newEndpoints.length ||
    statusFlips.length ||
    newDocs.length ||
    changedDocs.length ||
    transportDrift
  );

  return {
    hasChanges,
    highSignalFlips,
    statusFlips,
    newEndpoints: newEndpoints.sort((a, b) => a.endpoint.localeCompare(b.endpoint)),
    newHosts,
    removedHosts,
    newDocs: newDocs.sort(),
    changedDocs: changedDocs.sort(),
    transportDrift,
  };
}

function renderMarkdown(slug, prevFile, curr, diff) {
  const lines = [
    `# Regression Diff — \`${slug}\``,
    '',
    `- Captured: \`${curr.capturedAt}\``,
    `- Baseline: ${prevFile ? `\`${prevFile}\`` : '_none (initial baseline created)_'}`,
    `- Totals: hosts=${curr.hosts.length} · endpoints=${Object.keys(curr.endpoints).length} · docs=${Object.keys(curr.docs).length}`,
    '',
  ];

  if (!prevFile) {
    lines.push('Initial snapshot saved. Re-run after new HARs, docs crawls, or target redeploys to detect deltas.');
    return lines.join('\n') + '\n';
  }

  if (!diff.hasChanges) {
    lines.push('No surface changes detected since the last snapshot.');
    return lines.join('\n') + '\n';
  }

  if (diff.highSignalFlips.length) {
    lines.push('## Priority 1 — High-Signal Status Flips (401/403/404 -> 2xx)', '');
    for (const f of diff.highSignalFlips) lines.push(`- \`${f.endpoint}\`: \`${f.from} -> ${f.to}\``);
    lines.push('');
  }
  if (diff.newEndpoints.length) {
    lines.push(`## Priority 2 — New Endpoints (${diff.newEndpoints.length})`, '');
    for (const e of diff.newEndpoints.slice(0, 60)) lines.push(`- \`${e.endpoint}\` (status: \`${e.status}\`)`);
    lines.push('');
  }
  if (diff.newDocs.length || diff.changedDocs.length) {
    lines.push('## Priority 3 — New or Changed Docs / Changelogs', '');
    for (const d of diff.newDocs) lines.push(`- [NEW] \`artifacts/docs-crawl/${d}\``);
    for (const d of diff.changedDocs) lines.push(`- [CHANGED] \`artifacts/docs-crawl/${d}\``);
    lines.push('');
  }
  if (diff.newHosts.length) {
    lines.push('## New Scope Hosts', '');
    for (const h of diff.newHosts) lines.push(`- \`${h}\``);
    lines.push('');
  }
  if (diff.statusFlips.length > diff.highSignalFlips.length) {
    lines.push('## Other Status Flips', '');
    for (const f of diff.statusFlips) lines.push(`- \`${f.endpoint}\`: \`${f.from} -> ${f.to}\``);
    lines.push('');
  }
  if (diff.transportDrift) {
    lines.push('## Transport / Edge Drift', '', '```json', JSON.stringify(diff.transportDrift, null, 2), '```', '');
  }
  return lines.join('\n') + '\n';
}

export function runRegressionDiff({ slug, root = ROOT, noSave = false } = {}) {
  const estDir = path.join(root, 'bugbounty-ops', 'esteira');
  const engagementDir = resolveEngagementDir(slug, { root, estDir });
  if (!engagementDir || !fs.existsSync(engagementDir)) {
    throw new Error(`Engagement directory not found for slug: ${slug}`);
  }
  const snapDir = path.join(engagementDir, 'state', 'snapshots');
  fs.mkdirSync(snapDir, { recursive: true });

  const existing = fs.readdirSync(snapDir).filter((f) => f.endsWith('.json')).sort();
  const prevName = existing.length ? existing[existing.length - 1] : null;
  const prev = prevName ? readJsonSafe(path.join(snapDir, prevName)) : null;
  const curr = buildSnapshot(engagementDir);
  const diff = prev ? diffSnapshots(prev, curr) : null;

  const md = renderMarkdown(slug, prevName, curr, diff);
  const reportPath = path.join(engagementDir, 'REGRESSION.md');
  fs.writeFileSync(reportPath, md, 'utf8');

  let savedSnap = null;
  if (!noSave) {
    const stamp = curr.capturedAt.replace(/[:.]/g, '-');
    savedSnap = path.join(snapDir, `${stamp}.json`);
    fs.writeFileSync(savedSnap, JSON.stringify(curr, null, 2) + '\n', 'utf8');
  }

  return { slug, engagementDir, reportPath, prevName, savedSnap, diff };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  let slug = null;
  let root = ROOT;
  let noSave = false;
  let asJson = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--target') slug = argv[++i] || null;
    else if (argv[i] === '--root') root = path.resolve(argv[++i] || ROOT);
    else if (argv[i] === '--no-save') noSave = true;
    else if (argv[i] === '--json') asJson = true;
    else if (argv[i] === '--help' || argv[i] === '-h') {
      console.log('Usage: node bugbounty-ops/motor/regression-diff.mjs --target <slug> [--no-save] [--root <dir>] [--json]');
      process.exit(0);
    }
  }
  if (!slug) {
    console.error('Missing --target <slug>');
    process.exit(2);
  }
  const res = runRegressionDiff({ slug, root, noSave });
  if (asJson) console.log(JSON.stringify(res, null, 2));
  else console.log(`regression-diff ok: ${res.reportPath} · baseline=${res.prevName || 'initial'} · changes=${res.diff ? res.diff.hasChanges : 'baseline'}`);
}
