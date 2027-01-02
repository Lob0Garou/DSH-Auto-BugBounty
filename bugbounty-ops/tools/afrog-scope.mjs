#!/usr/bin/env node
/**
 * bugbounty-ops/tools/afrog-scope.mjs — Fail-closed scope synchronizer for afrog v3.5+ MCP & CLI.
 *
 * Converts `<engagementDir>/scope.json` into:
 *   1. `<engagementDir>/state/afrog-policy.yaml` (single-engagement strict policy)
 *   2. `%USERPROFILE%\.dsh\afrog\policy.yaml` (shared MCP daemon policy merging active targets,
 *      with default `readonly` when no active targets exist)
 *   3. Optionally reloads ONLY the local `afrog.exe mcp` sidecar (`127.0.0.1:16870`) so active
 *      DSH chats see the updated allow_hosts immediately without restarting `dsh web`.
 *
 * Usage:
 *   node bugbounty-ops/tools/afrog-scope.mjs --target <slug> [--mode safe|full|readonly] [--oob] [--budget 600] [--replace] [--no-reload] [--dry] [--json]
 *   node bugbounty-ops/tools/afrog-scope.mjs --scope <path/to/scope.json> --out <policy.yaml> [--dry] [--json]
 *   node bugbounty-ops/tools/afrog-scope.mjs --reset [--no-reload]
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolveEngagementDir } from '../lib/engagement-paths.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const HARNESS_ROOT = path.resolve(HERE, '..', '..');
const HOME = process.env.USERPROFILE || process.env.HOME || os.homedir();
const DEFAULT_DSH_AFROG_DIR = path.join(HOME, '.dsh', 'afrog');
const DEFAULT_AFROG_EXE = path.join(HOME, '.dsh', 'bin', 'afrog.exe');
const DEFAULT_MCP_LISTEN = '127.0.0.1:16870';
const DEFAULT_DENY_PATHS = ['/logout', '/signout', '/sign-out', '/account/delete', '/delete-account', '/billing/cancel'];
const ACTIVE_TTL_MS = 48 * 3600 * 1000;

const HOST_TOKEN_RE = /^(?:\*\.)?(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
const IPV4_OR_CIDR_RE = /^(?:\d{1,3}\.){3}\d{1,3}(?:\/(?:[0-9]|[12][0-9]|3[0-2]))?$/;

export function extractHostAndPath(rawEntry) {
  const raw = String(rawEntry ?? '').trim();
  if (!raw) return null;
  // Reject prose sentences (contain spaces) or overly broad global wildcards.
  if (/\s/.test(raw)) return null;
  if (raw === '*' || raw === '*.*' || raw === '0.0.0.0/0') return null;

  let hostPart = raw;
  let pathPart = null;

  if (/^https?:\/\//i.test(raw)) {
    const strippedScheme = raw.replace(/^https?:\/\//i, '');
    const slashIdx = strippedScheme.indexOf('/');
    hostPart = (slashIdx >= 0 ? strippedScheme.slice(0, slashIdx) : strippedScheme).replace(/:\d+$/, '');
    if (slashIdx >= 0) {
      const p = strippedScheme.slice(slashIdx).split(/[?#]/)[0].trim();
      if (p && p !== '/' && p !== '/*') pathPart = p;
    }
  } else {
    const slashIdx = raw.indexOf('/');
    const looksCidr = IPV4_OR_CIDR_RE.test(raw);
    if (slashIdx >= 0 && !looksCidr) {
      hostPart = raw.slice(0, slashIdx).replace(/:\d+$/, '');
      const p = raw.slice(slashIdx).split(/[?#]/)[0].trim();
      if (p && p !== '/' && p !== '/*') pathPart = p;
    } else if (!looksCidr) {
      hostPart = raw.replace(/:\d+$/, '');
    }
  }

  hostPart = hostPart.toLowerCase().replace(/^\*+\./, '*.');
  // Reject multi-wildcard patterns like `*.*.example.com` or `api.*.example.com`
  if ((hostPart.match(/\*/g) || []).length > 1) return null;
  if (hostPart.includes('*') && !hostPart.startsWith('*.')) return null;

  if (IPV4_OR_CIDR_RE.test(hostPart)) {
    const octets = hostPart.split('/')[0].split('.').map(Number);
    if (octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null;
    return { host: hostPart, path: pathPart };
  }
  if (HOST_TOKEN_RE.test(hostPart)) {
    return { host: hostPart, path: pathPart };
  }
  return null;
}

export function extractScopeEntries(scopeJson) {
  const allowHosts = new Set();
  const denyHosts = new Set();
  const denyPaths = new Set(DEFAULT_DENY_PATHS);

  const rawAssets = Array.isArray(scopeJson?.assets) ? scopeJson.assets : [];
  for (const item of rawAssets) {
    const target = typeof item === 'string' ? item : (item?.asset ?? item?.target ?? item?.identifier ?? '');
    const parsed = extractHostAndPath(target);
    if (!parsed) continue;
    if (item && typeof item === 'object' && item.eligible === false) {
      denyHosts.add(parsed.host);
      if (parsed.path) denyPaths.add(parsed.path);
    } else {
      allowHosts.add(parsed.host);
    }
  }

  const rawOos = [
    ...(Array.isArray(scopeJson?.outOfScope) ? scopeJson.outOfScope : []),
    ...(Array.isArray(scopeJson?.out_of_scope) ? scopeJson.out_of_scope : []),
    ...(Array.isArray(scopeJson?.exclusions) ? scopeJson.exclusions : []),
  ];
  for (const item of rawOos) {
    const target = typeof item === 'string' ? item : (item?.asset ?? item?.target ?? item?.identifier ?? '');
    const parsed = extractHostAndPath(target);
    if (!parsed) continue;
    if (parsed.path) {
      denyPaths.add(parsed.path);
      if (!allowHosts.has(parsed.host)) denyHosts.add(parsed.host);
    } else {
      denyHosts.add(parsed.host);
    }
  }

  // Deny always overrides allow; also remove exact duplicates from allow if explicitly denied.
  for (const d of denyHosts) allowHosts.delete(d);

  return {
    allowHosts: [...allowHosts].sort(),
    denyHosts: [...denyHosts].sort(),
    denyPaths: [...denyPaths].sort(),
  };
}

function yamlStr(s) {
  return JSON.stringify(String(s));
}

function yamlList(items, indent = '    ') {
  if (!items.length) return ' []';
  return '\n' + items.map((x) => `${indent}- ${yamlStr(x)}`).join('\n');
}

export function renderPolicyYaml({
  mode = 'safe',
  oob = false,
  destructive = false,
  budgetRequests = 600,
  budgetDuration = '30m',
  allowHosts = [],
  denyHosts = [],
  denyPaths = DEFAULT_DENY_PATHS,
  comment = '',
} = {}) {
  // Fail-closed: if allowHosts is empty, force readonly mode regardless of requested mode.
  const effectiveMode = allowHosts.length === 0 ? 'readonly' : (oob && mode === 'safe' ? 'full' : mode);
  const effectiveDestructive = effectiveMode === 'readonly' ? false : (Boolean(destructive) || Boolean(oob));

  const allowTools = effectiveMode === 'readonly'
    ? ['server.*', 'observe.*', 'plan.*', 'task.list', 'task.status', 'task.events', 'poc.search', 'poc.draft', 'judge.*', 'learn.*']
    : effectiveMode === 'full'
      ? ['server.*', 'observe.*', 'plan.*', 'task.*', 'poc.*', 'probe.*', 'scan.*', 'verify.*', 'act.oob_payload', 'act.oob_wait', 'judge.*', 'learn.*']
      : ['server.*', 'observe.*', 'plan.*', 'task.*', 'poc.search', 'poc.draft', 'poc.submit', 'probe.*', 'scan.*', 'verify.*', 'judge.*', 'learn.*'];

  // Always deny brute-force credential spraying in bug bounty mode.
  const denyTools = ['act.brute'];

  const lines = [
    '# Auto-generated by bugbounty-ops/tools/afrog-scope.mjs (fail-closed). Do not hand-widen allow_hosts.',
    ...(comment ? [`# ${comment}`] : []),
    'policy:',
    `  mode: ${effectiveMode}`,
    `  allow:${yamlList(allowTools, '    ')}`,
    `  deny:${yamlList(denyTools, '    ')}`,
    '  scope:',
    `    allow_hosts:${yamlList(allowHosts, '      ')}`,
    `    deny_hosts:${yamlList(denyHosts, '      ')}`,
    `    deny_paths:${yamlList(denyPaths, '      ')}`,
    '  budget:',
    `    requests: ${Math.max(50, Math.floor(Number(budgetRequests) || 600))}`,
    `    duration: ${yamlStr(budgetDuration || '30m')}`,
    `  destructive: ${effectiveDestructive ? 'true' : 'false'}`,
    '  audit: true',
    '',
  ];
  return lines.join('\n');
}

export function mergeActiveRegistry({
  registryPath,
  slug,
  scopeEntries,
  replace = false,
  remove = false,
  now = Date.now(),
}) {
  let reg = { targets: {} };
  if (!replace && fs.existsSync(registryPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
      if (parsed && typeof parsed.targets === 'object' && parsed.targets) reg = parsed;
    } catch {
      reg = { targets: {} };
    }
  }

  // Prune expired targets (>48h idle)
  for (const [k, v] of Object.entries(reg.targets)) {
    const ts = Date.parse(v?.updatedAt || '');
    if (!Number.isFinite(ts) || now - ts > ACTIVE_TTL_MS) {
      delete reg.targets[k];
    }
  }

  if (remove && slug) {
    delete reg.targets[slug];
  } else if (slug && scopeEntries) {
    reg.targets[slug] = {
      slug,
      allowHosts: scopeEntries.allowHosts,
      denyHosts: scopeEntries.denyHosts,
      denyPaths: scopeEntries.denyPaths,
      updatedAt: new Date(now).toISOString(),
    };
  }

  const allowHosts = new Set();
  const denyHosts = new Set();
  const denyPaths = new Set(DEFAULT_DENY_PATHS);
  for (const t of Object.values(reg.targets)) {
    for (const h of t.allowHosts || []) allowHosts.add(h);
    for (const h of t.denyHosts || []) denyHosts.add(h);
    for (const p of t.denyPaths || []) denyPaths.add(p);
  }
  for (const d of denyHosts) allowHosts.delete(d);

  return {
    registry: reg,
    merged: {
      activeSlugs: Object.keys(reg.targets).sort(),
      allowHosts: [...allowHosts].sort(),
      denyHosts: [...denyHosts].sort(),
      denyPaths: [...denyPaths].sort(),
    },
  };
}

export function reloadAfrogMcpSidecar({
  afrogExe = DEFAULT_AFROG_EXE,
  listen = DEFAULT_MCP_LISTEN,
  policyPath = path.join(DEFAULT_DSH_AFROG_DIR, 'policy.yaml'),
  auditPath = path.join(DEFAULT_DSH_AFROG_DIR, 'audit.jsonl'),
  logPath = path.join(HOME, '.dsh', 'logs', 'afrog-mcp.log'),
} = {}) {
  if (!fs.existsSync(afrogExe)) {
    return { reloaded: false, reason: `afrog binary not found at ${afrogExe}` };
  }
  const port = Number(String(listen).split(':').pop() || 16870);
  fs.mkdirSync(path.dirname(auditPath), { recursive: true });
  fs.mkdirSync(path.dirname(logPath), { recursive: true });

  // Stop ONLY existing afrog.exe mcp listeners on this port (NEVER touch dsh web).
  const psScript = `
$ErrorActionPreference = 'SilentlyContinue'
$conns = Get-NetTCPConnection -LocalAddress '127.0.0.1' -LocalPort ${port} -State Listen
foreach ($c in $conns) {
  $p = Get-CimInstance Win32_Process -Filter "ProcessId = $($c.OwningProcess)"
  if ($p -and $p.Name -eq 'afrog.exe' -and $p.CommandLine -match '\\bmcp\\b') {
    Stop-Process -Id $p.ProcessId -Force
  }
}
Start-Sleep -Milliseconds 350
$cmd = 'cmd.exe /d /c ""${afrogExe}" mcp -listen "${listen}" -policy "${policyPath}" -audit "${auditPath}" >> "${logPath}" 2>&1"'
$res = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = $cmd }
$ready = $false
$deadline = (Get-Date).AddSeconds(10)
while ((Get-Date) -lt $deadline) {
  try {
    $resp = Invoke-WebRequest -Uri "http://${listen}/healthz" -UseBasicParsing -TimeoutSec 2
    if ([int]$resp.StatusCode -eq 200) { $ready = $true; break }
  } catch { Start-Sleep -Milliseconds 300 }
}
Write-Output ("STARTED_PID=" + $res.ProcessId + " RET=" + $res.ReturnValue + " HEALTHZ=" + $ready)
`;
  const out = execFileSync('powershell.exe', ['-NoProfile', '-Command', psScript], {
    encoding: 'utf8',
    timeout: 20000,
    windowsHide: true,
  });
  return { reloaded: /RET=0/.test(out) && /HEALTHZ=True/.test(out), detail: out.trim() };
}

export function syncAfrogScope({
  target = null,
  scopePath = null,
  outPath = null,
  mode = 'safe',
  oob = false,
  destructive = false,
  budget = 600,
  replace = false,
  reset = false,
  reload = true,
  dry = false,
  root = HARNESS_ROOT,
  dshAfrogDir = DEFAULT_DSH_AFROG_DIR,
} = {}) {
  const registryPath = path.join(dshAfrogDir, 'active-targets.json');
  const sharedPolicyPath = path.join(dshAfrogDir, 'policy.yaml');
  const sharedAuditPath = path.join(dshAfrogDir, 'audit.jsonl');

  if (reset) {
    const emptyPolicy = renderPolicyYaml({
      mode: 'readonly',
      allowHosts: [],
      denyHosts: [],
      denyPaths: DEFAULT_DENY_PATHS,
      comment: 'No active target registered (fail-closed readonly)',
    });
    if (!dry) {
      fs.mkdirSync(dshAfrogDir, { recursive: true });
      fs.writeFileSync(registryPath, JSON.stringify({ targets: {} }, null, 2) + '\n', 'utf8');
      fs.writeFileSync(sharedPolicyPath, emptyPolicy, 'utf8');
    }
    const reloadRes = !dry && reload ? reloadAfrogMcpSidecar({ policyPath: sharedPolicyPath, auditPath: sharedAuditPath }) : { reloaded: false, reason: 'skipped' };
    return { ok: true, mode: 'readonly', activeSlugs: [], allowHosts: [], sharedPolicyPath, reload: reloadRes };
  }

  let resolvedScopePath = scopePath ? path.resolve(scopePath) : null;
  let engagementDir = null;
  let slug = target || null;

  if (!resolvedScopePath && target) {
    engagementDir = resolveEngagementDir(target, { root });
    const candidates = [
      path.join(engagementDir, 'scope.json'),
      path.join(engagementDir, 'state', 'scope.json'),
    ];
    resolvedScopePath = candidates.find((p) => fs.existsSync(p)) || candidates[0];
  }

  if (!resolvedScopePath || !fs.existsSync(resolvedScopePath)) {
    const err = new Error(`Fail-closed: scope.json not found (${resolvedScopePath || 'missing --target or --scope'})`);
    err.exitCode = 2;
    throw err;
  }

  let scopeJson;
  try {
    scopeJson = JSON.parse(fs.readFileSync(resolvedScopePath, 'utf8'));
  } catch (e) {
    const err = new Error(`Fail-closed: invalid scope.json (${e.message})`);
    err.exitCode = 2;
    throw err;
  }

  slug = slug || scopeJson.slug || path.basename(path.dirname(resolvedScopePath));
  const entries = extractScopeEntries(scopeJson);
  if (entries.allowHosts.length === 0) {
    const err = new Error(`Fail-closed: zero eligible host/IP targets found in ${resolvedScopePath}`);
    err.exitCode = 2;
    throw err;
  }

  const localPolicyPath = outPath
    ? path.resolve(outPath)
    : (engagementDir ? path.join(engagementDir, 'state', 'afrog-policy.yaml') : path.join(path.dirname(resolvedScopePath), 'afrog-policy.yaml'));

  const localPolicyYaml = renderPolicyYaml({
    mode,
    oob,
    destructive,
    budgetRequests: budget,
    allowHosts: entries.allowHosts,
    denyHosts: entries.denyHosts,
    denyPaths: entries.denyPaths,
    comment: `Engagement: ${slug} | Source: ${path.basename(resolvedScopePath)}`,
  });

  const mergedRes = mergeActiveRegistry({
    registryPath,
    slug,
    scopeEntries: entries,
    replace,
  });

  const sharedPolicyYaml = renderPolicyYaml({
    mode,
    oob,
    destructive,
    budgetRequests: budget,
    allowHosts: mergedRes.merged.allowHosts,
    denyHosts: mergedRes.merged.denyHosts,
    denyPaths: mergedRes.merged.denyPaths,
    comment: `Active engagements: ${mergedRes.merged.activeSlugs.join(', ')}`,
  });

  if (!dry) {
    fs.mkdirSync(path.dirname(localPolicyPath), { recursive: true });
    fs.writeFileSync(localPolicyPath, localPolicyYaml, 'utf8');
    fs.mkdirSync(dshAfrogDir, { recursive: true });
    fs.writeFileSync(registryPath, JSON.stringify(mergedRes.registry, null, 2) + '\n', 'utf8');
    fs.writeFileSync(sharedPolicyPath, sharedPolicyYaml, 'utf8');
  }

  const reloadRes = !dry && reload
    ? reloadAfrogMcpSidecar({ policyPath: sharedPolicyPath, auditPath: sharedAuditPath })
    : { reloaded: false, reason: dry ? 'dry-run' : 'no-reload' };

  return {
    ok: true,
    slug,
    mode: oob && mode === 'safe' ? 'full' : mode,
    oob: !!oob,
    budget,
    scopePath: resolvedScopePath,
    localPolicyPath,
    sharedPolicyPath,
    allowHosts: entries.allowHosts,
    denyHosts: entries.denyHosts,
    mergedActiveSlugs: mergedRes.merged.activeSlugs,
    mergedAllowHosts: mergedRes.merged.allowHosts,
    reload: reloadRes,
  };
}

function parseCli(argv) {
  const opts = {
    target: null,
    scopePath: null,
    outPath: null,
    mode: 'safe',
    oob: false,
    destructive: false,
    budget: 600,
    replace: false,
    reset: false,
    reload: true,
    dry: false,
    json: false,
    root: HARNESS_ROOT,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--target') opts.target = argv[++i] || null;
    else if (a === '--scope') opts.scopePath = argv[++i] || null;
    else if (a === '--out') opts.outPath = argv[++i] || null;
    else if (a === '--mode') opts.mode = argv[++i] || 'safe';
    else if (a === '--budget') opts.budget = Number(argv[++i] || 600);
    else if (a === '--root') opts.root = path.resolve(argv[++i] || HARNESS_ROOT);
    else if (a === '--oob') opts.oob = true;
    else if (a === '--destructive') opts.destructive = true;
    else if (a === '--replace') opts.replace = true;
    else if (a === '--reset') opts.reset = true;
    else if (a === '--no-reload') opts.reload = false;
    else if (a === '--dry') opts.dry = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--help' || a === '-h') opts.help = true;
    else throw new Error(`Unknown flag: ${a}`);
  }
  return opts;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const opts = parseCli(process.argv.slice(2));
    if (opts.help || (!opts.reset && !opts.target && !opts.scopePath)) {
      console.log('Usage: node bugbounty-ops/tools/afrog-scope.mjs --target <slug> [--mode safe|full|readonly] [--oob] [--budget 600] [--replace] [--no-reload] [--dry] [--json]');
      process.exit(opts.help ? 0 : 2);
    }
    const res = syncAfrogScope(opts);
    if (opts.json) {
      console.log(JSON.stringify(res, null, 2));
    } else {
      console.log(`afrog-scope: ${res.slug || 'reset'} | mode=${res.mode} | allow_hosts=${res.allowHosts.length} | active=${(res.mergedActiveSlugs || []).join(',') || 'none'}`);
      if (res.localPolicyPath) console.log(`  local policy : ${res.localPolicyPath}`);
      console.log(`  shared policy: ${res.sharedPolicyPath}`);
      console.log(`  mcp sidecar  : ${res.reload?.reloaded ? 'reloaded' : (res.reload?.reason || 'not reloaded')}`);
    }
  } catch (err) {
    console.error(`afrog-scope error: ${err.message}`);
    process.exit(err.exitCode || 1);
  }
}
