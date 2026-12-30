import { PREREQUISITES, isUnlockableToday } from './prerequisite.mjs';

const LABEL = {
  'missing-identity': 'destravável hoje',
  'missing-real-object': 'falta objeto real',
  'missing-money': 'falta dinheiro',
  'missing-instrument': 'falta instrumento',
  'target-changed': 'espera o alvo mudar',
  'scope-prohibited': 'escopo proíbe',
};

export function renderHeadline({ total, unlockableToday }) {
  return `${total} portas, ${unlockableToday} destraváveis hoje`;
}

function doorLines(door) {
  const out = [`- **${door.id ?? '?'}** — ${door.surface ?? 'superfície não registrada'}`];
  if (door.tested) out.push(`  - testado: ${door.tested}`);
  if (door.measured) out.push(`  - medido: ${door.measured}`);
  if (door.reopen_on) out.push(`  - reabre se: ${door.reopen_on}`);
  if (door.evidence) out.push(`  - evidência: ${door.evidence}`);
  return out;
}

export function renderDoors({ slug, classifications, closed = [], unknown = [], summary, coverage, unparsed = [], unparsedLocations = [] }) {
  const lines = [`# Portas — ${slug}`, '', `**${renderHeadline(summary)}**`, ''];
  const reopenCount = classifications.filter(({ door }) => door.reopen_on).length;
  lines.push(`${reopenCount} registro(s) com condição de reabertura declarada`, '');

  if (coverage?.payable === false) {
    lines.push(`> ${coverage.reason}`, '');
  } else if (coverage) {
    lines.push('## Cobertura', '');
    lines.push(`- ativos elegíveis testáveis por HTTP: **${coverage.http.declared}**`);
    lines.push(`- hosts com hipótese: **${coverage.http.touched.length}**`);
    lines.push(`- ativos HTTP com zero hipótese: **${coverage.http.zero.length}**`);
    lines.push(`- mobile (fora do denominador HTTP): ${coverage.mobile}`);
    lines.push(`- outros não testáveis por HTTP: ${coverage.other}`);
    lines.push(`- wildcard no escopo: ${coverage.wildcard}`);
    lines.push('');
    if (coverage.http.zero.length) {
      lines.push('| ativo HTTP sem hipótese |', '|---|');
      for (const host of coverage.http.zero.slice(0, 15)) lines.push(`| \`${host}\` |`);
      lines.push('');
    }
  }

  lines.push('## Portas', '');
  for (const prerequisite of PREREQUISITES) {
    const items = classifications.filter((c) => c.prerequisite === prerequisite);
    if (!items.length) continue;
    lines.push(`### ${LABEL[prerequisite]} (\`${prerequisite}\`) — ${items.length}`, '');
    for (const { door } of items) lines.push(...doorLines(door));
    lines.push('');
  }

  if (closed.length) {
    lines.push(`### fechadas por medição — ${closed.length}`, '');
    lines.push('Testadas até o fim e não separaram nada. Não são portas e não gastam orçamento.', '');
    for (const { door } of closed) lines.push(...doorLines(door));
    lines.push('');
  }

  if (unknown.length) {
    lines.push(`### sem razão declarada — ${unknown.length}`, '');
    lines.push('O registro não diz por que fechou. Não infiro a categoria: fica visível e sem palpite.', '');
    for (const { door } of unknown) lines.push(...doorLines(door));
    lines.push('');
  }

  if (unparsed.length) {
    lines.push('## Registros não reconhecidos', '');
    lines.push(`${unparsed.length} linha(s) de dead-end em formato desconhecido ou com JSON ilegível.`, '');
    for (const { file, line } of unparsedLocations) lines.push(`- \`${file}:${line}\``);
    if (unparsedLocations.length) lines.push('');
  }

  return `${lines.join('\n')}\n`;
}

export { isUnlockableToday };
