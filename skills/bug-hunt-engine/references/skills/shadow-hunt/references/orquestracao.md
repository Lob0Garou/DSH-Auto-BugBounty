# Orquestração — tripulação, contrato de subagente, bypass e prova

Agressividade real vem de **cobertura paralela**, não de um agente fazendo tudo. O dono do relatório consolida; os especialistas são executores com fatias disjuntas.

## 1. Tripulação — uma fatia por agente, sem sobreposição de path

| Agente | Fatia (disjunta) | Entrega obrigatória |
|---|---|---|
| `RECON` | subdomínios, CertSpotter/urlscan/Wayback, fingerprint, borda, portas | `state/recon.jsonl` — ativo, status de borda, `Cf-Mitigated`/`x-datadome`, `Location` |
| `JS` | bundles, source maps, `baseURL`, rotas, `http://`/`ws://`, env público, chaves | `state/js.jsonl` — path, trecho, host, classe de segredo |
| `AUTH` | login, reset, OTP, JWT, sessão, MFA, OAuth, confusão de identidade | `state/auth.jsonl` — probe, status, estrutura, veredito |
| `BOLA` | IDOR/BOLA **com duas contas próprias**, listagem, export, compartilhamento | `state/bola.jsonl` — tabela A→A / B→A / anon→A com payload |
| `MONEY` | preço, cupom, crédito, trial, checkout, webhook, assinatura, split | `state/money.jsonl` — request, objeto criado, valor confirmado |
| `SECRETS` | batch de paths, `.git`/`.env`, buckets, storage, telemetria, CI | `state/secrets.jsonl` — path, media type, tamanho, estrutura parseada |
| `AI` | fingerprints, config, chave em claro, seat, RAG/vector DB | `state/ai.jsonl` — assinatura, auth necessária, nível |
| `NET` | quatro discriminadores, varredura de hosts, cookies, HSTS, ws | `state/net.jsonl` — host, código, redirect, HSTS, posição |
| `LOGIC` | race, estado, estoque, upload, injeções, CORS, cache, host header | `state/logic.jsonl` — hipótese, probe, sinal diferencial |
| `KILLER` | **adversário**: tenta invalidar todo candidato das outras trilhas | `state/kill.jsonl` — candidato, tentativa de morte, sobreviveu? |
| `CHAIN` | cruza elos das trilhas e monta cadeias com payload em cada elo | `state/chains.jsonl` — elos, receipt por elo, classe da cadeia |

## 2. Contrato de subagente (colar no prompt de cada delegação)

```
{ alvo, anexo: <caminho salvo>, plataforma, engagement, trilha,
  escopo_path: <allowlist>, proibido: <out-of-scope do anexo>,
  conta: <credenciais das SUAS contas>, formato: JSONL }

Regras:
- Toda conclusão passa pelas cinco portas. O controle negativo diferencial é obrigatório.
- Cada linha devolve: id, eixo, alvo, hipótese, probe (request cru),
  sinal, portas[1..5], veredito (MORTA|SOBE|ACHADO|NÃO-VERIFICADO),
  receipt (path em receipts/), posicao, confidence.
- ACHADO sem o request que prova = linha descartada.
- Proibido: escrever em state/findings.jsonl; citar CVE não conferida;
  usar valor inteiro de credencial; sair do escopo_path; tocar dado de terceiro.
- 403 não encerra: desça a escada de bypass e registre qual degrau mudou o status.
- Trabalhe em batch (xargs -P8, race com curl concorrentes). Sem teto de requests.
- Devolva JSONL, não prosa. O dono do relatório consolida.
- **Impasse não é entrega.** Se você concluir "não há mais nada nesta fatia", antes de devolver rode as
  cinco perguntas de `references/persistencia.md` §1 (número medido por mim? fontes discordam?
  namespace certo? amostra > 1? troquei de eixo ou só de parâmetro?) e suba um degrau da escada §3.
  Devolva junto: o que está MORTA com probe, o que segue NÃO-VERIFICADO com o probe exato que falta,
  e qual bloqueio é externo e nomeado. "Sem sinal" sozinho é devolução rejeitada.
```

Ao delegar trabalho que lê o anexo, **inclua o caminho salvo do anexo** — só subagentes no mesmo ambiente de execução conseguem abri-lo.

<!-- ponte:pauta:begin -->
**A ponte.** A trilha termina em JSONL; a ProofRail começa em `replay-<slug>.json`. Traduzir
"na mão" no fim do dia é onde o sinal morre. `ctl.mjs pauta` faz a tradução —
lê `state/`, ranqueia e escreve a spec. Detalhe em `references/pauta.md`.

### O que cada linha precisa ter para virar spec

A pauta **não inventa**: linha sem estes campos é recusada com o motivo escrito no
`PAUTA.md`, e esse motivo é o que se conserta. Devolver a linha com eles preenchidos:

| campo | valor | recusa quando falta |
|---|---|---|
| `class` | uma das 37 classes, **explícita** | `classe fora das 37` |
| `alvo` | URL ou caminho concreto (não "a API de pedidos") | `sem endpoint` |
| `sinal` | o que você **observou**, mensurável | `sem sinal observado` |
| `veredito` | `MORTA` fica de fora | `dead-end não vira spec` |
| `sev` | `T1`|`T2`|`T3` — sua nota, não a do consolidador | chute por classe |

```json
{"id":"H7","class":"idor","trilha":"T-BOLA","alvo":"https://alvo/api/orders/42",
 "probe":"GET /api/orders/42 com sessão A","sinal":"conta A recebeu o pedido 42 da conta B",
 "portas":[1,2,3,4,5],"veredito":"SOBE","sev":"T3","receipt":"receipts/H7/","posicao":"INTERNET"}
```

**Declare `class` sempre que o eixo tiver duas famílias.** `T-ACESSO/T-SEGREDOS` infere
`auth-bypass` (a primeira), e isso põe a spec no oráculo errado quando o achado era
vazamento. Sem `class`, a inferência cai para `trilha` → `eixo` → texto do `titulo`.

**A faixa conta em direção oposta.** `T3` aqui é `P1` lá; `T1` aqui é `P3` lá. Se você
não declarar `sev`, a spec sai com o chute por classe e diz que é chute
(`severity_basis: class-default`) — o que é honesto, mas perde a informação que só
você tem. Trocar isso inverte a fila inteira e a esteira roda a spec fraca primeiro.

**Probe curto não some.** Se o seu `probe` é `"200 json"` sem método nem URL, a pauta
monta os braços de leitura a partir do `alvo` e marca `steps_synthesized: true`.
Ela **não** inventa o controle negativo: a spec sai com `needs_control: true` e o
`check` cobra o passo que falta. Reconstrução é dita; invenção não passa.
<!-- ponte:pauta:end -->

## 3. Execução paralela e consolidação

1. `RECON` e `JS` primeiro (alimentam todo mundo), em paralelo.
2. Fan-out de `AUTH`, `BOLA`, `MONEY`, `SECRETS`, `AI`, `NET`, `LOGIC` em paralelo, cada um com seu escopo de path.
3. Cada candidato `ACHADO` vai ao `KILLER` **antes** de entrar no relatório.
4. `CHAIN` roda sobre os sobreviventes, cruzando trilhas.
5. Um único agente consolida: dedup por `hash(request)`, encadeia, corta, ordena por severidade confirmada. Um relatório, um dono.
6. Realoque: se uma trilha esgotou o banco de hipóteses sem sinal, mova o especialista para a fatia do vizinho que ainda tem hipóteses abertas. O critério é sinal, nunca contador.

Use `subagent`/`subagent_fork` para 1–2 delegações e `workflow` quando for fan-out real com fases e resultados estruturados. Subagentes não compartilham estado entre si; só o relatório final.

Sem ferramenta de delegação (caso do Pi), rode as trilhas em série, uma por vez, mantendo o mesmo estado em disco entre elas. O fan-out é otimização de tempo, não condição de correção: a trilha `AUTH` não depende da `MONEY` ter terminado, mas também não precisa rodar junto com ela. O que não pode mudar é o isolamento — cada trilha grava em seu próprio arquivo, e só o consolidador lê todos.

## 4. O matador (KILLER)

Para cada candidato, tente nesta ordem: (1) controle negativo diferencial — corpo idêntico ao path aleatório? · (2) media type — `text/html` disfarçado de JSON? · (3) irmãos — o índice anuncia e o endpoint responde? · (4) honeypot — a credencial valida uma vez por GET read-only? · (5) CVE — ID conferido em NVD/GHSA nesta execução? · (6) posição — o atacante realmente alcança o canal? · (7) impacto — `success:true` mudou o objeto lido de volta? Só o que sobrevive vira `ACHADOS`.

## 5. Escada de bypass — quando o alvo devolve 401/403

Um por vez, até o status mudar. Pare no primeiro que funcionar e registre qual degrau foi.

1. barra final, `//`, `%2e`, `%2f`, maiúsculas
2. troca de método GET→POST→PUT→PATCH
3. `Content-Type: application/json` ↔ `form-urlencoded`
4. downgrade de versão `/api/v1/` ↔ `/api/v2/` ↔ sem versão
5. `X-Forwarded-For: 127.0.0.1`, `X-Original-URL`, `X-Rewrite-URL`
6. `X-Forwarded-Host`, `X-Real-IP`
7. token de outro papel (o seu, de conta com plano diferente)
8. `Host:` forjado (`localhost`, `127.0.0.1`)
9. barra final como discriminador de versão — Boot 3.x dá 404 para `/actuator/env/` e 200 para `/actuator/env`
10. identidade por header — `X-Forwarded-Email`, `X-Auth-Request-Email`, `X-Remote-User`, `+ Role: admin`
11. **protocolo** — `https://` bloqueado, `http://` aberto (muitos WAF só cobrem 443)
12. cookie de clearance — DataDome/`cf_clearance` obtido no browser e replantado no `curl` com o mesmo UA
13. `Accept`/`X-Requested-With`/`Origin` diferentes
14. extensão falsa (`.json`, `.css`) em rota de API
15. método override `X-HTTP-Method-Override`

## 6. Escada de prova — o que sustenta severidade

```
OBSERVADO → REPRODUZIDO → CROSS-ACCOUNT → IMPACTO
                        ↘ CHAVE-VALIDADA
                        ↘ CLARO-PROVADO
                        ↘ DOWNGRADE-PROVADO
```

| Nível | Definição |
|---|---|
| `OBSERVADO` | resposta vista uma vez |
| `REPRODUZIDO` | segunda execução idêntica, horário documentado |
| `CROSS-ACCOUNT` | conta B lê/escreve recurso de A, com payload |
| `IMPACTO` | dado real de terceiro ou valor monetário exposto |
| `CHAVE-VALIDADA` | credencial extraída e confirmada viva por GET read-only |
| `CLARO-PROVADO` | credencial/cookie atravessou canal sem TLS, com trace ou pcap |
| `DOWNGRADE-PROVADO` | existe caminho real de `https://` para `http://` a partir de página do alvo |

Só `CROSS-ACCOUNT`, `IMPACTO`, `CHAVE-VALIDADA`, `CLARO-PROVADO` e `DOWNGRADE-PROVADO` sustentam T3/T2. `OBSERVADO` isolado é T1.

## 7. O rótulo do juiz não é prova — evidência validada

Dois erros já custaram documento errado, e são de naturezas diferentes.

`proven` de um oráculo `auth-matrix` significa apenas que **a rejeição do primeiro controle
sumiu da resposta**. A rejeição pode ter sumido porque um SEGUNDO controle rejeitou: 401 no
controle → 400 do `StrictHttpFirewall` no ataque é `proven` e não provou nada além de que o
request atravessou a porta e morreu no corredor.

O segundo erro é o inverso: o ataque devolveu `200` e o documento saiu como acesso. Mas `200`
aparece em casca de SPA, em corpo de erro e em request que levou credencial junto. **Status não
é marcador.** `200` com `Authorization` no request não prova bypass anônimo.

Toda conclusão ocupa **uma** de três caixas, e a frase de trabalho diz qual:

| caixa | condição | pode submeter? |
|---|---|---|
| **reproduzido** | resultado completo (schema v2, `proven`, positivo e negativo gravados) + marcador do efeito confirmado; em `auth-matrix`, ataque anônimo de verdade e com corpo | sim |
| **evidência incompleta** | houve `2xx`, mas falta o marcador, o controle, ou o ataque levou credencial | não — o trabalho pendente é produzir o passo que falta |
| **refutado** | mesma rejeição do controle, ou rejeição diferente por um segundo controle (`boundary-crossed`) | não — é registro de hipótese |

Regra dura, vale para toda conclusão falada, escrita ou submetida:

1. **"Provar acesso" exige `2xx` anônimo no passo de ataque com o marcador do recurso na resposta, lido do exchange gravado.** Não do veredito, não da spec, não da intenção do oráculo.
2. **3xx não é acesso** — redirect não serve recurso.
3. **Diferença de status entre controle e ataque é camada, não chave**: 401→400 significa que existe um segundo controle. Nomeie qual controle rejeitou antes de chamar de bypass.
4. **Controle tem prazo.** Se a classe é de estado (transição, versão, papel), o controle negativo vale apenas **depois** do gatilho. Um `403` colhido antes da transição não autoriza dizer "revogado"; um `200` sem o campo de versão não autoriza dizer "aceito" se o braço que enviava o campo não foi executado.
5. **O gate da esteira aplica isto automaticamente** (`lib/impact-gate.mjs`): documento fora da caixa "reproduzido" sai **⛔ NÃO SUBMETÍVEL** e o INDEX marca **SEGURAR**. Se você ler "SEGURAR", o trabalho pendente é achar o passo que falta — não reescrever o texto do documento.

Frase de trabalho: "os exchanges mostram X". "O juiz disse proven" é o começo da pergunta,
não o fim da resposta.
