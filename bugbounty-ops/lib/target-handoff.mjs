/**
 * target-handoff.mjs — writes the radar -> engine handoff file.
 *
 * `bugbounty-ops/engagements/<slug>/target.json` is the only input the
 * bug-hunt-engine skill accepts. It lives in its own module because radar.mjs
 * is a script: it has a top-level `await import(...)` and runs its command
 * logic at module load, so importing it from a test would execute the CLI.
 *
 * The schema is a closed contract, not a dump of the radar record:
 *   platform      long platform name (hackerone, bugcrowd, ...)
 *   slug          engagement directory name, derived from the program slug
 *   program_slug  the platform's own slug, verbatim (Intigriti/YesWeHack use
 *                 `org/handle`, which cannot be a directory name)
 *   reason        one human-readable line explaining the choice, or null
 *   identity  exactly three keys; unknown facts stay null for the engine to
 *             fill in phase F2 — never omitted, never invented
 *   metrics   economics as measured; null means unknown, never 0
 *   createdAt ISO timestamp of the handoff
 */

import fs from 'node:fs';
import path from 'node:path';

/** The three identity facts the engine needs, in a fixed order. */
export const IDENTITY_KEYS = ['public_registration', 'test_account_supplied', 'kyc_required'];

/**
 * Map a platform program slug to an engagement directory name.
 *
 * Intigriti and YesWeHack publish programs as `org/handle`; the engagement
 * directory is the handle. Everything else is already a single segment and is
 * returned unchanged. A slug that cannot become a safe directory name throws
 * instead of silently nesting or escaping the engagements root.
 *
 * @param {string} slug platform program slug
 * @returns {string} directory-safe engagement slug
 */
export function engagementSlug(slug) {
  const segments = String(slug ?? '').split(/[\\/]+/).filter(Boolean);
  const derived = (segments.pop() ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^[-._]+|[-._]+$/g, '');
  if (!/^[a-z0-9][a-z0-9._-]*$/.test(derived) || derived === '.' || derived === '..') {
    throw new Error(`writeTargetJson: invalid slug ${JSON.stringify(slug)}`);
  }
  return derived;
}

/**
 * Write `<root>/bugbounty-ops/engagements/<slug>/target.json`.
 *
 * @param {string} root repository root (the directory that contains `bugbounty-ops/`)
 * @param {{platform?: string, slug: string, programSlug?: string|null, reason?: string|null, identity?: object, metrics?: object}} target
 * @returns {string} absolute path of the written file
 */
export function writeTargetJson(root, { platform = null, slug, programSlug = null, reason = null, identity = {}, metrics = {} } = {}) {
  if (!slug || typeof slug !== 'string') {
    throw new Error('writeTargetJson: slug is required');
  }
  // The slug becomes a directory name. A separator is legitimate on Intigriti
  // and YesWeHack (`org/handle`), so it is collapsed to its last segment here
  // and the verbatim value is kept as program_slug for scope-first.
  const engagement = engagementSlug(slug);

  const dir = path.resolve(root, 'bugbounty-ops', 'engagements', engagement);
  fs.mkdirSync(dir, { recursive: true });

  const file = path.join(dir, 'target.json');
  const payload = {
    platform: platform ?? null,
    slug: engagement,
    program_slug: programSlug ?? slug,
    reason: reason ?? null,
    identity: normalizeIdentity(identity),
    metrics: metrics ?? {},
    createdAt: new Date().toISOString(),
  };

  fs.writeFileSync(file, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  console.log(`handoff gravado: ${file}`);
  return file;
}

/**
 * Keep exactly the three contract keys. Missing or undefined facts become null;
 * anything else the caller passes is dropped rather than leaked into the schema.
 */
function normalizeIdentity(identity) {
  const out = {};
  for (const key of IDENTITY_KEYS) out[key] = identity?.[key] ?? null;
  return out;
}
