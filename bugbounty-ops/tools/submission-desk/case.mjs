import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';

export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
export function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object') return '{' + Object.keys(value).sort().map(k => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}';
  return JSON.stringify(value);
}
export const issue = (id, category, message, status = 'fail', paths = []) => ({ id, category, status, message, paths });
export const readJson = p => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
export function writeJson(p, data, exclusive = false) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  if (exclusive) { fs.writeFileSync(p, JSON.stringify(data, null, 2) + '\n', { flag: 'wx' }); return; }
  const tmp = p + '.' + randomUUID() + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n');
  fs.renameSync(tmp, p);
}
export function inside(root, candidate) {
  const rel = path.relative(root, candidate);
  return rel === '' || (!path.isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + path.sep));
}
// On Windows, `fs.realpathSync` (the JS implementation) does NOT resolve directory
// junctions — it returns the junction path unchanged, so a junction placed inside an
// allowed root silently launders a path to anywhere else on disk. The native variant
// does resolve them. Containment checks must use this, never the plain call.
export function realpath(p) {
  return fs.realpathSync.native ? fs.realpathSync.native(p) : fs.realpathSync(p);
}
export function confined(root, relative) {
  if (typeof relative !== 'string' || !relative || path.isAbsolute(relative) || /[:\\]/.test(relative)) throw new Error('Unsafe relative path');
  const target = path.resolve(root, relative);
  if (!inside(path.resolve(root), target)) throw new Error('Path outside case');
  // Existing ancestors must not redirect generated output outside its case.
  let ancestor = target;
  while (!fs.existsSync(ancestor)) { const parent = path.dirname(ancestor); if (parent === ancestor) break; ancestor = parent; }
  if (fs.existsSync(root) && !inside(realpath(root), realpath(ancestor))) throw new Error('Symlink outside case');
  return target;
}
export function programIdentity(platform, url) {
  // YesWeHack serves public program pages at yeswehack.com/programs/<slug>; without an
  // entry here no YesWeHack case could be created at all, which blocked the EZVIZ
  // engagement even though scope-first captured it from that platform.
  const hosts = { hackerone: 'hackerone.com', bugcrowd: 'bugcrowd.com', intigriti: 'app.intigriti.com', yeswehack: 'yeswehack.com' };
  const u = new URL(url);
  if (!hosts[platform] || u.protocol !== 'https:' || u.hostname !== hosts[platform] || u.username || u.password || u.port || u.search || u.hash || !u.pathname.split('/').filter(Boolean).length) throw new Error('Invalid canonical program URL');
  return u.origin + u.pathname.replace(/\/+$/, '');
}
export function readCase(caseDir) {
  if (!path.isAbsolute(caseDir)) throw new Error('Absolute case path required');
  const c = readJson(path.join(caseDir, 'case.json'));
  if (c.schema !== 'submission-case/v1' || realpath(c.caseDir) !== realpath(caseDir) || programIdentity(c.platform, c.programUrl) !== c.programUrl) throw new Error('Case identity mismatch');
  return c;
}
export function readRevision(caseDir, id) {
  if (!/^\d{4,}$/.test(id || '')) throw new Error('Invalid revision ID');
  return readJson(confined(caseDir, `revisions/${id}/revision.json`));
}
export function appendEvent(caseDir, data) {
  fs.appendFileSync(confined(caseDir, 'events.jsonl'), JSON.stringify({ at: new Date().toISOString(), ...data }) + '\n');
}
export function createCase({ engagementDir, platform, programUrl, findingId, inputPath }) {
  if (!path.isAbsolute(engagementDir) || !path.isAbsolute(inputPath)) throw new Error('Absolute engagement and input paths required');
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,95}$/.test(findingId || '') || /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(findingId)) throw new Error('Unsafe finding ID');
  const identity = programIdentity(platform, programUrl), root = realpath(engagementDir);
  const input = readJson(inputPath), caseDir = confined(root, `submission-desk/${findingId}`);
  fs.mkdirSync(path.dirname(caseDir), { recursive: true });
  fs.mkdirSync(caseDir); // Exclusive creation; never adopt a case from another program.
  const rootCauseId = input?.triageGate?.rootCauseId ?? input?.fields?.rootCauseId?.value ?? null;
  if (rootCauseId !== null && !/^[a-z0-9][a-z0-9-]{2,63}$/.test(String(rootCauseId))) throw new Error('Unsafe rootCauseId (expected lowercase slug, 3-64 chars)');
  const c = { schema: 'submission-case/v1', caseDir, engagementDir: root, platform, programUrl: identity, findingId, rootCauseId, revisionId: null, state: 'imported' };
  writeJson(path.join(caseDir, 'case.json'), c, true);
  createRevision(caseDir, input);
  return readCase(caseDir);
}
export function createRevision(caseDir, input, requestedId) {
  const c = readCase(caseDir);
  const id = requestedId || String(Number(c.revisionId || 0) + 1).padStart(4, '0');
  if (!/^\d{4,}$/.test(id)) throw new Error('Invalid revision ID');
  const dir = confined(caseDir, `revisions/${id}`);
  fs.mkdirSync(path.dirname(dir), { recursive: true }); fs.mkdirSync(dir);
  const r = { id, identity: { platform: c.platform, programUrl: c.programUrl, findingId: c.findingId }, input };
  writeJson(path.join(dir, 'revision.json'), r, true);
  writeJson(path.join(caseDir, 'case.json'), { ...c, revisionId: id });
  appendEvent(caseDir, { event: 'revision-created', revisionId: id });
  return r;
}
export function inventorySources(input) {
  const sources = [], issues = [], ids = new Set();
  const roots = (input.sourceRoots || []).map(p => { try { return realpath(p); } catch { return null; } }).filter(Boolean);
  for (const s of input.sources || []) {
    try {
      if (!s.id || ids.has(s.id) || !path.isAbsolute(s.path)) throw new Error();
      ids.add(s.id);
      const real = realpath(s.path);
      if (!roots.some(root => inside(root, real)) || !fs.statSync(real).isFile()) throw new Error();
      const bytes = fs.readFileSync(real);
      let semanticDigest = null;
      if (s.kind === 'scope' && real.endsWith('.json')) {
        const snapshot = readJson(real); const { capturedAt, ...relevant } = snapshot;
        semanticDigest = sha256(canonical(relevant));
      }
      // Only the scope renderer's capture metadata is excluded. Assets, rules,
      // evidence timestamps, and all other Markdown remain review-bound.
      if ((s.kind === 'scope' && /\.md$/i.test(real)) || (s.kind === 'policy' && path.basename(real).toUpperCase()==='SCOPE.MD')) {
        const content = bytes.toString('utf8').replace(/^(- capturado:)[^\r\n]*/gm, '$1 <capture-time>');
        semanticDigest = sha256(content);
      }
      sources.push({ id: s.id, path: real, kind: s.kind || 'evidence', size: bytes.length, digest: sha256(bytes), semanticDigest });
    } catch { issues.push(issue(`source:${s.id || 'unknown'}`, 'source', 'Missing, ambiguous, or unconfined source', 'fail', [s.id || 'unknown'])); }
  }
  return { sources, issues };
}
export function fingerprintRevision(caseDir, revisionId) {
  const c = readCase(caseDir), r = readRevision(caseDir, revisionId);
  if (canonical(r.identity) !== canonical({ platform: c.platform, programUrl: c.programUrl, findingId: c.findingId })) throw new Error('Revision identity mismatch');
  const inv = inventorySources(r.input);
  const bound = { identity: r.identity, input: r.input, sources: inv.sources.map(({ id, digest, size, semanticDigest }) => semanticDigest ? { id, digest: semanticDigest } : { id, digest, size }) };
  for (const name of ['bundle.zip', 'bundle-manifest.json']) {
    const p = confined(caseDir, `revisions/${revisionId}/${name}`);
    bound[name] = fs.existsSync(p) ? sha256(fs.readFileSync(p)) : null;
  }
  const contentDigest = sha256(canonical(bound));
  // Migration proof only: reproduce the old algorithm against CURRENT bytes.
  // It cannot bless a review whose original content has already changed.
  const legacyBound={...bound,sources:inv.sources.map(({id,path:sourcePath,kind,digest,size,semanticDigest})=>
    kind==='scope' && sourcePath.endsWith('.json') && semanticDigest ? {id,digest:semanticDigest} : {id,digest,size})};
  return { digest: contentDigest, contentDigest, legacyDigest:sha256(canonical(legacyBound)), ...inv };
}
