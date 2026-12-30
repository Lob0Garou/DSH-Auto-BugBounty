// Hidratação do estado: o gate de impacto é derivado da PROVA, não guardado.
//
// Por que existe: guardar o gate no `state.json` e confiar nele falhou duas vezes
// na prática. Primeiro porque a engine antiga gravava candidato sem gate; depois
// porque um processo vivo tem cópia do estado em memória e sobrescreve o disco no
// ciclo seguinte — o backfill foi escrito e apagado em menos de um minuto pelo
// próprio supervisor.
//
// A regra que resolve: `result.json` é a fonte. Se o candidato tem artefato, o
// gate é recalculado a cada leitura de estado; o campo gravado é cache, nunca
// autoridade. Candidato sem artefato legível fica `no-proof` — que não fecha
// objetivo, que é o comportamento seguro.
import fs from 'node:fs';
import path from 'node:path';
import { classifyObservedImpact } from './impact-gate.mjs';

/** Lê o result.json de um artefato (arquivo ou diretório). null se ilegível. */
export function readResult(artifact) {
  if (!artifact) return null;
  let dir = artifact;
  try {
    if (fs.statSync(artifact).isFile()) dir = path.dirname(artifact);
  } catch { /* caminho sumido: tenta como diretório e deixa o try abaixo decidir */ }
  try {
    return JSON.parse(fs.readFileSync(path.join(dir, 'result.json'), 'utf8'));
  } catch {
    return null;
  }
}

/**
 * Recalcula `gate` de todo candidato a partir do artefato gravado.
 * Devolve quantos mudaram. Muta o objeto recebido — chamador decide persistir.
 */
export function hydrateGates(state) {
  let mudou = 0;
  for (const t of Object.values(state?.targets || {})) {
    for (const c of t.candidates || []) {
      const result = readResult(c.artifact);
      const gate = result
        ? classifyObservedImpact(result)
        : { level: 'no-proof', access: false, status: null, posStatus: null, reason: 'artefato ausente ou ilegivel' };
      if (!c.gate || c.gate.level !== gate.level || c.gate.access !== gate.access) mudou++;
      c.gate = gate;
    }
  }
  return mudou;
}

/**
 * O status declarado tem que seguir o objetivo calculado. Um `objetivo-atingido`
 * gravado que não fecha mais volta a `ativo` — senão a esteira dorme sobre um
 * achado que o gate barrou, e o STATUS continua dizendo ATINGIDO.
 * `closesObjective` chega por parâmetro para não criar ciclo de import.
 */
export function reconcileStatus(state, closes, min = 'P3') {
  const cands = state?.targets?.[state?.focus?.slug]?.candidates || [];
  const fecha = cands.some((c) => closes(c, min));
  if (!fecha && state.status === 'objetivo-atingido') {
    state.status = 'ativo';
    delete state.objective_at;
    return 'rebaixado';
  }
  return fecha ? 'fecha' : 'aberto';
}
