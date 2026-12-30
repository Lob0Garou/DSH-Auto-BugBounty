import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

export function readSpec(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
}

export function executableSpec(specOrFile) {
  const spec = typeof specOrFile === 'string' ? readSpec(specOrFile) : specOrFile;
  return Boolean(spec && !spec.blocked_reason && !spec.needs_control && !spec.evidence_missing
    && !spec.out_of_scope?.length && Array.isArray(spec.steps) && spec.steps.length);
}

// Anonymous requests need no registered account; repeated roles count once.
export function specIdentityCount(specOrFile) {
  const spec = typeof specOrFile === 'string' ? readSpec(specOrFile) : specOrFile;
  if (!spec || !Array.isArray(spec.steps)) return null;
  const roles = new Set();
  for (const step of spec.steps.flatMap((step) => Array.isArray(step.parallel) ? step.parallel : [step])) {
    const role = step.identity || 'anon';
    if (role !== 'anon') roles.add(role);
  }
  return roles.size;
}

export function ensureAnonymousFixture(spec, campaignsDir) {
  if (!spec.steps.some((step) => step.identity === 'anon')) return null;
  if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(spec.program || '')) throw new Error('invalid anonymous fixture program');
  const dir = path.join(campaignsDir, `${spec.program}.identities`);
  const file = path.join(dir, 'anon.json');
  fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(file)) fs.writeFileSync(file, JSON.stringify({ role: 'anon', kind: 'static', headers: {} }) + '\n', { flag: 'wx' });
  return file;
}

export function quarantineSpecStubs(specsDir) {
  if (!fs.existsSync(specsDir)) return [];
  const root = fs.realpathSync(specsDir);
  const destination = path.join(root, 'pauta');
  if (fs.existsSync(destination) && fs.realpathSync(destination) !== destination) throw new Error('pauta destination redirects outside the spec directory');
  const moved = [];
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    if (!entry.isFile() || !/^replay-.*\.json$/i.test(entry.name)) continue;
    const from = path.join(root, entry.name), spec = readSpec(from);
    if (!spec || executableSpec(spec)) continue;
    const bytes = fs.readFileSync(from);
    fs.mkdirSync(destination, { recursive: true });
    let to = path.join(destination, entry.name);
    let suffix = 0;
    while (fs.existsSync(to)) {
      const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
      to = path.join(destination, `${entry.name.slice(0, -5)}.${hash}.${++suffix}.json`);
    }
    // Both resolved endpoints are immediate descendants of the named spec directory.
    fs.renameSync(from, to);
    moved.push({ from, to });
  }
  return moved;
}

export function specStamp(file) {
  try { return `sha256:${createHash('sha256').update(fs.readFileSync(file)).digest('hex')}`; } catch { return null; }
}

export function pendingSpecs(files, judged = {}) {
  return files.filter(executableSpec).filter((file) => {
    const record = judged[path.basename(file)];
    if (!['proven', 'not-vulnerable', 'not-proven', 'rejected', 'inconclusive'].includes(record?.verdict)) return true;
    const old = record.stamp;
    if (old === specStamp(file)) return false;
    // Honor existing checkpoints while upgrading future judgments to content hashes.
    try { return old !== `${file}:${fs.statSync(file).mtimeMs}`; } catch { return false; }
  });
}
