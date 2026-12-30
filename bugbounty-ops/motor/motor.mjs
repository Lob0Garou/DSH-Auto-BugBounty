// bugbounty-ops/motor/motor.mjs
// Trava de modelo do fluxo de bug bounty. Todo spawn de subagente (engine e
// swarm) passa provider+model explícitos lidos daqui. Spawn fora da trava é
// falha de sessão, não detalhe.
//
//   motor.mjs pin  --provider <p> --model <m>      grava a trava (abertura da campanha)
//   motor.mjs verify [--provider <p>] [--model <m>]  valida antes de cada onda/spawn
//       cada flag passada é cobrada sozinha: meia identidade não passa verde
//
// Exit codes: 0 ok · 3 sem trava · 4 malformada/uso inválido · 5 divergência
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const lockPath = process.env.MOTOR_LOCK_PATH || path.join(here, 'motor.json');

function readLock() {
  if (!fs.existsSync(lockPath)) return null;
  try { return JSON.parse(fs.readFileSync(lockPath, 'utf8')); }
  catch { return { malformed: true }; }
}

function cmdPin({ provider, model }) {
  if (!provider || !model) { console.error('pin exige --provider e --model'); return 4; }
  const lock = {
    provider, model,
    pinnedAt: new Date().toISOString(),
    pinnedBy: process.env.DSH_SESSION_ID || 'operator',
  };
  fs.mkdirSync(path.dirname(lockPath), { recursive: true });
  fs.writeFileSync(lockPath, JSON.stringify(lock, null, 2) + '\n');
  console.log(`trava gravada: ${provider}/${model} em ${lockPath}`);
  return 0;
}

function cmdVerify({ provider, model }) {
  const lock = readLock();
  if (!lock) { console.error('sem trava: rode motor.mjs pin --provider <p> --model <m>'); return 3; }
  if (lock.malformed || !lock.provider || !lock.model || !Date.parse(lock.pinnedAt)) {
    console.error(`trava malformada em ${lockPath}: apague e faça pin de novo`);
    return 4;
  }
  console.log(`trava: ${lock.provider}/${lock.model} (pin ${lock.pinnedAt} por ${lock.pinnedBy})`);
  // Per-field enforcement: a caller that supplies only half the identity is
  // still checked on that half. Both flags absent means "report the lock", not
  // "enforce", so verify with no flags stays exit 0.
  const mismatch = [];
  if (provider && provider !== lock.provider) mismatch.push(`provider ${provider} ≠ ${lock.provider}`);
  if (model && model !== lock.model) mismatch.push(`model ${model} ≠ ${lock.model}`);
  if (mismatch.length) {
    console.error(`divergência: ${mismatch.join('; ')} — spawn abortado`);
    return 5;
  }
  return 0;
}

const [cmd, ...rest] = process.argv.slice(2);
const args = {};
for (let i = 0; i < rest.length; i++) {
  if (rest[i].startsWith('--')) args[rest[i].slice(2)] = (rest[i + 1] && !rest[i + 1].startsWith('--')) ? rest[++i] : true;
}
const actions = { pin: cmdPin, verify: cmdVerify };
if (!actions[cmd]) { console.error('uso: motor.mjs pin|verify [--provider <p>] [--model <m>]'); process.exit(4); }
process.exit(actions[cmd](args));
