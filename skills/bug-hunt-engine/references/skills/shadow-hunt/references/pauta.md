# Pauta — como a Shadow Hunt entrega trabalho executável para a ProofRail

Exploração sem entrega é passeio. Esta é a passagem de bastão: o que sai daqui entra
na esteira sem tradução manual.

```
escopo capturado → Shadow Hunt (trilhas) → pauta → specs replay/v2 → ProofRail
```

## O problema que isto resolve

A Shadow Hunt termina com JSONL de trilha. A ProofRail começa com `replay-<slug>.json`.
Nada traduzia um no outro, então a esteira ficava em `sem-spec` e a spec era escrita a
mão, no fim do dia, com o contexto já perdido.

`ctl.mjs pauta` faz a tradução. Não roda request, não promove achado, não declara
objetivo — só lê sinal, ranqueia e escreve spec.

```bash
# fila do alvo (markdown, não executa nada)
node bugbounty-ops/esteira/ctl.mjs pauta --target <slug>

# escreve as specs no kit do replayer
node bugbounty-ops/esteira/ctl.mjs pauta --target <slug> --emit

# só o que passa no check estrutural
node bugbounty-ops/esteira/ctl.mjs pauta --target <slug> --emit --check
```

## O que a pauta lê

Dois arquivos, no diretório de estado do engajamento:

```
engagements/<slug>/state/
  hypotheses.jsonl   {id, trilha, alvo, probe, sinal, veredito, receipt, posicao}
  findings.jsonl     {id, sev, eixo, titulo, prova, nivel, posicao, confidence}
```

`state/` na raiz do repositório só é lido quando **não existe** diretório do engajamento,
e o relatório marca isso com aviso: ele acumula sinal de programas diferentes, e ler
tudo dele já produziu fila de um alvo com achado de outro.

## As quatro regras de saída

Toda linha de trilha que você quer que vire spec precisa fechar as quatro. Sem elas a
hipótese **não é recusada por engano** — ela é recusada com o motivo escrito na pauta,
e esse motivo é o que você conserta.

| campo | regra | o que acontece sem ele |
|---|---|---|
| `alvo` / `endpoint` | URL ou caminho concreto | `sem endpoint` — não há o que provar |
| classe | uma das 37, explícita de preferência | `classe fora das 37` — prosa não vira classe |
| `sinal` / `titulo` | o que você **observou**, não o que suspeita | `sem sinal observado` — "interessante" não é evidência |
| `veredito` | `MORTA` fica de fora | `dead-end não vira spec` |

`receipt` não é obrigatório para virar spec, mas é obrigatório para a spec ser honesta:
um `ACHADO` sem receipt sai marcado `evidence_missing` e o check acusa. Isso existe
porque o erro caro não é deixar de rodar — é rodar e o documento sair como se
estivesse provado.

## Como declarar a classe

Explícito sempre que possível, porque a inferência é por token e pode pegar a trilha
errada quando o eixo tem duas famílias (`T-ACESSO/T-SEGREDOS` vira `auth-bypass`, a
primeira).

```json
{"id":"H7","class":"idor","trilha":"T-BOLA","alvo":"https://t/api/orders/42","sinal":"conta A recebeu o pedido 42 da conta B","veredito":"SOBE","receipt":"receipts/H7/"}
```

Sem `class`, a inferência usa, nesta ordem: o `id` e o `statement`, depois o token da
`trilha`/`eixo` (`T-BOLA` → `idor`, `T-SEGREDOS` → `source-leak`, `T-DINHEIRO` →
`business-logic`), depois os nomes das 37 classes no texto.

## A faixa: T daqui não é P de lá

As duas skills contam em direções **opostas**:

| Shadow Hunt | o que significa | ProofRail |
|---|---|---|
| `T3` | dinheiro, segredo vivo, cross-tenant | `P1` |
| `T2` | acesso comprovado, impacto claro | `P2` |
| `T1` | observação isolada, superfície | `P3` |

Traduzir isso errado inverte a fila inteira: o `T1` passa na frente do `T3` e a esteira
roda a spec fraca primeiro. A conversão é explícita e a spec carrega `severity_basis`
(`hunter-T3`, `class-default`, `program-tier`) para que ninguém confunda chute com
veredito.

**Se você não declarou a faixa**, a spec sai com o chute por classe e diz que é chute.
Se o programa declara faixa para a classe, o escopo manda — a tabela é piso de fila, não
classificação.

## `--min-severity P3`: piso, não teto

A numeração do `P` cresce para **baixo**. `P1` é o topo; `P5` é o chão.

`--min-severity P3` significa **≥ P3**, ou seja *P3, P2 e P1* — tudo que o programa paga
de verdade. O nome "min" engana (sugere "o mínimo aceitável"), mas a leitura correta é
"severidade mínima de rank 3", e rank 3 é onde a escada começa a descer. O default do
`start` é `P3` justamente para que o objetivo só feche com algo que pague.

| flag | aceita | recusa |
|---|---|---|
| `--min-severity P3` (default) | P1, P2, P3 | P4, P5 |
| `--min-severity P2` | P1, P2 | P3, P4, P5 |
| `--min-severity P1` | P1 | P2, P3, P4, P5 |

`severity.mjs` implementa isso em `meetsMin(tier, min)`, e `objectiveState` só marca
"objetivo atingido" quando existe candidato que fecha o piso — o que **não** significa que
o programa pague: um VDP com o mesmo piso fecha igual. Preço e piso são perguntas
diferentes, e `ctl.mjs select` é o que responde a primeira.

## O que a spec precisa ter

Não é opinião: é o que `checkSpec` cobra e o que o juiz da esteira usa.

- `schema: "replay/v2"` — versão que o gate de impacto lê;
- `severity` — spec sem faixa **nunca** fecha objetivo, por mais que prove;
- os três passos: `positive`, `attack`, `negative` — sem o negativo o juiz não tem
  contra o que comparar, e o resultado vira `insufficient-evidence`;
- todo passo dentro do escopo: request fora da fronteira é removido **antes** de virar
  spec, e o motivo fica em `out_of_scope`;
- `oracle` coerente com a classe: acesso → `auth-matrix`, leitura → `differential-read`,
  escrita → `differential-write`.

Quando o probe registrado é curto demais (`"200 json"` sem método nem URL), a pauta
monta os braços de leitura a partir do endpoint e marca `steps_synthesized: true`. Ela
**não inventa** o controle negativo: a spec sai com `needs_control: true` e o check
cobra o passo que falta. Reconstrução é dita; invenção não passa.

## Fechando o ciclo

```bash
# 1. escopo (obrigatório antes de qualquer request)
node bugbounty-ops/scope-first.mjs bugcrowd <slug>

# 2. Shadow Hunt escreve estado em engagements/<slug>/state/

# 3. pauta
node bugbounty-ops/esteira/ctl.mjs pauta --target <slug> --emit --check

# 4. esteira
node bugbounty-ops/esteira/ctl.mjs ingest bugbounty-ops/scopes/bugcrowd-<slug>/scope.json
node bugbounty-ops/esteira/ctl.mjs start --target <slug> --min-severity P3

# 5. audit antes de qualquer afirmação
node bugbounty-ops/esteira/ctl.mjs audit --target <slug>
```

`audit` exit 1 significa que a prosa está mais otimista que o disco. Não diga
"atingido" nesse estado.
