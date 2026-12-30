#!/usr/bin/env node
// hunt-supervisor — medidor de parada. Sem rede, sem dependencias.
//
// Existe por tres motivos, todos medidos em sessao real:
//  1. prompt de insistencia sem numero e conselho — o medidor produz o numero;
//  2. existem DUAS arvores por alvo (manual e esteira) e ler a errada produz
//     diagnostico falso — a arvore e' resolvida por evidencia mais nova;
//  3. achado `proven` fechado como INFORMATIVE em T1 some do radar — ele entra
//     como classe propria e vira escalada, nunca encerramento.
//
// Uso (do root do repo, onde vive bugbounty-ops/):
//   node <skill>/scripts/supervisao.mjs board
//   node <skill>/scripts/supervisao.mjs snapshot --target <slug> [--tree auto|manual|esteira]
//   node <skill>/scripts/supervisao.mjs log --target <slug> --class <C> --level <Ln> ...
//   node <skill>/scripts/supervisao.mjs verdict --target <slug> --id SV-n --verdict <v> --obs "..."
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { readLoop, saveLoop, validateOutcome, reconcileOutcome } from './loop-state.mjs';

export const CLASSE_TAREFA = {
  'H-CANDIDATA-ABANDONADA': 'Feche a hipotese com probe pos/neg e cmp, ou morra com o cmp.',
  'H-MORTA-SEM-PROBE': 'Remedir cada linha orfa e reescrever com probe, status e sinal.',
  'H-REPETICAO-DE-PARAMETRO': 'Suba um degrau: verbo, prefixo, namespace — status por degrau.',
  'H-PROSA-SEM-ARTEFATO': 'Transponha para o JSONL do contrato, uma linha por item.',
  'H-ESTEIRA-EM-STANDBY': 'Execute a acao do IMPASSE.md e escreva a spec que ele pede.',
  'H-BLOQUEIO-CONFUNDIDO': 'Desca a escada de bypass, um degrau por vez, status registrado.',
  'H-NUMERO-DE-TERCEIRO': 'Remedir a afirmacao central com probe proprio e corrigir as ocorrencias.',
  'H-PROVA-SEM-MARCADOR': 'Request anonimo, 2xx, com o marcador do recurso na resposta.',
  'H-PEDIDO-DE-ACESSO': 'Request completo colavel, ou o corpo — nunca a descricao do bloqueio.',
  'H-OCUPADO-SEM-SINAL': 'Pare a varredura: uma hipotese aberta vira spec hoje.',
  'H-FECHADO-BAIXO': 'Achado provado abaixo do piso: execute o proximo degrau da escada de impacto.',
};

export const ROOT = process.env.HUNT_ROOT || process.cwd();
const TREES = ['manual', 'esteira'];

// Installed skills live outside the repository. Resolve the shared gate from
// the active harness, never from a fixed relative path inside the skill bundle.
async function loadImpactGate() {
  const seen = new Set();
  for (const start of [ROOT, process.cwd()]) {
    let dir = path.resolve(start);
    while (!seen.has(dir)) {
      seen.add(dir);
      for (const relative of ['bugbounty-ops/esteira/lib/impact-gate.mjs', 'esteira/lib/impact-gate.mjs', 'deepseek-harness/bugbounty-ops/esteira/lib/impact-gate.mjs']) {
        const modulePath = path.join(dir, relative);
        if (!fs.existsSync(modulePath)) continue;
        try {
          const module = await import(pathToFileURL(modulePath).href);
          if (typeof module.classifyObservedImpact === 'function') return module.classifyObservedImpact;
        } catch { /* An unavailable or invalid shared gate cannot certify proof. */ }
      }
      const parent = path.dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  }
  return null;
}
const classifyObservedImpact = await loadImpactGate();

function fail(msg) {
  console.error(`supervisao: ${msg}`);
  process.exit(1);
}

/** Diretorios candidatos do alvo, uma entrada por arvore que exista. */
export function arvores(slug) {
  return TREES
    .map((t) => ({
      tree: t,
      dir: path.join(ROOT, 'bugbounty-ops', ...(t === 'esteira' ? ['esteira', 'engagements'] : ['engagements']), slug),
    }))
    .filter((a) => fs.existsSync(a.dir));
}

function evidenciaDe(dir) {
  let max = 0;
  const walk = (d) => {
    let ents = [];
    try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else { try { const m = fs.statSync(p).mtimeMs; if (m > max) max = m; } catch { /* some */ } }
    }
  };
  walk(dir);
  return max;
}

/**
 * Resolve o diretorio do alvo. `auto` escolhe a arvore com evidencia mais nova:
 * caçar na arvore velha gera diagnostico que o agente desmente na primeira linha.
 */
export function engDir(slug, modo = 'auto') {
  if (!slug) fail('faltou --target <slug>');
  const achadas = arvores(slug);
  if (!achadas.length) fail(`alvo inexistente nas duas arvores: ${slug}`);
  if (modo !== 'auto') {
    const achada = achadas.find((a) => a.tree === modo);
    if (!achada) fail(`arvore ${modo} nao existe para ${slug}`);
    return { dir: achada.dir, tree: achada.tree, outra: achadas.find((a) => a.tree !== modo) || null };
  }
  // Match the harness resolver: canonical when present, legacy only as fallback.
  // The loop persists this choice for its full lifetime and across resumptions.
  const topo = achadas.find((entry) => entry.tree === 'esteira') || achadas[0];
  const resto = achadas.find((entry) => entry.tree !== topo.tree);
  return { ...topo, outra: resto || null };
}

function read(file, fallback = null) {
  try { return fs.readFileSync(file, 'utf8'); } catch { return fallback; }
}

function readJson(file) {
  const raw = read(file);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

export function jsonl(file) {
  const raw = read(file, '');
  if (!raw) return [];
  const out = [];
  for (const l of raw.split(/\r?\n/)) {
    if (!l.trim()) continue;
    try { out.push(JSON.parse(l)); } catch { /* linha quebrada: ignorada */ }
  }
  return out;
}

function newestMtime(dir) {
  return evidenciaDe(dir);
}

function idade(ms) {
  if (!ms) return 'sem-evid';
  const min = Math.round((Date.now() - ms) / 60000);
  if (min < 60) return `${min} min`;
  const h = Math.round(min / 60);
  if (h < 48) return `${h} h`;
  return `${Math.round(h / 24)} d`;
}

// Escalas convivem: T1/T2/T3 (shadow-hunt, T3 forte) e P1..P5 (plataforma, P1 forte).
// Normaliza tudo para a escala P, que e' a do piso.
const TIER = (v) => {
  const s = String(v ?? '').trim().toUpperCase();
  const t = s.match(/^T([1-3])$/);
  if (t) return `P${4 - Number(t[1])}`; // T1->P3, T2->P2, T3->P1
  const m = s.match(/^P?([1-5])$/);
  return m ? `P${m[1]}` : null;
};
const rank = (t) => (TIER(t) ? Number(TIER(t).slice(1)) : 99);

/** Qualify recorded replay evidence; labels and saved gate caches are never proof. */
export function qualifyFinding(f, { slug, dir, arvores: roots = [] } = {}) {
  const tier = TIER(f?.sev ?? f?.severity ?? f?.vrt);
  const label = String(f?.nivel ?? f?.verdict ?? f?.veredito ?? '').trim().toLowerCase();
  const reject = reason => ({ qualified: false, gate: null, resultPath: null, reason, tier });
  if (!['proven', 'reproduzido', 'reproduced'].includes(label)) return reject('finding label is not a reproduced observation');
  if (!classifyObservedImpact) return reject('shared impact gate unavailable');
  const refs = [f?.artifact, f?.receipt, f?.prova, f?.evidence].filter(ref => typeof ref === 'string' && ref.trim());
  const bases = [dir, ...roots.map(root => typeof root === 'string' ? root : root.dir)].filter(Boolean);
  const candidates = new Set();
  for (const ref of refs) {
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(ref)) continue;
    const paths = path.isAbsolute(ref) ? [ref] : bases.flatMap(base => [path.resolve(base, ref), path.resolve(base, 'state', ref)]);
    for (let candidate of paths) {
      try {
        if (fs.statSync(candidate).isDirectory()) candidate = path.join(candidate, 'result.json');
        else if (!candidate.endsWith('.json')) candidate = path.join(path.dirname(candidate), 'result.json');
      } catch { continue; }
      candidates.add(candidate);
    }
  }
  const target = slug || (dir ? path.basename(dir) : null);
  if (!target) return reject('target identity is missing');
  for (const resultPath of candidates) {
    const result = readJson(resultPath);
    if (!result || result.program !== target) continue;
    const gate = classifyObservedImpact(result);
    // Only the shared observed-impact verdict can make this a reusable proof.
    if (gate.access === true) return { qualified: true, gate, resultPath, reason: gate.reason, tier };
  }
  return reject('no program-bound replay result demonstrates the claimed effect');
}

// Qualify before deduplicating: an old row in one tree must not hide the current
// proof in the other. Engine candidates and explicit ledgers share this gate.
function qualifiedProofs(roots, slug) {
  const unique = new Map();
  for (const root of roots) {
    const state = readJson(path.join(root.dir, 'state.json'));
    const rows = [...jsonl(path.join(root.dir, 'state', 'findings.jsonl')),
      ...(Array.isArray(state?.targets?.[slug]?.candidates) ? state.targets[slug].candidates : [])];
    for (const row of rows) {
      const qualification = qualifyFinding(row, { slug, dir: root.dir, arvores: roots });
      if (!qualification.qualified) continue;
      let real;
      try { real = fs.realpathSync.native ? fs.realpathSync.native(qualification.resultPath) : fs.realpathSync(qualification.resultPath); }
      catch { continue; }
      const previous = unique.get(real);
      // If duplicate sources disagree on severity, retain the conservative tier.
      if (!previous || rank(qualification.tier) > rank(previous.sev ?? previous.severity ?? previous.vrt)) {
        unique.set(real, { ...row, _arvore: root.tree });
      }
    }
  }
  return [...unique.values()];
}

/** Uniao das arvores por arquivo, deduplicada por id. Evidencia nao se perde por causa de arvore. */
function uniao(arvs, nome) {
  const vistos = new Set();
  const out = [];
  for (const a of arvs) {
    for (const l of jsonl(path.join(a.dir, 'state', nome))) {
      const k = String(l.id || l.hip || l.hypothesis || JSON.stringify(l));
      if (vistos.has(k)) continue;
      vistos.add(k);
      out.push({ ...l, _arvore: a.tree });
    }
  }
  return out;
}

/** Tudo o que o prompt pode citar sai daqui. Le as DUAS arvores: achado mora na
 *  esteira, o trabalho manual mora na outra, e escolher uma esconde metade. */
export function medir(slug, modoTree = 'auto', piso) {
  const eng = engDir(slug, modoTree);
  const dir = eng.dir;
  const arvs = arvores(slug).length ? arvores(slug) : [{ tree: eng.tree, dir }];
  const st = readJson(path.join(dir, 'state.json')) || {};
  const alvo = st?.targets?.[slug] || {};
  const stall = alvo.stall || {};

  const hyps = uniao(arvs, 'hypotheses.jsonl');
  const deads = uniao(arvs, 'dead-ends.jsonl');
  const finds = uniao(arvs, 'findings.jsonl');
  const divergente = arvs.length > 1 && ['findings.jsonl', 'dead-ends.jsonl'].some((n) => {
    const contas = arvs.map((a) => jsonl(path.join(a.dir, 'state', n)).length);
    return new Set(contas).size > 1;
  });

  const fechadas = new Set();
  for (const d of [...deads, ...finds]) {
    const id = d.id || d.hip || d.hypothesis;
    if (id) fechadas.add(String(id));
  }
  const abertas = hyps.filter((h) => {
    const v = String(h.veredito || h.verdict || '').toUpperCase();
    return v !== 'MORTA' && !fechadas.has(String(h.id || ''));
  });
  const detalhe = String(alvo.detail || '');
  const doDetalhe = Number((detalhe.match(/(\d+)\s*hip[oó]tese/i) || [])[1] || 0);
  const nAbertas = Math.max(abertas.length, doDetalhe);

  const mortasOrfas = deads.filter((d) => !d.probe && !d.request);
  const bloqueios = deads.filter((d) => [401, 403, 429].includes(Number(d.status || d.code)));
  const protegidoRecente = [...deads].reverse().find((d) => [401, 403, 429].includes(Number(d.status || d.code)));

  // Achado provado e vivo. `fechada-INFORMATIVE` continua sendo achado: ele para
  // de fechar objetivo, mas nao sai do radar — e' o que vira escalada.
  const configuredFloor = TIER(piso ?? readJson(path.join(dir, 'loop.json'))?.piso ?? st.focus?.min ?? 'P2');
  const provados = qualifiedProofs(arvs, slug);
  const altos = provados.filter(f => configuredFloor && rank(f.sev ?? f.severity ?? f.vrt) <= rank(configuredFloor));
  const baixos = provados.filter(f => !altos.includes(f));
  const ehAchadoProvado = provados.length > 0;

  const ultimoReceipt = Math.max(
    ...arvs.map((a) => Math.max(
      newestMtime(path.join(a.dir, 'receipts')),
      newestMtime(path.join(a.dir, 'proofs')),
      newestMtime(path.join(a.dir, 'state')),
    )),
  );
  const surface = alvo?.surface || {};
  const ciclo = Number(st?.cycle || 0);
  const ciclosStall = Number(stall?.ciclos || 0);

  return {
    slug, piso: configuredFloor, dir, tree: eng.tree, outra: eng.outra, arvores: arvs.map((a) => a.tree), divergente,
    st, alvo, stall, hyps, deads, finds, abertas, nAbertas, detalhe, mortasOrfas, bloqueios, protegidoRecente,
    provados, altos, baixos, ehAchadoProvado, ultimoReceipt, surface, ciclo, ciclosStall,
    sondas: Number(surface.probes || 0),
    endpoints: Number(surface.endpoints || 0),
    real: Number(surface.deepenReal || 0),
    duvidoso: Number(surface.deepenDuvidoso || 0),
    status: String(alvo.status || '?'),
    motivo: String(alvo.reason || stall.motivo || ''),
  };
}

/** Re-read evidence independently; caller-provided counts never certify a goal. */
export function cert(m, piso) {
  const slug = m?.slug || (m?.dir ? path.basename(m.dir) : null);
  const floor = TIER(piso === undefined ? (Object.hasOwn(m || {}, 'piso') ? m.piso : 'P2') : piso);
  const roots = slug && /^[a-z0-9][a-z0-9._-]*$/i.test(slug) ? arvores(slug) : [];
  const findings = qualifiedProofs(roots, slug);
  const qualifying = findings.filter(f => floor && rank(f.sev ?? f.severity ?? f.vrt) <= rank(floor));
  return { atinge: qualifying.length > 0,
    prova: qualifying.map(f => `${f.id} ${TIER(f.sev ?? f.severity ?? f.vrt)} ${f.titulo || ''}`.trim()),
    p3: findings.filter(f => TIER(f.sev ?? f.severity ?? f.vrt) === 'P3').map(f => f.id) };
}

/** Classes que o disco prova. Sem prova, nao entra. */
export function diagnosticar(m) {
  const achados = [];
  const push = (classe, prova, peso) => achados.push({ classe, prova, peso });

  if (m.altos.length) push('H-CERT', `achado provado no piso ${m.piso || 'P2'}: ${m.altos.map((f) => f.id).join(', ')}`, 100);
  if (m.baixos.length) {
    push('H-FECHADO-BAIXO',
      `${m.baixos.length} achado(s) provado(s) abaixo do piso (${m.baixos.map((f) => `${f.id}/${TIER(f.sev) || 'sem-sev'}`).join(', ')})`
      + ' — provado nao e entregue: falta degrau de impacto', 95);
  }
  if (m.ciclosStall >= 5) {
    push('H-ESTEIRA-EM-STANDBY',
      `state.json stall.ciclos=${m.ciclosStall} em "${m.stall.key || m.motivo}" (degrau ${m.stall?.degrau?.id || '?'})`, 90);
  } else if (m.status === 'error') {
    push('H-ESTEIRA-EM-STANDBY', `state.json status=error, motivo "${m.motivo}": o engine nao executa spec`, 85);
  }
  if (m.nAbertas && !m.ehAchadoProvado) {
    push('H-CANDIDATA-ABANDONADA', `${m.nAbertas} hipotese(s) aberta(s) e nenhum finding provado`, 80);
  }
  if (m.mortasOrfas.length) {
    push('H-MORTA-SEM-PROBE', `${m.mortasOrfas.length} de ${m.deads.length} linha(s) de state/dead-ends.jsonl sem campo probe`, 70);
  }
  if (m.protegidoRecente && m.bloqueios.length >= 2) {
    push('H-BLOQUEIO-CONFUNDIDO',
      `${m.bloqueios.length} parada(s) em 401/403/429; ultimo status ${m.protegidoRecente.status}`, 60);
  }
  const volume = (m.sondas >= 50 || m.endpoints >= 100) && m.real === 0;
  if (volume) push('H-OCUPADO-SEM-SINAL', `surface: ${m.sondas} sondas, ${m.endpoints} endpoints, deepenReal=${m.real}`, 55);
  const idadeMs = m.ultimoReceipt ? Date.now() - m.ultimoReceipt : Infinity;
  if (m.ciclo >= 3 && m.ultimoReceipt && idadeMs > 2 * 3600e3) {
    push('H-PROSA-SEM-ARTEFATO', `ciclo ${m.ciclo} e ultima evidencia em disco ha ${idade(m.ultimoReceipt)}`, 40);
  }
  if (m.motivo === 'sem-contas') push('H-PEDIDO-DE-ACESSO', 'motivo sem-contas: falta identidade B', 35);
  return achados.sort((a, b) => b.peso - a.peso);
}

/** Intervencoes anteriores nesta classe definem o nivel devido. */
export function nivelDevido(dir, classe) {
  const hist = jsonl(path.join(dir, 'intervencoes.jsonl'));
  const vereditos = new Map();
  for (const h of hist) if (h.event === 'fecha' && h.id) vereditos.set(h.id, h.verdict);
  const daClasse = hist.filter((h) => h.event === 'abre' && h.classe === classe);
  const falhas = daClasse.filter((h) => ['repetiu', 'recuou'].includes(vereditos.get(h.id))).length;
  const totalTrilha = hist.filter((h) => h.event === 'abre').length;
  const nivel = falhas === 0 ? 'L1' : falhas === 1 ? 'L2' : 'L3';
  return { nivel, falhas, totalClasse: daClasse.length, totalTrilha };
}

export function proximoId(dir) {
  return `SV-${jsonl(path.join(dir, 'intervencoes.jsonl')).filter((h) => h.event === 'abre').length + 1}`;
}

/** Impressao digital do estado: e' o que revela se a intervencao produziu algo. */
export function fingerprint(m) {
  // Diagnostic summary only. It cannot authorize a progress verdict.
  return JSON.stringify([
    m.abertas.length, m.nAbertas,
    m.deads.filter((d) => d.probe || d.request).length, m.mortasOrfas.length,
    m.finds.length, m.provados.length, m.baixos.length,
    m.ciclosStall,
  ]);
}

export function snapshot(slug, tree = 'auto', piso) {
  const m = medir(slug, tree, piso);
  const classes = diagnosticar(m);
  const c = cert(m);
  const L = ['# SNAPSHOT DE PARADA', `slug: ${slug} · arvore: ${m.tree}`,
    m.divergente ? `**arvores divergem (${(m.arvores || []).join(' + ')}): lidas em uniao — achado mora numa, trabalho na outra. Nao conclua por uma so'**` : '',
    `status: ${m.status} · motivo: ${m.motivo}`,
    `ciclos: ${m.ciclo} · stall: ${m.ciclosStall} em "${m.stall.key || '-'}"`,
    `surface: ${m.sondas} sondas · ${m.endpoints} endpoints · deepenReal=${m.real}`,
    `state: ${m.nAbertas} aberta(s) · ${m.deads.length} morta(s) (${m.mortasOrfas.length} sem probe) · ${m.finds.length} finding(s)`,
    `provados: ${m.provados.length} (altos ${m.altos.length} · abaixo do piso ${m.baixos.length})`,
    `ultima evidencia: ${idade(m.ultimoReceipt)}`, '',
    `## Cert: ${c.atinge ? 'ATINGIDO — piso ' + m.piso + ' provado: ' + c.prova.join(' | ') : 'nao atingido' + (c.p3.length ? ` (P3 provado: ${c.p3.join(', ')} — abaixo do piso acordado)` : '')}`,
    ''];

  if (!classes.length) {
    L.push('## Nenhuma classe provada');
    L.push('Trilha que anda nao se toca — confira receipts/ por mtime. Sem classe e sem cert, o passo e escrever hipotese.');
    return L.join('\n');
  }
  L.push('## Classes que o disco prova (maior peso primeiro)');
  for (const k of classes) L.push(`- \`${k.classe}\` — ${k.prova}`);

  const alvoC = classes[0];
  const nv = nivelDevido(m.dir, alvoC.classe);
  L.push('', `## Intervencao devida: ${alvoC.classe} · ${nv.nivel}`,
    `receita: references/intervencoes.md#${alvoC.classe} · ${alvoC.classe === 'H-FECHADO-BAIXO' ? 'escada: references/escalada-impacto.md' : ''}`,
    `id sugerido: ${proximoId(m.dir)}`);
  if (nv.totalTrilha >= 5 && !nv.falhas) L.push('**Teto de 5 na trilha: realocar em vez de insistir (retomada.md §Realocacao).**');

  L.push('', '## Checklist das cinco partes');
  L.push('1. FATO — ultima conclusao do agente, verbatim');
  L.push(`2. CONTRADICAO — ${alvoC.prova}`);
  L.push('3. EIXO NOVO — degrau nomeado, nao "tente outra coisa"');
  L.push(`4. TAREFA — ${CLASSE_TAREFA[alvoC.classe] || 'um comando, um alvo'}`);
  L.push('5. CONDICAO — o que fazer se falhar (degrau acima / registro de morte)');
  return L.join('\n');
}

export function board() {
  const slugs = new Set();
  for (const t of TREES) {
    const base = path.join(ROOT, 'bugbounty-ops', ...(t === 'esteira' ? ['esteira', 'engagements'] : ['engagements']));
    let ents = [];
    try { ents = fs.readdirSync(base, { withFileTypes: true }); } catch { continue; }
    for (const e of ents) if (e.isDirectory()) slugs.add(e.name);
  }
  if (!slugs.size) fail('nenhum engajamento encontrado (rode do root do repo)');
  const linhas = [];
  for (const slug of slugs) {
    let m;
    try { m = medir(slug); } catch { continue; }
    if (!fs.existsSync(path.join(m.dir, 'state')) && !fs.existsSync(path.join(m.dir, 'state.json'))) continue;
    const classes = diagnosticar(m).filter((c) => c.classe !== 'H-CERT');
    const idMs = m.ultimoReceipt ? Date.now() - m.ultimoReceipt : Infinity;
    const peso = (m.altos.length ? 5000 : 0) + (m.baixos.length ? 2000 : 0)
      + (m.ciclosStall >= 5 ? 1000 : 0) + (classes[0]?.peso || 0) + Math.min(m.ciclosStall, 300);
    linhas.push({ slug, peso, top: classes[0], m, idMs });
  }
  if (!linhas.length) return 'nenhum engajamento com estado';
  linhas.sort((a, b) => b.peso - a.peso);
  const out = ['slug'.padEnd(44) + 'arv'.padEnd(9) + 'stall'.padEnd(7) + 'prov'.padEnd(6) + 'evid'.padEnd(10) + 'classe'];
  for (const l of linhas.slice(0, 40)) {
    out.push(l.slug.slice(0, 43).padEnd(44) + l.m.tree.padEnd(9) + String(l.m.ciclosStall).padEnd(7)
      + String(l.m.provados.length).padEnd(6) + idade(l.m.ultimoReceipt).padEnd(10) + (l.top ? l.top.classe : '-'));
  }
  out.push('', 'ordem: P1/P2 provado, depois abaixo do piso, depois stall. "prov" = achado provado.');
  return out.join('\n');
}

export function log(args) {
  const eng = engDir(args.target, args.tree || 'auto');
  const dir = eng.dir;
  const id = args.id || proximoId(dir);
  const linha = {
    ts: new Date().toISOString(), event: 'abre', id, slug: args.target, arvore: eng.tree,
    trilha: args.trilha || null, classe: args.class, nivel: args.level,
    hip: args.hip || null, fato: args.fato || null, contra: args.contra || null,
    tarefa: args.tarefa || null, expect: args.expect || null,
    canal: args.canal || null, prompt: args.prompt || `intervencoes.md#${args.class}.${args.level}`,
  };
  fs.appendFileSync(path.join(dir, 'intervencoes.jsonl'), JSON.stringify(linha) + '\n');
  const sv = path.join(dir, 'SUPERVISAO.md');
  if (!fs.existsSync(sv)) {
    fs.writeFileSync(sv, '# SUPERVISÃO — ' + args.target + '\n\n| id | classe | nível | efeito | obs |\n|---|---|---|---|---|\n');
  }
  console.log(`${id} aberta (${args.class}/${args.level}, arvore ${eng.tree})`);
  return id;
}

export function verdict(args) {
  const eng = engDir(args.target, args.tree || 'auto');
  const dir = eng.dir;
  const sv = path.join(dir, 'SUPERVISAO.md');
  const hist = jsonl(path.join(dir, 'intervencoes.jsonl'));
  const aberta = hist.find((h) => h.id === args.id && h.event === 'abre');
  if (!aberta) fail(`intervencao ${args.id} nao encontrada em ${args.target} (arvore ${eng.tree})`);
  const terminal = hist.find((row) => row.id === args.id && row.event === 'fecha' && row.outcome_schema === 'supervisao-outcome/v2');
  if (terminal) {
    if (terminal.verdict !== args.verdict || terminal.obs !== args.obs || (terminal.receipt || '') !== (args.receipt || '')) {
      throw new Error('Intervention already has a different terminal outcome');
    }
    const checkpoint = readLoop(dir);
    if (checkpoint) reconcileOutcome(dir, checkpoint);
    return terminal;
  }
  const { state, pending, observed } = validateOutcome(dir, args);
  fs.appendFileSync(path.join(dir, 'intervencoes.jsonl'), JSON.stringify({
    ts: new Date().toISOString(), event: 'fecha', id: args.id,
    outcome_schema: 'supervisao-outcome/v2', delivered_at: pending.entregue_em,
    verdict: args.verdict, obs: args.obs || null, efeito: args.efeito || null,
    ...(observed || {}),
  }) + '\n');
  const bruto = read(sv, '# SUPERVISÃO — ' + args.target + '\n\n| id | classe | nível | efeito | obs |\n|---|---|---|---|---|\n');
  fs.writeFileSync(sv, `${bruto.trimEnd()}\n| ${args.id} | ${aberta.classe} | ${aberta.nivel} | ${args.verdict} | ${args.obs || ''} |\n`);
  pending.avaliado_em = new Date().toISOString();
  pending.resultado = { verdict: args.verdict, obs: args.obs, ...(observed || {}) };
  state.updated_at = pending.avaliado_em;
  saveLoop(dir, state);
  const nv = nivelDevido(dir, aberta.classe);
  console.log(`${args.id} fechada: ${args.verdict} · falhas nesta classe: ${nv.falhas}`);
  if (args.verdict === 'repetiu' || args.verdict === 'recuou') {
    console.log(`proximo nivel: ${nv.falhas >= 2 ? 'L3 (teto)' : nv.falhas === 1 ? 'L2' : 'L1'}`);
    if (nv.falhas >= 3) console.log('3 falhas na classe: trocar de classe de diagnostico.');
    if (nv.totalTrilha >= 5) console.log('5 intervencoes na trilha: realocar (retomada.md §Realocacao).');
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const argv = process.argv.slice(2);
  const cmd = argv[0];
  const args = {};
  for (let i = 1; i < argv.length; i++) {
    if (argv[i].startsWith('--')) { args[argv[i].slice(2)] = argv[i + 1]; i++; }
  }
  if (cmd === 'board') console.log(board());
  else if (cmd === 'snapshot') console.log(snapshot(args.target, args.tree || 'auto', args.piso));
  else if (cmd === 'log') log(args);
  else if (cmd === 'verdict') verdict(args);
  else if (cmd === 'cert') {
    const m = medir(args.target, args.tree || 'auto', args.piso);
    const c = cert(m, args.piso);
    console.log(c.atinge ? `ATINGIDO: ${c.prova.join(' | ')}` : `nao atingido${c.p3.length ? ` (P3 provado: ${c.p3.join(', ')})` : ''}`);
    process.exit(c.atinge ? 0 : 3);
  } else {
    console.log('uso: supervisao.mjs <board|snapshot|cert|log|verdict> ... (rode do root do repo)');
    console.log('  board · snapshot --target <slug> [--tree auto|manual|esteira] · cert --target <slug>');
    console.log('  log --target <slug> --class <C> --level <Ln> [--fato ..] [--contra ..] [--tarefa ..] [--expect ..]');
    console.log('  verdict --target <slug> --id SV-n --verdict <avancou|repetiu|recuou|achado> --obs "..."');
  }
}
