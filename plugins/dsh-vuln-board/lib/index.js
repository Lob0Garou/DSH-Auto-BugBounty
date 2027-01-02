import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { loadBoardState, updateChainStatus } from './board-data.mjs';

const STATE_ROUTE = '/api/dsh-vuln-board/state';
const CHAIN_ROUTE = '/api/dsh-vuln-board/chain-status';
const MAX_BODY_BYTES = 8192;

const ALLOWED_ROOTS = [
  path.resolve(path.join(os.homedir(), 'Desktop', 'Yuri', 'deepseek-harness')),
  path.resolve(path.join(os.homedir(), 'Desktop', 'Yuri')),
];

export const name = 'dsh-vuln-board';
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

function checkSameOrigin(req, webServer) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const expected = webServer.getOrigin();
    return !expected || origin === expected;
  } catch {
    return true;
  }
}

function validateWorkspacePath(raw) {
  const str = String(raw || '').trim();
  if (!str) return null;
  const resolved = path.resolve(str);
  const allowed = ALLOWED_ROOTS.some((root) => resolved === root || resolved.startsWith(root + path.sep));
  if (!allowed) throw new Error('Workspace fora das raízes permitidas');
  if (!fs.existsSync(resolved)) throw new Error('Pasta do workspace não encontrada');
  return resolved;
}

export function apply(ctx) {
  ctx.effect(() =>
    ctx.webServer.register({
      kind: 'exact',
      path: STATE_ROUTE,
      handler: async (req, res) => {
        if (req.method !== 'GET') {
          res.writeHead(405, { allow: 'GET' });
          res.end();
          return;
        }
        if (!checkSameOrigin(req, ctx.webServer)) {
          sendJson(res, 403, { ok: false, error: 'Forbidden origin' });
          return;
        }
        try {
          const url = new URL(req.url || '/', 'http://127.0.0.1');
          const wsRaw = url.searchParams.get('workspace');
          const sessionId = url.searchParams.get('sessionId') || null;
          const overrideRaw = url.searchParams.get('overrideDir');
          const ws = validateWorkspacePath(wsRaw);
          const overrideDir = overrideRaw ? validateWorkspacePath(overrideRaw) : null;
          if (!ws && !overrideDir) {
            sendJson(res, 200, {
              ok: true,
              workspacePath: null,
              slug: null,
              counts: { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0, INFO: 0 },
              totalVulns: 0,
              vulns: [],
              chains: [],
              availableEngagements: [],
              updatedAt: new Date().toISOString(),
            });
            return;
          }
          const board = loadBoardState(ws, { sessionId, overrideDir });
          sendJson(res, 200, { ok: true, ...board });
        } catch (err) {
          sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : String(err) });
        }
      },
    })
  );

  ctx.effect(() =>
    ctx.webServer.register({
      kind: 'exact',
      path: CHAIN_ROUTE,
      handler: async (req, res) => {
        if (req.method !== 'POST') {
          res.writeHead(405, { allow: 'POST' });
          res.end();
          return;
        }
        if (!checkSameOrigin(req, ctx.webServer)) {
          sendJson(res, 403, { ok: false, error: 'Forbidden origin' });
          return;
        }
        try {
          const body = await readJsonBody(req);
          const ws = body?.workspace ? validateWorkspacePath(body.workspace) : null;
          const overrideDir = body?.overrideDir ? validateWorkspacePath(body.overrideDir) : null;
          if (!ws && !overrideDir) throw new Error('Workspace obrigatório');
          const board = updateChainStatus(ws || overrideDir, {
            chainId: body?.chainId,
            status: body?.status,
            fromId: body?.fromId,
            toId: body?.toId,
            title: body?.title,
            escalatedTier: body?.escalatedTier || 'HIGH',
            rationale: body?.rationale || '',
            overrideDir,
          }, { sessionId: body?.sessionId || null });
          sendJson(res, 200, { ok: true, ...board });
        } catch (err) {
          sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : String(err) });
        }
      },
    })
  );
}
