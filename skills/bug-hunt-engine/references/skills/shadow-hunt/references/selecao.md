# Seleção — qual alvo merece as duas semanas

O banco de 132 hipóteses responde *o que* testar. Ele não responde *onde*. Durante muito
tempo a Shadow Hunt aceitava o primeiro escopo anexado e começava a caçar — e o custo disso
não aparece no fim do dia, aparece no fim do mês: duas semanas em um ativo onde 4.252
relatórios foram enviados nos últimos 90 dias, enquanto um programa de 12 submissões e faixa
de 50 mil ficou na pasta sem ser aberto.

**Selecionar é etapa da caça, não preparação.** Escolher onde passar duas semanas decide mais
sobre o resultado do que qualquer payload.

## A ordem

```
select  →  preflight --stage scope  →  ingest  →  Shadow Hunt (trilhas)  →  pauta  →  ProofRail
   ↑                                                    ↑
onde                                        o quê
```

```bash
node bugbounty-ops/esteira/ctl.mjs select                 # ranking de ONDE caçar
node bugbounty-ops/esteira/ctl.mjs select --top 5 --json  # scriptável
```

Sem `select`, a pergunta "por que este alvo e não outro?" fica sem resposta escrita, e a
resposta sempre existiu — só estava espalhada na página do programa.

## O que o ranking usa

Duas grandezas, e o número é a razão entre elas.

**1. Quanto o programa paga.** Faixa declarada, normalizada para um valor típico. Não é a
média aritmética: uma faixa `100–1.000.000` tem média 500 mil e o programa que paga P1 uma
vez por ano apareceria como se fosse rotina. O que entra é a **média geométrica**, que cai
onde o dinheiro de fato cai:

| faixa | média aritmética | geométrica |
|---|---|---|
| 100 – 1.000.000 | 500.050 | **10.000** |
| 500 – 50.000 | 25.250 | **5.000** |
| 100 – 4.000 | 2.050 | **632** |

**2. Quantos já passaram por ali.** Densidade de concorrência medida pelo que a plataforma
publica, de 0 (ninguém) a 1 (saturado):

| sinal | plataformas | por que importa |
|---|---|---|
| `submissions` / `last90` | HackerOne, Intigriti | fila real, não acumulada |
| `reportsCount` / `avgPerAsset` | YesWeHack | concorrência **por ativo**, o melhor sinal que existe |
| `hallOfFame` / `rewardedVulnerabilities` | Bugcrowd | quantos já foram pagos aqui |
| `knownIssues.total` | Bugcrowd | o que a equipe já conhece |

Sinal ausente **não vira zero**. Zero significaria "ninguém testou", que é o oposto da
verdade quando o programa apenas não publica o número. Ausente é `desconhecida`, e o índice
sai `n/d`.

O campo `saturation` (`baixa|média|alta`) de uma campanha é declaração humana, não medição.
Ele entra como âncora quando não há número, e quando os dois discordam em mais de 34 pontos o
relatório diz que discordaram — **o medido manda**.

## O que fazer com o número

| índice | leitura | consequência prática |
|---|---|---|
| ≤ 0,33 | baixa concorrência | caçar o óbvio primeiro; ainda há óbvio |
| 0,33–0,66 | média | só classe de estado, lógica e cadeia — o reflexivo já foi |
| ≥ 0,66 | saturada | não gastar duas semanas; entrar só com classe que a fila não cobre |

Saturado não significa "não vale". Significa que o retorno vem de uma classe que os outros
não estão rodando — `race-condition`, `business-logic`, classe de estado e transição,
`tenant-isolation`. As classes baratas (`XSS`, `SQLi`, `IDOR` raso) num alvo com 4 mil
submissões em 90 dias já foram.

## Teto de severidade por ativo

O escopo declara `maxSeverity` por ativo. Declarar acima disso não é otimismo — é rejeição
com a resposta pronta: *"this asset is rated medium"*. O teto é aplicado na especificação e o
motivo aparece no documento.

`ctl.mjs select` só mostra o teto agregado quando **todos** os ativos têm o mesmo. Um único
ativo sem teto já significa "existe caminho para P1 aqui", e avisar ali seria ruído.

## VDP: o alvo que não paga

`participation: 'vdp'` é programa de reputação, sem dinheiro. Ele não sai da lista — é onde
se aprende o programa, se descobre o que a equipe considera válido e se constrói histórico.
Mas ele entra com peso de dinheiro multiplicado por 0,02, para não competir com um programa
que paga.

O erro que isto corrige: o `objectiveState` da esteira nunca consultou `rewards`. Um VDP de
US$ 0 fechava o objetivo — "achado proven ≥ P3 com acesso demonstrado" — exatamente igual a
um programa de US$ 35 mil. O relatório dizia "objetivo atingido" e estava tecnicamente certo,
o que é pior do que estar errado.

## Programas self-hosted e fora de plataforma

Os adapters do `scope-first` cobrem cinco plataformas. Programa que vive no site da própria
empresa (`security.<empresa>.com`, `hackerone.com/<empresa>` com escopo próprio, página
`/responsible-disclosure`) não tem caminho de captura — e o `ingest` recusa por plataforma
desconhecida, com motivo. Isso é correto: escopo lido à mão e salvo como `scope.json` no
formato esperado entra; escopo inferido não entra.

O que a skill não deve fazer: tratar "programa self-hosted" como autorização para caçar sem
captura. A captura é o artefato, não a formalidade.

## Falácias de seleção que custam caro

- **"Ninguém está olhando este alvo pequeno."** Alvo pequeno com 5 ativos e faixa de mil
  costuma ter dono e um pesquisador frequente. Concorrência baixa e prêmio baixo andam
  juntos; o que se procura é a combinação rara: **prêmio alto com fila curta**.
- **"É o programa mais famoso, então paga mais."** Programa famoso é o mais saturado por
  definição. A faixa alta é o prêmio de quem chega com classe que ninguém está rodando.
- **"Já investi três dias, não vou trocar."** Custo afundado. O índice de concorrência não
  muda porque você já gastou tempo; ele foi medido antes e continua valendo.

## O que o ranking não mede

- Qualidade da equipe de triagem: um programa pode ter fila curta e rejeitar tudo.
- Tempo até o primeiro pagamento.
- Se a faixa alta é alcançável: a faixa máxima é o teto teórico do programa, não o que ele
  costuma pagar — a média real só aparece depois do primeiro pagamento.
- Se o alvo tem superfície: 24 ativos no escopo não dizem quantos respondem.

O ranking ordena a fila. Ele não promete resultado, e o relatório não deve dizer que promete.
