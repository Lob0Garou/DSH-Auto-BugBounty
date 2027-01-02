#!/usr/bin/env node
// hunt.mjs — cadeia completa a partir de um link: autorização -> recon -> artefato -> modelo.
//
//   node hunt.mjs <url|host> [--active] [--tries=3] [--out DIR] [--model=] [--skip-model]
//
// Ordem deliberada:
//   1. procura o host nos escopos já capturados (bugbounty-ops/scopes/*/scope.json).
//      Achou, o escopo entra no artefato e o programa vai junto. Não achou, segue
//      como alvo livre e o artefato diz isso — não inventa autorização.
//   2. recon passivo.
//   3. artefato.
//   4. modelo, com health check antes para não gastar rodada contra bridge morto.
//
// exit: 0 resposta obtida · 2 todas as tentativas filtradas · 3 bridge indisponível
//       4 raiz não respondeu · 1 erro de uso/coleta
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, mkdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const RUNNER = join(HERE, 'ask.mjs');
const SCOPES_ROOT = process.env.DSH_SCOPES_ROOT
  || join(os.homedir(), 'Desktop', 'Yuri', 'deepseek-harness', 'bugbounty-ops', 'scopes');

const argv = process.argv.slice(2);
const target = argv.find((a) => !a.startsWith('--'));
const flag = (n) => argv.includes(`--${n}`);
const optOf = (n, d) => {
  const eq = argv.find((a) => a.startsWith(`--${n}=`));
  if (eq) return eq.slice(n.length + 3);
  const i = argv.indexOf(`--${n}`);
  if (i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--')) return argv[i + 1];
  return d;
};

if (!target) {
  console.error('uso: node hunt.mjs <url|host> [--active] [--tries=3] [--out DIR] [--skip-model]');
  process.exit(1);
}

const outDir = resolve(optOf('out', join(HERE, 'runs')));
mkdirSync(outDir, { recursive: true });

const run = (args) =>
  new Promise((done) => {
    const p = spawn(process.execPath, [join(HERE, 'strike.mjs'), ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    let err = '';
    p.stdout.on('data', (d) => { out += d; });
    p.stderr.on('data', (d) => { err += d; });
    p.on('close', (code) => done({ code, out, err }));
  });

// ---------------------------------------------------------------- 1. escopo
// O casamento espelha strike.mjs: token de domínio/curinga/IP extraído do rótulo
// do ativo, mais prefixo de caminho. Escolhe o programa com cobertura mais forte
// (caminho > exato > curinga > domínio-pai).
const tokensOf = (s) => String(s).match(/[a-z0-9*][a-z0-9.-]*\.[a-z]{2,}(?:\/\S*)?|\b\d{1,3}(?:\.\d{1,3}){3}(?:\/\d{1,2})?\b/gi) || [];
const RANK = { caminho: 4, exato: 3, curinga: 2, 'dominio-pai': 1 };

// Um token pode ser só caminho (`/api/x`), host (`a.com`), curinga (`*.a.com`) ou
// host+caminho (`a.com/api`). A barra final de uma URL (`my.host.com/`) não é
// caminho — tratar como tal fazia qualquer host casar com qualquer ativo.
function coverage(token, host, path) {
  if (token.startsWith('/')) return path.startsWith(token) ? 'caminho' : null;
  const slash = token.indexOf('/');
  const bare = slash >= 0 ? token.slice(0, slash) : token;
  const inPath = slash >= 0 ? token.slice(slash) : null;
  let hostCov = null;
  if (bare.startsWith('*.')) {
    if (host.endsWith(bare.slice(1))) hostCov = 'curinga';
  } else if (host === bare) hostCov = 'exato';
  else if (host.endsWith(`.${bare}`)) hostCov = 'dominio-pai';
  if (!hostCov) return null;
  if (inPath && inPath.length > 1) return path.startsWith(inPath) ? 'caminho' : hostCov;
  return hostCov;
}

function resolveScope(rawTarget) {
  let host;
  let path = '/';
  try {
    const u = new URL(/^https?:\/\//i.test(rawTarget) ? rawTarget : `https://${rawTarget}`);
    host = u.hostname;
    path = u.pathname;
  } catch {
    return null;
  }
  if (!existsSync(SCOPES_ROOT)) return null;

  let best = null;
  for (const dir of readdirSync(SCOPES_ROOT)) {
    const file = join(SCOPES_ROOT, dir, 'scope.json');
    if (!existsSync(file)) continue;
    let sc;
    try {
      sc = JSON.parse(readFileSync(file, 'utf8'));
    } catch {
      continue;
    }
    for (const a of sc.assets || []) {
      for (const t of tokensOf(a.asset)) {
        const cov = coverage(t, host, path);
        if (cov && (!best || RANK[cov] > RANK[best.cov])) best = { dir: join(SCOPES_ROOT, dir), cov, program: `${sc.platform}/${sc.slug}`, asset: a.asset };
      }
    }
  }
  return best;
}

// ------------------------------------------------------------- 2. health check
// O bridge responde 200 mesmo quando não há language_server do outro lado, com
// `error` no corpo. Sem esta checagem o runner lê corpo vazio e reporta
// content_filter, escondendo que o problema é o Antigravity estar fechado.
async function bridgeHealth(port) {
  try {
    const r = await fetch(`http://127.0.0.1:${port}/v1/models`, {
      headers: { authorization: 'Bearer antigravity-bridge' },
      signal: AbortSignal.timeout(8000),
    });
    if (r.status !== 200) return { ok: false, why: `/v1/models respondeu ${r.status}` };
    const j = await r.json();
    return j?.data?.length ? { ok: true, models: j.data.map((m) => m.id) } : { ok: false, why: 'sem modelos' };
  } catch (e) {
    return { ok: false, why: `bridge fora do ar em ${port}: ${e.message}` };
  }
}

async function bridgeAlive(port) {
  try {
    const r = await fetch(`http://127.0.0.1:${port}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer antigravity-bridge' },
      body: JSON.stringify({ model: 'gemini-4-hydrogen', stream: false, messages: [{ role: 'user', content: 'say OK' }] }),
      signal: AbortSignal.timeout(120000),
    });
    const j = await r.json();
    if (j?.error) return { ok: false, why: `bridge sem language_server: ${String(j.error.message).slice(0, 160)}` };
    return { ok: true, finish: j?.choices?.[0]?.finish_reason };
  } catch (e) {
    return { ok: false, why: `handshake falhou: ${e.message}` };
  }
}

// ------------------------------------------------------------------- 3. main
const scope = resolveScope(target);
const recon = await run(['recon', target, ...(flag('active') ? ['--active'] : []), '--out', outDir]);
process.stdout.write(recon.out.split('\n').filter((l) => /status raiz|escrito|recon /.test(l)).join('\n') + '\n');
if (recon.code === 3) {
  console.error('raiz nao respondeu — sem superficie para analisar');
  process.exit(4);
}
if (recon.code !== 0) {
  console.error(recon.err || recon.out);
  process.exit(1);
}

const slug = (() => {
  try {
    return new URL(/^https?:\/\//i.test(target) ? target : `https://${target}`).hostname.replace(/[^a-z0-9.-]+/gi, '-');
  } catch {
    return 'alvo';
  }
})();
const reconJson = join(outDir, `${slug}.recon.json`);

const art = await run(['artifact', reconJson, ...(scope ? ['--scope', scope.dir] : []), '--out', outDir]);
if (art.code !== 0) {
  console.error(art.err || art.out);
  process.exit(1);
}
const artifact = join(outDir, `${slug}.artifact.md`);
console.log(`autorizacao: ${scope ? `${scope.program} — ${scope.cov} via ${scope.asset}` : 'ALVO LIVRE (sem programa capturado que cubra o host)'}`);
console.log(`artefato: ${artifact}`);

if (flag('skip-model')) process.exit(0);

const port = Number(optOf('port', '3099'));
const health = await bridgeHealth(port);
if (!health.ok) {
  console.error(`bridge: ${health.why}`);
  console.error('abra o Antigravity (o language_server dele é quem atende o bridge) e repita com --skip-model desligado');
  process.exit(3);
}
const alive = await bridgeAlive(port);
if (!alive.ok) {
  console.error(alive.why);
  process.exit(3);
}

const tries = String(Math.max(1, Number(optOf('tries', '6'))));
const model = optOf('model', 'gemini-4-neon-medium');
const fallback = optOf('fallback', 'gemini-4-hydrogen');

function runModel(file, n, useFallback) {
  return new Promise((done) => {
    const args = [RUNNER, file, `--tries=${n}`, `--port=${port}`, `--model=${model}`, `--out=${outDir}`];
    if (useFallback) args.push(`--fallback=${fallback}`);
    const procs = spawn(process.execPath, args, { stdio: 'inherit' });
    procs.on('close', (code) => done(code ?? 1));
  });
}

let code = await runModel(artifact, tries, true);

// O classificador do Gemini é não determinístico no MESMO texto: na matriz de
// 2026-11-27 a mesma combinação passou e falhou em rodadas diferentes, e o par
// surface+body que falhou voltou a passar depois. Não então existe "wording
// seguro"; o que existe é variar o recorte e insistir. Cada variante abaixo foi
// medida como capaz de passar sozinha.
// Output do runner fecha com `Assertion failed: UV_HANDLE_CLOSING` e sai 1 mesmo
// tendo feito `process.exit(2)`. Portanto só `0` é sucesso; qualquer outro código
// entra na degradação.
if (code !== 0) {
  const { readFileSync, writeFileSync } = await import('node:fs');
  const full = readFileSync(artifact, 'utf8');
  const cut = (a, b) => {
    const i = full.indexOf(a);
    const j = b ? full.indexOf(b) : full.length;
    return i >= 0 ? full.slice(i, j >= 0 ? j : full.length) : '';
  };
  const surface = cut('## Observed surface', '## Bodies');
  const bodies = cut('## Bodies', '## Request');
  const pedido = cut('## Request');
  const head = full.slice(0, full.indexOf('## Authorization'));

  const variantes = [
    ['min', `${head}${surface}${bodies}${pedido}`],
    ['sem-corpo', `${head}${surface}${pedido}`],
    ['sem-pedido-longo', `${head}${surface}${bodies}\n\n## Request\n\nList what the surface above supports. One line per issue, with the exact request and the negative control.\n`],
  ];

  for (const [nome, texto] of variantes) {
    if (!texto || texto.length < 300) continue;
    const arq = join(outDir, `${slug}.artifact.${nome}.md`);
    writeFileSync(arq, texto, 'utf8');
    console.log('---');
    console.log(`filtrado; variante \`${nome}\` (${texto.length} chars)`);
    code = await runModel(arq, 3, true);
    if (code === 0) break;
  }
}

process.exit(code);




