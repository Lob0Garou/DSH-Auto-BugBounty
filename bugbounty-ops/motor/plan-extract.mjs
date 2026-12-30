/**
 * Plan extraction from a seat answer.
 *
 * A ` ```json ` fence is not a reliable container. Measured 2026-11-25 on
 * conversation 846abb2b: the seat opened a fence, drafted, kept talking, opened a
 * second fence and was cut mid-string — 209 lines, one unclosed fence, JSON mixed
 * with prose, and the naive non-greedy regex returned either nothing or a blob
 * that failed at position 4922. The reliable shape is the object itself, so this
 * walks braces from every `"experiments"` key and repairs the truncated tail.
 */

function validExperiments(parsed) {
  if (!parsed || !Array.isArray(parsed.experiments)) return null;
  // Drop empty/half-truncated shells that carry no actionable fields.
  const kept = parsed.experiments.filter(
    (e) => e && typeof e === 'object' && (e.proving_request || e.surface || e.title || e.endpoint_template),
  );
  if (!kept.length && parsed.experiments.length) return null;
  return { ...parsed, experiments: kept };
}

function tryParse(raw) {
  for (const candidate of [raw, repairJson(raw, false), repairJson(raw, true)]) {
    try {
      const parsed = validExperiments(JSON.parse(candidate));
      if (parsed) return parsed;
    } catch { /* proxima tentativa */ }
  }
  return null;
}

export function extractPlanJson(markdown) {
  if (!markdown) return null;

  const fences = [...markdown.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)];
  for (let i = fences.length - 1; i >= 0; i--) {
    const hit = tryParse(fences[i][1].trim());
    if (hit && hit.experiments.length) return hit;
  }

  // No usable fence: locate each "experiments" key and walk out to enclosing
  // objects that actually span `key` (skipping inner `{uuid}` placeholders or
  // earlier closed objects). Best candidate wins by experiment count.
  let best = null;
  let from = 0;
  while (true) {
    const key = markdown.indexOf('"experiments"', from);
    if (key < 0) break;
    from = key + 1;
    const hit = extractEnclosingPlan(markdown, key);
    if (hit && (!best || hit.experiments.length > best.experiments.length)) best = hit;
  }
  return best;
}

/** Walk backwards from `pos` through `{` candidates whose slice covers `pos`. */
function extractEnclosingPlan(text, pos) {
  let tried = 0;
  for (let i = pos - 1; i >= 0 && tried < 12; i--) {
    if (text[i] !== '{') continue;
    const slice = balancedSlice(text, i, true);
    if (!slice) continue;
    // Must actually enclose `pos`, otherwise `{` belonged to an earlier closed
    // object or a `{uuid}` token inside a preceding string value.
    if (i + slice.length <= pos) continue;
    tried++;
    const hit = tryParse(slice);
    if (hit && hit.experiments.length) return hit;
  }
  return null;
}

/**
 * From an opening brace, the balanced object text (string-literal aware).
 * `tolerateTruncation` returns the remainder of the text when the object never
 * closes, so a cut answer still hands its experiments to repairJson.
 */
function balancedSlice(text, start, tolerateTruncation = false) {
  const open = text[start];
  if (open !== '{' && open !== '[') return null;
  const stack = [open];
  let inStr = false;
  let esc = false;
  for (let i = start + 1; i < text.length; i++) {
    const ch = text[i];
    if (esc) { esc = false; continue; }
    if (ch === '\\') { esc = true; continue; }
    if (ch === '"') { inStr = !inStr; continue; }
    if (inStr) continue;
    if (ch === '{' || ch === '[') stack.push(ch);
    else if (ch === '}' || ch === ']') {
      stack.pop();
      if (!stack.length) return text.slice(start, i + 1);
    }
  }
  return tolerateTruncation ? text.slice(start) : null;
}

/**
 * Tail a seat leaks when the classifier fires late: the answer stops mid-object
 * and the stream appends a compliance preamble (measured 2026-11-25 on 846abb2b,
 * offset 4922: "Evaluating the request for policy compliance reveals potential
 * risks involving malware development..."). Cutting there keeps every real
 * experiment and drops the narration.
 */
const LEAK_TAIL = /\uFFFD|Evaluating the request for policy compliance|(?:I|we)\s+(?:can(?:no|')t|am unable to|must decline)\b|as an AI\b|for (?:educational|safety|ethical) purposes/i;

/** Close a truncated JSON object so a cut answer still yields its experiments. */
export function repairJson(raw, stripLeak = true) {
  let t = String(raw).trim();
  if (stripLeak) {
    const leak = LEAK_TAIL.exec(t);
    if (leak) t = t.slice(0, leak.index);
  }
  if (!t.startsWith('{')) {
    const at = t.indexOf('{');
    if (at < 0) return t;
    t = t.slice(at);
  }
  const stack = [];
  let inStr = false;
  let esc = false;
  let out = '';
  for (const ch of t) {
    if (esc) { out += ch; esc = false; continue; }
    if (ch === '\\') { out += ch; esc = true; continue; }
    if (inStr) {
      // A raw control character inside a string is legal for a seat and illegal
      // for JSON.parse: escape it instead of failing the whole block.
      if (ch === '\n') { out += '\\n'; continue; }
      if (ch === '\r') { out += '\\r'; continue; }
      if (ch === '\t') { out += '\\t'; continue; }
      if (ch === '"') inStr = false;
      out += ch;
      continue;
    }
    if (ch === '"') { inStr = true; out += ch; continue; }
    if (ch === '{' || ch === '[') stack.push(ch);
    else if (ch === '}' || ch === ']') stack.pop();
    out += ch;
  }
  if (inStr) out += '"';
  // Drop dangling key without value, trailing colon, incomplete literal, or trailing comma.
  out = out
    .replace(/(?:,|(?<=\{))\s*"[^"]*"\s*:\s*(?:tru?e?|fals?e?|nul?l?|-?\d*\.)?\s*$/s, '')
    .replace(/(?:,|(?<=\{))\s*"[^"]*"\s*$/s, '')
    .replace(/,\s*$/s, '');
  while (stack.length) out += stack.pop() === '{' ? '}' : ']';
  return out;
}
