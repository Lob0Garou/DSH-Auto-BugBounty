// bugbounty-ops/motor/check-references.mjs
// Regression gate for the 12 -> 4 collapse of the bug-bounty skill flow.
//
// The four flow skills cite paths in two shapes:
//   1. catalog paths   ~/.dsh/skills/<skill>/...   %USERPROFILE%\.dsh\skills\<skill>\...
//   2. ops paths       bugbounty-ops/...
// Eight legacy skills were MOVED under references/skills/ during the collapse, so
// any text still citing one of them at the catalog root no longer resolves. This
// script walks the four skills and asserts every cited path exists on disk.
//
//   node bugbounty-ops/motor/check-references.mjs
//
// Exit codes: 0 every cited path exists · 1 at least one citation is broken
// (or the skill root / the pattern is misconfigured, which would otherwise pass
// vacuously). Standard library only, single file, no dependencies.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

// Catalog root. os.homedir() is the portable source of the user profile: it reads
// $HOME on POSIX and %USERPROFILE% on Windows, so the root lookup and the "~" /
// "%USERPROFILE%" expansion below always agree on the same base directory. Using
// process.env.USERPROFILE here would leave the root undefined on POSIX while the
// citations still expanded fine, and the validator would report every skill as
// missing instead of the real problem.
const skillsRoot = path.join(os.homedir(), '.dsh', 'skills');

// Repo-relative citations ("bugbounty-ops/...") resolve against the directory the
// operator runs the script from, which is the repo root.
const repoRoot = process.cwd();

const FLOW = ['bug-bounty-target-radar', 'bug-hunt-engine', 'bug-bounty-swarm', 'bug-bounty-submission'];
const EXTS = new Set(['.md', '.mjs', '.js', '.json']);

// Two citation shapes are in scope: catalog paths and repo-relative ops paths.
// The character class is greedy over word chars, dots, dashes and separators, so
// it also swallows surrounding prose punctuation -- handled in classify().
const CITATION_SOURCE = String.raw`((?:~|%USERPROFILE%)[\/\\]\.dsh[\/\\]skills[\/\\][\w.\-\\/]+|bugbounty-ops[\/\\][\w.\-\\/]+)`;

// Punctuation the character class can capture from the surrounding prose. A
// sentence-final "." and a trailing separator are the two that actually occur
// (both are inside the class); the rest are listed so the strip stays correct if
// the class is ever widened. Without this, ordinary prose such as
// "grave em `bugbounty-ops/engagements/<slug>/target.json`." produces a false
// positive on a path that does exist.
const TRAILING_PUNCT = /[.,;:!?`'")\]}\/\\]+$/;

// Markers that turn a citation into a documented template rather than a real
// path. The skills legitimately document shapes like
// bugbounty-ops/engagements/<slug>/target.json and
// ~/.dsh/skills/<new>/references/skills/<old>; those must never be reported as
// broken. They are counted separately so the operator can see the validator is
// not silently skipping real citations.
const PLACEHOLDER = /[<>{}\[\]$*?|]/;
const ELLIPSIS = /\.\.\./;

const makeCitationPattern = () => new RegExp(CITATION_SOURCE, 'g');

// A template is captured only up to its first "<" because "<" is outside the
// character class: "bugbounty-ops/engagements/<slug>/target.json" arrives here as
// "bugbounty-ops/engagements/". The character that stopped the match is therefore
// part of the decision, not just the captured text.
function isPlaceholder(raw, nextChar) {
  if (PLACEHOLDER.test(raw) || ELLIPSIS.test(raw)) return true;
  return nextChar === '<' || nextChar === '>';
}

// Expand "~" / "%USERPROFILE%" against the same home directory used for
// skillsRoot, and resolve repo-relative citations against the repo root.
// Backslashes are normalised to "/" so the same citation resolves on POSIX,
// where "\" is a literal character and not a separator.
function resolveTarget(cited) {
  let p = cited.replace(/\\/g, '/');
  if (p.startsWith('%USERPROFILE%')) p = os.homedir() + p.slice('%USERPROFILE%'.length);
  else if (p.startsWith('~')) p = os.homedir() + p.slice(1);
  else p = path.join(repoRoot, p);
  return path.normalize(p);
}

function walk(dir, out) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (EXTS.has(path.extname(entry.name).toLowerCase())) out.push(full);
  }
}

const perFile = [];
const missingSkills = [];
let totalCitations = 0;
let totalPlaceholders = 0;
let totalStripped = 0;
let totalBroken = 0;

for (const skill of FLOW) {
  const dir = path.join(skillsRoot, skill);
  if (!fs.existsSync(dir)) { missingSkills.push(dir); continue; }

  const files = [];
  walk(dir, files);
  files.sort();

  for (const file of files) {
    // Per-file records, so a failure names the file to fix instead of only a
    // global total.
    const rel = path.relative(skillsRoot, file).split(path.sep).join('/');
    let src;
    try {
      src = fs.readFileSync(file, 'utf8');
    } catch (err) {
      perFile.push({ rel, readError: err.message });
      totalBroken++;
      continue;
    }

    const rec = { rel, cited: 0, placeholders: 0, stripped: 0, broken: [] };
    for (const m of src.matchAll(makeCitationPattern())) {
      const raw = m[1];
      rec.cited++;
      totalCitations++;

      const nextChar = src[m.index + m[0].length];
      if (isPlaceholder(raw, nextChar)) { rec.placeholders++; totalPlaceholders++; continue; }

      const cited = raw.replace(TRAILING_PUNCT, '');
      if (cited !== raw) { rec.stripped++; totalStripped++; }

      const resolved = resolveTarget(cited);
      if (!fs.existsSync(resolved)) {
        const line = src.slice(0, m.index).split('\n').length;
        rec.broken.push({ line, cited: raw, resolved });
        totalBroken++;
      }
    }
    if (rec.cited) perFile.push(rec);
  }
}

// --- Report ----------------------------------------------------------------

console.log(`skillsRoot: ${skillsRoot}`);
console.log(`repoRoot:   ${repoRoot}`);
console.log(`flow:       ${FLOW.join(', ')}`);
console.log('');

for (const dir of missingSkills) console.error(`SKILL AUSENTE: ${dir}`);

const width = perFile.reduce((w, r) => Math.max(w, r.rel.length), 10);
for (const rec of perFile) {
  if (rec.readError) {
    console.log(`  ${rec.rel.padEnd(width)}  ERRO DE LEITURA: ${rec.readError}`);
    continue;
  }
  const bits = [`${rec.cited} cit.`];
  if (rec.placeholders) bits.push(`${rec.placeholders} placeholder(s)`);
  if (rec.stripped) bits.push(`${rec.stripped} pontuação removida`);
  bits.push(rec.broken.length ? `${rec.broken.length} QUEBRADO(S)` : 'ok');
  console.log(`  ${rec.rel.padEnd(width)}  ${bits.join(' · ')}`);
}

if (totalBroken) {
  console.log('');
  for (const rec of perFile) {
    for (const b of rec.broken || []) {
      console.error(`QUEBRADO ${rec.rel}:${b.line}  ${b.cited}  ->  ${b.resolved}`);
    }
  }
}

const checked = totalCitations - totalPlaceholders;
const counts = `${totalCitations} citação(ões), ${checked} verificada(s) no disco, `
  + `${totalPlaceholders} placeholder(s) ignorado(s), ${totalStripped} com pontuação removida`;

console.log('');
if (missingSkills.length) {
  console.log(`FALHA — ${missingSkills.length} skill(s) ausente(s) em ${skillsRoot}; ${counts}`);
  process.exit(1);
}
if (totalCitations === 0) {
  // A green run that checked nothing is a broken gate, not a clean one.
  console.log(`FALHA — nenhuma citação encontrada; padrão ou skillsRoot errado. ${counts}`);
  process.exit(1);
}
if (totalBroken) {
  console.log(`FALHA — ${totalBroken} path(s) quebrado(s). ${counts}`);
  process.exit(1);
}
console.log(`OK — todos os paths citados existem. ${counts}`);
process.exit(0);
