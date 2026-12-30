#!/usr/bin/env node
// bugbounty-ops/motor/doors.mjs — porta bloqueada vira decisao de gasto.
//
//   node bugbounty-ops/motor/doors.mjs --target <slug> --report
//   node bugbounty-ops/motor/doors.mjs --target <slug> --ask blind|door|invariants [--angle <id>]
//
// Le somente estado local. Nao faz rede, nao escreve em state/, nao infere
// categoria de porta. Exit: 0 ok · 4 uso invalido.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveEngagementDir } from '../lib/engagement-paths.mjs';
import { normalizeDeadEnd } from './doors/normalize.mjs';
import { classifyPrerequisite, isClosedByMeasurement, summarizePrerequisites } from './doors/prerequisite.mjs';
import { computeCoverage } from './doors/coverage.mjs';
import { renderDoors, renderHeadline } from './doors/render.mjs';

const SLUG_RE = /^[a-z0-9][a-z0-9._-]*$/i;

function readJsonl(file) {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, 'utf8').split('\n').flatMap((raw, index) => {
    if (!raw.trim()) return [];
    const line = index + 1;
    try { return [{ row: JSON.parse(raw), line }]; }
    catch { return [{ row: undefined, line }]; }
  });
}

function readJson(file) {
  if (!fs.existsSync(file)) return null;
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
}

/** @returns {Promise<{slug, engagementDir, doors, classifications, summary, coverage, closed, unknown, unparsed, markdown}>} */
export async function buildReport({ slug, root = process.cwd() } = {}) {
  if (!slug || !SLUG_RE.test(slug)) {
    const err = new Error('uso: node bugbounty-ops/motor/doors.mjs --target <slug> --report|--ask <modo>');
    err.exitCode = 4;
    throw err;
  }
  const engagementDir = resolveEngagementDir(slug, { root });
  const stateDir = path.join(engagementDir, 'state');

  const scope = readJson(path.join(stateDir, 'scope.json'));
  const hypotheses = readJsonl(path.join(stateDir, 'hypotheses.jsonl'))
    .filter(({ row }) => row !== undefined).map(({ row }) => row);
  const deadEndFiles = fs.existsSync(stateDir)
    ? fs.readdirSync(stateDir).filter((f) => /^dead-ends.*\.jsonl$/.test(f)).sort()
    : [];
  const doors = [];
  const unparsed = [];
  const unparsedLocations = [];
  for (const file of deadEndFiles) {
    for (const { row, line } of readJsonl(path.join(stateDir, file))) {
      const door = normalizeDeadEnd(row);
      if (door) doors.push(door);
      else {
        unparsed.push(row ?? null);
        unparsedLocations.push({ file, line });
      }
    }
  }
  const classifications = doors.map((door) => ({ door, prerequisite: classifyPrerequisite(door) }));
  const counted = summarizePrerequisites(classifications);
  // O headline conta PORTA, e porta e o registro que nomeia um pre-requisito.
  // `total` do summarize inclui os sem classificacao (contrato do teste unitario),
  // entao aqui o denominador do k/N e derivado dele.
  const summary = { ...counted, total: counted.total - counted.unclassified };
  const closed = classifications.filter((c) => !c.prerequisite && isClosedByMeasurement(c.door));
  const unknown = classifications.filter((c) => !c.prerequisite && !isClosedByMeasurement(c.door));

  const coverage = scope?.assets
    ? computeCoverage({ assets: scope.assets, hypotheses })
    : { payable: false, reason: 'cobertura não calculada — scope.json ausente' };

  const markdown = renderDoors({ slug, classifications, closed, unknown, summary, coverage, unparsed, unparsedLocations });
  return { slug, engagementDir, doors, classifications, summary, coverage, closed, unknown, unparsed, markdown };
}

async function main(argv) {
  let slug = null;
  let root = process.cwd();
  let action = null;
  let askMode = null;
  let angle = null;
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--target') slug = argv[++i] ?? null;
    else if (a === '--root') root = path.resolve(argv[++i] ?? root);
    else if (a === '--report') action = 'report';
    else if (a === '--ask') { action = 'ask'; askMode = argv[++i] ?? null; }
    else if (a === '--angle') angle = argv[++i] ?? null;
    else { console.error(`argumento desconhecido: ${a}`); process.exit(4); }
  }
  if (!slug || !action) { console.error('uso: doors.mjs --target <slug> --report|--ask <modo>'); process.exit(4); }
  const report = await buildReport({ slug, root });
  if (action === 'report') {
    process.stdout.write(report.markdown);
    console.error(renderHeadline(report.summary));
    return;
  }
  const { renderAsk } = await import('./doors/ask.mjs');
  process.stdout.write(renderAsk({ report, mode: askMode, angle }));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((err) => {
    console.error(err.message);
    process.exit(err.exitCode ?? 1);
  });
}
