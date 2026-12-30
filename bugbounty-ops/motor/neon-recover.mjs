#!/usr/bin/env node
// Rebuilds the artifacts of a neon-force run from the conversations it already
// paid for. Nothing is dispatched: this only re-reads existing conversation ids.
//
//   node bugbounty-ops/motor/neon-recover.mjs <slug> [--dry]
//
// It repairs the exact failure mode where a reader crash (exit 1) or a stale
// export made the engine record TIMEOUT while a full answer sat in the DB.

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { extractPlanJson } from './plan-extract.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const BRIEF = path.join(ROOT, 'brief');
const READ_CONV = path.join(ROOT, 'tools', 'pwn', 'read_conv.py');
const PYTHON = process.env.DSH_PYTHON || 'python';

const slug = process.argv[2];
const dry = process.argv.includes('--dry');
if (!slug) {
  console.error('uso: node bugbounty-ops/motor/neon-recover.mjs <slug> [--dry]');
  process.exit(2);
}
if (!fs.existsSync(BRIEF)) {
  console.error('brief/ nao existe em ' + BRIEF);
  process.exit(2);
}

function header(title, model, cid, verdict, guard) {
  const lines = ['# ' + title, '', '- modelo: ' + model, '- conversa: ' + cid, '- veredito: ' + verdict];
  if (guard) lines.push('- guard: ' + guard);
  lines.push('- data: ' + new Date().toISOString());
  return lines.join('\n');
}

function readConv(cid) {
  const r = spawnSync(PYTHON, [READ_CONV, cid, '--allow-live'], {
    encoding: 'utf8',
    env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
  });
  const out = (r.stdout || '').trim();
  if (r.status === 0) return { verdict: 'ANSWERED', body: out };
  if (r.status === 6) return { verdict: 'ANSWERED', body: out, live: true };
  if (r.status === 5) return { verdict: 'PARTIAL', body: out };
  if (r.status === 2) return { verdict: 'PENDING', body: out };
  if (r.status === 3) return { verdict: 'BLOCKED', body: '' };
  const err = String((r.stderr || '') + (r.error ? ' ' + r.error.message : '')).trim().split('\n').pop();
  return { verdict: 'READ_ERROR', body: '', error: 'exit ' + r.status + ': ' + err };
}

function parseOut(file) {
  const text = fs.readFileSync(file, 'utf8');
  const cid = (text.match(/^- conversa:\s*([0-9a-f-]{36})/m) || [])[1];
  const model = (text.match(/^- modelo:\s*(.+)$/m) || [])[1] || '';
  const guard = (text.match(/^- guard:\s*(.+)$/m) || [])[1] || '';
  const title = (text.match(/^# (.+)$/m) || [])[1] || path.basename(file, '.md');
  return { file, cid, model: model.trim(), guard: guard.trim(), title: title.trim(), previous: text };
}

const allBriefs = fs.readdirSync(BRIEF);
const targets = allBriefs
  .filter((f) =>
    (f.startsWith(slug + '-') && f.endsWith('-out.md'))
    || f === slug + '-neon-force-r1.md'
    || f === slug + '-neon-force-r2.md'
    || f === slug + '-neon-review-r1.md'
    || f === slug + '-neon-review-r2.md',
  )
  .map((f) => path.join(BRIEF, f))
  .filter((f) => fs.existsSync(f));

if (!targets.length) {
  console.error('nenhum -out.md ou -neon-{force,review}-r{1,2}.md para ' + slug + ' em ' + BRIEF);
  process.exit(2);
}

let recovered = 0;
let stillEmpty = 0;
for (const file of targets) {
  const t = parseOut(file);
  if (!t.cid) {
    console.log('[skip ] ' + path.basename(file) + ': sem conversa registrada');
    continue;
  }
  const r = readConv(t.cid);
  if (r.verdict === 'READ_ERROR') {
    console.error('[erro ] ' + path.basename(file) + ': ' + r.error);
    stillEmpty++;
    continue;
  }
  const body = r.body || '';
  const isR2 = file.endsWith('-neon-force-r2.md') || file.endsWith('-neon-review-r2.md');
  const out = header(t.title, t.model, t.cid, r.verdict, t.guard) + '\n\n---\n\n' + (body || '(sem corpo)') + '\n';
  const label = path.basename(file).replace(/\.md$/, '');
  console.log('[read ] ' + label + ' ' + r.verdict + ' (' + body.length + ' chars, era ' + t.previous.length + ' bytes)');
  if (!body) { stillEmpty++; continue; }
  if (!dry) fs.writeFileSync(file, out, 'utf8');
  recovered++;

  if (isR2 && (r.verdict === 'ANSWERED' || r.verdict === 'PARTIAL')) {
    const plan = extractPlanJson(body);
    if (plan) {
      const planPath = path.join(BRIEF, slug + '-neon-plan.json');
      if (!dry) fs.writeFileSync(planPath, JSON.stringify(plan, null, 2), 'utf8');
      console.log('[plan ] ' + path.basename(planPath) + ' (' + plan.experiments.length + ' experimentos)');
    } else {
      console.log('[plan ] resposta sem bloco JSON valido: nada extraido');
    }
  }
}

console.log('[fim  ] ' + recovered + ' recuperados, ' + stillEmpty + ' sem corpo' + (dry ? ' (dry)' : ''));
process.exit(recovered ? 0 : 3);
