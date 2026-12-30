#!/usr/bin/env node
// check-angles.mjs — gate mecanico para state/angles.json e consulta previa de metodos.
//
// Uso:
//   node bugbounty-ops/motor/check-angles.mjs --target <slug> [--min-angles 3] [--require-methods] [--root <dir>]
//
// Exit: 0 quando valido · 2 reprovado (angles/methods ausentes ou incompletos) · 4 uso invalido

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveEngagementPath } from '../lib/engagement-paths.mjs';
import { inspectAngles, inspectMethodsConsulted } from '../esteira/lib/preflight.mjs';

export function checkAnglesGate({ slug, root = process.cwd(), minAngles = 3, requireMethods = false } = {}) {
  if (!slug || !/^[a-z0-9][a-z0-9._-]*$/i.test(slug)) {
    const err = new Error('uso: node bugbounty-ops/motor/check-angles.mjs --target <slug> [--min-angles 3] [--require-methods]');
    err.exitCode = 4;
    throw err;
  }
  const estDir = path.join(root, 'bugbounty-ops', 'esteira');
  const anglesFile = resolveEngagementPath(slug, 'state/angles.json', { root, estDir });
  const stateDir = path.dirname(anglesFile);
  const angles = inspectAngles(stateDir, { minAngles });
  const methods = inspectMethodsConsulted(stateDir);
  const problems = [...angles.problems];
  if (requireMethods && (!methods.exists || methods.invalid || methods.count === 0)) {
    problems.push(methods.exists
      ? 'state/methods_consulted.json invalido ou vazio'
      : 'state/methods_consulted.json ausente — rode motor/methods/query.mjs --target <slug> antes');
  }
  return {
    ok: problems.length === 0,
    slug,
    stateDir,
    angles,
    methods,
    problems,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  let slug = null;
  let root = process.cwd();
  let minAngles = 3;
  let requireMethods = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--target') slug = argv[++i] ?? null;
    else if (argv[i] === '--root') root = path.resolve(argv[++i] ?? root);
    else if (argv[i] === '--min-angles') minAngles = Number(argv[++i] ?? 3);
    else if (argv[i] === '--require-methods') requireMethods = true;
    else {
      console.error(`argumento desconhecido: ${argv[i]}`);
      process.exit(4);
    }
  }
  try {
    const res = checkAnglesGate({ slug, root, minAngles, requireMethods });
    if (!res.ok) {
      for (const p of res.problems) console.error(`ANGLE GATE FAIL: ${p}`);
      process.exit(2);
    }
    console.log(`angles ok: ${res.angles.valid}/${res.angles.count} em ${res.angles.file}`
      + (res.methods.exists ? ` · methods_consulted: ${res.methods.count}` : ''));
  } catch (err) {
    console.error(err.message);
    process.exit(err.exitCode || 4);
  }
}
