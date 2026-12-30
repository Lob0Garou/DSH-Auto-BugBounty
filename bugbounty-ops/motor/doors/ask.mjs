// Tres perguntas, uma por arquivo. O texto e enquadrado como revisao
// adversarial de design de um sistema, nao como ataque a um alvo: e assim que o
// modelo responde com analise em vez de recusa, e e a descricao verdadeira do
// trabalho. Hostnames ficam literais porque elegibilidade de escopo e sinal.

import { renderHeadline } from './render.mjs';

export const MODES = ['blind', 'door', 'invariants'];

const FRAME = `Você está revisando um sistema sob revisão adversarial de design.
Você recebe comportamento observado, não código. Seu produto não é uma lista de
"coisas para tentar": é um conjunto de invariantes que o sistema promete e que
podem não estar aplicados. Para cada um, o par diferencial mínimo que separa
"aplicado" de "não aplicado".

Não invente endpoint. Se um invariante exigir uma observação que não está no
material, escreva a observação em \`first_observation\` e siga.`;

const OUTPUT = `## Saída

Prosa curta de leitura e, ao final, exatamente um bloco cercado:

\`\`\`json
{
  "wave": 0,
  "specialist": "frontier",
  "mode": "<modo>",
  "findings": [
    {
      "angle_id": "F-001",
      "surface": "<URL literal + o que ela é>",
      "class": "<uma das 37 classes canônicas>",
      "oracle": "<um dos 8 oráculos>",
      "invariant": "<o que o sistema promete>",
      "hypothesis": "<onde essa promessa pode não ser aplicada>",
      "proving_request": "<MÉTODO URL literal>",
      "expected_discriminator": "<resposta que separa aplicado de não aplicado>",
      "control": "<o mesmo teste onde a promessa É aplicada>",
      "stop_condition": "<que resultado mata a hipótese>",
      "first_observation": "<1 request barato que decide se vale testar>",
      "confidence": "H|M|L",
      "blast_radius": "<o que se lê ou se altera se for verdade>",
      "prerequisite": "<um dos 6 valores>",
      "prerequisite_note": "<o recurso exato que falta, ou null>",
      "budget_requests": 4
    }
  ],
  "intel": [],
  "dead_ends": []
}
\`\`\`
`;

function coverageBrief(coverage) {
  if (!coverage || coverage.payable === false) return `Cobertura: ${coverage?.reason ?? 'não calculada'}.\n`;
  const lines = [
    `Cobertura: ${coverage.http.declared} ativos HTTP elegíveis, ${coverage.http.touched.length} tocados, ${coverage.http.zero.length} com zero hipótese.`,
  ];
  if (coverage.http.zero.length) lines.push(`Ativos HTTP nunca tocados: ${coverage.http.zero.slice(0, 15).join(', ')}.`);
  if (coverage.wildcard) lines.push(`Wildcard no escopo: ${coverage.wildcard}.`);
  return `${lines.join('\n')}\n`;
}

function doorsBrief(report, onlyId = null) {
  const items = onlyId
    ? report.classifications.filter((c) => c.door.id === onlyId)
    : report.classifications;
  if (!items.length) return '';
  const lines = ['## Portas bloqueadas medidas', ''];
  for (const { door, prerequisite } of items) {
    lines.push(`### ${door.id} — ${prerequisite ?? 'não classificada'}`);
    if (door.surface) lines.push(`- superfície: ${door.surface}`);
    if (door.tested) lines.push(`- testado: ${door.tested}`);
    if (door.measured) lines.push(`- medido: ${door.measured}`);
    if (door.reopen_on) lines.push(`- reabre se: ${door.reopen_on}`);
    lines.push('');
  }
  return `${lines.join('\n')}`;
}

const TASK = {
  blind: `## Tarefa (modo blind)

Dado o sistema abaixo, produza os invariantes candidatos e, para cada um, a
hipótese de onde ele não está aplicado. Priorize o que ninguém testou: ativos com
zero hipótese, superfícies com classe nunca exercitada, fronteiras entre
identidades que o material mostra como resolvidas apenas por um dos lados.`,
  door: `## Tarefa (modo door)

A porta abaixo está bloqueada por um pré-requisito classificado. Não proponha
teste novo: proponha o movimento mais barato que satisfaz o pré-requisito, com o
custo declarado em unidade real (0 requests, 1 e-mail, 1 conta, 1 pedido,
dinheiro). Se o pré-requisito não for satisfazível, diga isso e proponha a
alternativa de custo zero.`,
  invariants: `## Tarefa (modo invariants)

Enumerado o produto como promessa: para cada promessa que o material deixa
implícita, qual a invariante correspondente, onde ela pode não estar aplicada, e
qual o par diferencial mínimo que decide. Uma hipótese por invariante, no máximo
25.`,
};

/** @returns {string} texto Markdown pronto para colar */
export function renderAsk({ report, mode, angle = null } = {}) {
  if (!MODES.includes(mode)) {
    const err = new Error(`modo inválido: ${mode} (esperado ${MODES.join('|')})`);
    err.exitCode = 4;
    throw err;
  }
  if (mode === 'door' && !angle) {
    const err = new Error('modo door exige --angle <angle_id>');
    err.exitCode = 4;
    throw err;
  }
  const parts = [
    `# Revisão adversarial — ${report.slug}`,
    '',
    `**${renderHeadline(report.summary)}**`,
    '',
    FRAME,
    '',
    coverageBrief(report.coverage),
    doorsBrief(report, mode === 'door' ? angle : null),
    TASK[mode],
    '',
    OUTPUT,
  ];
  return `${parts.filter((p) => p !== '').join('\n').replace(/\n{3,}/g, '\n\n')}\n`;
}
