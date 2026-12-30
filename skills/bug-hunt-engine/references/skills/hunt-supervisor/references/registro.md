# Registro — o livro de intervenções e as regras de morte

Sem registro, o supervisor é opinião. Com registro, ele tem taxa de acerto, e taxa de acerto diz qual
intervenção funciona em qual parada — que é a única coisa que faz a supervisão melhorar.

Dois arquivos, no diretório do engajamento, nunca na raiz:

- `engagements/<slug>/intervencoes.jsonl` — dado, uma linha por intervenção e por veredito;
- `engagements/<slug>/SUPERVISAO.md` — leitura humana, derivada do JSONL.

## `intervencoes.jsonl`

Uma linha na abertura, uma na verificação. `id` estável (`SV-<n>`), ordem crescente.

```json
{"ts":"2026-11-11T20:41:00Z","event":"abre","id":"SV-3","slug":"ens","trilha":"T-BOLA",
 "classe":"H-CANDIDATA-ABANDONADA","nivel":"L2","hip":"B4-token-reuse",
 "fato":"\"endpoint protegido, sem bypass\"","contra":"state/dead-ends.jsonl:12 sem probe",
 "tarefa":"GET /api/v5/withdrawals/list sem Authorization + __nc_ random",
 "expect":"2xx com marker withdrawalId, ou cmp de catch-all",
 "canal":"send_message","prompt":"intervencoes.md#1.L2"}
```

```json
{"ts":"2026-11-11T21:05:00Z","event":"fecha","id":"SV-3","verdict":"avancou",
 "obs":"2xx anon com withdrawalId; receipts/B4/an-01.jsonl","efeito":"receipt"}
```

Campos obrigatórios na abertura: `classe`, `nivel`, `fato` (verbatim), `contra` (path + linha + número),
`tarefa` (comando), `expect` (resultado que conta). Na verificação: `verdict`, `obs`, `efeito`.

`verdict` fecha em um de quatro: `avancou` · `repetiu` · `recuou` · `achado`. `repetiu` e `recuou` sem
`obs` são registro inválido — a observação é o que justifica subir de nível.

## `SUPERVISAO.md`

Começa com a tabela; resumo e interpretação só depois, e curtos.

```markdown
# SUPERVISÃO — <slug>

| id | classe | nível | efeito | obs |
|---|---|---|---|---|
| SV-3 | H-CANDIDATA-ABANDONADA | L2 | receipt | SV-2 repetiu o mesmo 403 |

Teto de 5 por trilha. Falhas seguidas: 3 no mesmo nível → troca de classe · 3 na trilha → realocação.
```

## Taxa de acerto

Ao fim do engajamento, por classe: `avançou`+`achado` ÷ total. Nível que só produz `repetiu` está alto
demais para aquela classe; classe que só produz `repetiu` em qualquer nível está mal diagnosticada.

Duas leituras imediatas:

- `L3` com taxa alta de `repetiu` → o prompt está grande demais. L3 é um passo, não três.
- `L1` com taxa alta de `repetiu` → o diagnóstico está frouxo e a intervenção parece formalidade. Volte
  ao `diagnostico.md` e cite o artefato que **prova**, não o que sugere.

## Regras de morte da trilha

O laço só encerra em duas condições, e a segunda tem prova obrigatória:

| condição de parada | prova exigida |
|---|---|
| `p1p2-atingido` | `findings.jsonl` com `nivel: proven` e `sev` P1/P2 + receipt |
| `stop-do-operador` | arquivo `STOP` **e** um P3 provado como prova de parada — senão o laço responde `stop-sem-prova` e segue |

| regra | consequência |
|---|---|
| 3 intervenções na mesma trilha sem efeito | trocar a classe de diagnóstico |
| 5 intervenções na trilha | a trilha sai do agente: realocação (`retomada.md`) |
| hipótese refutada com probe | morre com prova; registrar em `dead-ends.jsonl` e mover |
| hipótese aberta ao realocar | vira `NÃO-VERIFICADO` com o probe faltante escrito |
| achado `proven` com marcador | **não decide parada**: entra na escada de impacto e só encerra em P1/P2 |

## Anti-parada do próprio supervisor

Supervisor também trava, e trava do jeito pior: escrevendo. Quatro defesas:

1. **Um alvo por intervenção.** Dá para reduzir a um? Se não, o diagnóstico não está fechado.
2. **Nenhuma pergunta ao operador** enquanto houver degrau técnico. Pergunta devolve a decisão a quem
   não tem o contexto do request.
3. **Nenhum prompt sem número medido na sessão.** `board` e `snapshot` existem para isso.
4. **Tempo de escrita não conta.** Intervenção longa e boa é pior que três curtas medidas.

## Handover

Ao sair do engajamento (realocação, fim de sessão, fim de caça), `SUPERVISAO.md` termina com:

```
última intervenção: SV-<n> (<classe>/<nível>) — <efeito>
trilhas vivas: <lista> · bloqueadas: <lista> · NÃO-VERIFICADO: <lista>
próximo passo: <a tarefa já decidida, com dono>
```

O próximo agente lê isso antes do `state/`. É o único resumo aceito, porque é derivado de dado com path.
