#!/usr/bin/env node
// bugbounty-ops/motor/reconcile-angles.mjs — one-shot.
//
// A deriva medida: 41 angulos usam `discriminator` onde o gate le
// `expected_discriminator`; 48 nao tem `class` e 51 nao tem `proving_request`
// executavel. O primeiro e mecanico; os outros dois sao autoria (medido:
// `classOf` resolve 16 dos 48 pelo texto da hipotese, e 0 dos 51 requests sao
// extraiveis de probe/discriminator). Este script conserta o mecanico, PROPOE o
// que a funcao canonica resolve, e emite worklist do resto. Nunca inventa.
//
//   node bugbounty-ops/motor/reconcile-angles.mjs --root . [--apply] [--worklist <saida.md>]
//
// Exit: 0 nada pendente · 1 worklist pendente (sinal) · 4 uso invalido.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { classOf } from '../esteira/lib/bridge.mjs';

const VERB_RE = /^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\s+\S+/i;

export function planAngle(angle) {
  const missing = [];
  if (!String(angle?.class ?? '').trim()) missing.push('class');
  if (!VERB_RE.test(String(angle?.proving_request ?? '').trim())) missing.push('proving_request');
  if (!String(angle?.expected_discriminator ?? '').trim()) missing.push('expected_discriminator');
  if (!String(angle?.surface ?? '').trim()) missing.push('surface');
  const proposedClass = missing.includes('class') ? classOf(angle) : null;
  return { angle_id: angle?.angle_id ?? null, missing, proposedClass };
}

export function reconcile({ root = process.cwd(), apply = false, slug = null } = {}) {
  const base = path.join(root, 'bugbounty-ops', 'esteira', 'engagements');
  const dirs = fs.existsSync(base)
    ? fs.readdirSync(base).filter((d) => fs.existsSync(path.join(base, d, 'state', 'angles.json')))
    : [];
  const targets = slug ? dirs.filter((d) => d === slug) : dirs;

  const result = { files: 0, renamed: 0, bothPresent: 0, worklist: [], unreadable: [] };
  for (const dir of targets) {
    const file = path.join(base, dir, 'state', 'angles.json');
    let parsed;
    try { parsed = JSON.parse(fs.readFileSync(file, 'utf8')); }
    catch { result.unreadable.push({ dir, file }); continue; }

    const list = Array.isArray(parsed) ? parsed : (parsed.angles ?? null);
    if (!Array.isArray(list)) { result.unreadable.push({ dir, file }); continue; }
    result.files += 1;

    let dirty = false;
    for (const angle of list) {
      if (!angle || typeof angle !== 'object') continue;
      const hasExpected = Boolean(String(angle.expected_discriminator ?? '').trim());
      const hasLegacy = Boolean(String(angle.discriminator ?? '').trim());
      if (!hasExpected && hasLegacy) { angle.expected_discriminator = angle.discriminator; result.renamed += 1; dirty = true; }
      else if (hasExpected && hasLegacy) result.bothPresent += 1;
      const plan = planAngle(angle);
      if (plan.missing.length) result.worklist.push({ dir, ...plan });
    }

    if (dirty && apply) {
      const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15);
      fs.copyFileSync(file, `${file}.bak-${stamp}`);
      fs.writeFileSync(file, `${JSON.stringify(parsed, null, 2)}\n`);
    }
  }
  return result;
}

export function renderWorklist(result) {
  const lines = ['# Worklist de ângulos', ''];
  lines.push(`${result.worklist.length} ângulo(s) com campo obrigatório faltando.`, '');
  lines.push('`class` marcada como proposta vem do `classOf` sobre o texto da hipótese e **exige confirmação** — não foi escrita.', '');
  lines.push('| engajamento | angle_id | falta | class proposta |', '|---|---|---|---|');
  for (const row of result.worklist) {
    lines.push(`| ${row.dir} | ${row.angle_id ?? '?'} | ${row.missing.join(', ')} | ${row.proposedClass ?? '—'} |`);
  }
  return `${lines.join('\n')}\n`;
}

async function main(argv) {
  let root = process.cwd(); let apply = false; let worklist = null; let slug = null;
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--root') root = path.resolve(argv[++i] ?? root);
    else if (a === '--apply') apply = true;
    else if (a === '--worklist') worklist = argv[++i] ?? null;
    else if (a === '--target') slug = argv[++i] ?? null;
    else { console.error(`argumento desconhecido: ${a}`); process.exit(4); }
  }
  const result = reconcile({ root, apply, slug });
  if (worklist) {
    const out = path.resolve(worklist);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, renderWorklist(result));
  }
  console.log(JSON.stringify({
    files: result.files, renamed: result.renamed, bothPresent: result.bothPresent,
    pending: result.worklist.length, unreadable: result.unreadable.length, applied: apply,
  }, null, 2));
  if (result.worklist.length) process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((err) => { console.error(err.message); process.exit(err.exitCode ?? 1); });
}
