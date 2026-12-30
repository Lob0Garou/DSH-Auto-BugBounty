#!/usr/bin/env node
/**
 * Target Intelligence & Context Orchestration.
 *
 * One activation, one target: read what is already known about a target, keep
 * only the knowledge that is relevant to it, correlate across the engagement,
 * the report corpus and the tips corpus, then emit (a) a target intelligence
 * package and (b) a sanitized context for the seat — authorized context,
 * observed evidence, unvalidated hypotheses and validation goals kept apart,
 * PII and credentials stripped, meaning preserved.
 *
 * Boundaries against the rest of the pipeline:
 *   bug-bounty-target-radar  chooses WHICH program
 *   bug-hunt-engine          runs the requests
 *   bug-bounty-swarm         bounded specialist opinion
 *   target-intel (this)      carries the accumulated state of one target
 *
 * Subcommands: collect | relate | pack | brief | update | run
 *
 * Exit codes: 0 ok · 2 target unknown (no engagement dir) · 3 nothing to package
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { reformulate, anonymize, audit, brandsFromSlug } from './reform.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SELF = fileURLToPath(import.meta.url);
const ROOT = path.resolve(HERE, '..', '..');
const OPS = path.join(ROOT, 'bugbounty-ops');
const ENGAGEMENTS = path.join(OPS, 'esteira', 'engagements');
const OUT = path.join(ROOT, 'brief', 'intel');

const CORPUS = [
  { id: 'research-2026', dir: path.join(ROOT, '_corpus-bb', 'research-2026'), exts: ['.md', '.txt'], weight: 1.5 },
  { id: 'reports', dir: path.join(ROOT, '_corpus-bb', 'reports'), exts: ['.md', '.txt'], weight: 1 },
  { id: 'dicas-x', dir: path.join(ROOT, 'dicas-x'), exts: ['.md', '.txt'], weight: 1.4 },
  { id: 'findings', dir: path.join(OPS, 'findings'), exts: ['.md'], weight: 1.6 },
  { id: 'engagements', dir: ENGAGEMENTS, exts: ['.md', '.json'], weight: 1.3, only: ['SUBMITS', 'swarm', 'state'] },
];

const STOP = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'http', 'https', 'www', 'com', 'api', 'json',
  'para', 'como', 'nao', 'uma', 'dos', 'das', 'que', 'com', 'por', 'sem', 'sobre', 'the', 'and',
  'todos', 'todo', 'esta', 'este', 'isso', 'aqui', 'mais', 'menos', 'pode', 'deve', 'sera', 'sido',
  'null', 'true', 'false', 'text', 'html', 'type', 'name', 'value', 'data', 'id', 'ids', 'get', 'post',
]);

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

const nowIso = () => new Date().toISOString();
const ensureDir = (p) => { fs.mkdirSync(p, { recursive: true }); return p; };
const readText = (p) => { try { return fs.readFileSync(p, 'utf8'); } catch { return ''; } };
const readJson = (p, fallback = null) => {
  const t = readText(p);
  if (!t) return fallback;
  try { return JSON.parse(t); } catch { return fallback; }
};
const listDir = (p) => { try { return fs.readdirSync(p, { withFileTypes: true }); } catch { return []; } };
const uniq = (arr) => [...new Set(arr.filter(Boolean))];
const clip = (s, n = 200) => {
  const t = String(s || '').replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n - 1) + '…' : t;
};
const fwd = (p) => p.split(path.sep).join('/');
const relRoot = (p) => fwd(path.relative(ROOT, p));

function walk(dir, exts, cap = 12000, only = null) {
  const out = [];
  const stack = [dir];
  while (stack.length && out.length < cap) {
    const cur = stack.pop();
    for (const e of listDir(cur)) {
      const full = path.join(cur, e.name);
      if (e.isDirectory()) {
        if (e.name === 'node_modules' || e.name === '.git') continue;
        if (only && cur === dir && !only.includes(e.name)) continue;
        stack.push(full);
      } else if (!exts || exts.includes(path.extname(e.name).toLowerCase())) {
        out.push(full);
        if (out.length >= cap) break;
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Stage 1 — collect. State of the target, from what is on disk.
// ---------------------------------------------------------------------------

const PRIORITY_RE = /\bp([1-5])\b/i;

function priorityOf(text) {
  const m = PRIORITY_RE.exec(String(text || ''));
  return m ? 'P' + m[1] : null;
}

// A SUBMITS doc is a finding; INDEX/README are tables of contents and must never
// inflate the "proven" count. Title comes from the report's own `## title` block
// first, because the H1 of these files is often the section number, not the title.
const NOT_A_FINDING = /^(index|readme|_?toc|_?_sources)\.md$/i;

function reportField(body, name) {
  // Both anchors here must be explicit newlines. With `m`, `$` also matches the end of
  // the (empty) next line, so a lazy capture stops at once and returns ""; and `\s*$`
  // eats the newline for the same reason. Anchor on the following heading instead.
  const re = new RegExp('^#{1,3}[ \\t]*' + name + '[ \\t]*\\r?\\n([\\s\\S]{1,600}?)\\r?\\n#{1,3}[ \\t]', 'im');
  const m = re.exec(body);
  if (!m) return null;
  return m[1].split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 3).join(' ');
}

// Markdown emphasis and inline code make titles unreadable in a table; the text
// under it is the same either way.
function plainTitle(text) {
  return String(text || '').replace(/[`*_]/g, '').replace(/\s+/g, ' ').trim();
}

// A heading that only carries a number and a severity is a section marker, not a finding.
function isSectionMarker(title) {
  const rest = plainTitle(title)
    .replace(/^[\d.]+\s*/, '')
    .replace(/\bp[1-5]\b/gi, '')
    .replace(/[·:\-–—|]/g, '')
    .trim();
  return rest.length < 12;
}

function collectSubmits(engDir) {
  const dir = path.join(engDir, 'SUBMITS');
  return listDir(dir)
    .filter((e) => e.isFile() && e.name.endsWith('.md') && !NOT_A_FINDING.test(e.name))
    .map((e) => {
      const full = path.join(dir, e.name);
      const body = readText(full);
      if (!body.trim()) return null;
      const fromBlock = reportField(body, 'title');
      const fromH1 = (body.match(/^#\s+(.+)$/m) || [])[1];
      const title = plainTitle(fromBlock || fromH1 || e.name.replace(/\.md$/, ''));
      const approved = fs.existsSync(full + '.approval.json');
      const idMatch = /-f(\d+)(?:-[a-z0-9]+)*\.md$/i.exec(e.name);
      return {
        ref: relRoot(full),
        finding_id: idMatch ? 'F-' + idMatch[1] : null,
        priority: priorityOf(e.name) || priorityOf(reportField(body, 'severity') || '') || priorityOf(body.slice(0, 4000)) || 'P?',
        title: clip(title.replace(/`/g, ''), 140),
        asset: reportField(body, 'asset'),
        bytes: body.length,
        approved,
        mtime: fs.statSync(full).mtime.toISOString(),
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.priority.localeCompare(b.priority) || b.mtime.localeCompare(a.mtime));
}

function collectReceipts(engDir) {
  const src = path.join(engDir, 'submission-desk', '_sources');
  const groups = [];
  for (const e of listDir(src)) {
    if (!e.isDirectory()) continue;
    const files = listDir(path.join(src, e.name)).filter((f) => f.isFile());
    groups.push({
      group: e.name,
      exchanges: files.filter((f) => f.name.endsWith('.req.txt')).length,
      responses: files.filter((f) => f.name.endsWith('.res.txt')).length,
    });
  }
  return { dir: relRoot(src), groups: groups.sort((a, b) => b.exchanges - a.exchanges).slice(0, 20) };
}

function collectSwarm(engDir) {
  const dir = path.join(engDir, 'swarm');
  return listDir(dir)
    .filter((e) => e.isFile() && e.name.endsWith('.json'))
    .map((e) => {
      const full = path.join(dir, e.name);
      const j = readJson(full, null);
      const items = Array.isArray(j) ? j : (j && (j.experiments || j.angles || j.items)) || [];
      return {
        ref: relRoot(full),
        wave: e.name.replace(/\.json$/, ''),
        items: Array.isArray(items) ? items.length : 0,
        classes: uniq((Array.isArray(items) ? items : []).map((i) => i && (i.class || i.category))),
      };
    });
}

function collectMarkdownFindings(engDir) {
  const out = [];
  for (const name of ['VULNERABILIDADES.md', 'SUPERVISAO.md']) {
    const full = path.join(engDir, name);
    const body = readText(full);
    if (!body) continue;
    const lines = body.split(/\r?\n/);
    const items = lines
      .filter((l) => /^#{2,4}\s+/.test(l) && /\bP[1-5]\b/.test(l))
      .map((l) => plainTitle(l.replace(/^#+\s*/, '')))
      .filter((t) => !isSectionMarker(t))
      .map((t) => {
        // `<id> · <severity> <qualifier> · <title>` — the qualifier is the only place the
        // ledger says a finding is retained or absorbed by another one, so it is carried
        // separately instead of being flattened into the title.
        const m = /^(F-[\w/-]+(?:\s*\/\s*F-[\w-]+)*)\s*·\s*(P[1-5])\b([^·]*)·\s*(.+)$/i.exec(t);
        // "P2/P3" leaves "/P3" behind, which is a severity range, not a status.
        const qualifier = m ? m[3].replace(/[\s,]+/g, ' ').replace(/^[\s,/]+|[\s,/]+$/g, '') : '';
        return {
          ref: relRoot(full),
          priority: m ? m[2].toUpperCase() : priorityOf(t),
          finding_id: m ? m[1] : null,
          status: qualifier && !/^P[1-5]$/i.test(qualifier) ? qualifier : null,
          title: clip(m ? m[4] : t, 140),
        };
      });
    out.push({ file: name, ref: relRoot(full), bytes: body.length, items });
  }
  return out;
}

function collectScope(slug, brands) {
  const base = path.join(OPS, 'scopes');
  const hits = listDir(base)
    .filter((e) => e.isDirectory())
    .map((e) => path.join(base, e.name))
    .filter((p) => {
      const n = path.basename(p).toLowerCase();
      return n.includes(slug) || brands.some((b) => n.includes(b));
    });
  const found = [];
  for (const dir of hits) {
    const json = readJson(path.join(dir, 'scope.json'), null);
    const md = readText(path.join(dir, 'SCOPE.md'));
    const assets = [];
    if (json) {
      const walkAssets = (v, depth = 0) => {
        if (depth > 3 || v == null) return;
        if (Array.isArray(v)) return v.forEach((x) => walkAssets(x, depth + 1));
        if (typeof v === 'object') {
          for (const [k, val] of Object.entries(v)) {
            if (/^(asset|target|name|url|host|endpoint|identifier)$/i.test(k) && typeof val === 'string') assets.push(val);
            else walkAssets(val, depth + 1);
          }
        }
      };
      walkAssets(json);
    }
    found.push({
      dir: relRoot(dir),
      captured_at: json && (json.capturedAt || json.captured_at || json.fetchedAt) || null,
      assets: uniq(assets).slice(0, 200),
      tiers: json && (json.rewards || json.tiers) ? json.rewards || json.tiers : null,
      scope_md_bytes: md.length,
      has_scope: !!json || !!md,
    });
  }
  return found;
}

function collectTranscripts(slug, brands) {
  const briefDir = path.join(ROOT, 'brief');
  const files = listDir(briefDir)
    .filter((e) => e.isFile() && e.name.endsWith('.md'))
    .filter((e) => e.name.toLowerCase().includes(slug) || brands.some((b) => e.name.toLowerCase().includes(b)));
  return files.map((e) => {
    const full = path.join(briefDir, e.name);
    const st = fs.statSync(full);
    return { ref: relRoot(full), bytes: st.size, mtime: st.mtime.toISOString(), kind: e.name.includes('neon') ? 'seat' : 'brief' };
  }).sort((a, b) => b.mtime.localeCompare(a.mtime)).slice(0, 40);
}

export function collect(slug, opts = {}) {
  const engDir = path.join(ENGAGEMENTS, slug);
  if (!fs.existsSync(engDir)) return { slug, error: 'engagement ausente: ' + relRoot(engDir) };

  const brands = brandsFromSlug(slug);
  const target = readJson(path.join(engDir, 'target.json'), {}) || {};
  const anglesRaw = readJson(path.join(engDir, 'state', 'angles.json'), { angles: [] }) || { angles: [] };
  const angles = Array.isArray(anglesRaw.angles) ? anglesRaw.angles : [];
  const scopes = collectScope(slug, brands);
  const submits = collectSubmits(engDir);
  const mdFindings = collectMarkdownFindings(engDir);
  const swarm = collectSwarm(engDir);
  const receipts = collectReceipts(engDir);
  const transcripts = collectTranscripts(slug, brands);

  const hypotheses = angles.map((a) => ({
    id: a.angle_id || a.id || 'angle-' + crypto.randomUUID().slice(0, 8),
    surface: a.surface || null,
    class: a.class || null,
    priority: a.priority || 'P3',
    target_host: a.target || null,
    hypothesis: clip(a.hypothesis, 400),
    proving_request: a.proving_request || null,
    control: a.control || null,
    discriminator: a.expected_discriminator || a.positive_signal || null,
    stop_condition: a.stop_condition || null,
    next_test: a.next_test || null,
    evidence_refs: Array.isArray(a.evidence_refs) ? a.evidence_refs : [],
    prior_dead_ends: Array.isArray(a.prior_dead_ends) ? a.prior_dead_ends : [],
    validated: false,
  }));

  // The same finding is usually written twice: once as a SUBMITS pack and once as a
  // line in VULNERABILIDADES.md, with different wording. The finding id (F-48) is the
  // only stable join, so it wins over the title when present; the title is the fallback
  // for entries that predate the ids.
  const findingId = (t) => {
    const m = /\b(F-\d+)/i.exec(String(t || ''));
    return m ? m[1].toUpperCase() : null;
  };
  const keyOf = (p) => {
    const id = findingId(p.title);
    if (id) return 'id:' + id;
    return 't:' + String(p.title || '')
      .toLowerCase()
      .replace(/^[\d.\s]*[a-z]-?\d+[a-z-]*\s*[·:\-–]+\s*p[1-5]\s*[·:\-–]+\s*/i, '')
      .replace(/[^a-z0-9]+/g, '')
      .slice(0, 72);
  };
  const seen = new Set();
  const proven = [];
  for (const p of [
    ...submits.map((s) => ({
      ref: s.ref, priority: s.priority, title: s.title, approved: s.approved, origin: 'SUBMITS',
      asset: s.asset || null, finding_id: s.finding_id || null, status: null,
    })),
    ...mdFindings.flatMap((f) => f.items.map((i) => ({
      ref: f.ref, priority: i.priority, title: i.title, approved: false, origin: f.file,
      asset: null, finding_id: i.finding_id || null, status: i.status || null,
    }))),
  ]) {
    // A report file names the finding in its filename; the ledger names it in the line.
    // Seed from the file side first so the ledger echo is the one that gets dropped.
    if (p.finding_id && seen.has('id:' + p.finding_id.toUpperCase())) continue;
    const k = keyOf(p);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    if (p.finding_id) seen.add('id:' + p.finding_id.toUpperCase());
    proven.push(p);
  }

  const deadEnds = uniq(hypotheses.flatMap((h) => h.prior_dead_ends));
  const classes = {};
  for (const h of hypotheses) if (h.class) classes[h.class] = (classes[h.class] || 0) + 1;
  // A bare brand word is not a host: it lands in "Estado atual" as if it were one, and it
  // makes every surface look shared. Keep only hostname-shaped tokens.
  const hosts = uniq(hypotheses.map((h) => h.target_host).concat(brands))
    .filter((h) => { const v = String(h || '').trim(); return v.includes('.') && v.length > 3; });

  const surfaces = uniq(hypotheses.map((h) => h.surface)).filter(Boolean);

  const live = path.join(engDir, 'dsh-context.md');
  const liveMeta = fs.existsSync(live)
    ? { ref: relRoot(live), bytes: fs.statSync(live).size, mtime: fs.statSync(live).mtime.toISOString() }
    : null;

  const intel = {
    slug,
    generated_at: nowIso(),
    target: {
      name: target.name || target.target || slug,
      url: target.url || target.base_url || null,
      program: target.program || target.platform || null,
      raw_keys: Object.keys(target),
      hosts,
    },
    scope: {
      captured: scopes.length > 0,
      sources: scopes,
      assets: uniq(scopes.flatMap((s) => s.assets)),
    },
    counts: {
      hypotheses: hypotheses.length,
      proven: proven.length,
      submits: submits.length,
      receipts_exchanges: receipts.groups.reduce((n, g) => n + g.exchanges, 0),
      swarm_waves: swarm.length,
      transcripts: transcripts.length,
    },
    classes,
    surfaces,
    proven,
    hypotheses,
    dead_ends: deadEnds,
    swarm,
    receipts,
    transcripts,
    live_capture: liveMeta,
    gaps: [],
  };

  if (!intel.scope.captured) intel.gaps.push('escopo nao capturado em bugbounty-ops/scopes (rode node bugbounty-ops/scope-first.mjs)');
  if (!proven.length) intel.gaps.push('nenhum achado provado registrado em SUBMITS/ ou VULNERABILIDADES.md');
  if (!hypotheses.length) intel.gaps.push('nenhum angulo aberto em state/angles.json');
  if (!intel.counts.receipts_exchanges) intel.gaps.push('nenhum receipt de troca HTTP em submission-desk/_sources');
  if (!liveMeta) intel.gaps.push('sem captura viva (dsh-context.md) para o alvo');

  return intel;
}

// ---------------------------------------------------------------------------
// Stage 2 — relate. Only target-relevant knowledge, then a graph over it.
// ---------------------------------------------------------------------------

function termsFor(intel) {
  const bag = [];
  bag.push(...brandsFromSlug(intel.slug).map((b) => b.toLowerCase()));
  for (const h of intel.target.hosts) bag.push(...String(h).toLowerCase().split(/[^a-z0-9]+/));
  for (const s of intel.surfaces) bag.push(...String(s).toLowerCase().split(/[^a-z0-9]+/));
  for (const c of Object.keys(intel.classes)) bag.push(...c.toLowerCase().split(/[^a-z0-9]+/));
  for (const p of intel.proven) bag.push(...String(p.title).toLowerCase().split(/[^a-z0-9]+/));
  for (const h of intel.hypotheses) bag.push(...String(h.hypothesis).toLowerCase().split(/[^a-z0-9]+/));
  return uniq(bag.filter((t) => t.length >= 4 && t.length <= 28 && !STOP.has(t) && /^[a-z0-9_.-]+$/.test(t))).slice(0, 90);
}

function scoreFile(text, terms) {
  const low = text.toLowerCase();
  let score = 0;
  const matched = [];
  for (const t of terms) {
    let n = 0;
    let at = low.indexOf(t);
    while (at >= 0 && n < 12) { n++; at = low.indexOf(t, at + t.length); }
    if (n) { score += Math.min(n, 6); matched.push(t); }
  }
  return { score, matched };
}

function snippets(text, terms, max = 3) {
  const out = [];
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length && out.length < max; i++) {
    const low = lines[i].toLowerCase();
    if (terms.some((t) => low.includes(t))) {
      const s = clip(lines[i], 240);
      if (s.length > 40) out.push({ line: i + 1, text: s });
    }
  }
  return out;
}

export function relate(intel, opts = {}) {
  const terms = termsFor(intel);
  const cachePath = path.join(OUT, intel.slug + '-knowledge.json');
  const ttlH = opts.ttlHours == null ? 12 : opts.ttlHours;
  const cached = readJson(cachePath, null);
  const fresh = cached && cached.terms_sha === sha(terms.join('|'))
    && (Date.now() - Date.parse(cached.at)) < ttlH * 3600e3;

  let hits;
  if (fresh && !opts.refresh) {
    hits = cached.hits;
  } else {
    hits = [];
    for (const c of CORPUS) {
      if (!fs.existsSync(c.dir)) continue;
      const files = walk(c.dir, c.exts, 12000, c.only || null);
      for (const full of files) {
        let st;
        try { st = fs.statSync(full); } catch { continue; }
        if (st.size > 600_000) continue;
        const body = readText(full);
        if (!body) continue;
        const { score, matched } = scoreFile(body, terms);
        if (score < 3) continue;
        hits.push({
          ref: relRoot(full), corpus: c.id, score: Math.round(score * c.weight * 10) / 10,
          matched: matched.slice(0, 8), snippets: snippets(body, matched, 2),
        });
      }
    }
    hits.sort((a, b) => b.score - a.score);
    hits = hits.slice(0, 40);
    ensureDir(OUT);
    fs.writeFileSync(cachePath, JSON.stringify({ at: nowIso(), terms_sha: sha(terms.join('|')), terms, hits }, null, 2), 'utf8');
  }

  const graph = {
    slug: intel.slug,
    generated_at: nowIso(),
    nodes: [],
    edges: [],
    stats: {},
  };
  const node = (id, label, props) => {
    if (!graph.nodes.some((n) => n.id === id)) graph.nodes.push({ id, label, ...props });
    return id;
  };
  const edge = (from, type, to, props = {}) => graph.edges.push({ from, type, to, ...props });

  node('target:' + intel.slug, 'Target', { slug: intel.slug, hosts: intel.target.hosts.length });
  for (const host of intel.target.hosts) {
    const h = node('host:' + host, 'Host', { name: host });
    edge('target:' + intel.slug, 'EXPOSES', h);
  }
  for (const s of intel.surfaces.slice(0, 60)) {
    const sn = node('surface:' + s, 'Surface', { path: s });
    edge('target:' + intel.slug, 'HAS_SURFACE', sn);
  }
  const classNode = (c) => node('class:' + c, 'VulnClass', { name: c });

  linkProven(intel);
  const provenKey = new Map();
  for (const p of intel.proven) {
    if (!p.finding_id) continue;
    for (const m of String(p.finding_id).toUpperCase().matchAll(/F-\d+/g)) provenKey.set(m[0], 'proven:' + p.finding_id);
  }

  for (const h of intel.hypotheses) {
    const hn = node('hyp:' + h.id, 'Hypothesis', {
      id: h.id, priority: h.priority, effective_priority: h.effective_priority || h.priority,
      validated: h.validated, refs: h.evidence_refs.length,
    });
    if (h.class) edge(hn, 'SAME_CLASS_AS', classNode(h.class));
    if (h.target_host) edge(hn, 'ON_HOST', 'host:' + h.target_host);
    if (h.surface) edge(hn, 'ON_SURFACE', node('surface:' + h.surface, 'Surface', { path: h.surface }));
    for (const r of h.evidence_refs.slice(0, 8)) edge(hn, 'SUPPORTED_BY', node('ref:' + r, 'Artifact', { ref: r }));
    for (const id of h.linked_proven || []) {
      const k = provenKey.get(id);
      if (k) edge(hn, 'MEASURED_BY', k);
    }
    if (h.next_test) edge(hn, 'NEXT_TEST', node('test:' + h.id, 'NextTest', { text: clip(h.next_test, 160) }));
    if (!h.evidence_refs.length) edge(hn, 'UNEXPLORED', 'target:' + intel.slug);
  }
  for (const p of intel.proven) {
    // Key the node by finding id when the ledger gives one: a single VULNERABILIDADES.md
    // path as the id collapses every proven finding into one hub, which hides the graph.
    const key = p.finding_id ? 'proven:' + p.finding_id : 'proven:' + p.ref;
    const pn = node(key, 'ProvenFinding', {
      ref: p.ref, finding_id: p.finding_id || null, status: p.status || null,
      priority: p.priority, title: p.title, approved: p.approved, asset: p.asset || null,
    });
    edge(pn, 'PROVEN_ON', 'target:' + intel.slug);
    const cls = guessClass(p.title);
    if (cls) edge(pn, 'SAME_CLASS_AS', classNode(cls));
  }
  for (const k of hits) {
    const kn = node('know:' + k.ref, 'Knowledge', { ref: k.ref, corpus: k.corpus, score: k.score });
    for (const m of k.matched.slice(0, 3)) {
      const cls = m.replace(/[^a-z-]/g, '');
      if (cls.length >= 6 && /(idor|bola|ssrf|oauth|csrf|xss|sqli|raca|race|deserial|authz|authn|inject|graphql|jwt|cors|ssti|traversal|logic|consent|scope)/.test(cls)) {
        edge(kn, 'SAME_CLASS_AS', classNode(cls));
      }
    }
  }

  const degree = new Map();
  for (const e of graph.edges) {
    degree.set(e.from, (degree.get(e.from) || 0) + 1);
    degree.set(e.to, (degree.get(e.to) || 0) + 1);
  }
  graph.hubs = [...degree.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12)
    .map(([id, d]) => ({ id, degree: d }));
  graph.stats = {
    nodes: graph.nodes.length,
    edges: graph.edges.length,
    hypotheses: intel.hypotheses.length,
    proven: intel.proven.length,
    knowledge: hits.length,
  };

  intel.knowledge = hits;
  intel.graph_stats = graph.stats;
  intel.terms = terms;
  return { intel, graph };
}

function guessClass(text) {
  const t = String(text).toLowerCase();
  for (const c of ['idor', 'bola', 'bfla', 'ssrf', 'oauth', 'csrf', 'xss', 'sqli', 'race', 'graphql',
    'jwt', 'cors', 'ssti', 'traversal', 'deserial', 'mass-assignment', 'open-redirect', 'business-logic',
    'auth-bypass', 'subdomain-takeover', 'prototype-pollution', 'cache-poisoning']) {
    if (t.includes(c)) return c;
  }
  return null;
}

function sha(s) { return crypto.createHash('sha1').update(s).digest('hex').slice(0, 12); }

/** Cypher for a real graph store; local JSON stays the source of truth. */
export function toCypher(graph) {
  const esc = (v) => String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const lines = ['// target-intel graph — ' + graph.slug + ' — ' + graph.generated_at,
    'CREATE CONSTRAINT IF NOT EXISTS FOR (n:Target) REQUIRE n.id IS UNIQUE;'];
  for (const n of graph.nodes) {
    const props = Object.entries(n).filter(([k]) => k !== 'label' && k !== 'id')
      .map(([k, v]) => k + ': ' + (typeof v === 'number' || typeof v === 'boolean' ? v : "'" + esc(JSON.stringify(v) === '""' ? '' : v) + "'"))
      .join(', ');
    lines.push('MERGE (n:' + n.label + ' {id: \'' + esc(n.id) + '\'}) SET n += {' + props + '};');
  }
  for (const e of graph.edges) {
    lines.push('MATCH (a {id: \'' + esc(e.from) + '\'}), (b {id: \'' + esc(e.to) + '\'}) MERGE (a)-[:' + e.type + ']->(b);');
  }
  return lines.join('\n') + '\n';
}

async function pushNeo4j(graph, cypher) {
  const url = process.env.NEO4J_HTTP_URL;
  if (!url) return { pushed: false, reason: 'NEO4J_HTTP_URL ausente — grafo local em JSON + Cypher' };
  const statements = cypher.split('\n').filter((l) => l && !l.startsWith('//')).map((s) => ({ statement: s }));
  const headers = { 'content-type': 'application/json' };
  if (process.env.NEO4J_TOKEN) headers.authorization = 'Bearer ' + process.env.NEO4J_TOKEN;
  else if (process.env.NEO4J_USER) headers.authorization = 'Basic ' + Buffer.from(process.env.NEO4J_USER + ':' + (process.env.NEO4J_PASS || '')).toString('base64');
  try {
    const res = await fetch(url.replace(/\/$/, '') + '/db/neo4j/tx/commit', {
      method: 'POST', headers, body: JSON.stringify({ statements }),
    });
    const body = await res.text();
    return { pushed: res.ok, status: res.status, note: clip(body, 200) };
  } catch (err) {
    return { pushed: false, reason: 'falha no push: ' + err.message };
  }
}

// ---------------------------------------------------------------------------
// Stage 3 — pack. Sanitized, separated context for the seat.
// ---------------------------------------------------------------------------

const SECRETS = [
  { id: 'private-key', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, to: '<PRIVATE_KEY>' },
  { id: 'jwt', re: /\beyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\b/g, to: '<JWT>' },
  { id: 'bearer', re: /\bBearer\s+[A-Za-z0-9._\-]{8,}/gi, to: 'Bearer <TOKEN>' },
  { id: 'cookie', re: /(?<=\b(?:session|sid|sess|auth|token|jwt|csrf)[=:])\s?[A-Za-z0-9%._\-]{8,}/gi, to: '<SESSION_VALUE>' },
  { id: 'api-key', re: /\b(?:sk|pk|rk|ghp|gho|ghs|xox[abp]|AIza)[-_][A-Za-z0-9_\-]{8,}\b/g, to: '<API_KEY>' },
  { id: 'aws', re: /\bAKIA[0-9A-Z]{16}\b/g, to: '<AWS_KEY>' },
  { id: 'query-secret', re: /([?&](?:password|passwd|pwd|secret|token|api_key|apikey|access_token)=)[^&\s"']+/gi, to: '$1<REDACTED>' },
  { id: 'email', re: /[\w.+-]+@[\w-]+\.[\w.-]{2,}/g, to: '<EMAIL>' },
  // Needs a separator and must not sit inside a longer digit run: a bare
  // \d{8,} is an id or a timestamp, and cutting it destroys technical evidence.
  { id: 'phone', re: /(?<![\d/\w])(?:\+\d{1,3}\s?)?\(?\d{2}\)?\s?9?\d{4}[-\s.]\d{4}(?!\d)/g, to: '<PHONE>' },
  { id: 'cpf', re: /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g, to: '<CPF>' },
];

export function stripSecrets(text) {
  let s = String(text || '');
  const hits = [];
  for (const rule of SECRETS) {
    const n = (s.match(rule.re) || []).length;
    if (n) { hits.push({ id: rule.id, count: n }); s = s.replace(rule.re, rule.to); }
  }
  return { text: s, hits };
}

const TRUTHY = /\b(provad[oa]s?|confirmad[oa]s?|comprovad[oa]s?|demonstrad[oa]s?|reproduzid[oa]s?|verified|confirmed|proven)\b/;

/**
 * The honesty gate. A statement may only be presented as fact when it carries an
 * artifact ref; everything else is demoted to hypothesis. This is the code form
 * of "nunca transformar hipotese em fato".
 */
const ARTIFACT_REF = /artefato:|refs:|`[^`]*\.(?:md|json|har|txt|js|mjs|cypher)`|[\w./-]+\.(?:md|json|har|txt)\b/;
// Graph statistics are counts this engine just computed, not claims about the target.
// "hubs: … proven:F-49" reads as an assertion of proof to the word matcher, but it is
// a description of the graph, so it must never be demoted nor counted as evidence.
const GRAPH_STATS = /^\s*[-*]?\s*\d+\s+(?:nos|nodes)\b.*\barestas\b/i;
export function classifyLine(line, hasRef) {
  const t = String(line || '');
  if (!t.trim()) return 'blank';
  if (/^\s*(#{1,6}\s|[-*]\s*\*\*|>)/.test(t)) return 'heading';
  if (GRAPH_STATS.test(t)) return 'claim';
  const factish = hasRef || TRUTHY.test(t);
  if (factish && hasRef) return 'fact';
  if (TRUTHY.test(t) && !hasRef) return 'demoted';
  return 'claim';
}

export function pack(intel, graph, opts = {}) {
  const brands = brandsFromSlug(intel.slug);
  const L = [];
  const receipts = [];

  const provenFacts = intel.proven.filter((p) => p.ref);
  const noRef = intel.proven.filter((p) => !p.ref);

  L.push('# Contexto do alvo', '');
  L.push('Material de trabalho de um engajamento de pesquisa de seguranca em andamento, sobre um');
  L.push('programa que publica escopo e regras. Cada afirmacao abaixo carrega marcador de origem:');
  L.push('`[A]` contexto autorizado, `[E]` evidencia observada com artefato, `[H]` hipotese nao validada,');
  L.push('`[G]` objetivo de validacao. Nada marcado `[H]` foi observado: e o que ainda precisa ser medido.', '');

  L.push('## 1. Contexto autorizado [A]', '');
  L.push('- Alvo: `' + (intel.target.name || intel.slug) + '`');
  if (intel.target.program) L.push('- Programa: `' + intel.target.program + '`');
  if (intel.target.url) L.push('- Propriedade principal: `' + intel.target.url + '`');
  if (intel.scope.assets.length) {
    L.push('- Ativos no escopo (' + intel.scope.assets.length + '):');
    for (const a of intel.scope.assets.slice(0, 40)) L.push('  - `' + a + '`');
  } else {
    L.push('- Ativos no escopo: nao capturados — tratar host como nao autorizado ate captura.');
  }
  const scopeMd = intel.scope.sources.find((s) => s.scope_md_bytes);
  if (scopeMd) L.push('- Regras do programa: `' + scopeMd.dir + '/SCOPE.md` (tiers, exclusoes, saturacao).');
  L.push('- Trabalho: medir comportamento real nas superficies acima, com conta propria, sem tocar dado de terceiro.', '');

  L.push('## 2. Evidencia observada [E]', '');
  if (provenFacts.length) {
    for (const p of provenFacts) {
      L.push('- `' + p.priority + '` ' + p.title + ' — artefato: `' + p.ref + '`' + (p.approved ? ' (aprovado)' : ''));
      receipts.push(p.ref);
    }
  } else {
    L.push('- Nenhum achado com artefato registrado. O que existe hoje e hipotese, nao evidencia.');
  }
  if (intel.counts.receipts_exchanges) {
    L.push('- Trocas HTTP gravadas: ' + intel.counts.receipts_exchanges + ' (pares req/res em `' + intel.receipts.dir + '`).');
  }
  L.push('- Dead ends ja medidos (nao re-propor):');
  for (const d of intel.dead_ends.slice(0, 20)) L.push('  - ' + d);
  L.push('');

  L.push('## 3. Hipoteses nao validadas [H]', '');
  for (const h of intel.hypotheses) {
    const refs = h.evidence_refs.length ? ' refs: ' + h.evidence_refs.join(', ') : ' sem artefato vinculado';
    L.push('- `' + h.id + '` [' + h.priority + '] ' + (h.class || 'classe indefinida') + ' em `' + (h.surface || h.target_host || '?') + '`');
    L.push('  - afirmacao: ' + h.hypothesis);
    if (h.discriminator) L.push('  - sinal que decide: ' + h.discriminator);
    if (h.proving_request) L.push('  - requisicao de prova: `' + h.proving_request + '`');
    if (h.control) L.push('  - controle: `' + h.control + '`');
    if (h.stop_condition) L.push('  - parada: ' + h.stop_condition);
    L.push('  - estado: nao validada ·' + refs);
  }
  L.push('');

  L.push('## 4. Objetivos de validacao [G]', '');
  for (const h of intel.hypotheses.filter((x) => x.next_test).slice(0, 15)) {
    L.push('- `' + h.id + '`: ' + h.next_test);
  }
  L.push('');

  if (intel.knowledge && intel.knowledge.length) {
    L.push('## 5. Precedentes relevantes [E]', '');
    L.push('Documentos externos que compartilham classe ou superficie com este alvo. Sao referencia de');
    L.push('metodo, nao achado deste alvo.', '');
    for (const k of intel.knowledge.slice(0, 12)) {
      L.push('- `' + k.ref + '` (' + k.corpus + ', aderencia ' + k.score + ') termos: ' + k.matched.join(', '));
      for (const s of k.snippets.slice(0, 2)) L.push('  - L' + s.line + ': ' + s.text);
    }
    L.push('');
  }

  L.push('## 6. Lacunas', '');
  for (const g of intel.gaps) L.push('- ' + g);
  if (!intel.gaps.length) L.push('- nenhuma lacuna estrutural detectada; conferir cobertura por classe.');
  L.push('');

  L.push('## 7. Grafo', '');
  L.push('- ' + graph.stats.nodes + ' nos, ' + graph.stats.edges + ' arestas; hubs: '
    + graph.hubs.slice(0, 5).map((h) => h.id + '(' + h.degree + ')').join(', '));
  L.push('');

  let body = L.join('\n');

  // Order matters: an absolute path first becomes a bare file name, secrets are
  // cut, then identity collapses to placeholders. Audit after.
  body = body.replace(/[A-Za-z]:\\[^\s)`'"]+/g, (m) => m.split('\\').pop());
  const sec = stripSecrets(body);
  body = sec.text;

  const demoted = [];
  body = body.split('\n').map((line) => {
    const kind = classifyLine(line, ARTIFACT_REF.test(line));
    if (kind === 'demoted') {
      demoted.push(clip(line, 160));
      return '- [H] (nao validado) ' + line.replace(/^\s*[-*]\s*/, '').replace(TRUTHY, 'nao verificado');
    }
    return line;
  }).join('\n');

  const task = [
    'Com o material acima, produza:',
    '1. diagnostico tecnico do estado real do alvo, separando o que foi medido do que e hipotese;',
    '2. correlacoes entre as hipoteses abertas e os precedentes citados;',
    '3. plano priorizado de validacao (P1/P2 primeiro), cada item com requisicao de prova, controle e sinal que decide;',
    '4. lacunas de conhecimento que impedem decidir, e o teste mais barato que as fecha.',
    'Nao promova hipotese a fato: se nao houver artefato, diga que nao ha.',
  ].join('\n');

  const out = reformulate(body, {
    slug: intel.slug,
    brands,
    task,
    role: 'analise de estado de um alvo ja escolhido, com escopo declarado',
    aggressive: !!opts.aggressive,
  });

  return {
    markdown: out.text,
    receipt: {
      slug: intel.slug,
      at: nowIso(),
      sections: { authorized: 1, evidence: provenFacts.length, hypotheses: intel.hypotheses.length, goals: intel.hypotheses.filter((h) => h.next_test).length, precedents: (intel.knowledge || []).length },
      secrets_stripped: sec.hits,
      demoted_claims: demoted,
      reform: out.audit,
      bytes: out.text.length,
    },
  };
}

// ---------------------------------------------------------------------------
// Stage 4 — brief. The package the operator reads, plus next tests.
// ---------------------------------------------------------------------------

export function brief(intel, graph) {
  const L = [];
  const p12 = intel.hypotheses.filter((h) => h.priority === 'P1' || h.priority === 'P2');
  const chainable = intel.hypotheses.filter((h) => h.priority === 'P1');

  L.push('# Inteligencia de alvo — ' + intel.slug, '');
  L.push('Gerado em ' + intel.generated_at + '. Fonte: estado do engajamento + corpus + tips.', '');

  L.push('## Estado atual', '');
  L.push('| item | valor |', '| --- | --- |');
  L.push('| hosts | ' + intel.target.hosts.join(', ') + ' |');
  L.push('| superficies mapeadas | ' + intel.surfaces.length + ' |');
  L.push('| hipoteses abertas | ' + intel.counts.hypotheses + ' |');
  L.push('| achados com artefato | ' + intel.proven.length + ' |');
  L.push('| trocas HTTP gravadas | ' + intel.counts.receipts_exchanges + ' |');
  L.push('| ondas de enxame | ' + intel.counts.swarm_waves + ' |');
  L.push('| escopo capturado | ' + (intel.scope.captured ? 'sim' : 'nao') + ' |');
  L.push('| captura viva | ' + (intel.live_capture ? intel.live_capture.mtime : 'ausente') + ' |');
  L.push('');

  L.push('## Vulnerabilidades provadas', '');
  if (intel.proven.length) {
    for (const p of intel.proven) {
      const tag = [p.finding_id, p.priority, p.approved ? 'pacote aprovado' : null, p.status || null]
        .filter(Boolean).join(' · ');
      L.push('- **' + tag + '** — ' + p.title + ' — `' + p.ref + '`');
    }
  } else L.push('- nenhuma ainda registrada com artefato');
  L.push('');

  L.push('## Hipoteses nao validadas', '');
  for (const h of intel.hypotheses) {
    L.push('- `' + h.id + '` [' + h.priority + '] ' + (h.class || '?') + ' — ' + h.hypothesis);
    if (h.prior_dead_ends.length) L.push('  - mortes anteriores: ' + h.prior_dead_ends.join('; '));
  }
  L.push('');

  L.push('## Correlacoes', '');
  L.push('Classes mais recorrentes: ' + (Object.entries(intel.classes).sort((a, b) => b[1] - a[1]).map(([c, n]) => c + ' (' + n + ')').join(', ') || 'nenhuma'));
  L.push('');
  const byClass = new Map();
  for (const h of intel.hypotheses) {
    if (!h.class) continue;
    if (!byClass.has(h.class)) byClass.set(h.class, []);
    byClass.get(h.class).push(h.id);
  }
  for (const [cls, ids] of byClass) if (ids.length > 1) L.push('- `' + cls + '` conecta ' + ids.join(', ') + ' — mesmo mecanismo em superficies diferentes.');
  if (intel.knowledge && intel.knowledge.length) {
    L.push('- ' + intel.knowledge.length + ' documentos do corpus compartilham termos com este alvo; topo: '
      + intel.knowledge.slice(0, 5).map((k) => '`' + k.ref + '`').join(', '));
  }
  L.push('');

  L.push('## Cadeias de exploit candidatas', '');
  if (chainable.length) {
    for (const h of chainable) {
      L.push('- `' + h.id + '` (' + (h.class || '?') + ') → ' + (h.next_test || 'proximo passo nao definido'));
    }
  } else L.push('- nenhuma hipotese P1 aberta; cadeia vem de P2 promovida por evidencia nova');
  L.push('');

  L.push('## Metodos mais promissores', '');
  for (const h of p12.slice(0, 8)) {
    L.push('- `' + h.id + '`: prova `' + (h.proving_request || '?') + '` contra controle `' + (h.control || '?') + '`');
  }
  if (!p12.length) L.push('- sem P1/P2 aberto: priorizar fechamento das lacunas abaixo');
  L.push('');

  L.push('## Lacunas de conhecimento', '');
  for (const g of intel.gaps) L.push('- ' + g);
  L.push('');

  L.push('## Proximos testes', '');
  const ranked = rankByProven(intel);
  const next = ranked.slice(0, 12);
  for (const h of next) {
    const tag = h.effective_priority !== h.priority ? ' → ' + h.effective_priority + ' (ligado a ' + h.linked_proven.join(', ') + ')' : '';
    L.push('### ' + h.id + ' [' + h.priority + tag + ']', '');
    L.push('- superficie: `' + (h.surface || h.target_host || '?') + '`');
    if (h.linked_proven.length) L.push('- ja provado na mesma superficie: ' + h.linked_proven.join(', ') + ' — este teste mede o que o achado provado deixou aberto');
    L.push('- teste: ' + h.next_test);
    L.push('- prova: `' + (h.proving_request || '—') + '`');
    L.push('- controle: `' + (h.control || '—') + '`');
    L.push('- decide: ' + (h.discriminator || '—'));
    L.push('');
  }
  if (!next.length) L.push('Nenhum proximo teste registrado nos angulos.');
  L.push('');

  L.push('## Prioridades', '');
  const declared = (p) => intel.hypotheses.filter((h) => h.priority === p).map((h) => h.id).join(', ') || 'nenhuma';
  L.push('- P1: ' + declared('P1'));
  L.push('- P2: ' + declared('P2'));
  L.push('- P1 efetivo: ' + (ranked.filter((h) => h.effective_priority === 'P1').map((h) => h.id).join(', ') || 'nenhum'));
  L.push('- P2 efetivo: ' + (ranked.filter((h) => h.effective_priority === 'P2').map((h) => h.id).join(', ') || 'nenhum'));
  const lifted = ranked.filter((h) => h.effective_priority !== h.priority);
  L.push('- promovidos por proximidade de achado provado: '
    + (lifted.map((h) => h.id + ' ' + h.priority + '→' + h.effective_priority).join(', ') || 'nenhum'));
  L.push('- grafo: ' + graph.stats.nodes + ' nos / ' + graph.stats.edges + ' arestas; hubs '
    + graph.hubs.slice(0, 4).map((h) => h.id).join(', '));
  L.push('');

  return { markdown: L.join('\n'), nextTests: next };
}

// An angle's declared priority is what whoever wrote it believed at the time. A proven
// finding on the same surface is stronger evidence than that belief: the surface is
// already known to answer, and the finding named the open edge. Lifting the test is
// ranking by reachable impact, not by arithmetic on the label.
const PRIORITY_RANK = { P1: 1, P2: 2, P3: 3, P4: 4, P5: 5 };
const rankOf = (p) => PRIORITY_RANK[p] || 9;

export function linkProven(intel) {
  const proven = intel.proven || [];
  const byId = new Map();
  for (const p of proven) {
    for (const m of String(p.finding_id || '').toUpperCase().matchAll(/F-\d+/g)) byId.set(m[0], p);
  }
  // Only hostname-shaped tokens identify a surface. A brand word ("acme") appears in
  // every angle and would link the whole board to one finding.
  const assets = proven
    .map((p) => String(p.asset || '').toLowerCase())
    .flatMap((a) => a.split(/[\s,;()]+/))
    .map((a) => a.replace(/^\*\./, '').replace(/[^a-z0-9.-]/g, '').replace(/^\.+|\.+$/g, ''))
    .filter((a) => a.includes('.') && a.length > 7);

  const linked = (intel.hypotheses || []).map((h) => {
    const blob = [h.hypothesis, h.next_test, h.proving_request, h.surface, h.target_host,
      ...(h.evidence_refs || []), ...(h.prior_dead_ends || [])].join(' ').toLowerCase();
    const ids = new Set();
    for (const m of blob.toUpperCase().matchAll(/F-\d+/g)) if (byId.has(m[0])) ids.add(m[0]);
    for (const a of assets) if (blob.includes(a)) {
      const hit = proven.find((p) => String(p.asset || '').toLowerCase().includes(a));
      if (hit && hit.finding_id) ids.add(hit.finding_id.split(' ')[0]);
    }
    const refs = [...ids].filter(Boolean);
    // Only a proven P1/P2 justifies the lift; a proven P4 does not make a neighbour hot.
    const hot = refs.some((id) => {
      const p = byId.get(id) || proven.find((q) => String(q.finding_id || '').startsWith(id));
      return p && rankOf(p.priority) <= 2;
    });
    return { ...h, linked_proven: refs, effective_priority: hot && rankOf(h.priority) > 2 ? 'P2' : h.priority };
  });
  intel.hypotheses = linked;
  return intel;
}

function rankByProven(intel) {
  return (intel.hypotheses || [])
    .filter((h) => h.next_test)
    .sort((a, b) => rankOf(a.effective_priority) - rankOf(b.effective_priority)
      || rankOf(a.priority) - rankOf(b.priority)
      || String(a.id).localeCompare(String(b.id)));
}

// ---------------------------------------------------------------------------
// Stage 5 — update. New evidence folds back into the central knowledge.
// ---------------------------------------------------------------------------

export function update(slug, evidencePath, opts = {}) {
  const full = path.isAbsolute(evidencePath) ? evidencePath : path.resolve(ROOT, evidencePath);
  if (!fs.existsSync(full)) return { ok: false, error: 'evidencia ausente: ' + evidencePath };
  const body = readText(full);
  ensureDir(OUT);
  const ledger = path.join(OUT, slug + '-evidence.jsonl');
  const record = {
    at: nowIso(),
    evidence: relRoot(full),
    sha: sha(body),
    bytes: body.length,
    claims: body.split(/\r?\n/).filter((l) => /\bP[1-5]\b/.test(l)).slice(0, 10).map((l) => clip(l, 160)),
  };
  fs.appendFileSync(ledger, JSON.stringify(record) + '\n', 'utf8');
  return { ok: true, ledger: relRoot(ledger), record };
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const opts = { positional: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--refresh') opts.refresh = true;
    else if (a === '--aggressive') opts.aggressive = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--evidence') opts.evidence = argv[++i];
    else if (a === '--out') opts.out = argv[++i];
    else if (a === '--ttl') opts.ttlHours = Number(argv[++i]);
    else if (a.startsWith('--')) opts[a.slice(2)] = true;
    else opts.positional.push(a);
  }
  return opts;
}

async function main() {
  const argv = process.argv.slice(2);
  const cmd = argv[0];
  const opts = parseArgs(argv.slice(1));
  const slug = opts.positional[0];

  if (!cmd || !['collect', 'relate', 'pack', 'brief', 'update', 'run'].includes(cmd)) {
    console.error('uso: intel.mjs collect|relate|pack|brief|update|run <slug> [--refresh] [--aggressive] [--evidence arquivo] [--out dir]');
    process.exit(1);
  }
  if (!slug) { console.error('slug ausente'); process.exit(1); }

  const intel = collect(slug, opts);
  if (intel.error) { console.error(intel.error); process.exit(2); }

  if (cmd === 'collect') {
    ensureDir(OUT);
    const p = path.join(OUT, slug + '-intel.json');
    fs.writeFileSync(p, JSON.stringify(intel, null, 2), 'utf8');
    if (opts.json) console.log(JSON.stringify(intel, null, 2));
    else {
      console.log('[intel ] hipoteses=' + intel.counts.hypotheses + ' provados=' + intel.proven.length
        + ' trocas=' + intel.counts.receipts_exchanges + ' ondas=' + intel.counts.swarm_waves
        + ' escopo=' + (intel.scope.captured ? 'ok' : 'ausente'));
      console.log('[intel ] ' + relRoot(p));
      for (const g of intel.gaps) console.log('[lacuna] ' + g);
    }
    return;
  }

  if (cmd === 'update') {
    if (!opts.evidence) { console.error('--evidence <arquivo> obrigatorio'); process.exit(1); }
    const r = update(slug, opts.evidence, opts);
    if (!r.ok) { console.error(r.error); process.exit(1); }
    console.log('[update] ' + r.ledger);
    return;
  }

  const { intel: enriched, graph } = relate(intel, opts);
  ensureDir(OUT);
  const jsonPath = path.join(OUT, slug + '-intel.json');
  fs.writeFileSync(jsonPath, JSON.stringify(enriched, null, 2), 'utf8');
  const graphPath = path.join(OUT, slug + '-graph.json');
  fs.writeFileSync(graphPath, JSON.stringify(graph, null, 2), 'utf8');
  const cypher = toCypher(graph);
  const cypherPath = path.join(OUT, slug + '-graph.cypher');
  fs.writeFileSync(cypherPath, cypher, 'utf8');
  const neo = await pushNeo4j(graph, cypher);

  if (cmd === 'relate') {
    console.log('[grafo] ' + graph.stats.nodes + ' nos / ' + graph.stats.edges + ' arestas -> ' + relRoot(graphPath));
    console.log('[cypher] ' + relRoot(cypherPath) + ' · neo4j: ' + (neo.pushed ? 'push ok' : (neo.reason || 'nao configurado')));
    console.log('[saber] ' + (enriched.knowledge || []).length + ' documentos relevantes de ' + enriched.terms.length + ' termos');
    return;
  }

  if (cmd === 'pack' || cmd === 'run') {
    const packed = pack(enriched, graph, opts);
    const packPath = path.join(OUT, slug + '-gemini-context.md');
    fs.writeFileSync(packPath, packed.markdown, 'utf8');
    const receiptPath = path.join(OUT, slug + '-context-receipt.json');
    fs.writeFileSync(receiptPath, JSON.stringify(packed.receipt, null, 2), 'utf8');
    console.log('[pacote] ' + relRoot(packPath) + ' (' + packed.receipt.bytes + ' B) gatilhos '
      + packed.receipt.reform.before + ' -> ' + packed.receipt.reform.after
      + ' · segredos cortados: ' + (packed.receipt.secrets_stripped.map((h) => h.id + '×' + h.count).join(', ') || 'nenhum')
      + ' · hipoteses rebaixadas: ' + packed.receipt.demoted_claims.length);
    if (cmd === 'pack') return;
  }

  if (cmd === 'brief' || cmd === 'run') {
    const b = brief(enriched, graph);
    const briefPath = path.join(OUT, slug + '-intel.md');
    fs.writeFileSync(briefPath, b.markdown, 'utf8');
    const nextPath = path.join(OUT, slug + '-next-tests.json');
    fs.writeFileSync(nextPath, JSON.stringify({
      slug,
      generated_at: nowIso(),
      tests: b.nextTests.map((h) => ({
        id: h.id, priority: h.priority, effective_priority: h.effective_priority,
        linked_proven: h.linked_proven, class: h.class, surface: h.surface || h.target_host,
        proving_request: h.proving_request, control: h.control, discriminator: h.discriminator,
        stop_condition: h.stop_condition,
      })),
    }, null, 2), 'utf8');
    console.log('[pacote] ' + relRoot(briefPath) + ' · ' + b.nextTests.length + ' proximos testes -> ' + relRoot(nextPath));
  }
}

// Only run the CLI when invoked directly, so the exported helpers stay importable
// from tests and from the other motor scripts without side effects.
const INVOKED = (() => {
  const argv1 = process.argv[1];
  if (!argv1) return false;
  try { return path.resolve(argv1) === path.resolve(SELF); } catch { return false; }
})();

if (INVOKED) main().catch((err) => { console.error('erro: ' + err.message); process.exit(1); });
