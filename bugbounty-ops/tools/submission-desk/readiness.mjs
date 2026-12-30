import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { readCase, readRevision, readJson, writeJson, fingerprintRevision, inventorySources, confined, appendEvent, issue, sha256 } from './case.mjs';
import { REVIEW_CATEGORIES, CRITICAL_RAW_EVIDENCE_CATEGORIES, validateRevision, resolveEvidence, summaryEvidenceWithoutRaw, citedStepReceiptIssues, rawReceiptIntegrityIssues } from './validate.mjs';
import { inspectPackage } from './package.mjs';
import { runTriageCheck } from './triage-check.mjs';
import { loadLeaves, resolveLeaf } from './vrt-guard.mjs';

const fresh = (value, now, ms) => Number.isFinite(Date.parse(value)) && Date.parse(value) <= now && now - Date.parse(value) <= ms;
const normalText = s => typeof s === 'string' ? s.replace(/\r\n/g,'\n') : null;
export function compareForm({ revision, requirements, observation, now = Date.now() }) {
  const issues=[], fields=revision.input.fields||{}, fieldComparisons=[];
  const check=(id,ok,message)=> {if(!ok) issues.push(issue(id,'form',message));};
  check('form:requirements-freshness',fresh(requirements?.observedAt,now,86400000) && !!requirements?.evidence,'Refresh live form requirements');
  check('form:readback-freshness',fresh(observation?.observedAt,now,1800000) && !!observation?.evidence,'Fresh supported-tool read-back is required');
  let urlOk=false;
  try {
    const p=new URL(revision.identity.programUrl), draft=new URL(observation.draftUrl);
    urlOk=draft.origin===p.origin && !draft.username && !draft.password && observation.programUrl===revision.identity.programUrl && !!observation.draftIdentityVerified;
  } catch { /* not an observed matching form */ }
  check('form:program',urlOk && requirements?.programUrl===revision.identity.programUrl && requirements?.platform===revision.identity.platform,'Form and requirements must identify the exact approved program and draft');
  check('form:required-fields',Array.isArray(requirements?.requiredFields) && requirements.requiredFields.length>0,'Explicit required fields are needed');
  for (const name of new Set([...Object.keys(fields),...(requirements?.requiredFields||[])])) {
    const expected=fields[name]?.value, actual=observation?.fields?.[name];
    if (requirements?.fieldModes?.[name]==='not-present') {
      const absent=!(requirements.requiredFields||[]).includes(name) && observation?.absentFields?.includes(name) && !Object.hasOwn(observation?.fields||{},name);
      fieldComparisons.push({name,matches:absent,mode:'not-present'});check(`form:field:${name}`,absent,'Control absence must be explicitly observed; do not fabricate a selected value');continue;
    }
    const matches=normalText(expected)!==null && normalText(expected)===normalText(actual) && actual.trim().length>0;
    fieldComparisons.push({name,matches}); check(`form:field:${name}`,matches,'Saved field differs from approved content or is missing');
    if (requirements?.defaultValues?.[name]) check(`form:default:${name}`,actual!==requirements.defaultValues[name],'Platform default text remains');
  }
  check('form:asset',requirements?.assets?.includes(fields.asset?.value),'Selected asset must be observed in this form; eligibility is separately reviewed');
  // Title length is checked globally above (content:title-length); it is not repeated here.
  const expected=revision.packageManifest;
  const uploaded=observation?.attachments||[];
  // Two accepted shapes, both bound to the approved package:
  //  - bundle: the whole archive uploaded as one file (platforms that accept archives);
  //  - evidence-set: every manifest file uploaded individually with matching digest and size
  //    (platforms whose attachment control accepts only images/video, so the archive cannot be sent).
  const bundleOk=!!expected && uploaded.length===1 && uploaded[0].name==='bundle.zip' && uploaded[0].complete===true && uploaded[0].digest===expected.archiveDigest && uploaded[0].size===revision.archiveSize && !!uploaded[0].transferEvidence;
  const manifestFiles=expected?.files||[];
  const evidenceOk=manifestFiles.length>0 && uploaded.length===manifestFiles.length && manifestFiles.every(f=>{
    const name=f.path;
    return uploaded.some(u=>u.name===name && u.complete===true && u.digest===f.digest && u.size===f.size && !!u.transferEvidence);
  });
  check('form:attachments',bundleOk||evidenceOk,'Upload must be linked to the exact approved bundle and completed');
  for (const warning of requirements?.warnings||[]) check(`form:warning:${warning.id}`,!warning.requiresAcknowledgment || observation?.acknowledgedWarnings?.includes(warning.id),'Material platform warning needs operator acknowledgment');
  check('form:no-new-warnings',Array.isArray(observation?.warnings) && observation.warnings.every(w=>(requirements?.warnings||[]).some(x=>x.id===w.id)),'Unreviewed or unrecorded platform warnings remain');
  return {issues,fieldComparisons};
}
/** Validate that an APPROVED review backs critical categories with raw HTTP wire evidence and has no missing cited step receipts. */
export function reviewRawEvidenceIssues({ revision, review, sources }) {
  const issues = [];
  if (!review || review.decision !== 'APPROVED') return issues;
  const invSources = sources || inventorySources(revision.input).sources;
  issues.push(...rawReceiptIntegrityIssues({input:revision.input,sources:invSources,manifestFiles:revision.packageManifest?.files}));
  for (const category of CRITICAL_RAW_EVIDENCE_CATEGORIES) {
    const c = review.categories?.find(x => x.category === category);
    if (c?.status === 'pass' && c.evidence?.length > 0 && summaryEvidenceWithoutRaw(c.evidence, invSources)) {
      issues.push(issue(
        `review:${category}:raw-evidence`,
        'review',
        `Review category ${category} cannot be APPROVED using only derived summary JSON/metadata without raw HTTP wire evidence`,
        'fail',
      ));
    }
  }
  const missingSteps = citedStepReceiptIssues({
    fields: revision.input?.fields,
    claims: revision.input?.claims,
    attachments: revision.input?.attachments,
    manifestFiles: revision.packageManifest?.files,
    sources: invSources,
  });
  for (const m of missingSteps) {
    issues.push(issue(
      `review:${m.id}`,
      'review',
      `Cannot APPROVE revision: ${m.message}`,
      'fail',
      m.evidence,
    ));
  }
  return issues;
}

export function evaluateReadiness({ caseRecord, revision, validation, review, requirements, formObservation, now = Date.now() }) {
  const blockers=[...(validation?.issues||[]).filter(x=>x.status!=='pass')];
  const block=(id,message)=>blockers.push(issue(id,'readiness',message));
  if (!revision.packageManifest) block('readiness:package','Extracted package and manifest are required');
  // The platform records priority from its own VRT leaf, and promotion refuses a P1-P3
  // report that has none. Validating it here keeps a package that cannot be clicked from
  // ever reaching approved-package: F-49 sat approved with no VRT until promote rejected it,
  // and six other cases were in the same state. The leaf must resolve to a real taxonomy
  // node (resolveLeaf rejects an invented parent instead of falling back to a name match).
  const declaredSeverity = String(revision.input.fields?.severity?.value ?? '').toUpperCase();
  const declaredVrt = revision.input.fields?.platformVrt?.value ?? null;
  if (['P1','P2','P3'].includes(declaredSeverity)) {
    if (!declaredVrt) block('form:platform-vrt', `A ${declaredSeverity} report needs an explicit platform VRT leaf`);
    else {
      const resolved = resolveLeaf(loadLeaves(), declaredVrt);
      if (!resolved.leaf) block('form:platform-vrt', `Platform VRT does not resolve to a taxonomy leaf (${resolved.reason}): ${declaredVrt}`);
    }
  }
  if (blockers.length) return {state:blockers.some(x=>['source','reference','input','chain','claim'].includes(x.category))?'needs-evidence':'needs-corrections',blockers};
  // Piso defensavel vinculante (2026-12-02). A folha VRT tem de carregar exatamente a
  // prioridade do piso: antes, folha MAIS severa que o declarado era aceita, e o F-49 subiu
  // como `Privilege Escalation` com prova intra-tenant — a triagem devolveu P4. Folha de
  // prioridade variavel (leaf.severity ausente) e' isenta, porque a plataforma decide o numero.
  const floor = String(revision.input.fields?.defensibleFloor?.value ?? '').toUpperCase();
  if (['P1','P2','P3','P4'].includes(declaredSeverity) || ['P1','P2','P3','P4'].includes(floor)) {
    if (!/^P[1-5]$/.test(floor)) block('form:defensible-floor','A P1-P4 report needs fields.defensibleFloor (P1..P5): the lowest priority a competent triager could justify from the measured consequence');
    else {
      if (floor !== declaredSeverity) block('form:defensible-floor',`Declared severity ${declaredSeverity || '(none)'} differs from the binding defensible floor ${floor}`);
      const leafSeverity = declaredVrt ? String(resolveLeaf(loadLeaves(), declaredVrt)?.leaf?.severity ?? '').toUpperCase() : '';
      if (leafSeverity && leafSeverity !== floor) block('form:platform-vrt',`VRT leaf priority ${leafSeverity} differs from the defensible floor ${floor} (the leaf must match the floor exactly; variable-priority leaves are exempt)`);
    }
  }
  if (!String(caseRecord?.rootCauseId ?? '').trim()) block('readiness:root-cause','case.rootCauseId is required so resubmission on the same asset can be detected');
  if (!review) return {state:'in-review',blockers:[issue('review:missing','review','Independent review of exact digest is required','unverified')]};
  if (review.decision==='REJECTED') return {state:'rejected',blockers:[issue('review:rejected','review','Independent reviewer rejected this revision')]};
  if (['INCONCLUSIVE','CHANGES_REQUESTED'].includes(review.decision)) return {state:'needs-evidence',blockers:[issue('review:inconclusive','review',`Independent reviewer marked this revision ${review.decision}`)]};
  if (review.decision!=='APPROVED' || review.openIssues?.length || !Array.isArray(review.openIssues)) block('review:decision','Only APPROVED with no pending corrections can pass');
  if (review.digest!==revision.digest) block('review:stale','Bound content changed after review');
  if (!review.reviewerContext || review.reviewerContext===revision.input.authorContext || review.reviewerContext===revision.input.discovererContext || review.authorContext!==revision.input.authorContext) block('review:identity','Reviewer must run in a context separate from author and discoverer');
  for (const category of REVIEW_CATEGORIES) {
    const c=review.categories?.find(x=>x.category===category);
    if (c?.status!=='pass' || !c.evidence?.length) block(`review:${category}`,'Required independent review category not completed');
  }
  for (const rawIssue of reviewRawEvidenceIssues({ revision, review })) blockers.push(rawIssue);
  if (review.reproduction?.status!=='pass' || !review.reproduction.evidence?.length) block('review:reproduction','Required independent reproduction is unverified');
  if (!review.evidence?.length) block('review:evidence','Reviewer evidence references are required');
  // The title limit is a property of the approved content, not of the observed form, so it must
  // hold whether or not a draft has been read back. It used to live inside compareForm(), which
  // only runs when a form observation exists — and the early return below skips that entirely,
  // so a 153-char title against a 150 limit passed every gate and would have been rejected by
  // the platform at submit time. Checked here, before the early return, so it always runs.
  if (Number.isFinite(requirements?.maxTitleLength)) {
    const len=[...String(revision.input.fields?.title?.value||'')].length;
    if (len>requirements.maxTitleLength) block('content:title-length',`Title is ${len} characters; the captured form limit is ${requirements.maxTitleLength}`);
  }
  if (blockers.length) return {state:'needs-corrections',blockers};
  if (!formObservation) return {state:'approved-package',blockers:[]};
  const form=compareForm({revision,requirements,observation:formObservation,now});
  if (form.issues.length) return {state:'form-incomplete',blockers:form.issues};
  return {state:'ready-for-click',blockers:[]};
}
function recordPath(caseDir,id,name) { return confined(caseDir,`revisions/${id}/${name}.json`); }
function retainRecord(caseDir,id,name,record) {
  const p=recordPath(caseDir,id,name);
  writeJson(confined(caseDir,`revisions/${id}/history/${name}-${randomUUID()}.json`),record,true);
  writeJson(p,record); appendEvent(caseDir,{event:name,revisionId:id}); return record;
}
export function recordReview({caseDir,revisionId,reviewPath}) {
  const revision=readRevision(caseDir,revisionId), review=readJson(reviewPath);
  if (!['APPROVED','APPROVED WITH CORRECTIONS','HOLD','REJECTED','INCONCLUSIVE','CHANGES_REQUESTED'].includes(review.decision)) throw new Error('Invalid review decision');
  const manifestPath=recordPath(caseDir,revisionId,'bundle-manifest');
  revision.packageManifest=optional(manifestPath);
  const rawIssues=reviewRawEvidenceIssues({revision,review});
  if (rawIssues.length) {
    const err=new Error(`Review APPROVED rejected: ${rawIssues.map(x=>x.id).join(', ')} (mark INCONCLUSIVE or CHANGES_REQUESTED until raw HTTP receipts are bundled)`);
    err.code='REVIEW_RAW_EVIDENCE_REQUIRED';
    err.issues=rawIssues;
    throw err;
  }
  return retainRecord(caseDir,revisionId,'review',review);
}
/** Mechanical digest migration, never a fresh independent review. */
export function normalizeReviewDigest({caseDir,revisionId}) {
  const review=optional(recordPath(caseDir,revisionId,'review'));
  const fingerprint=fingerprintRevision(caseDir,revisionId);
  if (!review || fingerprint.issues.length) throw new Error('Missing review or source input');
  if (review.digest===fingerprint.digest) return {changed:false,revisionId,digest:fingerprint.digest};
  if (review.digest!==fingerprint.legacyDigest) throw new Error('Review is stale under the original digest algorithm; independent re-review required');
  writeJson(confined(caseDir,`revisions/${revisionId}/history/review-before-digest-migration-${randomUUID()}.json`),review,true);
  const normalized={...review,digest:fingerprint.digest,digestMigration:{from:review.digest,to:fingerprint.digest,algorithm:'scope-capture-metadata/v2',at:new Date().toISOString()}};
  retainRecord(caseDir,revisionId,'review',normalized);
  return {changed:true,revisionId,digest:fingerprint.digest,previousDigest:review.digest};
}
export function recordForm({caseDir,revisionId,observationPath}) {
  readRevision(caseDir,revisionId); return retainRecord(caseDir,revisionId,'form-observation',readJson(observationPath));
}
function optional(p) {return fs.existsSync(p)?readJson(p):null;}
function recordDigests(caseDir,id) {
  return Object.fromEntries(['review','form-observation','confirmation'].map(name=> {
    const p=recordPath(caseDir,id,name);return[name,fs.existsSync(p)?sha256(fs.readFileSync(p)):null];
  }));
}
export function saveBoundSummary(caseDir,result) {
  const c=readCase(caseDir);
  writeJson(confined(caseDir,'readiness-summary.json'),{...result,readinessVersion:2,platform:c.platform,programUrl:c.programUrl,findingId:c.findingId,validatedAt:new Date().toISOString(),records:recordDigests(caseDir,result.revisionId)});
}
export function readBoundSummary(caseDir,{now=Date.now()}={}) {
  try {
    const c=readCase(caseDir),s=readJson(confined(caseDir,'readiness-summary.json'));
    if (s.readinessVersion!==2 || !['approved-package','ready-for-click','submitted-confirmed'].includes(s.state) || s.revisionId!==c.revisionId || s.findingId!==c.findingId || s.platform!==c.platform || s.programUrl!==c.programUrl || !fresh(s.validatedAt,now,1800000)) return null;
    const f=fingerprintRevision(caseDir,c.revisionId);
    if (f.issues.length || f.digest!==s.digest || JSON.stringify(s.records)!==JSON.stringify(recordDigests(caseDir,c.revisionId))) return null;
    const source=f.sources.find(x=>x.kind==='scope' && x.path.endsWith('.json'));
    const snapshot=source ? readJson(source.path) : null;
    if (!snapshot || !fresh(snapshot.capturedAt,now,86400000) || (snapshot.programUrl ?? snapshot.url)!==c.programUrl) return null;
    const revision=readRevision(caseDir,c.revisionId);
    revision.packageManifest=optional(recordPath(caseDir,c.revisionId,'bundle-manifest'));
    if (!runTriageCheck({caseRecord:c,revision,sourceInventory:f}).ok) return null;
    if (s.state==='ready-for-click') {
      const o=optional(recordPath(caseDir,c.revisionId,'form-observation'));
      const requirements=readRevision(caseDir,c.revisionId).input.requirements;
      if(!fresh(o?.observedAt,now,1800000) || !fresh(requirements?.observedAt,now,86400000)) return null;
    }
    return s;
  } catch {return null;}
}
export async function getReadiness(caseDir,{revisionId,now=Date.now()}={}) {
  const c=readCase(caseDir), id=revisionId||c.revisionId, r=readRevision(caseDir,id), fingerprint=fingerprintRevision(caseDir,id);
  const initialRecords=recordDigests(caseDir,id);
  r.digest=fingerprint.digest;
  const manifestPath=recordPath(caseDir,id,'bundle-manifest'), archivePath=confined(caseDir,`revisions/${id}/bundle.zip`);
  r.packageManifest=optional(manifestPath);
  const validation=await validateRevision({caseRecord:c,revision:r,sourceInventory:inventorySources(r.input)});
  validation.issues.push(...fingerprint.issues);
  const triage=runTriageCheck({caseRecord:c,revision:r,sourceInventory:fingerprint});
  validation.issues.push(...triage.issues);
  if (r.packageManifest && fs.existsSync(archivePath)) {
    const inspection=await inspectPackage({archivePath,manifest:r.packageManifest,inspectionRecords:r.input.inspections||[],sourceInventory:inventorySources(r.input),attachments:r.input.attachments||[]}); validation.issues.push(...inspection.issues);
    r.archiveSize=fs.statSync(archivePath).size;
  } else validation.issues.push(issue('archive:missing','archive','Final bundle is missing'));
  const scope=fingerprint.sources.find(s=>s.kind==='scope' && s.path.endsWith('.json'));
  let snapshot=null;try {if(scope) snapshot=readJson(scope.path);}catch{}
  // scope-first.mjs writes the program URL as `url`; older fixtures used
  // `programUrl`. Accepting only `programUrl` made this gate unpassable for every
  // real capture in bugbounty-ops/scopes, so a fresh scope always read as stale.
  const snapshotUrl = snapshot?.programUrl ?? snapshot?.url;
  if (!fresh(snapshot?.capturedAt,now,86400000) || snapshotUrl!==c.programUrl) validation.issues.push(issue('scope:freshness','scope','Scope must be program-bound and captured within 24 hours, never in the future','unverified'));
  const review=optional(recordPath(caseDir,id,'review'));
  if (review) {
    const refs=[...(review.evidence||[]),...(review.categories||[]).flatMap(x=>x.evidence||[]),...(review.reproduction?.evidence||[])];
    for (const ref of refs) {let ok=false;try{ok=resolveEvidence(ref,fingerprint.sources);}catch{} if(!ok) validation.issues.push(issue('review:reference','reference','Reviewer evidence reference is missing or changed'));}
  }
  if (r.input.requirements?.requiresExecutablePoc) {
    const poc=r.input.pocVerification;
    if (!r.packageManifest?.files.some(f=>f.path.startsWith('poc/')) || poc?.status!=='pass' || poc.negativeControl!=='pass' || !poc.version || !poc.environment || !poc.evidence?.length || !poc.evidence.every(ref=> {try{return resolveEvidence(ref,fingerprint.sources);}catch{return false;}})) validation.issues.push(issue('poc:execution','reproducibility','Required executable PoC and its positive/negative execution evidence are incomplete','unverified'));
  }
  const current=fingerprintRevision(caseDir,id);
  if (current.digest!==fingerprint.digest || current.issues.length || JSON.stringify(current.sources)!==JSON.stringify(fingerprint.sources) || JSON.stringify(recordDigests(caseDir,id))!==JSON.stringify(initialRecords) || readCase(caseDir).revisionId!==c.revisionId) {
    validation.issues.push(issue('readiness:concurrent-change','integrity','Inputs or review/form records changed during verification; run the check again on a stable revision'));
  }
  const state=evaluateReadiness({caseRecord:c,revision:r,validation,review,requirements:r.input.requirements,formObservation:optional(recordPath(caseDir,id,'form-observation')),now});
  const confirmation=optional(recordPath(caseDir,id,'confirmation'));
  if (!state.blockers.length && confirmation?.digest===r.digest && confirmation.programUrl===c.programUrl && confirmation.verified===true) return {state:'submitted-confirmed',blockers:[],digest:r.digest,contentDigest:r.digest,revisionId:id,triage};
  return {...state,digest:r.digest,contentDigest:r.digest,revisionId:id,triage};
}
export function recordSubmissionConfirmation({caseDir,revisionId,confirmationPath}) {
  const c=readCase(caseDir), confirmation=readJson(confirmationPath), fingerprint=fingerprintRevision(caseDir,revisionId);
  let valid=false;
  try {const u=new URL(confirmation.reportUrl),p=new URL(c.programUrl);valid=u.origin===p.origin && !u.username && !u.password && !!confirmation.reportId && u.pathname.split('/').includes(String(confirmation.reportId));}catch{}
  if (!valid || confirmation.programUrl!==c.programUrl || !confirmation.evidence || !confirmation.observedAt || confirmation.verified!==true || confirmation.digest!==fingerprint.digest) throw new Error('Invalid externally observed submission confirmation');
  return retainRecord(caseDir,revisionId,'confirmation',confirmation);
}
