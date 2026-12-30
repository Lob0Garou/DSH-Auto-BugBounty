// cdp.mjs — the browser layer the esteira does not have.
//
// Reconstructed from the recovered tool contracts in
// `prettyrecon-re/recovered/tools-full.json` (12 browser tools) and the CDP helpers
// `k6`, `_C`, `gp`, `hp`, `yp` in the shipped bundle. Same protocol, same shape of
// result, one deliberate difference: the scope gate lives *inside* every entry point
// and takes a URL predicate, so no caller can reach the browser without passing it.
// The original wired its gate to 17 named MCP tools and left `Bash` open; here there
// is no second path in.
//
// Transport is raw CDP over WebSocket against a Chrome started with
// `--remote-debugging-port`. No dependency, no SDK.
//
//   import { captureNetwork, visitRoutes, screenshot } from './cdp.mjs';
//   const isAllowed = scopePolicy({ assets, outOfScope });
//   await captureNetwork({ cdpBase, url, isAllowed });

const DEFAULT_SETTLE_MS = 1500;
const MAX_REQUESTS = 200;
const MAX_ROUTES = 40;
const MAX_SNAPSHOT = 60;

export class CdpError extends Error {
  constructor(message) { super(message); this.name = 'CdpError'; }
}
export class ScopeError extends Error {
  constructor(url) { super(`out of scope: ${url}`); this.name = 'ScopeError'; this.url = url; }
}

// ── transport ───────────────────────────────────────────────────────────────

/** Minimal CDP client: request/response by id, plus an event subscription list. */
class Session {
  #socket;
  #nextId = 1;
  #pending = new Map();
  #handlers = [];
  #closed = false;

  constructor(socket) {
    this.#socket = socket;
    socket.addEventListener('message', (ev) => this.#onMessage(String(ev.data)));
    socket.addEventListener('close', () => this.#failAll(new CdpError('connection closed')));
    socket.addEventListener('error', () => this.#failAll(new CdpError('connection error')));
  }

  static async connect(wsUrl, { timeoutMs = 10000 } = {}) {
    const socket = new WebSocket(wsUrl);
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new CdpError(`websocket open timed out: ${wsUrl}`)), timeoutMs);
      socket.addEventListener('open', () => { clearTimeout(timer); resolve(); }, { once: true });
      socket.addEventListener('error', () => { clearTimeout(timer); reject(new CdpError(`websocket failed: ${wsUrl}`)); }, { once: true });
    });
    return new Session(socket);
  }

  #onMessage(raw) {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    if (msg.id !== undefined) {
      const entry = this.#pending.get(msg.id);
      if (!entry) return;
      this.#pending.delete(msg.id);
      if (msg.error) entry.reject(new CdpError(`${entry.method}: ${msg.error.message ?? 'protocol error'}`));
      else entry.resolve(msg.result ?? {});
      return;
    }
    if (typeof msg.method === 'string') {
      for (const h of this.#handlers) {
        try { h(msg.method, msg.params ?? {}); } catch { /* a listener must not break the session */ }
      }
    }
  }

  #failAll(err) {
    this.#closed = true;
    for (const [, entry] of this.#pending) entry.reject(err);
    this.#pending.clear();
  }

  send(method, params = {}) {
    if (this.#closed) return Promise.reject(new CdpError('session closed'));
    const id = this.#nextId++;
    return new Promise((resolve, reject) => {
      this.#pending.set(id, { resolve, reject, method });
      try { this.#socket.send(JSON.stringify({ id, method, params })); }
      catch (e) { this.#pending.delete(id); reject(new CdpError(`send failed: ${e.message}`)); }
    });
  }

  /** Subscribe to events. Returns an unsubscribe function. */
  on(fn) { this.#handlers.push(fn); return () => { this.#handlers = this.#handlers.filter((h) => h !== fn); }; }

  close() { try { this.#socket.close(); } catch { /* already gone */ } this.#failAll(new CdpError('closed by caller')); }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Normalise the debugger base: accept `127.0.0.1:9229`, `http://host:port`, or a full URL. */
export function cdpBaseOf(value) {
  const raw = String(value ?? '').trim();
  if (!raw) throw new CdpError('cdpBase is empty');
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `http://${raw}`;
  const url = new URL(withScheme);
  return `${url.protocol}//${url.host}`;
}

async function cdpJson(cdpBase, path, { method = 'GET', timeoutMs = 5000 } = {}) {
  const res = await fetch(`${cdpBase}${path}`, { method, signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new CdpError(`${method} ${path} -> ${res.status}`);
  return res.json();
}

/** Is a debugger actually listening here, and what is it? */
export async function probe(cdpBase) {
  const base = cdpBaseOf(cdpBase);
  try {
    const version = await cdpJson(base, '/json/version');
    return { ok: true, cdpBase: base, browser: version.Browser ?? null, protocolVersion: version['Protocol-Version'] ?? null };
  } catch (e) {
    return { ok: false, cdpBase: base, error: e.message };
  }
}

/** Open a tab and return its target descriptor. */
async function openTab(cdpBase, url) {
  const target = await cdpJson(cdpBase, `/json/new?${encodeURIComponent(url)}`, { method: 'PUT' });
  if (!target?.webSocketDebuggerUrl) throw new CdpError('new tab exposes no webSocketDebuggerUrl');
  return target;
}

async function closeTab(cdpBase, id) {
  await fetch(`${cdpBase}/json/close/${id}`, { signal: AbortSignal.timeout(5000) }).catch(() => {});
}

/**
 * Run `fn(session)` against a fresh tab on `url`, always closing the tab.
 * Every entry point below funnels through here, so the scope check cannot be skipped.
 *
 * `navigate: false` opens the tab and hands over the session *before* navigating, so a
 * caller that needs to enable a domain (Network, Log) does so before the first request
 * fires. Getting this wrong loses every event — the tab is already loading by the time
 * the listener is attached.
 */
async function withTab({ cdpBase, url, isAllowed, settleMs = DEFAULT_SETTLE_MS, navigate = true }, fn) {
  const base = cdpBaseOf(cdpBase);
  if (typeof isAllowed !== 'function') throw new CdpError('isAllowed predicate is required — the scope gate is not optional');
  if (!isAllowed(url)) throw new ScopeError(url);

  const target = await openTab(base, url);
  const session = await Session.connect(target.webSocketDebuggerUrl);
  try {
    const go = async () => {
      await session.send('Page.enable').catch(() => {});
      await session.send('Page.navigate', { url }).catch(() => {});
      await sleep(settleMs);
    };
    if (navigate) await go();
    return await fn(session, target, go);
  } finally {
    session.close();
    await closeTab(base, target.id);
  }
}

// ── operations ──────────────────────────────────────────────────────────────

/**
 * Navigate to `url` and capture every request the page makes.
 * Mirrors the `capture_network` tool and the `gp()` helper.
 * Returns `{ captured, inScope, byMethod, writeRequests, requests }`.
 */
export async function captureNetwork({
  cdpBase, url, isAllowed, maxRequests = MAX_REQUESTS, settleMs = DEFAULT_SETTLE_MS,
}) {
  const seen = new Map();   // url -> record
  const byId = new Map();   // requestId -> url
  const mime = new Map();   // url -> mimeType

  const requests = await withTab({ cdpBase, url, isAllowed, settleMs, navigate: false }, async (session, _target, go) => {
    await session.send('Network.enable');
    const off = session.on((method, params) => {
      if (seen.size >= maxRequests) return;
      if (method === 'Network.requestWillBeSent') {
        const req = params.request;
        if (!req?.url || !req.url.startsWith('http')) return;
        byId.set(params.requestId, req.url);
        if (seen.has(req.url)) return;
        seen.set(req.url, {
          url: req.url,
          method: req.method ?? 'GET',
          hasBody: Boolean(req.postData),
          contentType: mime.get(req.url) ?? null,
          inScope: isAllowed(req.url),
        });
        return;
      }
      if (method === 'Network.responseReceived') {
        const type = params.response?.mimeType;
        const target = byId.get(params.requestId);
        if (!type || !target) return;
        mime.set(target, type);
        const rec = seen.get(target);
        if (rec && !rec.contentType) seen.set(target, { ...rec, contentType: type });
      }
    });
    // listener is live before the first byte is requested
    await go();
    off();
    return [...seen.values()];
  });

  const byMethod = {};
  for (const r of requests) byMethod[r.method] = (byMethod[r.method] ?? 0) + 1;
  return {
    captured: requests.length,
    inScope: requests.filter((r) => r.inScope).length,
    writeRequests: requests.filter((r) => r.method !== 'GET' && r.method !== 'HEAD').length,
    byMethod,
    requests,
  };
}

/**
 * Visit JS-discovered route literals and report which actually render.
 * Mirrors `visit_routes` and `yp()`.
 */
export async function visitRoutes({
  cdpBase, routes, baseUrl, isAllowed, maxRoutes = MAX_ROUTES, settleMs = DEFAULT_SETTLE_MS,
}) {
  const base = cdpBaseOf(cdpBase);
  let origin;
  try { origin = new URL(baseUrl).origin; } catch { throw new CdpError(`baseUrl is not a URL: ${baseUrl}`); }
  if (!isAllowed(baseUrl)) throw new ScopeError(baseUrl);

  const out = [];
  for (const route of routes.slice(0, maxRoutes)) {
    let url;
    try { url = new URL(route, baseUrl).toString(); } catch { continue; }
    if (!isAllowed(url)) {
      out.push({ route, url, status: 0, rendered: false, inScope: false, note: 'out of scope' });
      continue;
    }
    let status = 0;
    let contentType = null;
    let finalUrl = url;
    let rendered = false;
    try {
      rendered = await withTab({ cdpBase: base, url, isAllowed, settleMs, navigate: false }, async (session, _target, go) => {
        await session.send('Network.enable').catch(() => {});
        const off = session.on((method, params) => {
          if (method !== 'Network.responseReceived') return;
          const r = params.response;
          if (r?.url === url || r?.url === finalUrl) { status = r.status ?? 0; contentType = r.mimeType ?? null; }
        });
        await go();
        off();
        try {
          const loc = await session.send('Runtime.evaluate', { expression: 'location.href', returnByValue: true });
          if (loc?.result?.value) finalUrl = loc.result.value;
        } catch { /* evaluation is best-effort */ }
        try {
          const body = await session.send('Runtime.evaluate', {
            expression: 'document.body ? document.body.innerText.trim().length : 0',
            returnByValue: true,
          });
          return (body?.result?.value ?? 0) > 0;
        } catch { return false; }
      });
    } catch (e) {
      out.push({ route, url, status: 0, rendered: false, inScope: true, note: e.message });
      continue;
    }
    out.push({ route, url: finalUrl, status, rendered, inScope: true, contentType });
  }
  return {
    visited: out.length,
    rendered: out.filter((r) => r.rendered).length,
    routes: out,
  };
}

/**
 * Screenshot `url` into `outDir`. Mirrors `capture_screenshot` and `hp()`.
 * Returns `{ path, bytes }`.
 */
export async function screenshot({
  cdpBase, url, isAllowed, outDir, name = 'shot', fullPage = false, settleMs = DEFAULT_SETTLE_MS,
}) {
  const data = await withTab({ cdpBase, url, isAllowed, settleMs }, async (session) => {
    const shot = await session.send('Page.captureScreenshot', fullPage
      ? { format: 'png', captureBeyondViewport: true }
      : { format: 'png' });
    return shot?.data ?? '';
  });
  if (!data) throw new CdpError('screenshot capture returned no image');

  const { mkdir, writeFile } = await import('node:fs/promises');
  const { join } = await import('node:path');
  const dir = outDir || '.';
  await mkdir(dir, { recursive: true });
  const safe = String(name).replace(/[^a-z0-9_-]+/gi, '-').slice(0, 60) || 'shot';
  const file = join(dir, `${safe}-${Date.now()}.png`);
  const buf = Buffer.from(data, 'base64');
  await writeFile(file, buf);
  return { path: file, bytes: buf.length };
}

/** Visible interactive elements with a usable selector. Mirrors `take_snapshot`. */
export async function snapshot({ cdpBase, url, isAllowed, limit = MAX_SNAPSHOT, settleMs = DEFAULT_SETTLE_MS }) {
  const expression = `(() => {
    const cap = ${Math.max(1, Math.min(200, limit))};
    const sel = 'a[href],button,input,select,textarea,[role=button],[onclick]';
    const out = [];
    for (const el of document.querySelectorAll(sel)) {
      if (out.length >= cap) break;
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      const label = (el.innerText || el.value || el.getAttribute('aria-label') ||
                     el.getAttribute('placeholder') || el.getAttribute('name') || '').trim().slice(0, 80);
      let selector = el.tagName.toLowerCase();
      if (el.id) selector += '#' + el.id;
      else if (el.getAttribute('name')) selector += '[name="' + el.getAttribute('name') + '"]';
      out.push({ selector, tag: el.tagName.toLowerCase(), type: el.type || null, label,
                 href: el.getAttribute('href') || null });
    }
    return out;
  })()`;
  return withTab({ cdpBase, url, isAllowed, settleMs }, async (session) => {
    const res = await session.send('Runtime.evaluate', { expression, returnByValue: true });
    return res?.result?.value ?? [];
  });
}

/** Evaluate an expression in the page and return its JSON value. Mirrors `evaluate_script`. */
export async function evaluate({ cdpBase, url, isAllowed, expression, settleMs = DEFAULT_SETTLE_MS }) {
  if (!expression || typeof expression !== 'string') throw new CdpError('expression is required');
  return withTab({ cdpBase, url, isAllowed, settleMs }, async (session) => {
    const res = await session.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (res?.exceptionDetails) throw new CdpError(res.exceptionDetails.text ?? 'evaluation threw');
    return res?.result?.value ?? null;
  });
}

/** Navigate and report the final URL, title and status. Mirrors `navigate_page`. */
export async function navigate({ cdpBase, url, isAllowed, settleMs = DEFAULT_SETTLE_MS }) {
  return withTab({ cdpBase, url, isAllowed, settleMs }, async (session) => {
    const info = await session.send('Runtime.evaluate', {
      expression: '({ url: location.href, title: document.title })',
      returnByValue: true,
    });
    return { url: info?.result?.value?.url ?? url, title: info?.result?.value?.title ?? null };
  });
}
