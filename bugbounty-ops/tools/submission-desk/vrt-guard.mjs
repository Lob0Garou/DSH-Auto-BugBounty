#!/usr/bin/env node
// vrt-guard: refuse a Bugcrowd VRT leaf whose own priority is less severe than
// the severity the report claims. Bugcrowd derives the submission priority from
// the selected VRT leaf, so picking a leaf by name alone silently downgrades the
// finding: `View Non-Sensitive Information` is P5 by definition, and reporting an
// access-control flaw under it files the whole report as P5.
//
//   node vrt-guard.mjs --vrt <id|slug|path> --severity P3
//   node vrt-guard.mjs --suggest P3 --branch "Broken Access Control"
//
// Exit: 0 acceptable, 1 leaf less severe than declared, 2 leaf unknown or
// ambiguous, 3 usage error.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TAXONOMY = path.join(HERE, 'vrt-taxonomy.json');
const RANK = { P1: 1, P2: 2, P3: 3, P4: 4, P5: 5 };

// Leaves that state in their own name that the data is not sensitive. Selecting
// one for an access-control finding is a self-inflicted downgrade.
const SELF_DOWNGRADE_HINT = /non-?sensitive|informational|disclosure of a known issue/i;

const norm = (s) => String(s ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
const tokens = (s) => norm(s).replace(/[^a-z0-9]+/g, ' ').split(' ').filter(Boolean);

let cachedLeaves = null;

export function loadLeaves() {
  if (cachedLeaves) return cachedLeaves;
  const raw = JSON.parse(fs.readFileSync(TAXONOMY, 'utf8'));
  const leaves = [];
  const walk = (nodes, trail) => {
    for (const node of Array.isArray(nodes) ? nodes : [nodes]) {
      if (!node || typeof node !== 'object') continue;
      const names = trail.concat(node.name ?? '');
      const priorities = Array.isArray(node.priority)
        ? node.priority
        : node.priority != null
          ? [node.priority]
          : [];
      if (node.id) {
        leaves.push({
          id: node.id,
          path: names.join(' > '),
          severity: priorities.length ? `P${String(priorities[0]).replace(/^P/i, '')}` : null,
        });
      }
      if (node.children) walk(node.children, names);
    }
  };
  walk(raw.content, []);
  cachedLeaves = leaves;
  return leaves;
}

// Bugcrowd's form submits a slug such as
// `broken_access_control.idor.view_non_sensitive_information`, which mixes the
// first segment's full name with later segments' parenthetical aliases. Token
// subset matching resolves that slug to exactly one taxonomy leaf.
export function resolveLeaf(leaves, query) {
  const q = norm(query);
  if (!q) return { leaf: null, reason: 'no-vrt' };
  const byId = leaves.find((l) => norm(l.id) === q);
  if (byId) return { leaf: byId, reason: 'id' };
  const byPath = leaves.find((l) => norm(l.path) === q);
  if (byPath) return { leaf: byPath, reason: 'path' };
  // A tail-only match is how a fabricated path slipped through: the query
  // "Broken Access Control (BAC) > Privilege Escalation > Non-Privileged User to Anyone"
  // does not exist in the taxonomy, but its last segment matched the XSS leaf
  // "... > Stored > Non-Privileged User to Anyone" and the guard accepted a stored-XSS
  // rating for an authorization finding. Each preceding segment must therefore sit at
  // the same depth of the leaf's own path, so an invented parent can never resolve.
  const segs = q.split('>').map((s) => s.trim()).filter(Boolean);
  const tail = segs[segs.length - 1];
  const parentMatches = (l) => {
    const leafSegs = norm(l.path).split('>').map((s) => s.trim());
    if (leafSegs.length !== segs.length) return false;
    return segs.slice(0, -1).every((s, i) => leafSegs[i] === norm(s));
  };
  const byTail = leaves.filter((l) => norm(l.path.split('>').pop()) === tail && parentMatches(l));
  if (byTail.length === 1) return { leaf: byTail[0], reason: 'leaf-name' };
  if (byTail.length > 1) {
    const sameBranch = byTail.filter((l) => norm(l.path).split('>')[0].trim() === norm(segs[0]));
    if (sameBranch.length === 1) return { leaf: sameBranch[0], reason: 'branch+leaf-name' };
  }
  const want = tokens(query);
  if (want.length) {
    const subset = leaves.filter((l) => {
      const have = new Set(tokens(l.path));
      return want.every((t) => have.has(t));
    });
    if (subset.length === 1) return { leaf: subset[0], reason: 'token-subset' };
    if (subset.length > 1) {
      return { leaf: null, reason: 'ambiguous', candidates: subset.slice(0, 12).map((l) => l.path) };
    }
  }
  if (byTail.length > 1) return { leaf: null, reason: 'ambiguous', candidates: byTail.map((l) => l.path) };
  return { leaf: null, reason: 'unknown' };
}

export function suggestLeaves({ severity, branch }) {
  const want = String(severity ?? '').toUpperCase();
  if (!RANK[want]) throw new Error(`severity must be P1..P5, got ${severity}`);
  return loadLeaves()
    .filter((l) => l.severity === want)
    .filter((l) => !branch || norm(l.path).includes(norm(branch)))
    .filter((l) => !SELF_DOWNGRADE_HINT.test(l.path))
    .map((l) => ({ id: l.id, path: l.path }));
}

export function guardPlatformVrt({ vrt, severity }) {
  const want = String(severity ?? '').toUpperCase();
  if (!RANK[want]) throw new Error(`severity must be P1..P5, got ${severity}`);
  const leaves = loadLeaves();
  const resolved = resolveLeaf(leaves, vrt);
  if (!resolved.leaf) {
    return { ok: false, reason: resolved.reason, vrt, declared: want, candidates: resolved.candidates ?? [] };
  }
  const leaf = resolved.leaf;
  // A leaf may exist with no fixed priority: Bugcrowd assigns the severity from
  // the demonstrated impact (`Unsafe Cross-Origin Resource Sharing` is one of
  // them). Nothing is downgraded by picking it, so it passes — but the caller has
  // to know the platform, not the taxonomy, decides the final number.
  if (!leaf.severity) {
    return {
      ok: true,
      variable: true,
      declared: want,
      leaf,
      matchedBy: resolved.reason,
      selfDowngrade: SELF_DOWNGRADE_HINT.test(leaf.path),
      reason: 'leaf-priority-is-variable-platform-assigned',
      alternatives: [],
    };
  }
  // Piso vinculante (2026-12-02). `<=` aceitava folha MAIS severa que o declarado,
  // e foi isso que forcou `Privilege Escalation` no F-49 (prova intra-tenant) e fez a
  // triagem descer para P4. Agora a folha tem de carregar exatamente a prioridade do
  // piso defensavel; folha de prioridade variavel (leaf.severity ausente) e' isenta acima.
  const ok = RANK[leaf.severity] === RANK[want];
  const branch = norm(leaf.path).split('>')[0].trim();
  return {
    ok,
    variable: false,
    declared: want,
    leaf,
    matchedBy: resolved.reason,
    selfDowngrade: SELF_DOWNGRADE_HINT.test(leaf.path),
    reason: ok ? 'leaf-priority-equals-defensible-floor' : 'leaf-priority-differs-from-defensible-floor',
    alternatives: ok ? [] : suggestLeaves({ severity: want, branch }),
  };
}

function cli() {
  const argv = process.argv.slice(2);
  const arg = (name) => {
    const i = argv.indexOf(`--${name}`);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const suggest = arg('suggest');
  if (suggest) {
    const leaves = suggestLeaves({ severity: suggest, branch: arg('branch') });
    console.log(JSON.stringify({ mode: 'suggest', severity: suggest.toUpperCase(), branch: arg('branch') ?? null, count: leaves.length, leaves }, null, 2));
    return 0;
  }
  const vrt = arg('vrt');
  const severity = arg('severity');
  if (!vrt || !severity) {
    console.error('usage: vrt-guard.mjs --vrt <id|slug|path> --severity P1..P5 | --suggest P3 [--branch "Broken Access Control"]');
    return 3;
  }
  const result = guardPlatformVrt({ vrt, severity });
  console.log(JSON.stringify(result, null, 2));
  if (result.ok) return 0;
  return result.reason === 'unknown' || result.reason === 'ambiguous' || result.reason === 'leaf-carries-no-priority' ? 2 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  process.exit(cli());
}
