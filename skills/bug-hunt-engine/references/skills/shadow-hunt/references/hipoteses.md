# Banco de hipóteses — 132 vetores

Um sênior não para no primeiro `403` nem no primeiro `200`. Esta tabela é o **mínimo coberto por engajamento**. Cada linha nasce com o probe que a mata e o sinal que a mantém viva. Especialistas (ver `orquestracao.md`) recebem uma fatia; ninguém devolve "testei a classe óbvia". Marque cada linha: `MORTA` / `SOBE` / `ACHADO` / `NÃO-VERIFICADO`.

| # | Eixo | Hipótese | Probe que mata | Sinal de vida |
|---|---|---|---|---|
| 1 | Acesso | ID sequencial em `/api/recurso/<id>` | token de B no ID de A | 200 com dado de A |
| 2 | Acesso | UUID vaza em payload público (feed, busca, review) | pegue UUID público e abra com B | dado completo de A |
| 3 | Acesso | `?userId=`/`?owner_id=` sobrescreve o dono | adicione parâmetro ao GET próprio | resposta muda de dono |
| 4 | Acesso | listagem sem filtro de owner | `GET /api/recurso?limit=...` com token de B | registros de terceiros |
| 5 | Acesso | endpoint de export/CSV/backup ignora owner | `GET /api/export` com B | arquivo com dados alheios |
| 6 | Acesso | busca/graphql `node(id:)` resolve qualquer objeto | GraphQL com ID de A | objeto de A |
| 7 | Acesso | webhook de notificação entrega payload de outro pedido | assine webhook seu, dispare evento de A | payload de A |
| 8 | Acesso | "compartilhar" gera link sem expiração/escopo | crie link, abra sem login | dado de A |
| 9 | Acesso | `alg:none` aceito | re-assine token sem assinatura | 200 autenticado |
| 10 | Acesso | key confusion RS256→HS256 | assine com a chave pública como segredo | 200 |
| 11 | Acesso | `kid` path traversal / `jku` externo | aponte `kid` para arquivo controlável | servidor busca seu host |
| 12 | Acesso | `exp` não validado | token expirado | 200 |
| 13 | Acesso | `aud`/`iss` não validados | token de outro ambiente | 200 |
| 14 | Acesso | assinatura transplantada entre dois tokens seus | troque payload mantendo assinatura | 200 |
| 15 | Acesso | refresh token reutilizável após logout | `/refresh` com token revogado | novo access_token |
| 16 | Acesso | reset com token na resposta da API | `POST /forgot` para seu e-mail | `token` no JSON |
| 17 | Acesso | token de reset curto / previsível | dois resets, compare entropia | delta pequeno |
| 18 | Acesso | token de A aceito para B | use link de A logado como B | senha de B alterada |
| 19 | Acesso | reset por link `http://` | inspecione e-mail | `http://` com token |
| 20 | Acesso | OTP sem rate limit real | 20 tentativas paralelas | < 2 × 429 |
| 21 | Acesso | OTP de outro e-mail seu aceito | código de A na sessão de B | 200 |
| 22 | Acesso | OTP reutilizável | reenvie o mesmo código | 200 |
| 23 | Acesso | MFA desativada sem OTP | `POST /mfa/disable` sem código | 200 |
| 24 | Acesso | enroll de MFA sem reautenticar | novo fator em sessão antiga | 200 |
| 25 | Acesso | códigos de backup previsíveis | peça dois conjuntos | padrão numérico |
| 26 | Acesso | sessão sobrevive a troca de senha | troque senha, reuse cookie | 200 |
| 27 | Acesso | sessão não revogada no logout | copie token, logout, reuse | 200 |
| 28 | Acesso | `remember_me` gera token longo e não rotacionado | decode e compare | mesmo `sid` |
| 29 | Acesso | convite aceito por e-mail diferente | aceite com B o convite de A | conta ligada |
| 30 | Acesso | troca de e-mail sem re-verificação | PUT email, logue com novo | 200 |
| 31 | Acesso | login social casa conta por e-mail não verificado | OAuth com e-mail de A | sessão de A |
| 32 | Acesso | `sub` do OAuth reaproveitado entre tenants | mesmo IdP em dois tenants | mesmo usuário |
| 33 | Acesso | `+alias` / dotted gmail burla unicidade | re-signup com alias | novo trial/crédito |
| 34 | Acesso | mass assignment `role`/`is_admin` no signup | injete e **leia de volta** | campo persistido |
| 35 | Acesso | mass assignment `plan`/`credits`/`quota` no update | injete e leia objeto | valor mudou |
| 36 | Acesso | `email_verified:true` no signup | injete, tente ação de verificado | ação permitida |
| 37 | Acesso | `owner_id` de outra conta no create | crie recurso apontando para A | recurso aparece em A |
| 38 | Acesso | header `X-Forwarded-Email` confiado | GET sem sessão com header | 200 como vítima |
| 39 | Acesso | header de papel promove | `...-Role: admin` | endpoint admin 200 |
| 40 | Acesso | `/api/admin/*` com token comum | GET/POST direto | 200 |
| 41 | Acesso | `redirect_uri` aceita sufixo | `.../evil` no OAuth | code entregue ao seu host |
| 42 | Acesso | `code` OAuth reutilizável | troque duas vezes | dois tokens |
| 43 | Acesso | PKCE ausente/downgrade | remova `code_challenge` | fluxo aceito |
| 44 | Acesso | `state` ausente | OAuth sem state | fluxo aceito |
| 45 | Acesso | `scope` elevado pelo cliente | peça `admin` no authorize | token com admin |
| 46 | Acesso | `client_id` de sandbox aceito em prod | use ID de outro ambiente | 200 |
| 47 | Dinheiro | `amount`/`price` aceito do cliente | adultere para `1`/`0`/`-1` | objeto criado com valor adulterado |
| 48 | Dinheiro | `currency` trocado no checkout | `USD`→`IDR` sem recálculo | valor final baixo |
| 49 | Dinheiro | `quantity:0`/negativa/zero-preço | reenvie | total 0 |
| 50 | Dinheiro | arredondamento / float | `0.004`, `999999999` | inconsistência cobrada |
| 51 | Dinheiro | cupom aplicado duas vezes | POST duplicado | crédito dobrado |
| 52 | Dinheiro | race no resgate de cupom | 2 `curl` concorrentes | ambos 200 |
| 53 | Dinheiro | cupom expirado/inexistente com mensagem distinta | compare erros | enumeração de cupom |
| 54 | Dinheiro | cupom de outro tenant | use código de A na conta B | desconto aplicado |
| 55 | Dinheiro | crédito infinito via `balance` no body | injete saldo | saldo persistido |
| 56 | Dinheiro | trial reinicia com alias | re-signup | novo crédito |
| 57 | Dinheiro | `session_id` de outra pessoa abre | GET com token B / sem token | PII + valor |
| 58 | Dinheiro | `client_secret` exposto em sessão pública | leia o objeto | segredo presente |
| 59 | Dinheiro | webhook sem assinatura processa | POST sem header | 200 + plano ativo |
| 60 | Dinheiro | webhook com assinatura inválida processa | header lixo | 200 |
| 61 | Dinheiro | webhook duplicado não idempotente | reenvie mesmo evento | crédito duplicado |
| 62 | Dinheiro | plano ativa antes do pagamento | crie checkout sem pagar | acesso liberado |
| 63 | Dinheiro | cancelamento não remove acesso | cancele, reuse | 200 |
| 64 | Dinheiro | reembolso duplicado | dois POST de refund | dois créditos |
| 65 | Dinheiro | endpoint financeiro com token comum | `POST /api/admin/refund` | 200 |
| 66 | Dinheiro | frete/taxa calculada no cliente | adultere `shipping` | total alterado |
| 67 | Dinheiro | split/payout para conta própria | altere `destination` | pagamento desviado |
| 68 | Dinheiro | gift card / cashback reutilizável | resgate duas vezes | saldo dobrado |
| 69 | Dinheiro | gateway sandbox ativo em produção | chave `pk_test_` em prod | checkout aceito |
| 70 | Lógica | race em estoque ("vendido" duas vezes) | 2 compras concorrentes | 2 confirmações |
| 71 | Lógica | marcar como vendido sem pagamento | `POST /sold` direto | estado mudou |
| 72 | Lógica | disputa/reclamação aberta por terceiro | ID de pedido alheio | 200 |
| 73 | Lógica | transição de estado pulada (criado→entregue) | PUT de estado final | aceito |
| 74 | Lógica | validação só no front (limite de preço, tamanho) | reenvie fora do limite | servidor aceita |
| 75 | Lógica | parâmetro órfão muda comportamento | fuzz de 1 parâmetro por vez | sinal diferente |
| 76 | Lógica | CRLF em header/parâmetro | `%0d%0a` | header injetado |
| 77 | Lógica | prototype pollution em JSON | `__proto__`/`constructor` | comportamento alterado |
| 78 | Lógica | NoSQL operator injection | `{"$gt":""}` em login | 200 |
| 79 | Lógica | SSTI em template de e-mail/notificação | `{{7*7}}` no campo | `49` renderizado |
| 80 | Lógica | SSRF com esquema completo | `http`/`file`/`gopher`/`dict` + redirect-follow | metadata/API interna |
| 81 | Lógica | XXE em upload/parse XML | entidade externa | arquivo lido |
| 82 | Lógica | upload: SVG/HTML, magic bytes, path traversal | envie arquivo seu | servido/executado |
| 83 | Lógica | CORS refletido + `credentials:true` | `Origin:` controlado | ACAO do seu domínio |
| 84 | Lógica | cache deception por extensão | `/account.png` | corpo privado cacheado |
| 85 | Lógica | host-header poisoning / `X-Forwarded-Host` | header forjado em reset | link aponta para seu host |
| 86 | Lógica | clickjacking em ação privilegiada | frame + ausência de frame-ancestors | ação executável |
| 87 | Lógica | CSRF em ação state-changing sem token | POST cross-site sem CSRF | 200 |
| 88 | Lógica | open redirect encadeado com OAuth | `redirect_uri` + `return_url` | token no seu host |
| 89 | Rede | `http://` no host principal sem redirect | `curl` sem `-L` | 200 em claro |
| 90 | Rede | `http://` em subdomínio candidato | varredura de hosts em http | 200 em claro |
| 91 | Rede | porta alta em claro com painel/login | portas 80/8080/3000/5000/8000 | 200 com `<input type=password>` |
| 92 | Rede | IP direto bypassa vhost/TLS | `Host:` + IP | conteúdo diferente |
| 93 | Rede | `ws://` com token na query | upgrade sem TLS | token legível |
| 94 | Rede | `form action=http` dentro de https | grep no HTML | endpoint aceita POST |
| 95 | Rede | cookie sem `Secure` em host http | `Set-Cookie` no response http | cookie reutilizável |
| 96 | Rede | ausência de HSTS + sem preload | header + `hstspreload.org` | `unknown` |
| 97 | Rede | redirect **relativo** permanece em http | `-L` e `%{url_effective}` | final em `http://` |
| 98 | Rede | upgrade só por JS (sslstrip) | browser com `page.route` bloqueando chunk | login POST em claro |
| 99 | Rede | base URL de app mobile em `http://` | strings do APK/IPA | backend em claro |
| 100 | Segredos | `.env`/`.git`/backup servidos | batch de paths com guarda de media type | 200 com estrutura |
| 101 | Segredos | source map com segredo hardcoded | `.map` ou webcrack | chave privada |
| 102 | Segredos | `/actuator/env` real (não honeypot) | parse de `propertySources` + irmãos | `propertySources` é lista |
| 103 | Segredos | Swagger/`docs-json` expõe rota admin | leia spec | rota não anunciada |
| 104 | Segredos | Supabase sem RLS | `select=*` com anon | linhas de terceiros |
| 105 | Segredos | Firebase Realtime DB aberto | `/.json?shallow=true` | 200 sem auth |
| 106 | Segredos | bucket S3 listável com PII | só estrutura de pastas | nomes sensíveis |
| 107 | Segredos | chave em log/telemetria/Sentry | `/api/logs`, `/metrics`, DSN | segredo vivo |
| 108 | Segredos | `service_role`/`sk_live`/chave LLM no bundle | banco de regex + validação read-only | 200 na validação |
| 109 | Segredos | `config` de app de IA sem auth | `GET /config` | flags operacionais |
| 110 | IA | painel com setup virgem | fingerprint de plataforma de IA | `step:not_started` |
| 111 | IA | signup aberto → primeiro usuário admin | `POST /signup` | role admin |
| 112 | IA | header de e-mail confiado | signin com `X-Forwarded-Email` | sessão admin |
| 113 | IA | `flowData` cru com `apiKey` | `GET /public-chatflows/<id>` | chave em claro |
| 114 | IA | proxy LiteLLM sem master key | `GET /v1/models` | 200 anônimo |
| 115 | IA | seat de IA com uso provado | `max_tokens:1` | 200 + conteúdo |
| 116 | IA | conversa de outro tenant por ID | ID sequencial com token B | mensagens alheias |
| 117 | IA | vetor DB sem auth | `/collections` | índice de terceiro |
| 118 | IA | prompt injection via upload/RAG | documento seu no índice | tool chamada |
| 119 | Superfície | catch-all de SPA | controle negativo diferencial | corpos idênticos |
| 120 | Superfície | honeypot devolvendo `.env` falso | parse + validação da chave | chave morta |
| 121 | Superfície | ativo de terceiro no escopo (ATS, statuspage, help) | leia o anexo, não infira | listado literalmente |
| 122 | Superfície | geo-redirect troca o comportamento | variante literal do ativo | sinal diferente |
| 123 | Superfície | API em host não listado descoberta no bundle | checar anexo antes de tocar | só se listado |
| 124 | Lógica | acesso **volta** depois de uma transição (revogar → 403 → evento do lado ativo → 2xx de novo) | revogue, confirme o 403, dispare interação normal do dono (comentário, edição, convite) e repita o mesmo request | 2xx reaparece sem novo convite |
| 125 | Lógica | controle de frescor/versão é opcional no servidor | repita o write **omitindo** o identificador de versão/etag | escrita aceita sem o guarda |
| 126 | Lógica | guarda de versão compara contra valor velho | reenvie com versão desatualizada | aceita e o conteúdo aprovado difere do revisado |
| 127 | Lógica | papel rebaixado/removido mantém permissão até o próximo login | remova o papel sem relogar o usuário e repita o request antigo | 2xx com o papel antigo |
| 128 | Acesso | mesma identidade, outra representação (`.json`, `/api`, export, preview) entrega campo que a tela não mostra | peça o mesmo objeto em duas representações | campo extra na segunda |
| 129 | Acesso | export/backup ignora a configuração de privacidade do campo | marque o campo privado, exporte | campo aparece no arquivo |
| 130 | Acesso | ação sensível executa sem segundo fator (delete, transferência, troca de e-mail) | execute com sessão válida e **sem** OTP | 200 e efeito persistido |
| 131 | Superfície | argumento de filtro/ordem alcança avaliador downstream (sift `$where`, Painless, JSONPath, ES script) | mande expressão em `sort`/`where`/`filter` | resposta com forma que filtro estático não produz |
| 132 | Superfície | a propriedade que um patch protege ainda é violável por outro caminho | leia advisory + diff, extraia a invariante | caso irmão reproduz a mesma falha |

**124–132 não são single-shot.** Elas dependem de estado (transição, versão anterior, representação alternativa, invariante de patch): a primeira resposta é o controle, não a conclusão. Probe que "mata" 125 é a escrita **sem** o campo passar; probe que mata 124 é o 403 continuar 403 depois do evento — nunca o 403 sozinho.

## Regra de uso

Nenhuma linha é testada com um único request. `MORTA` exige o probe que a matou registrado em `dead-ends.jsonl`. `SOBE` exige o próximo probe. `NÃO-VERIFICADO` exige o probe exato que falta.

## Mapa por especialista

| Eixo | Linhas | Especialista |
|---|---|---|
| T-ACESSO | 1–46 | `AUTH` + `BOLA` |
| T-DINHEIRO | 47–69 | `MONEY` |
| T-LÓGICA | 70–88 e 124–127 | `LOGIC` |
| T-REDE | 89–99 | `NET` |
| T-SEGREDOS | 100–109 | `SECRETS` |
| T-IA | 110–118 | `AI` |
| T-SUPERFÍCIE | 119–123 e 131–132 | `RECON` + `KILLER` |
| (Acesso, com `AUTH`/`BOLA`) | 128–130 | `AUTH` + `BOLA` |
