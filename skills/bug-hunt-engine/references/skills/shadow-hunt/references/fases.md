# Fases — playbook operacional

Comandos e discriminadores por fase. O que cada fase produz alimenta o banco de hipóteses (`hipoteses.md`) e a tripulação (`orquestracao.md`).

## Fase 0 — recon e descoberta

Dois trabalhos distintos: entender o alvo, e **descobrir superfície que ninguém mapeou**. O segundo é onde está o achado.

### O alvo, nos dois protocolos
```bash
curl -sS -o /dev/null -w 'http  %{http_code} -> %{redirect_url}\n' "http://TARGET/"
curl -sS -o /dev/null -w 'https %{http_code} -> %{redirect_url}\n' "https://TARGET/"
curl -sSI "https://TARGET/" | grep -i 'strict-transport-security'
curl -sS "https://hstspreload.org/api/v2/status?domain=TARGET_DOMAIN"
curl -sS -D- -o /dev/null "http://TARGET/" | grep -i '^set-cookie'
curl -sS "https://TARGET/robots.txt" "https://TARGET/sitemap.xml" \
        "https://TARGET/.well-known/security.txt" \
        "https://TARGET/asset-manifest.json" "https://TARGET/build-manifest.json"
```
Extraia: stack, provedores (Supabase, Firebase, Stripe, Clerk, Auth0, WorkOS, Vercel, Cloudflare, Datadome, ServiceNow, Snow), rotas de topo, versão de framework, **e se o host responde em claro**.

### Descoberta de subdomínio — fontes vivas

| Fonte | Comando | Estado |
|---|---|---|
| CertSpotter | `curl -sS "https://api.certspotter.com/v1/issuances?domain=TARGET&include_subdomains=true&expand=dns_names"` | vivo, sem key |
| urlscan | `curl -sS "https://urlscan.io/api/v1/search/?q=page.domain:TARGET&size=100"` | vivo, 30 dias, 30 req/min |
| subdomain.center | `curl -sS "https://api.subdomain.center/?domain=TARGET"` | vivo, agrega dezenas |
| RapidDNS | `curl -sS "https://rapiddns.io/subdomain/TARGET?full=1"` | vivo, Cloudflare |
| Wayback CDX | `curl -sS "http://web.archive.org/cdx/search/cdx?url=TARGET*&output=json&collapse=urlkey&limit=3000"` | vivo, ~1 req/s |
| listagem da plataforma | `curl -sS "https://bugcrowd.com/engagements.json?search=PROGRAMA"` | vivo; revela o slug quando a página 404 |
| ~~crt.sh~~ | — | morto: timeout de 45 s |
| ~~SecurityTrails free~~ / ~~Project Sonar open~~ / ~~grep.app~~ | — | mortos / 429 crônico |

Todo subdomínio descoberto entra na fila da varredura de transporte **como candidato**; só vira alvo se constar na lista literal do anexo.

### Pivô de path: `filename:` do urlscan
```bash
curl -sS -G "https://urlscan.io/api/v1/search/" \
  --data-urlencode 'q=page.domain:TARGET AND filename:"/api/config"' --data-urlencode 'size=100'
```
Campos livres no plano anônimo: `page.title`, `page.domain`, `page.url`, `page.country`, `page.server`, `page.ip`, `page.asn`, `filename`, `date`, `task.url`. Bloqueados (`403`): `content.technologies`, `text.content`, `links.urls`, `verdicts.*`, `frames.*`. Não insista. Expectativa: candidato histórico, não alvo vivo — janela de 30 dias; serve para semear.

### Pivô por tecnologia: hash de favicon
```python
import base64, mmh3
d = open("favicon.ico","rb").read()
print("shodan:", mmh3.hash(base64.encodebytes(d).decode()))  # \n a cada 76 chars
print("fofa  :", mmh3.hash(base64.b64encode(d).decode()))    # sem \n
```
Validar antes de escalar: `facets=product:10` tem que trazer o produto no topo. Censys usa sha256 do favicon.

### Borda — sondar antes de escolher palco
Para cada ativo in-scope, uma requisição de topo; registrar código + `Cf-Mitigated` + `Location`. `200` → superfície aberta testável por CLI · `401/403` JSON → API viva, exige credencial · `403 Cf-Mitigated: challenge` / `x-datadome: protected` → desafio gerenciado: só browser com `cf_clearance` / cookie `datadome` passa; **não é bloqueio, é custo** · `404` na raiz de `/*` → rota de SPA, a API mora em outro host · `307/308` para outro locale → geo-redirect, teste a variante literal. Registrar no relatório de abertura.



## Fase 1 — superfície a partir do bundle

Bundle JS é o mapa da API; source map é o mapa do bundle. O dev que esqueceu o segredo deixou o segredo no mesmo lugar em que deixou a rota.

```bash
curl -sS "https://TARGET/" | grep -oE '(src|href)="[^"]+\.(js|mjs|json)[^"]*"' \
  | sed 's/.*="//;s/"$//' | sort -u > assets.txt
xargs -P8 -I{} curl -sS "https://TARGET{}" -o "js/$(echo {} | md5sum | cut -c1-8).js" < assets.txt
rg -o --no-filename '"/[A-Za-z0-9_./-]{2,80}"' js/ | sort -u > paths.txt
```

| Extração | Comando | Vale porque |
|---|---|---|
| rotas de API | `rg -o '"/?(api\|v1\|v2\|v3\|rpc\|functions)/[A-Za-z0-9_./-]+"'` | superfície não anunciada |
| **base URLs `http://`** | `rg -o 'http://[a-z0-9.:/-]+'` | **credencial em claro** |
| **WebSocket sem TLS** | `rg -o 'ws://[a-z0-9.:/-]+'` | token em claro |
| hosts de backend | `rg -o 'https://[a-z0-9.-]+\.(supabase\.co\|firebaseio\.com\|firebaseapp\.com\|run\.app\|vercel\.app\|onrender\.com\|workers\.dev)'` | pula o front e ataca direto |
| nomes de env público | `rg -o '(NEXT_PUBLIC\|VITE\|REACT_APP\|PUBLIC)_[A-Z0-9_]+'` | diz qual integração existe |
| chaves | banco de regex desta seção | o prêmio |
| hosts internos | `rg -o '[a-z0-9-]+\.(internal\|local\|svc\.cluster\.local\|intranet)'` | ambiente esquecido |
| paths de painel | `rg -o '"/(admin\|internal\|console\|dashboard\|backoffice)[^"]*"'` | alvo de escalação |
| **token em URL** | `rg -o '[?&](token\|access_token\|api_key\|password\|senha)='` | vaza em log e Referer |
| `baseURL` de axios | `rg -o 'baseURL:"[^"]+"'` | revela o prefixo real da API |

**Source map — realidade de 2026:** o `.map` normalmente dá 404 (`hidden-source-map` com upload privado ao Sentry).
```bash
curl -sS -r -2048 "https://TARGET/assets/main.js" | rg -o 'sourceMappingURL=\S+'
curl -sS -o /dev/null -w '%{http_code} %{content_type}\n' "https://TARGET/assets/main.js.map"
# 200 com text/html é 404 disfarçado; o primeiro byte tem que ser '{'
```
Caminho A (existe): `curl -sS "$MAP" | jq --stream -r 'select(.[0][0]=="sourcesContent") | .[1] | strings' | rg -o -N '<banco de regex desta seção>' | sort -u`.
Caminho B (404, comum): `rg -o '__webpack_require__|__webpack_modules__|webpackChunk[A-Za-z0-9_]*' bundle.js`, `rg -o 'sourceURL=webpack://[^"\\]+'`, `npx webcrack@latest bundle.js -o out/`, `npx wakaru bundle.js --unpack -o out/`. `unwebpack-sourcemap` está arquivado desde 2022 — não use.

**Artefatos de build esquecidos:** `/.DS_Store /asset-manifest.json /build-manifest.json /_next/static/ /stats.json /webpack-stats.json /.vite/manifest.json /docs-json /openapi.json /v3/api-docs /api/swagger.json /console/api/setup /api/config /rest/settings`.



## Fase 2 — T-REDE (transporte e credencial em claro)

Objetivo único: **credencial ou token de sessão atravessa algum canal legível por alguém que não é o dono?**

### Os quatro discriminadores
| # | Discriminador | Como medir | Reprova se |
|---|---|---|---|
| 1 | **Sem redirect** | `curl -sS -o /dev/null -w '%{http_code} %{redirect_url}' http://H/` | `301/308` para `https://` **antes** de qualquer corpo |
| 2 | **Aceita credencial** | `POST http://H/login` com `email=&password=` sem `-L` | resposta não é 200/302/401 com eco de sessão, OU não há campo de senha |
| 3 | **Cookie inseguro** | `curl -sS -D- -o /dev/null http://H/` | nenhum `Set-Cookie` sem `Secure` |
| 4 | **Sem HSTS pré-carga** | header + `hstspreload.org/api/v2/status` | header presente **e** `status:"preloaded"` |

`http://` que redireciona **e** tem HSTS preload **e** não aceita POST antes do redirect = **não é achado**. Atenção ao caso intermediário: servidor devolve `200` em claro e **só o JS** reescreve para `https` — isso é mitigação client-side, não redirect de servidor; registre os dois fatos separadamente e prove o POST em claro antes de classificar.

### Varredura batch — 1 request por host
```bash
while read h; do
  code=$(curl -sS -m 8 -o /dev/null -w '%{http_code}' "http://$h/")
  red=$(curl -sS -m 8 -o /dev/null -w '%{redirect_url}' "http://$h/")
  hsts=$(curl -sS -m 8 -D- -o /dev/null "https://$h/" | grep -ic 'strict-transport-security')
  printf '%s\t%s\t%s\t%s\n' "$h" "$code" "$red" "$hsts"
done < hosts.txt | tee state/t-rede.tsv
```
Fila: alvo + todo subdomínio candidato aprovado + `www`, `api`, `app`, `m`, `admin`, `painel`, `static`, `assets`, `cdn`, `dev`, `homolog`, `staging`.

### Portas alternativas
```bash
for h in $(cat hosts.txt); do for p in 80 8080 3000 5000 8000 8888 9000; do
  curl -sS -m 5 -o /dev/null -w "$h:$p %{http_code}\n" "http://$h:$p/" 2>/dev/null
done; done
```

### Credencial em URL
`rg -o '[?&](token|access_token|api_key|apikey|password|senha|auth)=' js/ urls.txt`. Achado quando: (a) valor aceito sem cookie/sessão, (b) endpoint aparece em `Referer` de request a terceiro, ou (c) log de acesso acessível. Sem um desses, T1.

### Evidência no fio
Com posição de rede: `sudo tcpdump -i any -s0 -w cap.pcap 'tcp port 80 or 8080 or 8000'` e `tshark -r cap.pcap -Y 'http.request.method=="POST"' -T fields -e frame.time -e ip.src -e ip.dst -e http.host -e http.request.uri -e http.file_data`. Sem posição de rede, equivalente app-layer:
```bash
curl --trace-ascii receipts/<id>/trace.txt -sS -X POST "http://H/login" \
  -d 'email=SEU@EMAIL&password=VALOR_DE_TESTE' -D receipts/<id>/resp.http
```
Você nunca captura tráfego de outra pessoa; captura o seu e prova que o canal é legível por qualquer um na mesma posição.

### Consequências — segundo e terceiro elo
`http://` sozinho é T2. Para subir: **cookie de sessão sem `Secure`** + host alcançável em `http://` → sequestro (prove com duas contas suas: copie cookie de A, use em B e depois sem conta; se vale após logout, T2 separado de revogação) · **`form action="http://"` dentro de página `https://`** → mixed content ativo, endpoint aceita · **`ws://` com token na query** → `curl -i -N -H "Connection: Upgrade" -H "Upgrade: websocket"` · **reset de senha com link `http://`** contendo token → T3, o token é a conta.

### Escada do T-REDE
1. `http://` no host principal · 2. `http://` em subdomínio · 3. porta alternativa em claro com painel · 4. IP direto (bypass de vhost/TLS) · 5. `ws://`/SSE sem TLS com token · 6. `form action` http em página https · 7. base URL de app mobile em `http://` · 8. redirect relativo que permanece em http.



## Fase 3 — T-ACESSO

**A1 Reset:** token no corpo da resposta (T3 imediato) · link em `http://` · token curto · token no `redirect_to` · reuso · expiração · uso duplo · token de A aceito para B.
**A2 OTP:** 20 tentativas em paralelo; meça rate limit pela contagem de `429`, não pelo relógio; `000000`, código já usado, código de outro e-mail seu.
**A3 JWT:** `alg:none` · HS256 com segredo fraco (`hashcat -m 16500`) · `kid` path traversal · `jku` para host seu · key confusion RS→HS · token expirado aceito · assinatura transplantada entre dois tokens seus · `aud`/`iss` não validados. Discriminador Supabase: `anon` começa `eyJyb2xlIjoiYW5vbiI`, `service_role` começa `eyJyb2xlIjoic2VydmljZV9yb2xlIi`; o header `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9` sozinho casa com **todo** JWT Supabase — usar isso como regra de "achou" é falso positivo universal.
**A4 Sessão:** `Secure`, `HttpOnly`, `SameSite` · token em `localStorage` · revogação: copie token, logout, reuse; se ainda vale, T2. **Revogação não é instantânea nem monotônica:** se depois de revogar e ver `403` a resposta a uma interação normal do outro lado (login do dono, comentário, edição, convite) volta a aceitar o token, é falha de reavaliação e vale T2 — o `403` sozinho não fecha o caso.
**A5 IDOR/BOLA:** duas contas suas. Crie recurso em A; com token de B acesse o ID de A; depois sem token.

| Recurso | A→A | B→A | anon→A |
|---|---|---|---|
| `/api/recurso/<id>` | 200 | ? | ? |

`B→A = 200` com dado de A = T2. UUID protege adivinhação, não autorização: teste também listagem sem filtro de owner, export, busca, webhook de notificação e endpoints de "compartilhar".
**A6 Mass assignment:** no signup e no update injete `role`, `is_admin`, `plan`, `credits`, `balance`, `email_verified`, `trial_ends_at`, `quota`, `unlimited_quota`, `owner_id`, `account_id`. **Leia de volta.** `success:true` sem mudança no objeto é falso positivo.
**A7 Escalação:** `/api/admin/*`, `/api/internal/*` com token comum, cruzando com o bundle. `POST /api/user/self` com `quota`/`role` — confirme lendo o objeto.
**A8 MFA:** enroll sem reautenticar · desativar sem OTP · reset por e-mail · códigos de backup previsíveis · TOTP aceito fora da janela.
**A9 Header confiável:** `X-Forwarded-Email`, `X-Forwarded-User`, `X-Auth-Request-Email`, `X-Remote-User`, `X-Real-IP`, `...-Role: admin`. **Meça o que quebra:** `ENABLE_PASSWORD_AUTH=false` bloqueia antes de olhar o header · header ausente dá 400 · proxy sobrescreve.
**A10 Confusão de identidade:** convite aceito por e-mail diferente do convidado · troca de e-mail sem re-verificação · sessão que sobrevive a mudança de senha · login social que casa conta por e-mail não verificado · `sub` do OAuth reaproveitado entre tenants · `+alias` e dotted-gmail para farm de trial.
**A11 OAuth:** `redirect_uri` com sufixo/path permissivo · open redirect encadeado · `code` reutilizável · ausência/downgrade de PKCE · `state` ausente ou previsível · `scope` elevado pelo cliente · `client_id` de outro ambiente aceito.

**A12 Estado e controle opcional — a classe que o single-shot não pega.** Toda autorização e toda validação dependem de *quando* e *com que campos* são avaliadas. Duas famílias:

*Transição.* Revogar, rebaixar papel, cancelar assinatura, expulsar do time, fechar convite. Então: (1) capture o controle **antes** da transição (2xx), (2) faça a transição, (3) capture o controle **depois** (deve ser 401/403), (4) dispare uma interação normal do lado ativo, (5) repita. O achado é o 5 sem nova concessão. O erro clássico é parar no 3 e declarar revogação perfeita.

*Presença.* Guarda que só roda quando o cliente manda o campo. Mesma URL, três braços, uma variável por vez:

| braço | envio | leitura |
|---|---|---|
| `controle` | versão/etag correta, todos os campos | deve passar |
| `omissão` | **sem** o campo de versão | se passa, o guarda é opcional |
| `defasado` | versão anterior | se passa, o guarda compara contra valor velho |

Terceiro braço só existe se o anterior passou — e a força do achado é o conteúdo aprovado **diferir** do revisado, não o status.

Essas classes se provam com **duas ou mais fases de ataque na mesma spec** (`setup` para a transição, `attack` antes e depois). A esteira aceita `setup` e múltiplos `attack`; o juiz julga pela resposta gravada, e o gate procura o ataque que teve 2xx anônimo com corpo — não o primeiro da lista.



## Fase 4 — T-DINHEIRO

**F1 Origem do preço:** crie checkout, intercepte o corpo, reenvie com `amount`, `price`, `unit_amount`, `currency`, `plan_id`, `quantity` adulterados (`1`, `0`, `-1`, `0.01`, `999999`). Servidor que aceita valor do cliente sem recalcular é T3. **Confirme no objeto criado, não no status.**
**F2 Cupom e crédito:** mesmo cupom duas vezes · dois cupons · cupom expirado/inexistente (a mensagem difere?) · **race**:
```bash
for i in 1 2; do curl -sS -X POST "https://TARGET/api/coupon/redeem" \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"code":"X"}' -o "r$i.json" -w "%{http_code}\n" & done; wait
```
Ambos passando = T3.
**F3 Trial:** re-signup com e-mail diferente no mesmo domínio; `+alias` reinicia trial/crédito inicial?
**F4 Checkout session:** expõe e-mail, endereço, valor, `client_secret`? `session_id` de outra pessoa abre? Com e sem token.
**F5 Webhook:** `POST /api/webhook` / `/api/stripe/webhook` **sem assinatura** → 200 ou 400? Com assinatura inválida → processa? Duplicado → idempotente? Aceitar sem validar = T3.
**F6 Assinatura:** plano ativa antes do pagamento confirmar? Cancele e veja se o acesso persiste.
**F7 Admin financeiro:** endpoints que mudam crédito, preço, reembolso, saldo — todos com token comum.
**F8 Lógica de marketplace:** preço do vendedor vs comprador, taxa de proteção ao comprador, frete calculado no cliente, split/payout, saque para conta própria, conversão de moeda com arredondamento, cashback/gift card, reembolso duplo, estorno sem devolução, marcação de "vendido" sem pagamento, disputa aberta por terceiro.



## Fase 5 — T-SEGREDOS

### Banco de regex — formatos verificados

### Privados — reportar
```
anthropic      sk-ant-(?:api03|admin01)-[A-Za-z0-9_\-]{93}AA
openai         sk-(?:proj|svcacct|admin)-[A-Za-z0-9_\-]{20,}T3BlbkFJ[A-Za-z0-9_\-]{20,}
gemini_novo    AQ\.Ab8RN6[A-Za-z0-9_\-]{44}
openrouter     sk-or-v1-[0-9a-f]{64}
groq           gsk_[A-Z0-9]{52}
xai            xai-[A-Za-z0-9_\-]{70,120}
huggingface    hf_[A-Za-z]{34}   ·   org: api_org_[A-Za-z]{34}
aws            (?:AKIA|ASIA)[0-9A-Z]{16}
github         gh[pousr]_[A-Za-z0-9]{30,}
gitlab         glpat-[A-Za-z0-9_\-]{20,}
stripe         (?:sk|rk)_(?:test|live|prod)_[A-Za-z0-9]{10,99}
stripe org     sk_org_[A-Za-z0-9]{10,200}
sendgrid       SG\.[A-Za-z0-9_\-]{20,}\.[A-Za-z0-9_\-]{20,}
slack          xox[baprs]-[A-Za-z0-9\-]{10,}
supabase       sb_secret_[A-Za-z0-9_\-]{31}   ·   sbp_[a-z0-9_\-]{40}
asaas          \$aact_(?:prod|hmlg)_[A-Za-z0-9_\-]{20,100}
pagarme        sk_[A-Za-z0-9]{16}      # sem infixo _live/_test
```
Cuidado com falsos positivos de `AKIA`: descritores protobuf em bundle geram `AKIAQESDgo...` — confirme 20 chars e uso real.

### Públicos por design — NÃO reportar sozinho
`pk_live_` · `pk_test_` · Mercado Pago `APP_USR-<uuid>` · Firebase `AIza` web key · Supabase `anon` · `sb_publishable_*` · Google Maps browser key · Algolia search key · Sentry DSN · reCAPTCHA `6L...` · PostHog `phc_` · Segment write key · Auth0 `client_id` · Turnstile site key · Mapbox `pk.eyJ...` · chave client-side de anti-bot.
**A régua:** se o fornecedor coloca a chave no navegador por instrução, o vazamento dela não é o achado — o achado é **o que ela destrava** (Firebase sem rules, Supabase sem RLS, Google key com Gemini ligado). Programas frequentemente excluem "API key disclosure without proven business impact": encadeie ou cale.

### A colisão que queima relatório no Brasil
```
pública   ^APP_USR-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$
privada   ^APP_USR-\d{16}-\d{6}-[0-9a-f]{32}-\d{9}$
```

### Batch de paths — com guarda de conteúdo
```bash
probe() {
  code=$(curl -sS -o /tmp/b -D /tmp/h -w '%{http_code}' "https://TARGET$1")
  ct=$(grep -i '^content-type:' /tmp/h | cut -d' ' -f2- | tr -d '\r')
  sz=$(wc -c < /tmp/b)
  if [ "$code" = "200" ] && echo "$ct" | grep -qi 'text/html' && [ "$sz" -lt 3000 ]; then
    echo "SKIP $1 ($code $ct $sz) catch-all"
  elif [ "$code" = "200" ] && [ "$sz" -gt 0 ]; then
    echo "HIT  $1 ($code $ct $sz)"
  fi
}
for p in /.env /.env.local /.env.production /.git/HEAD /.git/config \
         /api/swagger.json /openapi.json /v3/api-docs /docs-json \
         /actuator/env /debug/vars /server-status /api/config /config \
         /backup.zip /backup.sql /dump.sql /config.json /.DS_Store \
         /api/v1/version /api/setup-complete /console/api/setup; do probe "$p"; done
```
`.git/HEAD` 200 → `/.git/config` → `git-dumper`. NestJS serve Swagger em `/docs-json`, não `/openapi.json`. **`/actuator/heapdump` nunca é sondado** (R10).

### Supabase
```bash
curl -sS "https://PROJ.supabase.co/rest/v1/" -H "apikey: ANON"
curl -sS "https://PROJ.supabase.co/auth/v1/settings" -H "apikey: ANON"
curl -sS "https://PROJ.supabase.co/rest/v1/<tabela>?select=*&limit=3" -H "apikey: ANON"
curl -sS "https://PROJ.supabase.co/storage/v1/bucket" -H "apikey: ANON"
```
`select=*` com anon devolvendo linhas = RLS ausente. Repita com o token do seu usuário: se anon vê mais que o usuário, é pior. `PGRST205` traz `hint` com nomes de tabela. `service_role` no bundle = T3.

### Firebase
```bash
curl -sS "https://PROJ.firebaseio.com/.json?shallow=true"
curl -sS "https://PROJ.firebaseio.com/database.rules.json"
```
`*.firebaseio.com/<path>/.json` 200 sem auth = banco aberto. **Esse** é o achado, não a `AIza`.

### GitHub e CI
Repos públicos, gists, Actions logs, commits deletados via Wayback. `trufflehog git <url> --results=verified,unknown` ou `betterleaks`. Não use gitleaks (congelado) nem noseyparker (arquivado).

### Segredo em telemetria
Log de erro público · `/api/logs` · stack trace com DSN · Sentry self-hosted sem auth · Grafana/Kibana/Jaeger expostos · `/metrics` com label contendo token. Chave em log é tão viva quanto chave em bundle e quase nunca está na lista de paths que alguém testa.

### Buckets e storage
Listar estrutura de pastas **sem baixar conteúdo** quando o programa proibir download. Bucket público por design (cache de imagem) não é achado; bucket com PII/confidencial é, e a evidência é o nome + estrutura de pastas, não o arquivo.



## Fase 6 — T-IA

### Fingerprint: uma requisição por host
| Ordem | Request | Plataforma | Assinatura |
|---|---|---|---|
| 1 | `GET /api/config` | Open WebUI / LibreChat | `{"status":true,...,"features":{...}}` / `{"appTitle":...}` |
| 2 | `GET /api/setup-complete` | AnythingLLM | `{"results":{...}}` |
| 3 | `GET /console/api/setup` | Dify | `{"step":"not_started"}` |
| 4 | `GET /rest/settings` | n8n | `{"versionCli":...}` |
| 5 | `GET /api/v1/version` | Flowise / Langflow | `{"version":"..."}` |
| 6 | `GET /health/liveliness` | LiteLLM | `I'm alive` |
| 7 | `GET /api/version` | Ollama | `{"version":"..."}` |
| 8 | `GET /v1/models` | vLLM / LocalAI | `{"object":"list","data":[...]}` |

Versão detectada não é vulnerabilidade. Vira hipótese de CVE só depois de conferida em NVD/GHSA nesta execução.

### Configuração antes de CVE
| Sinal | Significa | Ação |
|---|---|---|
| Dify `{"step":"not_started"}` | instalação virgem | `POST /console/api/setup` → **owner** |
| Open WebUI `enable_signup:true` | registro aberto | `POST /api/v1/auths/signup` → primeiro usuário é **admin** |
| Open WebUI `auth_trusted_header:true` | confia em header | signin com header de e-mail **e** de papel |
| AnythingLLM `/api/setup-complete` 200 | sem auth | `POST /api/system/update-password {usePassword:false}` |
| n8n `showSetupOnFirstLoad:true` | sem owner | `POST /rest/owner/setup {skipAuth:true}` |
| LiteLLM sem `LITELLM_MASTER_KEY` | proxy anônimo | toda rota vira `INTERNAL_USER` |

**O que quebra, e você mede antes de concluir:** Open WebUI com `enable_password_auth:false` devolve 403 antes de olhar o header; header de papel ausente não promove.

### Onde a chave está em claro
| Plataforma | Como | Auth | Nível |
|---|---|---|---|
| Flowise | `GET /api/v1/public-chatflows/<uuid>` → `flowData` cru com `apiKey` | nenhuma | A1 |
| Dify | `/console/api/workspaces/current/model-providers` → `credentials.api_key` | login | A1 |
| AnythingLLM | `/api/setup-complete` → `QdrantApiKey` | nenhuma | A1 |
| Open WebUI | admin → `GET /openai/config` → `OPENAI_API_KEYS` sem máscara | takeover | A2 |
| Langflow | `POST /api/v1/build_public_tmp/<id>/flow` → RCE → env | nenhuma | C→A1 |

### Prova de seat
```bash
curl -sS -X POST "https://TARGET/api/chat/completions" \
  -H "Authorization: Bearer $SEU_TOKEN" -H 'Content-Type: application/json' \
  -d '{"model":"<modelo listado>","messages":[{"role":"user","content":"ok"}],"max_tokens":1}'
```
`200` com conteúdo = seat provado, custo estimado registrado. Sem `max_tokens:1`, não rode.

### Superfície própria de IA
Prompt injection em agente com tool calling · RAG com documento de outro tenant no índice · vector DB (Qdrant/Weaviate/Pinecone) sem auth · endpoint de embedding aceitando URL → SSRF · histórico de conversa por ID sequencial · upload de arquivo que vira system prompt · modelo listado mas não autorizado · billing por token atribuído a outro `workspace_id`.



