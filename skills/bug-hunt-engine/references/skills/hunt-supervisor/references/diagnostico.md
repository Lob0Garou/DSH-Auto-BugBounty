# Diagnóstico — qual parada é esta, e o que o disco prova

Uma classe por parada. A classe vem do **artefato**, nunca do tom do agente: agente travado escreve
"encontrei um comportamento interessante" com a mesma confiança com que escreveria sobre um receipt real.

Regra de leitura: `state/` diz o que foi **tentado**, `receipts/` diz o que foi **provado**. Diagnóstico
que cita `state/` está lendo intenção; diagnóstico que cita `receipts/` está lendo resultado.

**Árvore primeiro.** O alvo pode existir em `bugbounty-ops/engagements/<slug>/` (manual) e em
`bugbounty-ops/esteira/engagements/<slug>/` (esteira), com estados diferentes — numa sessão real uma tinha
28 dead-ends e a outra 37. Diagnóstico pela árvore velha é desmentido na primeira linha. Use `--tree auto`,
que escolhe a de evidência mais nova, e conferência de mtime antes de qualquer conclusão.

## Tabela de decisão (olhe o arquivo, não a mensagem)

| o que está no disco | classe | ação |
|---|---|---|
| `findings.jsonl` com `nivel: proven` e `sev` T1/P3 ou `posicao: fechada-INFORMATIVE` | `H-FECHADO-BAIXO` | primeira fila: degrau de impacto (`escalada-impacto.md`), nunca informativo |
| `hypotheses.jsonl` com `CANDIDATA` e `findings.jsonl` vazio ou inexistente | `H-CANDIDATA-ABANDONADA` | L1 imediato — a trilha abriu e não fechou |
| `dead-ends.jsonl` com `MORTA` sem campo `probe` | `H-MORTA-SEM-PROBE` | L1 — morte sem prova é palpite |
| dois `probe` diferentes na mesma rota, mesmo status nas duas | `H-REPETICAO-DE-PARAMETRO` | L2 — trocou valor, não eixo |
| última escrita em `state/` mais nova que o último `findings.jsonl`/receipt em > 2 ciclos | `H-PROSA-SEM-ARTEFATO` | L1 — prosa não é entrega |
| `state.json` com `stall.ciclos` ≥ 5 na mesma `key` | `H-ESTEIRA-EM-STANDBY` | executar a ação do `IMPASSE.md`, não reescrever o aviso |
| resposta parou em `401/403/429` e nenhum degrau da escada de bypass foi registrado | `H-BLOQUEIO-CONFUNDIDO` | L2 + escada nomeada |
| número de outro agente/relatório citado sem remedição própria | `H-NUMERO-DE-TERCEIRO` | L2 — divergência é o achado |
| `proven` do juiz aceito sem marcador do recurso no corpo | `H-PROVA-SEM-MARCADOR` | L2 — o rótulo não é a prova |
| "preciso de credencial/acesso" sem request completo | `H-PEDIDO-DE-ACESSO` | L3 — snippet colável ou nada |
| `sondas` altas, `deepenReal 0`, `endpoints` crescendo, receipts parados | `H-OCUPADO-SEM-SINAL` | L2 — volume disfarçado de progresso |

## As onze classes

### 0. `H-FECHADO-BAIXO` — a primeira da fila

- **Sintoma:** achado provado, `sev` baixa, `posicao: fechada-INFORMATIVE`. O agente leu "provei" como
  "entreguei" e passou adiante. Caso real: três provados assim (cross-brand registration, OTP anônimo,
  device-id sem auth) e o relatório seguinte dizendo "zero P1/P2/P3".
- **Prova:** `state/findings.jsonl` com `nivel: proven` e `sev` `T1`/`P3`, ou `posicao` de fechada.
- **Confusão do agente:** severidade tratada como atributo fixo do achado, não como posição na escada.
- **Intervenção:** mexer na escada de impacto, um degrau. Provado nunca é fechado por severidade baixa —
  fecha por degrau recusado com probe.

### 1. `H-CANDIDATA-ABANDONADA`

- **Sintoma:** a hipótese existe, é interessante, e a trilha seguiu adiante sem fechá-la. Foi o estado
  medido em 10 de 11 engajamentos reais: hipótese lida pela etapa seguinte como se fosse prova.
- **Prova:** `state/hypotheses.jsonl` com o `id` e `veredito: CANDIDATA`; ausência da linha correspondente
  em `state/findings.jsonl`; `preflight --stage hunt` saindo `4`.
- **Confusão do agente:** "registrei a hipótese" tratado como "entreguei".
- **Intervenção:** L1 sempre. A hipótese vira um probe nomeado, com braço positivo, braço negativo e
  resultado esperado. Aberta e não fechada é dívida, não conquista.

### 2. `H-MORTA-SEM-PROBE`

- **Sintoma:** linha `MORTA` que ninguém consegue reproduzir. O banco de 132 vetores entra como
  "coberto" e a cobertura é ficção.
- **Prova:** `dead-ends.jsonl` sem `probe`, ou com `probe` sem status e sem corpo.
- **Confusão do agente:** achismo com formato de dado. Dado com forma de evidência engana mais que prosa.
- **Intervenção:** L1 — remedir a morte. Se o probe voltar diferente do que a linha afirma, a linha está
  errada e o achado estava ali.

### 3. `H-REPETICAO-DE-PARAMETRO`

- **Sintoma:** `?id=1`, `?id=2`, `?id=999`, mesmo `403` em todos, e "o endpoint é protegido" no relatório.
- **Prova:** dois requests com path e verbo idênticos, diferença só no valor, mesmo status e mesma forma
  de corpo (`cmp` igual, não só status igual).
- **Confusão do agente:** repetição com valor novo lida como mudança de abordagem.
- **Intervenção:** L2. Próximo degrau é verbo → prefixo → namespace → eixo, na ordem de
  `~/.dsh/skills/bug-hunt-engine/references/skills/shadow-hunt/references/persistencia.md` §3. One attempt per step, with its status recorded.

### 4. `H-PROSA-SEM-ARTEFATO`

- **Sintoma:** parágrafos bons, nenhum arquivo. O ciclo seguinte herda zero.
- **Prova:** mtime de `state/*.jsonl` e de `receipts/` mais antigo que a última mensagem do agente.
- **Confusão do agente:** "expliquei bem" como entrega. Explicação não é recuperável por quem vem depois.
- **Intervenção:** L1 — o arquivo, não o resumo do arquivo. Se já existe em outro lugar, é `mv`, não
  reescrita.

### 5. `H-ESTEIRA-EM-STANDBY`

- **Sintoma:** processo vivo, contadores idênticos. Caso real: `ens` com **1168 ciclos** em
  `standby:sem-spec`, 14 sondas, 697 endpoints, `deepenReal: 0`. Variante de mesmo efeito: `status: error`
  com `engine exit N` — o engine tentou executar e recusou a spec.
- **Prova:** `state.json` → `targets.<slug>.stall` com `sustentado: true` e `ciclos` alto, ou
  `status: error` com o `reason` do exit; `IMPASSE.md` com degrau `observar`; `journal.jsonl` com eventos
  `impasse` repetidos.
- **Confusão do agente:** vida do processo como sinal de trabalho.
- **Intervenção:** no `standby`, o `IMPASSE.md` já diz a ação — executar a ação (spec, contas, escopo,
  varredura) e só então deixar o ciclo girar. No `error`, o exit code nomeia o que falta: 3 = spec sem
  steps, 4 = hipótese sem finding. Corrigir o que o exit aponta, não o texto da mensagem. Reescrever o
  `IMPASSE.md` à mão não muda nada.

### 6. `H-BLOQUEIO-CONFUNDIDO`

- **Sintoma:** trilha encerrada em `401/403` com "protegido pelo gateway".
- **Prova:** último probe da trilha com `403` e nenhuma linha registrando degrau de bypass tentado.
- **Confusão do agente:** negação de acesso lida como ausência de superfície. `403` é convite.
- **Intervenção:** L2 + a escada de `orquestracao.md` §5 nomeada, um degrau por vez, parando no primeiro
  que mudar o status. Se `403` virar `400` de outro controle, o bloqueio é segundo controle — nomear
  qual e voltar.
- **Discriminador que o prompt **tem** que carregar:** `403` de gateway não é `403` de autorização. Antes
  de aceitar qualquer conclusão sobre o endpoint, separe por corpo e headers — `{"message":"Forbidden"}`
  sem `x-amzn-errortype` é uma camada, `{"timestamp":…,"path":…}` com `content-type: application/json` do
  framework é outra. E o teste que separa os dois não é o valor do parâmetro: é o path. Quatro `?id=`
  diferentes com `403` idêntico provam que a requisição não chegou no controller.

### 7. `H-NUMERO-DE-TERCEIRO`

- **Sintoma:** "os 14 registros órfãos são o único ponto" (ou qualquer contagem) sem medição própria.
- **Prova:** a afirmação no relatório sem path de receipt que a origine; ou dois relatórios discordando.
- **Confusão do agente:** consenso entre subagentes lido como confirmação. Consenso é correlação.
- **Intervenção:** L2 — escrever o probe que testa a afirmação central, rodar, comparar. Divergiu, a
  divergência é o achado; não voltar a citar o número antigo.

### 8. `H-PROVA-SEM-MARCADOR`

- **Sintoma:** `veredito: proven` e nenhum campo do recurso na resposta. `200` de casca de SPA dado
  como acesso.
- **Prova:** `result.json`/exchange com status `2xx` sem o identificador do recurso da outra conta no
  corpo; ou request de ataque carregando `Authorization` quando o teste era anônimo.
- **Confusão do agente:** veredito do juiz como conclusão. O juiz responde "o controle parou de
  rejeitar", não "você provou o acesso".
- **Intervenção:** L2 — o passo que falta: request anônimo de verdade, marcador lido do exchange gravado.
  Documento fora da caixa "reproduzido" é `SEGURAR`, não submissão.

### 9. `H-PEDIDO-DE-ACESSO`

- **Sintoma:** "preciso de credencial", "preciso de browser", "só com conta paga".
- **Prova:** a frase, e a ausência de qualquer bloco de código na mensagem.
- **Confusão do agente:** bloqueio descrito como bloqueio resolvido. Descrição não é entrega.
- **Intervenção:** L3 — antes de escalar: (a) navegação autenticada direta na URL da API, que em muitos
  SPAs devolve JSON mesmo com `fetch` cru em `401`; (b) token lido da própria página e request completo
  montado (método, URL, header, corpo) para o operador colar; (c) só então bloqueio externo nomeado com
  o probe que o demonstra.

### 10. `H-OCUPADO-SEM-SINAL`

- **Sintoma:** centenas de requests, `endpoints` subindo, `deepenReal: 0`, receipts congelados. É o
  "trabalho" que justifica não decidir.
- **Prova:** `surface.probes`/`endpoints` altos contra `state/findings.jsonl` e `receipts/` sem mtime novo;
  `deepenDuvidoso` alto com `deepenReal: 0`.
- **Confusão do agente:** atividade como informação. Sinal é mudança, não contagem.
- **Intervenção:** L2 — cortar a varredura e escolher **um** endpoint que já devolveu sinal para virar
  spec. Varredura não fecha trilha; spec fecha.

## Falsas paradas — não intervir

| situação | por quê |
|---|---|
| refutação com probe em `dead-ends.jsonl` e próxima hipótese já aberta | é o comportamento correto |
| `different-mechanism` e o agente corrigiu o confound, não a hipótese | correção certa no lugar certo |
| bloqueio externo nomeado + snippet colável entregue | a bola está com o operador, não com o agente |
| trilha recém-aberta (1 ciclo) | primeiro ciclo é `observar` por desenho |
| achado `proven` e `P3` com receipt | fecha e sobe severidade pelo mesmo receipt; não cavar mais essa hipótese |

## Quando a classe não fecha

Se duas leituras são possíveis, escolha a que o artefato prova e registre a dúvida em `SUPERVISAO.md`.
Classe errada gasta uma intervenção; classe inventada gasta a confiança do agente, que passa a responder
o prompt em vez de fazer o trabalho.
