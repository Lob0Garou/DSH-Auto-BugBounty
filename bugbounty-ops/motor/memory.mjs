// bugbounty-ops/motor/memory.mjs
// Learning memory for the bug bounty engine. Every campaign leaves one lesson
// line — what was tried, which barrier it hit, which door opened, whether it
// paid — and may promote a reusable winner line. query ranks both by feature
// overlap so the next campaign seeds its hypotheses with past winners first.
//
//   memory.mjs record  --campaign --target --platform --features --chain
//                      --barrier --door --outcome [--bounty N] [--novel]
//   memory.mjs promote --campaign --target --features --chain
//                      --payload-pattern --barrier-door-map [--bounty N] [--novel]
//   memory.mjs query   --features a,b [--limit N]
//
// MOTOR_MEMORY_DIR overrides the memory directory (default: ./memory next to this file).
// Exit codes: 0 ok · 1 invalid argument · 2 unreadable memory file.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const memoryDir = process.env.MOTOR_MEMORY_DIR || path.join(here, 'memory');
const lessonsPath = path.join(memoryDir, 'lessons.jsonl');
const winnersPath = path.join(memoryDir, 'winners.jsonl');

const OUTCOMES = new Set(['paid', 'refuted', 'duplicate', 'rejected']);
const BOOLEAN_FLAGS = new Set(['novel']);

class UsageError extends Error {}
class MemoryError extends Error {}

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith('--')) throw new UsageError(`unexpected argument "${token}"`);
    const key = token.slice(2);
    if (BOOLEAN_FLAGS.has(key)) {
      args[key] = true;
      continue;
    }
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) throw new UsageError(`--${key} requires a value`);
    args[key] = next;
    i++;
  }
  return args;
}

function requireFlags(args, names) {
  const missing = names.filter((name) => args[name] === undefined || args[name] === '');
  if (missing.length) throw new UsageError(`missing required flag(s): ${missing.map((n) => `--${n}`).join(', ')}`);
}

// Comma-separated flag -> trimmed token list.
function list(value) {
  return value.split(',').map((token) => token.trim()).filter(Boolean);
}

function featureList(value, flag) {
  const features = list(value);
  if (features.length === 0) throw new UsageError(`${flag} needs at least one feature`);
  return features;
}

function parseBounty(args) {
  if (args.bounty === undefined) return null;
  const bounty = Number(args.bounty);
  if (!Number.isFinite(bounty) || bounty < 0) throw new UsageError('--bounty must be a non-negative number');
  return bounty;
}

// "k=v,k2=v2" -> { k: 'v', k2: 'v2' }. Values may contain '='.
function parseMap(value) {
  const map = {};
  for (const pair of value.split(',')) {
    const entry = pair.trim();
    if (!entry) continue;
    const eq = entry.indexOf('=');
    if (eq <= 0) throw new UsageError(`--barrier-door-map expects k=v pairs, got "${entry}"`);
    map[entry.slice(0, eq).trim()] = entry.slice(eq + 1).trim();
  }
  if (Object.keys(map).length === 0) throw new UsageError('--barrier-door-map is empty');
  return map;
}

// Missing file means no memory yet, not an error. Malformed content is exit 2.
function readJsonl(file) {
  if (!fs.existsSync(file)) return [];
  let raw;
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch (e) {
    throw new MemoryError(`cannot read ${file}: ${e.message}`);
  }
  const rows = [];
  raw.split('\n').forEach((line, index) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      rows.push(JSON.parse(trimmed));
    } catch {
      throw new MemoryError(`malformed JSON at ${file}:${index + 1}`);
    }
  });
  return rows;
}

function appendJsonl(file, row) {
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.appendFileSync(file, JSON.stringify(row) + '\n', 'utf8');
  } catch (e) {
    throw new MemoryError(`cannot write ${file}: ${e.message}`);
  }
}

// Jaccard index over two feature sets.
function overlap(left, right) {
  const a = new Set(left);
  const b = new Set(right);
  let intersection = 0;
  for (const feature of a) if (b.has(feature)) intersection++;
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function cmdRecord(args) {
  requireFlags(args, ['campaign', 'target', 'platform', 'features', 'chain', 'barrier', 'door', 'outcome']);
  if (!OUTCOMES.has(args.outcome)) {
    throw new UsageError(`--outcome must be one of ${[...OUTCOMES].join('|')}, got "${args.outcome}"`);
  }
  const row = {
    campaign: args.campaign,
    target: args.target,
    platform: args.platform,
    profile_features: featureList(args.features, '--features'),
    chain: list(args.chain),
    barrier: args.barrier,
    door: args.door,
    outcome: args.outcome,
    bounty: parseBounty(args),
    novel: args.novel === true,
    recordedAt: new Date().toISOString(),
  };
  appendJsonl(lessonsPath, row);
  console.error(`lesson recorded: ${row.campaign}/${row.target} → ${lessonsPath}`);
  return 0;
}

function cmdPromote(args) {
  requireFlags(args, ['campaign', 'target', 'features', 'chain', 'payload-pattern', 'barrier-door-map']);
  const row = {
    fingerprint: featureList(args.features, '--features'),
    chain: list(args.chain),
    payload_pattern: args['payload-pattern'],
    barrier_door_map: parseMap(args['barrier-door-map']),
    weight: args.novel === true ? 2 : 1,
    novel: args.novel === true,
    source_campaign: args.campaign,
    source_target: args.target,
    bounty: parseBounty(args),
    recordedAt: new Date().toISOString(),
  };
  appendJsonl(winnersPath, row);
  console.error(`winner promoted: ${row.source_campaign}/${row.source_target} (weight ${row.weight}) → ${winnersPath}`);
  return 0;
}

function cmdQuery(args) {
  requireFlags(args, ['features']);
  const features = featureList(args.features, '--features');
  const limit = args.limit === undefined ? 10 : Number(args.limit);
  if (!Number.isInteger(limit) || limit < 0) throw new UsageError('--limit must be a non-negative integer');

  const byScore = (a, b) => b.score - a.score;
  const winners = readJsonl(winnersPath).map((row) => ({
    kind: 'winner',
    score: (Number(row.weight) || 0) * overlap(row.fingerprint ?? [], features),
    row,
  }));
  const lessons = readJsonl(lessonsPath).map((row) => ({
    kind: 'lesson',
    score: overlap(row.profile_features ?? [], features),
    row,
  }));

  // Winners first, then everything that was not refuted, then refuted — each
  // tier ordered by score. Array#sort is stable, so ties keep file order.
  const ranked = [
    ...winners.sort(byScore),
    ...lessons.filter((entry) => entry.row.outcome !== 'refuted').sort(byScore),
    ...lessons.filter((entry) => entry.row.outcome === 'refuted').sort(byScore),
  ].slice(0, limit);

  const lines = ranked.map(({ kind, score, row }) => JSON.stringify({ kind, score, ...row }));
  if (lines.length) process.stdout.write(lines.join('\n') + '\n');
  return 0;
}

function main(argv) {
  const [cmd, ...rest] = argv;
  const actions = { record: cmdRecord, promote: cmdPromote, query: cmdQuery };
  if (!actions[cmd]) {
    console.error('usage: memory.mjs record|promote|query [flags]');
    return 1;
  }
  try {
    return actions[cmd](parseArgs(rest));
  } catch (e) {
    if (e instanceof UsageError) {
      console.error(`invalid argument: ${e.message}`);
      return 1;
    }
    if (e instanceof MemoryError) {
      console.error(`memory error: ${e.message}`);
      return 2;
    }
    throw e;
  }
}

process.exitCode = main(process.argv.slice(2));
