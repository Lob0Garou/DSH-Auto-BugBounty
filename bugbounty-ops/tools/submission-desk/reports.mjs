import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { confined, readCase, readRevision, readJson, sha256, canonical, writeJson } from './case.mjs';
import { getReadiness } from './readiness.mjs';
import { renderApprovedDocument } from './promote.mjs';

const accepted = new Set(['approved-package','ready-for-click']);
const cell = value => String(value ?? '').replace(/[|\r\n]/g,' ');

/** A single fresh local desk snapshot drives all three operator documents.
 * Draft URLs alone never assert that the saved platform content is current.
 */
export async function generateReports({engagementDir, now=Date.now()}) {
  const desk=confined(engagementDir,'submission-desk');
  const bindingsPath=confined(desk,'draft-bindings.json');
  const bindings=fs.existsSync(bindingsPath)?readJson(bindingsPath):{};
  const rows=[];
  for (const entry of fs.readdirSync(desk,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))) {
    if (!entry.isDirectory() || !fs.existsSync(path.join(desk,entry.name,'case.json'))) continue;
    const caseDir=confined(desk,entry.name), c=readCase(caseDir), revision=readRevision(caseDir,c.revisionId);
    const readiness=await getReadiness(caseDir,{now});
    const field=name=>revision.input.fields?.[name]?.value || '';
    rows.push({findingId:c.findingId,caseDir,expectedRevisionId:c.revisionId,digest:readiness.digest,
      state:readiness.state,blockers:readiness.blockers.map(x=>x.id),triageOk:readiness.triage?.ok===true,
      title:field('title'),asset:field('asset'),severity:field('severity'),
      rootCauseId:c.rootCauseId ?? null,defensibleFloor:field('defensibleFloor'),
      draftStatus:readiness.state==='ready-for-click'?'verified-current':'unverified-or-stale',
      draftId:bindings[c.findingId]?.draftId || null,submissionId:bindings[c.findingId]?.submissionId || null,
      recordedDraftRevisionId:bindings[c.findingId]?.reportedRevisionId || null,
      draftUrl:null,document:accepted.has(readiness.state)?renderApprovedDocument(revision):null});
    const observation=confined(caseDir,`revisions/${c.revisionId}/form-observation.json`);
    if (fs.existsSync(observation)) rows.at(-1).draftUrl=readJson(observation).draftUrl || null;
  }
  rows.sort((a,b)=>Number(accepted.has(b.state))-Number(accepted.has(a.state))
    || (bindings[a.findingId]?.priority ?? 999)-(bindings[b.findingId]?.priority ?? 999)
    || a.findingId.localeCompare(b.findingId));
  const stateId=sha256(canonical({now,rows}));
  const header=`Generated from submission-desk; state ${stateId}; ${new Date(now).toISOString()}.\nDo not click a draft unless its current read-back matches the expected revision and digest.\n`;
  const table=['| Finding | Expected revision | Severity | Asset | Readiness | Triage | Draft |','|---|---|---|---|---|---|---|',
    ...rows.map(r=>`| ${cell(r.findingId)} | ${r.expectedRevisionId} | ${cell(r.severity)} | ${cell(r.asset)} | ${r.state} | ${r.triageOk?'pass':'fail'} | ${r.draftStatus} |`)].join('\n');
  const details=rows.map(r=>`## ${r.findingId}\n\nExpected revisionId: ${r.expectedRevisionId}\nDigest: ${r.digest}\nReadiness: ${r.state}\nDraft status: ${r.draftStatus}\nHistorical draft ID: ${r.draftId || 'not recorded'}\nHistorically reported draft revision (not a current verification): ${r.recordedDraftRevisionId || 'unknown'}\nDraft URL (historical unless verified-current): ${r.draftUrl || 'not recorded for this revision'}\nBlockers: ${r.blockers.join(', ') || 'none'}\n`).join('\n');
  const paste=rows.map(r=>`======== ${r.findingId} | expected revisionId ${r.expectedRevisionId} | ${r.state} ========\nDigest: ${r.digest}\n${r.document || 'BLOCKED: no paste-ready content. Resolve: '+r.blockers.join(', ')}\n`).join('\n');
  const outputs={'INDEX.md':'# Submission desk index\n\n'+header+'\n'+table+'\n',
    'BUG-CROWD-DRAFTS.md':'# Draft revision bindings\n\n'+header+'\n'+details,
    'COLAR-FINAL.txt':header+'\n'+paste};
  // Refuse to publish a snapshot if any case changed during collection.
  for (const row of rows) {
    const current=await getReadiness(row.caseDir,{now});
    if (readCase(row.caseDir).revisionId!==row.expectedRevisionId || current.digest!==row.digest || current.state!==row.state || canonical(current.blockers.map(x=>x.id))!==canonical(row.blockers)) throw new Error('Desk changed during report generation');
  }
  const reports=confined(engagementDir,'REPORTS'); fs.mkdirSync(reports,{recursive:true});
  const backup=confined(reports,`history/${randomUUID()}`); fs.mkdirSync(backup,{recursive:true});
  const paths=[];
  for (const [name,text] of Object.entries(outputs)) {
    const dest=confined(reports,name);
    if (fs.existsSync(dest)) fs.copyFileSync(dest,confined(backup,name));
    const tmp=confined(reports,`${name}.${randomUUID()}.tmp`);
    fs.writeFileSync(tmp,text); paths.push({tmp,dest});
  }
  for (const {tmp,dest} of paths) fs.renameSync(tmp,dest);
  // Commit marker written last. verifyReports rejects mixed generations.
  writeJson(confined(reports,'desk-state.json'),{schema:'desk-reports/v1',stateId,generatedAt:new Date(now).toISOString(),rows,
    files:Object.fromEntries(Object.entries(outputs).map(([name,text])=>[name,sha256(text)]))});
  if (!verifyReports(reports)) throw new Error('Report generation read-back failed');
  return {stateId,reports,findings:rows.length,backup};
}

export function verifyReports(reports) {
  try {
    const state=readJson(confined(reports,'desk-state.json'));
    return state.schema==='desk-reports/v1' && ['INDEX.md','BUG-CROWD-DRAFTS.md','COLAR-FINAL.txt'].every(name=>{
      const bytes=fs.readFileSync(confined(reports,name));
      return sha256(bytes)===state.files[name] && bytes.toString('utf8').includes(state.stateId);
    });
  } catch {return false;}
}
