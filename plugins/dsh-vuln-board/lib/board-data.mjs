import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const DEFAULT_HARNESS_ROOT = path.join(os.homedir(), 'Desktop', 'Yuri', 'deepseek-harness');
const DEFAULT_DSH_HOME = path.join(os.homedir(), '.dsh');

export const TIERS = ['INFO', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const TIER_RANK = { INFO: 0, LOW: 1, MEDIUM: 2, HIGH: 3, CRITICAL: 4 };

const VALID_CHAIN_STATUSES = new Set(['proposed', 'testing', 'confirmed', 'refuted']);
const SKIP_FINDING_STATUSES = new Set([
  'refuted',
  'dead-end',
  'dead_end',
  'false-positive',
  'false_positive',
  'rejected',
  'duplicate',
  'out-of-scope',
  'out_of_scope',
]);

function readJsonSafe(file, fallback = null) {
  try {
    if (!fs.existsSync(file)) return fallback;
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function readJsonlSafe(file) {
  if (!fs.existsSync(file)) return [];
  const rows = [];
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (!line.trim()) continue;
    try { rows.push(JSON.parse(line)); } catch { /* ignore */ }
  }
  return rows;
}

function readTextSafe(file) {
  try { return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : ''; } catch { return ''; }
}

export function normalizeTier(rawSeverity, { cls = '', status = '', summary = '' } = {}) {
  const s = String(rawSeverity || '').toUpperCase().trim();
  if (s === 'P1' || s === 'CRITICAL' || s === 'CRIT') return 'CRITICAL';
  if (s === 'P2' || s === 'HIGH') return 'HIGH';
  if (s === 'P3' || s === 'MEDIUM' || s === 'MED') return 'MEDIUM';
  if (s === 'P4' || s === 'LOW') return 'LOW';
  if (s === 'P5' || s === 'INFO' || s === 'INFORMATIONAL') return 'INFO';

  const txt = `${rawSeverity || ''} ${cls} ${status} ${summary}`.toLowerCase();
  if (/\bp1\b|\bcritical\b/.test(txt)) return 'CRITICAL';
  if (/\bp2\b|\bhigh\b/.test(txt)) return 'HIGH';
  if (/\bp3\b|\bmedium\b/.test(txt)) return 'MEDIUM';
  if (/\bp4\b|\blow\b/.test(txt)) return 'LOW';
  if (/\bp5\b|\binfo\b|\bchain[_\s-]?fuel\b|\bpartial\b/.test(txt)) return 'INFO';

  // Sensible class fallback when explicitly marked confirmed/chain_fuel without P-tag
  if (/\b(rce|ssti|sqli|ato|auth-bypass|saml|jwt)\b/.test(cls.toLowerCase())) return 'HIGH';
  if (/\b(idor|ssrf|business-logic|oauth|mass-assignment|race-condition|graphql|xss)\b/.test(cls.toLowerCase())) return 'MEDIUM';
  if (/\b(open-redirect|cors|csrf)\b/.test(cls.toLowerCase())) return 'LOW';
  return 'INFO';
}

function collectNonHuntEngagementDirs(harnessRoot) {
  const map = new Map();
  const roots = [
    path.join(harnessRoot, 'bugbounty-ops', 'esteira', 'engagements'),
    path.join(harnessRoot, 'bugbounty-ops', 'engagements'),
  ];
  for (const base of roots) {
    if (!fs.existsSync(base)) continue;
    try {
      for (const ent of fs.readdirSync(base, { withFileTypes: true })) {
        if (!ent.isDirectory() || ent.name.startsWith('hunt-')) continue;
        if (map.has(ent.name)) continue;
        const full = path.join(base, ent.name);
        if (hasBoardData(full)) map.set(ent.name, full);
      }
    } catch { /* ignore */ }
  }
  return map;
}

export function hasBoardData(dir) {
  if (!dir || !fs.existsSync(dir)) return false;
  try {
    const deskDir = path.join(dir, 'submission-desk');
    if (fs.existsSync(deskDir)) {
      for (const ent of fs.readdirSync(deskDir, { withFileTypes: true })) {
        if (ent.isDirectory() && fs.existsSync(path.join(deskDir, ent.name, 'case.json'))) return true;
      }
    }
    const graph = readJsonSafe(path.join(dir, 'state', 'hypothesis-graph.json'), null);
    if (graph) {
      if ((graph.hypotheses || []).some((h) => ['confirmed', 'chain_fuel', 'testing', 'open'].includes(h.status))) {
        return true;
      }
      if ((graph.primitives || []).length > 0) return true;
    }
    for (const f of readJsonlSafe(path.join(dir, 'state', 'findings.jsonl'))) {
      const rawStatus = String(f.verdict || f.status || '').toLowerCase().trim();
      if (f.chain_fuel || !SKIP_FINDING_STATUSES.has(rawStatus)) return true;
    }
    if (parseMarkdownHypotheses(readTextSafe(path.join(dir, 'state', 'hypotheses.md'))).length > 0) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

export function listAvailableEngagements({ harnessRoot = DEFAULT_HARNESS_ROOT } = {}) {
  const seen = new Map();
  const roots = [
    path.join(harnessRoot, 'bugbounty-ops', 'esteira', 'engagements'),
    path.join(harnessRoot, 'bugbounty-ops', 'engagements'),
  ];
  for (const base of roots) {
    if (!fs.existsSync(base)) continue;
    try {
      for (const ent of fs.readdirSync(base, { withFileTypes: true })) {
        if (!ent.isDirectory() || seen.has(ent.name)) continue;
        const full = path.join(base, ent.name);
        if (!hasBoardData(full)) continue;
        let mtimeMs = 0;
        try {
          mtimeMs = fs.statSync(full).mtimeMs;
        } catch { /* ignore */ }
        seen.set(ent.name, { slug: ent.name, path: full, mtimeMs, mtime: new Date(mtimeMs).toISOString() });
      }
    } catch { /* ignore */ }
  }
  return [...seen.values()]
    .sort((a, b) => (b.mtimeMs - a.mtimeMs) || a.slug.localeCompare(b.slug))
    .slice(0, 30)
    .map(({ slug, path: p, mtime }) => ({ slug, path: p, mtime }));
}

function pickTopEngagementMention(text, nonHuntDirs) {
  if (!text || !nonHuntDirs || nonHuntDirs.size === 0) return null;
  const counts = new Map();
  const re = /engagements[\\/]+([a-zA-Z0-9._-]+)/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    const slug = m[1];
    if (!nonHuntDirs.has(slug)) continue;
    counts.set(slug, (counts.get(slug) || 0) + 1);
  }
  if (counts.size === 0) return null;
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
  return nonHuntDirs.get(top) || null;
}

export function resolveCanonicalWorkspaceDir(
  workspacePath,
  {
    harnessRoot = DEFAULT_HARNESS_ROOT,
    sessionId = null,
    dshHome = DEFAULT_DSH_HOME,
    autoPersistLink = true,
  } = {}
) {
  if (!workspacePath) return null;
  const resolved = path.resolve(String(workspacePath));
  const linkFile = path.join(resolved, 'state', 'workspace-link.json');
  const link = readJsonSafe(linkFile, null);
  if (link?.canonicalDir) {
    const cand = path.resolve(String(link.canonicalDir));
    if (cand !== resolved && fs.existsSync(cand)) return cand;
  }
  const canonicalSlug = String(link?.canonicalSlug || '').trim();
  if (canonicalSlug && /^[a-z0-9][a-z0-9._-]*$/i.test(canonicalSlug)) {
    const candidates = [
      path.join(harnessRoot, 'bugbounty-ops', 'esteira', 'engagements', canonicalSlug),
      path.join(harnessRoot, 'bugbounty-ops', 'engagements', canonicalSlug),
    ];
    const hit = candidates.find((d) => path.resolve(d) !== resolved && fs.existsSync(d));
    if (hit) return hit;
  }

  if (hasBoardData(resolved)) return resolved;

  const baseName = path.basename(resolved);
  const nonHuntDirs = collectNonHuntEngagementDirs(harnessRoot);
  if (nonHuntDirs.size === 0) return resolved;

  let discovered = null;

  // Session-aware discovery via DSH session_projcache
  const sessDir = dshHome ? path.join(dshHome, 'storages', 'session_projcache', 'sessions') : null;
  if (sessDir && fs.existsSync(sessDir)) {
    if (sessionId) {
      for (const name of [`session-${sessionId}.json`, `${sessionId}.json`]) {
        const fp = path.join(sessDir, name);
        if (fs.existsSync(fp)) {
          discovered = pickTopEngagementMention(readTextSafe(fp), nonHuntDirs);
          if (discovered) break;
        }
      }
    }
    if (!discovered && baseName.startsWith('hunt-')) {
      try {
        const recent = fs.readdirSync(sessDir)
          .filter((f) => f.endsWith('.json'))
          .map((f) => {
            const full = path.join(sessDir, f);
            return { full, mtimeMs: fs.statSync(full).mtimeMs };
          })
          .sort((a, b) => b.mtimeMs - a.mtimeMs)
          .slice(0, 50);
        const combinedCounts = new Map();
        for (const item of recent) {
          const txt = readTextSafe(item.full);
          if (!txt || !txt.includes(baseName)) continue;
          const re = /engagements[\\/]+([a-zA-Z0-9._-]+)/g;
          let m;
          while ((m = re.exec(txt)) !== null) {
            const slug = m[1];
            if (!nonHuntDirs.has(slug)) continue;
            combinedCounts.set(slug, (combinedCounts.get(slug) || 0) + 1);
          }
        }
        if (combinedCounts.size > 0) {
          const topSlug = [...combinedCounts.entries()].sort((a, b) => b[1] - a[1])[0][0];
          discovered = nonHuntDirs.get(topSlug) || null;
        }
      } catch { /* ignore */ }
    }
  }

  // Folder-clue fallback scan (small top-level text/script files)
  if (!discovered && fs.existsSync(resolved)) {
    try {
      const folderTextParts = [];
      for (const ent of fs.readdirSync(resolved, { withFileTypes: true })) {
        if (!ent.isFile()) continue;
        if (!/^(AGENTS\.md|.*\.(md|txt|mjs))$/i.test(ent.name)) continue;
        const fp = path.join(resolved, ent.name);
        if (fs.statSync(fp).size < 200000) {
          folderTextParts.push(readTextSafe(fp));
        }
      }
      discovered = pickTopEngagementMention(folderTextParts.join('\n'), nonHuntDirs);
    } catch { /* ignore */ }
  }

  if (discovered && discovered !== resolved) {
    if (autoPersistLink !== false && baseName.startsWith('hunt-')) {
      try {
        fs.mkdirSync(path.join(resolved, 'state'), { recursive: true });
        fs.writeFileSync(
          linkFile,
          JSON.stringify({
            canonicalSlug: path.basename(discovered),
            canonicalDir: discovered,
            linkedAt: new Date().toISOString(),
          }, null, 2) + '\n',
          'utf8'
        );
      } catch { /* non-fatal auto-heal */ }
    }
    return discovered;
  }

  return resolved;
}

function parseMarkdownHypotheses(mdText) {
  const entries = [];
  if (!mdText) return entries;
  const lines = mdText.split(/\r?\n/);
  for (const line of lines) {
    if (!line.trim().startsWith('|')) continue;
    const cols = line.split('|').map((c) => c.trim()).filter((_, idx, arr) => idx > 0 && idx < arr.length - 1);
    if (cols.length < 4) continue;
    if (/^-+$/.test(cols[0]) || /^id$/i.test(cols[0])) continue;

    const id = cols[0];
    const surfaceOrClass = cols[1] || '';
    const hypOrStatus = cols[2] || '';
    const statusOrReq = cols[3] || '';
    const fifth = cols[4] || '';
    const rowBlob = cols.join(' ');
    const statusLower = `${hypOrStatus} ${statusOrReq}`.toLowerCase();

    let normStatus = null;
    if (/\bconfirmed\b|\bproven\b/.test(statusLower)) {
      normStatus = /\bchain[_\s-]?fuel\b|\bp4\b|\bp5\b/.test(rowBlob.toLowerCase()) ? 'chain_fuel' : 'confirmed';
    } else if (/\bchain[_\s-]?fuel\b/.test(statusLower)) {
      normStatus = 'chain_fuel';
    } else if (/\bpartial\b/.test(statusLower)) {
      normStatus = 'partial';
    } else if (/\btesting\b/.test(statusLower)) {
      normStatus = 'testing';
    } else {
      continue; // Skip REFUTED / BLOCKED-CREDENTIALS unless relevant
    }

    const clsMatch = surfaceOrClass.match(/\(([^)]+)\)/);
    const cls = clsMatch ? clsMatch[1].trim().toLowerCase() : inferClassFromText(rowBlob);
    entries.push({
      id,
      title: `${surfaceOrClass.replace(/\([^)]*\)/g, '').trim()} (${cls})`,
      surface: surfaceOrClass.replace(/\([^)]*\)/g, '').trim() || id,
      cls,
      status: normStatus,
      tier: normalizeTier(null, { cls, status: rowBlob, summary: rowBlob }),
      summary: (fifth || statusOrReq || hypOrStatus).slice(0, 180),
      source: 'hypotheses.md',
    });
  }
  return entries;
}

function inferClassFromText(text) {
  const t = String(text || '').toLowerCase();
  if (/redirect_uri|redirecturi|open.?redirect/.test(t)) return 'open-redirect';
  if (/oauth|oidc|authorize/.test(t)) return 'oauth';
  if (/ssrf|webhook|169\.254|metadata/.test(t)) return 'ssrf';
  if (/graphql|introspection|schema/.test(t)) return 'graphql';
  if (/csv|formula|calc|export/.test(t)) return 'csv-injection';
  if (/idor|bola|cross.?tenant/.test(t)) return 'idor';
  if (/xss|script|html/.test(t)) return 'xss';
  if (/widget|session token|parser|hmac|jwt|auth/.test(t)) return 'auth-bypass';
  if (/upload|svg|docx/.test(t)) return 'file-upload';
  if (/cors|origin/.test(t)) return 'cors';
  if (/csrf/.test(t)) return 'csrf';
  if (/rate.?limit|brute/.test(t)) return 'brute-force';
  return 'business-logic';
}

function parseReportFallback(dir) {
  const entries = [];
  const handoff = readTextSafe(path.join(dir, 'HANDOFF.md'));
  const huntReport = readTextSafe(path.join(dir, 'artifacts', 'HUNT-REPORT.md'));
  const combined = `${huntReport}\n${handoff}`;
  if (!combined.trim()) return entries;

  const headingRe = /^#{2,3}\s+(.+?(?:CONFIRMED|FINDING|Blind SSRF|redirectURI|O achado|CSV formula|H\d+\s+detail).+)$/gim;
  let idx = 1;
  for (const m of combined.matchAll(headingRe)) {
    const heading = m[1].trim();
    if (/refutad|why there is no/i.test(heading)) continue;
    const after = combined.slice(m.index, m.index + 600);
    const cls = inferClassFromText(`${heading} ${after}`);
    entries.push({
      id: `R-${String(idx++).padStart(2, '0')}`,
      title: heading.replace(/^CONFIRMED FINDING\s*[—-]\s*/i, ''),
      surface: heading,
      cls,
      status: /\bP4\b|\bP5\b|\bchain/i.test(`${heading} ${after}`) ? 'chain_fuel' : 'confirmed',
      tier: normalizeTier(null, { cls, summary: `${heading} ${after}` }),
      summary: after.split(/\r?\n/).slice(1, 5).join(' ').replace(/\s+/g, ' ').trim().slice(0, 180),
      source: 'report-fallback',
    });
  }
  return entries;
}

const PAIRWISE_CHAIN_RULES = [
  {
    id: 'redirect-oauth-ato',
    matchA: /redirect|open-redirect|redirecturi|redirect_uri/i,
    matchB: /oauth|sso|authorize|auth|token|session|login/i,
    escalatedTier: 'CRITICAL',
    title: 'Redirect Manipulation + Auth/OAuth Flow → Account Takeover',
    rationale: 'Permite desviar authorization code/token ou ticket de SSO para destino controlado pelo atacante.',
  },
  {
    id: 'ssrf-info-internal-oracle',
    matchA: /ssrf|webhook|url-fetch|callback/i,
    matchB: /info-leak|schema|graphql|source-leak|cloud-misconfig|api-misconfig|internal|host|dns|debug/i,
    escalatedTier: 'HIGH',
    title: 'Blind SSRF + Info/Schema/Internal Surface → Internal Service Escalation',
    rationale: 'Combina alcance server-side cego com nomes de rotas/hosts internos descobertos para provar leitura/alcance real (2xx).',
  },
  {
    id: 'graphql-oracle-to-authz',
    matchA: /graphql|introspection|schema[-_\s]?(?:oracle|leak)/i,
    matchB: /idor|auth-bypass|oauth|token|widget|business-logic|mass-assignment|session/i,
    escalatedTier: 'HIGH',
    title: 'GraphQL Schema Oracle + Auth/Token/BOLA Surface → Cross-Tenant Access',
    rationale: 'Campos/argumentos vazados pelo oráculo de schema desbloqueiam queries/mutations ou bypass de resolução em auth.',
  },
  {
    id: 'read-to-write-takeover',
    matchA: /idor|info-leak|read|uuid|source-leak/i,
    matchB: /business-logic|mass-assignment|csrf|file-upload|write|edit|delete|clone/i,
    escalatedTier: 'HIGH',
    title: 'Read/Leak Primitive + State-Changing Surface → Cross-Tenant Mutation',
    rationale: 'IDs/tokens vazados ou lidos fecham o ciclo A×B quando replayed em rotas de escrita/mutação.',
  },
  {
    id: 'csv-upload-xss-to-victim',
    matchA: /csv|formula|upload|self-xss|html|svg|dom/i,
    matchB: /export|admin|csrf|cors|redirect|clickjacking|auth|session/i,
    escalatedTier: 'HIGH',
    title: 'Injection/Export/Upload Primitive + Victim/CSRF/Redirect Trigger → Impact Promotion',
    rationale: 'Converte primitive P4/P5 local ou sem entrega em execução no contexto de admin/vítima (P2/P3).',
  },
  {
    id: 'token-parser-to-auth-bypass',
    matchA: /token|widget|parser|jwt|hmac|session/i,
    matchB: /auth|auth-bypass|api-misconfig|mfa|session|graphql/i,
    escalatedTier: 'CRITICAL',
    title: 'Alternate Token Parser + API/Auth Surface → Authentication Boundary Bypass',
    rationale: 'Rota que aceita parser alternativo antes da verificação primária permite forjar ou contornar chave/HMAC.',
  },
];

function makeValidatePrompt(vA, vB, escalatedTier, rationale) {
  return [
    `Valide o encadeamento entre duas descobertas deste alvo para elevar para ${escalatedTier}:`,
    `- Nó A (${vA.id}, ${vA.tier}): ${vA.title} [surface: ${vA.surface}]`,
    `- Nó B (${vB.id}, ${vB.tier}): ${vB.title} [surface: ${vB.surface}]`,
    `- Hipótese de cadeia: ${rationale}`,
    `Execute um teste discriminador com controle negativo, salve a evidência em artifacts/evidence/ e atualize o status dessa cadeia no state/hypothesis-graph.json.`,
  ].join('\n');
}

export function computeChainingEdges(vulns, explicitChains = []) {
  const edges = [];
  const seenPairs = new Set();
  const byId = new Map(vulns.map((v) => [v.id, v]));

  // 1. Explicit chains recorded in hypothesis-graph.json that connect 2+ known nodes
  for (const ch of explicitChains) {
    const inputs = Array.isArray(ch?.inputs) ? ch.inputs.filter((id) => byId.has(id)) : [];
    if (inputs.length >= 2) {
      const fromId = inputs[0];
      const toId = inputs[1];
      const vA = byId.get(fromId);
      const vB = byId.get(toId);
      const key = [fromId, toId].sort().join('::');
      seenPairs.add(key);
      const tier = normalizeTier(ch.escalatedTier || ch.target_impact, { summary: ch.target_impact });
      const title = ch.title || ch.target_impact || `${vA.id} + ${vB.id}`;
      const rationale = ch.proving_plan || ch.rationale || 'Cadeia explícita registrada no hypothesis-graph.json.';
      edges.push({
        id: ch.id || `CH-${fromId}-${toId}`,
        fromId,
        toId,
        escalatedTier: TIER_RANK[tier] > Math.max(TIER_RANK[vA.tier], TIER_RANK[vB.tier]) ? tier : 'HIGH',
        status: VALID_CHAIN_STATUSES.has(ch.status) ? ch.status : 'proposed',
        title,
        rationale,
        source: 'graph',
        validatePrompt: makeValidatePrompt(vA, vB, tier, rationale),
      });
    }
  }

  // 2. Pairwise escalation discovery across all active vulnerabilities
  for (let i = 0; i < vulns.length; i++) {
    for (let j = i + 1; j < vulns.length; j++) {
      const a = vulns[i];
      const b = vulns[j];
      const key = [a.id, b.id].sort().join('::');
      if (seenPairs.has(key)) continue;

      const textA = `${a.cls} ${a.title} ${a.surface} ${a.summary}`;
      const textB = `${b.cls} ${b.title} ${b.surface} ${b.summary}`;

      let matched = null;
      for (const rule of PAIRWISE_CHAIN_RULES) {
        if ((rule.matchA.test(textA) && rule.matchB.test(textB)) || (rule.matchA.test(textB) && rule.matchB.test(textA))) {
          matched = rule;
          break;
        }
      }

      if (!matched) {
        const bothLowOrInfo = TIER_RANK[a.tier] <= 1 && TIER_RANK[b.tier] <= 1;
        const distinctClasses = a.cls !== b.cls;
        if (bothLowOrInfo && distinctClasses) {
          matched = {
            id: 'complementary-fuel',
            escalatedTier: 'MEDIUM',
            title: `${a.cls} + ${b.cls} → Compound Escalation Candidate`,
            rationale: `Duas primitivas ${a.tier}/${b.tier} em classes distintas podem encadear impacto combinando entrada e trigger.`,
          };
        }
      }

      if (!matched) continue;
      seenPairs.add(key);

      // Preserve any persisted status if saved under generated ID
      const genId = `PAIR-${a.id}-${b.id}`;
      const saved = explicitChains.find((c) => c.id === genId || (Array.isArray(c.inputs) && c.inputs.includes(a.id) && c.inputs.includes(b.id)));
      const maxExisting = Math.max(TIER_RANK[a.tier], TIER_RANK[b.tier]);
      const targetTier = TIER_RANK[matched.escalatedTier] > maxExisting
        ? matched.escalatedTier
        : (TIERS[Math.min(4, maxExisting + 1)]);

      const status = VALID_CHAIN_STATUSES.has(saved?.status) ? saved.status : 'proposed';
      edges.push({
        id: saved?.id || genId,
        fromId: a.id,
        toId: b.id,
        escalatedTier: targetTier,
        status,
        title: matched.title,
        rationale: matched.rationale,
        source: saved ? 'graph' : 'auto-pair',
        validatePrompt: makeValidatePrompt(a, b, targetTier, matched.rationale),
      });
    }
  }

  return edges;
}

export function loadBoardState(
  workspacePath,
  {
    harnessRoot = DEFAULT_HARNESS_ROOT,
    sessionId = null,
    dshHome = DEFAULT_DSH_HOME,
    overrideDir = null,
  } = {}
) {
  const hasOverride = overrideDir && fs.existsSync(overrideDir);
  const resolvedDir = hasOverride
    ? path.resolve(String(overrideDir))
    : resolveCanonicalWorkspaceDir(workspacePath, { harnessRoot, sessionId, dshHome });
  const slug = resolvedDir ? path.basename(resolvedDir) : 'unknown';

  const dirsToScan = [];
  if (hasOverride) {
    dirsToScan.push(resolvedDir);
  } else {
    if (workspacePath && fs.existsSync(workspacePath)) dirsToScan.push(path.resolve(workspacePath));
    if (resolvedDir && fs.existsSync(resolvedDir) && !dirsToScan.includes(resolvedDir)) dirsToScan.push(resolvedDir);
  }

  const vulnMap = new Map();
  const explicitChains = [];

  const upsertVuln = (v) => {
    if (!v || !v.id) return;
    const prev = vulnMap.get(v.id);
    if (!prev) {
      vulnMap.set(v.id, v);
      return;
    }
    // Prefer higher-confidence source (graph/findings > markdown) and higher severity
    const nextTier = TIER_RANK[v.tier] > TIER_RANK[prev.tier] ? v.tier : prev.tier;
    vulnMap.set(v.id, {
      ...prev,
      ...v,
      tier: nextTier,
      summary: v.summary && v.summary.length > (prev.summary || '').length ? v.summary : prev.summary,
    });
  };

  for (const dir of dirsToScan) {
    // 1. state/hypothesis-graph.json
    const graph = readJsonSafe(path.join(dir, 'state', 'hypothesis-graph.json'), null);
    if (graph) {
      for (const h of (graph.hypotheses || [])) {
        if (!['confirmed', 'chain_fuel', 'testing', 'open'].includes(h.status)) continue;
        upsertVuln({
          id: h.id,
          title: `${h.surface} (${h.class})`,
          surface: h.surface,
          cls: String(h.class || 'business-logic').toLowerCase(),
          status: h.status,
          tier: normalizeTier(h.severity, { cls: h.class, status: h.status, summary: h.expected_discriminator || h.summary }),
          summary: h.summary || h.expected_discriminator || h.proving_request || '',
          evidenceFiles: h.evidence_files || [],
          source: 'hypothesis-graph.json',
        });
      }
      for (const p of (graph.primitives || [])) {
        upsertVuln({
          id: p.id,
          title: `${p.kind} @ ${p.surface}`,
          surface: p.surface,
          cls: String(p.kind || 'business-logic').toLowerCase(),
          status: 'chain_fuel',
          tier: normalizeTier(p.severity, { cls: p.kind, status: 'chain_fuel', summary: p.summary }),
          summary: p.summary || '',
          evidenceFiles: p.evidence_files || [],
          source: 'hypothesis-graph.json',
        });
      }
      for (const ch of (graph.chains || [])) {
        explicitChains.push(ch);
      }
    }

    // 2. state/findings.jsonl
    for (const f of readJsonlSafe(path.join(dir, 'state', 'findings.jsonl'))) {
      const rawStatus = String(f.verdict || f.status || '').toLowerCase().trim();
      if (!f.chain_fuel && SKIP_FINDING_STATUSES.has(rawStatus)) continue;
      const id = f.id || `F-${vulnMap.size + 1}`;
      const cls = String(f.class || inferClassFromText(`${f.title || ''} ${f.summary || ''}`)).toLowerCase();
      const status = f.chain_fuel ? 'chain_fuel' : (f.verdict || f.status || 'confirmed');
      upsertVuln({
        id,
        title: f.title || `${f.surface || id} (${cls})`,
        surface: f.surface || id,
        cls,
        status,
        tier: normalizeTier(f.severity, { cls, status, summary: f.summary || f.title }),
        summary: f.summary || f.title || '',
        evidenceFiles: f.evidence_files || [],
        source: 'findings.jsonl',
      });
    }

    // 3. state/hypotheses.md
    for (const mItem of parseMarkdownHypotheses(readTextSafe(path.join(dir, 'state', 'hypotheses.md')))) {
      upsertVuln(mItem);
    }

    // 4. submission-desk/*/case.json (+ revisions/<revisionId>/revision.json)
    const deskDir = path.join(dir, 'submission-desk');
    if (fs.existsSync(deskDir)) {
      for (const entry of fs.readdirSync(deskDir, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        const casePath = path.join(deskDir, entry.name);
        const c = readJsonSafe(path.join(casePath, 'case.json'), null);
        if (!c) continue;
        const revId = c.revisionId || '0001';
        const rev = readJsonSafe(path.join(casePath, 'revisions', revId, 'revision.json'), null);
        const nr = readJsonSafe(path.join(casePath, 'revisions', revId, 'neon-readiness.json'), null);
        const fields = rev?.input?.fields || {};
        const fv = (k) => (typeof fields?.[k]?.value === 'string' ? fields[k].value : (typeof fields?.[k] === 'string' ? fields[k] : ''));

        const title = fv('title') || c.title || c.rootCauseId || entry.name;
        const asset = fv('asset') || c.asset || entry.name;
        const weakness = fv('weakness') || c.weakness || c.rootCauseId || '';
        const rawSev = fv('severity') || nr?.floor || nr?.severity || c.severity || c.defensibleFloor || '';
        const impact = fv('impact') || fv('description') || c.impact || c.description || '';
        const cls = inferClassFromText(`${weakness} ${title} ${asset}`);
        const status = nr?.verdict === 'READY'
          ? 'confirmed'
          : (c.readiness?.state || c.state || 'imported');

        upsertVuln({
          id: c.findingId || entry.name,
          title,
          surface: asset,
          cls,
          status,
          tier: normalizeTier(rawSev, { cls, status, summary: `${title} ${impact}` }),
          summary: impact.replace(/\s+/g, ' ').trim().slice(0, 180),
          evidenceFiles: [],
          source: 'submission-desk',
        });
      }
    }

    // 5. Fallback / supplemental scan of HANDOFF.md / HUNT-REPORT.md when graph is empty
    if (!graph) {
      for (const rItem of parseReportFallback(dir)) {
        const dup = [...vulnMap.values()].some((v) => v.cls === rItem.cls || v.id === rItem.id);
        if (!dup) upsertVuln(rItem);
      }
    }
  }

  const vulns = [...vulnMap.values()];
  const counts = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0, INFO: 0 };
  for (const v of vulns) {
    counts[v.tier] = (counts[v.tier] || 0) + 1;
  }

  const chains = computeChainingEdges(vulns, explicitChains);
  const deepHunt = loadDeepHuntSnapshot({ harnessRoot });

  return {
    workspacePath: workspacePath ? path.resolve(String(workspacePath)) : null,
    resolvedDir,
    slug,
    counts,
    totalVulns: vulns.length,
    vulns,
    chains,
    deepHunt,
    availableEngagements: listAvailableEngagements({ harnessRoot }),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Strictly read-only loader for deep-hunt's atomic mirror (board-snapshot.json).
 * Never opens state.sqlite or mutates any deep-hunt file.
 */
export function loadDeepHuntSnapshot({
  harnessRoot = DEFAULT_HARNESS_ROOT,
} = {}) {
  const snapPath = path.join(harnessRoot, 'bugbounty-ops', 'deep-hunt', 'data', 'board-snapshot.json');
  const raw = readJsonSafe(snapPath, null);
  if (!raw || typeof raw !== 'object') return null;

  const assets = Array.isArray(raw.assets) ? raw.assets : [];
  const cases = Array.isArray(raw.cases) ? raw.cases : [];
  const counts = {
    ADVANCE: 0,
    HOLD: 0,
    ARCHIVE: 0,
    MODEL_DECLINED: 0,
    REVIEWING: 0,
    SEALED: 0,
    INBOX: 0,
  };
  for (const c of cases) {
    const st = String(c?.status || 'INBOX').toUpperCase();
    if (st in counts) counts[st]++;
  }
  return {
    readOnlyMirror: true,
    generatedAt: raw.generatedAt || null,
    assets,
    cases,
    counts,
  };
}

export function updateChainStatus(
  workspacePath,
  { chainId, status, fromId = null, toId = null, title = null, escalatedTier = 'HIGH', rationale = null, overrideDir = null },
  { harnessRoot = DEFAULT_HARNESS_ROOT, sessionId = null, dshHome = DEFAULT_DSH_HOME } = {}
) {
  if (!VALID_CHAIN_STATUSES.has(status)) {
    throw new Error(`Status inválido "${status}"`);
  }
  const targetDir = overrideDir && fs.existsSync(overrideDir)
    ? path.resolve(String(overrideDir))
    : resolveCanonicalWorkspaceDir(workspacePath, { harnessRoot, sessionId, dshHome });
  if (!targetDir || !fs.existsSync(targetDir)) {
    throw new Error('Workspace não encontrado no disco');
  }

  const graphFile = path.join(targetDir, 'state', 'hypothesis-graph.json');
  const existing = readJsonSafe(graphFile, {
    version: 1,
    slug: path.basename(targetDir),
    updatedAt: new Date().toISOString(),
    wave: 1,
    surfaces: [],
    hypotheses: [],
    primitives: [],
    chains: [],
    rotations: [],
  });
  existing.chains = Array.isArray(existing.chains) ? existing.chains : [];

  let entry = existing.chains.find((c) => c.id === chainId);
  if (!entry && fromId && toId) {
    entry = existing.chains.find((c) => Array.isArray(c.inputs) && c.inputs.includes(fromId) && c.inputs.includes(toId));
  }
  if (entry) {
    entry.status = status;
    entry.updatedAt = new Date().toISOString();
  } else {
    entry = {
      id: chainId || `PAIR-${fromId}-${toId}`,
      inputs: [fromId, toId].filter(Boolean),
      target_impact: title || `${fromId} + ${toId}`,
      escalatedTier,
      proving_plan: rationale || '',
      status,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    existing.chains.push(entry);
  }

  existing.updatedAt = new Date().toISOString();
  fs.mkdirSync(path.dirname(graphFile), { recursive: true });
  fs.writeFileSync(graphFile, JSON.stringify(existing, null, 2) + '\n', 'utf8');

  return loadBoardState(workspacePath, { harnessRoot, sessionId, dshHome, overrideDir });
}
