// Observed shapes: {id, what, why, where, lesson}, {id, vetor, motivo, licao},
// and {id, date, axis, verdict, why, reopen}. Legacy aliases remain supported.
// The canonical shape is {id, surface, tested, measured, verdict, reopen_on, evidence}.
// Reopening is nullable. Lessons are neither measurements nor evidence.
// Rows without a recognized test or measurement belong in unparsed.

// The wave/engine writers emit {claim_tested, blocker_observed}; without those two
// aliases every row in a real dead-ends.jsonl normalised to null and the ledger slice
// told the model "Livro vazio para este alvo" while 140 closed doors sat on disk.
const TESTED = ['what', 'o_que_testou', 'tested', 'probe', 'vetor', 'claim_tested', 'hypothesis'];
const MEASURED = ['why', 'motivo', 'por_que_fechou', 'measured', 'sinal', 'blocker_observed', 'result'];
const SURFACE = ['surface', 'alvo', 'scope', 'host', 'url'];
const VERDICT = ['verdict', 'veredito', 'resultado', 'class'];
const REOPEN = ['reopen_on', 'reopen', 'reopen_if', 'next_action'];
const EVIDENCE = ['receipt', 'where', 'refs', 'evidence', 'evidence_refs'];

function firstString(row, keys) {
  for (const key of keys) {
    const value = row?.[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return null;
}

/**
 * @returns {{id:?string, surface:?string, tested:string, measured:string,
 *            verdict:?string, reopen_on:?string, evidence:?string}|null}
 */
export function normalizeDeadEnd(row) {
  if (!row || typeof row !== 'object' || Array.isArray(row)) return null;
  const tested = firstString(row, TESTED);
  const measured = firstString(row, MEASURED);
  if (!tested && !measured) return null;
  return {
    id: firstString(row, ['id']),
    surface: firstString(row, SURFACE),
    tested: tested ?? '',
    measured: measured ?? '',
    verdict: firstString(row, VERDICT),
    reopen_on: firstString(row, REOPEN),
    evidence: firstString(row, EVIDENCE),
  };
}

export function normalizeDeadEnds(rows = []) {
  const doors = [];
  const unparsed = [];
  for (const row of Array.isArray(rows) ? rows : []) {
    const door = normalizeDeadEnd(row);
    if (door) doors.push(door); else unparsed.push(row);
  }
  return { doors, unparsed };
}
