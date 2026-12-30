// `preflight` — o gate de estagio da cadeia. Cada etapa pergunta ao disco se a
// anterior terminou, e o exit code e' a resposta.
//
// O problema que isto resolve, medido em 11 engajamentos reais: 10 tinham
// `state/` vazio e o unico com trilha parou em hipotese sem `findings.jsonl`.
// A esteira comecava a rodar contra um `state/` que nao existia, e "sem achado"
// era lido como "nada aqui" em vez de "a trilha nao terminou".
//
// Nao roda request, nao promove achado, nao escreve no engajamento. So' le.
//
//   node ctl.mjs preflight --target <slug>              checa a cadeia inteira
//   node ctl.mjs preflight --target <slug> --stage motor so' a trava de modelo (motor.json)
//   node ctl.mjs preflight --target <slug> --stage hunt  so' o que a Shadow Hunt exige
//   node ctl.mjs preflight --target <slug> --stage proof so' o que a ProofRail exige
//   node ctl.mjs preflight --target <slug> --stage submit so' o que o gate exige

import fs from 'node:fs';
import path from 'node:path';
import { inspectScope, engagementDir, readFocus } from './engagement.mjs';
import { huntStateDirs } from './pauta.mjs';
import { readJsonl, classOf } from './bridge.mjs';
import { resolveEngagementPath, resolveEngagementDir, engagementArtifactFiles } from '../../lib/engagement-paths.mjs';
import { executableSpec } from './specs.mjs';
import { listPromotedSubmits } from '../../tools/submission-desk/promote.mjs';

/**
 * O escopo deste engajamento, sem depender da fila.
 *
 * `buildQueue` enumera a partir das campanhas do kit, entao um alvo recem-ingerido
 * nao aparece nela e o preflight dizia "sem escopo" para um escopo recem-anexado.
 * O `focus.json` que o `ingest` escreve e' a fonte direta.
 */
export function scopeFor(estDir, slug, fallback = null) {
  const focus = readFocus(engagementDir(estDir, slug));
  const dir = focus?.scopeDir
    ? (path.isAbsolute(focus.scopeDir) ? focus.scopeDir : path.resolve(estDir, '..', '..', focus.scopeDir))
    : null;
  if (dir) {
    try { return JSON.parse(fs.readFileSync(path.join(dir, 'scope.json'), 'utf8')); } catch { /* cai no fallback */ }
  }
  return fallback;
}

/** Exit codes. Sao a interface: cada um nomeia uma acao, nao um erro. */
export const EXIT = {
  OK: 0,
  NO_SCOPE: 2,        // sem escopo, escopo ilegivel ou captura vencida
  NO_STATE: 3,        // state/ vazio: a Shadow Hunt nao rodou
  TRAIL_OPEN: 4,      // hipotese sem findings.jsonl: a trilha nao terminou
  NO_RECEIPT: 5,      // finding sem receipt: lacuna de evidencia
  NO_SPEC: 6,         // sem spec: a pauta nao rodou
  NO_SUBMIT: 7,       // sem entrada em SUBMITS/: nada a submeter
  NO_LOCK: 8,         // sem trava de modelo (motor.json): spawn fora da politica
  NO_TARGET: 9,       // sem target.json: o motor nao tem alvo, so' um slug solto
  INVALID_ANGLES: 10, // state/angles.json ausente ou com <3 angulos completos
};

const PROBE_VERB_RE = /^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\s+\S+/i;

/** Valida `state/angles.json` mecanicamente (>= 3 angulos executaveis). */
export function inspectAngles(stateDir, { minAngles = 3 } = {}) {
  const file = path.join(stateDir, 'angles.json');
  if (!fs.existsSync(file)) {
    return { exists: false, file, count: 0, valid: 0, ok: false, problems: ['state/angles.json ausente'], angles: [] };
  }
  let raw;
  try { raw = JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (e) {
    return { exists: true, file, count: 0, valid: 0, ok: false, problems: [`angles.json ilegivel: ${e.message}`], angles: [] };
  }
  const list = Array.isArray(raw) ? raw : (Array.isArray(raw?.angles) ? raw.angles : null);
  if (!list) {
    return { exists: true, file, count: 0, valid: 0, ok: false, problems: ['angles.json precisa ser array ou { angles: [...] }'], angles: [] };
  }
  const problems = [];
  const seenIds = new Set();
  let valid = 0;
  list.forEach((a, idx) => {
    const label = a?.angle_id || `#${idx + 1}`;
    const itemProblems = [];
    if (!a || typeof a !== 'object') itemProblems.push('objeto invalido');
    else {
      if (!String(a.angle_id || '').trim()) itemProblems.push('sem angle_id');
      else if (seenIds.has(a.angle_id)) itemProblems.push(`angle_id duplicado (${a.angle_id})`);
      else seenIds.add(a.angle_id);
      if (!String(a.surface || '').trim()) itemProblems.push('sem surface');
      if (!classOf({ class: a.class })) itemProblems.push(`classe fora das 37 (${a.class || 'vazia'})`);
      if (!PROBE_VERB_RE.test(String(a.proving_request || '').trim())) itemProblems.push('proving_request deve comecar com METODO URL');
      if (!String(a.expected_discriminator || '').trim()) itemProblems.push('sem expected_discriminator');
      if (!String(a.control || '').trim()) itemProblems.push('sem control');
      if (!String(a.stop_condition || '').trim()) itemProblems.push('sem stop_condition');
    }
    if (itemProblems.length) problems.push(`angulo ${label}: ${itemProblems.join(', ')}`);
    else valid++;
  });
  if (valid < minAngles) problems.push(`apenas ${valid} angulo(s) valido(s); minimo exigido: ${minAngles}`);
  return { exists: true, file, count: list.length, valid, ok: problems.length === 0, problems, angles: list };
}

export function inspectMethodsConsulted(stateDir) {
  const file = path.join(stateDir, 'methods_consulted.json');
  if (!fs.existsSync(file)) return { exists: false, file, count: 0, consultedAt: null };
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    const count = Array.isArray(data?.methods) ? data.methods.length : Number(data?.count || 0);
    return { exists: true, file, count, consultedAt: data?.consultedAt || null };
  } catch {
    return { exists: true, file, count: 0, consultedAt: null, invalid: true };
  }
}

// `motor` e' indice 0 de proposito: `blockerFor` compara `indexOf(b.stage) <= at`,
// entao o primeiro estagio e' pre-requisito de todos os outros. `target` entra em
// 1 porque o handoff do radar e' pre-requisito do escopo: sem alvo nao ha o que
// escopar. A ordem relativa dos quatro estagios originais nao muda.
const STAGES = ['motor', 'target', 'scope', 'hunt', 'proof', 'submit'];

/**
 * Le o estado da cadeia sem inventar nada. Cada campo e' o que existe em disco.
 * @returns {{blockers: Array<{code:number, stage:string, why:string, fix:string}>, facts:object}}
 */
export function inspectChain({ root, estDir, slug, scope, now = Date.now(), requireAngles = false }) {
  const blockers = [];
  const facts = { slug, modelLock: null, scope: null, state: null, angles: null, methodsConsulted: null, findings: null, receipts: 0, specs: 0, submits: 0 };

  // ---- trava de modelo: pre-requisito de qualquer execucao com subagentes ---
  // Antes do escopo: sem modelo fixado nao existe cacada, porque todo spawn roda
  // no provider/model de `motor.json`. Trava ausente e trava ilegivel sao o mesmo
  // veto com motivos diferentes — o operador precisa saber qual dos dois e'.
  const lockPath = path.join(root, 'bugbounty-ops', 'motor', 'motor.json');
  let lock = null;
  try { lock = JSON.parse(fs.readFileSync(lockPath, 'utf8')); } catch { /* ausente ou ilegivel */ }
  facts.modelLock = lock?.mode === 'inherit-chat' && Date.parse(lock.pinnedAt)
    ? { mode: 'inherit-chat', provider: 'chat', model: 'inherited', pinnedAt: lock.pinnedAt }
    : lock && lock.provider && lock.model && Date.parse(lock.pinnedAt)
    ? { provider: lock.provider, model: lock.model, pinnedAt: lock.pinnedAt }
    : null;
  if (!facts.modelLock) {
    blockers.push({
      code: EXIT.NO_LOCK, stage: 'motor',
      why: lock ? 'motor.json malformado (provider/model/pinnedAt ausentes)' : 'sem trava de modelo (motor.json ausente)',
      fix: 'node bugbounty-ops/motor/motor.mjs inherit   (ou motor.mjs pin --provider <p> --model <m>)',
    });
  }

  // ---- handoff do radar: de onde vem este alvo? --------------------------
  // `target.json` e' a UNICA entrada do motor. Sem ele existe um slug, nao um
  // alvo: nao se sabe a plataforma, o motivo da escolha nem as flags de
  // identidade — e o F2 nao tem contra o que preencher. A skill ja dizia isso em
  // prosa; aqui vira exit code, que e' a interface declarada do gate.
  //
  // Duas raizes convivem no repo: o radar escreve em `bugbounty-ops/engagements/`
  // e a esteira guarda o estado em `bugbounty-ops/esteira/engagements/`. Ler as
  // duas evita o alvo existir num lado e o gate dizer que nao existe.
  const targetCandidates = [resolveEngagementPath(slug, 'target.json', { root, estDir })];
  let target = null;
  let targetPath = null;
  for (const candidate of targetCandidates) {
    try { target = JSON.parse(fs.readFileSync(candidate, 'utf8')); targetPath = candidate; break; } catch { /* tenta a proxima */ }
  }
  facts.target = target && target.slug && target.platform
    ? { platform: target.platform, slug: target.slug, reason: target.reason ?? null, identity: target.identity ?? null }
    : null;
  if (!facts.target) {
    blockers.push({
      code: EXIT.NO_TARGET, stage: 'target',
      why: target ? 'target.json malformado (slug/platform ausentes)' : 'sem target.json: o motor nao tem alvo, so um slug solto',
      fix: `node bugbounty-ops/radar.mjs resolve <nome> --exec   (grava engagements/${slug}/target.json)`,
    });
  }

  // ---- estagio 1: escopo -------------------------------------------------
  if (!scope) {
    blockers.push({
      code: EXIT.NO_SCOPE, stage: 'scope',
      why: 'nenhum scope.json anexado a este engajamento',
      fix: `node bugbounty-ops/scope-first.mjs <plataforma> <slug> && node bugbounty-ops/esteira/ctl.mjs ingest bugbounty-ops/scopes/<plataforma>-<slug>/scope.json`,
    });
  } else {
    const v = inspectScope(scope, now);
    facts.scope = {
      ok: v.ok,
      capturedAt: scope.capturedAt || null,
      assets: (scope.assets || []).length,
      ageDays: Number.isFinite(Date.parse(scope.capturedAt))
        ? Math.floor((now - Date.parse(scope.capturedAt)) / 86400000) : null,
    };
    if (!v.ok) {
      blockers.push({
        code: EXIT.NO_SCOPE, stage: 'scope',
        why: v.problems.join('; '),
        fix: 'recapturar o escopo: escopo vencido ou incompleto nao autoriza nada',
      });
    }
  }

  // ---- estagio 2: a Shadow Hunt deixou sinal? ----------------------------
  const { dirs, shared } = huntStateDirs(root, slug, estDir);
  const stateFiles = {};
  let hypotheses = 0;
  let findings = 0;
  let receiptRows = 0;
  const loaded = new Set();
  for (const dir of dirs) {
    for (const name of ['hypotheses.jsonl', 'findings.jsonl']) {
      const f = path.join(dir, name);
      if (loaded.has(name) || !fs.existsSync(f)) continue;
      loaded.add(name);
      const r = readJsonl(f);
      stateFiles[name] = (stateFiles[name] || 0) + r.rows.length;
      if (name === 'hypotheses.jsonl') hypotheses += r.rows.length;
      if (name === 'findings.jsonl') {
        findings += r.rows.length;
        // Receipt e' o que separa ACHADO de hipotese. Sem ele a linha existe e
        // nao prova nada — e' o estado exato do unico engajamento com trilha.
        receiptRows += r.rows.filter((x) => String(x.receipt || x.prova || x.evidence || '').trim()).length;
      }
    }
  }
  facts.state = { dirs: dirs.length, shared, files: stateFiles, hypotheses, findings, withReceipt: receiptRows };

  // Sinal do `state/` compartilhado nao e' sinal deste alvo. Ele fica nos fatos
  // para a tabela mostrar o que existe em disco, mas nao alimenta os estagios
  // seguintes: contar finding de outro programa como "ha finding" fazia o
  // preflight cobrar spec (exit 6) para um alvo que nunca cacou nada.
  const ownHypotheses = shared ? 0 : hypotheses;
  const ownFindings = shared ? 0 : findings;
  const ownReceipts = shared ? 0 : receiptRows;
  // `facts.receipts` nascia 0 no inicializador e nunca era escrito: qualquer
  // consumidor de `facts` lia zero receipts mesmo com receipts em disco. O
  // numero real sempre esteve em `facts.state.withReceipt`; aqui ele passa a
  // existir tambem no nivel que o chamador procura primeiro.
  facts.receipts = ownReceipts;

  const ownStateDir = !shared && dirs.length
    ? dirs[0]
    : path.join(resolveEngagementDir(slug, { root, estDir }), 'state');
  const angles = inspectAngles(ownStateDir);
  const methodsConsulted = inspectMethodsConsulted(ownStateDir);
  facts.angles = { exists: angles.exists, ok: angles.ok, valid: angles.valid, count: angles.count };
  facts.methodsConsulted = { exists: methodsConsulted.exists, count: methodsConsulted.count, consultedAt: methodsConsulted.consultedAt };
  if ((angles.exists && !angles.ok) || (requireAngles && !angles.ok)) {
    blockers.push({
      code: EXIT.INVALID_ANGLES, stage: 'hunt',
      why: angles.problems.join('; '),
      fix: `node bugbounty-ops/motor/check-angles.mjs --target ${slug}`,
    });
  }

  if (!dirs.length || (!hypotheses && !findings)) {
    blockers.push({
      code: EXIT.NO_STATE, stage: 'hunt',
      why: dirs.length ? 'state/ existe mas nao tem hypotheses.jsonl nem findings.jsonl' : 'state/ nao existe: a Shadow Hunt nunca escreveu aqui',
      fix: 'rodar a Shadow Hunt neste alvo; ela escreve engagements/<slug>/state/',
    });
  } else if (shared) {
    // O `state/` da raiz acumula sinal de programas diferentes. Ele serve para a
    // pauta mostrar fila com aviso, mas nao serve para dizer "a trilha deste alvo
    // terminou" — ja produziu fila de um alvo com achado de outro.
    blockers.push({
      code: EXIT.NO_STATE, stage: 'hunt',
      why: `sem engagements/${slug}/state/: o sinal lido veio do state/ compartilhado da raiz, que acumula programas diferentes`,
      fix: `rodar a Shadow Hunt com o estado em engagements/${slug}/state/ antes de seguir`,
    });
  } else if (ownHypotheses > 0 && ownFindings === 0) {
    blockers.push({
      code: EXIT.TRAIL_OPEN, stage: 'hunt',
      why: `${hypotheses} hipotese(s) e nenhum finding: a trilha abriu e nao fechou`,
      fix: 'rodar os probes das hipoteses e registrar o veredito (SOBE/MORTA) em findings.jsonl',
    });
  } else if (ownFindings > 0 && ownReceipts === 0) {
    blockers.push({
      code: EXIT.NO_RECEIPT, stage: 'hunt',
      why: `${ownFindings} finding(s) e nenhum com receipt: achado sem evidencia nao vira spec honesta`,
      fix: 'gravar o receipt de cada finding (request + response em receipts/<id>/)',
    });
  }

  // ---- estagio 3: a pauta virou spec? ------------------------------------
  const specsDir = engagementDir(estDir, slug);
  facts.specs = engagementArtifactFiles(slug, 'specs', { root, estDir })
    .filter((file) => /^replay-.*\.json$/.test(path.basename(file)) && executableSpec(file)).length;
  // A cobranca de spec so' comeca quando existe finding COM receipt. Sem isso o
  // gate pedia `pauta` para um achado sem evidencia — uma instrucao que nao pode
  // dar certo, e o operador rodava a pauta para receber de volta o mesmo achado
  // sem prova. O NO_RECEIPT ja' diz o que fazer; a spec vem depois dele.
  if (ownReceipts > 0 && facts.specs === 0) {
    blockers.push({
      code: EXIT.NO_SPEC, stage: 'proof',
      why: 'ha finding e nenhuma spec: a pauta nao rodou',
      fix: `node bugbounty-ops/esteira/ctl.mjs pauta --target ${slug} --emit --check`,
    });
  }

  // ---- estagio 4: ha o que submeter? -------------------------------------
  const submits = path.join(specsDir, 'SUBMITS');
  // Only the exact reviewed final document counts. Index files, engine drafts,
  // stale approvals and edited copies cannot make this stage green.
  facts.submits = listPromotedSubmits(specsDir, { now, platform: facts.target?.platform, programUrl: readFocus(specsDir)?.programUrl }).length;
  if (facts.specs > 0 && facts.submits === 0) {
    blockers.push({
      code: EXIT.NO_SUBMIT, stage: 'submit',
      why: 'spec pronta e nenhum documento final aprovado e vinculado ao digest em SUBMITS/',
      fix: 'revisar na submission-desk e usar promote --case <dir> --submit-key <id-do-rascunho>',
    });
  }

  return { blockers, facts };
}

/** O bloqueio que impede o estagio pedido, ou null se ele esta liberado. */
export function blockerFor(chain, stage) {
  const at = STAGES.indexOf(stage);
  if (at < 0) return null;
  const relevant = chain.blockers.filter((b) => STAGES.indexOf(b.stage) <= at);
  return relevant[0] || null;
}

export function renderPreflight({ slug, chain, stage }) {
  const L = [];
  const f = chain.facts;
  L.push(`# PREFLIGHT — \`${slug}\``);
  L.push('');
  L.push(`estagio pedido: **${stage}**`);
  L.push('');
  L.push('| estagio | estado |');
  L.push('|---|---|');
  L.push(`| motor | ${f.modelLock ? `${f.modelLock.provider}/${f.modelLock.model}` : 'sem trava'} |`);
  L.push(`| alvo | ${f.target ? `${f.target.platform}:${f.target.slug}` : 'sem target.json'} |`);
  L.push(`| escopo | ${f.scope ? (f.scope.ok ? `ok · ${f.scope.assets} ativo(s) · ${f.scope.ageDays}d` : 'invalido') : 'ausente'} |`);
  L.push(`| hunt | ${f.state ? `${f.state.hypotheses} hipotese(s) · ${f.state.findings} finding(s) · ${f.state.withReceipt} com receipt` : 'ausente'} |`);
  L.push(`| proof | ${f.specs} spec(s) |`);
  L.push(`| submit | ${f.submits} documento(s) |`);
  L.push('');
  if (!chain.blockers.length) {
    L.push('**cadeia completa.** Nenhum bloqueio.');
  } else {
    L.push('## Bloqueios');
    L.push('');
    for (const b of chain.blockers) {
      L.push(`- **exit ${b.code}** · ${b.stage}: ${b.why}`);
      L.push(`  - \`${b.fix}\``);
    }
  }
  return L.join('\n') + '\n';
}
