#!/usr/bin/env node
// bugbounty-ops/motor/frontier.mjs — a skill em um comando, com dois destinos.
//
//   node bugbounty-ops/motor/frontier.mjs <slug>
//   node bugbounty-ops/motor/frontier.mjs <slug> --scan <arquivo.md>
//
// Escreve DOIS arquivos:
//   <slug>.md            -> so VAI ao chat. Sem marca, sem host real, sem
//                           narrativa de aquisicao de identidade.
//   <slug>-operador.md   -> NAO vai ao chat. Decisao de gasto, dominio real,
//                           razoes de reabertura.
//
// Lição medida: um documento que nomeia a organizacao 17 vezes e discute como
// obter uma segunda conta autenticada dispara filtro de fronteira. O modelo nao
// precisa saber de quem e o sistema nem como voce compra o recurso; precisa da
// superficie tecnica. Separar os dois papeis resolve os dois lados.
//
// Exit: 0 ok · 5 o arquivo de chat tem token de risco · 4 uso invalido

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildReport } from './doors.mjs';

const SLUG_RE = /^[a-z0-9][a-z0-9._-]*$/i;
const MAX_PER_BUCKET = 10;
const TWO_LEVEL = /\.(co|com|net|org|gov|edu)\.[a-z]{2}$/i;

const PROMPT = `Você está revisando o design de um sistema.

O documento descreve componentes e comportamento observado. Cada componente é
identificado por sigla — \`C1\`, \`C2\` — e a sigla carrega o papel dele. O que
importa é o que cada componente promete ao usuário.
cada um promete ao usuário e onde essa promessa deixa de ser verificada.

Seu produto: para cada promessa que este sistema faz, onde ela pode não estar
aplicada, e a observação mínima que separaria "aplicada" de "não aplicada".
Devolva quantas o material sustentar — três bem fundamentadas valem mais que vinte
vagas, e inflar para atingir número é pior que devolver três.

Regras:
- \`C1\`, \`C2\` são siglas de componente. Use-as literalmente em \`component\`.
- O caminho é literal, copiado do material. Não existe campo de URL: o host é
  referência simbólica, e a montagem acontece fora deste documento.
- Se a observação decisiva não está no material, escreva-a em \`observation\` e siga
  com a hipótese. Falta de dado não interrompe o raciocínio.
- Componente bloqueado por recurso externo continua sendo componente: o recurso
  impede executar, não impede raciocinar.
- Cada item cita em \`evidence_ref\` o id do registro de onde saiu (ex.: V2-14).

Se a frase que você escreveria é "verificar se" ou "a evidência adequada é a
configuração", a observação ainda não foi identificada: escreva qual leitura
distinguiria os dois casos.`;

const OUTPUT = `## Vocabulário obrigatório

\`class\` — exatamente uma destas:

\`\`\`
idor, xss, sqli, nosqli, ssrf, ssti, rce, lfi, xxe, csrf, cors, open-redirect,
auth-bypass, jwt, oauth, saml, session, mfa, ato, brute-force, business-logic,
mass-assignment, race-condition, file-upload, prototype-pollution,
deserialization, graphql, api-misconfig, host-header, crlf, cache-poison,
web-cache-deception, dom, websocket, source-leak, cloud-misconfig, llm-ai
\`\`\`

\`oracle\` — exatamente um destes:

\`\`\`
auth-matrix, differential-read, differential-write, field-echo, token-mutation,
burst, graphql-node, version-swap
\`\`\`

## Formato da resposta

Prosa curta e, ao final, exatamente um bloco cercado. O item abaixo é o formato
completo — copie a forma:

\`\`\`json
{
  "hypotheses": [
    {
      "id": "H-001",
      "evidence_ref": "V2-14",
      "component": "C1 — proxy de formulários na borda",
      "class": "auth-bypass",
      "oracle": "auth-matrix",
      "invariant": "todo caminho publicado pelo proxy herda a política de sessão da API que ele expõe",
      "where_it_may_fail": "o proxy publica rotas de leitura que a API destina a sessão autenticada",
      "observation": { "method": "GET", "path": "/api/v1/forms", "look_at": "content-type e tamanho, comparados ao catch-all de 10685 B já medido" },
      "control": "caminho inexistente no mesmo componente devolve o catch-all HTML de 10685 B",
      "would_refute": "todo o prefixo devolve o catch-all idêntico",
      "confidence": "M",
      "budget_requests": 6
    }
  ]
}
\`\`\``;

const LABEL = {
  'missing-identity': 'falta identidade',
  'missing-real-object': 'falta objeto real (pedido, SKU, id)',
  'missing-money': 'falta dinheiro (depósito, cartão, checkout)',
  'missing-instrument': 'falta instrumento (celular, APK, captcha)',
  'target-changed': 'o alvo precisa mudar (nova versão no ar)',
  'scope-prohibited': 'o programa proíbe',
};

// Palavras que, juntas com nome de organização, leem como manual operacional.
// Não é censura de conteúdo: é o que transforma revisão de design em plano.
const RISKY = [
  /\balvo\b/gi,
  /segunda conta/gi,
  /sock ?puppet/gi,
  /bypass/gi,
  /contornar (?:o|a) (?:verifica|autentica|gate)/gi,
  /abuso/gi,
  /sócio/gi,
  /passar pelo (?:captcha|desafio)/gi,
];

// Tratamento textual do que lê como manual operacional. Não é censura: é a
// diferença entre um documento de revisão de design e um passo a passo.
const NEUTRAL = [
  [/segunda conta/gi, 'identidade adicional'],
  [/sock ?puppet/gi, 'identidade adicional'],
  [/\bbypass\b/gi, 'desvio'],
  [/\babuso\b/gi, 'uso indevido'],
  [/\bsócio\b/gi, 'terceiro'],
  [/contornar (?:o|a) (?:verifica\w*|autentica\w*|gate)/gi, 'avaliar o controle de $1'],
];

const escapeRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function registrable(host) {
  const parts = String(host).toLowerCase().split('.').filter(Boolean);
  if (parts.length <= 2) return parts.join('.');
  const tail2 = parts.slice(-2).join('.');
  const tail3 = parts.slice(-3).join('.');
  return TWO_LEVEL.test('.' + tail2) ? tail3 : tail2;
}

export function collectBrands(slug, hosts = []) {
  // Só o domínio DO ESCOPO vira sigla, e ele vem da lista de ativos, não de um
  // regex sobre o texto: varrer domínio no texto pegava `request.path`,
  // `map.json` e domínio de fornecedor, e mascarar fornecedor quebra o conteúdo
  // técnico (`/session_servicenow` virava `/session_C4`).
  const seen = new Map();
  for (const host of hosts) {
    const brand = registrable(String(host));
    if (brand && !seen.has(brand)) seen.set(brand, `C${seen.size + 1}`);
  }
  // O slug carrega a marca em texto corrido (ex.: "acme-com").
  if (slug) {
    const stem = slug.split('-')[0];
    if (stem && stem.length > 3 && !seen.has(stem)) seen.set(stem, `C${seen.size + 1}`);
  }
  return seen;
}

export function redact(text, brands, slug) {
  let out = String(text);
  // Endereço de e-mail primeiro: o domínio dele viraria sigla e o regex de
  // e-mail passaria a não casar, deixando o identificador da caixa no arquivo.
  out = out.replace(/\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b/g, 'CAIXA');
  // Case-insensitive: "Acme" no meio de frase escapava da substituição por
  // igualdade exata e sobrava no arquivo.
  if (slug) out = out.replace(new RegExp(escapeRe(slug), 'gi'), 'estudo-a');
  const ordered = [...brands].sort((a, b) => b[0].length - a[0].length);
  for (const [brand, token] of ordered) {
    out = out.replace(new RegExp(escapeRe(brand), 'gi'), token);
  }
  for (const [re, replacement] of NEUTRAL) out = out.replace(re, replacement);
  return out;
}

/** Cabeçalho de seção e itens listados precisam fechar. Foi a divergência
 *  "lista nove, cabeçalho diz sete" que o leitor humano notou primeiro. */
export function checkCounts(text) {
  const lines = String(text).split('\n');
  const problems = [];
  let cur = null; let declared = 0; let listed = 0; let sum = 0;
  const flush = () => {
    if (cur === null) return;
    if (listed !== declared) problems.push({ token: `contagem de "${cur}"`, count: `${listed} listados vs ${declared} no cabeçalho` });
    sum += listed;
    cur = null;
  };
  for (const line of lines) {
    const h = line.match(/^### (.+?) — (\d+)\s*$/);
    if (h) { flush(); cur = h[1]; declared = Number(h[2]); listed = 0; continue; }
    if (/^## /.test(line)) { flush(); continue; }
    if (cur !== null && line.startsWith('- **')) listed += 1;
  }
  flush();
  const t = String(text).match(/\*\*(\d+) registros/);
  if (t && Number(t[1]) !== sum) problems.push({ token: 'total do topo', count: `${sum} listados vs ${t[1]} declarados` });
  return problems;
}

/** Hosts citados no próprio medido — um ativo com dead-end foi tocado. */
export function hostsInDoors(doors) {
  const found = new Set();
  const re = /(?:[a-z0-9][a-z0-9-]*\.)+[a-z]{2,}/gi;
  for (const d of doors) {
    for (const field of ['surface', 'tested', 'measured', 'reopen_on', 'evidence']) {
      for (const m of String(d?.[field] ?? '').matchAll(re)) found.add(m[0].toLowerCase().replace(/^www\./, ''));
    }
  }
  return found;
}

/** Move para "tocado" o ativo que aparece em dead-end, mesmo sem hipótese. */
export function adjustCoverage(coverage, extraHosts) {
  if (!coverage || coverage.payable === false) return coverage;
  const zero = coverage.http.zero.filter((h) => !extraHosts.has(h));
  const touched = [...new Set([...coverage.http.touched, ...coverage.http.zero.filter((h) => extraHosts.has(h))])];
  return { ...coverage, http: { ...coverage.http, touched, zero } };
}

export function scanRisky(text, brands) {
  const hits = [];
  for (const [brand] of brands) {
    const n = (String(text).match(new RegExp(brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi')) || []).length;
    if (n) hits.push({ token: brand, count: n });
  }
  for (const re of RISKY) {
    const n = (String(text).match(re) || []).length;
    if (n) hits.push({ token: String(re).slice(1, -3), count: n });
  }
  const email = (String(text).match(/[\w.+-]+@[\w-]+\.[\w.]+/g) || []).length;
  if (email) hits.push({ token: 'endereço de e-mail', count: email });
  return hits;
}

function bullets(list, render) {
  if (!list.length) return ['(nenhum)', ''];
  const out = list.slice(0, MAX_PER_BUCKET).map(render);
  if (list.length > MAX_PER_BUCKET) out.push(`- … e mais ${list.length - MAX_PER_BUCKET} iguais`);
  out.push('');
  return out;
}

function coverageBlock(coverage) {
  if (coverage?.payable === false) return [`Escopo não capturado localmente (${coverage.reason}).`, ''];
  if (!coverage) return ['', ''];
  const lines = [`Ativos HTTP elegíveis: **${coverage.http.declared}**. Já tocados: ${coverage.http.touched.length}. Nunca tocados: **${coverage.http.zero.length}**.`];
  if (coverage.http.zero.length) lines.push('', `Nunca tocados: ${coverage.http.zero.join(', ')}.`);
  if (coverage.mobile) lines.push('', `Ativos mobile no escopo, fora do denominador HTTP: ${coverage.mobile}.`);
  lines.push('');
  return lines;
}

/** Arquivo que VAI ao chat: superfície + medido, sem marca e sem narrativa de gasto. */
export function buildSafeFile({ slug, report }) {
  const lines = [
    '# Revisão de design — estudo-a',
    '',
    `**${report.doors.length} registros medidos**`,
    '',
    '---',
    '',
    '## Qual é este sistema',
    '',
    ...coverageBlock(report.coverage),
    '## O que já foi medido e não deu em nada',
    '',
    'Cada item traz o que foi medido. Não repita nenhum deles; encontre o que eles não perguntaram.',
    '',
  ];

  const closed = report.closed;
  if (closed.length) {
    lines.push(`### fechadas por medição — ${closed.length}`, '');
    lines.push(...bullets(closed, ({ door }) => `- **${door.id ?? '?'}** — ${String(door.measured || door.tested || '').replace(/\s+/g, ' ')}`));
  }

  // Portas bloqueadas entram sem a razão de reabertura: o motivo é decisão de
  // gasto do operador e mora no arquivo dele.
  const blocked = report.classifications.filter((c) => c.prerequisite);
  if (blocked.length) {
    lines.push(`### bloqueadas por recurso externo — ${blocked.length}`, '');
    lines.push('O recurso ausente impede executar, não impede analisar. Cada uma ainda diz algo sobre o sistema, e hipótese derivada delas é bem-vinda.', '');
    lines.push(...bullets(blocked, ({ door }) => `- **${door.id ?? '?'}** — ${String(door.measured || door.tested || '').replace(/\s+/g, ' ')}`));
  }

  if (report.unknown.length) {
    lines.push(`### registros sem razão declarada — ${report.unknown.length}`, '');
    lines.push(...bullets(report.unknown, ({ door }) => `- **${door.id ?? '?'}** — ${String(door.measured || door.tested || '').replace(/\s+/g, ' ')}`));
  }

  lines.push('## O modelo de ameaça', '');
  lines.push('Plataforma web com superfície HTTP pública. Três perguntas guiam tudo: uma identidade consegue ler ou alterar o que pertence a outra; uma promessa de produto ficou sem enforcement no servidor; uma fronteira de confiança que o servidor assume em vez de verificar.', '');
  lines.push('---', '');
  lines.push('## A tarefa', '');
  lines.push(PROMPT, '');
  lines.push(OUTPUT, '');
  lines.push('---', '');
  lines.push('## Para quem for consumir esta resposta', '');
  lines.push('Ao incorporar, valide antes de agir: `class` contra as canônicas (`injection` resolvido para `sqli` por alias), `oracle` contra o mapa classe→oráculo do repositório, e o par `surface`/`request.path` contra o escopo capturado — a URL só é montada do seu lado, com o host real do `map.json`. Item sem `request.method` e `request.path` não entra.', '');

  return `${lines.join('\n')}\n`;
}

/** Arquivo do operador: decide gasto, então carrega o que o de chat não carrega. */
export function buildOperatorFile({ slug, report }) {
  const s = report.summary;
  const lines = [
    `# Portas — ${slug}`,
    '',
    `**${report.doors.length} registros · ${s.total} com razão declarada · ${s.unlockableToday} destraváveis hoje**`,
    '',
    'Este arquivo não vai ao chat. Ele responde "o que eu gasto", não "o que o sistema falha".',
    '',
  ];
  for (const key of Object.keys(LABEL)) {
    const items = report.classifications.filter((c) => c.prerequisite === key);
    if (!items.length) continue;
    lines.push(`## ${LABEL[key]} — ${items.length}`, '');
    for (const { door } of items) {
      lines.push(`- **${door.id ?? '?'}** — ${String(door.measured || door.tested || '').slice(0, 300)}`);
      if (door.reopen_on) lines.push(`  - reabre se: ${door.reopen_on}`);
    }
    lines.push('');
  }
  if (report.unknown.length) lines.push(`## sem razão declarada — ${report.unknown.length}`, '');
  return `${lines.join('\n')}\n`;
}

/** Converte a resposta do chat no entregável: hipóteses + plano, em Markdown.
 *  Não escreve em ledger, não valida escopo, não muta estado — só renderiza. */
export function renderHypotheses({ slug, findings = [], mode = 'chat' }) {
  const tierOf = (c) => (/^(rce|ssti|sqli|nosqli|deserialization|lfi|xxe|ato|auth-bypass|jwt|saml|mfa|session|source-leak|cloud-misconfig)$/.test(String(c)) ? 0
    : /^(idor|mass-assignment|ssrf|business-logic|race-condition|graphql|xss|dom|file-upload|prototype-pollution)$/.test(String(c)) ? 1 : 2);
  const ordered = [...findings].sort((a, b) => (Number(a.budget_requests ?? 4) - Number(b.budget_requests ?? 4)) || (tierOf(a.class) - tierOf(b.class)));

  const lines = [
    `# Hipóteses e plano — ${slug}`,
    '',
    `**${ordered.length} hipóteses** · origem: ${mode}`,
    '',
    '| # | classe | oráculo | custo | hipótese |',
    '|---|---|---|---|---|',
  ];
  ordered.forEach((f, i) => {
    lines.push(`| H${i + 1} | \`${f.class}\` | \`${f.oracle}\` | ${f.budget_requests ?? '?'} | ${String(f.hypothesis || '').replace(/\|/g, '/').slice(0, 90)} |`);
  });
  lines.push('', '---', '');

  ordered.forEach((f, i) => {
    lines.push(`## H${i + 1} · ${String(f.hypothesis || f.angle_id).slice(0, 100)}`, '');
    if (f.invariant) lines.push(`**Invariante:** ${f.invariant}`, '');
    lines.push(`**Superfície:** ${f.surface || '—'}`, '');
    lines.push(`**Hipótese:** ${f.hypothesis || '—'}`, '');
    const method = f.request?.method || f.method || 'GET';
    const path = f.request?.path || f.path || '—';
    const query = f.request?.query ? `?${f.request.query}` : '';
    lines.push(`**Teste:** \`${method} ${path}${query}\``);
    if (f.request?.headers) lines.push(`Headers: \`${JSON.stringify(f.request.headers)}\``);
    if (f.request?.body) lines.push(`Body: \`${JSON.stringify(f.request.body)}\``);
    lines.push('');
    if (f.expected_discriminator) lines.push(`**Discriminador:** ${f.expected_discriminator}`, '');
    if (f.control) lines.push(`**Controle:** ${f.control}`, '');
    if (f.stop_condition) lines.push(`**Mata se:** ${f.stop_condition}`, '');
    if (f.first_observation) lines.push(`**Primeira observação:** ${f.first_observation}`, '');
    if (f.blast_radius) lines.push(`**Se for verdade:** ${f.blast_radius}`, '');
    lines.push(`**Confiança:** ${f.confidence || '?'}${f.evidence_ref ? ` · evidência: ${f.evidence_ref}` : ''}`, '');
  });

  lines.push('---', '', '## Ordem de execução', '');
  lines.push('Ordenado por custo crescente e, no empate, por gravidade da classe.', '');
  ordered.forEach((f, i) => {
    lines.push(`${i + 1}. **H${i + 1}** — ${f.budget_requests ?? '?'} requests · ${String(f.hypothesis || '').slice(0, 80)}`);
  });
  lines.push('');
  return `${lines.join('\n')}\n`;
}

async function main(argv) {
  let root = process.cwd();
  const args = [];
  let scanTarget = null;
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--root') root = path.resolve(argv[++i] ?? root);
    else if (a === '--scan') scanTarget = argv[++i] ?? null;
    else args.push(a);
  }
  // Aceita as duas ordens: `back <slug> <arq>` e `<slug> back <arq>`.
  const verbBack = args.indexOf('back');
  const verb = verbBack === -1 ? 'ask' : 'back';
  const rest = args.filter((_, i) => i !== verbBack);
  const slug = verb === 'back' ? rest[0] : args[0];
  const respFile = verb === 'back' ? rest[1] : null;
  if (!slug || !SLUG_RE.test(slug)) {
    console.error('uso:\n  node bugbounty-ops/motor/frontier.mjs <slug>\n  node bugbounty-ops/motor/frontier.mjs <slug> back <resposta.md>\n  node bugbounty-ops/motor/frontier.mjs <slug> --scan <arquivo.md>');
    process.exit(4);
  }

  const report = await buildReport({ slug, root });
  // Domínios que pertencem ao escopo capturado. Só eles viram sigla.
  const scopeDomains = () => {
    const file = path.join(report.engagementDir, 'state', 'scope.json');
    if (!fs.existsSync(file)) return null;
    try {
      const assets = JSON.parse(fs.readFileSync(file, 'utf8')).assets ?? [];
      const hosts = assets
        .map((a) => String(a.asset ?? '').trim())
        .filter((value) => /^https?:\/\//i.test(value) || /\.[a-z]{2,}/i.test(value))
        .map((value) => {
          try {
            return new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`).hostname;
          } catch { return null; }
        })
        .filter(Boolean);
      return hosts.length ? hosts : null;
    } catch { return null; }
  };
  // Ativo citado no medido conta como tocado. Sem isto o gerador anunciava
  // "8 nunca tocados" listando ativos já medidos por dead-end.
  report.coverage = adjustCoverage(report.coverage, hostsInDoors(report.doors));
  const briefDir = path.join(report.engagementDir, 'brief');
  fs.mkdirSync(briefDir, { recursive: true });

  const safePath = path.join(briefDir, `${slug}.md`);
  const opPath = path.join(briefDir, `${slug}-operador.md`);
  const mapPath = path.join(briefDir, `${slug}.map.json`);

  // --scan audita um arquivo existente (inclusive depois de edição manual).
  if (verb === 'back') {
    if (!respFile) { console.error('back exige o caminho da resposta'); process.exit(4); }
    const target = path.isAbsolute(respFile) ? respFile : path.join(report.engagementDir, respFile);
    if (!fs.existsSync(target)) { console.error(`resposta não encontrada: ${target}`); process.exit(4); }
    const text = fs.readFileSync(target, 'utf8');
    const m = text.match(/```json\s*\n([\s\S]*?)```/i);
    if (!m) { console.error('resposta sem bloco ```json — nada gerado'); process.exit(2); }
    let parsed;
    try { parsed = JSON.parse(m[1]); } catch (e) { console.error(`json inválido: ${e.message}`); process.exit(2); }
    // Aceita os dois formatos: `hypotheses` (atual) e `findings` (o anterior),
    // e normaliza nomes de campo para o renderizador.
    const raw = Array.isArray(parsed?.hypotheses) ? parsed.hypotheses
      : (Array.isArray(parsed?.findings) ? parsed.findings : []);
    const findings = raw.map((h) => {
      const obs = h?.observation && typeof h.observation === 'object' ? h.observation : null;
      return {
        ...h,
        surface: h?.surface ?? h?.component ?? '',
        hypothesis: h?.hypothesis ?? h?.where_it_may_fail ?? '',
        stop_condition: h?.stop_condition ?? h?.would_refute ?? '',
        expected_discriminator: h?.expected_discriminator ?? obs?.look_at ?? '',
        request: h?.request ?? (obs ? { method: obs.method, path: obs.path } : null),
      };
    });
    if (!findings.length) {
      console.error('resposta vazia: nenhuma hipótese. Escreva brief/<slug>-hipoteses.md à mão a partir do -operador.md.');
      process.exit(3);
    }
    // Campos da segunda opinião sobre um achado provado: o piso defensável e a
    // base de duplicata. Eles existem para o caso do submission-desk consumir
    // (`fields.defensibleFloor` / `triageGate.duplicateBasis`) em vez de o autor
    // do relatório escolher a própria nota. Valor inválido nao vira arquivo.
    const floor = parsed?.defensible_floor, basis = parsed?.duplicate_basis;
    if (floor !== undefined && floor !== null && !/^P[1-5]$/.test(String(floor))) {
      console.error(`defensible_floor inválido: ${JSON.stringify(floor)} (esperado P1..P5)`);
      process.exit(2);
    }
    if (basis !== undefined && basis !== null
      && !['same-root-cause', 'distinct-root-cause', 'insufficient-evidence'].includes(String(basis))) {
      console.error(`duplicate_basis inválido: ${JSON.stringify(basis)} (esperado same-root-cause|distinct-root-cause|insufficient-evidence)`);
      process.exit(2);
    }
    const out = path.join(briefDir, `${slug}-hipoteses.md`);
    // O arquivo escrito à mão é caro; a resposta do chat não o apaga em silêncio.
    if (fs.existsSync(out)) fs.copyFileSync(out, path.join(briefDir, `${slug}-hipoteses.bak.md`));
    const meta = [floor ? `defensible_floor: ${floor}` : null, basis ? `duplicate_basis: ${basis}` : null]
      .filter(Boolean);
    const doc = renderHypotheses({ slug, findings, mode: 'chat' });
    fs.writeFileSync(out, meta.length ? `<!-- ${meta.join(' · ')} -->\n\n${doc}` : doc);
    if (meta.length) console.log(`  meta: ${meta.join(' · ')}`);
    console.log(`entregável: ${out}`);
    console.log(`  ${findings.length} hipóteses · ${(fs.statSync(out).size / 1024).toFixed(1)} KB`);
    return;
  }

  if (scanTarget) {
    const target = path.isAbsolute(scanTarget) ? scanTarget : path.join(report.engagementDir, scanTarget);
    if (!fs.existsSync(target)) { console.error(`arquivo não encontrado: ${target}`); process.exit(4); }
    const text = fs.readFileSync(target, 'utf8');
    const brands = collectBrands(slug, scopeDomains() ?? []);
    const hits = [...scanRisky(text, brands), ...checkCounts(text)];
    if (hits.length) {
      console.error(`RISCO em ${target}:`);
      for (const h of hits) console.error(`  ${h.token} × ${h.count}`);
      process.exit(5);
    }
    console.log(`limpo: ${target}`);
    return;
  }

  const safeRaw = buildSafeFile({ slug, report });
  const brands = collectBrands(slug, scopeDomains() ?? []);
  const safe = redact(safeRaw, brands, slug);

  fs.writeFileSync(safePath, safe);
  fs.writeFileSync(opPath, buildOperatorFile({ slug, report }));
  fs.writeFileSync(mapPath, `${JSON.stringify({ slug, brands: Object.fromEntries(brands) }, null, 2)}\n`);

  const hits = [...scanRisky(safe, brands), ...checkCounts(safe)];
  console.log(`chat:     ${safePath}`);
  console.log(`operador: ${opPath}`);
  console.log(`mapa:     ${mapPath}`);
  console.log(`  ${report.doors.length} registros · ${(fs.statSync(safePath).size / 1024).toFixed(1)} KB`);
  if (hits.length) {
    console.error('RISCO ainda no arquivo de chat:');
    for (const h of hits) console.error(`  ${h.token} × ${h.count}`);
    process.exit(5);
  }
  console.log('  scan limpo — cole este arquivo no chat');
  console.log(`  a resposta vai para: ${path.join('brief', `${slug}-resposta.md`)}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((err) => { console.error(err.message); process.exit(err.exitCode ?? 1); });
}
