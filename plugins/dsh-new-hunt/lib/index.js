import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const HARNESS_ROOT = path.join(os.homedir(), 'Desktop', 'Yuri', 'deepseek-harness');
const DEFAULT_ENGAGEMENTS_ROOT = path.join(HARNESS_ROOT, 'bugbounty-ops', 'esteira', 'engagements');
const ROUTE_PATH = '/api/dsh-new-hunt/create';
const MAX_BODY_BYTES = 8192;

export const name = 'dsh-new-hunt';
export const inject = ['webServer'];

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function validateFolderName(raw) {
  const nameStr = String(raw || '').trim();
  if (!nameStr || nameStr === '.' || nameStr === '..') {
    throw new Error('Nome de pasta inválido');
  }
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/.test(nameStr)) {
    throw new Error('Use apenas letras, números, ponto, traço ou underscore (até 64 chars)');
  }
  if (nameStr.includes('..') || nameStr.includes('/') || nameStr.includes('\\')) {
    throw new Error('Nome de pasta não pode conter separadores ou ".."');
  }
  return nameStr;
}

/**
 * Host loader entry for dsh-new-hunt.
 * Registers POST /api/dsh-new-hunt/create on DSH's own local webServer so the
 * browser client can scaffold isolated engagement folders even when DSH's
 * directory picker serves "native" mode.
 */
export function apply(ctx) {
  try {
    fs.mkdirSync(DEFAULT_ENGAGEMENTS_ROOT, { recursive: true });
  } catch {
    // non-fatal if root cannot be created at boot
  }

  ctx.effect(() =>
    ctx.webServer.register({
      kind: 'exact',
      path: ROUTE_PATH,
      handler: async (req, res) => {
        if (req.method !== 'POST') {
          res.writeHead(405, { allow: 'POST' });
          res.end();
          return;
        }

        const origin = req.headers.origin;
        if (origin) {
          let expectedOrigin;
          try {
            expectedOrigin = ctx.webServer.getOrigin();
          } catch {
            expectedOrigin = undefined;
          }
          if (expectedOrigin && origin !== expectedOrigin) {
            sendJson(res, 403, { ok: false, error: 'Forbidden origin' });
            return;
          }
        }

        try {
          const body = await readJsonBody(req);
          const folderName = validateFolderName(body?.name);

          const rootResolved = path.resolve(DEFAULT_ENGAGEMENTS_ROOT);
          const targetPath = path.resolve(rootResolved, folderName);
          if (!targetPath.startsWith(rootResolved + path.sep)) {
            sendJson(res, 400, { ok: false, error: 'Target path outside engagements root' });
            return;
          }

          fs.mkdirSync(targetPath, { recursive: true });
          fs.mkdirSync(path.join(targetPath, 'state'), { recursive: true });
          fs.mkdirSync(path.join(targetPath, 'artifacts', 'evidence'), { recursive: true });

          const agentsFile = path.join(targetPath, 'AGENTS.md');
          if (!fs.existsSync(agentsFile)) {
            const content = [
              `# Hunt Cockpit: ${folderName}`,
              '',
              '## Target Contract (preencher no turno 1 apos confirmar escopo)',
              '- **Program / Platform:** <TBD>',
              '- **Canonical Slug:** <TBD> (gravar em `state/workspace-link.json` para evitar split-brain)',
              '- **In-Scope / Out-of-Scope:** <TBD>',
              '- **Auth / Accounts:** <TBD> (Multi-account exige A×B em `state/ab-matrix.json`)',
              '- **Goal:** P1/P2/P3 com impacto real (auth, authz, business logic, chain)',
              '',
              '## Memoria Persistente & Grafo (`state/`, `artifacts/evidence/`)',
              '- `state/hypothesis-graph.json` — grafo unico de superficies, hipoteses, `chain_fuel` e pivots',
              '- `state/dead-ends.md` + `state/dead-ends.jsonl` — vetores descartados (NAO repetir)',
              '- `state/arsenal-brief.md` / `state/wave-handoff.md` — briefing compacto e proxima onda',
              '',
              '## Loop Obrigatorio da Bancada (Dual-Encoding)',
              `1. **Bootstrap:** \`node "${HARNESS_ROOT}\\bugbounty-ops\\motor\\hunt-arsenal.mjs" bootstrap --target <slug> --classes <cls> --features <feat>\` (gera \`state/method-checklist.json\` + playbooks CBH)`,
              `2. **Exaurir Metodos & Playbooks:** rode \`next-methods --target <slug>\`, leia o \`SKILL.md\` retornado, execute no alvo, salve evidencia e marque \`mark-method --target <slug> --id <id> --status tested_negative|confirmed|chain_fuel --evidence <arq>\``,
              `3. **Grafo & Sync:** \`node "${HARNESS_ROOT}\\bugbounty-ops\\motor\\hypothesis-graph.mjs" add-hypothesis|update-status|add-primitive|propose-chains|sync --target <slug>\``,
              `4. **2-Fail Pivot + Pass-2 Adversarial:** \`node "${HARNESS_ROOT}\\bugbounty-ops\\motor\\hunt-arsenal.mjs" pivot --target <slug> --barrier "<barreira>"\` e \`node "${HARNESS_ROOT}\\bugbounty-ops\\motor\\hunt-wave-runner.mjs" adversarial-review --target <slug>\``,
              `5. **HARD STOP GATE:** E PROIBIDO encerrar a caca ou escrever HANDOFF sem rodar \`node "${HARNESS_ROOT}\\bugbounty-ops\\motor\\hunt-closure-gate.mjs" --target <slug>\` e obter \`EXIT 0\`. Se der \`EXIT 1\`, rode \`hunt-wave-runner.mjs next --target <slug>\` e continue.`,
              '',
            ].join('\n');
            fs.writeFileSync(agentsFile, content, 'utf8');
          }

          const graphFile = path.join(targetPath, 'state', 'hypothesis-graph.json');
          if (!fs.existsSync(graphFile)) {
            fs.writeFileSync(
              graphFile,
              JSON.stringify({
                version: 1,
                slug: folderName,
                updatedAt: new Date().toISOString(),
                wave: 1,
                surfaces: [],
                hypotheses: [],
                primitives: [],
                chains: [],
                rotations: [],
              }, null, 2) + '\n',
              'utf8'
            );
          }

          const ledgerFile = path.join(targetPath, 'state', 'tool-ledger.json');
          if (!fs.existsSync(ledgerFile)) {
            fs.writeFileSync(ledgerFile, JSON.stringify({ entries: [] }, null, 2) + '\n', 'utf8');
          }

          const deadJsonlFile = path.join(targetPath, 'state', 'dead-ends.jsonl');
          if (!fs.existsSync(deadJsonlFile)) {
            fs.writeFileSync(deadJsonlFile, '', 'utf8');
          }

          const linkFile = path.join(targetPath, 'state', 'workspace-link.json');
          if (!fs.existsSync(linkFile)) {
            fs.writeFileSync(
              linkFile,
              JSON.stringify({
                canonicalSlug: folderName,
                canonicalDir: targetPath,
                linkedAt: new Date().toISOString(),
              }, null, 2) + '\n',
              'utf8'
            );
          }

          const hypothesesFile = path.join(targetPath, 'state', 'hypotheses.md');
          if (!fs.existsSync(hypothesesFile)) {
            fs.writeFileSync(
              hypothesesFile,
              `# Hypotheses — ${folderName}\n\n| ID | Surface / Class | Hypothesis | Status | Next Discriminator |\n|---|---|---|---|---|\n`,
              'utf8'
            );
          }

          const deadEndsFile = path.join(targetPath, 'state', 'dead-ends.md');
          if (!fs.existsSync(deadEndsFile)) {
            fs.writeFileSync(
              deadEndsFile,
              `# Dead Ends — ${folderName}\n\n- (Registrar vetores testados e descartados com o motivo exato para nao repetir apos compactacao)\n`,
              'utf8'
            );
          }

          sendJson(res, 200, {
            ok: true,
            path: targetPath,
            folderName,
          });
        } catch (err) {
          sendJson(res, 400, {
            ok: false,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      },
    })
  );
}
