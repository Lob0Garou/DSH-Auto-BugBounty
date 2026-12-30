// As portas do repo nao estao trancadas por falta de raciocinio: estao
// trancadas por falta de gasto. 24 das 63 condicoes substantivas de reabertura
// nomeiam pre-requisito externo (KYC, segunda conta, codigo real de e-mail,
// SKU real, APK, captcha) e 11 esperam o alvo publicar. Este modulo so separa
// essas categorias — a criatividade aplicada continua sendo do modelo.

export const PREREQUISITES = [
  'missing-identity',
  'missing-real-object',
  'missing-money',
  'missing-instrument',
  'target-changed',
  'scope-prohibited',
];

// Ordem importa: o primeiro que casar vence. Escopo primeiro porque nenhum
// recurso destrava o que o programa proibe; dinheiro antes de instrumento
// porque captcha em fluxo de pagamento ainda e pagamento; identidade antes de
// objeto real porque uma conta e o pre-requisito que PRODUZ os objetos — medido
// no repo, inverter os dois move 3 portas de `missing-real-object` para
// `missing-identity` e sobe o k/N de 6 para 9 sem mudar o total (63).
const RULES = [
  ['scope-prohibited', /fora do escopo|ineleg[ií]vel|not in scope|out[- ]of[- ]scope|lista\s+taxativa|n[aã]o est[aá] na lista|escopo pro[ií]be|fora da fronteira/i],
  ['missing-money', /pagamento|dep[oó]sito|cart[aã]o|checkout|comprar|\bcompra\b|billing|payment|deposit/i],
  ['missing-instrument', /\bapk\b|\bipa\b|\badb\b|emulador|captcha|datadome|turnstile|dispositivo|\bdevice\b|\bsms\b|navegador real|browser real/i],
  ['target-changed', /novo deploy|nova vers[aã]o|upgrade|released|\brelease\b|forem removidos|\bvoltem\b|\bbuild\b|middleware|publicar novo/i],
  ['missing-identity', /segunda conta|\bconta\b|\bkyc\b|identidade|credencial|\brole\b|\bpapel\b|verifica[cç][aã]o de e-mail/i],
  ['missing-real-object', /formid|\bsku\b|pedido|\border\b|convite|payout|listing|objeto real|\bid real\b|recurso real/i],
];

const HARD_IDENTITY = /\bkyc\b|captcha|datadome|turnstile|aprov[a-z]*\s+manual/i;

// Medido no repo: de 180 registros normalizados, 63 nomeiam pre-requisito, 17
// dizem que a medicao nao separou nada, e 100 nao dizem nem um nem outro. Sem
// este terceiro balde o relatorio chamaria de "porta" um teste que ja fechou,
// e o denominador do k/N mentiria.
const CLOSED_MEASURED = /n[aã]o mudou|uniforme|sem sinal|no signal|did not|refutad|n[aã]o h[aá] diferen|id[eê]ntic|mesmo resultado|sem diferen[cç]a|no difference|timeout|sem resposta|empty response|0 ?bytes/i;

function reasonOf(door) {
  // O pre-requisito mora na RAZAO, nao na medicao. Medido no repo: classificar
  // pelo texto do que foi testado produz falso positivo por palavra incidental
  // — D77 (AMPScript entregue como texto) caia em `missing-identity` porque a
  // frase menciona a conta usada no teste. So `reopen_on` e `verdict` dizem o
  // que falta; `measured` fica para o balde `fechada por medição`.
  return [door?.reopen_on, door?.verdict].filter(Boolean).join(' ');
}

function measuredOf(door) {
  return [door?.tested, door?.measured].filter(Boolean).join(' ');
}

/** Registro que ja foi medido ate o fim e nao separou nada — nao e porta. */
export function isClosedByMeasurement(door) {
  const blob = measuredOf(door);
  return Boolean(blob) && CLOSED_MEASURED.test(blob);
}

/** @returns {string|null} um de PREREQUISITES, ou null quando a razao nao diz */
export function classifyPrerequisite(door) {
  const reason = reasonOf(door);
  if (!reason) return null;
  for (const [value, re] of RULES) if (re.test(reason)) return value;
  return null;
}

/** Destravavel hoje = identidade que o escopo permite criar, sem KYC/captcha. */
export function isUnlockableToday(prerequisite, door) {
  if (prerequisite !== 'missing-identity') return false;
  return !HARD_IDENTITY.test(reasonOf(door));
}

export function summarizePrerequisites(classifications = []) {
  const counts = Object.fromEntries(PREREQUISITES.map((p) => [p, 0]));
  let unclassified = 0;
  let unlockableToday = 0;
  for (const { door, prerequisite } of classifications) {
    if (!prerequisite) { unclassified += 1; continue; }
    counts[prerequisite] += 1;
    if (isUnlockableToday(prerequisite, door)) unlockableToday += 1;
  }
  return { counts, unclassified, total: classifications.length, unlockableToday };
}
