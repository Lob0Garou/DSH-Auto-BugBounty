import crypto from 'node:crypto';
import {
  DEFAULT_HARNESS_ROOT,
  loadCaseDetail,
  loadLiveTelemetryState,
  readPacketArtifact,
} from './telemetry-reader.mjs';

const STATE_ROUTE = '/api/dsh-hunt-live/state';
const STREAM_ROUTE = '/api/dsh-hunt-live/stream';
const CASE_ROUTE = '/api/dsh-hunt-live/case';
const ARTIFACT_ROUTE = '/api/dsh-hunt-live/artifact';

export const name = 'dsh-hunt-live';
export const inject = ['webServer'];

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  res.end(JSON.stringify(payload));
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

function digestState(payload) {
  // Ignore volatile generatedAt timestamp when deciding whether to push a new SSE frame
  const stable = { ...payload, generatedAt: null };
  return crypto.createHash('sha1').update(JSON.stringify(stable)).digest('hex');
}

export function apply(ctx) {
  const harnessRoot = process.env.DSH_HARNESS_ROOT || DEFAULT_HARNESS_ROOT;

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
          const assetId = url.searchParams.get('assetId') || null;
          sendJson(res, 200, loadLiveTelemetryState({ harnessRoot, assetId }));
        } catch (err) {
          sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : String(err) });
        }
      },
    }),
  );

  ctx.effect(() =>
    ctx.webServer.register({
      kind: 'exact',
      path: STREAM_ROUTE,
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
        const url = new URL(req.url || '/', 'http://127.0.0.1');
        const assetId = url.searchParams.get('assetId') || null;

        res.writeHead(200, {
          'content-type': 'text/event-stream; charset=utf-8',
          'cache-control': 'no-cache, no-transform',
          connection: 'keep-alive',
        });

        let lastHash = '';
        let closed = false;

        const pushIfChanged = (force = false) => {
          if (closed) return;
          try {
            const payload = loadLiveTelemetryState({ harnessRoot, assetId });
            const h = digestState(payload);
            if (force || h !== lastHash) {
              lastHash = h;
              res.write(`event: state\ndata: ${JSON.stringify(payload)}\n\n`);
            }
          } catch (err) {
            res.write(`event: error\ndata: ${JSON.stringify({ error: String(err?.message || err) })}\n\n`);
          }
        };

        pushIfChanged(true);
        const pollTimer = setInterval(() => pushIfChanged(false), 1500);
        const pingTimer = setInterval(() => {
          if (!closed) {
            try { res.write(': keepalive\n\n'); } catch { /* ignore */ }
          }
        }, 15000);

        const cleanup = () => {
          if (closed) return;
          closed = true;
          clearInterval(pollTimer);
          clearInterval(pingTimer);
        };
        req.on('close', cleanup);
        res.on('close', cleanup);
      },
    }),
  );

  ctx.effect(() =>
    ctx.webServer.register({
      kind: 'exact',
      path: CASE_ROUTE,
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
          const assetId = url.searchParams.get('assetId');
          const caseId = url.searchParams.get('caseId');
          const version = url.searchParams.get('version');
          sendJson(res, 200, loadCaseDetail({ harnessRoot, assetId, caseId, version }));
        } catch (err) {
          sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : String(err) });
        }
      },
    }),
  );

  ctx.effect(() =>
    ctx.webServer.register({
      kind: 'exact',
      path: ARTIFACT_ROUTE,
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
          const assetId = url.searchParams.get('assetId');
          const caseId = url.searchParams.get('caseId');
          const version = url.searchParams.get('version');
          const packetFile = url.searchParams.get('file');
          sendJson(res, 200, readPacketArtifact({ harnessRoot, assetId, caseId, version, packetFile }));
        } catch (err) {
          sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : String(err) });
        }
      },
    }),
  );
}
