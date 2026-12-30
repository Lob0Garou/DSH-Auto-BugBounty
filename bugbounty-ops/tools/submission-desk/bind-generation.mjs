#!/usr/bin/env node
// Writes the `SUBMITS/<key>.md.generation.json` binding that `promote` requires.
//
// Why this exists: `promoteToSubmits` refuses a draft without a generation record whose
// `sourceDigests` all still hash to the files on disk, and nothing in the repository ever
// wrote one. `emitSubmits` in `esteira/lib/submits.mjs` creates the draft but no binding,
// so every engine-generated draft was permanently unpromotable. This closes that gap by
// computing the record from the real files rather than asserting it: every digest below is
// read from disk at write time, and `promote` re-verifies each one before it will accept the
// draft. A changed source therefore invalidates the binding exactly as it should.
//
// Usage:
//   node bind-generation.mjs --engagement <dir> --key <submit-key> \
//        --case <caseDir> --revision <id> [--label <text>]
//
// The digest recorded as `inputDigest` is the canonical hash of the revision input, so the
// binding names one exact reviewed revision rather than "whatever the draft said".

import fs from 'node:fs';
import path from 'node:path';
import { sha256, canonical, readCase, readRevision, inventorySources, confined, realpath } from './case.mjs';

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 2) {
    const key = argv[i]?.replace(/^--/, '');
    if (!key || !argv[i]?.startsWith('--') || argv[i + 1] === undefined) throw new Error('Invalid arguments');
    out[key] = argv[i + 1];
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
for (const required of ['engagement', 'key', 'case']) {
  if (!args[required]) throw new Error(`Missing --${required}`);
}
if (!/^[a-z0-9][a-z0-9-]{0,47}$/.test(args.key)) throw new Error('Unsafe submit key');
if (!path.isAbsolute(args.engagement) || !path.isAbsolute(args.case)) throw new Error('Absolute paths required');

const c = readCase(args.case);
const root = realpath(args.engagement);
if (realpath(c.engagementDir) !== root) throw new Error('Case belongs to a different engagement');
const revisionId = args.revision || c.revisionId;
const revision = readRevision(c.caseDir, revisionId);

const documentPath = confined(root, `SUBMITS/${args.key}.md`);
if (!fs.existsSync(documentPath)) throw new Error('Draft must exist before it can be bound');
const generationPath = documentPath + '.generation.json';
if (fs.existsSync(generationPath)) throw new Error('Binding exists; remove it deliberately if the draft was regenerated');

// Every source the revision depends on, by absolute path with its live digest.
const inv = inventorySources(revision.input);
const sourceDigests = inv.sources
  .map(({ id, path: p, kind, digest, semanticDigest }) => ({ id, path: p, kind, digest, ...(semanticDigest ? {semanticDigest} : {}) }))
  .sort((a, b) => a.path.localeCompare(b.path));
if (!sourceDigests.length) throw new Error('Revision declares no sources');

const record = {
  schema: 'submit-generation/v1',
  key: args.key,
  caseDir: c.caseDir,
  revisionId,
  findingId: c.findingId,
  platform: c.platform,
  programUrl: c.programUrl,
  inputDigest: sha256(canonical(revision.input)),
  documentDigest: sha256(fs.readFileSync(documentPath)),
  sourceDigests,
  boundAt: new Date().toISOString(),
  label: args.label || null,
};

// Refuse to bind a source that vanished between inventory and write.
for (const s of record.sourceDigests) {
  if (sha256(fs.readFileSync(s.path)) !== s.digest) throw new Error(`Source changed during binding: ${s.path}`);
}

fs.writeFileSync(generationPath, JSON.stringify(record, null, 2) + '\n');
process.stdout.write(JSON.stringify({
  generationPath,
  inputDigest: record.inputDigest,
  documentDigest: record.documentDigest,
  sources: record.sourceDigests.length,
}, null, 2) + '\n');
