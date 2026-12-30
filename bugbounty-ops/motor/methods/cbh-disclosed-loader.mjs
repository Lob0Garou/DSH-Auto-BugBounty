#!/usr/bin/env node
/**
 * bugbounty-ops/motor/methods/cbh-disclosed-loader.mjs
 *
 * On-demand parser for local reference library `vendor/Claude-BugHunter/docs/disclosed-reports/hunt-*.md`.
 * Loads curated disclosed-report patterns without copying third-party content into git or bloating LLM context.
 * Returns [] cleanly if the local vendor directory does not exist.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = path.resolve(HERE, '..', '..', '..');

const CLASS_ALIASES = {
  'auth-bypass': ['auth-bypass', 'auth', 'sso', 'saml', 'oidc'],
  'ato': ['ato', 'account-takeover', 'auth'],
  'business-logic': ['business-logic', 'logic', 'billing', 'workflow'],
  'cache-poison': ['cache-poison', 'cache', 'cdn'],
  'cors': ['cors', 'cross-origin'],
  'csrf': ['csrf'],
  'graphql': ['graphql', 'api'],
  'idor': ['idor', 'bola', 'authz', 'access-control'],
  'jwt-crypto': ['jwt', 'crypto', 'auth'],
  'oauth': ['oauth', 'oidc', 'sso', 'auth'],
  'race-condition': ['race-condition', 'race', 'toctou', 'concurrency'],
  'rce': ['rce', 'command-injection', 'deserialization'],
  'request-smuggling': ['smuggling', 'request-smuggling', 'http'],
  'saml': ['saml', 'sso', 'xml', 'auth'],
  'sqli': ['sqli', 'sql-injection', 'injection'],
  'ssrf': ['ssrf', 'cloud', 'metadata'],
  'ssti': ['ssti', 'template-injection'],
  'subdomain': ['subdomain', 'takeover', 'dns'],
  'upload': ['upload', 'file-upload', 'storage'],
  'xss': ['xss', 'dom-xss'],
  'xxe': ['xxe', 'xml'],
};

function extractUrls(text) {
  const matches = String(text || '').match(/https?:\/\/[^\s)>]+/g) || [];
  return [...new Set(matches.map((u) => u.replace(/[.,;]+$/, '')))];
}

function extractField(block, label) {
  const re = new RegExp(`^-\\s*\\*\\*${label}:\\*\\*\\s*(.+)$`, 'im');
  const m = block.match(re);
  return m ? m[1].trim() : '';
}

export function parseDisclosedMarkdown(markdown, filename = 'hunt-unknown.md') {
  const slug = path.basename(filename, '.md').replace(/^hunt-/, '').toLowerCase();
  const classes = CLASS_ALIASES[slug] || [slug];
  const sections = String(markdown || '').split(/^###\s+/m).slice(1);
  const items = [];

  for (let i = 0; i < sections.length; i++) {
    const sec = sections[i];
    const nl = sec.indexOf('\n');
    const title = (nl === -1 ? sec : sec.slice(0, nl)).trim();
    const body = nl === -1 ? '' : sec.slice(nl + 1);
    if (!title) continue;

    const source = extractField(body, 'Source');
    const patternShape = extractField(body, 'Pattern shape');
    const keyTrick = extractField(body, 'Key trick');
    const whyMatters = extractField(body, 'Why it matters');
    if (!patternShape && !keyTrick && !source) continue;

    const urls = extractUrls(source || body);
    const ref = urls[0] || `vendor/Claude-BugHunter/docs/disclosed-reports/${path.basename(filename)}`;

    items.push({
      id: `cbh:${slug}:${String(i + 1).padStart(2, '0')}`,
      title: `[CBH/${slug}] ${title}`,
      classes,
      features: [slug],
      barrier_tags: [slug, ...classes],
      gate_bypassed: patternShape || whyMatters || title,
      discriminator: keyTrick || patternShape || title,
      quote: whyMatters || source || '',
      ref,
      source_count: urls.length,
      _file: `cbh:${path.basename(filename)}`,
    });
  }
  return items;
}

export function resolveCbhDisclosedDir(root = DEFAULT_ROOT) {
  if (process.env.CBH_DISCLOSED_DIR) {
    return path.resolve(process.env.CBH_DISCLOSED_DIR);
  }
  return path.join(root, 'vendor', 'Claude-BugHunter', 'docs', 'disclosed-reports');
}

export function loadCbhDisclosedMethods({ root = DEFAULT_ROOT, disclosedDir = null } = {}) {
  const dir = disclosedDir ? path.resolve(disclosedDir) : resolveCbhDisclosedDir(root);
  if (!fs.existsSync(dir)) return [];
  const files = fs.readdirSync(dir).filter((f) => /^hunt-.+\.md$/i.test(f)).sort();
  const rows = [];
  for (const f of files) {
    try {
      const md = fs.readFileSync(path.join(dir, f), 'utf8');
      rows.push(...parseDisclosedMarkdown(md, f));
    } catch {
      // skip unreadable file
    }
  }
  return rows;
}
