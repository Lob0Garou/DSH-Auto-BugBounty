#!/usr/bin/env node
// scope-meta.mjs — preenche os metadados de programa que o gate de escopo exige.
//
// Histórico do defeito: em 2026-12-02 o `scope.json` do `acme-og` tinha
// `vrt: "1.19.1"` (versão do motor de captura, não a tabela do programa),
// nenhum `programRegime` e `knownIssues: null`. O preflight passava, o gate de
// duplicata rodava com cobertura zero, e o relatório saiu P4 + duplicado.
//
// A partir de hoje `engagement.mjs::inspectScope` reprova captura fresca sem os
// três campos. Este script é o produtor deles — sem ele, o gate é um deadlock,
// porque nenhuma ferramenta escrevia esses dados.
//
// Uso:
//   node bugbounty-ops/tools/scope-meta.mjs --scope <scope.json> [opções]
//
//   --scope <path>          scope.json a completar (obrigatório)
//   --profile <path>        account-profile.json; lê `mbb` para decidir restrictive
//   --known-issues <path>   JSON de uma captura real: {status, payload?, source?}
//   --restrictive true|false  força o regime (vence o profile)
//   --source <texto>        origem do regime (default: profile|default-conservative)
//   --dry-run               mostra o que seria gravado, sem escrever
//
// Sempre grava `<scope>.bak-<timestamp>.json` antes de mutar.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeKnownIssuesCapture, knownIssuesCaptured } from '../esteira/lib/known-issues.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OPS = path.dirname(HERE);
const TAXONOMY = path.join(OPS, 'tools', 'submission-desk', 'vrt-taxonomy.json');

function arg(name, fallback = undefined) {
  const i = process.argv.indexOf(`--${name}`);
  if (i < 0) return fallback;
  const v = process.argv[i + 1];
  return v === undefined || v.startsWith('--') ? true : v;
}

// vrtOptions: as categorias de topo da taxonomia do programa. Elas são o que o
// formulário de submissão oferece; a prioridade mora nas folhas, não aqui.
function deriveVrtOptions() {
  const raw = JSON.parse(fs.readFileSync(TAXONOMY, 'utf8'));
  const roots = Array.isArray(raw?.content) ? raw.content : [];
  const prioritiesOf = (node) => {
    const out = new Set();
    const walk = (n) => {
      if (!n) return;
      if (typeof n.priority === 'string' && /^P[1-5]$/.test(n.priority)) out.add(n.priority);
      for (const c of n.children || []) walk(c);
    };
    walk(node);
    return [...out].sort();
  };
  return roots
    .filter((n) => n && typeof n.id === 'string')
    .map((n) => ({ id: n.id, label: String(n.name ?? n.id), priorities: prioritiesOf(n) }));
}

function readJson(p) {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; }
}

function resolveRegime(scope, profilePath, forced) {
  const slug = String(scope.slug || '');
  const profile = profilePath ? readJson(profilePath) : null;
  if (forced === 'true' || forced === true) return { restrictive: true, source: 'flag' };
  if (forced === 'false' || forced === false) return { restrictive: false, source: 'flag' };
  if (profile) {
    // MBB = programa com janela e slots limitados: cada submissão desperdiçada é
    // custo, então o regime é restritivo mesmo quando o programa não diz nada.
    const mbb = profile.mbb ?? profile.programs?.[slug]?.mbb ?? null;
    const platform = String(scope.platform || '').toLowerCase();
    const perProgram = profile.programs?.[slug] ?? profile[platform]?.[slug] ?? null;
    if (perProgram && typeof perProgram.restrictive === 'boolean') {
      return { restrictive: perProgram.restrictive, source: profilePath };
    }
    if (mbb && (mbb.slots || mbb.windowDays)) {
      return { restrictive: true, source: `${profilePath}#mbb`, mbb: { slots: mbb.slots ?? null, windowDays: mbb.windowDays ?? null } };
    }
  }
  return { restrictive: true, source: 'default-conservative' };
}

function main() {
  const scopePath = arg('scope');
  if (!scopePath || scopePath === true) {
    console.error('uso: node bugbounty-ops/tools/scope-meta.mjs --scope <scope.json> [--profile <p>] [--known-issues <c>] [--restrictive true|false] [--dry-run]');
    process.exit(2);
  }
  const scope = readJson(scopePath);
  if (!scope) { console.error(`scope ilegivel: ${scopePath}`); process.exit(1); }

  const at = new Date().toISOString();
  const regime = resolveRegime(scope, arg('profile'), arg('restrictive'));
  const vrtOptions = deriveVrtOptions();

  let knownIssues;
  const capturePath = arg('known-issues');
  if (capturePath && capturePath !== true) {
    const capture = readJson(capturePath);
    if (!capture) { console.error(`captura ilegivel: ${capturePath}`); process.exit(1); }
    knownIssues = normalizeKnownIssuesCapture(capture.payload ?? null, {
      status: Number(capture.status ?? 0),
      source: String(capture.source ?? capturePath),
      capturedAt: at,
    });
  } else {
    // Sem captura: isso é LACUNA REGISTRADA, não "tudo certo". O gate de
    // duplicata libera só com override explícito no caso.
    knownIssues = normalizeKnownIssuesCapture(null, { status: 0, source: 'not-captured', capturedAt: at });
  }

  const next = {
    ...scope,
    programRegime: { restrictive: regime.restrictive, source: regime.source, ...(regime.mbb ? { mbb: regime.mbb } : {}), at },
    vrtOptions,
    knownIssues,
  };

  console.log(`escopo: ${scopePath}`);
  console.log(`  platform=${scope.platform} slug=${scope.slug} capturedAt=${scope.capturedAt}`);
  console.log(`  programRegime: restrictive=${next.programRegime.restrictive} source=${next.programRegime.source}`);
  console.log(`  vrtOptions: ${vrtOptions.length} categorias (${vrtOptions.slice(0, 4).map((o) => o.id).join(', ')}...)`);
  console.log(`  knownIssues: captured=${knownIssues.captured} locked=${knownIssues.locked === true} status=${knownIssues.status} readable=${knownIssuesCaptured(knownIssues)}`);

  if (arg('dry-run') === true) { console.log('  --dry-run: nada gravado'); return; }

  const bak = `${scopePath}.bak-${at.replace(/[:.]/g, '-')}.json`;
  fs.copyFileSync(scopePath, bak);
  fs.writeFileSync(scopePath, `${JSON.stringify(next, null, 2)}\n`);
  console.log(`  gravado. backup: ${bak}`);
}

main();
