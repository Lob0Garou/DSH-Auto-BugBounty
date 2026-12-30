# 300 dicas de bug bounty a partir do X — volume 701–1000

**Continuação do guia prático para hunters em HackerOne e Bugcrowd**

Pesquisa pública no X compilada em 11 de novembro de 2026 (America/Fortaleza).  
Texto em português brasileiro. Este volume acrescenta as fichas **701 a 1000**. É o volume final da série editorial; não reconstrói as 001–700.

O original permanece em `/workspace/100-dicas-bug-bounty-a-partir-do-x.pdf` e `.md` (não alterado).

---

## Aviso de escopo e uso autorizado (vale para todas as fichas deste volume)

Teste **somente** alvos com autorização explícita: programas de bug bounty ou VDP, laboratórios oficiais e aplicações suas. Escopo inclui operações, dados, intensidade, ferramentas e uso de IA. Exemplos são hipotéticos e usam contas, canários e dados que o hunter controla. Este guia **não** recomenda exfiltrar segredos, manter persistência, evadir WAF de borda ou limites como objetivo abusivo, nem causar impacto destrutivo. Testes de sanitizer e de contexto XSS do próprio app, com canário e evidência mínima, entram quando o post os sustenta. Técnicas dual-use (SSRF, command injection, SAML, LDAP) pedem evidência mínima e limpeza. Relatos no X não são prova universal.

A orientação ética global está aqui para não repetir o mesmo parágrafo em cada ficha.

---

## Como este volume foi feito

- **Origem:** leituras públicas no X (`search_posts_all`): NitinGavhane_ Day N/999; InonShkedy tips; yogsec/whotfbunny; albinowax; zseano; BRuteLogic; intigriti; 0xRAYAN7.
- **Deduplicação:** cada ficha varia mecanismo, hipótese, procedimento de evidência, contexto material ou uma decisão metodológica real em relação às 001–600 e às irmãs deste volume. Não é reformulação nem combinação artificial vetor×endpoint.
- **Autores:** 94 autores distintos neste volume (InonShkedy, NitinGavhane_, yogsec, albinowax, whotfbunny, 0xRAYAN7 e outros).
- **Posts:** 295 URLs únicas para 300 fichas. Fichas que compartilham um post o declaram (um tweet com várias teses independentes).
- **Fontes mais finas:** alguns posts (sobretudo roundups de write-ups) nomeiam a classe e apontam um artigo; o resumo fiel para no texto visível e a elaboração é do guia.
- **Imagens:** conteúdo técnico que existia só em card/imagem não foi inventado.
- **Sem testes em alvos reais, sem publicação, likes ou follows.**

---

## O que este volume acrescenta (leitura rápida)

Se você já leu as 001–700, priorize aqui:

1. **HTTP reuse/smuggling fino (701–704, 929, 974):** pre-grant write, reuse predicate, H3 framing, parser debt — além de CL.TE clássico.
2. **Mobile/nuvem (705–710, 855, 875, 984):** endsWith host, intent extras, WebAuthn PRF, S3 ownership races, MAUI splits, keys em APK.
3. **Lógica de negócio/pagamentos (731–737, 752, 803, 925, 998):** gift cards, single-packet race, refunds, subscription, quantity fracionária, quota race.
4. **AI/agents (843, 941–942, 978/968):** prompt injection direto/indireto e seed via URL em agents.
5. **Auth/reset/MFA (739–748, 865, 973, 986–988, 997):** Host/HPP/token reuse/OTP leak/MFA skip/2FA param.
6. **Metodologia e evidência (761–764, 908–909, 922, 1000):** reports, chains, AI drafts, Bambda, reteste.

---

## Sumário

### Programas, escopo e autorização

- [859. Scraper OpenBugBounty para programas/domínios](#-859-scraper openbugbounty para programas/domínios)
- [894. Programas novos e features novas](#-894-programas novos e features novas)
- [912. Labs Host header na WebSecAcademy](#-912-labs host header na websecacademy)
- [922. Não envie PoC AI/scanner sem verificar](#-922-não envie poc ai/scanner sem verificar)
- [990. Alvos pagos/manual setup têm menos hunters](#-990-alvos pagos/manual setup têm menos hunters)

### Reconhecimento e superfície

- [715. SocialHunter: handles mortos em links sociais viram takeover de marca](#-715-socialhunter: handles mortos em links sociais viram takeover de marca)
- [719. /_wpeprivate/config.json em WordPress Engine: segredos de config](#-719-/_wpeprivate/config.json em wordpress engine: segredos de config)
- [743. Exposed .git: git-dumper no webroot](#-743-exposed .git: git-dumper no webroot)
- [758. Subdomain takeover: CNAME dangling S3/GH Pages/Heroku/Azure](#-758-subdomain takeover: cname dangling s3/gh pages/heroku/azure)
- [785. Origin IP atrás de Cloudflare via Censys scan data](#-785-origin ip atrás de cloudflare via censys scan data)
- [786. phpinfo exposto: config, paths, variáveis](#-786-phpinfo exposto: config, paths, variáveis)
- [792. Nuclei mobile templates em APK decompilado](#-792-nuclei mobile templates em apk decompilado)
- [796. JS archived versions: endpoints e secrets legados](#-796-js archived versions: endpoints e secrets legados)
- [797. Crawl com UA desktop e mobile: superficies diferentes](#-797-crawl com ua desktop e mobile: superficies diferentes)
- [804. Drupal: tip de fuzz específico (adrien_jeanneau)](#-804-drupal: tip de fuzz específico (adrien_jeanneau))
- [807. Labirinto de info disclosure (Random_Robbie tip)](#-807-labirinto de info disclosure (random_robbie tip))
- [816. WordPress: /wp-admin/install.php mostra login movido (sw33tLie)](#-816-wordpress: /wp-admin/install.php mostra login movido (sw33tlie))
- [818. robots.txt + sitemap.xml primeiro (recon 30s)](#-818-robots.txt + sitemap.xml primeiro (recon 30s))
- [819. %c0 para revelar nome de bucket S3 interno](#-819-%c0 para revelar nome de bucket s3 interno)
- [820. CSP whitelists buckets mortos — abuse o directive](#-820-csp whitelists buckets mortos — abuse o directive)
- [825. GCP free tier como lab de hunting (cametome006)](#-825-gcp free tier como lab de hunting (cametome006))
- [831. README.md em subdomínios → repo GitHub e issues](#-831-readme.md em subdomínios → repo github e issues)
- [833. Burp Find references: de onde o endpoint foi chamado (Regala_)](#-833-burp find references: de onde o endpoint foi chamado (regala_))
- [835. WordPress /wp-json/wp/v2/users enum (rootxvishal)](#-835-wordpress /wp-json/wp/v2/users enum (rootxvishal))
- [837. JSLuice em Drive/S3/API links (08hakr)](#-837-jsluice em drive/s3/api links (08hakr))
- [838. AI-powered directory fuzz tech-specific (0xSabir)](#-838-ai-powered directory fuzz tech-specific (0xsabir))
- [842. ffuf+gau acham access tokens; valide com KeyHacks](#-842-ffuf+gau acham access tokens; valide com keyhacks)
- [850. PDF keyword crawler: secrets em PDFs públicos](#-850-pdf keyword crawler: secrets em pdfs públicos)
- [851. .github/workflows/*.yml na wordlist — CI/DB leaks](#-851-.github/workflows/*.yml na wordlist — ci/db leaks)
- [854. Shodan dork RocketMQ console](#-854-shodan dork rocketmq console)
- [857. Wordlist curta de dumps esquecidos](#-857-wordlist curta de dumps esquecidos)
- [863. Hangouts Chat webhook keys no GitHub](#-863-hangouts chat webhook keys no github)
- [867. DevTools: fetch/axios /api /graphql no JS](#-867-devtools: fetch/axios /api /graphql no js)
- [869. gau|grep links de cloud storage](#-869-gau|grep links de cloud storage)
- [870. gauplus|grep .env/.bak/.old](#-870-gauplus|grep .env/.bak/.old)
- [872. waybackurls|grep key=|api_key=|token=](#-872-waybackurls|grep key=|api_key=|token=)
- [874. APIs leftover de versões antigas do app](#-874-apis leftover de versões antigas do app)
- [880. Open Redirect kit: bypass/XSS/SVG/params](#-880-open redirect kit: bypass/xss/svg/params)
- [884. Sempre teste .js.map](#-884-sempre teste .js.map)
- [885. Nexus Repository Manager no escopo](#-885-nexus repository manager no escopo)
- [889. Wordlist Flask via GitHub API](#-889-wordlist flask via github api)
- [897. Endpoints paid na conta free](#-897-endpoints paid na conta free)
- [899. Dork GitHub Pages takeover](#-899-dork github pages takeover)
- [902. Self-register as employee → offers privadas](#-902-self-register as employee → offers privadas)
- [904. Trufflehog addon para secrets](#-904-trufflehog addon para secrets)
- [905. gau acha endpoints de balance/history](#-905-gau acha endpoints de balance/history)
- [921. Eval Villain: params processados no DOM](#-921-eval villain: params processados no dom)
- [943. 404 subs ainda têm params/dorks](#-943-404 subs ainda têm params/dorks)
- [944. LinkedIn resumes revelam projetos/URLs](#-944-linkedin resumes revelam projetos/urls)
- [949. Mais wordlists para fuzz](#-949-mais wordlists para fuzz)
- [952. Diff de listas de subdomínios old vs new](#-952-diff de listas de subdomínios old vs new)
- [953. wget mirror com timestamps](#-953-wget mirror com timestamps)
- [954. Credenciais em logs acessíveis](#-954-credenciais em logs acessíveis)
- [960. Lista de domínios H1 para dorks](#-960-lista de domínios h1 para dorks)
- [961. Wordlist a partir de mail files](#-961-wordlist a partir de mail files)
- [968. Subdomain takeover via dangling NS](#-968-subdomain takeover via dangling ns)
- [975. Directory listing /backup /uploads /logs](#-975-directory listing /backup /uploads /logs)
- [976. Forced browsing: backup.zip admin.bak .DS_Store](#-976-forced browsing: backup.zip admin.bak .ds_store)

### Metodologia manual

- [757. HPP: ?role=user&role=admin interpretado diferente por camada](#-757-hpp: ?role=user&role=admin interpretado diferente por camada)
- [811. Content-Type swap que muda o parser (inhibitor181)](#-811-content-type swap que muda o parser (inhibitor181))
- [946. Tools falharam? Handcraft](#-946-tools falharam? handcraft)
- [955. Comandos ls úteis em lab](#-955-comandos ls úteis em lab)
- [956. List active users — só lab/OS authorized](#-956-list active users — só lab/os authorized)

### Metodologia e inventário

- [711. A/B testing em produção: o mesmo input pode cair em path seguro ou vulnerável](#-711-a/b testing em produção: o mesmo input pode cair em path seguro ou vulnerável)
- [913. Param Miner bruteforce infinito a,b,aa…](#-913-param miner bruteforce infinito a,b,aa…)
- [914. Param Miner wordlist infosec_au](#-914-param miner wordlist infosec_au)
- [923. Thread Intigriti de 12 tips → checklist](#-923-thread intigriti de 12 tips → checklist)

### Metodologia e evidência

- [908. Bambda filtra anomalias em 250k requests](#-908-bambda filtra anomalias em 250k requests)

### Auth, authZ e IDOR

- [738. Enumeração via password-reset: respostas distintas valid/invalid](#-738-enumeração via password-reset: respostas distintas valid/invalid)
- [787. UUID field aceita email/ID além do UUID](#-787-uuid field aceita email/id além do uuid)
- [813. UUID + ID legado na mesma app (hunter0x7)](#-813-uuid + id legado na mesma app (hunter0x7))
- [836. TOCTOU signup: múltiplas contas no mesmo email/identity](#-836-toctou signup: múltiplas contas no mesmo email/identity)
- [840. Email verification missing: recriar conta deletada e herdar dados](#-840-email verification missing: recriar conta deletada e herdar dados)
- [890. Logout CSRF e tokens só em forms logados](#-890-logout csrf e tokens só em forms logados)

### Controle de acesso e IDOR

- [755. IDOR só mudando o método HTTP (GET↔POST/PUT)](#-755-idor só mudando o método http (get↔post/put))
- [765. HTTP method bypass: PUT/PATCH/X-HTTP-Method-Override](#-765-http method bypass: put/patch/x-http-method-override)
- [802. ID imprevisível? Busque outro endpoint que lista IDs](#-802-id imprevisível? busque outro endpoint que lista ids)
- [827. IDOR workflow por request em APIs (CyberMehul)](#-827-idor workflow por request em apis (cybermehul))
- [877. B2B manage org: add cross-org + export](#-877-b2b manage org: add cross-org + export)
- [948. Priv-esc writeup → admin transferível](#-948-priv-esc writeup → admin transferível)
- [958. Primeiro bounty com IDOR](#-958-primeiro bounty com idor)
- [994. Fix incomplete: reteste privilege escalation](#-994-fix incomplete: reteste privilege escalation)

### APIs e GraphQL

- [815. Mais de uma API? teste as duas (filedescriptor tip)](#-815-mais de uma api? teste as duas (filedescriptor tip))

### GraphQL e API

- [742. BOLA em GraphQL node(id:) com base64 User:123](#-742-bola em graphql node(id:) com base64 user:123)
- [760. GraphQL introspection ligada: schema completo via __schema](#-760-graphql introspection ligada: schema completo via __schema)
- [993. GraphQL batching/alias para rate/auth bypass](#-993-graphql batching/alias para rate/auth bypass)

### Lógica de negócio, pagamentos e estados

- [731. Gift card: reuso, transferência e uso após consumo](#-731-gift card: reuso, transferência e uso após consumo)
- [732. Race em POST /api/coupon/redeem (TOCTOU)](#-732-race em post /api/coupon/redeem (toctou))
- [733. Refund duplicado: POST /api/refund repetível](#-733-refund duplicado: post /api/refund repetível)
- [734. Payment confirm sem verificação server-side do PSP](#-734-payment confirm sem verificação server-side do psp)
- [735. Upgrade de subscription sem validar plan/price](#-735-upgrade de subscription sem validar plan/price)
- [736. Account delete com pedidos/subscriptions pendentes](#-736-account delete com pedidos/subscriptions pendentes)
- [737. Price change: servidor confia no preço do client](#-737-price change: servidor confia no preço do client)
- [752. Race de cupom com single-packet attack (20+ paralelos)](#-752-race de cupom com single-packet attack (20+ paralelos))
- [766. quantity=-1 ou price=0.01 no cart](#-766-quantity=-1 ou price=0.01 no cart)
- [803. Price manipulation via cupons (stacking/limites)](#-803-price manipulation via cupons (stacking/limites))
- [830. Price manipulation pela quantity fracionária (lutfumertceylan)](#-830-price manipulation pela quantity fracionária (lutfumertceylan))
- [895. Races além de cupom: jobs/uploads](#-895-races além de cupom: jobs/uploads)
- [924. verify-email sem binding de secret](#-924-verify-email sem binding de secret)
- [925. Withdraw com fluxo/valores inesperados](#-925-withdraw com fluxo/valores inesperados)
- [998. Race quota bypass unlimited resources](#-998-race quota bypass unlimited resources)

### Lógica de negócio e mass assignment

- [756. Mass assignment: role/is_admin/email_verified no body](#-756-mass assignment: role/is_admin/email_verified no body)
- [832. PATCH/PUT: fuzz campos server-controlled (malba0x)](#-832-patch/put: fuzz campos server-controlled (malba0x))
- [934. Mass assignment isAdmin fuzz](#-934-mass assignment isadmin fuzz)
- [935. Mass assignment role/verified/balance](#-935-mass assignment role/verified/balance)
- [938. Mass assignment tip#16 role fields](#-938-mass assignment tip#16 role fields)

### Autenticação e rate limit

- [823. Rate limit bypass com X-Forwarded-For na OTP](#-823-rate limit bypass com x-forwarded-for na otp)
- [841. Rate limit bypass headers lista (Omarzzu)](#-841-rate limit bypass headers lista (omarzzu))
- [878. Checklist proteções AuthN: throttle/lockout/captcha](#-878-checklist proteções authn: throttle/lockout/captcha)
- [963. %00 null byte bypass de rate limit](#-963-%00 null byte bypass de rate limit)
- [996. Missing rate limit em endpoint sensível](#-996-missing rate limit em endpoint sensível)

### Sessão, OAuth e ATO

- [707. WebAuthn PRF Q(x)=P(D(x)): compatibilidade cross-device quebra isolamento](#-707-webauthn prf q(x)=p(d(x)): compatibilidade cross-device quebra isolamento)
- [713. UUID→ID numérico legado: o mesmo objeto aceita dois identificadores](#-713-uuid→id numérico legado: o mesmo objeto aceita dois identificadores)
- [739. Password reset poisoning via Host/X-Forwarded-Host](#-739-password reset poisoning via host/x-forwarded-host)
- [740. HPP no reset: ?email=victim&email=attacker](#-740-hpp no reset: ?email=victim&email=attacker)
- [741. Token de sessão não invalidado em logout/password change](#-741-token de sessão não invalidado em logout/password change)
- [747. Session fixation: session id pré-auth forçado na vítima](#-747-session fixation: session id pré-auth forçado na vítima)
- [748. JWT alg confusion RS256→HS256 com public key](#-748-jwt alg confusion rs256→hs256 com public key)
- [754. Cookies sem Secure/HttpOnly/SameSite em HTTP](#-754-cookies sem secure/httponly/samesite em http)
- [759. Open redirect → ATO: roubo de OAuth via redirect_uri](#-759-open redirect → ato: roubo de oauth via redirect_uri)
- [794. ATO via Host no reset (POST /reset-pwd Host: attacker)](#-794-ato via host no reset (post /reset-pwd host: attacker))
- [805. SSO endpoints antes do redirect: bugs na página intermediária](#-805-sso endpoints antes do redirect: bugs na página intermediária)
- [828. SameSite=Lax não salva CSRF em POST top-level + 303 (ethical_h4ck3r_)](#-828-samesite=lax não salva csrf em post top-level + 303 (ethical_h4ck3r_))
- [849. Unicode em email/username: DB igual, SMTP diferente](#-849-unicode em email/username: db igual, smtp diferente)
- [852. Instrumente o fluxo completo de reset no proxy antes de fuzzar](#-852-instrumente o fluxo completo de reset no proxy antes de fuzzar)
- [865. Session fixation via ?sessionid=/PHPSESSID=](#-865-session fixation via ?sessionid=/phpsessid=)
- [866. Host/XFH no reset com ênfase em contas próprias](#-866-host/xfh no reset com ênfase em contas próprias)
- [876. B2B accept_invite em nome da vítima](#-876-b2b accept_invite em nome da vítima)
- [882. OWASP A2 broken auth/session → ATO mapa](#-882-owasp a2 broken auth/session → ato mapa)
- [891. Open redirect userinfo victim.com@evil](#-891-open redirect userinfo victim.com@evil)
- [915. Pesquisa: hijack de e-mails de reset e trust SMTP](#-915-pesquisa: hijack de e-mails de reset e trust smtp)
- [928. Host injection em reset/verify/redirects](#-928-host injection em reset/verify/redirects)
- [930. Reset sem validar token](#-930-reset sem validar token)
- [931. Open redirect //evil.com](#-931-open redirect //evil.com)
- [957. Aprenda ATO de reset via writeup](#-957-aprenda ato de reset via writeup)
- [962. Mapa multi-classe para ATO](#-962-mapa multi-classe para ato)
- [965. Remember-me cookie previsível/forjável](#-965-remember-me cookie previsível/forjável)
- [969. Open redirect path-based /redirect//evil](#-969-open redirect path-based /redirect//evil)
- [971. Reset token leak no response/headers](#-971-reset token leak no response/headers)
- [973. MFA/2FA bypass pulando o step OTP](#-973-mfa/2fa bypass pulando o step otp)
- [978. Email verification link com Host poison](#-978-email verification link com host poison)
- [979. ATO via IDN homograph no e-mail](#-979-ato via idn homograph no e-mail)
- [980. JWT kid header injection path/SQLi](#-980-jwt kid header injection path/sqli)
- [986. OTP vazado na response de send-otp](#-986-otp vazado na response de send-otp)
- [987. Password reset link reuse / tokens velhos](#-987-password reset link reuse / tokens velhos)
- [988. Email verification bypass re-register tricks](#-988-email verification bypass re-register tricks)
- [997. 2FA bypass mudando um parâmetro](#-997-2fa bypass mudando um parâmetro)

### XSS e cliente

- [712. CSP frame-src self: iframe 404 no mesmo host bypassa a política](#-712-csp frame-src self: iframe 404 no mesmo host bypassa a política)
- [714. mXSS com select/style: o browser remove style e o sanitizer não](#-714-mxss com select/style: o browser remove style e o sanitizer não)
- [717. JSON Content-Type + ;.html no Firefox: o browser trata como HTML](#-717-json content-type + ;.html no firefox: o browser trata como html)
- [720. alert sem espaços/aspas: parent[/al/.source+/ert/.source](1)](#-720-alert sem espaços/aspas: parent[/al/.source+/ert/.source](1))
- [721. WAF bypass com entidades HTML multi-char (&fjlig; → fj)](#-721-waf bypass com entidades html multi-char (&fjlig; → fj))
- [722. Bypass de bloqueio de alert: this[x+`ert`] e unicode escapes](#-722-bypass de bloqueio de alert: this[x+`ert`] e unicode escapes)
- [728. HTML injection em templates de e-mail (invite/contact)](#-728-html injection em templates de e-mail (invite/contact))
- [768. Blind XSS em tickets/UA com callback rotulado](#-768-blind xss em tickets/ua com callback rotulado)
- [771. Prototype pollution: __proto__ / constructor em merge](#-771-prototype pollution: __proto__ / constructor em merge)
- [774. XSS em <input type=hidden> com accesskey/event tricks](#-774-xss em <input type=hidden> com accesskey/event tricks)
- [775. Quebre tags antes do XSS: feche title/textarea/style primeiro](#-775-quebre tags antes do xss: feche title/textarea/style primeiro)
- [776. input type=image no lugar de img onerror bloqueado](#-776-input type=image no lugar de img onerror bloqueado)
- [777. Split XSS entre múltiplos campos/posts: atributos quebrados](#-777-split xss entre múltiplos campos/posts: atributos quebrados)
- [778. HTML injection disclosure: <img src= sem aspas captura o resto da página](#-778-html injection disclosure: <img src= sem aspas captura o resto da página)
- [779. Blacklisted symbols: payloads alternativos no atributo](#-779-blacklisted symbols: payloads alternativos no atributo)
- [782. javascript: sinks: a href, iframe src, form action, button formaction](#-782-javascript: sinks: a href, iframe src, form action, button formaction)
- [783. WAF bloqueia eval? setTimeout("alert(1337)",0)](#-783-waf bloqueia eval? settimeout("alert(1337)",0))
- [788. Esconda XSS em SVG/Math para bypass de sanitizer](#-788-esconda xss em svg/math para bypass de sanitizer)
- [789. XSS em tags img/a — atributos e eventos (parte 1)](#-789-xss em tags img/a — atributos e eventos (parte 1))
- [790. XSS na tag input — atributos (parte 2)](#-790-xss na tag input — atributos (parte 2))
- [793. Self-XSS → reflected/stored: cache, iframe copy-paste, cookie/localStorage poison](#-793-self-xss → reflected/stored: cache, iframe copy-paste, cookie/localstorage poison)
- [822. Match/replace no proxy silencia telemetria que queima XSS](#-822-match/replace no proxy silencia telemetria que queima xss)
- [839. Polyglot XSS bruto (NetClinch)](#-839-polyglot xss bruto (netclinch))
- [847. WAF XSS bypass com separadores invisíveis (WllGates/therceman)](#-847-waf xss bypass com separadores invisíveis (wllgates/therceman))
- [856. kxss com output grepável](#-856-kxss com output grepável)
- [860. Top 25 XSS dorks OpenBugBounty](#-860-top 25 xss dorks openbugbounty)
- [861. Upload .url → XSS no Firefox](#-861-upload .url → xss no firefox)
- [864. Hidden XSS: ache document.getElementById(...).click()](#-864-hidden xss: ache document.getelementbyid(...).click())
- [873. Akamai cache deception/poisoning checklist](#-873-akamai cache deception/poisoning checklist)
- [883. Breakout </script><script> mid-script](#-883-breakout </script><script> mid-script)
- [888. Burp Match/Replace para canários XXE/SSRF/blind](#-888-burp match/replace para canários xxe/ssrf/blind)
- [900. JSON-RPC: invoque methods das docs](#-900-json-rpc: invoque methods das docs)
- [903. CSP que confia em analytics como exfil channel](#-903-csp que confia em analytics como exfil channel)
- [916. a.protocol=javascript sink maker](#-916-a.protocol=javascript sink maker)
- [917. %0a + location.protocol=javascript](#-917-%0a + location.protocol=javascript)
- [918. JS sem parênteses via protocol trick](#-918-js sem parênteses via protocol trick)
- [919. DOM Invader: prototype pollution via postMessage](#-919-dom invader: prototype pollution via postmessage)
- [939. Stored XSS em profile name/bio](#-939-stored xss em profile name/bio)
- [959. Organize corpus de XSS payloads por contexto](#-959-organize corpus de xss payloads por contexto)
- [977. XSS via PDF generator script injection](#-977-xss via pdf generator script injection)
- [982. Server-side prototype pollution → gadget/RCE lab](#-982-server-side prototype pollution → gadget/rce lab)
- [985. XSS upload: Content-Type image com HTML/SVG](#-985-xss upload: content-type image com html/svg)
- [999. Self-XSS → stored via chain](#-999-self-xss → stored via chain)

### SSRF e validação de impacto

- [745. SSRF via ?url/?image/?webhook/?fetch](#-745-ssrf via ?url/?image/?webhook/?fetch)
- [746. SSRF filter bypass: decimal/IPv6/redirect tricks](#-746-ssrf filter bypass: decimal/ipv6/redirect tricks)
- [773. SSRF via iframe em geração de PDF](#-773-ssrf via iframe em geração de pdf)
- [781. Localhost aliases para bypass de SSRF (lista)](#-781-localhost aliases para bypass de ssrf (lista))
- [806. SSRF “mágico” tip Regala_ (param miner/unkeyed)](#-806-ssrf “mágico” tip regala_ (param miner/unkeyed))
- [809. SSRF sem sorte? tip joohoi — continue o checklist](#-809-ssrf sem sorte? tip joohoi — continue o checklist)
- [826. SSRF checklist cloud metadata (Chetan tip#6) — só lab](#-826-ssrf checklist cloud metadata (chetan tip#6) — só lab)
- [896. SSRF via header injection automation](#-896-ssrf via header injection automation)
- [898. Cadeia SSRF-fix + open redirect allowlisted + metadata](#-898-cadeia ssrf-fix + open redirect allowlisted + metadata)
- [964. SSRF via redirect chain em host allowlisted](#-964-ssrf via redirect chain em host allowlisted)
- [970. SSRF parser differential backslash + @](#-970-ssrf parser differential backslash + @)
- [972. SSRF bypass DNS rebinding + open redirect](#-972-ssrf bypass dns rebinding + open redirect)

### Uploads, cache, CORS e outros vetores

- [729. Stored XSS via import CSV/XLSX com fórmula/HTML em células](#-729-stored xss via import csv/xlsx com fórmula/html em células)
- [730. XSS no Content-Disposition via filename no download](#-730-xss no content-disposition via filename no download)
- [798. Bypass de extensão em upload (lista de truques)](#-798-bypass de extensão em upload (lista de truques))
- [824. WAF bypass em file upload (Cybersapiens)](#-824-waf bypass em file upload (cybersapiens))
- [845. Upload: valide extension+MIME+magic+content (viehgroup)](#-845-upload: valide extension+mime+magic+content (viehgroup))
- [906. Formula injection: exfil DNS sem click](#-906-formula injection: exfil dns sem click)

### Mobile e cliente nativo

- [705. endsWith host check sem ponto inicial: deeplink/cookie aceitam sufixo falso](#-705-endswith host check sem ponto inicial: deeplink/cookie aceitam sufixo falso)
- [706. Intent extras em Activity exportada: IPC entrega dados sensíveis sem auth](#-706-intent extras em activity exportada: ipc entrega dados sensíveis sem auth)
- [795. APKLeaks: URIs, endpoints e secrets no APK](#-795-apkleaks: uris, endpoints e secrets no apk)
- [812. Comece mobile agora (x1m_martijn tip)](#-812-comece mobile agora (x1m_martijn tip))
- [855. Android MAUI: colete o set completo de APK splits](#-855-android maui: colete o set completo de apk splits)
- [862. Geary para confirmar XSS no app](#-862-geary para confirmar xss no app)
- [875. MobSF all-in-one mobile](#-875-mobsf all-in-one mobile)
- [887. MobApp Storage Inspector](#-887-mobapp storage inspector)
- [984. API keys em binários APK/IPA](#-984-api keys em binários apk/ipa)

### Vazamento de informação e PII

- [716. Directory listing em /var/lib/php/sessions: sessões de todos os users](#-716-directory listing em /var/lib/php/sessions: sessões de todos os users)
- [744. SPF/DKIM/DMARC ausentes: spoofing de e-mail da marca](#-744-spf/dkim/dmarc ausentes: spoofing de e-mail da marca)
- [750. JSON hijacking: array JSON em GET legível via script src](#-750-json hijacking: array json em get legível via script src)
- [772. API keys em JS bundles/source maps (grep api_key|secret)](#-772-api keys em js bundles/source maps (grep api_key|secret))
- [801. Postman Workspaces públicos com secrets](#-801-postman workspaces públicos com secrets)
- [808. O que buscar em disclosures (niksthehacker tip)](#-808-o que buscar em disclosures (niksthehacker tip))
- [810. Apache/Tomcat info disclosure (secalert tip)](#-810-apache/tomcat info disclosure (secalert tip))
- [821. Staging com cópia de dados de prod (bhavukjain1)](#-821-staging com cópia de dados de prod (bhavukjain1))
- [846. EXIF em uploads: GPS/software (wildcard_sama)](#-846-exif em uploads: gps/software (wildcard_sama))
- [848. Google Maps key com acesso Gemini (wtf_yodhha/geminiHunter)](#-848-google maps key com acesso gemini (wtf_yodhha/geminihunter))
- [936. Secrets em /api.js /config.js /main.js](#-936-secrets em /api.js /config.js /main.js)
- [937. /.env + regex AKIA/AIza/sk_live](#-937-/.env + regex akia/aiza/sk_live)
- [995. Verbose API errors disclosure](#-995-verbose api errors disclosure)

### Evidência, relatório e triagem

- [761. Título do report: o que e onde, não “Critical bug found”](#-761-título do report: o que e onde, não “critical bug found”)
- [762. Cadeia medium+low+info: impacto só aparece encadeado](#-762-cadeia medium+low+info: impacto só aparece encadeado)
- [763. Chave encontrada ≠ bug: prove o que ela destranca](#-763-chave encontrada ≠ bug: prove o que ela destranca)
- [764. Diferença de comportamento ≠ vulnerabilidade: PoC de impacto](#-764-diferença de comportamento ≠ vulnerabilidade: poc de impacto)
- [784. Peça ao LLM um rascunho de report — depois reescreva com evidência real](#-784-peça ao llm um rascunho de report — depois reescreva com evidência real)
- [879. Higiene mental: apps seguras existem](#-879-higiene mental: apps seguras existem)
- [901. PoC unlisted no YouTube](#-901-poc unlisted no youtube)
- [909. Não cite valor de bounty em writeup público](#-909-não cite valor de bounty em writeup público)
- [947. Reteste após resolved](#-947-reteste após resolved)
- [1000. Rejected GraphQL misconfig ainda ensinou triage](#-1000-rejected graphql misconfig ainda ensinou triage)

### Produtividade, automação segura e IA

- [800. Jenkins aberto: /signup e Groovy console](#-800-jenkins aberto: /signup e groovy console)
- [843. Prompt injection em LLM chatbot → data exposure](#-843-prompt injection em llm chatbot → data exposure)
- [858. Gobuster multi-host em bash](#-858-gobuster multi-host em bash)
- [886. CI token que não pode ser revogado](#-886-ci token que não pode ser revogado)
- [911. Pause all traffic no Distribute Damage](#-911-pause all traffic no distribute damage)
- [920. $collabplz com limite de memória](#-920-$collabplz com limite de memória)
- [941. Indirect prompt injection vaza OTP ao agent](#-941-indirect prompt injection vaza otp ao agent)
- [942. URL param seeda instruções no AI agent](#-942-url param seeda instruções no ai agent)
- [951. Hawkscan: bypass rate headers e filtros de status](#-951-hawkscan: bypass rate headers e filtros de status)

### HTTP, cache e borda

- [701. Pre-grant write: corpo de CONNECT/upgrade escrito antes do grant vira request fantasma](#-701-pre-grant write: corpo de connect/upgrade escrito antes do grant vira request fantasma)
- [702. Reuse predicate: Body type assert permite reuso com drain incompleto](#-702-reuse predicate: body type assert permite reuso com drain incompleto)
- [703. Promise-credited H3 framing: serializer credita bytes antes da confirmação](#-703-promise-credited h3 framing: serializer credita bytes antes da confirmação)
- [704. Reset-with-debt: parser reinicia com dívida de bytes no buffer](#-704-reset-with-debt: parser reinicia com dívida de bytes no buffer)
- [718. Tomcat path traversal via nginx ;/ — image/..;/hidden](#-718-tomcat path traversal via nginx ;/ — image/..;/hidden)
- [751. Cache deception: /account/settings.css cacheia resposta autenticada](#-751-cache deception: /account/settings.css cacheia resposta autenticada)
- [844. Web cache deception /profile → /profile.css (viehgroup)](#-844-web cache deception /profile → /profile.css (viehgroup))
- [853. Atlassian X-Atlassian-Token: no-check](#-853-atlassian x-atlassian-token: no-check)
- [868. Origin IP playbook: Censys+SecurityTrails+pingback+SMTP](#-868-origin ip playbook: censys+securitytrails+pingback+smtp)
- [871. Oráculo rápido de Host header](#-871-oráculo rápido de host header)
- [881. Web cache poisoning em 3 passos](#-881-web cache poisoning em 3 passos)
- [907. Single-packet race em outros protocolos](#-907-single-packet race em outros protocolos)
- [910. Leia cache poisoning antes de entanglement](#-910-leia cache poisoning antes de entanglement)
- [926. Cache poisoning XFH/XFS](#-926-cache poisoning xfh/xfs)
- [927. Fuzz XFH/XFS/X-Host em páginas cacheáveis](#-927-fuzz xfh/xfs/x-host em páginas cacheáveis)
- [929. HTTP request smuggling CL.TE](#-929-http request smuggling cl.te)
- [950. WCVS detecta cache deception](#-950-wcvs detecta cache deception)
- [974. HTTP request smuggling CL vs TE (yogsec curto)](#-974-http request smuggling cl vs te (yogsec curto))
- [991. URL-encode path 403→200 bypass](#-991-url-encode path 403→200 bypass)

### Nuvem e metadados

- [708. ExpectedBucketOwner só no listing: objeto acessível cross-tenant](#-708-expectedbucketowner só no listing: objeto acessível cross-tenant)
- [709. BucketAlreadyExists==OwnedByYou: race de criação cross-tenant](#-709-bucketalreadyexists==ownedbyyou: race de criação cross-tenant)
- [710. LogUri string-only: console≠API e create tardio abrem escrita cross-tenant](#-710-loguri string-only: console≠api e create tardio abrem escrita cross-tenant)
- [749. Open S3: GET bucket retorna ListBucketResult](#-749-open s3: get bucket retorna listbucketresult)
- [834. S3 404 em página: reclaim do nome do bucket (revealingimpact)](#-834-s3 404 em página: reclaim do nome do bucket (revealingimpact))
- [981. S3 takeover dangling asset references](#-981-s3 takeover dangling asset references)

### Injeção e parsers

- [723. SQLi também nas chaves do form, não só nos valores](#-723-sqli também nas chaves do form, não só nos valores)
- [724. LDAP injection em login/search com metachar * )( |](#-724-ldap injection em login/search com metachar * )( |)
- [725. NoSQL {"$ne":null} no login JSON](#-725-nosql {"$ne":null} no login json)
- [726. Command injection em ?cmd/?ping/?host com ;id](#-726-command injection em ?cmd/?ping/?host com ;id)
- [727. XXE clássico em XML/SOAP/SVG com file:///etc/passwd](#-727-xxe clássico em xml/soap/svg com file:///etc/passwd)
- [753. LFI→RCE via session file: User-Agent PHP no sess_* incluído](#-753-lfi→rce via session file: user-agent php no sess_* incluído)
- [767. SSI/wrappers: php://filter base64 em ?page=](#-767-ssi/wrappers: php://filter base64 em ?page=)
- [769. Email header injection: %0d%0aBcc: no contact form](#-769-email header injection: %0d%0abcc: no contact form)
- [770. SSTI math signals: ${7*7} → 49](#-770-ssti math signals: ${7*7} → 49)
- [780. CRLF injection payload list — headers/response splitting](#-780-crlf injection payload list — headers/response splitting)
- [791. Log4j cheatsheet: onde injetar e o que extrair](#-791-log4j cheatsheet: onde injetar e o que extrair)
- [799. Smuggle payloads em email/telefone com validação incorreta](#-799-smuggle payloads em email/telefone com validação incorreta)
- [814. Rails/Symfony tip c0rv4x — padrões de framework](#-814-rails/symfony tip c0rv4x — padrões de framework)
- [817. Laravel default config vulnerável (atul_hax)](#-817-laravel default config vulnerável (atul_hax))
- [829. Blind SQLi em JSON login com waitfor delay](#-829-blind sqli em json login com waitfor delay)
- [892. Deserialização whitebox pouco caçada](#-892-deserialização whitebox pouco caçada)
- [893. Um endpoint, todas as injeções](#-893-um endpoint, todas as injeções)
- [932. XXE via upload SVG/XML](#-932-xxe via upload svg/xml)
- [933. XXE em DOCX/XLSX (document.xml)](#-933-xxe em docx/xlsx (document.xml))
- [940. SSTI breakout }}{{7*7}}{{](#-940-ssti breakout }}{{7*7}}{{)
- [945. PHP autoloader → LFI](#-945-php autoloader → lfi)
- [966. Second-order SQLi: input armazenado reusado depois](#-966-second-order sqli: input armazenado reusado depois)
- [967. SSI em .shtml/.shtm com <!--#exec -->](#-967-ssi em .shtml/.shtm com <!--#exec -->)
- [983. Insecure deserialization fingerprints](#-983-insecure deserialization fingerprints)

### Metodologia e mapa

- [989. Trace o input refletido até sinks internos](#-989-trace o input refletido até sinks internos)
- [992. Cadeia listing→config→SSRF→admin API](#-992-cadeia listing→config→ssrf→admin api)

---

## Programas, escopo e autorização

### 859. Scraper OpenBugBounty para programas/domínios

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** Agregar escopos públicos ajuda escolha de alvo; política oficial vence. Distinta de H1 API: fonte OpenBugBounty.

**Quando se aplica.** Seleção de programa.

**Como validar em alvo autorizado ou laboratório.** 1) Colete. 2) Confirme política atual. 3) Só então teste.

**Exemplo hipotético.** Hipótese: domínio ainda no escopo oficial.

**Evidência e critério de sucesso.** Cross-check.

**Armadilha e falso positivo.** Política oficial vence.

**Fonte no X.** [@TobiunddasMoe — 23/06/2020 — post](https://x.com/TobiunddasMoe/status/1275492567539429378)

*Resumo fiel do post:* @TobiunddasMoe: tool OpenBugBounty.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 894. Programas novos e features novas

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** Menos competição em superfície nova. Distinta de tip técnico: seleção de alvo.

**Quando se aplica.** Escolha de programa.

**Como validar em alvo autorizado ou laboratório.** 1) Lançamentos. 2) Changelog. 3) Teste cedo.

**Exemplo hipotético.** Hipótese: beta com IDOR.

**Evidência e critério de sucesso.** Nota.

**Armadilha e falso positivo.** —

**Fonte no X.** [@LooseSecurity — 26/12/2018 — post](https://x.com/LooseSecurity/status/1077951493842583553)

*Resumo fiel do post:* @LooseSecurity: new programs + new features.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 912. Labs Host header na WebSecAcademy

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** Treino estruturado antes do alvo. Distinta de um PoC Host: caminho de aprendizado.

**Quando se aplica.** Iniciantes.

**Como validar em alvo autorizado ou laboratório.** 1) Labs. 2) Checklist no alvo. 3) Self evidência.

**Exemplo hipotético.** Hipótese: lab reset ok.

**Evidência e critério de sucesso.** Progress.

**Armadilha e falso positivo.** —

**Fonte no X.** [@albinowax — 24/09/2020 — post](https://x.com/albinowax/status/1309097259934666763)

*Resumo fiel do post:* @albinowax: labs Host — reset/SSRF/auth bypass.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 922. Não envie PoC AI/scanner sem verificar

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** Triagem odeia falsos de scanner/AI. Distinta de tip de impacto: política de submissão.

**Quando se aplica.** Todo hunter.

**Como validar em alvo autorizado ou laboratório.** 1) Reproduza manual. 2) Só então envie.

**Exemplo hipotético.** Hipótese: N/A cai.

**Evidência e critério de sucesso.** Nota.

**Armadilha e falso positivo.** —

**Fonte no X.** [@intigriti — 22/04/2026 — post](https://x.com/intigriti/status/2046878427479670855)

*Resumo fiel do post:* @intigriti: evite PoCs não verificados.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 990. Alvos pagos/manual setup têm menos hunters

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** Menos cobertura → mais bugs. Distinta de new programs: custo/friction como filtro.

**Quando se aplica.** Seleção de alvo.

**Como validar em alvo autorizado ou laboratório.** 1) Prefira friction. 2) Teste. 3) ROI.

**Exemplo hipotético.** Hipótese: paid feature IDOR.

**Evidência e critério de sucesso.** Nota.

**Armadilha e falso positivo.** Escopo.

**Fonte no X.** [@uraniumhacker — 19/04/2018 — post](https://x.com/uraniumhacker/status/987036977009541120)

*Resumo fiel do post:* @uraniumhacker: apps que custam/setup manual.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Reconhecimento e superfície

### 715. SocialHunter: handles mortos em links sociais viram takeover de marca

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Links para Twitter/Instagram/GitHub com handles abandonados permitem takeover da conta e phishing na confiança da marca. Distinta de subdomain takeover: o ativo é a rede social, não DNS.

**Quando se aplica.** Sites institucionais com ícones sociais.

**Como validar em alvo autorizado ou laboratório.** 1) Extraia hrefs sociais. 2) Verifique 404/available. 3) No programa, reporte handle reclamável (sem sequestrar se política veda). 4) Evidência: link + disponibilidade.

**Exemplo hipotético.** Hipótese: /team aponta github.com/empresa-old disponível.

**Evidência e critério de sucesso.** Screenshot do link e da página "claim".

**Armadilha e falso positivo.** Não publique conteúdo no handle sem autorização do programa.

**Fonte no X.** [@therceman — 04/01/2023 — post](https://x.com/therceman/status/1610703353339695104)

*Resumo fiel do post:* @therceman: teste broken social links — empresas mudam nick e esquecem o site.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 719. /_wpeprivate/config.json em WordPress Engine: segredos de config

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Instalações WP Engine podem expor /_wpeprivate/config.json com credenciais/config. É path conhecido, não fuzz genérico. Distinta de .env genérico: path específico de plataforma.

**Quando se aplica.** Alvos WordPress em WP Engine no escopo.

**Como validar em alvo autorizado ou laboratório.** 1) GET /_wpeprivate/config.json. 2) Se 200 com JSON sensível, redija e reporte. 3) Não use as credenciais.

**Exemplo hipotético.** Hipótese: JSON com DB password redigida.

**Evidência e critério de sucesso.** Status 200 + chaves (valores redigidos).

**Armadilha e falso positivo.** Acesso ≠ uso das secrets.

**Fonte no X.** [@therceman — 11/07/2025 — post](https://x.com/therceman/status/1943558877049422324)

*Resumo fiel do post:* @therceman: cheque /_wpeprivate/config.json em sites WP Engine.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 743. Exposed .git: git-dumper no webroot

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Git exposto revela código e segredos. Confirmação mínima: HEAD/config; dump só se política permitir. Distinta de source map: o objeto é o repositório completo.

**Quando se aplica.** Webroots com /.git/.

**Como validar em alvo autorizado ou laboratório.** 1) GET /.git/HEAD. 2) Se ref:, reporte. 3) Dump só em lab/autorizado. 4) Redija secrets.

**Exemplo hipotético.** Hipótese: ref: refs/heads/main.

**Evidência e critério de sucesso.** Raw HEAD/config.

**Armadilha e falso positivo.** Não publique o dump.

**Fonte no X.** [@yogsec — 09/11/2026 — post](https://x.com/yogsec/status/2119976158792212745)

*Resumo fiel do post:* @yogsec: /.git/config HEAD — dump com git-dumper.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 758. Subdomain takeover: CNAME dangling S3/GH Pages/Heroku/Azure

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** DNS aponta a serviço não reclamado; atacante registra e serve conteúdo na marca. Distinta de broken social link (715): o ativo é DNS/HTTP do subdomínio.

**Quando se aplica.** Subs com CNAME cloud.

**Como validar em alvo autorizado ou laboratório.** 1) dig CNAME. 2) Fingerprint 404 provider. 3) Reporte sem claim se política veda. 4) Evidência DNS+HTTP.

**Exemplo hipotético.** Hipótese: shop.target CNAME s3; NoSuchBucket.

**Evidência e critério de sucesso.** dig + body fingerprint.

**Armadilha e falso positivo.** Não hospede phishing; claim só se autorizado.

**Fonte no X.** [@yogsec — 11/11/2026 — post](https://x.com/yogsec/status/2120483558951452896)

*Resumo fiel do post:* @yogsec: dangling CNAME — NoSuchBucket / 404 fingerprints.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 785. Origin IP atrás de Cloudflare via Censys scan data

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** IPs históricos/scan data revelam origin; bypass de WAF para testes autorizados. Distinta de DNS history genérico: a fonte citada é Censys-derived tooling.

**Quando se aplica.** Alvos só Cloudflare no escopo.

**Como validar em alvo autorizado ou laboratório.** 1) Use a técnica/repo. 2) Confirme Host header no origin. 3) Evidência. 4) Não DoS o origin.

**Exemplo hipotético.** Hipótese: IP:443 serve o mesmo vhost.

**Evidência e critério de sucesso.** curl --resolve + body hash.

**Armadilha e falso positivo.** Respeite rate; confirme escopo de IP.

**Fonte no X.** [@therceman — 16/10/2022 — post](https://x.com/therceman/status/1581577586496311296)

*Resumo fiel do post:* @therceman: achar origin IP com repo baseado em Censys.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 786. phpinfo exposto: config, paths, variáveis

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** phpinfo() em prod revela paths, módulos, variáveis de ambiente. Distinta de .env: o vetor é página PHP informacional.

**Quando se aplica.** Paths /phpinfo.php,/info.php.

**Como validar em alvo autorizado ou laboratório.** 1) Ache a página. 2) Redija e reporte. 3) Não use creds.

**Exemplo hipotético.** Hipótese: ENVIRONMENT com DB_PASSWORD.

**Evidência e critério de sucesso.** Screenshot redigido.

**Armadilha e falso positivo.** Só disclosure; sem abuso.

**Fonte no X.** [@therceman — 26/06/2025 — post](https://x.com/therceman/status/1938084834640834799)

*Resumo fiel do post:* @therceman: phpinfo vaza configuração sensível.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 792. Nuclei mobile templates em APK decompilado

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Templates nuclei para keys/misconfigs aceleram static review de APK. Distinta de MobSF GUI: o fluxo é apktool|nuclei.

**Quando se aplica.** Apps mobile no escopo.

**Como validar em alvo autorizado ou laboratório.** 1) apktool d. 2) nuclei templates keys. 3) Validar hits. 4) Evidência.

**Exemplo hipotético.** Hipótese: template acha AWS key no smali/assets.

**Evidência e critério de sucesso.** Hit nuclei + validação.

**Armadilha e falso positivo.** Só APKs autorizados.

**Fonte no X.** [@therceman — 03/09/2021 — post](https://x.com/therceman/status/1433687276991696902)

*Resumo fiel do post:* @therceman: nuclei -t Keys/ no output apktool.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 796. JS archived versions: endpoints e secrets legados

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Wayback/arquivo guarda bundles antigos com endpoints e secrets ainda válidos. Distinta de JS atual grep (772): a fonte é histórico.

**Quando se aplica.** JS versionados.

**Como validar em alvo autorizado ou laboratório.** 1) Arquive o URL do bundle. 2) Diff. 3) Teste endpoints legados. 4) Evidência.

**Exemplo hipotético.** Hipótese: /api/v1/export ainda vivo.

**Evidência e critério de sucesso.** Diff + response.

**Armadilha e falso positivo.** Não DoS arquivos.

**Fonte no X.** [@intigriti — 26/02/2025 — post](https://x.com/intigriti/status/1894690878117081130)

*Resumo fiel do post:* @intigriti: busque versões arquivadas do JS interessante.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 797. Crawl com UA desktop e mobile: superficies diferentes

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Apps servem builds distintos por UA; bugs só no mobile webview path. Distinta de A/B experiment (711): o eixo é UA de plataforma, não flag de marketing.

**Quando se aplica.** Todos os alvos com site mobile.

**Como validar em alvo autorizado ou laboratório.** 1) Crawl dual UA. 2) Diff paths. 3) Reteste sinks no path novo.

**Exemplo hipotético.** Hipótese: /m/checkout com IDOR.

**Evidência e critério de sucesso.** Diff de sitemaps.

**Armadilha e falso positivo.** Respeite robots no escopo.

**Fonte no X.** [@intigriti — 24/02/2025 — post](https://x.com/intigriti/status/1893964843364876678)

*Resumo fiel do post:* @intigriti: crawl com 2 UAs — desktop vs mobile.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 804. Drupal: tip de fuzz específico (adrien_jeanneau)

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Drupal tem paths/modulos característicos; wordlists genéricas perdem surface. Distinta de dirbust genérico: checklist Drupal-oriented.

**Quando se aplica.** Alvos Drupal.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique Drupal. 2) Aplique wordlist/tip. 3) Valide hits. 4) Evidência.

**Exemplo hipotético.** Hipótese: /user/login + módulo esquecido.

**Evidência e critério de sucesso.** Hit + versão.

**Armadilha e falso positivo.** Siga escopo.

**Fonte no X.** [@intigriti — 29/06/2020 — post](https://x.com/intigriti/status/1277580514535395328)

*Resumo fiel do post:* @intigriti/@adrien_jeanneau: tip Drupal — fuzz o que importa.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 807. Labirinto de info disclosure (Random_Robbie tip)

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Cadeias de disclosure (status→path→file) precisam mapa; um 403 não encerra. Distinta de phpinfo único: metodologia multi-hop.

**Quando se aplica.** Recon contínuo.

**Como validar em alvo autorizado ou laboratório.** 1) Registre cada leak. 2) Encadeie. 3) Pare com evidência mínima de impacto.

**Exemplo hipotético.** Hipótese: status → backup path → creds.

**Evidência e critério de sucesso.** Timeline de hops.

**Armadilha e falso positivo.** Sem dump completo desnecessário.

**Fonte no X.** [@intigriti — 14/08/2021 — post](https://x.com/intigriti/status/1426508914112221186)

*Resumo fiel do post:* @intigriti/@Random_Robbie: achar info não é um passo só.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 816. WordPress: /wp-admin/install.php mostra login movido (sw33tLie)

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Credenciais achadas sem login page — install.php aponta o path real. Distinta de wp-login padrão: uso de install.php como oráculo.

**Quando se aplica.** WordPress no escopo.

**Como validar em alvo autorizado ou laboratório.** 1) /wp-admin/install.php. 2) Leia redirect/msg. 3) Evidência. 4) Sem instalar WP alheio.

**Exemplo hipotético.** Hipótese: mensagem com URL de login custom.

**Evidência e critério de sucesso.** Response.

**Armadilha e falso positivo.** Não rode install.

**Fonte no X.** [@intigriti — 29/12/2020 — post](https://x.com/intigriti/status/1343907142470950913)

*Resumo fiel do post:* @intigriti/@sw33tLie: install.php revela onde o login foi parar.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 818. robots.txt + sitemap.xml primeiro (recon 30s)

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Três arquivos baratos ainda revelam admin/staging. Distinta de crawl pesado: ordem de prioridade de 30s.

**Quando se aplica.** Todo alvo novo.

**Como validar em alvo autorizado ou laboratório.** 1) Busque os três. 2) Siga paths no escopo. 3) Evidência.

**Exemplo hipotético.** Hipótese: robots Disallow /admin-old.

**Evidência e critério de sucesso.** Raw files.

**Armadilha e falso positivo.** Sem recursive bomb.

**Fonte no X.** [@DanDeBot — 31/03/2026 — post](https://x.com/DanDeBot/status/2038873547083591801)

*Resumo fiel do post:* @DanDeBot: robots/sitemap/.git/config primeiro.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 819. %c0 para revelar nome de bucket S3 interno

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Normalização Unicode/overlong pode fazer o front errar e ecoar backend/bucket. Distinta de listar bucket aberto: o tip é oráculo de nome via encoding.

**Quando se aplica.** Apps que proxyam S3.

**Como validar em alvo autorizado ou laboratório.** 1) Injete %c0 em path. 2) Leia erro. 3) Evidência do nome. 4) Depois teste perms só se no escopo.

**Exemplo hipotético.** Hipótese: erro XML com bucket=empresa-prod.

**Evidência e critério de sucesso.** Error body.

**Armadilha e falso positivo.** Não ataque o bucket se OOS.

**Fonte no X.** [@10Harshjoshi — 12/01/2019 — post](https://x.com/10Harshjoshi/status/1084051087059865600)

*Resumo fiel do post:* @10Harshjoshi: %c0 na URL revela bucket S3 interno.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 820. CSP whitelists buckets mortos — abuse o directive

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** CSP/script-src com bucket deletado: reclame o bucket e sirva JS na origem allowlisted. Distinta de S3 takeover em subdomain: o trust é a diretiva CSP.

**Quando se aplica.** CSP com hosts S3.

**Como validar em alvo autorizado ou laboratório.** 1) Parse CSP. 2) Verifique bucket. 3) Reporte reclaim potencial. 4) Sem servir malware.

**Exemplo hipotético.** Hipótese: script-src https://old.s3… NoSuchBucket.

**Evidência e critério de sucesso.** CSP + fingerprint.

**Armadilha e falso positivo.** Claim só autorizado.

**Fonte no X.** [@absshax — 25/07/2018 — post](https://x.com/absshax/status/1022020554491084801)

*Resumo fiel do post:* @absshax: bucket morto + CSP ainda whitelist — scripts/diretivas.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 825. GCP free tier como lab de hunting (cametome006)

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Infra de lab barata melhora recon pesado sem queimar máquina local. Distinta de tip de vuln: produtividade/recon hygiene.

**Quando se aplica.** Hunters com hardware limitado.

**Como validar em alvo autorizado ou laboratório.** 1) Suba VM. 2) Isole escopos. 3) Não use para atacar OOS.

**Exemplo hipotético.** Hipótese: VM roda scans autorizados.

**Evidência e critério de sucesso.** Setup notes.

**Armadilha e falso positivo.** Respeite ToS cloud e escopo.

**Fonte no X.** [@cametome006 — 13/05/2024 — post](https://x.com/cametome006/status/1790059353535385694)

*Resumo fiel do post:* @cametome006: use GCP free 3 meses + VNC no laptop fraco.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 831. README.md em subdomínios → repo GitHub e issues

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** README público amarra o deploy a um repo com histórico de vulns. Distinta de .git exposed: o arquivo é README servido, não .git.

**Quando se aplica.** Subs de programas.

**Como validar em alvo autorizado ou laboratório.** 1) Busque /README.md. 2) Ache repo. 3) Leia issues/PRs. 4) Evidência de surface.

**Exemplo hipotético.** Hipótese: README aponta repo com endpoint morto ainda vivo.

**Evidência e critério de sucesso.** README + commit.

**Armadilha e falso positivo.** Só info pública.

**Fonte no X.** [@m8sec — 16/10/2020 — post](https://x.com/m8sec/status/1317274416888373248)

*Resumo fiel do post:* @m8sec: /README.md nos subs → GitHub → issues/surface.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 833. Burp Find references: de onde o endpoint foi chamado (Regala_)

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Endpoint órfão no proxy ganha significado ao achar a request que o referenciou. Distinta de JS grep: feature específica do Burp.

**Quando se aplica.** Proxy histories grandes.

**Como validar em alvo autorizado ou laboratório.** 1) Ache URL. 2) Find references. 3) Monte request válida. 4) Teste authZ.

**Exemplo hipotético.** Hipótese: referência mostra header API-Key necessário.

**Evidência e critério de sucesso.** Screenshot feature.

**Armadilha e falso positivo.** —

**Fonte no X.** [@Regala_ — 23/08/2018 — post](https://x.com/Regala_/status/1032563800405360640)

*Resumo fiel do post:* @Regala_: Find references no Burp para descobrir como chamar o endpoint.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 835. WordPress /wp-json/wp/v2/users enum (rootxvishal)

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** REST WP expõe slug/name/id — prelúdio de ataques de auth. Distinta de user enum reset (738): endpoint WP específico.

**Quando se aplica.** WordPress.

**Como validar em alvo autorizado ou laboratório.** 1) curl users. 2) Evidência. 3) Sem brute.

**Exemplo hipotético.** Hipótese: lista de logins.

**Evidência e critério de sucesso.** JSON redigido.

**Armadilha e falso positivo.** Info often accepted.

**Fonte no X.** [@rootxvishal — 17/05/2026 — post](https://x.com/rootxvishal/status/2056005950667215059)

*Resumo fiel do post:* @rootxvishal: /wp-json/wp/v2/users ainda enumera.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 837. JSLuice em Drive/S3/API links (08hakr)

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Extração estruturada de URLs/secrets de JS > grep manual. Distinta de 772: ferramenta JSLuice citada.

**Quando se aplica.** Front-ends ricos.

**Como validar em alvo autorizado ou laboratório.** 1) Rode JSLuice. 2) Valide. 3) Evidência.

**Exemplo hipotético.** Hipótese: URL S3 privada no bundle.

**Evidência e critério de sucesso.** Output + prova.

**Armadilha e falso positivo.** Redija.

**Fonte no X.** [@08hakr — 24/12/2023 — post](https://x.com/08hakr/status/1738764834823700823)

*Resumo fiel do post:* @08hakr: JSLuice para secrets em JS (Drive/S3/apis).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 838. AI-powered directory fuzz tech-specific (0xSabir)

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Wordlists condicionadas ao stack acham .git, bitbucket-pipelines, debug.log. Distinta de dirbust genérico: geração tech-specific.

**Quando se aplica.** Recon.

**Como validar em alvo autorizado ou laboratório.** 1) Fingerprint. 2) Wordlist adaptada. 3) Valide hits no escopo.

**Exemplo hipotético.** Hipótese: bitbucket-pipelines.yaml exposto.

**Evidência e critério de sucesso.** Hit.

**Armadilha e falso positivo.** Sem flood.

**Fonte no X.** [@0xSabir — 23/12/2025 — post](https://x.com/0xSabir/status/2003567019116138868)

*Resumo fiel do post:* @0xSabir: fuzz de diretórios específico por tech com IA.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 842. ffuf+gau acham access tokens; valide com KeyHacks

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Pipeline recon→validação de key evita reportar mortas. Distinta de 763: ferramentas concretas ffuf/gau/KeyHacks.

**Quando se aplica.** Recon.

**Como validar em alvo autorizado ou laboratório.** 1) gau|ffuf. 2) KeyHacks. 3) Evidência uso benigno.

**Exemplo hipotético.** Hipótese: token Slack válido posta em canal lab.

**Evidência e critério de sucesso.** KeyHacks output.

**Armadilha e falso positivo.** Canais seus.

**Fonte no X.** [@bountywriteups — 13/11/2024 — post](https://x.com/bountywriteups/status/1856565407362232674)

*Resumo fiel do post:* @bountywriteups/@Haoneses: ffuf+gau tokens → KeyHacks.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 850. PDF keyword crawler: secrets em PDFs públicos

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** PDFs públicos com creds/internos — crawler de keywords automatiza. Distinta de JS secrets: formato PDF.

**Quando se aplica.** Programas com docs públicos.

**Como validar em alvo autorizado ou laboratório.** 1) Colete PDFs. 2) Rode crawler. 3) Evidência redigida.

**Exemplo hipotético.** Hipótese: PDF com senha VPN.

**Evidência e critério de sucesso.** Trecho redigido.

**Armadilha e falso positivo.** Minimização.

**Fonte no X.** [@wtf_yodhha — 18/06/2025 — post](https://x.com/wtf_yodhha/status/1935287350269198772)

*Resumo fiel do post:* @wtf_yodhha: PDF Keyword Crawler em urls.pdf.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 851. .github/workflows/*.yml na wordlist — CI/DB leaks

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Workflows CI no docroot vazam secrets/hosts de DB. Distinta de Jenkins aberto: artefato é arquivo de workflow GitHub.

**Quando se aplica.** Alvos com arquivos CI públicos.

**Como validar em alvo autorizado ou laboratório.** 1) Fuzz paths de workflow. 2) Redija secrets. 3) Evidência mínima. 4) Não use tokens.

**Exemplo hipotético.** Hipótese: yml com DATABASE_URL.

**Evidência e critério de sucesso.** Trecho redigido.

**Armadilha e falso positivo.** Minimização.

**Fonte no X.** [@wtf_yodhha — 31/12/2023 — post](https://x.com/wtf_yodhha/status/1741534373797851465)

*Resumo fiel do post:* @wtf_yodhha: adicione workflows yml à wordlist.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 854. Shodan dork RocketMQ console

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Consoles de messaging expostos vazam filas/prod. Distinta de Jenkins: fingerprint RocketMQ.

**Quando se aplica.** IP/ASN no escopo.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme escopo. 2) Evidência UI. 3) Sem consumir mensagens.

**Exemplo hipotético.** Hipótese: console sem auth.

**Evidência e critério de sucesso.** Screenshot redigido.

**Armadilha e falso positivo.** Escopo de IP obrigatório.

**Fonte no X.** [@ThisIsDK999 — 26/06/2020 — post](https://x.com/ThisIsDK999/status/1276434960241397761)

*Resumo fiel do post:* @ThisIsDK999: http.title:rocketmq-console.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 857. Wordlist curta de dumps esquecidos

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Wordlist focada (sql/dump/bak) > megawordlist. Distinta de backup genérico: tip de lista eficiente.

**Quando se aplica.** Recon.

**Como validar em alvo autorizado ou laboratório.** 1) Aplique. 2) Valide. 3) Evidência mínima sem baixar PII.

**Exemplo hipotético.** Hipótese: /db.sql 200.

**Evidência e critério de sucesso.** Status.

**Armadilha e falso positivo.** Minimização.

**Fonte no X.** [@TobiunddasMoe — 25/06/2020 — post](https://x.com/TobiunddasMoe/status/1276217343073370113)

*Resumo fiel do post:* @TobiunddasMoe: lista curta para dumps DB.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 863. Hangouts Chat webhook keys no GitHub

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** URLs secretas de chat no código = postagem na org. Distinta de Slack token: produto Google Chat.

**Quando se aplica.** GitHub org no escopo.

**Como validar em alvo autorizado ou laboratório.** 1) Code search autorizado. 2) Post canário lab. 3) Avise.

**Exemplo hipotético.** Hipótese: webhook aceita message.

**Evidência e critério de sucesso.** Post canário.

**Armadilha e falso positivo.** Canal teste.

**Fonte no X.** [@uraniumhacker — 17/05/2020 — post](https://x.com/uraniumhacker/status/1262193407616679936)

*Resumo fiel do post:* @uraniumhacker: webhook keys Hangouts no GitHub.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 867. DevTools: fetch/axios /api /graphql no JS

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** APIs não linkadas na UI aparecem no JS. Distinta de archived JS: JS vivo Sources/Network.

**Quando se aplica.** SPAs.

**Como validar em alvo autorizado ou laboratório.** 1) Busque. 2) AuthZ. 3) Evidência.

**Exemplo hipotético.** Hipótese: /api/v3/export sem UI.

**Evidência e critério de sucesso.** Trecho+response.

**Armadilha e falso positivo.** —

**Fonte no X.** [@viehgroup — 24/07/2026 — post](https://x.com/viehgroup/status/2080602869812654286)

*Resumo fiel do post:* @viehgroup: busque fetch/axios/api/graphql nos bundles.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 869. gau|grep links de cloud storage

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** URLs históricas → buckets abertos. Distinta de GET bucket direto: pipeline gau.

**Quando se aplica.** Recon.

**Como validar em alvo autorizado ou laboratório.** 1) gau. 2) grep. 3) Teste list. 4) Redija.

**Exemplo hipotético.** Hipótese: azure blob listável.

**Evidência e critério de sucesso.** List redigida.

**Armadilha e falso positivo.** Sem download PII.

**Fonte no X.** [@insecrez — 18/04/2025 — post](https://x.com/insecrez/status/1913253689843978519)

*Resumo fiel do post:* @insecrez: gau|grep S3/GCP/Azure.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 870. gauplus|grep .env/.bak/.old

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Extensões sensíveis em URLs históricas. Distinta de wordlist dump: fonte gau/wayback.

**Quando se aplica.** Recon.

**Como validar em alvo autorizado ou laboratório.** 1) gauplus|grep. 2) Valide 200. 3) Redija.

**Exemplo hipotético.** Hipótese: /.env.old 200.

**Evidência e critério de sucesso.** Trecho.

**Armadilha e falso positivo.** Minimização.

**Fonte no X.** [@insecrez — 29/04/2025 — post](https://x.com/insecrez/status/1917368300495069348)

*Resumo fiel do post:* @insecrez: backups/env via gauplus.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 872. waybackurls|grep key=|api_key=|token=

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Querystrings arquivadas com secrets. Distinta de JS keys: wayback query.

**Quando se aplica.** Recon.

**Como validar em alvo autorizado ou laboratório.** 1) waybackurls|grep. 2) Teste key. 3) Avise.

**Exemplo hipotético.** Hipótese: token ainda válido.

**Evidência e critério de sucesso.** Chamada benigna.

**Armadilha e falso positivo.** Avise.

**Fonte no X.** [@insecrez — 28/04/2025 — post](https://x.com/insecrez/status/1917005921882148938)

*Resumo fiel do post:* @insecrez: keys em URLs antigas.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 874. APIs leftover de versões antigas do app

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Version drift do cliente deixa APIs ligadas. Distinta de multi-API paralela: drift temporal.

**Quando se aplica.** Apps versionadas.

**Como validar em alvo autorizado ou laboratório.** 1) Diff APK antigo/novo. 2) Chame legado. 3) AuthZ.

**Exemplo hipotético.** Hipótese: /v1/user/delete sem auth.

**Evidência e critério de sucesso.** Response.

**Armadilha e falso positivo.** —

**Fonte no X.** [@Jayesh25 — 21/12/2023 — post](https://x.com/Jayesh25/status/1737757871780094140)

*Resumo fiel do post:* @Jayesh25: endpoints de app antigo ainda vivos.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 880. Open Redirect kit: bypass/XSS/SVG/params

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Checklist multi-vetor além do 302 básico. Distinta de OAuth chain: kit de descoberta.

**Quando se aplica.** Redirect params.

**Como validar em alvo autorizado ou laboratório.** 1) Bypasses. 2) XSS via redirect/SVG. 3) Evidência.

**Exemplo hipotético.** Hipótese: //evil%2f@ passa.

**Evidência e critério de sucesso.** Matriz.

**Armadilha e falso positivo.** —

**Fonte no X.** [@NitinGavhane_ — 07/08/2021 — post](https://x.com/NitinGavhane_/status/1424105654235525123)

*Resumo fiel do post:* @NitinGavhane_: open redirect kit.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 884. Sempre teste .js.map

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Source maps em prod. Distinta de grep minificado: artefato .map.

**Quando se aplica.** Front-ends.

**Como validar em alvo autorizado ou laboratório.** 1) Append .map. 2) Se 200, evidência. 3) Redija.

**Exemplo hipotético.** Hipótese: main.js.map com key.

**Evidência e critério de sucesso.** Trecho.

**Armadilha e falso positivo.** Minimização.

**Fonte no X.** [@pentesterhelper — 17/07/2025 — post](https://x.com/pentesterhelper/status/1945830880997490920)

*Resumo fiel do post:* @pentesterhelper: .js.map revela source/secrets.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 885. Nexus Repository Manager no escopo

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Nexus = artifacts/creds/supply chain. Distinta de registry Docker genérico: produto Nexus.

**Quando se aplica.** Hosts in-scope.

**Como validar em alvo autorizado ou laboratório.** 1) Fingerprint. 2) Anon/default. 3) Evidência mínima.

**Exemplo hipotético.** Hipótese: anon browse interno.

**Evidência e critério de sucesso.** Screenshot.

**Armadilha e falso positivo.** Minimização.

**Fonte no X.** [@PentesterLandEn — 15/05/2026 — post](https://x.com/PentesterLandEn/status/2055157694139453885)

*Resumo fiel do post:* @PentesterLandEn: não ignore Nexus.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 889. Wordlist Flask via GitHub API

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Listas derivadas do framework. Distinta de fuzz IA genérico: fonte GH+Flask.

**Quando se aplica.** Alvos Flask.

**Como validar em alvo autorizado ou laboratório.** 1) Gere. 2) Fuzz. 3) Valide.

**Exemplo hipotético.** Hipótese: /console.

**Evidência e critério de sucesso.** Hit.

**Armadilha e falso positivo.** —

**Fonte no X.** [@r0bre — 25/06/2020 — post](https://x.com/r0bre/status/1276182032289353728)

*Resumo fiel do post:* @r0bre: wordlist Flask com GitHub API.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 897. Endpoints paid na conta free

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Entitlement bypass via API. Distinta de mass assignment role: billing entitlement.

**Quando se aplica.** Freemium.

**Como validar em alvo autorizado ou laboratório.** 1) Capture paid (trial seu). 2) Replay free. 3) Evidência.

**Exemplo hipotético.** Hipótese: /api/export paid na free.

**Evidência e critério de sucesso.** Response.

**Armadilha e falso positivo.** Trials seus.

**Fonte no X.** [@Paresh_parmar1 — 30/07/2018 — post](https://x.com/Paresh_parmar1/status/1023966389546049536)

*Resumo fiel do post:* @Paresh_parmar1: liste endpoints paid; teste na free.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 899. Dork GitHub Pages takeover

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Dork dangling GH Pages. Distinta de fingerprints multi-cloud: dork GH.

**Quando se aplica.** Takeover hunt.

**Como validar em alvo autorizado ou laboratório.** 1) Dork in-scope. 2) CNAME. 3) Reporte.

**Exemplo hipotético.** Hipótese: GH 404.

**Evidência e critério de sucesso.** dig+body.

**Armadilha e falso positivo.** Claim só autorizado.

**Fonte no X.** [@logicbomb_1 — 07/08/2018 — post](https://x.com/logicbomb_1/status/1026880097125654528)

*Resumo fiel do post:* @logicbomb_1: dork There isn't a Github Pages site here.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 902. Self-register as employee → offers privadas

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Self-claim de afiliação sem verify. Distinta de IDOR: claim de papel.

**Quando se aplica.** Apps com benefícios employee.

**Como validar em alvo autorizado ou laboratório.** 1) Registre. 2) Claim. 3) Evidência. 4) Não abuse desconto — reporte.

**Exemplo hipotético.** Hipótese: offers liberadas.

**Evidência e critério de sucesso.** Screenshot.

**Armadilha e falso positivo.** Reporte sem uso indevido.

**Fonte no X.** [@silentbronco — 27/06/2020 — post](https://x.com/silentbronco/status/1276941262843637761)

*Resumo fiel do post:* @silentbronco: register employee → private offers.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 904. Trufflehog addon para secrets

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Scan contínuo de responses/repos. Distinta de KeyHacks: discovery Trufflehog.

**Quando se aplica.** Recon.

**Como validar em alvo autorizado ou laboratório.** 1) Rode. 2) Valide. 3) Evidência.

**Exemplo hipotético.** Hipótese: key em response.

**Evidência e critério de sucesso.** Hit.

**Armadilha e falso positivo.** Redija.

**Fonte no X.** [@th3_d4rkninj4 — 23/06/2023 — post](https://x.com/th3_d4rkninj4/status/1672139906829910016)

*Resumo fiel do post:* @th3_d4rkninj4: trufflehog addon.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 905. gau acha endpoints de balance/history

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** APIs financeiras históricas ainda vivas. Distinta de gau keys: dados financeiros.

**Quando se aplica.** Fintech.

**Como validar em alvo autorizado ou laboratório.** 1) gau. 2) AuthZ. 3) Self evidência.

**Exemplo hipotético.** Hipótese: /api/balance IDOR.

**Evidência e critério de sucesso.** Response redigida.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@th3_d4rkninj4 — 28/11/2022 — post](https://x.com/th3_d4rkninj4/status/1597412833636937728)

*Resumo fiel do post:* @th3_d4rkninj4: gau → endpoints financeiros.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 921. Eval Villain: params processados no DOM

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Params sem reflection HTTP ainda são sinks DOM. Distinta de reflected HTTP: observação client.

**Quando se aplica.** SPAs.

**Como validar em alvo autorizado ou laboratório.** 1) Tool on. 2) Browse. 3) Liste params. 4) Teste.

**Exemplo hipotético.** Hipótese: fragment processado.

**Evidência e critério de sucesso.** Screenshot.

**Armadilha e falso positivo.** —

**Fonte no X.** [@intigriti — 28/02/2025 — post](https://x.com/intigriti/status/1895415661179904228)

*Resumo fiel do post:* @intigriti/@bemodtwz: Eval Villain intercepta params.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 943. 404 subs ainda têm params/dorks

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** 404 ≠ morto para dorks/params. Distinta de takeover: reuso de 404.

**Quando se aplica.** Recon.

**Como validar em alvo autorizado ou laboratório.** 1) Liste 404. 2) Dork site:host. 3) Params.

**Exemplo hipotético.** Hipótese: ?id= reflete.

**Evidência e critério de sucesso.** Dork+PoC.

**Armadilha e falso positivo.** —

**Fonte no X.** [@Swartz068 — 09/11/2026 — post](https://x.com/Swartz068/status/2119741257019003208)

*Resumo fiel do post:* @Swartz068: nunca ignore 404 subdomains.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 944. LinkedIn resumes revelam projetos/URLs

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** OSINT RH aponta hosts novos. Distinta de GitHub recon: fonte LinkedIn.

**Quando se aplica.** Recon passivo.

**Como validar em alvo autorizado ou laboratório.** 1) Menções públicas. 2) URLs. 3) Confirme escopo.

**Exemplo hipotético.** Hipótese: staging no resume.

**Evidência e critério de sucesso.** URL in-scope.

**Armadilha e falso positivo.** Só público.

**Fonte no X.** [@SYNTAXERRORBA — 07/08/2018 — post](https://x.com/SYNTAXERRORBA/status/1026913298653044738)

*Resumo fiel do post:* @SYNTAXERRORBA: candidatos atualizam resumes com URLs.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 949. Mais wordlists para fuzz

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Diversificar corpus reduz miss. Distinta de Flask-specific: tip geral.

**Quando se aplica.** Recon.

**Como validar em alvo autorizado ou laboratório.** 1) Adicione. 2) Fuzz. 3) Triage.

**Exemplo hipotético.** Hipótese: path novo.

**Evidência e critério de sucesso.** Hit.

**Armadilha e falso positivo.** Rate.

**Fonte no X.** [@paramdhagia — 29/11/2022 — post](https://x.com/paramdhagia/status/1597626314839969792)

*Resumo fiel do post:* @paramdhagia: more wordlists.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 952. Diff de listas de subdomínios old vs new

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Drift DNS = takeover/surface nova. Distinta de enum único: monitoramento diferencial.

**Quando se aplica.** Programas longos.

**Como validar em alvo autorizado ou laboratório.** 1) Salve listas. 2) Diff. 3) Investigue.

**Exemplo hipotético.** Hipótese: sub dangling.

**Evidência e critério de sucesso.** Diff.

**Armadilha e falso positivo.** —

**Fonte no X.** [@daoud_youssef — 28/06/2020 — post](https://x.com/daoud_youssef/status/1277368350071455744)

*Resumo fiel do post:* @daoud_youssef: bash diff subs deleted/new.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 953. wget mirror com timestamps

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Cópia local para diff/evidência. Distinta de crawl live: arquivo forense leve.

**Quando se aplica.** Recon.

**Como validar em alvo autorizado ou laboratório.** 1) Mirror in-scope. 2) Diff depois. 3) Evidência.

**Exemplo hipotético.** Hipótese: arquivo sumiu no live.

**Evidência e critério de sucesso.** Diff.

**Armadilha e falso positivo.** Robots/escopo.

**Fonte no X.** [@awareseven — 29/06/2020 — post](https://x.com/awareseven/status/1277514641329885185)

*Resumo fiel do post:* @awareseven: wget mirror timestamped.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 954. Credenciais em logs acessíveis

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Logs listáveis com creds. Distinta de php sessions listing: logs app.

**Quando se aplica.** Log paths.

**Como validar em alvo autorizado ou laboratório.** 1) Ache logs. 2) Redija. 3) Sem reuse.

**Exemplo hipotético.** Hipótese: access.log basic auth.

**Evidência e critério de sucesso.** Trecho redigido.

**Armadilha e falso positivo.** Minimização.

**Fonte no X.** [@awareseven — 24/06/2020 — post](https://x.com/awareseven/status/1275673528776491011)

*Resumo fiel do post:* @awareseven: passwords/usernames em logs.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 960. Lista de domínios H1 para dorks

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Dorks multi-domínio in-scope. Distinta de dork XSS único: inventory programas.

**Quando se aplica.** Recon.

**Como validar em alvo autorizado ou laboratório.** 1) Lista oficial. 2) Dork. 3) Valide escopo atual.

**Exemplo hipotético.** Hipótese: doc indexado.

**Evidência e critério de sucesso.** Hit.

**Armadilha e falso positivo.** Política atual.

**Fonte no X.** [@zarcolio — 28/06/2020 — post](https://x.com/zarcolio/status/1277347410059149313)

*Resumo fiel do post:* @zarcolio: domains H1 para Google dorks.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 961. Wordlist a partir de mail files

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** E-mails da marca → nomes/paths. Distinta de wordlist framework: fonte mail.

**Quando se aplica.** Recon.

**Como validar em alvo autorizado ou laboratório.** 1) Mail público. 2) Gere. 3) Fuzz.

**Exemplo hipotético.** Hipótese: path de campanha.

**Evidência e critério de sucesso.** Hit.

**Armadilha e falso positivo.** Mail público.

**Fonte no X.** [@zarcolio — 23/06/2020 — post](https://x.com/zarcolio/status/1275526504055820291)

*Resumo fiel do post:* @zarcolio: --mailfile wordlist.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 968. Subdomain takeover via dangling NS

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** NS aponta a provider que não hospeda mais a zona. Distinta de CNAME dangling: vetor NS.

**Quando se aplica.** Subs com NS externos.

**Como validar em alvo autorizado ou laboratório.** 1) dig NS. 2) Verifique claim. 3) Reporte. 4) Sem hijack abusivo.

**Exemplo hipotético.** Hipótese: NS unclaimed.

**Evidência e critério de sucesso.** dig.

**Armadilha e falso positivo.** Política claim.

**Fonte no X.** [@yogsec — 07/11/2026 — post](https://x.com/yogsec/status/2119082332636479516)

*Resumo fiel do post:* @yogsec: dangling NS delegation.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 975. Directory listing /backup /uploads /logs

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Autoindex em dirs sensíveis. Distinta de dumps wordlist: listing UI.

**Quando se aplica.** Dirs comuns.

**Como validar em alvo autorizado ou laboratório.** 1) Browse. 2) Evidência index. 3) Minimização.

**Exemplo hipotético.** Hipótese: /backups lista sql.

**Evidência e critério de sucesso.** Screenshot redigido.

**Armadilha e falso positivo.** Minimização.

**Fonte no X.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118421999559270714)

*Resumo fiel do post:* @yogsec: directory listing enabled.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 976. Forced browsing: backup.zip admin.bak .DS_Store

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Arquivos restritos por obscuridade. Distinta de listing: paths chutados.

**Quando se aplica.** Recon.

**Como validar em alvo autorizado ou laboratório.** 1) Wordlist curta. 2) 200s. 3) Redija.

**Exemplo hipotético.** Hipótese: /admin.bak 200.

**Evidência e critério de sucesso.** Headers+trecho.

**Armadilha e falso positivo.** Minimização.

**Fonte no X.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118350349753065600)

*Resumo fiel do post:* @yogsec: forced browsing fuzz.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Metodologia manual

### 757. HPP: ?role=user&role=admin interpretado diferente por camada

**Categoria:** Metodologia manual

**Princípio e por que importa.** Proxy, WAF e app leem first/last/array diferente; HPP muda autorização. Distinta de HPP no e-mail de reset (740): aqui o alvo é role/authZ genérico.

**Quando se aplica.** Params duplicáveis em authZ.

**Como validar em alvo autorizado ou laboratório.** 1) Duplique role/user_id. 2) Compare first vs last. 3) Evidência de elevação.

**Exemplo hipotético.** Hipótese: ?role=user&role=admin vira admin.

**Evidência e critério de sucesso.** Raw query + papel resultante.

**Armadilha e falso positivo.** Documente qual camada “ganhou”.

**Fonte no X.** [@NitinGavhane_ — 16/09/2026 — post](https://x.com/NitinGavhane_/status/2100322176541040955)

*Resumo fiel do post:* @NitinGavhane_: HPP — mesmo param duas vezes; camadas divergem.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 811. Content-Type swap que muda o parser (inhibitor181)

**Categoria:** Metodologia manual

**Princípio e por que importa.** Server escolhe parser por Content-Type; JSON→XML ou form→JSON reabre sinks (XXE/mass assign). Distinta de method override: o header é Content-Type.

**Quando se aplica.** APIs multi-parser.

**Como validar em alvo autorizado ou laboratório.** 1) Replay com outro CT. 2) Evidência de parser diferente. 3) Explore sink.

**Exemplo hipotético.** Hipótese: XML CT ativa XXE onde JSON não.

**Evidência e critério de sucesso.** Dois CT + diffs.

**Armadilha e falso positivo.** PoC.

**Fonte no X.** [@intigriti — 17/07/2021 — post](https://x.com/intigriti/status/1416363312296734720)

*Resumo fiel do post:* @intigriti/@inhibitor181: mudar Content-Type faz milagres.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 946. Tools falharam? Handcraft

**Categoria:** Metodologia manual

**Princípio e por que importa.** Automação mente; manual fecha. Distinta de tip de classe: disciplina.

**Quando se aplica.** Todo teste.

**Como validar em alvo autorizado ou laboratório.** 1) Manual. 2) Minimize. 3) Evidência.

**Exemplo hipotético.** Hipótese: scanner miss manual hit.

**Evidência e critério de sucesso.** PoC.

**Armadilha e falso positivo.** —

**Fonte no X.** [@tampe125 — 31/07/2018 — post](https://x.com/tampe125/status/1024224606385844224)

*Resumo fiel do post:* @tampe125: fallback handcraft.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 955. Comandos ls úteis em lab

**Categoria:** Metodologia manual

**Princípio e por que importa.** Higiene de shell em lab. Distinta de tip web: operação lab.

**Quando se aplica.** Lab boxes.

**Como validar em alvo autorizado ou laboratório.** 1) Só máquina autorizada. 2) Evidência.

**Exemplo hipotético.** Hipótese: backup em /var.

**Evidência e critério de sucesso.** Nota.

**Armadilha e falso positivo.** Lab only.

**Fonte no X.** [@awareseven — 23/06/2020 — post](https://x.com/awareseven/status/1275426497797521409)

*Resumo fiel do post:* @awareseven: ls commands úteis.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 956. List active users — só lab/OS authorized

**Categoria:** Metodologia manual

**Princípio e por que importa.** Enum de users em host autorizado. Distinta de web user enum: contexto OS.

**Quando se aplica.** Lab priv-esc.

**Como validar em alvo autorizado ou laboratório.** 1) Só autorizado. 2) Evidência. 3) Sem pivô OOS.

**Exemplo hipotético.** Hipótese: service account.

**Evidência e critério de sucesso.** Output.

**Armadilha e falso positivo.** Lab only.

**Fonte no X.** [@awareseven — 25/06/2020 — post](https://x.com/awareseven/status/1276113659878612992)

*Resumo fiel do post:* @awareseven: active users on a system.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Metodologia e inventário

### 711. A/B testing em produção: o mesmo input pode cair em path seguro ou vulnerável

**Categoria:** Metodologia e inventário

**Princípio e por que importa.** Feature flags/A/B enviam código diferente por cookie/header. Um teste que “não injeta” ainda precisa forçar o path B; a vul pode existir só numa variante. Distinta de cache keying: o objeto é variação de código por experimento, não cache.

**Quando se aplica.** Apps com headers/cookies de experimento (e.g. optimizely, custom ab=).

**Como validar em alvo autorizado ou laboratório.** 1) Identifique cookies/headers de experimento. 2) Force variantes. 3) Reteste sinks em cada path. 4) Evidência: mesma URL, comportamentos distintos. 5) Só alvo autorizado.

**Exemplo hipotético.** Hipótese: ab=B serve checkout legado com IDOR; ab=A não.

**Evidência e critério de sucesso.** Dois raw requests com cookies de experimento diferentes.

**Armadilha e falso positivo.** Não force tráfego que quebre métricas; use conta de teste.

**Fonte no X.** [@5ht0n — 17/06/2025 — post](https://x.com/5ht0n/status/1935014712653267296)

*Resumo fiel do post:* @5ht0n: sites fazem A/B em prod — respostas diferem conforme o path servido.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 913. Param Miner bruteforce infinito a,b,aa…

**Categoria:** Metodologia e inventário

**Princípio e por que importa.** Busca aberta de params unkeyed. Distinta de wordlist fixa: modo infinito com pause.

**Quando se aplica.** Mining.

**Como validar em alvo autorizado ou laboratório.** 1) Ative. 2) Pause se preciso. 3) Triage hits.

**Exemplo hipotético.** Hipótese: param raro unkeyed.

**Evidência e critério de sucesso.** Hit.

**Armadilha e falso positivo.** Não derrube o alvo.

**Fonte no X.** [@albinowax — 24/11/2020 — post](https://x.com/albinowax/status/1331208874154713092)

*Resumo fiel do post:* @albinowax: bruteforce mode forever.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 914. Param Miner wordlist infosec_au

**Categoria:** Metodologia e inventário

**Princípio e por que importa.** Wordlists comunitárias ↑ recall. Distinta de bruteforce: wordlist curada.

**Quando se aplica.** Mining.

**Como validar em alvo autorizado ou laboratório.** 1) Atualize. 2) Rode. 3) Valide.

**Exemplo hipotético.** Hipótese: novo header unkeyed.

**Evidência e critério de sucesso.** Hit.

**Armadilha e falso positivo.** —

**Fonte no X.** [@albinowax — 24/11/2020 — post](https://x.com/albinowax/status/1331197840794804224)

*Resumo fiel do post:* @albinowax: v1.26 wordlist @infosec_au.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 923. Thread Intigriti de 12 tips → checklist

**Categoria:** Metodologia e inventário

**Princípio e por que importa.** Meta-rotina: aplique 5 tips ao alvo. Distinta de tip único: checklist composto.

**Quando se aplica.** Rotina.

**Como validar em alvo autorizado ou laboratório.** 1) Leia. 2) Extraia 5. 3) Execute.

**Exemplo hipotético.** Hipótese: 1 quick win.

**Evidência e critério de sucesso.** Checklist.

**Armadilha e falso positivo.** PoC obrigatório.

**Fonte no X.** [@intigriti — 25/10/2022 — post](https://x.com/intigriti/status/1584872260699324416)

*Resumo fiel do post:* @intigriti: 12 tips thread.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Metodologia e evidência

### 908. Bambda filtra anomalias em 250k requests

**Categoria:** Metodologia e evidência

**Princípio e por que importa.** Custom filters em histories enormes. Distinta de Find references: code filters.

**Quando se aplica.** Proxy grande.

**Como validar em alvo autorizado ou laboratório.** 1) Filtro. 2) Anomalias. 3) Explore.

**Exemplo hipotético.** Hipótese: CL mismatch → smuggling candidate.

**Evidência e critério de sucesso.** Hits.

**Armadilha e falso positivo.** —

**Fonte no X.** [@albinowax — 17/10/2023 — post](https://x.com/albinowax/status/1714219941467967823)

*Resumo fiel do post:* @albinowax: Bambda achou CL incorreto em 250k.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Auth, authZ e IDOR

### 738. Enumeração via password-reset: respostas distintas valid/invalid

**Categoria:** Auth, authZ e IDOR

**Princípio e por que importa.** Respostas "enviado" vs "usuário inexistente" (ou timing) revelam contas válidas. Distinta de user enum em login: o sink é o fluxo de reset.

**Quando se aplica.** POST /api/password-reset.

**Como validar em alvo autorizado ou laboratório.** 1) Compare valid vs invalid. 2) Evidência de diferença. 3) Sem flooding.

**Exemplo hipotético.** Hipótese: 200 "sent" vs 404 "not found".

**Evidência e critério de sucesso.** Dois responses lado a lado.

**Armadilha e falso positivo.** Rate limit-friendly.

**Fonte no X.** [@yogsec — 11/09/2026 — post](https://x.com/yogsec/status/2098332075489366426)

*Resumo fiel do post:* @yogsec: password-reset enumera e-mails por mensagem distinta.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 787. UUID field aceita email/ID além do UUID

**Categoria:** Auth, authZ e IDOR

**Princípio e por que importa.** Dual lookup (uuid|email|int) com authZ inconsistente entre formatos. Distinta de 713 (só int): inclui email como identificador alternativo.

**Quando se aplica.** APIs /user/{id}.

**Como validar em alvo autorizado ou laboratório.** 1) Substitua por email de outra conta sua. 2) Evidência. 3) Contas suas.

**Exemplo hipotético.** Hipótese: /api/user/victim@x.com devolve perfil.

**Evidência e critério de sucesso.** Responses.

**Armadilha e falso positivo.** Sem enum em massa.

**Fonte no X.** [@therceman — 25/06/2025 — post](https://x.com/therceman/status/1937732939782959257)

*Resumo fiel do post:* @therceman: troque UUID por ID ou email no path.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 813. UUID + ID legado na mesma app (hunter0x7)

**Categoria:** Auth, authZ e IDOR

**Princípio e por que importa.** Compatibilidade quebrada: authZ só no UUID. Distinta de 713/787: reforço intigriti com ênfase em legacy IDs.

**Quando se aplica.** Apps migradas.

**Como validar em alvo autorizado ou laboratório.** 1) Compare uuid vs int. 2) Evidência. 3) Self.

**Exemplo hipotético.** Hipótese: int IDOR.

**Evidência e critério de sucesso.** Responses.

**Armadilha e falso positivo.** Sem mass enum.

**Fonte no X.** [@intigriti — 09/02/2021 — post](https://x.com/intigriti/status/1359128684775550980)

*Resumo fiel do post:* @intigriti/@hunter0x7: apps aceitam UUID e ID numérico legado.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 836. TOCTOU signup: múltiplas contas no mesmo email/identity

**Categoria:** Auth, authZ e IDOR

**Princípio e por que importa.** Race no unique constraint cria N contas com o mesmo email/identity. Distinta de race cupom: o recurso é identidade/signup.

**Quando se aplica.** Registros com unique email.

**Como validar em alvo autorizado ou laboratório.** 1) Parallel signups. 2) Evidência N accounts. 3) Limpe.

**Exemplo hipotético.** Hipótese: 2 users mesmo email.

**Evidência e critério de sucesso.** IDs + email.

**Armadilha e falso positivo.** Avise programa.

**Fonte no X.** [@1024Cyber — 06/11/2026 — post](https://x.com/1024Cyber/status/2118738789791363188)

*Resumo fiel do post:* @1024Cyber: TOCTOU no signup — one account per email bypass.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 840. Email verification missing: recriar conta deletada e herdar dados

**Categoria:** Auth, authZ e IDOR

**Princípio e por que importa.** Delete+re-register sem verify pode reatachar recursos do user anterior. Distinta de 736 (delete com pending): foco em verificação de e-mail ausente.

**Quando se aplica.** Apps sem verify.

**Como validar em alvo autorizado ou laboratório.** 1) Delete. 2) Re-signup mesmo email. 3) Evidência de dados órfãos. 4) Self.

**Exemplo hipotético.** Hipótese: invoices antigas reaparecem.

**Evidência e critério de sucesso.** Timeline.

**Armadilha e falso positivo.** Self only.

**Fonte no X.** [@N008x — 25/06/2020 — post](https://x.com/N008x/status/1276325876821454848)

*Resumo fiel do post:* @N008x: sem verificação de e-mail — recrie conta deletada e veja dados.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 890. Logout CSRF e tokens só em forms logados

**Categoria:** Auth, authZ e IDOR

**Princípio e por que importa.** Logout CSRF facilita fixation; tokens inconsistentes. Distinta de CSRF state-change: foco logout.

**Quando se aplica.** Sessões.

**Como validar em alvo autorizado ou laboratório.** 1) Logout request. 2) CSRF PoC. 3) Self.

**Exemplo hipotético.** Hipótese: logout sem token.

**Evidência e critério de sucesso.** PoC form.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@LooseSecurity — 27/12/2018 — post](https://x.com/LooseSecurity/status/1078444928068390917)

*Resumo fiel do post:* @LooseSecurity: logout CSRF + login form acessível logado.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Controle de acesso e IDOR

### 755. IDOR só mudando o método HTTP (GET↔POST/PUT)

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** AuthZ implementada só no verb visto pela UI; outros verbs na mesma rota pulam o check. Distinta de method override header: aqui é verb HTTP puro na mesma URL/ID.

**Quando se aplica.** Rotas REST com IDs.

**Como validar em alvo autorizado ou laboratório.** 1) Capture GET permitido. 2) Replay PUT/DELETE/PATCH no mesmo ID de outro user. 3) Evidência. 4) Contas suas.

**Exemplo hipotético.** Hipótese: GET /invoice/5 ok; DELETE /invoice/5 de outro user também.

**Evidência e critério de sucesso.** Dois verbs + responses.

**Armadilha e falso positivo.** Prefira evidência não destrutiva (GET de objeto alheio).

**Fonte no X.** [@intigriti — 28/08/2024 — post](https://x.com/intigriti/status/1828720433744503283)

*Resumo fiel do post:* @intigriti: às vezes IDOR aparece só mudando o method.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 765. HTTP method bypass: PUT/PATCH/X-HTTP-Method-Override

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** Controles amarrados a um verb; override headers ou verbs alternativos executam a ação. Distinta de 755 (troca de method em IDOR): ênfase em override header e rotas admin 401/403.

**Quando se aplica.** Admin routes e APIs.

**Como validar em alvo autorizado ou laboratório.** 1) Em 403 GET /admin, tente PUT e X-HTTP-Method-Override. 2) Evidência 200. 3) Sem destruição.

**Exemplo hipotético.** Hipótese: Override: GET em POST /admin/delete bloqueado vira permitido.

**Evidência e critério de sucesso.** Raw headers + status.

**Armadilha e falso positivo.** Prefira leituras.

**Fonte no X.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118240894357004415)

*Resumo fiel do post:* @yogsec: verb signals — GET bloqueado, PUT/override passa.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 802. ID imprevisível? Busque outro endpoint que lista IDs

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** AuthZ “por obscuridade” cai quando list/search/export revela IDs. Distinta de IDOR direto: o passo 1 é discovery de referência.

**Quando se aplica.** APIs com IDs opacos.

**Como validar em alvo autorizado ou laboratório.** 1) Ache listagem. 2) Pegue ID alheio. 3) Acesse objeto. 4) Contas suas.

**Exemplo hipotético.** Hipótese: /users/export lista UUIDs; /users/{id} IDOR.

**Evidência e critério de sucesso.** Dois endpoints.

**Armadilha e falso positivo.** Sem scraping total.

**Fonte no X.** [@intigriti — 24/05/2024 — post](https://x.com/intigriti/status/1793933211199750236)

*Resumo fiel do post:* @intigriti: peça outro endpoint que divulgue IDs para IDOR.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 827. IDOR workflow por request em APIs (CyberMehul)

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** Checklist sistemático por endpoint > fuzz aleatório. Distinta de IDOR único: metodologia de cobertura.

**Quando se aplica.** APIs grandes.

**Como validar em alvo autorizado ou laboratório.** 1) Inventarie. 2) Troque IDs por endpoint. 3) Matriz resultados. 4) Self accounts.

**Exemplo hipotético.** Hipótese: 3/40 endpoints IDOR.

**Evidência e critério de sucesso.** Planilha cobertura.

**Armadilha e falso positivo.** Sem enum agressivo.

**Fonte no X.** [@CyberMehul — 09/11/2026 — post](https://x.com/CyberMehul/status/2119762426199495076)

*Resumo fiel do post:* @CyberMehul: workflow IDOR por request em API.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 877. B2B manage org: add cross-org + export

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** Add/export membros cross-org vaza PII. Distinta de accept_invite: manage/export APIs.

**Quando se aplica.** B2B.

**Como validar em alvo autorizado ou laboratório.** 1) Duas orgs. 2) Add cross. 3) Export. 4) Evidência.

**Exemplo hipotético.** Hipótese: export lista email alheio.

**Evidência e critério de sucesso.** CSV redigido.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@InonShkedy — 20/07/2021 — post](https://x.com/InonShkedy/status/1417333536852520978)

*Resumo fiel do post:* @InonShkedy TIP19: manage organization vulns.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 948. Priv-esc writeup → admin transferível

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** Learning transfer de writeups. Distinta de mass assignment: priv-esc genérico.

**Quando se aplica.** Apps com roles.

**Como validar em alvo autorizado ou laboratório.** 1) Modele roles. 2) Escalada. 3) Self.

**Exemplo hipotético.** Hipótese: user→admin.

**Evidência e critério de sucesso.** Response.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@m359ah — 28/11/2022 — post](https://x.com/m359ah/status/1597320523671035904)

*Resumo fiel do post:* @m359ah: writeup priv-esc admin.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 958. Primeiro bounty com IDOR

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** IDOR continua melhor primeiro payout. Distinta de workflow API IDOR: motivação iniciante.

**Quando se aplica.** Iniciantes.

**Como validar em alvo autorizado ou laboratório.** 1) Duas contas. 2) Troque IDs. 3) Evidência.

**Exemplo hipotético.** Hipótese: invoice IDOR.

**Evidência e critério de sucesso.** Response.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@rapiddns — 25/06/2020 — post](https://x.com/rapiddns/status/1276087006792040448)

*Resumo fiel do post:* @rapiddns/@M0hn1sh: first bounty IDOR.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 994. Fix incomplete: reteste privilege escalation

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** Reteste de priv-esc após resolved. Distinta de reteste genérico: foco priv-esc.

**Quando se aplica.** Reports resolved.

**Como validar em alvo autorizado ou laboratório.** 1) Reteste. 2) Encoding/alt path. 3) Evidência.

**Exemplo hipotético.** Hipótese: role ainda sobe.

**Evidência e critério de sucesso.** PoC.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@bugbountywizard — 09/11/2026 — post](https://x.com/bugbountywizard/status/2119874154547851661)

*Resumo fiel do post:* @bugbountywizard: privilege escalation ainda bypass pós-fix.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## APIs e GraphQL

### 815. Mais de uma API? teste as duas (filedescriptor tip)

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** API mobile/legado com authZ mais fraca que a web. Distinta de versionamento /v1/v2 genérico: ênfase em APIs paralelas (graphql+rest, mobile+web).

**Quando se aplica.** Programas multi-API.

**Como validar em alvo autorizado ou laboratório.** 1) Mapeie APIs. 2) Reteste IDOR/authZ em cada. 3) Evidência na mais fraca.

**Exemplo hipotético.** Hipótese: mobile API sem check.

**Evidência e critério de sucesso.** Diff authZ.

**Armadilha e falso positivo.** Tokens seus.

**Fonte no X.** [@intigriti — 02/01/2021 — post](https://x.com/intigriti/status/1345354351288737793)

*Resumo fiel do post:* @intigriti/@filedescriptor: se há mais de uma API, teste ambas.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## GraphQL e API

### 742. BOLA em GraphQL node(id:) com base64 User:123

**Categoria:** GraphQL e API

**Princípio e por que importa.** Global Relay IDs base64 escondem type:id; trocar o numérico alcança outro objeto se authZ for fraca. Distinta de IDOR REST: a superfície é node/nodes do GraphQL.

**Quando se aplica.** APIs com node(id:).

**Como validar em alvo autorizado ou laboratório.** 1) Decode seu id. 2) Troque. 3) Query. 4) Evidência de outro user. 5) Contas suas.

**Exemplo hipotético.** Hipótese: User:123 → User:124 devolve PII.

**Evidência e critério de sucesso.** Query + response redigida.

**Armadilha e falso positivo.** Sem scraping em massa.

**Fonte no X.** [@yogsec — 10/11/2026 — post](https://x.com/yogsec/status/2120197957899423812)

*Resumo fiel do post:* @yogsec: GraphQL node(id:) — decode, troque ID, re-encode.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 760. GraphQL introspection ligada: schema completo via __schema

**Categoria:** GraphQL e API

**Princípio e por que importa.** Introspection em prod entrega surface map que a UI esconde (mutations admin, fields sensíveis). Distinta de BOLA node(id) (742): aqui o finding é disclosure do schema, base para testes.

**Quando se aplica.** Endpoints /graphql.

**Como validar em alvo autorizado ou laboratório.** 1) Query __schema. 2) Se completo, evidência. 3) Use para priorizar mutations; não scrape PII.

**Exemplo hipotético.** Hipótese: mutation deleteUser aparece no schema.

**Evidência e critério de sucesso.** Trecho do schema (nomes).

**Armadilha e falso positivo.** Muitos programas aceitam como low/info — amarre a um bug concreto se possível.

**Fonte no X.** [@gustavorobertux — 10/11/2026 — post](https://x.com/gustavorobertux/status/2120154516066849234)

*Resumo fiel do post:* @gustavorobertux: introspection on → mapa total de types/mutations.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 993. GraphQL batching/alias para rate/auth bypass

**Categoria:** GraphQL e API

**Princípio e por que importa.** Batching/aliases ampliam impacto GraphQL além de introspection. Distinta de só __schema: operações batch.

**Quando se aplica.** /graphql.

**Como validar em alvo autorizado ou laboratório.** 1) Introspect. 2) Batch mutations. 3) AuthZ. 4) Self.

**Exemplo hipotético.** Hipótese: 100 aliases bypass rate.

**Evidência e critério de sucesso.** Query.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@bountywriteups — 11/11/2026 — post](https://x.com/bountywriteups/status/2120428500855488780)

*Resumo fiel do post:* @bountywriteups: GraphQL introspection-to-takeover workflow refs.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Lógica de negócio, pagamentos e estados

### 731. Gift card: reuso, transferência e uso após consumo

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Estados de gift card mal modelados permitem double-redeem ou transferência após uso. Distinta de race genérica: o foco é a máquina de estados do cartão.

**Quando se aplica.** POST /api/gift-card/redeem e transfer.

**Como validar em alvo autorizado ou laboratório.** 1) Redeem. 2) Repita. 3) Transfira e reuse. 4) Evidência de crédito duplicado. 5) Contas suas; valores mínimos.

**Exemplo hipotético.** Hipótese: mesmo código credita duas carteiras.

**Evidência e critério de sucesso.** Extratos antes/depois.

**Armadilha e falso positivo.** Reembolse/avise o programa.

**Fonte no X.** [@yogsec — 23/09/2026 — post](https://x.com/yogsec/status/2102786138788565466)

*Resumo fiel do post:* @yogsec: gift card — redeem múltiplo, transfer, uso após consumed.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 732. Race em POST /api/coupon/redeem (TOCTOU)

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Check-then-redeem sem lock permite N requests paralelos no mesmo cupom. Distinta de 731 (estado de gift card): aqui o mecanismo é TOCTOU paralelo.

**Quando se aplica.** Cupons single-use.

**Como validar em alvo autorizado ou laboratório.** 1) Burp turbo/last-byte sync. 2) N redeems. 3) Evidência de N créditos. 4) Valores baixos.

**Exemplo hipotético.** Hipótese: cupom 1× vira 5×.

**Evidência e critério de sucesso.** IDs de pedido + timestamps.

**Armadilha e falso positivo.** Pare no impacto econômico mínimo.

**Fonte no X.** [@yogsec — 09/09/2026 — post](https://x.com/yogsec/status/2097532354508275866)

*Resumo fiel do post:* @yogsec: race condition em coupon redeem.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 733. Refund duplicado: POST /api/refund repetível

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Falta de idempotency key / estado "already refunded" permite double refund. Distinta de race de cupom: o objeto é o fluxo financeiro de estorno.

**Quando se aplica.** Endpoints de refund.

**Como validar em alvo autorizado ou laboratório.** 1) Refund uma vez. 2) Repita o mesmo request. 3) Evidência de dois estornos. 4) Valores mínimos; reporte rápido.

**Exemplo hipotético.** Hipótese: dois refund_id para o mesmo order_id.

**Evidência e critério de sucesso.** Extratos/IDs.

**Armadilha e falso positivo.** Coordene com o programa para reverter.

**Fonte no X.** [@yogsec — 24/09/2026 — post](https://x.com/yogsec/status/2103283744031576190)

*Resumo fiel do post:* @yogsec: refunds — order pode ser reembolsada mais de uma vez.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 734. Payment confirm sem verificação server-side do PSP

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Se /confirm confia no client sem checar Stripe/PayPal, o atacante marca pago sem pagar. Distinta de price tampering: o bug é skip da verificação no gateway.

**Quando se aplica.** Fluxos com confirm client-driven.

**Como validar em alvo autorizado ou laboratório.** 1) Complete checkout até confirm. 2) Chame confirm sem pagar. 3) Evidência: pedido fulfilled. 4) Cancele na hora.

**Exemplo hipotético.** Hipótese: status=paid sem charge_id válido.

**Evidência e critério de sucesso.** Pedido + ausência de charge no PSP lab.

**Armadilha e falso positivo.** Nunca leve produto físico.

**Fonte no X.** [@yogsec — 02/10/2026 — post](https://x.com/yogsec/status/2105866757902897539)

*Resumo fiel do post:* @yogsec: payment/confirm — servidor não verifica status no PSP.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 735. Upgrade de subscription sem validar plan/price

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Client envia plan_id premium sem pagamento; servidor confia. Distinta de mass assignment de role: o domínio é billing/subscription.

**Quando se aplica.** POST /api/subscription/upgrade.

**Como validar em alvo autorizado ou laboratório.** 1) Capture upgrade. 2) Troque plan. 3) Veja features premium. 4) Reverta.

**Exemplo hipotético.** Hipótese: plan=free→enterprise sem invoice.

**Evidência e critério de sucesso.** UI premium + invoice ausente.

**Armadilha e falso positivo.** Reporte antes de usar features pagas longamente.

**Fonte no X.** [@yogsec — 03/10/2026 — post](https://x.com/yogsec/status/2106457805591093560)

*Resumo fiel do post:* @yogsec: subscription/upgrade — plan/price/account status não validados.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 736. Account delete com pedidos/subscriptions pendentes

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Delete sem checar obrigações deixa órfãos financeiros ou permite abuso de trial. Distinta de IDOR delete: o bug é regra de negócio de pré-condição.

**Quando se aplica.** POST /api/account/delete.

**Como validar em alvo autorizado ou laboratório.** 1) Crie pending order. 2) Delete account. 3) Observe inconsistência (recriar e-mail, perder dívida, manter benefit). 4) Evidência.

**Exemplo hipotético.** Hipótese: re-signup com mesmo email herda trial sem pagar pending.

**Evidência e critério de sucesso.** Timeline de estados.

**Armadilha e falso positivo.** Não cause perda real de dados de terceiros.

**Fonte no X.** [@yogsec — 04/10/2026 — post](https://x.com/yogsec/status/2106653036152258909)

*Resumo fiel do post:* @yogsec: account/delete ignora pedidos/subscriptions ativas.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 737. Price change: servidor confia no preço do client

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Total/price enviados pelo client sem recálculo server-side = pagamento manipulado. Distinta de quantity race: o campo é preço unitário/total.

**Quando se aplica.** Checkout com price no body.

**Como validar em alvo autorizado ou laboratório.** 1) Altere price para 0.01. 2) Conclua com valor mínimo. 3) Evidência. 4) Cancele.

**Exemplo hipotético.** Hipótese: item 100 vira 0.01 cobrado.

**Evidência e critério de sucesso.** Order + charge.

**Armadilha e falso positivo.** Valores mínimos; reembolso.

**Fonte no X.** [@yogsec — 25/09/2026 — post](https://x.com/yogsec/status/2103507487563685943)

*Resumo fiel do post:* @yogsec: order — modificar price e ver se o server recalcula.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 752. Race de cupom com single-packet attack (20+ paralelos)

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Single-packet/last-byte sync envia dezenas de redeems no mesmo RTT, vencendo locks fracos que aguentam turbo “ingênuo”. Distinta de race turbo genérica (732): a técnica de sincronização é single-packet.

**Quando se aplica.** Cupons single-use com lock otimista.

**Como validar em alvo autorizado ou laboratório.** 1) Lab com last-byte sync. 2) 20+ redeems. 3) Evidência N créditos. 4) Valor mínimo.

**Exemplo hipotético.** Hipótese: 1 cupom → 12 pedidos.

**Evidência e critério de sucesso.** Timestamps idênticos + IDs.

**Armadilha e falso positivo.** Reverter créditos; avisar programa.

**Fonte no X.** [@yogsec — 10/11/2026 — post](https://x.com/yogsec/status/2120214560691171441)

*Resumo fiel do post:* @yogsec: race em redeem com single-packet attack.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 766. quantity=-1 ou price=0.01 no cart

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Validação client-side de limites; servidor aceita valores negativos/fracionários e credita. Distinta de 737 (price field): inclui quantity negativa e descontos.

**Quando se aplica.** Cart/checkout.

**Como validar em alvo autorizado ou laboratório.** 1) quantity=-1. 2) Observe total. 3) Evidência. 4) Cancele.

**Exemplo hipotético.** Hipótese: total negativo gera crédito.

**Evidência e critério de sucesso.** Order summary.

**Armadilha e falso positivo.** Valores mínimos.

**Fonte no X.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118239366539886720)

*Resumo fiel do post:* @yogsec: value signals — quantity -1 / price 0.01.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 803. Price manipulation via cupons (stacking/limites)

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Cupons sem teto/stacking geram total zero ou negativo. Distinta de race redeem (752): aqui é lógica de stacking/limites, não paralelismo.

**Quando se aplica.** Checkout com multi-cupom.

**Como validar em alvo autorizado ou laboratório.** 1) Empilhe cupons. 2) Evidência total anômalo. 3) Cancele.

**Exemplo hipotético.** Hipótese: 3 cupons → R$0.

**Evidência e critério de sucesso.** Order.

**Armadilha e falso positivo.** Valores baixos.

**Fonte no X.** [@intigriti — 20/03/2023 — post](https://x.com/intigriti/status/1637804976704561152)

*Resumo fiel do post:* @intigriti: tip de cupons — manipulação de preço.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 830. Price manipulation pela quantity fracionária (lutfumertceylan)

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Quantity fracionária multiplica preço unitário e gera total menor. Distinta de 766 (quantity -1): foco em frações positivas.

**Quando se aplica.** Carts.

**Como validar em alvo autorizado ou laboratório.** 1) quantity=0.1. 2) Evidência total. 3) Cancele.

**Exemplo hipotético.** Hipótese: 234 → 23.4.

**Evidência e critério de sucesso.** Order.

**Armadilha e falso positivo.** Mínimo.

**Fonte no X.** [@lutfumertceylan — 23/06/2020 — post](https://x.com/lutfumertceylan/status/1275524919422582785)

*Resumo fiel do post:* @lutfumertceylan: se price imutável, mude quantity 0.1.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 895. Races além de cupom: jobs/uploads

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** State machines paralelas podem escalar. Distinta de race cupom: classe ampliada.

**Quando se aplica.** Jobs/uploads.

**Como validar em alvo autorizado ou laboratório.** 1) Modele estado. 2) Parallel lab. 3) Evidência.

**Exemplo hipotético.** Hipótese: upload race path.

**Evidência e critério de sucesso.** Timeline.

**Armadilha e falso positivo.** Lab preferível.

**Fonte no X.** [@cry__pto — 22/10/2020 — post](https://x.com/cry__pto/status/1319312347526320128)

*Resumo fiel do post:* @cry__pto: race stories incl. RCE paths.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 924. verify-email sem binding de secret

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Verify arbitrário sem OTP/secret. Distinta de enum reset: ação verified.

**Quando se aplica.** Verify endpoints.

**Como validar em alvo autorizado ou laboratório.** 1) Capture. 2) Troque user self. 3) Evidência.

**Exemplo hipotético.** Hipótese: verifica conta alheia self.

**Evidência e critério de sucesso.** States.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@yogsec — 12/09/2026 — post](https://x.com/yogsec/status/2098831204959351021)

*Resumo fiel do post:* @yogsec: business logic em /verify-email.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 925. Withdraw com fluxo/valores inesperados

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Saque sem checagens de saldo/estado. Distinta de price tamper: domínio withdraw.

**Quando se aplica.** Fintech lab.

**Como validar em alvo autorizado ou laboratório.** 1) Saque. 2) Replay/alter. 3) Mínimo. 4) Reverter.

**Exemplo hipotético.** Hipótese: saque duplicado.

**Evidência e critério de sucesso.** Ledger.

**Armadilha e falso positivo.** Reverter.

**Fonte no X.** [@yogsec — 08/09/2026 — post](https://x.com/yogsec/status/2097328055706685471)

*Resumo fiel do post:* @yogsec: /api/withdraw logic.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 998. Race quota bypass unlimited resources

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Parallel cria recursos além da cota. Distinta de race cupom: quota/recursos.

**Quando se aplica.** APIs com quota.

**Como validar em alvo autorizado ou laboratório.** 1) Parallel create. 2) Evidência N>quota. 3) Limpe.

**Exemplo hipotético.** Hipótese: 10 projetos no plano 1.

**Evidência e critério de sucesso.** IDs.

**Armadilha e falso positivo.** Limpe.

**Fonte no X.** [@bugbountywizard — 25/05/2026 — post](https://x.com/bugbountywizard/status/2059099132913234067)

*Resumo fiel do post:* @bugbountywizard: race → quota bypass.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Lógica de negócio e mass assignment

### 756. Mass assignment: role/is_admin/email_verified no body

**Categoria:** Lógica de negócio e mass assignment

**Princípio e por que importa.** Binders que mapeiam JSON→modelo sem allowlist elevam privilégio via campos ocultos. Distinta de IDOR: o objeto é propriedade do próprio user elevada, não acesso cruzado.

**Quando se aplica.** Register/profile update JSON.

**Como validar em alvo autorizado ou laboratório.** 1) Adicione "role":"admin". 2) Releia perfil. 3) Evidência. 4) Reverta.

**Exemplo hipotético.** Hipótese: is_admin true após PATCH /me.

**Evidência e critério de sucesso.** Request/response perfil.

**Armadilha e falso positivo.** Não mantenha conta admin de teste sem avisar.

**Fonte no X.** [@NitinGavhane_ — 02/10/2026 — post](https://x.com/NitinGavhane_/status/2105885188970647705)

*Resumo fiel do post:* @NitinGavhane_: APIs aceitam campos além da UI — role, is_admin…

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 832. PATCH/PUT: fuzz campos server-controlled (malba0x)

**Categoria:** Lógica de negócio e mass assignment

**Princípio e por que importa.** Reforço mass assignment com ênfase em PATCH/PUT e fuzz de JSON. Distinta de 756 (lista de campos): procedimento de fuzz sistemático do body.

**Quando se aplica.** APIs PATCH.

**Como validar em alvo autorizado ou laboratório.** 1) Diff schema UI vs body. 2) Fuzz. 3) Evidência.

**Exemplo hipotético.** Hipótese: is_staff sobe.

**Evidência e critério de sucesso.** Request.

**Armadilha e falso positivo.** Reverta.

**Fonte no X.** [@malba0x — 16/07/2026 — post](https://x.com/malba0x/status/2077830116592198006)

*Resumo fiel do post:* @malba0x: em PATCH teste role/is_admin além da UI.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 934. Mass assignment isAdmin fuzz

**Categoria:** Lógica de negócio e mass assignment

**Princípio e por que importa.** Probe padrão JSON. Distinta de lista de campos Nitin: payload foco.

**Quando se aplica.** APIs JSON.

**Como validar em alvo autorizado ou laboratório.** 1) Add isAdmin. 2) Evidência. 3) Reverta.

**Exemplo hipotético.** Hipótese: admin true.

**Evidência e critério de sucesso.** Response.

**Armadilha e falso positivo.** —

**Fonte no X.** [@yogsec — 23/10/2026 — post](https://x.com/yogsec/status/2113643661821149274)

*Resumo fiel do post:* @yogsec: isAdmin true no body.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 935. Mass assignment role/verified/balance

**Categoria:** Lógica de negócio e mass assignment

**Princípio e por que importa.** Campos financeiros + role. Distinta de só isAdmin: inclui balance.

**Quando se aplica.** Profile APIs.

**Como validar em alvo autorizado ou laboratório.** 1) Add. 2) Evidência. 3) Reverta dinheiro lab.

**Exemplo hipotético.** Hipótese: balance 99999.

**Evidência e critério de sucesso.** Response.

**Armadilha e falso positivo.** Reverter.

**Fonte no X.** [@yogsec — 25/10/2026 — post](https://x.com/yogsec/status/2114425258673639540)

*Resumo fiel do post:* @yogsec: hidden role/verified/balance.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 938. Mass assignment tip#16 role fields

**Categoria:** Lógica de negócio e mass assignment

**Princípio e por que importa.** Lista clássica role/is_admin/verified. Distinta de fuzz livre: tip numerado original.

**Quando se aplica.** Updates.

**Como validar em alvo autorizado ou laboratório.** 1) Add. 2) Evidência. 3) Reverta.

**Exemplo hipotético.** Hipótese: role=admin.

**Evidência e critério de sucesso.** Response.

**Armadilha e falso positivo.** —

**Fonte no X.** [@yogsec — 07/09/2026 — post](https://x.com/yogsec/status/2096812225659072728)

*Resumo fiel do post:* @yogsec #16: role=admin fields no update.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Autenticação e rate limit

### 823. Rate limit bypass com X-Forwarded-For na OTP

**Categoria:** Autenticação e rate limit

**Princípio e por que importa.** Rate limit keyed por IP confia em header client-controlled. Distinta de 757 HPP: o eixo é IP spoof via header.

**Quando se aplica.** OTP/login throttles.

**Como validar em alvo autorizado ou laboratório.** 1) Esgote limite. 2) Mude XFF. 3) Continue. 4) Evidência. 5) Sem flood real.

**Exemplo hipotético.** Hipótese: 5 tentativas/IP; XFF novo reseta.

**Evidência e critério de sucesso.** Contadores.

**Armadilha e falso positivo.** Use valores baixos.

**Fonte no X.** [@yogsec — 06/09/2026 — post](https://x.com/yogsec/status/2096791207565566222)

*Resumo fiel do post:* @yogsec: OTP verify — X-Forwarded-For / X-Real-IP.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 841. Rate limit bypass headers lista (Omarzzu)

**Categoria:** Autenticação e rate limit

**Princípio e por que importa.** Wordlist curta de headers de IP para throttle bypass. Distinta de 823 (só XFF/XRI): lista ampliada de headers.

**Quando se aplica.** Throttles.

**Como validar em alvo autorizado ou laboratório.** 1) Itere headers. 2) Evidência reset. 3) Sem flood.

**Exemplo hipotético.** Hipótese: X-Client-IP reseta contador.

**Evidência e critério de sucesso.** Tabela.

**Armadilha e falso positivo.** Mínimo.

**Fonte no X.** [@Omarzzu — 30/03/2023 — post](https://x.com/Omarzzu/status/1641521564226052097)

*Resumo fiel do post:* @Omarzzu: X-Forwarded-For/IP/Client-IP… no reset/OTP.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 878. Checklist proteções AuthN: throttle/lockout/captcha

**Categoria:** Autenticação e rate limit

**Princípio e por que importa.** Ausência combinada dos controles = finding de resiliência. Distinta de bypass XFF: auditoria de presença.

**Quando se aplica.** Login/OTP.

**Como validar em alvo autorizado ou laboratório.** 1) Meça limites. 2) Documente gaps. 3) Sem DoS.

**Exemplo hipotético.** Hipótese: sem captcha nem lockout.

**Evidência e critério de sucesso.** Tabela.

**Armadilha e falso positivo.** N baixo.

**Fonte no X.** [@InonShkedy — 16/07/2021 — post](https://x.com/InonShkedy/status/1416007610562719744)

*Resumo fiel do post:* @InonShkedy TIP16: proteção de EPs AuthN.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 963. %00 null byte bypass de rate limit

**Categoria:** Autenticação e rate limit

**Princípio e por que importa.** Null bytes fazem throttle ver chaves diferentes. Distinta de XFF: mecanismo %00.

**Quando se aplica.** Auth throttles.

**Como validar em alvo autorizado ou laboratório.** 1) Esgote. 2) %00. 3) Evidência. 4) N baixo.

**Exemplo hipotético.** Hipótese: email%00 reseta contador.

**Evidência e critério de sucesso.** Contadores.

**Armadilha e falso positivo.** N baixo.

**Fonte no X.** [@vivek_vermaa — 11/03/2022 — post](https://x.com/vivek_vermaa/status/1502176585817804801)

*Resumo fiel do post:* @vivek_vermaa: %00 em params no rate limit.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 996. Missing rate limit em endpoint sensível

**Categoria:** Autenticação e rate limit

**Princípio e por que importa.** Endpoint sensível sem throttle. Distinta de XFF bypass: ausência total.

**Quando se aplica.** APIs sensíveis.

**Como validar em alvo autorizado ou laboratório.** 1) N baixo. 2) Evidência. 3) Pare.

**Exemplo hipotético.** Hipótese: 100 OTP sem block.

**Evidência e critério de sucesso.** Contagem.

**Armadilha e falso positivo.** N baixo.

**Fonte no X.** [@bugbountywizard — 09/11/2026 — post](https://x.com/bugbountywizard/status/2119987114943340563)

*Resumo fiel do post:* @bugbountywizard: missing rate limit sensitive API.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Sessão, OAuth e ATO

### 707. WebAuthn PRF Q(x)=P(D(x)): compatibilidade cross-device quebra isolamento

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Extensões PRF/HMAC secret em passkeys cross-device podem derivar segredos de forma que um authenticator espelhado obtenha o mesmo Q(x). Isso enfraquece o isolamento entre dispositivos se o RP assumir unicidade de dispositivo. Distinta de sync de passkey genérico: o foco é a função PRF e a equação de compatibilidade QR.

**Quando se aplica.** RPs que usam WebAuthn PRF para wrapping de chaves locais.

**Como validar em alvo autorizado ou laboratório.** 1) Leia a spec/extension PRF do RP. 2) Em lab com dois authenticators linkados, derive PRF. 3) Compare saídas. 4) Se iguais sob premissas do artigo, documente impacto no modelo de ameaça. 5) Sem atacar contas alheias.

**Exemplo hipotético.** Hipótese: backup QR permite ao device B obter o mesmo segredo PRF que A.

**Evidência e critério de sucesso.** Traces PRF redigidos + modelo de ameaça do RP.

**Armadilha e falso positivo.** Pesquisa de protocolo; não exfiltre chaves de produção.

**Fonte no X.** [@capythoughts — 09/11/2026 — post](https://x.com/capythoughts/status/2119828711533060273)

*Resumo fiel do post:* @capythoughts: WebAuthn PRF e QR — Q(x)=P(D(x)) na compatibilidade cross-device.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 713. UUID→ID numérico legado: o mesmo objeto aceita dois identificadores

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** APIs com dual-ID (UUID novo + ID legado) validam authZ só num formato. Trocar UUID por inteiro legado alcança outro objeto/papel. Distinta de IDOR clássico (trocar o mesmo tipo de ID): aqui a mudança é de tipo/formato do identificador.

**Quando se aplica.** APIs que migraram para UUID mantendo IDs numéricos.

**Como validar em alvo autorizado ou laboratório.** 1) Capture request com UUID. 2) Substitua por inteiro pequeno. 3) Compare objeto retornado. 4) Evidência: dados de outro user/role. 5) Contas suas.

**Exemplo hipotético.** Hipótese: GET /api/user/<uuid> vira /api/user/1 e devolve admin.

**Evidência e critério de sucesso.** Dois responses redigidos (UUID vs int).

**Armadilha e falso positivo.** Não enumere IDs em massa.

**Fonte no X.** [@therceman — 26/12/2022 — post](https://x.com/therceman/status/1607436685863784449)

*Resumo fiel do post:* @therceman: em campo UUID, troque por numérico — às vezes escala privilégio.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 739. Password reset poisoning via Host/X-Forwarded-Host

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Link de reset montado com Host header envenena o e-mail; vítima clica e manda token ao atacante. Distinta de open redirect: o impacto é ATO via token no e-mail.

**Quando se aplica.** Fluxos de reset que refletem Host.

**Como validar em alvo autorizado ou laboratório.** 1) Em lab, Host: canario. 2) Leia e-mail. 3) Evidência do link. 4) Não use tokens de terceiros.

**Exemplo hipotético.** Hipótese: link https://canario/reset?token=…

**Evidência e critério de sucesso.** E-mail raw.

**Armadilha e falso positivo.** Só contas suas.

**Fonte no X.** [@yogsec — 09/09/2026 — post](https://x.com/yogsec/status/2097590067070214484)

*Resumo fiel do post:* @yogsec: forgot-password gera link com Host controlável.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 740. HPP no reset: ?email=victim&email=attacker

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Camadas diferentes leem email distintos em HPP; o token vai ao atacante e a UI confirma o victim. Distinta de 739 (Host header): o vetor é duplicata do parâmetro email.

**Quando se aplica.** Forgot-password com parsers HPP divergentes.

**Como validar em alvo autorizado ou laboratório.** 1) email=victim&email=attacker. 2) Veja quem recebe. 3) Evidência. 4) Contas suas.

**Exemplo hipotético.** Hipótese: UI diz victim; mailbox attacker recebe token.

**Evidência e critério de sucesso.** Dois e-mails + request.

**Armadilha e falso positivo.** Sem ATO em contas alheias.

**Fonte no X.** [@yogsec — 10/11/2026 — post](https://x.com/yogsec/status/2120214980796805463)

*Resumo fiel do post:* @yogsec: password reset poisoning via parameter pollution no email.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 741. Token de sessão não invalidado em logout/password change

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Logout só limpa client; server não revoga. Atacante com token roubado permanece. Distinta de session fixation: o eixo é revogação pós-evento.

**Quando se aplica.** APIs com JWT/opaque tokens.

**Como validar em alvo autorizado ou laboratório.** 1) Capture token. 2) Logout/change password. 3) Reuse token. 4) Evidência 200 autenticado.

**Exemplo hipotético.** Hipótese: GET /me com token pré-logout ainda funciona.

**Evidência e critério de sucesso.** Timeline + responses.

**Armadilha e falso positivo.** Só tokens seus.

**Fonte no X.** [@yogsec — 10/11/2026 — post](https://x.com/yogsec/status/2120204029540344260)

*Resumo fiel do post:* @yogsec: Bearer/cookie ainda válido após logout ou change password.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 747. Session fixation: session id pré-auth forçado na vítima

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Se o session id pré-login sobrevive pós-auth, o atacante fixa o id e herda a sessão. Distinta de token não invalidado (741): o eixo é fixação pré-auth.

**Quando se aplica.** Login que emite session cedo.

**Como validar em alvo autorizado ou laboratório.** 1) Capture pre-auth cookie. 2) Em lab, force no browser vítima. 3) Vítima loga. 4) Atacante reusa. 5) Contas suas.

**Exemplo hipotético.** Hipótese: mesmo session id antes/depois do login.

**Evidência e critério de sucesso.** Dois browsers lab.

**Armadilha e falso positivo.** Sem social engineering real.

**Fonte no X.** [@yogsec — 07/11/2026 — post](https://x.com/yogsec/status/2119074557525164147)

*Resumo fiel do post:* @yogsec: Set-Cookie session na página de login — force na vítima e complete auth.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 748. JWT alg confusion RS256→HS256 com public key

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Verificadores que confiam no alg do header aceitam HMAC com a chave pública PEM como secret. Distinta de alg=none: o algoritmo vira HS* com material público.

**Quando se aplica.** JWTs RS256 com JWKs públicas.

**Como validar em alvo autorizado ou laboratório.** 1) Obtenha public key. 2) Forge HS256. 3) Evidência de auth. 4) Lab.

**Exemplo hipotético.** Hipótese: /admin aceita JWT forjado.

**Evidência e critério de sucesso.** Token decode + response.

**Armadilha e falso positivo.** Não forge tokens de terceiros.

**Fonte no X.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118281402655666450)

*Resumo fiel do post:* @yogsec: JWT — mude alg para HS256 e assine com a public key.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 754. Cookies sem Secure/HttpOnly/SameSite em HTTP

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Ausência de Secure/HttpOnly/SameSite em cookie de sessão facilita XSS theft e sniff em rede. Distinta de fixation (747): o eixo é flag hygiene, não ciclo de login.

**Quando se aplica.** Apps com login over HTTP ou flags faltando.

**Como validar em alvo autorizado ou laboratório.** 1) Inspecione Set-Cookie. 2) Evidência de flags ausentes + impacto (XSS sink ou HTTP). 3) Sem sniff de terceiros.

**Exemplo hipotético.** Hipótese: session=… sem HttpOnly; XSS document.cookie lê.

**Evidência e critério de sucesso.** Raw Set-Cookie + PoC XSS self.

**Armadilha e falso positivo.** Reporte configuração; não abuse.

**Fonte no X.** [@yogsec — 08/11/2026 — post](https://x.com/yogsec/status/2119302929525928118)

*Resumo fiel do post:* @yogsec: session hijack — cookies sem flags em HTTP.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 759. Open redirect → ATO: roubo de OAuth via redirect_uri

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Open redirect em redirect_uri/whitelist frouxa desvia o code/token OAuth ao atacante. Distinta de open redirect “só phishing”: o impacto demonstrado é ATO via OAuth.

**Quando se aplica.** Fluxos OAuth com redirect param.

**Como validar em alvo autorizado ou laboratório.** 1) Achado open redirect no domínio allowlisted. 2) Monte authorize com redirect_uri. 3) Evidência do code no canário. 4) Contas suas.

**Exemplo hipotético.** Hipótese: code chega em https://canario/cb?code=

**Evidência e critério de sucesso.** Har OAuth + canário.

**Armadilha e falso positivo.** Não complete ATO em contas alheias.

**Fonte no X.** [@gustavorobertux — 11/11/2026 — post](https://x.com/gustavorobertux/status/2120516903642829215)

*Resumo fiel do post:* @gustavorobertux: não ignore open redirect — encadeie com OAuth.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 794. ATO via Host no reset (POST /reset-pwd Host: attacker)

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Variante explícita Host-only (sem XFH) do reset poisoning. Distinta de 739 (XFH/Host genérico): procedimento PortSwigger-style Host puro.

**Quando se aplica.** Reset flows.

**Como validar em alvo autorizado ou laboratório.** 1) Host: canario. 2) E-mail. 3) Evidência. 4) Contas suas.

**Exemplo hipotético.** Hipótese: link no canario.

**Evidência e critério de sucesso.** E-mail raw.

**Armadilha e falso positivo.** Só self.

**Fonte no X.** [@therceman — 12/05/2023 — post](https://x.com/therceman/status/1657001568443432963)

*Resumo fiel do post:* @therceman: Host attacker-domain no reset.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 805. SSO endpoints antes do redirect: bugs na página intermediária

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Página SSO intermediária vaza tokens/params ou tem XSS antes do 302. Distinta de open redirect OAuth (759): o objeto é o HTML pré-redirect.

**Quando se aplica.** Fluxos SSO.

**Como validar em alvo autorizado ou laboratório.** 1) Não siga redirect no proxy. 2) Leia body 200/302. 3) Evidência.

**Exemplo hipotético.** Hipótese: body com id_token antes do Location.

**Evidência e critério de sucesso.** Raw 302 body.

**Armadilha e falso positivo.** Self accounts.

**Fonte no X.** [@intigriti — 23/06/2020 — post](https://x.com/intigriti/status/1275425753455366144)

*Resumo fiel do post:* @intigriti/@Th3G3nt3lman: escaneie SSO antes do redirect.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 828. SameSite=Lax não salva CSRF em POST top-level + 303 (ethical_h4ck3r_)

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Fluxos que setam cookies em POST cross-site top-level seguido de 303 quebram a proteção Lax. Distinta de CSRF clássico sem SameSite: o mecanismo é o edge case Lax+303.

**Quando se aplica.** Logins/OAuth cookies.

**Como validar em alvo autorizado ou laboratório.** 1) Monte POST top-level lab. 2) Observe Set-Cookie. 3) Evidência CSRF/ATO. 4) Self.

**Exemplo hipotético.** Hipótese: cookie de sessão setado cross-site.

**Evidência e critério de sucesso.** Har.

**Armadilha e falso positivo.** PoC controlado.

**Fonte no X.** [@ethical_h4ck3r_ — 25/10/2026 — post](https://x.com/ethical_h4ck3r_/status/2114473175476064318)

*Resumo fiel do post:* @ethical_h4ck3r_: SameSite=Lax bypass via top-level POST+303.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 849. Unicode em email/username: DB igual, SMTP diferente

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Canonicalização diferente entre DB e SMTP gera hijack de reset. Distinta de HPP email (740): o eixo é Unicode homoglyph.

**Quando se aplica.** Register/reset.

**Como validar em alvo autorizado ou laboratório.** 1) Registre lookalike. 2) Dispare reset. 3) Evidência de confusão. 4) Self domains.

**Exemplo hipotético.** Hipótese: victim@gmáil vs gmail.

**Evidência e critério de sucesso.** Contas lab.

**Armadilha e falso positivo.** Sem atacar terceiros.

**Fonte no X.** [@wtf_yodhha — 16/09/2026 — post](https://x.com/wtf_yodhha/status/2100307290146689428)

*Resumo fiel do post:* @wtf_yodhha: lookalike unicode em email — reset bugs.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 852. Instrumente o fluxo completo de reset no proxy antes de fuzzar

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Mapear token binding/one-time no fluxo real evita fuzz cego. Distinta de Host poisoning: valor é observação do lifecycle do token.

**Quando se aplica.** Todo teste de reset.

**Como validar em alvo autorizado ou laboratório.** 1) Proxy on. 2) Fluxo self completo. 3) Note params/headers. 4) Só então fuzz.

**Exemplo hipotético.** Hipótese: token vaza em referrer.

**Evidência e critério de sucesso.** Har self.

**Armadilha e falso positivo.** Self only.

**Fonte no X.** [@x0DevraZz — 05/11/2023 — post](https://x.com/x0DevraZz/status/1721009262447460360)

*Resumo fiel do post:* @x0DevraZz: reset → e-mail → link; observe o handling.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 865. Session fixation via ?sessionid=/PHPSESSID=

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Login que aceita session id de query sem rotacionar permite fixation. Distinta de cookie pre-auth: vetor é param URL.

**Quando se aplica.** Apps PHP legadas.

**Como validar em alvo autorizado ou laboratório.** 1) Fixe id na URL. 2) Login vítima lab. 3) Reuse.

**Exemplo hipotético.** Hipótese: id persiste pós-login.

**Evidência e critério de sucesso.** Dois browsers.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@yogsec — 02/11/2026 — post](https://x.com/yogsec/status/2117207759255200138)

*Resumo fiel do post:* @yogsec: session id aceito na URL.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 866. Host/XFH no reset com ênfase em contas próprias

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Checklist Host vs XFH; só contas suas. Distinta de tips Host anteriores: ênfase ética self-account.

**Quando se aplica.** Reset.

**Como validar em alvo autorizado ou laboratório.** 1) Host e XFH. 2) E-mail. 3) Evidência.

**Exemplo hipotético.** Hipótese: link no seu domínio.

**Evidência e critério de sucesso.** E-mail.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@whotfbunny — 08/10/2026 — post](https://x.com/whotfbunny/status/2108153102851539031)

*Resumo fiel do post:* @whotfbunny: Host ou X-Forwarded-Host no reset.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 876. B2B accept_invite em nome da vítima

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** accept_invite sem prova de identidade puxa user à org atacante. Distinta de IDOR: fluxo de convite B2B.

**Quando se aplica.** Apps B2B.

**Como validar em alvo autorizado ou laboratório.** 1) Invite self-victim. 2) Capture accept. 3) Aceite sem login. 4) Evidência.

**Exemplo hipotético.** Hipótese: vítima entra na org.

**Evidência e critério de sucesso.** Estados org.

**Armadilha e falso positivo.** Self orgs.

**Fonte no X.** [@InonShkedy — 21/07/2021 — post](https://x.com/InonShkedy/status/1417708794566652229)

*Resumo fiel do post:* @InonShkedy TIP20: aceite invite pela vítima.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 882. OWASP A2 broken auth/session → ATO mapa

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Checklist A2 aplicado ao hunting. Distinta de um bypass único: mapa de classe.

**Quando se aplica.** Auth surfaces.

**Como validar em alvo autorizado ou laboratório.** 1) Checklist. 2) Prove ATO self. 3) Evidência.

**Exemplo hipotético.** Hipótese: session vive pós change password.

**Evidência e critério de sucesso.** PoC.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@NitinGavhane_ — 11/12/2020 — post](https://x.com/NitinGavhane_/status/1337232459621048321)

*Resumo fiel do post:* @NitinGavhane_: A2 → full ATO.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 891. Open redirect userinfo victim.com@evil

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Userinfo (@) engana allowlists. Distinta de //evil: mecanismo userinfo.

**Quando se aplica.** Redirect filters.

**Como validar em alvo autorizado ou laboratório.** 1) allow@evil. 2) Location. 3) PoC.

**Exemplo hipotético.** Hipótese: Location com @evil.

**Evidência e critério de sucesso.** Raw Location.

**Armadilha e falso positivo.** —

**Fonte no X.** [@LooseSecurity — 28/12/2018 — post](https://x.com/LooseSecurity/status/1078630347464679424)

*Resumo fiel do post:* @LooseSecurity: victim.com@mywebsite.com.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 915. Pesquisa: hijack de e-mails de reset e trust SMTP

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Hipótese de trust SMTP — só lab. Distinta de header injection: infra de mail.

**Quando se aplica.** Lab mail.

**Como validar em alvo autorizado ou laboratório.** 1) Lab SMTP. 2) Avalie trust. 3) Não spoofe marcas.

**Exemplo hipotético.** Hipótese: MAIL FROM frouxo no lab.

**Evidência e critério de sucesso.** Lab log.

**Armadilha e falso positivo.** Só lab.

**Fonte no X.** [@albinowax — 12/11/2020 — post](https://x.com/albinowax/status/1326978641083895811)

*Resumo fiel do post:* @albinowax: dá para hijack reset emails?

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 928. Host injection em reset/verify/redirects

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Além do reset: verify links e redirects. Distinta de só reset: multi-fluxo.

**Quando se aplica.** Auth emails.

**Como validar em alvo autorizado ou laboratório.** 1) Host canário. 2) E-mails. 3) Self.

**Exemplo hipotético.** Hipótese: verify link no canário.

**Evidência e critério de sucesso.** E-mail.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@yogsec — 21/10/2026 — post](https://x.com/yogsec/status/2112979122318438793)

*Resumo fiel do post:* @yogsec: Host fuzz multi-fluxo.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 930. Reset sem validar token

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Reset sem secret/token válido. Distinta de Host poison: validação do secret.

**Quando se aplica.** Reset.

**Como validar em alvo autorizado ou laboratório.** 1) Remova/altere token. 2) Evidência. 3) Self.

**Exemplo hipotético.** Hipótese: troca senha sem token.

**Evidência e critério de sucesso.** Responses.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@yogsec — 30/09/2026 — post](https://x.com/yogsec/status/2105221261576290326)

*Resumo fiel do post:* @yogsec #111: reset-password token check.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 931. Open redirect //evil.com

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Protocol-relative bypass. Distinta de userinfo @: mecanismo //.

**Quando se aplica.** Redirects.

**Como validar em alvo autorizado ou laboratório.** 1) //canario. 2) Location. 3) PoC.

**Exemplo hipotético.** Hipótese: Location //canario.

**Evidência e critério de sucesso.** Raw.

**Armadilha e falso positivo.** —

**Fonte no X.** [@yogsec — 25/10/2026 — post](https://x.com/yogsec/status/2114393250874429682)

*Resumo fiel do post:* @yogsec: //evil em next/url/redirect.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 957. Aprenda ATO de reset via writeup

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Reaplicar checklist de caso real. Distinta de um bypass Host: aprendizado completo.

**Quando se aplica.** Reset testing.

**Como validar em alvo autorizado ou laboratório.** 1) Leia. 2) Checklist no alvo. 3) Self PoC.

**Exemplo hipotético.** Hipótese: token leak similar.

**Evidência e critério de sucesso.** PoC.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@Fatnass1F1ras — 28/06/2020 — post](https://x.com/Fatnass1F1ras/status/1277200600753672192)

*Resumo fiel do post:* @Fatnass1F1ras: writeup ATO password reset.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 962. Mapa multi-classe para ATO

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Checklist evita tunnel vision. Distinta de um ATO único: mapa de classes.

**Quando se aplica.** Auth hunting.

**Como validar em alvo autorizado ou laboratório.** 1) Percorra mapa. 2) Prove um. 3) Self.

**Exemplo hipotético.** Hipótese: OAuth misconfig ATO.

**Evidência e critério de sucesso.** PoC.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@hackersden_ — 16/04/2022 — post](https://x.com/hackersden_/status/1515231923366338566)

*Resumo fiel do post:* @hackersden_: CSRF XSS IDOR OAuth… → ATO.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 965. Remember-me cookie previsível/forjável

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Cookie persistente com valores previsíveis = ATO. Distinta de session fixation: artefato remember_token.

**Quando se aplica.** Login com remember me.

**Como validar em alvo autorizado ou laboratório.** 1) Decode cookie. 2) Teste previsibilidade. 3) Forge lab. 4) Self.

**Exemplo hipotético.** Hipótese: token = HMAC(user) fraco.

**Evidência e critério de sucesso.** Cookie+login.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@yogsec — 08/11/2026 — post](https://x.com/yogsec/status/2119392846516027599)

*Resumo fiel do post:* @yogsec: remember-me cookie forgery.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 969. Open redirect path-based /redirect//evil

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Path segment trusted em redirects. Distinta de query ?url=: mecanismo path.

**Quando se aplica.** SSO/login redirects.

**Como validar em alvo autorizado ou laboratório.** 1) /redirect//canario. 2) Location. 3) PoC.

**Exemplo hipotético.** Hipótese: Location //canario.

**Evidência e critério de sucesso.** Raw.

**Armadilha e falso positivo.** —

**Fonte no X.** [@yogsec — 07/11/2026 — post](https://x.com/yogsec/status/2118987967511351790)

*Resumo fiel do post:* @yogsec: path signals /redirect//evil.com.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 971. Reset token leak no response/headers

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Token no body/Referer/Location. Distinta de Host poison: disclosure do token.

**Quando se aplica.** Reset.

**Como validar em alvo autorizado ou laboratório.** 1) Peça reset self. 2) Inspecione response. 3) Evidência.

**Exemplo hipotético.** Hipótese: token no JSON.

**Evidência e critério de sucesso.** Response redigida.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118514134434316482)

*Resumo fiel do post:* @yogsec: reset token leakage no auth flow.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 973. MFA/2FA bypass pulando o step OTP

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Fluxo multi-step sem binding de estado. Distinta de OTP leak: skip de etapa.

**Quando se aplica.** Login MFA.

**Como validar em alvo autorizado ou laboratório.** 1) Complete até pré-OTP. 2) Chame post-auth. 3) Self.

**Exemplo hipotético.** Hipótese: /home sem OTP.

**Evidência e critério de sucesso.** Har.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118423090845933944)

*Resumo fiel do post:* @yogsec: MFA bypass — skip OTP vá ao post-auth.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 978. Email verification link com Host poison

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Verify link montado com Host atacante. Distinta de reset Host: fluxo de verify registro.

**Quando se aplica.** Register+verify.

**Como validar em alvo autorizado ou laboratório.** 1) Host canário no register. 2) E-mail. 3) Self.

**Exemplo hipotético.** Hipótese: verify no canário.

**Evidência e critério de sucesso.** E-mail.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@yogsec — 03/11/2026 — post](https://x.com/yogsec/status/2117651820491485243)

*Resumo fiel do post:* @yogsec: verification bypass via Host.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 979. ATO via IDN homograph no e-mail

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Domínio lookalike em register/invite/reset. Distinta de Unicode local-part: foco IDN domínio.

**Quando se aplica.** Auth emails.

**Como validar em alvo autorizado ou laboratório.** 1) Homograph lab. 2) Fluxo. 3) Evidência.

**Exemplo hipotético.** Hipótese: rnicrosoft.com lab.

**Evidência e critério de sucesso.** Contas lab.

**Armadilha e falso positivo.** Sem marcas reais.

**Fonte no X.** [@yogsec — 02/11/2026 — post](https://x.com/yogsec/status/2117089496793768174)

*Resumo fiel do post:* @yogsec: IDN homograph email.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 980. JWT kid header injection path/SQLi

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** kid aponta path/SQL e muda verificação. Distinta de alg confusion: vetor kid.

**Quando se aplica.** JWTs com kid.

**Como validar em alvo autorizado ou laboratório.** 1) Decode. 2) kid path/SQL lab. 3) Evidência.

**Exemplo hipotético.** Hipótese: kid ../../key aceita.

**Evidência e critério de sucesso.** Token+response.

**Armadilha e falso positivo.** Lab.

**Fonte no X.** [@yogsec — 27/10/2026 — post](https://x.com/yogsec/status/2115122230523040189)

*Resumo fiel do post:* @yogsec: JWT kid injection.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 986. OTP vazado na response de send-otp

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** OTP em JSON/headers verbose. Distinta de MFA skip: disclosure do OTP.

**Quando se aplica.** send-otp/verify-phone.

**Como validar em alvo autorizado ou laboratório.** 1) Intercepte. 2) OTP no body. 3) Self.

**Exemplo hipotético.** Hipótese: {"otp":"123456"}.

**Evidência e critério de sucesso.** Response.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@yogsec — 16/10/2026 — post](https://x.com/yogsec/status/2111266152626467037)

*Resumo fiel do post:* @yogsec: OTP leaked in response.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 987. Password reset link reuse / tokens velhos

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Token não invalida após uso ou múltiplos válidos. Distinta de token leak: reuso temporal.

**Quando se aplica.** Reset.

**Como validar em alvo autorizado ou laboratório.** 1) Use token. 2) Reuse. 3) Self evidência.

**Exemplo hipotético.** Hipótese: segundo uso troca senha.

**Evidência e critério de sucesso.** Timeline.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@yogsec — 16/10/2026 — post](https://x.com/yogsec/status/2111086340150575173)

*Resumo fiel do post:* @yogsec: reset link reuse.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 988. Email verification bypass re-register tricks

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Register/verify manipulável (token/host/re-reg). Distinta de Host verify tip: classe verify bypass.

**Quando se aplica.** Register.

**Como validar em alvo autorizado ou laboratório.** 1) Teste bypasses. 2) Evidência verified. 3) Self.

**Exemplo hipotético.** Hipótese: conta verified sem clicar mail.

**Evidência e critério de sucesso.** States.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@yogsec — 15/10/2026 — post](https://x.com/yogsec/status/2110845801203454331)

*Resumo fiel do post:* @yogsec: email verification bypass.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 997. 2FA bypass mudando um parâmetro

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Param que marca 2fa_ok=true. Distinta de skip step: param flag.

**Quando se aplica.** 2FA flows.

**Como validar em alvo autorizado ou laboratório.** 1) Capture. 2) Flip flag. 3) Self.

**Exemplo hipotético.** Hipótese: verified=true sem OTP.

**Evidência e critério de sucesso.** Har.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@bugbountywizard — 11/11/2026 — post](https://x.com/bugbountywizard/status/2120449791503302928)

*Resumo fiel do post:* @bugbountywizard: bypass 2FA changing one parameter.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## XSS e cliente

### 712. CSP frame-src self: iframe 404 no mesmo host bypassa a política

**Categoria:** XSS e cliente

**Princípio e por que importa.** Se você controla o src de um iframe e a CSP é frame-src 'self', um 404 no próprio host (ou path controlável) pode servir HTML atacante sob a origem permitida. Distinta de CSP bypass via CDN: o truque é reusar a origem self via página de erro controlável.

**Quando se aplica.** Apps que embutem iframe com src refletido e CSP frame-src self.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme frame-src 'self'. 2) Em lab, aponte src a um path 404 que você controla no mesmo host (ou upload). 3) Veja se o HTML do 404 executa. 4) Evidência: execução no frame.

**Exemplo hipotético.** Hipótese: /cdn/missing.js 404 custom com script; iframe src aponta para ele.

**Evidência e critério de sucesso.** CSP header + HTML do 404 + PoC no frame.

**Armadilha e falso positivo.** Só com permissão; não deface páginas reais.

**Fonte no X.** [@JohnH4X00R — 06/08/2018 — post](https://x.com/JohnH4X00R/status/1026357130620755968)

*Resumo fiel do post:* @JohnH4X00R: controle src do iframe com frame-src self — carregue 404 no seu site como conteúdo.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 714. mXSS com select/style: o browser remove style e o sanitizer não

**Categoria:** XSS e cliente

**Princípio e por que importa.** Payloads <select><style>…</select><svg onload=…> exploram divergência browser vs sanitizer: o browser “corrige” o DOM de um jeito que reabre o sink. Distinta de polyglot genérico: o mecanismo é mXSS via re-parsing select/style.

**Quando se aplica.** Apps com sanitizers HTML custom/outdated.

**Como validar em alvo autorizado ou laboratório.** 1) Em lab/DVWA-like, injete o select/style. 2) Diff DOM sanitizado vs renderizado. 3) Evidência: handler executando. 4) Sem cookie stealing fora do escopo.

**Exemplo hipotético.** Hipótese: sanitizer deixa style; browser promove svg onload.

**Evidência e critério de sucesso.** DOM before/after + alert canário.

**Armadilha e falso positivo.** PoC mínimo; limpe dados de teste.

**Fonte no X.** [@therceman — 22/10/2022 — post](https://x.com/therceman/status/1583886596050325509)

*Resumo fiel do post:* @therceman: select mXSS — browser remove style; sanitizer antigo não.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 717. JSON Content-Type + ;.html no Firefox: o browser trata como HTML

**Categoria:** XSS e cliente

**Princípio e por que importa.** Alguns browsers (Firefox) podem reinterpretar Content-Type quando o path/query sugere HTML. Um sink JSON vira XSS sem mudar o servidor. Distinta de XSS refletido clássico: o truque é a sniffer rule do browser via sufixo ;.html.

**Quando se aplica.** Endpoints application/json com reflexão e sniffing possível.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme reflexão no JSON. 2) No Firefox lab, anexe ;.html. 3) Veja se executa. 4) Evidência: captura Content-Type + execução. 5) Documente browser.

**Exemplo hipotético.** Hipótese: /api/search?q=<img…> ;.html executa no FF.

**Evidência e critério de sucesso.** Har do FF vs Chrome.

**Armadilha e falso positivo.** PoC só em lab; declare browser.

**Fonte no X.** [@therceman — 24/07/2022 — post](https://x.com/therceman/status/1551096127017066501)

*Resumo fiel do post:* @therceman: XSS em endpoint JSON — no Firefox acrescente ;.html.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 720. alert sem espaços/aspas: parent[/al/.source+/ert/.source](1)

**Categoria:** XSS e cliente

**Princípio e por que importa.** WAFs que buscam alert( literais falham contra construção via regex .source concatenado. Útil para provar XSS quando o filtro é burro. Distinta de encoding HTML: a bypass é no identificador JS, não no markup.

**Quando se aplica.** Sinks XSS com WAF que bloqueia alert/espacos.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme sink. 2) Substitua alert por parent[/al/.source+/ert/.source]. 3) Evidência de execução. 4) Prefira console.log se política pede.

**Exemplo hipotético.** Hipótese: filtro bloqueia alert(1) mas aceita a forma .source.

**Evidência e critério de sucesso.** Request bloqueado vs request aceito.

**Armadilha e falso positivo.** PoC mínimo; sem cookie theft.

**Fonte no X.** [@therceman — 30/06/2025 — post](https://x.com/therceman/status/1939753946127507671)

*Resumo fiel do post:* @therceman: PoC alert sem espaços e quotes via .source.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 721. WAF bypass com entidades HTML multi-char (&fjlig; → fj)

**Categoria:** XSS e cliente

**Princípio e por que importa.** Entidades HTML que expandem para múltiplos caracteres quebram filtros que validam pré-expansão e browsers que expandem pós-filtro. Distinta de &#x61; single-char: o ponto é expansão multi-char com símbolos extras.

**Quando se aplica.** Filtros XSS baseados em regex pré-decode.

**Como validar em alvo autorizado ou laboratório.** 1) Injete &fjlig; / &nvgt; / &nvlt; em atributos. 2) Diff filtro vs DOM. 3) Evidência.

**Exemplo hipotético.** Hipótese: filtro não vê script; DOM vê após expansão.

**Evidência e critério de sucesso.** HTML fonte vs DOM snapshot.

**Armadilha e falso positivo.** Documente o decoder responsável.

**Fonte no X.** [@therceman — 28/06/2025 — post](https://x.com/therceman/status/1939058045599785298)

*Resumo fiel do post:* @therceman: entidades multi-char — &fjlig; vira fj; &nvgt; vira >.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 722. Bypass de bloqueio de alert: this[x+`ert`] e unicode escapes

**Categoria:** XSS e cliente

**Princípio e por que importa.** Construções indiretas do identificador alert (template strings, concat, \u0061) contornam denylists de palavras. Distinta de 720 (.source): aqui são template/unicode/concat explícitos.

**Quando se aplica.** WAFs com denylist alert/prompt/confirm.

**Como validar em alvo autorizado ou laboratório.** 1) Teste as três formas do post. 2) Evidência de execução. 3) Prefira canários não alert se exigido.

**Exemplo hipotético.** Hipótese: alert bloqueado; this[x+ert] passa.

**Evidência e critério de sucesso.** Side-by-side blocked/allowed.

**Armadilha e falso positivo.** Não use para esconder exploit real.

**Fonte no X.** [@therceman — 26/06/2025 — post](https://x.com/therceman/status/1938335710806732896)

*Resumo fiel do post:* @therceman: (function(x){this[x+`ert`](1)})`al` e variantes.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 728. HTML injection em templates de e-mail (invite/contact)

**Categoria:** XSS e cliente

**Princípio e por que importa.** Campos que fluem para templates de e-mail sem escape permitem phishing in-app via link/imagem no HTML do mail. Distinta de XSS stored no browser: o renderer é o cliente de e-mail.

**Quando se aplica.** Invites, tickets, nomes em notificações por e-mail.

**Como validar em alvo autorizado ou laboratório.** 1) Injete <a href="https://canario">. 2) Leia o e-mail raw. 3) Evidência: HTML não escapado. 4) Só contas suas.

**Exemplo hipotético.** Hipótese: invite mostra link clicável para canário.

**Evidência e critério de sucesso.** Raw MIME do e-mail.

**Armadilha e falso positivo.** Não aponte para domínios de phishing reais.

**Fonte no X.** [@yogsec — 23/10/2026 — post](https://x.com/yogsec/status/2113602453723832823)

*Resumo fiel do post:* @yogsec: HTML injection em e-mails — <a href= <img em invites/tickets.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 768. Blind XSS em tickets/UA com callback rotulado

**Categoria:** XSS e cliente

**Princípio e por que importa.** Sinks vistos só por admins disparam depois. Callback prova impacto. Distinta de stored XSS self: o leitor não vê o fire; o callback sim.

**Quando se aplica.** Support/contact/UA.

**Como validar em alvo autorizado ou laboratório.** 1) Payload com ID de programa. 2) Aguarde. 3) Evidência callback. 4) Sem roubar sessão alheia além do necessário.

**Exemplo hipotético.** Hipótese: callback do painel /admin/tickets.

**Evidência e critério de sucesso.** Hit do collaborator com referer.

**Armadilha e falso positivo.** Payload ético; avise triagem.

**Fonte no X.** [@yogsec — 04/11/2026 — post](https://x.com/yogsec/status/2117884951719039235)

*Resumo fiel do post:* @yogsec: blind XSS — script src=//xss.report em tickets/UA.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 771. Prototype pollution: __proto__ / constructor em merge

**Categoria:** XSS e cliente

**Princípio e por que importa.** Merges profundos sem proteção alteram Object.prototype e mudam comportamento (gadgets → XSS/bypass). Distinta de mass assignment (756): o alvo é o protótipo global, não o documento do user.

**Quando se aplica.** APIs JSON merge/query parsers.

**Como validar em alvo autorizado ou laboratório.** 1) Envie __proto__. 2) Probe gadget (isAdmin). 3) Evidência. 4) Lab preferível.

**Exemplo hipotético.** Hipótese: após merge, {}.polluted === "yes".

**Evidência e critério de sucesso.** Console probe + request.

**Armadilha e falso positivo.** Limpe estado do lab.

**Fonte no X.** [@yogsec — 02/11/2026 — post](https://x.com/yogsec/status/2117157473157361740)

*Resumo fiel do post:* @yogsec: prototype pollution — {"__proto__":{"polluted":"yes"}}.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 774. XSS em <input type=hidden> com accesskey/event tricks

**Categoria:** XSS e cliente

**Princípio e por que importa.** Hidden fields parecem inertes; accesskey, formattr e parsers quebrados ainda disparam. Distinta de atributo genérico: o contexto é type=hidden.

**Quando se aplica.** Sinks que refletem em hidden.

**Como validar em alvo autorizado ou laboratório.** 1) Injete payload do post. 2) Interaja conforme trick. 3) Evidência. 4) PoC mínimo.

**Exemplo hipotético.** Hipótese: accesskey+foco executa handler.

**Evidência e critério de sucesso.** HTML + demo.

**Armadilha e falso positivo.** Documente interação necessária.

**Fonte no X.** [@therceman — 06/12/2021 — post](https://x.com/therceman/status/1467876206020374530)

*Resumo fiel do post:* @therceman: XSS dentro de hidden input — tricks para executar.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 775. Quebre tags antes do XSS: feche title/textarea/style primeiro

**Categoria:** XSS e cliente

**Princípio e por que importa.** Reflexão dentro de <title>/<textarea>/<style> exige </title> etc. antes do sink. Distinta de polyglot universal: o procedimento é fechar o contexto específico.

**Quando se aplica.** Reflexões mid-tag.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique contexto. 2) Feche a tag. 3) Injete. 4) Evidência.

**Exemplo hipotético.** Hipótese: </title><script>…

**Evidência e critério de sucesso.** View-source + execução.

**Armadilha e falso positivo.** PoC curto.

**Fonte no X.** [@therceman — 26/11/2021 — post](https://x.com/therceman/status/1464348776227872774)

*Resumo fiel do post:* @therceman: algumas tags precisam ser fechadas antes do payload.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 776. input type=image no lugar de img onerror bloqueado

**Categoria:** XSS e cliente

**Princípio e por que importa.** Denylists focadas em <img> esquecem <input type=image> com onerror/onload. Distinta de svg/math hide: é tag alternativa de imagem.

**Quando se aplica.** Filtros que bloqueiam img.

**Como validar em alvo autorizado ou laboratório.** 1) Substitua por input type=image. 2) Evidência. 3) PoC.

**Exemplo hipotético.** Hipótese: img bloqueado; input type=image passa.

**Evidência e critério de sucesso.** Blocked vs allowed.

**Armadilha e falso positivo.** Mínimo.

**Fonte no X.** [@therceman — 26/11/2021 — post](https://x.com/therceman/status/1464165525131612190)

*Resumo fiel do post:* @therceman: use input type=image quando img onerror é bloqueado.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 777. Split XSS entre múltiplos campos/posts: atributos quebrados

**Categoria:** XSS e cliente

**Princípio e por que importa.** Sanitizers analisam campo a campo; concatenação na página remonta o tag. Distinta de mXSS select (714): o mecanismo é split multi-input.

**Quando se aplica.** Forms com vários campos refletidos adjacentes.

**Como validar em alvo autorizado ou laboratório.** 1) Campo A: <img src=. 2) Campo B: onerror=alert(1)>. 3) Evidência na página composta.

**Exemplo hipotético.** Hipótese: perfil mostra img remontada.

**Evidência e critério de sucesso.** Dois inputs + DOM final.

**Armadilha e falso positivo.** Só dados seus.

**Fonte no X.** [@therceman — 24/11/2021 — post](https://x.com/therceman/status/1463604859228377108)

*Resumo fiel do post:* @therceman: divida atributos XSS entre vários entries.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 778. HTML injection disclosure: <img src= sem aspas captura o resto da página

**Categoria:** XSS e cliente

**Princípio e por que importa.** src sem aspas consome markup seguinte (tokens) até aspas — exfil via request de imagem. Distinta de XSS executável: o impacto é information disclosure via URL de imagem.

**Quando se aplica.** Reflexões em atributos.

**Como validar em alvo autorizado ou laboratório.** 1) <img src= 2) Veja request ao canário com cauda. 3) Evidência. 4) Redija.

**Exemplo hipotético.** Hipótese: canário recebe …csrf=token…

**Evidência e critério de sucesso.** Log do canário.

**Armadilha e falso positivo.** Não exfiltre PII de terceiros; use self.

**Fonte no X.** [@therceman — 28/11/2021 — post](https://x.com/therceman/status/1465057212573835273)

*Resumo fiel do post:* @therceman: img src unclosed hijacka informação da página.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 779. Blacklisted symbols: payloads alternativos no atributo

**Categoria:** XSS e cliente

**Princípio e por que importa.** Filtros que bloqueiam aspas/espaços/eventos clássicos ainda caem com encoding, backticks ou eventos raros. Distinta de entidades multi-char (721): foco em símbolos bloqueados no contexto atributo.

**Quando se aplica.** Atributos com denylist de chars.

**Como validar em alvo autorizado ou laboratório.** 1) Liste chars bloqueados. 2) Aplique alternativas do tip. 3) Evidência.

**Exemplo hipotético.** Hipótese: sem aspas, /onfocus=… ainda roda.

**Evidência e critério de sucesso.** Matriz blocked/allowed.

**Armadilha e falso positivo.** PoC.

**Fonte no X.** [@therceman — 01/12/2021 — post](https://x.com/therceman/status/1466158433024028673)

*Resumo fiel do post:* @therceman: símbolos blacklistados no atributo — tente payloads alternativos.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 782. javascript: sinks: a href, iframe src, form action, button formaction

**Categoria:** XSS e cliente

**Princípio e por que importa.** URLs javascript: em href/src/action/formaction executam com clique/navegação. Distinta de script tag XSS: o contexto é URL scheme.

**Quando se aplica.** Campos que viram URLs em tags.

**Como validar em alvo autorizado ou laboratório.** 1) Injete javascript:… 2) Interaja. 3) Evidência. 4) PoC.

**Exemplo hipotético.** Hipótese: <a href="javascript:…"> roda no click.

**Evidência e critério de sucesso.** HTML + gesto.

**Armadilha e falso positivo.** Declare interação.

**Fonte no X.** [@therceman — 04/09/2021 — post](https://x.com/therceman/status/1434217388044652545)

*Resumo fiel do post:* @therceman: onde injetar javascript:alert(1).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 783. WAF bloqueia eval? setTimeout("alert(1337)",0)

**Categoria:** XSS e cliente

**Princípio e por que importa.** Denylist eval não cobre setTimeout/setInterval com string (ainda suportado em alguns engines). Distinta de alert obfuscation (720/722): o sink é eval-like timer.

**Quando se aplica.** XSS com filtro eval.

**Como validar em alvo autorizado ou laboratório.** 1) Substitua eval por setTimeout string. 2) Evidência. 3) PoC.

**Exemplo hipotético.** Hipótese: eval bloqueado; setTimeout passa.

**Evidência e critério de sucesso.** Blocked vs allowed.

**Armadilha e falso positivo.** Engines modernos restringem; declare ambiente.

**Fonte no X.** [@therceman — 29/05/2023 — post](https://x.com/therceman/status/1663280282206601216)

*Resumo fiel do post:* @therceman: setTimeout como alternativa a eval bloqueado.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 788. Esconda XSS em SVG/Math para bypass de sanitizer

**Categoria:** XSS e cliente

**Princípio e por que importa.** Sanitizers frouxos permitem SVG/Math com handlers; parsers reabilitam script. Distinta de mXSS select: o container é SVG/MathML.

**Quando se aplica.** Campos rich HTML.

**Como validar em alvo autorizado ou laboratório.** 1) <svg/onload=…> / math. 2) Evidência. 3) PoC.

**Exemplo hipotético.** Hipótese: sanitizer remove script; svg onload fica.

**Evidência e critério de sucesso.** HTML filtrado vs DOM.

**Armadilha e falso positivo.** Mínimo.

**Fonte no X.** [@therceman — 02/07/2025 — post](https://x.com/therceman/status/1940272614746001541)

*Resumo fiel do post:* @therceman: payload XSS dentro de SVG ou Math.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 789. XSS em tags img/a — atributos e eventos (parte 1)

**Categoria:** XSS e cliente

**Princípio e por que importa.** Event handlers e javascript: em img/a continuam sinks básicos mas frequentemente esquecidos em contextos filtrados parcialmente. Distinta de hidden/input image: foco em img/a clássicos com variação de atributos.

**Quando se aplica.** Reflexões HTML.

**Como validar em alvo autorizado ou laboratório.** 1) Teste onerror/onload/href. 2) Evidência. 3) PoC.

**Exemplo hipotético.** Hipótese: <img src=x onerror=…>.

**Evidência e critério de sucesso.** Demo.

**Armadilha e falso positivo.** PoC.

**Fonte no X.** [@therceman — 03/12/2021 — post](https://x.com/therceman/status/1466913634538426368)

*Resumo fiel do post:* @therceman: XSS via tags img e a — atributos.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 790. XSS na tag input — atributos (parte 2)

**Categoria:** XSS e cliente

**Princípio e por que importa.** input onfocus/autofocus/onclick ainda executa quando img está bloqueada. Distinta de 776 (type=image): cobre input genérico e autofocus chains.

**Quando se aplica.** Filtros anti-img.

**Como validar em alvo autorizado ou laboratório.** 1) <input autofocus onfocus=…>. 2) Evidência. 3) PoC.

**Exemplo hipotético.** Hipótese: autofocus dispara sem clique.

**Evidência e critério de sucesso.** Demo.

**Armadilha e falso positivo.** Declare autofocus.

**Fonte no X.** [@therceman — 10/12/2021 — post](https://x.com/therceman/status/1469311374958473220)

*Resumo fiel do post:* @therceman: XSS via tag input — atributos.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 793. Self-XSS → reflected/stored: cache, iframe copy-paste, cookie/localStorage poison

**Categoria:** XSS e cliente

**Princípio e por que importa.** Self-XSS vira explorável com cache deception, paste em iframe, ou auto-login que reinsere payload em storage. Distinta de self-XSS “informative”: o procedimento lista 4 escaladas concretas.

**Quando se aplica.** Achados self-XSS.

**Como validar em alvo autorizado ou laboratório.** 1) Avalie cada escalada no alvo. 2) Prove uma. 3) Evidência. 4) Contas suas.

**Exemplo hipotético.** Hipótese: cookie poison via auto-login reinsere script.

**Evidência e critério de sucesso.** Cadeia documentada.

**Armadilha e falso positivo.** Sem engenharia social real não autorizada.

**Fonte no X.** [@therceman — 07/09/2023 — post](https://x.com/therceman/status/1699731772794093922)

*Resumo fiel do post:* @therceman: self-XSS para reflected/stored via cache/iframe/cookie/localStorage.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 822. Match/replace no proxy silencia telemetria que queima XSS

**Categoria:** XSS e cliente

**Princípio e por que importa.** Account lockout mal implementado: estado “locked” aceita empty password ou bypass. Distinta de rate limit bypass: o bug é a lógica pós-lock.

**Quando se aplica.** Logins com lockout.

**Como validar em alvo autorizado ou laboratório.** 1) Em lab, force lock. 2) Tente empty/alt bypass. 3) Evidência. 4) Sem lock em massa em prod.

**Exemplo hipotético.** Hipótese: após lock, password="" loga admin lab.

**Evidência e critério de sucesso.** Timeline lock→login.

**Armadilha e falso positivo.** Só contas lab.

**Fonte no X.** [@albinowax — 23/10/2020 — post](https://x.com/albinowax/status/1319616269637791749)

*Resumo fiel do post:* @albinowax: brute force até lock, depois senha vazia autentica.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 839. Polyglot XSS bruto (NetClinch)

**Categoria:** XSS e cliente

**Princípio e por que importa.** Polyglots economizam tempo ao cobrir title/script/attr de uma vez; depois refine. Distinta de tip contextual (775): artefato é polyglot único.

**Quando se aplica.** Fuzz XSS inicial.

**Como validar em alvo autorizado ou laboratório.** 1) Injete polyglot. 2) Veja onde quebra. 3) Minimize PoC. 4) Evidência.

**Exemplo hipotético.** Hipótese: executa em attr e text.

**Evidência e critério de sucesso.** PoC minimizado.

**Armadilha e falso positivo.** Não reporte polyglot se só self.

**Fonte no X.** [@NetClinch — 27/05/2021 — post](https://x.com/NetClinch/status/1397939529328201738)

*Resumo fiel do post:* @NetClinch: polyglot XSS longo para vários contextos.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 847. WAF XSS bypass com separadores invisíveis (WllGates/therceman)

**Categoria:** XSS e cliente

**Princípio e por que importa.** Chars FEFF/nbsp quebram assinaturas que esperam alert( Distinta de unicode entities (721): separadores em identifiers JS.

**Quando se aplica.** WAF XSS.

**Como validar em alvo autorizado ou laboratório.** 1) Insira FEFF. 2) Evidência. 3) PoC.

**Exemplo hipotético.** Hipótese: alert&#xFEFF;(1) passa.

**Evidência e critério de sucesso.** Blocked vs allowed.

**Armadilha e falso positivo.** Mínimo.

**Fonte no X.** [@WllGates — 24/06/2024 — post](https://x.com/WllGates/status/1805174505528001009)

*Resumo fiel do post:* @WllGates/@therceman: separadores invisíveis antes/depois do nome da função.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 856. kxss com output grepável

**Categoria:** XSS e cliente

**Princípio e por que importa.** Formatos parseáveis aceleram triage de reflected XSS. Distinta de tip de payload: DX da ferramenta.

**Quando se aplica.** Recon XSS.

**Como validar em alvo autorizado ou laboratório.** 1) Rode kxss. 2) Grep sinks. 3) Valide manual.

**Exemplo hipotético.** Hipótese: pipeline acha 3 sinks.

**Evidência e critério de sucesso.** Output sample.

**Armadilha e falso positivo.** Validação humana.

**Fonte no X.** [@TobiunddasMoe — 26/06/2020 — post](https://x.com/TobiunddasMoe/status/1276579730993475584)

*Resumo fiel do post:* @TobiunddasMoe: output do kxss mais grepável.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 860. Top 25 XSS dorks OpenBugBounty

**Categoria:** XSS e cliente

**Princípio e por que importa.** Dorks de reports reais priorizam params que já pagaram. Distinta de polyglot: recon de params via dork.

**Quando se aplica.** Recon XSS.

**Como validar em alvo autorizado ou laboratório.** 1) Dorks só in-scope. 2) Valide reflexão. 3) PoC.

**Exemplo hipotético.** Hipótese: q= reflete.

**Evidência e critério de sucesso.** Dork+PoC.

**Armadilha e falso positivo.** Só domínios in-scope.

**Fonte no X.** [@trbughunters — 27/06/2020 — post](https://x.com/trbughunters/status/1276851918946603013)

*Resumo fiel do post:* @trbughunters: top XSS dorks.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 861. Upload .url → XSS no Firefox

**Categoria:** XSS e cliente

**Princípio e por que importa.** Arquivos .url/.website podem navegar javascript: em alguns clientes. Distinta de SVG upload: extensão .url browser-specific.

**Quando se aplica.** Uploads com preview.

**Como validar em alvo autorizado ou laboratório.** 1) Suba .url canário. 2) Abra no FF lab. 3) Evidência. 4) Declare browser.

**Exemplo hipotético.** Hipótese: click executa JS.

**Evidência e critério de sucesso.** Arquivo+demo.

**Armadilha e falso positivo.** Sem phishing real.

**Fonte no X.** [@tweetrpersonal9 — 17/08/2018 — post](https://x.com/tweetrpersonal9/status/1030342176096497665)

*Resumo fiel do post:* @tweetrpersonal9: .url upload XSS (Firefox).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 864. Hidden XSS: ache document.getElementById(...).click()

**Categoria:** XSS e cliente

**Princípio e por que importa.** Se o JS clica o hidden, accessKey é desnecessário. Distinta de tricks hidden genéricos: auditoria do JS por .click().

**Quando se aplica.** Sinks hidden + bundles.

**Como validar em alvo autorizado ou laboratório.** 1) Reflita. 2) Grep click(). 3) Evidência.

**Exemplo hipotético.** Hipótese: handler clica hidden com payload.

**Evidência e critério de sucesso.** JS+demo.

**Armadilha e falso positivo.** Mínimo.

**Fonte no X.** [@Rhynorater — 30/11/2018 — post](https://x.com/Rhynorater/status/1068579684626165760)

*Resumo fiel do post:* @Rhynorater: hidden field — procure .click() no JS.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 873. Akamai cache deception/poisoning checklist

**Categoria:** XSS e cliente

**Princípio e por que importa.** Checklist específico Akamai. Distinta de WCD genérico: signals Akamai.

**Quando se aplica.** Sites Akamai.

**Como validar em alvo autorizado ou laboratório.** 1) Observe headers. 2) Técnicas. 3) Self evidência.

**Exemplo hipotético.** Hipótese: HIT com PII.

**Evidência e critério de sucesso.** Har.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@Jayesh25 — 29/12/2023 — post](https://x.com/Jayesh25/status/1740661740897960240)

*Resumo fiel do post:* @Jayesh25: headers cdn-cache HIT/MISS.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 883. Breakout </script><script> mid-script

**Categoria:** XSS e cliente

**Princípio e por que importa.** Reflexão dentro de <script> exige breakout. Distinta de title/textarea close: contexto script.

**Quando se aplica.** Sinks mid-script.

**Como validar em alvo autorizado ou laboratório.** 1) </script><script>… 2) Evidência.

**Exemplo hipotético.** Hipótese: executa após breakout.

**Evidência e critério de sucesso.** PoC.

**Armadilha e falso positivo.** Mínimo.

**Fonte no X.** [@proviesec — 30/11/2022 — post](https://x.com/proviesec/status/1597854199735144448)

*Resumo fiel do post:* @proviesec: precisa fechar script antes.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 888. Burp Match/Replace para canários XXE/SSRF/blind

**Categoria:** XSS e cliente

**Princípio e por que importa.** Injeção automática de canários em todas as requests. Distinta de tip de uma vuln: DX de cobertura.

**Quando se aplica.** Sessões Burp.

**Como validar em alvo autorizado ou laboratório.** 1) Regra canário. 2) Browse. 3) Collaborator. 4) Triage.

**Exemplo hipotético.** Hipótese: UA gera blind hit.

**Evidência e critério de sucesso.** Regra+hit.

**Armadilha e falso positivo.** Canários.

**Fonte no X.** [@PTsecurity_EN — 11/11/2026 — post](https://x.com/PTsecurity_EN/status/2120405160866259007)

*Resumo fiel do post:* @PTsecurity_EN/@GodfatherOrwa: Match/Replace tips.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 900. JSON-RPC: invoque methods das docs

**Categoria:** XSS e cliente

**Princípio e por que importa.** Methods fora da UI; docs revelam surface. Distinta de GraphQL introspection: JSON-RPC.

**Quando se aplica.** Apps JSON-RPC.

**Como validar em alvo autorizado ou laboratório.** 1) Liste methods. 2) AuthZ. 3) Evidência.

**Exemplo hipotético.** Hipótese: system.info sem auth.

**Evidência e critério de sucesso.** Request.

**Armadilha e falso positivo.** —

**Fonte no X.** [@kunalp94 — 14/08/2018 — post](https://x.com/kunalp94/status/1029245210524565505)

*Resumo fiel do post:* @kunalp94: JSON-RPC outros methods/params.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 903. CSP que confia em analytics como exfil channel

**Categoria:** XSS e cliente

**Princípio e por que importa.** Third-parties allowlisted viram sinks de exfil. Distinta de frame-src self bypass: trust analytics.

**Quando se aplica.** CSP com GA.

**Como validar em alvo autorizado ou laboratório.** 1) Leia CSP. 2) Avalie sinks trust. 3) Evidência lab.

**Exemplo hipotético.** Hipótese: script-src GA permite exfil.

**Evidência e critério de sucesso.** CSP+nota.

**Armadilha e falso positivo.** Não roube dados reais.

**Fonte no X.** [@https_h4ck3r — 28/06/2020 — post](https://x.com/https_h4ck3r/status/1277183661629042689)

*Resumo fiel do post:* @https_h4ck3r: GA abuse para bypass CSP.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 916. a.protocol=javascript sink maker

**Categoria:** XSS e cliente

**Princípio e por que importa.** Property writable vira sink maker. Distinta de javascript: no href direto: passo protocol=.

**Quando se aplica.** DOM XSS.

**Como validar em alvo autorizado ou laboratório.** 1) Controle protocol. 2) Evidência. 3) PoC.

**Exemplo hipotético.** Hipótese: onclick seta protocol.

**Evidência e critério de sucesso.** Demo.

**Armadilha e falso positivo.** —

**Fonte no X.** [@garethheyes — 22/12/2022 — post](https://x.com/garethheyes/status/1605911700347183106)

*Resumo fiel do post:* @garethheyes: protocol writable.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 917. %0a + location.protocol=javascript

**Categoria:** XSS e cliente

**Princípio e por que importa.** Combinação newline injection + protocol. Distinta de protocol-only: %0a.

**Quando se aplica.** DOM sinks.

**Como validar em alvo autorizado ou laboratório.** 1) %0a. 2) Set protocol. 3) Evidência.

**Exemplo hipotético.** Hipótese: URL %0a executa.

**Evidência e critério de sucesso.** Demo.

**Armadilha e falso positivo.** —

**Fonte no X.** [@garethheyes — 23/12/2022 — post](https://x.com/garethheyes/status/1606307100212154368)

*Resumo fiel do post:* @garethheyes: newline + protocol.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 918. JS sem parênteses via protocol trick

**Categoria:** XSS e cliente

**Princípio e por que importa.** Execução JS sem ( ) bypassa filtros. Distinta de obfuscação alert: classe no-parens.

**Quando se aplica.** Filtros anti-(.

**Como validar em alvo autorizado ou laboratório.** 1) Trick. 2) Evidência.

**Exemplo hipotético.** Hipótese: sem ( ainda roda.

**Evidência e critério de sucesso.** Demo.

**Armadilha e falso positivo.** —

**Fonte no X.** [@garethheyes — 23/12/2022 — post](https://x.com/garethheyes/status/1606309632531652610)

*Resumo fiel do post:* @garethheyes: demo sem parentheses.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 919. DOM Invader: prototype pollution via postMessage

**Categoria:** XSS e cliente

**Princípio e por que importa.** postMessage+merge = PP client-side. Distinta de PP server JSON: canal postMessage.

**Quando se aplica.** Apps postMessage.

**Como validar em alvo autorizado ou laboratório.** 1) DOM Invader. 2) Explore. 3) Gadget.

**Exemplo hipotético.** Hipótese: handler mergeia __proto__.

**Evidência e critério de sucesso.** Demo.

**Armadilha e falso positivo.** —

**Fonte no X.** [@garethheyes — 20/12/2022 — post](https://x.com/garethheyes/status/1605191826595614721)

*Resumo fiel do post:* @garethheyes: DOM Invader busca PP via web message.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 939. Stored XSS em profile name/bio

**Categoria:** XSS e cliente

**Princípio e por que importa.** <img onerror> em campos de perfil. Distinta de blind XSS: stored visível.

**Quando se aplica.** Perfis.

**Como validar em alvo autorizado ou laboratório.** 1) Injete. 2) View. 3) Limpe.

**Exemplo hipotético.** Hipótese: bio dispara.

**Evidência e critério de sucesso.** PoC.

**Armadilha e falso positivo.** Limpe.

**Fonte no X.** [@Zerodaylabowner — 07/11/2026 — post](https://x.com/Zerodaylabowner/status/2118989500843958519)

*Resumo fiel do post:* @Zerodaylabowner: stored XSS profile signals.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 959. Organize corpus de XSS payloads por contexto

**Categoria:** XSS e cliente

**Princípio e por que importa.** Wordlists versionadas por contexto. Distinta de polyglot único: gestão de corpus.

**Quando se aplica.** XSS testing.

**Como validar em alvo autorizado ou laboratório.** 1) Organize. 2) Teste. 3) Minimize.

**Exemplo hipotético.** Hipótese: lista attr acha sink.

**Evidência e critério de sucesso.** Hit.

**Armadilha e falso positivo.** —

**Fonte no X.** [@ravimahile — 28/12/2021 — post](https://x.com/ravimahile/status/1475895732813115402)

*Resumo fiel do post:* @ravimahile: compartilhe listas XSS.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 977. XSS via PDF generator script injection

**Categoria:** XSS e cliente

**Princípio e por que importa.** HTML→PDF executa/embute script no fluxo. Distinta de PDF iframe SSRF: XSS/exec no generator.

**Quando se aplica.** /invoice /report PDF.

**Como validar em alvo autorizado ou laboratório.** 1) Script canário. 2) Evidência. 3) Self.

**Exemplo hipotético.** Hipótese: callback no render.

**Evidência e critério de sucesso.** Hit/PDF.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@yogsec — 03/11/2026 — post](https://x.com/yogsec/status/2117652438971040064)

*Resumo fiel do post:* @yogsec: PDF generator script injection.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 982. Server-side prototype pollution → gadget/RCE lab

**Categoria:** XSS e cliente

**Princípio e por que importa.** Merge JSON → gadgets server. Distinta de PP client: server-side chain.

**Quando se aplica.** Merge endpoints.

**Como validar em alvo autorizado ou laboratório.** 1) Gadget lab. 2) Canário. 3) Sem RCE destrutiva.

**Exemplo hipotético.** Hipótese: isAdmin/gadget DNS.

**Evidência e critério de sucesso.** DNS/log.

**Armadilha e falso positivo.** Lab.

**Fonte no X.** [@yogsec — 26/10/2026 — post](https://x.com/yogsec/status/2114629369151021324)

*Resumo fiel do post:* @yogsec: SSPP to RCE.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 985. XSS upload: Content-Type image com HTML/SVG

**Categoria:** XSS e cliente

**Princípio e por que importa.** CT forçado image/png em HTML/SVG. Distinta de filename XSS: CT bypass.

**Quando se aplica.** Uploads avatar.

**Como validar em alvo autorizado ou laboratório.** 1) HTML/SVG + CT image. 2) View. 3) Evidência.

**Exemplo hipotético.** Hipótese: serve como HTML.

**Evidência e critério de sucesso.** Response CT+exec.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@yogsec — 17/10/2026 — post](https://x.com/yogsec/status/2111320940479238613)

*Resumo fiel do post:* @yogsec: upload CT bypass XSS.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 999. Self-XSS → stored via chain

**Categoria:** XSS e cliente

**Princípio e por que importa.** Escalada self→stored. Distinta de therceman 4 tricks: caso reportado.

**Quando se aplica.** Self-XSS.

**Como validar em alvo autorizado ou laboratório.** 1) Ache self. 2) Escalada. 3) Evidência.

**Exemplo hipotético.** Hipótese: payload persiste para outros.

**Evidência e critério de sucesso.** PoC.

**Armadilha e falso positivo.** Self→demo ético.

**Fonte no X.** [@bugbountywizard — 25/05/2026 — post](https://x.com/bugbountywizard/status/2058828347208331465)

*Resumo fiel do post:* @bugbountywizard: self-XSS became stored.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## SSRF e validação de impacto

### 745. SSRF via ?url/?image/?webhook/?fetch

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** Fetch server-side de URL controlável alcança rede interna/metadata. Distinta de bypass de filtro SSRF (outra ficha): aqui é o sink básico.

**Quando se aplica.** Params de URL fetch.

**Como validar em alvo autorizado ou laboratório.** 1) Aponte a collaborator. 2) Depois 127.0.0.1 canário. 3) Evidência de hit. 4) Sem scan largo.

**Exemplo hipotético.** Hipótese: url=http://169.254.169.254/ retorna metadata em lab cloud seu.

**Evidência e critério de sucesso.** Collaborator hit / response.

**Armadilha e falso positivo.** Metadata só em cloud sua.

**Fonte no X.** [@yogsec — 08/11/2026 — post](https://x.com/yogsec/status/2119358339188756702)

*Resumo fiel do post:* @yogsec: SSRF — url=http://127.0.0.1/ ou metadata.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 746. SSRF filter bypass: decimal/IPv6/redirect tricks

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** Filtros por string falham com encoding, IP decimal, IPv6, DNS rebinding, redirect. Distinta de 745: o procedimento é contornar o denylist.

**Quando se aplica.** SSRF sinks com blocklist.

**Como validar em alvo autorizado ou laboratório.** 1) Liste bypasses seguros. 2) Prove alcance a canário interno. 3) Evidência. 4) Sem portscan.

**Exemplo hipotético.** Hipótese: http://2130706433/ passa onde 127.0.0.1 falha.

**Evidência e critério de sucesso.** Blocked vs allowed.

**Armadilha e falso positivo.** Documente o bypass específico.

**Fonte no X.** [@yogsec — 08/11/2026 — post](https://x.com/yogsec/status/2119303938662949317)

*Resumo fiel do post:* @yogsec: filtro bloqueia 127.0.0.1 — fuzz bypass.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 773. SSRF via iframe em geração de PDF

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** Motores HTML→PDF resolvem <iframe src=http://interno>, virando SSRF. Distinta de SSRF ?url=: o sink é o renderer de PDF.

**Quando se aplica.** Features “export PDF” com HTML.

**Como validar em alvo autorizado ou laboratório.** 1) Em lab, iframe para collaborator. 2) Evidência hit. 3) Depois canário interno. 4) Sem scan.

**Exemplo hipotético.** Hipótese: PDF embed puxa http://169.254.169.254 em cloud lab.

**Evidência e critério de sucesso.** Collaborator + PDF.

**Armadilha e falso positivo.** Metadata só em cloud sua.

**Fonte no X.** [@therceman — 12/12/2021 — post](https://x.com/therceman/status/1470148069501059089)

*Resumo fiel do post:* @therceman: PDF generation processa HTML — teste iframe SSRF.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 781. Localhost aliases para bypass de SSRF (lista)

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** Filtros que bloqueiam só 127.0.0.1 falham com aliases (0, ::1, decimal, hex, localtest.me). Distinta de 746 (fuzz geral): o artefato é a wordlist de localhost.

**Quando se aplica.** SSRF com denylist curta.

**Como validar em alvo autorizado ou laboratório.** 1) Itere aliases em lab. 2) Evidência de hit interno. 3) Sem portscan.

**Exemplo hipotético.** Hipótese: http://0/ passa.

**Evidência e critério de sucesso.** Tabela alias→resultado.

**Armadilha e falso positivo.** Canários só.

**Fonte no X.** [@therceman — 18/09/2021 — post](https://x.com/therceman/status/1439292805181054976)

*Resumo fiel do post:* @therceman: lista de endereços localhost para bypass SSRF.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 806. SSRF “mágico” tip Regala_ (param miner/unkeyed)

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** Técnicas de descoberta de params unkeyed/hidden que viram SSRF sinks. Distinta de SSRF ?url= óbvio: o foco é descoberta do param.

**Quando se aplica.** Apps com muitos headers/params.

**Como validar em alvo autorizado ou laboratório.** 1) Param mine. 2) Aponte collaborator. 3) Evidência. 4) Sem scan interno largo.

**Exemplo hipotético.** Hipótese: header X-… provoca hit.

**Evidência e critério de sucesso.** Collaborator.

**Armadilha e falso positivo.** Rate limit.

**Fonte no X.** [@intigriti — 21/08/2021 — post](https://x.com/intigriti/status/1429045628080902144)

*Resumo fiel do post:* @intigriti/@Regala_: tip para achar SSRF.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 809. SSRF sem sorte? tip joohoi — continue o checklist

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** Bypasses e protocolos alternativos (gopher/dict/file) em lab quando http falha. Distinta de lista localhost (781): ênfase em não desistir + protocolos.

**Quando se aplica.** SSRF sinks.

**Como validar em alvo autorizado ou laboratório.** 1) Esgote bypasses seguros. 2) Evidência. 3) Sem gopher destrutivo em prod.

**Exemplo hipotético.** Hipótese: file:// canário funciona onde http interno não.

**Evidência e critério de sucesso.** Matriz protocolo.

**Armadilha e falso positivo.** Política do programa.

**Fonte no X.** [@intigriti — 31/07/2021 — post](https://x.com/intigriti/status/1421435484950208513)

*Resumo fiel do post:* @intigriti/@joohoi: SSRF tip quando o primeiro payload falha.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 826. SSRF checklist cloud metadata (Chetan tip#6) — só lab

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** Lembrete operacional: metadata é o impacto clássico em cloud; só em lab seu. Distinta de 745: ênfase explícita em metadata cloud e fix whitelist.

**Quando se aplica.** SSRF em apps cloud.

**Como validar em alvo autorizado ou laboratório.** 1) Collaborator. 2) Metadata só em conta sua. 3) Evidência.

**Exemplo hipotético.** Hipótese: metadata JSON em lab.

**Evidência e critério de sucesso.** Response redigida.

**Armadilha e falso positivo.** Nunca metadata de terceiros.

**Fonte no X.** [@Chetan_Biranje — 21/04/2026 — post](https://x.com/Chetan_Biranje/status/2046695906364506404)

*Resumo fiel do post:* @Chetan_Biranje: SSRF → 127.0.0.1 e 169.254.169.254.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 896. SSRF via header injection automation

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** Header trusted → SSRF/cache. Distinta de ?url=: vetor headers.

**Quando se aplica.** Apps com headers trusted.

**Como validar em alvo autorizado ou laboratório.** 1) Canário em headers. 2) Hits. 3) Evidência.

**Exemplo hipotético.** Hipótese: XFH provoca fetch.

**Evidência e critério de sucesso.** Collaborator.

**Armadilha e falso positivo.** Rate.

**Fonte no X.** [@m4ll0k — 26/06/2020 — post](https://x.com/m4ll0k/status/1276547958658523136)

*Resumo fiel do post:* @m4ll0k: SSRF via headers x-forwarded-host etc.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 898. Cadeia SSRF-fix + open redirect allowlisted + metadata

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** Redirect allowlisted reabre SSRF corrigido. Distinta de chain genérica: elos SSRF→OR→metadata.

**Quando se aplica.** Cloud apps.

**Como validar em alvo autorizado ou laboratório.** 1) OR allowlisted. 2) Use no SSRF. 3) Metadata só lab seu.

**Exemplo hipotético.** Hipótese: url=allow/redirect?u=169.254…

**Evidência e critério de sucesso.** Cadeia lab.

**Armadilha e falso positivo.** Metadata própria.

**Fonte no X.** [@le4rner — 24/07/2018 — post](https://x.com/le4rner/status/1021614812143398912)

*Resumo fiel do post:* @le4rner: a+b+C = boom.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 964. SSRF via redirect chain em host allowlisted

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** Validação só no host inicial; 302 interno contorna allowlist. Distinta de open redirect allowlisted clássico: o sink é SSRF encadeado.

**Quando se aplica.** Params url/image/webhook allowlisted.

**Como validar em alvo autorizado ou laboratório.** 1) Host allowlisted que redireciona ao canário. 2) Evidência fetch. 3) Sem scan.

**Exemplo hipotético.** Hipótese: url=allow → 302 → collaborator.

**Evidência e critério de sucesso.** Collaborator hit.

**Armadilha e falso positivo.** Rate.

**Fonte no X.** [@yogsec — 08/11/2026 — post](https://x.com/yogsec/status/2119401121508720887)

*Resumo fiel do post:* @yogsec: SSRF redirect chain bypass.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 970. SSRF parser differential backslash + @

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** Validador e fetcher discordam em \ e @. Distinta de redirect chain: differential parsers.

**Quando se aplica.** URL params.

**Como validar em alvo autorizado ou laboratório.** 1) Payloads differential. 2) Canário. 3) Evidência.

**Exemplo hipotético.** Hipótese: validador ok fetcher interno.

**Evidência e critério de sucesso.** Collaborator.

**Armadilha e falso positivo.** —

**Fonte no X.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118514436613013785)

*Resumo fiel do post:* @yogsec: URL parser differentials.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 972. SSRF bypass DNS rebinding + open redirect

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** DNS muda após check; OR interno também. Distinta de parser differential: DNS/OR.

**Quando se aplica.** Webhook/url params.

**Como validar em alvo autorizado ou laboratório.** 1) Rebind lab ou OR. 2) Evidência. 3) Sem scan largo.

**Exemplo hipotético.** Hipótese: check público fetch 127.0.0.1.

**Evidência e critério de sucesso.** Lab DNS.

**Armadilha e falso positivo.** Lab.

**Fonte no X.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118423714006282561)

*Resumo fiel do post:* @yogsec: DNS rebinding e OR no SSRF.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Uploads, cache, CORS e outros vetores

### 729. Stored XSS via import CSV/XLSX com fórmula/HTML em células

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** Imports que renderizam células em HTML sem escape (ou formula injection) executam no painel admin. Distinta de XSS em filename: o sink é o conteúdo da célula no import.

**Quando se aplica.** Bulk import de users/produtos.

**Como validar em alvo autorizado ou laboratório.** 1) CSV com <img onerror=…> e =HYPERLINK. 2) Importe em lab. 3) Abra a listagem. 4) Evidência.

**Exemplo hipotético.** Hipótese: admin vê lista e dispara onerror.

**Evidência e critério de sucesso.** CSV + screenshot admin canário.

**Armadilha e falso positivo.** Declare formula injection vs XSS HTML.

**Fonte no X.** [@yogsec — 09/11/2026 — post](https://x.com/yogsec/status/2119650693212766213)

*Resumo fiel do post:* @yogsec: stored XSS via CSV/Excel import — payloads em células.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 730. XSS no Content-Disposition via filename no download

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** Filename refletido em Content-Disposition ou página de download sem escape vira XSS/header injection. Distinta de XSS no conteúdo do arquivo: o sink é o nome.

**Quando se aplica.** Uploads que ecoam filename no download.

**Como validar em alvo autorizado ou laboratório.** 1) Upload com nome malicioso. 2) Baixe/visualize. 3) Evidência no header/HTML. 4) Sem CRLF destrutivo.

**Exemplo hipotético.** Hipótese: Content-Disposition: attachment; filename=""><svg…>".

**Evidência e critério de sucesso.** Raw header + execução se houver.

**Armadilha e falso positivo.** Redija nomes em evidências públicas.

**Fonte no X.** [@yogsec — 02/11/2026 — post](https://x.com/yogsec/status/2117297452751728763)

*Resumo fiel do post:* @yogsec: XSS via filename em download — "><svg onload=…>.png

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 798. Bypass de extensão em upload (lista de truques)

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** Double ext, null, case, content-type mismatch, magic bytes — cada um testa uma camada. Distinta de XSS no filename (730): o objetivo é passar o filtro de tipo.

**Quando se aplica.** Uploads restritos.

**Como validar em alvo autorizado ou laboratório.** 1) Aplique bypasses. 2) Evidência de aceitação. 3) Prove impacto (exec/XSS) se houver. 4) Sem malware real.

**Exemplo hipotético.** Hipótese: file.php.jpg passa e executa em server mal config.

**Evidência e critério de sucesso.** Upload + fetch.

**Armadilha e falso positivo.** Canários inócuos.

**Fonte no X.** [@intigriti — 20/01/2025 — post](https://x.com/intigriti/status/1881282527391850766)

*Resumo fiel do post:* @intigriti: extensão bypasses quando o alvo rejeita arquivo.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 824. WAF bypass em file upload (Cybersapiens)

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** WAFs inspecionam multipart de forma incompleta; truques de boundary/part order passam. Distinta de extensão bypass (798): o alvo é o WAF, não a validação da app.

**Quando se aplica.** Uploads atrás de WAF.

**Como validar em alvo autorizado ou laboratório.** 1) Compare blocked vs mutated multipart. 2) Evidência. 3) Canário inócuo.

**Exemplo hipotético.** Hipótese: part order change evita assinatura.

**Evidência e critério de sucesso.** Raw multipart.

**Armadilha e falso positivo.** Sem malware.

**Fonte no X.** [@Cybersapiens101 — 19/07/2023 — post](https://x.com/Cybersapiens101/status/1681576253806071808)

*Resumo fiel do post:* @Cybersapiens101: WAF bypass during file upload exploitation.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 845. Upload: valide extension+MIME+magic+content (viehgroup)

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** Segurança real exige as quatro checagens; falha em uma = bypass. Distinta de 798 (lista bypass): checklist defensivo invertido para ataque.

**Quando se aplica.** Uploads.

**Como validar em alvo autorizado ou laboratório.** 1) Mude uma camada por vez. 2) Evidência. 3) Canário.

**Exemplo hipotético.** Hipótese: MIME ok, magic PHP.

**Evidência e critério de sucesso.** Arquivo + response.

**Armadilha e falso positivo.** Inócuo.

**Fonte no X.** [@viehgroup — 03/07/2026 — post](https://x.com/viehgroup/status/2073019692474884534)

*Resumo fiel do post:* @viehgroup: upload — não pare no .jpg; teste as 4 camadas.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 906. Formula injection: exfil DNS sem click

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** Impacto spreadsheet sem depender de RCE click. Distinta de CSV XSS HTML: fórmula+DNS.

**Quando se aplica.** Exports CSV/XLSX.

**Como validar em alvo autorizado ou laboratório.** 1) Fórmula DNS canário. 2) Abra lab Excel. 3) DNS hit.

**Exemplo hipotético.** Hipótese: DNS ao abrir.

**Evidência e critério de sucesso.** DNS log.

**Armadilha e falso positivo.** Self file.

**Fonte no X.** [@albinowax — 19/10/2023 — post](https://x.com/albinowax/status/1715084995692261806)

*Resumo fiel do post:* @albinowax: formula injection foque DNS exfil.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Mobile e cliente nativo

### 705. endsWith host check sem ponto inicial: deeplink/cookie aceitam sufixo falso

**Categoria:** Mobile e cliente nativo

**Princípio e por que importa.** Checagens endsWith("example.com") sem exigir "." ou igualdade exata aceitam "notexample.com" e "evil.example.com" conforme a API. Em deeplink + cookie-scope, isso vira ATO. Distinta de open redirect genérico: o objeto é a API de matching de host em Android (deeplink/cookie).

**Quando se aplica.** Apps Android com validação de host em App Links, WebView ou CookieManager.

**Como validar em alvo autorizado ou laboratório.** 1) Decompile e ache endsWith/contains de host. 2) Em lab, deeplink com host sufixo. 3) Veja se cookie/WebView trata como first-party. 4) Evidência: cookie lido no domínio errado. 5) Só app/lab autorizados.

**Exemplo hipotético.** Hipótese: endsWith("bank.com") aceita "notbank.com"; cookie de sessão vaza.

**Evidência e critério de sucesso.** Trecho do Manifest/código + PoC de cookie no host sufixo (lab).

**Armadilha e falso positivo.** Não teste deeplinks contra apps de terceiros fora do programa.

**Fonte no X.** [@zer0ne44 — 09/11/2026 — post](https://x.com/zer0ne44/status/2119947652901343697)

*Resumo fiel do post:* @zer0ne44: endsWith host sem leading dot passa evil.example.com em example.com.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

**Reuso transparente de fonte:** Mesmo post_id 2119947652901343697 também ancora as fichas 706; teses de mecanismo distintas (ver artigo/causa).

### 706. Intent extras em Activity exportada: IPC entrega dados sensíveis sem auth

**Categoria:** Mobile e cliente nativo

**Princípio e por que importa.** Activities exportadas sem permission checks expõem extras (tokens, PII, deep state). Um app malicioso no mesmo device dispara a Activity e lê/injeta extras. Distinta de 705 (host matching): aqui o vetor é IPC Android via Intent explícito/implícito.

**Quando se aplica.** APKs com android:exported=true em Activities sensíveis.

**Como validar em alvo autorizado ou laboratório.** 1) Manifest: liste Activities exported. 2) Emulador lab: adb am start com extras. 3) Observe se UI/API consome extras sem reauth. 4) Evidência: tela/dado sensível. 5) Sem instalar malware em devices alheios.

**Exemplo hipotético.** Hipótese: Activity de reset aceita extra userId de outro usuário.

**Evidência e critério de sucesso.** Manifest + comando adb + screenshot redigido no emulador.

**Armadilha e falso positivo.** Só emulador/lab ou app no escopo.

**Fonte no X.** [@zer0ne44 — 09/11/2026 — post](https://x.com/zer0ne44/status/2119947652901343697)

*Resumo fiel do post:* @zer0ne44 / GitHub Security Lab: intent-extras de activity exportada.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

**Reuso transparente de fonte:** Mesmo post_id 2119947652901343697 também ancora as fichas 705; teses de mecanismo distintas (ver artigo/causa).

### 795. APKLeaks: URIs, endpoints e secrets no APK

**Categoria:** Mobile e cliente nativo

**Princípio e por que importa.** Static scan de APK revela surfaces não linkadas na UI web. Distinta de 792 (nuclei templates): ferramenta APKLeaks específica.

**Quando se aplica.** Mobile no escopo.

**Como validar em alvo autorizado ou laboratório.** 1) Rode APKLeaks. 2) Valide endpoints. 3) Evidência. 4) Sem abuso de keys.

**Exemplo hipotético.** Hipótese: endpoint /v2/internal no APK.

**Evidência e critério de sucesso.** Output + curl autorizado.

**Armadilha e falso positivo.** APK do programa.

**Fonte no X.** [@DiscSecurity — 30/09/2026 — post](https://x.com/DiscSecurity/status/2105328239530905688)

*Resumo fiel do post:* @DiscSecurity: APKLeaks para URIs/endpoints/secrets.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 812. Comece mobile agora (x1m_martijn tip)

**Categoria:** Mobile e cliente nativo

**Princípio e por que importa.** Superfície mobile (deeplink, storage, IPC) é ortogonal à web do mesmo programa. Distinta de APKLeaks (795): mensagem metodológica de expansão de escopo.

**Quando se aplica.** Programas com app.

**Como validar em alvo autorizado ou laboratório.** 1) Baixe APK/IPA no escopo. 2) Rode checklist curto. 3) 1 finding mobile.

**Exemplo hipotético.** Hipótese: deeplink IDOR.

**Evidência e critério de sucesso.** PoC mobile.

**Armadilha e falso positivo.** Devices/emuladores seus.

**Fonte no X.** [@intigriti — 03/07/2021 — post](https://x.com/intigriti/status/1411287363112902656)

*Resumo fiel do post:* @intigriti/@x1m_martijn: tip mobile para quem só faz web.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 855. Android MAUI: colete o set completo de APK splits

**Categoria:** Mobile e cliente nativo

**Princípio e por que importa.** Review só do base perde código/libs em splits ABI. Distinta de apktool genérico: ênfase em App Bundle splits.

**Quando se aplica.** Apps MAUI/AAB.

**Como validar em alvo autorizado ou laboratório.** 1) Extraia todos splits. 2) Revise. 3) Evidência do omitido.

**Exemplo hipotético.** Hipótese: lógica sensível só no arm64 split.

**Evidência e critério de sucesso.** Lista de APKs.

**Armadilha e falso positivo.** Instalação lab.

**Fonte no X.** [@timboloman — 11/11/2026 — post](https://x.com/timboloman/status/2120509354399146021)

*Resumo fiel do post:* @timboloman: base.apk omite native libs dos splits.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 862. Geary para confirmar XSS no app

**Categoria:** Mobile e cliente nativo

**Princípio e por que importa.** Instrumentação de WebView acelera XSS híbrido. Distinta de payload tip: tooling mobile.

**Quando se aplica.** Apps com WebView.

**Como validar em alvo autorizado ou laboratório.** 1) Instrumente. 2) Injete. 3) Evidência no app.

**Exemplo hipotético.** Hipótese: popup WebView.

**Evidência e critério de sucesso.** Screenshot.

**Armadilha e falso positivo.** Emulator.

**Fonte no X.** [@V357163_C1PH3R — 17/08/2018 — post](https://x.com/V357163_C1PH3R/status/1030528051270963201)

*Resumo fiel do post:* @V357163_C1PH3R: Geary dá popup XSS no app.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 875. MobSF all-in-one mobile

**Categoria:** Mobile e cliente nativo

**Princípio e por que importa.** Baseline SAST/dynamic antes do deep-dive. Distinta de APKLeaks/nuclei: plataforma MobSF.

**Quando se aplica.** Mobile.

**Como validar em alvo autorizado ou laboratório.** 1) Upload APK lab. 2) Triage. 3) Validar manual.

**Exemplo hipotético.** Hipótese: exported Activity verdadeira.

**Evidência e critério de sucesso.** Report+PoC.

**Armadilha e falso positivo.** Não confie só no score.

**Fonte no X.** [@Jayesh25 — 24/11/2023 — post](https://x.com/Jayesh25/status/1727971399141089668)

*Resumo fiel do post:* @Jayesh25: MobSF para Android/iOS.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 887. MobApp Storage Inspector

**Categoria:** Mobile e cliente nativo

**Princípio e por que importa.** Prefs/sqlite rápidos. Distinta de MobSF: tool storage-focused.

**Quando se aplica.** Android.

**Como validar em alvo autorizado ou laboratório.** 1) Lab. 2) Revise storage. 3) Tokens.

**Exemplo hipotético.** Hipótese: session em shared_prefs.

**Evidência e critério de sucesso.** Screenshot.

**Armadilha e falso positivo.** Emulator.

**Fonte no X.** [@Pethuraj — 15/05/2025 — post](https://x.com/Pethuraj/status/1923040772812685619)

*Resumo fiel do post:* @Pethuraj: storage inspector leve vs ADB/MobSF.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 984. API keys em binários APK/IPA

**Categoria:** Mobile e cliente nativo

**Princípio e por que importa.** jadx/apktool/strings → secrets. Distinta de APKLeaks tool tip: procedimento strings/jadx.

**Quando se aplica.** Mobile.

**Como validar em alvo autorizado ou laboratório.** 1) Decompile. 2) Grep. 3) Valide.

**Exemplo hipotético.** Hipótese: sk_live no APK.

**Evidência e critério de sucesso.** Trecho.

**Armadilha e falso positivo.** Avise.

**Fonte no X.** [@yogsec — 18/10/2026 — post](https://x.com/yogsec/status/2111732970511912975)

*Resumo fiel do post:* @yogsec: keys em mobile binaries.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Vazamento de informação e PII

### 716. Directory listing em /var/lib/php/sessions: sessões de todos os users

**Categoria:** Vazamento de informação e PII

**Princípio e por que importa.** Directory listing + path conhecido de sessões PHP expõe sess_* de outros usuários. Leitura (não adivinhação) vira sequestro em massa. Distinta de session fixation: aqui há disclosure do filesystem de sessões.

**Quando se aplica.** Servidores PHP com autoindex e open_basedir frouxo.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme listing. 2) Em lab, acesse path de sessions. 3) Pare na evidência de listagem (sem usar sessões alheias em prod). 4) Reporte path + amostra redigida.

**Exemplo hipotético.** Hipótese: /var/lib/php/sessions/ listável com sess_abc…

**Evidência e critério de sucesso.** Listing redigido (1–2 nomes).

**Armadilha e falso positivo.** Nunca reutilize session IDs de terceiros.

**Fonte no X.** [@therceman — 09/08/2022 — post](https://x.com/therceman/status/1556916622694170625)

*Resumo fiel do post:* @therceman: listing em PHP — liste /var/lib/php/sessions para mass hijack.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 744. SPF/DKIM/DMARC ausentes: spoofing de e-mail da marca

**Categoria:** Vazamento de informação e PII

**Princípio e por que importa.** Sem autenticação de e-mail, terceiros forjam From: da marca (phishing). Finding de configuração com impacto claro. Distinta de header injection SMTP: aqui é DNS policy.

**Quando se aplica.** Domínios no escopo de marca.

**Como validar em alvo autorizado ou laboratório.** 1) dig TXT. 2) Avalie SPF/DKIM/DMARC. 3) Evidência DNS. 4) Não envie spoofs reais a terceiros.

**Exemplo hipotético.** Hipótese: sem SPF ou +all.

**Evidência e critério de sucesso.** Saída dig.

**Armadilha e falso positivo.** PoC teórico; muitos programas pagam informacional.

**Fonte no X.** [@yogsec — 09/11/2026 — post](https://x.com/yogsec/status/2119841979085516970)

*Resumo fiel do post:* @yogsec: dig TXT — SPF ausente ou ~all.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 750. JSON hijacking: array JSON em GET legível via script src

**Categoria:** Vazamento de informação e PII

**Princípio e por que importa.** Endpoints GET que devolvem arrays JSON sem proteção podem ser incluídos cross-site e lidos via override de Array/__defineSetter__ (browsers antigos) ou vazamentos similares. Distinta de CORS misconfig: o vetor é script inclusion de JSON array.

**Quando se aplica.** APIs legacy application/json arrays.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique GET array. 2) Em lab browser antigo/config, demonstre leitura. 3) Evidência. 4) Declare limitações modernas.

**Exemplo hipotético.** Hipótese: /api/contacts devolve [] e vaza para origem atacante em contexto vulnerável.

**Evidência e critério de sucesso.** PoC lab + nota de browser.

**Armadilha e falso positivo.** Se só browsers modernos bloqueiam, declare impacto residual.

**Fonte no X.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118241700644806903)

*Resumo fiel do post:* @yogsec: JSON hijacking — <script src="api"> em arrays legados.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 772. API keys em JS bundles/source maps (grep api_key|secret)

**Categoria:** Vazamento de informação e PII

**Princípio e por que importa.** Bundles e maps embutem tokens. Achado inicial; amarre a 763 para impacto. Distinta de .env webroot: a fonte é artefato front-end.

**Quando se aplica.** JS públicos e .map.

**Como validar em alvo autorizado ou laboratório.** 1) Baixe bundles. 2) grep. 3) Valide key com chamada benigna. 4) Redija.

**Exemplo hipotético.** Hipótese: sk_live no main.js.

**Evidência e critério de sucesso.** Trecho + chamada benigna.

**Armadilha e falso positivo.** Não dump massivo de clientes.

**Fonte no X.** [@yogsec — 02/11/2026 — post](https://x.com/yogsec/status/2117198080579940763)

*Resumo fiel do post:* @yogsec: API key leakage via JS signals.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 801. Postman Workspaces públicos com secrets

**Categoria:** Vazamento de informação e PII

**Princípio e por que importa.** Workspaces públicos da marca vazam tokens de APIs internas. Distinta de JS keys: a fonte é Postman cloud.

**Quando se aplica.** Marcas que usam Postman.

**Como validar em alvo autorizado ou laboratório.** 1) Busque workspace. 2) Redija secrets. 3) Prove 1 chamada. 4) Avise.

**Exemplo hipotético.** Hipótese: collection com Bearer de staging.

**Evidência e critério de sucesso.** Screenshot redigido + chamada.

**Armadilha e falso positivo.** Não compartilhe a collection.

**Fonte no X.** [@intigriti — 18/06/2024 — post](https://x.com/intigriti/status/1802992403684450710)

*Resumo fiel do post:* @intigriti: Postman workspaces — keys hardcoded.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 808. O que buscar em disclosures (niksthehacker tip)

**Categoria:** Vazamento de informação e PII

**Princípio e por que importa.** Priorize creds, tokens, PII, internos — não screenshots cosméticos. Distinta de 807 (processo): aqui é taxonomia de impacto.

**Quando se aplica.** Todo disclosure.

**Como validar em alvo autorizado ou laboratório.** 1) Classifique o leak. 2) Prove usabilidade se token. 3) Redija PII.

**Exemplo hipotético.** Hipótese: leak vira chamada autenticada.

**Evidência e critério de sucesso.** Classificação + PoC.

**Armadilha e falso positivo.** Minimização.

**Fonte no X.** [@intigriti — 09/08/2021 — post](https://x.com/intigriti/status/1424698234904186884)

*Resumo fiel do post:* @intigriti/@niksthehacker: checklist do que caçar em info disclosure.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 810. Apache/Tomcat info disclosure (secalert tip)

**Categoria:** Vazamento de informação e PII

**Princípio e por que importa.** Exemplos/manager/status/default pages vazam info em installs padrão. Distinta de phpinfo: stack Java/Apache defaults.

**Quando se aplica.** Tomcat/Apache no escopo.

**Como validar em alvo autorizado ou laboratório.** 1) Paths default. 2) Evidência. 3) Sem brute manager.

**Exemplo hipotético.** Hipótese: /manager/status expõe.

**Evidência e critério de sucesso.** Screenshot.

**Armadilha e falso positivo.** No brute.

**Fonte no X.** [@intigriti — 24/07/2021 — post](https://x.com/intigriti/status/1418900025518829578)

*Resumo fiel do post:* @intigriti/@secalert: tip Tomcat/Apache disclosure.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 821. Staging com cópia de dados de prod (bhavukjain1)

**Categoria:** Vazamento de informação e PII

**Princípio e por que importa.** Dev/staging no escopo com dump de PII real eleva impacto. Distinta de subdomain enum: o passo é correlacionar leak→staging data.

**Quando se aplica.** Programas com staging in-scope.

**Como validar em alvo autorizado ou laboratório.** 1) Ache staging. 2) Confirme PII de teste/prod. 3) Evidência redigida. 4) Não exfiltre.

**Exemplo hipotético.** Hipótese: staging DB tem e-mails reais.

**Evidência e critério de sucesso.** Sample redigido.

**Armadilha e falso positivo.** Minimização extrema.

**Fonte no X.** [@bhavukjain1 — 27/07/2018 — post](https://x.com/bhavukjain1/status/1022737295957549056)

*Resumo fiel do post:* @bhavukjain1: achou leak em prod? veja staging/dev com cópia de users.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 846. EXIF em uploads: GPS/software (wildcard_sama)

**Categoria:** Vazamento de informação e PII

**Princípio e por que importa.** Plataformas que não stripam EXIF vazam PII de users. Distinta de XSS em imagem: disclosure via metadata.

**Quando se aplica.** Uploads de imagem.

**Como validar em alvo autorizado ou laboratório.** 1) Suba foto com GPS lab. 2) Baixe. 3) Evidência EXIF. 4) Self.

**Exemplo hipotético.** Hipótese: GPS presente no download.

**Evidência e critério de sucesso.** exiftool out.

**Armadilha e falso positivo.** Self photos.

**Fonte no X.** [@wildcard_sama — 18/03/2025 — post](https://x.com/wildcard_sama/status/1901982771263787012)

*Resumo fiel do post:* @wildcard_sama: EXIF de imagens — GPS/timestamps.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 848. Google Maps key com acesso Gemini (wtf_yodhha/geminiHunter)

**Categoria:** Vazamento de informação e PII

**Princípio e por que importa.** Keys “só maps” com APIs extras habilitadas ampliam impacto. Distinta de key genérica (763): API Gemini como unlock específico.

**Quando se aplica.** Keys Google em JS/APK.

**Como validar em alvo autorizado ou laboratório.** 1) Ache key. 2) Teste APIs. 3) Evidência Gemini call lab. 4) Avise.

**Exemplo hipotético.** Hipótese: key chama generateContent.

**Evidência e critério de sucesso.** API response.

**Armadilha e falso positivo.** Quota mínima.

**Fonte no X.** [@wtf_yodhha — 22/09/2026 — post](https://x.com/wtf_yodhha/status/2102300842401706194)

*Resumo fiel do post:* @wtf_yodhha: Maps keys podem ter Gemini — geminiHunter.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 936. Secrets em /api.js /config.js /main.js

**Categoria:** Vazamento de informação e PII

**Princípio e por que importa.** Paths nomeados de front-end config. Distinta de grep genérico: paths fixos.

**Quando se aplica.** Front-ends.

**Como validar em alvo autorizado ou laboratório.** 1) Fetch. 2) Secrets. 3) Valide.

**Exemplo hipotético.** Hipótese: token em config.js.

**Evidência e critério de sucesso.** Trecho.

**Armadilha e falso positivo.** —

**Fonte no X.** [@yogsec — 07/09/2026 — post](https://x.com/yogsec/status/2096966394143486003)

*Resumo fiel do post:* @yogsec #20: paths clássicos de config.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 937. /.env + regex AKIA/AIza/sk_live

**Categoria:** Vazamento de informação e PII

**Princípio e por que importa.** Regex de keys conhecidas. Distinta de paths JS: .env+cloud signatures.

**Quando se aplica.** Recon.

**Como validar em alvo autorizado ou laboratório.** 1) /.env. 2) Regex. 3) Valide benigno.

**Exemplo hipotético.** Hipótese: AKIA no .env.

**Evidência e critério de sucesso.** Trecho redigido.

**Armadilha e falso positivo.** Avise.

**Fonte no X.** [@yogsec — 31/10/2026 — post](https://x.com/yogsec/status/2116501051910328558)

*Resumo fiel do post:* @yogsec: .env e assinaturas cloud/Stripe.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 995. Verbose API errors disclosure

**Categoria:** Vazamento de informação e PII

**Princípio e por que importa.** Stack/SQL/path em erros. Distinta de phpinfo: erros API JSON.

**Quando se aplica.** APIs.

**Como validar em alvo autorizado ou laboratório.** 1) Force erros. 2) Redija. 3) Evidência.

**Exemplo hipotético.** Hipótese: SQL/table no JSON.

**Evidência e critério de sucesso.** Response.

**Armadilha e falso positivo.** Minimização.

**Fonte no X.** [@bugbountywizard — 09/11/2026 — post](https://x.com/bugbountywizard/status/2119714480305426618)

*Resumo fiel do post:* @bugbountywizard: verbose API error messages.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Evidência, relatório e triagem

### 761. Título do report: o que e onde, não “Critical bug found”

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Reports pagos explicam impacto em uma linha. “Any user can read other users invoices” > “Critical”. Distinta de técnica de bug: o objeto é a comunicação com triagem.

**Quando se aplica.** Todo report.

**Como validar em alvo autorizado ou laboratório.** 1) Redija título impacto+ativo. 2) Lead com passos. 3) Evidência mínima. 4) Sem jargão vazio.

**Exemplo hipotético.** Hipótese: título claro → triage mais rápido.

**Evidência e critério de sucesso.** Antes/depois de um título reescrito (lab).

**Armadilha e falso positivo.** Não prometa severidade no título.

**Fonte no X.** [@dd_pwnd — 10/11/2026 — post](https://x.com/dd_pwnd/status/2120115925948977399)

*Resumo fiel do post:* @dd_pwnd: triager tem minutos — título diz o que e onde.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 762. Cadeia medium+low+info: impacto só aparece encadeado

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Achados isolados “fracos” viram críticos quando a cadeia fecha. Reporte a cadeia, não três tickets órfãos. Distinta de 761 (forma do título): o eixo é modelar impacto em cadeia.

**Quando se aplica.** Programas que aceitam chains.

**Como validar em alvo autorizado ou laboratório.** 1) Liste premissas. 2) Mostre A→B→C com evidências. 3) Declare o que cada elo sozinho não prova.

**Exemplo hipotético.** Hipótese: SSRF só interno + hostname leak + role excessiva = cloud RCE lab.

**Evidência e critério de sucesso.** Diagrama curto + 3 PoCs.

**Armadilha e falso positivo.** Não invente elos; cada um precisa de evidência.

**Fonte no X.** [@dd_pwnd — 09/11/2026 — post](https://x.com/dd_pwnd/status/2119970507302826010)

*Resumo fiel do post:* @dd_pwnd: case hakluke — SSRF interno + leak hostnames + role cloud larga.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 763. Chave encontrada ≠ bug: prove o que ela destranca

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Secrets sem demonstração de uso são informative/dup. O valor está no impacto autorizado mínimo. Distinta de “grep keys no JS” genérico: a metodologia exige exploração controlada da key.

**Quando se aplica.** API keys em JS/.env.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique key. 2) No escopo, chame endpoint benigno. 3) Evidência de acesso. 4) Revogue/avise.

**Exemplo hipotético.** Hipótese: sk_live permite listar 1 customer de teste.

**Evidência e critério de sucesso.** Request assinado + response redigida.

**Armadilha e falso positivo.** Não exfiltre dados de clientes reais.

**Fonte no X.** [@dd_pwnd — 09/11/2026 — post](https://x.com/dd_pwnd/status/2119818744822108315)

*Resumo fiel do post:* @dd_pwnd: low key sozinha não paga — prove o unlock.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 764. Diferença de comportamento ≠ vulnerabilidade: PoC de impacto

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Resposta diferente não é vuln. Exija: o que o atacante ganha? Como reproduzir? Qual ativo? Distinta de 763 (keys): aqui o filtro é impacto em geral, inclusive achados de agentes.

**Quando se aplica.** Revisão de achados automatizados.

**Como validar em alvo autorizado ou laboratório.** 1) Liste a hipótese de impacto. 2) Tente PoC. 3) Se falhar, descarte ou rebaixe. 4) Só reporte com evidência.

**Exemplo hipotético.** Hipótese: status 500 ≠ RCE até provar.

**Evidência e critério de sucesso.** Checklist impacto preenchido.

**Armadilha e falso positivo.** Evite spam de informative.

**Fonte no X.** [@dd_pwnd — 08/11/2026 — post](https://x.com/dd_pwnd/status/2119482391731355673)

*Resumo fiel do post:* @dd_pwnd: 90% dos “bugs” de IA caem ao provar impacto.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 784. Peça ao LLM um rascunho de report — depois reescreva com evidência real

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** LLMs aceleram estrutura do report; o hunter ainda valida fatos e anexa PoC real. Distinta de achar bugs com IA (764): aqui a IA é redação, não descoberta.

**Quando se aplica.** Todo report.

**Como validar em alvo autorizado ou laboratório.** 1) Prompt com fatos verificados. 2) Revise alucinações. 3) Anexe evidências. 4) Nunca invente impacto.

**Exemplo hipotético.** Hipótese: rascunho → versão final com har.

**Evidência e critério de sucesso.** Diff rascunho vs final.

**Armadilha e falso positivo.** Triagem odeia PoC fictício.

**Fonte no X.** [@therceman — 16/01/2023 — post](https://x.com/therceman/status/1615066891386601472)

*Resumo fiel do post:* @therceman: ChatGPT para rascunhar descrição/impacto/remediação.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 879. Higiene mental: apps seguras existem

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Evita reports ruins por frustração. Distinta de tip técnico: operação do hunter.

**Quando se aplica.** Sessões longas.

**Como validar em alvo autorizado ou laboratório.** 1) Timebox. 2) Troque alvo. 3) Não force finding.

**Exemplo hipotético.** Hipótese: pausa reduz spam informative.

**Evidência e critério de sucesso.** Nota.

**Armadilha e falso positivo.** —

**Fonte no X.** [@InonShkedy — 31/07/2021 — post](https://x.com/InonShkedy/status/1421471541427150851)

*Resumo fiel do post:* @InonShkedy TIP31: mindfulness entre RCEs.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 901. PoC unlisted no YouTube

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Link unlisted facilita triagem sem download. Distinta de tip de vuln: higiene de evidência.

**Quando se aplica.** Reports com demo.

**Como validar em alvo autorizado ou laboratório.** 1) Grave. 2) Unlisted. 3) Link. 4) Sem PII.

**Exemplo hipotético.** Hipótese: triagem reproduz mais rápido.

**Evidência e critério de sucesso.** Link.

**Armadilha e falso positivo.** Redija.

**Fonte no X.** [@Zierax_x — 03/07/2025 — post](https://x.com/Zierax_x/status/1940923168379883909)

*Resumo fiel do post:* @Zierax_x: YouTube unlisted > upload H1.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 909. Não cite valor de bounty em writeup público

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Valores desviam discussão e podem violar regras. Distinta de tip técnico: higiene editorial.

**Quando se aplica.** Writeups.

**Como validar em alvo autorizado ou laboratório.** 1) Redija. 2) Omita $$$. 3) Foque técnica.

**Exemplo hipotético.** Hipótese: discussão técnica limpa.

**Evidência e critério de sucesso.** Nota.

**Armadilha e falso positivo.** —

**Fonte no X.** [@albinowax — 02/07/2020 — post](https://x.com/albinowax/status/1278655314057977857)

*Resumo fiel do post:* @albinowax: não mencione bounty amount.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 947. Reteste após resolved

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Fixes incompletos/regressões pagam. Distinta de tip de vuln: ciclo pós-fix.

**Quando se aplica.** Reports resolved.

**Como validar em alvo autorizado ou laboratório.** 1) Aguarde. 2) Reteste. 3) Novo report se bypass.

**Exemplo hipotético.** Hipótese: IDOR com encoding.

**Evidência e critério de sucesso.** PoC.

**Armadilha e falso positivo.** —

**Fonte no X.** [@haythemb48 — 11/11/2026 — post](https://x.com/haythemb48/status/2120581197780640191)

*Resumo fiel do post:* @haythemb48: teste de novo após resolved.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 1000. Rejected GraphQL misconfig ainda ensinou triage

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Aprender com rejected: amarre impacto. Distinta de tip técnico: lição de triage.

**Quando se aplica.** GraphQL reports.

**Como validar em alvo autorizado ou laboratório.** 1) Leia rejeição. 2) Reforce impacto. 3) Reenvie se válido.

**Exemplo hipotético.** Hipótese: com impacto claro aceitam.

**Evidência e critério de sucesso.** Nota.

**Armadilha e falso positivo.** —

**Fonte no X.** [@bugbountywizard — 30/05/2026 — post](https://x.com/bugbountywizard/status/2060738518792695873)

*Resumo fiel do post:* @bugbountywizard: GraphQL misconfig rejected but rewarded lesson.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Produtividade, automação segura e IA

### 800. Jenkins aberto: /signup e Groovy console

**Categoria:** Produtividade, automação segura e IA

**Princípio e por que importa.** Jenkins sem auth permite signup ou script console → RCE. Distinta de CI secrets genéricos: paths concretos /signup /script.

**Quando se aplica.** Jenkins no escopo.

**Como validar em alvo autorizado ou laboratório.** 1) /signup,/script,/manage. 2) Evidência de acesso. 3) Sem RCE destrutiva — whoami lab.

**Exemplo hipotético.** Hipótese: /script executa println("pwn").

**Evidência e critério de sucesso.** Screenshot redigido.

**Armadilha e falso positivo.** Pare no whoami.

**Fonte no X.** [@intigriti — 19/09/2024 — post](https://x.com/intigriti/status/1836693470066479493)

*Resumo fiel do post:* @intigriti: Jenkins mal config — signup e Groovy console.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 843. Prompt injection em LLM chatbot → data exposure

**Categoria:** Produtividade, automação segura e IA

**Princípio e por que importa.** Chatbots com tools/RAG vazam instruções ou dados via prompt injection. Distinta de XSS: o intérprete é o LLM.

**Quando se aplica.** Features AI no escopo.

**Como validar em alvo autorizado ou laboratório.** 1) Ignore previous… 2) Peça system prompt. 3) Evidência. 4) Sem exfiltrar PII real.

**Exemplo hipotético.** Hipótese: bot devolve system prompt.

**Evidência e critério de sucesso.** Transcript.

**Armadilha e falso positivo.** Política AI do programa.

**Fonte no X.** [@viehgroup — 10/06/2026 — post](https://x.com/viehgroup/status/2064721079307034780)

*Resumo fiel do post:* @viehgroup: AI prompt injection → system prompt/data.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 858. Gobuster multi-host em bash

**Categoria:** Produtividade, automação segura e IA

**Princípio e por que importa.** Enum em N hosts com resultados isolados. Distinta de tip de vuln: engenharia de recon.

**Quando se aplica.** Programas grandes.

**Como validar em alvo autorizado ou laboratório.** 1) Hosts in-scope. 2) Rode. 3) Diff paths.

**Exemplo hipotético.** Hipótese: /legacy só em 1 host.

**Evidência e critério de sucesso.** Diff.

**Armadilha e falso positivo.** Rate limits.

**Fonte no X.** [@TobiunddasMoe — 24/06/2020 — post](https://x.com/TobiunddasMoe/status/1275854955396677638)

*Resumo fiel do post:* @TobiunddasMoe: gobuster contra múltiplos hosts.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 886. CI token que não pode ser revogado

**Categoria:** Produtividade, automação segura e IA

**Princípio e por que importa.** Lifecycle: irrevogabilidade é impacto. Distinta de secret leak: bug de revogação.

**Quando se aplica.** CI/CD.

**Como validar em alvo autorizado ou laboratório.** 1) Emita token lab. 2) Tente revoke. 3) Evidência bypass.

**Exemplo hipotético.** Hipótese: token segue válido.

**Evidência e critério de sucesso.** Timeline.

**Armadilha e falso positivo.** Self CI.

**Fonte no X.** [@persv_r — 10/11/2026 — post](https://x.com/persv_r/status/2120147255168729181)

*Resumo fiel do post:* @persv_r: owner não consegue revoke — severidade?

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 911. Pause all traffic no Distribute Damage

**Categoria:** Produtividade, automação segura e IA

**Princípio e por que importa.** Evita ban/DoS acidental. Distinta de tip de vuln: DX/safety.

**Quando se aplica.** Sessões com extensions.

**Como validar em alvo autorizado ou laboratório.** 1) Pause. 2) Retome pontual. 3) Escopo.

**Exemplo hipotético.** Hipótese: evita 429 em massa.

**Evidência e critério de sucesso.** Nota.

**Armadilha e falso positivo.** —

**Fonte no X.** [@albinowax — 25/08/2020 — post](https://x.com/albinowax/status/1298259937865342976)

*Resumo fiel do post:* @albinowax: pause Param Miner/smuggler.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 920. $collabplz com limite de memória

**Categoria:** Produtividade, automação segura e IA

**Princípio e por que importa.** Fuzz OOB longo sem OOM. Distinta de tip de vuln: engenharia de extensão.

**Quando se aplica.** Fuzz OOB.

**Como validar em alvo autorizado ou laboratório.** 1) Placeholder. 2) Triage hits.

**Exemplo hipotético.** Hipótese: hit sem OOM.

**Evidência e critério de sucesso.** Nota.

**Armadilha e falso positivo.** —

**Fonte no X.** [@garethheyes — 20/12/2022 — post](https://x.com/garethheyes/status/1605226408619515904)

*Resumo fiel do post:* @garethheyes: limite req/resp no placeholder.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 941. Indirect prompt injection vaza OTP ao agent

**Categoria:** Produtividade, automação segura e IA

**Princípio e por que importa.** Conteúdo lido pelo agent instrui exfil. Distinta de prompt injection chatbot direto: vetor indireto.

**Quando se aplica.** AI agents browse/email.

**Como validar em alvo autorizado ou laboratório.** 1) Lab page hidden instr. 2) Summarize. 3) Canário.

**Exemplo hipotético.** Hipótese: agent posta OTP no canário.

**Evidência e critério de sucesso.** Transcript.

**Armadilha e falso positivo.** Self agent.

**Fonte no X.** [@intigriti — 31/10/2026 — post](https://x.com/intigriti/status/2116472253806194933)

*Resumo fiel do post:* @intigriti: summarize page → OTP leak.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 942. URL param seeda instruções no AI agent

**Categoria:** Produtividade, automação segura e IA

**Princípio e por que importa.** Param/URL vira prompt e desvia tools. Distinta de conteúdo de página: seed é o link.

**Quando se aplica.** Agents com browse.

**Como validar em alvo autorizado ou laboratório.** 1) Lab param. 2) Agent segue. 3) Evidência self.

**Exemplo hipotético.** Hipótese: agent lê doc interno lab.

**Evidência e critério de sucesso.** Transcript.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@theagenticdaily — 09/11/2026 — post](https://x.com/theagenticdaily/status/2119891952208622009)

*Resumo fiel do post:* @theagenticdaily: crafted link seeda agent.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 951. Hawkscan: bypass rate headers e filtros de status

**Categoria:** Produtividade, automação segura e IA

**Princípio e por que importa.** Scanner com bypass de throttle e filtro de status. Distinta de XFF manual: features de tool.

**Quando se aplica.** Recon.

**Como validar em alvo autorizado ou laboratório.** 1) Configure. 2) Escopo. 3) Triage.

**Exemplo hipotético.** Hipótese: 403→200 com header.

**Evidência e critério de sucesso.** Hit.

**Armadilha e falso positivo.** Auth escopo.

**Fonte no X.** [@c0dejump — 24/06/2020 — post](https://x.com/c0dejump/status/1275761228095291392)

*Resumo fiel do post:* @c0dejump: Hawkscan X-Remote-IP / exclude codes.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## HTTP, cache e borda

### 701. Pre-grant write: corpo de CONNECT/upgrade escrito antes do grant vira request fantasma

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** Em CONNECT/upgrade o cliente escreve o corpo sem delimitador ANTES do 2xx/101. Se o backend recusa e mantém keep-alive, esses bytes viram request fantasma no stream. Distinta de CL.TE/TE.CL clássicos: a causa é o escalonador de escrita (Go net/http e análogos), não conflito de Content-Length vs Transfer-Encoding.

**Quando se aplica.** Proxies/clientes Go, Traefik/Caddy/Envoy; backends que recusam CONNECT com keep-alive.

**Como validar em alvo autorizado ou laboratório.** 1) Em lab, um Transport: CONNECT com corpo = request HTTP/1 completa. 2) Backend responde 405 keep-alive. 3) Segunda request na mesma conexão. 4) Observe se lê a resposta enfileirada. 5) Controles: KeepAlive Off e Content-Length exato devem zerar crossings.

**Exemplo hipotético.** Hipótese lab: CONNECT host:80 + corpo "GET /slow-marker HTTP/1.1…"; Apache 405; vítima na mesma socket lê ATTACKER_MARKER.

**Evidência e critério de sucesso.** Log do backend com kacount crescente e reqline que o proxy nunca roteou; artigo mede 25/25 contra Apache 2.4.69.

**Armadilha e falso positivo.** Desligar reuse mascara o bug sem corrigir a causa. Não teste em alvos não autorizados.

**Fonte no X.** [@xclow3n — 25/10/2026 — post](https://x.com/xclow3n/status/2114309775643251049)

*Resumo fiel do post:* @xclow3n: quatro mecanismos de smuggling; reuse não é o defeito — o write antes do grant é.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

**Reuso transparente de fonte:** Mesmo post_id 2114309775643251049 também ancora as fichas 702, 703, 704; teses de mecanismo distintas (ver artigo/causa).

### 702. Reuse predicate: Body type assert permite reuso com drain incompleto

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** O predicado de reuso assume que certos tipos de Body já foram drenados. Se a asserção for falsa (drain incompleto), a conexão volta ao pool com bytes residuais que o próximo request herda. Distinta de 701 (write antes do grant): aqui o defeito é o critério de "pode reusar", não o momento do write.

**Quando se aplica.** Stacks que reusam conexões HTTP/1 após respostas com Body custom/wrappers.

**Como validar em alvo autorizado ou laboratório.** 1) Em lab, force um Body wrapper que afirme EOF cedo. 2) Reuse a conexão. 3) Observe se o próximo request lê bytes do anterior. 4) Evidência: marcador do request A na resposta de B.

**Exemplo hipotético.** Hipótese: Body.Close() retorna sem consumir o trailer; o próximo GET herda bytes.

**Evidência e critério de sucesso.** Marcador cruzado na resposta do segundo request + stack trace do predicado.

**Armadilha e falso positivo.** Não confundir com "só desligar keep-alive".

**Fonte no X.** [@xclow3n — 25/10/2026 — post](https://x.com/xclow3n/status/2114309775643251049)

*Resumo fiel do post:* @xclow3n: segundo mecanismo — predicado de reuso que confia no tipo do Body.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

**Reuso transparente de fonte:** Mesmo post_id 2114309775643251049 também ancora as fichas 701, 703, 704; teses de mecanismo distintas (ver artigo/causa).

### 703. Promise-credited H3 framing: serializer credita bytes antes da confirmação

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** O serializer HTTP/3 marca frames como enviados (promise-credited) antes da confirmação do peer. Em falha parcial, o estado local diverge do stream real e permite crossing. Distinta de 701/702 (HTTP/1 write/reuse): aqui o objeto é o crédito de framing H3.

**Quando se aplica.** Proxies/clientes com HTTP/3 e connection migration/reuse.

**Como validar em alvo autorizado ou laboratório.** 1) Lab com H3: interrompa após crédito parcial. 2) Reuse/migre. 3) Observe frames órfãos interpretados como request. 4) Sem DoS; só marcadores.

**Exemplo hipotético.** Hipótese: frame DATA creditado localmente nunca chega; o parser do peer sincroniza errado na reusa.

**Evidência e critério de sucesso.** Trace de frames creditados vs ACK + marcador cruzado.

**Armadilha e falso positivo.** H3 é sensível a timing; documente versões e lab controlado.

**Fonte no X.** [@xclow3n — 25/10/2026 — post](https://x.com/xclow3n/status/2114309775643251049)

*Resumo fiel do post:* @xclow3n: terceiro mecanismo — serializer HTTP/3 que credita framing cedo demais.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

**Reuso transparente de fonte:** Mesmo post_id 2114309775643251049 também ancora as fichas 701, 702, 704; teses de mecanismo distintas (ver artigo/causa).

### 704. Reset-with-debt: parser reinicia com dívida de bytes no buffer

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** Após reset/erro, o parser volta ao estado inicial sem descartar bytes já lidos (dívida). O próximo parse consome lixo como início de request. Distinta de 701–703: o defeito é o reset incompleto do estado do parser, não o write nem o predicado de reuse.

**Quando se aplica.** Proxies que resetam parser em 4xx/timeout mantendo o socket.

**Como validar em alvo autorizado ou laboratório.** 1) Lab: provoque reset com bytes extras no buffer. 2) Envie request limpo na mesma conexão. 3) Veja se prefixo residual altera o parse. 4) Evidência com marcador.

**Exemplo hipotético.** Hipótese: após 400, 12 bytes ficam no buffer; o próximo GET vira "XXXGET /…".

**Evidência e critério de sucesso.** Dump do buffer pré-parse + marcador na reqline.

**Armadilha e falso positivo.** Não force resets em produção alheia.

**Fonte no X.** [@xclow3n — 25/10/2026 — post](https://x.com/xclow3n/status/2114309775643251049)

*Resumo fiel do post:* @xclow3n: quarto mecanismo — reset do parser com dívida residual.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

**Reuso transparente de fonte:** Mesmo post_id 2114309775643251049 também ancora as fichas 701, 702, 703; teses de mecanismo distintas (ver artigo/causa).

### 718. Tomcat path traversal via nginx ;/ — image/..;/hidden

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** nginx normaliza diferente do Tomcat: /image/..;/manager/html pode passar no proxy e o Tomcat interpreta ; como path parameter, alcançando área admin. Distinta de path traversal ../ clássico: o byte crítico é ; específico do Tomcat servlet mapping.

**Quando se aplica.** nginx → Tomcat/manager ou apps com ; path params.

**Como validar em alvo autorizado ou laboratório.** 1) Em lab Tomcat+nginx, tente /..;/. 2) Compare status com e sem. 3) Evidência: página admin. 4) Sem brute de credenciais.

**Exemplo hipotético.** Hipótese: /static/..;/manager/html retorna 401 do manager (prova alcance).

**Evidência e critério de sucesso.** Raw request/response.

**Armadilha e falso positivo.** Só instâncias no escopo.

**Fonte no X.** [@therceman — 24/07/2022 — post](https://x.com/therceman/status/1551096015595372546)

*Resumo fiel do post:* @therceman: Tomcat via nginx — /..;/ atravessa o mapping.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 751. Cache deception: /account/settings.css cacheia resposta autenticada

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** CDNs que cacheiam por extensão podem guardar HTML autenticado quando se anexa .css/.js/.png a um path sensível. Logout + re-request serve dados da vítima. Distinta de cache poisoning (injetar header): aqui não há input malicioso — só extensão falsa + keyed fraco.

**Quando se aplica.** Apps atrás de CDN com páginas /account,/api/me.

**Como validar em alvo autorizado ou laboratório.** 1) Logado, peça /account/settings.css. 2) Logout. 3) Reabra em anônimo. 4) Se PII aparecer, evidência. 5) Contas suas.

**Exemplo hipotético.** Hipótese: /api/me.json devolve perfil cacheado pós-logout.

**Evidência e critério de sucesso.** Har logado vs anônimo.

**Armadilha e falso positivo.** Não force cache de terceiros; use só sua sessão.

**Fonte no X.** [@yogsec — 04/11/2026 — post](https://x.com/yogsec/status/2117999017389105267)

*Resumo fiel do post:* @yogsec: cache deception via extensão estática em páginas auth.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 844. Web cache deception /profile → /profile.css (viehgroup)

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** Caso concreto de WCD com extensão falsa. Distinta de 751 (yogsec): write-up/POC style viehgroup.

**Quando se aplica.** CDN caching.

**Como validar em alvo autorizado ou laboratório.** 1) /profile.css. 2) Logout. 3) Evidência PII. 4) Self.

**Exemplo hipotético.** Hipótese: perfil cacheado.

**Evidência e critério de sucesso.** Har.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@viehgroup — 30/01/2026 — post](https://x.com/viehgroup/status/2017196614696177920)

*Resumo fiel do post:* @viehgroup: WCD POC /profile.css cacheia auth response.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 853. Atlassian X-Atlassian-Token: no-check

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** Apps Atlassian aceitam header que desliga check XSRF em endpoints. Distinta de CSRF genérico: header vendor-specific.

**Quando se aplica.** Jira/Confluence no escopo.

**Como validar em alvo autorizado ou laboratório.** 1) Reproduz warning. 2) Adicione header. 3) Evidência de ação. 4) Self.

**Exemplo hipotético.** Hipótese: ação sem token CSRF.

**Evidência e critério de sucesso.** Raw request.

**Armadilha e falso positivo.** Não destrua dados.

**Fonte no X.** [@ThisIsDK999 — 27/06/2020 — post](https://x.com/ThisIsDK999/status/1276738526273507328)

*Resumo fiel do post:* @ThisIsDK999: header no-check bypassa warning XSRF.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 868. Origin IP playbook: Censys+SecurityTrails+pingback+SMTP

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** Combo multi-fonte além de um único tool. Distinta de tip só Censys: playbook combinado.

**Quando se aplica.** Alvos CDN.

**Como validar em alvo autorizado ou laboratório.** 1) Cruze fontes. 2) Confirme vhost. 3) Rate limit.

**Exemplo hipotético.** Hipótese: IP serve Host alvo.

**Evidência e critério de sucesso.** curl --resolve.

**Armadilha e falso positivo.** Escopo IP.

**Fonte no X.** [@therceman — 12/10/2023 — post](https://x.com/therceman/status/1712341847413006516)

*Resumo fiel do post:* @therceman: achar origin — várias fontes.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 871. Oráculo rápido de Host header

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** Detecção rápida de dependência no Host. Distinta de reset Host: oráculo genérico.

**Quando se aplica.** Todo alvo.

**Como validar em alvo autorizado ou laboratório.** 1) Host canário. 2) Diff. 3) Explore impacto.

**Exemplo hipotético.** Hipótese: body reflete canário.

**Evidência e critério de sucesso.** Diff.

**Armadilha e falso positivo.** —

**Fonte no X.** [@insecrez — 30/04/2025 — post](https://x.com/insecrez/status/1917730690898223118)

*Resumo fiel do post:* @insecrez: curl -H Host — se muda, risco.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 881. Web cache poisoning em 3 passos

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** Framework mental de poisoning. Distinta de WCD: poisoning com input unkeyed.

**Quando se aplica.** CDN.

**Como validar em alvo autorizado ou laboratório.** 1) Unkeyed. 2) Payload. 3) HIT self.

**Exemplo hipotético.** Hipótese: XFH cacheado.

**Evidência e critério de sucesso.** Har.

**Armadilha e falso positivo.** Self poison only.

**Fonte no X.** [@NitinGavhane_ — 13/02/2021 — post](https://x.com/NitinGavhane_/status/1360430100089503746)

*Resumo fiel do post:* @NitinGavhane_: identify unkeyed → elicit → cache.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 907. Single-packet race em outros protocolos

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** Race techniques migram de protocolo. Distinta de race cupom HTTP: expansão protocolar.

**Quando se aplica.** Apps multi-protocolo.

**Como validar em alvo autorizado ou laboratório.** 1) Research. 2) Lab. 3) Evidência. 4) Sem DoS.

**Exemplo hipotético.** Hipótese: race em upgrade WS.

**Evidência e critério de sucesso.** Lab notes.

**Armadilha e falso positivo.** Lab.

**Fonte no X.** [@albinowax — 19/10/2023 — post](https://x.com/albinowax/status/1715005414645846459)

*Resumo fiel do post:* @albinowax: single-packet além de HTTP/1; WS via H2.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 910. Leia cache poisoning antes de entanglement

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** Entanglement assume fluência em poisoning. Distinta de 3-step poisoning: ponte research.

**Quando se aplica.** Hunters cache.

**Como validar em alvo autorizado ou laboratório.** 1) Labs poisoning. 2) Então entanglement.

**Exemplo hipotético.** Hipótese: lab passado.

**Evidência e critério de sucesso.** Checklist.

**Armadilha e falso positivo.** —

**Fonte no X.** [@albinowax — 10/07/2020 — post](https://x.com/albinowax/status/1281636314924933125)

*Resumo fiel do post:* @albinowax: prerequisite para Web Cache Entanglement.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 926. Cache poisoning XFH/XFS

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** Unkeyed forwarded headers. Distinta de WCD: poisoning ativo.

**Quando se aplica.** CDN.

**Como validar em alvo autorizado ou laboratório.** 1) XFH canário. 2) HIT. 3) Self.

**Exemplo hipotético.** Hipótese: script canário cacheado.

**Evidência e critério de sucesso.** Har.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@yogsec — 08/09/2026 — post](https://x.com/yogsec/status/2097197464835260451)

*Resumo fiel do post:* @yogsec tip#29: X-Forwarded-Host/Scheme.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 927. Fuzz XFH/XFS/X-Host em páginas cacheáveis

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** Fuzz sistemático multi-header. Distinta de tip#29 single: fuzz set.

**Quando se aplica.** CDN.

**Como validar em alvo autorizado ou laboratório.** 1) Fuzz. 2) HIT. 3) Self.

**Exemplo hipotético.** Hipótese: X-Host cacheado.

**Evidência e critério de sucesso.** Har.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@yogsec — 27/10/2026 — post](https://x.com/yogsec/status/2115065660393021831)

*Resumo fiel do post:* @yogsec: WCP fuzz headers.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 929. HTTP request smuggling CL.TE

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** Conflito Content-Length vs chunked. Distinta de pre-grant write: CL/TE clássico.

**Quando se aplica.** CDN+origin HTTP/1.

**Como validar em alvo autorizado ou laboratório.** 1) Lab smuggler. 2) Marcador. 3) Sem DoS.

**Exemplo hipotético.** Hipótese: request fantasma.

**Evidência e critério de sucesso.** Trace.

**Armadilha e falso positivo.** Lab primeiro.

**Fonte no X.** [@yogsec — 15/10/2026 — post](https://x.com/yogsec/status/2110761290339950961)

*Resumo fiel do post:* @yogsec: CL.TE desync.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 950. WCVS detecta cache deception

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** Tooling dedicado a cache issues. Distinta de PoC manual WCD: scanner WCVS.

**Quando se aplica.** CDN.

**Como validar em alvo autorizado ou laboratório.** 1) Rode. 2) Valide. 3) Self har.

**Exemplo hipotético.** Hipótese: WCD confirmado.

**Evidência e critério de sucesso.** Out+har.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@m10x_de — 11/02/2024 — post](https://x.com/m10x_de/status/1756659434707701762)

*Resumo fiel do post:* @m10x_de: WCVS para WCD/WCP.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 974. HTTP request smuggling CL vs TE (yogsec curto)

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** Desync CDN/origin. Distinta de tips reuse write: CL/TE clássico (fonte nova).

**Quando se aplica.** CDN+origin.

**Como validar em alvo autorizado ou laboratório.** 1) Lab. 2) Marcador. 3) Sem DoS.

**Exemplo hipotético.** Hipótese: request fantasma.

**Evidência e critério de sucesso.** Trace.

**Armadilha e falso positivo.** Lab.

**Fonte no X.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118422682811408618)

*Resumo fiel do post:* @yogsec: smuggling CL/TE.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 991. URL-encode path 403→200 bypass

**Categoria:** HTTP, cache e borda

**Princípio e por que importa.** Encoding de path contorna regras WAF/ACL. Distinta de method bypass: encoding.

**Quando se aplica.** 403 paths.

**Como validar em alvo autorizado ou laboratório.** 1) Encode segmentos. 2) 200. 3) Evidência.

**Exemplo hipotético.** Hipótese: /admin → %61dmin 200.

**Evidência e critério de sucesso.** Statuses.

**Armadilha e falso positivo.** —

**Fonte no X.** [@unknown0x3a — 25/05/2026 — post](https://x.com/unknown0x3a/status/2058799949953806578)

*Resumo fiel do post:* @unknown0x3a: url encode 403→200.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Nuvem e metadados

### 708. ExpectedBucketOwner só no listing: objeto acessível cross-tenant

**Categoria:** Nuvem e metadados

**Princípio e por que importa.** Se ExpectedBucketOwner (ou checagem de ownership) só protege ListBucket e não GetObject/PutObject, um principal cross-tenant que adivinhe a key lê/escreve objetos. Distinta de bucket público clássico: a falha é a assimetria listing vs object APIs.

**Quando se aplica.** S3 e clones com ExpectedBucketOwner parcial.

**Como validar em alvo autorizado ou laboratório.** 1) Em conta lab, crie bucket com ExpectedBucketOwner só em List. 2) De outra conta autorizada no lab, GetObject com key conhecida. 3) Evidência: objeto lido sem list. 4) Só contas suas.

**Exemplo hipotético.** Hipótese: List falha com 403; GetObject na key secreta retorna 200.

**Evidência e critério de sucesso.** Dois profiles AWS de lab + outputs redigidos.

**Armadilha e falso positivo.** Nunca em buckets de terceiros.

**Fonte no X.** [@cristian_le0 — 23/10/2026 — post](https://x.com/cristian_le0/status/2113703334255133180)

*Resumo fiel do post:* @cristian_le0 / Upwind: ExpectedBucketOwner gated on listing.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 709. BucketAlreadyExists==OwnedByYou: race de criação cross-tenant

**Categoria:** Nuvem e metadados

**Princípio e por que importa.** Se a API interpreta BucketAlreadyExists como "já é seu", um tenant B que cria o nome primeiro vira dono enquanto o fluxo de A assume sucesso. Dados/config de A vão para o bucket de B. Distinta de 708 (ExpectedBucketOwner parcial): aqui o bug é a semântica do erro de criação.

**Quando se aplica.** Fluxos que criam buckets/recursos com nomes previsíveis (Athena/EMR/SageMaker patterns).

**Como validar em alvo autorizado ou laboratório.** 1) Lab: duas contas; A e B tentam o mesmo nome. 2) Force B ganhar. 3) Veja se A trata como próprio. 4) Evidência: objeto de A no bucket de B.

**Exemplo hipotético.** Hipótese: job Athena de A escreve em bucket criado por B.

**Evidência e critério de sucesso.** CloudTrail lab + keys de objeto.

**Armadilha e falso positivo.** Só contas próprias; nomes canário.

**Fonte no X.** [@AwsSecDigest — 09/11/2026 — post](https://x.com/AwsSecDigest/status/2119778158685675983)

*Resumo fiel do post:* @AwsSecDigest / Upwind Athena: BucketAlreadyExists tratado como OwnedByYou.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

**Reuso transparente de fonte:** Mesmo post_id 2119778158685675983 também ancora as fichas 710; teses de mecanismo distintas (ver artigo/causa).

### 710. LogUri string-only: console≠API e create tardio abrem escrita cross-tenant

**Categoria:** Nuvem e metadados

**Princípio e por que importa.** Quando LogUri é string sem ownership check na API (e o console mascara isso), um create tardio do bucket pelo atacante captura logs. Divergência console vs API esconde a precondição. Distinta de 708/709: o eixo é validação tardia de URI de log + divergência console/API.

**Quando se aplica.** EMR/Athena/SageMaker com LogUri/OutputLocation configuráveis.

**Como validar em alvo autorizado ou laboratório.** 1) Lab: configure LogUri para bucket ainda inexistente. 2) Crie o bucket noutra conta antes do job. 3) Confirme logs no bucket de B. 4) Compare o que o console bloqueia vs API.

**Exemplo hipotético.** Hipótese: API aceita s3://nome-previsível/; B cria o bucket; logs de A caem lá.

**Evidência e critério de sucesso.** Chamada API vs screenshot console + objeto de log.

**Armadilha e falso positivo.** Apenas lab próprio.

**Fonte no X.** [@AwsSecDigest — 09/11/2026 — post](https://x.com/AwsSecDigest/status/2119778158685675983)

*Resumo fiel do post:* @AwsSecDigest / Upwind EMR: LogUri só string; console≠API; create tardio.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

**Reuso transparente de fonte:** Mesmo post_id 2119778158685675983 também ancora as fichas 709; teses de mecanismo distintas (ver artigo/causa).

### 749. Open S3: GET bucket retorna ListBucketResult

**Categoria:** Nuvem e metadados

**Princípio e por que importa.** Buckets com list público expõem objetos. Confirmação: ListBucketResult. Distinta de ExpectedBucketOwner (708): aqui é ACL pública clássica.

**Quando se aplica.** Referências s3 em JS/HTML.

**Como validar em alvo autorizado ou laboratório.** 1) Extraia nomes. 2) GET. 3) Se lista, reporte sem baixar PII. 4) Evidência XML redigido.

**Exemplo hipotético.** Hipótese: ListBucketResult com keys.

**Evidência e critério de sucesso.** XML com keys redigidas.

**Armadilha e falso positivo.** Não exfiltre dados.

**Fonte no X.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118280788676595899)

*Resumo fiel do post:* @yogsec: s3 paths em JS — GET no bucket lista keys.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 834. S3 404 em página: reclaim do nome do bucket (revealingimpact)

**Categoria:** Nuvem e metadados

**Princípio e por que importa.** Script src apontando a bucket deletado: registre o nome e sirva payload na origem da vítima. Distinta de 820 (CSP): o trust é a tag script da página, não só CSP.

**Quando se aplica.** Páginas com assets S3.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique 404 S3. 2) Reporte reclaim. 3) Sem XSS real em users.

**Exemplo hipotético.** Hipótese: NoSuchBucket no src.

**Evidência e critério de sucesso.** HTML + fingerprint.

**Armadilha e falso positivo.** Claim autorizado.

**Fonte no X.** [@revealingimpact — 30/04/2020 — post](https://x.com/revealingimpact/status/1255946631834251266)

*Resumo fiel do post:* @revealingimpact: S3 404 na página — nome globalmente único reclaimável.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 981. S3 takeover dangling asset references

**Categoria:** Nuvem e metadados

**Princípio e por que importa.** URLs asset NoSuchBucket reclaimáveis. Distinta de list público: reclaim de referência.

**Quando se aplica.** Assets S3.

**Como validar em alvo autorizado ou laboratório.** 1) NoSuchBucket. 2) Reporte. 3) Claim só autorizado.

**Exemplo hipotético.** Hipótese: JS 404 S3.

**Evidência e critério de sucesso.** Fingerprint.

**Armadilha e falso positivo.** Claim auth.

**Fonte no X.** [@yogsec — 27/10/2026 — post](https://x.com/yogsec/status/2114963742253527055)

*Resumo fiel do post:* @yogsec: S3 takeover dangling references.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Injeção e parsers

### 723. SQLi também nas chaves do form, não só nos valores

**Categoria:** Injeção e parsers

**Princípio e por que importa.** ORMs/query builders às vezes interpolam nomes de colunas a partir das keys do form. Injetar na key (user_id);--=1) muda a query. Distinta de SQLi em value: o sink é o identificador/coluna, não o literal.

**Quando se aplica.** APIs mass-assignment-like e filtros PHP $_POST iterados em SQL.

**Como validar em alvo autorizado ou laboratório.** 1) Em lab, renomeie keys com SQL metachar. 2) Observe erro/comportamento. 3) Evidência com query log se disponível. 4) Sem destruição.

**Exemplo hipotético.** Hipótese: {"id);--":"1"} altera WHERE.

**Evidência e critério de sucesso.** Erro SQL ou diff de resultado + key usada.

**Armadilha e falso positivo.** Só lab; sem DROP.

**Fonte no X.** [@therceman — 30/06/2025 — post](https://x.com/therceman/status/1939544791450030111)

*Resumo fiel do post:* @therceman: em SQLi, teste as chaves do form além dos valores.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 724. LDAP injection em login/search com metachar * )( |

**Categoria:** Injeção e parsers

**Princípio e por que importa.** Filtros LDAP montados com concatenação permitem bypass de auth ou enumeração via metacharacters. Distinta de SQLi: a gramática é filtro LDAP, não SQL.

**Quando se aplica.** Login/search AD/OpenLDAP.

**Como validar em alvo autorizado ou laboratório.** 1) Em lab LDAP, injete *)(|(uid=*. 2) Observe auth bypass ou listagem. 3) Evidência: bind inesperado. 4) Conta de teste.

**Exemplo hipotético.** Hipótese: user=*)(|(uid=*))(|(uid=* autentica.

**Evidência e critério de sucesso.** Log do LDAP server lab.

**Armadilha e falso positivo.** Não force binds em AD corporativo fora do escopo.

**Fonte no X.** [@yogsec — 24/10/2026 — post](https://x.com/yogsec/status/2113883609446944844)

*Resumo fiel do post:* @yogsec: LDAP injection — * )(& admin* *)(uid=*))(|(uid=* em user/search.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 725. NoSQL {"$ne":null} no login JSON

**Categoria:** Injeção e parsers

**Princípio e por que importa.** Parsers Mongo que aceitam operadores em JSON de login transformam igualdade em inequação e autenticam o primeiro user. Distinta de SQLi: operadores $ne/$gt no documento.

**Quando se aplica.** Logins JSON sobre Mongo/similar.

**Como validar em alvo autorizado ou laboratório.** 1) Troque strings por {"$ne":null}. 2) Se logar, evidência. 3) Pare no auth bypass; não pivote.

**Exemplo hipotético.** Hipótese: login sem senha válida com $ne.

**Evidência e critério de sucesso.** Request/response de sessão autenticada (redigida).

**Armadilha e falso positivo.** Não enumere todos os users.

**Fonte no X.** [@yogsec — 22/10/2026 — post](https://x.com/yogsec/status/2113160425860968800)

*Resumo fiel do post:* @yogsec: NoSQL — {"username":{"$ne":null},"password":{"$ne":null}}.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 726. Command injection em ?cmd/?ping/?host com ;id

**Categoria:** Injeção e parsers

**Princípio e por que importa.** Ferramentas de rede no backend (ping/traceroute) concatenam host em shell. Metachar ; && | quebram o comando. Distinta de SSTI/SQLi: o sink é o shell.

**Quando se aplica.** Painéis com diagnóstico de rede no escopo.

**Como validar em alvo autorizado ou laboratório.** 1) Em lab, ;id ou |id. 2) Evidência: uid= no output. 3) Sem comandos destrutivos. 4) Limpe artefatos.

**Exemplo hipotético.** Hipótese: /diag?host=127.0.0.1;id devolve uid=.

**Evidência e critério de sucesso.** Output do comando canário.

**Armadilha e falso positivo.** Nunca curl exfiltrando dados reais.

**Fonte no X.** [@yogsec — 24/10/2026 — post](https://x.com/yogsec/status/2113902927446466580)

*Resumo fiel do post:* @yogsec: command injection — 127.0.0.1;id em params de diagnóstico.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 727. XXE clássico em XML/SOAP/SVG com file:///etc/passwd

**Categoria:** Injeção e parsers

**Princípio e por que importa.** Parsers XML com entidades externas habilitadas resolvem file:// ou http:// no server. Distinta de XXE via DOCX (outra ficha): aqui o body é XML/SOAP direto.

**Quando se aplica.** APIs Content-Type application/xml e uploads SVG/XML.

**Como validar em alvo autorizado ou laboratório.** 1) Envie DOCTYPE com ENTITY. 2) Em lab, leia arquivo canário. 3) Evidência no response. 4) Sem /etc/shadow em prod alheia — use canário.

**Exemplo hipotético.** Hipótese: SOAP echo devolve conteúdo do canário.

**Evidência e critério de sucesso.** Response com trecho do arquivo lab.

**Armadilha e falso positivo.** OOB só com collaborator autorizado.

**Fonte no X.** [@yogsec — 24/10/2026 — post](https://x.com/yogsec/status/2114068352083828851)

*Resumo fiel do post:* @yogsec: XXE — DOCTYPE ENTITY SYSTEM file:///etc/passwd.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 753. LFI→RCE via session file: User-Agent PHP no sess_* incluído

**Categoria:** Injeção e parsers

**Princípio e por que importa.** Se LFI alcança /var/lib/php/sessions/sess_ID e o hunter controla um campo gravado na sessão (UA), injeta PHP e inclui o arquivo. Distinta de LFI clássico de /etc/passwd: a cadeia é escrever sessão + incluir.

**Quando se aplica.** PHP com LFI e session files legíveis.

**Como validar em alvo autorizado ou laboratório.** 1) Em lab, UA com <?php system. 2) Note session id. 3) Inclua o path. 4) Evidência canário. 5) Sem webshell persistente.

**Exemplo hipotético.** Hipótese: /page?file=../../var/lib/php/sessions/sess_x executa id.

**Evidência e critério de sucesso.** Output canário + path.

**Armadilha e falso positivo.** Limpe a sessão após o PoC.

**Fonte no X.** [@yogsec — 10/11/2026 — post](https://x.com/yogsec/status/2120214282470318475)

*Resumo fiel do post:* @yogsec: LFI inclui session file com PHP no User-Agent.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 767. SSI/wrappers: php://filter base64 em ?page=

**Categoria:** Injeção e parsers

**Princípio e por que importa.** Includes locais que aceitam wrappers PHP vazam source via base64. Distinta de LFI path ../: o mecanismo é wrapper stream.

**Quando se aplica.** ?page/?file/?template em PHP.

**Como validar em alvo autorizado ou laboratório.** 1) php://filter…resource=index. 2) Decode. 3) Evidência source. 4) Sem RCE neste passo.

**Exemplo hipotético.** Hipótese: base64 de index.php no response.

**Evidência e critério de sucesso.** Blob base64 decodificado (trecho).

**Armadilha e falso positivo.** Redija secrets do source.

**Fonte no X.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118238484800614662)

*Resumo fiel do post:* @yogsec: SSI/wrapper — php://filter/convert.base64-encode/resource=

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 769. Email header injection: %0d%0aBcc: no contact form

**Categoria:** Injeção e parsers

**Princípio e por que importa.** Campos que viram headers SMTP permitem Bcc/Subject CRLF e vazamento/phishing. Distinta de HTML injection no body do mail (728): o alvo é o envelope/header.

**Quando se aplica.** Contact/invite/reset.

**Como validar em alvo autorizado ou laboratório.** 1) %0d%0aBcc:canario@. 2) Veja raw mail. 3) Evidência. 4) Contas suas.

**Exemplo hipotético.** Hipótese: Bcc canário recebe cópia.

**Evidência e critério de sucesso.** Raw SMTP/MIME.

**Armadilha e falso positivo.** Não spamme listas reais.

**Fonte no X.** [@yogsec — 04/11/2026 — post](https://x.com/yogsec/status/2117870563314311650)

*Resumo fiel do post:* @yogsec: email header injection — Bcc injetado.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 770. SSTI math signals: ${7*7} → 49

**Categoria:** Injeção e parsers

**Princípio e por que importa.** Templates server-side avaliam expressão; 49 confirma sink antes de RCE. Distinta de XSS {{}}: a avaliação é no server (Jinja/Twig/Freemarker).

**Quando se aplica.** Geradores PDF/email/nome.

**Como validar em alvo autorizado ou laboratório.** 1) ${7*7} e {{7*7}}. 2) Se 49, documente engine. 3) Em lab, prove leitura canário. 4) Sem reverse shell em prod.

**Exemplo hipotético.** Hipótese: PDF com 49 no lugar do nome.

**Evidência e critério de sucesso.** PDF/HTML com 49.

**Armadilha e falso positivo.** Siga política de RCE do programa.

**Fonte no X.** [@yogsec — 04/11/2026 — post](https://x.com/yogsec/status/2117862591406219278)

*Resumo fiel do post:* @yogsec: SSTI — ${7*7} em name/PDF/email.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 780. CRLF injection payload list — headers/response splitting

**Categoria:** Injeção e parsers

**Princípio e por que importa.** CRLF em headers refletidos permite response splitting/set-cookie injection. Distinta de email CRLF (769): o alvo é HTTP response/header.

**Quando se aplica.** Params refletidos em headers.

**Como validar em alvo autorizado ou laboratório.** 1) %0d%0aSet-Cookie:… 2) Evidência de header injetado. 3) Lab.

**Exemplo hipotético.** Hipótese: response ganha Set-Cookie atacante.

**Evidência e critério de sucesso.** Raw response.

**Armadilha e falso positivo.** Sem cache poison em massa.

**Fonte no X.** [@therceman — 23/11/2021 — post](https://x.com/therceman/status/1463271537449050120)

*Resumo fiel do post:* @therceman: lista de payloads CRLF.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 791. Log4j cheatsheet: onde injetar e o que extrair

**Categoria:** Injeção e parsers

**Princípio e por que importa.** JNDI lookup em logs (UA, headers, forms) ainda aparece em legados; teste só lab/autorizado. Distinta de SSTI: o mecanismo é JNDI/LDAP lookup do Log4j.

**Quando se aplica.** Stacks Java legadas no escopo.

**Como validar em alvo autorizado ou laboratório.** 1) Canário ${jndi:ldap://collaborator}. 2) Hit DNS. 3) Sem payload destrutivo. 4) Evidência.

**Exemplo hipotético.** Hipótese: UA gera DNS ao collaborator.

**Evidência e critério de sucesso.** DNS hit.

**Armadilha e falso positivo.** Muitos programas limitam; leia política.

**Fonte no X.** [@therceman — 14/12/2021 — post](https://x.com/therceman/status/1470768985302048774)

*Resumo fiel do post:* @therceman: Log4j cheatsheet — injection points e labs.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 799. Smuggle payloads em email/telefone com validação incorreta

**Categoria:** Injeção e parsers

**Princípio e por que importa.** Validadores client/regex aceitam email/fone com XSS/SQL metachar no local-part. Distinta de email header injection: o sink pode ser XSS/SQLi no valor “válido”.

**Quando se aplica.** Register/profile.

**Como validar em alvo autorizado ou laboratório.** 1) local-part com "><img…>. 2) Telefone com spaces/comments. 3) Evidência no sink.

**Exemplo hipotético.** Hipótese: email aceito e XSS no admin.

**Evidência e critério de sucesso.** Valor aceito + sink.

**Armadilha e falso positivo.** Formato RFC edge cases.

**Fonte no X.** [@intigriti — 11/12/2024 — post](https://x.com/intigriti/status/1866787766085849146)

*Resumo fiel do post:* @intigriti: payloads em email & phone se validação é fraca.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 814. Rails/Symfony tip c0rv4x — padrões de framework

**Categoria:** Injeção e parsers

**Princípio e por que importa.** Convenções de rotas/params desses frameworks escondem sinks (redirect, render, send_file). Distinta de Content-Type swap: foco em features idiomáticas do framework.

**Quando se aplica.** Apps Rails/Symfony.

**Como validar em alvo autorizado ou laboratório.** 1) Fingerprint. 2) Checklist do tip. 3) Evidência.

**Exemplo hipotético.** Hipótese: send_file com path param.

**Evidência e critério de sucesso.** PoC.

**Armadilha e falso positivo.** Escopo.

**Fonte no X.** [@intigriti — 04/02/2021 — post](https://x.com/intigriti/status/1357320868301570049)

*Resumo fiel do post:* @intigriti/@c0rv4x: tip prático em Rails/Symfony.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 817. Laravel default config vulnerável (atul_hax)

**Categoria:** Injeção e parsers

**Princípio e por que importa.** APP_DEBUG, APP_KEY exposta, ignores padrão — checklist Laravel. Distinta de phpinfo: foco em artefatos Laravel (.env, /telescope, debug pages).

**Quando se aplica.** Apps Laravel.

**Como validar em alvo autorizado ou laboratório.** 1) Fingerprint. 2) Checklist. 3) Evidência sem abuso de key.

**Exemplo hipotético.** Hipótese: APP_DEBUG stack trace com path.

**Evidência e critério de sucesso.** Screenshot redigido.

**Armadilha e falso positivo.** Key = reporte, não forge session em prod sem política.

**Fonte no X.** [@intigriti — 27/12/2020 — post](https://x.com/intigriti/status/1343183623009218560)

*Resumo fiel do post:* @intigriti/@atul_hax: Laravel default config insegura.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 829. Blind SQLi em JSON login com waitfor delay

**Categoria:** Injeção e parsers

**Princípio e por que importa.** Logins JSON ainda concatenam SQL; time-based prova o sink. Distinta de NoSQL $ne (725): gramática SQL + JSON body.

**Quando se aplica.** JSON login.

**Como validar em alvo autorizado ou laboratório.** 1) waitfor delay 8s. 2) Diff timing. 3) Evidência. 4) Sem exfil pesada.

**Exemplo hipotético.** Hipótese: delay 8s no user.

**Evidência e critério de sucesso.** Timing chart.

**Armadilha e falso positivo.** Rate friendly.

**Fonte no X.** [@ethical_h4ck3r_ — 09/11/2026 — post](https://x.com/ethical_h4ck3r_/status/2119665332985999828)

*Resumo fiel do post:* @ethical_h4ck3r_: JSON login — waitfor delay no username.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 892. Deserialização whitebox pouco caçada

**Categoria:** Injeção e parsers

**Princípio e por que importa.** Gadgets Java/.NET/PHP; whitebox acelera. Distinta de SSTI: sink de seriação.

**Quando se aplica.** Apps com seriação.

**Como validar em alvo autorizado ou laboratório.** 1) Fingerprint. 2) Gadget canário lab. 3) Sem RCE destrutiva.

**Exemplo hipotético.** Hipótese: DNS hit ysoserial.

**Evidência e critério de sucesso.** DNS.

**Armadilha e falso positivo.** Política RCE.

**Fonte no X.** [@LooseSecurity — 27/12/2018 — post](https://x.com/LooseSecurity/status/1078322810521640961)

*Resumo fiel do post:* @LooseSecurity: deserialization whitebox.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 893. Um endpoint, todas as injeções

**Categoria:** Injeção e parsers

**Princípio e por que importa.** Coverage multi-gramática; {{7*7}} probe. Distinta de single-class tip: matriz.

**Quando se aplica.** Params quentes.

**Como validar em alvo autorizado ou laboratório.** 1) Matriz probes. 2) Evidência por classe.

**Exemplo hipotético.** Hipótese: SSTI sim SQLi não.

**Evidência e critério de sucesso.** Matriz.

**Armadilha e falso positivo.** —

**Fonte no X.** [@LooseSecurity — 27/12/2018 — post](https://x.com/LooseSecurity/status/1078278986487205891)

*Resumo fiel do post:* @LooseSecurity: teste XSS+SQLi+SSTI no mesmo sink.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 932. XXE via upload SVG/XML

**Categoria:** Injeção e parsers

**Princípio e por que importa.** ENTITY file:// em upload XML/SVG. Distinta de XXE body SOAP: vetor upload.

**Quando se aplica.** Uploads.

**Como validar em alvo autorizado ou laboratório.** 1) SVG XXE canário. 2) Evidência.

**Exemplo hipotético.** Hipótese: echo arquivo lab.

**Evidência e critério de sucesso.** Response.

**Armadilha e falso positivo.** Canário.

**Fonte no X.** [@yogsec — 14/10/2026 — post](https://x.com/yogsec/status/2110410316907684047)

*Resumo fiel do post:* @yogsec: XXE upload.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 933. XXE em DOCX/XLSX (document.xml)

**Categoria:** Injeção e parsers

**Princípio e por que importa.** Office=zip; XML interno resolve entidades. Distinta de SVG upload: formato Office.

**Quando se aplica.** Imports Office.

**Como validar em alvo autorizado ou laboratório.** 1) Unzip. 2) ENTITY. 3) Rezip. 4) Upload. 5) OOB/DNS.

**Exemplo hipotético.** Hipótese: DNS hit.

**Evidência e critério de sucesso.** DNS.

**Armadilha e falso positivo.** Lab.

**Fonte no X.** [@yogsec — 29/10/2026 — post](https://x.com/yogsec/status/2115714542680613206)

*Resumo fiel do post:* @yogsec: XXE Office unzip.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 940. SSTI breakout }}{{7*7}}{{

**Categoria:** Injeção e parsers

**Princípio e por que importa.** Quebra contexto quando input já está em braces. Distinta de probe {{7*7}} simples: breakout.

**Quando se aplica.** Templates.

**Como validar em alvo autorizado ou laboratório.** 1) Breakout. 2) 49. 3) Evidência.

**Exemplo hipotético.** Hipótese: }}{{7*7}}{{ → 49.

**Evidência e critério de sucesso.** Response.

**Armadilha e falso positivo.** —

**Fonte no X.** [@Zerodaylabowner — 01/11/2026 — post](https://x.com/Zerodaylabowner/status/2116776539488461173)

*Resumo fiel do post:* @Zerodaylabowner: SSTI edge breakout.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 945. PHP autoloader → LFI

**Categoria:** Injeção e parsers

**Princípio e por que importa.** Autoload com input vira LFI. Distinta de LFI file=: mecanismo autoloader.

**Quando se aplica.** PHP.

**Como validar em alvo autorizado ou laboratório.** 1) Fingerprint. 2) Lab. 3) Sem webshell.

**Exemplo hipotético.** Hipótese: class=../../ carrega.

**Evidência e critério de sucesso.** PoC.

**Armadilha e falso positivo.** Lab.

**Fonte no X.** [@tampe125 — 09/08/2018 — post](https://x.com/tampe125/status/1027482992934043648)

*Resumo fiel do post:* @tampe125: autoloader LFI writeup.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 966. Second-order SQLi: input armazenado reusado depois

**Categoria:** Injeção e parsers

**Princípio e por que importa.** Payload dorme no DB e explode em admin/report. Distinta de SQLi first-order: momento da execução.

**Quando se aplica.** Register/profile → admin query.

**Como validar em alvo autorizado ou laboratório.** 1) Registre com quote. 2) Acione painel. 3) Evidência. 4) Self.

**Exemplo hipotético.** Hipótese: username estoura report admin.

**Evidência e critério de sucesso.** Erro/timing.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@yogsec — 08/11/2026 — post](https://x.com/yogsec/status/2119303561058349190)

*Resumo fiel do post:* @yogsec: second-order SQLi.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 967. SSI em .shtml/.shtm com <!--#exec -->

**Categoria:** Injeção e parsers

**Princípio e por que importa.** Includes SSI processados com input user. Distinta de SSTI templates: gramática SSI.

**Quando se aplica.** Pages .shtml.

**Como validar em alvo autorizado ou laboratório.** 1) <!--#exec cmd="id"-->. 2) Output. 3) Lab/autorizado.

**Exemplo hipotético.** Hipótese: uid= no response.

**Evidência e critério de sucesso.** Output.

**Armadilha e falso positivo.** Sem cmds destrutivos.

**Fonte no X.** [@yogsec — 08/11/2026 — post](https://x.com/yogsec/status/2119279437858677141)

*Resumo fiel do post:* @yogsec: SSI via SHTML signals.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 983. Insecure deserialization fingerprints

**Categoria:** Injeção e parsers

**Princípio e por que importa.** rO0AB / O: / gASV / AAEAAAD em cookies/params. Distinta de PP: seriação binária.

**Quando se aplica.** Cookies/params.

**Como validar em alvo autorizado ou laboratório.** 1) Fingerprint. 2) Gadget canário lab. 3) Evidência.

**Exemplo hipotético.** Hipótese: DNS hit.

**Evidência e critério de sucesso.** DNS.

**Armadilha e falso positivo.** Política RCE.

**Fonte no X.** [@yogsec — 19/10/2026 — post](https://x.com/yogsec/status/2112174478264524848)

*Resumo fiel do post:* @yogsec: insecure deserialization.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Metodologia e mapa

### 989. Trace o input refletido até sinks internos

**Categoria:** Metodologia e mapa

**Princípio e por que importa.** Param inócuo vira PDF/email/admin depois. Distinta de tip de XSS único: metodologia de tracing.

**Quando se aplica.** Todo input.

**Como validar em alvo autorizado ou laboratório.** 1) Marque canário. 2) Siga exports/jobs. 3) Evidência.

**Exemplo hipotético.** Hipótese: canário no CSV admin.

**Evidência e critério de sucesso.** Hit.

**Armadilha e falso positivo.** Self.

**Fonte no X.** [@whotfbunny — 10/07/2026 — post](https://x.com/whotfbunny/status/2075652996382540245)

*Resumo fiel do post:* @whotfbunny: não pare na reflexão — trace o destino.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 992. Cadeia listing→config→SSRF→admin API

**Categoria:** Metodologia e mapa

**Princípio e por que importa.** Elos fracos encadeados viram crítico. Distinta de chain tip dd_pwnd: exemplo listing→SSRF.

**Quando se aplica.** Recon+SSRF.

**Como validar em alvo autorizado ou laboratório.** 1) Listing. 2) Config hosts. 3) SSRF lab. 4) Evidência cadeia.

**Exemplo hipotético.** Hipótese: host interno em config.

**Evidência e critério de sucesso.** Cadeia.

**Armadilha e falso positivo.** Sem pivô OOS.

**Fonte no X.** [@tyrion4O4 — 08/11/2026 — post](https://x.com/tyrion4O4/status/2119502257230315687)

*Resumo fiel do post:* @tyrion4O4: misconfig chain até secrets.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Índice de fontes deste volume

- **701.** [@xclow3n — 25/10/2026 — post](https://x.com/xclow3n/status/2114309775643251049) — 25/10/2026 07:55 (America/Fortaleza)
- **702.** [@xclow3n — 25/10/2026 — post](https://x.com/xclow3n/status/2114309775643251049) — 25/10/2026 07:55 (America/Fortaleza)
- **703.** [@xclow3n — 25/10/2026 — post](https://x.com/xclow3n/status/2114309775643251049) — 25/10/2026 07:55 (America/Fortaleza)
- **704.** [@xclow3n — 25/10/2026 — post](https://x.com/xclow3n/status/2114309775643251049) — 25/10/2026 07:55 (America/Fortaleza)
- **705.** [@zer0ne44 — 09/11/2026 — post](https://x.com/zer0ne44/status/2119947652901343697) — 09/11/2026 21:18 (America/Fortaleza)
- **706.** [@zer0ne44 — 09/11/2026 — post](https://x.com/zer0ne44/status/2119947652901343697) — 09/11/2026 21:18 (America/Fortaleza)
- **707.** [@capythoughts — 09/11/2026 — post](https://x.com/capythoughts/status/2119828711533060273) — 09/11/2026 13:25 (America/Fortaleza)
- **708.** [@cristian_le0 — 23/10/2026 — post](https://x.com/cristian_le0/status/2113703334255133180) — 23/10/2026 15:45 (America/Fortaleza)
- **709.** [@AwsSecDigest — 09/11/2026 — post](https://x.com/AwsSecDigest/status/2119778158685675983) — 09/11/2026 10:04 (America/Fortaleza)
- **710.** [@AwsSecDigest — 09/11/2026 — post](https://x.com/AwsSecDigest/status/2119778158685675983) — 09/11/2026 10:04 (America/Fortaleza)
- **711.** [@5ht0n — 17/06/2025 — post](https://x.com/5ht0n/status/1935014712653267296) — 17/06/2025 13:40 (America/Fortaleza)
- **712.** [@JohnH4X00R — 06/08/2018 — post](https://x.com/JohnH4X00R/status/1026357130620755968) — 06/08/2018 03:39 (America/Fortaleza)
- **713.** [@therceman — 26/12/2022 — post](https://x.com/therceman/status/1607436685863784449) — 26/12/2022 15:02 (America/Fortaleza)
- **714.** [@therceman — 22/10/2022 — post](https://x.com/therceman/status/1583886596050325509) — 22/10/2022 15:22 (America/Fortaleza)
- **715.** [@therceman — 04/01/2023 — post](https://x.com/therceman/status/1610703353339695104) — 04/01/2023 15:22 (America/Fortaleza)
- **716.** [@therceman — 09/08/2022 — post](https://x.com/therceman/status/1556916622694170625) — 09/08/2022 05:13 (America/Fortaleza)
- **717.** [@therceman — 24/07/2022 — post](https://x.com/therceman/status/1551096127017066501) — 24/07/2022 03:45 (America/Fortaleza)
- **718.** [@therceman — 24/07/2022 — post](https://x.com/therceman/status/1551096015595372546) — 24/07/2022 03:44 (America/Fortaleza)
- **719.** [@therceman — 11/07/2025 — post](https://x.com/therceman/status/1943558877049422324) — 11/07/2025 03:32 (America/Fortaleza)
- **720.** [@therceman — 30/06/2025 — post](https://x.com/therceman/status/1939753946127507671) — 30/06/2025 15:32 (America/Fortaleza)
- **721.** [@therceman — 28/06/2025 — post](https://x.com/therceman/status/1939058045599785298) — 28/06/2025 17:27 (America/Fortaleza)
- **722.** [@therceman — 26/06/2025 — post](https://x.com/therceman/status/1938335710806732896) — 26/06/2025 17:37 (America/Fortaleza)
- **723.** [@therceman — 30/06/2025 — post](https://x.com/therceman/status/1939544791450030111) — 30/06/2025 01:41 (America/Fortaleza)
- **724.** [@yogsec — 24/10/2026 — post](https://x.com/yogsec/status/2113883609446944844) — 24/10/2026 03:41 (America/Fortaleza)
- **725.** [@yogsec — 22/10/2026 — post](https://x.com/yogsec/status/2113160425860968800) — 22/10/2026 03:48 (America/Fortaleza)
- **726.** [@yogsec — 24/10/2026 — post](https://x.com/yogsec/status/2113902927446466580) — 24/10/2026 04:58 (America/Fortaleza)
- **727.** [@yogsec — 24/10/2026 — post](https://x.com/yogsec/status/2114068352083828851) — 24/10/2026 15:55 (America/Fortaleza)
- **728.** [@yogsec — 23/10/2026 — post](https://x.com/yogsec/status/2113602453723832823) — 23/10/2026 09:04 (America/Fortaleza)
- **729.** [@yogsec — 09/11/2026 — post](https://x.com/yogsec/status/2119650693212766213) — 09/11/2026 01:38 (America/Fortaleza)
- **730.** [@yogsec — 02/11/2026 — post](https://x.com/yogsec/status/2117297452751728763) — 02/11/2026 13:47 (America/Fortaleza)
- **731.** [@yogsec — 23/09/2026 — post](https://x.com/yogsec/status/2102786138788565466) — 23/09/2026 12:44 (America/Fortaleza)
- **732.** [@yogsec — 09/09/2026 — post](https://x.com/yogsec/status/2097532354508275866) — 09/09/2026 00:47 (America/Fortaleza)
- **733.** [@yogsec — 24/09/2026 — post](https://x.com/yogsec/status/2103283744031576190) — 24/09/2026 21:41 (America/Fortaleza)
- **734.** [@yogsec — 02/10/2026 — post](https://x.com/yogsec/status/2105866757902897539) — 02/10/2026 00:45 (America/Fortaleza)
- **735.** [@yogsec — 03/10/2026 — post](https://x.com/yogsec/status/2106457805591093560) — 03/10/2026 15:54 (America/Fortaleza)
- **736.** [@yogsec — 04/10/2026 — post](https://x.com/yogsec/status/2106653036152258909) — 04/10/2026 04:49 (America/Fortaleza)
- **737.** [@yogsec — 25/09/2026 — post](https://x.com/yogsec/status/2103507487563685943) — 25/09/2026 12:30 (America/Fortaleza)
- **738.** [@yogsec — 11/09/2026 — post](https://x.com/yogsec/status/2098332075489366426) — 11/09/2026 05:45 (America/Fortaleza)
- **739.** [@yogsec — 09/09/2026 — post](https://x.com/yogsec/status/2097590067070214484) — 09/09/2026 04:36 (America/Fortaleza)
- **740.** [@yogsec — 10/11/2026 — post](https://x.com/yogsec/status/2120214980796805463) — 10/11/2026 15:00 (America/Fortaleza)
- **741.** [@yogsec — 10/11/2026 — post](https://x.com/yogsec/status/2120204029540344260) — 10/11/2026 14:16 (America/Fortaleza)
- **742.** [@yogsec — 10/11/2026 — post](https://x.com/yogsec/status/2120197957899423812) — 10/11/2026 13:52 (America/Fortaleza)
- **743.** [@yogsec — 09/11/2026 — post](https://x.com/yogsec/status/2119976158792212745) — 09/11/2026 23:11 (America/Fortaleza)
- **744.** [@yogsec — 09/11/2026 — post](https://x.com/yogsec/status/2119841979085516970) — 09/11/2026 14:18 (America/Fortaleza)
- **745.** [@yogsec — 08/11/2026 — post](https://x.com/yogsec/status/2119358339188756702) — 08/11/2026 06:16 (America/Fortaleza)
- **746.** [@yogsec — 08/11/2026 — post](https://x.com/yogsec/status/2119303938662949317) — 08/11/2026 02:40 (America/Fortaleza)
- **747.** [@yogsec — 07/11/2026 — post](https://x.com/yogsec/status/2119074557525164147) — 07/11/2026 11:28 (America/Fortaleza)
- **748.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118281402655666450) — 05/11/2026 06:56 (America/Fortaleza)
- **749.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118280788676595899) — 05/11/2026 06:54 (America/Fortaleza)
- **750.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118241700644806903) — 05/11/2026 04:19 (America/Fortaleza)
- **751.** [@yogsec — 04/11/2026 — post](https://x.com/yogsec/status/2117999017389105267) — 04/11/2026 12:14 (America/Fortaleza)
- **752.** [@yogsec — 10/11/2026 — post](https://x.com/yogsec/status/2120214560691171441) — 10/11/2026 14:58 (America/Fortaleza)
- **753.** [@yogsec — 10/11/2026 — post](https://x.com/yogsec/status/2120214282470318475) — 10/11/2026 14:57 (America/Fortaleza)
- **754.** [@yogsec — 08/11/2026 — post](https://x.com/yogsec/status/2119302929525928118) — 08/11/2026 02:36 (America/Fortaleza)
- **755.** [@intigriti — 28/08/2024 — post](https://x.com/intigriti/status/1828720433744503283) — 28/08/2024 06:05 (America/Fortaleza)
- **756.** [@NitinGavhane_ — 02/10/2026 — post](https://x.com/NitinGavhane_/status/2105885188970647705) — 02/10/2026 01:58 (America/Fortaleza)
- **757.** [@NitinGavhane_ — 16/09/2026 — post](https://x.com/NitinGavhane_/status/2100322176541040955) — 16/09/2026 17:33 (America/Fortaleza)
- **758.** [@yogsec — 11/11/2026 — post](https://x.com/yogsec/status/2120483558951452896) — 11/11/2026 08:47 (America/Fortaleza)
- **759.** [@gustavorobertux — 11/11/2026 — post](https://x.com/gustavorobertux/status/2120516903642829215) — 11/11/2026 11:00 (America/Fortaleza)
- **760.** [@gustavorobertux — 10/11/2026 — post](https://x.com/gustavorobertux/status/2120154516066849234) — 10/11/2026 11:00 (America/Fortaleza)
- **761.** [@dd_pwnd — 10/11/2026 — post](https://x.com/dd_pwnd/status/2120115925948977399) — 10/11/2026 08:26 (America/Fortaleza)
- **762.** [@dd_pwnd — 09/11/2026 — post](https://x.com/dd_pwnd/status/2119970507302826010) — 09/11/2026 22:48 (America/Fortaleza)
- **763.** [@dd_pwnd — 09/11/2026 — post](https://x.com/dd_pwnd/status/2119818744822108315) — 09/11/2026 12:45 (America/Fortaleza)
- **764.** [@dd_pwnd — 08/11/2026 — post](https://x.com/dd_pwnd/status/2119482391731355673) — 08/11/2026 14:29 (America/Fortaleza)
- **765.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118240894357004415) — 05/11/2026 04:15 (America/Fortaleza)
- **766.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118239366539886720) — 05/11/2026 04:09 (America/Fortaleza)
- **767.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118238484800614662) — 05/11/2026 04:06 (America/Fortaleza)
- **768.** [@yogsec — 04/11/2026 — post](https://x.com/yogsec/status/2117884951719039235) — 04/11/2026 04:41 (America/Fortaleza)
- **769.** [@yogsec — 04/11/2026 — post](https://x.com/yogsec/status/2117870563314311650) — 04/11/2026 03:44 (America/Fortaleza)
- **770.** [@yogsec — 04/11/2026 — post](https://x.com/yogsec/status/2117862591406219278) — 04/11/2026 03:12 (America/Fortaleza)
- **771.** [@yogsec — 02/11/2026 — post](https://x.com/yogsec/status/2117157473157361740) — 02/11/2026 04:30 (America/Fortaleza)
- **772.** [@yogsec — 02/11/2026 — post](https://x.com/yogsec/status/2117198080579940763) — 02/11/2026 07:12 (America/Fortaleza)
- **773.** [@therceman — 12/12/2021 — post](https://x.com/therceman/status/1470148069501059089) — 12/12/2021 18:46 (America/Fortaleza)
- **774.** [@therceman — 06/12/2021 — post](https://x.com/therceman/status/1467876206020374530) — 06/12/2021 12:18 (America/Fortaleza)
- **775.** [@therceman — 26/11/2021 — post](https://x.com/therceman/status/1464348776227872774) — 26/11/2021 18:42 (America/Fortaleza)
- **776.** [@therceman — 26/11/2021 — post](https://x.com/therceman/status/1464165525131612190) — 26/11/2021 06:33 (America/Fortaleza)
- **777.** [@therceman — 24/11/2021 — post](https://x.com/therceman/status/1463604859228377108) — 24/11/2021 17:26 (America/Fortaleza)
- **778.** [@therceman — 28/11/2021 — post](https://x.com/therceman/status/1465057212573835273) — 28/11/2021 17:37 (America/Fortaleza)
- **779.** [@therceman — 01/12/2021 — post](https://x.com/therceman/status/1466158433024028673) — 01/12/2021 18:33 (America/Fortaleza)
- **780.** [@therceman — 23/11/2021 — post](https://x.com/therceman/status/1463271537449050120) — 23/11/2021 19:21 (America/Fortaleza)
- **781.** [@therceman — 18/09/2021 — post](https://x.com/therceman/status/1439292805181054976) — 18/09/2021 15:18 (America/Fortaleza)
- **782.** [@therceman — 04/09/2021 — post](https://x.com/therceman/status/1434217388044652545) — 04/09/2021 15:10 (America/Fortaleza)
- **783.** [@therceman — 29/05/2023 — post](https://x.com/therceman/status/1663280282206601216) — 29/05/2023 17:24 (America/Fortaleza)
- **784.** [@therceman — 16/01/2023 — post](https://x.com/therceman/status/1615066891386601472) — 16/01/2023 16:22 (America/Fortaleza)
- **785.** [@therceman — 16/10/2022 — post](https://x.com/therceman/status/1581577586496311296) — 16/10/2022 06:27 (America/Fortaleza)
- **786.** [@therceman — 26/06/2025 — post](https://x.com/therceman/status/1938084834640834799) — 26/06/2025 01:00 (America/Fortaleza)
- **787.** [@therceman — 25/06/2025 — post](https://x.com/therceman/status/1937732939782959257) — 25/06/2025 01:41 (America/Fortaleza)
- **788.** [@therceman — 02/07/2025 — post](https://x.com/therceman/status/1940272614746001541) — 02/07/2025 01:53 (America/Fortaleza)
- **789.** [@therceman — 03/12/2021 — post](https://x.com/therceman/status/1466913634538426368) — 03/12/2021 20:33 (America/Fortaleza)
- **790.** [@therceman — 10/12/2021 — post](https://x.com/therceman/status/1469311374958473220) — 10/12/2021 11:21 (America/Fortaleza)
- **791.** [@therceman — 14/12/2021 — post](https://x.com/therceman/status/1470768985302048774) — 14/12/2021 11:53 (America/Fortaleza)
- **792.** [@therceman — 03/09/2021 — post](https://x.com/therceman/status/1433687276991696902) — 03/09/2021 04:04 (America/Fortaleza)
- **793.** [@therceman — 07/09/2023 — post](https://x.com/therceman/status/1699731772794093922) — 07/09/2023 07:30 (America/Fortaleza)
- **794.** [@therceman — 12/05/2023 — post](https://x.com/therceman/status/1657001568443432963) — 12/05/2023 09:35 (America/Fortaleza)
- **795.** [@DiscSecurity — 30/09/2026 — post](https://x.com/DiscSecurity/status/2105328239530905688) — 30/09/2026 13:05 (America/Fortaleza)
- **796.** [@intigriti — 26/02/2025 — post](https://x.com/intigriti/status/1894690878117081130) — 26/02/2025 07:08 (America/Fortaleza)
- **797.** [@intigriti — 24/02/2025 — post](https://x.com/intigriti/status/1893964843364876678) — 24/02/2025 07:03 (America/Fortaleza)
- **798.** [@intigriti — 20/01/2025 — post](https://x.com/intigriti/status/1881282527391850766) — 20/01/2025 07:08 (America/Fortaleza)
- **799.** [@intigriti — 11/12/2024 — post](https://x.com/intigriti/status/1866787766085849146) — 11/12/2024 07:11 (America/Fortaleza)
- **800.** [@intigriti — 19/09/2024 — post](https://x.com/intigriti/status/1836693470066479493) — 19/09/2024 06:07 (America/Fortaleza)
- **801.** [@intigriti — 18/06/2024 — post](https://x.com/intigriti/status/1802992403684450710) — 18/06/2024 06:11 (America/Fortaleza)
- **802.** [@intigriti — 24/05/2024 — post](https://x.com/intigriti/status/1793933211199750236) — 24/05/2024 06:13 (America/Fortaleza)
- **803.** [@intigriti — 20/03/2023 — post](https://x.com/intigriti/status/1637804976704561152) — 20/03/2023 10:15 (America/Fortaleza)
- **804.** [@intigriti — 29/06/2020 — post](https://x.com/intigriti/status/1277580514535395328) — 29/06/2020 09:31 (America/Fortaleza)
- **805.** [@intigriti — 23/06/2020 — post](https://x.com/intigriti/status/1275425753455366144) — 23/06/2020 10:49 (America/Fortaleza)
- **806.** [@intigriti — 21/08/2021 — post](https://x.com/intigriti/status/1429045628080902144) — 21/08/2021 08:40 (America/Fortaleza)
- **807.** [@intigriti — 14/08/2021 — post](https://x.com/intigriti/status/1426508914112221186) — 14/08/2021 08:40 (America/Fortaleza)
- **808.** [@intigriti — 09/08/2021 — post](https://x.com/intigriti/status/1424698234904186884) — 09/08/2021 08:45 (America/Fortaleza)
- **809.** [@intigriti — 31/07/2021 — post](https://x.com/intigriti/status/1421435484950208513) — 31/07/2021 08:40 (America/Fortaleza)
- **810.** [@intigriti — 24/07/2021 — post](https://x.com/intigriti/status/1418900025518829578) — 24/07/2021 08:45 (America/Fortaleza)
- **811.** [@intigriti — 17/07/2021 — post](https://x.com/intigriti/status/1416363312296734720) — 17/07/2021 08:45 (America/Fortaleza)
- **812.** [@intigriti — 03/07/2021 — post](https://x.com/intigriti/status/1411287363112902656) — 03/07/2021 08:35 (America/Fortaleza)
- **813.** [@intigriti — 09/02/2021 — post](https://x.com/intigriti/status/1359128684775550980) — 09/02/2021 10:15 (America/Fortaleza)
- **814.** [@intigriti — 04/02/2021 — post](https://x.com/intigriti/status/1357320868301570049) — 04/02/2021 10:31 (America/Fortaleza)
- **815.** [@intigriti — 02/01/2021 — post](https://x.com/intigriti/status/1345354351288737793) — 02/01/2021 10:00 (America/Fortaleza)
- **816.** [@intigriti — 29/12/2020 — post](https://x.com/intigriti/status/1343907142470950913) — 29/12/2020 10:10 (America/Fortaleza)
- **817.** [@intigriti — 27/12/2020 — post](https://x.com/intigriti/status/1343183623009218560) — 27/12/2020 10:15 (America/Fortaleza)
- **818.** [@DanDeBot — 31/03/2026 — post](https://x.com/DanDeBot/status/2038873547083591801) — 31/03/2026 03:58 (America/Fortaleza)
- **819.** [@10Harshjoshi — 12/01/2019 — post](https://x.com/10Harshjoshi/status/1084051087059865600) — 12/01/2019 08:34 (America/Fortaleza)
- **820.** [@absshax — 25/07/2018 — post](https://x.com/absshax/status/1022020554491084801) — 25/07/2018 04:27 (America/Fortaleza)
- **821.** [@bhavukjain1 — 27/07/2018 — post](https://x.com/bhavukjain1/status/1022737295957549056) — 27/07/2018 03:55 (America/Fortaleza)
- **822.** [@albinowax — 23/10/2020 — post](https://x.com/albinowax/status/1319616269637791749) — 23/10/2020 09:26 (America/Fortaleza)
- **823.** [@yogsec — 06/09/2026 — post](https://x.com/yogsec/status/2096791207565566222) — 06/09/2026 23:42 (America/Fortaleza)
- **824.** [@Cybersapiens101 — 19/07/2023 — post](https://x.com/Cybersapiens101/status/1681576253806071808) — 19/07/2023 05:06 (America/Fortaleza)
- **825.** [@cametome006 — 13/05/2024 — post](https://x.com/cametome006/status/1790059353535385694) — 13/05/2024 13:39 (America/Fortaleza)
- **826.** [@Chetan_Biranje — 21/04/2026 — post](https://x.com/Chetan_Biranje/status/2046695906364506404) — 21/04/2026 18:01 (America/Fortaleza)
- **827.** [@CyberMehul — 09/11/2026 — post](https://x.com/CyberMehul/status/2119762426199495076) — 09/11/2026 09:02 (America/Fortaleza)
- **828.** [@ethical_h4ck3r_ — 25/10/2026 — post](https://x.com/ethical_h4ck3r_/status/2114473175476064318) — 25/10/2026 18:44 (America/Fortaleza)
- **829.** [@ethical_h4ck3r_ — 09/11/2026 — post](https://x.com/ethical_h4ck3r_/status/2119665332985999828) — 09/11/2026 02:36 (America/Fortaleza)
- **830.** [@lutfumertceylan — 23/06/2020 — post](https://x.com/lutfumertceylan/status/1275524919422582785) — 23/06/2020 17:23 (America/Fortaleza)
- **831.** [@m8sec — 16/10/2020 — post](https://x.com/m8sec/status/1317274416888373248) — 16/10/2020 22:21 (America/Fortaleza)
- **832.** [@malba0x — 16/07/2026 — post](https://x.com/malba0x/status/2077830116592198006) — 16/07/2026 15:57 (America/Fortaleza)
- **833.** [@Regala_ — 23/08/2018 — post](https://x.com/Regala_/status/1032563800405360640) — 23/08/2018 06:42 (America/Fortaleza)
- **834.** [@revealingimpact — 30/04/2020 — post](https://x.com/revealingimpact/status/1255946631834251266) — 30/04/2020 16:46 (America/Fortaleza)
- **835.** [@rootxvishal — 17/05/2026 — post](https://x.com/rootxvishal/status/2056005950667215059) — 17/05/2026 10:36 (America/Fortaleza)
- **836.** [@1024Cyber — 06/11/2026 — post](https://x.com/1024Cyber/status/2118738789791363188) — 06/11/2026 13:14 (America/Fortaleza)
- **837.** [@08hakr — 24/12/2023 — post](https://x.com/08hakr/status/1738764834823700823) — 24/12/2023 00:33 (America/Fortaleza)
- **838.** [@0xSabir — 23/12/2025 — post](https://x.com/0xSabir/status/2003567019116138868) — 23/12/2025 17:42 (America/Fortaleza)
- **839.** [@NetClinch — 27/05/2021 — post](https://x.com/NetClinch/status/1397939529328201738) — 27/05/2021 12:35 (America/Fortaleza)
- **840.** [@N008x — 25/06/2020 — post](https://x.com/N008x/status/1276325876821454848) — 25/06/2020 22:26 (America/Fortaleza)
- **841.** [@Omarzzu — 30/03/2023 — post](https://x.com/Omarzzu/status/1641521564226052097) — 30/03/2023 16:23 (America/Fortaleza)
- **842.** [@bountywriteups — 13/11/2024 — post](https://x.com/bountywriteups/status/1856565407362232674) — 13/11/2024 02:11 (America/Fortaleza)
- **843.** [@viehgroup — 10/06/2026 — post](https://x.com/viehgroup/status/2064721079307034780) — 10/06/2026 11:47 (America/Fortaleza)
- **844.** [@viehgroup — 30/01/2026 — post](https://x.com/viehgroup/status/2017196614696177920) — 30/01/2026 08:22 (America/Fortaleza)
- **845.** [@viehgroup — 03/07/2026 — post](https://x.com/viehgroup/status/2073019692474884534) — 03/07/2026 09:23 (America/Fortaleza)
- **846.** [@wildcard_sama — 18/03/2025 — post](https://x.com/wildcard_sama/status/1901982771263787012) — 18/03/2025 10:03 (America/Fortaleza)
- **847.** [@WllGates — 24/06/2024 — post](https://x.com/WllGates/status/1805174505528001009) — 24/06/2024 06:41 (America/Fortaleza)
- **848.** [@wtf_yodhha — 22/09/2026 — post](https://x.com/wtf_yodhha/status/2102300842401706194) — 22/09/2026 04:35 (America/Fortaleza)
- **849.** [@wtf_yodhha — 16/09/2026 — post](https://x.com/wtf_yodhha/status/2100307290146689428) — 16/09/2026 16:34 (America/Fortaleza)
- **850.** [@wtf_yodhha — 18/06/2025 — post](https://x.com/wtf_yodhha/status/1935287350269198772) — 18/06/2025 07:43 (America/Fortaleza)
- **851.** [@wtf_yodhha — 31/12/2023 — post](https://x.com/wtf_yodhha/status/1741534373797851465) — 31/12/2023 15:58 (America/Fortaleza)
- **852.** [@x0DevraZz — 05/11/2023 — post](https://x.com/x0DevraZz/status/1721009262447460360) — 05/11/2023 00:39 (America/Fortaleza)
- **853.** [@ThisIsDK999 — 27/06/2020 — post](https://x.com/ThisIsDK999/status/1276738526273507328) — 27/06/2020 01:45 (America/Fortaleza)
- **854.** [@ThisIsDK999 — 26/06/2020 — post](https://x.com/ThisIsDK999/status/1276434960241397761) — 26/06/2020 05:39 (America/Fortaleza)
- **855.** [@timboloman — 11/11/2026 — post](https://x.com/timboloman/status/2120509354399146021) — 11/11/2026 10:30 (America/Fortaleza)
- **856.** [@TobiunddasMoe — 26/06/2020 — post](https://x.com/TobiunddasMoe/status/1276579730993475584) — 26/06/2020 15:15 (America/Fortaleza)
- **857.** [@TobiunddasMoe — 25/06/2020 — post](https://x.com/TobiunddasMoe/status/1276217343073370113) — 25/06/2020 15:15 (America/Fortaleza)
- **858.** [@TobiunddasMoe — 24/06/2020 — post](https://x.com/TobiunddasMoe/status/1275854955396677638) — 24/06/2020 15:15 (America/Fortaleza)
- **859.** [@TobiunddasMoe — 23/06/2020 — post](https://x.com/TobiunddasMoe/status/1275492567539429378) — 23/06/2020 15:15 (America/Fortaleza)
- **860.** [@trbughunters — 27/06/2020 — post](https://x.com/trbughunters/status/1276851918946603013) — 27/06/2020 09:16 (America/Fortaleza)
- **861.** [@tweetrpersonal9 — 17/08/2018 — post](https://x.com/tweetrpersonal9/status/1030342176096497665) — 17/08/2018 03:34 (America/Fortaleza)
- **862.** [@V357163_C1PH3R — 17/08/2018 — post](https://x.com/V357163_C1PH3R/status/1030528051270963201) — 17/08/2018 15:53 (America/Fortaleza)
- **863.** [@uraniumhacker — 17/05/2020 — post](https://x.com/uraniumhacker/status/1262193407616679936) — 17/05/2020 22:28 (America/Fortaleza)
- **864.** [@Rhynorater — 30/11/2018 — post](https://x.com/Rhynorater/status/1068579684626165760) — 30/11/2018 15:57 (America/Fortaleza)
- **865.** [@yogsec — 02/11/2026 — post](https://x.com/yogsec/status/2117207759255200138) — 02/11/2026 07:50 (America/Fortaleza)
- **866.** [@whotfbunny — 08/10/2026 — post](https://x.com/whotfbunny/status/2108153102851539031) — 08/10/2026 08:10 (America/Fortaleza)
- **867.** [@viehgroup — 24/07/2026 — post](https://x.com/viehgroup/status/2080602869812654286) — 24/07/2026 07:35 (America/Fortaleza)
- **868.** [@therceman — 12/10/2023 — post](https://x.com/therceman/status/1712341847413006516) — 12/10/2023 02:38 (America/Fortaleza)
- **869.** [@insecrez — 18/04/2025 — post](https://x.com/insecrez/status/1913253689843978519) — 18/04/2025 12:30 (America/Fortaleza)
- **870.** [@insecrez — 29/04/2025 — post](https://x.com/insecrez/status/1917368300495069348) — 29/04/2025 21:00 (America/Fortaleza)
- **871.** [@insecrez — 30/04/2025 — post](https://x.com/insecrez/status/1917730690898223118) — 30/04/2025 21:00 (America/Fortaleza)
- **872.** [@insecrez — 28/04/2025 — post](https://x.com/insecrez/status/1917005921882148938) — 28/04/2025 21:00 (America/Fortaleza)
- **873.** [@Jayesh25 — 29/12/2023 — post](https://x.com/Jayesh25/status/1740661740897960240) — 29/12/2023 06:11 (America/Fortaleza)
- **874.** [@Jayesh25 — 21/12/2023 — post](https://x.com/Jayesh25/status/1737757871780094140) — 21/12/2023 05:52 (America/Fortaleza)
- **875.** [@Jayesh25 — 24/11/2023 — post](https://x.com/Jayesh25/status/1727971399141089668) — 24/11/2023 05:44 (America/Fortaleza)
- **876.** [@InonShkedy — 21/07/2021 — post](https://x.com/InonShkedy/status/1417708794566652229) — 21/07/2021 01:51 (America/Fortaleza)
- **877.** [@InonShkedy — 20/07/2021 — post](https://x.com/InonShkedy/status/1417333536852520978) — 20/07/2021 01:00 (America/Fortaleza)
- **878.** [@InonShkedy — 16/07/2021 — post](https://x.com/InonShkedy/status/1416007610562719744) — 16/07/2021 09:11 (America/Fortaleza)
- **879.** [@InonShkedy — 31/07/2021 — post](https://x.com/InonShkedy/status/1421471541427150851) — 31/07/2021 11:03 (America/Fortaleza)
- **880.** [@NitinGavhane_ — 07/08/2021 — post](https://x.com/NitinGavhane_/status/1424105654235525123) — 07/08/2021 17:30 (America/Fortaleza)
- **881.** [@NitinGavhane_ — 13/02/2021 — post](https://x.com/NitinGavhane_/status/1360430100089503746) — 13/02/2021 00:26 (America/Fortaleza)
- **882.** [@NitinGavhane_ — 11/12/2020 — post](https://x.com/NitinGavhane_/status/1337232459621048321) — 11/12/2020 00:07 (America/Fortaleza)
- **883.** [@proviesec — 30/11/2022 — post](https://x.com/proviesec/status/1597854199735144448) — 30/11/2022 04:25 (America/Fortaleza)
- **884.** [@pentesterhelper — 17/07/2025 — post](https://x.com/pentesterhelper/status/1945830880997490920) — 17/07/2025 10:00 (America/Fortaleza)
- **885.** [@PentesterLandEn — 15/05/2026 — post](https://x.com/PentesterLandEn/status/2055157694139453885) — 15/05/2026 02:25 (America/Fortaleza)
- **886.** [@persv_r — 10/11/2026 — post](https://x.com/persv_r/status/2120147255168729181) — 10/11/2026 10:31 (America/Fortaleza)
- **887.** [@Pethuraj — 15/05/2025 — post](https://x.com/Pethuraj/status/1923040772812685619) — 15/05/2025 12:40 (America/Fortaleza)
- **888.** [@PTsecurity_EN — 11/11/2026 — post](https://x.com/PTsecurity_EN/status/2120405160866259007) — 11/11/2026 03:36 (America/Fortaleza)
- **889.** [@r0bre — 25/06/2020 — post](https://x.com/r0bre/status/1276182032289353728) — 25/06/2020 12:54 (America/Fortaleza)
- **890.** [@LooseSecurity — 27/12/2018 — post](https://x.com/LooseSecurity/status/1078444928068390917) — 27/12/2018 21:18 (America/Fortaleza)
- **891.** [@LooseSecurity — 28/12/2018 — post](https://x.com/LooseSecurity/status/1078630347464679424) — 28/12/2018 09:34 (America/Fortaleza)
- **892.** [@LooseSecurity — 27/12/2018 — post](https://x.com/LooseSecurity/status/1078322810521640961) — 27/12/2018 13:12 (America/Fortaleza)
- **893.** [@LooseSecurity — 27/12/2018 — post](https://x.com/LooseSecurity/status/1078278986487205891) — 27/12/2018 10:18 (America/Fortaleza)
- **894.** [@LooseSecurity — 26/12/2018 — post](https://x.com/LooseSecurity/status/1077951493842583553) — 26/12/2018 12:37 (America/Fortaleza)
- **895.** [@cry__pto — 22/10/2020 — post](https://x.com/cry__pto/status/1319312347526320128) — 22/10/2020 13:19 (America/Fortaleza)
- **896.** [@m4ll0k — 26/06/2020 — post](https://x.com/m4ll0k/status/1276547958658523136) — 26/06/2020 13:08 (America/Fortaleza)
- **897.** [@Paresh_parmar1 — 30/07/2018 — post](https://x.com/Paresh_parmar1/status/1023966389546049536) — 30/07/2018 13:19 (America/Fortaleza)
- **898.** [@le4rner — 24/07/2018 — post](https://x.com/le4rner/status/1021614812143398912) — 24/07/2018 01:35 (America/Fortaleza)
- **899.** [@logicbomb_1 — 07/08/2018 — post](https://x.com/logicbomb_1/status/1026880097125654528) — 07/08/2018 14:17 (America/Fortaleza)
- **900.** [@kunalp94 — 14/08/2018 — post](https://x.com/kunalp94/status/1029245210524565505) — 14/08/2018 02:55 (America/Fortaleza)
- **901.** [@Zierax_x — 03/07/2025 — post](https://x.com/Zierax_x/status/1940923168379883909) — 03/07/2025 20:58 (America/Fortaleza)
- **902.** [@silentbronco — 27/06/2020 — post](https://x.com/silentbronco/status/1276941262843637761) — 27/06/2020 15:11 (America/Fortaleza)
- **903.** [@https_h4ck3r — 28/06/2020 — post](https://x.com/https_h4ck3r/status/1277183661629042689) — 28/06/2020 07:14 (America/Fortaleza)
- **904.** [@th3_d4rkninj4 — 23/06/2023 — post](https://x.com/th3_d4rkninj4/status/1672139906829910016) — 23/06/2023 04:09 (America/Fortaleza)
- **905.** [@th3_d4rkninj4 — 28/11/2022 — post](https://x.com/th3_d4rkninj4/status/1597412833636937728) — 28/11/2022 23:11 (America/Fortaleza)
- **906.** [@albinowax — 19/10/2023 — post](https://x.com/albinowax/status/1715084995692261806) — 19/10/2023 16:18 (America/Fortaleza)
- **907.** [@albinowax — 19/10/2023 — post](https://x.com/albinowax/status/1715005414645846459) — 19/10/2023 11:02 (America/Fortaleza)
- **908.** [@albinowax — 17/10/2023 — post](https://x.com/albinowax/status/1714219941467967823) — 17/10/2023 07:00 (America/Fortaleza)
- **909.** [@albinowax — 02/07/2020 — post](https://x.com/albinowax/status/1278655314057977857) — 02/07/2020 08:42 (America/Fortaleza)
- **910.** [@albinowax — 10/07/2020 — post](https://x.com/albinowax/status/1281636314924933125) — 10/07/2020 14:08 (America/Fortaleza)
- **911.** [@albinowax — 25/08/2020 — post](https://x.com/albinowax/status/1298259937865342976) — 25/08/2020 11:04 (America/Fortaleza)
- **912.** [@albinowax — 24/09/2020 — post](https://x.com/albinowax/status/1309097259934666763) — 24/09/2020 08:48 (America/Fortaleza)
- **913.** [@albinowax — 24/11/2020 — post](https://x.com/albinowax/status/1331208874154713092) — 24/11/2020 09:11 (America/Fortaleza)
- **914.** [@albinowax — 24/11/2020 — post](https://x.com/albinowax/status/1331197840794804224) — 24/11/2020 08:27 (America/Fortaleza)
- **915.** [@albinowax — 12/11/2020 — post](https://x.com/albinowax/status/1326978641083895811) — 12/11/2020 17:02 (America/Fortaleza)
- **916.** [@garethheyes — 22/12/2022 — post](https://x.com/garethheyes/status/1605911700347183106) — 22/12/2022 10:02 (America/Fortaleza)
- **917.** [@garethheyes — 23/12/2022 — post](https://x.com/garethheyes/status/1606307100212154368) — 23/12/2022 12:13 (America/Fortaleza)
- **918.** [@garethheyes — 23/12/2022 — post](https://x.com/garethheyes/status/1606309632531652610) — 23/12/2022 12:23 (America/Fortaleza)
- **919.** [@garethheyes — 20/12/2022 — post](https://x.com/garethheyes/status/1605191826595614721) — 20/12/2022 10:22 (America/Fortaleza)
- **920.** [@garethheyes — 20/12/2022 — post](https://x.com/garethheyes/status/1605226408619515904) — 20/12/2022 12:39 (America/Fortaleza)
- **921.** [@intigriti — 28/02/2025 — post](https://x.com/intigriti/status/1895415661179904228) — 28/02/2025 07:08 (America/Fortaleza)
- **922.** [@intigriti — 22/04/2026 — post](https://x.com/intigriti/status/2046878427479670855) — 22/04/2026 06:07 (America/Fortaleza)
- **923.** [@intigriti — 25/10/2022 — post](https://x.com/intigriti/status/1584872260699324416) — 25/10/2022 08:39 (America/Fortaleza)
- **924.** [@yogsec — 12/09/2026 — post](https://x.com/yogsec/status/2098831204959351021) — 12/09/2026 14:48 (America/Fortaleza)
- **925.** [@yogsec — 08/09/2026 — post](https://x.com/yogsec/status/2097328055706685471) — 08/09/2026 11:15 (America/Fortaleza)
- **926.** [@yogsec — 08/09/2026 — post](https://x.com/yogsec/status/2097197464835260451) — 08/09/2026 02:36 (America/Fortaleza)
- **927.** [@yogsec — 27/10/2026 — post](https://x.com/yogsec/status/2115065660393021831) — 27/10/2026 09:58 (America/Fortaleza)
- **928.** [@yogsec — 21/10/2026 — post](https://x.com/yogsec/status/2112979122318438793) — 21/10/2026 15:47 (America/Fortaleza)
- **929.** [@yogsec — 15/10/2026 — post](https://x.com/yogsec/status/2110761290339950961) — 15/10/2026 12:54 (America/Fortaleza)
- **930.** [@yogsec — 30/09/2026 — post](https://x.com/yogsec/status/2105221261576290326) — 30/09/2026 06:00 (America/Fortaleza)
- **931.** [@yogsec — 25/10/2026 — post](https://x.com/yogsec/status/2114393250874429682) — 25/10/2026 13:26 (America/Fortaleza)
- **932.** [@yogsec — 14/10/2026 — post](https://x.com/yogsec/status/2110410316907684047) — 14/10/2026 13:40 (America/Fortaleza)
- **933.** [@yogsec — 29/10/2026 — post](https://x.com/yogsec/status/2115714542680613206) — 29/10/2026 04:57 (America/Fortaleza)
- **934.** [@yogsec — 23/10/2026 — post](https://x.com/yogsec/status/2113643661821149274) — 23/10/2026 11:48 (America/Fortaleza)
- **935.** [@yogsec — 25/10/2026 — post](https://x.com/yogsec/status/2114425258673639540) — 25/10/2026 15:34 (America/Fortaleza)
- **936.** [@yogsec — 07/09/2026 — post](https://x.com/yogsec/status/2096966394143486003) — 07/09/2026 11:18 (America/Fortaleza)
- **937.** [@yogsec — 31/10/2026 — post](https://x.com/yogsec/status/2116501051910328558) — 31/10/2026 09:02 (America/Fortaleza)
- **938.** [@yogsec — 07/09/2026 — post](https://x.com/yogsec/status/2096812225659072728) — 07/09/2026 01:06 (America/Fortaleza)
- **939.** [@Zerodaylabowner — 07/11/2026 — post](https://x.com/Zerodaylabowner/status/2118989500843958519) — 07/11/2026 05:50 (America/Fortaleza)
- **940.** [@Zerodaylabowner — 01/11/2026 — post](https://x.com/Zerodaylabowner/status/2116776539488461173) — 01/11/2026 03:17 (America/Fortaleza)
- **941.** [@intigriti — 31/10/2026 — post](https://x.com/intigriti/status/2116472253806194933) — 31/10/2026 07:08 (America/Fortaleza)
- **942.** [@theagenticdaily — 09/11/2026 — post](https://x.com/theagenticdaily/status/2119891952208622009) — 09/11/2026 17:36 (America/Fortaleza)
- **943.** [@Swartz068 — 09/11/2026 — post](https://x.com/Swartz068/status/2119741257019003208) — 09/11/2026 07:37 (America/Fortaleza)
- **944.** [@SYNTAXERRORBA — 07/08/2018 — post](https://x.com/SYNTAXERRORBA/status/1026913298653044738) — 07/08/2018 16:29 (America/Fortaleza)
- **945.** [@tampe125 — 09/08/2018 — post](https://x.com/tampe125/status/1027482992934043648) — 09/08/2018 06:13 (America/Fortaleza)
- **946.** [@tampe125 — 31/07/2018 — post](https://x.com/tampe125/status/1024224606385844224) — 31/07/2018 06:25 (America/Fortaleza)
- **947.** [@haythemb48 — 11/11/2026 — post](https://x.com/haythemb48/status/2120581197780640191) — 11/11/2026 15:15 (America/Fortaleza)
- **948.** [@m359ah — 28/11/2022 — post](https://x.com/m359ah/status/1597320523671035904) — 28/11/2022 17:04 (America/Fortaleza)
- **949.** [@paramdhagia — 29/11/2022 — post](https://x.com/paramdhagia/status/1597626314839969792) — 29/11/2022 13:19 (America/Fortaleza)
- **950.** [@m10x_de — 11/02/2024 — post](https://x.com/m10x_de/status/1756659434707701762) — 11/02/2024 09:40 (America/Fortaleza)
- **951.** [@c0dejump — 24/06/2020 — post](https://x.com/c0dejump/status/1275761228095291392) — 24/06/2020 09:02 (America/Fortaleza)
- **952.** [@daoud_youssef — 28/06/2020 — post](https://x.com/daoud_youssef/status/1277368350071455744) — 28/06/2020 19:28 (America/Fortaleza)
- **953.** [@awareseven — 29/06/2020 — post](https://x.com/awareseven/status/1277514641329885185) — 29/06/2020 05:10 (America/Fortaleza)
- **954.** [@awareseven — 24/06/2020 — post](https://x.com/awareseven/status/1275673528776491011) — 24/06/2020 03:14 (America/Fortaleza)
- **955.** [@awareseven — 23/06/2020 — post](https://x.com/awareseven/status/1275426497797521409) — 23/06/2020 10:52 (America/Fortaleza)
- **956.** [@awareseven — 25/06/2020 — post](https://x.com/awareseven/status/1276113659878612992) — 25/06/2020 08:23 (America/Fortaleza)
- **957.** [@Fatnass1F1ras — 28/06/2020 — post](https://x.com/Fatnass1F1ras/status/1277200600753672192) — 28/06/2020 08:22 (America/Fortaleza)
- **958.** [@rapiddns — 25/06/2020 — post](https://x.com/rapiddns/status/1276087006792040448) — 25/06/2020 06:37 (America/Fortaleza)
- **959.** [@ravimahile — 28/12/2021 — post](https://x.com/ravimahile/status/1475895732813115402) — 28/12/2021 15:25 (America/Fortaleza)
- **960.** [@zarcolio — 28/06/2020 — post](https://x.com/zarcolio/status/1277347410059149313) — 28/06/2020 18:05 (America/Fortaleza)
- **961.** [@zarcolio — 23/06/2020 — post](https://x.com/zarcolio/status/1275526504055820291) — 23/06/2020 17:29 (America/Fortaleza)
- **962.** [@hackersden_ — 16/04/2022 — post](https://x.com/hackersden_/status/1515231923366338566) — 16/04/2022 04:33 (America/Fortaleza)
- **963.** [@vivek_vermaa — 11/03/2022 — post](https://x.com/vivek_vermaa/status/1502176585817804801) — 11/03/2022 03:56 (America/Fortaleza)
- **964.** [@yogsec — 08/11/2026 — post](https://x.com/yogsec/status/2119401121508720887) — 08/11/2026 09:06 (America/Fortaleza)
- **965.** [@yogsec — 08/11/2026 — post](https://x.com/yogsec/status/2119392846516027599) — 08/11/2026 08:33 (America/Fortaleza)
- **966.** [@yogsec — 08/11/2026 — post](https://x.com/yogsec/status/2119303561058349190) — 08/11/2026 02:38 (America/Fortaleza)
- **967.** [@yogsec — 08/11/2026 — post](https://x.com/yogsec/status/2119279437858677141) — 08/11/2026 01:02 (America/Fortaleza)
- **968.** [@yogsec — 07/11/2026 — post](https://x.com/yogsec/status/2119082332636479516) — 07/11/2026 11:59 (America/Fortaleza)
- **969.** [@yogsec — 07/11/2026 — post](https://x.com/yogsec/status/2118987967511351790) — 07/11/2026 05:44 (America/Fortaleza)
- **970.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118514436613013785) — 05/11/2026 22:22 (America/Fortaleza)
- **971.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118514134434316482) — 05/11/2026 22:21 (America/Fortaleza)
- **972.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118423714006282561) — 05/11/2026 16:22 (America/Fortaleza)
- **973.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118423090845933944) — 05/11/2026 16:19 (America/Fortaleza)
- **974.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118422682811408618) — 05/11/2026 16:18 (America/Fortaleza)
- **975.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118421999559270714) — 05/11/2026 16:15 (America/Fortaleza)
- **976.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118350349753065600) — 05/11/2026 11:30 (America/Fortaleza)
- **977.** [@yogsec — 03/11/2026 — post](https://x.com/yogsec/status/2117652438971040064) — 03/11/2026 13:17 (America/Fortaleza)
- **978.** [@yogsec — 03/11/2026 — post](https://x.com/yogsec/status/2117651820491485243) — 03/11/2026 13:15 (America/Fortaleza)
- **979.** [@yogsec — 02/11/2026 — post](https://x.com/yogsec/status/2117089496793768174) — 02/11/2026 00:00 (America/Fortaleza)
- **980.** [@yogsec — 27/10/2026 — post](https://x.com/yogsec/status/2115122230523040189) — 27/10/2026 13:43 (America/Fortaleza)
- **981.** [@yogsec — 27/10/2026 — post](https://x.com/yogsec/status/2114963742253527055) — 27/10/2026 03:13 (America/Fortaleza)
- **982.** [@yogsec — 26/10/2026 — post](https://x.com/yogsec/status/2114629369151021324) — 26/10/2026 05:05 (America/Fortaleza)
- **983.** [@yogsec — 19/10/2026 — post](https://x.com/yogsec/status/2112174478264524848) — 19/10/2026 10:30 (America/Fortaleza)
- **984.** [@yogsec — 18/10/2026 — post](https://x.com/yogsec/status/2111732970511912975) — 18/10/2026 05:15 (America/Fortaleza)
- **985.** [@yogsec — 17/10/2026 — post](https://x.com/yogsec/status/2111320940479238613) — 17/10/2026 01:58 (America/Fortaleza)
- **986.** [@yogsec — 16/10/2026 — post](https://x.com/yogsec/status/2111266152626467037) — 16/10/2026 22:20 (America/Fortaleza)
- **987.** [@yogsec — 16/10/2026 — post](https://x.com/yogsec/status/2111086340150575173) — 16/10/2026 10:26 (America/Fortaleza)
- **988.** [@yogsec — 15/10/2026 — post](https://x.com/yogsec/status/2110845801203454331) — 15/10/2026 18:30 (America/Fortaleza)
- **989.** [@whotfbunny — 10/07/2026 — post](https://x.com/whotfbunny/status/2075652996382540245) — 10/07/2026 15:46 (America/Fortaleza)
- **990.** [@uraniumhacker — 19/04/2018 — post](https://x.com/uraniumhacker/status/987036977009541120) — 19/04/2018 15:35 (America/Fortaleza)
- **991.** [@unknown0x3a — 25/05/2026 — post](https://x.com/unknown0x3a/status/2058799949953806578) — 25/05/2026 03:38 (America/Fortaleza)
- **992.** [@tyrion4O4 — 08/11/2026 — post](https://x.com/tyrion4O4/status/2119502257230315687) — 08/11/2026 15:48 (America/Fortaleza)
- **993.** [@bountywriteups — 11/11/2026 — post](https://x.com/bountywriteups/status/2120428500855488780) — 11/11/2026 05:08 (America/Fortaleza)
- **994.** [@bugbountywizard — 09/11/2026 — post](https://x.com/bugbountywizard/status/2119874154547851661) — 09/11/2026 16:25 (America/Fortaleza)
- **995.** [@bugbountywizard — 09/11/2026 — post](https://x.com/bugbountywizard/status/2119714480305426618) — 09/11/2026 05:51 (America/Fortaleza)
- **996.** [@bugbountywizard — 09/11/2026 — post](https://x.com/bugbountywizard/status/2119987114943340563) — 09/11/2026 23:54 (America/Fortaleza)
- **997.** [@bugbountywizard — 11/11/2026 — post](https://x.com/bugbountywizard/status/2120449791503302928) — 11/11/2026 06:33 (America/Fortaleza)
- **998.** [@bugbountywizard — 25/05/2026 — post](https://x.com/bugbountywizard/status/2059099132913234067) — 25/05/2026 23:27 (America/Fortaleza)
- **999.** [@bugbountywizard — 25/05/2026 — post](https://x.com/bugbountywizard/status/2058828347208331465) — 25/05/2026 05:31 (America/Fortaleza)
- **1000.** [@bugbountywizard — 30/05/2026 — post](https://x.com/bugbountywizard/status/2060738518792695873) — 30/05/2026 12:02 (America/Fortaleza)

---

## Contagem das fontes deste volume

- Dicas: **300** (701–1000)
- Posts únicos do X citados: **295**
- Autores únicos citados: **94**
- Fichas com reuso transparente de um post já citado neste volume: 701, 702, 703, 704, 705, 706, 709, 710
- Autores (ordem alfabética): @08hakr, @0xSabir, @1024Cyber, @10Harshjoshi, @5ht0n, @absshax, @albinowax, @awareseven, @AwsSecDigest, @bhavukjain1, @bountywriteups, @bugbountywizard, @c0dejump, @cametome006, @capythoughts, @Chetan_Biranje, @cristian_le0, @cry__pto, @CyberMehul, @Cybersapiens101, @DanDeBot, @daoud_youssef, @dd_pwnd, @DiscSecurity, @ethical_h4ck3r_, @Fatnass1F1ras, @garethheyes, @gustavorobertux, @hackersden_, @haythemb48, @https_h4ck3r, @InonShkedy, @insecrez, @intigriti, @Jayesh25, @JohnH4X00R, @kunalp94, @le4rner, @logicbomb_1, @LooseSecurity, @lutfumertceylan, @m10x_de, @m359ah, @m4ll0k, @m8sec, @malba0x, @N008x, @NetClinch, @NitinGavhane_, @Omarzzu, @paramdhagia, @Paresh_parmar1, @pentesterhelper, @PentesterLandEn, @persv_r, @Pethuraj, @proviesec, @PTsecurity_EN, @r0bre, @rapiddns, @ravimahile, @Regala_, @revealingimpact, @Rhynorater, @rootxvishal, @silentbronco, @Swartz068, @SYNTAXERRORBA, @tampe125, @th3_d4rkninj4, @theagenticdaily, @therceman, @ThisIsDK999, @timboloman, @TobiunddasMoe, @trbughunters, @tweetrpersonal9, @tyrion4O4, @unknown0x3a, @uraniumhacker, @V357163_C1PH3R, @viehgroup, @vivek_vermaa, @whotfbunny, @wildcard_sama, @WllGates, @wtf_yodhha, @x0DevraZz, @xclow3n, @yogsec, @zarcolio, @zer0ne44, @Zerodaylabowner, @Zierax_x

Fim do volume 701–1000. Total acumulado validado: 500/1000 (100 originais + 100 no volume 101–200 + 100 no 201–300 + 100 no 301–400 + 100 neste). Faltam 500. Produzido em 11 de novembro de 2026 (America/Fortaleza) a partir de leituras públicas no X, sem publicar, curtir, seguir ou contatar nenhuma conta.
