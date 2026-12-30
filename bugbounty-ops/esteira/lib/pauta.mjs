// `pauta` — a ponte entre a Shadow Hunt e a ProofRail, como comando.
//
// Le o que a Shadow Hunt deixou em disco, transforma em fila ranqueada e, quando
// pedido com `--emit`, escreve as specs `replay-<slug>.json` no diretorio que a
// esteira le. Nao roda request, nao promove achado, nao declara objetivo.
//
//   node ctl.mjs pauta --target <slug>              mostra a fila
//   node ctl.mjs pauta --target <slug> --emit       escreve as specs
//   node ctl.mjs pauta --target <slug> --emit --check   so' as que passam no check

import fs from 'node:fs';
import path from 'node:path';
import {
  readJsonl, toHypothesis, dedupe, rankKey, toSpec, checkSpec, renderQueue, specName,
} from './bridge.mjs';
import { indexScopes } from './queue.mjs';
import { engagementRoots } from '../../lib/engagement-paths.mjs';
import { executableSpec, quarantineSpecStubs } from './specs.mjs';

/** Onde a Shadow Hunt deixa estado. Ordem: engajamento dedicado, depois raiz.
 *
 * O `state/` da raiz e' fallback de ULTIMO recurso e so' quando nao existe
 * diretorio do engajamento: ele acumula sinal de programas diferentes, e ler
 * tudo dele ja produziu fila de `projeto-a` com achado de `projeto-b`.
 *
 * `estDir` e' o diretorio da esteira (`bugbounty-ops/esteira`), onde os
 * engajamentos realmente vivem. Sem ele o lookup cai em `<root>/engagements`,
 * que nao existe para a maioria dos alvos, e o fallback compartilhado assume —
 * foi assim que o preflight leu trilha de `exemplo.com` para `outro-exemplo.com`. */
export function huntStateDirs(root, slug, estDir = null) {
  const bases = [
    ...(estDir ? engagementRoots({ root, estDir }).map((base) => path.join(base, slug, 'state')) : []),
    path.join(root, 'engagements', slug, 'state'),
    path.join(root, 'eng', slug, 'state'),
  ].filter(Boolean);
  const dedicated = [...new Set(bases.filter((d) => fs.existsSync(d)))];
  if (dedicated.length) return { dirs: dedicated, shared: false };
  const shared = path.join(root, 'state');
  return fs.existsSync(shared) ? { dirs: [shared], shared: true } : { dirs: [], shared: false };
}

const SIGNAL_FILES = ['hypotheses.jsonl', 'findings.jsonl'];

/** Host de um endpoint, ou null quando o "endpoint" nao e' URL (ex.: `a/b/c`). */
function hostOf(endpoint) {
  try { return new URL(/^https?:\/\//i.test(endpoint) ? endpoint : `https://${endpoint}`).hostname.toLowerCase(); }
  catch { return null; }
}

/** Hosts que o escopo autoriza. Vazio = sem filtro (escopo ausente). */
export function scopeHosts(scope) {
  const out = new Set();
  for (const a of scope?.assets || []) {
    const raw = String(a.asset || a.id || '').trim();
    if (!raw) continue;
    const host = hostOf(raw.replace(/^\*\./, 'wildcard.'));
    if (host) out.add(host.replace(/^wildcard\./, ''));
  }
  return out;
}

function inScopeHost(endpoint, hosts) {
  if (!hosts.size) return true;
  const h = hostOf(endpoint);
  if (!h) return false;
  for (const s of hosts) if (h === s || h.endsWith(`.${s}`)) return true;
  return false;
}

/**
 * Junta tudo o que a tripulacao deixou, sem inventar: le os jsonl, mapeia cada
 * linha para hipotese, descarta as que nao tem classe/endpoint/sinal, filtra o
 * que nao pertence a este alvo e deduplica.
 */
export function loadPauta({ root, slug, scope, estDir = null }) {
  const { dirs, shared } = huntStateDirs(root, slug, estDir);
  const hosts = scopeHosts(scope);
  const rows = [];
  const sources = [];
  const bad = [];
  const offTarget = [];
  const loaded = new Set();
  for (const dir of dirs) {
    for (const name of SIGNAL_FILES) {
      const f = path.join(dir, name);
      if (loaded.has(name) || !fs.existsSync(f)) continue;
      loaded.add(name);
      const r = readJsonl(f);
      sources.push({ file: path.relative(root, f), rows: r.rows.length });
      for (const row of r.rows) rows.push({ ...row, _source: path.relative(root, f) });
      for (const b of r.bad) bad.push({ ...b, file: path.relative(root, f) });
    }
  }
  const mapped = rows.map((r) => toHypothesis(r, { source: r._source }));
  // Sinal de outro programa nao vira spec deste. Sem escopo nao ha como saber,
  // e nesse caso o filtro nao se aplica — mas o aviso fica no relatorio.
  const kept = [];
  for (const h of mapped) {
    if (shared && h.endpoint && !inScopeHost(h.endpoint, hosts)) { offTarget.push(h); continue; }
    kept.push(h);
  }
  const eligible = dedupe(kept.filter((h) => h.eligible));
  const rejected = kept.filter((h) => !h.eligible);
  const instructions = (scope?.assets || []).map((a) => a.instruction || '').filter(Boolean).join(' ');
  const money = Boolean(scope?.rewards && Object.values(scope.rewards).flat().filter(Boolean).length);
  return { eligible, rejected, offTarget, sources, bad, shared, ctx: { instructions, money } };
}

export function renderPauta({ slug, pauta, scope, campaignOpen = 0 }) {
  const L = [];
  L.push(`# PAUTA — \`${slug}\``);
  L.push('');
  L.push('> Sinal da Shadow Hunt traduzido em fila da ProofRail. A primeira linha e a proxima spec.');
  L.push('> Hipotese sem endpoint, sem classe ou sem sinal nao entra: vira pendencia de medicao.');
  L.push('');
  const tiers = pauta.eligible.map((h) => h.tier).filter(Boolean);
  L.push(`**${pauta.eligible.length}** hipotese(s) pronta(s) para spec · **${pauta.rejected.length}** recusada(s)`
    + (tiers.length ? ` · faixas: ${[...new Set(tiers)].sort().join(' ')}` : ''));
  if (pauta.shared) {
    L.push('');
    L.push('> ⚠ sem `engagements/<slug>/state/`: li o `state/` compartilhado da raiz. '
      + (pauta.offTarget.length ? `${pauta.offTarget.length} linha(s) de outro host foram descartadas pelo escopo.` : 'Confira se o sinal e deste alvo.'));
  }
  L.push('');
  if (pauta.sources.length) L.push(`fontes: ${pauta.sources.map((s) => `\`${s.file}\` (${s.rows})`).join(' · ')}`, '');
  if (pauta.bad.length) {
    L.push(`⚠ ${pauta.bad.length} linha(s) ilegiveis: ${pauta.bad.map((b) => `${b.file}:${b.line}`).join(', ')}`, '');
  }
  // Hipotese que so' existe na campanha e' o oposto de pronta: ninguem sondou, logo
  // nao ha endpoint nem sinal para virar spec. Dizer o numero evita a leitura
  // "pauta vazia = nada a fazer" quando na verdade falta a primeira trilha.
  if (campaignOpen) {
    L.push(`> ${campaignOpen} hipotese(s) aberta(s) só na campanha (\`FINDINGS.md\`), ainda sem sonda: `
      + 'a primeira trilha da Shadow Hunt é o que as transforma em spec.', '');
  }
  if (pauta.eligible.length) {
    L.push('## Fila');
    L.push('');
    L.push(renderQueue(pauta.eligible, pauta.ctx));
  } else {
    L.push('_nenhuma hipotese elegivel: a Shadow Hunt ainda nao deixou sinal com classe, endpoint e evidencia_');
  }
  if (pauta.rejected.length) {
    L.push('');
    L.push('## Recusadas (e por que)');
    L.push('');
    for (const h of pauta.rejected.slice(0, 30)) {
      L.push(`- \`${h.id || '—'}\` · ${h.endpoint || 'sem endpoint'} — ${h.missing.join('; ')}`);
    }
  }
  if (scope?.rewards) {
    L.push('');
    L.push('## Faixas declaradas pelo programa');
    L.push('');
    // Dois formatos em disco: por tier (`{P1:[min,max],...}`) e faixa unica
    // (`{min,max,avgUpper,currency}`), que e' como HackerOne devolve escopo sem
    // tabela por severidade. Imprimir o segundo como se fosse o primeiro rendia
    // "min: sem valor declarado" quatro vezes.
    const r = scope.rewards;
    if (Array.isArray(r) || ('min' in r && !('P1' in r))) {
      const cur = r.currency ? ` ${String(r.currency).toUpperCase()}` : '';
      const band = [r.min, r.max].filter((v) => v != null);
      L.push(`- faixa única${cur}: ${band.length ? band.join('–') : '_sem valor declarado_'}`
        + (r.avgUpper != null ? ` · média até ${r.avgUpper}${cur}` : ''));
      L.push('');
      L.push('_Sem tabela por severidade: a faixa da spec é estimativa, não o que o programa paga por P1/P2._');
    } else {
      for (const [t, v] of Object.entries(r)) {
        const money = Array.isArray(v) ? v.filter(Boolean) : (v == null ? [] : [v]);
        L.push(`- ${t}: ${money.length ? money.join('–') : '_sem valor declarado_'}`);
      }
    }
  }
  return L.join('\n') + '\n';
}

/**
 * Escreve as specs no `scriptsDir` do kit. Nao sobrescreve spec existente sem
 * `--force`: spec em disco pode ter sido escrita a mao e corrigida.
 */
export function emitSpecs({ pauta, scope, program, scriptsDir, onlyChecked = false, force = false }) {
  const written = [];
  const skipped = [];
  const failed = [];
  try { fs.mkdirSync(scriptsDir, { recursive: true }); quarantineSpecStubs(scriptsDir); }
  catch (e) { return { written, skipped, failed: [{ why: `diretorio inacessivel: ${scriptsDir} (${e.code || e.message})` }] }; }

  pauta.eligible.forEach((h, i) => {
    const spec = toSpec(h, { program, scope });
    const chk = checkSpec(spec);
    if (onlyChecked && !chk.ok) { skipped.push({ id: h.id, why: chk.fails.join('; ') }); return; }
    if (!chk.ok) {
      spec.blocked_reason ||= 'pauta-incomplete';
      spec.validation_failures = chk.fails;
    }
    const name = executableSpec(spec) ? specName(program || 'alvo', i) : path.join('pauta', specName(program || 'alvo', i));
    const file = path.join(scriptsDir, name);
    if (fs.existsSync(file) && !force) { skipped.push({ id: h.id, why: `ja existe: ${name}` }); return; }
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, JSON.stringify(spec, null, 2) + '\n');
      written.push({ id: h.id, file: name, ok: chk.ok, fails: chk.fails, severity: spec.severity });
    } catch (e) {
      // Kit fora do alcance de escrita (sandbox, permissao, volume somente-leitura):
      // devolve o motivo e a spec pronta, em vez de estourar no meio da fila.
      failed.push({ id: h.id, file: name, why: `${e.code || e.message}`, spec });
    }
  });
  return { written, skipped, failed };
}
