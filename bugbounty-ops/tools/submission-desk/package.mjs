import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { TextDecoder } from 'node:util';
import { sha256, canonical, readCase, readRevision, inventorySources, confined, writeJson, issue } from './case.mjs';
import { referenceIssues } from './validate.mjs';
import { inspectArchive, createArchive } from './zip-node.mjs';

// `os.tmpdir()` is denied by the file sandbox, so scratch space lives beside the
// tool instead of in the system temp directory.
const scratchRoot = path.join(import.meta.dirname, '.scratch');
function makeScratch(prefix) {
  fs.mkdirSync(scratchRoot, { recursive: true });
  return fs.mkdtempSync(path.join(scratchRoot, prefix));
}

const LABEL = '\\[(?:TOKEN|EMAIL|SECRET|COOKIE)_[a-f0-9]{24}\\]';
const isLabel = value => new RegExp(`^${LABEL}$`).test(value) || /^\[[A-Z][A-Z0-9_]{0,47}\]$/.test(value);
const marker = (type, value) => `[${type}_${sha256(value).slice(0,24)}]`;
const secretName = /^(?:password|passwd|secret|client[_-]?secret|token|access[_-]?token|refresh[_-]?token|session[_-]?(?:token|data)|api[_-]?key|authorization|cookie|set[_-]?cookie|csrf[_-]?token|private[_-]?key|jwt)$/i;
const cookieKey = key => /^(?:cookie|set[-_]?cookie)$/i.test(key);
function cookieSegments(value, setCookie) {
  if (isLabel(value)) return [{wholeLabel:value}];
  const parts=value.split(';').map(s=>s.trim());
  if (!parts.length || !parts[0]) throw new Error('Unsupported cookie syntax');
  return parts.map((part,i)=> {
    const match=part.match(/^([!#$%&'*+.^_`|~0-9A-Za-z-]+)(?:=(.*))?$/);
    if(!match) throw new Error('Unsupported cookie syntax');
    const [,name,raw]=match;
    if(setCookie && i>0) {
      if (!/^(?:secure|httponly|samesite|path|domain|expires|max-age|priority|partitioned|sameparty)$/i.test(name)) throw new Error('Unsupported cookie attribute');
      return {attribute:part};
    }
    if(raw===undefined || /,|\r|\n/.test(raw)) throw new Error('Unsupported cookie value');
    const quoted=raw.startsWith('"') && raw.endsWith('"'), token=quoted?raw.slice(1,-1):raw;
    return {name,token,quoted};
  });
}
function redactCookie(value,setCookie) {
  return cookieSegments(value,setCookie).map(p=>p.wholeLabel || p.attribute || `${p.name}=${p.quoted?'"':''}${p.token && !isLabel(p.token)?marker('TOKEN',p.token):p.token}${p.quoted?'"':''}`).join('; ');
}
function safeCookie(value,setCookie) {
  try {return cookieSegments(value,setCookie).every(p=>p.wholeLabel || p.attribute || !p.token || isLabel(p.token));}catch{return false;}
}

const SENSITIVE_HEADER_RE = /^(?:[0-9a-f]{4}:\s*)?(Authorization|Proxy-Authorization|X-Api-Key|X-Auth-Token|X-Access-Token|X-Session-Token|X-CSRF-Token|Api-Key):\s*(.+)$/gmi;
const COOKIE_HEADER_RE = /^(?:[0-9a-f]{4}:\s*)?(Cookie|Set-Cookie):\s*(.+)$/gmi;
const CURL_HEADER_RE = /(?:-H|--header)\s+["'](Authorization|Proxy-Authorization|Cookie|X-Api-Key|X-Auth-Token|X-Access-Token|X-Session-Token|X-CSRF-Token|Api-Key):\s*([^"'\r\n]+)["']/gi;
const CURL_COOKIE_FLAG_RE = /(?:-b|--cookie)\s+["']([^"'\r\n]+)["']/gi;
const QUERY_SECRET_RE = /([?&](?:api_key|apikey|access_token|auth_token|token|session_id|sid)=)([^&\s"'#]+)/gi;

export function scanText(text) {
  const hits=[];
  if (/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+/.test(text)) hits.push('email');
  if (/eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]+/.test(text)) hits.push('jwt');
  if (/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(text)) hits.push('private-key');
  if (/\b(?:sk_(?:live|test)_[A-Za-z0-9]{8,}|gh[pousr]_[A-Za-z0-9]{16,}|AKIA[A-Z0-9]{16})\b/.test(text)) hits.push('secret-key');
  for (const [, key, value] of text.matchAll(/["']([\w_-]+)["']\s*:\s*["']([^"'\r\n]*)["']/g)) if (secretName.test(key) && value && !(cookieKey(key)?safeCookie(value,/^set/i.test(key)):isLabel(value))) hits.push('secret-field');
  for (const [, key, value] of text.matchAll(SENSITIVE_HEADER_RE)) if (!isLabel(value.trim())) hits.push(key.toLowerCase().includes('auth') ? 'authorization' : 'secret-header');
  for (const [, key, value] of text.matchAll(COOKIE_HEADER_RE)) {
    if (!safeCookie(value.trim(), /^set/i.test(key))) hits.push('cookie');
  }
  for (const [, key, value] of text.matchAll(CURL_HEADER_RE)) {
    const trimmed = value.trim();
    if (cookieKey(key) ? !safeCookie(trimmed, false) : !isLabel(trimmed)) hits.push(cookieKey(key) ? 'cookie' : 'cli-secret-header');
  }
  for (const [, value] of text.matchAll(CURL_COOKIE_FLAG_RE)) {
    if (!safeCookie(value.trim(), false)) hits.push('cookie');
  }
  for (const [, , value] of text.matchAll(QUERY_SECRET_RE)) {
    if (value.length >= 6 && !isLabel(value) && !/^\$\{?[A-Za-z_][A-Za-z0-9_]*\}?$/.test(value)) hits.push('query-secret');
  }
  return [...new Set(hits)];
}
export function sanitizeText({ text, pseudonyms = [] }) {
  const mappings=new Map(), labels=new Map(), diagnostics=[];
  for (const rule of pseudonyms) {
    if (typeof rule.value!=='string' || !rule.value || !/^[A-Z][A-Z0-9_]{0,47}$/.test(rule.label || '')) throw new Error('Invalid explicit pseudonym');
    if ((labels.has(rule.label) && labels.get(rule.label)!==rule.value) || (mappings.has(rule.value) && mappings.get(rule.value)!==rule.label)) throw new Error('Conflicting pseudonym mapping');
    for(const existing of mappings.keys()) if(existing!==rule.value && (existing.includes(rule.value) || rule.value.includes(existing))) throw new Error('Overlapping pseudonym values');
    mappings.set(rule.value,rule.label);labels.set(rule.label,rule.value);
  }
  if(mappings.size) {
    const pattern=[...mappings.keys()].map(v=>v.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|');
    text=text.replace(new RegExp(pattern,'g'),value=>`[${mappings.get(value)}]`);
  }
  const cookie = (value,setCookie) => {try{return redactCookie(value,setCookie);}catch{diagnostics.push('cookie-syntax');return marker('COOKIE',value);}};
  const redactStrings = node => {
    if (Array.isArray(node)) return node.map(redactStrings);
    if (!node || typeof node!=='object') return node;
    return Object.fromEntries(Object.entries(node).map(([k,v])=>[k,cookieKey(k) && typeof v==='string' ? cookie(v,/^set/i.test(k)) : secretName.test(k) && typeof v==='string' && v && !isLabel(v) ? marker('TOKEN',v) : redactStrings(v)]));
  };
  let json=false;
  try { text=JSON.stringify(redactStrings(JSON.parse(text)),null,2)+'\n'; json=true; } catch { /* non-JSON text */ }
  // JSON string replacement re-serializes rather than introducing invalid quoting.
  text=text.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+/g,v=>marker('EMAIL',v))
    .replace(/eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g,v=>marker('TOKEN',v))
    .replace(/\b(?:sk_(?:live|test)_[A-Za-z0-9]{8,}|gh[pousr]_[A-Za-z0-9]{16,}|AKIA[A-Z0-9]{16})\b/g,v=>marker('SECRET',v))
    .replace(/^(?:([0-9a-f]{4}:\s*))?(Authorization|Proxy-Authorization|X-Api-Key|X-Auth-Token|X-Access-Token|X-Session-Token|X-CSRF-Token|Api-Key|Cookie|Set-Cookie):\s*(.+)$/gmi,(_,prefix='',k,v)=>`${prefix}${k}: ${cookieKey(k)?cookie(v,/^set/i.test(k)):(isLabel(v.trim())?v.trim():marker('TOKEN',v))}`)
    .replace(CURL_HEADER_RE,(full,k,v)=>{const q=full.includes('"')?'"':"'";const flag=full.slice(0,full.indexOf(q));const clean=cookieKey(k)?cookie(v.trim(),false):(isLabel(v.trim())?v.trim():marker('TOKEN',v.trim()));return `${flag}${q}${k}: ${clean}${q}`;})
    .replace(CURL_COOKIE_FLAG_RE,(full,v)=>{const q=full.includes('"')?'"':"'";const flag=full.slice(0,full.indexOf(q));return `${flag}${q}${cookie(v.trim(),false)}${q}`;})
    .replace(QUERY_SECRET_RE,(full,prefix,v)=>v.length>=6 && !isLabel(v) && !/^\$\{?[A-Za-z_][A-Za-z0-9_]*\}?$/.test(v) ? `${prefix}${marker('TOKEN',v)}` : full);
  if (json) JSON.parse(text);
  return {text,diagnostics:[...new Set([...diagnostics,...scanText(text)])]};
}
export async function runZip(control) {
  // Archive work runs in-process through Node's zlib. The previous helper shelled out
  // to Python, which is not on PATH here, and needed both piped stdio and os.tmpdir(),
  // both of which the file sandbox denies. Callers rely on one identifiable rejection,
  // so every failure is wrapped while keeping the specific reason in the message.
  try {
    if (control.op === 'create') return { files: createArchive(control.archive, control.files) };
    if (control.op === 'inspect') return { files: inspectArchive(control.archive, control.destination ?? null) };
    throw new Error('unknown operation');
  } catch (e) {
    throw new Error(`ZIP helper rejected input: ${e.message}`);
  }
}
function textOf(bytes, name) {
  if (!/\.(?:txt|json|jsonl|md|mjs|js|ts|py|yaml|yml|html|css|csv|xml|log|sh|ps1|eml|http)$/i.test(name) || bytes.includes(0)) return null;
  try { return new TextDecoder('utf-8',{fatal:true}).decode(bytes); } catch { return null; }
}
export async function inspectPackage({ archivePath, manifest, inspectionRecords = [], sourceInventory = null, attachments = null }) {
  const issues=[], temp=makeScratch('desk-inspect-'), dest=path.join(temp,'extracted');
  let files=[];
  try {
    if (!manifest?.archiveDigest || sha256(fs.readFileSync(archivePath))!==manifest.archiveDigest) issues.push(issue('archive:hash','integrity','Archive differs from reviewed bytes'));
    files=(await runZip({op:'inspect',archive:archivePath,destination:dest})).files;
    const expected=(manifest?.files||[]).map(({path,size,digest})=>({path,size,digest})).sort((a,b)=>a.path.localeCompare(b.path));
    if (canonical(files.slice().sort((a,b)=>a.path.localeCompare(b.path)))!==canonical(expected)) issues.push(issue('archive:inventory','integrity','Extracted inventory differs from manifest'));
    if (sourceInventory) for (const entry of manifest?.files||[]) {
      const current=sourceInventory.sources.find(s=>s.id===entry.sourceId);
      const selected=attachments?.find(a=>a.path===entry.path && a.source===entry.sourceId);
      const sameSource=current && (entry.sourceContentDigest ? current.semanticDigest===entry.sourceContentDigest : current.digest===entry.sourceDigest);
      if (!sameSource || (attachments && !selected)) issues.push(issue(`archive:source:${entry.path}`,'integrity','Source-to-attachment binding changed; create and package a new revision','fail',[entry.path]));
    }
    if (attachments && (manifest?.files?.length!==attachments.length || attachments.some(a=>!manifest.files.some(f=>f.path===a.path && f.sourceId===a.source)))) issues.push(issue('archive:source-selection','integrity','Package attachment selection differs from approved input'));
    for (const f of files) {
      const bytes=fs.readFileSync(path.join(dest,...f.path.split('/'))), text=textOf(bytes,f.path);
      if (text===null) {
        if (!inspectionRecords.some(r=>r.digest===f.digest && r.status==='pass' && r.evidence && r.reviewerContext)) issues.push(issue(`binary:${f.path}`,'sanitization','Unsupported attachment requires hash-bound manual inspection','unverified',[f.path]));
      } else {
        if (scanText(text).length) issues.push(issue(`scan:${f.path}`,'sanitization','Sensitive content pattern detected','fail',[f.path]));
        if (f.path.endsWith('.json')) { try { JSON.parse(text.replace(/^\uFEFF/,'')); } catch {issues.push(issue(`parse:${f.path}`,'structure','Attachment JSON is not parseable'));} }
      }
    }
  } catch {issues.push(issue('archive:read','archive','Archive failed bounded safe extraction'));}
  finally {fs.rmSync(temp,{recursive:true,force:true});}
  return {files,issues};
}
export async function buildPackage({caseDir,revisionId}) {
  readCase(caseDir); const revision=readRevision(caseDir,revisionId), input=revision.input;
  const inv=inventorySources(input), issues=[...inv.issues];
  const archivePath=confined(caseDir,`revisions/${revisionId}/bundle.zip`), manifestPath=confined(caseDir,`revisions/${revisionId}/bundle-manifest.json`);
  if (fs.existsSync(archivePath) || fs.existsSync(manifestPath)) throw new Error('Package exists; create a new revision');
  const staging=makeScratch('desk-build-'), selected=[];
  try {
    for (const [n,a] of (input.attachments||[]).entries()) {
      const source=inv.sources.find(s=>s.id===a.source);
      if (!source) {issues.push(issue(`attachment:${n}`,'source','Selected attachment source missing')); continue;}
      const bytes=fs.readFileSync(source.path), text=textOf(bytes,a.path), output=path.join(staging,`${n}.data`);
      if (text!==null) {
        const sanitized=sanitizeText({text,pseudonyms:input.pseudonyms||[]});
        fs.writeFileSync(output,sanitized.text);
        if (sanitized.diagnostics.length) issues.push(issue(`attachment:${n}:scan`,'sanitization','Unresolved sensitive content in derived copy'));
      } else fs.writeFileSync(output,bytes);
      selected.push({path:a.path,source:output,sourceId:a.source,sourceDigest:source.digest,...(source.semanticDigest?{sourceContentDigest:source.semanticDigest}:{})});
    }
    issues.push(...referenceIssues(input.fields,selected));
    for (const [name,f] of Object.entries(input.fields||{})) if (scanText(String(f.value||'')).length) issues.push(issue(`scan:field:${name}`,'sanitization','Report field contains sensitive content pattern'));
    if (!selected.length) issues.push(issue('archive:empty','archive','No attachments selected'));
    if (issues.some(x=>x.status==='fail')) return {archivePath,manifestPath,digest:null,issues};
    const {files}=await runZip({op:'create',archive:archivePath,files:selected});
    const manifest={schema:'submission-bundle/v1',archiveDigest:sha256(fs.readFileSync(archivePath)),files:files.map(f=>{const s=selected.find(s=>s.path===f.path);return {...f,sourceId:s.sourceId,sourceDigest:s.sourceDigest,...(s.sourceContentDigest?{sourceContentDigest:s.sourceContentDigest}:{})};})};
    writeJson(manifestPath,manifest,true);
    const inspected=await inspectPackage({archivePath,manifest,inspectionRecords:input.inspections||[],sourceInventory:inventorySources(input),attachments:input.attachments||[]}); issues.push(...inspected.issues);
    return {archivePath,manifestPath,digest:manifest.archiveDigest,issues};
  } finally {fs.rmSync(staging,{recursive:true,force:true});}
}
