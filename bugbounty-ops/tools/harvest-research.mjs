#!/usr/bin/env node
/**
 * harvest-research.mjs — Zero-credit deep harvester & tag-indexer powered by firecrawl-local.
 *
 * Usage (from deepseek-harness root):
 *   node bugbounty-ops/tools/harvest-research.mjs crawl <url> --slug <name> [--limit 50] [--max-depth 2] [--include <re>] [--exclude <re>] [--out <dir>] [--browser auto|never|always]
 *   node bugbounty-ops/tools/harvest-research.mjs map <url>
 *   node bugbounty-ops/tools/harvest-research.mjs index [--dir _corpus-bb/research-2026]
 *
 * Writes Markdown pages into _corpus-bb/research-2026/<slug>/ (or --out, e.g. engagement artifacts/docs-crawl/)
 * and maintains a compact tag-grouped INDEX.md + index.json so agents load only relevant precedents.
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { runFresh45Harvest } from './harvest-fresh-45d.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const DEFAULT_CORPUS_DIR = path.join(ROOT, '_corpus-bb', 'research-2026');

const CLASS_TAGS = [
  ['idor', /\b(idor|bola|insecure direct object|cross-tenant|object[- ]level authorization|owned-test-account)\b/i],
  ['auth-bypass', /\b(auth(?:entication)?[- ]bypass|bfla|broken function level|privilege escalation|account takeover|\bato\b|session[- ]fixation)\b/i],
  ['oauth', /\b(oauth|oidc|saml|sso|redirect_uri|pkce|state fixation)\b/i],
  ['ssrf', /\b(ssrf|server-side request forgery|169\.254\.169\.254|imds|cloud metadata)\b/i],
  ['xss', /\b(xss|cross-site scripting|dom xss|stored xss|postmessage)\b/i],
  ['sqli', /\b(sqli|sql injection|nosql injection)\b/i],
  ['rce', /\b(\brce\b|remote code execution|ssti|template injection|deserialization|command injection)\b/i],
  ['race-condition', /\b(race condition|single-packet|double[- ]spend|idempotency|toctou)\b/i],
  ['business-logic', /\b(business logic|entitlement|coupon|voucher|billing|payment|checkout|quota)\b/i],
  ['graphql', /\b(graphql|introspection|mutation|batching)\b/i],
  ['cache-poisoning', /\b(cache poisoning|web cache deception|request smuggling|h2\.te|cl\.te)\b/i],
  ['file-upload', /\b(file upload|double extension|path traversal|svg upload|exif)\b/i],
  ['secret-exposure', /\b(leaked (?:api )?key|aes key|client secret|credential liveness|source map|js mining)\b/i],
  ['prompt-injection', /\b(prompt injection|indirect prompt|mcp|agentic|llm|chatbot|tool abuse)\b/i],
  ['chaining', /\b(exploit chain|chaining|a→b|a->b|escalation|p4→p1|sibling[- ]endpoint)\b/i],
  ['triage-dedup', /\b(triage gate|self-duplicate|duplicate convergence|7-question gate|blind validator|prove-it|submission floor)\b/i],
];

const STACK_TAGS = [
  ['nextjs', /\b(next\.?js|__next|vercel)\b/i],
  ['aws-cloud', /\b(aws|iam|s3 bucket|cognito|metadata|gcp|azure)\b/i],
  ['k8s-cicd', /\b(kubernetes|k8s|github actions|ci\/cd|docker)\b/i],
  ['jwt', /\b(\bjwt\b|jwks|bearer token)\b/i],
  ['mobile', /\b(android|ios|apk|mobile api)\b/i],
  ['ai-agents', /\b(claude code|codex|mcp|agent harness|subagent)\b/i],
];

function toWslPath(winPath) {
  const resolved = path.resolve(winPath);
  const m = /^([a-zA-Z]):\\(.*)$/.exec(resolved);
  if (!m) return resolved.replace(/\\/g, '/');
  return `/mnt/${m[1].toLowerCase()}/${m[2].replace(/\\/g, '/')}`;
}

function runFirecrawlLocal(args) {
  const res = spawnSync(
    'wsl.exe',
    ['-d', 'Ubuntu-24.04', '--', '/home/yuri/.local/bin/firecrawl-local', ...args],
    { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }
  );
  if (res.error) throw res.error;
  if (res.status !== 0) {
    throw new Error(`firecrawl-local exited ${res.status}: ${(res.stderr || res.stdout || '').trim().slice(0, 600)}`);
  }
  return res.stdout;
}

function walkMarkdown(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  const stack = [dir];
  while (stack.length) {
    const cur = stack.pop();
    for (const ent of fs.readdirSync(cur, { withFileTypes: true })) {
      const full = path.join(cur, ent.name);
      if (ent.isDirectory()) {
        if (ent.name === '.git' || ent.name === 'node_modules') continue;
        stack.push(full);
      } else if (ent.name.toLowerCase().endsWith('.md') && !/^index\.md$/i.test(ent.name)) {
        out.push(full);
      }
    }
  }
  return out.sort();
}

function extractTitle(content, fallback) {
  for (const line of content.split(/\r?\n/).slice(0, 30)) {
    const m = /^#\s+(.+)$/.exec(line.trim());
    if (m) return m[1].replace(/[`*_]/g, '').trim().slice(0, 120);
  }
  return fallback;
}

export function buildIndex(corpusDir = DEFAULT_CORPUS_DIR) {
  fs.mkdirSync(corpusDir, { recursive: true });
  const files = walkMarkdown(corpusDir);
  const entries = [];
  const byTag = new Map();

  for (const full of files) {
    const rel = path.relative(corpusDir, full).split(path.sep).join('/');
    const text = fs.readFileSync(full, 'utf8');
    const title = extractTitle(text, path.basename(full, '.md'));
    const classes = CLASS_TAGS.filter(([, re]) => re.test(text)).map(([tag]) => tag);
    const stacks = STACK_TAGS.filter(([, re]) => re.test(text)).map(([tag]) => tag);
    const tags = [...classes, ...stacks];
    const row = { file: rel, title, bytes: Buffer.byteLength(text, 'utf8'), classes, stacks };
    entries.push(row);
    for (const t of tags.length ? tags : ['general']) {
      if (!byTag.has(t)) byTag.set(t, []);
      byTag.get(t).push(row);
    }
  }

  const lines = [
    '# Research Corpus Tag Index (`_corpus-bb/research-2026`)',
    '',
    `Generated: ${new Date().toISOString()} · Files: ${entries.length} · Tags: ${byTag.size}`,
    '',
    '> Read only files matching your target stack and bug class; never dump the full corpus into context.',
    '',
  ];

  const sortedTags = [...byTag.keys()].sort((a, b) => (byTag.get(b).length - byTag.get(a).length) || a.localeCompare(b));
  lines.push('## Tag Summary', '', '| Tag | Files |', '|---|---|');
  for (const t of sortedTags) lines.push(`| \`${t}\` | ${byTag.get(t).length} |`);
  lines.push('');

  for (const t of sortedTags) {
    lines.push(`## ${t}`);
    for (const r of byTag.get(t)) {
      lines.push(`- \`${r.file}\` — ${r.title} (${Math.round(r.bytes / 1024)} KB)`);
    }
    lines.push('');
  }

  const indexMd = path.join(corpusDir, 'INDEX.md');
  const indexJson = path.join(corpusDir, 'index.json');
  fs.writeFileSync(indexMd, lines.join('\n'), 'utf8');
  fs.writeFileSync(indexJson, JSON.stringify({ generatedAt: new Date().toISOString(), count: entries.length, entries }, null, 2) + '\n', 'utf8');
  return { count: entries.length, tags: byTag.size, indexMd, indexJson };
}

function parseArgs(argv) {
  const pos = [];
  const opts = { include: [], exclude: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--slug') opts.slug = argv[++i];
    else if (a === '--out') opts.out = argv[++i];
    else if (a === '--dir') opts.dir = argv[++i];
    else if (a === '--limit') opts.limit = Number(argv[++i]);
    else if (a === '--max-depth') opts.maxDepth = Number(argv[++i]);
    else if (a === '--browser') opts.browser = argv[++i];
    else if (a === '--include') opts.include.push(argv[++i]);
    else if (a === '--exclude') opts.exclude.push(argv[++i]);
    else if (a === '--entire-domain') opts.entireDomain = true;
    else if (a === '--no-index') opts.noIndex = true;
    else pos.push(a);
  }
  return { cmd: pos[0], arg: pos[1], opts };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { cmd, arg, opts } = parseArgs(process.argv.slice(2));
  if (!cmd || cmd === '--help' || cmd === '-h') {
    console.log('Usage:\n  harvest-research.mjs crawl <url> --slug <name> [--limit 50] [--max-depth 2] [--include <re>] [--exclude <re>] [--out <dir>]\n  harvest-research.mjs map <url>\n  harvest-research.mjs index [--dir _corpus-bb/research-2026]');
    process.exit(0);
  }

  if (cmd === 'index') {
    const dir = opts.dir ? path.resolve(ROOT, opts.dir) : DEFAULT_CORPUS_DIR;
    const res = buildIndex(dir);
    console.log(JSON.stringify(res));
    process.exit(0);
  }

  if (cmd === 'fresh45') {
    const days = Number(opts.days || 45);
    const res = await runFresh45Harvest({ days });
    const index = buildIndex(DEFAULT_CORPUS_DIR);
    console.log(JSON.stringify({ ...res.stats, outJsonl: res.outJsonl, index }, null, 2));
    process.exit(0);
  }

  if (cmd === 'map') {
    if (!arg) { console.error('Missing <url>'); process.exit(2); }
    process.stdout.write(runFirecrawlLocal(['map', arg]));
    process.exit(0);
  }

  if (cmd === 'crawl') {
    if (!arg) { console.error('Missing <url>'); process.exit(2); }
    const slug = (opts.slug || new URL(arg).hostname.replace(/[^a-z0-9.-]/gi, '-')).toLowerCase();
    const outDir = opts.out ? path.resolve(ROOT, opts.out) : path.join(DEFAULT_CORPUS_DIR, slug);
    fs.mkdirSync(outDir, { recursive: true });
    const fcArgs = [
      'crawl', arg,
      '--public-only',
      '--browser', opts.browser || 'never',
      '--limit', String(opts.limit || 50),
      '--out', toWslPath(outDir),
    ];
    if (opts.maxDepth != null) fcArgs.push('--max-depth', String(opts.maxDepth));
    if (opts.entireDomain) fcArgs.push('--entire-domain');
    for (const re of opts.include) fcArgs.push('--include', re);
    for (const re of opts.exclude) fcArgs.push('--exclude', re);

    const out = runFirecrawlLocal(fcArgs);
    let summary = { outDir, slug };
    try {
      const parsed = JSON.parse(out);
      summary = {
        slug,
        outDir,
        status: parsed.status,
        total: parsed.total,
        completed: parsed.completed,
        creditsUsed: parsed.creditsUsed,
        elapsedSeconds: parsed.elapsedSeconds,
      };
    } catch {
      summary.raw = out.slice(0, 300);
    }
    if (!opts.noIndex && !opts.out) {
      summary.index = buildIndex(DEFAULT_CORPUS_DIR);
    }
    console.log(JSON.stringify(summary, null, 2));
    process.exit(0);
  }

  console.error(`Unknown command: ${cmd}`);
  process.exit(2);
}
