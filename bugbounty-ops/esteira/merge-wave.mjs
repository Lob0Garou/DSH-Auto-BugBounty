// merge-wave — CLI for lib/merge-wave.mjs.
//
//   node bugbounty-ops/esteira/merge-wave.mjs <slug> <waveNumber> [--dry-run]
//
// Glob `swarm/wave<N>-*.json`, verify the model/route declaration against the
// lock the same way check-waves.mjs does, then append accepted rows to
// state/{hypotheses,findings,intel}.jsonl. Refused files are named on stderr and
// make the run exit non-zero: a refused wave did not count.
//
// Exit: 0 merged (or nothing to do), 1 refused files / bad wave JSON,
//       3 missing lock, 4 invalid usage.

import fs from 'node:fs';
import path from 'node:path';
import { mergeWave } from './lib/merge-wave.mjs';
import { resolveEngagementDir, engagementArtifactFiles } from '../lib/engagement-paths.mjs';

const root = process.cwd();

function usage(msg) {
  if (msg) console.error(msg);
  console.error('uso: node bugbounty-ops/esteira/merge-wave.mjs <slug> <waveNumber> [--dry-run]');
  process.exit(4);
}

const argv = process.argv.slice(2);
const positional = [];
let dryRun = false;
for (const arg of argv) {
  if (arg === '--dry-run') dryRun = true;
  else if (arg.startsWith('-')) usage(`argumento desconhecido: ${arg}`);
  else positional.push(arg);
}
const [slug, waveArg] = positional;
if (!slug || !/^[a-z0-9][a-z0-9._-]*$/i.test(slug)) usage('slug invalido');
const wave = Number(waveArg);
if (!Number.isInteger(wave) || wave < 0) usage('waveNumber deve ser inteiro >= 0');

const lockPath = path.join(root, 'bugbounty-ops', 'motor', 'motor.json');
let lock = null;
try { lock = JSON.parse(fs.readFileSync(lockPath, 'utf8')); } catch { /* ausente ou ilegivel */ }
if (!lock || (lock.mode !== 'inherit-chat' && (!lock.provider || !lock.model))) {
  console.error(`sem trava de modelo em ${lockPath} — rode motor.mjs pin antes de abrir onda`);
  process.exit(3);
}
const lockLabel = lock.mode === 'inherit-chat' ? 'inherit-chat' : `${lock.provider}/${lock.model}`;

const engagementDir = resolveEngagementDir(slug, { root });
const files = engagementArtifactFiles(slug, 'swarm', { root })
  .filter((file) => new RegExp(`^wave${wave}-.+\\.json$`).test(path.basename(file)));

console.log(`trava: ${lockLabel}`);
console.log(`engagement: ${engagementDir}`);
console.log(`onda ${wave}: ${files.length} arquivo(s)`);

if (!files.length) {
  console.log(`nada a mesclar — nenhum swarm/wave${wave}-*.json`);
  process.exit(0);
}

let result;
try {
  result = mergeWave({ engagementDir, files, lock, slug, wave, dryRun });
} catch (error) {
  console.error(`FALHA ${error.message}`);
  process.exit(1);
}

console.log(`arquivos: ${result.files} · recusados: ${result.refused} · duplicados ignorados: ${result.skipped}`);
console.log(`novos: hipoteses=${result.added.hypotheses} findings=${result.added.findings} intel=${result.added.intel}${dryRun ? ' (dry-run)' : ''}`);
for (const refusal of result.refusals) console.error(`RECUSADO ${refusal.reason}`);

if (result.refused > 0) process.exit(1);
