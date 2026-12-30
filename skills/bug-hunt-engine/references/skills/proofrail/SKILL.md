---
name: proofrail
description: >
  Transforma um ESCOPO ANEXADO em engajamento focado: recebe o SCOPE.md/scope.json
  de UM OU MAIS alvos (um `ingest` + `start` por alvo, engajamentos independentes
  em paralelo), fixa cada alvo e mantém o processo caçando até existir pelo menos
  um achado comprovado (veredito `proven` do juiz E gate de impacto `access-proven`
  ou `effect-proven`) de severidade ≥ P3, ou até o operador mandar parar. Use
  quando o operador anexar/trouxer um escopo e disser "pega esse alvo", "foca
  nesse", "trabalha nisso até ter algo submetível", "roda a esteira nesse
  programa", "quero acordar com o SUBMIT", "o que deu no alvo X", ou para
  consultar/parar um engajamento em andamento. NÃO use para julgar ou publicar
  o achado (isso é bug-bounty-pre-submission-gate), nem para capturar escopo do
  zero (isso é bug-bounty-scope-first — mas o anexo pode vir dela).
---

## Runtime — dsh e Pi

O mesmo arquivo roda nos dois harnesses. O que muda:

| | dsh | Pi |
|---|---|---|
| shell | `pwsh` | `bash` |
| raiz do repo | `C:\Users\Yuri\Desktop\Yuri\deepseek-harness` | `/c/Users/Yuri/Desktop/Yuri/deepseek-harness` |
| delegação | `subagent`, `subagent_fork` | não existe — execute em série |
| browser | `browser_session` / `browser_observe` / `browser_run` / `browser_finalize` | `chrome_launch` / `chrome_snapshot` / `chrome_click` / `chrome_type` / `chrome_evaluate` |
| busca web | `web_search` / `web_fetch` | `google_search` (com `urls` para página específica) |
| id de sessão | `DSH_SESSION_ID` | `PI_SESSION_ID` |

Todo caminho `bugbounty-ops/...` é relativo à raiz do repo. Entre nela antes de rodar qualquer comando:

```bash
cd /c/Users/Yuri/Desktop/Yuri/deepseek-harness
```

Se uma instrução abaixo citar uma ferramenta que não existe no harness atual, faça a mesma etapa com o equivalente da tabela ou em série — a etapa é o que importa, não o nome da ferramenta.

# ProofRail — esteira autônoma, engajamento focado, um submit por achado, piso P3

Receba o anexo. Fixe o alvo. Persista até o piso.

A demanda do operador pode trazer um ou vários programas. A unidade da esteira é
o **engajamento — um alvo cada** — e cada um tem critério de saída objetivo:
**achado `proven` com severidade ≥ P3 e evidência validada pelo gate de
impacto**, com prova em artefato e rascunho de submit pronto. Enquanto o
critério não fecha, o processo daquele alvo não para por conta própria. Ele para
com P3 comprovado (`--stop-at-p3`), com `STOP` do operador, ou nunca. Demanda
com N alvos = N `ingest` + N `start`, engajamentos independentes em paralelo —
a conversa atende a demanda variada inteira, sem reabrir alvo fixado no meio do
ciclo de outro.

| | processo da esteira | conversa (esta skill) |
|---|---|---|
| onde roda | SO, desacoplado, por engajamento | sessão do DSH |
| custa | zero token | modelo por turno |
| persiste | até o piso ou `STOP` | até fechar o chat |
| estado | `engagements/<slug>/` | — |

**Regra dura: o trabalho é do processo. À conversa cabe anexar, ligar, ler e parar.**
Caçar dentro do chat morre no fim do turno — é o que esta skill existe para evitar.

## 0. Escopo é fronteira, não documento

A esteira só toca no que o escopo autoriza literalmente. Isso é código, não
convicção — três camadas:

1. **`lib/scope-policy.mjs`** compila o `scope.json` (ativos, `in_scope`,
   `outOfScope`, exclusões) numa função `allows(url)`. Prefixo `/*` autoriza o
   que está *dentro* do prefixo, não o diretório: `https://alvo/api/allowed/*`
   **não** cobre `https://alvo/allowed` sem barra.
2. **`lib/replay-fetch-guard.mjs`** é pré-carregado no motor do replayer
   (`node --import`): todo `fetch` fora do escopo capturado lança
   `Request outside captured scope` na hora. Não é log, é exceção — spec que
   escapa da fronteira não executa. `capturedAt` no futuro também é rejeitado
   (relógio adiantado não vira permissão).
3. **A fila nasce do escopo**: `lib/queue.mjs` carrega `outOfScope` do escopo e
   só usa ativos declarados. Ativo descoberto na varredura é candidato até
   constar na lista — igual à regra da `shadow-hunt`.

Redirect manual: o `fingerprint` segue redirect hop a hop e revalida `allows()`
em cada salto. Redirect para fora da fronteira não é seguido, é registrado.

Na conversa, a mesma régua vale: subdomínio irmão, host vizinho e "obviamente
relacionado" estão **fora** até aparecerem na lista literal do `SCOPE.md`.

## 0-bis. Preflight — a esteira não começa contra estado que não existe

Antes de qualquer medição, o disco responde se a etapa anterior terminou. O exit
code é o gate:

```bash
node bugbounty-ops/esteira/ctl.mjs preflight --target <slug> --stage proof
```

| exit | bloqueio | o que fazer |
|---|---|---|
| 0 | cadeia completa | seguir |
| 2 | sem escopo, ou captura > 7 dias | recapturar com `bug-bounty-scope-first` |
| 3 | `state/` vazio, ou só o compartilhado da raiz | rodar a Shadow Hunt neste alvo |
| 4 | hipótese sem finding | a trilha abriu e não fechou — rodar os probes |
| 5 | finding sem receipt | gravar a evidência antes de virar spec |
| 6 | finding sem spec | rodar `ctl.mjs pauta --emit` |
| 7 | spec sem documento em `SUBMITS/` | rodar a esteira até um `proven` |

Isto existe porque 10 de 11 engajamentos reais tinham `state/` vazio e a esteira
começava mesmo assim: "sem achado" era lido como "nada aqui" em vez de "a trilha
não terminou". O preflight transforma essa confusão em exit code nomeado.

## 1. Anexo — a entrada obrigatória

O anexo é o escopo já capturado do alvo: `SCOPE.md` + `scope.json`, produto do
`bug-bounty-scope-first`, que o operador arrasta para a sessão. Sem anexo não há
engajamento — a esteira nunca mira um alvo que não foi lido.

```bash
node bugbounty-ops/esteira/ctl.mjs ingest <scope.json | SCOPE.md | pasta>
```

O operador costuma ter o `SCOPE.md` na mão: o `ingest` aceita os dois formatos —
`SCOPE.md` resolve para o `scope.json` irmão, pasta resolve para o
`scope.json` interno. Valida e recusa com motivo, sem inventar:

| recusa (exit 2) | significa |
|---|---|
| escopo sem ativo elegível | programa privado, vazio ou captura falhou — sem superfície |
| escopo sem `capturedAt` | captura sem data é desconhecida, não memória |
| captura > 7 dias | recapturar antes de mirar |
| `capturedAt` no futuro | relógio errado na captura — recapturar |
| plataforma fora de bugcrowd/hackerone/intigriti/yeswehack | adapter inexistente |

Aceito, ele copia para `bugbounty-ops/scopes/<plataforma>-<slug>/` (JSON e, se
existir, o `SCOPE.md` junto) e escreve o `focus.json` do engajamento. Nada mais
é criado aqui.

## 2. Ligar — alvo fixado, piso declarado

```bash
node bugbounty-ops/esteira/ctl.mjs start --target <slug> --min-severity P3
```

`start` desacopla (`spawn(detached) + unref`), limpa `STOP` antigo, grava
`esteira.pid` no diretório do engajamento e volta na hora. Se já houver
instância viva naquele alvo, avisa e não duplica.

Recusa antes de gastar request (exit 3): alvo com escopo mas **sem campanha** em
`06-Projetos-e-Labs/Strix-Benchmark/campaigns/<slug>.json` — sem campanha não há
identidades nem política de automação. Criar a campanha é pré-requisito, e é
rápido (o `_TEMPLATE.json` existe para isso). O kit do replayer é resolvido
de `ESTEIRA_REPLAYER_DIR`, com aquele default — alvo em outra máquina/clone
define a variável, o código não adivinha.

**Depois de ligar, uma linha e pronto:** alvo, pid, `STATUS.md`, comando de
parar. Não fique olhando.

Flags (repasse como vierem): `--stop-at-p3` (encerra no piso em vez de aprofundar)
· `--interval 60` · `--max-minutes N` (0 = sem limite) · `--fresh` (zera o run)
· `--no-sweep` · `--no-deepen` · `--verbose`

Dois portões de segurança rodam **antes** de qualquer request em todo ciclo
(`run.mjs`): `scopeReady` (escopo existe, tem `capturedAt` válido ≤ 7 dias) e
`automationReady` (a campanha declara a política de automação e ela não está
"NAO VERIFICADA"). Varredura sem saber o que o programa permite é o único jeito
de descobrir depois que não podia — por isso o portão é antes, não depois.

## 3. O que a esteira faz sozinha, ciclo após ciclo

1. **Varre** cada ativo declarado — um GET no caminho que o escopo autoriza.
2. **Aprofunda**: para cada endpoint descoberto, dispara um irmão de controle
   `__nc_<random>` e compara. Igual = catch-all do SPA, descarta; diferente =
   endpoint real; 401/403 = existe e exige algo. Sem isso a fila de spec nasce
   de link de menu que responde 200 em qualquer coisa. O controle é construído
   por mutação de `pathname` e **validado contra o escopo antes de sair** —
   probe de controle fora da fronteira não existe.
3. **Classifica** o impedimento vinculante e registra a ação única que destrava.
4. **Executa uma spec por ciclo** — `replay-<slug>.json` e as irmãs
   `replay-<slug>.<n>.json` / `replay-<slug>-<hipotese>.json`. Uma spec é uma
   hipótese. O juiz é determinístico, não é modelo. Spec já julgada só volta
   quando o arquivo muda (mtime).
5. **Emit an internal technical draft**, one file per candidate in `SUBMITS/<id>.md`.
   It records engine metadata and exchange pointers. It is not platform-ready prose.
   Impact failures remain **SEGURAR**; other candidates are **rascunho · revisão pendente**.
   Spec severity and chain labels are provisional, not independently approved conclusions.
6. **The floor closes the technical engagement, not submission preparation.**
   Findings below the floor require the same Submission Desk review as all other findings.

The engine does not create hypotheses, specs, or accounts. Route its output to
`submission-desk` with the explicit engagement directory, program URL and exact
finding ID. That skill reconciles evidence, builds the portable package, obtains
independent `bug-bounty-pre-submission-gate` review, fills and reads back the
authorized draft, and stops before the operator's final click. Neither `proven`
nor an old `novo` label authorizes dispatch.

## 4. A caça — `shadow-hunt` na sessão, a esteira no relógio

A esteira mede e executa; a inteligência vem da `shadow-hunt`, apontada para o
mesmo `SCOPE.md`. Enquanto ela roda, a sessão trabalha nos dois insumos que só o
agente produz, **na ordem que a severidade manda**:

1. **Contas** — as duas identidades independentes (A e B) na fixture de
   `campaigns/<slug>.identities/`. Sem par A/B não existe BOLA nem classe de
   estado (transição entre papéis), que é onde mora P2/P3 em programa
   multi-tenant.
2. **Specs** — uma por hipótese, com `severity` declarada (`P1`..`P5`). Campo
   `severity` omitido é spec aceita e achado que nunca fecha o objetivo.
   Nome: `scripts/replay-<slug>.json` para a primeira, e
   `replay-<slug>.<n>.json` ou `replay-<slug>-<hipotese>.json` para as seguintes.
   Sem `chain` na spec, cada `proven` vira um submit próprio. `chain` igual em
   duas specs junta os elos num documento só — use só quando a conexão for
   necessária para o achado existir.
<!-- ponte:pauta:begin -->
**A pauta não é escrita à mão.** `ctl.mjs pauta` lê o `state/` que a
`shadow-hunt` deixou (`hypotheses.jsonl` + `findings.jsonl`), traduz `T1/T2/T3` para
`P3/P2/P1`, recusa linha sem classe/endpoint/sinal com o motivo escrito, e escreve as
specs:

```bash
node bugbounty-ops/esteira/ctl.mjs pauta --target <slug>              # a fila, em markdown
node bugbounty-ops/esteira/ctl.mjs pauta --target <slug> --emit       # escreve as specs
node bugbounty-ops/esteira/ctl.mjs pauta --target <slug> --emit --check # só o que passa
```

Ela **não roda request, não promove achado, não declara objetivo**. Quando o probe
registrado é curto demais para virar passo, ela sintetiza os braços de leitura a partir
do endpoint e marca `steps_synthesized: true`; o controle negativo ela **não** inventa —
sai `needs_control: true` e o check cobra o passo. Spec sem `severity` continua sendo
spec aceita e achado que nunca fecha o objetivo; é por isso que a tradução de faixa é
explícita e aparece em `severity_basis`.
<!-- ponte:pauta:end -->

<!-- ponte:selecao:begin -->
**Antes do primeiro request: qual alvo?**

Escolher onde passar duas semanas decide mais sobre o resultado do que qualquer
payload. O `select` responde com número, não com intuição:

```bash
node bugbounty-ops/esteira/ctl.mjs select              # ranking de ONDE caçar
node bugbounty-ops/esteira/ctl.mjs select --top 5      # os cinco primeiros
```

O número é *quanto o programa paga ÷ (1 + 3 × concorrência medida)*. Concorrência é
o que a plataforma publica — submissões nos últimos 90 dias, Hall of Fame, relatórios
pagos, known issues, `avgPerAsset`. Sinal ausente **não vira zero**: zero diria
"ninguém testou", e o programa apenas não publica o número.

Faixa acima do `maxSeverity` do ativo não é otimismo, é rejeição com resposta pronta.
Selection details: `~/.dsh/skills/bug-hunt-engine/references/skills/shadow-hunt/references/selecao.md`.
<!-- ponte:selecao:end -->

### A spec boa, por classe

Fases obrigatórias vêm do oráculo (`requiredPhases`), e a ordem importa:
`setup` (opcional, executa em ordem) → `positive` (o controle que deve negar) →
`attack` → `verify` (oráculos de escrita) → `confound` (com `rules_out`, entre
attack e negative) → `negative`. Budget por `max_requests`, com teto por oráculo.
`assertions` referenciam `id` de passo.

**Classe de estado — a forma que o single-shot não pega.** Revogação que volta,
guarda de versão opcional, papel rebaixado que sobrevive: nenhuma se prova com
um request. A spec carrega **dois braços de ataque** na mesma rota e a transição
como passo:

| fase | passo | deve dar |
|---|---|---|
| `positive` | controle com o acesso revogado/valor correto | 401/403 |
| `attack` #1 | mesmo request **antes** do gatilho | 401/403 (controle do braço) |
| `setup` | a transição via API (revogar, rebaixar, reenviar sem o campo) | 2xx |
| `attack` #2 | mesmo request **depois** do gatilho | aqui mora o achado |
| `negative` | controle que nunca teve acesso | 401/403 |

O gate de impacto escolhe o braço que prova — 2xx anônimo **com corpo** —, não o
primeiro da lista: braço negado antes do gatilho não esconde o achado de depois.
E o contrário também vale: se o último braço continua negado, o status reportado
é o do último. A transição que só existe na UI (não via API) não vira passo:
registre-a no `journal`, execute-a fora da spec e reescreva a spec com o braço
pós-gatilho como `attack` — nunca declare revogação perfeita a partir do 403
sozinho.

### Priorização — um número, não uma preferência

Cada hipótese aberta ganha uma pontuação e a spec sai da maior para a menor:

| termo | valor | por quê |
|---|---|---|
| base por classe | `rce` 10 · `sqli`/`auth-bypass`/`ato`/`ssti`/`deser` 9 · `idor`/`bola`/`bac`/`ssrf`/`jwt`/`saml`/`business-logic` 8 · **`revog`/`revoke`/`transic`/`transition` 8 (classe de estado)** · `secret`/`info-disclosure` 6 · `xss`/`open-redirect`/`cors` 3 | é a ordem em que o programa paga, não a ordem alfabética do banco |
| casa com o `instruction` do ativo | +6 | o programa disse onde ele mesmo acha que sangra; ignorar isso para varrer em ordem alfabética é desperdício |
| endpoint casa `/billing\|payment\|checkout\|invoice\|subscription\|order/` | +4 | dinheiro tem faixa declarada; o resto disputa |
| endpoint `real` no deepen | +3 | medido, não adivinhado |
| endpoint `protegido` (401/403) | +1 | existe e exige algo; não é morto |
| `knownIssues` do escopo descreve a mesma classe | +5 | known issue é a régua de *o que o programa já pagou*, não de duplicata — sobe, não desce |
| o operador citou a classe nas instruções do turno | +8 | instrução explícita vence o default |
| `rewards` não declara valor para o tier | −2 | faixa sem preço é achado que não fecha o objetivo |

Empate quebra por `tierRank` da spec, depois por nome. Sem isso a tripulação
escolhe a hipótese que está na mão, e a que está na mão é quase sempre a de
menor impacto.

**O que a tabela NÃO é.** A ordem de classes vem de amostra histórica — ~100
divulgados da HackerOne, filtrados por pagamento e disclosure, com ~52% dos
casos concentrados em dois programas e mediana puxada por Medium. Ela ordena
hipóteses dentro de um alvo; não estima probabilidade de achado, não prevê
valor, não diz quando o alvo rende. Programa com tabela própria de recompensa
vence a tabela geral — e faixa sem preço declarado pesa negativo justamente
porque achado lá não fecha o objetivo.

**A pauta não é só hipótese aberta.** `chain` e `refine` acontecem *depois* do
primeiro `proven`, não antes. O piso fecha o objetivo; não fecha a caça. Com um
achado provado, a próxima spec não é "a próxima hipótese aberta" — é a que **usa
o achado como pré-condição**:

1. o artefato provado vira a fase `positive` da spec seguinte, com `chain` igual
   ao id do submit que o produziu;
2. a classe sobe um degrau: leitura vira escrita, escrita vira ação em nome de
   outro, ação vira persistência. Spec que repete a mesma classe do achado
   provado é refinamento, não cadeia, e não leva `chain`;
3. `free-roam` só existe quando a pauta ordenada está vazia. Caçar sem hipótese
   numerada é o fallback, e o `journal.jsonl` registra `event: freeroam` para
   que a sessão seguinte saiba que aquilo não foi escolha.

Dedupe antes de escrever a spec. Dois endpoints que normalizam para a mesma
rota — UUID, inteiro e hash trocados por `{id}` — são **uma** hipótese, não
três. A chave é `sha256(rota-normalizada + "|" + classe)`, e a spec carrega as
variantes no campo `variants` em vez de gerar três documentos que o triager vai
colapsar em um. `ctl.mjs findings` lista a hipótese; a spec é o operador que
escreve, já com `severity` e, quando for cadeia, com `chain`.

Spec já reprovada só roda de novo quando o arquivo muda (a esteira carimba
mtime) — corrigir spec é progresso real, e o detector de impasse sabe disso.

## 5. Ler o estado

```bash
node bugbounty-ops/esteira/ctl.mjs list                        # todos os engajamentos
node bugbounty-ops/esteira/ctl.mjs status --target <slug>      # objetivo, candidatos, impedimento
node bugbounty-ops/esteira/ctl.mjs audit --target <slug>       # a skill revisando a si mesma (exit != 0 = incoerência)
node bugbounty-ops/esteira/ctl.mjs findings --target <slug>     # pauta: hipóteses abertas + endpoints com sinal
node bugbounty-ops/esteira/ctl.mjs report --target <slug>      # REPORT-<run>.md + reemite SUBMITS/
node bugbounty-ops/esteira/ctl.mjs submits --target <slug>     # INDEX: provisional drafts vs historical submission markers
node bugbounty-ops/esteira/ctl.mjs mark --target <slug> --id <id> --url <url>
```

O canal de reporte é arquivo, não conversa:

| arquivo | o que é |
|---|---|
| `engagements/<slug>/STATUS.md` | abre com o objetivo (ABERTO/ATINGIDO) e quantos submits já saíram |
| `engagements/<slug>/SUBMITS/INDEX.md` | um linha por achado: severidade, estado (`rascunho · revisão pendente` / `SEGURAR` / histórico de envio), caminho |
| `engagements/<slug>/SUBMITS/<id>.md` | o rascunho daquele achado, escrito no `proven` |
| `engagements/<slug>/SUBMITS/<id>.submitted.json` | marca de envio (`mark`); tira o item da fila pendente |
| `engagements/<slug>/FINDINGS.md` | achados da tripulação que ainda não viraram spec |
| `engagements/<slug>/journal.jsonl` | append-only, todo evento, inclusive `submit` |
| `engagements/<slug>/IMPASSE.md` | **o canal de ação**: bloqueio atual, há quantos ciclos, o degrau de escalada e o que fazer agora |
| `surface/<slug>.json` | superfície + classificação de endpoint (real/catch-all/protegido) |

Ao responder "o que deu", leia `STATUS.md` e `SUBMITS/INDEX.md` e resuma em
poucas linhas: objetivo, quantos submits novos, melhor severidade comprovada,
impedimento atual. Achado que muda o plano (muralha, catch-all, endpoint aberto)
entra nesse resumo. Não cole o arquivo. Route each exact finding to `submission-desk`;
never dispatch from a legacy `novo` label.

### O gate de impacto — o que a RESPOSTA prova

Todo candidato carrega um nível derivado do `result.json` da prova
(`lib/impact-gate.mjs`), relido a cada leitura de estado:

| nível | significa | submetível? |
|---|---|---|
| `access-proven` | `auth-matrix` completo: ataque anônimo de verdade, 2xx, com corpo e marcador confirmado pelo oráculo | sim |
| `effect-proven` | outro oráculo com efeito confirmado pelos controles (positivo + negativo gravados) | sim |
| `insufficient-evidence` | houve 2xx, mas falta o marcador, o controle, ou o ataque levou credencial | não — produzir o passo que falta |
| `boundary-crossed` | atravessou o primeiro controle, travado por outro (401→400/403) | não — registro de hipótese |
| `blocked` | mesma rejeição do controle — nem atravessou | não |
| `no-proof` | sem passos gravados, ou artefato ilegível/sumido | não |

`closesObjective` = veredito `proven` + severidade ≥ piso + `gate.access === true`.
As três condições juntas, sempre.

## 5-bis. Impasse — o ciclo que não progride vira gatilho, não sono

O modo de falha mais caro desta esteira não é errar o alvo: é **ficar vivo e parado**.
Um engajamento real acumulou **192 ciclos `standby/sem-spec` idênticos** e executou o
engine **uma vez**. O processo respondia ao heartbeat, o `STATUS.md` era plausível, e
nada acontecia — porque `classify` devolvia o bloqueio e o ciclo apenas dormia.

O detector vive em `lib/impasse.mjs` e roda em **todo caminho que não executa spec**
(inclusive `spec-velha`, que é o caso mais comum). Ele faz três coisas:

**1. Conta ciclos por chave de bloqueio**, não por status. `standby:sem-spec` e
`standby:sem-contas` são impasses distintos; `error:engine exit 4` carrega o código
porque exit 4 é spec inválida, não falha de rede.

**2. Sobe degrau de escalada** com o tempo parado:

| ciclos | degrau | o que a ação manda fazer |
|---|---|---|
| 1–2 | `observar` | nada — primeiro ciclo não manda agir às cegas |
| 3–5 | `rota-metodo` | trocar verbo ou path antes de trocar a hipótese |
| 6–12 | `eixo` | trocar a pergunta: HTTP → browser → bundle → contrato → caso análogo |
| 13–24 | `evidencia` | remedir o próprio número, confrontar fontes, checar namespace e tamanho de amostra |
| 25+ | `escalar` | bloqueio nomeado + request completo colável para o operador |

**3. Escreve `IMPASSE.md`** com a ação específica do motivo. Genérico diz a direção
("troque de eixo"); específico diz o comando de hoje ("`ctl.mjs findings --target
<slug>` e escreva a próxima spec"). O específico vence enquanto o degrau está raso; em
degrau alto a escalada vence, porque insistir no mesmo diagnóstico já é o problema.

```bash
cat bugbounty-ops/esteira/engagements/<slug>/IMPASSE.md   # leia isto ao acordar o alvo
```

O journal **não** recebe uma linha por ciclo — recebe uma por mudança de degrau. Seis
ciclos parados produzem três linhas (`ciclos 1`, `3`, `6`), não seis. Journal que
cresce sem informação esconde o sinal.

Duas armadilhas já corrigidas, para não voltarem:

- **`attempted` em classificação.** Marcar `attempted: true` no ramo de `classify`
  inflava `attempts`, e alvo em `error` com `attempts >= 3` era **pulado para sempre**.
  Classificar não é tentar. Hoje um alvo em erro **volta a rodar quando existe spec não
  julgada** (mtime diferente) — spec corrigida sempre pode rodar.
- **`stall` não zerado no sucesso.** Spec executada é progresso: a contagem zera. Sem
  isso o alvo herdava 192 ciclos antigos e escalava ao degrau máximo no primeiro
  bloqueio novo.

Quando o degrau é `escalar`, a saída não é "preciso de acesso": é o request completo —
método, URL, headers, corpo — para o operador colar. Enquanto isso o processo segue
vivo, e o engajamento **não** é encerrado por bloqueio de uma trilha.

## 6. Encerrar

```bash
node bugbounty-ops/esteira/ctl.mjs stop --target <slug>
```

`STOP` faz parar no próximo ponto seguro, nunca no meio de um request — diga
isso. Se houver request em voo e o operador quiser parada imediata, diga o que
está em voo em vez de fingir que parou.

Stopping the hunt does not approve a report. Every provisional draft goes through
`submission-desk`, exact-package independent review, and authorized form read-back.
The operator keeps the final click. Legacy `mark` records are history until the
platform report is observed; they do not establish new verified submission.

## 6-bis. Auditoria — a skill revisa a si mesma, e isso é obrigatório

Esta seção existe por causa de um erro real, não por simetria. Em um engajamento
vivo, o candidato `H-GW-03` saiu do juiz como `proven · P2`, o `STATUS.md` escreveu
**OBJETIVO ATINGIDO**, e **no mesmo ciclo** o emissor marcou o documento como
**SEGURAR** porque nenhum passo de ataque tinha gravado 2xx. O processo ficou vivo,
o arquivo ficou plausível, e a resposta ao operador foi "objetivo atingido" para um
achado que era um bloqueio. Três módulos discordavam entre si e nada apontou isso —
porque a checagem existia só no emissor, e o objetivo era calculado sem ela.

Regra, agora dura: **o critério de fechamento é um só, e o gate vem da prova, não do estado.**
Um candidato fecha o objetivo apenas quando as três condições valem juntas —
`closesObjective` em `lib/engagement.mjs` é a única implementação:

1. veredito `proven` do juiz;
2. severidade declarada na spec, dentro do piso;
3. `gate.access === true` — 2xx anônimo com corpo e marcador, derivado do
   `result.json` (`lib/impact-gate.mjs`).

`proven` é rótulo de oráculo; acesso é resposta gravada.

**O gate é derivado, nunca confiado.** Isso custou duas tentativas para aprender.
A primeira foi guardar `gate` no `state.json`: a engine antiga não gravava o campo.
A segunda foi rodar um backfill no disco: **o processo vivo tinha o estado em
memória e sobrescreveu o backfill em menos de um minuto** — o arquivo voltou ao
valor velho sem nenhum erro aparecer. A regra que sobreviveu:

| | regra |
|---|---|
| **fonte** | o `result.json` do artefato, relido a cada leitura de estado (`lib/hydrate.mjs::readResult`) |
| **campo gravado** | cache para leitura humana, nunca autoridade |
| **artefato ilegível ou sumido** | `no-proof` — prova que não se relê não autoriza nada |
| **candidato sem artefato declarado** | usa o gate calculado no julgamento (`recordCandidate`) |
| **status declarado** | reconciliado contra o objetivo no `resume` (`reconcileStatus`); `objetivo-atingido` que não fecha volta a `ativo` e limpa `objective_at` |

`objectiveState`, `renderStatus` e o emissor de submits aplicam a mesma função
sobre a mesma fonte. Candidato sem gate conta como **não fechado**, nunca como fechado.

### O comando

```bash
node bugbounty-ops/esteira/ctl.mjs audit --target <slug>   # exit 1 = incoerência
```

Cinco invariantes, cada uma já violada de verdade em algum engajamento:

| | invariante | o que ela pega |
|---|---|---|
| **A1** | objetivo ATINGIDO exige candidato que `closesObjective` aceite | o STATUS fechando contra o rótulo do juiz |
| **A2** | todo candidato tem `gate` gravado | engine antiga, ou gate lido só na emissão |
| **A3** | documento barrado pelo gate não está como `novo` no INDEX | overclaim a caminho da plataforma |
| **A4** | processo vivo **e** parado é falha: exige `IMPASSE.md` com degrau > `observar` | o "viva e parada" (192 ciclos idênticos) |
| **A5** | toda spec em disco declara `severity` | `proven` que nunca fecha o objetivo |

As invariantes A1/A2 são calculadas sobre o gate **relido do artefato**, não do
campo no `state.json` — senão a auditoria herdaria o mesmo ponto cego que ela
existe para encontrar.

### Quando rodar — sem exceção

- **Antes de dizer "objetivo atingido"** ao operador. Não é cerimônia: é a única
  coisa entre o estado e a frase.
- **Antes de qualquer `mark`** que registre envio à plataforma.
- **Ao acordar um engajamento** (junto com `status` e `IMPASSE.md`).
- **Depois de mexer em `lib/`** — a auditoria é o teste de integração que a suíte
  unitária não faz, porque olha o estado real em disco.

`audit` sai com `exit 1` e lista as falhas. Nesse caso a resposta correta não é
"o alvo está OK": é corrigir a incoerência (backfill do gate, rebaixar objetivo,
marcar SEGURAR) e rodar de novo. Silêncio da auditoria é a única licença para
falar em piso atingido.

**Corolário para a conversa:** o gate de impacto não é detalhe do emissor. Se o
resumo do turno disser "P2 provado", ele precisa ter lido o `attack` do
`result.json` e visto 2xx anônimo com o marcador — ou dizer `boundary-crossed`
/ `insufficient-evidence` e que não é submetível. A auditoria existe para
impedir que a prosa fique mais otimista que o disco.

## O que NUNCA fazer

0. **Nunca chamar de "provado" o que só tem 2xx ou só tem o rótulo do juiz.**
   Duas metades da mesma regra. `proven` do oráculo `auth-matrix` significa
   apenas que a rejeição do primeiro controle sumiu — pode ser um segundo
   controle rejeitando (401 no controle, 400/403 no ataque = `boundary-crossed`).
   E `200` sozinho não é acesso: aparece em casca de SPA, em corpo de erro e em
   request que levou credencial junto. **"Provar acesso" exige resultado
   completo (schema v2, `proven`, positivo e negativo gravados) + 2xx anônimo no
   passo de ataque COM o marcador do efeito confirmado**, lido dos exchanges —
   nunca do veredito, nunca da spec, nunca da prosa. 3xx não é acesso (redirect
   não serve recurso). O emissor aplica o mesmo gate (`lib/impact-gate.mjs`):
   documento fora de `access-proven`/`effect-proven` sai com
   **⛔ NÃO SUBMETÍVEL** e o INDEX marca **SEGURAR** em vez de `novo`. Submeter
   `boundary-crossed` como auth-bypass é overclaim e vira N/A — e queima o
   histórico do pesquisador. Achados sem evidência suficiente são **trabalho
   pendente nomeado** (o passo que falta), não fila de envio.

1. **Não criar goal nem laço de turnos para "manter vivo".** O processo mantém a
   si mesmo; goal consumiria modelo a noite toda e morreria com a sessão.
2. **Não rodar a varredura inline** quando o pedido é "deixa rodando". `once` só
   para inspeção explícita — e sempre com `--no-sweep --no-deepen` quando é só
   para ver o tabuleiro.
3. **Não reimplementar** classificação, fila ou varredura em cima da hora: muda-se
   `bugbounty-ops/esteira/` com teste (`node --test` no diretório da esteira).
4. **Não promover nada a `proven`** — só o juiz do `replay/v2` promove. Sem
   `severity` na spec, o candidato existe e o objetivo continua aberto.
5. **Não multiplicar alvo dentro de um engajamento.** Engajamento é um alvo.
   Segundo alvo = segundo `ingest` + segundo `start` (engajamento novo e
   independente) — nunca "só dou uma olhada" em outro programa no meio do ciclo
   de um engajamento rodando. Demanda variada com vários alvos é bem-vinda: ela
   cria N engajamentos, ela não mistura dois alvos num só.
6. **Não aceitar alvo sem anexo** nem escopo com mais de 7 dias: entram como
   bloqueio, não como suposição. `capturedAt` no futuro também bloqueia.
7. **Não declarar o piso atingido sem `ctl.mjs audit` limpo.** O objetivo é
   derivado de três condições (veredito + severidade + gate de impacto); prosa,
   STATUS e INDEX leem a mesma função. Falar "objetivo atingido" com a auditoria
   em `exit 1` é o erro que a seção 6-bis existe para impedir.
8. **Não tocar fora da fronteira do escopo.** O fetch-guard recusa em runtime, e
   isso é rede de segurança, não licença: spec que precisa do guard para ser
   segura é spec mal escrita — reescreva para dentro do escopo.
9. **Não sobrescrever objetos fora do próprio controle.** Toda spec de escrita/overwrite
   deve operar exclusivamente sobre **2 fixtures autorizadas controladas pelo pesquisador**,
   registrando captura do estado original para recuperação antes da mutação. Hostname in-scope
   não autoriza modificar recurso de terceiro nem dispensa checar exclusão de ownership/release.

## Pré-voo antes de dizer "ligada"

```bash
node bugbounty-ops/esteira/ctl.mjs list        # já existe engajamento vivo nesse alvo?
ls bugbounty-ops/scopes/<plataforma>-<slug>/scope.json
```

Vivo: não reinicie, leia `status` e responda. Parado com estado em disco e o
operador querendo retomar: **não use `--fresh`** — o run retoma de onde parou.

## Falhas comuns

| sintoma | causa | ação |
|---|---|---|
| `ja rodando (pid N)` | instância viva | não duplique; leia `status` |
| `sem escopo anexado` (exit 2) | anexo não feito | `ingest` primeiro |
| `escopo sem scope.json` (exit 2) | só o `SCOPE.md` foi arrastado, sem o JSON irmão | recapturar com `bug-bounty-scope-first` |
| `tem escopo mas nao tem campanha` (exit 3) | falta `campaigns/<slug>.json` | criar a partir do `_TEMPLATE.json` |
| `Request outside captured scope` no log do engine | spec aponta fora da fronteira | reescrever a spec para ativo/rota do `scope.json` — nunca ampliar a allowlist |
| processo morre logo após `start` | erro de sintaxe/import | `tail engagements/<slug>/esteira.log` |
| tudo em `escopo-vencido` | captura > 7 dias | recapturar com `bug-bounty-scope-first` |
| tudo em `sem-spec` | nenhuma `replay-*.json` | é o estado normal no começo: escrever spec |
| `surface` sem `deepen` | host morto ou só wildcard | wildcard exige descoberta de subdomínio |
| varredura não dispara e não há erro | `scopeReady` ou `automationReady` falhou | conferir `capturedAt` do escopo e o `automation_policy` da campanha |
| candidato `proven` e objetivo ABERTO | spec sem `severity`, ou gate sem acesso | declarar o tier e/ou produzir o passo que falta (ver `STATUS.md`, motivo do gate) |
| `SEGURAR` no INDEX com `proven` | evidência insuficiente ou boundary-crossed | ler o motivo no documento; o trabalho é o passo que falta, não reescrever o texto |
| journal com dezenas de `classify` iguais | estado de antes do detector de impasse | ler `IMPASSE.md`, executar a ação do degrau |
| alvo mudo com `attempts` alto e `status: error` | `attempted` inflado por `classify` (corrigido) | gravar spec nova com mtime diferente; o alvo volta a rodar |
| `IMPASSE.md` preso em `observar` | bloqueio mudando de motivo a cada ciclo | normal: motivo novo zera a contagem — estabilize a classificação antes de escalar |
| `audit` A1: "diz ATINGIDO mas nenhum candidato fecha" | objetivo calculado sem o gate de impacto | rodar o backfill do gate e religar; ver 6-bis |
| `audit` A2: candidato sem `gate` | engine anterior ao gate no `recordCandidate` | reprocessar o `result.json` de cada candidato e regravar o estado |
| `audit` A3: barrado como `novo` no INDEX | emissão sem gate | `report --target <slug>`; o item volta para **SEGURAR** |
| `audit` A4: "VIVA e travada" | processo responde heartbeat e não executa nada | ler `IMPASSE.md` no degrau atual e escrever a spec que ele pede |
| `audit` exit 1 e a sessão ia dizer "atingido" | prosa mais otimista que o disco | não dizer; corrigir a incoerência primeiro |
