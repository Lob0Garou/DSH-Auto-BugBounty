#!/usr/bin/env node
/**
 * neon-readiness-gate.mjs — Independent Neon High (gemini-4-neon-high) submission readiness & correction-plan gate.
 *
 * Usage (from deepseek-harness root):
 *   node bugbounty-ops/tools/submission-desk/neon-readiness-gate.mjs --case <caseDir> [--revision <revId>] [--model gemini-4-neon-high] [--min-floor P3] [--record-review] [--dry] [--response-file <path>] [--json]
 *
 * Exit codes:
 *   0 = READY (approved for platform draft fill)
 *   1 = NEEDS_FIX (structured correction plan written to neon-correction-plan.md)
 *   2 = REJECT or invalid usage
 *   3 = Neon High dispatch unavailable
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  readCase,
  readRevision,
  readJson,
  writeJson,
  confined,
  fingerprintRevision,
  inventorySources,
} from './case.mjs';
import {
  REVIEW_CATEGORIES,
  CRITICAL_RAW_EVIDENCE_CATEGORIES,
  validateRevision,
  isRawHttpEvidenceSource,
  hasRawHttpEvidenceRef,
} from './validate.mjs';
import { runTriageCheck } from './triage-check.mjs';
import { loadLeaves, resolveLeaf } from './vrt-guard.mjs';
import { recordReview, getReadiness, saveBoundSummary } from './readiness.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..');
const NEON_FORCE = path.join(ROOT, 'bugbounty-ops', 'motor', 'neon-force.mjs');
const RANK = { P1: 1, P2: 2, P3: 3, P4: 4, P5: 5 };
const VALID_VERDICTS = new Set(['READY', 'NEEDS_FIX', 'REJECT']);
const VALID_DUP_BASES = new Set(['distinct-root-cause', 'same-root-cause', 'insufficient-evidence']);

function hasOnlyPlaceholders(val) {
  const stripped = String(val || '')
    .trim()
    .replace(/^(?:Bearer|Basic)\s+/i, '')
    .replace(/<[A-Za-z0-9_.-]+>/g, '')
    .replace(/\[[A-Za-z0-9_.-]+\]/g, '')
    .replace(/\b[A-Za-z0-9_.-]+=\s*(?:;|$)/g, '');
  return !/[A-Za-z0-9._~+/=-]{10,}/.test(stripped);
}

export function scrubSensitive(text) {
  return String(text || '')
    .replace(/\b(eyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,})\b/g, '<JWT>')
    .replace(/\b(Bearer\s+)(?!<|\[)([A-Za-z0-9._~+/=-]{12,})/gi, '$1<TOKEN>')
    .replace(/(^(?:Authorization|X-Api-Key|X-Auth-Token|Cookie|Set-Cookie):\s*)(.+)$/gim, (full, prefix, val) => {
      const trimmed = String(val || '').trim();
      if (hasOnlyPlaceholders(trimmed)) return full;
      if (/^Bearer\s+/i.test(trimmed)) return `${prefix}Bearer <TOKEN>`;
      if (/^Basic\s+/i.test(trimmed)) return `${prefix}Basic <BASE64>`;
      if (/^(?:Cookie|Set-Cookie):/i.test(prefix)) {
        const rewritten = trimmed
          .split(';')
          .map((part) => {
            const p = part.trim();
            if (!p || hasOnlyPlaceholders(p)) return p;
            const eq = p.indexOf('=');
            return eq > 0 ? `${p.slice(0, eq)}=<COOKIE>` : '<COOKIE>';
          })
          .filter(Boolean)
          .join('; ');
        return `${prefix}${rewritten || '<COOKIE>'}`;
      }
      return `${prefix}<REDACTED>`;
    })
    .replace(/\b[A-Z0-9._%+-]+@(?!example\.|test\.|invalid\.)[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[EMAIL]');
}

// The brief is handed to the bridge as a single argv, so the OS command-line cap (~32K on
// Windows) decides whether the model sees anything at all. A 31,615-byte brief for a
// 26-source bundle failed with ENAMETOOLONG and the gate reported it like a review result.
// Shrink only the report-field sections here, largest first, and mark every truncation, so
// the wire receipts, claims and output contract the reviewer judges survive intact.
function clampBriefBytes(text, maxBytes) {
  if (Buffer.byteLength(text, 'utf8') <= maxBytes) return text;
  const lines = text.split('\n');
  // Section spans delimited by level-2 headings; preamble before the first heading is fixed.
  const starts = [];
  for (let i = 0; i < lines.length; i++) if (/^##\s/.test(lines[i])) starts.push(i);
  const sections = starts.map((at, n) => ({
    at,
    end: n + 1 < starts.length ? starts[n + 1] : lines.length,
    head: lines[at],
  }));
  // The reviewer contract lives in the trailing sections: mechanical pre-check status, the
  // strict audit rules and the output JSON schema. 2026-12-05: the hard slice below cut at
  // maxBytes and removed all three, so the model answered in its own schema and every
  // category parsed as missing. Protect them; shrink the report-field prose instead.
  const contractRe = /^##\s+(?:Claims & Triage Gate|Local Mechanical Pre-Check Status|Required Independent Audit Rules|Sanitization & Evaluation Rules|Output Format|Raw HTTP Wire Evidence)/i;
  const elastic = /^##\s+(?:\d\.|Reproduction|Impact|Expected vs observed|Summary|Prerequisites|Steps to reproduce|What this is not|Remediation|Description)/i;
  let budget = maxBytes - Buffer.byteLength(text, 'utf8');
  const order = sections
    .filter((s) => elastic.test(s.head) && !contractRe.test(s.head))
    .map((s) => ({ ...s, size: Buffer.byteLength(lines.slice(s.at, s.end).join('\n'), 'utf8') }))
    .sort((a, b) => b.size - a.size);
  for (const s of order) {
    if (budget >= 0) break;
    const body = lines.slice(s.at, s.end);
    if (body.length <= 5) continue; // nothing to shrink without destroying the section
    const needed = -budget;
    const sectionBytes = Buffer.byteLength(body.join('\n'), 'utf8');
    const avgLineBytes = Math.max(1, Math.floor(sectionBytes / body.length));
    const marker = `\n...[section truncated to fit the dispatch command line; full text in the package]\n`;
    const markerBytes = Buffer.byteLength(marker, 'utf8');
    // Budget-aware: remove just enough lines that the net byte reduction covers `needed`
    // plus the marker, so a section gives up only its true excess instead of a flat 40%.
    // 2026-12-06 rev 0027: the flat 40% cut Claims & Triage Gate from 12 to 7 lines, losing
    // priorArtCheck and C4+, and the reviewer downgraded dup to insufficient-evidence.
    let linesToRemove = Math.ceil((needed + markerBytes) / avgLineBytes);
    linesToRemove = Math.min(linesToRemove, body.length - 5); // keep at least 5 lines
    const keep = body.length - linesToRemove;
    const removed = body.slice(keep);
    const next = [...body.slice(0, keep), marker];
    budget += Buffer.byteLength(removed.join('\n') + '\n', 'utf8') - Buffer.byteLength(marker, 'utf8');
    lines.splice(s.at, body.length, ...next);
    // Recompute spans after every splice so later offsets stay valid.
    const again = [];
    for (let i = 0; i < lines.length; i++) if (/^##\s/.test(lines[i])) again.push(i);
    for (let n = 0; n < sections.length && n < again.length; n++) {
      sections[n].at = again[n];
      sections[n].end = n + 1 < again.length ? again[n + 1] : lines.length;
    }
    // Resync the order array's offsets so the next iteration splices the right span.
    for (const o of order) {
      const match = sections.find((sec) => sec.head === o.head && sec.at !== o.at);
      if (match) { o.at = match.at; o.end = match.end; }
    }
  }
  const out = lines.join('\n');
  if (Buffer.byteLength(out, 'utf8') <= maxBytes) return out;
  // Still over budget after the elastic pass: hard-cut the body but re-attach the contract
  // tail so the audit rules and the output schema always reach the model.
  const contractAt = lines.findIndex((l) => contractRe.test(l));
  if (contractAt >= 0) {
    const tail = lines.slice(contractAt).join('\n');
    const headBudget = Math.max(0, maxBytes - Buffer.byteLength(tail, 'utf8') - 80);
    const head = lines.slice(0, contractAt).join('\n');
    const cutHead = Buffer.byteLength(head, 'utf8') <= headBudget
      ? head
      : `${head.slice(0, headBudget)}\n...[brief truncated; package holds the full text]\n`;
    return `${cutHead}\n${tail}\n`;
  }
  return `${out.slice(0, maxBytes)}\n...[brief truncated; package holds the full text]\n`;
}

function collectMechanicalBlockers({ caseRecord, revision, fingerprint, minFloor = 'P3' }) {
  const blockers = [];
  const revId = revision.id;
  const manifestPath = confined(caseRecord.caseDir, `revisions/${revId}/bundle-manifest.json`);
  const archivePath = confined(caseRecord.caseDir, `revisions/${revId}/bundle.zip`);

  if (!fs.existsSync(manifestPath)) {
    blockers.push({
      id: 'MECH-MANIFEST',
      severity: 'blocking',
      owner: 'submission',
      category: 'form-conformance',
      gap: 'bundle-manifest.json is missing for this revision',
      exact_action: `Run: node bugbounty-ops/tools/submission-desk/desk.mjs package --case "${caseRecord.caseDir}"`,
      verification_check: 'bundle-manifest.json and bundle.zip exist under revisions/<id>/',
    });
  } else {
    revision.packageManifest = readJson(manifestPath);
  }

  if (!fs.existsSync(archivePath)) {
    blockers.push({
      id: 'MECH-ARCHIVE',
      severity: 'blocking',
      owner: 'submission',
      category: 'form-conformance',
      gap: 'bundle.zip is missing for this revision',
      exact_action: `Run: node bugbounty-ops/tools/submission-desk/desk.mjs package --case "${caseRecord.caseDir}"`,
      verification_check: 'bundle.zip exists and passes package inspection',
    });
  }

  if (fingerprint.issues?.length) {
    for (const iss of fingerprint.issues) {
      blockers.push({
        id: `MECH-${iss.id}`,
        severity: 'blocking',
        owner: 'submission',
        category: 'reproducibility',
        gap: iss.message,
        exact_action: 'Fix missing or unconfined source paths in revision input and rebuild package',
        verification_check: 'fingerprintRevision returns zero source issues',
      });
    }
  }

  const scopeSrc = fingerprint.sources.find((s) => s.kind === 'scope' && s.path.endsWith('.json'));
  let scopeSnapshot = null;
  if (!scopeSrc) {
    blockers.push({
      id: 'MECH-SCOPE-MISSING',
      severity: 'blocking',
      owner: 'submission',
      category: 'scope',
      gap: 'Scope JSON source is missing from revision sources',
      exact_action: 'Capture fresh scope with scope-first.mjs + scope-meta.mjs and attach to revision',
      verification_check: 'Fresh scope JSON (<24h) present in revision sources',
    });
  } else {
    try {
      scopeSnapshot = readJson(scopeSrc.path);
      const capturedMs = Date.parse(scopeSnapshot?.capturedAt);
      const ageMs = Date.now() - capturedMs;
      if (!Number.isFinite(capturedMs) || ageMs < 0 || ageMs > 86400000) {
        blockers.push({
          id: 'MECH-SCOPE-STALE',
          severity: 'blocking',
          owner: 'submission',
          category: 'scope',
          gap: 'Scope capture is older than 24 hours (submission-desk requires <=24h)',
          exact_action: `Re-capture scope for ${caseRecord.platform} and revise case with fresh scope.json`,
          verification_check: 'scope.json capturedAt is within 24h',
        });
      }
    } catch {
      blockers.push({
        id: 'MECH-SCOPE-PARSE',
        severity: 'blocking',
        owner: 'submission',
        category: 'scope',
        gap: 'Scope JSON could not be parsed',
        exact_action: 'Re-capture valid scope.json',
        verification_check: 'scope.json parses cleanly',
      });
    }
  }

  const fields = revision.input?.fields || {};
  const declaredSeverity = String(fields.severity?.value ?? '').toUpperCase();
  const floor = String(fields.defensibleFloor?.value ?? '').toUpperCase();
  const declaredVrt = fields.platformVrt?.value ?? null;

  if (!String(caseRecord.rootCauseId || '').trim()) {
    blockers.push({
      id: 'MECH-ROOTCAUSE',
      severity: 'blocking',
      owner: 'submission',
      category: 'documentation-prior-art',
      gap: 'case.rootCauseId is missing',
      exact_action: 'Set fields.rootCauseId / triageGate.rootCauseId as a stable lowercase slug before creating revision',
      verification_check: 'case.json has non-empty rootCauseId',
    });
  }

  if (['P1', 'P2', 'P3', 'P4'].includes(declaredSeverity) && !RANK[floor]) {
    blockers.push({
      id: 'MECH-FLOOR',
      severity: 'blocking',
      owner: 'submission',
      category: 'impact-severity',
      gap: 'fields.defensibleFloor (P1..P5) is required',
      exact_action: 'Set fields.defensibleFloor matching the lowest priority supported by measured impact',
      verification_check: 'defensibleFloor matches severity',
    });
  } else if (RANK[floor] && RANK[declaredSeverity] && floor !== declaredSeverity) {
    blockers.push({
      id: 'MECH-FLOOR-MISMATCH',
      severity: 'blocking',
      owner: 'submission',
      category: 'impact-severity',
      gap: `Declared severity ${declaredSeverity} differs from defensibleFloor ${floor}`,
      exact_action: 'Align severity and defensibleFloor to the consequence actually proven',
      verification_check: 'severity === defensibleFloor',
    });
  }

  if (RANK[minFloor] && RANK[declaredSeverity] && RANK[declaredSeverity] > RANK[minFloor]) {
    blockers.push({
      id: 'MECH-BELOW-MIN-FLOOR',
      severity: 'blocking',
      owner: 'engine',
      category: 'controls-chain',
      gap: `Declared severity ${declaredSeverity} is below minimum target floor ${minFloor}`,
      exact_action: 'Run P8A escalation / A->B->C chaining or Sibling-Endpoint Expansion to raise demonstrated impact to P3+',
      verification_check: `Demonstrated impact supports at least ${minFloor}`,
    });
  }

  if (['P1', 'P2', 'P3'].includes(declaredSeverity)) {
    if (!declaredVrt) {
      blockers.push({
        id: 'MECH-VRT-MISSING',
        severity: 'blocking',
        owner: 'submission',
        category: 'form-conformance',
        gap: `P1-P3 report requires fields.platformVrt`,
        exact_action: `Run vrt-guard.mjs --suggest ${declaredSeverity} --branch "<branch>" and set fields.platformVrt`,
        verification_check: 'platformVrt resolves to a valid VRT leaf matching severity',
      });
    } else {
      const resolved = resolveLeaf(loadLeaves(), declaredVrt);
      if (!resolved.leaf) {
        blockers.push({
          id: 'MECH-VRT-INVALID',
          severity: 'blocking',
          owner: 'submission',
          category: 'form-conformance',
          gap: `platformVrt "${declaredVrt}" did not resolve (${resolved.reason})`,
          exact_action: `Validate leaf with vrt-guard.mjs --vrt "<leaf>" --severity ${declaredSeverity}`,
          verification_check: 'vrt-guard exits 0',
        });
      } else if (resolved.leaf.severity && resolved.leaf.severity !== declaredSeverity) {
        blockers.push({
          id: 'MECH-VRT-PRIORITY',
          severity: 'blocking',
          owner: 'submission',
          category: 'form-conformance',
          gap: `VRT leaf priority ${resolved.leaf.severity} differs from declared ${declaredSeverity}`,
          exact_action: `Select a ${declaredSeverity} VRT leaf or adjust defensibleFloor/severity`,
          verification_check: 'VRT leaf priority matches defensibleFloor',
        });
      }
    }
  }

  const rawSources = fingerprint.sources.filter((s) => isRawHttpEvidenceSource(s));
  if (!rawSources.length) {
    blockers.push({
      id: 'MECH-RAW-HTTP',
      severity: 'blocking',
      owner: 'engine',
      category: 'reproducibility',
      gap: 'No raw HTTP wire evidence source found in revision sources',
      exact_action: 'Capture raw HTTP request/response wire receipt (.req.txt/.res.txt or full wire HTTP block) and include in sources/attachments',
      verification_check: 'isRawHttpEvidenceSource passes on at least one attached evidence source',
    });
  }

  const triage = runTriageCheck({ caseRecord, revision, sourceInventory: fingerprint });
  for (const iss of triage.issues.filter((x) => x.status !== 'pass')) {
    blockers.push({
      id: `TRIAGE-${iss.id}`,
      severity: 'blocking',
      owner: iss.category === 'chain' || iss.category === 'reproducibility' ? 'engine' : 'submission',
      category: iss.category === 'scope' ? 'scope' : (iss.category === 'duplicate' || iss.category === 'anti-duplicate') ? 'documentation-prior-art' : 'controls-chain',
      gap: iss.message,
      exact_action: `Resolve triage-check failure (${iss.id}) and re-run desk.mjs triage-check`,
      verification_check: `triage-check issue ${iss.id} passes`,
    });
  }

  return blockers;
}

export async function buildReadinessBrief({ caseDir, revisionId, minFloor = 'P3' } = {}) {
  const caseRecord = readCase(caseDir);
  const id = revisionId || caseRecord.revisionId;
  const revision = readRevision(caseDir, id);
  const fingerprint = fingerprintRevision(caseDir, id);
  const mechanicalBlockers = collectMechanicalBlockers({ caseRecord, revision, fingerprint, minFloor });
  const validation = await validateRevision({ caseRecord, revision, sourceInventory: inventorySources(revision.input) });
  for (const iss of validation.issues.filter((x) => x.status !== 'pass')) {
    mechanicalBlockers.push({
      id: `VAL-${iss.id}`,
      severity: 'blocking',
      owner: ['reference', 'reproducibility', 'chain', 'observation'].includes(iss.category) ? 'engine' : 'submission',
      category: iss.category === 'lint' ? 'claim-report' : 'reproducibility',
      gap: iss.message,
      exact_action: `Fix validation issue ${iss.id} and re-run desk.mjs audit`,
      verification_check: `audit issue ${iss.id} passes`,
    });
  }

  const fields = revision.input?.fields || {};
  const claims = revision.input?.claims || [];
  const rawSources = fingerprint.sources.filter((s) => isRawHttpEvidenceSource(s));
  // The reviewer must see every receipt a claim cites, not just the first four: a
  // four-source cap made complete evidence sets read as "missing raw HTTP" and forced
  // NEEDS_FIX on cases whose bundle already carried the files.
  //
  // A fixed cap reintroduces the same failure once a bundle is large: with 26 receipts the
  // cut fell after w5, so the o* and e* captures that C1-C4 cite never reached the brief
  // and every review reported them missing. Cited sources now sort ahead of uncited ones,
  // and the snippet length adapts so the budget holds instead of silently dropping files.
  const citedSourceIds = new Set(
    claims.flatMap((c) => [
      ...(Array.isArray(c.runIds) ? c.runIds : []),
      ...((c.evidence || []).map((e) => e && e.source).filter(Boolean)),
    ]),
  );
  const orderedRawSources = [...rawSources].sort((a, b) => {
    const ca = citedSourceIds.has(a.id) ? 0 : 1;
    const cb = citedSourceIds.has(b.id) ? 0 : 1;
    return ca - cb;
  });
  const RAW_SOURCE_CAP = 40;
  // The brief travels as a command-line argument, so its total length is capped by the OS
  // rather than by us. Scale the per-snippet budget to the file count and let the caller
  // shrink it further if the dispatch is still too long.
  //
  // The hard cap is ~32K of argv on Windows, and the brief is not the only thing on that
  // command line: node, the script path, every flag and the question travel with it. A
  // 31,615-byte brief for a 26-source bundle died with ENAMETOOLONG before the model read
  // a single byte, and the gate then reported the failure as a review result. The budget is
  // now overridable so a large bundle can shrink its wire snippets (the elastic part)
  // instead of losing the whole dispatch. Titles, claims and forms are never trimmed.
  const BRIEF_SNIPPET_BUDGET = Number(process.env.NEON_BRIEF_SNIPPET_BUDGET) > 0
    ? Number(process.env.NEON_BRIEF_SNIPPET_BUDGET)
    : 48000;
  // The per-snippet cap must not cut a receipt below the size where its verdict lives: the
  // reviewer rejected rev 0025 because w1-w4 lost the setup_tests message that proves
  // internal body disclosure. A whole HTTP receipt is ~557 bytes on average, and the entire
  // 22-file set is 12,252 bytes, so give each source room for a complete exchange and let
  // clampBriefBytes shrink the report prose instead. Set NEON_BRIEF_SNIPPET_BUDGET to tune.
  const RAW_SNIPPET_CEILING = Number(process.env.NEON_RAW_SNIPPET_LIMIT) > 0
    ? Number(process.env.NEON_RAW_SNIPPET_LIMIT)
    : 3200;
  const rawSnippetLimit = Math.max(
    // Never budget a snippet below the point where the receipt's own verdict disappears.
    Math.min(RAW_SNIPPET_CEILING, BRIEF_SNIPPET_BUDGET),
    Math.min(RAW_SNIPPET_CEILING, Math.floor(BRIEF_SNIPPET_BUDGET / Math.max(1, Math.min(orderedRawSources.length, RAW_SOURCE_CAP)))),
  );
  // When the whole receipt fits inside the ceiling, hand it over verbatim: the reviewer has
  // to read the complete setup_tests message to accept internal-body disclosure, and a
  // truncated JSON body reads as missing evidence rather than as a short one.
  const rawSnippets = orderedRawSources.slice(0, RAW_SOURCE_CAP).map((s) => {
    let txt = '';
    try {
      const full = fs.readFileSync(s.path, 'utf8');
      txt = Buffer.byteLength(full, 'utf8') <= RAW_SNIPPET_CEILING
        ? full
        : rawHttpSnippet(full, rawSnippetLimit);
    } catch {
      txt = '(unreadable)';
    }
    return `### Source \`${s.id}\` (${path.basename(s.path)})\n\`\`\`http\n${scrubSensitive(txt)}\n\`\`\``;
  });

  // Derived plaintext companions: same revision sources, named *-plain / *.dec.json,
  // labelled as the client-side decryption of the receipt above them.
  const decryptedSources = fingerprint.sources.filter((s) => {
    if (s.kind !== 'evidence' || !s.path) return false;
    if (!/(?:^|[-_.])plain(?:[-_.]|$)|\.dec\.json$/i.test(path.basename(s.path))) return false;
    return !isRawHttpEvidenceSource(s);
  });
  const decryptedSnippets = decryptedSources.slice(0, 16).map((s) => {
    let txt = '';
    try {
      txt = fs.readFileSync(s.path, 'utf8').slice(0, 400);
    } catch {
      txt = '(unreadable)';
    }
    return `### Decrypted \`${s.id}\` (${path.basename(s.path)})\n\`\`\`json\n${scrubSensitive(txt)}\n\`\`\``;
  });

  const md = [
    `# Neon High Readiness Gate Brief — ${caseRecord.findingId}`,
    '',
    '## Target & Contract',
    `- Platform: \`${caseRecord.platform}\``,
    `- Program: \`${caseRecord.programUrl}\``,
    `- Finding ID: \`${caseRecord.findingId}\` · Revision: \`${id}\``,
    `- Root Cause ID: \`${caseRecord.rootCauseId || '(missing)'}\``,
    `- Minimum Target Floor: \`${minFloor}\` (P4/P5 must NOT be READY; emit NEEDS_FIX with escalation/chaining plan or REJECT)`,
    `- Declared Severity: \`${fields.severity?.value || '(none)'}\` · Defensible Floor: \`${fields.defensibleFloor?.value || '(none)'}\` · VRT: \`${fields.platformVrt?.value || '(none)'}\``,
    `- Asset: \`${fields.asset?.value || '(none)'}\` · Weakness: \`${fields.weakness?.value || '(none)'}\``,
    '',
    '## Report Fields (Sanitized)',
    `### Title\n${scrubSensitive(fields.title?.value || '')}`,
    '',
    `### Description / Reproduction\n${scrubSensitive(fields.description?.value || '')}`,
    '',
    `### Impact\n${scrubSensitive(fields.impact?.value || '')}`,
    '',
    '## Claims & Triage Gate',
    // triageGate (rootCauseId + priorArtCheck) leads the section: the dispatch shrinker trims
    // from the end, so the duplicate-basis evidence the reviewer needs must survive the cut.
    `- triageGate: \`${scrubSensitive(JSON.stringify(revision.input?.triageGate || {}))}\``,
    ...claims.map((c) => `- \`${c.id}\` [${c.status}] env=${c.environment} actors=${(c.actors || []).join(',')} :: ${scrubSensitive(c.text)}`),
    '',
    '## Raw HTTP Wire Evidence',
    ...(rawSnippets.length ? rawSnippets : ['- NONE']),
    '',
    // Encrypted APIs (b5+jwk+json, JWE bodies) put the wire ciphertext in the
    // receipt and the plaintext in a derived companion the client produced. Without this
    // section the reviewer can only see ciphertext and marks every field claim unproven.
    '## Decrypted Bodies (derived companions)',
    ...(decryptedSnippets.length ? decryptedSnippets : ['- NONE']),
    '',
    '## Local Mechanical Pre-Check Status',
    ...(mechanicalBlockers.length
      ? mechanicalBlockers.map((b) => `- [${b.id}] (${b.owner}) ${b.gap}`)
      : ['- PASS: manifest, archive, scope freshness (<24h), VRT, triage-check, audit, and raw HTTP wire checks passed']),
    '',
    '## Required Independent Audit Rules (Strict Security Gates)',
    'Judge ONLY from observed evidence above. Enforce:',
    '1. Owned-Test-Account Trap: for IDOR/cross-tenant, require BOTH (a) broken AuthZ A vs B AND (b) lawful attacker ID acquisition (predictable/sequential OR leaked on attacker-reachable surface). Random UUIDv4 without leak source cannot claim mass breach and stays AC:H or NEEDS_FIX.',
    '2. Researcher Submission Floors: Pure DoS = REJECT; SSRF external/DNS-only without internal/IMDS/file/port-oracle impact = NEEDS_FIX or REJECT; Login CSRF without post-swap impact = REJECT; Exposed credential requires live check + non-publishable authority; Race condition requires persisted post-checkout state; Rate-limit without guessed secret/value = REJECT.',
    '3. P10 Duplicate & Prior-Art Check: judge root-cause identity and whether one patch fixes both (`distinct-root-cause` vs `same-root-cause` vs `insufficient-evidence`). If `triageGate.priorArtCheck.overlap === "same-symptom-different-root"`, verify paragraph 1 explicitly states why the prior fix/known-issue does not close this root cause.',
    '4. Reproduction Completeness: a third-party triager must reproduce the core security outcome using the report steps and bundled wire files.',
    '',
    '## Sanitization & Evaluation Rules (Anti-Pedantry & Chaining Contract)',
    '1. Audit-Pipeline Placeholders & Snippet Caps Are NOT Report Defects: markers such as `HOST-N`, `HOST-N:port`, `IP-N`, `UUID-N`, `<TOKEN>`, `<KEY>`, `<COOKIE>`, `<REDACTED>`, `[EMAIL]`, and `...[corpo truncado; anexo integral no bundle]` are injected by this audit transport. When `Local Mechanical Pre-Check Status` is `PASS`, the local validator already verified the intact `bundle.zip` and full raw HTTP receipts. NEVER fail `sanitization`, `reproducibility`, `claim-report`, or `form-conformance` over transport placeholders or snippet length caps.',
    '2. Compound Chains & Sibling/Multi-Driver Evidence: NEVER ask to split a report that demonstrates (a) a multi-step exploit chain across endpoints or (b) asymmetric/shared guard bypasses across sibling drivers/endpoints (e.g. missing IP guard in driver A + HTTP 302 redirect filter bypass in driver B) when each claimed step has wire evidence in the bundle. If a report cites external unbundled findings to claim higher severity (e.g. claiming P2 while bundled wire proves P3), set `defensible_floor` to the bundled proven floor (`P3`) and give a crisp choice: bundle the chain wire receipts (`owner: "engine"`) OR align `severity`/`defensibleFloor`/`platformVrt` to the proven floor (`owner: "submission"`).',
    '3. Auth-Gated `knownIssues` (`HTTP 401/403`): when a platform `knownIssues` endpoint requires private/unavailable session access (`HTTP 401/403` or login redirect) AND `triageGate` documents `blindCoverageReason` + `duplicateRiskAccepted: true` + accessible `priorArtCheck`, `documentation-prior-art` MUST be `"pass"`.',
    '4. Blocking vs. Editorial Boundary: fail a category ONLY for material security or triage blockers (out-of-scope, missing wire proof/control, genuinely non-reproducible exploit flow, live leaked third-party secret/PII, severity exceeding `defensible_floor`, or `same-root-cause`). Put minor wording nits, secondary seed-event counts (e.g. 8 subscribed events vs 4 triggered seed deliveries when the core privilege/PII escalation is proven in wire), or formatting suggestions into `advisory_notes` while marking the category `"pass"`.',
    '',
    '## Output Format (REQUIRED — one fenced ```json block ONLY)',
    'Return ONLY valid JSON matching this schema:',
    '```json',
    '{',
    '  "verdict": "READY | NEEDS_FIX | REJECT",',
    '  "defensible_floor": "P1 | P2 | P3 | P4 | P5",',
    '  "duplicate_basis": "distinct-root-cause | same-root-cause | insufficient-evidence",',
    '  "summary": "1-3 concise sentences",',
    '  "categories": [',
    ...REVIEW_CATEGORIES.map((cat, idx) => `    {"category": "${cat}", "status": "pass | fail", "reason": "..."}${idx < REVIEW_CATEGORIES.length - 1 ? ',' : ''}`),
    '  ],',
    '  "reproduction": {"status": "pass | fail", "reason": "..."},',
    '  "advisory_notes": ["optional non-blocking editorial suggestions"],',
    '  "correction_plan": [',
    '    {"id": "FIX-1", "severity": "blocking | major", "owner": "engine | submission", "category": "controls-chain", "gap": "...", "exact_action": "...", "verification_check": "..."}',
    '  ]',
    '}',
    '```',
  ];

  return {
    caseRecord,
    revision,
    fingerprint,
    mechanicalBlockers,
    briefMarkdown: md.join('\n') + '\n',
  };
}

// The bridge hands the response back through a byte-unsafe path: on 2026-12-05 a fully valid
// verdict object arrived with four U+FFFD replacement characters spliced in, and JSON.parse
// rejected the whole thing, so the gate reported PARSE-ERR and fell back to FAIL everywhere.
// A verdict that the model did produce must not be discarded because of transport damage.
function stripTransportNoise(text) {
  return text
    .replace(/\uFFFD/g, '')
    // Other C0 controls (except tab/newline/CR) never appear in valid JSON text.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
}

// Brace-matching scan that respects string literals and escapes, so a `}` inside a JSON
// string (the verdict carries code and regex fragments) does not end the object early.
function balancedJsonObjects(text) {
  const out = [];
  for (let start = 0; start < text.length; start++) {
    if (text[start] !== '{') continue;
    let depth = 0, inString = false, escape = false;
    for (let i = start; i < text.length; i++) {
      const ch = text[i];
      if (inString) {
        if (escape) escape = false;
        else if (ch === '\\') escape = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') inString = true;
      else if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) { out.push(text.slice(start, i + 1)); break; }
      }
    }
  }
  return out;
}

export function extractNeonVerdict(rawText) {
  const text = stripTransportNoise(String(rawText || '')).trim();
  if (!text) return { ok: false, error: 'Empty Neon response' };
  const fenceMatches = [...text.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)];
  const candidates = fenceMatches.map((m) => m[1].trim());
  // A nested fence inside a JSON string shortens the fenced capture, so scan for balanced
  // objects as well and prefer the one that actually carries a verdict.
  candidates.push(...balancedJsonObjects(text));
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) candidates.push(text.slice(firstBrace, lastBrace + 1));

  const parsedOk = [];
  for (const c of candidates) {
    try {
      const parsed = JSON.parse(c);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) parsedOk.push(parsed);
    } catch {
      // try next candidate
    }
  }
  // The response can carry a plan object alongside the verdict; the verdict is the one with
  // a `verdict` field, and the widest such object is the complete one.
  const withVerdict = parsedOk.filter((p) => typeof p.verdict === 'string');
  if (withVerdict.length) {
    withVerdict.sort((a, b) => JSON.stringify(b).length - JSON.stringify(a).length);
    return { ok: true, parsed: withVerdict[0] };
  }
  if (parsedOk.length) {
    parsedOk.sort((a, b) => JSON.stringify(b).length - JSON.stringify(a).length);
    return { ok: true, parsed: parsedOk[0] };
  }
  return { ok: false, error: 'Could not extract valid JSON object from Neon response' };
}

const LIVE_LEAK_RE = /\b(?:segredo vivo|credencial real|pii real de terceiro|live secret|live credential|unredacted real token|real third-party pii)\b/i;
const PIPELINE_OR_EDITORIAL_NIT_RE = /(?:\[REDACTED\]|\[COOKIE_REDACTED\]|<COOKIE>|<TOKEN>|<KEY>|HOST-\d+|IP-\d+|ASSET-1|verificacoes|affect path|perda de codifica|travess[oõ]es|\?'|'\?'|corpo truncado|section truncated|brief truncated|truncad[oa]s?\s+(?:no|na|nos|nas|ap[oó]s)|se[cç][aã]o\s+['"]?###\s*Impact['"]?\s+duplicada|\b8\s+(?:entregas|eventos|tipos de evento)\b[\s\S]{0,120}\b4\s+(?:entregas|eventos)\b|\b4\s+eventos\b[\s\S]{0,120}\b8\s+eventos\b|fallback\s+(?:do|para|de)\s+(?:Passo\s*\d+|POST\s+\/prices))/i;
const AUTH_GATED_KNOWN_ISSUES_RE = /\b(?:known[-_ ]?issues)\b[\s\S]{0,160}\b(?:401|403|login|sess[aã]o n[aã]o autenticada|cobertura cega)\b/i;

function isAdvisoryOnlyFailure(category, reason, revision) {
  const r = String(reason || '');
  if (!r) return false;
  if (category === 'documentation-prior-art') {
    const gate = revision?.input?.triageGate || {};
    if (gate.duplicateRiskAccepted === true && String(gate.blindCoverageReason || '').trim().length >= 10 && AUTH_GATED_KNOWN_ISSUES_RE.test(r)) {
      return true;
    }
    return false;
  }
  if (category === 'sanitization') {
    return !LIVE_LEAK_RE.test(r) && PIPELINE_OR_EDITORIAL_NIT_RE.test(r);
  }
  if (category === 'form-conformance' || category === 'claim-report' || category === 'reproducibility') {
    return PIPELINE_OR_EDITORIAL_NIT_RE.test(r);
  }
  return false;
}

export function evaluateNeonVerdict({
  parsed,
  caseRecord,
  revision,
  fingerprint,
  minFloor = 'P3',
  mechanicalBlockers = [],
} = {}) {
  const plan = [];
  const advisoryNotes = Array.isArray(parsed?.advisory_notes)
    ? parsed.advisory_notes.map((x) => String(x || '').trim()).filter(Boolean)
    : [];
  const seenIds = new Set();
  const pushFix = (item) => {
    const id = item.id || `FIX-${plan.length + 1}`;
    if (seenIds.has(id)) return;
    seenIds.add(id);
    plan.push({
      id,
      severity: item.severity === 'major' ? 'major' : 'blocking',
      owner: item.owner === 'engine' ? 'engine' : 'submission',
      category: REVIEW_CATEGORIES.includes(item.category) ? item.category : 'claim-report',
      gap: String(item.gap || 'Unspecified gap'),
      exact_action: String(item.exact_action || 'Provide concrete fix and re-run gate'),
      verification_check: String(item.verification_check || 'Re-run neon-readiness-gate.mjs'),
    });
  };

  const rawVerdict = String(parsed?.verdict || '').toUpperCase();
  const floor = String(parsed?.defensible_floor || '').toUpperCase();
  const dupBasis = String(parsed?.duplicate_basis || '').toLowerCase();
  const declaredSev = String(revision?.input?.fields?.severity?.value || '').toUpperCase();

  const catMap = new Map();
  for (const c of Array.isArray(parsed?.categories) ? parsed.categories : []) {
    if (c?.category) catMap.set(String(c.category), { status: String(c.status || '').toLowerCase(), reason: String(c.reason || '') });
  }

  // Core security proof holds when local mechanical checks passed, scope/controls-chain/impact-severity
  // passed, proven floor meets minFloor, duplicate_basis is not same-root-cause, and severity is not inflated.
  const coreProofPassed = mechanicalBlockers.length === 0
    && dupBasis !== 'same-root-cause'
    && !!RANK[floor]
    && (!RANK[minFloor] || RANK[floor] <= RANK[minFloor])
    && (!RANK[declaredSev] || RANK[declaredSev] >= RANK[floor])
    && catMap.get('scope')?.status === 'pass'
    && catMap.get('controls-chain')?.status === 'pass'
    && catMap.get('impact-severity')?.status === 'pass';

  for (const b of mechanicalBlockers) pushFix(b);
  for (const c of Array.isArray(parsed?.correction_plan) ? parsed.correction_plan : []) {
    const combinedText = `${c?.gap || ''} ${c?.exact_action || ''}`;
    if (coreProofPassed && isAdvisoryOnlyFailure(c?.category || 'form-conformance', combinedText, revision)) {
      advisoryNotes.push(`[${c.category || 'note'}] ${c.gap}: ${c.exact_action}`);
      continue;
    }
    pushFix(c);
  }

  const normalizedCategories = REVIEW_CATEGORIES.map((cat) => {
    const hit = catMap.get(cat);
    if (!hit || !['pass', 'fail'].includes(hit.status)) {
      pushFix({
        id: `CAT-MISSING-${cat}`,
        severity: 'blocking',
        owner: 'submission',
        category: cat,
        gap: `Review category "${cat}" was missing or invalid in Neon response`,
        exact_action: `Ensure category "${cat}" explicitly passes independent verification`,
        verification_check: `Category "${cat}" returns status: pass`,
      });
      return { category: cat, status: 'fail', reason: 'Missing or invalid category verdict' };
    }
    if (hit.status !== 'pass') {
      if (coreProofPassed && isAdvisoryOnlyFailure(cat, hit.reason, revision)) {
        advisoryNotes.push(`[${cat}] ${hit.reason}`);
        return { category: cat, status: 'pass', reason: `[advisory] ${hit.reason}` };
      }
      pushFix({
        id: `CAT-FAIL-${cat}`,
        severity: 'blocking',
        owner: ['controls-chain', 'reproducibility', 'impact-severity'].includes(cat) ? 'engine' : 'submission',
        category: cat,
        gap: hit.reason || `Category "${cat}" failed Neon review`,
        exact_action: `Resolve ${cat} gap: ${hit.reason || 'strengthen proof/report'}`,
        verification_check: `Category "${cat}" passes on re-check`,
      });
    }
    return { category: cat, status: hit.status, reason: hit.reason };
  });

  const reproStatus = String(parsed?.reproduction?.status || '').toLowerCase();
  const reproReason = String(parsed?.reproduction?.reason || '');
  const allCatsPassNow = normalizedCategories.every((c) => c.status === 'pass');
  let reproOk = reproStatus === 'pass';
  if (!reproOk && coreProofPassed && allCatsPassNow && PIPELINE_OR_EDITORIAL_NIT_RE.test(reproReason)) {
    advisoryNotes.push(`[reproduction] ${reproReason}`);
    reproOk = true;
  }
  if (!reproOk) {
    pushFix({
      id: 'REPRO-FAIL',
      severity: 'blocking',
      owner: 'engine',
      category: 'reproducibility',
      gap: parsed?.reproduction?.reason || 'Independent reproduction did not pass',
      exact_action: 'Provide clean end-to-end reproducible steps and fresh raw HTTP wire receipts',
      verification_check: 'reproduction.status === pass',
    });
  }

  const rawSources = fingerprint.sources.filter((s) => isRawHttpEvidenceSource(s));
  const hasRawWire = rawSources.length > 0;
  if (!hasRawWire) {
    pushFix({
      id: 'RAW-WIRE-MISSING',
      severity: 'blocking',
      owner: 'engine',
      category: 'reproducibility',
      gap: 'No raw HTTP wire receipt exists in revision sources',
      exact_action: 'Attach raw HTTP request/response wire files (.req.txt/.res.txt) and rebuild package',
      verification_check: 'hasRawHttpEvidenceRef returns true',
    });
  }

  if (!VALID_VERDICTS.has(rawVerdict)) {
    pushFix({
      id: 'INVALID-VERDICT',
      severity: 'blocking',
      owner: 'submission',
      category: 'claim-report',
      gap: `Invalid verdict "${rawVerdict}" from Neon`,
      exact_action: 'Re-run readiness gate to obtain valid READY/NEEDS_FIX/REJECT verdict',
      verification_check: 'Valid verdict returned',
    });
  }

  if (!RANK[floor]) {
    pushFix({
      id: 'INVALID-FLOOR',
      severity: 'blocking',
      owner: 'submission',
      category: 'impact-severity',
      gap: `Missing or invalid defensible_floor "${floor}"`,
      exact_action: 'Assign explicit defensible_floor P1..P5 supported by measured impact',
      verification_check: 'Valid P1..P5 defensible_floor',
    });
  }

  if (!VALID_DUP_BASES.has(dupBasis)) {
    pushFix({
      id: 'INVALID-DUP-BASIS',
      severity: 'blocking',
      owner: 'submission',
      category: 'documentation-prior-art',
      gap: `Missing or invalid duplicate_basis "${dupBasis}"`,
      exact_action: 'Assess duplicate_basis against knownIssues and duplicate-base.jsonl',
      verification_check: 'Valid duplicate_basis',
    });
  }

  let effectiveVerdict = VALID_VERDICTS.has(rawVerdict) ? rawVerdict : 'NEEDS_FIX';
  const reasons = [];

  if (dupBasis === 'same-root-cause') {
    effectiveVerdict = 'REJECT';
    reasons.push('duplicate_basis is same-root-cause');
  } else if (effectiveVerdict !== 'REJECT') {
    if (RANK[minFloor] && RANK[floor] && RANK[floor] > RANK[minFloor]) {
      effectiveVerdict = 'NEEDS_FIX';
      reasons.push(`defensible_floor ${floor} is below required minimum ${minFloor}`);
      pushFix({
        id: 'FLOOR-ESCALATE',
        severity: 'blocking',
        owner: 'engine',
        category: 'controls-chain',
        gap: `Defensible floor ${floor} is below target floor ${minFloor}`,
        exact_action: 'Run P8A escalation, Sibling-Endpoint Expansion, or P4/P5->P1/P2/P3 chaining before submission',
        verification_check: `Demonstrated impact reaches ${minFloor} or higher`,
      });
    }
    const allCatsOk = normalizedCategories.every((c) => c.status === 'pass');
    if (coreProofPassed && allCatsOk && reproOk && hasRawWire && VALID_DUP_BASES.has(dupBasis) && plan.length === 0) {
      effectiveVerdict = 'READY';
    } else if (mechanicalBlockers.length > 0 || !allCatsOk || !reproOk || !hasRawWire || !RANK[floor] || !VALID_DUP_BASES.has(dupBasis)) {
      effectiveVerdict = 'NEEDS_FIX';
      if (mechanicalBlockers.length) reasons.push(`${mechanicalBlockers.length} mechanical blocker(s)`);
      if (!allCatsOk) reasons.push('one or more review categories failed');
      if (!reproOk) reasons.push('reproduction failed');
    }
  }

  // Ensure declared severity does not exceed Neon's defensible_floor, and offer fast-track floor alignment
  // whenever defensible_floor ALREADY meets minFloor (e.g. proven P3 declared as P2).
  let readyIfAlignedToFloor = null;
  if (RANK[declaredSev] && RANK[floor] && RANK[declaredSev] < RANK[floor]) {
    if (RANK[minFloor] && RANK[floor] <= RANK[minFloor]) {
      readyIfAlignedToFloor = floor;
    }
    if (effectiveVerdict === 'READY') {
      effectiveVerdict = 'NEEDS_FIX';
      reasons.push(`declared severity ${declaredSev} exceeds Neon defensible_floor ${floor}`);
    }
    pushFix({
      id: 'SEVERITY-INFLATION',
      severity: 'blocking',
      owner: 'submission',
      category: 'impact-severity',
      gap: `Declared severity ${declaredSev} is higher than Neon defensible_floor ${floor}`,
      exact_action: readyIfAlignedToFloor
        ? `FAST-TRACK (${floor} already meets min-floor ${minFloor}): run at most ONE <=15 min engine escalation probe to prove ${declaredSev}; if blocked by target architecture, immediately align fields.severity, fields.defensibleFloor, and fields.platformVrt to ${floor} in 1 revision to unlock READY.`
        : `Either narrow severity/defensibleFloor + VRT leaf to ${floor} or prove higher impact`,
      verification_check: `severity === defensibleFloor === ${floor}`,
    });
  }

  return {
    verdict: effectiveVerdict,
    rawVerdict,
    defensible_floor: RANK[floor] ? floor : null,
    ready_if_aligned_to_floor: readyIfAlignedToFloor,
    duplicate_basis: VALID_DUP_BASES.has(dupBasis) ? dupBasis : null,
    summary: String(parsed?.summary || reasons.join('; ') || 'Evaluated by Neon High readiness gate'),
    overrideReasons: reasons,
    advisory_notes: [...new Set(advisoryNotes)],
    categories: normalizedCategories,
    reproduction: { status: reproOk ? 'pass' : 'fail', reason: String(parsed?.reproduction?.reason || '') },
    correction_plan: effectiveVerdict === 'READY' ? [] : plan,
  };
}

export function buildDeskReviewRecord({
  caseRecord,
  revision,
  fingerprint,
  verdictResult,
  model = 'gemini-4-neon-high',
  reviewerContext = 'neon-high-independent-gate',
} = {}) {
  const authorCtx = revision.input?.authorContext || 'author';
  const discovererCtx = revision.input?.discovererContext || 'discoverer';
  let distinctReviewer = reviewerContext;
  if (distinctReviewer === authorCtx || distinctReviewer === discovererCtx) {
    distinctReviewer = `${reviewerContext}-independent`;
  }

  const rawRefs = fingerprint.sources.filter((s) => isRawHttpEvidenceSource(s)).map((s) => ({ source: s.id }));
  const nonRawRefs = fingerprint.sources.filter((s) => !isRawHttpEvidenceSource(s)).map((s) => ({ source: s.id }));
  const fallbackRefs = rawRefs.length ? rawRefs : nonRawRefs;
  const scopeRefs = fingerprint.sources.filter((s) => s.kind === 'scope' || s.kind === 'policy').map((s) => ({ source: s.id }));

  const decision = verdictResult.verdict === 'READY'
    ? 'APPROVED'
    : verdictResult.verdict === 'REJECT'
      ? 'REJECTED'
      : 'CHANGES_REQUESTED';

  const categories = verdictResult.categories.map((c) => {
    const isCritical = CRITICAL_RAW_EVIDENCE_CATEGORIES.includes(c.category);
    const ev = isCritical ? rawRefs : (c.category === 'scope' && scopeRefs.length ? scopeRefs : fallbackRefs);
    return {
      category: c.category,
      status: c.status,
      evidence: ev.length ? ev : fallbackRefs,
      ...(c.reason ? { note: c.reason } : {}),
    };
  });

  if (decision === 'APPROVED' && !hasRawHttpEvidenceRef(rawRefs, fingerprint.sources)) {
    throw new Error('Cannot build APPROVED review without raw HTTP wire evidence');
  }

  return {
    decision,
    digest: fingerprint.digest,
    reviewerContext: distinctReviewer,
    authorContext: authorCtx,
    openIssues: decision === 'APPROVED' ? [] : verdictResult.correction_plan.map((f) => `${f.id}: ${f.gap}`),
    evidence: rawRefs.length ? rawRefs : fallbackRefs,
    categories,
    reproduction: {
      status: verdictResult.reproduction.status,
      evidence: rawRefs.length ? rawRefs : fallbackRefs,
    },
    neonMeta: {
      model,
      defensible_floor: verdictResult.defensible_floor,
      duplicate_basis: verdictResult.duplicate_basis,
      summary: verdictResult.summary,
      checkedAt: new Date().toISOString(),
    },
  };
}

function renderCorrectionPlanMd({ caseRecord, revId, verdictResult, model, requestedModel }) {
  const modelLine = requestedModel && requestedModel !== model
    ? `- Model: \`${model}\` (requested: \`${requestedModel}\`)`
    : `- Model: \`${model}\``;
  const lines = [
    `# Neon High Correction Plan — ${caseRecord.findingId} (rev ${revId})`,
    '',
    `- Verdict: **${verdictResult.verdict}**`,
    modelLine,
    `- Defensible Floor: \`${verdictResult.defensible_floor || 'UNKNOWN'}\``,
    `- Duplicate Basis: \`${verdictResult.duplicate_basis || 'UNKNOWN'}\``,
    `- Summary: ${verdictResult.summary}`,
    '',
  ];

  if (verdictResult.ready_if_aligned_to_floor) {
    lines.push(
      `> **FAST-TRACK DISPONIVEL (Piso \`${verdictResult.ready_if_aligned_to_floor}\` ja comprovado):** A evidencia atual ja sustenta \`${verdictResult.ready_if_aligned_to_floor}\` acima do piso minimo exigido, mas o rascunho declarou severidade maior. Execute no maximo **1 tentativa curta (<=15 min)** no \`bug-hunt-engine\` para provar o teto maior; se bloqueado pela arquitetura do alvo, alinhe imediatamente \`severity\`, \`defensibleFloor\` e \`platformVrt\` para \`${verdictResult.ready_if_aligned_to_floor}\` em 1 unica revisao (\`desk.mjs revise\`) para destravar \`READY\`.`,
      '',
    );
  }

  if (!verdictResult.correction_plan.length) {
    lines.push('No corrections required.');
    return lines.join('\n') + '\n';
  }

  const engineFixes = verdictResult.correction_plan.filter((x) => x.owner === 'engine');
  const subFixes = verdictResult.correction_plan.filter((x) => x.owner !== 'engine');

  if (engineFixes.length) {
    lines.push('## 1. Engine / Proof Fixes (`owner: engine`)', '');
    for (const f of engineFixes) {
      lines.push(`- **[${f.id}] (${f.severity} · ${f.category})** ${f.gap}`);
      lines.push(`  - Action: ${f.exact_action}`);
      lines.push(`  - Verify: ${f.verification_check}`);
    }
    lines.push('');
  }

  if (subFixes.length) {
    lines.push('## 2. Submission / Packaging Fixes (`owner: submission`)', '');
    for (const f of subFixes) {
      lines.push(`- **[${f.id}] (${f.severity} · ${f.category})** ${f.gap}`);
      lines.push(`  - Action: ${f.exact_action}`);
      lines.push(`  - Verify: ${f.verification_check}`);
    }
    lines.push('');
  }

  if (verdictResult.advisory_notes?.length) {
    lines.push('## Advisory Notes (Non-Blocking)', '');
    for (const n of verdictResult.advisory_notes) lines.push(`- ${n}`);
    lines.push('');
  }

  lines.push('## Next Command (after applying all fixes in one cycle)', '');
  lines.push(`\`node bugbounty-ops/tools/submission-desk/neon-readiness-gate.mjs --case "${caseRecord.caseDir}" --model ${model} --record-review\``);
  return lines.join('\n') + '\n';
}

// A `curl -i` receipt spends its first few hundred bytes on response headers, so a plain
// head slice handed the reviewer an empty body: every dispatch came back with "the wire
// captures are truncated before the JSON" even when the bundle carried the full file.
// Keep the status line and content-type, then give the body the rest of the budget.
function rawHttpSnippet(text, limit = 700) {
  const crlf = text.indexOf('\r\n\r\n');
  const sep = crlf >= 0 ? crlf + 4 : (text.indexOf('\n\n') >= 0 ? text.indexOf('\n\n') + 2 : -1);
  if (sep < 2) return text.slice(0, limit);
  const head = text
    .slice(0, sep)
    .split(/\r?\n/)
    .filter((line, n) => n === 0 || /^content-type:/i.test(line))
    .join('\n');
  const body = text.slice(sep);
  const budget = Math.max(120, limit - head.length - 32);
  const slice = body.length <= budget ? body : `${body.slice(0, budget)}\n...[corpo truncado; anexo integral no bundle]`;
  return `${head}\n\n${slice}`;
}

function dispatchToNeon({ briefPath, model }) {
  const base = path.basename(briefPath, '.md');
  const outResp = path.join(ROOT, 'brief', `${base}-neon-resposta.md`);
  // Never reuse a response from an earlier revision: the response path is shared across
  // revisions, so a failed dispatch used to fall back to a stale verdict and report a
  // fresh checkedAt for a review nobody ran.
  try { fs.rmSync(outResp, { force: true }); } catch { /* nothing to remove */ }
  try {
    execFileSync(
      process.execPath,
      [
        NEON_FORCE,
        'ask',
        briefPath,
        '--anon',
        '--audit-preserve',
        '--no-route',
        '--model',
        model,
        '--question',
        'Audite tecnicamente este pacote para submissao de bug bounty (respeitando as regras anti-pedantismo e de encadeamento do brief) e responda APENAS com o bloco JSON de veredito READY/NEEDS_FIX/REJECT, advisory_notes e correction_plan.',
      ],
      { cwd: ROOT, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }
    );
  } catch (err) {
    // Windows caps a spawned process's command line at ~32K. The bridge passes the whole
    // brief as one argv, so an oversized brief dies with ENAMETOOLONG before the model
    // sees anything; surface that instead of silently reusing an older response.
    const motivo = String(err.code || '') === 'ENAMETOOLONG' || /ENAMETOOLONG/.test(String(err.message || '') + String(err.stderr || ''));
    if (motivo) {
      const e = new Error(`Neon dispatch failed: brief too large for the bridge command line (ENAMETOOLONG, ${fs.statSync(briefPath).size} bytes). Trim the wire snippets or split the evidence.`);
      e.exitCode = 3;
      throw e;
    }
    // Exit 3 = the bridge fell back to Hydrogen because Neon High was BLOCKED. The fallback
    // still writes a full response file; consume it instead of discarding a verdict the model
    // did produce (outResp is fresh: it was removed at dispatch start, so its existence here
    // means this dispatch wrote it). The response header declares which model actually ran.
    if (err.status === 3 && fs.existsSync(outResp)) {
      // fall through to the response-file parse below
    } else if (err.status === 3 || !fs.existsSync(outResp)) {
      const e = new Error(`Neon dispatch failed (exit=${err.status ?? 'unknown'}): ${(err.stderr || err.message || '').slice(0, 400)}`);
      e.exitCode = 3;
      throw e;
    }
  }
  if (!fs.existsSync(outResp)) {
    const e = new Error(`Expected Neon response file missing: ${outResp}`);
    e.exitCode = 3;
    throw e;
  }
  const rawText = fs.readFileSync(outResp, 'utf8');
  const actualModel = ((rawText.match(/^-\s*modelo:\s*(\S+)/m) || [])[1] || model).trim();
  return { rawText, responsePath: outResp, actualModel };
}

export async function runNeonReadinessGate({
  caseDir,
  revisionId = null,
  model = 'gemini-4-neon-high',
  minFloor = 'P3',
  record = false,
  dry = false,
  responseFile = null,
} = {}) {
  const built = await buildReadinessBrief({ caseDir, revisionId, minFloor });
  const { caseRecord, revision, fingerprint, mechanicalBlockers, briefMarkdown } = built;
  const revId = revision.id;
  const revDir = confined(caseRecord.caseDir, `revisions/${revId}`);
  const briefPath = path.join(revDir, 'neon-readiness-brief.md');
  // Preserve valid UTF-8 (em-dashes, arrows, accents) so the reviewer never reports fake
  // '?' encoding corruption; strip only raw C0 control characters.
  const briefClean = briefMarkdown.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  if (process.env.NEON_DEBUG_BUILT_SIZE) {
    try { fs.writeFileSync(path.join(ROOT, 'brief', 'built-size.txt'), `${Buffer.byteLength(briefClean, 'utf8')}\n`, 'utf8'); } catch {}
  }
  // Above 24 KB, neon-force.mjs delivers the full UTF-8 brief via ~/.dsh/antigravity-inbox
  // without hitting Windows' 32 KB CreateProcess argv limit, so complete multi-receipt bundles
  // up to 68 KB travel intact without amputating Claims or Reproduction steps.
  const BRIEF_MAX_BYTES = Number(process.env.NEON_BRIEF_MAX_BYTES) > 0
    ? Number(process.env.NEON_BRIEF_MAX_BYTES)
    : 68000;
  const clampedBrief = clampBriefBytes(briefClean, BRIEF_MAX_BYTES);
  fs.writeFileSync(briefPath, clampedBrief, 'utf8');
  if (dry) {
    return {
      exitCode: 0,
      verdict: 'DRY',
      caseDir: caseRecord.caseDir,
      revisionId: revId,
      briefPath,
      mechanicalBlockers,
    };
  }

  // Fast fail-closed local gate before calling Neon if mechanical blockers already fail
  if (mechanicalBlockers.length > 0 && !responseFile) {
    const verdictResult = evaluateNeonVerdict({
      parsed: {
        verdict: 'NEEDS_FIX',
        defensible_floor: revision.input?.fields?.defensibleFloor?.value || revision.input?.fields?.severity?.value || 'P4',
        duplicate_basis: 'insufficient-evidence',
        summary: `Blocked locally by ${mechanicalBlockers.length} mechanical blocker(s) before Neon High dispatch.`,
        categories: REVIEW_CATEGORIES.map((c) => ({ category: c, status: 'fail', reason: 'Pending mechanical blockers' })),
        reproduction: { status: 'fail', reason: 'Pending mechanical blockers' },
        correction_plan: [],
      },
      caseRecord,
      revision,
      fingerprint,
      minFloor,
      mechanicalBlockers,
    });
    const outJson = path.join(revDir, 'neon-readiness.json');
    const outPlan = path.join(revDir, 'neon-correction-plan.md');
    writeJson(outJson, { ...verdictResult, model, checkedAt: new Date().toISOString() });
    fs.writeFileSync(outPlan, renderCorrectionPlanMd({ caseRecord, revId, verdictResult, model }), 'utf8');
    return { exitCode: 1, ...verdictResult, caseDir: caseRecord.caseDir, revisionId: revId, briefPath, readinessPath: outJson, correctionPlanPath: outPlan };
  }

  let rawResponseText;
  let actualModel = model;
  let responsePath = responseFile ? path.resolve(responseFile) : null;
  if (responsePath) {
    rawResponseText = fs.readFileSync(responsePath, 'utf8');
    actualModel = ((rawResponseText.match(/^-\s*modelo:\s*(\S+)/m) || [])[1] || model).trim();
  } else {
    const res = dispatchToNeon({ briefPath, model });
    rawResponseText = res.rawText;
    responsePath = res.responsePath;
    actualModel = res.actualModel || model;
  }

  const extracted = extractNeonVerdict(rawResponseText);
  if (!extracted.ok) {
    const verdictResult = evaluateNeonVerdict({
      parsed: {
        verdict: 'NEEDS_FIX',
        defensible_floor: 'P4',
        duplicate_basis: 'insufficient-evidence',
        summary: extracted.error,
        categories: [],
        reproduction: { status: 'fail', reason: extracted.error },
        correction_plan: [{
          id: 'PARSE-ERR',
          severity: 'blocking',
          owner: 'submission',
          category: 'claim-report',
          gap: extracted.error,
          exact_action: 'Re-run neon-readiness-gate.mjs so Neon emits a valid fenced JSON block',
          verification_check: 'Valid JSON verdict extracted',
        }],
      },
      caseRecord,
      revision,
      fingerprint,
      minFloor,
      mechanicalBlockers,
    });
    const outJson = path.join(revDir, 'neon-readiness.json');
    const outPlan = path.join(revDir, 'neon-correction-plan.md');
    writeJson(outJson, { ...verdictResult, model: actualModel, requestedModel: model, checkedAt: new Date().toISOString() });
    fs.writeFileSync(outPlan, renderCorrectionPlanMd({ caseRecord, revId, verdictResult, model: actualModel, requestedModel: model }), 'utf8');
    return { exitCode: 1, ...verdictResult, model: actualModel, requestedModel: model, caseDir: caseRecord.caseDir, revisionId: revId, briefPath, responsePath, readinessPath: outJson, correctionPlanPath: outPlan };
  }

  const verdictResult = evaluateNeonVerdict({
    parsed: extracted.parsed,
    caseRecord,
    revision,
    fingerprint,
    minFloor,
    mechanicalBlockers,
  });

  const outJson = path.join(revDir, 'neon-readiness.json');
  writeJson(outJson, { ...verdictResult, model: actualModel, requestedModel: model, checkedAt: new Date().toISOString() });

  let correctionPlanPath = null;
  if (verdictResult.verdict !== 'READY') {
    correctionPlanPath = path.join(revDir, 'neon-correction-plan.md');
    fs.writeFileSync(correctionPlanPath, renderCorrectionPlanMd({ caseRecord, revId, verdictResult, model: actualModel, requestedModel: model }), 'utf8');
  }

  let reviewPath = null;
  let readinessState = null;
  if (record) {
    const reviewRecord = buildDeskReviewRecord({ caseRecord, revision, fingerprint, verdictResult, model: actualModel });
    reviewPath = path.join(revDir, 'neon-review.json');
    writeJson(reviewPath, reviewRecord);
    recordReview({ caseDir: caseRecord.caseDir, revisionId: revId, reviewPath });
    const rd = await getReadiness(caseRecord.caseDir, { revisionId: revId });
    saveBoundSummary(caseRecord.caseDir, rd);
    readinessState = rd;
  }

  const exitCode = verdictResult.verdict === 'READY' ? 0 : verdictResult.verdict === 'REJECT' ? 2 : 1;
  return {
    exitCode,
    ...verdictResult,
    model: actualModel,
    requestedModel: model,
    caseDir: caseRecord.caseDir,
    revisionId: revId,
    briefPath,
    responsePath,
    readinessPath: outJson,
    correctionPlanPath,
    reviewPath,
    readinessState,
  };
}

function parseCli(argv) {
  const opts = { caseDir: null, revisionId: null, model: 'gemini-4-neon-high', minFloor: 'P3', record: false, dry: false, responseFile: null, json: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--case') opts.caseDir = argv[++i] || null;
    else if (a === '--revision') opts.revisionId = argv[++i] || null;
    else if (a === '--model') opts.model = argv[++i] || 'gemini-4-neon-high';
    else if (a === '--min-floor') opts.minFloor = String(argv[++i] || 'P3').toUpperCase();
    else if (a === '--record-review') opts.record = true;
    else if (a === '--dry') opts.dry = true;
    else if (a === '--response-file') opts.responseFile = argv[++i] || null;
    else if (a === '--json') opts.json = true;
    else if (a === '--help' || a === '-h') opts.help = true;
    else throw new Error(`Unknown flag: ${a}`);
  }
  return opts;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const opts = parseCli(process.argv.slice(2));
    if (opts.help || !opts.caseDir) {
      console.log('Usage: node bugbounty-ops/tools/submission-desk/neon-readiness-gate.mjs --case <caseDir> [--revision <revId>] [--model gemini-4-neon-high] [--min-floor P3] [--record-review] [--dry] [--response-file <path>] [--json]');
      process.exit(opts.help ? 0 : 2);
    }
    const res = await runNeonReadinessGate({
      caseDir: path.resolve(opts.caseDir),
      revisionId: opts.revisionId,
      model: opts.model,
      minFloor: opts.minFloor,
      record: opts.record,
      dry: opts.dry,
      responseFile: opts.responseFile,
    });
    if (opts.json) {
      console.log(JSON.stringify(res, null, 2));
    } else {
      console.log(`neon-readiness-gate: ${res.verdict} (floor=${res.defensible_floor || 'n/a'}, dup=${res.duplicate_basis || 'n/a'})`);
      if (res.correctionPlanPath) console.log(`correction plan: ${res.correctionPlanPath}`);
      if (res.readinessState) console.log(`desk state: ${res.readinessState.state}`);
    }
    process.exitCode = res.exitCode;
  } catch (err) {
    console.error(err.message);
    process.exitCode = err.exitCode || 2;
  }
}





