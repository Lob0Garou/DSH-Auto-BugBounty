#!/usr/bin/env node
// Controle da esteira — modo ENGAJAMENTO.
//
//   ctl.mjs ingest <arquivo|pasta>            anexa o escopo de UM alvo
//   ctl.mjs preflight --target <slug> [--stage motor|target|scope|hunt|proof|submit]
//                                             exit code = bloqueio da cadeia
//   ctl.mjs start --target <slug> [--min-severity P3] [--stop-at-p3]
//   ctl.mjs status | report | stop [--target <slug>]
//   ctl.mjs list                              engajamentos em disco
//
// `start` desacopla e volta na hora. A esteira segue ate' existir achado
// PROVADO com severidade >= piso ou ate' o operador mandar parar.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { loadState, readJournal, requestStop, clearStop, stopRequested, tally } from './lib/state.mjs';
import { buildQueue, orderHypotheses, hypothesisScore, duplicateRisk, indexScopes } from './lib/queue.mjs';
import { loadPauta, renderPauta, emitSpecs } from './lib/pauta.mjs';
import { UNBLOCK } from './lib/classify.mjs';
import { renderStatus } from './lib/status.mjs';
import {
  engagementsDir, engagementDir, engagementFiles, listEngagements, resolveEngagement,
  slugFromToken, writeFocus, readFocus, inspectScope, objectiveState,
} from './lib/engagement.mjs';
import { DEFAULT_MIN, parseTier, sortCandidates, tierLabel } from './lib/severity.mjs';
import { competitionIndex, rewardBand, assetCap } from './lib/competition.mjs';
import { knownClassesFrom } from './lib/known-issues.mjs';
import { loadSurface } from './lib/sweep.mjs';
import { rankedEndpoints } from './lib/deepen.mjs';
import { emitSubmits, writeSubmitIndex, renderSubmitIndex, groupCandidates, markSubmitted, submitPath } from './lib/submits.mjs';
import { auditState } from './lib/audit.mjs';
import { inspectChain, blockerFor, renderPreflight, EXIT, scopeFor } from './lib/preflight.mjs';
import { resolveEngagementPath } from '../lib/engagement-paths.mjs';
import { syncCampaign } from './lib/campaign-source.mjs';

const ROOT = path.resolve(process.env.BUGBOUNTY_ROOT || path.join(import.meta.dirname, '..', '..'));
const EST = path.join(ROOT, 'bugbounty-ops', 'esteira');
const KIT = path.resolve(process.env.ESTEIRA_REPLAYER_DIR || path.join(ROOT, '..', '06-Projetos-e-Labs', 'Strix-Benchmark'));
const SCOPES = path.join(ROOT, 'bugbounty-ops', 'scopes');
const SURFACE = path.join(EST, 'surface');
const RUN = path.join(EST, 'run.mjs');

const argv = process.argv.slice(2);
const cmd = argv[0] || 'status';
const flag = (n) => argv.includes(n);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : d; };
const TARGET = opt('--target', argv[1] && !argv[1].startsWith('--') && cmd !== 'ingest' ? argv[1] : null);

const FILES = (slug) => engagementFiles(engagementDir(EST, slug));

function queueNow() {
  return buildQueue({
    campaignsDir: path.join(KIT, 'campaigns'),
    repositoryCampaignsDir: path.join(ROOT, 'bugbounty-ops', 'campaigns'),
    estDir: EST,
    scopesDir: SCOPES,
    scriptsDir: path.join(KIT, 'scripts'),
  });
}

function alive(files) {
  try {
    const pid = Number(fs.readFileSync(path.join(files.dir, 'esteira.pid'), 'utf8').trim());
    if (!pid) return null;
    process.kill(pid, 0);
    return pid;
  } catch { return null; }
}

function needsTarget() {
  const r = resolveEngagement(EST, TARGET);
  if (r.error) { console.error(r.error); process.exit(2); }
  return { ...FILES(r.slug), slug: r.slug };
}

// ------------------------------------------------------------------ ingest
function doIngest() {
  const src = argv[1];
  if (!src || src.startsWith('--')) { console.error('uso: ctl.mjs ingest <scope.json|SCOPE.md|pasta>'); process.exit(2); }
  const abs = path.resolve(ROOT, src);
  // O operador arrasta o SCOPE.md porque e' o que ele tem na mao. O JSON mora ao
  // lado; aceitar o .md e' o caminho real, e recusar isso obrigava a renomear.
  const jsonPath = path.basename(abs).toLowerCase() === 'scope.md'
    ? path.join(path.dirname(abs), 'scope.json')
    : fs.existsSync(abs) && fs.statSync(abs).isDirectory() ? path.join(abs, 'scope.json') : abs;
  if (!fs.existsSync(jsonPath)) { console.error(`escopo sem scope.json: ${jsonPath}`); process.exit(2); }
  let scope;
  try { scope = JSON.parse(fs.readFileSync(jsonPath, 'utf8')); } catch (e) { console.error(`scope.json ilegivel: ${e.message}`); process.exit(2); }

  const v = inspectScope(scope);
  const slug = v.slug || slugFromToken(scope.slug);
  console.log(`alvo: ${slug || '(sem slug)'} · plataforma: ${scope.platform || '(ausente)'} · ativos: ${(scope.assets || []).length} · capturado: ${scope.capturedAt || '(sem data)'}`);
  const rewards = Object.entries(scope.rewards || {})
    .map(([k, v2]) => `${k}=${Array.isArray(v2) ? v2.filter(Boolean).join('–') || '—' : (v2 && typeof v2 === 'object' ? JSON.stringify(v2) : String(v2))}`)
    .join(' ');
  if (rewards) console.log(`faixas: ${rewards}`);
  if (!v.ok) {
    for (const p of v.problems) console.error(`  ✖ ${p}`);
    if (slug && /^[a-z]+$/i.test(scope.platform ?? '')) {
      const d = path.join(SCOPES, `${scope.platform}-${slug}`);
      fs.mkdirSync(d, { recursive: true });
      fs.writeFileSync(path.join(d, 'scope.rejeitado.json'), JSON.stringify(scope, null, 2) + '\n');
      console.error(`  guardado para diagnostico em ${path.relative(ROOT, d)}/scope.rejeitado.json`);
    }
    process.exit(2);
  }

  const dest = path.join(SCOPES, `${scope.platform}-${slug}`);
  fs.mkdirSync(dest, { recursive: true });
  fs.copyFileSync(jsonPath, path.join(dest, 'scope.json'));
  const md = path.join(path.dirname(jsonPath), 'SCOPE.md');
  if (fs.existsSync(md)) fs.copyFileSync(md, path.join(dest, 'SCOPE.md'));
  writeFocus(engagementDir(EST, slug), {
    slug, platform: scope.platform, capturedAt: scope.capturedAt, scopeDir: path.relative(ROOT, dest), rewards: scope.rewards || null,
  });
  console.log(`anexado em ${path.relative(ROOT, dest)}/scope.json`);
}

// ------------------------------------------------------------------- start
function doStart() {
  const slug = slugFromToken(TARGET);
  if (!slug) { console.error('uso: ctl.mjs start --target <slug|pasta-de-escopo>'); process.exit(2); }
  const scopeFile = path.join(SCOPES, slug, 'scope.json');
  const found = fs.existsSync(scopeFile) ? scopeFile : null;
  const alt = fs.existsSync(SCOPES) && fs.readdirSync(SCOPES, { withFileTypes: true }).filter((e) => e.isDirectory() && slugFromToken(e.name) === slug)
    .map((e) => path.join(SCOPES, e.name, 'scope.json')).find((f) => fs.existsSync(f));
  if (!found && !alt) {
    console.error(`sem escopo anexado para \`${slug}\`. Anexe primeiro: node bugbounty-ops/esteira/ctl.mjs ingest <arquivo>`);
    process.exit(2);
  }
  const q = queueNow().find((t) => t.slug.toLowerCase() === slug || slugFromToken(t.slug) === slug);
  if (!q) {
    console.error(`\`${slug}\` tem escopo mas nao tem campanha em ${path.join(KIT, 'campaigns', `${slug}.json`)} — sem campanha a esteira nao tem identidades nem politica de automacao.`);
    process.exit(3);
  }

  const files = FILES(slug);
  const pid = alive(files);
  if (pid) { console.log(`ja rodando (pid ${pid}) em ${slug}. Use: ctl.mjs status --target ${slug}`); return; }

  const min = parseTier(opt('--min-severity', DEFAULT_MIN)) || DEFAULT_MIN;
  clearStop(files.stop);
  fs.mkdirSync(files.dir, { recursive: true });
  const scope = JSON.parse(fs.readFileSync(found || alt, 'utf8'));
  const prev = readFocus(files.dir) || {};
  writeFocus(files.dir, { ...prev, slug, platform: scope.platform, capturedAt: scope.capturedAt, min, rewards: scope.rewards || null });

  const pass = ['--target', slug, '--min-severity', min];
  for (const f of ['--interval', '--max-minutes', '--max-attempts']) {
    const v = opt(f, null);
    if (v != null) pass.push(f, v);
  }
  for (const f of ['--stop-at-p3', '--fresh', '--no-sweep', '--no-deepen', '--verbose']) if (flag(f)) pass.push(f);

  const out = fs.openSync(files.log, 'a');
  const child = spawn(process.execPath, [RUN, ...pass], { cwd: ROOT, detached: true, stdio: ['ignore', out, out], windowsHide: true });
  child.unref();
  fs.writeFileSync(path.join(files.dir, 'esteira.pid'), String(child.pid));
  const rel = path.relative(ROOT, files.dir);
  console.log(`esteira ligada em \`${slug}\` (pid ${child.pid}) — alvo fixado, piso ${min}${flag('--stop-at-p3') ? ', encerra no piso' : ', segue aprofundando depois do piso'}.`);
  console.log(`  STATUS:  ${rel}/STATUS.md`);
  console.log(`  SUBMITS: ${rel}/SUBMITS/INDEX.md (um documento por achado provado, na hora)`);
  console.log(`  parar:   node bugbounty-ops/esteira/ctl.mjs stop --target ${slug}`);
}

// -------------------------------------------------------------------- stop
function doStop() {
  const files = needsTarget();
  requestStop(files.stop);
  console.log(`STOP gravado em ${files.slug}. Para no proximo ponto seguro (nao no meio de um request).`);
  const pid = alive(files);
  if (pid) console.log(`pid ${pid} — o ciclo atual termina primeiro. Confira com: ctl.mjs status --target ${files.slug}`);
  else console.log('nenhum processo vivo: ja estava parada.');
}

// ------------------------------------------------------------------ status
function doList() {
  const all = listEngagements(EST);
  if (!all.length) { console.log('nenhum engajamento. Comece com: ctl.mjs ingest <escopo>'); return; }
  for (const slug of all) {
    const files = FILES(slug);
    const pid = alive(files);
    const st = loadState(files.state);
    const obj = objectiveState(st, readFocus(files.dir)?.min || DEFAULT_MIN);
    console.log(`${pid ? `VIVA(pid ${pid})` : 'parada'} · \`${slug}\` · objetivo ${obj.min}: ${obj.met ? 'ATINGIDO' : 'aberto'} · candidatos ${(st?.targets?.[slug]?.candidates || []).length}`);
  }
}

function doStatus() {
  if (!TARGET) return doList();
  const files = needsTarget();
  const st = loadState(files.state);
  const focus = readFocus(files.dir);
  const min = focus?.min || DEFAULT_MIN;
  const pid = alive(files);
  if (!st) { console.log(`sem estado para \`${files.slug}\`: a esteira nunca rodou. Use: ctl.mjs start --target ${files.slug}`); return; }
  tally(st);
  const obj = objectiveState(st, min);
  const t = st.targets?.[files.slug] || {};
  console.log(`engajamento \`${files.slug}\` (${focus?.platform || '—'}) | ${pid ? `VIVA (pid ${pid})` : 'parada'} | ciclo ${st.cycle}`);
  console.log(`objetivo proven ≥ ${min} com acesso demonstrado: ${obj.met ? 'ATINGIDO' : 'ABERTO'}`);
  for (const f of obj.faltando) console.log(`  falta: ${f}`);
  const cands = sortCandidates(t.candidates || []);
  if (cands.length) {
    console.log('\ncandidatos:');
    for (const c of cands) {
      const gate = c.gate ? ` · gate ${c.gate.access ? 'ACESSO' : c.gate.level}` : '';
      console.log(`  ${c.severity || '—'} · ${c.verdict}${gate} · ${c.hypothesis || c.spec || ''} · ${c.artifact || ''}`);
    }
  }
  console.log(`\nestado do alvo: ${t.status || '—'} · motivo: ${t.reason || '—'}${t.detail ? ` (${t.detail})` : ''}`);
  if (t.reason) console.log(`destrava: ${UNBLOCK[t.reason] || '—'}`);
  if (t.surface) console.log(`superficie: ${t.surface.alive}/${t.surface.probes} sondas · reais ${t.surface.deepenReal ?? 0} · protegidos ${t.surface.deepenProtegido ?? 0} · catch-all ${t.surface.deepenCatchAll ?? 0}`);
  console.log(`\nSTATUS.md: ${path.relative(ROOT, files.status)}`);
  const subs = groupCandidates(t.candidates || []);
  if (subs.length) console.log(`submits: ${subs.length} achado(s) provado(s) → ${path.relative(ROOT, files.submit)}`);
}

// ------------------------------------------------------------------ report
function focusOf(files) {
  // O foco em disco pode ter nascido so de `once`, sem plataforma/faixas. O
  // escopo anexado e' a fonte — sem ele, o SUBMIT sai sem tier e sem valor.
  const f = readFocus(files.dir) || {};
  const q = queueNow().find((t) => t.slug === files.slug);
  return {
    ...f, slug: files.slug,
    platform: f.platform || q?.platform || null,
    capturedAt: f.capturedAt || q?.scopeCapturedAt || null,
    rewards: f.rewards || q?.rewards || null,
  };
}

function doReport() {
  const files = needsTarget();
  const st = loadState(files.state);
  if (!st) { console.log('sem estado.'); return; }
  const focus = focusOf(files);
  const min = focus.min || DEFAULT_MIN;
  const rewards = focus.rewards || null;
  tally(st);
  const obj = objectiveState(st, min);
  const L = [];
  L.push(`# Relatório de engajamento — \`${files.slug}\``);
  L.push('');
  L.push(`Objetivo: achado **proven ≥ ${min}** · ${obj.met ? '**ATINGIDO**' : 'em aberto'}`);
  L.push(`Início ${st.started_at} · ciclo ${st.cycle} · atualizado ${st.updated_at}`);
  L.push('');
  L.push('## Candidatos');
  L.push('');
  const cands = sortCandidates(st.targets?.[files.slug]?.candidates || []);
  if (!cands.length) L.push('_nenhum achado registrado ainda_');
  for (const c of cands) {
    L.push(`- ${tierLabel(c.severity, rewards)} · veredito **${c.verdict}** · \`${c.hypothesis || c.spec || '—'}\``);
    if (c.artifact) L.push(`  - prova: \`${c.artifact}\``);
  }
  L.push('');
  const surface = loadSurface(SURFACE, files.slug);
  if (surface) {
    L.push('## Superfície medida');
    L.push('');
    L.push(`sondas ${surface.summary?.probes ?? 0} · vivas ${surface.summary?.alive ?? 0} · endpoints ${surface.summary?.endpoints ?? 0} · catch-all ${surface.summary?.deepenCatchAll ?? 0}`);
    L.push('');
    const ranked = rankedEndpoints(surface, 25);
    if (ranked.length) {
      L.push('### Endpoints com sinal');
      L.push('');
      for (const e of ranked) L.push(`- \`${e.url}\` — ${e.state} (${e.note})`);
      L.push('');
    }
  }
  const out = path.join(files.dir, `REPORT-${st.run_id}.md`);
  fs.writeFileSync(out, L.join('\n') + '\n');
  console.log(`relatorio: ${path.relative(ROOT, out)}`);

  const subs = emitSubmits(files.dir, { focus, state: st, min, rewards });
  const idx = writeSubmitIndex(files.dir, subs, { min, rewards });
  const novos = subs.filter((s) => !s.submitted).length;
  console.log(`${subs.length} submit(s) emitido(s) (${novos} pendente(s)): ${path.relative(ROOT, idx)}`);
}

// ---------------------------------------------------------------- submits
function doSubmits() {
  const files = needsTarget();
  const st = loadState(files.state);
  const focus = focusOf(files);
  const min = focus.min || DEFAULT_MIN;
  const subs = emitSubmits(files.dir, { focus, state: st || {}, min, rewards: focus.rewards || null });
  const idx = writeSubmitIndex(files.dir, subs, { min, rewards: focus.rewards || null });
  if (!subs.length) { console.log('nenhum achado provado ainda: nada a despachar.'); return; }
  console.log(renderSubmitIndex(files.dir, subs, { min, rewards: focus.rewards || null }));
  console.log(`indice: ${path.relative(ROOT, idx)}`);
}

function doMark() {
  const files = needsTarget();
  const id = opt('--id', null);
  if (!id) { console.error('uso: ctl.mjs mark --target <slug> --id <id-do-submit> [--url <url>]'); process.exit(2); }
  const p = submitPath(files.dir, id);
  if (!fs.existsSync(p)) { console.error(`submit inexistente: ${path.relative(ROOT, p)}`); process.exit(2); }
  markSubmitted(files.dir, id, { url: opt('--url', null) });
  console.log(`marcado como submetido: ${path.basename(p)}`);
}

// ----------------------------------------------------------------- select
//
// ONDE caçar, antes de decidir O QUE caçar. O banco de 132 hipóteses ordena
// hipótese; nada ordenava alvo. `start` aceitava qualquer slug e o operador
// gastava as duas semanas no primeiro escopo da pasta.
//
// Critério: valor médio declarado dividido por (1 + 3 × concorrência medida).
// Não é probabilidade de achar bug — é a razão entre o que o programa paga e
// quanta gente já passou por ali. A coluna `por quê` mostra o sinal bruto para
// que a decisão não dependa do número mágico.
function doSelect() {
  const top = Number(opt('--top', 0)) || 0;
  const asJson = flag('--json');
  const rows = [];
  for (const d of fs.existsSync(SCOPES) ? fs.readdirSync(SCOPES) : []) {
    const f = path.join(SCOPES, d, 'scope.json');
    if (!fs.existsSync(f)) continue;
    let s;
    try { s = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { continue; }
    const ci = competitionIndex(s);
    const band = rewardBand(s.rewards);
    const vdp = String(s.participation || '').toLowerCase() === 'vdp';
    // Valor "típico", não valor máximo. A média aritmética de uma faixa que vai
    // de 100 a 1.000.000 devolve 500 mil — e coloca o programa que paga P1 raro
    // no topo da fila como se fosse rotina. A média GEOMÉTRICA é a que cai onde
    // o dinheiro realmente cai: metade dos pagamentos fica na metade de baixo.
    const mid = band == null ? null
      : band.min > 0 && band.max > 0 ? Math.sqrt(band.min * band.max)
        : band.max > 0 ? band.max / 20
          : band.min > 0 ? band.min : null;
    // VDP paga reputação, não dinheiro: o divisor multiplica para que ele caia
    // para o fim da fila sem desaparecer dela (VDP é onde se aprende o programa).
    const score = mid == null ? null : (vdp ? mid * 0.02 : mid) / (1 + 3 * (ci.index ?? 0.5));
    const assets = Array.isArray(s.assets) ? s.assets.length : 0;
    // Teto agregado: só é útil quando TODOS os ativos têm o mesmo teto. Um único
    // ativo sem maxSeverity já significa "existe caminho para P1 aqui" e o aviso
    // de teto viraria ruído — como virou na primeira versão desta coluna.
    const caps = (s.assets || []).map((a) => assetCap(a?.asset || '', s.assets));
    const capSet = new Set(caps.filter(Boolean));
    const allCapped = caps.length > 0 && caps.every(Boolean) && capSet.size === 1;
    rows.push({
      slug: d, platform: s.platform, name: s.name, participation: s.participation || null, vdp,
      index: ci.index, level: ci.level, declared: ci.declared, conflict: ci.conflict,
      band, mid, score, assets, caps: allCapped ? [...capSet] : [], reasons: ci.reasons, ageDays: ci.ageDays,
      knownIssues: ci.signals.knownIssues, hof: ci.signals.hof, urgency: s.urgency || null,
      scored: score != null,
    });
  }
  rows.sort((a, b) => (b.score ?? -1) - (a.score ?? -1));

  if (asJson) { console.log(JSON.stringify(rows, null, 2)); return; }

  const head = `select — ${rows.length} escopos capturados, ordenados por valor/competição`;
  console.log(head);
  console.log('═'.repeat(Math.min(120, head.length + 12)));
  if (!rows.length) {
    console.log('nenhum escopo em bugbounty-ops/scopes/. Capturar primeiro:');
    console.log('  node bugbounty-ops/scope-first.mjs <bugcrowd|hackerone|intigriti|yeswehack|immunefi> <slug|url>');
    return;
  }
  const shown = top > 0 ? rows.slice(0, top) : rows;
  console.log('score  escopo                                              plataforma   concur.  faixa                    ativos  idade');
  for (const r of shown) {
    const band = r.band ? `${r.band.min}–${r.band.max ?? '?'} ${r.band.currency ?? ''}`.trim() : (r.vdp ? 'VDP (sem $)' : 'sem faixa');
    console.log(
      String(r.score == null ? 'n/d' : Math.round(r.score)).padStart(5), ' ',
      r.slug.padEnd(52), String(r.platform || '—').padEnd(12),
      String(r.index == null ? 'n/d' : r.index.toFixed(2)).padStart(6), '  ',
      band.padEnd(24), String(r.assets).padStart(6), `  ${r.ageDays ?? '?'}d`,
    );
  }

  const comIndex = rows.filter((r) => r.index != null);
  const vdps = rows.filter((r) => r.vdp);
  const conflict = rows.filter((r) => r.conflict);
  const stale = rows.filter((r) => r.ageDays != null && r.ageDays > 7);
  console.log(`\n${comIndex.length}/${rows.length} com índice medido · ${vdps.length} VDP (não pagam) · ${conflict.length} com saturação declarada divergente · ${stale.length} com captura > 7 dias`);

  const best = shown[0];
  if (best) {
    console.log(`\nprimeiro da fila: \`${best.slug}\` — ${best.level}, ${best.assets} ativos, score ${best.score == null ? 'n/d' : Math.round(best.score)}`);
    if (best.reasons.length) console.log(`  sinais: ${best.reasons.join(' · ')}`);
    if (best.conflict) console.log(`  ⚠ saturação declarada \`${best.declared}\` diverge do medido \`${best.level}\` — o medido manda`);
    if (best.caps.length) console.log(`  ⚠ teto de severidade por ativo: ${best.caps.join(', ')} — declarar acima disso é rejeição com resposta pronta`);
    if (best.ageDays != null && best.ageDays > 7) console.log(`  ⚠ captura de ${best.ageDays} dias atrás — recapturar antes de mirar`);
    console.log(`\nseguir:  node bugbounty-ops/esteira/ctl.mjs preflight --target ${best.slug} --stage scope`);
    console.log(`         node bugbounty-ops/esteira/ctl.mjs ingest bugbounty-ops/scopes/${best.slug}/scope.json`);
  }

  // O rodapé não é aviso: é o que a lista NÃO mostra.
  const semFaixa = rows.filter((r) => !r.band && !r.vdp).length;
  if (semFaixa) console.log(`\n${semFaixa} escopo(s) sem faixa capturada: rode \`scope-first\` de novo — o preço está na página, não no JSON antigo.`);
}

// ---------------------------------------------------------------- findings
function doFindings() {
  const files = needsTarget();
  const q = queueNow().find((t) => t.slug === files.slug);
  if (!q) { console.error(`sem campanha para \`${files.slug}\``); process.exit(3); }
  const surface = loadSurface(SURFACE, files.slug);
  const eps = surface ? rankedEndpoints(surface, 25) : [];
  const instructions = (q.assets || []).map((a) => a.instruction || '').join(' ');
  const ctx = { instructions, money: /\$\d/.test(JSON.stringify(q.rewards || {})) };
  // Classe que o programa ja premiou nao e' bonus de fila — e' aviso de duplicata.
  // Antes ela somava +5 e subia na frente do inedito. Agora so' marca.
  //
  // E antes do fix, `Object.keys` sobre `{unique,total,locked,...}` devolvia os
  // nomes dos CONTADORES: o filtro deixava passar "unique" e "total" e o
  // `duplicateRisk` (que faz substring) nunca casava com classe nenhuma. Ver
  // `lib/known-issues.mjs` para a extracao correta e para o porque.
  const known = knownClassesFrom(q.knownIssues);
  const knownClasses = known.classes;
  const open = orderHypotheses(q.hypotheses || [], ctx)
    .filter((h) => /open|-untested|aberta/i.test(String(h.state || '')));
  const L = [];
  L.push(`# FINDINGS — \`${files.slug}\``);
  L.push('');
  L.push('> Pauta de caça da tripulação, ordenada por pontuação (classe + foco do programa + dinheiro). A primeira linha é a próxima spec, não a que está na mão.');
  L.push('> Hipótese sem endpoint com sinal não vira spec — vira pendência de medição.');
  L.push('');
  L.push('## Hipóteses abertas');
  L.push('');
  if (known.note) { L.push(`> ⚠ known issues: ${known.note}`); L.push(''); }
  if (known.classes.length) { L.push(`> classe já premiada no programa (aviso de duplicata): ${known.classes.join(', ')}`); L.push(''); }
  for (const h of open) {
    const dup = duplicateRisk(h, { knownClasses }) ? ' · ⚠ classe já premiada no programa: confirmar que não é duplicata' : '';
    L.push(`- **${hypothesisScore(h, ctx)}** · **${h.id}** — ${h.statement}${h.next_allowed_action ? ` _(destrava: ${h.next_allowed_action})_` : ''}${dup}`);
  }
  if (!open.length) L.push('_nenhuma hipótese aberta na campanha: escrever novas_');
  L.push('');
  L.push('## Endpoints com sinal');
  L.push('');
  for (const e of eps) L.push(`- \`${e.url}\` — ${e.state} · ${e.note}`);
  if (!eps.length) L.push('_superfície ainda sem endpoint classificado: rodar a esteira sem `--no-deepen`_');
  L.push('');
  L.push('## Foco declarado pelo programa por ativo');
  L.push('');
  for (const a of q.assets || []) if (a.instruction) L.push(`- \`${a.asset}\` — ${a.instruction}`);
  const out = files.findings;
  fs.mkdirSync(files.dir, { recursive: true });
  fs.writeFileSync(out, L.join('\n') + '\n');
  console.log(`pauta: ${path.relative(ROOT, out)} (${open.length} hipótese(s) aberta(s), ${eps.length} endpoint(s) com sinal)`);
}

function doOnce() {
  const slug = slugFromToken(TARGET);
  const pass = ['--once'];
  if (slug) pass.push('--target', slug, '--min-severity', parseTier(opt('--min-severity', DEFAULT_MIN)) || DEFAULT_MIN);
  for (const f of ['--no-sweep', '--no-deepen', '--fresh', '--verbose']) if (flag(f)) pass.push(f);
  const child = spawn(process.execPath, [RUN, ...pass], { cwd: ROOT, stdio: 'inherit' });
  child.on('exit', (code) => { process.exitCode = code; });
}

// ------------------------------------------------------------------ audit
// A skill revisando a si mesma. Cada invariante ja' foi violada em um engajamento
// real, e a violacao NUNCA apareceu como erro: o STATUS ficou plausivel, o
// processo ficou vivo, e o operador recebeu "objetivo atingido" para um achado que
// o mesmo ciclo marcava SEGURAR. Regra em prosa nao segura isso — este comando
// segura, porque sai != 0. As invariantes vivem em `lib/audit.mjs` para serem
// testaveis sem processo vivo e sem disco de producao.
function doAudit() {
  const files = needsTarget();
  const st = loadState(files.state);
  if (!st) { console.error(`sem estado para \`${files.slug}\``); process.exit(2); }
  const min = readFocus(files.dir)?.min || DEFAULT_MIN;
  const scriptsDir = path.join(KIT, 'scripts');
  const specs = fs.existsSync(scriptsDir)
    ? fs.readdirSync(scriptsDir)
      .filter((x) => /^replay-.*\.json$/i.test(x))
      .filter((f) => {
        const stem = f.replace(/^replay-/i, '').replace(/\.json$/i, '');
        return stem === files.slug || stem.startsWith(`${files.slug}.`) || stem.startsWith(`${files.slug}-`);
      })
    : [];

  const r = auditState(st, {
    slug: files.slug, dir: files.dir, min, submit: files.submit, stop: files.stop,
    state: files.state, heartbeat: files.heartbeat, vivo: alive(files),
    specs, scriptsDir,
  });

  console.log(`AUDITORIA \`${files.slug}\` · objetivo ${min} · ${r.falhas.length ? `${r.falhas.length} FALHA(S)` : 'OK'}`);
  for (const o of r.ok) console.log(`  ✔ ${o}`);
  for (const f of r.falhas) console.log(`  ✖ ${f}`);
  if (r.exit) {
    console.log('\nIsto nao e aviso: a skill revisou a si mesma e achou incoerencia entre o que o estado diz e o que a prova mostra.');
  }
  process.exit(r.exit);
}

// --------------------------------------------------------------- preflight
// O gate de estagio da cadeia. Cada etapa pergunta ao disco se a anterior
// terminou, e o exit code e' a resposta. Existe porque 10 de 11 engajamentos
// reais tinham `state/` vazio e o unico com trilha parou em hipotese sem
// finding: a etapa seguinte comecava contra um estado que nao existia, e
// "sem achado" era lido como "nada aqui" em vez de "a trilha nao terminou".
function doPreflight() {
  const files = needsTarget();
  const stage = opt('--stage', 'submit');
  if (!['motor', 'target', 'scope', 'hunt', 'proof', 'submit'].includes(stage)) {
    console.error(`estagio invalido: ${stage} (use motor|target|scope|hunt|proof|submit)`);
    process.exit(2);
  }
  const q = queueNow().find((t) => t.slug === files.slug) || null;
  const fromQueue = q?.scopeDir ? (() => {
    try { return JSON.parse(fs.readFileSync(path.join(q.scopeDir, 'scope.json'), 'utf8')); } catch { return null; }
  })() : null;
  // O `focus.json` que o `ingest` escreveu vence a fila: um alvo recem-ingerido
  // ainda nao tem campanha no kit, e a fila nao o enxerga.
  const scope = scopeFor(EST, files.slug, fromQueue);

  const chain = inspectChain({ root: ROOT, estDir: EST, slug: files.slug, scope, requireAngles: flag('--require-angles') });
  const md = renderPreflight({ slug: files.slug, chain, stage });
  fs.mkdirSync(files.dir, { recursive: true });
  fs.writeFileSync(path.join(files.dir, 'PREFLIGHT.md'), md);
  console.log(md.trimEnd());

  const blocker = blockerFor(chain, stage);
  if (!blocker) {
    console.log(`\nliberado para: ${stage}`);
    process.exit(EXIT.OK);
  }
  console.error(`\nbloqueado (exit ${blocker.code}) em ${blocker.stage}: ${blocker.why}`);
  console.error(`  ${blocker.fix}`);
  process.exit(blocker.code);
}

// ------------------------------------------------------------------- pauta
// A ponte entre as duas skills. A Shadow Hunt termina com JSONL de sinal e a
// ProofRail comeca com `replay-<slug>.json`; ninguem traduzia um no outro, e a
// esteira ficava em `sem-spec` enquanto o operador escrevia spec a mao. `pauta`
// le o sinal, ranqueia, e (com --emit) escreve a spec no diretorio que a fila le.
function doPauta() {
  const files = needsTarget();
  const q = queueNow().find((t) => t.slug === files.slug) || null;
  const scope = q?.scopeDir ? (() => {
    try { return JSON.parse(fs.readFileSync(path.join(q.scopeDir, 'scope.json'), 'utf8')); } catch { return null; }
  })() : null;
  const pauta = loadPauta({ root: ROOT, slug: files.slug, scope, estDir: EST });
  const campaignOpen = (q?.hypotheses || []).filter((h) => /open|-untested|aberta/i.test(String(h.state || ''))).length;
  const md = renderPauta({ slug: files.slug, pauta, scope, campaignOpen });
  const out = path.join(files.dir, 'PAUTA.md');
  fs.mkdirSync(files.dir, { recursive: true });
  fs.writeFileSync(out, md);
  console.log(md.trimEnd());
  console.log(`\npauta: ${path.relative(ROOT, out)}`);

  if (flag('--emit')) {
    const scriptsDir = path.join(files.dir, 'specs');
    const r = emitSpecs({
      pauta, scope, program: files.slug, scriptsDir,
      onlyChecked: flag('--check'), force: flag('--force'),
    });
    console.log(`\nspecs escritas: ${r.written.length}`);
    for (const w of r.written) console.log(`  ${w.ok ? '✔' : '⚠'} ${w.file} · ${w.severity || 'sem tier'}${w.fails.length ? ` · ${w.fails.join('; ')}` : ''}`);
    for (const s of r.skipped) console.log(`  – ${s.id}: ${s.why}`);
    for (const f of r.failed) console.error(`  falha ao gravar ${f.file || f.id || 'spec'}: ${f.why}`);
    if (r.failed.length) process.exitCode = 1;
    if (r.written.length) console.log(`\nligar: node bugbounty-ops/esteira/ctl.mjs start --target ${files.slug} --min-severity P3`);
  }
}

// ----------------------------------------------------------------- browser
// A camada que a esteira nao tinha: falar com o Chrome do operador via CDP. O
// prettyRECON fazia isso com 12 tools MCP; aqui e' um modulo (`lib/cdp.mjs`) com o
// gate de escopo DENTRO de cada entrada, nao num wrapper que alguem pode esquecer.
//
//   ctl.mjs browser --target <slug> --url <url>            navega, le titulo
//   ctl.mjs browser --target <slug> --url <url> --net      captura a rede
//   ctl.mjs browser --target <slug> --url <url> --shot     screenshot em evidence/
//   ctl.mjs browser --target <slug> --url <url> --snap     elementos interativos
//   ctl.mjs browser --target <slug> --url <url> --eval '<expr>'
//   ctl.mjs browser --target <slug> --routes /a,/b --base <url>   visita rotas
//   ctl.mjs browser --probe                                o debugger responde?
async function doBrowser() {
  const { probe, navigate, captureNetwork, screenshot, snapshot, evaluate, visitRoutes } = await import('./lib/cdp.mjs');
  const { scopePolicy } = await import('./lib/scope-policy.mjs');
  const cdpBase = opt('--cdp', process.env.CDP_URL || 'http://127.0.0.1:9229');

  if (flag('--probe')) {
    const h = await probe(cdpBase);
    console.log(JSON.stringify(h, null, 2));
    if (!h.ok) {
      console.error(`\nnenhum debugger em ${h.cdpBase}. Abra o Chrome com:`);
      console.error(`  chrome --remote-debugging-port=9229 --user-data-dir=<perfil>`);
      process.exit(4);
    }
    return;
  }

  const files = needsTarget();
  const q = queueNow().find((t) => t.slug === files.slug) || null;
  const scopeFile = q?.scopeDir ? path.join(q.scopeDir, 'scope.json') : path.join(SCOPES, files.slug, 'scope.json');
  if (!fs.existsSync(scopeFile)) {
    console.error(`sem escopo para \`${files.slug}\` — o gate de escopo e' obrigatorio. Anexe: ctl.mjs ingest <arquivo>`);
    process.exit(2);
  }
  const scope = JSON.parse(fs.readFileSync(scopeFile, 'utf8'));
  const isAllowed = scopePolicy(scope);

  const url = opt('--url', '');
  const baseUrl = opt('--base', url);
  const routesArg = opt('--routes', '');

  if (!url && !routesArg) {
    console.error('uso: ctl.mjs browser --target <slug> --url <url> [--net|--shot|--snap|--eval <expr>]');
    console.error('     ctl.mjs browser --target <slug> --routes /a,/b --base <url>');
    console.error('     ctl.mjs browser --probe [--cdp http://127.0.0.1:9229]');
    process.exit(2);
  }

  // o gate roda antes de qualquer coisa tocar no browser
  const first = url || baseUrl;
  if (!isAllowed(first)) {
    console.error(`fora de escopo: ${first}`);
    console.error('o escopo anexado nao autoriza esse host — nada foi enviado ao browser.');
    process.exit(5);
  }

  const settle = Number(opt('--settle', '1500')) || 1500;

  try {
    if (routesArg) {
      const routes = routesArg.split(',').map((s) => s.trim()).filter(Boolean);
      const r = await visitRoutes({ cdpBase, baseUrl, routes, isAllowed, settleMs: settle });
      console.log(`${r.visited} rota(s), ${r.rendered} renderizada(s)`);
      for (const x of r.routes) {
        console.log(`  ${String(x.status || '—').padStart(3)} ${x.rendered ? 'render' : '  —   '} ${x.inScope ? '' : 'FORA '}${x.url}`);
      }
      const out = path.join(files.dir, 'browser-routes.json');
      fs.mkdirSync(files.dir, { recursive: true });
      fs.writeFileSync(out, JSON.stringify({ schema: 'browser-routes/v1', capturedAt: new Date().toISOString(), ...r }, null, 2) + '\n');
      console.log(`\n${path.relative(ROOT, out)}`);
      return;
    }

    if (flag('--net')) {
      const r = await captureNetwork({ cdpBase, url, isAllowed, settleMs: settle });
      console.log(`${r.captured} requisicao(oes), ${r.inScope} em escopo, ${r.writeRequests} de escrita`);
      console.log(`metodos: ${JSON.stringify(r.byMethod)}`);
      for (const x of r.requests) {
        console.log(`  ${x.method.padEnd(6)} ${x.inScope ? '' : 'FORA '}${x.contentType ? `[${x.contentType.split(';')[0]}] ` : ''}${x.url}`);
      }
      const out = path.join(files.dir, 'browser-net.json');
      fs.mkdirSync(files.dir, { recursive: true });
      fs.writeFileSync(out, JSON.stringify({ schema: 'browser-net/v1', capturedAt: new Date().toISOString(), url, ...r }, null, 2) + '\n');
      console.log(`\n${path.relative(ROOT, out)}`);
      return;
    }

    if (flag('--shot')) {
      const outDir = path.join(files.dir, 'evidence');
      const r = await screenshot({ cdpBase, url, isAllowed, outDir, name: opt('--name', 'shot'), fullPage: flag('--full'), settleMs: settle });
      console.log(`${r.path} (${r.bytes} B)`);
      return;
    }

    if (flag('--snap')) {
      const els = await snapshot({ cdpBase, url, isAllowed, limit: Number(opt('--limit', '60')) || 60, settleMs: settle });
      console.log(`${els.length} elemento(s)`);
      for (const e of els) console.log(`  ${e.tag.padEnd(8)} ${e.selector}${e.label ? `  "${e.label}"` : ''}`);
      return;
    }

    const expr = opt('--eval', '');
    if (expr) {
      const v = await evaluate({ cdpBase, url, isAllowed, expression: expr, settleMs: settle });
      console.log(typeof v === 'string' ? v : JSON.stringify(v, null, 2));
      return;
    }

    const nav = await navigate({ cdpBase, url, isAllowed, settleMs: settle });
    console.log(`${nav.url}\n${nav.title ?? '(sem titulo)'}`);
  } catch (e) {
    if (e.name === 'ScopeError') { console.error(`fora de escopo: ${e.url}`); process.exit(5); }
    if (e.name === 'CdpError') {
      console.error(`cdp: ${e.message}`);
      console.error(`\no debugger responde em ${cdpBase}?  ctl.mjs browser --probe --cdp ${cdpBase}`);
      process.exit(4);
    }
    throw e;
  }
}

// ----------------------------------------------------------- init-campaign
// Gera `bugbounty-ops/campaigns/<slug>.json` no schema campaign/v1 a partir de
// `target.json` e do `scope.json` anexado, destravando `ctl.mjs start`.
function doInitCampaign() {
  const files = needsTarget();
  const q = queueNow().find((t) => t.slug === files.slug) || null;
  const fromQueue = q?.scopeDir ? (() => {
    try { return JSON.parse(fs.readFileSync(path.join(q.scopeDir, 'scope.json'), 'utf8')); } catch { return null; }
  })() : null;
  const scope = scopeFor(EST, files.slug, fromQueue);
  if (!scope || !inspectScope(scope).ok) {
    console.error(`sem escopo valido anexado para \`${files.slug}\`. Rode: node bugbounty-ops/esteira/ctl.mjs ingest <scope.json>`);
    process.exit(2);
  }
  const targetPath = resolveEngagementPath(files.slug, 'target.json', { root: ROOT, estDir: EST });
  let target = null;
  try { target = JSON.parse(fs.readFileSync(targetPath, 'utf8')); } catch { /* opcional se escopo existe */ }

  const campaignsDir = path.join(ROOT, 'bugbounty-ops', 'campaigns');
  fs.mkdirSync(campaignsDir, { recursive: true });
  const out = path.join(campaignsDir, `${files.slug}.json`);
  if (fs.existsSync(out) && !flag('--force')) {
    console.log(`campanha ja existe: ${path.relative(ROOT, out)} (use --force para sobrescrever)`);
    if (fs.existsSync(path.join(KIT, 'campaigns')) && /^[a-z0-9][a-z0-9-]{0,63}$/.test(files.slug)) {
      syncCampaign(out, path.join(KIT, 'campaigns'));
    }
    return;
  }

  const roe = scope.rulesOfEngagement || {};
  const policyBits = [
    scope.url ? `Fonte: ${scope.url}` : null,
    roe.scanningProhibited ? 'scanning proibido' : null,
    roe.maxRequestsPerSecond != null ? `teto <= ${roe.maxRequestsPerSecond} req/s` : null,
    roe.intigritiMeRequired ? 'e-mail @intigriti.me obrigatorio' : null,
    roe.userAgent ? `user-agent ${roe.userAgent}` : null,
    roe.requestHeader ? `header ${roe.requestHeader}` : null,
  ].filter(Boolean);
  const assets = (scope.assets || []).slice(0, 100).map((a) => ({
    id: a.asset,
    type: a.type || 'web',
    owned_by_operator: false,
    in_scope: a.eligible !== false,
    notes: [a.publishedLabel || a.maxSeverity || null, a.instruction ? String(a.instruction).slice(0, 120) : null].filter(Boolean).join('; ') || null,
  }));
  const campaign = {
    schema: 'campaign/v1',
    program: files.slug,
    platform: target?.platform || scope.platform,
    automation_policy: policyBits.join('; ') || `${scope.platform}:${scope.slug} scope.json`,
    assets,
    accounts: [],
    runs: [],
    hypotheses: [],
    negative_controls_observed: [],
    known_results_do_not_repeat: [],
    blockers: [],
    findings_validated_independently: 0,
    updated_at: new Date().toISOString(),
  };
  fs.writeFileSync(out, JSON.stringify(campaign, null, 2) + '\n', 'utf8');
  if (fs.existsSync(path.join(KIT, 'campaigns')) && /^[a-z0-9][a-z0-9-]{0,63}$/.test(files.slug)) {
    syncCampaign(out, path.join(KIT, 'campaigns'));
  }
  console.log(`campanha gravada: ${path.relative(ROOT, out)} (${assets.length} ativos)`);
}

const actions = { ingest: doIngest, 'init-campaign': doInitCampaign, start: doStart, stop: doStop, status: doStatus, list: doList, audit: doAudit, report: doReport, findings: doFindings, submits: doSubmits, mark: doMark, once: doOnce, pauta: doPauta, browser: doBrowser, preflight: doPreflight, select: doSelect };
const fn = actions[cmd];
if (!fn) {
  console.error('uso: ctl.mjs <select|ingest|init-campaign|start|status|audit|list|report|findings|pauta|browser|submits|mark|stop|once> [--target <slug>] [--min-severity P3] [--stop-at-p3] [--interval 60] [--max-minutes N] [--fresh] [--no-sweep] [--no-deepen] [--verbose]');
  console.error('     select aceita --top N e --json (ranking de ONDE caçar antes de start)');
  console.error('     pauta aceita --emit (escreve as specs), --check (só as que passam) e --force (sobrescreve)');
  console.error('     browser aceita --url/--routes/--base, --net/--shot/--snap/--eval, --cdp <base> e --probe');
  process.exit(1);
}
fn();


