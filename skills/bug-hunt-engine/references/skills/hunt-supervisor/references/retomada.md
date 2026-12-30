# Retomada — por onde o empurrão entra, e como se sabe que funcionou

## Current persistence rules

The parent hunt-supervisor SKILL.md and the loop CLI state machine take precedence
over historical examples below. Resume the persisted tree, pending intervention,
goal/controller binding and `state/next_action`; never clear history on restart.
Use only session continuation tools actually available in the current harness;
a message to an idle session may require an explicit resume operation.
No tool availability may be inferred from the historical channel names below.

Deliver the exact pending intervention before acknowledging delivery. Record its
explicit measured result through the loop CLI before choosing another task.
File creation, mtime, status labels and growing counters alone are not progress.
New evidence must substantiate the claimed outcome; a refutation is useful when
its discriminating request and response are recorded. Operator STOP always wins
and never requires a P3 finding. Completion uses re-readable observed impact and
the agreed floor, not a ledger label or the supervisor process remaining alive.

Intervenção que ninguém recebe não existe. Canal errado perde a intervenção: mensagem numa sessão morta,
prompt num subagente que já devolveu, aviso dentro de um arquivo que ninguém vai ler.

## Escolha de canal

| estado do agente | canal | regra |
|---|---|---|
| vivo, turno em curso, parado no meio | `send_message` na sessão | curto, imperativo, uma tarefa. Chega no próximo limite de passo. |
| vivo, turno encerrado, mesma sessão continua | `send_message` com o prompt do nível | ele acorda com o histórico; não repita o histórico. |
| subagente que já devolveu | novo `subagent` com o brief de retomada abaixo | o subagente morto não volta; o novo não herda contexto. |
| fan-out de tripulação | `workflow` com o prompt do nível como estágio | o empurrão vira estágio, não comentário. |
| esteira parada | `IMPASSE.md` → ação do degrau → `ctl.mjs` | o detector não pensa: ele repete. A ação é sua. |
| bloqueio externo real | escalada ao operador | nomeado + probe + linha colável. Nunca "preciso de acesso". |

`subagent_fork` só quando o trabalho novo depende do raciocínio acumulado do próprio Lead. Para retomar
trilha, `subagent` com brief: fork herda ruído e depois responde o ruído.

## Brief de retomada (subagente novo)

Sem isto, o novo agente começa do zero e o empurrão vira esperança. Sete campos, todos do disco:

```
alvo: <slug> · contrato: bugbounty-ops/esteira/engagements/<slug>/ (allowlist anexa)
trilha: <fatia disjunta> · formato: JSONL em state/<trilha>.jsonl
provado (não refaça): <N receipts em receipts/ com nome e data>
morto (não repita): <linhas de dead-ends.jsonl, com o probe de cada uma>
aberto: <ids NÃO-VERIFICADO com o probe exato que falta>
bloqueado: <bloqueio nomeado + probe que o demonstra, se houver>
próximo passo: <a tarefa da intervenção, uma só, com resultado esperado>
```

Regra: o brief cita **arquivos**, não parágrafos de resumo. O novo agente lê o disco; o brief só diz
onde olhar e o que não gastar.

## Reconstrução de contexto a partir do disco

Nunca peça ao agente travado um resumo do que ele fez — ele é o pior repórter do próprio estado. Leia:

1. `state/*.jsonl` — o que foi tentado, com que veredito;
2. `dead-ends.jsonl` — o que já morreu (a lista de proibições da retomada);
3. `receipts/` e `proofs/` — o que está provado, por mtime;
4. `journal.jsonl` — a linha do tempo real: ciclos, impasses, exits;
5. `IMPASSE.md` — o bloqueio corrente e o degrau em que a esteira está;
6. a última mensagem do agente — só para a citação verbatim da parte 1 da intervenção.

Se o disco e a mensagem divergem, o disco é o fato e a divergência é a contradição da intervenção.

## Verificação de efeito

Uma janela: um turno (chat) ou um ciclo (esteira). Ao fim da janela, procure **informação nova**, não
atividade:

| conta como | não conta como |
|---|---|
| arquivo novo, ou linha nova com probe | mais requests na mesma rota |
| status diferente do anterior | status igual com outro valor |
| veredito novo do juiz, de qualquer tipo | "rodei de novo e continua igual" |
| número remedido, comando e output | repetir o número do relatório anterior |
| bloqueio nomeado + snippet colável | descrever o bloqueio de novo |
| `cmp` de catch-all gravado | parágrafo de conclusão |

Regra dura: **`different-mechanism` é informação; `refuted` é informação; `proven` sem marcador não é.**
E "ele tentou de novo" nunca é efeito.

## Falha da intervenção

Falha é: janela fechada, nenhuma linha da coluna esquerda. Consequência, em ordem:

1. subir um nível, mesma classe;
2. duas falhas no mesmo nível → trocar a **classe** (o diagnóstico estava errado, ver
   `diagnostico.md`: escolha a classe que o artefato prova agora);
3. três falhas na mesma trilha → realocar (abaixo);
4. cinco intervenções → teto: a trilha sai deste agente.

## Realocação

Realocar é mudar o dono ou o alvo do trabalho, não o tom do prompt:

- mover o especialista para a fatia vizinha que ainda tem hipóteses abertas (`orquestracao.md` §3);
- dar a hipótese a `KILLER` e pedir a morte, não a prova — quem não consegue provar às vezes consegue
  refutar bem, e refutar bem destrava;
- passar a hipótese por `CHAIN` quando ela é elo, não achado;
- abrir trilha nova de eixo diferente e deixar a antiga com `NÃO-VERIFICADO` — nunca com "morta".

Bloqueio de uma trilha não encerra o engajamento. Trilha vazia mas com hipótese aberta é
`NÃO-VERIFICADO`, e `NÃO-VERIFICADO` é a próxima fila.

## Escalada ao operador

Só depois de esgotado o caminho técnico, e só neste formato:

```
bloqueio: <nome do controle, ex. captcha no login — 403 Captcha validation failed>
probe: <request que demonstra, com status>
já tentado: <degraus 1..5 da escada, com status de cada>
o que destrava: <linha colável, completa: método, URL, headers, corpo>
enquanto isso: <qual trilha segue viva sem isso>
```

Cinco linhas. Escalada que ocupa a tela inteira é relatório, e relatório no meio da caça não é lido.
