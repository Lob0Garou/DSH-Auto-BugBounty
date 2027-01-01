#!/usr/bin/env node
// Search the yogsec/Hacking-Tools catalog (references/tools.tsv) for tools that
// fit a stated barrier.
//
// Usage:
//   node scripts/find.mjs "wpa handshake wireless"
//   node scripts/find.mjs "kerberos sem credenciais" --limit 5
//   node scripts/find.mjs "bucket aws" --category cloud
//   node scripts/find.mjs --list                         # categories + counts
//   node scripts/find.mjs "sql injection" --json
//
// Flags: --limit N (default 8), --category SUBSTR, --full (full description),
//        --json, --list, --min-score N (default 1.2)

import { search, listCategories } from './lib/search.mjs';

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith('--')));
const val = (name, def) => {
  const i = args.indexOf(name);
  return i > -1 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : def;
};
const usedAsValue = new Set([val('--limit'), val('--category'), val('--min-score')].filter(Boolean));
const query = args.filter((a) => !a.startsWith('--') && !usedAsValue.has(a)).join(' ').trim();

if (flags.has('--list') || !query) {
  const { tools, categories } = listCategories();
  console.log(`${tools} tools in ${categories.length} categories (references/tools.tsv)\n`);
  for (const [c, n] of categories) console.log(`  ${String(n).padStart(4)}  ${c}`);
  if (!query) process.exit(0);
  console.log('');
}

const limit = Number(val('--limit', '8'));
const minScore = Number(val('--min-score', '1.2'));
const full = flags.has('--full');
const asJson = flags.has('--json');

const { results, total, groups } = search(query, {
  limit,
  minScore,
  category: val('--category', ''),
});

if (asJson) {
  console.log(JSON.stringify({ query, total, groups, results }, null, 2));
  process.exit(0);
}

if (!results.length) {
  console.log(`No match for "${query}".`);
  console.log('Try --list, then a broader term, or refresh: node scripts/build-index.mjs');
  process.exit(0);
}

console.log(`${results.length} of ${total} matches for "${query}" (${groups} query angles)\n`);
results.forEach((r, i) => {
  console.log(`${i + 1}. ${r.name}  [${r.category}]  score ${r.score}`);
  if (r.url) console.log(`   ${r.url}`);
  const d = full ? r.desc : r.desc.slice(0, 170) + (r.desc.length > 170 ? '...' : '');
  if (d) console.log(`   ${d}`);
  console.log('');
});
