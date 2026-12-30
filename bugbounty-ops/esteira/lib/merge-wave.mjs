import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { classOf } from './bridge.mjs';

const hash = (value) => createHash('sha256').update(value).digest('hex');
const normalized = (value) => String(value ?? '').normalize('NFKD').replace(/\p{M}/gu, '')
  .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const titleOf = (row) => row.titulo ?? row.probe ?? row.fato ?? row.title ?? '';
const receiptName = (value) => String(value ?? '').replace(/\\/g, '/').replace(/\/+$/, '');

export function waveIdentity(target, title, receipt = '') {
  return hash(JSON.stringify([normalized(target), normalized(title), receiptName(receipt)]));
}

function readLedger(file) {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, 'utf8').split(/\r?\n/).filter((line) => line.trim()).map((line, index) => {
    try { return JSON.parse(line); }
    catch { throw new Error(`Invalid JSONL in ${path.basename(file)} at line ${index + 1}`); }
  });
}

function contained(base, candidate) {
  const relative = path.relative(base, candidate);
  return relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

/** Read existing evidence only. Specialist prose is never manufactured into a receipt. */
export function inspectWaveReceipt(receipt, stateDirs) {
  const relative = receiptName(receipt);
  if (!relative || path.isAbsolute(relative) || /^[a-z]:/i.test(relative)) return null;
  for (const state of stateDirs) {
    const candidate = path.resolve(state, relative);
    if (!contained(path.resolve(state), candidate)) continue;
    try {
      const realState = fs.realpathSync(state);
      const realDir = fs.realpathSync(candidate);
      if (!contained(realState, realDir)) continue;
      const requestFile = path.join(realDir, 'request.txt');
      const responseFile = path.join(realDir, 'response.txt');
      if (![requestFile, responseFile].every((file) => contained(realState, fs.realpathSync(file)))) continue;
      const request = fs.readFileSync(requestFile, 'utf8');
      const response = fs.readFileSync(responseFile, 'utf8');
      // Require an actual command/request and a captured HTTP status, not code/config descriptions.
      const requestObserved = /(?:^|\n)\s*(?:GET|HEAD|POST|PUT|PATCH|DELETE|OPTIONS)\s+(?:https?:\/\/\S+|\/\S*)/i.test(request)
        || /\bcurl(?:\.exe)?\s[^\n]*https?:\/\/\S+/i.test(request)
        || /\b(?:Invoke-WebRequest|Invoke-RestMethod)\b[^\n]*https?:\/\/\S+/i.test(request);
      if (!requestObserved || !/(?:^|\n)\s*HTTP\/\d(?:\.\d)?\s+[1-5]\d\d\b/i.test(response)) continue;
      return { receipt: relative, digest: hash(`${request}\u0000${response}`) };
    } catch { /* Missing or unreadable evidence remains unverified. */ }
  }
  return null;
}

function nextId(rows, prefix) {
  return `${prefix}-${String(rows.reduce((max, row) => {
    const match = new RegExp(`^${prefix}-(\\d+)$`).exec(String(row.id));
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0) + 1).padStart(2, '0')}`;
}

function targetOf(finding, existing, slug) {
  if (finding.alvo || finding.target) return String(finding.alvo || finding.target);
  if (existing?.alvo) return existing.alvo;
  const url = String(finding.request || finding.evidence || '').match(/https?:\/\/[^\s'"<>),]+/i)?.[0];
  if (url) { try { return new URL(url).hostname; } catch { /* Keep the program as the fallback. */ } }
  return slug;
}

/** Merge an entire wave after parsing it, preserving existing state and operator next actions. */
export function mergeWave({ engagementDir, files, lock, slug, wave = 0, dryRun = false, receiptDirs = [] }) {
  if (lock?.mode !== 'inherit-chat' && (!lock?.provider || !lock?.model)) throw new Error('A provider/model lock is required');
  if (!Array.isArray(files) || files.length === 0) throw new Error('No wave JSON files found');
  const stateDir = path.join(engagementDir, 'state');
  const names = ['hypotheses', 'findings', 'intel'];
  const ledgers = Object.fromEntries(names.map((name) => [name, readLedger(path.join(stateDir, `${name}.jsonl`))]));
  const originalLengths = Object.fromEntries(names.map((name) => [name, ledgers[name].length]));
  const specs = files.map((file) => {
    let spec;
    try { spec = JSON.parse(fs.readFileSync(file, 'utf8')); }
    catch { throw new Error(`Invalid wave JSON: ${path.basename(file)}`); }
    if (!spec || !Array.isArray(spec.findings) || (spec.dead_ends != null && !Array.isArray(spec.dead_ends))) {
      throw new Error(`Invalid wave structure: ${path.basename(file)}`);
    }
    return spec;
  });
  const result = { files: files.length, refused: 0, refusals: [], skipped: 0, added: { hypotheses: 0, findings: 0, intel: 0 }, dryRun };
  const allRows = () => names.flatMap((name) => ledgers[name]);
  const keys = new Set(allRows().map((row) => row.merge_key || waveIdentity(row.alvo, titleOf(row), row.receipt)));

  for (const spec of specs) {
    const model = typeof spec.model === 'string' ? spec.model.trim() : '';
    const routeOk = spec.route === 'external-manual'
      || (lock.mode === 'inherit-chat' ? spec.route === 'inherit-chat' : spec.provider === lock.provider && spec.model === lock.model);
    if (!model || !routeOk) { result.refused++; continue; }
    if (spec.wave != null && Number(spec.wave) !== Number(wave)) throw new Error('Wave number does not match the selected wave');
    const originBase = `wave${wave}/${spec.specialist || 'unknown'}`;
    const originPrefix = `${originBase} [model=`;
    const origin = `${originPrefix}${JSON.stringify(model)}]`;
    const sameOrigin = (row) => row.origem === originBase
      || (typeof row.origem === 'string' && row.origem.startsWith(originPrefix));
    const append = (collection, row, prefix) => {
      const key = waveIdentity(row.alvo, titleOf(row), row.receipt);
      if (keys.has(key)) { result.skipped++; return; }
      ledgers[collection].push({ id: nextId(ledgers[collection], prefix), ...row, merge_key: key });
      keys.add(key);
      result.added[collection]++;
    };

    for (const finding of spec.findings) {
      if (finding?.blocked_reason) {
        const label = finding.angle_id || finding.title || origin;
        result.refused++;
        result.refusals.push({ reason: `Ângulo ${label} recusado: campo blocked_reason declarado` });
        continue;
      }
      if (!finding || typeof finding !== 'object' || !String(finding.title || '').trim()) throw new Error('A wave finding requires a title');
      const title = finding.title;
      // Old ledgers predate merge_key and used a generic target. Reuse their receipt and target.
      const old = allRows().find((row) => sameOrigin(row) && normalized(titleOf(row)) === normalized(title)
        && (!(finding.alvo || finding.target) || normalized(row.alvo) === normalized(finding.alvo || finding.target)));
      const target = targetOf(finding, old, slug);
      const receipt = receiptName(finding.receipt ?? old?.receipt);
      const observed = inspectWaveReceipt(receipt, [stateDir, ...receiptDirs]);
      const intel = ['intel', 'fact', 'documentation', 'surface'].includes(finding.kind) || finding.vulnerability === false
        || (spec.specialist === 'intel' && finding.confidence === 'CONFIRMED');
      const refutation = !intel && (spec.specialist === 'killer' || finding.kind === 'refutation'
        || /^morta$/i.test(String(finding.verdict || finding.veredito || '')));
      const documented = intel && (/https?:\/\//i.test(String(finding.evidence ?? finding.source_url ?? '')) || Boolean(observed));
      const level = intel ? (documented ? 'DOCUMENTADO' : 'NAO-VERIFICADO')
        : observed && finding.confidence === 'CONFIRMED' && !refutation ? 'REPRODUZIDO' : 'NAO-VERIFICADO';
      const angle = Object.fromEntries(['angle_id', 'surface', 'endpoint', 'evidence_refs', 'prior_dead_ends', 'control',
        'stop_condition', 'priority_reason', 'proving_request', 'negative_request', 'positive_request',
        'expected_discriminator', 'affected_version', 'target_version']
        .filter((key) => finding[key] != null).map((key) => [key, finding[key]]));
      const common = { ...angle, alvo: target, nivel: level, receipt, origem: origin,
        ...(observed ? { receipt_digest: observed.digest } : {}) };
      const canonicalClass = finding.class ? (classOf({ class: finding.class }) || finding.class) : 'unknown';
      if (intel) {
        append('intel', { ...common, fato: title, detalhe: finding.claim || '',
          evidence: finding.evidence || finding.source_url || '', confidence: finding.confidence || 'UNVERIFIED',
          ...(finding.affected_version != null || finding.target_version != null || observed ? { source_verified: Boolean(observed) } : {}) }, 'I');
      } else if (refutation) {
        append('hypotheses', { ...common, probe: finding.proving_request || title, titulo: title,
          sinal: finding.claim || '', evidence: finding.evidence || '',
          class: canonicalClass, trilha: String(canonicalClass).toUpperCase(),
          veredito: 'MORTA', estado: 'MORTA',
          next_action: finding.next_action || finding.next_test || spec.next_test || 'Refuted by adversarial verification; reopen only with new discriminating evidence.',
          sev: finding.sev || 'P5', posicao: finding.posicao || 'INTERNET' }, 'H');
      } else if (level === 'REPRODUZIDO') {
        append('findings', { ...common, titulo: title, prova: finding.claim || '',
          sev: finding.sev || 'P4', eixo: String(canonicalClass).toUpperCase(),
          posicao: finding.posicao || 'INTERNET', confidence: 'CONFIRMADO' }, 'F');
      } else {
        append('hypotheses', { ...common, probe: title, sinal: finding.claim || '', evidence: finding.evidence || '',
          class: canonicalClass, trilha: String(canonicalClass).toUpperCase(),
          veredito: 'NAO-VERIFICADO', estado: finding.estado || 'NAO-VERIFICADO',
          next_action: finding.next_action || finding.next_test || spec.next_test || 'Collect an authorized request/response receipt to test this hypothesis.',
          sev: finding.sev || 'P4', posicao: finding.posicao || 'INTERNET' }, 'H');
      }
    }
    for (const deadEnd of spec.dead_ends || []) {
      const text = typeof deadEnd === 'string' ? deadEnd : String(deadEnd?.title || deadEnd?.probe || deadEnd?.blocker_observed || '');
      if (!text.trim()) throw new Error('A dead end requires a description');
      const old = allRows().find((row) => sameOrigin(row) && row.class === 'dead-end'
        && normalized(row.probe) === normalized(text.slice(0, 200)));
      const extraDead = typeof deadEnd === 'object' && deadEnd ? Object.fromEntries(
        ['surface', 'blocker_observed', 'reopen_if'].filter((k) => deadEnd[k] != null).map((k) => [k, deadEnd[k]]),
      ) : {};
      append('hypotheses', { ...extraDead, alvo: (typeof deadEnd === 'object' && deadEnd?.alvo) || old?.alvo || slug, probe: old?.probe || text,
        class: 'dead-end', trilha: 'DESCARTE', sinal: text, nivel: 'NAO-VERIFICADO', veredito: 'MORTA',
        estado: 'MORTA', next_action: (typeof deadEnd === 'object' && (deadEnd.next_action || deadEnd.reopen_if))
          || 'Reopen only when new evidence changes the rejected premise.',
        receipt: (typeof deadEnd === 'object' && deadEnd?.receipt) || old?.receipt || '', origem: origin, sev: 'P5', posicao: 'INTERNET' }, 'H');
    }
  }

  // Append only new rows: existing records, decisions, and annotations remain byte-for-byte intact.
  if (!dryRun && Object.values(result.added).some(Boolean)) {
    fs.mkdirSync(stateDir, { recursive: true });
    for (const name of names) {
      const additions = ledgers[name].slice(originalLengths[name]);
      if (!additions.length) continue;
      const file = path.join(stateDir, `${name}.jsonl`);
      const needsNewline = fs.existsSync(file) && fs.statSync(file).size > 0 && !fs.readFileSync(file, 'utf8').endsWith('\n');
      fs.appendFileSync(file, (needsNewline ? '\n' : '') + additions.map((row) => JSON.stringify(row)).join('\n') + '\n');
    }
  }
  return result;
}
