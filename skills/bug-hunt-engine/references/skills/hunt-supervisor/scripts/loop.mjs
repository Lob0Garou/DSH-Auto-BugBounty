#!/usr/bin/env node
// A local clock and durable handoff. The owning session delivers interventions,
// performs authorized work and records outcomes; this process never invokes an LLM.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { engDir, medir, diagnosticar, cert, nivelDevido, proximoId, log, verdict, CLASSE_TAREFA } from './supervisao.mjs';
import { readLoop, saveLoop, markDelivered, processAlive, reconcileOutcome } from './loop-state.mjs';

function parse(argv) {
  const [command, ...rest] = argv;
  const args = {};
  const allowed = new Set(['target', 'tree', 'interval', 'max-iter', 'piso', 'id',
    'motivo', 'verdict', 'obs', 'receipt', 'goal-id', 'controller-session']);
  for (let i = 0; i < rest.length; i += 2) {
    const key = rest[i]?.replace(/^--/, '');
    if (!rest[i]?.startsWith('--') || !allowed.has(key) || !rest[i + 1] || rest[i + 1].startsWith('--') || args[key]) {
      throw new Error('Unknown, duplicate or incomplete option: ' + rest[i]);
    }
    args[key] = rest[i + 1];
  }
  if (!['start', 'tick', 'status', 'entrega', 'resultado', 'stop'].includes(command)) {
    throw new Error('Usage: loop.mjs <start|tick|status|entrega|resultado|stop> --target <slug> [--tree manual|esteira] [--piso P2]');
  }
  if (!args.target || !/^[a-z0-9][a-z0-9._-]*$/i.test(args.target)) throw new Error('A valid --target is required');
  return { command, args };
}

function resolvePinned(args) {
  const chosen = engDir(args.target, args.tree || 'auto');
  let state = readLoop(chosen.dir);
  // A previous checkpoint is authoritative even if the other tree has newer files.
  if (!args.tree || args.tree === 'auto') {
    const alternatives = [chosen, chosen.outra].filter(Boolean);
    const bound = alternatives.map((entry) => ({ ...entry, state: readLoop(entry.dir) }))
      .filter((entry) => entry.state);
    if (bound.length > 1) throw new Error('Multiple supervisor checkpoints exist; choose --tree explicitly');
    if (bound.length) {
      const selected = bound[0];
      const tree = selected.state.tree || selected.state.arvore || selected.tree;
      const pinned = engDir(args.target, tree);
      if (pinned.dir !== selected.dir) throw new Error('Stored tree does not match the checkpoint directory');
      return { ...pinned, state: selected.state };
    }
  }
  const storedTree = state?.tree || state?.arvore;
  if (storedTree && storedTree !== chosen.tree) throw new Error('Explicit tree conflicts with the persisted checkpoint');
  if (args.tree && args.tree !== 'auto' && !state && chosen.outra) {
    const other = readLoop(chosen.outra.dir);
    if (other) throw new Error('Explicit tree conflicts with the persisted checkpoint in the other directory');
  }
  return { ...chosen, state };
}

function appendLog(dir, message) {
  fs.appendFileSync(path.join(dir, 'loop.log'), new Date().toISOString() + ' ' + message + '\n');
}

function stopPresent(dir) { return fs.existsSync(path.join(dir, 'STOP')); }

function finish(dir, state, reason, detail = '', checkpoint = false) {
  state.acao = checkpoint ? 'checkpoint' : 'parada';
  state.motivo = reason;
  state.pid = null;
  state.updated_at = new Date().toISOString();
  saveLoop(dir, state);
  if (!checkpoint) fs.writeFileSync(path.join(dir, 'PARADA.md'),
    '# SUPERVISOR STOP\n\nReason: ' + reason + '\n' + detail + '\n');
  appendLog(dir, reason + (detail ? ' ' + detail : ''));
  console.log(JSON.stringify({ status: state.acao, reason, pending: state.pendente?.id || null }));
  return reason;
}

function intervene(dir, state, measured, diagnosis) {
  const level = nivelDevido(dir, diagnosis.classe);
  const id = proximoId(dir);
  const task = CLASSE_TAREFA[diagnosis.classe] || 'Collect one scoped discriminating observation with its control.';
  fs.writeFileSync(path.join(dir, 'INTERVENCAO.md'),
    '# INTERVENTION ' + id + '\n\nClass: ' + diagnosis.classe + '\nLevel: ' + level.nivel
    + '\nEvidence: ' + diagnosis.prova + '\nTask: ' + task
    + '\n\nThe owning session must deliver this instruction, perform the authorized test and record an explicit outcome.'
    + '\n\n1. FACT: supply the exact agent conclusion being evaluated.'
    + '\n2. CONTRADICTION: ' + diagnosis.prova
    + '\n3. NEW AXIS: name the target-specific discriminator and its control.'
    + '\n4. TASK: ' + task
    + '\n5. CONDITION: record the measured result, or preserve the blocker and choose the next discriminating angle.'
    + '\nA new filename, heartbeat, ledger count or mtime is not progress. STOP always takes precedence.'
    + '\nThe configured severity floor is ' + state.piso + '; cert checks qualified evidence independently.\n');
  log({ target: state.alvo, tree: state.tree, class: diagnosis.classe, level: level.nivel,
    id, contra: diagnosis.prova, tarefa: task, expect: 'Explicit outcome with a new observed request/response receipt for progress.' });
  state.pendente = { id, classe: diagnosis.classe, nivel: level.nivel, arquivo: 'INTERVENCAO.md',
    criado_em: new Date().toISOString(), hip: measured.baixos?.[0]?.id || null };
  saveLoop(dir, state);
  appendLog(dir, 'PENDING ' + id + ' ' + diagnosis.classe + '/' + level.nivel);
  console.log(JSON.stringify({ action: 'deliver-intervention', id, file: path.join(dir, 'INTERVENCAO.md') }));
}

// One bounded observation. It never invents delivery or evaluates an outcome from a fingerprint.
export function supervisorTick(dir, state) {
  if (stopPresent(dir)) return finish(dir, state, 'stop-do-operador', 'STOP file present');
  const measured = medir(state.alvo, state.tree);
  state.iter = Number(state.iter || 0) + 1;
  state.updated_at = new Date().toISOString();
  saveLoop(dir, state);
  // STOP wins even if it arrived while state was being inspected.
  if (stopPresent(dir)) return finish(dir, state, 'stop-do-operador', 'STOP file present');
  const qualification = cert(measured, state.piso);
  if (qualification.atinge) return finish(dir, state, 'piso-atingido', qualification.prova.join(' | '));
  if (state.pendente) {
    reconcileOutcome(dir, state);
    if (state.pendente.avaliado_em) {
      state.ultima_intervencao = state.pendente;
      state.pendente = null;
      saveLoop(dir, state);
      appendLog(dir, 'OUTCOME-CONSUMED ' + state.ultima_intervencao.id);
      return 'outcome-consumed';
    }
    // Reconcile an explicit result recorded by the companion verdict CLI.
    const fresh = readLoop(dir);
    if (fresh?.pendente?.id === state.pendente.id) state.pendente = fresh.pendente;
    return state.pendente.entregue_em ? 'await-outcome' : 'await-delivery';
  }
  const diagnoses = diagnosticar(measured).filter((entry) => entry.classe !== 'H-CERT');
  const available = diagnoses.filter((entry) => nivelDevido(dir, entry.classe).falhas < 3);
  if (!available.length) {
    appendLog(dir, 'OBSERVE ' + state.iter + (diagnoses.length ? ' reallocation-required' : ' no-proven-diagnosis'));
    if (diagnoses.length) fs.writeFileSync(path.join(dir, 'REALOCAR.md'),
      '# REALLOCATION CHECKPOINT\n\nThree failed interventions in the available class. The owning session must change the evidence-backed angle.\n');
    return diagnoses.length ? 'reallocation-required' : 'observe';
  }
  intervene(dir, state, measured, available[0]);
  return 'intervention-created';
}

async function waitInterruptibly(dir, milliseconds) {
  const until = Date.now() + milliseconds;
  while (Date.now() < until) {
    if (stopPresent(dir)) return;
    fs.writeFileSync(path.join(dir, 'loop.heartbeat'), String(Date.now()));
    await new Promise((resolve) => setTimeout(resolve, Math.min(100, until - Date.now())));
  }
}

export async function main(argv = process.argv.slice(2)) {
  const { command, args } = parse(argv);
  // Recording STOP must remain possible even if the existing checkpoint is corrupt.
  if (command === 'stop') {
    let chosen;
    try { chosen = resolvePinned(args); }
    catch (error) {
      if (!/Invalid loop/.test(error.message)) throw error;
      chosen = engDir(args.target, args.tree || 'auto');
    }
    fs.writeFileSync(path.join(chosen.dir, 'STOP'), (args.motivo || 'STOP do operador') + '\n');
    try {
      const previous = readLoop(chosen.dir) || { schema: 'supervisao-loop/v2', alvo: args.target,
        tree: chosen.tree, iter: 0, pendente: null };
      return finish(chosen.dir, previous, 'stop-do-operador', args.motivo || 'STOP do operador');
    } catch (error) {
      console.log('STOP recorded; existing checkpoint preserved: ' + error.message);
      return 'stop-do-operador';
    }
  }
  const located = resolvePinned(args);
  const dir = located.dir;
  let state = located.state;
  if (command === 'status') {
    const qualification = cert(medir(args.target, located.tree), args.piso || state?.piso || 'P2');
    const result = { ...state, alive: processAlive(state?.pid), qualification };
    console.log(JSON.stringify(result, null, 2));
    return result;
  }
  if (command === 'entrega') {
    const pending = markDelivered(dir, args.id);
    appendLog(dir, 'DELIVERED ' + pending.id);
    console.log(JSON.stringify({ action: 'evaluate-outcome', id: pending.id }));
    return pending;
  }
  if (command === 'resultado') {
    return verdict({ target: args.target, tree: located.tree, id: args.id,
      verdict: args.verdict, obs: args.obs, receipt: args.receipt });
  }
  if (state?.acao === 'rodando' && processAlive(state.pid)) throw new Error('A supervisor process is already alive for this checkpoint');
  const runnerStateFile = path.join(dir, 'state.json');
  let runnerFloor = null;
  if (fs.existsSync(runnerStateFile)) {
    let runnerState;
    try { runnerState = JSON.parse(fs.readFileSync(runnerStateFile, 'utf8')); }
    catch { throw new Error('Invalid runner state; cannot infer the agreed severity floor'); }
    runnerFloor = runnerState?.focus?.min || null;
  }
  if (args.piso && state?.piso && args.piso.toUpperCase() !== state.piso) throw new Error('Explicit severity floor conflicts with the persisted checkpoint');
  const floor = (args.piso || state?.piso || runnerFloor || 'P2').toUpperCase();
  if (runnerFloor && String(runnerFloor).toUpperCase() !== floor) throw new Error('Supervisor severity floor conflicts with the runner checkpoint');
  if (!/^P[1-5]$/.test(floor)) throw new Error('--piso must be P1 through P5');
  const interval = Number(args.interval || state?.intervalo || 20);
  const maximum = Number(args['max-iter'] ?? 0);
  if (!Number.isFinite(interval) || interval <= 0 || !Number.isInteger(maximum) || maximum < 0) throw new Error('Invalid interval or iteration bound');
  for (const [flag, key] of [['goal-id', 'goal_id'], ['controller-session', 'controller_session']]) {
    if (args[flag] && state?.[key] && args[flag] !== state[key]) throw new Error('Explicit ' + flag + ' conflicts with the persisted binding');
  }
  state = { ...state, schema: 'supervisao-loop/v2', alvo: args.target, tree: located.tree,
    acao: 'rodando', pid: process.pid, inicio: state?.inicio || new Date().toISOString(),
    updated_at: new Date().toISOString(), iter: Number(state?.iter || 0), piso: floor,
    intervalo: interval, max_iter: maximum, pendente: state?.pendente || null,
    ...(args['goal-id'] ? { goal_id: args['goal-id'] } : {}),
    ...(args['controller-session'] ? { controller_session: args['controller-session'] } : {}) };
  // A resumed active checkpoint must not carry a stale terminal reason.
  state.motivo = null;
  saveLoop(dir, state);
  appendLog(dir, 'RESUME piso=' + floor + ' tree=' + state.tree + ' iter=' + state.iter);
  const bound = command === 'tick' ? 1 : maximum;
  let completedTicks = 0;
  for (;;) {
    const result = supervisorTick(dir, state);
    if (['stop-do-operador', 'piso-atingido'].includes(result)) return result;
    completedTicks++;
    if (bound > 0 && completedTicks >= bound) return finish(dir, state, 'iteration-checkpoint', result, true);
    await waitInterruptibly(dir, interval * 1000);
    // Read controller delivery/results instead of overwriting them from a stale in-memory copy.
    state = readLoop(dir);
    if (!state) throw new Error('The active supervisor checkpoint disappeared');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((error) => { console.error(error.message); process.exitCode = 2; });
}
