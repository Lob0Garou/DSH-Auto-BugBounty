import fs from 'node:fs';
import path from 'node:path';
import { issue, readJson } from './case.mjs';
import { hasRawWireHttp, citedStepReceiptIssues, rawReceiptIntegrityIssues, validatePocHashChainCheck, resolveEvidence } from './validate.mjs';
import { dupScore, assetFreshness } from '../../esteira/lib/dedup.mjs';

const DEFAULT_LESSONS_PATH = path.resolve(import.meta.dirname, '..', '..', 'motor', 'memory', 'lessons.jsonl');

const STOPWORDS = new Set([
  'a', 'an', 'and', 'at', 'by', 'for', 'in', 'is', 'it', 'of', 'on', 'or', 'the', 'to', 'via', 'with', 'through',
  'de', 'da', 'do', 'das', 'dos', 'em', 'na', 'no', 'nas', 'nos', 'para', 'por', 'com', 'sem', 'um', 'uma', 'os', 'as', 'que',
]);

function tokenize(text) {
  const out = new Set();
  for (const raw of String(text || '').toLowerCase().match(/[a-z0-9]+/g) || []) {
    if (raw.length < 2 || STOPWORDS.has(raw)) continue;
    out.add(raw);
  }
  return out;
}

function jaccard(a, b) {
  if (!a.size && !b.size) return 0;
  let inter = 0;
  for (const tok of a) if (b.has(tok)) inter++;
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

export function findPriorMatches(queryText, targetHost, lessons, threshold = 0.6, k = 3) {
  const qTokens = tokenize(queryText);
  const hits = [];
  for (const row of lessons || []) {
    if (!row || typeof row !== 'object') continue;
    const priorTitle = row.title || [row.barrier, row.door, row.reason, ...(row.chain || []), ...(row.profile_features || [])].filter(Boolean).join(' ');
    const coreText = row.title || [row.barrier, row.reason, ...(row.chain || []), ...(row.profile_features || [])].filter(Boolean).join(' ');
    let sim = Math.max(jaccard(qTokens, tokenize(priorTitle)), jaccard(qTokens, tokenize(coreText)));
    if (targetHost && row.target && String(row.target).toLowerCase() === String(targetHost).toLowerCase()) {
      sim = 1 - (1 - sim) * 0.5;
    }
    if (sim >= threshold) {
      hits.push({
        campaign: row.campaign || null,
        target: row.target || null,
        outcome: row.outcome || null,
        reason: row.reason || null,
        similarity: Math.round(sim * 1000) / 1000,
      });
    }
  }
  hits.sort((a, b) => b.similarity - a.similarity);
  return hits.slice(0, k);
}

function readLessons(lessonsPath) {
  if (!lessonsPath || !fs.existsSync(lessonsPath)) return [];
  const rows = [];
  for (const line of fs.readFileSync(lessonsPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try { rows.push(JSON.parse(trimmed)); } catch { /* ignore malformed lines in advisory scan */ }
  }
  return rows;
}

function isSummaryOnlyJson(text) {
  try {
    const parsed = JSON.parse(text.replace(/^\uFEFF/, ''));
    return parsed && typeof parsed === 'object' && !hasRawWireHttp(text) && !Array.isArray(parsed.records);
  } catch {
    return false;
  }
}

function hasScannerSlop(text) {
  const slopRe = /\b(?:could lead to|potentially allows|may allow an attacker to|automated scanner detected|in theory|hypothetically)\b/i;
  const qualifierRe = /\b(?:not claimed|não reivindicad|limitation|limitaç|did not demonstrate|não demonstrad|non-claim|what this is not|o que isto não é)\b/i;
  for (const line of String(text || '').split(/\r?\n/)) {
    if (slopRe.test(line) && !qualifierRe.test(line)) return line.trim().slice(0, 140);
  }
  return null;
}

/** Detect impact claims that extrapolate beyond what attached raw receipts actually measure. */
export function findImpactExtrapolations({ title = '', description = '', impact = '', observations = [], claims = [], evSources = [] }) {
  const qualifierRe = /\b(?:not claimed|not verified|not measured|não reivindicad|não verificad|limitation|limitaç|did not demonstrate|não demonstrad|non-claim|what this is not|o que isto não é)\b/i;
  const lines = [title, impact, description]
    .flatMap(t => String(t || '').split(/\r?\n/))
    .map(l => l.trim())
    .filter(l => l && !qualifierRe.test(l));

  const hasObs = re => (observations || []).some(o => re.test(String(o?.kind || '')) && o?.outcome === 'success');
  const actors = new Set([
    ...(claims || []).flatMap(c => c.actors || []),
    ...(observations || []).map(o => o.actor).filter(Boolean),
  ]);

  const hasDeliveryProof = hasObs(/^delivery$/i)
    || (evSources || []).some(s => /\.(?:eml|mbox)$/i.test(String(s?.path || '')) || /deliver|inbox|email-received/i.test(String(s?.id || '')));

  const rawBodies = (evSources || []).map(s => {
    try { return fs.readFileSync(s.path, 'utf8'); } catch { return ''; }
  }).join('\n');
  const hasHistoryReceipt = /"(?:events|lists|segments|event_history|memberships)"\s*:\s*\[/i.test(rawBodies);
  const hasCollisionError = /unable to update this email address|already exists|use a different email/i.test(rawBodies);
  const hasRceEvidence = hasObs(/^(?:rce|command[-_]?execution|os[-_]?command)$/i) || /\buid=\d+\([^)]+\)\s+gid=\d+/i.test(rawBodies);
  const hasAtoEvidence = hasObs(/^(?:ato|account[-_]?takeover|victim[-_]?session)$/i);
  const hasXssExecEvidence = hasObs(/^(?:xss[-_]?execution|dom[-_]?execution|script[-_]?execution)$/i);
  const hasPaymentEvidence = hasObs(/^(?:payment|charge|booking|checkout[-_]?complete)$/i);
  const hasBillingEvidence = hasObs(/^(?:billing|verified[-_]?billing|quota[-_]?exhaustion)$/i);
  const hasPayoutEvidence = hasObs(/^(?:payout|conversion|commission|tracker[-_]?error)$/i);
  const hasApprovalEvidence = hasObs(/^(?:approval|moderation[-_]?bypass|impersonation)$/i);
  const hasPrivilegedSessionEvidence = hasObs(/^(?:ato|privileged[-_]?session|admin[-_]?session|admin[-_]?action)$/i);

  const findings = [];
  const rules = [
    {
      code: 'unverified-future-delivery',
      re: /\b(?:every future send|all future mail|future messages|keep flowing|order updates,\s*receipts|automated flow messages|redirecionamento de mensagens futuras|entrega futura)\b/i,
      proved: hasDeliveryProof,
      reason: 'Claims redirection/delivery of future messages or flows without a raw message-delivery receipt',
    },
    {
      code: 'unverified-history-transfer',
      re: /\b(?:event history|list membership|segmentation|profile's entire history|entire history|todo o hist[oó]rico)\b/i,
      proved: hasHistoryReceipt,
      reason: 'Claims transfer of event history, list membership, or segmentation without a raw receipt showing those records',
    },
    {
      code: 'unverified-irreversibility',
      re: /\b(?:with no way back|no in-product way to move it back|permanent transfer|irreversible|aus[eê]ncia de recupera[cç][aã]o|sem recupera[cç][aã]o|one-way)\b/i,
      proved: false,
      reason: hasCollisionError
        ? 'Claims permanent/irreversible transfer ("no way back"), but reverse-attempt receipt shows a form/email collision error rather than global lack of recovery'
        : 'Claims permanent/irreversible transfer ("no way back") beyond a single tested form route without proving absence of other recovery paths',
    },
    {
      code: 'unverified-ato',
      re: /\b(?:full account takeover|account takeover|take over (?:any|victim) account|comprometimento total de conta)\b/i,
      proved: hasAtoEvidence,
      reason: 'Claims Account Takeover (ATO) without a recorded successful ATO/victim-session observation',
    },
    {
      code: 'unverified-rce',
      re: /\b(?:remote code execution|arbitrary command execution|os command execution|\bRCE\b)\b/i,
      proved: hasRceEvidence,
      reason: 'Claims RCE/command execution without a command-execution observation or raw execution output (e.g. uid/gid)',
    },
    {
      code: 'unverified-xss-execution',
      re: /\b(?:execute arbitrary javascript|arbitrary js execution|steal (?:victim )?session cookies|execu[cç][aã]o arbitr[aá]ria de javascript)\b/i,
      proved: hasXssExecEvidence,
      reason: 'Claims JavaScript execution/cookie theft without a recorded DOM/XSS execution observation (reflection != execution)',
    },
    {
      code: 'unverified-mass-exposure',
      re: /\b(?:all users'? data|every user in the platform|entire (?:user )?database|todos os usu[aá]rios|toda a base de dados)\b/i,
      proved: actors.size >= 2 && hasObs(/^(?:mass[-_]?access|cross[-_]?tenant|enumeration)$/i),
      reason: 'Claims mass/all-user exposure beyond the tested accounts without multi-actor or mass-access observation',
    },
    {
      code: 'unverified-financial-charge',
      re: /\b(?:direct financial loss|free purchase|bypass payment|negative (?:charge|billing)|perda financeira direta|compra gratuita)\b/i,
      proved: hasPaymentEvidence,
      reason: 'Claims financial loss or payment bypass without a recorded payment/charge/booking persistence observation',
    },
    {
      code: 'unverified-list-price-billing',
      re: /\b(?:unlimited billing|verified billing impact|guaranteed financial damage|thousands of dollars in (?:charges|billing)|faturamento ilimitado)\b/i,
      proved: hasBillingEvidence,
      reason: 'Claims verified billing/financial damage from API key usage without verifying real billing, credits, or budget limits (label list-price estimates explicitly)',
    },
    {
      code: 'unverified-downstream-payout',
      re: /\b(?:duplicate payout|inflated commission|conversion fraud|tracker corruption|pagamento duplicado|fraude de comiss[aã]o)\b/i,
      proved: hasPayoutEvidence,
      reason: 'Claims downstream payout, conversion, or tracker corruption without measuring an actual downstream conversion/payout error',
    },
    {
      code: 'unverified-moderation-bypass',
      re: /\b(?:employer impersonation|displace existing employer|automatic approval|bypass(?:es)? moderation|impersonation de empregador)\b/i,
      proved: hasApprovalEvidence,
      reason: 'Claims approval, impersonation, or displacement of an existing record without proving bypass of moderation/approval controls',
    },
    {
      code: 'unverified-privileged-bridge',
      re: /\b(?:compromise privileged (?:application )?session|hijack admin session|bridge to privileged session|comprometimento de sess[aã]o privilegiada)\b/i,
      proved: hasPrivilegedSessionEvidence,
      reason: 'Claims a bridge to a privileged application session without a recorded privileged-session or admin-action observation',
    },
  ];

  for (const rule of rules) {
    if (rule.proved) continue;
    const hit = lines.find(l => rule.re.test(l));
    if (hit) findings.push({ code: rule.code, reason: rule.reason, excerpt: hit.slice(0, 140) });
  }
  return findings;
}

function computeDupRisk(scopeSnapshot) {
  if (!scopeSnapshot || typeof scopeSnapshot !== 'object') return null;
  const stats = scopeSnapshot.stats || {};
  const reports90d = Number.isFinite(stats.last90) ? stats.last90
    : Number.isFinite(stats.reports_received_last_90_days) ? stats.reports_received_last_90_days : null;
  const resolved = Number.isFinite(stats.resolved) ? stats.resolved
    : Number.isFinite(stats.resolved_report_count) ? stats.resolved_report_count
      : Number.isFinite(stats.rewardedVulnerabilities) ? stats.rewardedVulnerabilities : null;
  const assets = Array.isArray(scopeSnapshot.assets) ? scopeSnapshot.assets : [];
  const eligibleAssets = assets.filter(a => a?.eligible !== false).length || assets.length || 1;
  const fresh = assetFreshness(assets);
  return {
    ...dupScore({ reports90d, resolved, eligibleAssets, newestAssetAgeDays: fresh.newestAssetAgeDays, newAssets30d: fresh.newAssets30d }),
    freshness: fresh,
  };
}

/**
 * Run anti-N/A, anti-Informative, and anti-Duplicate readiness heuristics against a revision.
 * Read-only local analysis; never mutates case state or sends network requests.
 */
export function runTriageCheck({ caseRecord, revision, sourceInventory, lessonsPath = DEFAULT_LESSONS_PATH }) {
  const input = revision?.input || {};
  const inv = sourceInventory || { sources: [] };
  const fields = input.fields || {};
  const desc = String(fields.description?.value || '');
  const impact = String(fields.impact?.value || '');
  const title = String(fields.title?.value || '');
  const asset = String(fields.asset?.value || '');
  const weakness = String(fields.weakness?.value || '');
  const rootCause = String(input.rootCause || '');
  const gate = input.triageGate || {};
  const issues = [];
  const add = (id, category, ok, message) => issues.push(issue(id, category, message, ok ? 'pass' : 'fail'));
  issues.push(...rawReceiptIntegrityIssues({input,sources:inv.sources,manifestFiles:revision?.packageManifest?.files}));

  // --- 1. Anti-N/A ---
  const codeBlocks = [...desc.matchAll(/```[^\n]*\n([\s\S]*?)```/g)].map(m => m[1]);
  const hasExecutableBlock = codeBlocks.some(block =>
    /^(?:GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS|TRACE|CONNECT)\s+\S+\s+HTTP\/[\d.]+/m.test(block)
    || /\b(?:curl|http|https|wget|python3?|node|bash|sh)\b/i.test(block)
    || /^#!/m.test(block.trim()),
  );
  const hasExpected = /\b(?:expected|esperado)\b/i.test(desc);
  const hasObserved = /\b(?:actual|observed|observado|obtido)\b/i.test(desc);
  const hasContrast = hasExpected && hasObserved;
  const imageOnly = /!\[[^\]]*\]\([^)]+\)/.test(desc) && !codeBlocks.length;
  add('triage:inline-repro', 'anti-na', hasExecutableBlock && hasContrast && !imageOnly,
    hasExecutableBlock && hasContrast && !imageOnly
      ? 'Description has inline copy-pasteable HTTP/command PoC block and explicit expected-vs-observed contrast'
      : 'Description must include an inline fenced HTTP request or executable command/script PoC and both expected and observed outcomes');

  const attachedIds = new Set((input.attachments || []).map(a => a.source));
  const evSources = inv.sources.filter(s => s.kind === 'evidence' && (!attachedIds.size || attachedIds.has(s.id)));
  const verifiedHashChainSources = new Set(
    (input.checks || [])
      .filter(c => c.kind === 'poc-hash-chain' && c.source)
      .filter(c => { try { return validatePocHashChainCheck(c, inv.sources).status === 'pass'; } catch { return false; } })
      .map(c => c.source),
  );
  let rawCount = 0;
  let summaryCount = 0;
  for (const s of evSources) {
    try {
      const txt = fs.readFileSync(s.path, 'utf8');
      if (hasRawWireHttp(txt) || verifiedHashChainSources.has(s.id)) {
        rawCount++;
      } else if (isSummaryOnlyJson(txt)) {
        summaryCount++;
      }
    } catch { /* unreadable source already tracked elsewhere */ }
  }
  const rawOk = rawCount > 0;
  const onlySummary = evSources.length > 0 && rawCount === 0 && summaryCount === evSources.length;
  add('triage:raw-wire-receipt', 'anti-na', rawOk,
    rawOk ? `Verified raw HTTP wire or hash-chained PoC evidence (${rawCount} source(s))`
      : onlySummary ? 'Evidence contains only summary JSON metadata without raw HTTP wire requests/responses or verified poc-hash-chain'
        : 'Missing raw HTTP wire request/response or verified poc-hash-chain capture output in evidence');

  const missingSteps = citedStepReceiptIssues({
    fields: input.fields,
    claims: input.claims,
    attachments: input.attachments,
    manifestFiles: revision?.packageManifest?.files,
    sources: inv.sources,
  });
  add('triage:cited-steps-raw', 'anti-na', missingSteps.length === 0,
    missingSteps.length === 0
      ? 'Every cited receipt step has a raw HTTP request/response pair in the bundle'
      : `Missing raw HTTP request/response receipts for cited step(s): ${missingSteps.map(x => x.id.split(':').pop()).join(', ')}`);

  const classHay = `${weakness} ${title} ${rootCause}`;
  const actors = new Set([
    ...(input.claims || []).flatMap(c => c.actors || []),
    ...(input.observations || []).map(o => o.actor).filter(Boolean),
  ]);
  const hasObsKind = re => (input.observations || []).some(o => re.test(String(o?.kind || '')) && o?.outcome === 'success');
  const hasCheckKind = kind => (input.checks || []).some(c => c.kind === kind);

  const isBacClass = /\b(?:IDOR|BOLA|BAC|Broken Access Control|Authorization Bypass|Privilege Escalation|CWE-639|CWE-862|CWE-863|CWE-284)\b|cross[- ]?(?:tenant|account)|horizontal|vertical/i.test(classHay);
  if (isBacClass) {
    const bacOk = actors.size >= 2;
    add('triage:bola-two-account', 'anti-na', bacOk,
      bacOk ? `Authorization finding proves cross-principal boundary with ${actors.size} distinct actors`
        : 'IDOR/BOLA/BAC/AuthZ finding strictly requires at least 2 distinct actors (e.g. Account A vs Account B or anonymous vs authenticated)');
  } else {
    add('triage:bola-two-account', 'anti-na', true, 'Not an IDOR/BOLA/BAC cross-account claim');
  }

  const isStateMutationClass = /\b(?:Stored XSS|Persistent XSS|Settings Change|Mass Assignment|CSRF|Arbitrary Write|Unauthenticated Write|Data Modification|CWE-79|CWE-352|CWE-915)\b/i.test(classHay)
    && !/\b(?:Reflected XSS|DOM[- ]?based XSS|DOM XSS)\b/i.test(classHay);
  const isAuthTokenClass = /\b(?:Token Leak|Session Hijack|JWT|OAuth|Authentication Bypass|CWE-287|CWE-384|CWE-613)\b/i.test(classHay);
  const isSsrfOobClass = /\b(?:SSRF|CWE-918|Out[- ]of[- ]Band|Blind SQLi|Blind Command|Blind XXE)\b/i.test(classHay);

  const recipeGaps = [];
  if (isStateMutationClass) {
    const ok = hasCheckKind('state-mutation') || hasObsKind(/^(?:persistence|state[-_]?mutation|xss[-_]?execution)$/i) || verifiedHashChainSources.size > 0;
    if (!ok) recipeGaps.push('Write/Stored-XSS/Settings-Change requires Before->Mutate->Verify-After proof (state-mutation check or persistence observation), not just POST HTTP 200');
  }
  if (isAuthTokenClass) {
    const ok = actors.size >= 2 || hasCheckKind('differential') || hasObsKind(/^(?:access|protected[-_]?read|protected[-_]?write|session[-_]?use|ato)$/i);
    if (!ok) recipeGaps.push('Auth/Token/Session finding requires proof of protected-resource use (2 actors, differential check, or protected-access observation), not just token issuance');
  }
  if (isSsrfOobClass) {
    const ok = hasObsKind(/^(?:oob|callback|dns|http[-_]?callback)$/i)
      || (input.checks || []).some(c => c.kind === 'differential' && Array.isArray(c.stripPayloads) && c.stripPayloads.length > 0)
      || hasCheckKind('time-delta');
    if (!ok) recipeGaps.push('SSRF/Blind/OOB finding requires OOB callback observation, payload-stripped differential check, or timing ladder (time-delta)');
  }
  add('triage:proof-recipe', 'anti-na', recipeGaps.length === 0,
    recipeGaps.length === 0
      ? 'Class-specific minimum proof recipe satisfied'
      : `Missing required class proof recipe: ${recipeGaps.join('; ')}`);

  // --- 2. Anti-Informative ---
  const slopHit = hasScannerSlop(impact) || hasScannerSlop(desc);
  add('triage:scanner-slop', 'anti-informative', !slopHit,
    slopHit ? `Unqualified speculative/scanner phrasing detected: "${slopHit}"` : 'Impact and description avoid unqualified speculative/scanner phrasing');

  const extrapolations = findImpactExtrapolations({
    title,
    description: desc,
    impact,
    observations: input.observations,
    claims: input.claims,
    evSources,
  });
  add('triage:impact-extrapolation', 'anti-informative', extrapolations.length === 0,
    extrapolations.length === 0
      ? 'Impact claims remain bounded to directly measured receipt effects'
      : `Unverified impact extrapolation(s): ${extrapolations.map(e => `${e.code} (${e.reason})`).join('; ')}`);

  const policyTexts = inv.sources.filter(s => s.kind === 'policy' || s.kind === 'scope').map(s => {
    try { return fs.readFileSync(s.path, 'utf8'); } catch { return ''; }
  });
  const combinedPolicy = policyTexts.join('\n');
  const reframingRe = /\b(?:why this is not (?:the excluded|considered|out[- ]of[- ]scope)|not (?:the )?excluded|por que (?:isto )?não é excluíd[ao]|não se enquadra na exclusão)\b/i;
  const hasReframing = reframingRe.test(desc) || reframingRe.test(impact);
  const umbrellaMatch = combinedPolicy.match(/anything related to\s+([^\r\n.;*]+)/i);
  const umbrellaTokens = umbrellaMatch
    ? umbrellaMatch[1].trim().toLowerCase().split(/[\s,/]+/).filter(w => w.length > 3).slice(0, 3)
    : [];
  const hay = `${title} ${desc}`.toLowerCase();
  const umbrellaHit = umbrellaTokens.length
    ? umbrellaTokens.some(w => hay.includes(w)) && hasReframing
    : hasReframing;
  const umbrellaOk = !umbrellaHit || (typeof gate.umbrellaOverride === 'string' && gate.umbrellaOverride.trim().length > 0);
  add('triage:umbrella-reframing', 'anti-informative', umbrellaOk,
    umbrellaOk ? 'No unapproved reframing around umbrella policy exclusions detected'
      : 'Report argues around an umbrella policy exclusion without triageGate.umbrellaOverride justification');

  let scopeSnapshot = null;
  const scopeSource = inv.sources.find(s => s.kind === 'scope' && s.path.endsWith('.json'));
  if (scopeSource) {
    try { scopeSnapshot = readJson(scopeSource.path); } catch { /* handled elsewhere */ }
  }
  const rulesRaw = typeof scopeSnapshot?.rulesRaw === 'string' ? scopeSnapshot.rulesRaw : '';
  const policyTruncated = scopeSnapshot?.truncated === true
    || combinedPolicy.includes('[TRUNCATED]')
    || (rulesRaw.length > 0 && (rulesRaw.length === 4000 || rulesRaw.endsWith('...') || (rulesRaw.length <= 4000 && !/(out[- ]of[- ]scope|exclu|non[- ]qualifying|no impact)/i.test(rulesRaw))));
  add('triage:policy-completeness', 'anti-informative', !policyTruncated,
    policyTruncated ? 'Captured program policy/rulesRaw appears truncated or lacks full exclusions section' : 'Policy snapshot has no truncation markers');

  const highRiskClass = isBacClass || isStateMutationClass || isAuthTokenClass || isSsrfOobClass;
  const resolveRefOk = ref => { try { return resolveEvidence(ref, inv.sources); } catch { return false; } };
  const hasBasicCounter = typeof gate.strongestCounterargument === 'string' && gate.strongestCounterargument.trim().length >= 10
    && typeof gate.counterargumentResolution === 'string' && gate.counterargumentResolution.trim().length >= 10;
  let counterOk = hasBasicCounter;
  let counterMsg = hasBasicCounter
    ? 'Strongest triager counterargument and resolution recorded'
    : 'Missing triageGate.strongestCounterargument and triageGate.counterargumentResolution (min 10 chars each)';
  if (hasBasicCounter && Array.isArray(gate.objections) && gate.objections.length > 0) {
    const badObj = gate.objections.find(o => !o?.objection?.trim() || !o?.resolution?.trim() || !Array.isArray(o.evidence) || !o.evidence.length || !o.evidence.every(resolveRefOk));
    if (badObj) {
      counterOk = false;
      counterMsg = 'Every entry in triageGate.objections must have objection, resolution, and resolvable primary evidence references';
    }
  } else if (hasBasicCounter && Array.isArray(gate.counterargumentEvidence) && gate.counterargumentEvidence.length > 0) {
    if (!gate.counterargumentEvidence.every(resolveRefOk)) {
      counterOk = false;
      counterMsg = 'triageGate.counterargumentEvidence contains unresolvable evidence reference(s)';
    }
  } else if (hasBasicCounter && highRiskClass) {
    counterOk = false;
    counterMsg = 'High-risk vulnerability class requires evidence-backed triager counterargument (triageGate.counterargumentEvidence or triageGate.objections with valid source refs)';
  }
  add('triage:counterargument', 'anti-informative', counterOk, counterMsg);

  // --- 2b. Audit-hardening gates (constraints-first severity, confidentiality proof, fixture safety) ---
  const claimedSev = String(fields.severity?.value || fields.priority?.value || input.severity || '').trim();
  const isP1Claim = /^(?:P1|Critical)$/i.test(claimedSev);
  const envName = String(input.environment || gate.environment || '').trim().toLowerCase();
  const isNonProdEnv = /^(?:staging|testnet|sandbox|automation|unreleased|unreleased-feature|dev|qa)$/.test(envName);
  const hasVictimPrerequisite = gate.victimInteraction === true || gate.priorSessionRequired === true;
  const sevOverride = typeof gate.severityConstraintOverride === 'string' && gate.severityConstraintOverride.trim().length >= 10;
  const constraintsOk = !isP1Claim || (!isNonProdEnv && !hasVictimPrerequisite) || sevOverride;
  add('triage:constraints-before-severity', 'anti-informative', constraintsOk,
    constraintsOk
      ? 'Declared severity is consistent with environment and prerequisite constraints'
      : `P1/Critical claim conflicts with constraints (${[isNonProdEnv ? `environment=${envName}` : null, hasVictimPrerequisite ? 'victimInteraction/priorSessionRequired' : null].filter(Boolean).join(', ')}); lower severity or record triageGate.severityConstraintOverride`);

  const isInfoDiscClass = /\b(?:Information Disclosure|Info Disclosure|Data Exposure|Metadata Disclosure|Restricted Read|CWE-200)\b/i.test(classHay);
  const hasConfEvidence = (Array.isArray(gate.confidentialityEvidence) && gate.confidentialityEvidence.length > 0 && gate.confidentialityEvidence.every(resolveRefOk))
    || hasObsKind(/^(?:confidentiality[-_]?proof|restricted[-_]?read)$/i);
  const siblingOnlyArg = gate.siblingRouteDenialOnly === true;
  const confOk = !isInfoDiscClass || !siblingOnlyArg || hasConfEvidence;
  add('triage:confidentiality-proof', 'anti-informative', confOk,
    confOk
      ? 'Confidentiality / restricted-read claim does not rely solely on a sibling-route denial'
      : 'Info Disclosure claim relies on sibling-route denial (403) without proving shared access policy or that returned fields are restricted (add triageGate.confidentialityEvidence)');

  const isOverwriteClass = /\b(?:object overwrite|file overwrite|arbitrary overwrite|arbitrary write|bucket overwrite)\b/i.test(classHay);
  const unsafeFixture = gate.nonOwnedTargetTouched === true || (isOverwriteClass && gate.controlledFixtures !== undefined && Number(gate.controlledFixtures) < 2);
  add('triage:overwrite-fixture-safety', 'anti-na', !unsafeFixture,
    !unsafeFixture
      ? 'State-changing/overwrite test satisfies controlled-fixture safety constraints'
      : 'Overwrite/write test touched non-owned resource or used fewer than 2 researcher-controlled fixtures (require 2 authorized fixtures + original state backup)');

  // --- 3. Anti-Duplicate ---
  const dupRisk = computeDupRisk(scopeSnapshot);
  const lessons = readLessons(lessonsPath);
  const queryTarget = asset || caseRecord?.programUrl || '';
  const priorMatches = findPriorMatches(`${title} ${rootCause}`, queryTarget, lessons, 0.6, 3);
  const highDup = dupRisk?.band === 'alto' || priorMatches.length > 0;
  // Cobertura cega (2026-12-02): em regime restritivo, duplicata so pode ser afirmada
  // com cobertura medida. `band` nunca vira 'alto' quando `coverage` e' 0 — foi assim
  // que o F-49 saiu com {band:"indeterminado", coverage:0} e verdict:"submit". Known
  // issues nao capturado (`captured !== true`, incluindo 401) ou coverage < 0.5 bloqueia.
  const restrictive = scopeSnapshot?.programRegime?.restrictive !== false;
  // Sinal por ativo (2026-12-02, medido): a metrica `coverage` depende de
  // reports90d/resolved/newestAssetAgeDays, que o Bugcrowd nao publica na pagina do
  // programa — exigir coverage >= 0.5 torna o gate impossivel de passar (deadlock).
  // O sinal real e' a contagem de known issues do PROPRIO ativo, que existe.
  const hostOf = (s) => {
    const m = String(s || '').match(/([a-z0-9][a-z0-9-]*(?:\.[a-z0-9-]+)+)/i);
    return m ? m[1].toLowerCase() : '';
  };
  const assetHost = hostOf(asset || caseRecord?.programUrl);
  const kiItems = Array.isArray(scopeSnapshot?.knownIssues?.items) ? scopeSnapshot.knownIssues.items : [];
  const assetKnown = assetHost
    ? kiItems.reduce((n, it) => (hostOf(it?.asset) === assetHost
      || String(it?.asset || '').toLowerCase().includes(assetHost)
      ? n + (Number(it?.known_issues) || 0) : n), 0)
    : 0;
  const kiCaptured = scopeSnapshot?.knownIssues?.captured === true;
  const blindAccepted = gate.duplicateRiskAccepted === true
    && typeof gate.blindCoverageReason === 'string' && gate.blindCoverageReason.trim().length > 0;
  const dupBlind = !kiCaptured;
  const dupAccepted = gate.duplicateRiskAccepted === true
    && (typeof gate.differential === 'string' && gate.differential.trim().length > 0 || blindAccepted);
  const knownDup = assetKnown > 0 && !dupAccepted;
  const blindDup = restrictive && dupBlind && !blindAccepted;
  add('triage:dup-high-saturation', 'anti-duplicate', (!highDup && !blindDup && !knownDup) || dupAccepted,
    !highDup && !blindDup && !knownDup ? 'No high-saturation duplicate threshold, prior-lesson match, asset known issue or blind coverage triggered'
      : blindDup ? 'Duplicate coverage is blind (known issues not captured for this program), restrictive regime: requires triageGate.blindCoverageReason + duplicateRiskAccepted'
        : knownDup ? `Asset ${assetHost || '(sem host)'} carries ${assetKnown} known issue(s) on this program: record triageGate.duplicateBasis (same-root-cause|distinct-root-cause)${gate.differential ? '' : ' + differential'} or accept with duplicateRiskAccepted`
          : dupAccepted ? 'High duplicate risk explicitly accepted with written root-cause differential'
            : `High duplicate risk (${dupRisk?.band || 'prior-match'}${priorMatches.length ? `, ${priorMatches.length} prior lesson match(es)` : ''}) requires triageGate.duplicateRiskAccepted + differential`);

  const pac = gate.priorArtCheck && typeof gate.priorArtCheck === 'object' ? gate.priorArtCheck : null;
  const pacOverlap = String(pac?.overlap || '').trim().toLowerCase();
  const pacDiffText = String(pac?.firstParagraphDifferential || gate.differential || '').trim();
  const pacSameRoot = pacOverlap === 'same-root';
  const pacNeedsDiff = pacOverlap === 'same-symptom-different-root' && pacDiffText.length < 30;
  const pacOk = !pacSameRoot && !pacNeedsDiff;
  add('triage:prior-art-overlap', 'anti-duplicate', pacOk,
    pacOk
      ? (pac ? `Prior-art gate checked (overlap=${pacOverlap || 'unrelated'}, clock=${pac.duplicateClock || 'unknown'})` : 'No priorArtCheck overlap block triggered')
      : pacSameRoot
        ? `Prior-art gate flagged same-root overlap (${pac?.closestMatch || 'prior item'}): HOLD_DUPLICATE — do not submit unless a distinct root cause and non-overlapping fix are proved`
        : `Prior-art gate flagged same-symptom-different-root (${pac?.closestMatch || 'prior item'}): add triageGate.priorArtCheck.firstParagraphDifferential (>=30 chars) and state in paragraph 1 why the prior fix does not close this path`);

  const failed = issues.filter(x => x.status !== 'pass');
  let verdict = 'submit';
  if (failed.some(x => x.id === 'triage:dup-high-saturation' || (x.id === 'triage:prior-art-overlap' && pacSameRoot))) verdict = 'hold-duplicate';
  else if (failed.some(x => x.id === 'triage:umbrella-reframing')) verdict = 'drop';
  else if (failed.some(x => x.id.startsWith('receipt:') || x.id === 'triage:raw-wire-receipt' || x.id === 'triage:cited-steps-raw' || x.id === 'triage:bola-two-account' || x.id === 'triage:proof-recipe' || x.id === 'triage:overwrite-fixture-safety')) verdict = 'prove-first';
  else if (failed.length) verdict = 'rewrite-then-submit';

  return {
    ok: failed.length === 0,
    verdict,
    scores: {
      antiNaPassed: issues.filter(x => x.category === 'anti-na' && x.status === 'pass').length,
      antiInformativePassed: issues.filter(x => x.category === 'anti-informative' && x.status === 'pass').length,
      antiDuplicatePassed: issues.filter(x => x.category === 'anti-duplicate' && x.status === 'pass').length,
    },
    dupRisk,
    priorMatches,
    issues,
  };
}
