#!/usr/bin/env node
// Rebuild references/tools.tsv from the upstream README.
// Usage: node scripts/build-index.mjs [--offline <path-to-README.md>]
//
// Upstream: https://github.com/yogsec/Hacking-Tools (single README, ~250 KB,
// one bullet per tool: `- emoji **[Name](url)** - description`).

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const RAW = 'https://raw.githubusercontent.com/yogsec/Hacking-Tools/main/README.md';
const OUT = join(ROOT, 'references', 'tools.tsv');
const META = join(ROOT, 'references', 'meta.json');

// Preamble sections that are not tool categories.
const SKIP_SECTIONS = new Set([
  'supporters',
  'table of contents',
  'top 10 tools of 2026',
  'cybersecurity professional development resources',
  'cybersecurity labs',
  'contact details',
]);

async function loadText() {
  const offlineAt = process.argv.indexOf('--offline');
  if (offlineAt > -1) {
    const p = process.argv[offlineAt + 1];
    if (!p) throw new Error('--offline needs a path');
    return { text: readFileSync(resolve(p), 'utf8'), source: resolve(p) };
  }
  const res = await fetch(RAW, { headers: { 'user-agent': 'dsh-skill-hacking-tools' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${RAW}`);
  return { text: await res.text(), source: RAW };
}

function clean(s) {
  return s
    .replace(/\*\*/g, '')
    .replace(/\s+/g, ' ')
    .replace(/[ \t]+$/g, '')
    .trim();
}

function parse(text) {
  const rows = [];
  const seen = new Map(); // "name|url" -> row
  let section = null;

  for (const rawLine of text.split(/\r?\n/)) {
    const h = rawLine.match(/^##\s+(.+?)\s*$/);
    if (h) {
      section = clean(h[1]);
      continue;
    }
    if (!section || SKIP_SECTIONS.has(section.toLowerCase())) continue;
    if (!/^\s*[-*]\s/.test(rawLine)) continue;

    const line = rawLine.replace(/^\s*[-*]\s+/, '');
    // Two upstream shapes:
    //   `- emoji **[Name](url)** - description`  (has a link)
    //   `- emoji **Name** - description`         (no link; distro/scripting sections)
    let name = '';
    let url = '';
    let rest = '';
    const linked = line.match(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/);
    if (linked) {
      name = clean(linked[1]);
      url = linked[2].trim();
      rest = line.slice(linked.index + linked[0].length);
    } else {
      const bold = line.match(/\*\*(.+?)\*\*\s*[-–—:]?\s*/);
      if (!bold) continue;
      name = clean(bold[1]);
      rest = line.slice(bold.index + bold[0].length);
    }
    if (!name) continue;

    // Drop the ` - ` separator that precedes every description upstream.
    const desc = clean(rest).replace(/^[-–—:.]+\s*/, '').slice(0, 400);

    const key = `${name.toLowerCase()}|${url}`;
    const prev = seen.get(key);
    if (prev) {
      if (!prev.categories.includes(section)) prev.categories.push(section);
      if (desc.length > prev.desc.length) prev.desc = desc;
      continue;
    }
    const row = { categories: [section], name, url, desc };
    seen.set(key, row);
    rows.push(row);
  }
  return rows;
}

const { text, source } = await loadText();
const rows = parse(text);
if (rows.length < 200) throw new Error(`parser produced only ${rows.length} rows - layout changed?`);

const lines = [
  '# category\tname\turl\tdescription',
  ...rows.map((r) => [r.categories.join(' | '), r.name, r.url, r.desc].join('\t')),
];

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, lines.join('\n') + '\n', 'utf8');

const byCategory = {};
for (const r of rows) for (const c of r.categories) byCategory[c] = (byCategory[c] || 0) + 1;
const meta = {
  upstream: 'https://github.com/yogsec/Hacking-Tools',
  source,
  fetched_at: new Date().toISOString(),
  readme_bytes: Buffer.byteLength(text, 'utf8'),
  readme_sha256: createHash('sha256').update(text).digest('hex').slice(0, 16),
  tools: rows.length,
  categories: Object.keys(byCategory).length,
  by_category: byCategory,
};
writeFileSync(META, JSON.stringify(meta, null, 2) + '\n', 'utf8');

console.log(`tools=${rows.length} categories=${meta.categories} bytes=${meta.readme_bytes} sha=${meta.readme_sha256}`);
console.log(`wrote ${OUT}`);
for (const [c, n] of Object.entries(byCategory).sort((a, b) => b[1] - a[1])) {
  console.log(`  ${String(n).padStart(4)}  ${c}`);
}
