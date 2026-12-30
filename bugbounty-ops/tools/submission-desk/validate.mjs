import fs from 'node:fs';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { isDeepStrictEqual } from 'node:util';
import { issue, inventorySources, sha256, canonical } from './case.mjs';

const exec = promisify(execFile);
// `execFile` always pipes stdio, and piped stdio needs a named pipe, which the file
// sandbox denies (EPERM). That surfaced as "claim lint failed" on a report that lints
// clean. The exit code is the entire verdict, so spawn with stdio ignored instead.
function lintExit(lint, file) {
  return new Promise(resolve => {
    let settled = false;
    const done = value => { if (!settled) { settled = true; clearTimeout(timer); resolve(value); } };
    const child = spawn(process.execPath, [lint, file, '--json'], { stdio: 'ignore', windowsHide: true });
    const timer = setTimeout(() => { try { child.kill(); } catch { /* already gone */ } done(false); }, 60000);
    child.on('error', () => done(false));
    child.on('exit', code => done(code === 0));
  });
}
export const REVIEW_CATEGORIES = ['scope', 'controls-chain', 'documentation-prior-art', 'impact-severity', 'claim-report', 'sanitization', 'reproducibility', 'form-conformance'];
export const CRITICAL_RAW_EVIDENCE_CATEGORIES = ['controls-chain', 'impact-severity', 'claim-report'];
export function validateCvss({ version, vector, score }) {
  const result = (status, message) => issue('cvss', 'arithmetic', message, status);
  if (version !== '3.1') return result('unverified', 'Unsupported CVSS version; independent calculation required');
  if (typeof vector !== 'string' || !vector.startsWith('CVSS:3.1/')) return result('fail', 'Invalid CVSS 3.1 vector');
  const m = {}, entries = vector.slice(9).split('/');
  const values = { AV: { N: .85, A: .62, L: .55, P: .2 }, AC: { L: .77, H: .44 }, PR: { N: .85, L: .62, H: .27 }, UI: { N: .85, R: .62 }, S: { U: 0, C: 1 }, C: { H: .56, L: .22, N: 0 }, I: { H: .56, L: .22, N: 0 }, A: { H: .56, L: .22, N: 0 } };
  for (const entry of entries) {
    const [k, v, extra] = entry.split(':');
    if (!(k in values)) return result('unverified', 'Only CVSS 3.1 base metrics are supported');
    if (extra || k in m || !(v in values[k])) return result('fail', 'Duplicate or invalid base metric');
    m[k] = v;
  }
  if (Object.keys(m).length !== 8 || typeof score !== 'number' || !Number.isFinite(score)) return result('fail', 'Incomplete base metrics or invalid score');
  // FIRST CVSS 3.1 specification sections 7.1, 7.4 and Appendix A.
  const iss = 1 - (1 - values.C[m.C]) * (1 - values.I[m.I]) * (1 - values.A[m.A]);
  const impact = m.S === 'U' ? 6.42 * iss : 7.52 * (iss - .029) - 3.25 * (iss - .02) ** 15;
  const pr = m.S === 'C' ? ({ N: .85, L: .68, H: .5 })[m.PR] : values.PR[m.PR];
  const exploit = 8.22 * values.AV[m.AV] * values.AC[m.AC] * pr * values.UI[m.UI];
  const raw = impact <= 0 ? 0 : Math.min((m.S === 'C' ? 1.08 : 1) * (impact + exploit), 10);
  const integer = Math.round(raw * 100000);
  const calculated = integer % 10000 === 0 ? integer / 100000 : (Math.floor(integer / 10000) + 1) / 10;
  return { ...result(calculated === score ? 'pass' : 'fail', `CVSS 3.1 base calculated score: ${calculated}`), calculated };
}
export function parseLines(value) {
  // `"1-8"` is the documented form; `[1, 8]` and a bare `"5"` are accepted too.
  // Destructuring the string yielded ['1','-'] and every range failed as non-integer.
  if (Array.isArray(value)) return value.length === 2 ? value.map(Number) : null;
  if (typeof value === 'number') return [value, value];
  if (typeof value !== 'string') return null;
  const single = value.trim().match(/^(\d+)$/);
  if (single) return [Number(single[1]), Number(single[1])];
  const range = value.trim().match(/^(\d+)\s*-\s*(\d+)$/);
  return range ? [Number(range[1]), Number(range[2])] : null;
}
export function resolveEvidence(ref, sources) {
  const s = sources.find(x => x.id === ref.source);
  if (!s) return false;
  const text = fs.readFileSync(s.path, 'utf8'); let value;
  if (ref.pointer !== undefined) {
    value = JSON.parse(text.replace(/^\uFEFF/, ''));
    if (ref.pointer !== '' && !ref.pointer.startsWith('/')) return false;
    for (const part of ref.pointer === '' ? [] : ref.pointer.slice(1).split('/')) {
      const k = part.replace(/~1/g, '/').replace(/~0/g, '~');
      if (value == null || !Object.hasOwn(Object(value), k)) return false;
      value = value[k];
    }
  } else if (ref.lines !== undefined) {
    const parsed = parseLines(ref.lines);
    if (!parsed) return false;
    const [start, end] = parsed, lines = text.split(/\r?\n/);
    // A range past the end of the file is a broken reference, not a silent match.
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1 || end < start || end > lines.length) return false;
    value = lines.slice(start - 1, end).join('\n');
  } else value = text;
  return !Object.hasOwn(ref, 'expected') || isDeepStrictEqual(value, ref.expected);
}
export function referenceIssues(fields, attachments = []) {
  const issues = [], paths = attachments.map(a=>a.path);
  for (const [name, field] of Object.entries(fields || {})) {
    for (const [, token] of String(field.value || '').matchAll(/`([^`\n]+)`/g)) {
      const clean = token.replace(/^\.\//, '');
      if (/^[A-Za-z]:[\\/]|^\\\\|^\/(?:Users|home|tmp)\//.test(clean)) issues.push(issue(`reference:${name}:local-path`, 'reference', 'Portable text contains a local path'));
      // A URI addresses a remote resource; it is not a member of the local archive.
      // Without this guard "http://10.0.0.1/" was reported as an absent archive
      // directory, so any endpoint the report probes in backticks became a blocker.
      if (/^[a-z][a-z0-9+.-]*:\/\//i.test(clean)) continue;
      // A trailing slash is directory intent, not a missing file: require at least one
      // archive path underneath it. Reporting a present directory as absent made every
      // "Receipts are in `receipts/<group>/`" line look like a broken reference.
      if (clean.endsWith('/')) {
        if (!paths.some(p => p.startsWith(clean))) issues.push(issue(`reference:${name}:${clean}`, 'reference', 'Referenced archive directory is absent', 'fail', [clean]));
      } else if (clean.startsWith('receipts/') || clean.startsWith('poc/')) {
        if (!paths.includes(clean)) issues.push(issue(`reference:${name}:${clean}`, 'reference', 'Referenced archive path is absent', 'fail', [clean]));
      } else if (/^[\w.-]+\.(txt|json|md|mjs|py|yaml|eml|http)$/i.test(clean)) {
        const hits = paths.filter(p=>path.posix.basename(p)===clean);
        if (hits.length !== 1) issues.push(issue(`reference:${name}:ambiguous:${clean}`, 'reference', 'Bare filename is missing or ambiguous', 'fail', [clean]));
      }
    }
  }
  return issues;
}

const HTTP_WIRE_RE = /^(?:GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS|TRACE|CONNECT)\s+\S+\s+HTTP\/[\d.]+|^HTTP\/[\d.]+\s+\d{3}\b/m;

function hasWireExchangeObject(node) {
  if (!node || typeof node !== 'object') return false;
  if (Array.isArray(node)) return node.some(hasWireExchangeObject);
  const hasHeaders = node.headers && typeof node.headers === 'object' && !Array.isArray(node.headers) && Object.keys(node.headers).length > 0;
  const hasStatus = Number.isInteger(node.status) || Number.isInteger(node.statusCode);
  const hasBody = typeof node.body === 'string' && node.body.length > 0;
  if (hasStatus && hasHeaders && hasBody) return true;
  if (typeof node.raw === 'string' && HTTP_WIRE_RE.test(node.raw)) return true;
  if (typeof node.rawRequest === 'string' && HTTP_WIRE_RE.test(node.rawRequest)) return true;
  if (typeof node.rawResponse === 'string' && HTTP_WIRE_RE.test(node.rawResponse)) return true;
  return hasWireExchangeObject(node.response) || hasWireExchangeObject(node.exchange);
}

/** Determine whether text contains raw HTTP wire captures rather than summary metadata. */
export function hasRawWireHttp(text) {
  if (typeof text !== 'string' || !text.trim()) return false;
  if (HTTP_WIRE_RE.test(text)) return true;
  try {
    return hasWireExchangeObject(JSON.parse(text.replace(/^\uFEFF/, '')));
  } catch {
    return false;
  }
}

/** Return true when an evidence source is a derived summary JSON (e.g. facts.json) rather than raw wire HTTP or hash-chained PoC output. */
export function isDerivedSummarySource(source) {
  if (!source || source.kind !== 'evidence' || !source.path) return false;
  try {
    const text = fs.readFileSync(source.path, 'utf8');
    if (hasRawWireHttp(text)) return false;
    const parsed = JSON.parse(text.replace(/^\uFEFF/, ''));
    if (!parsed || typeof parsed !== 'object') return false;
    if (Array.isArray(parsed.records) || parsed.capture?.hash) return false;
    return true;
  } catch {
    return false;
  }
}

/** Return true when a source carries verifiable raw HTTP wire evidence. */
export function isRawHttpEvidenceSource(source) {
  if (!source || source.kind !== 'evidence' || !source.path) return false;
  try {
    return hasRawWireHttp(fs.readFileSync(source.path, 'utf8'));
  } catch {
    return false;
  }
}

/** Check whether at least one evidence reference points to a raw HTTP wire evidence source. */
export function hasRawHttpEvidenceRef(refs, sources) {
  if (!Array.isArray(refs) || !refs.length) return false;
  return refs.some(ref => {
    const s = sources.find(x => x.id === ref?.source);
    return isRawHttpEvidenceSource(s);
  });
}

/**
 * Check whether a critical evidence set leans on derived summary JSON (facts.json and any other
 * script-generated synthesis) without also standing on raw HTTP wire bytes.
 *
 * The gate exists to stop summary-only approval, not to demand a wire capture for every claim:
 * a category that cites only captured scope/policy is out of this rule's reach and is judged by
 * the reference/claim gates instead. `scope /rewards/P2` alone therefore does not trip it, while
 * `facts /perfil` + `facts /w05_mesmo_id` does.
 */
export function summaryEvidenceWithoutRaw(refs, sources) {
  if (!Array.isArray(refs) || !refs.length) return false;
  const citedSources = refs.map(ref => sources.find(x => x.id === ref?.source)).filter(Boolean);
  const leansOnSummary = citedSources.some(s => isDerivedSummarySource(s));
  return leansOnSummary && !hasRawHttpEvidenceRef(refs, sources);
}

/**
 * Extract receipt step identifiers cited in report prose or summary-JSON pointers
 * (e.g. w05, w06, w08) and verify that each has a raw HTTP req/res pair in the bundle.
 */
/** Mechanical capture checks; a passing result is not proof of security impact.
 * Sanitized captures may have different byte lengths, so Content-Length cannot
 * establish completeness here. Independent review must inspect the full exchange.
 */
export function rawReceiptIntegrityIssues({input, sources, manifestFiles=null}) {
  const issues=[];
  const files=manifestFiles || input.attachments || [];
  for (const file of files) {
    const match=/\.(req|res)\.(?:txt|http|raw)$/i.exec(file.path || '');
    if (!match) continue;
    const sourceId=file.sourceId || file.source;
    const source=sources.find(s=>s.id===sourceId);
    if (!source) {issues.push(issue(`receipt:${sourceId}:missing`,'reference','Selected HTTP receipt source is missing'));continue;}
    let text;
    try {text=fs.readFileSync(source.path,'utf8').replace(/^\uFEFF/,'');}
    catch {issues.push(issue(`receipt:${sourceId}:missing`,'reference','Selected HTTP receipt is unreadable'));continue;}
    const first=text.split(/\r?\n/,1)[0];
    const request=match[1].toLowerCase()==='req';
    const requestLine=/^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS|TRACE|CONNECT) (\S+) HTTP\/(?:1\.[01]|2(?:\.0)?|3(?:\.0)?)$/.exec(first);
    const lineOk=request ? !!requestLine : /^HTTP\/(?:1\.[01]|2(?:\.0)?|3(?:\.0)?) \d{3}(?: .*)?$/.test(first);
    if (!lineOk || !/\r?\n\r?\n/.test(text)) issues.push(issue(`receipt:${sourceId}:framing`,'reference','HTTP receipt requires a complete request/status line and header/body separator','fail',[file.path]));
    const abbreviated=(request && /\.\.\.|…/.test(requestLine?.[2] || first))
      || /^\s*(?:\[TRUNCATED\]|\[OMITTED\]|<truncated>|<omitted>|\.\.\.|…)\s*$/im.test(text);
    if (abbreviated) issues.push(issue(`receipt:${sourceId}:abbreviated`,'reference','Recapture this exchange: abbreviated request target or explicit omission marker in HTTP receipt','fail',[file.path]));
  }
  return issues;
}

export function citedStepReceiptIssues({ fields, claims = [], attachments = [], manifestFiles = null, sources = [] }) {
  const issues = [];
  const fileList = Array.isArray(manifestFiles) && manifestFiles.length
    ? manifestFiles.map(f => f.path)
    : (attachments || []).map(a => a.path);

  // Discover step naming families already present in raw HTTP receipts (e.g. w01.req.txt -> family prefix "w", width 2).
  const families = new Map();
  const rawSteps = new Map(); // stepId -> { req: bool, res: bool }
  for (const p of fileList) {
    const base = path.posix.basename(String(p || ''));
    const m = /^([a-z]{1,3})(\d{2,3})(?:[-_][^.]*)?\.(req|res)\.(?:txt|http|raw)$/i.exec(base);
    if (m) {
      const prefix = m[1].toLowerCase();
      const stepId = `${prefix}${m[2]}`;
      if (!families.has(prefix)) families.set(prefix, new Set());
      families.get(prefix).add(m[2].length);
      const entry = rawSteps.get(stepId) || { req: false, res: false };
      if (m[3].toLowerCase() === 'req') entry.req = true;
      if (m[3].toLowerCase() === 'res') entry.res = true;
      rawSteps.set(stepId, entry);
    }
  }

  const cited = new Set();
  const texts = [...Object.values(fields || {}).map(field=>field?.value), ...claims.map(claim=>claim?.text)]
    .filter(v => typeof v === 'string' && v.trim().length > 0);

  // Fenced blocks carry wire text, not prose. A bare token inside a fence is payload or a
  // header value, so only an explicit `# w05 - ...` comment there is a citation. Scanning the
  // whole text for bare tokens made `x64` in a User-Agent (`Windows NT 10.0; Win64; x64`) a
  // "cited step" for the F-49 receipt family `x01..x08`, so a complete bundle failed on a
  // string that only says the tester sent a Chrome UA.
  const stripFences = text => text.split(/\r?\n/).reduce((acc, line) => {
    if (/^\s*(?:```|~~~)/.test(line)) { acc.inFence = !acc.inFence; return acc; }
    if (!acc.inFence) acc.out.push(line);
    return acc;
  }, { inFence: false, out: [] }).out.join('\n');

  for (const text of texts) {
    // Explicit step headers, valid inside and outside a fence: `# w05 - ...`
    for (const m of text.matchAll(/(?:^|\n)\s*#\s*([a-z]{1,3}\d{2,3})\b/gi)) {
      cited.add(m[1].toLowerCase());
    }
    const prose = stripFences(text);
    for (const m of prose.matchAll(/\(([a-z]{1,3}\d{2,3})\)/gi)) {
      const id = m[1].toLowerCase();
      const prefix = id.replace(/\d+$/, '');
      if (families.has(prefix)) cited.add(id);
    }
    // Step-prefixed summary fields mentioned in prose, e.g. w05_id, w06_created
    for (const m of prose.matchAll(/\b([a-z]{1,3}\d{2,3})_(?:id|status|created|location|mesmo_id|restaurado|body|res|req)\b/gi)) {
      cited.add(m[1].toLowerCase());
    }
    // A bare token in prose matching a known receipt family prefix+width (e.g. w05 when w01..w04 exist)
    for (const [prefix, widths] of families.entries()) {
      for (const w of widths) {
        const re = new RegExp(`\\b(${prefix}\\d{${w}})\\b`, 'gi');
        for (const m of prose.matchAll(re)) cited.add(m[1].toLowerCase());
      }
    }
  }

  // Also inspect JSON pointers into derived summary JSON sources cited by claims (e.g. /w05_id, /w08_restaurado)
  for (const claim of claims || []) {
    for (const ref of claim.evidence || []) {
      const s = sources.find(x => x.id === ref?.source);
      if (typeof ref?.pointer === 'string' && isDerivedSummarySource(s)) {
        const m = /^\/([a-z]{1,3}\d{2,3})_/i.exec(ref.pointer);
        if (m) cited.add(m[1].toLowerCase());
      }
    }
  }

  for (const stepId of [...cited].sort()) {
    const pair = rawSteps.get(stepId);
    if (!pair || !pair.req || !pair.res) {
      const detail = !pair ? 'no raw req/res files' : (!pair.req ? 'missing .req receipt' : 'missing .res receipt');
      issues.push(issue(
        `bundle:missing-raw-step:${stepId}`,
        'reference',
        `Cited step ${stepId} lacks raw HTTP request/response receipt pair in bundle manifest (${detail})`,
        'fail',
        [stepId],
      ));
    }
  }
  return issues;
}

/** Extract status and body from a raw HTTP response or JSON exchange record. */
export function extractHttpOutcome(text) {
  if (typeof text !== 'string' || !text.trim()) return null;
  try {
    const parsed = JSON.parse(text.replace(/^\uFEFF/, ''));
    const node = Array.isArray(parsed) ? parsed[parsed.length - 1] : (parsed?.response || parsed);
    const status = node?.status ?? node?.statusCode;
    if (Number.isInteger(status)) {
      const body = typeof node.body === 'string' ? node.body : node.body == null ? '' : JSON.stringify(node.body);
      return { status, body };
    }
  } catch { /* fall through to wire HTTP parsing */ }
  const statusMatch = /^HTTP\/[\d.]+\s+(\d{3})\b[^\r\n]*/m.exec(text);
  if (!statusMatch) return null;
  const afterStatus = text.slice(statusMatch.index + statusMatch[0].length);
  const sep = /\r?\n\r?\n/.exec(afterStatus);
  const body = sep ? afterStatus.slice(sep.index + sep[0].length) : '';
  return { status: Number(statusMatch[1]), body };
}

function bodySimilarity(a, b) {
  if (a === b) return 1;
  if (!a || !b) return 0;
  const tokenize = s => s.match(/[A-Za-z0-9_.-]+/g) || [...s];
  const ta = tokenize(a), tb = tokenize(b);
  if (!ta.length && !tb.length) return 1;
  const counts = list => {
    const m = new Map();
    for (const t of list) m.set(t, (m.get(t) || 0) + 1);
    return m;
  };
  const ma = counts(ta), mb = counts(tb);
  let inter = 0;
  for (const [k, v] of ma) inter += Math.min(v, mb.get(k) || 0);
  const union = ta.length + tb.length - inter;
  return union === 0 ? 1 : inter / union;
}

/** Validate that every cited source contains raw HTTP wire lines or a full JSON wire exchange. */
export function validateRawHttpCheck(check, sources) {
  const ids = Array.isArray(check?.sources) ? check.sources : [];
  if (!ids.length) return issue('', 'reproducibility', 'raw-http check requires a non-empty sources list');
  for (const id of ids) {
    const s = sources.find(x => x.id === id);
    if (!s) return issue('', 'reproducibility', `Missing raw-http source: ${id}`);
    const text = fs.readFileSync(s.path, 'utf8');
    if (!hasRawWireHttp(text)) return issue('', 'reproducibility', `Source ${id} lacks raw HTTP wire request/response or full wire exchange`);
  }
  return issue('', 'reproducibility', 'Raw HTTP wire evidence verified', 'pass');
}

/** Detect JSON error envelopes returned under HTTP 200 (GraphQL, JSON-RPC, WordPress admin-ajax). */
export function isApplicationErrorBody(body) {
  if (typeof body !== 'string' || !body.trim()) return false;
  try {
    const parsed = JSON.parse(body.replace(/^\uFEFF/, ''));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return false;
    if (parsed.success === false || parsed.ok === false) return true;
    if (Array.isArray(parsed.errors) && parsed.errors.length > 0 && (parsed.data == null || (typeof parsed.data === 'object' && Object.values(parsed.data).every(v => v == null)))) return true;
    if (typeof parsed.error === 'string' && parsed.error.trim().length > 0 && parsed.data == null) return true;
    if (parsed.error && typeof parsed.error === 'object' && parsed.data == null && parsed.result == null) return true;
  } catch { /* non-JSON body */ }
  return false;
}

/** Validate differential attack vs negative-control HTTP outcomes after stripping echoed payloads. */
export function validateDifferentialCheck(check, sources) {
  const atkSrc = sources.find(x => x.id === check?.attackSource);
  const ctlSrc = sources.find(x => x.id === check?.controlSource);
  if (!atkSrc || !ctlSrc) return issue('', 'reproducibility', 'Differential check requires valid attackSource and controlSource');
  const atk = extractHttpOutcome(fs.readFileSync(atkSrc.path, 'utf8'));
  const ctl = extractHttpOutcome(fs.readFileSync(ctlSrc.path, 'utf8'));
  if (!atk || !ctl) return issue('', 'reproducibility', 'Differential check sources must contain parseable HTTP status and body');
  const strip = body => {
    let out = String(body || '');
    for (const p of check.stripPayloads || []) {
      const token = String(p || '');
      if (token) out = out.split(token).join('');
    }
    return out.trim();
  };
  const aBody = strip(atk.body);
  const cBody = strip(ctl.body);
  const minDivergence = typeof check.minDivergence === 'number' && Number.isFinite(check.minDivergence) ? check.minDivergence : 0.05;
  const divergence = 1 - bodySimilarity(aBody, cBody);
  const atkOk = atk.status >= 200 && atk.status < 300;
  const atkAppError = !check.allowErrorEnvelope && isApplicationErrorBody(atk.body);
  const ctlDenied = [401, 403, 404, 422].includes(ctl.status);
  const ok = atkOk && !atkAppError && aBody.length > 0 && (ctlDenied || divergence >= minDivergence);
  return issue('', 'reproducibility', ok
    ? `Differential verified (attack ${atk.status}, control ${ctl.status}, divergence ${divergence.toFixed(3)})`
    : atkAppError
      ? `Differential rejected: attack returned HTTP ${atk.status} with an application-level error envelope (use state-mutation check if write succeeded out-of-band)`
      : `Differential collapsed or failed (attack ${atk.status}, control ${ctl.status}, divergence ${divergence.toFixed(3)})`,
  ok ? 'pass' : 'fail');
}

/**
 * Validate a 3-stage state mutation (Before -> Mutate -> Verify-After, with optional Cleanup).
 * Proves persistence/effect via an independent read containing a unique marker absent before mutation,
 * rather than trusting an opaque HTTP 200/204/302 from the write handler.
 */
export function validateStateMutationCheck(check, sources) {
  const beforeSrc = sources.find(x => x.id === check?.beforeSource);
  const mutateSrc = sources.find(x => x.id === check?.mutateSource);
  const afterSrc = sources.find(x => x.id === check?.afterSource);
  const marker = typeof check?.marker === 'string' ? check.marker.trim() : '';
  if (!beforeSrc || !mutateSrc || !afterSrc || !marker) {
    return issue('', 'reproducibility', 'state-mutation check requires valid beforeSource, mutateSource, afterSource, and non-empty marker');
  }
  const before = extractHttpOutcome(fs.readFileSync(beforeSrc.path, 'utf8'));
  const mutate = extractHttpOutcome(fs.readFileSync(mutateSrc.path, 'utf8'));
  const after = extractHttpOutcome(fs.readFileSync(afterSrc.path, 'utf8'));
  if (!before || !mutate || !after) {
    return issue('', 'reproducibility', 'state-mutation sources must contain parseable raw HTTP status and body');
  }
  if (before.body.includes(marker)) {
    return issue('', 'reproducibility', `state-mutation failed: marker "${marker}" was already present in beforeSource (dirty initial state)`);
  }
  if (!after.body.includes(marker)) {
    return issue('', 'reproducibility', `state-mutation failed: marker "${marker}" not observed in afterSource (persistence not proved)`);
  }
  if (check.cleanupSource) {
    const cleanupSrc = sources.find(x => x.id === check.cleanupSource);
    if (!cleanupSrc) return issue('', 'reproducibility', `Missing state-mutation cleanupSource: ${check.cleanupSource}`);
    const cleanup = extractHttpOutcome(fs.readFileSync(cleanupSrc.path, 'utf8'));
    if (!cleanup) return issue('', 'reproducibility', 'state-mutation cleanupSource must contain parseable raw HTTP status and body');
    if (cleanup.body.includes(marker)) {
      return issue('', 'reproducibility', `state-mutation failed: marker "${marker}" still present in cleanupSource (state not reverted)`);
    }
  }
  return issue('', 'reproducibility', `State mutation verified (before ${before.status} absent -> mutate ${mutate.status} -> after ${after.status} marker present)`, 'pass');
}

const GENESIS_HASH = '0'.repeat(64);

/** Verify a poc-evidence SHA-256 hash chain (.jsonl or manifest.json) and replay MATCH verdict. */
export function validatePocHashChainCheck(check, sources) {
  const s = sources.find(x => x.id === check?.source);
  if (!s) return issue('', 'reproducibility', 'Missing poc-hash-chain source');
  const raw = fs.readFileSync(s.path, 'utf8').replace(/^\uFEFF/, '');
  let records = [];
  let isManifest = false;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) records = parsed;
    else if (parsed && typeof parsed === 'object') {
      if (Array.isArray(parsed.records)) records = parsed.records;
      else {
        isManifest = true;
        records = [parsed.capture, ...(parsed.replays || []), ...(parsed.anchors || [])].filter(Boolean);
      }
    }
  } catch {
    records = raw.split(/\r?\n/).filter(l => l.trim()).map(l => JSON.parse(l));
  }
  if (!records.length) return issue('', 'reproducibility', 'PoC evidence chain is empty');
  let prev = GENESIS_HASH;
  for (let i = 0; i < records.length; i++) {
    const rec = records[i];
    if (!rec || typeof rec !== 'object' || typeof rec.hash !== 'string') return issue('', 'reproducibility', `Malformed chain record at index ${i}`);
    const { hash, ...body } = rec;
    if (sha256(canonical(body)) !== hash) return issue('', 'reproducibility', `PoC chain hash mismatch at ${rec.id || i}`);
    if (!isManifest) {
      if (rec.prev !== prev) return issue('', 'reproducibility', `PoC chain link broken at ${rec.id || i}`);
      prev = hash;
    }
  }
  const expectedExit = check.expectedExitCode ?? 0;
  const captures = records.filter(r => r.type === 'capture' && r.payload?.exitCode === expectedExit);
  if (!captures.length) return issue('', 'reproducibility', `No capture record with exitCode ${expectedExit}`);
  if (check.requireReplayMatch !== false) {
    const matched = captures.some(c => records.some(r => r.type === 'replay' && r.payload?.ref === c.id && r.payload?.verdict === 'MATCH'));
    if (!matched) return issue('', 'reproducibility', 'No matching replay MATCH record for capture');
  }
  return issue('', 'reproducibility', `PoC hash chain verified (${records.length} record(s))`, 'pass');
}
export async function validateRevision({ caseRecord, revision, sourceInventory }) {
  const input = revision.input, inv = sourceInventory || inventorySources(input), issues = [...inv.issues];
  const add = (id, cat, ok, message, missing = false) => issues.push(issue(id, cat, message, ok ? 'pass' : missing ? 'unverified' : 'fail'));
  add('input:claims', 'input', Array.isArray(input.claims) && input.claims.length > 0, 'Claims are required');
  add('input:author', 'input', !!input.authorContext, 'Author context is required');
  add('input:root-cause', 'input', !!input.rootCause, 'Root cause is required', true);
  for (const kind of ['scope', 'policy']) add(`input:${kind}`, 'input', inv.sources.some(s=>s.kind===kind), `Captured ${kind} source is required`, true);
  const claims = new Map(), observations = new Map();
  for (const o of input.observations || []) {
    add(`observation:${o.id}:identity`, 'observation', !!o.id && !observations.has(o.id) && !!o.runId && !!o.actor && inv.sources.some(s=>s.id===o.source), 'Observation identity, source, actor and run required');
    observations.set(o.id,o);
  }
  for (const claim of input.claims || []) {
    add(`claim:${claim.id}:identity`, 'claim', !!claim.id && !claims.has(claim.id), 'Claim IDs must be unique'); claims.set(claim.id,claim);
    add(`claim:${claim.id}:status`, 'claim', ['demonstrated','partially demonstrated','plausible','hypothetical','contradicted'].includes(claim.status), 'Claim status must be explicit');
    add(`claim:${claim.id}:context`, 'claim', !!claim.text && !!claim.environment && claim.actors?.length > 0 && claim.runIds?.length > 0 && Array.isArray(claim.limits), 'Claim actor, run, environment and limits required', true);
    add(`claim:${claim.id}:evidence`, 'reference', claim.evidence?.length > 0, 'Claim evidence is required', true);
    for (const [i, ref] of (claim.evidence || []).entries()) {
      let ok = false; try { ok = resolveEvidence(ref, inv.sources); } catch { /* source malformed */ }
      add(`claim:${claim.id}:evidence:${i}`, 'reference', ok, 'Evidence reference and stated literal value must match');
    }
    if (claim.status === 'demonstrated' && claim.evidence?.length > 0) {
      const onlyDerived = claim.evidence.every(ref => isDerivedSummarySource(inv.sources.find(x => x.id === ref?.source)));
      if (onlyDerived) {
        issues.push(issue(
          `claim:${claim.id}:raw-evidence`,
          'reference',
          `Demonstrated claim ${claim.id} relies solely on derived summary JSON without raw HTTP wire receipt`,
          'fail',
        ));
      }
    }
    if (claim.requiredObservationKind) add(`claim:${claim.id}:observation-kind`, 'claim', (claim.observationIds || []).some(id=>observations.get(id)?.kind===claim.requiredObservationKind && observations.get(id)?.outcome==='success'), 'Claim requires an observation of the stated kind');
  }
  for (const chain of input.chains || []) {
    const rows = (chain.observations || []).map(id=>observations.get(id));
    const ok = rows.length > 1 && rows.every(Boolean) && rows.every(o=>o.outcome==='success') && new Set(rows.map(o=>o.runId)).size===1 && chain.relationships?.length > 0;
    add(`chain:${chain.id}`, 'chain', ok, 'A chain needs one successful run and explicit actor/object relationships; report cross-run observations separately');
  }
  for (const check of input.checks || []) {
    let result;
    if (check.kind === 'cvss') result = validateCvss(check);
    else if (check.kind === 'count') {
      const rows=(check.inputs||[]).map(id=>observations.get(id));
      result=issue('', 'arithmetic', 'Successful distinct observations must match declared count', rows.every(Boolean) && new Set(check.inputs).size===rows.length && rows.filter(o=>o?.outcome==='success').length===check.expected ? 'pass':'fail');
    } else if (check.kind === 'time-delta') {
      const [a,b]=check.inputs||[], tolerance=check.tolerance ?? 0;
      const valid=[a,b,check.expected,tolerance].every(x=>typeof x==='number' && Number.isFinite(x)) && tolerance>=0 && ['seconds','milliseconds'].includes(check.unit);
      result=issue('', 'arithmetic', 'Time difference must match declared value and units', valid && Math.abs((b-a)-check.expected)<=tolerance ? 'pass':'fail');
    } else if (check.kind === 'raw-http') {
      try { result = validateRawHttpCheck(check, inv.sources); } catch { result = issue('', 'reproducibility', 'Failed reading raw-http source'); }
    } else if (check.kind === 'differential') {
      try { result = validateDifferentialCheck(check, inv.sources); } catch { result = issue('', 'reproducibility', 'Failed reading differential sources'); }
    } else if (check.kind === 'state-mutation') {
      try { result = validateStateMutationCheck(check, inv.sources); } catch { result = issue('', 'reproducibility', 'Failed reading state-mutation sources'); }
    } else if (check.kind === 'poc-hash-chain') {
      try { result = validatePocHashChainCheck(check, inv.sources); } catch { result = issue('', 'reproducibility', 'Malformed poc-hash-chain source'); }
    } else result=issue('', 'arithmetic', 'Unsupported check needs independent verification', 'unverified');
    issues.push({...result,id:`check:${check.id}`});
  }
  for (const name of ['title','description','impact','asset','weakness','severity']) {
    const f=input.fields?.[name]; add(`field:${name}`, 'field', typeof f?.value==='string' && f.value.trim().length>0, 'Required field is empty');
    if (f) {
      add(`field:${name}:claims`, 'claim', f.claimIds?.length>0 && f.claimIds.every(id=>claims.has(id)), 'Every field must identify supporting claims');
      add(`field:${name}:hypothesis`, 'claim', !(f.claimIds||[]).some(id=>['hypothetical','contradicted'].includes(claims.get(id)?.status)), 'Unsupported claim must not be emitted as report fact');
    }
  }
  issues.push(...referenceIssues(input.fields, input.attachments));
  issues.push(...rawReceiptIntegrityIssues({input,sources:inv.sources,manifestFiles:revision.packageManifest?.files}));
  issues.push(...citedStepReceiptIssues({
    fields: input.fields,
    claims: input.claims,
    attachments: input.attachments,
    manifestFiles: revision.packageManifest?.files,
    sources: inv.sources,
  }));
  for (const category of REVIEW_CATEGORIES) {
    const r=(input.semanticChecks||[]).find(x=>x.category===category);
    const resolved = r?.status==='pass' && r.evidence?.length>0 && r.evidence.every(ref=> {try {return resolveEvidence(ref, inv.sources);} catch {return false;}});
    add(`semantic:${category}`, 'semantic', resolved, 'Independent semantic verification required: '+category, !r || r.status==='unverified');
    if (resolved && CRITICAL_RAW_EVIDENCE_CATEGORIES.includes(category) && summaryEvidenceWithoutRaw(r.evidence, inv.sources)) {
      issues.push(issue(
        `semantic:${category}:raw-evidence`,
        'semantic',
        `Critical semantic check ${category} cannot pass using only derived summary JSON without raw HTTP wire evidence`,
        'fail',
      ));
    }
  }
  // Supplementary prose lint; never a semantic approval. Use stdin-free argument arrays.
  const lint = path.resolve(import.meta.dirname,'..','claim-lint.mjs');
  for (const s of inv.sources.filter(s=>s.kind==='report' && s.path.endsWith('.md'))) {
    if (await lintExit(lint, s.path)) issues.push(issue(`lint:${s.id}`, 'lint', 'Supplementary claim lint passed','pass'));
    else issues.push(issue(`lint:${s.id}`, 'lint', 'Supplementary claim lint failed; inspect source locally'));
  }
  return { issues, blocked: issues.some(x=>x.status!=='pass') };
}
export function renderAudit({ issues, previousLedger = [] }) {
  const old=new Map(previousLedger.map(x=>[x.id,x]));
  const ledger=issues.map(x=>({...x,history:[...(old.get(x.id)?.history||[]),...(old.has(x.id) && old.get(x.id).status!==x.status ? [{status:old.get(x.id).status}] : [])]}));
  for (const x of previousLedger) if (!ledger.some(y=>y.id===x.id)) ledger.push({...x,status:'unverified',message:'Check disappeared; resolve explicitly before approval'});
  return {ledger,markdown:ledger.map(x=>`- ${x.status}: ${x.id} — ${x.message}`).join('\n')+'\n'};
}
