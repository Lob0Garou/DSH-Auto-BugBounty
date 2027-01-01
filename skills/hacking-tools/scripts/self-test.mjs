#!/usr/bin/env node
// Smoke test: known barrier -> expected tool within the top N.
// These pairs were verified against the upstream catalog; a failure means the
// index or the ranking changed, not that the tools disappeared.
//
// Usage: node scripts/self-test.mjs

import { search, listCategories } from './lib/search.mjs';

const CASES = [
  { barrier: 'achar subdominios do alvo', expect: /amass|sublist3r|assetfinder/i, top: 3 },
  { barrier: 'encontrei um bucket s3 aberto', expect: /s3scanner/i, top: 3 },
  { barrier: 'tenho um dump de memoria', expect: /lime|avml|volatility/i, top: 3 },
  { barrier: 'preciso de um c2 framework pos-exploracao', expect: /havoc|cobalt strike|metasploit|sliver|mythic/i, top: 3 },
  { barrier: 'phishing email corporativo', expect: /phishing frenzy|social engineering toolkit/i, top: 3 },
  { barrier: 'active directory kerberos privilege', expect: /bloodhound|rubeus|impacket/i, top: 3 },
  { barrier: 'reverse engineering decompiler', expect: /jeb|retdec|ghidra|ida/i, top: 3 },
  { barrier: 'sql injection', expect: /sqlmap/i, top: 3 },
];

const { tools, categories } = listCategories();
let failed = 0;

console.log(`index: ${tools} tools, ${categories.length} categories\n`);

for (const c of CASES) {
  const { results } = search(c.barrier, { limit: c.top });
  const hit = results.find((r) => c.expect.test(r.name));
  if (hit) {
    console.log(`PASS  "${c.barrier}" -> ${hit.name}`);
  } else {
    failed++;
    const got = results.map((r) => r.name).join(' | ') || '(nothing)';
    console.log(`FAIL  "${c.barrier}" -> expected ${c.expect}, got ${got}`);
  }
}

console.log(`\n${CASES.length - failed}/${CASES.length} passed`);
process.exit(failed ? 1 : 0);
