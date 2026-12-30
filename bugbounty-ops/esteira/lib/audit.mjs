// Auditoria: a skill revisando a si mesma.
//
// Cada invariante aqui ja' foi violada em um engajamento real, e a violacao NUNCA
// apareceu como erro: o STATUS ficou plausivel, o processo ficou vivo, e o
// operador recebeu "objetivo atingido" para um achado que o mesmo ciclo marcava
// SEGURAR. Regra em prosa nao segura isso — este modulo segura, porque devolve
// falha e o `ctl.mjs audit` sai != 0.
//
// Funcao pura sobre (state, arquivos em disco). Sem rede, sem relogio global —
// `agora` entra por parametro para o teste poder fingir o tempo.
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_MIN, parseTier } from './severity.mjs';
import { closesObjective, objectiveState } from './engagement.mjs';
import { hydrateGates } from './hydrate.mjs';

/**
 * Recalcula o gate de cada candidato a partir do artefato, sem tocar no objeto
 * recebido. A auditoria tem que olhar a PROVA — se ela lesse o campo gravado,
 * herdaria o mesmo ponto cego que existe para encontrar.
 */
function comGateDaProva(state, slug) {
  const copia = JSON.parse(JSON.stringify(state));
  hydrateGates(copia);
  return copia.targets?.[slug]?.candidates || [];
}

/**
 * @param {object} st estado carregado do disco
 * @param {object} ctx {slug, dir, min, submit, state, heartbeat, specs[], vivo(pid)}
 * @returns {{falhas: string[], ok: string[], exit: number}}
 */
export function auditState(st, ctx) {
  const slug = ctx.slug;
  const min = parseTier(ctx.min) || DEFAULT_MIN;
  const falhas = [];
  const ok = [];
  const cands = st?.targets?.[slug]?.candidates || [];
  const candsFonte = comGateDaProva(st, slug);

  // A1 — o status declarado tem que seguir o objetivo calculado, e o objetivo
  // inclui o gate de impacto. Foi esta a incoerencia que produziu o "ATINGIDO"
  // falso: STATUS fechando contra o rotulo do juiz.
  const metDeclarado = st?.status === 'objetivo-atingido';
  const fecha = objectiveState(st, min).met;
  if (metDeclarado && !fecha) {
    falhas.push(`A1 OBJETIVO diz ATINGIDO mas nenhum candidato fecha (proven + ≥${min} + gate access). Estado: ${st.status}`);
  } else ok.push(`A1 objetivo ${metDeclarado ? 'atingido' : 'aberto'} coerente (${cands.length} candidato(s))`);

  // A2 — nao basta "tem campo": o campo tem que CONCORDAR com o artefato. Um
  // processo antigo gravou gate, e um processo vivo com copia em memoria
  // sobrescreve o disco no ciclo seguinte; auditoria que so' olha presenca do
  // campo herda o mesmo ponto cego.
  const semGate = [];
  const divergentes = [];
  cands.forEach((c, i) => {
    const fonte = candsFonte[i];
    if (!c.gate) semGate.push(c.id || c.hypothesis);
    else if (fonte && (c.gate.level !== fonte.gate.level || c.gate.access !== fonte.gate.access)) {
      divergentes.push(`${c.id || c.hypothesis} (gravado ${c.gate.level}, artefato ${fonte.gate.level})`);
    }
  });
  if (semGate.length) falhas.push(`A2 ${semGate.length} candidato(s) sem gate de impacto gravado: ${semGate.join(', ')}`);
  if (divergentes.length) falhas.push(`A2 gate gravado diverge do artefato em ${divergentes.length}: ${divergentes.join('; ')} — o resultado da prova manda`);
  if (!semGate.length && !divergentes.length) ok.push('A2 gate de todo candidato confere com o artefato');

  // A3 — documento barrado pelo gate nao pode estar na fila de envio. Documento
  // que pede tier sem 2xx e' overclaim e vira N/A na plataforma.
  try {
    const idx = fs.existsSync(ctx.submit) ? fs.readFileSync(ctx.submit, 'utf8') : '';
    const linhasNovo = idx.split('\n').filter((l) => /\bnovo\b/.test(l) && !/SEGURAR/.test(l));
    const barrados = candsFonte.filter((c) => c.verdict === 'proven' && c.gate?.access !== true);
    let achou = false;
    for (const c of barrados) {
      const id = c.id || '';
      if (id && linhasNovo.some((l) => l.includes(id))) {
        falhas.push(`A3 \`${id}\` esta como \`novo\` no INDEX mas o gate e' ${c.gate?.level || 'ausente'} (sem 2xx) — deveria ser SEGURAR`);
        achou = true;
      }
    }
    if (!achou) ok.push('A3 INDEX nao promove documento barrado pelo gate');
  } catch { ok.push('A3 INDEX ausente (nada emitido)'); }

  // A4 — "viva e parada" e' o modo de falha mais caro: o processo responde ao
  // heartbeat, o STATUS e' plausivel, e nada acontece. Exige degrau de escalada
  // acima de `observar` depois de 3 ciclos no mesmo bloqueio.
  if (ctx.vivo) {
    const stall = st?.targets?.[slug]?.stall || {};
    const degrau = stall.degrau?.id || 'observar';
    if (degrau === 'observar' && (stall.ciclos || 0) >= 3) {
      falhas.push(`A4 VIVA e travada: ${stall.ciclos} ciclos em \`${stall.key}\` no degrau \`observar\` — ler IMPASSE.md e executar a acao`);
    } else ok.push(`A4 viva (pid ${ctx.vivo}), impasse \`${stall.key || '—'}\` degrau \`${degrau}\` (${stall.ciclos || 0} ciclo(s))`);
  } else if (st?.status === 'ativo' && !(ctx.stop && fs.existsSync(ctx.stop))) {
    falhas.push('A4 processo morto com objetivo ABERTO e sem STOP — religar com `ctl.mjs start`');
  } else ok.push('A4 processo parado de forma explicita');

  // A5 — spec sem tier produz `proven` que nunca fecha o objetivo, e o operador
  // caca contra um alvo que nao pode fechar.
  const semTier = [];
  for (const f of ctx.specs || []) {
    try {
      const s = JSON.parse(fs.readFileSync(path.join(ctx.scriptsDir, f), 'utf8'));
      if (!parseTier(s.severity) && !parseTier(s.vrt)) semTier.push(f);
    } catch { /* spec ilegivel e' outro erro, nao este */ }
  }
  if (semTier.length) falhas.push(`A5 spec(s) sem severity: ${semTier.join(', ')} — proven delas nunca fecha o objetivo`);
  else ok.push(`A5 ${(ctx.specs || []).length} spec(s) com severidade declarada`);

  return { falhas, ok, exit: falhas.length ? 1 : 0 };
}
