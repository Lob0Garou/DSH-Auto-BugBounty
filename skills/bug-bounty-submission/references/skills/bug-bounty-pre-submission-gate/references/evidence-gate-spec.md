# Evidence Gate — especificação do mecanismo

## Submission Desk integration

For normalized cases, the authoritative current input is the explicit
`submission-case/v1` revision and its digest from `desk.mjs status`. Legacy YAML
remains supported as a read-only source; its claims are mapped without inventing
missing run, actor, control or timestamp information. No duplicate YAML file is
required when normalized claims already exist.

Inspect the exact final field values and extracted ZIP as well as raw evidence.
Return a fresh-context decision using the installed Submission Desk
`~/.dsh/skills/bug-bounty-submission/references/skills/submission-desk/references/review-handoff.md` contract. APPROVED WITH CORRECTIONS and HOLD stay
blocked. Approval binds the exact content, not an artifact directory name or a
previous prose assertion of GATE OK. Any relevant changed bytes invalidate it.

Collect all independent discrepancies in one review, marking not-run checks
explicitly. Missing technical evidence returns to the preparing owner as an exact
request; review does not authorize target requests, account creation or payments.
Do not fill or submit forms. The final click remains with the operator.

Regra: **nenhum relatório chega à submissão sem que cada afirmação importante esteja associada a
uma evidência reproduzível, e a aprovação é feita por quem não descobriu o achado.**

A Skill `bug-bounty-pre-submission-gate` é o procedimento. Este arquivo é o mecanismo que faz o
procedimento ser obrigatório, e não opcional.

## As quatro camadas

```
1. Descoberta        agentes investigadores produzem achados + evidência bruta
2. Evidence manifest um arquivo por achado mapeia afirmação -> prova
3. Gate              agente separado, contexto próprio, carrega a Skill
4. Aprovação humana  operador autoriza o envio, que é etapa distinta
```

A camada 3 nunca é o mesmo agente da camada 1. Contexto e histórico separados são requisito, não
preferência: um agente que passou dez horas caçando um bug tem incentivo para aprová-lo.

## Evidence manifest

Um arquivo `EVIDENCE-<achado>.yaml` ao lado do relatório. Sem ele, o gate não começa.

```yaml
finding: A1-roomCount-negativo
program: bugcrowd/mgm-china-holdings
date: 2026-11-04
claims:
  - id: C1
    claim: "POST /api/rateAndRoom/get aceita roomCount negativo sem autenticação"
    status: demonstrated          # demonstrated | plausible | hypothetical
    evidence:
      - request: PROVA-A1-MATRIZ-2026-11-04.json
      - response: PROVA-LIVE-2026-11-04-neg-RESP.json
      - control: "roomCount 1 -> 6426.20 | roomCount -2 -> -12852.40"
    reproducible_by: "curl no relatório, sem cookie"

  - id: C2
    claim: "O gate de inventário é burlado (3 rejeitado, -100 aceito)"
    status: demonstrated
    evidence:
      - control: "roomCount 3 -> data:[] | roomCount -100 -> totalPrice -642620.00"
    note: "mecanismo do gate é inferência a partir da assimetria, não leitura de código"

  - id: C3
    claim: "O valor negativo persiste numa reserva"
    status: plausible             # <-- o gate vai checar isto e NÃO aceitar como fato
    blocked_by: "createBooking devolve erro idêntico para roomCount 1 e -2"
    not_tested_reason: "reserva com pagamento é atividade excluída pelo brief"

severity:
  proposed: P4
  defended_floor: P4
  ceiling_with_more_evidence: P3
  ceiling_requires: "prova de que totalPrice é consumido a jusante"
scope:
  asset_in_scope: true
  activity_excluded: false
  environment: production
originality:
  classification: POSSIBLE_DUPLICATE
  differential: "bypass de gate de inventário, não apenas o sinal"
```

## Como o gate consome o manifest

1. Para cada `claim` com `status: demonstrated`, reproduz de forma independente e confere a
   resposta bruta. Divergência = HOLD.
2. Para cada `claim` com `status: plausible`, verifica se o relatório a apresenta como fato.
   **Se apresentar, é correção obrigatória**, mesmo que o texto seja bonito.
3. Para cada `claim` com `status: hypothetical`, exige remoção do relatório.
4. Confere se a severidade proposta é coerente com o status mais forte do manifest. Severidade
   acima do demonstrado = redução automática.

## Regra de ouro do manifest

O manifest é escrito **antes** do relatório. Escrever o relatório primeiro e depois encaixar as
evidências produz um texto que descreve o que o autor imaginou, não o que o servidor devolveu.

## O que o gate não faz

- Não descobre vulnerabilidade. Se o manifest está vazio, devolve HOLD imediato.
- Não reescreve o relatório. Aponta correções; quem escreveu, aplica.
- Não submete. Aprovação e envio são etapas separadas, com autorização explícita do operador entre
  elas.

## Custo e valor

O gate custa uma passada de revisão por achado. Em troca corta três falhas que queimam reputação:
falso positivo, duplicata e severidade inflada. Um P4 defensável vale mais que um P2 rebaixado,
porque o segundo ensina o programa a desconfiar do próximo relatório.
