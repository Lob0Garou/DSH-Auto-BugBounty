import fs from 'node:fs';
import path from 'node:path';
import { confined, inside, realpath, readCase, readRevision, readJson, sha256, writeJson, inventorySources } from './case.mjs';
import { getReadiness, saveBoundSummary, readBoundSummary } from './readiness.mjs';
import { guardPlatformVrt } from './vrt-guard.mjs';

const approvedStates = new Set(['approved-package', 'ready-for-click']);
const safeKey = key => typeof key === 'string' && /^[a-z0-9][a-z0-9-]{0,47}$/.test(key) && !/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(key);
const currentSources = generation => Array.isArray(generation?.sourceDigests) && generation.sourceDigests.length > 0 &&
  generation.sourceDigests.every(source => {
    if (!path.isAbsolute(source.path)) return false;
    if (!source.semanticDigest) return sha256(fs.readFileSync(source.path))===source.digest;
    const inv=inventorySources({sourceRoots:[path.dirname(source.path)],sources:[{id:source.id,kind:source.kind,path:source.path}]});
    return !inv.issues.length && inv.sources[0]?.semanticDigest===source.semanticDigest;
  });

/** Upgrade only sources whose old raw digest STILL matches. Never rebind drift. */
export function normalizeGenerationSources(generation,revision) {
  const inv=inventorySources(revision.input);
  if (inv.issues.length || !currentSources(generation)) throw new Error('Generation sources changed; cannot normalize');
  return {...generation,sourceDigests:generation.sourceDigests.map(source=>{
    const s=inv.sources.find(x=>realpath(x.path)===realpath(source.path));
    return s?.semanticDigest ? {...source,id:s.id,kind:s.kind,semanticDigest:s.semanticDigest} : source;
  })};
}

/** Render only the reviewed platform field values, in deterministic order. */
export function renderApprovedDocument(revision) {
  const fields = revision.input.fields;
  return ['title', 'asset', 'weakness', 'severity', 'description', 'impact'].map(name => {
    if (typeof fields?.[name]?.value !== 'string' || !fields[name].value.trim()) throw new Error('Missing reviewed field');
    return `## ${name}\n\n${fields[name].value}\n`;
  }).join('\n');
}

/** Read-only validation; a Markdown filename alone never represents approval. */
export function readPromotedSubmit({ engagementDir, documentPath, now = Date.now() }) {
  try {
    const root = realpath(engagementDir), record = readJson(documentPath + '.approval.json');
    const key = path.basename(documentPath, '.md');
    if (!safeKey(key) || record.schema !== 'approved-submit/v1' || record.key !== key ||
        realpath(documentPath) !== realpath(confined(root, `SUBMITS/${key}.md`)) ||
        !inside(root, realpath(record.caseDir))) return null;
    const c = readCase(record.caseDir), summary = readBoundSummary(c.caseDir, { now });
    if (realpath(c.engagementDir) !== root || !summary || !approvedStates.has(summary.state) ||
        record.revisionId !== summary.revisionId || record.digest !== summary.digest ||
        record.findingId !== c.findingId || record.platform !== c.platform || record.programUrl !== c.programUrl) return null;
    const expected = renderApprovedDocument(readRevision(c.caseDir, summary.revisionId));
    if (record.documentDigest !== sha256(expected) || record.documentDigest !== sha256(fs.readFileSync(documentPath))) return null;
    const generation = readJson(documentPath + '.generation.json');
    if (!record.engineInputDigest || generation.inputDigest !== record.engineInputDigest || !currentSources(generation)) return null;
    return { ...record, state: summary.state, path: documentPath };
  } catch { return null; }
}

export function listPromotedSubmits(engagementDir, { now = Date.now(), platform, programUrl } = {}) {
  try {
    const dir = confined(engagementDir, 'SUBMITS');
    return fs.readdirSync(dir).filter(name => name.endsWith('.md')).map(name =>
      readPromotedSubmit({ engagementDir, documentPath: path.join(dir, name), now }))
      .filter(record => record && (!platform || record.platform === platform) && (!programUrl || record.programUrl === programUrl));
  } catch { return []; }
}

/** Refuse promotion when the platform VRT leaf rates less severe than the claim. */
export function assertPlatformVrt({ severity, platformVrt }) {
  const declared = String(severity ?? '').toUpperCase();
  if (!/^P[1-4]$/.test(declared)) return;
  if (typeof platformVrt !== 'string' || !platformVrt.trim()) {
    throw new Error(`Promotion requires fields.platformVrt for a ${declared} report: resolve it with vrt-guard.mjs --suggest ${declared} --branch "<VRT branch>"`);
  }
  const guard = guardPlatformVrt({ vrt: platformVrt, severity: declared });
  if (guard.ok) return;
  const alternatives = (guard.alternatives || []).map(a => a.path);
  throw new Error(`VRT leaf rejected (${guard.reason}): "${guard.leaf?.path ?? platformVrt}" is ${guard.leaf?.severity ?? 'unrated'} while the report declares ${declared}.` +
    (alternatives.length ? ` Use one of: ${alternatives.join(' | ')}` : ''));
}

/** Local promotion into the existing engine draft path; never submits externally. */
export async function promoteToSubmits({ caseDir, key }) {
  if (!safeKey(key)) throw new Error('Explicit engine submit key required');
  const c = readCase(caseDir), root = realpath(c.engagementDir);
  if (!inside(root, realpath(c.caseDir))) throw new Error('Case outside engagement');
  const documentPath = confined(root, `SUBMITS/${key}.md`);
  const generation = readJson(documentPath + '.generation.json');
  if (!generation.inputDigest || !currentSources(generation) || !fs.existsSync(documentPath) || fs.existsSync(confined(root, `SUBMITS/${key}.submitted.json`))) throw new Error('Unbound or submitted draft');
  const existing = fs.readFileSync(documentPath);
  const previous = readPromotedSubmit({ engagementDir: root, documentPath });
  // Preserve edits made outside either the engine or the approved revision.
  if (sha256(existing) !== generation.documentDigest && !previous) throw new Error('Draft changed; reconcile before promotion');
  const readiness = await getReadiness(c.caseDir);
  if (!approvedStates.has(readiness.state)) throw new Error('Exact revision is not independently approved');
  const revision = readRevision(c.caseDir, readiness.revisionId);
  // The platform derives the submission priority from the VRT leaf, so a leaf
  // whose own priority is lower than the report's severity files a downgraded
  // report that cannot be edited afterwards. Fail closed before promotion.
  assertPlatformVrt({
    severity: revision.input.fields?.severity?.value,
    platformVrt: revision.input.fields?.platformVrt?.value,
  });
  const normalizedGeneration=normalizeGenerationSources(generation,revision);
  const text = renderApprovedDocument(revision);
  saveBoundSummary(c.caseDir, readiness);
  const summary = readBoundSummary(c.caseDir);
  if (!summary || summary.digest !== readiness.digest) throw new Error('Approval changed during promotion');
  const record = { schema: 'approved-submit/v1', key, caseDir: c.caseDir, findingId: c.findingId,
    platform: c.platform, programUrl: c.programUrl, revisionId: readiness.revisionId,
    digest: readiness.digest, documentDigest: sha256(text), engineInputDigest: generation.inputDigest };
  fs.writeFileSync(documentPath, text);
  writeJson(documentPath+'.generation.json',normalizedGeneration);
  writeJson(documentPath + '.approval.json', record);
  if (!readPromotedSubmit({ engagementDir: root, documentPath })) throw new Error('Promotion read-back failed');
  return { ...record, path: documentPath, state: readiness.state };
}
