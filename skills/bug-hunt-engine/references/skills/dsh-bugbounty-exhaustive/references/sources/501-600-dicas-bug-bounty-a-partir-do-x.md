# 100 dicas de bug bounty a partir do X — volume 501–600

**Continuação do guia prático para hunters em HackerOne e Bugcrowd**

Pesquisa pública no X compilada em 9 de novembro de 2026 (America/Fortaleza).  
Texto em português brasileiro. Este volume acrescenta as fichas **501 a 600**. É um volume completo e novo; não substitui os anteriores.

O original permanece em `/workspace/100-dicas-bug-bounty-a-partir-do-x.pdf` e `.md` (não alterado).

---

## Aviso de escopo e uso autorizado (vale para todas as fichas deste volume)

Teste **somente** alvos com autorização explícita: programas de bug bounty ou VDP, laboratórios oficiais e aplicações suas. Escopo inclui operações, dados, intensidade, ferramentas e uso de IA. Exemplos são hipotéticos e usam contas, canários e dados que o hunter controla. Este guia **não** recomenda exfiltrar segredos, manter persistência, evadir WAF de borda ou limites como objetivo abusivo, nem causar impacto destrutivo. Testes de sanitizer e de contexto XSS do próprio app, com canário e evidência mínima, entram quando o post os sustenta. Técnicas dual-use (SSRF, command injection, SAML, LDAP) pedem evidência mínima e limpeza. Relatos no X não são prova universal.

A orientação ética global está aqui para não repetir o mesmo parágrafo em cada ficha.

---

## Como este volume foi feito

- **Origem:** leituras públicas no X (`search_posts_all`), com paginação: garethheyes/BRuteLogic/albinowax/terjanq; API tips InonShkedy/Traceable; Renwa Electron/cadeias; triagem CJ/DMARC; GraphQL batch OTP; WS Origin/CSWSH.
- **Deduplicação:** cada ficha varia mecanismo, hipótese, procedimento de evidência, contexto material ou uma decisão metodológica real em relação às 001–500 e às irmãs deste volume. Não é reformulação nem combinação artificial vetor×endpoint.
- **Autores:** 24 autores distintos neste volume (InonShkedy, NitinGavhane_, yogsec, albinowax, whotfbunny, 0xRAYAN7 e outros).
- **Posts:** 100 URLs únicas para 100 fichas. Fichas que compartilham um post o declaram (um tweet com várias teses independentes).
- **Fontes mais finas:** alguns posts (sobretudo roundups de write-ups) nomeiam a classe e apontam um artigo; o resumo fiel para no texto visível e a elaboração é do guia.
- **Imagens:** conteúdo técnico que existia só em card/imagem não foi inventado.
- **Sem testes em alvos reais, sem publicação, likes ou follows.**

---

## O que este volume acrescenta (leitura rápida)

Se você já leu as 001–500, priorize aqui:

1. **SCIM / provisionamento e lacunas de AuthZ enterprise (501–503):** superfície SCIM frequentemente esquecida no escopo SaaS.
2. **SAML/OAuth/ATO e sessão (504–508, 548, 554):** linking, SAML Response reuse, JWT-em-cookie reabre CSRF.
3. **GraphQL e API moderna (511–514, 544, 580, 564):** introspection, empty filter, Grafana→ES, batch.
4. **BOLA/IDOR operacional (531–534, 543, 559, 575, 586, 599–600):** tamanho de resposta, cookies/JSON encoded, ownership transfer, paginação, download/preview, pergunta no objeto.
5. **BL e pagamentos (520, 552, 555, 576–578, 582):** invites/org, sensitive business flows, cartões anónimos, quantity/price.
6. **Cache/WCP (569–570, 572, 588) e SSRF (540–541, 551, 573, 594):** unkeyed inputs, ordem canário, webhook bypasses, SQLi→SSRF.
7. **Metodologia (560, 567, 574, 579, 590–591, 598):** session label, EP no histórico, manuais BL, History revisitado, niche, AuthN emitters, attack chains.
8. **Dedup:** 7 fichas deste lote foram substituídas por colisão real com 054/056/061/062/087/219 (ver `DECISOES_COLISAO_559_600.md`). Inventário global 001–600 ainda obrigatório antes de declarar 1000 distintas.


---

## Sumário

### Reconhecimento e superfície

- [508. Inventário: Zabbix antigo com SAML pode ser takeover via CVE-2022-23131 — confirme versão e escopo](#-508-inventário: zabbix antigo com saml pode ser takeover via cve-2022-23131 — confirme versão e escopo)
- [509. Sinais de Kubernetes: headers Envoy/Istio, *.svc.cluster.local, portas 10250/10255, /metrics /healthz](#-509-sinais de kubernetes: headers envoy/istio, *.svc.cluster.local, portas 10250/10255, /metrics /healthz)
- [528. Open redirect só importa quando entra em fluxo real de AuthN (login, OAuth, reset) — não reporte o param solto](#-528-open redirect só importa quando entra em fluxo real de authn (login, oauth, reset) — não reporte o param solto)
- [535. Postman Collections públicas revelam APIs esquecidas e amostras de valor](#-535-postman collections públicas revelam apis esquecidas e amostras de valor)
- [538. Depois do tráfego, busque no histórico Burp por /_search, /graphql, /admin nos corpos HTML/JS](#-538-depois do tráfego, busque no histórico burp por /_search, /graphql, /admin nos corpos html/js)
- [553. Cognito Pool IDs, S3, Lambda URLs e auth domains vazando em headers/responses](#-553-cognito pool ids, s3, lambda urls e auth domains vazando em headers/responses)
- [562. Expanda a superfície com busca por imagem do logo (Yandex/Google) — achar mais domínios/subdomínios](#-562-expanda a superfície com busca por imagem do logo (yandex/google) — achar mais domínios/subdomínios)
- [567. Achou um path de API sem contexto? Busque o nome do EP nas responses HTML/JS do histórico](#-567-achou um path de api sem contexto? busque o nome do ep nas responses html/js do histórico)
- [584. No JS do cliente: busque create_user/register — EPs de AuthN escondidos para registo direto](#-584-no js do cliente: busque create_user/register — eps de authn escondidos para registo direto)

### Metodologia e inventário

- [519. Ache todos os caminhos para a mesma função (/api/v1/user, /mobile/user, /graphql, /internal/user) e compare AuthN](#-519-ache todos os caminhos para a mesma função (/api/v1/user, /mobile/user, /graphql, /internal/user) e compare authn)
- [539. URL com versão duplicada (/api/v1/report-v2) é red flag de patch emergencial](#-539-url com versão duplicada (/api/v1/report-v2) é red flag de patch emergencial)
- [542. Versão em outro idioma pode falar com outra API — teste o locale/idioma](#-542-versão em outro idioma pode falar com outra api — teste o locale/idioma)
- [549. v1 vs v2: Rate Limit, AuthN e AuthZ frequentemente diferem — não assuma paridade](#-549-v1 vs v2: rate limit, authn e authz frequentemente diferem — não assuma paridade)
- [569. Param Miner: priorize auth pages, estáticas, redirects, APIs e erros — pule assets isolados](#-569-param miner: priorize auth pages, estáticas, redirects, apis e erros — pule assets isolados)
- [571. White-box: estude as dangerous functions da linguagem (Java/.NET/PHP/Ruby) antes de ler o código](#-571-white-box: estude as dangerous functions da linguagem (java/.net/php/ruby) antes de ler o código)
- [579. Burp HTTP History em APIs: algumas rotas só ficam interessantes depois que você entende o app](#-579-burp http history em apis: algumas rotas só ficam interessantes depois que você entende o app)
- [587. Mesmo path, outro verbo: GET protegido ≠ PUT/PATCH/DELETE/OPTIONS com a mesma AuthZ](#-587-mesmo path, outro verbo: get protegido ≠ put/patch/delete/options com a mesma authz)
- [590. Foque features niche fora do dashboard principal — menos pentest prévio, menos hardening](#-590-foque features niche fora do dashboard principal — menos pentest prévio, menos hardening)

### Metodologia e evidência

- [503. ATO via SCIM provisioning em contas existentes: leia o report público antes de reinventar a cadeia](#-503-ato via scim provisioning em contas existentes: leia o report público antes de reinventar a cadeia)
- [546. Dispare erros detalhados: array no lugar de primitivo, Unicode no método, URL sem ://](#-546-dispare erros detalhados: array no lugar de primitivo, unicode no método, url sem ://)
- [558. Além do token de reset: injete URL de callback em perfil/org/ticket/invite — e-mails/PDF/CRM podem fetchar](#-558-além do token de reset: injete url de callback em perfil/org/ticket/invite — e-mails/pdf/crm podem fetchar)
- [585. Smuggling no triage: Turbo Intruder + Collaborator domain facilita a prova OOB](#-585-smuggling no triage: turbo intruder + collaborator domain facilita a prova oob)
- [598. Pare de testar EP isolado: pense em cadeias (IDOR→ID, OR→OAuth, JWT fraco→sessão)](#-598-pare de testar ep isolado: pense em cadeias (idor→id, or→oauth, jwt fraco→sessão))

### Controle de acesso e IDOR

- [513. Export CSV como superfície de IDOR/data breach — estude o case público antes de caçar o seu](#-513-export csv como superfície de idor/data breach — estude o case público antes de caçar o seu)
- [515. Pare de testar IDOR só em GET — o dinheiro está em PATCH/PUT/DELETE e mutations](#-515-pare de testar idor só em get — o dinheiro está em patch/put/delete e mutations)
- [527. Re-teste AuthZ depois de mudar role/estado da conta — o token antigo pode conservar poder](#-527-re-teste authz depois de mudar role/estado da conta — o token antigo pode conservar poder)
- [531. BOLA: compare tamanhos de resposta, não só corpos — tamanhos iguais sugerem AuthZ ok](#-531-bola: compare tamanhos de resposta, não só corpos — tamanhos iguais sugerem authz ok)
- [533. BOLA: IDs em cookies — remova cookies não-AuthN; se a API erra, ela lia o cookie](#-533-bola: ids em cookies — remova cookies não-authn; se a api erra, ela lia o cookie)
- [534. JSON URL-encoded em cookie (%7B%22report_id%22...) tende a ser BOLA mais frágil](#-534-json url-encoded em cookie (%7b%22report_id%22...) tende a ser bola mais frágil)
- [543. Registo/forgot-password com e-mail existente pode devolver o user id — mapa e-mail→ID](#-543-registo/forgot-password com e-mail existente pode devolver o user id — mapa e-mail→id)
- [559. Transferência de ownership em apps B2B: o fluxo de mudança de dono costuma ser BOLA](#-559-transferência de ownership em apps b2b: o fluxo de mudança de dono costuma ser bola)
- [575. Checklist BOLA: body/header, IDs numéricos, objetos shared-by-design, multi-ID, /v0 e export](#-575-checklist bola: body/header, ids numéricos, objetos shared-by-design, multi-id, /v0 e export)
- [586. Paginação como BOLA: page/offset/limit/cursor e filtro por user_id alheio](#-586-paginação como bola: page/offset/limit/cursor e filtro por user_id alheio)
- [592. Impersonate user cross-org: admin da org A impersona usuário da org B → ATO](#-592-impersonate user cross-org: admin da org a impersona usuário da org b → ato)
- [597. Isolamento multi-tenant: User→Team→Org→Tenant→Resource — AuthZ não termina no user_id](#-597-isolamento multi-tenant: user→team→org→tenant→resource — authz não termina no user_id)
- [599. Download/preview/export esquecidos: /download?id= /preview/ /file/ com AuthZ fraca](#-599-download/preview/export esquecidos: /download?id= /preview/ /file/ com authz fraca)
- [600. Pergunte 'posso este objeto?', não só 'posso este endpoint?' — AuthZ no nível do objeto](#-600-pergunte 'posso este objeto?', não só 'posso este endpoint?' — authz no nível do objeto)

### APIs e GraphQL

- [501. SCIM: %55 no path (/ %55sers) pode furar AuthN que bloqueia /Users](#-501-scim: %55 no path (/ %55sers) pode furar authn que bloqueia /users)
- [502. SCIM externalId:'1' no POST /Users pode provisionar conta ligada ao admin (padrão Grafana)](#-502-scim externalid:'1' no post /users pode provisionar conta ligada ao admin (padrão grafana))
- [512. gRPC-Web no Burp: decode/encode protobuf sem schema para repetir e editar como JSON](#-512-grpc-web no burp: decode/encode protobuf sem schema para repetir e editar como json)
- [517. O mesmo objeto em REST vs GraphQL vs mobile vs v1/v2 pode ter AuthZ diferente — compare](#-517-o mesmo objeto em rest vs graphql vs mobile vs v1/v2 pode ter authz diferente — compare)

### GraphQL e API

- [511. GraphQL sem login ainda pode despejar PII — não pule a API só porque a UI pede auth](#-511-graphql sem login ainda pode despejar pii — não pule a api só porque a ui pede auth)
- [514. BOLA em GraphQL: batch de vários object IDs numa mutation — AuthZ só no primeiro?](#-514-bola em graphql: batch de vários object ids numa mutation — authz só no primeiro?)
- [529. Sem saber o stack server-side: fingerprint via comportamento GraphQL (tooling dedicado)](#-529-sem saber o stack server-side: fingerprint via comportamento graphql (tooling dedicado))
- [530. Trate GraphQL como protocolo próprio: queries, mutations, relações, aliases, introspecção, erros — não como REST](#-530-trate graphql como protocolo próprio: queries, mutations, relações, aliases, introspecção, erros — não como rest)
- [544. GraphQL com filter: {"filter":""} pode devolver dados de outros usuários](#-544-graphql com filter: {"filter":""} pode devolver dados de outros usuários)
- [564. Grafana + ElasticSearch: se a query tem filter/filter_id, remova-o — pode vazar dados de outros users](#-564-grafana + elasticsearch: se a query tem filter/filter_id, remova-o — pode vazar dados de outros users)
- [580. GraphQL introspection ligada: {__schema{types{name}}} mapeia mutations ocultas](#-580-graphql introspection ligada: {__schema{types{name}}} mapeia mutations ocultas)

### Lógica de negócio, pagamentos e estados

- [510. Export CSV pode virar Formula Injection — células que começam com =/+/-/@](#-510-export csv pode virar formula injection — células que começam com =/+/-/@)
- [520. Persiga lógica de negócio, não só OWASP Top 10 — cupom, invite multi-tenant, preço](#-520-persiga lógica de negócio, não só owasp top 10 — cupom, invite multi-tenant, preço)
- [522. Pagamentos/assinaturas: não teste só se 'funciona' — teste se as regras (cupom, upgrade, proration) aguentam abuso](#-522-pagamentos/assinaturas: não teste só se 'funciona' — teste se as regras (cupom, upgrade, proration) aguentam abuso)
- [523. Race em redeem de cupom/gift card: 10–20 paralelos — evidência mínima, sem drenar o programa](#-523-race em redeem de cupom/gift card: 10–20 paralelos — evidência mínima, sem drenar o programa)
- [524. Inventário: pedir item com stock 0 ou reservar o limited item várias vezes](#-524-inventário: pedir item com stock 0 ou reservar o limited item várias vezes)
- [525. Referral rewards: claim repetido ou sem cumprir a condição](#-525-referral rewards: claim repetido ou sem cumprir a condição)
- [526. Limites de conta (create-project etc.): a cota da UI pode não existir na API](#-526-limites de conta (create-project etc.): a cota da ui pode não existir na api)
- [552. Antes de payloads: 30min–3h usando o app como usuário legítimo com proxy ligado](#-552-antes de payloads: 30min–3h usando o app como usuário legítimo com proxy ligado)
- [555. Workflows de invite/org: Invitation→Membership→Role→Permissions — teste cada transição](#-555-workflows de invite/org: invitation→membership→role→permissions — teste cada transição)
- [574. BL de verdade: YouTube, Reddit, Pastebin, X e PDFs/manuais no domínio — antes de fuzz cego](#-574-bl de verdade: youtube, reddit, pastebin, x e pdfs/manuais no domínio — antes de fuzz cego)
- [576. Unrestricted Access to Sensitive Business Flows: 100 calls legítimas 200 OK = bot/abuso sem freio](#-576-unrestricted access to sensitive business flows: 100 calls legítimas 200 ok = bot/abuso sem freio)
- [577. Cartões anónimos com limite: teste fluxos de pagamento sem expor o seu cartão real](#-577-cartões anónimos com limite: teste fluxos de pagamento sem expor o seu cartão real)
- [578. Nem todo fluxo sensível é universal: o que é crítico na empresa X pode ser irrelevante na Z](#-578-nem todo fluxo sensível é universal: o que é crítico na empresa x pode ser irrelevante na z)
- [582. BL de carrinho: quantity=-1 ou price=0.01 — total negativo ou reembolso maior que o pago](#-582-bl de carrinho: quantity=-1 ou price=0.01 — total negativo ou reembolso maior que o pago)

### Autenticação e rate limit

- [537. Credenciais achadas num sítio: teste-as noutros (mobile antigo sem pin, admin, sibling)](#-537-credenciais achadas num sítio: teste-as noutros (mobile antigo sem pin, admin, sibling))
- [556. Rate limit: pergunte se é consistente — por conta, sessão, IP, endpoint, API key, device, estado de auth](#-556-rate limit: pergunte se é consistente — por conta, sessão, ip, endpoint, api key, device, estado de auth)
- [557. Homoglyph no username/admin filter: Unicode que parece 'admin' passa no filtro e cria conta privilegiada na UI](#-557-homoglyph no username/admin filter: unicode que parece 'admin' passa no filtro e cria conta privilegiada na ui)
- [560. Ache o 'session label': prova por contradição — um cookie/header de cada vez até o /profile voltar 200](#-560-ache o 'session label': prova por contradição — um cookie/header de cada vez até o /profile voltar 200)
- [581. HPP em fluxos de auth: role=user&role=admin ou email duplicado — parsers discordam](#-581-hpp em fluxos de auth: role=user&role=admin ou email duplicado — parsers discordam)
- [583. Código 2FA reutilizável: o mesmo OTP/código aceito mais de uma vez](#-583-código 2fa reutilizável: o mesmo otp/código aceito mais de uma vez)
- [591. AuthN ≠ só /login: recovery, magic link, OTP e 'View as' também precisam de rate/lockout](#-591-authn ≠ só /login: recovery, magic link, otp e 'view as' também precisam de rate/lockout)

### Sessão, OAuth e ATO

- [504. OAuth sem validação de state: login CSRF — o IdP autentica, a app amarra a sessão errada](#-504-oauth sem validação de state: login csrf — o idp autentica, a app amarra a sessão errada)
- [505. Mapeie o fluxo OAuth/SSO inteiro — não só o botão de login](#-505-mapeie o fluxo oauth/sso inteiro — não só o botão de login)
- [506. OAuth account linking/unlinking é outra fronteira de AuthZ — não só o login](#-506-oauth account linking/unlinking é outra fronteira de authz — não só o login)
- [507. Não pule OAuth/SAML: complexidade afasta hunters e esconde bypasses de AuthN](#-507-não pule oauth/saml: complexidade afasta hunters e esconde bypasses de authn)
- [548. JWT no header funciona também em cookie? Então CSRF volta ao jogo](#-548-jwt no header funciona também em cookie? então csrf volta ao jogo)
- [554. SAML Response reuse: a mesma asserção não deveria autenticar de novo — leia o case público](#-554-saml response reuse: a mesma asserção não deveria autenticar de novo — leia o case público)
- [566. Host header: se Host/X-Forwarded falharam, tente um segundo Host com '-: ' (espaço após)](#-566-host header: se host/x-forwarded falharam, tente um segundo host com '-: ' (espaço após))
- [593. Após impersonate: o auth_token mudou? O token de impersonação raramente segue best practices](#-593-após impersonate: o auth_token mudou? o token de impersonação raramente segue best practices)

### XSS e cliente

- [516. Second-order: pergunte para onde o dado vai depois — perfil, metadata de ficheiro, CSV import](#-516-second-order: pergunte para onde o dado vai depois — perfil, metadata de ficheiro, csv import)
- [521. PP restrita (só objetos/arrays vazios no prototype) + lodash.merge pode completar o gadget](#-521-pp restrita (só objetos/arrays vazios no prototype) + lodash.merge pode completar o gadget)
- [536. Bulk import fura o filtro do POST unitário — o mesmo campo no ficheiro passa](#-536-bulk import fura o filtro do post unitário — o mesmo campo no ficheiro passa)
- [545. Upload de imagem: se não for CDN, tente HTML com script — pode virar XSS](#-545-upload de imagem: se não for cdn, tente html com script — pode virar xss)
- [561. CRLF achado? Escalone para web cache poisoning — o header injetado vira chave/valor em cache](#-561-crlf achado? escalone para web cache poisoning — o header injetado vira chave/valor em cache)
- [568. Símbolos full-width (ＵＲＬ／＜＞) para furar deny-lists de XSS, CRLF e WAF](#-568-símbolos full-width (ｕｒｌ／＜＞) para furar deny-lists de xss, crlf e waf)
- [596. {{7*7}}→49 em Vue é CSTI, não SSTI→RCE — trate como DOM XSS no cliente](#-596-{{7*7}}→49 em vue é csti, não ssti→rce — trate como dom xss no cliente)

### SSRF e validação de impacto

- [540. Test webhook: controle de headers/estrutura HTTP = SSRF com poder de falar com consoles internos](#-540-test webhook: controle de headers/estrutura http = ssrf com poder de falar com consoles internos)
- [541. Não comece SSRF por 127.0.0.1/metadata — payload óbvio; comece por receptor seu](#-541-não comece ssrf por 127.0.0.1/metadata — payload óbvio; comece por receptor seu)
- [551. Achar SSRF sem scanner: iplogger/webhook.site + inputs path/URL/relative com barra](#-551-achar ssrf sem scanner: iplogger/webhook.site + inputs path/url/relative com barra)
- [573. SSRF em webhooks bloqueados: 303 redirect seu → interno; DNS rebinding; userinfo injection](#-573-ssrf em webhooks bloqueados: 303 redirect seu → interno; dns rebinding; userinfo injection)
- [594. SQLi→SSRF: funções DB que fazem HTTP/UNC (UTL_HTTP, xp_dirtree) como oráculo OOB](#-594-sqli→ssrf: funções db que fazem http/unc (utl_http, xp_dirtree) como oráculo oob)

### Uploads, cache, CORS e outros vetores

- [547. Zip/RAR upload: Zip Slip — traversal no nome interno; teste 1ª e 2ª ocorrência no hex](#-547-zip/rar upload: zip slip — traversal no nome interno; teste 1ª e 2ª ocorrência no hex)
- [563. JSON Interoperability: dois parsers do mesmo JSON discordam — privilégio e AuthZ mudam](#-563-json interoperability: dois parsers do mesmo json discordam — privilégio e authz mudam)
- [570. Sinal de cache poisonável: primeiro request MISS, o seguinte HIT com o mesmo payload refletido](#-570-sinal de cache poisonável: primeiro request miss, o seguinte hit com o mesmo payload refletido)
- [572. WCP via unkeyed inputs: Param Miner → cache-buster → injetar → impacto → confirmar HIT alheio](#-572-wcp via unkeyed inputs: param miner → cache-buster → injetar → impacto → confirmar hit alheio)
- [588. Cache que serve dado personalizado ao usuário errado — profile/API/search/account pages](#-588-cache que serve dado personalizado ao usuário errado — profile/api/search/account pages)
- [595. XXE confirmado: escale para LFI (2 vs 3 barras) e SSRF multi-protocolo — com cuidado](#-595-xxe confirmado: escale para lfi (2 vs 3 barras) e ssrf multi-protocolo — com cuidado)

### WebSockets e tempo real

- [518. WebSocket tem modelo de AuthZ próprio — não assuma o mesmo do REST](#-518-websocket tem modelo de authz próprio — não assuma o mesmo do rest)

### Vazamento de informação e PII

- [532. BOPLA via export: o GET público mascara; export?fields=* devolve PII que a UI esconde](#-532-bopla via export: o get público mascara; export?fields=* devolve pii que a ui esconde)
- [550. Após horas de pentest, busque PII (e dados de negócio: VIN etc.) no histórico Burp](#-550-após horas de pentest, busque pii (e dados de negócio: vin etc.) no histórico burp)

### Injeção e lado servidor

- [565. SQLi confirmado e DB sem dados úteis? Tabelas de conteúdo do site podem virar stored XSS](#-565-sqli confirmado e db sem dados úteis? tabelas de conteúdo do site podem virar stored xss)
- [589. SQLi→RCE (lab): valores que parecem path/URL em tabelas podem alimentar jobs que buscam ficheiros](#-589-sqli→rce (lab): valores que parecem path/url em tabelas podem alimentar jobs que buscam ficheiros)

---

## Reconhecimento e superfície

### 508. Inventário: Zabbix antigo com SAML pode ser takeover via CVE-2022-23131 — confirme versão e escopo

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Software de monitoramento esquecido no wildcard herda CVEs de AuthN SAML. A tese é inventário de produto+versão, não reexploração cega do CVE em produção. Distinto de 'nunca pule SAML' (507): aqui o produto concreto (Zabbix) + CVE SAML como checklist de recon.

**Quando se aplica.** Quando o wildcard/ASNs revelam zabbix., monitor., nms.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme host in-scope. 2) Identifique versão (header, login footer, repo). 3) Se < 5.4.9 na faixa afetada, valide só com evidência mínima autorizada ou reporte version+CVE sem exploit destrutivo. 4) Leia a política de CVE conhecidos. 5) Não derrube o NMS.

**Exemplo hipotético.** Hipótese: zabbix.alvo.test mostra 5.4.7; você reporta a versão afetada pela CVE-2022-23131 com referência ao advisory, sem rodar o PoC completo se a política pedir só versão.

**Evidência e critério de sucesso.** A versão observada e o advisory; PoC só se autorizado e mínimo.

**Armadilha e falso positivo.** Vídeo/PoC externos: não reproduza impacto em produção. Known CVE pode ser OOS.

**Fonte no X.** [@therceman — 16/10/2022 — post](https://x.com/therceman/status/1581674903547174912)

*Resumo fiel do post:* @therceman: não esqueça de procurar Zabbix no alvo. 5.4.x < 5.4.9 vulnerável a CVE-2022-23131 — bypass admin / takeover via SAML SSO. Links a vídeo e PoC.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 509. Sinais de Kubernetes: headers Envoy/Istio, *.svc.cluster.local, portas 10250/10255, /metrics /healthz

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Identificar o mesh/ingress muda o modelo de ameaça (metadata, dashboards, kubelet). Recon de sinais K8s precede testes de SSRF/metadata e exposição de /metrics. Lacuna K8s em 001–500. Distinto de sibling domains genéricos (479): fingerprints específicos de cluster.

**Quando se aplica.** Quando headers ou subdomínios sugerem mesh/ingress cloud-native.

**Como validar em alvo autorizado ou laboratório.** 1) Anote headers e hostnames in-scope. 2) Probes leves só em paths/ports autorizados. 3) /metrics e /healthz: evidência de exposição, sem scrapar dados sensíveis em massa. 4) Não ataque kubelet 10250 em produção sem autorização explícita. 5) Relate o que a política remunera.

**Exemplo hipotético.** Hipótese: api.alvo.test devolve x-envoy-upstream-service-time e /metrics aberto com labels internos — inventário K8s confirmado.

**Evidência e critério de sucesso.** Headers/paths observados; sem exploração de cluster alheio.

**Armadilha e falso positivo.** Port scan amplo pode ser OOS. Tweet lista sinais — não é licença para explorar o control plane.

**Fonte no X.** [@0xRAYAN7 — 28/07/2025 — post](https://x.com/0xRAYAN7/status/1949873270586774014)

*Resumo fiel do post:* @0xRAYAN7: hunting Kubernetes web apps — headers x-envoy-*, server: istio; subdomínios *.svc.cluster.local; portas 3000/8080/8443/10250/10255; endpoints /metrics, /healthz… (continua).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 528. Open redirect só importa quando entra em fluxo real de AuthN (login, OAuth, reset) — não reporte o param solto

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** OR sem sink de token/código é low/informational na maioria dos programas. OR no redirect_uri/next do OAuth ou reset eleva impacto. 362 já pede confirmar Location. Esta acrescenta a barra: amarrar OR a fluxo AuthN real antes de reportar.

**Quando se aplica.** Antes de abrir report de open redirect.

**Como validar em alvo autorizado ou laboratório.** 1) Ache o param. 2) Trace se participa de login/OAuth/reset. 3) Só então monte PoC com canário seu nesse fluxo. 4) Sem phishing a terceiros. 5) Leia a política de OR.

**Exemplo hipotético.** Hipótese: ?next= aceita //canario.lab mas só na homepage — informational; o mesmo next no /oauth/callback carrega o code — High.

**Evidência e critério de sucesso.** O fluxo AuthN + Location com canário.

**Armadilha e falso positivo.** OR genérico satura triagem (493). Calibre.

**Fonte no X.** [@NitinGavhane_ — 18/09/2026 — post](https://x.com/NitinGavhane_/status/2100824498589315442)

*Resumo fiel do post:* @NitinGavhane_ (Day 26/999): teste open redirects em fluxos reais de autenticação. Não reporte um param só porque aceita URL externa. Entenda onde é usado: login, logout, OAuth/SSO, password reset, email verification, invitation…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 535. Postman Collections públicas revelam APIs esquecidas e amostras de valor

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Coleções públicas vazam contrato interno. Inventário passivo complementar a JS/LinkFinder. 465 é LinkFinder no JS. Esta é corpus Postman externo da mesma org.

**Quando se aplica.** Quando o nome da empresa/produto aparece em postman.co.

**Como validar em alvo autorizado ou laboratório.** 1) Busque o nome in-scope no Postman público. 2) Liste paths. 3) Teste só hosts autorizados. 4) Use samples como mapa, não como credenciais alheias. 5) Relate paths novos + AuthZ.

**Exemplo hipotético.** Hipótese: coleção 'Acme Internal' lista /v0/debug/users ainda vivo no wildcard.

**Evidência e critério de sucesso.** A coleção pública e o request autorizado.

**Armadilha e falso positivo.** Coleção de terceiro/fork pode ser fora do escopo. Confirme o host.

**Fonte no X.** [@InonShkedy — 23/06/2023 — post](https://x.com/InonShkedy/status/1672091054172979203)

*Resumo fiel do post:* @InonShkedy (API Tip 23/30): olhe Postman Collections (web.postman.co) para achar APIs hidden/forgotten da empresa. Use como documentação (comentários, samples).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 538. Depois do tráfego, busque no histórico Burp por /_search, /graphql, /admin nos corpos HTML/JS

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Referências embutidas no HTML/JS apontam backends que a UI não navega. Busca pós-tráfego > crawler cego. 465 LinkFinder no ficheiro JS; esta é busca no histórico de respostas já capturadas (elasticsearch/_search como exemplo concreto).

**Quando se aplica.** Após 30–60 min de uso legítimo com proxy.

**Como validar em alvo autorizado ou laboratório.** 1) Use o app. 2) Search no histórico por _search, graphql, admin. 3) Teste hosts in-scope. 4) Evidência AuthZ. 5) Sem scan agressivo do cluster ES.

**Exemplo hipotético.** Hipótese: JS menciona https://alvo.test/_search; o endpoint aceita query da conta A sobre índice alheio.

**Evidência e critério de sucesso.** O hit no histórico e o request.

**Armadilha e falso positivo.** Elasticsearch exposto pode ser OOS se listado. Leia a política.

**Fonte no X.** [@InonShkedy — 15/06/2023 — post](https://x.com/InonShkedy/status/1669364893709918210)

*Resumo fiel do post:* @InonShkedy (API Tip 15/30): Burp sempre no fundo; depois busque no histórico URLs interessantes nos corpos HTML/JS — /_msearch|_search (elasticsearch), /graphql, /admin.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 553. Cognito Pool IDs, S3, Lambda URLs e auth domains vazando em headers/responses

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Identificadores cloud no front são inventário de ataque (Cognito misuse, bucket público, URL de runtime). Leak ≠ takeover, mas abre hipóteses. Lacuna Cognito/AWS asset leak. Distinto de Firebase (201+) e de sibling DNS (479).

**Quando se aplica.** Quando o JS/headers citam cognito-idp, s3.amazonaws.com, lambda-url.

**Como validar em alvo autorizado ou laboratório.** 1) Extraia IDs/URLs do tráfego in-scope. 2) Verifique só o que a política permite (head bucket, describe próprio). 3) Relate exposição + impacto demonstrável. 4) Sem abusar de pools alheios. 5) Vídeo promocional: não inventar passos só dele.

**Exemplo hipotético.** Hipótese: header X-Amz-Pool: us-east-1_XXX permite signup não intencional no user pool do app.

**Evidência e critério de sucesso.** O ID vazado e o efeito autorizado.

**Armadilha e falso positivo.** Pool ID sozinho costuma ser informativo. Precisa de misuse demonstrado.

**Fonte no X.** [@3nc0d3dGuY — 11/05/2026 — post](https://x.com/3nc0d3dGuY/status/2053867260352311509)

*Resumo fiel do post:* @3nc0d3dGuY: hunters deveriam checar AWS assets vazando em HTTP responses/headers — Cognito Pool IDs, S3 buckets, Lambda runtime URLs, auth domains. (ferramenta mencionada; tese textual usa-se sem depender do vídeo)

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 562. Expanda a superfície com busca por imagem do logo (Yandex/Google) — achar mais domínios/subdomínios

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** O logo é um fingerprint visual de propriedades da marca que o DNS enum não liga. Busca reversa por imagem revela sites irmãos e campanhas. Substitui a 562 antiga (colisão real com 219). Distinto de ASN/Sonar (163/133): canal é imagem do logo, não DNS/IP.

**Quando se aplica.** No recon inicial de uma empresa com marca visual clara.

**Como validar em alvo autorizado ou laboratório.** 1) Pegue o logo oficial. 2) Busca por imagem. 3) Liste hosts candidatos. 4) Confirme in-scope. 5) Só então teste.

**Exemplo hipotético.** Hipótese: logo da Acme revela campaigns.acme-promo.test no wildcard.

**Evidência e critério de sucesso.** Screenshot da busca + host confirmado.

**Armadilha e falso positivo.** Sites de fãs/phishing visual ≠ asset da empresa. Valide WHOIS/DNS.

**Fonte no X.** [@InonShkedy — 02/07/2021 — post](https://x.com/InonShkedy/status/1410812608001851392)

*Resumo fiel do post:* @InonShkedy (Tip 1/31): Targeting a specific company? Use Yandex/Google Search by photo on their logo to find more domains/sub-domains.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 567. Achou um path de API sem contexto? Busque o nome do EP nas responses HTML/JS do histórico

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** O contrato está no cliente. O path isolado no proxy ganha sentido quando o JS mostra parâmetros e ordem de chamadas. 538 busca _search/graphql no histórico. Esta é busca pelo nome do endpoint já visto para recuperar o usage.

**Quando se aplica.** Quando há path 401/404 interessante sem amostra de body.

**Como validar em alvo autorizado ou laboratório.** 1) Anote o path. 2) Search no histórico pelo fragmento. 3) Abra o JS/HTML hit. 4) Reconstrua a chamada legítima. 5) Só então AuthZ.

**Exemplo hipotético.** Hipótese: /v2/ledger/settle aparece no bundle; o JS mostra o JSON esperado.

**Evidência e critério de sucesso.** Hit + request reconstruído.

**Armadilha e falso positivo.** Não chame EP destrutivo sem entender o efeito.

**Fonte no X.** [@InonShkedy — 01/06/2023 — post](https://x.com/InonShkedy/status/1664127989133574145)

*Resumo fiel do post:* @InonShkedy: After hours testing API you found an AP but don't know how to use it? Search — look for EP name only in responses. Find JS & HTML that use the EP.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 584. No JS do cliente: busque create_user/register — EPs de AuthN escondidos para registo direto

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** A UI esconde o registo; o bundle ainda chama a API. Registo direto bypassa onboarding/KYC da UI. Substitui session fixation (colisão com 061). Distinto de 484 (vários /login): aqui é descoberta de EP de registo no JS.

**Quando se aplica.** Quando o produto 'não tem self-signup' na UI mas há JS de marketing/app.

**Como validar em alvo autorizado ou laboratório.** 1) Baixe bundles in-scope. 2) Grep create_user/register/signup. 3) Monte o POST. 4) Conta de teste. 5) Relate se violar a política de onboarding.

**Exemplo hipotético.** Hipótese: POST /api/v1/create_user no bundle cria conta sem invite.

**Evidência e critério de sucesso.** String no JS + request.

**Armadilha e falso positivo.** Registo aberto intencional ≠ bug. Impacto = bypass de controle de acesso ao produto.

**Fonte no X.** [@InonShkedy — 03/07/2021 — post](https://x.com/InonShkedy/status/1411441876159414277)

*Resumo fiel do post:* @InonShkedy (Tip 3/31 parte 2): download JS and look for strings like create_user/register; you might find AuthN API EPs and use them to register directly.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Metodologia e inventário

### 519. Ache todos os caminhos para a mesma função (/api/v1/user, /mobile/user, /graphql, /internal/user) e compare AuthN

**Categoria:** Metodologia e inventário

**Princípio e por que importa.** Mesma feature, múltiplas portas. A porta /internal ou /mobile costuma ter AuthN mais fraca. O teste é diferencial de AuthN/AuthZ entre aliases funcionais. 483/484/517 são casos. Esta é a regra geral de enumerar aliases funcionais antes de fuzz.

**Quando se aplica.** No recon após achar o primeiro endpoint de user/order.

**Como validar em alvo autorizado ou laboratório.** 1) A partir do JS/tráfego, liste aliases. 2) Chame cada um com e sem auth. 3) Compare. 4) Explore o mais fraco. 5) Respeite escopo de /internal.

**Exemplo hipotético.** Hipótese: /api/v1/user exige Bearer; /internal/user devolve o mesmo JSON sem auth no lab.

**Evidência e critério de sucesso.** A matriz path×AuthN.

**Armadilha e falso positivo.** /internal fora do wildcard não conta.

**Fonte no X.** [@NitinGavhane_ — 27/08/2026 — post](https://x.com/NitinGavhane_/status/2093061190520021393)

*Resumo fiel do post:* @NitinGavhane_ (Day 6/999): não pare no endpoint. Ache todo jeito de chegar à mesma funcionalidade — /api/v1/user, /api/v2/user, /mobile/user, /graphql, /internal/user — e compare requisitos de autenticação…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 539. URL com versão duplicada (/api/v1/report-v2) é red flag de patch emergencial

**Categoria:** Metodologia e inventário

**Princípio e por que importa.** Naming estranho marca dívida de segurança. O patch rápido pode ter AuthZ incompleta ou deixar o /report antigo vivo. 483 é v3→v1 genérico. Esta é o padrão ortográfico de patch (v1 + -v2 no recurso).

**Quando se aplica.** Quando o path mistura /v1/ com sufixo -v2/-new/-fixed.

**Como validar em alvo autorizado ou laboratório.** 1) Inventarie paths híbridos. 2) Compare com a versão 'limpa'. 3) Teste AuthZ A/B. 4) Priorize o híbrido. 5) Evidência mínima.

**Exemplo hipotético.** Hipótese: /api/v1/report ainda tem BOLA; /api/v1/report-v2 corrigiu só parte dos campos.

**Evidência e critério de sucesso.** Os dois paths e a diferença de AuthZ.

**Armadilha e falso positivo.** Nome estranho ≠ bug. Sem demonstração, é só priorização.

**Fonte no X.** [@InonShkedy — 14/06/2023 — post](https://x.com/InonShkedy/status/1668835034751442944)

*Resumo fiel do post:* @InonShkedy (API Tip 14/30): /api/v1/report-v2 == RED FLAG. Versão mencionada duas vezes/em partes não-padrão sugere EP criado como patch de bug crítico antes do time estar pronto para um v2 real.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 542. Versão em outro idioma pode falar com outra API — teste o locale/idioma

**Categoria:** Metodologia e inventário

**Princípio e por que importa.** i18n routing às vezes aponta para backends legados. Mudar Accept-Language/locale muda a superfície. 479 sibling host; 483 versão path. Esta é locale/idioma como seletor de backend.

**Quando se aplica.** Quando há /es/ /fr/ ou seletor de idioma.

**Como validar em alvo autorizado ou laboratório.** 1) Repita o fluxo na UI em outro idioma. 2) Compare hosts/paths no proxy. 3) Teste AuthZ no backend diferente. 4) Contas suas. 5) Evidência da diferença.

**Exemplo hipotético.** Hipótese: /en/api/v3/orders endurecido; /es/api/v1/orders com BOLA.

**Evidência e critério de sucesso.** Os dois locales e a diferença.

**Armadilha e falso positivo.** CDN de assets por idioma ≠ API diferente. Confirme o JSON.

**Fonte no X.** [@InonShkedy — 10/06/2023 — post](https://x.com/InonShkedy/status/1667519935533268994)

*Resumo fiel do post:* @InonShkedy (API Tip 10/30): sites antigos usam APIs diferentes por idioma. Teste se a versão em espanhol usa outras APIs — pode expor outras vulnerabilidades.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 549. v1 vs v2: Rate Limit, AuthN e AuthZ frequentemente diferem — não assuma paridade

**Categoria:** Metodologia e inventário

**Princípio e por que importa.** Paridade de contrato ≠ paridade de controles. Checklist explícito Rate/AuthN/AuthZ por versão. 483 diz 'versões antigas têm menos controle' (tese geral). Esta nomeia as três classes de mecanismo a comparar.

**Quando se aplica.** Quando coexistirem /v1 e /v2.

**Como validar em alvo autorizado ou laboratório.** 1) Matriz versão × (rate, MFA, BOLA). 2) Conta A. 3) Evidência da célula fraca. 4) Relate. 5) Sem flood.

**Exemplo hipotético.** Hipótese: /v2/login tem MFA+rate; /v1/login só senha sem rate.

**Evidência e critério de sucesso.** A matriz.

**Armadilha e falso positivo.** Sobreposição parcial com 483 — manter cross-ref; não fundir.

**Fonte no X.** [@InonShkedy — 29/06/2023 — post](https://x.com/InonShkedy/status/1674266315568082944)

*Resumo fiel do post:* @InonShkedy (API Tip 29/30): versões diferentes expõem vulnerabilidades diferentes. Não assuma que api/v1 e /api/v2 implementam os mesmos mecanismos — Rate Limiting, AuthN, AuthZ costumam diferir.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 569. Param Miner: priorize auth pages, estáticas, redirects, APIs e erros — pule assets isolados

**Categoria:** Metodologia e inventário

**Princípio e por que importa.** Custo de descoberta de parâmetros ocultos só vale onde há reflexão/cache/AuthZ. Asset puro raramente paga. 402 diz para não começar na homepage. Esta dá a allowlist/denylist operacional de onde minerar.

**Quando se aplica.** Ao configurar Param Miner no alvo.

**Como validar em alvo autorizado ou laboratório.** 1) Marque as classes prioritárias. 2) Desligue em /static/*.png etc. 3) Investigue hits. 4) Evidência se houver impacto. 5) Rate baixo.

**Exemplo hipotético.** Hipótese: miner em /login acha X-Original-URL refletido; em /logo.png, zero sinal útil.

**Evidência e critério de sucesso.** Hit útil vs ruído.

**Armadilha e falso positivo.** Miner agressivo pode ser OOS — respeite o programa.

**Fonte no X.** [@ElijahSava15849 — 19/07/2025 — post](https://x.com/ElijahSava15849/status/1946625598148727068)

*Resumo fiel do post:* @ElijahSava15849: When it's smart to use param miner: Authentication pages; Static pages (cache poisoning); Pages with redirect; APIs; Error pages. Unnecessary: Assets (images, single files).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 571. White-box: estude as dangerous functions da linguagem (Java/.NET/PHP/Ruby) antes de ler o código

**Categoria:** Metodologia e inventário

**Princípio e por que importa.** SINK knowledge > grep cego. Listas de funções perigosas aceleram code review autorizado. Substitui Host-reset (colisão com 056). Lacuna de metodologia white-box no volume recente.

**Quando se aplica.** Quando o programa entrega código ou você tem acesso white-box.

**Como validar em alvo autorizado ou laboratório.** 1) Pegue a lista da linguagem. 2) Busque sinks no repo. 3) Trace a source. 4) Prove com PoC mínimo. 5) Sem exfiltrar segredos do repo além do report.

**Exemplo hipotético.** Hipótese: Runtime.exec / pickle.loads / unserialize aparecem em handlers de upload.

**Evidência e critério de sucesso.** Snippet + PoC lab.

**Armadilha e falso positivo.** Listas mudam — confirme a API atual da linguagem.

**Fonte no X.** [@InonShkedy — 08/07/2021 — post](https://x.com/InonShkedy/status/1413129905420840961)

*Resumo fiel do post:* @InonShkedy (Tip 8/31): White-box pentest? Learn the dangerous functions of the tested language (Java/.NET/PHP/Ruby security best-practice lists).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 579. Burp HTTP History em APIs: algumas rotas só ficam interessantes depois que você entende o app

**Categoria:** Metodologia e inventário

**Princípio e por que importa.** Revisita retrospectiva do histórico > crawler inicial. O significado do path muda com o modelo mental. 552/538 cobrem uso+busca. Esta isola a propriedade do History: reavaliação temporal das mesmas calls.

**Quando se aplica.** Após 1–2 h de uso legítimo.

**Como validar em alvo autorizado ou laboratório.** 1) Não limpe o History. 2) Releia paths antigos com o novo mapa. 3) Priorize os que agora fazem sentido. 4) Teste AuthZ. 5) Anote.

**Exemplo hipotético.** Hipótese: /v1/settle ignorado na 1ª hora vira P1 depois de entender settlements.

**Evidência e critério de sucesso.** Nota de reavaliação + request.

**Armadilha e falso positivo.** History enorme: filtre por API host.

**Fonte no X.** [@InonShkedy — 01/06/2023 — post](https://x.com/InonShkedy/status/1664126108751609856)

*Resumo fiel do post:* @InonShkedy (API Tip 1/30): HTTP History — view all API calls since you started. Some APIs become interesting only after you understand the app.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 587. Mesmo path, outro verbo: GET protegido ≠ PUT/PATCH/DELETE/OPTIONS com a mesma AuthZ

**Categoria:** Metodologia e inventário

**Princípio e por que importa.** Controles amarrados ao verbo HTTP. Matriz método × controle revela buracos. Complementa BFLA. Distinto de trocar só o ID.

**Quando se aplica.** Quando um GET exige auth e há escrita no mesmo path.

**Como validar em alvo autorizado ou laboratório.** 1) Matriz curta de verbos no EP. 2) Conta A (e anónimo). 3) Célula fraca = evidência. 4) Sem DELETE destrutivo em prod. 5) Relate.

**Exemplo hipotético.** Hipótese: GET /admin/users 401; DELETE /admin/users/B com token user = 204.

**Evidência e critério de sucesso.** A matriz.

**Armadilha e falso positivo.** OPTIONS liberado só para CORS preflight pode ser esperado.

**Fonte no X.** [@NitinGavhane_ — 05/09/2026 — post](https://x.com/NitinGavhane_/status/2096324126889878015)

*Resumo fiel do post:* @NitinGavhane_ (Day 15/999): Test HTTP method inconsistencies — endpoint protected for GET may differ on POST/PUT/PATCH/DELETE/OPTIONS. Compare AuthN/AuthZ/validation/response/CSRF/rate.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 590. Foque features niche fora do dashboard principal — menos pentest prévio, menos hardening

**Categoria:** Metodologia e inventário

**Princípio e por que importa.** Superfície longa e obscura > feature flagship já batida por dezenas de hunters. Complementa 402 (não homepage) e 552 (uso legítimo). Esta é a regra de seleção de feature.

**Quando se aplica.** Quando o dashboard principal já está saturado de reports.

**Como validar em alvo autorizado ou laboratório.** 1) Liste menus secundários/settings avançados. 2) Priorize. 3) Mapeie EPs. 4) AuthZ/BL. 5) Evidência.

**Exemplo hipotético.** Hipótese: 'Legacy CSV import' no submenu Admin → BOLA no job.

**Evidência e critério de sucesso.** O caminho na UI + bug.

**Armadilha e falso positivo.** Niche sem impacto ainda é low.

**Fonte no X.** [@InonShkedy — 30/07/2021 — post](https://x.com/InonShkedy/status/1421088668555653121)

*Resumo fiel do post:* @InonShkedy (TIP 30/31): Always focus on the most niche features hidden from the main dashboard — less likely covered in pentest; developers invest less time securing them.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Metodologia e evidência

### 503. ATO via SCIM provisioning em contas existentes: leia o report público antes de reinventar a cadeia

**Categoria:** Metodologia e evidência

**Princípio e por que importa.** SCIM que atualiza identidade de contas já existentes (e-mail, externalId, active) sem verificação da vítima vira ATO. A metodologia é estudar disclosures públicos da classe antes de caçar no seu alvo — não copiar o exploit às cegas. 501/502 são técnicas concretas de path e externalId. Esta é a decisão metodológica: report divulgado de ATO-via-SCIM como mapa de hipóteses, sem inventar passos ausentes no tweet.

**Quando se aplica.** Quando o alvo tem SCIM/IdP sync e você quer hipóteses de ATO sem chute.

**Como validar em alvo autorizado ou laboratório.** 1) Abra o report público citado. 2) Extraia a fronteira (o que o SCIM podia alterar sem step-up). 3) No seu alvo, teste só equivalentes autorizados com contas suas. 4) Não reproduza contra contas de terceiros. 5) Cite o disclosure como inspiração, não como PoC colado.

**Exemplo hipotético.** Hipótese: após ler o H1 3178999, você testa se o SCIM da sua org lab altera e-mail de um user existente sem confirmação — só users seus.

**Evidência e critério de sucesso.** O trecho do report que sustenta a hipótese e o teste A/B no seu lab.

**Armadilha e falso positivo.** Tweet é só título+link. Sem o report aberto, não invente a cadeia. Se o report estiver paywalled/redacted, pare no que for público.

**Fonte no X.** [@bountywriteups — 17/07/2025 — post](https://x.com/bountywriteups/status/1945864932005687759)

*Resumo fiel do post:* @bountywriteups: 'Account takeover of existing HackerOne accounts through SCIM provisioning' com link ao report HackerOne 3178999.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 546. Dispare erros detalhados: array no lugar de primitivo, Unicode no método, URL sem ://

**Categoria:** Metodologia e evidência

**Princípio e por que importa.** Parsers que quebram devolvem stack/paths/versão. Oráculo de informação para o resto do teste. Metodologia de trigger de erro, não um CVE. Distinto de verbose GraphQL errors genéricos.

**Quando se aplica.** Em APIs JSON pouco documentadas.

**Como validar em alvo autorizado ou laboratório.** 1) Em endpoint seu, altere um campo para array. 2) Observe stack. 3) Pare no mínimo. 4) Use a info para mapear. 5) Não faça DoS com strings enormes.

**Exemplo hipotético.** Hipótese: age=[21] devolve stacktrace com /app/models/User.php e versão do framework.

**Evidência e critério de sucesso.** O erro e o dado útil (redigido se necessário).

**Armadilha e falso positivo.** Flood de erros pode ser OOS. Um/dois payloads bastam.

**Fonte no X.** [@InonShkedy — 27/07/2021 — post](https://x.com/InonShkedy/status/1420032891283775495)

*Resumo fiel do post:* @InonShkedy (TIP 27/31): ache detailed errors — envie array no lugar de primitivo; Unicode no método HTTP; string Unicode longa; se a API recebe URL, remova o semicolon (http//).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 558. Além do token de reset: injete URL de callback em perfil/org/ticket/invite — e-mails/PDF/CRM podem fetchar

**Categoria:** Metodologia e evidência

**Princípio e por que importa.** Second-order fetch: dado seu vira URL processada por worker interno (PDF, CRM). OOB prova o processador. 516 second-order XSS; 071 blind. Esta é OOB via campos que alimentam pipelines de e-mail/PDF/CRM após reset/fluxo.

**Quando se aplica.** Quando há rich text/nome de org em fluxos que geram artefatos.

**Como validar em alvo autorizado ou laboratório.** 1) Callback único seu. 2) Plante em campo autorizado. 3) Dispare o fluxo (export/PDF/ticket). 4) Hit = processador. 5) Sem dados de terceiros.

**Exemplo hipotético.** Hipótese: nome da org = https://canario.lab/x; o PDF de fatura gera hit no canário.

**Evidência e critério de sucesso.** O hit e o campo plantado.

**Armadilha e falso positivo.** Não use isso para SSRF interno sem canário primeiro (541).

**Fonte no X.** [@Secuaudit — 08/06/2026 — post](https://x.com/Secuaudit/status/2063992461102391612)

*Resumo fiel do post:* @Secuaudit: achou password reset? Não pare no token leak. Injete URL de callback em profile, org names, support tickets ou invitations. Sistemas geram e-mails/PDFs/CRM/dashboards que renderizam depois — callback revela paths internos.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 585. Smuggling no triage: Turbo Intruder + Collaborator domain facilita a prova OOB

**Categoria:** Metodologia e evidência

**Princípio e por que importa.** Smuggling precisa de evidência reproduzível. OOB via Collaborator no mesmo script reduz FP de timing. Metodologia/ferramenta para evidenciar smuggling (já coberto como classe). Esta é o ganho de evidência OOB no Intruder.

**Quando se aplica.** Ao montar PoC de request smuggling para report.

**Como validar em alvo autorizado ou laboratório.** 1) Use o gerador Collaborator no script. 2) Prove o desync com hit OOB. 3) Evidência mínima. 4) Sem afetar outros usuários. 5) Documente versões.

**Exemplo hipotético.** Hipótese: payload smuggle gera DNS/HTTP no Collaborator de forma estável.

**Evidência e critério de sucesso.** Hit OOB + script.

**Armadilha e falso positivo.** Ferramenta ≠ vulnerabilidade. Só use se houver hipótese real.

**Fonte no X.** [@albinowax — 14/04/2025 — post](https://x.com/albinowax/status/1911740800364392493)

*Resumo fiel do post:* @albinowax: Turbo Intruder v1.54 adds collaborator domains via api.collaborator().defaultPayloadGenerator().generatePayload() — easier HTTP request smuggling reports through triage.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 598. Pare de testar EP isolado: pense em cadeias (IDOR→ID, OR→OAuth, JWT fraco→sessão)

**Categoria:** Metodologia e evidência

**Princípio e por que importa.** Impacto reportável muitas vezes é composição. Low+Low vira High na cadeia. Metodologia de encadeamento; não duplica cada elo já coberto.

**Quando se aplica.** Quando há vários lows no mesmo alvo.

**Como validar em alvo autorizado ou laboratório.** 1) Liste findings baixos. 2) Pergunte se um alimenta o outro. 3) Prove a cadeia no lab. 4) Reporte o conjunto. 5) Sem exagerar.

**Exemplo hipotético.** Hipótese: OR no redirect_uri + client in-scope = roubo de code OAuth da conta A.

**Evidência e critério de sucesso.** A cadeia completa.

**Armadilha e falso positivo.** Não force cadeias fictícias — cada elo precisa funcionar.

**Fonte no X.** [@whotfbunny — 22/07/2026 — post](https://x.com/whotfbunny/status/2080018357676614049)

*Resumo fiel do post:* @whotfbunny: Stop testing endpoints in isolation. Think in attack chains — IDOR→user id disclosure; Open Redirect→OAuth abuse; weak JWT→authentication bypass.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Controle de acesso e IDOR

### 513. Export CSV como superfície de IDOR/data breach — estude o case público antes de caçar o seu

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** Exports agregam muitos objetos num ficheiro. Se o job de export autoriza mal o filtro (user_id, org_id), um CSV vira breach. A classe é BOLA no job de export, não no GET unitário. Substitui mutation BAC já na 042. Distinto de Formula Injection (510): aqui o bug é AuthZ do export, não fórmula.

**Quando se aplica.** Quando há Export/Download CSV de listagens multi-tenant.

**Como validar em alvo autorizado ou laboratório.** 1) Leia o case público citado. 2) No seu alvo, dispare export da conta A pedindo filtro da conta B. 3) Se o CSV trouxer linhas de B, evidência mínima e apague o ficheiro. 4) Não exfiltre base inteira. 5) Cite o write-up como inspiração.

**Exemplo hipotético.** Hipótese: POST /exports {"org_id":B} com token A gera CSV com trades da B — poucas linhas bastam.

**Evidência e critério de sucesso.** O job, o CSV redigido e as contas A/B.

**Armadilha e falso positivo.** Tweet é título+link. Abra o artigo antes de inventar a cadeia.

**Fonte no X.** [@bountywriteups — 27/01/2026 — post](https://x.com/bountywriteups/status/2016143609204986167)

*Resumo fiel do post:* @bountywriteups: 'When Export CSV Becomes a Data Breach: A Case Study of a IDOR in a Crypto Platform' com link ao write-up.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 515. Pare de testar IDOR só em GET — o dinheiro está em PATCH/PUT/DELETE e mutations

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** Assimetria read vs write: listagens 403 e update 200 no mesmo id. A priorização do teste deve inverter a intuição do scanner (que ama GET). 030 (troca de verbo) e 482 (body/header) são táticos. Esta é a meta-regra: priorizar write/mutation para IDOR.

**Quando se aplica.** Quando GETs estão endurecidos e você ainda não testou writes no mesmo objeto.

**Como validar em alvo autorizado ou laboratório.** 1) Pegue um objeto A/B. 2) GET cross-account (pode 403). 3) PATCH/DELETE cross-account no mesmo id. 4) Relate o write que passou. 5) Reverta mudanças.

**Exemplo hipotético.** Hipótese: GET /orders/B → 403; PATCH /orders/B {"note":"x"} com token A → 200.

**Evidência e critério de sucesso.** GET vs PATCH no mesmo id.

**Armadilha e falso positivo.** Write destrutivo em objeto de terceiros é inaceitável — use só B seu.

**Fonte no X.** [@whotfbunny — 15/07/2026 — post](https://x.com/whotfbunny/status/2077323249130623153)

*Resumo fiel do post:* @whotfbunny: stop testing IDOR only on GET. O valor está em mutations que mudam estado — PATCH/PUT/DELETE e especialmente GraphQL mutations. Devs trancam read e esquecem o mesmo check no write.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 527. Re-teste AuthZ depois de mudar role/estado da conta — o token antigo pode conservar poder

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** Revogação/atualização de papel pode não invalidar sessões/JWT já emitidos. O teste é: demote + replay do token antigo. 459 é revogação após XSS. Esta é revogação/atualização de role vs token ainda válido.

**Quando se aplica.** Quando você pode promover/demotar em lab ou mudar team membership.

**Como validar em alvo autorizado ou laboratório.** 1) Token da conta A como admin lab. 2) Demote A. 3) Reuse do token antigo numa ação admin. 4) Se passar, relate session/authorization lag. 5) Só em tenant seu.

**Exemplo hipotético.** Hipótese: após demote, o JWT antigo ainda chama mutation adminDelete na org lab.

**Evidência e critério de sucesso.** Timestamps de demote e do request privilegiado.

**Armadilha e falso positivo.** Cache curto pode ser aceitável pela política — meça a janela.

**Fonte no X.** [@NitinGavhane_ — 06/09/2026 — post](https://x.com/NitinGavhane_/status/2096681196021567700)

*Resumo fiel do post:* @NitinGavhane_ (Day 16/999): teste access control após mudar roles ou account state. Não teste AuthZ só logo após o login. Crie cenário legítimo e observe quando permissões mudam (User→Admin, Team…).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 531. BOLA: compare tamanhos de resposta, não só corpos — tamanhos iguais sugerem AuthZ ok

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** Oráculo de tamanho acelera triagem A/B: diferenças grandes sugerem conteúdo distinto (possível BOLA); tamanhos idênticos sugerem a mesma mensagem de erro/empty. Não substitui inspeção do corpo no candidato positivo. Heurística de triagem distinta de trocar o ID (029/471/482). Mecanismo: oráculo de tamanho, não o canal do ID.

**Quando se aplica.** Quando há muitos endpoints com IDs e pouco tempo.

**Como validar em alvo autorizado ou laboratório.** 1) Contas A/B. 2) Mesmo path com id A e id B. 3) Compare Content-Length/size. 4) Só inspecione corpos quando sizes diferirem. 5) Um par basta.

**Exemplo hipotético.** Hipótese: /orders/A e /orders/B com token A têm o mesmo size 42 → provavelmente 403 idêntico; /invoices/B tem size bem maior → inspecione.

**Evidência e critério de sucesso.** Tabela id×size e o corpo do candidato.

**Armadilha e falso positivo.** Compressão e timestamps mudam size. Use o mesmo Accept-Encoding e ignore campos voláteis.

**Fonte no X.** [@InonShkedy — 28/06/2023 — post](https://x.com/InonShkedy/status/1673908088162713608)

*Resumo fiel do post:* @InonShkedy (API Tip 28/30): economize tempo comparando tamanhos de resposta. Dois calls com IDs diferentes e mesmo size? EP provavelmente não vulnerável.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 533. BOLA: IDs em cookies — remova cookies não-AuthN; se a API erra, ela lia o cookie

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** Cookies além da sessão (report_id, org_id) são identificadores opacos. Remoção diferencial prova dependência; troca A/B prova BOLA. 482 prioriza body/header; 534 (JSON encoded cookie) é formato. Esta é a prova de dependência por remoção de cookie.

**Quando se aplica.** Quando o Set-Cookie traz ids de objeto além do session.

**Como validar em alvo autorizado ou laboratório.** 1) Capture o request. 2) Remova cookies não-AuthN um a um. 3) Se erro, anote o cookie. 4) Troque o valor para o da conta B. 5) Contas suas.

**Exemplo hipotético.** Hipótese: sem cookie report_id → 400; com report_id da B → 200 do relatório B.

**Evidência e critério de sucesso.** Remoção + troca A/B.

**Armadilha e falso positivo.** Cookie de preferência UI não é BOLA. Precisa de objeto sensível.

**Fonte no X.** [@InonShkedy — 25/06/2023 — post](https://x.com/InonShkedy/status/1673157430472048640)

*Resumo fiel do post:* @InonShkedy (API Tip 26/30): procure IDs em cookies. Se remover cookies (exceto sessão/AuthN) e a API retornar erro, boa chance de ela buscar algo pelo valor do cookie — potencial BOLA.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 534. JSON URL-encoded em cookie (%7B%22report_id%22...) tende a ser BOLA mais frágil

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** Estado de objeto no cookie client-side é trust boundary invertida. Decode→troca id→encode é o procedimento. 533 prova dependência do cookie. Esta é o formato específico (JSON percent-encoded) e a manipulação.

**Quando se aplica.** Quando Burp mostra cookie com %7B%22.

**Como validar em alvo autorizado ou laboratório.** 1) Decode URL. 2) Altere o id para o da conta B. 3) Re-encode. 4) Evidência mínima. 5) Sem cookie de terceiros.

**Exemplo hipotético.** Hipótese: cookie {"report_id":111} da A; com 222 da B o PDF da B baixa.

**Evidência e critério de sucesso.** Cookie antes/depois e o objeto.

**Armadilha e falso positivo.** Assinatura HMAC no cookie quebra a troca — aí não é BOLA simples.

**Fonte no X.** [@InonShkedy — 19/06/2023 — post](https://x.com/InonShkedy/status/1670652994130411520)

*Resumo fiel do post:* @InonShkedy (API Tip 19/30): procure JSON encoded em cookies (ex. %7B%22report_id%22%3A111%7D); tendem a ser mais vulneráveis. Decode/encode para manipular.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 543. Registo/forgot-password com e-mail existente pode devolver o user id — mapa e-mail→ID

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** Oráculos de enumeração que vazam o identificador interno. Depois o ID alimenta BOLA. 471 é dualidade GUID/número. Esta é leak do ID via erros de registo/reset (não o formato do parâmetro).

**Quando se aplica.** Quando signup/forgot devolve JSON verboso.

**Como validar em alvo autorizado ou laboratório.** 1) Só com e-mails seus (A e B). 2) Observe se o erro inclui id. 3) Use o id no teste BOLA. 4) Não enumere e-mails de terceiros. 5) Relate o leak + impacto.

**Exemplo hipotético.** Hipótese: POST /register email=B@lab → {"error":"exists","id":42}; GET /users/42 com token A → 200.

**Evidência e critério de sucesso.** O erro com id e o BOLA.

**Armadilha e falso positivo.** Enumeração massiva de e-mails viola ética/política.

**Fonte no X.** [@InonShkedy — 09/06/2023 — post](https://x.com/InonShkedy/status/1667013999324536833)

*Resumo fiel do post:* @InonShkedy (API Tip 9/10): além de GUID→numérico, registre com e-mail de usuário existente — a API pode devolver 'user exists' com o ID; repita no forgot-password.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 559. Transferência de ownership em apps B2B: o fluxo de mudança de dono costuma ser BOLA

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** Mudar o dono é um write AuthZ especial: o backend valida se A pode ler o objeto, mas esquece de validar se A pode reatribuir a B (ou se B está na mesma org). 555 cobre invite/membership; esta isola o verbo transfer/change ownership do objeto (não do membro).

**Quando se aplica.** Quando há 'Transfer ownership', 'Reassign', 'Change owner' em tickets/docs/projetos.

**Como validar em alvo autorizado ou laboratório.** 1) Objeto da conta A. 2) Com token A, aponte o novo owner para a conta B (sua). 3) Se B virar dono, evidência. 4) Teste também ownership para user de outra org. 5) Contas suas apenas.

**Exemplo hipotético.** Hipótese: POST /docs/42/transfer {"owner_id":B} com token A (não-admin) move o doc para B.

**Evidência e critério de sucesso.** Request/response e o estado do objeto nas duas contas.

**Armadilha e falso positivo.** Admin intencional que pode reassign não é bug. Impacto = papel inadequado.

**Fonte no X.** [@InonShkedy — 04/06/2023 — post](https://x.com/InonShkedy/status/1665259739117154304)

*Resumo fiel do post:* @InonShkedy (API Tip 4/30): many modern B2B apps allow you to change the ownership of objects; these flows tend to be vulnerable to IDOR/BOLA.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 575. Checklist BOLA: body/header, IDs numéricos, objetos shared-by-design, multi-ID, /v0 e export

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** Heurística de onde o AuthZ costuma falhar. Shared-by-design e multi-ID são classes aparte do IDOR simples de path. 482 prioriza só body/header. Esta é a checklist completa (shared, multi-ID, versão, export).

**Quando se aplica.** Ao montar a fila de testes BOLA do dia.

**Como validar em alvo autorizado ou laboratório.** 1) Marque EPs de cada classe. 2) Contas A/B. 3) Um teste por classe. 4) Evidência mínima. 5) Cross-ref 482/532.

**Exemplo hipotético.** Hipótese: /chats/A/message/B_id com token A lê mensagem de outro chat.

**Evidência e critério de sucesso.** O objeto shared.

**Armadilha e falso positivo.** Não fundir com 482 — manter cross-ref KEEP_DISTINCT.

**Fonte no X.** [@InonShkedy — 07/06/2023 — post](https://x.com/InonShkedy/status/1666317804335685640)

*Resumo fiel do post:* @InonShkedy (API Tip 7/30): Hunting BOLA/IDOR? focus: IDs in Body/Headers; Numeric IDs; Shared by-design objects (/chats/11/message/21); EPs with multiple IDs; Old API versions; Export features.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 586. Paginação como BOLA: page/offset/limit/cursor e filtro por user_id alheio

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** List endpoints com AuthZ fraca vazam objetos via janela de paginação, não só via /id. Distinto de BOLA de objeto único. Mecanismo: janela/cursor/filtro da lista.

**Quando se aplica.** Em /items?page= /feed?cursor=.

**Como validar em alvo autorizado ou laboratório.** 1) Contas A/B. 2) Manipule page/limit/cursor/filter. 3) Se objeto B aparecer, evidência mínima. 4) Sem dump. 5) Relate o parâmetro.

**Exemplo hipotético.** Hipótese: ?user_id=B na listagem com token A devolve itens de B.

**Evidência e critério de sucesso.** Item de B na lista.

**Armadilha e falso positivo.** Lista pública intencional ≠ bug.

**Fonte no X.** [@NitinGavhane_ — 30/09/2026 — post](https://x.com/NitinGavhane_/status/2105213333385474375)

*Resumo fiel do post:* @NitinGavhane_ (Day 38/999): Test API pagination for authorization flaws — page/offset, limit increases, cursor reuse, filtering by another user's ID, deleted/hidden records.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 592. Impersonate user cross-org: admin da org A impersona usuário da org B → ATO

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** Impersonation sem checagem de tenant. O privilégio 'admin' é local; o alvo é global. 559 ownership; 555 invites. Esta é impersonation cross-tenant.

**Quando se aplica.** Quando há 'Login as user' / impersonate in-scope.

**Como validar em alvo autorizado ou laboratório.** 1) Orgs A/B suas. 2) Admin A chama impersonate no user B. 3) Se sessão B, evidência. 4) Sem alvos reais. 5) Relate.

**Exemplo hipotético.** Hipótese: POST /impersonate {"user_id":B} com admin A devolve token de B.

**Evidência e critério de sucesso.** Token/sessão resultante.

**Armadilha e falso positivo.** Impersonate dentro da mesma org pode ser feature.

**Fonte no X.** [@InonShkedy — 22/07/2021 — post](https://x.com/InonShkedy/status/1418059170469777411)

*Resumo fiel do post:* @InonShkedy (TIP 21/31): B2B impersonate_user — create org admin; learn the API; try to delegate to a user from a different org; may lead to full ATO.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 597. Isolamento multi-tenant: User→Team→Org→Tenant→Resource — AuthZ não termina no user_id

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** BOLA cross-tenant é outra dimensão que BOLA cross-user. O objeto pode ser 'seu' na UI e de outro tenant no ID. 592 cross-org impersonate; 555 org invites. Esta é a matriz hierárquica de isolamento SaaS.

**Quando se aplica.** Em alvos SaaS multi-tenant.

**Como validar em alvo autorizado ou laboratório.** 1) Dois tenants seus. 2) Troque IDs de resource entre tenants. 3) Evidência se cruzar. 4) Sem dados de clientes. 5) Relate o nível que falhou.

**Exemplo hipotético.** Hipótese: /tenants/T1/reports/R_from_T2 com token T1 = 200.

**Evidência e critério de sucesso.** IDs e response.

**Armadilha e falso positivo.** Shared resources intencionais (marketplace) ≠ falha.

**Fonte no X.** [@NitinGavhane_ — 10/09/2026 — post](https://x.com/NitinGavhane_/status/2098119971222221016)

*Resumo fiel do post:* @NitinGavhane_ (Day 19/999): Test multi-tenant isolation. Don't assume authorization ends at the user level. Hierarchy User→Team→Org→Tenant→Resource. Two test tenants.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 599. Download/preview/export esquecidos: /download?id= /preview/ /file/ com AuthZ fraca

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** Leitura do ficheiro é outro EP que o upload. AuthZ do storage path costuma ser mais fraca. 532 export BOPLA; 545 upload XSS. Esta é AuthZ do canal de download/preview.

**Quando se aplica.** Após upload bem-sucedido na conta A.

**Como validar em alvo autorizado ou laboratório.** 1) Upload A. 2) Com token B, acesse /download|/preview do id A. 3) Se servir, evidência. 4) Sem ficheiros de terceiros. 5) Relate.

**Exemplo hipotético.** Hipótese: /preview/FILE_A com token B devolve o conteúdo.

**Evidência e critério de sucesso.** Os dois tokens e o ficheiro canário.

**Armadilha e falso positivo.** Links signed intencionalmente públicos ≠ bug — veja TTL/escopo.

**Fonte no X.** [@NitinGavhane_ — 23/09/2026 — post](https://x.com/NitinGavhane_/status/2102695826195657202)

*Resumo fiel do post:* @NitinGavhane_ (Day 31/999): Test file download and preview endpoints — upload gets attention; download is forgotten. /download?id= /file/ /preview/ /export/ — compare access with your test accounts.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 600. Pergunte 'posso este objeto?', não só 'posso este endpoint?' — AuthZ no nível do objeto

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** Presença de AuthN no EP ≠ AuthZ por objeto. A pergunta correta é ownership/membership do recurso. Fecha o volume 501–600 com o framing BOLA canónico, distinto das heurísticas 575/482.

**Quando se aplica.** Em qualquer API com IDs de objeto.

**Como validar em alvo autorizado ou laboratório.** 1) Mapa de objetos A/B. 2) Trocas cruzadas. 3) Evidência num objeto. 4) Sem varredura. 5) Relate o objeto.

**Exemplo hipotético.** Hipótese: GET /orders/{id_B} com token A = 200 (endpoint 'protegido' por login).

**Evidência e critério de sucesso.** A/B e o pedido.

**Armadilha e falso positivo.** Não declare 1000 distintas só com esta ficha — dedup global continua obrigatório.

**Fonte no X.** [@NitinGavhane_ — 21/09/2026 — post](https://x.com/NitinGavhane_/status/2102151475682222409)

*Resumo fiel do post:* @NitinGavhane_ (Day 30/999): Test API authorization at the object level. Mistake: 'Can I access this endpoint?' Ask: 'Can I access this specific object?' Two accounts; map objects; test across.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## APIs e GraphQL

### 501. SCIM: %55 no path (/ %55sers) pode furar AuthN que bloqueia /Users

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** Filtros de AuthN que casam o literal '/Users' (ou denylist de segmentos) falham quando o path é percent-encoded de forma que o servidor normaliza depois do check. A fronteira é a ordem decode→authorize. Distinto de BOLA em body (482) e de versões de API (483). Mecanismo: path normalization / encoding case no segmento SCIM Users.

**Quando se aplica.** Quando há SCIM in-scope (/scim/v2/...) e /Users exige auth.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme SCIM no escopo. 2) Com sessão anônima ou token fraco, peça /Users (espere 401). 3) Repita com variantes de encoding do segmento (ex. %55sers) só contra objetos seus. 4) Se 200 com JSON SCIM, relate bypass de AuthN. 5) Não enumere a base inteira.

**Exemplo hipotético.** Hipótese: /scim/v2/org1/Users/me → 401; /scim/v2/org1/%55sers/me → 200 com o userName da conta A.

**Evidência e critério de sucesso.** Os dois paths, status e o trecho SCIM da conta A.

**Armadilha e falso positivo.** Encoding agressivo fora do lab pode bater WAF. Evidência mínima. Confirme que não é só 404 disfarçado.

**Fonte no X.** [@ethical_h4ck3r_ — 17/09/2026 — post](https://x.com/ethical_h4ck3r_/status/2100505037256409454)

*Resumo fiel do post:* @ethical_h4ck3r_ (crédito @Bl4ckSec): normalização de path — encoding de U como %55 bypassou autenticação. GET /scim/v2/{org}/%55sers/{user_id}: /Users → 401; /%55sers → 200 com o objeto SCIM do user.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 502. SCIM externalId:'1' no POST /Users pode provisionar conta ligada ao admin (padrão Grafana)

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** Quando o servidor mapeia externalId do SCIM para uid interno, colidir com o uid privilegiado (1) vira impersonação/admin no provisionamento. A falha é de binding IdP→uid, não de senha. Novo eixo SCIM (lacuna 001–500). Distinto do path encoding (501): aqui o AuthZ do token SCIM é válido; o bug é a colisão de identificador externo.

**Quando se aplica.** Quando o alvo expõe SCIM com token de provisioning (lab/autorizado) e aceita externalId arbitrário.

**Como validar em alvo autorizado ou laboratório.** 1) Só com token SCIM que a política autoriza (sua org de teste). 2) POST User com externalId canário não privilegiado primeiro. 3) Se o modelo ligar externalId→uid, teste valor '1' só em instância lab. 4) Evidência: role/uid resultante na conta provisionada sua. 5) Não provisione users em tenants de produção alheios.

**Exemplo hipotético.** Hipótese: em Grafana de lab com SCIM on, POST com externalId:"1" cria user mapeado ao uid 1; você demonstra e remove.

**Evidência e critério de sucesso.** O POST, o user criado e o papel/uid; cite advisory se aplicável.

**Armadilha e falso positivo.** O artigo complementar avisa conteúdo legado parcialmente gerado por IA — use o fato concreto do post (externalId→admin) e advisory públicos; não invente outros CVEs a partir do newsletter.

**Fonte no X.** [@rsgbengii — 24/05/2026 — post](https://x.com/rsgbengii/status/2058460147320492536)

*Resumo fiel do post:* @rsgbengii: SCIM está em Okta, GitLab, Grafana, GitHub Enterprise; a maioria nunca testa. POST /api/scim/v2/Users com externalId "1" deu admin no Grafana. Um request. Sem cadeia. Link newsletter kayssel issue-51.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 512. gRPC-Web no Burp: decode/encode protobuf sem schema para repetir e editar como JSON

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** gRPC-Web parece HTTP mas o corpo é protobuf. Sem decode, o hunter não troca IDs nem campos. Ferramenta que reifica o protobuf em JSON reabre BOLA/mass-assignment no mesmo canal. Lacuna gRPC prática. Distinto de GraphQL (511+): serialização binária e extensão Burp como habilitador de teste.

**Quando se aplica.** Quando o tráfego mostra application/grpc-web ou content-type protobuf em APIs in-scope.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme gRPC-Web no escopo. 2) Use extensão/decoder autorizado no seu Burp. 3) Edite IDs/campos como faria em JSON. 4) Teste AuthZ A/B. 5) Sem flood de streams.

**Exemplo hipotético.** Hipótese: GetOrder(id) em protobuf; após decode, troca id A→B e a resposta devolve o pedido B.

**Evidência e critério de sucesso.** O request decoded e a resposta cross-account.

**Armadilha e falso positivo.** Ferramenta ≠ finding. Sem demonstração AuthZ/lógica, é só recon.

**Fonte no X.** [@lu3ky13 — 28/07/2026 — post](https://x.com/lu3ky13/status/2082087899651088735)

*Resumo fiel do post:* @lu3ky13: lançou gRPC-Web Burp Repeater — decode/encode automático, edita JSON em vez de binário, sem schema, repeater completo; útil para bug bounty em APIs modernas.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 517. O mesmo objeto em REST vs GraphQL vs mobile vs v1/v2 pode ter AuthZ diferente — compare

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** Múltiplas fachadas, um modelo. A fachada menos cuidada vaza ou escreve. Consistência de AuthZ é o teste, não um endpoint isolado. 420 (desktop vs mobile XSS filter), 483 (v3→v1), 484 (multi AuthN). Esta unifica a comparação AuthZ do mesmo objeto entre fachadas.

**Quando se aplica.** Quando o app tem app mobile + web + GraphQL para o mesmo recurso.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique o objeto. 2) Leia/escreva via cada fachada com A/B. 3) Tabule status. 4) Relate a fachada fraca. 5) Um objeto basta.

**Exemplo hipotético.** Hipótese: REST /orders/B → 403; GraphQL order(id:B) → 200 com token A.

**Evidência e critério de sucesso.** A tabela fachada×status.

**Armadilha e falso positivo.** Diferença de campos (summary vs detail) sem PII/AuthZ quebrada pode ser informativo.

**Fonte no X.** [@NitinGavhane_ — 04/10/2026 — post](https://x.com/NitinGavhane_/status/2106617744674459914)

*Resumo fiel do post:* @NitinGavhane_ (Day 42/999): teste consistência de resposta entre endpoints. O mesmo objeto pode aparecer em várias APIs com regras de AuthZ diferentes. Cheque: REST vs GraphQL; mobile vs web; v1 vs v2; summary vs detail…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## GraphQL e API

### 511. GraphQL sem login ainda pode despejar PII — não pule a API só porque a UI pede auth

**Categoria:** GraphQL e API

**Princípio e por que importa.** A UI esconde o playground; o endpoint /graphql pode autorizar queries de leitura de outra forma (ou de forma nenhuma). Introspecção off não implica AuthZ on em queries nomeadas. Introspecção genérica já aparece em tips antigas; aqui o eixo é unauth data dump via GraphQL apesar da UI autenticada.

**Quando se aplica.** Quando existe /graphql e a UI redireciona a login.

**Como validar em alvo autorizado ou laboratório.** 1) Sem cookie, envie uma query mínima de um objeto público/canário. 2) Se PII vier, pare no mínimo (um registro seu ou campo mascarado). 3) Relate unauth GraphQL read. 4) Não faça dump massivo. 5) Limited disclosure: descreva sem colar PII de terceiros.

**Exemplo hipotético.** Hipótese: query { user(id:"A"){email} } sem auth devolve o e-mail da conta A de teste.

**Evidência e critério de sucesso.** A query, a ausência de auth e o campo retornado (redigido no report).

**Armadilha e falso positivo.** Dump massivo viola política e ética. Um objeto prova o bug.

**Fonte no X.** [@Assass1nmarcos — 09/07/2025 — post](https://x.com/Assass1nmarcos/status/1942867531318120514)

*Resumo fiel do post:* @Assass1nmarcos: tip — never skip GraphQL. No caso dele, sem login no web app conseguiu dump de PII (limited disclosure) sem autenticação.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 514. BOLA em GraphQL: batch de vários object IDs numa mutation — AuthZ só no primeiro?

**Categoria:** GraphQL e API

**Princípio e por que importa.** Batch/aliases podem autorizar uma vez e aplicar N IDs. É BOLA multiplicado pela unidade de operação, distinto de rate-limit batch de OTP (498). 498 = batch OTP vs rate limit. Esta = batch de IDs vs AuthZ por objeto em mutation.

**Quando se aplica.** Quando mutations aceitam listas ou aliases de update/delete.

**Como validar em alvo autorizado ou laboratório.** 1) Monte mutation com 2 IDs: A (seu) e B (seu outro user). 2) Veja se ambos mudam. 3) Evidência mínima. 4) N=2 basta. 5) Sem varrer IDs alheios.

**Exemplo hipotético.** Hipótese: deletePosts(ids:[postA,postB]) com token A apaga também postB — AuthZ só checou o primeiro.

**Evidência e critério de sucesso.** A mutation batch e os dois objetos A/B.

**Armadilha e falso positivo.** Não envie centenas de IDs. Dois objetos controlados provam.

**Fonte no X.** [@whotfbunny — 18/07/2026 — post](https://x.com/whotfbunny/status/2078412373829054706)

*Resumo fiel do post:* @whotfbunny (#25): a maioria testa BOLA trocando IDs no REST e para. Avançado: faça o mesmo em mutations GraphQL; batch vários object IDs numa mutation e veja se a API enforce AuthZ por objeto ou só valida o primeiro.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 529. Sem saber o stack server-side: fingerprint via comportamento GraphQL (tooling dedicado)

**Categoria:** GraphQL e API

**Princípio e por que importa.** Implementações GraphQL (Apollo, Hasura, Graphene…) erram de formas diferentes (erros, batch, persisted queries). Fingerprint orienta o playbook sem chutar o framework. Metodologia de recon GraphQL distinta de introspecção de schema (que lista tipos, não o engine).

**Quando se aplica.** Quando /graphql responde mas o stack é opaco.

**Como validar em alvo autorizado ou laboratório.** 1) Preferir fingerprint passivo (erros, headers, shape). 2) Se usar tool, só contra alvo autorizado. 3) Anote o engine provável. 4) Aplique testes específicos desse engine. 5) Fingerprint sozinho é recon, não bounty.

**Exemplo hipotético.** Hipótese: mensagens de erro e suporte a batch apontam Apollo Server; você então testa persisted queries e BAC nas mutations.

**Evidência e critério de sucesso.** Sinais de fingerprint e o follow-up teste.

**Armadilha e falso positivo.** Não rode scanners barulhentos. O link do post pode envelhecer — foque no método.

**Fonte no X.** [@KirollosBotros1 — 16/07/2024 — post](https://x.com/KirollosBotros1/status/1813220584009990167)

*Resumo fiel do post:* @KirollosBotros1: se não sabe o stack server-side e há GraphQL, use uma tool para identificar/fingerprint do stack (link no post).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 530. Trate GraphQL como protocolo próprio: queries, mutations, relações, aliases, introspecção, erros — não como REST

**Categoria:** GraphQL e API

**Princípio e por que importa.** O modelo mental REST (path×verbo) esconde nested AuthZ, alias batch e over-fetching. O checklist GraphQL-nativo evita falsos 'já testei a API'. Consolida 511–514/517 numa ficha-mestra de método GraphQL; não substitui as táticas específicas.

**Quando se aplica.** No início da exploração de qualquer /graphql in-scope.

**Como validar em alvo autorizado ou laboratório.** 1) Monte o checklist do post. 2) Preencha com o alvo. 3) Priorize mutations e nested AuthZ. 4) Aliases com N baixo. 5) Documente lacunas.

**Exemplo hipotético.** Hipótese: após o mapa, nested comments.post.owner.email revela PII cross-tenant — o checklist de relações apontou o caminho.

**Evidência e critério de sucesso.** O checklist preenchido e o achado derivado.

**Armadilha e falso positivo.** Checklist ≠ finding. Sem demonstração, é só plano.

**Fonte no X.** [@NitinGavhane_ — 04/09/2026 — post](https://x.com/NitinGavhane_/status/2095974791937478817)

*Resumo fiel do post:* @NitinGavhane_ (Day 14/999): teste GraphQL diferente. Não trate como REST. Mapeie queries, mutations, relações, arguments, AuthZ, introspecção, aliases, erros, nested data…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 544. GraphQL com filter: {"filter":""} pode devolver dados de outros usuários

**Categoria:** GraphQL e API

**Princípio e por que importa.** Filtro vazio interpretado como 'sem restrição' em vez de 'sem resultados'. AuthZ depende do filtro do cliente. 511 unauth dump; 514 batch BOLA. Esta é empty-filter como bypass de escopo de query.

**Quando se aplica.** Quando queries aceitam filter/where do cliente.

**Como validar em alvo autorizado ou laboratório.** 1) Query normal da conta A. 2) Repita com filter vazio. 3) Se vierem objetos B, evidência mínima. 4) Sem dump massivo. 5) Relate.

**Exemplo hipotético.** Hipótese: {orders(filter:"")} devolve pedidos de outros tenants no lab.

**Evidência e critério de sucesso.** A query e o objeto alheio (conta B sua).

**Armadilha e falso positivo.** Filter vazio que devolve só os seus não é bug.

**Fonte no X.** [@InonShkedy — 02/06/2023 — post](https://x.com/InonShkedy/status/1664489666828029952)

*Resumo fiel do post:* @InonShkedy (API Tip 2/30): GraphQL com param filter — tente valor vazio {"filter":""}; a API pode devolver dados de outros users.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 564. Grafana + ElasticSearch: se a query tem filter/filter_id, remova-o — pode vazar dados de outros users

**Categoria:** GraphQL e API

**Princípio e por que importa.** Dashboards confiam no filtro do cliente para AuthZ. Remover o filtro = query sem escopo. Substitui WCD-meta (colisão com 087). Distinto de 544 (GraphQL filter:"" genérico): aqui a superfície é Grafana→ES e o parâmetro filter_id.

**Quando se aplica.** Quando há Grafana/ES in-scope ou embutido.

**Como validar em alvo autorizado ou laboratório.** 1) Capture a query do dashboard. 2) Remova filter/filter_id. 3) Contas A/B. 4) Evidência mínima. 5) Sem dump de índice.

**Exemplo hipotético.** Hipótese: query ES sem filter_id devolve docs do tenant B.

**Evidência e critério de sucesso.** Query antes/depois.

**Armadilha e falso positivo.** Grafana fora do escopo ≠ alvo. Leia a política.

**Fonte no X.** [@InonShkedy — 11/07/2021 — post](https://x.com/InonShkedy/status/1414257809403809793)

*Resumo fiel do post:* @InonShkedy (TIP 11/31): Grafana dashboards tend to use ElasticSearch API. Often: if query contains filter/filter_id, remove it and get other users' info.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 580. GraphQL introspection ligada: {__schema{types{name}}} mapeia mutations ocultas

**Categoria:** GraphQL e API

**Princípio e por que importa.** Introspection em produção vaza o grafo. É inventário, não bug sozinho — o impacto vem das mutations sensíveis + AuthZ. 511/514/544 são abusos de query. Esta é o passo de descoberta via __schema.

**Quando se aplica.** Em /graphql /api/graphql in-scope.

**Como validar em alvo autorizado ou laboratório.** 1) Introspection mínima. 2) Liste mutations sensíveis. 3) Teste AuthZ A/B numa. 4) Sem dump massivo. 5) Relate schema+impacto.

**Exemplo hipotético.** Hipótese: mutation deleteUser aparece e aceita id da B com token A.

**Evidência e critério de sucesso.** Schema fragment + request AuthZ.

**Armadilha e falso positivo.** Introspection sozinha costuma ser low/informative.

**Fonte no X.** [@yogsec — 24/10/2026 — post](https://x.com/yogsec/status/2114163145564725290)

*Resumo fiel do post:* @yogsec: GraphQL Introspection — /graphql; payload {__schema{types{name}}}; if schema types return, enumerate queries/mutations.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Lógica de negócio, pagamentos e estados

### 510. Export CSV pode virar Formula Injection — células que começam com =/+/-/@

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Quando o app exporta campos controlados pelo usuário para CSV aberto no Excel/LibreOffice, células com =, +, -, @ viram fórmulas. O impacto clássico é no workstation de quem abre o export (admin), não XSS no browser. Substitui a tese SSRF \@ já coberta na 082. Distinto de second-order via import (516) e de IDOR em export (513): aqui o mecanismo é fórmula no cliente de planilha.

**Quando se aplica.** Quando há export CSV de dados que o usuário pode editar (nome, nota, endereço).

**Como validar em alvo autorizado ou laboratório.** 1) Na conta A, grave um campo com =HYPERLINK("https://canario.lab"). 2) Exporte CSV. 3) Abra só em lab isolado. 4) Se a fórmula avaliar, relate Formula Injection no export. 5) Não use payloads que chamam cmd em máquinas de terceiros.

**Exemplo hipotético.** Hipótese: o campo 'company' da conta A vira =HYPERLINK("https://canario.lab") no CSV; no lab a fórmula resolve o canário.

**Evidência e critério de sucesso.** O CSV exportado e a célula fórmula; screenshot do lab.

**Armadilha e falso positivo.** Muitos programas pagam pouco ou listam CSV injection como OOS/low. Não invente detalhes só do blog — o post afirma a classe.

**Fonte no X.** [@ghostlulz1337 — 19/10/2019 — post](https://x.com/ghostlulz1337/status/1185646890320314371)

*Resumo fiel do post:* @ghostlulz1337: aplicações que exportam CSV podem ser vulneráveis a CSV Injection / Formula Injection; aponta para o blog dele para mais detalhes.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 520. Persiga lógica de negócio, não só OWASP Top 10 — cupom, invite multi-tenant, preço

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Regras de negócio não têm signature de scanner. Cupom, convite, preço e estado são hipóteses que exigem duas contas e um fluxo real. Meta-priorização complementar a 485 (BOLA) e 418 (feature→teste). Lista concreta: coupon race, invite IDOR, price.

**Quando se aplica.** Em alvos e-commerce/SaaS com pricing e convites.

**Como validar em alvo autorizado ou laboratório.** 1) Liste fluxos de dinheiro/convite. 2) Modele a regra esperada. 3) Quebre a regra com evidência mínima (um centavo, um invite seu). 4) Sem fraude real. 5) Cancele pedidos de teste.

**Exemplo hipotético.** Hipótese: apply-coupon paralelo credita duas vezes na conta A; você documenta e reverte.

**Evidência e critério de sucesso.** A regra quebrada e o estado antes/depois.

**Armadilha e falso positivo.** Price manipulation sem checkout completo pode ser speculative — feche o fluxo com impacto demonstrado e limpeza.

**Fonte no X.** [@whotfbunny — 11/08/2026 — post](https://x.com/whotfbunny/status/2087273251454255578)

*Resumo fiel do post:* @whotfbunny: chase business logic, not just OWASP Top 10. Auth/XSS/SQLi todo mundo com scanner bate. O dinheiro está em fluxos que humanos desenharam errado: race em cupom; IDOR em invites multi-tenant; price manipulation…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 522. Pagamentos/assinaturas: não teste só se 'funciona' — teste se as regras (cupom, upgrade, proration) aguentam abuso

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Billing rules (stack de cupons, upgrade self-serve, trial repeat) são código de negócio. Quebrar a regra com centavos na conta A basta. 331 (cartões Stripe teste). Esta foca regras de subscription/cupom, não o PAN de teste.

**Quando se aplica.** Quando há planos, trials e cupons in-scope.

**Como validar em alvo autorizado ou laboratório.** 1) Use modo teste/sandbox se existir. 2) Aplique cupom + upgrade em combinações inesperadas na conta A. 3) Evidência de benefício indevido mínimo. 4) Cancele. 5) Não cause chargeback real.

**Exemplo hipotético.** Hipótese: cupom de 100% + upgrade mid-cycle gera crédito infinito na conta A de sandbox.

**Evidência e critério de sucesso.** Os requests e o ledger da conta A.

**Armadilha e falso positivo.** Tweet truncado. Não invente a lista completa de checks.

**Fonte no X.** [@NitinGavhane_ — 25/09/2026 — post](https://x.com/NitinGavhane_/status/2103359026025386057)

*Resumo fiel do post:* @NitinGavhane_ (Day 33/999): teste business logic em payment e subscription. Não só se o pagamento funciona — se a app enforce as regras. Investigue cupons/descontos; upgrades de subscription… (corta).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 523. Race em redeem de cupom/gift card: 10–20 paralelos — evidência mínima, sem drenar o programa

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** TOCTOU no saldo do cupom: check-then-redeem sem atomicidade. Paralelismo curto prova; flood é abuso. 051 é race vs rate limit de login. Esta é race de redeem de valor (cupom/gift).

**Quando se aplica.** Quando há cupom de uso único na conta A.

**Como validar em alvo autorizado ou laboratório.** 1) Crie cupom/gift de teste se o programa permitir. 2) Dispare N baixo de paralelos (≤10). 3) Se dual-redeem, documente e pare. 4) Não automatize milhares. 5) Reporte com IDs do cupom de teste.

**Exemplo hipotético.** Hipótese: dois 200 em /redeem-giftcard GC-TEST-1 creditam duas vezes o saldo A.

**Evidência e critério de sucesso.** Timestamps/IDs das duas respostas de sucesso.

**Armadilha e falso positivo.** Single-packet attack agressivo pode DoS — N baixo. Sem gift cards de terceiros.

**Fonte no X.** [@yogsec — 12/10/2026 — post](https://x.com/yogsec/status/2109547100002226435)

*Resumo fiel do post:* @yogsec: Race em coupon/gift card — POST /apply-coupon ou /redeem-giftcard; 10–20 paralelos (Turbo Intruder/single-packet). Múltiplos sucessos antes… (corta).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 524. Inventário: pedir item com stock 0 ou reservar o limited item várias vezes

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Stock é estado compartilhado. Falta de enforce → oversell. Impacto de negócio demonstrável com quantity mínima. Distinto de race de cupom (523): aqui a regra é quantidade/stock, não código promocional.

**Quando se aplica.** Quando a loja mostra stock limitado in-scope.

**Como validar em alvo autorizado ou laboratório.** 1) Escolha SKU de teste. 2) Reserve/compre até zerar (lab). 3) Tente +1. 4) Ou duas reservas paralelas do last item. 5) Cancele pedidos.

**Exemplo hipotético.** Hipótese: stock=0 ainda aceita POST /order quantity=1 na conta A.

**Evidência e critério de sucesso.** Stock exibido, request aceito, pedido criado.

**Armadilha e falso positivo.** Não esgote inventário real de produto de produção de alto valor — use SKU de teste.

**Fonte no X.** [@yogsec — 03/10/2026 — post](https://x.com/yogsec/status/2106280323885740409)

*Resumo fiel do post:* @yogsec (#115): business logic in inventory — POST /api/order; tente pedir após stock zero ou reservar o mesmo limited item várias vezes. Se o server permite compras além do disponível…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 525. Referral rewards: claim repetido ou sem cumprir a condição

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Recompensa de referral é crédito. Sem idempotência/condição, vira money logic bug. Distinto de cupom race (523): referral tem grafo de indicação e condição de 'first purchase', não só TOCTOU do mesmo código.

**Quando se aplica.** Quando há programa de referral in-scope.

**Como validar em alvo autorizado ou laboratório.** 1) Com contas A (referrer) e B (referred) suas. 2) Claim uma vez. 3) Replay claim. 4) Claim sem B ter cumprido a condição. 5) Sem farm massivo.

**Exemplo hipotético.** Hipótese: /referral/claim devolve crédito na A duas vezes com o mesmo referred B.

**Evidência e critério de sucesso.** Os dois claims e o ledger.

**Armadilha e falso positivo.** Farm de contas para bounty pode violar ToS do programa — duas contas bastam.

**Fonte no X.** [@yogsec — 26/09/2026 — post](https://x.com/yogsec/status/2103867577806323775)

*Resumo fiel do post:* @yogsec (#108): POST /api/referral/claim — teste se rewards podem ser claimed múltiplas vezes ou sem cumprir condições.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 526. Limites de conta (create-project etc.): a cota da UI pode não existir na API

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Quotas freemium vivem na UI. A API sem enforce vira plan upgrade gratuito (quantidade). Distinto de inventário (524): cota por conta/plano, não stock de SKU.

**Quando se aplica.** Quando o plano free limita N projetos/team members.

**Como validar em alvo autorizado ou laboratório.** 1) Na conta free A, crie até o limite via UI. 2) POST API +1. 3) Se criar, evidência. 4) Apague os extras. 5) Não abuse storage.

**Exemplo hipotético.** Hipótese: UI bloqueia o 4º projeto; POST /create-project ainda cria o quarto.

**Evidência e critério de sucesso.** Limite documentado, N+1 via API.

**Armadilha e falso positivo.** Alguns limites são soft (warning). Mostre benefício real (feature paga liberada).

**Fonte no X.** [@yogsec — 25/09/2026 — post](https://x.com/yogsec/status/2103424486674711000)

*Resumo fiel do post:* @yogsec (#106): POST /api/create-project — teste se limites podem ser excedidos por requests repetidos ou parâmetros inesperados.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 552. Antes de payloads: 30min–3h usando o app como usuário legítimo com proxy ligado

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** BL bugs exigem modelo mental do produto. Tempo de uso legítimo é investimento, não atraso. 520 prioriza BL vs OWASP. Esta fixa a duração/método pré-ataque (proxy+uso legítimo).

**Quando se aplica.** No dia 1 de um alvo novo.

**Como validar em alvo autorizado ou laboratório.** 1) Conta A. 2) Percorra features com proxy. 3) Anote estados/dinheiro/convites. 4) Só então teste desvios. 5) Sem atalho de scanner no dia 1.

**Exemplo hipotético.** Hipótese: 90 min de uso revelam 'transfer ownership' — depois BOLA (prioridade).

**Evidência e critério de sucesso.** Notas de feature map.

**Armadilha e falso positivo.** Sobreposição leve com 417/452 — manter: aqui o clock explícito 30m–3h + proxy.

**Fonte no X.** [@InonShkedy — 20/06/2023 — post](https://x.com/InonShkedy/status/1670996194682601472)

*Resumo fiel do post:* @InonShkedy (API Tip 20/30): entenda a business logic. Metodologia: proxy no fundo; antes de calls maliciosos, passe 30m–3h explorando como usuário legítimo.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 555. Workflows de invite/org: Invitation→Membership→Role→Permissions — teste cada transição

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Cadeia de estado multi-passo. Bug clássico: revoke não invalida token; role change não propaga; invite reusável. 506 é OAuth linking. Esta é membership de organização/SaaS.

**Quando se aplica.** Em alvos B2B com orgs e invites.

**Como validar em alvo autorizado ou laboratório.** 1) Orgs A/B suas. 2) Percorra cada seta do mapa. 3) Evidência numa transição quebrada. 4) Sem spam de e-mails. 5) Relate a transição.

**Exemplo hipotético.** Hipótese: invite revogado ainda aceita e entra como admin na org A.

**Evidência e critério de sucesso.** Timestamps revoke/accept.

**Armadilha e falso positivo.** Note_tweet completo usado; respeite contas próprias.

**Fonte no X.** [@NitinGavhane_ — 20/09/2026 — post](https://x.com/NitinGavhane_/status/2101764886598660533)

*Resumo fiel do post:* @NitinGavhane_ (Day 29/999): teste invites e org workflows. Mapeie create/send/accept/resend/revoke, change role, remove member. Pergunte: member pode convidar? alterar invite alheio? revoke invalida? role imediato? invite reutilizável? fronteiras de org?

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 574. BL de verdade: YouTube, Reddit, Pastebin, X e PDFs/manuais no domínio — antes de fuzz cego

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** O modelo mental do produto vem de quem o usa. Manuais revelam estados e botões que a UI de trial esconde. 552 é 30m–3h de uso. Esta é a fonte externa de BL (docs/vídeos) complementar ao uso.

**Quando se aplica.** Dia 1–2 de alvo B2B/complexo.

**Como validar em alvo autorizado ou laboratório.** 1) Busque manuais no domínio. 2) Assista um fluxo oficial. 3) Anote estados. 4) Só então desvie. 5) Cite a fonte no report se útil.

**Exemplo hipotético.** Hipótese: PDF /help/settlements.pdf descreve 'approve after freeze' — teste a ordem invertida.

**Evidência e critério de sucesso.** Notas + request do desvio.

**Armadilha e falso positivo.** Não baixe manuais fora do escopo/host.

**Fonte no X.** [@InonShkedy — 21/06/2023 — post](https://x.com/InonShkedy/status/1671401094344237057)

*Resumo fiel do post:* @InonShkedy (API Tip 21/30): Look for videos/content explaining how to use the tested system: Youtube, Reddit, Pastebin, Twitter, PDF manuals under the system domain (google hacking).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 576. Unrestricted Access to Sensitive Business Flows: 100 calls legítimas 200 OK = bot/abuso sem freio

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Não é DoS de infra: é ausência de rate/quota em fluxo de negócio caro. O teste usa N baixo e autorizado. 556 é inconsistência de dimensões de rate. Esta é a tese OWASP de sensitive business flow sem restrição.

**Quando se aplica.** Em compra, cupom, upload pesado, invite em massa.

**Como validar em alvo autorizado ou laboratório.** 1) Escolha um fluxo sensível. 2) N modestos (ex. 20–50) no lab. 3) Se todos 200 sem challenge, evidência. 4) Pare antes de custo real. 5) Relate.

**Exemplo hipotético.** Hipótese: POST /coupons/verify 50× 200 sem 429.

**Evidência e critério de sucesso.** Série de status.

**Armadilha e falso positivo.** Flood destrutivo é OOS. N mínimo que prove a tese.

**Fonte no X.** [@InonShkedy — 17/06/2023 — post](https://x.com/InonShkedy/status/1670052801911595009)

*Resumo fiel do post:* @InonShkedy (API Tip 17/30 + 2/2): Think which flows harm the business if used extensively (purchase, verify coupons, upload). Find EPs; send legit call ~100 times; if all 200 → Unrestricted Access to Sensitive Business Flows (OWASP API).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 577. Cartões anónimos com limite: teste fluxos de pagamento sem expor o seu cartão real

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** BL de pagamento exige cartão. Isolamento financeiro (limite/virtual) permite teste ético sem risco pessoal. Não é vulnerabilidade: é habilitador metodológico de testes de pagamento (race de captura, trial abuse).

**Quando se aplica.** Quando o alvo exige cartão para o fluxo in-scope.

**Como validar em alvo autorizado ou laboratório.** 1) Use cartão virtual seu com limite baixo. 2) Percorra o fluxo. 3) Teste desvios autorizados. 4) Cancele/estreite limite depois. 5) Sem fraude.

**Exemplo hipotético.** Hipótese: trial com cartão virtual permite race de múltiplos trials na conta A.

**Evidência e critério de sucesso.** O comportamento do fluxo (não dados do cartão).

**Armadilha e falso positivo.** Nunca publique PAN/CVV. Ferramenta citada pode ter mudado — o princípio permanece.

**Fonte no X.** [@InonShkedy — 06/06/2023 — post](https://x.com/InonShkedy/status/1666187807914700800)

*Resumo fiel do post:* @InonShkedy (API Tip 6/30): tool for anonymous credit cards with spending limits — use to test business flows involving payments; buy from unsafe sites.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 578. Nem todo fluxo sensível é universal: o que é crítico na empresa X pode ser irrelevante na Z

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Priorização por impacto de negócio do programa, não por checklist OWASP cega. 520/552 falam de priorizar BL. Esta nomeia a relatividade por indústria/empresa.

**Quando se aplica.** Ao escolher o que reportar/escalar num programa novo.

**Como validar em alvo autorizado ou laboratório.** 1) Leia a política e o modelo de negócio. 2) Pergunte o que dói (fraude, churn, compliance). 3) Priorize. 4) Evidência alinhada ao impacto. 5) Evite spam de lows irrelevantes.

**Exemplo hipotético.** Hipótese: enum de e-mails é P1 em health; informative em fórum hobby.

**Evidência e critério de sucesso.** Citação da política + impacto.

**Armadilha e falso positivo.** Não use isso para descartar AuthZ clara — relativize impacto, não a existência.

**Fonte no X.** [@InonShkedy — 08/06/2023 — post](https://x.com/InonShkedy/status/1666785946522595328)

*Resumo fiel do post:* @InonShkedy (API Tip 8/10): Not all APIs are born equal. Business flow X might be sensitive for company X, but not for company Z.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 582. BL de carrinho: quantity=-1 ou price=0.01 — total negativo ou reembolso maior que o pago

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Valores de negócio validados só no cliente. O servidor aceita estados monetários impossíveis. Distinto de race de cupom (já coberto). Esta é validação de sinal/magnitude no preço/qtd.

**Quando se aplica.** Em cart/checkout editável via API.

**Como validar em alvo autorizado ou laboratório.** 1) Conta A, item barato. 2) PATCH quantity/price anómalos. 3) Se total/refund quebrar, evidência. 4) Não complete fraude real. 5) Cancele o pedido.

**Exemplo hipotético.** Hipótese: quantity=-1 gera crédito na carteira A.

**Evidência e critério de sucesso.** Totais antes/depois.

**Armadilha e falso positivo.** Ambiente de pagamento real: use sandbox se existir.

**Fonte no X.** [@yogsec — 28/10/2026 — post](https://x.com/yogsec/status/2115532474768109995)

*Resumo fiel do post:* @yogsec: Business Logic via Payload Fuzzing — cart/coupon/checkout/refund; quantity=-1 or price=0.01; negative total or refunds exceeding payment.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Autenticação e rate limit

### 537. Credenciais achadas num sítio: teste-as noutros (mobile antigo sem pin, admin, sibling)

**Categoria:** Autenticação e rate limit

**Princípio e por que importa.** Reuse de segredo entre superfícies. Credencial de staging/mobile legado abre API web ou o inverso. 470 é inventário de pinning. Esta é reutilização de credencial entre canais após achar um segredo autorizado (conta sua / leak in-scope).

**Quando se aplica.** Quando há leak in-scope ou conta de teste e múltiplos clientes.

**Como validar em alvo autorizado ou laboratório.** 1) Só com credenciais que a política autoriza (suas/test). 2) Tente web, mobile legado, admin. 3) Evidência de acesso indevido de papel. 4) Não use dumps de terceiros. 5) Reporte o reuse.

**Exemplo hipotético.** Hipótese: API key do APK antigo autentica /admin da web lab.

**Evidência e critério de sucesso.** A origem da credencial e o segundo canal.

**Armadilha e falso positivo.** Credencial de terceiro real = pare e reporte pelo canal oficial, sem pivô.

**Fonte no X.** [@InonShkedy — 16/06/2023 — post](https://x.com/InonShkedy/status/1669745881694846977)

*Resumo fiel do post:* @InonShkedy (API Tip 16/30): achou credenciais de outra pessoa? Teste-as noutros sítios. Ex.: app mobile de cafeteria — apkpure para versão antiga sem certificate pinning.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 556. Rate limit: pergunte se é consistente — por conta, sessão, IP, endpoint, API key, device, estado de auth

**Categoria:** Autenticação e rate limit

**Princípio e por que importa.** Controlo por uma dimensão foge pelas outras (IP limitado, conta não). Matriz de dimensões > rajada cega. 051 race vs contador; 476 non-prod. Esta é inconsistência entre dimensões de rate limit.

**Quando se aplica.** Em fluxos sensíveis com algum 429 visível.

**Como validar em alvo autorizado ou laboratório.** 1) Observe 429 numa dimensão. 2) Mude só outra (ex. nova sessão). 3) N baixo. 4) Se passar, evidência. 5) Dentro dos limites do programa.

**Exemplo hipotético.** Hipótese: /otp 429 por IP após 5; nova conta no mesmo IP ainda passa — limite só por conta mal documentado ou o inverso.

**Evidência e critério de sucesso.** A dimensão que falhou.

**Armadilha e falso positivo.** Não faça brute de OTP real. N mínimo.

**Fonte no X.** [@NitinGavhane_ — 31/08/2026 — post](https://x.com/NitinGavhane_/status/2094511201405579403)

*Resumo fiel do post:* @NitinGavhane_ (Day 10/999): teste rate limits com inteligência. Não só 'existe?'; 'é enforce consistente?' Dimensões: account/session/IP/endpoint/API key/device/across auth states. Foque login/OTP/reset/invite/criação. Sem huge traffic.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 557. Homoglyph no username/admin filter: Unicode que parece 'admin' passa no filtro e cria conta privilegiada na UI

**Categoria:** Autenticação e rate limit

**Princípio e por que importa.** Filtros de nome reservado (admin) comparam ASCII. Homóglifos Unicode visualmente iguais passam e confundem UI/suporte. 354 IDN para XSS/SSRF. Esta é bypass de filtro de username/admin via homoglyph.

**Quando se aplica.** Quando signup bloqueia 'admin'/'root'.

**Como validar em alvo autorizado ou laboratório.** 1) Tente variante homoglyph na conta A. 2) Se criar, evidência visual. 3) Sem impersonar staff real. 4) Cite impacto (confusão/privilege UX). 5) Leia a política de Unicode.

**Exemplo hipotético.** Hipótese: admіn (i cirílico) cria conta que a UI mostra como admin.

**Evidência e critério de sucesso.** O username e o screenshot.

**Armadilha e falso positivo.** Muitos programas pagam low/informative. Amare impacto real.

**Fonte no X.** [@daffailhamr127 — 10/08/2025 — post](https://x.com/daffailhamr127/status/1954499244380815693)

*Resumo fiel do post:* @daffailhamr127: focou auth/Cognito; após ler write-up de homoglyph, o ataque funcionou no username e reportou imediatamente.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 560. Ache o 'session label': prova por contradição — um cookie/header de cada vez até o /profile voltar 200

**Categoria:** Autenticação e rate limit

**Princípio e por que importa.** Sem saber o que autentica, todo teste de CSRF/BOLA/logout é cego. Isolar o label é pré-requisito metodológico. 548 testa JWT-em-cookie; 473 AuthZ header. Esta é o método para descobrir qual valor é o AuthN real.

**Quando se aplica.** No início do mapeamento de sessão de uma API nova.

**Como validar em alvo autorizado ou laboratório.** 1) Capture GET /user/profile autenticado. 2) N cópias, uma por cookie/header. 3) O único que devolve 200+seu perfil é o label (ou o par, se necessário). 4) Anote. 5) Use isso nos testes seguintes.

**Exemplo hipotético.** Hipótese: só Authorization: Bearer devolve o perfil; Cookie: _ga e preferências não.

**Evidência e critério de sucesso.** Tabela header/cookie × status.

**Armadilha e falso positivo.** Não confunda anti-CSRF token com session label.

**Fonte no X.** [@InonShkedy — 25/06/2023 — post](https://x.com/InonShkedy/status/1672969237520850944)

*Resumo fiel do post:* @InonShkedy (API Tip 25/30, thread 1/3–3/3): APIs rely on 1–2 cookies/headers (session label). Proof by contradiction: duplicate the profile call; send only one cookie/header per variant until 200. Common: Session cookie, Authorization, API Key. Cookies '_' rarely are session labels; sometimes a combination of two.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 581. HPP em fluxos de auth: role=user&role=admin ou email duplicado — parsers discordam

**Categoria:** Autenticação e rate limit

**Princípio e por que importa.** HPP clássico em login/reset/role. Quem lê o primeiro vs o segundo valor decide privilégio ou alvo do reset. 563 é JSON interoperability. Esta é query/body form-urlencoded com chaves duplicadas em auth.

**Quando se aplica.** Em /login /reset /register com params role/email/token.

**Como validar em alvo autorizado ou laboratório.** 1) Contas suas. 2) Duplique o param crítico. 3) Observe qual valor venceu. 4) Evidência. 5) Sem reset em terceiros.

**Exemplo hipotético.** Hipótese: email=A&email=B no reset envia o token para B mas a UI confirma A.

**Evidência e critério de sucesso.** E-mail recebido vs UI.

**Armadilha e falso positivo.** HPP sem impacto AuthZ/ATO é informative.

**Fonte no X.** [@yogsec — 11/10/2026 — post](https://x.com/yogsec/status/2109301314794692782)

*Resumo fiel do post:* @yogsec: HTTP Parameter Pollution in Auth Flows — duplicate params e.g. role=user&role=admin or email=victim&email=attacker; frontend/backend/may disagree.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 583. Código 2FA reutilizável: o mesmo OTP/código aceito mais de uma vez

**Categoria:** Autenticação e rate limit

**Princípio e por que importa.** OTP one-time. Replay do mesmo código = segundo login sem segundo fator. 497 é backup codes. Decisão: não fatiar a mega-lista inteira; uma ficha = reuse de código.

**Quando se aplica.** Após obter um OTP válido da conta A (lab).

**Como validar em alvo autorizado ou laboratório.** 1) Complete 2FA uma vez. 2) Reenvie o mesmo código numa nova tentativa. 3) Se passar, evidência. 4) Conta sua. 5) Relate.

**Exemplo hipotético.** Hipótese: OTP 123456 autentica duas sessões seguidas.

**Evidência e critério de sucesso.** Dois logins com o mesmo OTP.

**Armadilha e falso positivo.** Não brute-force OTP. Só reuse do código já válido.

**Fonte no X.** [@a13h1_ — 22/03/2024 — post](https://x.com/a13h1_/status/1771052317195817192)

*Resumo fiel do post:* @a13h1_ lista bypasses de 2FA; item 3: Use 2FA codes more than once when you can (a lista completa existe; esta ficha isola só a reutilização).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 591. AuthN ≠ só /login: recovery, magic link, OTP e 'View as' também precisam de rate/lockout

**Categoria:** Autenticação e rate limit

**Princípio e por que importa.** Superfície de autenticação é o conjunto de emissores de sessão, não a página de login. 556 rate dimensions; 583 OTP reuse. Esta amplia o inventário do que conta como AuthN EP.

**Quando se aplica.** Ao auditar proteções de auth do alvo.

**Como validar em alvo autorizado ou laboratório.** 1) Liste todos os emissores de sessão. 2) Verifique rate/lockout/captcha em cada. 3) N baixo. 4) Evidência na lacuna. 5) Sem flood.

**Exemplo hipotético.** Hipótese: /magic-link/request sem rate; /login tem captcha.

**Evidência e critério de sucesso.** Comparativo.

**Armadilha e falso positivo.** Não brute magic links de terceiros.

**Fonte no X.** [@InonShkedy — 12/07/2021 — post](https://x.com/InonShkedy/status/1414556268207935490)

*Resumo fiel do post:* @InonShkedy (Tip 12/31): AuthN EPs != Login EPs — Credentials Recovery; magic links/1 time code; Admin View as... all require additional protection (rate limiting, etc).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Sessão, OAuth e ATO

### 504. OAuth sem validação de state: login CSRF — o IdP autentica, a app amarra a sessão errada

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** state amarra a resposta do IdP à sessão que iniciou o fluxo. Sem ele (ou com state previsível/ignorado), um atacante inicia OAuth e engoda a vítima a concluir — a app cria sessão da conta do atacante no browser da vítima (ou o inverso, conforme o fluxo). 321 usa login CSRF com self-XSS. 408 é grant_type/MFA. Esta é a peça OAuth clássica: state como anti-login-CSRF.

**Quando se aplica.** Quando há 'Login with X' e o redirect de callback omite state ou não o compara ao cookie/session.

**Como validar em alvo autorizado ou laboratório.** 1) Inicie OAuth na conta A e capture se há state. 2) Repita omitindo/alterando state no callback (lab). 3) Mostre se a sessão fecha mesmo assim. 4) PoC de login CSRF só com contas suas. 5) Não force vítimas reais.

**Exemplo hipotético.** Hipótese: /oauth/callback?code=... sem state cria sessão; um CSRF login faz a vítima lab ficar autenticada como a conta A.

**Evidência e critério de sucesso.** Callback com e sem state e o resultado de sessão.

**Armadilha e falso positivo.** PKCE ≠ state. Ambos importam. State presente mas não comparado também é bug.

**Fonte no X.** [@yogsec — 08/09/2026 — post](https://x.com/yogsec/status/2097362367944564935)

*Resumo fiel do post:* @yogsec (Tip #35): durante OAuth login, verifique se o parâmetro state é devidamente validado. State ausente ou fraco pode levar a login CSRF.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 505. Mapeie o fluxo OAuth/SSO inteiro — não só o botão de login

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Cada etapa é um handler com AuthZ própria. Bugs vivem no linking, no logout que não revoga o grant, e na troca de code. Inventário do fluxo completo muda a cobertura. 504 é state. Esta é a metodologia de mapa ponta a ponta do protocolo, não um único parâmetro.

**Quando se aplica.** Em qualquer alvo com SSO/OAuth social ou enterprise.

**Como validar em alvo autorizado ou laboratório.** 1) Desenhe o fluxo com as URLs reais do alvo. 2) Para cada seta, anote params e cookies. 3) Teste desvios (URI, state, code reuse, link). 4) Contas A/B suas. 5) Não roube codes de terceiros.

**Exemplo hipotético.** Hipótese: o login Google está ok, mas /oauth/link aceita code da conta B na sessão A — o mapa apontou o linking.

**Evidência e critério de sucesso.** O diagrama do fluxo e o desvio demonstrado.

**Armadilha e falso positivo.** Tweet truncado após 'What does the application'. Não invente a pergunta final; use só o mapa listado.

**Fonte no X.** [@NitinGavhane_ — 02/09/2026 — post](https://x.com/NitinGavhane_/status/2095232043630448757)

*Resumo fiel do post:* @NitinGavhane_ (Day 12/999): teste OAuth e SSO além do login normal. Mapeie: authorization request → redirect URI → state → authorization code → token exchange → account linking → login → logout. Depois pergunte o que a aplicação… (tweet corta).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 506. OAuth account linking/unlinking é outra fronteira de AuthZ — não só o login

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Linkar IdP sem step-up permite ATO se o atacante linka a conta dele na sessão CSRF da vítima, ou se unlink remove o único fator. Unlink/link são mutações privilegiadas. 505 mapeia o fluxo. Esta isola a superfície linking/unlinking como AuthZ distinta do login inicial.

**Quando se aplica.** Quando a conta tem 'Connected accounts' / Social login secundário.

**Como validar em alvo autorizado ou laboratório.** 1) Na conta A, observe link/unlink. 2) Tente link sem senha/MFA. 3) Tente unlink do último fator. 4) Tente link CSRF com PoC mínimo no lab. 5) Não linke IdPs de terceiros.

**Exemplo hipotético.** Hipótese: POST /oauth/link/github sem reauth amarra o GitHub da conta B na sessão A via CSRF lab.

**Evidência e critério de sucesso.** Os requests de link/unlink e o requisito (ou ausência) de step-up.

**Armadilha e falso positivo.** Tweet truncado. Não invente o restante da lista; foque em link/unlink e step-up.

**Fonte no X.** [@NitinGavhane_ — 29/09/2026 — post](https://x.com/NitinGavhane_/status/2104811818514624536)

*Resumo fiel do post:* @NitinGavhane_ (Day 37/999): teste linking e unlinking de OAuth. Apps permitem conectar Google/GitHub/Microsoft etc. Isso cria outra fronteira de autorização. Investigue: linkar novo IdP; unlinkar… (corta).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 507. Não pule OAuth/SAML: complexidade afasta hunters e esconde bypasses de AuthN

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Superfícies que o hunter médio evita concentram misconfig (ACS, audience, signature wrapping, redirect_uri). Priorizar SSO reduz dups de XSS genérico. Metodologia de priorização (complementa 485 BOLA-first). Não é um bypass concreto — é a decisão de não pular a superfície.

**Quando se aplica.** No planejamento de um alvo B2B com 'Login with SSO'.

**Como validar em alvo autorizado ou laboratório.** 1) Liste IdPs e SAML/OIDC no escopo. 2) Reserve bloco de tempo só para isso. 3) Comece por metadata/ACS/audience/state. 4) Documente bypasses com contas lab. 5) Não ataque o IdP fora do escopo.

**Exemplo hipotético.** Hipótese: três dias de XSS não acharam nada; meio dia no SAML ACS sem signature check fecha um High.

**Evidência e critério de sucesso.** O tempo alocado e o achado (ou a ausência honesta) na superfície SSO.

**Armadilha e falso positivo.** Priorizar ≠ reportar 'usa SAML' como finding.

**Fonte no X.** [@L3onid1s — 15/06/2024 — post](https://x.com/L3onid1s/status/1801968951523709281)

*Resumo fiel do post:* @L3onid1s: never skip OAuth or SAML based Authentication. A maioria ignora pela complexidade; até developers erram. Por isso são vulneráveis. Dá para achar AuthN bypass e evitar duplicatas.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 548. JWT no header funciona também em cookie? Então CSRF volta ao jogo

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Dual-binding: Bearer e cookie. Cookie autentica automaticamente no browser → CSRF clássico. 473 diz: só Authorization ⇒ CSRF N/A. Esta é o teste inverso que reabre CSRF.

**Quando se aplica.** Quando a API documenta Bearer mas você quer ver se há fallback cookie.

**Como validar em alvo autorizado ou laboratório.** 1) Grave request com Authorization. 2) Mova o JWT para cookie, remova header. 3) Se 200, teste CSRF mínimo na conta A. 4) Evidência. 5) Sem CSRF em terceiros.

**Exemplo hipotético.** Hipótese: sem Authorization mas com Cookie: jwt=... a API aceita; form cross-site altera e-mail da A.

**Evidência e critério de sucesso.** Request cookie-only e o PoC CSRF lab.

**Armadilha e falso positivo.** Cookie com SameSite=Strict mitiga. Documente.

**Fonte no X.** [@InonShkedy — 26/07/2021 — post](https://x.com/InonShkedy/status/1419687105811394560)

*Resumo fiel do post:* @InonShkedy (TIP 26/31): API com JWT no AuthZ header — copie o JWT, crie cookies auth_token/jwt_token/jwt, remova o header. Se funcionar, AuthN aceita cookies → ~90% vulnerável a CSRF.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 554. SAML Response reuse: a mesma asserção não deveria autenticar de novo — leia o case público

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Asserção SAML one-shot. Replay da Response sem nonce/NotOnOrAfter enforce = session forge. 507 prioriza SAML; 508 é Zabbix CVE. Esta isola reuse de Response como tese, apontando disclosure.

**Quando se aplica.** Quando há SSO SAML in-scope.

**Como validar em alvo autorizado ou laboratório.** 1) Leia o report público citado. 2) No lab, capture uma Response sua. 3) Tente replay. 4) Se nova sessão, evidência. 5) Sem replay em contas alheias.

**Exemplo hipotético.** Hipótese: POST da Response da conta A autenticada duas vezes cria duas sessões A.

**Evidência e critério de sucesso.** Dois logins com a mesma Response.

**Armadilha e falso positivo.** Tweet é ponteiro. Abra o report antes de inventar o fluxo.

**Fonte no X.** [@fuxksniper — 22/08/2020 — post](https://x.com/fuxksniper/status/1297092948996141056)

*Resumo fiel do post:* @fuxksniper: material de SAML vulns; destaca SAML Response Reuse em hackerone.com/users/saml/auth com link ao report 888930.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 566. Host header: se Host/X-Forwarded falharam, tente um segundo Host com '-: ' (espaço após)

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Parsers HTTP divergem em headers duplicados e em 'Host' vs 'Host:'. O segundo Host com ortografia estranha pode ser o que a app usa para gerar links. 571 é reset poisoning clássico com um Host. Esta é a variante de header duplicado/ortografia quando o teste simples falha.

**Quando se aplica.** Quando o teste único de Host no reset/cache não refletiu.

**Como validar em alvo autorizado ou laboratório.** 1) Repita o pedido com Host normal + segundo Host especial. 2) Observe Location/e-mail. 3) Conta A. 4) Evidência. 5) Sem phishing real.

**Exemplo hipotético.** Hipótese: segundo Host faz o link de reset apontar para canario.lab.

**Evidência e critério de sucesso.** O e-mail/Location gerado.

**Armadilha e falso positivo.** Imagem do tweet: não invente a grafia exata além do descrito ('-: space').

**Fonte no X.** [@bountywriteups — 26/07/2024 — post](https://x.com/bountywriteups/status/1816773450943345011)

*Resumo fiel do post:* @bountywriteups (Muhammad Danial): If changing the Host header or X-Forwarded header doesn't work, try to add another Host header with the -:space:-

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 593. Após impersonate: o auth_token mudou? O token de impersonação raramente segue best practices

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Token de impersonação com TTL longo, sem auditar, reutilizável ou com claims largos = ATO ampliado. 592 é cross-org. Esta é a higiene do token emitido no fluxo (mesmo dentro da org).

**Quando se aplica.** Depois de um impersonate autorizado no lab.

**Como validar em alvo autorizado ou laboratório.** 1) Compare tokens antes/depois. 2) Inspecione claims/TTL. 3) Tente reuse após end-impersonation. 4) Evidência. 5) Contas suas.

**Exemplo hipotético.** Hipótese: token de impersonate ainda vale horas após 'Stop impersonating'.

**Evidência e critério de sucesso.** Timeline + requests.

**Armadilha e falso positivo.** Não use tokens de clientes reais.

**Fonte no X.** [@InonShkedy — 23/07/2021 — post](https://x.com/InonShkedy/status/1418580162757677065)

*Resumo fiel do post:* @InonShkedy (TIP 22/31): Impersonate user feature? Check if the app changes your auth_token after impersonation; if it does, make sure the impersonation token follows best practices — it often doesn't.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## XSS e cliente

### 516. Second-order: pergunte para onde o dado vai depois — perfil, metadata de ficheiro, CSV import

**Categoria:** XSS e cliente

**Princípio e por que importa.** O sink não está no request atual. O armazenamento intermediário (CSV, metadata, nome) reaparece em export, thumbnail, admin view ou job assíncrono. 071/149 blind XSS plantam em tickets. Esta generaliza second-order com ênfase em CSV import/metadata como staging.

**Quando se aplica.** Quando há import CSV, upload com metadata ou campos que alimentam jobs.

**Como validar em alvo autorizado ou laboratório.** 1) Insira canário na origem (CSV da conta A). 2) Dispare o consumidor (export, preview, admin lab). 3) Se executar/refletir, evidência. 4) Sem dados de terceiros no CSV. 5) Limpe o import.

**Exemplo hipotético.** Hipótese: CSV de contacts com nome =<canário>; o preview HTML do import no painel executa o canário.

**Evidência e critério de sucesso.** O CSV, o job/preview e o canário.

**Armadilha e falso positivo.** Second-order demora — documente o delay. Não use payloads destrutivos em filas de produção.

**Fonte no X.** [@whotfbunny — 13/08/2026 — post](https://x.com/whotfbunny/status/2087994004470448190)

*Resumo fiel do post:* @whotfbunny: hunt second-order. Não pergunte só se reflete já; pergunte para onde o dado vai. Guarde input numa feature (profile name, file metadata, CSV import) e dispare noutro lugar.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 521. PP restrita (só objetos/arrays vazios no prototype) + lodash.merge pode completar o gadget

**Categoria:** XSS e cliente

**Princípio e por que importa.** PP 'inofensiva' (só {}) bloqueia gadgets que precisam de strings. merge/deep-assign sobre objetos já no prototype permite preencher as propriedades depois — duas falhas compostas. 441 detecta PP server-side; 076/438/443 tratam gadgets. Esta isola a composição PP restrita + merge seguro como ponte para explotabilidade.

**Quando se aplica.** Quando você confirma PP mas só consegue objetos/arrays vazios no prototype.

**Como validar em alvo autorizado ou laboratório.** 1) Demonstre a PP restrita com canário vazio no lab. 2) Identifique merge/lodash no bundle. 3) Encadeie um merge controlado que preenche a propriedade no objeto já poluído. 4) Evidência de comportamento alterado na conta A. 5) Canário basta — sem RCE destrutivo.

**Exemplo hipotético.** Hipótese: PP só cria prototype.admin={}; um merge posterior define prototype.admin.enabled=true e a UI libera painel na sessão A.

**Evidência e critério de sucesso.** Os dois passos (PP vazia + merge) e o efeito.

**Armadilha e falso positivo.** Não invente o gadget Kibana do vídeo. Use o princípio textual. RCE só em lab autorizado.

**Fonte no X.** [@yu5k3 — 11/12/2024 — post](https://x.com/yu5k3/status/1866814207355736426)

*Resumo fiel do post:* @yu5k3: se a Prototype Pollution é tão restrita que só consegue pôr objetos/arrays vazios no prototype, mas o gadget precisa de propriedades com payload, combine com funções 'safe' como lodash.merge — elas não poluem o prototype diretamente, mas permitem modificar objetos dentro dele, tornando o finding explorável.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 536. Bulk import fura o filtro do POST unitário — o mesmo campo no ficheiro passa

**Categoria:** XSS e cliente

**Princípio e por que importa.** Dois parsers: o form unitário tem WAF/sanitize; o import CSV/arquivo tem outro caminho. O sink é o mesmo campo persistido. 516 é second-order genérico; 510 é formula no export. Esta é bypass de validação via canal de import.

**Quando se aplica.** Quando add_contact bloqueia XSS mas há import de contactos.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme bloqueio no POST unitário. 2) Importe CSV canário da conta A. 3) Abra o preview/lista. 4) Se executar, evidência. 5) Limpe o import.

**Exemplo hipotético.** Hipótese: name=<img...> no form → 400; no CSV import reflete no painel admin lab.

**Evidência e critério de sucesso.** Os dois canais e o canário.

**Armadilha e falso positivo.** Não use payload que afete outros tenants.

**Fonte no X.** [@InonShkedy — 22/06/2023 — post](https://x.com/InonShkedy/status/1671740613555810305)

*Resumo fiel do post:* @InonShkedy (API Tip 22/30): use bulk import para bypass de input validation. POST /add_contact com script → 400; POST /import_contact_file → XSS bypass.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 545. Upload de imagem: se não for CDN, tente HTML com script — pode virar XSS

**Categoria:** XSS e cliente

**Princípio e por que importa.** Origin que serve o upload com Content-Type HTML/sniff no mesmo site executa script. CDN com content-type fixo reduz o risco. Distinto de Zip Slip (547) e de path estático sem AuthZ (478). Mecanismo: same-origin serve de HTML uploaded.

**Quando se aplica.** Quando o ficheiro fica em alvo.test/uploads/ não em CDN.

**Como validar em alvo autorizado ou laboratório.** 1) Upload imagem legítima, anote host. 2) Se same-origin, upload HTML canário. 3) Abra a URL na sessão A. 4) Evidência. 5) Apague o ficheiro.

**Exemplo hipotético.** Hipótese: /uploads/a.html serve text/html e executa canário.

**Evidência e critério de sucesso.** Content-Type e o canário.

**Armadilha e falso positivo.** CDN com XSS é outro host — impacto costuma ser menor (426/460).

**Fonte no X.** [@InonShkedy — 28/07/2021 — post](https://x.com/InonShkedy/status/1420412479079862280)

*Resumo fiel do post:* @InonShkedy (TIP 28/31): upload de picture — veja a URL; se não estiver em CDN, faça upload de HTML com script tags; se completar, pode ser XSS.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 561. CRLF achado? Escalone para web cache poisoning — o header injetado vira chave/valor em cache

**Categoria:** XSS e cliente

**Princípio e por que importa.** CRLF sozinho costuma ser low. Se o header injetado (Set-Cookie, X-*, Location) entra na resposta cacheável, o impacto sobe para outros usuários. 191/219/257/285 são CRLF em canais específicos. Esta é a regra de escalonamento CRLF→WCP.

**Quando se aplica.** Quando já há CRLF refletido em resposta potencialmente cacheável.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme CRLF na conta A. 2) Injete header canário. 3) Verifique se a resposta envenenada é servida a outro cliente (cache-buster). 4) Evidência mínima. 5) Sem flood.

**Exemplo hipotético.** Hipótese: %0d%0aX-Injected:1 + cache HIT serve o header a visitante anónimo.

**Evidência e critério de sucesso.** Dois clientes e o header injetado no HIT.

**Armadilha e falso positivo.** CRLF sem cache/impacto real permanece low — documentar a cadeia.

**Fonte no X.** [@stillbigjosh — 06/07/2020 — post](https://x.com/stillbigjosh/status/1280069884517457920)

*Resumo fiel do post:* @stillbigjosh: If you found a CRLF injection vulnerability on a web app, escalate it to a more dangerous attack like web cache poisoning.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 568. Símbolos full-width (ＵＲＬ／＜＞) para furar deny-lists de XSS, CRLF e WAF

**Categoria:** XSS e cliente

**Princípio e por que importa.** Filtros ASCII-only perdem equivalentes Unicode full-width que o sink normaliza depois. 557 é homoglyph em username. 154 é circled alphanumerics em SSRF. Esta é full-width de símbolos de markup/protocolo.

**Quando se aplica.** Quando <script> / %0d%0a são bloqueados literalmente.

**Como validar em alvo autorizado ou laboratório.** 1) Use o mapa full-width no lab. 2) Um canário por sink. 3) Se executar/refletir, evidência. 4) Sem spam. 5) Cite a normalização observada.

**Exemplo hipotético.** Hipótese: ＜img src=x onerror=…＞ passa no WAF e o HTML decoder executa.

**Evidência e critério de sucesso.** Request/response e execução.

**Armadilha e falso positivo.** Não invente a tabela da imagem; use conversão full-width documentada.

**Fonte no X.** [@therceman — 10/10/2023 — post](https://x.com/therceman/status/1711827669325611399)

*Resumo fiel do post:* @therceman: A full-width version of symbols — for XSS, CRLF, WAF bypass (com imagem de mapeamento).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 596. {{7*7}}→49 em Vue é CSTI, não SSTI→RCE — trate como DOM XSS no cliente

**Categoria:** XSS e cliente

**Princípio e por que importa.** Template injection no browser ≠ no servidor. Classificação errada queima triage e credibilidade. Corrige falsa escalada SSTI. Distinto de SSTI server-side real.

**Quando se aplica.** Quando {{7*7}} reflete 49 em app Vue/Angular-like.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme se a avaliação é no DOM. 2) Prove XSS client-side. 3) Não reporte como RCE. 4) Evidência. 5) Impacto = XSS.

**Exemplo hipotético.** Hipótese: {{constructor.constructor('alert(1)')()}} executa no browser, zero shell.

**Evidência e critério de sucesso.** Devtools mostrando eval no cliente.

**Armadilha e falso positivo.** Alguns engines server-side também usam {{}} — confirme o lado.

**Fonte no X.** [@viehgroup — 04/12/2025 — post](https://x.com/viehgroup/status/1996472118389899500)

*Resumo fiel do post:* @viehgroup: CSTI ≠ SSTI. Found {{7*7}}→49; thought SSTI→RCE; reality Vue.js CSTI — client-side only → DOM XSS. Payloads alert(...).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## SSRF e validação de impacto

### 540. Test webhook: controle de headers/estrutura HTTP = SSRF com poder de falar com consoles internos

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** SSRF 'cego' com headers custom (Authorization, X-Custom) alcança painéis que um GET simples não abre. O teste autorizado usa receptor seu primeiro. Distinto de SSRF genérico e de 510 parser differential. Mecanismo: feature test-webhook que personaliza a request de saída.

**Quando se aplica.** Quando há 'Send test webhook' / 'Deliver again' com headers editáveis.

**Como validar em alvo autorizado ou laboratório.** 1) Aponte o webhook para um receptor seu. 2) Injete headers canário. 3) Confirme eco. 4) Só então, se política permitir, um alvo interno documentado com evidência mínima. 5) Sem pivot destrutivo.

**Exemplo hipotético.** Hipótese: test webhook aceita Header X-Debug:1 e bate no Collaborator com esse header — prova de controle.

**Evidência e critério de sucesso.** O request no receptor com headers controlados.

**Armadilha e falso positivo.** Não use para atacar infra de terceiros. Metadata só com autorização.

**Fonte no X.** [@InonShkedy — 13/06/2023 — post](https://x.com/InonShkedy/status/1668637610565156866)

*Resumo fiel do post:* @InonShkedy (API Tip 13/30): webhooks + test webhook = SSRF on steroids. Test webhook frequentemente deixa controlar headers e estrutura HTTP — útil contra serviços internos que exigem headers especiais.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 541. Não comece SSRF por 127.0.0.1/metadata — payload óbvio; comece por receptor seu

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** Ordem de teste: prove que há fetch (canário) antes de payloads hot. Evita ban e falsos negativos por blocklist. 510/327 são bypasses. Esta é a ordem metodológica (canário primeiro).

**Quando se aplica.** No início de qualquer hipótese SSRF.

**Como validar em alvo autorizado ou laboratório.** 1) Receptor/Collaborator seu. 2) Se houver hit, aí explore bypasses. 3) Metadata por último e mínimo. 4) Respeite rate. 5) Documente a ordem.

**Exemplo hipotético.** Hipótese: url=https://canario.lab hit; só então testa variantes internas.

**Evidência e critério de sucesso.** O hit no canário.

**Armadilha e falso positivo.** Pular direto para metadata pode banir a sessão e perder o bug.

**Fonte no X.** [@InonShkedy — 12/06/2023 — post](https://x.com/InonShkedy/status/1668285373045420033)

*Resumo fiel do post:* @InonShkedy (API Tip 12/30): não tente 127.0.0.1/metadata como primeira tentativa — payload óbvio, fácil de detectar/bloquear; validação pode ignorar; WAF pode bloquear você.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 551. Achar SSRF sem scanner: iplogger/webhook.site + inputs path/URL/relative com barra

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** Inventário de sinks candidatos + oráculo OOB simples. Relative path com slash também dispara fetch em alguns stacks. 541 ordena não começar por metadata. Esta lista os tipos de input e o oráculo OOB.

**Quando se aplica.** No recon de parâmetros de ficheiro/URL.

**Como validar em alvo autorizado ou laboratório.** 1) Liste params path/url. 2) Aponte para receptor. 3) Inclua relative paths. 4) Hit = hipótese SSRF. 5) Sem metadata ainda.

**Exemplo hipotético.** Hipótese: template=../x e avatar=https://canario.lab ambos geram hit.

**Evidência e critério de sucesso.** Hits no receptor.

**Armadilha e falso positivo.** Receptor público pode ser visto por outros — use token único.

**Fonte no X.** [@InonShkedy — 11/06/2023 — post](https://x.com/InonShkedy/status/1668032131551862786)

*Resumo fiel do post:* @InonShkedy (API Tip 11/30): como achar SSRF sem tools — 1 iplogger 2 webhook.site (headers) 3 inputs suscetíveis: file paths, URL, relative paths com barras.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 573. SSRF em webhooks bloqueados: 303 redirect seu → interno; DNS rebinding; userinfo injection

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** Blocklist de IP literal falha quando o fetch segue redirect, resolve DNS tarde ou parseia userinfo de forma ambígua. Substitui token-reset leak (colisão com 054). Distinto de 541 (ordem canário) e 540 (headers no test webhook): aqui são bypasses de destino.

**Quando se aplica.** Quando webhook/SSRF bate no Collaborator mas 127.0.0.1/metadata são bloqueados.

**Como validar em alvo autorizado ou laboratório.** 1) Prove fetch com canário seu. 2) Hospede 303 para alvo interno documentado só se política permitir. 3) Teste rebinding/userinfo no lab. 4) Evidência mínima. 5) Sem pivot.

**Exemplo hipotético.** Hipótese: url=https://canario.lab/r303 → Location interno (só com autorização).

**Evidência e critério de sucesso.** Cadeia canário→bypass.

**Armadilha e falso positivo.** Metadata/cloud só com autorização explícita. Preferir evidência OOB.

**Fonte no X.** [@0xRAYAN7 — 20/08/2025 — post](https://x.com/0xRAYAN7/status/1958209260715737346)

*Resumo fiel do post:* @0xRAYAN7: SSRF Bypass in Webhooks — apps block 127.0.0.1/metadata; bypass: (1) 303 Redirect to internal URL (2) DNS Rebinding (3) Userinfo Injection.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 594. SQLi→SSRF: funções DB que fazem HTTP/UNC (UTL_HTTP, xp_dirtree) como oráculo OOB

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** SQLi não precisa de dados: side-channel de rede via procedure do motor prova impacto e mapeia interno. Escalonamento de impacto de SQLi já confirmado — não é tutoria de exploração cega. Distinto de SSRF de app (540/541).

**Quando se aplica.** Quando SQLi em lab/autorizado já está comprovado e a política permite escalate.

**Como validar em alvo autorizado ou laboratório.** 1) Só com SQLi já validado e autorizado. 2) OOB para receptor seu via função citada. 3) Evidência do hit. 4) Sem pivot destrutivo. 5) Relate a cadeia.

**Exemplo hipotético.** Hipótese: xp_dirtree\\canario.lab\a gera DNS lookup no Collaborator.

**Evidência e critério de sucesso.** Hit OOB.

**Armadilha e falso positivo.** Sem SQLi prévio, não é esta ficha. Respeite regras do programa.

**Fonte no X.** [@InonShkedy — 07/07/2021 — post](https://x.com/InonShkedy/status/1412795100409761792)

*Resumo fiel do post:* @InonShkedy (Tip 7/31): SQLi --> SSRF — use functions to trigger HTTP calls. Oracle: UTL_HTTP.request; MSSQL: master..xp_dirtree.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Uploads, cache, CORS e outros vetores

### 547. Zip/RAR upload: Zip Slip — traversal no nome interno; teste 1ª e 2ª ocorrência no hex

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** Extratores que não sanitizam o path do membro escrevem fora do diretório alvo. Duas ocorrências do path no formato ZIP pedem teste separado. Não havia ficha Zip Slip. Distinto de upload XSS (545) e LFI read (486).

**Quando se aplica.** Quando há import de zip/backup/tema.

**Como validar em alvo autorizado ou laboratório.** 1) Lab com zip seu contendo path ..%2f canário. 2) Upload autorizado. 3) Verifique se o canário saiu da pasta. 4) Evidência mínima. 5) Sem overwrite de configs de produção.

**Exemplo hipotético.** Hipótese: membro ../../canario.txt materializa em /var/www/canario.txt no lab.

**Evidência e critério de sucesso.** O zip e o path final do canário.

**Armadilha e falso positivo.** Imagens do post: não invente offsets hex. Use ferramenta/lab documentado.

**Fonte no X.** [@InonShkedy — 27/07/2021 — post](https://x.com/InonShkedy/status/1419868786111492098)

*Resumo fiel do post:* @InonShkedy (Tip 25/31): app aceita .zip/rar? Chance de Zip Slip. Coloque ficheiro malicioso, edite o zip no HexEditor com directory traversal no destino final. Tente 1ª e 2ª ocorrências separadamente.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 563. JSON Interoperability: dois parsers do mesmo JSON discordam — privilégio e AuthZ mudam

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** Proxy/WAF/app parseiam JSON com regras distintas (duplicate keys, tipos, unicode). O que o WAF 'viu' ≠ o que a app executou. Lacuna no corpus. Distinto de HPP (581) — aqui o meio é JSON, não querystring.

**Quando se aplica.** Quando há WAF/API gateway à frente de API JSON.

**Como validar em alvo autorizado ou laboratório.** 1) Leia o paper citado (não invente offsets). 2) No lab, teste chaves duplicadas / tipos alternados no mesmo campo sensível. 3) Observe se AuthZ/WAF divergem. 4) Evidência mínima. 5) Contas suas.

**Exemplo hipotético.** Hipótese: {"role":"user","role":"admin"} — WAF lê user, app lê admin.

**Evidência e critério de sucesso.** Os dois parses e o efeito.

**Armadilha e falso positivo.** Tweet é ponteiro: abra a pesquisa BishopFox antes de inventar o payload.

**Fonte no X.** [@albinowax — 25/02/2021 — post](https://x.com/albinowax/status/1364935801574985729)

*Resumo fiel do post:* @albinowax: JSON Interoperability vulnerabilities sound like they have some serious bug-bounty potential (research by @theBumbleSec/@bishopfox).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 570. Sinal de cache poisonável: primeiro request MISS, o seguinte HIT com o mesmo payload refletido

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** Oráculo comportamental de cache: MISS→HIT com reflexão = candidato. Depois vem o impacto (JS/redirect). 572 é o workflow unkeyed completo. Esta isola o oráculo MISS/HIT como primeiro filtro.

**Quando se aplica.** Ao testar headers/params em páginas cacheáveis.

**Como validar em alvo autorizado ou laboratório.** 1) Payload canário. 2) Observe MISS. 3) Repita sem canário de bust. 4) HIT com canário = hipótese. 5) Só então payload de impacto no lab.

**Exemplo hipotético.** Hipótese: X-Forwarded-Host=canario no 1º; 2º request sem header ainda serve canario.

**Evidência e critério de sucesso.** Dois timestamps MISS/HIT.

**Armadilha e falso positivo.** HIT sem reflexão não prova poison.

**Fonte no X.** [@ElijahSava15849 — 20/07/2025 — post](https://x.com/ElijahSava15849/status/1946905736073646571)

*Resumo fiel do post:* @ElijahSava15849: Web Cache Poisoning — change request values & check cache behavior; if it misses on first, then hits next it's likely vulnerable. Find reflected params & inject JS.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 572. WCP via unkeyed inputs: Param Miner → cache-buster → injetar → impacto → confirmar HIT alheio

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** Unkeyed + reflected = poison. O workflow fecha o ciclo até o HIT de terceiro (no lab: segundo cliente seu). 570 é só o oráculo MISS/HIT. 088/318 são irmãos. Esta é a checklist completa unkeyed.

**Quando se aplica.** Em CDNs com páginas que refletem headers.

**Como validar em alvo autorizado ou laboratório.** 1) Siga os 5 passos do post. 2) Contas/browsers seus. 3) Impacto mínimo. 4) Limpe o cache se possível. 5) Reporte a chave.

**Exemplo hipotético.** Hipótese: X-Original-URL refletido e unkeyed → redirect envenenado no HIT seguinte.

**Evidência e critério de sucesso.** Passos 1–5 documentados.

**Armadilha e falso positivo.** Não poisonar cache de produção para outros usuários reais.

**Fonte no X.** [@whotfbunny — 09/08/2026 — post](https://x.com/whotfbunny/status/2086512462791368909)

*Resumo fiel do post:* @whotfbunny: Hunt WCP via unkeyed inputs (X-Forwarded-Host, X-Original-URL, Accept-Language). Workflow: find reflected/unkeyed with Param Miner; confirm unkeyed with cache-busters; inject; test redirect/XSS impact; verify subsequent requests share the poisoned cache key.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 588. Cache que serve dado personalizado ao usuário errado — profile/API/search/account pages

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** Shared cache sem Vary adequado = cross-user data leak. Diferente de WCD (path) e WCP (inject). 565 WCD; 572 WCP. Esta é cache key insuficiente entre usuários autenticados.

**Quando se aplica.** Quando respostas A/B personalizadas passam por CDN/proxy.

**Como validar em alvo autorizado ou laboratório.** 1) Conta A popula. 2) Conta B pede a mesma URL. 3) Se vier dado A, evidência. 4) Redija. 5) Relate a chave ausente.

**Exemplo hipotético.** Hipótese: GET /api/me cacheado sem Vary: Cookie serve A para B.

**Evidência e critério de sucesso.** Dois usuários, mesma URL.

**Armadilha e falso positivo.** Confirme que não é o seu browser cache local.

**Fonte no X.** [@NitinGavhane_ — 16/09/2026 — post](https://x.com/NitinGavhane_/status/2100091831753339340)

*Resumo fiel do post:* @NitinGavhane_ (Day 24/999): Test cache behavior — sensitive content cached and later served to the wrong user. Look at profile pages, API responses, search, account data, personalized pages.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 595. XXE confirmado: escale para LFI (2 vs 3 barras) e SSRF multi-protocolo — com cuidado

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** XXE é primitiva. O impacto reportável costuma ser LFI/SSRF, não só o parser abrir. Escalonamento pós-XXE. Distinto de Zip Slip (547) e LFI clássico.

**Quando se aplica.** Quando XXE in-band/OOB já está demonstrado no escopo.

**Como validar em alvo autorizado ou laboratório.** 1) Prove XXE com canário. 2) Tente LFI mínimo (passwords só em lab). 3) SSRF OOB. 4) Evite XML Bomb em prod. 5) Evidência mínima.

**Exemplo hipotético.** Hipótese: file:///etc/hostname (3 barras) devolve o nome no lab.

**Evidência e critério de sucesso.** Canário + dado não sensível.

**Armadilha e falso positivo.** XML Bomb pode ser DoS OOS. Prefira OOB/LFI mínimo.

**Fonte no X.** [@InonShkedy — 10/07/2021 — post](https://x.com/InonShkedy/status/1413864765701730308)

*Resumo fiel do post:* @InonShkedy (Tip 10/31): Found XXE? Leverage: DoS XML Bomb; LFI file:// (try 2 slashes Windows, 3 Linux); SSRF with different protocols (ssh, ftp, etc).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## WebSockets e tempo real

### 518. WebSocket tem modelo de AuthZ próprio — não assuma o mesmo do REST

**Categoria:** WebSockets e tempo real

**Princípio e por que importa.** O upgrade autentica uma vez; mensagens seguintes podem sem recheck. Subscribe a canal de outro user é BOLA em tempo real. 499 é CSWSH (Origin no handshake). Esta é AuthZ das mensagens/canais depois do upgrade autenticado legítimo.

**Quando se aplica.** Quando há chat/live/collab via WS in-scope.

**Como validar em alvo autorizado ou laboratório.** 1) Conecte com a sessão A. 2) Tente subscribe/read no canal da conta B. 3) Tente ação de escrita. 4) Evidência mínima. 5) Não flood de frames.

**Exemplo hipotético.** Hipótese: após 101 autenticado, {"subscribe":"user:B"} entrega eventos da B para A.

**Evidência e critério de sucesso.** O frame de subscribe e o evento alheio (conta B sua).

**Armadilha e falso positivo.** CSWSH (499) é outro bug. Aqui Origin pode estar ok e o canal ainda ser BOLA.

**Fonte no X.** [@NitinGavhane_ — 27/09/2026 — post](https://x.com/NitinGavhane_/status/2104375465549189584)

*Resumo fiel do post:* @NitinGavhane_ (Day 36/999): teste autorização em WebSocket. Hunters focam REST e esquecem que real-time pode ter security model completamente diferente. Procure WS de chat, notifications, collaboration…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Vazamento de informação e PII

### 532. BOPLA via export: o GET público mascara; export?fields=* devolve PII que a UI esconde

**Categoria:** Vazamento de informação e PII

**Princípio e por que importa.** A UI e o GET de detalhe filtram campos; o job de export/serialização completa não. fields=* ou export sem allowlist é BOPLA clássico. 477 é PII BE cru + EPs irmãos. Esta isola o padrão export/fields=* como vetor de exposição excessiva.

**Quando se aplica.** Quando há export CSV/PDF/friends list com seletor de campos.

**Como validar em alvo autorizado ou laboratório.** 1) Compare GET normal vs export da conta A. 2) Teste fields=* ou omissão de filtro. 3) Se PII extra aparecer, relate. 4) Não baixe export de terceiros. 5) Redija PII no report.

**Exemplo hipotético.** Hipótese: /friends/B mascara telefone; /export_friend_list?fields=* com token A inclui phone de B.

**Evidência e critério de sucesso.** Os dois responses e o campo sensível redigido.

**Armadilha e falso positivo.** Export do próprio usuário com PII próprio pode ser informativo. Impacto sobe com cross-user.

**Fonte no X.** [@InonShkedy — 27/06/2023 — post](https://x.com/InonShkedy/status/1673530341263388673)

*Resumo fiel do post:* @InonShkedy (API Tip 27/30): use export para achar BOPLA/Excessive Data Exposure. Ex.: GET /friends/212 só info pública; GET /export_friend_list?fields=* devolve ficheiro com PII.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 550. Após horas de pentest, busque PII (e dados de negócio: VIN etc.) no histórico Burp

**Categoria:** Vazamento de informação e PII

**Princípio e por que importa.** Exposição excessiva aparece tarde, em endpoints secundários. Busca retrospectiva por padrões (SSN, email, VIN) acha o que a UI não mostrou. 532 é export fields=*. Esta é varredura retrospectiva do histórico por PII/negócio.

**Quando se aplica.** No meio/fim de uma sessão longa de proxy.

**Como validar em alvo autorizado ou laboratório.** 1) Search por padrões in-scope. 2) Abra o hit. 3) Confirme se deveria estar ali. 4) Redija no report. 5) Sem exfiltrar base.

**Exemplo hipotético.** Hipótese: /telemetry devolve VIN de veículos de outros usuários no lab.

**Evidência e critério de sucesso.** O hit e o campo.

**Armadilha e falso positivo.** PII do próprio usuário ≠ BOPLA.

**Fonte no X.** [@InonShkedy — 24/06/2023 — post](https://x.com/InonShkedy/status/1672465889466220545)

*Resumo fiel do post:* @InonShkedy (API Tip 24/30): BOPLA — depois de várias horas, use search do Burp por PII nas responses; também dados sensíveis de negócio (VIN etc.).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Injeção e lado servidor

### 565. SQLi confirmado e DB sem dados úteis? Tabelas de conteúdo do site podem virar stored XSS

**Categoria:** Injeção e lado servidor

**Princípio e por que importa.** Escalonamento de impacto: write via SQLi em campo renderizado = XSS armazenado para quem vê o conteúdo. Substitui WCD prático (colisão com 087). Distinto de SQLi clássico de extrair dados — aqui o ganho é XSS via conteúdo.

**Quando se aplica.** Quando SQLi write já está autorizado/demonstrado e a política permite.

**Como validar em alvo autorizado ou laboratório.** 1) Só com SQLi já validado. 2) Identifique tabela de conteúdo no lab. 3) Canário XSS mínimo. 4) Evidência da renderização. 5) Limpe o canário.

**Exemplo hipotético.** Hipótese: UPDATE em posts.body injeta canário visível na home do lab.

**Evidência e critério de sucesso.** SQLi write + página renderizada.

**Armadilha e falso positivo.** Sem SQLi prévio não aplique. Não deface produção.

**Fonte no X.** [@InonShkedy — 14/07/2021 — post](https://x.com/InonShkedy/status/1415321434654748682)

*Resumo fiel do post:* @InonShkedy (TIP 14/31): Found SQLi? DB doesn't have interesting data? Find tables that store website content, and leverage it to cause stored XSS.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 589. SQLi→RCE (lab): valores que parecem path/URL em tabelas podem alimentar jobs que buscam ficheiros

**Categoria:** Injeção e lado servidor

**Princípio e por que importa.** O banco é input de workers. Alterar um path via SQLi muda o que o job carrega — cadeia SQLi→RCE indireta. Substitui password-change sessions (colisão com 062). Framing autorizado: só lab/escopo com SQLi já provado; evidência mínima.

**Quando se aplica.** Quando SQLi write está demonstrado e há colunas path/url suspeitas.

**Como validar em alvo autorizado ou laboratório.** 1) SQLi já validado. 2) Liste colunas path/url. 3) No lab, aponte para canário seu (HTTP). 4) Se o worker fetchar, evidência. 5) Sem drop de shell em produção.

**Exemplo hipotético.** Hipótese: coluna template_url alterada para https://canario.lab/x gera hit do worker.

**Evidência e critério de sucesso.** Hit OOB do job.

**Armadilha e falso positivo.** Cadeia destrutiva é OOS. Prefira OOB canário.

**Fonte no X.** [@InonShkedy — 06/07/2021 — post](https://x.com/InonShkedy/status/1412245798809747456)

*Resumo fiel do post:* @InonShkedy (Tip 5/31): SQLi --> RCE [1/2] Look for tables containing records that look like file paths/URLs. Internal systems might use SQL in scheduled jobs/updates. Change the value to a path/URL of a malicious file.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Índice de fontes deste volume

- **501.** [@ethical_h4ck3r_ — 17/09/2026 — post](https://x.com/ethical_h4ck3r_/status/2100505037256409454) — 17/09/2026 05:40 (America/Fortaleza)
- **502.** [@rsgbengii — 24/05/2026 — post](https://x.com/rsgbengii/status/2058460147320492536) — 24/05/2026 05:08 (America/Fortaleza)
- **503.** [@bountywriteups — 17/07/2025 — post](https://x.com/bountywriteups/status/1945864932005687759) — 17/07/2025 12:15 (America/Fortaleza)
- **504.** [@yogsec — 08/09/2026 — post](https://x.com/yogsec/status/2097362367944564935) — 08/09/2026 13:32 (America/Fortaleza)
- **505.** [@NitinGavhane_ — 02/09/2026 — post](https://x.com/NitinGavhane_/status/2095232043630448757) — 02/09/2026 16:27 (America/Fortaleza)
- **506.** [@NitinGavhane_ — 29/09/2026 — post](https://x.com/NitinGavhane_/status/2104811818514624536) — 29/09/2026 02:53 (America/Fortaleza)
- **507.** [@L3onid1s — 15/06/2024 — post](https://x.com/L3onid1s/status/1801968951523709281) — 15/06/2024 10:24 (America/Fortaleza)
- **508.** [@therceman — 16/10/2022 — post](https://x.com/therceman/status/1581674903547174912) — 16/10/2022 12:54 (America/Fortaleza)
- **509.** [@0xRAYAN7 — 28/07/2025 — post](https://x.com/0xRAYAN7/status/1949873270586774014) — 28/07/2025 13:43 (America/Fortaleza)
- **510.** [@ghostlulz1337 — 19/10/2019 — post](https://x.com/ghostlulz1337/status/1185646890320314371) — 19/10/2019 17:00 (America/Fortaleza)
- **511.** [@Assass1nmarcos — 09/07/2025 — post](https://x.com/Assass1nmarcos/status/1942867531318120514) — 09/07/2025 05:44 (America/Fortaleza)
- **512.** [@lu3ky13 — 28/07/2026 — post](https://x.com/lu3ky13/status/2082087899651088735) — 28/07/2026 09:56 (America/Fortaleza)
- **513.** [@bountywriteups — 27/01/2026 — post](https://x.com/bountywriteups/status/2016143609204986167) — 27/01/2026 10:37 (America/Fortaleza)
- **514.** [@whotfbunny — 18/07/2026 — post](https://x.com/whotfbunny/status/2078412373829054706) — 18/07/2026 06:31 (America/Fortaleza)
- **515.** [@whotfbunny — 15/07/2026 — post](https://x.com/whotfbunny/status/2077323249130623153) — 15/07/2026 06:23 (America/Fortaleza)
- **516.** [@whotfbunny — 13/08/2026 — post](https://x.com/whotfbunny/status/2087994004470448190) — 13/08/2026 17:05 (America/Fortaleza)
- **517.** [@NitinGavhane_ — 04/10/2026 — post](https://x.com/NitinGavhane_/status/2106617744674459914) — 04/10/2026 02:29 (America/Fortaleza)
- **518.** [@NitinGavhane_ — 27/09/2026 — post](https://x.com/NitinGavhane_/status/2104375465549189584) — 27/09/2026 21:59 (America/Fortaleza)
- **519.** [@NitinGavhane_ — 27/08/2026 — post](https://x.com/NitinGavhane_/status/2093061190520021393) — 27/08/2026 16:40 (America/Fortaleza)
- **520.** [@whotfbunny — 11/08/2026 — post](https://x.com/whotfbunny/status/2087273251454255578) — 11/08/2026 17:21 (America/Fortaleza)
- **521.** [@yu5k3 — 11/12/2024 — post](https://x.com/yu5k3/status/1866814207355736426) — 11/12/2024 08:56 (America/Fortaleza)
- **522.** [@NitinGavhane_ — 25/09/2026 — post](https://x.com/NitinGavhane_/status/2103359026025386057) — 25/09/2026 02:40 (America/Fortaleza)
- **523.** [@yogsec — 12/10/2026 — post](https://x.com/yogsec/status/2109547100002226435) — 12/10/2026 04:29 (America/Fortaleza)
- **524.** [@yogsec — 03/10/2026 — post](https://x.com/yogsec/status/2106280323885740409) — 03/10/2026 04:08 (America/Fortaleza)
- **525.** [@yogsec — 26/09/2026 — post](https://x.com/yogsec/status/2103867577806323775) — 26/09/2026 12:21 (America/Fortaleza)
- **526.** [@yogsec — 25/09/2026 — post](https://x.com/yogsec/status/2103424486674711000) — 25/09/2026 07:00 (America/Fortaleza)
- **527.** [@NitinGavhane_ — 06/09/2026 — post](https://x.com/NitinGavhane_/status/2096681196021567700) — 06/09/2026 16:25 (America/Fortaleza)
- **528.** [@NitinGavhane_ — 18/09/2026 — post](https://x.com/NitinGavhane_/status/2100824498589315442) — 18/09/2026 02:49 (America/Fortaleza)
- **529.** [@KirollosBotros1 — 16/07/2024 — post](https://x.com/KirollosBotros1/status/1813220584009990167) — 16/07/2024 11:34 (America/Fortaleza)
- **530.** [@NitinGavhane_ — 04/09/2026 — post](https://x.com/NitinGavhane_/status/2095974791937478817) — 04/09/2026 17:38 (America/Fortaleza)
- **531.** [@InonShkedy — 28/06/2023 — post](https://x.com/InonShkedy/status/1673908088162713608) — 28/06/2023 01:16 (America/Fortaleza)
- **532.** [@InonShkedy — 27/06/2023 — post](https://x.com/InonShkedy/status/1673530341263388673) — 27/06/2023 00:15 (America/Fortaleza)
- **533.** [@InonShkedy — 25/06/2023 — post](https://x.com/InonShkedy/status/1673157430472048640) — 25/06/2023 23:33 (America/Fortaleza)
- **534.** [@InonShkedy — 19/06/2023 — post](https://x.com/InonShkedy/status/1670652994130411520) — 19/06/2023 01:41 (America/Fortaleza)
- **535.** [@InonShkedy — 23/06/2023 — post](https://x.com/InonShkedy/status/1672091054172979203) — 23/06/2023 00:55 (America/Fortaleza)
- **536.** [@InonShkedy — 22/06/2023 — post](https://x.com/InonShkedy/status/1671740613555810305) — 22/06/2023 01:43 (America/Fortaleza)
- **537.** [@InonShkedy — 16/06/2023 — post](https://x.com/InonShkedy/status/1669745881694846977) — 16/06/2023 13:36 (America/Fortaleza)
- **538.** [@InonShkedy — 15/06/2023 — post](https://x.com/InonShkedy/status/1669364893709918210) — 15/06/2023 12:23 (America/Fortaleza)
- **539.** [@InonShkedy — 14/06/2023 — post](https://x.com/InonShkedy/status/1668835034751442944) — 14/06/2023 01:17 (America/Fortaleza)
- **540.** [@InonShkedy — 13/06/2023 — post](https://x.com/InonShkedy/status/1668637610565156866) — 13/06/2023 12:13 (America/Fortaleza)
- **541.** [@InonShkedy — 12/06/2023 — post](https://x.com/InonShkedy/status/1668285373045420033) — 12/06/2023 12:53 (America/Fortaleza)
- **542.** [@InonShkedy — 10/06/2023 — post](https://x.com/InonShkedy/status/1667519935533268994) — 10/06/2023 10:11 (America/Fortaleza)
- **543.** [@InonShkedy — 09/06/2023 — post](https://x.com/InonShkedy/status/1667013999324536833) — 09/06/2023 00:41 (America/Fortaleza)
- **544.** [@InonShkedy — 02/06/2023 — post](https://x.com/InonShkedy/status/1664489666828029952) — 02/06/2023 01:30 (America/Fortaleza)
- **545.** [@InonShkedy — 28/07/2021 — post](https://x.com/InonShkedy/status/1420412479079862280) — 28/07/2021 12:54 (America/Fortaleza)
- **546.** [@InonShkedy — 27/07/2021 — post](https://x.com/InonShkedy/status/1420032891283775495) — 27/07/2021 11:46 (America/Fortaleza)
- **547.** [@InonShkedy — 27/07/2021 — post](https://x.com/InonShkedy/status/1419868786111492098) — 27/07/2021 00:54 (America/Fortaleza)
- **548.** [@InonShkedy — 26/07/2021 — post](https://x.com/InonShkedy/status/1419687105811394560) — 26/07/2021 12:52 (America/Fortaleza)
- **549.** [@InonShkedy — 29/06/2023 — post](https://x.com/InonShkedy/status/1674266315568082944) — 29/06/2023 00:59 (America/Fortaleza)
- **550.** [@InonShkedy — 24/06/2023 — post](https://x.com/InonShkedy/status/1672465889466220545) — 24/06/2023 01:45 (America/Fortaleza)
- **551.** [@InonShkedy — 11/06/2023 — post](https://x.com/InonShkedy/status/1668032131551862786) — 11/06/2023 20:07 (America/Fortaleza)
- **552.** [@InonShkedy — 20/06/2023 — post](https://x.com/InonShkedy/status/1670996194682601472) — 20/06/2023 00:25 (America/Fortaleza)
- **553.** [@3nc0d3dGuY — 11/05/2026 — post](https://x.com/3nc0d3dGuY/status/2053867260352311509) — 11/05/2026 12:58 (America/Fortaleza)
- **554.** [@fuxksniper — 22/08/2020 — post](https://x.com/fuxksniper/status/1297092948996141056) — 22/08/2020 05:47 (America/Fortaleza)
- **555.** [@NitinGavhane_ — 20/09/2026 — post](https://x.com/NitinGavhane_/status/2101764886598660533) — 20/09/2026 17:06 (America/Fortaleza)
- **556.** [@NitinGavhane_ — 31/08/2026 — post](https://x.com/NitinGavhane_/status/2094511201405579403) — 31/08/2026 16:42 (America/Fortaleza)
- **557.** [@daffailhamr127 — 10/08/2025 — post](https://x.com/daffailhamr127/status/1954499244380815693) — 10/08/2025 08:05 (America/Fortaleza)
- **558.** [@Secuaudit — 08/06/2026 — post](https://x.com/Secuaudit/status/2063992461102391612) — 08/06/2026 11:32 (America/Fortaleza)
- **559.** [@InonShkedy — 04/06/2023 — post](https://x.com/InonShkedy/status/1665259739117154304) — 04/06/2023 04:30 (America/Fortaleza)
- **560.** [@InonShkedy — 25/06/2023 — post](https://x.com/InonShkedy/status/1672969237520850944) — 25/06/2023 11:05 (America/Fortaleza)
- **561.** [@stillbigjosh — 06/07/2020 — post](https://x.com/stillbigjosh/status/1280069884517457920) — 06/07/2020 06:23 (America/Fortaleza)
- **562.** [@InonShkedy — 02/07/2021 — post](https://x.com/InonShkedy/status/1410812608001851392) — 02/07/2021 01:08 (America/Fortaleza)
- **563.** [@albinowax — 25/02/2021 — post](https://x.com/albinowax/status/1364935801574985729) — 25/02/2021 10:50 (America/Fortaleza)
- **564.** [@InonShkedy — 11/07/2021 — post](https://x.com/InonShkedy/status/1414257809403809793) — 11/07/2021 13:18 (America/Fortaleza)
- **565.** [@InonShkedy — 14/07/2021 — post](https://x.com/InonShkedy/status/1415321434654748682) — 14/07/2021 11:45 (America/Fortaleza)
- **566.** [@bountywriteups — 26/07/2024 — post](https://x.com/bountywriteups/status/1816773450943345011) — 26/07/2024 06:51 (America/Fortaleza)
- **567.** [@InonShkedy — 01/06/2023 — post](https://x.com/InonShkedy/status/1664127989133574145) — 01/06/2023 01:33 (America/Fortaleza)
- **568.** [@therceman — 10/10/2023 — post](https://x.com/therceman/status/1711827669325611399) — 10/10/2023 16:34 (America/Fortaleza)
- **569.** [@ElijahSava15849 — 19/07/2025 — post](https://x.com/ElijahSava15849/status/1946625598148727068) — 19/07/2025 14:38 (America/Fortaleza)
- **570.** [@ElijahSava15849 — 20/07/2025 — post](https://x.com/ElijahSava15849/status/1946905736073646571) — 20/07/2025 09:11 (America/Fortaleza)
- **571.** [@InonShkedy — 08/07/2021 — post](https://x.com/InonShkedy/status/1413129905420840961) — 08/07/2021 10:36 (America/Fortaleza)
- **572.** [@whotfbunny — 09/08/2026 — post](https://x.com/whotfbunny/status/2086512462791368909) — 09/08/2026 14:58 (America/Fortaleza)
- **573.** [@0xRAYAN7 — 20/08/2025 — post](https://x.com/0xRAYAN7/status/1958209260715737346) — 20/08/2025 13:47 (America/Fortaleza)
- **574.** [@InonShkedy — 21/06/2023 — post](https://x.com/InonShkedy/status/1671401094344237057) — 21/06/2023 03:14 (America/Fortaleza)
- **575.** [@InonShkedy — 07/06/2023 — post](https://x.com/InonShkedy/status/1666317804335685640) — 07/06/2023 02:34 (America/Fortaleza)
- **576.** [@InonShkedy — 17/06/2023 — post](https://x.com/InonShkedy/status/1670052801911595009) — 17/06/2023 09:56 (America/Fortaleza)
- **577.** [@InonShkedy — 06/06/2023 — post](https://x.com/InonShkedy/status/1666187807914700800) — 06/06/2023 17:58 (America/Fortaleza)
- **578.** [@InonShkedy — 08/06/2023 — post](https://x.com/InonShkedy/status/1666785946522595328) — 08/06/2023 09:35 (America/Fortaleza)
- **579.** [@InonShkedy — 01/06/2023 — post](https://x.com/InonShkedy/status/1664126108751609856) — 01/06/2023 01:25 (America/Fortaleza)
- **580.** [@yogsec — 24/10/2026 — post](https://x.com/yogsec/status/2114163145564725290) — 24/10/2026 22:12 (America/Fortaleza)
- **581.** [@yogsec — 11/10/2026 — post](https://x.com/yogsec/status/2109301314794692782) — 11/10/2026 12:13 (America/Fortaleza)
- **582.** [@yogsec — 28/10/2026 — post](https://x.com/yogsec/status/2115532474768109995) — 28/10/2026 16:53 (America/Fortaleza)
- **583.** [@a13h1_ — 22/03/2024 — post](https://x.com/a13h1_/status/1771052317195817192) — 22/03/2024 02:52 (America/Fortaleza)
- **584.** [@InonShkedy — 03/07/2021 — post](https://x.com/InonShkedy/status/1411441876159414277) — 03/07/2021 18:49 (America/Fortaleza)
- **585.** [@albinowax — 14/04/2025 — post](https://x.com/albinowax/status/1911740800364392493) — 14/04/2025 08:18 (America/Fortaleza)
- **586.** [@NitinGavhane_ — 30/09/2026 — post](https://x.com/NitinGavhane_/status/2105213333385474375) — 30/09/2026 05:29 (America/Fortaleza)
- **587.** [@NitinGavhane_ — 05/09/2026 — post](https://x.com/NitinGavhane_/status/2096324126889878015) — 05/09/2026 16:46 (America/Fortaleza)
- **588.** [@NitinGavhane_ — 16/09/2026 — post](https://x.com/NitinGavhane_/status/2100091831753339340) — 16/09/2026 02:18 (America/Fortaleza)
- **589.** [@InonShkedy — 06/07/2021 — post](https://x.com/InonShkedy/status/1412245798809747456) — 06/07/2021 00:03 (America/Fortaleza)
- **590.** [@InonShkedy — 30/07/2021 — post](https://x.com/InonShkedy/status/1421088668555653121) — 30/07/2021 09:41 (America/Fortaleza)
- **591.** [@InonShkedy — 12/07/2021 — post](https://x.com/InonShkedy/status/1414556268207935490) — 12/07/2021 09:04 (America/Fortaleza)
- **592.** [@InonShkedy — 22/07/2021 — post](https://x.com/InonShkedy/status/1418059170469777411) — 22/07/2021 01:03 (America/Fortaleza)
- **593.** [@InonShkedy — 23/07/2021 — post](https://x.com/InonShkedy/status/1418580162757677065) — 23/07/2021 11:34 (America/Fortaleza)
- **594.** [@InonShkedy — 07/07/2021 — post](https://x.com/InonShkedy/status/1412795100409761792) — 07/07/2021 12:26 (America/Fortaleza)
- **595.** [@InonShkedy — 10/07/2021 — post](https://x.com/InonShkedy/status/1413864765701730308) — 10/07/2021 11:16 (America/Fortaleza)
- **596.** [@viehgroup — 04/12/2025 — post](https://x.com/viehgroup/status/1996472118389899500) — 04/12/2025 03:50 (America/Fortaleza)
- **597.** [@NitinGavhane_ — 10/09/2026 — post](https://x.com/NitinGavhane_/status/2098119971222221016) — 10/09/2026 15:42 (America/Fortaleza)
- **598.** [@whotfbunny — 22/07/2026 — post](https://x.com/whotfbunny/status/2080018357676614049) — 22/07/2026 16:53 (America/Fortaleza)
- **599.** [@NitinGavhane_ — 23/09/2026 — post](https://x.com/NitinGavhane_/status/2102695826195657202) — 23/09/2026 06:45 (America/Fortaleza)
- **600.** [@NitinGavhane_ — 21/09/2026 — post](https://x.com/NitinGavhane_/status/2102151475682222409) — 21/09/2026 18:42 (America/Fortaleza)

---

## Contagem das fontes deste volume

- Dicas: **100** (501–600)
- Posts únicos do X citados: **100**
- Autores únicos citados: **24**
- Fichas com reuso transparente de um post já citado neste volume: nenhuma
- Autores (ordem alfabética): @0xRAYAN7, @3nc0d3dGuY, @a13h1_, @albinowax, @Assass1nmarcos, @bountywriteups, @daffailhamr127, @ElijahSava15849, @ethical_h4ck3r_, @fuxksniper, @ghostlulz1337, @InonShkedy, @KirollosBotros1, @L3onid1s, @lu3ky13, @NitinGavhane_, @rsgbengii, @Secuaudit, @stillbigjosh, @therceman, @viehgroup, @whotfbunny, @yogsec, @yu5k3

Fim do volume 501–600. Total acumulado validado: 500/1000 (100 originais + 100 no volume 101–200 + 100 no 201–300 + 100 no 301–400 + 100 neste). Faltam 500. Produzido em 9 de novembro de 2026 (America/Fortaleza) a partir de leituras públicas no X, sem publicar, curtir, seguir ou contatar nenhuma conta.
