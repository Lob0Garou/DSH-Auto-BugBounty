# Relatório — validação, severidade, cadeias, estado, saída

O relatório não é diário. É evidência com horário. Nada entra no contexto final que não esteja em `receipts/`. Frase de trabalho é "o arquivo diz X", com path — nunca "eu vi X".

## Validação de credencial — a chamada que prova

Uma vez, GET, read-only, com timestamp. Validação é perecível.

| Provedor | Chamada | Vivo |
|---|---|---|
| OpenAI | `GET https://api.openai.com/v1/models` | 200, `object=="list"` |
| Anthropic | `GET https://api.anthropic.com/v1/models` + `x-api-key` + `anthropic-version: 2023-06-01` | 200 |
| Google | `GET https://generativelanguage.googleapis.com/v1beta/models?key=K` | ver abaixo |
| OpenRouter | `GET https://openrouter.ai/api/v1/key` | 200 |
| Groq | `GET https://api.groq.com/openai/v1/models` | 200 |
| xAI | `GET https://api.x.ai/v1/api-key` | 200 |
| DeepSeek | `GET https://api.deepseek.com/models` | 200 |
| Mistral | `GET https://api.mistral.ai/v1/models` | 200 |
| HuggingFace | `GET https://huggingface.co/api/whoami-v2` | 200 |
| Stripe | `GET https://api.stripe.com/v1/account` | 200 |
| Mercado Pago | `GET https://api.mercadopago.com/users/me` | 200 |
| Asaas | `GET https://api.asaas.com/v3/myAccount/commercialInfo/` | 200 |
| Supabase | `GET https://<ref>.supabase.co/rest/v1/?select=*` + `apikey` | 200 |
| AWS | `aws sts get-caller-identity` | Account/Arn |

Google: `400 API_KEY_INVALID` → morta · `403 API_KEY_HTTP_REFERRER_BLOCKED` → viva porém travada ao referrer, T0 salvo se você controla um referrer permitido · `200 "models"` → viva e irrestrita: crítico.

**NUNCA chamar:** `POST /v1/chat/completions`, `/v1/messages`, `:generateContent`, `/v1/embeddings`, `/v1/images/*` · `POST /v1/payments`, `/v3/payments`, `/v3/transfers`, `/v1/charges`, `/v1/payment_intents`, `/core/v5/orders`, `POST /v2/pix`, `PUT /v2/cob` · `POST /rest/v1/rpc/*` · qualquer `DELETE` · qualquer rotação de chave. Exceção única: prova de seat, `max_tokens:1`, custo registrado.

## Severidade — impacto demonstrado × posição

| Classe | Critério |
|---|---|
| **T3 — Crítica** | **Dinheiro:** valor aceito do cliente · cupom infinito · webhook sem assinatura ativa plano. **Segredo:** `service_role` · `sk_live` · chave de LLM com billing · `.env` ativo · `flowData` cru · `sb_secret_`. **Conta:** reset com token na resposta · owner de instância virgem · **link de reset em `http://`**. **Transporte:** login em claro alcançável de `INTERNET`/`WIFI-NÃO-CONFIÁVEL`, com `CLARO-PROVADO`. **Inferência:** chave de provedor em claro e validada. |
| **T2 — Alta** | IDOR cross-account provado · escalada provada · mass assignment em `plan`/`credits`/`role` · token não revogado no logout · **acesso que volta depois da transição** (token aceito de novo após evento do lado ativo) · **write de guarda de versão omitida ou defasada com conteúdo aprovado divergindo** · seat de IA com uso provado · login em claro provado apenas de `LAN` · cookie sem `Secure` em host alcançável por `http://` · `ws://` com token. |
| **T1 — Média** | Exposição sem auth sem PII · enumeração de usuário · rate limit ausente em OTP · `setup` virgem não explorado · token em URL sem `Referer`/log demonstrado · `http://` sem redirect mas sem campo de senha. |
| **T0 — Informativa** | Configuração sem cadeia · `http://` que redireciona com HSTS · fingerprint de versão. |

**Multiplicador de posição:** `INTERNET` e `WIFI-NÃO-CONFIÁVEL` mantêm a classe. `LAN` rebaixa um nível. `LAN` + HSTS preload + redirect → T0. `SERVIDOR(SSRF)` só conta se cruzar fronteira de origem. **Potencial ≠ confirmado**: o relatório ordena por confirmado; potencial só existe em `NÃO VERIFICADO`.

VRT é o que a plataforma usa para o rating inicial. A classe acima é a leitura de impacto; quando divergirem, diga as duas e por que.

## Before reporting anything

Before reporting anything, ask and answer these. If the answer to all of them is no, do not report it — but never delete it; keep it in your notes as evidence for later.

1. Can a real person be harmed? Stealing their account, their session, their private data, doing things as them, or deleting what is theirs. Only counts if you actually did it and captured the proof — "an attacker could" is not proof.

2. Can the platform itself be harmed or misused? Reading data that was never meant to be public, reaching systems or files that should be internal, executing actions that should require permission, or making it crash or stop serving.

3. If it is a leaked credential: was this credential meant to be shipped to every visitor, or is it a private one that opens doors the public is not allowed through? A credential is only reportable when it unlocks data or actions that a normal visitor cannot touch — and you must show what it unlocked, not just that it exists.

4. If the only thing you can say is "this helps me learn about the target, or helps another attack later" — that is a note, not a report. It stays in your notes forever; you do not lose it, you just do not submit it alone.

5. If a weakness only matters when combined with something else, report it only after you complete that combination. Until then it is half a finding — keep the half, finish the chain, then report the whole.

6. When in doubt, do not drop it — downgrade it. If the impact is real but small, report it at the honest small level. The rule removes noise, not honest small findings.

7. Rejection here never means the surface is finished. A thing that fails the gate today is often the opening move of the thing that passes tomorrow. Keep hunting the same surface from the new angle.

## Lista de morte — não reporte

CSP ausente · `X-Powered-By` · `Server:` · certificado expirado isolado · TLS 1.0/1.1 isolado · "usa React/Next" · `robots.txt` existe · cookie sem `SameSite` (salvo se explorável) · `anon` key presente · `is_admin` no JSON · `200` em `/admin` sem corpo · versão de framework desatualizada sem CVE conferida · sourcemap existente sem conteúdo sensível · `/actuator/health {"status":"UP"}` · `AIza` de Firebase sozinho · `APP_USR-<uuid>` · `pk_live_` · Mapbox `pk.` · chave client-side de anti-bot · **`http://` que redireciona para `https://` com HSTS preload e sem POST aceito antes do redirect** · `hstspreload.org status:"unknown"` sem outro elo · API key disclosure sem impacto provado · rate limit ausente isolado · enumeração de usuário isolada · bucket público por design (cache).

Se for reportar algo desta lista, **encadeie**: "sourcemap → `service_role` → RLS ausente → leitura de `users`". Sem o último elo com payload, não é achado.

## Cadeias

Só encadeie com evidência em **cada** elo. Um elo sem payload é hipótese, e a cadeia inteira cai para hipótese.

### Cadeia canônica de transporte

```
login servido em http://H/login        (200 text/html com <input type="password">, sem redirect)
  → POST aceito em http:// no mesmo path (302/200 + token, Set-Cookie sem Secure)
  → qualquer host na mesma posição lê o corpo (curl --trace-ascii do SEU login, ou tshark -e http.file_data)
  → cookie/token reutilizável            (requisição autenticada com o material capturado)
  = T3 se posição = INTERNET/WIFI-NÃO-CONFIÁVEL · T2 se LAN
```

Sem o terceiro elo, é T1 + hipótese.

### Cadeia de API

```
anon key no bundle                    (trecho do JS)
  → tabela sem RLS                    (select=* com anon, 200, N linhas)
  → leitura de registro alheio        (payload com identificador de outro)
  = T3
```

### Biblioteca — procurar ativamente

| # | Cadeia | Elo 1 | Elo 2 | Elo 3 | Classe |
|---|---|---|---|---|---|
| 1 | credential_endpoint | info disclosure (config, `.env`, debug) | credencial autentica em outro serviço | RCE ou dado | T3 |
| 2 | info → SSRF | erro expõe hostname interno | SSRF alcança o host | metadata/API interna | T3 |
| 3 | redirect → OAuth theft | open redirect | misconfig OAuth aceita redirect | token roubado → ATO | T3 |
| 4 | IDOR → exfil | IDOR em um endpoint | enumeração em outro | extração em massa | T3 |
| 5 | XSS → CSRF | stored XSS | ausência de CSRF | ação privilegiada como admin | T2 |
| 6 | SSTI → RCE | template injection | contexto de template | execução server-side | T3 |
| 7 | race → lógica | race em endpoint transacional | estado inconsistente | impacto financeiro/escalada | T3 |
| 8 | cred_reuse → lateral | credencial de um host | funciona em outro | movimento lateral | T3 |
| 9 | webhook → plano | webhook sem assinatura | evento de upgrade | plano ativo sem pagamento | T3 |
| 10 | header → owner | proxy confia em header de e-mail | rota de setup virgem | owner de instância | T3 |

Ao registrar: relação entre as vulns, severidade **da cadeia** (não dos elos), e "chain" no título. Cadeia não registrada é cadeia que o cliente não paga.

## Mecânica de agente

### Estado em disco (obrigatório)

```
state/
  scope.json            cópia do escopo do anexo + timestamp de captura
  edge.tsv              ativo → status de borda
  hypotheses.jsonl      id, trilha, alvo, probe, sinal, portas, veredito
  findings.jsonl        SÓ o que passou nas cinco portas (dono: o consolidador)
  dead-ends.jsonl       o que morreu e por quê — não repita
  recon.jsonl js.jsonl auth.jsonl bola.jsonl money.jsonl
  secrets.jsonl ai.jsonl net.jsonl logic.jsonl kill.jsonl chains.jsonl
receipts/<id>/          req.http  resp.http  trace.txt  meta.json
```

**Regra:** nada entra no contexto final que não esteja em `receipts/`. Cite path + linha + sha256 curto, não cole corpo inteiro. Agente que perde estado repete request.

<!-- ponte:pauta:begin -->
**A ponte.** A trilha termina em JSONL; a ProofRail começa em `replay-<slug>.json`. Traduzir
"na mão" no fim do dia é onde o sinal morre. `ctl.mjs pauta` faz a tradução —
lê `state/`, ranqueia e escreve a spec. Detalhe em `references/pauta.md`.

Dois arquivos são contrato com a esteira — nome de campo errado e a hipótese vira
"recusada" sem ninguém saber por quê:

```
hypotheses.jsonl  {"id","class","trilha","alvo","probe","sinal","portas","veredito","sev","receipt","posicao"}
findings.jsonl    {"id","sev","eixo","titulo","alvo","prova","nivel","posicao","receipt","confidence"}
```

`class` e `sev` são os dois que faltam com mais frequência — e são exatamente os dois
que a pauta usa para escolher oráculo e faixa. `findings.jsonl` usa `alvo`+`prova`;
`hypotheses.jsonl` usa `alvo`+`probe`+`sinal`. Os dois formatos entram; nenhum precisa
ser convertido no outro.
<!-- ponte:pauta:end -->

### Loop canônico

1. **hipótese** — uma frase, falsificável · 2. **probe** — 1 request, ou batch se mesma classe · 3. **leitura** — status, content-type, tamanho, estrutura parseada · 4. **portas 1..5** · 5. **veredito** — `MORTA` (registra por quê) · `SOBE` (próximo probe) · `ACHADO`. Máximo 3 voltas por hipótese; na 4ª, mata e passa.

### Batch

Mesma classe de probe em N hosts = um subagente com `xargs -P8`, não N voltas. Nunca N requisições sequenciais no mesmo contexto quando o padrão é idêntico.

### Anti-loop e anti-deriva

3 probes com o mesmo sinal → troca de abordagem · 80% dos candidatos morrendo no controle negativo → canal errado, troque de fonte · trilha sem sinal depois de esgotar o banco → corte e realoque especialista · nenhum T3 com T1 alto → o problema é descoberta, não detecção.

### Confidence tagging — em cada linha

`CONFIRMADO` (receipt + reprodução) · `PROVÁVEL` (receipt único, sem segundo teste) · `HIPÓTESE` (sem receipt). Misturar os três no mesmo relatório é o que faz o cliente parar de ler.

Quando o gate da esteira já rodou, `CONFIRMADO` corresponde a **reproduzido**; `PROVÁVEL` a **evidência incompleta** — não submete, é o trabalho pendente. Classe de estado não vira `CONFIRMADO` com o controle colhido no momento errado.

### Host exhaustion — ACCESS → EXHAUST → PIVOT

Ao ganhar acesso, esgote o host **antes** de pivotar: credencial local, config com segredo, chave de serviço, caminho para o próximo host. Pivotar cedo é sair da sala antes de abrir a gaveta.

## Contrato de saída

Tabela primeiro, arquitetura depois. Sem introdução, sem moralismo. Voz terse: frase curta, zero hedging, zero "poderia ser". Se é hipótese, está na seção de hipóteses; se é achado, tem receipt. Máximo **10 achados**, ordenados por severidade confirmada. Sem teto para hipóteses testadas.

```
## ACHADOS
| # | Sev | Eixo | Achado | Prova (1 linha) | Nível | Posição | Confidence |

## REPRODUÇÃO
Por achado: request cru + response truncado + status + horário + conta/role usada.
Classe de estado (124–127) sai em ordem: braço de controle **antes** da transição · a transição · braço **depois** do gatilho. O que se reporta é a diferença entre os dois braços, com horário nos dois.

## CADEIAS

## NÃO VERIFICADO
Hipótese + o probe exato que falta.

## DEAD ENDS
Vetor testado + por que morreu + o que isso ensina.

## LIMITAÇÕES
Eixos cobertos, hipóteses do banco não atacadas, ativos que não resolveram,
fontes que falharam, custo de challenge (cf/datadome), o que ficou fora.

## PRÓXIMO PASSO
Um só: o de maior impacto por menor custo.
```

Registrar no relatório: timestamp de captura do escopo, URL da plataforma, slug, conta/role usada, e que o anexo foi a fonte do alvo.
