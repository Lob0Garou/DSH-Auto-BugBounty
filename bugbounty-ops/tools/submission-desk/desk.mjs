#!/usr/bin/env node
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import { createCase, createRevision, readCase, readJson, readRevision, inventorySources, confined, writeJson } from './case.mjs';
import { validateRevision, renderAudit } from './validate.mjs';
import { buildPackage } from './package.mjs';
import { getReadiness, recordReview, recordForm, recordSubmissionConfirmation, saveBoundSummary, normalizeReviewDigest } from './readiness.mjs';
import { promoteToSubmits } from './promote.mjs';
import { runTriageCheck } from './triage-check.mjs';
import { generateReports } from './reports.mjs';

export async function runCli(argv, io = {}) {
  const out = io.stdout || (s => process.stdout.write(s));
  const err = io.stderr || (s => process.stderr.write(s));
  const [cmd] = argv;
  const commands = ['import', 'revise', 'status', 'audit', 'package', 'review', 'form-check', 'promote', 'confirm-submitted', 'triage-check', 'reports', 'normalize-review'];
  if (cmd === '--help') { out('submission-desk: ' + commands.join(' | ') + '\nUse explicit --case and --input paths. No command submits a report.\n'); return 0; }
  try {
    if (!commands.includes(cmd)) throw new Error('Unknown command');
    const options = {};
    const allowed = new Set(['case', 'input', 'engagement', 'platform', 'program-url', 'finding', 'revision', 'submit-key']);
    for (let i = 1; i < argv.length; i += 2) {
      const key = argv[i]?.replace(/^--/, '');
      if (!argv[i]?.startsWith('--') || !allowed.has(key) || !argv[i + 1] || argv[i + 1].startsWith('--') || options[key]) throw new Error('Invalid command arguments');
      options[key] = argv[i + 1];
    }
    let value, exit = 0;
    if (cmd === 'reports') value=await generateReports({engagementDir:options.engagement});
    else if (cmd === 'import') value = createCase({ engagementDir: options.engagement, platform: options.platform, programUrl: options['program-url'], findingId: options.finding, inputPath: options.input });
    else {
      const c = readCase(options.case);
      const id = options.revision || c.revisionId;
      if (cmd === 'revise') {
        const previous = readRevision(c.caseDir,c.revisionId);
        const previousLedgerPath = confined(c.caseDir,`revisions/${c.revisionId}/ledger.json`);
        const previousLedger = fs.existsSync(previousLedgerPath) ? readJson(previousLedgerPath) : (await validateRevision({caseRecord:c,revision:previous,sourceInventory:inventorySources(previous.input)})).issues;
        const revision = createRevision(c.caseDir, readJson(options.input));
        const audit = await validateRevision({caseRecord:c,revision,sourceInventory:inventorySources(revision.input)});
        writeJson(confined(c.caseDir,`revisions/${revision.id}/ledger.json`),renderAudit({issues:audit.issues,previousLedger}).ledger,true);
        value = { id:revision.id, caseDir:c.caseDir, issues:audit.issues };
      } else if (cmd === 'normalize-review') value=normalizeReviewDigest({caseDir:c.caseDir,revisionId:id});
      else if (cmd === 'status') value = { caseDir:c.caseDir, findingId:c.findingId, importState:c.state, readiness:await getReadiness(c.caseDir,{revisionId:id}) };
      else if (cmd === 'audit') {
        const revision=readRevision(c.caseDir,id);
        const manifestPath=confined(c.caseDir,`revisions/${id}/bundle-manifest.json`);
        if (fs.existsSync(manifestPath)) revision.packageManifest=readJson(manifestPath);
        const inv=inventorySources(revision.input);
        value=await validateRevision({caseRecord:c,revision,sourceInventory:inv});
        value.triage=runTriageCheck({caseRecord:c,revision,sourceInventory:inv});
        value.issues.push(...value.triage.issues);
        value.blocked=value.issues.some(x=>x.status!=='pass'); exit=value.blocked?1:0;
      } else if (cmd === 'package') {value=await buildPackage({caseDir:c.caseDir,revisionId:id}); exit=value.issues.some(x=>x.status!=='pass')?1:0;}
      else if (cmd === 'review') {
        recordReview({caseDir:c.caseDir,revisionId:id,reviewPath:options.input});
        value=await getReadiness(c.caseDir,{revisionId:id}); saveBoundSummary(c.caseDir,value); exit=['approved-package','ready-for-click'].includes(value.state)?0:1;
      } else if (cmd === 'form-check') {
        if (options.input) recordForm({caseDir:c.caseDir,revisionId:id,observationPath:options.input});
        value=await getReadiness(c.caseDir,{revisionId:id}); if(options.input) saveBoundSummary(c.caseDir,value); exit=value.state==='ready-for-click'?0:1;
      } else if (cmd === 'confirm-submitted') {value=recordSubmissionConfirmation({caseDir:c.caseDir,revisionId:id,confirmationPath:options.input});}
      else if (cmd === 'promote') {
        if (options.revision && options.revision !== c.revisionId) throw new Error('Only the current approved revision can be promoted');
        value=await promoteToSubmits({caseDir:c.caseDir,key:options['submit-key']});
      } else if (cmd === 'triage-check') {
        const revision = readRevision(c.caseDir, id);
        const manifestPath = confined(c.caseDir, `revisions/${id}/bundle-manifest.json`);
        if (fs.existsSync(manifestPath)) revision.packageManifest = readJson(manifestPath);
        value = runTriageCheck({ caseRecord: c, revision, sourceInventory: inventorySources(revision.input) });
        exit = value.ok ? 0 : 1;
      }
    }
    // Opt in once with `reports`; subsequent local desk mutations regenerate
    // the three documents from one snapshot instead of leaving stale copies.
    if (['import','revise','package','review','form-check','confirm-submitted','promote','normalize-review'].includes(cmd)) {
      const engagement=cmd==='import'?options.engagement:readCase(options.case).engagementDir;
      if (fs.existsSync(confined(engagement,'REPORTS/desk-state.json'))) await generateReports({engagementDir:engagement});
    }
    out(JSON.stringify(value, null, 2) + '\n'); return exit;
  } catch (e) { err(JSON.stringify({ error: e.code || (['Unknown command', 'Invalid command arguments', 'Command not implemented yet'].includes(e.message) ? e.message : 'Invalid input or unavailable file/tool'), ...(e.code === 'REVIEW_RAW_EVIDENCE_REQUIRED' ? { message: e.message, issues: e.issues } : {}) }) + '\n'); return 2; }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = await runCli(process.argv.slice(2));
