#!/usr/bin/env node
/**
 * bugbounty-ops/tools/harvest-fresh-45d.mjs — Rolling 45-day Bug Bounty Write-Up Harvester & Anti-Slop Distiller.
 *
 * Uses firecrawl-local (0 cloud credits) to fetch public RSS/Atom feeds (Medium bug bounty tags/pubs
 * + high-density open security research blogs), filters out paywalled/truncated stubs and P4/AI-slop,
 * deduplicates against core-p1p2.jsonl, distills survivors into bugbounty-ops/motor/methods/fresh-45d.jsonl
 * (auto-loaded by motor/methods/query.mjs), and saves clean Markdown digests into _corpus-bb/research-2026/fresh-45d/.
 *
 * Usage (from deepseek-harness root):
 *   node bugbounty-ops/tools/harvest-fresh-45d.mjs [--days 45] [--max-per-feed 20] [--out-jsonl <path>] [--out-corpus <dir>] [--json]
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const DEFAULT_JSONL = path.join(ROOT, 'bugbounty-ops', 'motor', 'methods', 'fresh-45d.jsonl');
const CORE_JSONL = path.join(ROOT, 'bugbounty-ops', 'motor', 'methods', 'core-p1p2.jsonl');
const DEFAULT_CORPUS_SUBDIR = path.join(ROOT, '_corpus-bb', 'research-2026', 'fresh-45d');

export const DEFAULT_FEEDS = [
  // Medium public RSS feeds (0 credits via firecrawl-local)
  { slug: 'medium-bug-bounty', url: 'https://medium.com/feed/tag/bug-bounty', medium: true, weight: 1.0 },
  { slug: 'medium-infosec-writeups', url: 'https://medium.com/feed/infosec-writeups', medium: true, weight: 1.1 },
  { slug: 'medium-idor', url: 'https://medium.com/feed/tag/idor', medium: true, weight: 1.2 },
  { slug: 'medium-ato', url: 'https://medium.com/feed/tag/account-takeover', medium: true, weight: 1.25 },
  { slug: 'medium-ssrf', url: 'https://medium.com/feed/tag/ssrf', medium: true, weight: 1.2 },
  { slug: 'medium-oauth', url: 'https://medium.com/feed/tag/oauth', medium: true, weight: 1.25 },
  { slug: 'medium-graphql', url: 'https://medium.com/feed/tag/graphql', medium: true, weight: 1.15 },
  // High-density open security research feeds (no paywall, near-zero slop)
  { slug: 'portswigger-research', url: 'https://portswigger.net/research/rss', medium: false, weight: 1.5 },
  { slug: 'assetnote-blog', url: 'https://blog.assetnote.io/feed.xml', medium: false, weight: 1.45 },
  { slug: 'doyensec-blog', url: 'https://blog.doyensec.com/atom.xml', medium: false, weight: 1.45 },
  { slug: 'projectdiscovery-blog', url: 'https://blog.projectdiscovery.io/rss/', medium: false, weight: 1.35 },
  { slug: 'trailofbits-blog', url: 'https://blog.trailofbits.com/feed/', medium: false, weight: 1.4 },
];

const SLOP_TITLE_RE = /\b(beginner(?:'s)?\s+guide|roadmap|how\s+to\s+start|getting\s+started|my\s+first\s+(?:bug|bounty|p4|p5)|top\s+\d+\s+(?:tools|extensions|dorks|tips)|missing\s+(?:security\s+)?headers?|clickjacking|self[- ]xss|no\s+rate[- ]?limit|missing\s+rate[- ]?limit|spf\/?dmarc|dmarc\s+record|what\s+is\s+(?:xss|idor|ssrf|sqli|bug\s+bounty)|best\s+practices|certification|career\s+in\s+cyber|ethical\s+hacking\s+course|day\s+\d+\s+of\s+learning)\b/i;

const PAYWALL_RE = /\b(continue\s+reading\s+on\s+medium|member-only\s+story|become\s+a\s+member\s+to\s+read|medium\.com\/plans)\b/i;

const CLASS_PATTERNS = [
  ['idor', /\b(idor|bola|insecure direct object|cross-tenant|object[- ]level authori[sz]ation)\b/i],
  ['authorization', /\b(bfla|broken function level|privilege escalation|horizontal|vertical|rbac|role bypass|tenant escape|mass assignment)\b/i],
  ['auth-bypass', /\b(auth(?:entication)?[- ]bypass|account takeover|\bato\b|mfa bypass|2fa bypass|session fixation|session hijack|password reset)\b/i],
  ['oauth', /\b(oauth|oidc|saml|sso|redirect_uri|pkce|state parameter|token leak)\b/i],
  ['ssrf', /\b(ssrf|server[- ]side request forgery|169\.254\.169\.254|imds|cloud metadata|dns rebinding)\b/i],
  ['rce', /\b(\brce\b|remote code execution|ssti|template injection|deseriali[sz]ation|command injection|prototype pollution)\b/i],
  ['race-condition', /\b(race condition|single[- ]packet|toctou|double[- ]spend|idempotency)\b/i],
  ['business-logic', /\b(business logic|billing|payment bypass|coupon|voucher|checkout|entitlement|quota|price manipulation)\b/i],
  ['graphql', /\b(graphql|introspection|batching|mutation|nested query)\b/i],
  ['cache-poisoning', /\b(cache poisoning|web cache deception|request smuggling|http\/2|h2\.te|cl\.te|desync)\b/i],
  ['xss', /\b(stored xss|dom[- ]?xss|cross[- ]site scripting|postmessage|csp bypass|html injection)\b/i],
  ['sqli', /\b(sqli|sql injection|nosql injection|blind sql)\b/i],
  ['file-upload', /\b(file upload|path traversal|zip slip|svg xss|polyglot|arbitrary file)\b/i],
  ['secret-exposure', /\b(leaked (?:api )?key|source map|js mining|hardcoded secret|signing key|exposed token)\b/i],
  ['prompt-injection', /\b(prompt injection|indirect prompt|\bmcp\b|agentic|tool abuse|llm jailbreak)\b/i],
];

const FEATURE_PATTERNS = [
  ['multi-tenant', /\b(multi[- ]tenant|organization|org_id|workspace|tenant)\b/i],
  ['api-gateway', /\b(api gateway|rest api|\/api\/v\d|endpoint|microservice)\b/i],
  ['jwt-claim', /\b(\bjwt\b|jwks|bearer token|alg none|kid)\b/i],
  ['oauth-github', /\b(oauth|oidc|sso|saml|callback|redirect_uri)\b/i],
  ['graphql', /\b(graphql|\/graphql|mutation)\b/i],
  ['upload', /\b(upload|multipart|s3|presigned|pdf|svg|image)\b/i],
  ['billing', /\b(billing|invoice|stripe|checkout|payment|subscription|coupon)\b/i],
  ['webhook', /\b(webhook|callback url|outbound request)\b/i],
  ['spa', /\b(next\.?js|react|webpack|source map|bundle\.js|spa)\b/i],
  ['mobile', /\b(android|ios|apk|mobile api|deep link)\b/i],
];

const BARRIER_PATTERNS = [
  ['403', /\b(403|forbidden|waf|cloudflare|akamai|bypass(?:ed|ing)?)\b/i],
  ['uuid', /\b(uuid|guid|unpredictable|leak(?:ed|ing)? id)\b/i],
  ['authz', /\b(access control|permission|role|admin|unauthorized)\b/i],
  ['chain', /\b(chain(?:ed|ing)?|combin(?:ed|ing)|escalat(?:ed|ing))\b/i],
  ['redirect', /\b(redirect_uri|open redirect|302|location:)\b/i],
  ['race', /\b(race|concurrent|parallel|single-packet)\b/i],
  ['cache', /\b(cache|cdn|varnish|cloudfront|desync)\b/i],
  ['parser', /\b(parser differential|normalization|unicode|encoding|double encode)\b/i],
];

export function stripHtml(html) {
  return String(html || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<(?:br|\/p|\/div|\/li|\/h[1-6]|\/pre|\/tr)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function extractTag(block, tagName) {
  const re = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const m = re.exec(block);
  return m ? m[1].trim() : '';
}

function extractAllTags(block, tagName) {
  const re = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'gi');
  const out = [];
  let m;
  while ((m = re.exec(block)) !== null) {
    out.push(stripHtml(m[1]));
  }
  return out;
}

function extractAtomLink(block) {
  const mAlt = /<link[^>]+rel=["']alternate["'][^>]+href=["']([^"']+)["']/i.exec(block)
    || /<link[^>]+href=["']([^"']+)["'][^>]+rel=["']alternate["']/i.exec(block);
  if (mAlt) return mAlt[1].trim();
  const mHref = /<link[^>]+href=["']([^"']+)["']/i.exec(block);
  if (mHref) return mHref[1].trim();
  return stripHtml(extractTag(block, 'link'));
}

export function parseFeedXml(xml, feedMeta = {}) {
  const text = String(xml || '');
  const items = [];

  // RSS 2.0 <item>
  const rssMatches = [...text.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)];
  for (const m of rssMatches) {
    const blk = m[1];
    const title = stripHtml(extractTag(blk, 'title'));
    const link = stripHtml(extractTag(blk, 'link')).split('?source=rss')[0];
    const pubDate = stripHtml(extractTag(blk, 'pubDate') || extractTag(blk, 'dc:date') || extractTag(blk, 'published'));
    const contentRaw = extractTag(blk, 'content:encoded') || extractTag(blk, 'description') || extractTag(blk, 'summary');
    const categories = extractAllTags(blk, 'category');
    items.push({
      feed: feedMeta.slug || 'rss',
      medium: Boolean(feedMeta.medium),
      weight: feedMeta.weight || 1.0,
      title,
      url: link,
      pubDate,
      categories,
      body: stripHtml(contentRaw),
    });
  }

  // Atom <entry>
  if (!items.length) {
    const atomMatches = [...text.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/gi)];
    for (const m of atomMatches) {
      const blk = m[1];
      const title = stripHtml(extractTag(blk, 'title'));
      const link = extractAtomLink(blk);
      const pubDate = stripHtml(extractTag(blk, 'published') || extractTag(blk, 'updated'));
      const contentRaw = extractTag(blk, 'content') || extractTag(blk, 'summary');
      const categories = [...blk.matchAll(/<category[^>]+term=["']([^"']+)["']/gi)].map((c) => c[1]);
      items.push({
        feed: feedMeta.slug || 'atom',
        medium: Boolean(feedMeta.medium),
        weight: feedMeta.weight || 1.0,
        title,
        url: link,
        pubDate,
        categories,
        body: stripHtml(contentRaw),
      });
    }
  }

  return items;
}

function tokenize(s) {
  return new Set((String(s || '').toLowerCase().match(/[a-z0-9]{3,}/g) || []));
}

function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

/**
 * 2-stage deterministic anti-slop + paywall + 45-day freshness evaluator.
 */
export function evaluateArticle(article, { now = Date.now(), days = 45 } = {}) {
  const title = String(article.title || '').trim();
  const body = String(article.body || '').trim();
  const combined = `${title}\n${(article.categories || []).join(' ')}\n${body}`;

  const parsedDate = Date.parse(article.pubDate || '');
  if (!Number.isFinite(parsedDate)) {
    return { keep: false, reason: 'missing-date' };
  }
  const ageDays = (now - parsedDate) / 86400000;
  if (ageDays > days || ageDays < -2) {
    return { keep: false, reason: `outside-window(${Math.round(ageDays)}d)` };
  }

  if (!title || SLOP_TITLE_RE.test(title)) {
    return { keep: false, reason: 'slop-or-low-sev-title' };
  }

  const minLen = article.medium ? 1400 : 600;
  if (body.length < minLen) {
    return { keep: false, reason: `too-short-or-truncated(${body.length}<${minLen})` };
  }
  if (article.medium && PAYWALL_RE.test(body) && body.length < 2400) {
    return { keep: false, reason: 'medium-member-only-truncated' };
  }

  const classes = CLASS_PATTERNS.filter(([, re]) => re.test(combined)).map(([c]) => c);
  if (!classes.length) {
    return { keep: false, reason: 'no-target-vuln-class' };
  }

  // Technical depth score: require real HTTP/code/bypass/exploit signals, not generic prose
  let techScore = 0;
  if (/\b(?:GET|POST|PUT|PATCH|DELETE)\s+\/[a-z0-9_./{}-]+/i.test(body)) techScore += 3;
  if (/\b(?:Authorization|Cookie|X-Forwarded|X-Org|Origin|Content-Type|Location)\s*:/i.test(body)) techScore += 2;
  if (/\b(?:401|403|302|200\s+OK|HTTP\/[12])\b/i.test(body)) techScore += 1.5;
  if (/\b(?:bypass|escalat|chain|cross-tenant|account takeover|privilege|desync|smuggl|exfiltrat|poc|payload)\b/i.test(combined)) techScore += 2;
  if (/[{}[\]"']\s*:\s*["'{\[]/.test(body) || /\b(?:curl|burp|graphql|jwt|oauth|ssrf|idor|bola)\b/i.test(body)) techScore += 1.5;
  if (body.length >= 3500) techScore += 1;
  techScore = Math.round(techScore * (article.weight || 1.0) * 10) / 10;

  if (techScore < 4.0) {
    return { keep: false, reason: `low-technical-depth(${techScore})` };
  }

  const features = FEATURE_PATTERNS.filter(([, re]) => re.test(combined)).map(([f]) => f);
  const barrierTags = BARRIER_PATTERNS.filter(([, re]) => re.test(combined)).map(([b]) => b);

  // Extract the sharpest technical sentence as quote/mechanism signal
  const sentences = body
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 45 && s.length <= 280);
  const signalSentence = sentences.find((s) => /\b(bypass|idor|bola|oauth|ssrf|rce|race|chain|escalat|403|token|tenant|graphql|smuggl|cache)\b/i.test(s))
    || sentences[0]
    || title;

  const idHash = crypto.createHash('sha1').update(article.url || title).digest('hex').slice(0, 8);
  const publishedIso = new Date(parsedDate).toISOString().slice(0, 10);

  return {
    keep: true,
    method: {
      id: `f45-${idHash}`,
      src: article.feed || 'fresh-45d',
      ref: `_corpus-bb/research-2026/fresh-45d/${publishedIso}-${idHash}.md`,
      source_url: article.url,
      published_at: publishedIso,
      title: title.slice(0, 140),
      classes: classes.slice(0, 4),
      features: features.length ? features.slice(0, 5) : ['api-gateway'],
      barrier_tags: barrierTags.length ? barrierTags.slice(0, 5) : ['authz'],
      gate_bypassed: signalSentence.slice(0, 220),
      discriminator: `Reproduce the ${classes[0]} mechanism from "${title.slice(0, 80)}" with paired control + negative control`,
      escalation_to: `P1/P2/P3 via ${classes.slice(0, 2).join(' + ')}`,
      quote: signalSentence.slice(0, 240),
      tech_score: techScore,
    },
    digestMarkdown: [
      `# ${title}`,
      '',
      `- **Source:** ${article.url}`,
      `- **Feed:** \`${article.feed}\` · **Published:** \`${publishedIso}\` · **Tech Score:** \`${techScore}\``,
      `- **Classes:** ${classes.map((c) => `\`${c}\``).join(', ')}`,
      `- **Features:** ${features.map((f) => `\`${f}\``).join(', ') || '`general`'}`,
      `- **Barriers:** ${barrierTags.map((b) => `\`${b}\``).join(', ') || '`general`'}`,
      '',
      '## Key Technical Excerpt',
      body.slice(0, 2200),
      '',
    ].join('\n'),
  };
}

export function deduplicateMethods(candidates, existingMethods = []) {
  const seenUrls = new Set(existingMethods.map((m) => String(m.source_url || '').toLowerCase()).filter(Boolean));
  const existingTokens = existingMethods.map((m) => tokenize(`${m.title || ''} ${m.gate_bypassed || ''}`));
  const kept = [];

  for (const item of candidates) {
    const m = item.method || item;
    const urlKey = String(m.source_url || '').toLowerCase();
    if (urlKey && seenUrls.has(urlKey)) continue;

    const toks = tokenize(`${m.title || ''} ${m.gate_bypassed || ''}`);
    const isDup = existingTokens.some((et) => jaccard(toks, et) >= 0.58);
    if (isDup) continue;

    if (urlKey) seenUrls.add(urlKey);
    existingTokens.push(toks);
    kept.push(item);
  }
  return kept;
}

function fetchViaFirecrawlLocal(url) {
  const res = spawnSync(
    'wsl.exe',
    ['-d', 'Ubuntu-24.04', '--', '/home/yuri/.local/bin/firecrawl-local', 'scrape', url, '--browser', 'never'],
    { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, timeout: 45000 }
  );
  if (res.error) throw res.error;
  if (res.status !== 0) {
    throw new Error(`firecrawl-local exited ${res.status}: ${(res.stderr || res.stdout || '').trim().slice(0, 300)}`);
  }
  const parsed = JSON.parse(res.stdout);
  return String(parsed?.data?.markdown || parsed?.data?.html || '');
}

function loadJsonlSafe(file) {
  if (!file || !fs.existsSync(file)) return [];
  return fs.readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((l) => { try { return JSON.parse(l); } catch { return null; } })
    .filter(Boolean);
}

export async function runFresh45Harvest({
  feeds = DEFAULT_FEEDS,
  days = 45,
  maxPerFeed = 25,
  hydrateShort = true,
  maxHydrate = 30,
  outJsonl = DEFAULT_JSONL,
  coreJsonl = CORE_JSONL,
  outCorpusDir = DEFAULT_CORPUS_SUBDIR,
  fetcher = fetchViaFirecrawlLocal,
  now = Date.now(),
} = {}) {
  const stats = {
    feedsAttempted: feeds.length,
    feedsSucceeded: 0,
    feedErrors: [],
    totalArticlesSeen: 0,
    hydratedCount: 0,
    rejectedReasons: {},
    acceptedBeforeDedup: 0,
    acceptedFinal: 0,
  };

  const accepted = [];
  const seenUrlsForHydrate = new Set();

  for (const feed of feeds) {
    try {
      const xml = fetcher(feed.url);
      const articles = parseFeedXml(xml, feed).slice(0, maxPerFeed);
      stats.feedsSucceeded++;
      stats.totalArticlesSeen += articles.length;
      for (const art of articles) {
        let current = art;
        let res = evaluateArticle(current, { now, days });

        // Stage 2 hydration: many RSS feeds (PortSwigger, Assetnote, Medium tags) only ship a short
        // <description> snippet in XML. Fetch the full public page via firecrawl-local for promising
        // in-window articles, while skipping obvious paywalls and slop titles.
        if (
          !res.keep
          && hydrateShort
          && stats.hydratedCount < maxHydrate
          && res.reason.startsWith('too-short-or-truncated')
          && current.url
          && !seenUrlsForHydrate.has(current.url)
          && !PAYWALL_RE.test(current.body || '')
          && (!current.medium || CLASS_PATTERNS.some(([, re]) => re.test(`${current.title} ${(current.categories || []).join(' ')} ${current.body}`)))
        ) {
          seenUrlsForHydrate.add(current.url);
          stats.hydratedCount++;
          try {
            const fullMd = fetcher(current.url);
            if (fullMd && fullMd.length > (current.body || '').length) {
              current = { ...current, body: fullMd };
              res = evaluateArticle(current, { now, days });
            }
          } catch {
            // Keep original rejection reason on hydration error
          }
        }

        if (res.keep) {
          accepted.push(res);
        } else {
          const key = res.reason.replace(/\([^)]*\)/g, '');
          stats.rejectedReasons[key] = (stats.rejectedReasons[key] || 0) + 1;
        }
      }
    } catch (err) {
      stats.feedErrors.push({ feed: feed.slug, error: String(err?.message || err).slice(0, 200) });
    }
  }

  stats.acceptedBeforeDedup = accepted.length;
  accepted.sort((a, b) => (b.method.tech_score - a.method.tech_score) || b.method.published_at.localeCompare(a.method.published_at));

  const coreExisting = loadJsonlSafe(coreJsonl);
  const unique = deduplicateMethods(accepted, coreExisting);
  stats.acceptedFinal = unique.length;

  // Persist fresh-45d.jsonl (clean rolling 45-day snapshot, never mutates core-p1p2.jsonl)
  fs.mkdirSync(path.dirname(outJsonl), { recursive: true });
  const jsonlBody = unique.map((u) => JSON.stringify(u.method)).join('\n') + (unique.length ? '\n' : '');
  fs.writeFileSync(outJsonl, jsonlBody, 'utf8');

  // Persist Markdown digests in _corpus-bb/research-2026/fresh-45d/
  if (outCorpusDir) {
    fs.mkdirSync(outCorpusDir, { recursive: true });
    for (const u of unique) {
      const fname = path.basename(u.method.ref);
      fs.writeFileSync(path.join(outCorpusDir, fname), u.digestMarkdown, 'utf8');
    }
  }

  return { stats, methods: unique.map((u) => u.method), outJsonl, outCorpusDir };
}

function parseArgs(argv) {
  const opts = { days: 45, maxPerFeed: 25, outJsonl: DEFAULT_JSONL, outCorpusDir: DEFAULT_CORPUS_SUBDIR, json: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--days') opts.days = Number(argv[++i] || 45);
    else if (a === '--max-per-feed') opts.maxPerFeed = Number(argv[++i] || 25);
    else if (a === '--out-jsonl') opts.outJsonl = path.resolve(argv[++i]);
    else if (a === '--out-corpus') opts.outCorpusDir = path.resolve(argv[++i]);
    else if (a === '--json') opts.json = true;
  }
  return opts;
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCli) {
  const opts = parseArgs(process.argv.slice(2));
  runFresh45Harvest(opts)
    .then((res) => {
      if (opts.json) {
        console.log(JSON.stringify(res, null, 2));
      } else {
        console.log(`Fresh-45d Harvest complete: ${res.stats.acceptedFinal} curated methods from ${res.stats.feedsSucceeded}/${res.stats.feedsAttempted} feeds (${res.stats.totalArticlesSeen} articles scanned).`);
        console.log(`Output JSONL: ${res.outJsonl}`);
        console.log(`Rejections: ${JSON.stringify(res.stats.rejectedReasons)}`);
        if (res.stats.feedErrors.length) console.log(`Feed errors: ${JSON.stringify(res.stats.feedErrors)}`);
      }
    })
    .catch((err) => {
      console.error(err?.stack || String(err));
      process.exit(1);
    });
}
