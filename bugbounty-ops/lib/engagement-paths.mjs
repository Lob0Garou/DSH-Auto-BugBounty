import fs from 'node:fs';
import path from 'node:path';

const SLUG_RE = /^[a-z0-9][a-z0-9._-]*$/i;

// New engagements live with the runner. Existing evidence remains readable in place.
// Historical directories can coexist during a gradual transition: the roots are
// returned in precedence order and every resolver walks them by filename, so a
// wave created in the canonical directory never hides the previous one in the
// legacy directory.
export function engagementRoots({ root = process.cwd(), estDir } = {}) {
  const est = path.resolve(estDir || path.join(root, 'bugbounty-ops', 'esteira'));
  return [path.join(est, 'engagements'), path.join(est, '..', 'engagements')].map((p) => path.resolve(p));
}

function safeSlug(slug) {
  if (typeof slug !== 'string' || !SLUG_RE.test(slug)) throw new Error('invalid engagement slug');
  return slug;
}

function resolveEnvEngagementDir(slug, allowEnv = true) {
  if (!allowEnv) return null;
  const envDir = process.env.ENGAGEMENT_DIR ? path.resolve(process.env.ENGAGEMENT_DIR) : null;
  if (!envDir || !fs.existsSync(envDir)) return null;
  const base = path.basename(envDir);
  if (base.toLowerCase() === String(slug).toLowerCase()) return envDir;
  const linkFile = path.join(envDir, 'state', 'workspace-link.json');
  if (fs.existsSync(linkFile)) {
    try {
      const link = JSON.parse(fs.readFileSync(linkFile, 'utf8'));
      const canonicalSlug = String(link?.canonicalSlug || '').trim();
      if (canonicalSlug && canonicalSlug.toLowerCase() === String(slug).toLowerCase()) {
        return envDir;
      }
    } catch {
      // ignore malformed workspace-link
    }
  }
  return null;
}

function followWorkspaceLink(dir, seen = new Set(), options = {}) {
  if (!dir || seen.has(dir)) return dir;
  seen.add(dir);
  const linkFile = path.join(dir, 'state', 'workspace-link.json');
  if (!fs.existsSync(linkFile)) return dir;
  try {
    const link = JSON.parse(fs.readFileSync(linkFile, 'utf8'));
    if (link?.canonicalDir) {
      const targetDir = path.resolve(String(link.canonicalDir));
      if (targetDir !== dir && fs.existsSync(targetDir)) return targetDir;
    }
    const canonicalSlug = String(link?.canonicalSlug || '').trim();
    if (canonicalSlug && SLUG_RE.test(canonicalSlug)) {
      const dirs = engagementRoots(options).map((base) => path.join(base, canonicalSlug));
      const found = dirs.find((candidate) => candidate !== dir && fs.existsSync(candidate));
      if (found) return found;
    }
  } catch {
    // ignore malformed link file
  }
  return dir;
}

export function bindWorkspaceLink(workspaceDir, canonicalSlug, { canonicalDir = null } = {}) {
  const dir = path.resolve(workspaceDir);
  const slug = safeSlug(canonicalSlug);
  const stateDir = path.join(dir, 'state');
  fs.mkdirSync(stateDir, { recursive: true });
  const payload = {
    canonicalSlug: slug,
    ...(canonicalDir ? { canonicalDir: path.resolve(canonicalDir) } : {}),
    linkedAt: new Date().toISOString(),
  };
  const file = path.join(stateDir, 'workspace-link.json');
  fs.writeFileSync(file, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  return file;
}

export function resolveEngagementDir(slug, options = {}) {
  const envResolved = resolveEnvEngagementDir(slug, options.allowEnv !== false);
  if (envResolved) return envResolved;

  const dirs = engagementRoots(options).map((base) => path.join(base, safeSlug(slug)));
  const found = dirs.find((dir) => fs.existsSync(dir));
  if (found) return followWorkspaceLink(found, new Set(), options);
  return dirs[0];
}

export function resolveEngagementPath(slug, relPath = '', options = {}) {
  const envResolved = resolveEnvEngagementDir(slug, options.allowEnv !== false);
  const dirs = [];
  if (envResolved) dirs.push(envResolved);
  const primary = resolveEngagementDir(slug, options);
  if (!dirs.includes(primary)) dirs.push(primary);
  for (const base of engagementRoots(options)) {
    const d = path.join(base, safeSlug(slug));
    if (!dirs.includes(d)) dirs.push(d);
  }
  const files = dirs.map((dir) => {
    const file = path.resolve(dir, relPath);
    if (file !== dir && !file.startsWith(dir + path.sep)) throw new Error('engagement path escapes target');
    return file;
  });
  return files.find((file) => fs.existsSync(file)) || files[0];
}

// Union of files across roots; first root wins on a name collision.
export function engagementArtifactFiles(slug, relative = '', options = {}) {
  const files = new Map();
  const candidates = [];
  const primary = resolveEngagementDir(slug, options);
  candidates.push(primary);
  for (const base of engagementRoots(options)) {
    const d = path.join(base, safeSlug(slug));
    if (!candidates.includes(d)) candidates.push(d);
  }
  for (const root of candidates) {
    const dir = path.resolve(root, relative);
    if (dir !== root && !dir.startsWith(root + path.sep)) throw new Error('engagement path escapes target');
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isFile() && !files.has(entry.name)) files.set(entry.name, path.join(dir, entry.name));
    }
  }
  return [...files].sort(([a], [b]) => a.localeCompare(b)).map(([, file]) => file);
}
