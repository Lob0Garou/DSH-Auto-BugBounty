import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createCase, readRevision, fingerprintRevision, writeJson } from './case.mjs';
import { REVIEW_CATEGORIES } from './validate.mjs';
import { buildPackage } from './package.mjs';

// Entirely synthetic: no production evidence, browser, or network dependency.
export async function approvedFixture(root = fs.mkdtempSync(path.join(os.tmpdir(), 'desk-regression-')), {includeScopeAttachment=false}={}) {
  const sourceDir = path.join(root, 'sources');
  fs.mkdirSync(sourceDir, { recursive: true });
  const programUrl = 'https://bugcrowd.com/example-program';
  const scope = { url: programUrl, capturedAt: new Date().toISOString(), assets: [{ target: 'app.example.test', eligible: true }] };
  writeJson(path.join(sourceDir, 'scope.json'), scope);
  fs.writeFileSync(path.join(sourceDir, 'SCOPE.md'), '# Scope\n- capturado: ' + scope.capturedAt + '\n- asset: app.example.test\n');
  fs.writeFileSync(path.join(sourceDir, 'policy.txt'), 'Test accounts only; no destructive testing.\n');
  fs.writeFileSync(path.join(sourceDir, 'wire.txt'), 'GET /profile HTTP/1.1\nHost: app.example.test\n\nHTTP/1.1 200 OK\nContent-Type: application/json\n\n{"id":"fixture"}\n');
  const evidence = [{ source: 'wire', lines: [1, 8] }];
  const values = { title: 'Test account profile response', description: 'Expected: profile ID. Observed: fixture ID.\n```http\nGET /profile HTTP/1.1\n```', impact: 'The tested endpoint returns the test profile ID.', asset: 'app.example.test', weakness: 'CWE-200', severity: 'P3' };
  const input = {
    sourceRoots: [sourceDir], sources: [['scope.json','scope'], ['SCOPE.md','policy'], ['policy.txt','policy'], ['wire.txt','evidence']].map(([name,kind]) => ({ id: name === 'wire.txt' ? 'wire' : name, kind, path: path.join(sourceDir,name) })),
    authorContext: 'author-fixture', discovererContext: 'discoverer-fixture', rootCause: 'Test profile response',
    claims: [{ id: 'C1', text: 'Response contains fixture ID', status: 'demonstrated', environment: 'synthetic', actors: ['test'], runIds: ['run1'], limits: [], evidence }],
    fields: Object.fromEntries(Object.entries(values).map(([key,value]) => [key,{value,claimIds:['C1']}])),
    attachments: [{ source: 'wire', path: 'receipts/wire.txt' }, ...(includeScopeAttachment?[{source:'SCOPE.md',path:'scope/SCOPE.md'}]:[])],
    semanticChecks: REVIEW_CATEGORIES.map(category => ({category,status:'pass',evidence})),
    triageGate: { strongestCounterargument: 'Intended profile response', counterargumentResolution: 'Synthetic gate fixture only' },
  };
  const inputPath = path.join(root,'input.json'); writeJson(inputPath,input);
  const c = createCase({engagementDir:root,platform:'bugcrowd',programUrl,findingId:'F-test',inputPath});
  const pack = await buildPackage({caseDir:c.caseDir,revisionId:c.revisionId});
  if (pack.issues.some(x=>x.status!=='pass')) throw new Error(JSON.stringify(pack.issues));
  const digest = fingerprintRevision(c.caseDir,c.revisionId).digest;
  const review = { decision:'APPROVED',digest,reviewerContext:'reviewer-fixture',authorContext:input.authorContext,openIssues:[],evidence,categories:REVIEW_CATEGORIES.map(category=>({category,status:'pass',evidence})),reproduction:{status:'pass',evidence} };
  writeJson(path.join(c.caseDir,'revisions',c.revisionId,'review.json'),review);
  return {root,sourceDir,c,input,review,revision:readRevision(c.caseDir,c.revisionId)};
}
