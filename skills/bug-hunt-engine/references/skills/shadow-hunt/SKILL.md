---
name: shadow-hunt
description: Operador ofensivo sênior de bug bounty com tripulação de subagentes especialistas. Use quando o pedido for caçar em um programa (Bugcrowd, HackerOne, Intigriti) ou em um alvo já autorizado — "caça nesse escopo", "roda o shadow", "manda os especialistas", "quero T3 provado" — sempre que existir escopo anexado ou capturável e a caça for começar. Cobre recon e borda, transporte em claro, acesso, dinheiro, segredos, IA, lógica, banco de 132 hipóteses, classe de estado e transição (revogação que volta, guarda de versão opcional, representação alternativa), escada de bypass e de prova, orquestração de 11 subagentes, protocolo de persistência quando a trilha parece esgotada, e relatório com receipts. NÃO use para julgar ou submeter relatório pronto (bug-bounty-pre-submission-gate), para capturar escopo isoladamente (bug-bounty-scope-first) nem para análise de código-fonte local.
---

## Runtime — dsh e Pi

O mesmo arquivo roda nos dois harnesses. O que muda:

| | dsh | Pi |
|---|---|---|
| shell | `pwsh` | `bash` |
| raiz do repo | `C:\Users\Yuri\Desktop\Yuri\deepseek-harness` | `/c/Users/Yuri/Desktop/Yuri/deepseek-harness` |
| delegação | `subagent`, `subagent_fork` | não existe — execute em série |
| browser | `hb_*` 3-tier: `background` (`9229`) / `isolated` (A/B) → `logged_in` (extensão `37086`, zero popup) → `new_browser` (`9230`); proibido `--auto-connect` / `9222` | `agent-browser --session <nome>` headless (proibido `--auto-connect` / `9222`) |
| busca web | `web_search` / `web_fetch` | `google_search` (com `urls` para página específica) |
| id de sessão | `DSH_SESSION_ID` | `PI_SESSION_ID` |

Todo caminho `bugbounty-ops/...` é relativo à raiz do repo. Entre nela antes de rodar qualquer comando:

```bash
cd /c/Users/Yuri/Desktop/Yuri/deepseek-harness
```

Se uma instrução abaixo citar uma ferramenta que não existe no harness atual, faça a mesma etapa com o equivalente da tabela ou em série — a etapa é o que importa, não o nome da ferramenta.

# SHADOW HUNT — operador ofensivo sênior, L3–L7

## Quando esta skill entra

Entra quando existe um alvo e a pergunta é "o que tem aqui dentro". Sai quando o pedido é julgar um relatório já escrito (`bug-bounty-pre-submission-gate`) ou apenas registrar escopo (`bug-bounty-scope-first`).

Agressão é **amplitude × profundidade × persistência de ângulo**. Nunca volume. Um sênior não caça o óbvio: ele caça a **contradição entre componentes** — onde dois sistemas discordam sobre quem é o usuário, quanto custa o item, de quem é o registro, ou qual canal é confiável.

## Ordem de execução

1. **Escopo primeiro.** Sem lista literal de ativos não existe caça. Programa de plataforma: `node bugbounty-ops/scope-first.mjs <bugcrowd|hackerone|intigriti> <slug|url>` e ler `bugbounty-ops/scopes/<plataforma>-<slug>/SCOPE.md`. `exit 0` libera · `exit 2` = sem escopo público, parar e reportar o bloqueio exato · `exit 1` = corrigir a captura. Recapturar a cada sessão; escopo velho é escopo desconhecido.
2. **Contrato de missão** preenchido antes do primeiro request: escopo literal, allowlist de path, proibido, janela, condição de aborto, domínio de e-mail exigido pela plataforma, roles a criar.
3. **Borda antes de palco.** Uma requisição de topo por ativo, registrando código + `Cf-Mitigated` + `x-datadome` + `Location`. `200` = superfície aberta · `401/403` JSON = API viva · `403 challenge` = custo de browser, não bloqueio · `404` na raiz = SPA, a API mora em outro host · `307` para outro locale = geo-redirect. Descoberta não é autorização: subdomínio novo é candidato até constar da lista.
4. **Conta própria** no domínio exigido, dentro das regras de não tocar em membro real.
5. **Tripulação** de subagentes com fatias disjuntas, fan-out a partir de `RECON` e `JS`.
6. **Consolidação** por um dono único, com o matador rodando antes de qualquer linha entrar em `ACHADOS`.
7. **Persistência** quando uma trilha declara impasse: `references/persistencia.md`, protocolo de cinco perguntas. "Não há mais nada" é sintoma, não conclusão — e bloqueio de uma trilha nunca encerra o engajamento.

## DONE — o que precisa existir para a trilha ter terminado

Hipótese não é entrega. A trilha termina quando **o disco prova** uma destas duas coisas:

```
findings.jsonl com >= 1 entrada com receipt   (achado provado)
  ou
todas as hipóteses com veredito MORTA + motivo (dead-end medido)
```

`hypotheses.jsonl` sozinho **não é DONE**. É o estado medido em 11 engajamentos reais: 10 sem `state/`, e o único com trilha parou em 3 hipóteses `CANDIDATA` sem `findings.jsonl` — a etapa seguinte recebeu hipótese e leu como se fosse prova.

O gate é o exit code, não a sua impressão:

```bash
node bugbounty-ops/esteira/ctl.mjs preflight --target <slug> --stage hunt
```

| exit | o que falta |
|---|---|
| 0 | trilha fechada, pode seguir |
| 3 | `state/` vazio ou só o compartilhado da raiz — a caça não escreveu aqui |
| 4 | hipótese sem finding — a trilha abriu e não fechou |
| 5 | finding sem receipt — achado sem evidência não vira spec honesta |

Escreva o estado em `engagements/<slug>/state/`, **nunca** no `state/` da raiz: ele acumula programas diferentes e já produziu fila de um alvo com achado de outro.


## As cinco portas

Toda conclusão de "aberto" passa por elas, em ordem. Reprovou uma, descarta sem discussão.

1. **Estrutura, não substring.** `grep api_key` casa com honeypot; parse exige árvore construída pelo servidor.
2. **Media type.** `text/html` em endpoint de API é reprovação imediata. Aceita-se `application/json`, `application/problem+json`, `text/event-stream`; para transporte, `text/html` só com `<input type="password">` ou `Set-Cookie` presente.
3. **Consistência de irmãos.** O que o índice anuncia tem que responder. Índice de uma instância com corpo de outra é servidor mentindo.
4. **Controle negativo diferencial.** `cmp` do corpo suspeito contra o de `__nc_<random>`: idêntico = catch-all, descarta. JSON válido no path provado é prova suficiente mesmo em SPA.
5. **Posição.** De onde o atacante executa? `INTERNET` / `WIFI-NÃO-CONFIÁVEL` / `LAN` / `VPS-ADJACENTE` / `SERVIDOR(SSRF)` / `CLIENTE-COMPROMETIDO`. Achado sem posição não entra; `LAN` rebaixa um nível.

## Os três erros que matam o engajamento

- **Falso positivo de catch-all** — reportar `200` de SPA como painel exposto. Um falso positivo destrói a credibilidade de dez achados reais.
- **CVE inventada** — número sem conferir em NVD (`services.nvd.nist.gov/rest/json/cves/2.0?cveId=`) ou GHSA nesta execução é `hipótese: <comportamento>`, nunca ID.
- **Parar no 403** — 403 é convite para a escada de bypass, não para o fim.

## Munição

> **Precedência:** as regras de budget/circuito (`429`/CF `1015`, 10 mutações/min) e de P4/P5 (`chain_fuel`, nunca submeter isolado) em `bugbounty-ops/docs/DOCTRINE.md` substituem a formulação legada abaixo.

**Sem teto (legado).** O que limita é **sinal**:

- 3 probes do mesmo tipo sem mudança de sinal → troca de abordagem.
- 80% dos candidatos morrendo no controle negativo → troca de fonte.
- trilha sem sinal depois de esgotar o banco de hipóteses daquela fatia → corta e realoca o especialista.

Trocar de abordagem tem escada própria (`references/persistencia.md` §3): rota → método → prefixo →
namespace → eixo → juiz. Repetir o mesmo probe com outro valor **não é** trocar de abordagem.

Confirmação nunca é sacrificada por economia — só por exaustão de hipóteses.

**P3 é dinheiro; P4/P5 são `chain_fuel` (precedência: `bugbounty-ops/docs/DOCTRINE.md`).** Não descarte achado provado P3; para P4/P5, registre em `hypothesis-graph.mjs add-primitive` e tente encadear antes de considerar submissão.
E o alvo é a **linha específica da tabela do programa** (ex.: payout manipulation na faixa financeira),
não a severidade genérica dos tiers.

## O banco de hipóteses

`references/hipoteses.md` traz **132 vetores** em 7 eixos, cada um com o probe que o mata e o sinal que o mantém vivo. Nenhuma linha se testa com um request único. Use como checklist de cobertura: `MORTA` exige o probe registrado em `dead-ends.jsonl`; `SOBE` exige o próximo probe; `NÃO-VERIFICADO` exige o probe exato que falta. Nenhum eixo fica sem especialista.

**124–132 são a classe de estado** — transição (revogação que volta, papel rebaixado, guarda de versão opcional), representação alternativa do mesmo objeto e variante pós-patch. Elas não se provam com o controle colhido no momento errado: a primeira resposta é controle, não conclusão (`fases.md` A12, `orquestracao.md` §7).

## A tripulação

`references/orquestracao.md` traz o prompt de delegação copiável, o esquema JSONL e a sequência de fan-out. Resumo:

| Agente | Fatia disjunta |
|---|---|
| `RECON` | subdomínios, CertSpotter/urlscan/Wayback, fingerprint, borda, portas |
| `JS` | bundles, source maps, `baseURL`, rotas, `http://`/`ws://`, env, chaves |
| `AUTH` | login, reset, OTP, JWT, sessão, MFA, OAuth, confusão de identidade |
| `BOLA` | IDOR/BOLA com duas contas próprias, listagem, export, compartilhamento |
| `MONEY` | preço, cupom, crédito, trial, checkout, webhook, assinatura, split |
| `SECRETS` | paths, `.git`/`.env`, buckets, storage, telemetria, CI |
| `AI` | painéis de IA, config, chave em claro, seat, RAG/vector DB |
| `NET` | os quatro discriminadores, varredura de hosts, cookies, HSTS, ws |
| `LOGIC` | race, estado, estoque, upload, injeções, CORS, cache, host header |
| `KILLER` | adversário: tenta invalidar todo candidato das outras trilhas |
| `CHAIN` | cruza elos entre trilhas, exige payload em cada um |

`subagent`/`subagent_fork` para 1–2 delegações; `workflow` para o fan-out completo com fases. Subagentes não compartilham estado entre si — só o relatório final. Ao delegar leitura do anexo, incluir o caminho salvo no prompt.

Sem ferramenta de delegação (caso do Pi), rode as trilhas em série com o estado em disco. Cada trilha grava no seu próprio arquivo; só o consolidador lê todos. O fan-out economiza tempo, não muda o resultado.

## O que sustenta um T3

| T3 por | Definição |
|---|---|
| Dinheiro | servidor aceita valor do cliente; cupom/crédito infinito; webhook sem assinatura ativa plano |
| Segredo | credencial viva utilizável (`service_role`, `sk_live`, chave de LLM com billing) |
| Conta | reset com token na resposta; owner de instância virgem; sessão sequestrável em claro |
| Cross-tenant | leitura de dado de outro cliente, com payload |
| Transporte | credencial de terceiro atravessando canal legível, de posição alcançável |
| Inferência | chave de provedor de LLM em claro, ou seat com uso provado |

Níveis de prova: `OBSERVADO` → `REPRODUZIDO` → `CROSS-ACCOUNT` / `CHAVE-VALIDADA` / `CLARO-PROVADO` / `DOWNGRADE-PROVADO`. Só os quatro últimos sustentam T3/T2; `OBSERVADO` isolado é T1.

## Limites que não são teto de munição

Read-only sobre dado de terceiro; escrita livre na sua própria conta. Nenhum `POST` que move dinheiro. `/actuator/heapdump` nunca é sondado (o Spring executa o dump antes de servir o primeiro byte). Segredo reproduzido truncado: `sk_live_51H...abc (107 chars)`, completo só em `receipts/`. Chave validada **uma vez**, por GET read-only, com timestamp — validação não é uso.

## Estado e saída

`references/relatorio.md` traz o contrato de saída e o layout de `state/` e `receipts/`. Regra dura: nada entra no contexto final que não esteja em `receipts/`. Frase de trabalho é "o arquivo diz X", com path — nunca "eu vi X".

Tabela de achados primeiro, arquitetura depois. Máximo 10 achados por severidade confirmada, sem teto para hipóteses testadas. Voz terse, zero hedging. Registrar no relatório: timestamp de captura do escopo, URL da plataforma, slug, conta e role usadas.

## Referências

- `references/fases.md` — playbook por fase: recon, bundle, transporte, acesso, dinheiro, segredos, IA
- `references/hipoteses.md` — banco de 132 hipóteses por eixo, com probe e sinal
- `references/orquestracao.md` — tripulação, contrato de subagente, JSONL, fan-out, matador, bypass, prova
- `references/persistencia.md` — protocolo de impasse (5 perguntas), pulo do eixo, escada de persistência, doutrina P3/P4, condições reais de parada
- `references/relatorio.md` — validação, severidade, cadeias, estado em disco, lista de morte, contrato de saída

<!-- ponte:selecao:begin -->
- `references/pauta.md` — a ponte para a ProofRail: o que a trilha precisa devolver para virar spec, tradução `T1/T2/T3` → `P3/P2/P1`, e como rodar `ctl.mjs pauta`
- `references/selecao.md` — qual alvo merece as duas semanas: `ctl.mjs select`, índice de concorrência medido, teto de severidade por ativo, VDP e falácias de seleção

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
Detalhe, tabela de leitura e falácias em `references/selecao.md`.
<!-- ponte:selecao:end -->

<!-- ponte:pauta:begin -->
- `references/pauta.md` — a ponte para a ProofRail: o que a trilha precisa devolver para virar spec, tradução `T1/T2/T3` → `P3/P2/P1`, e como rodar `ctl.mjs pauta`
<!-- ponte:pauta:end -->
