// Check each wave's declared model and route. Pinned locks can be compared
// against the declaration. Inherited chat has a route but no expected model.
//
//   node bugbounty-ops/motor/check-waves.mjs --target <slug>
//
// Exit: 0 valid declarations (or no waves), 1 invalid declarations,
//       3 missing lock, 4 invalid usage.

import fs from 'node:fs';
import path from 'node:path';
import { resolveEngagementPath, engagementArtifactFiles } from '../lib/engagement-paths.mjs';

const root = process.cwd();

function usage(msg) {
  if (msg) console.error(msg);
  console.error('uso: node bugbounty-ops/motor/check-waves.mjs --target <slug>');
  process.exit(4);
}

const argv = process.argv.slice(2);
let slug = null;
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === '--target') slug = argv[++i] ?? null;
  else usage(`argumento desconhecido: ${argv[i]}`);
}
if (!slug) usage('--target e obrigatorio');

// ---- a trava ---------------------------------------------------------------
const lockPath = path.join(root, 'bugbounty-ops', 'motor', 'motor.json');
let lock = null;
try { lock = JSON.parse(fs.readFileSync(lockPath, 'utf8')); } catch { /* ausente ou ilegivel */ }
if (!lock || (lock.mode !== 'inherit-chat' && (!lock.provider || !lock.model))) {
  console.error(`sem trava de modelo em ${lockPath} — rode motor.mjs pin antes de abrir onda`);
  process.exit(3);
}

// ---- as ondas --------------------------------------------------------------
if (!/^[a-z0-9][a-z0-9._-]*$/i.test(slug)) usage('invalid target slug');
const swarmDir = resolveEngagementPath(slug, 'swarm', { root });
const files = engagementArtifactFiles(slug, 'swarm', { root }).filter((file) => /^wave\d+-.+\.json$/.test(path.basename(file)));

const lockLabel = lock.mode === 'inherit-chat' ? 'inherit-chat' : `${lock.provider}/${lock.model}`;

if (!files.length) {
  console.log(`trava: ${lockLabel}`);
  console.log(`0 onda(s) registrada(s) em ${swarmDir} — nada a cobrar ainda`);
  process.exit(0);
}

const problems = [];
for (const file of files) {
  const name = path.basename(file);
  let wave = null;
  try { wave = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { problems.push(`${name}: JSON ilegivel`); continue; }
  if (typeof wave?.model !== 'string' || !wave.model.trim()) {
    problems.push(`${name}: sem campo \`model\` válido — declare um modelo não vazio`);
    continue;
  }
  if (wave.route === 'external-manual') continue;
  if (lock.mode === 'inherit-chat') {
    if (wave.route !== 'inherit-chat') problems.push(`${name}: rota declarada deve ser inherit-chat`);
    continue;
  }

  if (wave.model !== lock.model) {
    problems.push(`${name}: model ${wave.model} != trava ${lock.model}`);
  }
  // `provider` e opcional no arquivo; quando presente, tambem e' cobrado.
  if (wave.provider && wave.provider !== lock.provider) {
    problems.push(`${name}: provider ${wave.provider} != trava ${lock.provider}`);
  }
}

console.log(`trava: ${lockLabel}`);
console.log(`${files.length} onda(s) em ${swarmDir}`);
if (problems.length) {
  for (const p of problems) console.error(`FORA DA TRAVA ${p}`);
  console.error(`${problems.length} problema(s) nas declarações de rota ou modelo`);
  process.exit(1);
}
console.log('declarações de rota e modelo válidas');
