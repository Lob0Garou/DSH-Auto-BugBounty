import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

export function readLoop(dir) {
  const file = path.join(dir, 'loop.json');
  if (!fs.existsSync(file)) return null;
  let state;
  try { state = JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch { throw new Error('Invalid loop.json; preserve and recover the existing checkpoint'); }
  if (!state || typeof state !== 'object' || Array.isArray(state)) throw new Error('Invalid loop state');
  return state;
}

export function saveLoop(dir, state) {
  const lockPath = path.join(dir, 'loop.write-lock');
  let lock;
  const deadline = Date.now() + 2000;
  while (lock === undefined) {
    try { lock = fs.openSync(lockPath, 'wx'); }
    catch (error) {
      if (error.code !== 'EEXIST' || Date.now() >= deadline) throw new Error('Supervisor checkpoint is busy; preserve the existing write lock and retry');
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5);
    }
  }
  try {
  const atomic = (file, value) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const temporary = `${file}.${process.pid}.tmp`;
    fs.writeFileSync(temporary, JSON.stringify(value, null, 2) + '\n');
    fs.renameSync(temporary, file);
  };
  const current = readLoop(dir);
  // Delivery/results can be written by the owning session while the clock sleeps.
  // Never replace those monotonic handoff fields with an older in-memory copy.
  if (state.pendente && current?.pendente?.id === state.pendente.id) {
    for (const key of ['entregue_em', 'baseline_receipts', 'avaliado_em', 'resultado']) {
      if (current.pendente[key] !== undefined) {
        state.pendente[key] = current.pendente[key];
      }
    }
  }
  atomic(path.join(dir, 'loop.json'), state);
  const pending = state.pendente;
  const action = state.motivo === 'stop-do-operador' ? 'honor-stop'
    : state.motivo === 'piso-atingido' ? 'review-qualified-finding'
    : pending?.avaliado_em ? 'consume-outcome'
    : pending?.entregue_em ? 'evaluate-outcome'
    : pending ? 'deliver-intervention' : 'resume-observation';
  const supervisor = {
    schema: 'supervisao-next-action/v1', action, status: state.acao,
    pending_id: pending?.id || null, goal_id: state.goal_id || null,
    controller_session: state.controller_session || null,
    updated_at: state.updated_at || new Date().toISOString(),
  };
  const nextFile = path.join(dir, 'state', 'next_action');
  let previous = null;
  if (fs.existsSync(nextFile)) {
    const raw = fs.readFileSync(nextFile, 'utf8');
    try { previous = JSON.parse(raw); }
    catch { previous = { controller_checkpoint: raw }; }
    if (!previous || typeof previous !== 'object' || Array.isArray(previous)) previous = { controller_checkpoint: previous };
  }
  // Rich controller checkpoints keep their hypothesis, evidence, result and
  // prerequisites. The clock owns only its explicit supervisor namespace.
  atomic(nextFile, previous?.schema === 'supervisao-next-action/v1' || !previous
    ? { ...previous, ...supervisor, supervisor }
    : { ...previous, supervisor });
  } finally {
    fs.closeSync(lock);
    // This is the ephemeral lock created by this call, never engagement evidence.
    fs.unlinkSync(lockPath);
  }
}

export function processAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try { process.kill(pid, 0); return true; }
  catch (error) { return error.code === 'EPERM'; }
}

function inside(base, candidate) {
  const relative = path.relative(base, candidate);
  return relative === '' || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative));
}

// A progress receipt is an observation, never proof of goal completion. Goal proof
// is independently checked by cert(). Content, not path or mtime, defines novelty.
export function observedReceipt(dir, relative) {
  if (typeof relative !== 'string' || !relative || path.isAbsolute(relative) || /^[a-z]:/i.test(relative)) return null;
  try {
    const root = fs.realpathSync(dir);
    const receipt = fs.realpathSync(path.resolve(dir, relative));
    if (!inside(root, receipt)) return null;
    const requestFile = fs.realpathSync(path.join(receipt, 'request.txt'));
    const responseFile = fs.realpathSync(path.join(receipt, 'response.txt'));
    if (![requestFile, responseFile].every((file) => inside(root, file))) return null;
    const request = fs.readFileSync(requestFile, 'utf8');
    const response = fs.readFileSync(responseFile, 'utf8');
    const hasRequest = /(?:^|\n)\s*(?:GET|HEAD|POST|PUT|PATCH|DELETE|OPTIONS)\s+(?:https?:\/\/\S+|\/\S*)/i.test(request)
      || /\bcurl(?:\.exe)?\s[^\n]*https?:\/\/\S+/i.test(request);
    if (!hasRequest || !/(?:^|\n)\s*HTTP\/\d(?:\.\d)?\s+[1-5]\d\d\b/i.test(response)) return null;
    return { receipt: path.relative(root, receipt).split(path.sep).join('/'),
      digest: createHash('sha256').update(request).update('\0').update(response).digest('hex') };
  } catch { return null; }
}

export function observationDigests(dir) {
  const digests = new Set();
  const walk = (current) => {
    if (!fs.existsSync(current)) return;
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.isSymbolicLink()) continue;
      const full = path.join(current, entry.name);
      const observed = observedReceipt(dir, path.relative(dir, full));
      if (observed) digests.add(observed.digest);
      walk(full);
    }
  };
  for (const name of ['state', 'receipts', 'proofs']) walk(path.join(dir, name));
  return [...digests].sort();
}

export function markDelivered(dir, id, now = new Date().toISOString()) {
  const state = readLoop(dir);
  if (!state?.pendente || !id || state.pendente.id !== id) throw new Error('Delivery must match the pending intervention ID');
  if (state.pendente.avaliado_em) throw new Error('The pending intervention already has an evaluated outcome');
  if (!state.pendente.entregue_em) {
    state.pendente.entregue_em = now;
    state.pendente.baseline_receipts = observationDigests(dir);
    saveLoop(dir, state);
  }
  return state.pendente;
}

export function validateOutcome(dir, args) {
  const state = readLoop(dir);
  const pending = state?.pendente;
  if (!pending || !args.id || pending.id !== args.id) throw new Error('Outcome must match the pending intervention ID');
  if (!pending.entregue_em) throw new Error('Deliver the intervention before evaluating its outcome');
  if (pending.avaliado_em) throw new Error('The intervention outcome was already evaluated');
  if (!['avancou', 'repetiu', 'recuou', 'achado'].includes(args.verdict)) throw new Error('Invalid intervention verdict');
  if (!String(args.obs || '').trim()) throw new Error('An explicit outcome observation is required');
  let observed = null;
  if (['avancou', 'achado'].includes(args.verdict)) {
    observed = observedReceipt(dir, args.receipt);
    if (!observed) throw new Error('Progress requires a contained request/response receipt with HTTP status');
    if (!Array.isArray(pending.baseline_receipts) || pending.baseline_receipts.includes(observed.digest)) {
      throw new Error('Progress requires new observed content after delivery; prior receipts and mtime changes do not count');
    }
  }
  return { state, pending, observed };
}

// Recover a crash between the durable outcome append and the checkpoint write.
// Legacy fingerprint-generated verdicts have no v2 marker and cannot manufacture
// delivery or progress during migration.
export function reconcileOutcome(dir, state) {
  const pending = state?.pendente;
  if (!pending?.entregue_em || pending.avaliado_em) return false;
  const file = path.join(dir, 'intervencoes.jsonl');
  if (!fs.existsSync(file)) return false;
  const rows = fs.readFileSync(file, 'utf8').split(/\r?\n/).filter((line) => line.trim()).map((line) => JSON.parse(line));
  const outcome = [...rows].reverse().find((row) => row.event === 'fecha' && row.id === pending.id
    && row.outcome_schema === 'supervisao-outcome/v2' && row.delivered_at === pending.entregue_em);
  if (!outcome) return false;
  pending.avaliado_em = outcome.ts;
  pending.resultado = { verdict: outcome.verdict, obs: outcome.obs,
    ...(outcome.receipt ? { receipt: outcome.receipt, digest: outcome.digest } : {}) };
  saveLoop(dir, state);
  return true;
}
