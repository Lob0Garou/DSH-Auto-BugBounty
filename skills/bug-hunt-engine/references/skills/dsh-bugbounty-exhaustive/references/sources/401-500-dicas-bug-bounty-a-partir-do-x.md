# 100 dicas de bug bounty a partir do X — volume 401–500

**Continuação do guia prático para hunters em HackerOne e Bugcrowd**

Pesquisa pública no X compilada em 9 de novembro de 2026 (America/Fortaleza).  
Texto em português brasileiro. Este volume acrescenta as fichas **401 a 500**. É um volume completo e novo; não substitui os anteriores.

O original permanece em `/workspace/100-dicas-bug-bounty-a-partir-do-x.pdf` e `.md` (não alterado).

---

## Aviso de escopo e uso autorizado (vale para todas as fichas deste volume)

Teste **somente** alvos com autorização explícita: programas de bug bounty ou VDP, laboratórios oficiais e aplicações suas. Escopo inclui operações, dados, intensidade, ferramentas e uso de IA. Exemplos são hipotéticos e usam contas, canários e dados que o hunter controla. Este guia **não** recomenda exfiltrar segredos, manter persistência, evadir WAF de borda ou limites como objetivo abusivo, nem causar impacto destrutivo. Testes de sanitizer e de contexto XSS do próprio app, com canário e evidência mínima, entram quando o post os sustenta. Técnicas dual-use (SSRF, command injection, SAML, LDAP) pedem evidência mínima e limpeza. Relatos no X não são prova universal.

A orientação ética global está aqui para não repetir o mesmo parágrafo em cada ficha.

---

## Como este volume foi feito

- **Origem:** leituras públicas no X (`search_posts_all`), com paginação: garethheyes/BRuteLogic/albinowax/terjanq; API tips InonShkedy/Traceable; Renwa Electron/cadeias; triagem CJ/DMARC; GraphQL batch OTP; WS Origin/CSWSH.
- **Deduplicação:** cada ficha varia mecanismo, hipótese, procedimento de evidência, contexto material ou uma decisão metodológica real em relação às 001–300 e às irmãs deste volume. Não é reformulação nem combinação artificial vetor×endpoint.
- **Autores:** 24 autores distintos neste volume (garethheyes, InonShkedy/traceableai, RenwaX23, terjanq, albinowax, BRuteLogic, d0nutptr, LiveOverflow e outros).
- **Posts:** 100 URLs únicas para 100 fichas. Fichas que compartilham um post o declaram (um tweet com várias teses independentes).
- **Fontes mais finas:** alguns posts (sobretudo roundups de write-ups) nomeiam a classe e apontam um artigo; o resumo fiel para no texto visível e a elaboração é do guia.
- **Imagens:** conteúdo técnico que existia só em card/imagem não foi inventado.
- **Sem testes em alvos reais, sem publicação, likes ou follows.**

---

## O que este volume acrescenta (leitura rápida)

Se você já leu as 001–400, priorize aqui:

1. **HTML injection / DOM clobbering / XSS de cliente (garethheyes, insertScript, terjanq):** clobber de `document.cookie` via `<object>` (456); payload blind XSS multi-contexto + Collaborator (457); React e `dangerouslySetInnerHTML` (458); XSS residual vs refresh token após o patch (459); impacto por host com credencial e duplicata por patch único (460); XSS só no login + logout CSRF + janela autenticada (461); cadeias e gadgets adicionais nas 426–455.
2. **API AuthZ / BOLA / mass assignment (InonShkedy, Traceable):** pinning iOS+Android+builds antigos antes de RE (470); GUID vs ID numérico (471); wrap array/JSON/ID duplicado/wildcard (472); Authorization header ⇒ CSRF N/A (473); MA via GET completo, não chute (474); shortlist de features quentes (475); rate limit off em non-prod (476); PII BE cru + FE filter e EPs irmãos (477); estáticos fora do AuthZ (478); sibling domains mesma API (479); MA bypass de senha atual (480); feature de nicho (481); IDs em body/header primeiro (482); versões antigas v3→v1 (483); múltiplos AuthN (484); BOLA como prioridade estratégica (485); LFI→whitebox (486); curiosidade nas correlações da API (487); BFLA ≠ IDOR (488).
3. **Electron, cadeias e interação (Renwa):** OR→`file://` no Electron (489); encadear lows (490); drag-drop/copy-paste XSS (491).
4. **Triagem CJ / e-mail DNS:** CJ só com impacto (492); saturação de CJ/DMARC de fim de semana (493); DMARC ausente não paga (494); não cobrar SPF fora da plataforma (495); headers/TLS/DMARC tipicamente OOS (496); One-tap como paradigma de CJ com impacto (500).
5. **2FA backup, GraphQL batch, WebSocket:** abuso de backup codes (497); batch GraphQL de OTP (498); CSWSH via Origin no handshake (499).
6. **Auditoria semântica 401–469:** 69/69 KEEP_DISTINCT vs 001–400; tip 416 enriquecida; rascunhos 401–469 promovidos a volume após fecho 470–500.


---

## Sumário

### Programas, escopo e autorização

- [412. Se os melhores hunters param de enviar, o programa falhou em algum lugar — e tratamento justo pesa mais que o tamanho do bounty](#-412-se os melhores hunters param de enviar, o programa falhou em algum lugar — e tratamento justo pesa mais que o tamanho do bounty)
- [413. Reportar num programa de bug bounty não é imunidade jurídica automática — leia os limites legais e a policy](#-413-reportar num programa de bug bounty não é imunidade jurídica automática — leia os limites legais e a policy)
- [416. Para achar VDP/BB próprios, busque inurl:bug-bounty excluindo as plataformas e sites de notícia — não só a frase 'vulnerability disclosure program'](#-416-para achar vdp/bb próprios, busque inurl:bug-bounty excluindo as plataformas e sites de notícia — não só a frase 'vulnerability disclosure program')
- [450. Bug bounty não é a mesma coisa que vulnerability disclosure: lista que paga ≠ lista que só recebe relatos](#-450-bug bounty não é a mesma coisa que vulnerability disclosure: lista que paga ≠ lista que só recebe relatos)
- [453. VDPs são essenciais e devem existir — mas gamificados à parte do bounty; empresa que pode pagar bounty e não paga, num certo tamanho, falha com o ecossistema](#-453-vdps são essenciais e devem existir — mas gamificados à parte do bounty; empresa que pode pagar bounty e não paga, num certo tamanho, falha com o ecossistema)
- [464. Programas menores costumam ter escopo maior — e por isso aceitam mais achados de severidade baixa](#-464-programas menores costumam ter escopo maior — e por isso aceitam mais achados de severidade baixa)

### Reconhecimento e superfície

- [409. A API CDX do Wayback lista URLs históricas 200 daquele host — inventário que o site: no Google não mostra](#-409-a api cdx do wayback lista urls históricas 200 daquele host — inventário que o site: no google não mostra)
- [419. No Wayback, além das tools que extraem endpoints, abra as páginas e procure 'var xyz =' — parâmetros que o scraper não lê](#-419-no wayback, além das tools que extraem endpoints, abra as páginas e procure 'var xyz =' — parâmetros que o scraper não lê)
- [427. Revise o JavaScript inline da página ao vivo — não só os arquivos .js](#-427-revise o javascript inline da página ao vivo — não só os arquivos .js)
- [449. Importar e exportar são as minas de ouro dos programas de bug bounty](#-449-importar e exportar são as minas de ouro dos programas de bug bounty)
- [465. LinkFinder no JavaScript extraído melhora a caçada: endpoints que a UI não mostra](#-465-linkfinder no javascript extraído melhora a caçada: endpoints que a ui não mostra)

### Metodologia manual

- [417. Use o site como um usuário comum antes (ou em vez) de só disparar recon e fuzz — o difícil costuma ser obter acesso válido a áreas ricas](#-417-use o site como um usuário comum antes (ou em vez) de só disparar recon e fuzz — o difícil costuma ser obter acesso válido a áreas ricas)
- [418. Não cace um tipo de bug: ataque a feature e deixe ela sugerir o teste (reflexão→XSS/SSTI, id→IDOR, recurso pago→lógica)](#-418-não cace um tipo de bug: ataque a feature e deixe ela sugerir o teste (reflexão→xss/ssti, id→idor, recurso pago→lógica))
- [428. Não fixe um subdomínio e uma classe de bug: entenda a feature (reflexão, SSO, pedidos externos)](#-428-não fixe um subdomínio e uma classe de bug: entenda a feature (reflexão, sso, pedidos externos))
- [452. A dica subestimada: 'trave' no alvo — documente na fila e ouça material sobre ele enquanto faz outra coisa](#-452-a dica subestimada: 'trave' no alvo — documente na fila e ouça material sobre ele enquanto faz outra coisa)
- [454. Pare de varrer programas: pesquise um. Se o seu bot de IA achou, alguém com mais tokens achou antes — isso é duplicata](#-454-pare de varrer programas: pesquise um. se o seu bot de ia achou, alguém com mais tokens achou antes — isso é duplicata)

### Metodologia e inventário

- [475. Features que mais tendem a quebrar: user mgmt de org, export CSV/HTML/PDF, dashboards, sub-users e object sharing](#-475-features que mais tendem a quebrar: user mgmt de org, export csv/html/pdf, dashboards, sub-users e object sharing)
- [479. Travou no pentest de API? Expanda para sub/sibling domains — mesma API, outra config/versão](#-479-travou no pentest de api? expanda para sub/sibling domains — mesma api, outra config/versão)
- [481. Nicho pouco usado (ex. upload_christmas_voice_greeting) costuma ter menos revisão de segurança que a API principal](#-481-nicho pouco usado (ex. upload_christmas_voice_greeting) costuma ter menos revisão de segurança que a api principal)
- [483. Versões antigas da API (v3→v1) costumam ter menos controles — aproveite a previsibilidade REST](#-483-versões antigas da api (v3→v1) costumam ter menos controles — aproveite a previsibilidade rest)

### Metodologia e evidência

- [486. Download arbitrário de ficheiros → mude para whitebox: decompile DLL/JAR e leia o código](#-486-download arbitrário de ficheiros → mude para whitebox: decompile dll/jar e leia o código)
- [487. APIs expõem a implementação: seja curioso com users, roles, resources e correlações nas respostas](#-487-apis expõem a implementação: seja curioso com users, roles, resources e correlações nas respostas)

### Auth, authZ e IDOR

- [415. Se já existe um IDOR divulgado naquele alvo, quase sempre existem irmãos — leia o público e procure o mesmo padrão noutro objeto](#-415-se já existe um idor divulgado naquele alvo, quase sempre existem irmãos — leia o público e procure o mesmo padrão noutro objeto)
- [446. Request smuggling pode subir a severidade de um IDOR que, sozinho, seria inofensivo](#-446-request smuggling pode subir a severidade de um idor que, sozinho, seria inofensivo)

### Controle de acesso e IDOR

- [471. BOLA com GUID: ainda assim tente um ID numérico — o AuthZ às vezes aceita os dois e o número é enumerável](#-471-bola com guid: ainda assim tente um id numérico — o authz às vezes aceita os dois e o número é enumerável)
- [472. Bypass de AuthZ em BOLA: wrap em array, wrap JSON, ID duplicado na URL e wildcard](#-472-bypass de authz em bola: wrap em array, wrap json, id duplicado na url e wildcard)
- [478. Recursos estáticos (foto/vídeo) no IIS/Apache frequentemente fogem do AuthZ da aplicação](#-478-recursos estáticos (foto/vídeo) no iis/apache frequentemente fogem do authz da aplicação)
- [482. IDs no body/header tendem a ser mais vulneráveis a BOLA que IDs na URL — priorize-os](#-482-ids no body/header tendem a ser mais vulneráveis a bola que ids na url — priorize-os)
- [485. BOLA/IDOR é a 'epidemia' atual das APIs — priorize-o como SQLi foi priorizado há uma década](#-485-bola/idor é a 'epidemia' atual das apis — priorize-o como sqli foi priorizado há uma década)
- [488. Funcionário com acesso a contratos por desenho: é BFLA/função, não IDOR de objeto](#-488-funcionário com acesso a contratos por desenho: é bfla/função, não idor de objeto)

### APIs e GraphQL

- [406. Clojure/HoneySQL e Transit (application/transit+json) tratam palavras-chave que o JSON comum não carrega — outro content-type, outro parser](#-406-clojure/honeysql e transit (application/transit+json) tratam palavras-chave que o json comum não carrega — outro content-type, outro parser)
- [407. Confusão de parser no path da API: ; # ? e null (%3B %23 %3F %00) + sufixo .json/.js/.html podem mudar quem autoriza](#-407-confusão de parser no path da api: ; # ? e null (%3b %23 %3f %00) + sufixo .json/.js/.html podem mudar quem autoriza)
- [410. HoneySQL (Clojure): um campo JSON que deveria ser número, enviado como mapa com a chave :raw, vira SQL literal](#-410-honeysql (clojure): um campo json que deveria ser número, enviado como mapa com a chave :raw, vira sql literal)
- [441. Prototype pollution server-side dá para detectar em caixa-preta sem derrubar o processo Node](#-441-prototype pollution server-side dá para detectar em caixa-preta sem derrubar o processo node)
- [447. Um request smuggling de baixo impacto pode ser a peça que completa uma cadeia de XXE](#-447-um request smuggling de baixo impacto pode ser a peça que completa uma cadeia de xxe)

### GraphQL e API

- [498. Backend GraphQL: batch de milhares de OTP num único request para burlar limite por pedido](#-498-backend graphql: batch de milhares de otp num único request para burlar limite por pedido)

### Lógica de negócio, pagamentos e estados

- [424. Botões de compartilhar em redes: o parâmetro de URL (como &u=) pode virar open redirect de social preview — teste trocando o destino](#-424-botões de compartilhar em redes: o parâmetro de url (como &u=) pode virar open redirect de social preview — teste trocando o destino)
- [425. Cartões sandbox: não use só a lista oficial (PayPal e similares) — ela costuma estar no filtro; outros PANs de teste ainda passam](#-425-cartões sandbox: não use só a lista oficial (paypal e similares) — ela costuma estar no filtro; outros pans de teste ainda passam)
- [451. Desconto de aniversário em gift card, repetido e reciclado, pode virar dinheiro infinito — no laboratório, com o seu dinheiro](#-451-desconto de aniversário em gift card, repetido e reciclado, pode virar dinheiro infinito — no laboratório, com o seu dinheiro)

### Lógica de negócio e mass assignment

- [474. Mass assignment: não chute propriedades — ache um GET que já as devolve todas](#-474-mass assignment: não chute propriedades — ache um get que já as devolve todas)
- [480. Mass assignment para pular 'senha atual': o PUT /update_user aceita password sem o POST /rest_pass](#-480-mass assignment para pular 'senha atual': o put /update_user aceita password sem o post /rest_pass)

### Autenticação e rate limit

- [476. AuthN em produção costuma ter anti-brute; em non-prod o rate limit frequentemente está desligado — teste o ambiente autorizado](#-476-authn em produção costuma ter anti-brute; em non-prod o rate limit frequentemente está desligado — teste o ambiente autorizado)
- [484. Nunca assuma um único AuthN: teste /mobile/login, /v3/login, /magic_link e irmãos](#-484-nunca assuma um único authn: teste /mobile/login, /v3/login, /magic_link e irmãos)

### Sessão, OAuth e ATO

- [408. Substituição de grant_type pode desligar o MFA (preso só ao fluxo do browser); a presença de password grant já é achado](#-408-substituição de grant_type pode desligar o mfa (preso só ao fluxo do browser); a presença de password grant já é achado)
- [459. Corrigir o XSS não invalida o token que o XSS poderia ter levado — sobretudo um refresh token](#-459-corrigir o xss não invalida o token que o xss poderia ter levado — sobretudo um refresh token)
- [473. API só com Authorization header (sem cookie): CSRF fica fora do jogo por desenho](#-473-api só com authorization header (sem cookie): csrf fica fora do jogo por desenho)
- [497. Backup codes de 2FA: peça a geração e veja se vazam códigos válidos; explore outros abusos do fluxo](#-497-backup codes de 2fa: peça a geração e veja se vazam códigos válidos; explore outros abusos do fluxo)

### XSS e cliente

- [401. RPO (relative path overwrite) ainda produz XSS em programas atuais — não é só coisa de browser antigo](#-401-rpo (relative path overwrite) ainda produz xss em programas atuais — não é só coisa de browser antigo)
- [420. O desktop filtrou o XSS; a API mobile (ou o app que fala com ela) pode não filtrar o mesmo campo](#-420-o desktop filtrou o xss; a api mobile (ou o app que fala com ela) pode não filtrar o mesmo campo)
- [429. Você não precisa fechar a tag: um filtro que espera o '>' final pode falhar no payload aberto](#-429-você não precisa fechar a tag: um filtro que espera o '>' final pode falhar no payload aberto)
- [430. Comece a tag com letra maiúscula: filtros fracos às vezes só olham o nome em minúsculas](#-430-comece a tag com letra maiúscula: filtros fracos às vezes só olham o nome em minúsculas)
- [431. Com <base href> você redireciona scripts relativos do documento — use um receptor seu, não o de terceiros](#-431-com <base href> você redireciona scripts relativos do documento — use um receptor seu, não o de terceiros)
- [432. Num sink com duas reflexões, um payload que fecha a primeira e abre a segunda pode passar se o filtro só olha o que vem depois do handler](#-432-num sink com duas reflexões, um payload que fecha a primeira e abre a segunda pode passar se o filtro só olha o que vem depois do handler)
- [433. location=textContent executa sem alert(1) — e o 'tag blending' serve para esconder a chamada](#-433-location=textcontent executa sem alert(1) — e o 'tag blending' serve para esconder a chamada)
- [434. Entregue ao filtro o que ele espera, de outro jeito: um comentário pode quebrar a regra que procura '(' depois do '='](#-434-entregue ao filtro o que ele espera, de outro jeito: um comentário pode quebrar a regra que procura '(' depois do '=')
- [436. DOM clobbering também atinge classes: querySelector('.x') devolve o primeiro nó — inclusive um <body class=x>](#-436-dom clobbering também atinge classes: queryselector('.x') devolve o primeiro nó — inclusive um <body class=x>)
- [438. Prototype pollution não precisa terminar em DOM XSS: procure gadgets que não sejam XSS](#-438-prototype pollution não precisa terminar em dom xss: procure gadgets que não sejam xss)
- [439. localStorage no formato getter (localStorage.chave), e não get(), pode virar gadget de prototype pollution](#-439-localstorage no formato getter (localstorage.chave), e não get(), pode virar gadget de prototype pollution)
- [440. Dangling markup no DOM também funciona sem a tag <base> — mas o post avisa que pede dois cliques](#-440-dangling markup no dom também funciona sem a tag <base> — mas o post avisa que pede dois cliques)
- [442. postMessage que faz parse de JSON e depois um merge é fonte clássica de prototype pollution no cliente](#-442-postmessage que faz parse de json e depois um merge é fonte clássica de prototype pollution no cliente)
- [443. Se o gadget roda antes da prototype pollution, a cadeia morre — procure outro gadget ou dispare no hashchange](#-443-se o gadget roda antes da prototype pollution, a cadeia morre — procure outro gadget ou dispare no hashchange)
- [455. DOM clobbering vai além de três níveis e não precisa de setTimeout — o mecanismo está no artigo complementar](#-455-dom clobbering vai além de três níveis e não precisa de settimeout — o mecanismo está no artigo complementar)
- [456. Um único <object> com id e um atributo válido já clobbera: document.cookie.title deixa de ser o cookie](#-456-um único <object> com id e um atributo válido já clobbera: document.cookie.title deixa de ser o cookie)
- [457. O Burp já traz payload de blind XSS multi-contexto que avisa o Collaborator quando executa](#-457-o burp já traz payload de blind xss multi-contexto que avisa o collaborator quando executa)
- [458. Em apps React, o XSS costuma nascer de dangerouslySetInnerHTML em excesso ou de uma lib terceira que adiciona um sink DOM](#-458-em apps react, o xss costuma nascer de dangerouslysetinnerhtml em excesso ou de uma lib terceira que adiciona um sink dom)
- [461. XSS só na página de login: uma janela autenticada + logout via CSRF + o XSS pode ler o que a janela autenticada ainda mostra](#-461-xss só na página de login: uma janela autenticada + logout via csrf + o xss pode ler o que a janela autenticada ainda mostra)
- [462. O truque que faltava no clobbering 'de três níveis' é o <iframe> para descer vários níveis a mais](#-462-o truque que faltava no clobbering 'de três níveis' é o <iframe> para descer vários níveis a mais)
- [463. Dá para executar XSS sem parênteses — útil quando o sanitizer ou o CSP bloqueiam '(' e ')'](#-463-dá para executar xss sem parênteses — útil quando o sanitizer ou o csp bloqueiam '(' e ')')
- [467. Um filtro que olha o nome literal da tag pode falhar com encoding no meio (block%quote) e um handler menos óbvio (oncontextmenu)](#-467-um filtro que olha o nome literal da tag pode falhar com encoding no meio (block%quote) e um handler menos óbvio (oncontextmenu))
- [468. XSS 'para sempre' via service worker, num cenário realista, pede XSS e um endpoint JSON — não só o registro do worker](#-468-xss 'para sempre' via service worker, num cenário realista, pede xss e um endpoint json — não só o registro do worker)
- [469. O próprio framework JavaScript pode ser o desvio da mitigação de XSS — o caso documentado no post é o Mavo](#-469-o próprio framework javascript pode ser o desvio da mitigação de xss — o caso documentado no post é o mavo)
- [489. Open redirect no Electron + file:// com origem não-null: carregar ficheiro local e ler o disco](#-489-open redirect no electron + file:// com origem não-null: carregar ficheiro local e ler o disco)
- [490. Encadear lows (CSS injection, self-XSS, drag-drop, cookie bomb, login/logout CSRF) para impacto maior](#-490-encadear lows (css injection, self-xss, drag-drop, cookie bomb, login/logout csrf) para impacto maior)
- [491. XSS em contextos que pedem interação: drag-drop / copy-paste em apps modernas](#-491-xss em contextos que pedem interação: drag-drop / copy-paste em apps modernas)
- [500. Clickjacking com impacto: One-tap / YOLO sign-up como exemplo clássico de CJ abusable](#-500-clickjacking com impacto: one-tap / yolo sign-up como exemplo clássico de cj abusable)

### Uploads, cache, CORS e outros vetores

- [402. Para cache poisoning, fuja da homepage: o Param Miner já passou por quase todas as homes de programas](#-402-para cache poisoning, fuja da homepage: o param miner já passou por quase todas as homes de programas)
- [403. Achei cache poisoning no Burp e ninguém consegue reproduzir fora dele — isso é um caso documentado, não um FP automático](#-403-achei cache poisoning no burp e ninguém consegue reproduzir fora dele — isso é um caso documentado, não um fp automático)
- [404. Se o cache inclui um cookie específico na chave, as técnicas de cache poisoning também se aplicam por essa via](#-404-se o cache inclui um cookie específico na chave, as técnicas de cache poisoning também se aplicam por essa via)
- [411. Dois alicerces de bypass de path: arquivo estático sem authZ + camadas que discordam do final do caminho — e %23 (#) como o novo %00](#-411-dois alicerces de bypass de path: arquivo estático sem authz + camadas que discordam do final do caminho — e %23 (#) como o novo %00)
- [423. Um CORS fraco costuma se repetir: se o endpoint insignificante refletiu a Origin, procure o irmão que vaza dado que importa](#-423-um cors fraco costuma se repetir: se o endpoint insignificante refletiu a origin, procure o irmão que vaza dado que importa)
- [426. Sem cookies no subdomínio do XSS, o próximo passo é CORS frouxo que vaze algo com impacto](#-426-sem cookies no subdomínio do xss, o próximo passo é cors frouxo que vaze algo com impacto)
- [444. HTTP/2 no frontend não imuniza o alvo: se ele ainda fala HTTP/1.1, o request smuggling em HTTP/1 continua no jogo — e pode atingir quem usa HTTP/2](#-444-http/2 no frontend não imuniza o alvo: se ele ainda fala http/1.1, o request smuggling em http/1 continua no jogo — e pode atingir quem usa http/2)
- [445. Uma WAF que bloqueia pedidos com TE e CL ao mesmo tempo não é mitigação completa de request smuggling](#-445-uma waf que bloqueia pedidos com te e cl ao mesmo tempo não é mitigação completa de request smuggling)
- [448. O que torna o request smuggling poderoso é o reuso de conexão (keepalive), não o pipelining](#-448-o que torna o request smuggling poderoso é o reuso de conexão (keepalive), não o pipelining)

### WebSockets e tempo real

- [499. WebSocket: no handshake, teste Origin estrangeira — aceite confirma CSWSH](#-499-websocket: no handshake, teste origin estrangeira — aceite confirma cswsh)

### Mobile e cliente nativo

- [470. Antes de patchar pinning, confira iOS e Android e builds antigos — um deles pode não pinnear](#-470-antes de patchar pinning, confira ios e android e builds antigos — um deles pode não pinnear)

### Vazamento de informação e PII

- [477. APIs vazam PII por desenho: o BE devolve o objeto cru e o FE 'filtra' — ache todos os EPs que devolvem o mesmo recurso](#-477-apis vazam pii por desenho: o be devolve o objeto cru e o fe 'filtra' — ache todos os eps que devolvem o mesmo recurso)

### Evidência, relatório e triagem

- [405. XSS armazenado em todas as páginas via cache poisoning não é severidade 'medium'](#-405-xss armazenado em todas as páginas via cache poisoning não é severidade 'medium')
- [421. Dois bugs no mesmo endpoint: a maioria dos programas corrige os dois e paga só um — confirme a policy antes de fatiar ou brigar](#-421-dois bugs no mesmo endpoint: a maioria dos programas corrige os dois e paga só um — confirme a policy antes de fatiar ou brigar)
- [422. XSS stored no mesmo campo refletido em dois lugares é um bug; dois payloads independentes no mesmo endpoint podem ser únicos](#-422-xss stored no mesmo campo refletido em dois lugares é um bug; dois payloads independentes no mesmo endpoint podem ser únicos)
- [435. O cabeçalho X-XSS-Protection pode ser ignorado: os filtros anti-XSS dos browsers já foram desligados](#-435-o cabeçalho x-xss-protection pode ser ignorado: os filtros anti-xss dos browsers já foram desligados)
- [437. Tabnabbing clássico via target=_blank sem rel=noopener morreu no Chrome 88+ (e já era o padrão em Safari/Firefox)](#-437-tabnabbing clássico via target=_blank sem rel=noopener morreu no chrome 88+ (e já era o padrão em safari/firefox))
- [460. XSS refletido num domínio sem credenciais quase não tem impacto; no domínio que carrega sessão, tem. Se A corrige B, B pode ser duplicata](#-460-xss refletido num domínio sem credenciais quase não tem impacto; no domínio que carrega sessão, tem. se a corrige b, b pode ser duplicata)
- [466. Copiar e colar o relatório inteiro de outra pessoa costuma zerar o bounty — e é política, não detalhe](#-466-copiar e colar o relatório inteiro de outra pessoa costuma zerar o bounty — e é política, não detalhe)
- [492. Clickjacking sem impacto bem demonstrado é armadilha de iniciante — só reporte com impacto claro](#-492-clickjacking sem impacto bem demonstrado é armadilha de iniciante — só reporte com impacto claro)
- [493. Clickjacking de fim de semana e DMARC/SPF: clássicos de report de baixo valor — calibre expectativa](#-493-clickjacking de fim de semana e dmarc/spf: clássicos de report de baixo valor — calibre expectativa)
- [494. Domínio sem DMARC publicado NÃO é finding recompensável na maioria dos programas](#-494-domínio sem dmarc publicado não é finding recompensável na maioria dos programas)
- [495. E-mailar empresas cobrando US$1000 por SPF 'misconfigured' é o antimodelo de hunter](#-495-e-mailar empresas cobrando us$1000 por spf 'misconfigured' é o antimodelo de hunter)
- [496. Headers, SSL/TLS e DMARC/SPF: 90% do trabalho corporativo — e quase sempre OOS em bug bounty](#-496-headers, ssl/tls e dmarc/spf: 90% do trabalho corporativo — e quase sempre oos em bug bounty)

### Produtividade, automação segura e IA

- [414. Se você é estudante e hunter, existe pacote educacional de ferramentas — use o que a policy do alvo ainda autoriza](#-414-se você é estudante e hunter, existe pacote educacional de ferramentas — use o que a policy do alvo ainda autoriza)

---

## Programas, escopo e autorização

### 412. Se os melhores hunters param de enviar, o programa falhou em algum lugar — e tratamento justo pesa mais que o tamanho do bounty

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** Retenção de hunters é um sinal de higiene (triagem, comunicação, pagamento). Do lado de quem caça, isso entra na escolha de onde gastar a semana (370). A 370 fala de SLO/velocidade de triagem. Esta acrescenta o critério qualitativo (tratamento justo, top hunters saindo) com um recorte de pesquisa citado no quote.

**Quando se aplica.** Ao renovar o portfólio de programas, ou quando você mesmo está decidindo se continua num alvo que atrasa e comunica mal.

**Como validar em alvo autorizado ou laboratório.** 1) Olhe histórico de pagamento, tom da triagem e se hunters visíveis ainda reportam. 2) Pese isso junto com a tabela de severidade (371) e o SLO (370). 3) Sair de um programa que te trata mal é uma decisão válida (344).

**Exemplo hipotético.** Hipótese: dois programas pagam parecido; no A a triagem discute com educação e no B os reports somem. Você concentra a semana no A.

**Evidência e critério de sucesso.** A sua nota de escolha, não um ataque público ao programa.

**Armadilha e falso positivo.** Não transforme isso em campanha no X contra o time. A 352 continua valendo.

**Fonte no X.** [@zseano — 20/10/2026 — post](https://x.com/zseano/status/2112519984534692259)

*Resumo fiel do post:* @zseano pede atenção dos donos de programa: se os top hackers estão saindo e não submetem mais, alguém falhou. Observa que hoje a maioria dos programas não se importa. O tweet cita uma pesquisa em que tratamento justo ficou acima do valor do bounty na hora de escolher programa.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 413. Reportar num programa de bug bounty não é imunidade jurídica automática — leia os limites legais e a policy

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** Safe harbor (230) e policy do programa são o chão, não um escudo universal. Intensidade, dados, ferramentas e alvos fora da lista continuam sendo decisão jurídica e ética sua. A 230 já distingue safe harbor de pentest. Esta é a formulação explícita de que o carimbo 'programa existe' não cancela a lei.

**Quando se aplica.** Antes de qualquer teste em alvo novo, e sempre que a tentação for 'estou no H1, então posso X'.

**Como validar em alvo autorizado ou laboratório.** 1) Leia a policy e o safe harbor daquele programa. 2) Fique no que está escrito (escopo, intensidade, dados). 3) Em dúvida, não faça e pergunte pelo canal oficial (351).

**Exemplo hipotético.** Hipótese: o programa autoriza web in-scope e você considera um scan pesado em um IP de infra que não está na lista. A 413 diz para não assumir imunidade.

**Evidência e critério de sucesso.** A linha da policy que cobre (ou não) a ação que você pretendeu.

**Armadilha e falso positivo.** Este guia não é aconselhamento jurídico. É um recado do post para ler as regras de verdade.

**Fonte no X.** [@EdOverflow — 21/12/2017 — post](https://x.com/EdOverflow/status/943846583162101762)

*Resumo fiel do post:* @EdOverflow responde que, como o interlocutor certamente sabe, o fato de você reportar vulnerabilidades a um programa de bug bounty não significa que eles não possam tomar ação legal. É vital que hunters se eduquem sobre os limites legais da prática.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 416. Para achar VDP/BB próprios, busque inurl:bug-bounty excluindo as plataformas e sites de notícia — não só a frase 'vulnerability disclosure program'

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** Programas self-hosted não repetem o slogan das plataformas. Muitas empresas publicam a política em /bug-bounty, /security/bug-bounty ou caminhos parecidos, sem aparecer nas listas da HackerOne ou da Bugcrowd. O token no path é outro índice de descoberta, distinto da frase marketing 'vulnerability disclosure program'. A 383 busca 'submit vulnerability report' e 'powered by bugcrowd/hackerone'. Esta procura o path /bug-bounty e subtrai as próprias plataformas e a imprensa — um operador e uma exclusão diferentes, para achar programas hospedados no domínio da empresa.

**Quando se aplica.** Na prospecção de VDPs e bounties que não estão (ou não só estão) nas plataformas grandes, ou quando a lista agregadora parece saturada e você quer superfície menos óbvia.

**Como validar em alvo autorizado ou laboratório.** 1) Monte a dork com inurl:bug-bounty (e variantes inurl:bugbounty, inurl:security/bounty). 2) Exclua -site:hackerone.com -site:bugcrowd.com -site:intigriti.com e veículos de notícia que só republicam. 3) Abra só páginas de política, confirme se é VDP ou bounty (450) e se há autorização clara. 4) Não teste o domínio só porque a dork devolveu um PDF de marketing.

**Exemplo hipotético.** Hipótese: a dork devolve empresa.example/security/bug-bounty com tabela de severidade própria; esse alvo não aparecia no filtro 'H1 only' da sua lista.

**Evidência e critério de sucesso.** A URL da política, a data da captura e a classificação VDP vs bounty. A dork sozinha não prova que o programa aceita o seu tipo de teste.

**Armadilha e falso positivo.** Páginas de imprensa, jobs e posts de blog também usam 'bug-bounty' na URL. Sem a política e o escopo, não há autorização. Não confunda com a 383: lá o sinal é o formulário/powered-by; aqui é o path self-hosted.

**Fonte no X.** [@zseano — 15/05/2020 — post](https://x.com/zseano/status/1261291689215512577)

*Resumo fiel do post:* @zseano sugere ir ao Google e buscar palavras-chave variadas, não só 'vulnerability disclosure program'. Exemplo: inurl:bug-bounty -bugcrowd -hackerone -techcrunch -portswigger, porque sites usam 'bug-bounty' na URL para hospedar o próprio programa.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 450. Bug bounty não é a mesma coisa que vulnerability disclosure: lista que paga ≠ lista que só recebe relatos

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** VDP (vulnerability disclosure program) recebe relatos, muitas vezes sem recompensa e com regras próprias. Bug bounty promete pagamento segundo uma tabela. Misturar as duas listas distorce expectativa de tempo, legalidade percebida e retorno. A 453 discute quando uma empresa grande deveria ter bounty além do VDP. Esta é a distinção conceitual e a implicação para a sua escolha de alvo (2016, ainda atual).

**Quando se aplica.** Antes de entrar num programa cuja página mistura 'report a vuln' com 'bounty', ou quando uma lista agregadora conta VDPs como se fossem bounties.

**Como validar em alvo autorizado ou laboratório.** 1) Leia a política: há tabela de pagamento ou só um canal de disclosure? 2) Trate VDP como autorização para reportar, não como promessa de bounty. 3) Não cobre como se houvesse tabela inexistente (371).

**Exemplo hipotético.** Hipótese: um agregador lista 400 'programas'; 180 são VDP sem pagamento. Você separa as duas colunas antes de escolher o próximo alvo.

**Evidência e critério de sucesso.** A política lida (paga / não paga) e a decisão registrada.

**Armadilha e falso positivo.** VDP continua sendo autorização — não é convite para testar sem regra. Só não é bounty.

**Fonte no X.** [@jobertabma — 22/09/2016 — post](https://x.com/jobertabma/status/779064154015404032)

*Resumo fiel do post:* @jobertabma, comparando listas de programas: a lista do HackerOne só contém empresas que pagam; a outra mistura quem paga e quem não paga. Bug bounty não é igual a vuln disclosure.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 453. VDPs são essenciais e devem existir — mas gamificados à parte do bounty; empresa que pode pagar bounty e não paga, num certo tamanho, falha com o ecossistema

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** VDP e bounty desempenham papéis distintos (450). O post adiciona duas decisões: (1) não misturar a gamificação das duas; (2) a partir de um porte em que a empresa claramente pode pagar, manter só VDP deixa de ser neutro para o ecossistema. A 450 distingue as duas listas. Esta posiciona o dever da empresa grande e o desenho da gamificação — útil para escolher onde gastar tempo e para não cobrar bounty de quem só tem VDP.

**Quando se aplica.** Ao escolher entre o VDP de uma empresa enorme e o bounty de uma menor, ou ao explicar por que você não trata os dois canais como iguais.

**Como validar em alvo autorizado ou laboratório.** 1) Separe na sua lista: VDP, bounty, e empresas grandes só com VDP. 2) Não cobre pagamento onde a política é VDP (450, 371). 3) Use a tese do autor como critério de prioridade, não como ataque público à empresa.

**Exemplo hipotético.** Hipótese: você dedica o semestre ao bounty de um alvo médio que paga, e trata o VDP da big tech como canal de disclosure, sem esperar tabela.

**Evidência e critério de sucesso.** A política lida e a escolha registrada. O texto completo está no note_tweet do post.

**Armadilha e falso positivo.** A frase 'irresponsável não ter bounty' é opinião do autor sobre o ecossistema, não uma regra que autorize testar sem programa.

**Fonte no X.** [@Rhynorater — 24/04/2024 — post](https://x.com/Rhynorater/status/1783143995536814213)

*Resumo fiel do post:* @Rhynorater esclarece sua posição sobre VDP: VDPs são essenciais ao ecossistema de hoje e devem existir agora; devem ser gamificados de um jeito separado do bug bounty; empresas que claramente podem manter um bug bounty deveriam ter um; depois de um certo tamanho, é irresponsável não ter bounty.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 464. Programas menores costumam ter escopo maior — e por isso aceitam mais achados de severidade baixa

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** Escopo amplo + programa pequeno frequentemente implica tabela mais permissiva para low/informational. O inverso (big tech, escopo cirúrgico) costuma recusar o mesmo achado. A 453 fala do dever da empresa grande ter bounty; a 450 distingue VDP de bounty. Esta é uma regra prática de escolha de alvo para quem ainda reporta lows.

**Quando se aplica.** Quando a sua fila de lows está sendo fechada como N/A em programas grandes, ou quando você escolhe o próximo alvo com pouco tempo.

**Como validar em alvo autorizado ou laboratório.** 1) Compare a política (escopo e o que é out-of-scope / known issue). 2) Encaminhe lows a programas que os aceitam; nos grandes, priorize impacto (460). 3) Não force um low como high para compensar a tabela.

**Exemplo hipotético.** Hipótese: missing rate-limit no reset é N/A no programa enorme e aceito no programa médio de escopo wildcard — você escolhe onde gastar o relatório (a 278 já ensinou evidência mínima de rate-limit).

**Evidência e critério de sucesso.** O trecho da política que aceita ou recusa a classe, não só o porte da marca.

**Armadilha e falso positivo.** Programa menor não é programa sem regra. Escopo maior ainda tem limites (413).

**Fonte no X.** [@EdOverflow — 07/04/2017 — post](https://x.com/EdOverflow/status/850228485352177664)

*Resumo fiel do post:* @EdOverflow: programas menores tendem a ter um escopo maior, o que significa que são mais propensos a aceitar issues de baixa severidade.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Reconhecimento e superfície

### 409. A API CDX do Wayback lista URLs históricas 200 daquele host — inventário que o site: no Google não mostra

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** O índice de arquivo web guarda paths que o site vivo já escondeu. Pedir só originais com status 200 e tirar estáticos deixa a lista acionável. Distinto da 014/178 (segredos em JS histórico) e da 274 (endpoints arquivados ainda vivos via ferramentas do TomNomNom): aqui o mecanismo é a API CDX como gerador de wordlist de URLs.

**Quando se aplica.** No inventário inicial de um host in-scope, sobretudo legado.

**Como validar em alvo autorizado ou laboratório.** 1) Consulte o CDX só do domínio autorizado. 2) Filtre estáticos. 3) Verifique o que ainda responde hoje (274, 355), baixa intensidade. 4) Não baixe o arquivo inteiro da internet por curiosidade.

**Exemplo hipotético.** Hipótese: o CDX lista /legacy/export.php?id= que não aparece no Google nem no JS atual e ainda devolve 200.

**Evidência e critério de sucesso.** A query CDX e o status atual da URL.

**Armadilha e falso positivo.** O exemplo do tweet usa um host de laboratório (testphp.vulnweb). Troque pelo alvo autorizado; não rode isso contra terceiros.

**Fonte no X.** [@BRuteLogic — 13/10/2026 — post](https://x.com/BRuteLogic/status/2110041622885089428)

*Resumo fiel do post:* @BRuteLogic mostra um one-liner de recon via Wayback Machine: consultar o CDX (original, collapse=urlkey, filter status 200) e filtrar extensões estáticas (png, css, woff…), normalizar :80 e ordenar únicos.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 419. No Wayback, além das tools que extraem endpoints, abra as páginas e procure 'var xyz =' — parâmetros que o scraper não lê

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** JS inline histórico declara variáveis que nunca viraram query string no índice. O olho humano (ou um grep depois do render) pega o que o extrator de URL perde. Distinto da 014 (segredos no bundle) e da 409 (lista CDX de URLs): o objeto aqui é a atribuição JS como pista de parâmetro.

**Quando se aplica.** Depois de ter a lista de páginas arquivadas de um host in-scope.

**Como validar em alvo autorizado ou laboratório.** 1) Abra snapshots HTML, não só a lista de URLs. 2) Busque var / let / const e objetos de config. 3) Teste os nomes hoje, no alvo vivo, com canário. 4) Não invente o que estiver só no print do Tripadvisor.

**Exemplo hipotético.** Hipótese: um snapshot de 2019 tem var inviteCode = ''; e o app atual ainda aceita ?inviteCode= no endpoint de convite.

**Evidência e critério de sucesso.** O trecho arquivado e o teste atual autorizado.

**Armadilha e falso positivo.** Variável morta no arquivo não é bug. Confirme no presente.

**Fonte no X.** [@zseano — 30/07/2020 — post](https://x.com/zseano/status/1288878253365694467)

*Resumo fiel do post:* @zseano: a maioria caça no Wayback com tools automatizadas para achar endpoints e params. Ele pergunta quantos navegam aquelas páginas manualmente à procura de 'var xyz =' para parâmetros. Nada que ele conheça scrapa esses dados. Há um exemplo (Tripadvisor) no post.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 427. Revise o JavaScript inline da página ao vivo — não só os arquivos .js

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Muita lógica e muita variável sensível (flags, endpoints internos, parâmetros esquecidos) mora em <script> embutido no HTML, não no bundle versionado. O arquivo .js estático é só metade do mapa. A 419 já pede vasculhar o Wayback atrás de var xyz =. Esta isola o outro metade do mesmo hábito: o JS inline da página viva, que a 419 não destaca.

**Quando se aplica.** Quando você já baixou os .js da origem e a página ainda declara funções ou constantes no HTML, ou quando o bundle minificado esconde o que o inline deixa legível.

**Como validar em alvo autorizado ou laboratório.** 1) No alvo autorizado, salve o HTML e extraia os blocos <script> que não apontam para src externo. 2) Anote variáveis, rotas e flags. 3) Só então use o Wayback nos endpoints achados, como complemento da 419. 4) Não invente parâmetros que não apareçam no texto.

**Exemplo hipotético.** Hipótese: o HTML de /app/settings declara var exportUrl = '/internal/v2/export?format='; o .js minificado nunca menciona format.

**Evidência e critério de sucesso.** O trecho inline, a variável e o request autorizado que a exercita na sua conta.

**Armadilha e falso positivo.** Raspar só *.js no proxy e ignorar o documento é o erro que o post aponta. A parte Wayback é reforço da 419, não uma dica nova isolada.

**Fonte no X.** [@zseano — 03/02/2020 — post](https://x.com/zseano/status/1224481303195783178)

*Resumo fiel do post:* @zseano: não esqueça de revisar o JS cru nas páginas (não só os arquivos .js). Rode os endpoints no Wayback e raspe o JS cru atrás de variáveis; é uma dica útil para achar parâmetros antigos.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 449. Importar e exportar são as minas de ouro dos programas de bug bounty

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Import aceita documento, planilha, imagem ou JSON que o app vai parsear; export serializa dados da conta (e às vezes de outras) para um arquivo assíncrono. Os dois lados concentram parsers, authZ e jobs em background. A 036 trata da autorização do job assíncrono (export/PDF) relativamente ao pedido original. Esta é a decisão de prioridade de superfície: trate import/export como ouro, não como mais um endpoint CRUD.

**Quando se aplica.** Quando o app tem 'Export CSV', 'Import users', 'Download my data', webhooks de lote ou qualquer assistente de migração.

**Como validar em alvo autorizado ou laboratório.** 1) Inventarie todos os fluxos de import e export in-scope. 2) No import, use arquivos seus e observe parsers, SSRF, XXE, path e authZ — com evidência mínima. 3) No export, confira se o job respeita a sessão que pediu (036) e se o arquivo não mistura contas. 4) Não suba malware nem extraia dados de terceiros.

**Exemplo hipotético.** Hipótese: /settings/export gera um ZIP assíncrono e /settings/import aceita um CSV; os dois valem mais tempo do que mais um CRUD de perfil.

**Evidência e critério de sucesso.** A lista de fluxos de import/export e o primeiro teste autorizado que cada um recebeu.

**Armadilha e falso positivo.** A 036 continua valendo: um export que ignora a authZ do pedido original é o achado, não o mero fato de existir um botão Exportar.

**Fonte no X.** [@jobertabma — 17/02/2017 — post](https://x.com/jobertabma/status/832723140983730176)

*Resumo fiel do post:* @jobertabma: recursos de importação e exportação são as minas de ouro nos programas de bug bounty.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 465. LinkFinder no JavaScript extraído melhora a caçada: endpoints que a UI não mostra

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** O JS da origem lista rotas, parâmetros e hosts que a UI nunca oferece. Uma ferramenta que extrai URLs/endpoints desse JS (LinkFinder é o exemplo do post) transforma bundle em mapa. A 427 pede revisar JS inline; a 419 raspa variáveis no Wayback. Esta acrescenta a extração sistemática de endpoints a partir do JS, com uma ferramenta nomeada.

**Quando se aplica.** Quando você já tem os bundles e o HTML e ainda não tem a lista de rotas internas (/internal/, /api/v2/, admin).

**Como validar em alvo autorizado ou laboratório.** 1) Baixe só o JS in-scope. 2) Extraia endpoints (LinkFinder ou equivalente) e anote o que a UI não expõe. 3) Exercite as rotas com a sessão autorizada, evidência mínima. 4) O write-up complementar descreve o uso no contexto de uma caçada real — não invente os cinco bugs do artigo se você não o abrir.

**Exemplo hipotético.** Hipótese: o bundle menciona /api/v2/export/async; a UI só tem 'Download CSV'. Essa rota entra no mapa da 449.

**Evidência e critério de sucesso.** A lista extraída e o primeiro request autorizado a uma rota que a UI escondia.

**Armadilha e falso positivo.** Extrair não é explorar. Uma rota listada no JS ainda precisa de authZ e de impacto.

**Fonte no X.** [@EdOverflow — 25/07/2017 — post](https://x.com/EdOverflow/status/889870913910448128)

*Resumo fiel do post:* @EdOverflow recomenda o write-up do @gerben_javado e observa que usar LinkFinder pode melhorar bastante a caçada. O artigo ligado é complementar.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Metodologia manual

### 417. Use o site como um usuário comum antes (ou em vez) de só disparar recon e fuzz — o difícil costuma ser obter acesso válido a áreas ricas

**Categoria:** Metodologia manual

**Princípio e por que importa.** Feature-driven hunting começa com sessão real (onboarding, plano pago de teste, convite). Ferramentas sem esse acesso só vêem a casca. Distinto da 338 (escolher a fatia do escopo enorme) e da 356 (pipeline ponta a ponta): o acento aqui é o acesso válido como gargalo, não a tool chain.

**Quando se aplica.** No primeiro contato com um app autenticado, especialmente se o recon já listou cem hosts.

**Como validar em alvo autorizado ou laboratório.** 1) Crie a conta, complete o perfil, use cada feature visível (156353). 2) Só então fuzz o que essa sessão revelou. 3) Peça acesso de teste pelo canal oficial se a área rica for fechada e a policy permitir.

**Exemplo hipotético.** Hipótese: o enum DNS achou 40 hosts; você passa o dia no fluxo de 'equipe' depois que o convite da conta B entra, e só aí vê IDs novos.

**Evidência e critério de sucesso.** As notas do que a sessão autenticada mostrou e que o scan anônimo não mostrou.

**Armadilha e falso positivo.** Fuzz cego em área autenticada ainda precisa de baixa intensidade. Acesso válido não autoriza sair do escopo.

**Fonte no X.** [@zseano — 31/12/2023 — post](https://x.com/zseano/status/1741386379047874721)

*Resumo fiel do post:* @zseano: a maioria roda tools de recon, fuzz de params e diretórios; ele simplesmente usa o site como um usuário do dia a dia e procura vulns. Quanto maior o escopo, mais o que fazer. A parte difícil é conseguir acesso válido em certas áreas.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 418. Não cace um tipo de bug: ataque a feature e deixe ela sugerir o teste (reflexão→XSS/SSTI, id→IDOR, recurso pago→lógica)

**Categoria:** Metodologia manual

**Princípio e por que importa.** O mapa feature→hipótese reduz a tentação da wordlist universal e encaixa o teste no significado do fluxo. A 387 recomenda começar por access control como currículo. Esta é a regra operacional permanente, com três sinais concretos. O final 'try acc' está truncado: não inventamos o restante.

**Quando se aplica.** Em qualquer sessão autenticada, feature a feature.

**Como validar em alvo autorizado ou laboratório.** 1) Percorra uma feature. 2) Anote reflexão, IDs e estados pagos. 3) Aplique só o teste que o sinal pede, com contas suas. 4) Não complete o que o tweet não disse.

**Exemplo hipotético.** Hipótese: a página de 'upgrade' reflete o nome do plano e mostra invoice_id — você testa reflexão e IDOR nesses dois pontos, não uma wordlist de 10 mil payloads.

**Evidência e critério de sucesso.** A nota sinal→teste e o resultado autorizado.

**Armadilha e falso positivo.** O corte 'try acc' não autoriza inventar um método de account takeover. Recursos pagos seguem a ética da 331 (evidência mínima, cancelar).

**Fonte no X.** [@zseano — 27/08/2022 — post](https://x.com/zseano/status/1563536185330348033)

*Resumo fiel do post:* @zseano: na opinião dele, não procure tipos específicos de bug; hackeie as features e veja o que acontece. Exemplos: se você controla input refletido, teste XSS/template injection; se há um id ao editar o perfil, teste IDOR; se o alvo oferece recursos pagos, tente (o tweet corta em 'try acc').

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 428. Não fixe um subdomínio e uma classe de bug: entenda a feature (reflexão, SSO, pedidos externos)

**Categoria:** Metodologia manual

**Princípio e por que importa.** A unidade de trabalho é a feature, não o par (host × classe). Login pede olhar tokens de SSO; um formulário que reflete pede o sink; um conector que busca URL pede o que você controla do outro lado. A 418 mapeia tipo de feature para classe (reflexão→XSS/SSTI, id→IDOR, pago→lógica). Esta recusa o túnel inverso: escolher um subdomínio e uma classe a priori, antes de entender o que a feature faz.

**Quando se aplica.** Quando você está há semanas no mesmo host rodando a mesma wordlist de XSS, ou quando o programa é amplo e você ainda não descreveu o fluxo da feature.

**Como validar em alvo autorizado ou laboratório.** 1) Descreva a feature em uma frase (quem autentica, o que reflete, o que chama fora). 2) Liste os tokens e os pedidos externos que você controla com contas suas. 3) Só então escolha o teste. 4) Não troque de subdomínio a cada hora sem esse mapa.

**Exemplo hipotético.** Hipótese: login.alvo.test redireciona com um code SSO para app.alvo.test; o que importa não é 'XSS no login', é o que acontece com esse code.

**Evidência e critério de sucesso.** O fluxo anotado (reflexão / SSO / pedido externo) e o teste que nasceu dele.

**Armadilha e falso positivo.** Não é licença para testar OOS. Tokens de SSO e URLs externas só entram se estiverem no escopo ou se o efeito voltar ao in-scope (299).

**Fonte no X.** [@zseano — 25/06/2021 — post](https://x.com/zseano/status/1408442485295222784)

*Resumo fiel do post:* @zseano, a um caçador sem achados depois de um ano: não recomenda focar num subdomínio e procurar um tipo específico de bug. Entenda o alvo, a feature, o que ela faz e a que pode ser vulnerável — o que é refletido; se é login, tokens de SSO; pedidos externos que você controla.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 452. A dica subestimada: 'trave' no alvo — documente na fila e ouça material sobre ele enquanto faz outra coisa

**Categoria:** Metodologia manual

**Princípio e por que importa.** Imersão contínua — não mais um scanner — é o que faz o modelo mental do produto ficar na cabeça. A documentação oficial e o material público do alvo passam a ser tempo ocioso útil, não uma etapa que você 'já fez no primeiro dia'. A 337 pede configurar tudo o que o produto oferece; a 417 pede usar o site como usuário normal. Esta é a disciplina de atenção persistente no mesmo alvo, inclusive fora da mesa.

**Quando se aplica.** Quando você troca de programa toda semana e não lembra o nome das features, ou quando a documentação oficial ainda não foi lida de ponta a ponta.

**Como validar em alvo autorizado ou laboratório.** 1) Escolha um alvo autorizado e fique com ele o bastante para citar a documentação de memória. 2) Use tempo ocioso para ler/ouvir material público (docs, changelogs, talks). 3) Anote hipóteses que nascerem fora da mesa e teste depois, com evidência mínima. 4) Não teste pelo celular em redes que quebrem o isolamento do laboratório.

**Exemplo hipotético.** Hipótese: no changelog você ouve falar de um export novo; no dia seguinte esse fluxo entra no mapa (449) antes da fila do programa notar.

**Evidência e critério de sucesso.** As notas de documentação e o teste que nasceu delas, não o número de horas 'locked in'.

**Armadilha e falso positivo.** Imersão não substitui autorização nem escopo. Também não é desculpa para conviver com o alvo 18 horas por dia até adoecer.

**Fonte no X.** [@Rhynorater — 10/04/2024 — post](https://x.com/Rhynorater/status/1778047607396249698)

*Resumo fiel do post:* @Rhynorater, dica subestimada: get locked in. Quando está travado num alvo, lê documentação na fila, no banheiro, enquanto come; ouve vídeos sobre o alvo enquanto lava louça, dirige ou se exercita.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 454. Pare de varrer programas: pesquise um. Se o seu bot de IA achou, alguém com mais tokens achou antes — isso é duplicata

**Categoria:** Metodologia manual

**Princípio e por que importa.** A varredura rasa e paralela — agora amplificada por agentes de IA — produz o mesmo achado óbvio em dezenas de relatórios. A vantagem desloca-se para o repertório profundo de um único alvo (recon bem feito + mergulho), não para quem dispara o bot mais cedo. A 452 pede imersão cotidiana; a 338 (pick your portion) pede recortar escopo num evento. Esta acrescenta o argumento da era dos hackbots: o achado do bot genérico já nasceu duplicado.

**Quando se aplica.** Quando a sua fila é 'rodar o mesmo playbook de IA em 30 programas' e a taxa de duplicata dispara, ou quando você está escolhendo o próximo alvo.

**Como validar em alvo autorizado ou laboratório.** 1) Escolha um programa autorizado e faça o recon com nota própria, não só a saída do bot. 2) Use a IA, se usar, sobre o mapa que você construiu, não como substituto do mapa. 3) Aprofunde uma feature (428, 449) antes de abrir outro programa. 4) Não dispare scanners massivos fora do autorizado.

**Exemplo hipotético.** Hipótese: o bot devolve 12 XSS refletidos óbvios; você ignora essa lista e passa a semana no fluxo de import (449) que o bot não modelou.

**Evidência e critério de sucesso.** O mapa de um único alvo e o primeiro teste profundo que não veio da saída genérica do bot.

**Armadilha e falso positivo.** A tese não diz que IA é inútil; diz que o achado do bot compartilhado já é duplicata. Também não autoriza ignorar o escopo em nome da 'pesquisa profunda'.

**Fonte no X.** [@youvernsDK — 05/11/2026 — post](https://x.com/youvernsDK/status/2118381962683634170)

*Resumo fiel do post:* @youvernsDK: pare de varrer programas; comece a pesquisar um. Todo mundo tem um hackbot agora. Se a sua IA encontrou, alguém com mais tokens encontrou primeiro. Isso é duplicata. Então não varra: pesquise. Comece com recon. Faça bem. Depois aprofunde.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Metodologia e inventário

### 475. Features que mais tendem a quebrar: user mgmt de org, export CSV/HTML/PDF, dashboards, sub-users e object sharing

**Categoria:** Metodologia e inventário

**Princípio e por que importa.** Bugs de AuthZ e injeção se concentram onde há multi-tenant, serialização rica e compartilhamento. Priorizar essas superfícies no inventário aumenta a chance de BOLA/BFLA/XSS armazenado antes de varrer endpoints genéricos. A 418 diz 'ataque a feature'; a 415 fala de irmãos de IDOR. Esta é a shortlist concreta de famílias de feature com histórico alto de achado em API.

**Quando se aplica.** No início do reconhecimento de um alvo SaaS/B2B com orgs, exports e compartilhamento.

**Como validar em alvo autorizado ou laboratório.** 1) Mapeie no app: membros da org, exports, dashboards custom, sub-contas e shares. 2) Para cada uma, monte o fluxo mínimo com duas contas. 3) Priorize BOLA no objeto compartilhado e campos de export. 4) Não dispare exports massivos que gerem custo.

**Exemplo hipotético.** Hipótese: /orgs/{id}/members e /reports/export.csv da conta A aceitam o org_id da conta B no body — a shortlist apontou exatamente esses fluxos.

**Evidência e critério de sucesso.** A lista de features mapeadas e o primeiro fluxo A/B que falhou AuthZ.

**Armadilha e falso positivo.** Shortlist não é finding. Sem demonstração A/B, é só plano de teste.

**Fonte no X.** [@InonShkedy — 20/01/2020 — post](https://x.com/InonShkedy/status/1219173423022104576)

*Resumo fiel do post:* @InonShkedy (API TIP 19/31): quais features tendem a ser mais vulneráveis? Começa com: user management da organização; export CSV/HTML/PDF; custom views de dashboards; criação/gestão de sub-users; object sharing (fotos, posts etc.).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 479. Travou no pentest de API? Expanda para sub/sibling domains — mesma API, outra config/versão

**Categoria:** Metodologia e inventário

**Princípio e por que importa.** O produto costuma publicar api., staging-api., partners., legacy. com o mesmo contrato e AuthZ diferente. A tese não é 'mais subdomínios'; é 'mesmo handler, outra config' — o bug que sumiu em v3 pode viver em v1 no sibling. A 339 (expandir em live hacking) e a 409 (CDX Wayback) são inventário amplo. Esta amarra inventário de sibling ao reaproveitamento do mesmo contrato de API com config distinta.

**Quando se aplica.** Quando a API principal está endurecida e o escopo inclui wildcard ou hosts irmãos nomeados.

**Como validar em alvo autorizado ou laboratório.** 1) Liste siblings in-scope (api-, staging-, partners-, legacy-). 2) Repita um request autenticado da conta A no sibling. 3) Compare headers, versão e AuthZ. 4) Priorize o host com menos controles. 5) Não saia do wildcard/política.

**Exemplo hipotético.** Hipótese: api.alvo.test exige mTLS; partners.alvo.test fala o mesmo /v1/orders sem mTLS e com BOLA no order_id.

**Evidência e critério de sucesso.** O mesmo path nos dois hosts e a diferença de controle/versão.

**Armadilha e falso positivo.** Sibling fora de escopo não conta. Ferramentas de DNS passivo só geram candidatos — a prova é o request autorizado.

**Fonte no X.** [@InonShkedy — 14/01/2020 — post](https://x.com/InonShkedy/status/1216989431472590848)

*Resumo fiel do post:* @InonShkedy (API TIP 14/31): travou no pentest de API? Expanda a superfície: ache sub/sibling domains (SecurityTrails etc.). Alguns expõem as mesmas APIs com configuração/versão diferente.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 481. Nicho pouco usado (ex. upload_christmas_voice_greeting) costuma ter menos revisão de segurança que a API principal

**Categoria:** Metodologia e inventário

**Princípio e por que importa.** Superfície sazonal, experimental ou 'cute' herda o mesmo AuthN com menos AuthZ/validação. O diferencial metodológico é priorizar endpoints de baixa audiência no inventário, não só os do happy path. A 475 lista famílias quentes (export, org, share). Esta é o complemento: cauda longa / feature obscura, não a shortlist óbvia.

**Quando se aplica.** Quando o JS/LinkFinder (465) ou o schema revelam rotas que a UI principal não destaca.

**Como validar em alvo autorizado ou laboratório.** 1) Extraia rotas obscuras do JS/schema. 2) Monte o fluxo mínimo com a conta A. 3) Teste AuthZ A/B, upload e validação de tipo. 4) Evidência mínima. 5) Não abuse de storage com ficheiros grandes.

**Exemplo hipotético.** Hipótese: /upload_christmas_voice_greeting aceita qualquer Content-Type e serve o ficheiro em path estático sem AuthZ — a feature de nicho carregou o bug.

**Evidência e critério de sucesso.** A rota obscura, o request A/B e o impacto (BOLA/upload/XSS) demonstrado.

**Armadilha e falso positivo.** Rota de nicho fora de escopo (campanha terceira) não conta. Feature desligada em prod pode ser só 404.

**Fonte no X.** [@InonShkedy — 19/01/2020 — post](https://x.com/InonShkedy/status/1218771429337862144)

*Resumo fiel do post:* @InonShkedy (API TIP 18/31): empresas colocam mais recurso (incl. segurança) nas APIs principais. Procure features de nicho que ninguém usa — ex. POST /api/profile/upload_christmas_voice_greeting — para achar vulnerabilidades interessantes.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 483. Versões antigas da API (v3→v1) costumam ter menos controles — aproveite a previsibilidade REST

**Categoria:** Metodologia e inventário

**Princípio e por que importa.** Versionamento REST previsível deixa handlers legados vivos. O AuthZ/MFA/rate-limit aplicado em v3 pode não existir em v1/v2 ainda roteados. A tese é regressão de controle por versão, não só 'endpoint novo'. A 479 é sibling host com outra config. Esta é o mesmo host, outra versão de path (v3→v1).

**Quando se aplica.** Quando o tráfego mostra /api/vN/ e o escopo não limita a versão.

**Como validar em alvo autorizado ou laboratório.** 1) Anote a versão atual. 2) Repita o mesmo verbo/path em vN-1…v1 com a conta A. 3) Compare AuthZ, MFA e campos. 4) Se v1 for mais fraco, demonstre BOLA/AuthN nela. 5) Não declare deprecated como out-of-scope sem ler a política.

**Exemplo hipotético.** Hipótese: /api/v3/users/me exige Bearer+MFA cookie; /api/v1/users/me aceita só o Bearer e devolve campos extras — e /api/v1/users/{id} tem BOLA.

**Evidência e critério de sucesso.** O mesmo recurso em duas versões e a diferença de controle.

**Armadilha e falso positivo.** v1 desligado (404) não é finding. Algumas políticas excluem 'legacy API' — leia antes.

**Fonte no X.** [@InonShkedy — 01/01/2020 — post](https://x.com/InonShkedy/status/1212292191369990144)

*Resumo fiel do post:* @InonShkedy (API TIP 1/31): versões antigas de APIs tendem a ser mais vulneráveis e carecem de mecanismos de segurança. Vi 'api/v3/login'? Cheque se 'api/v1/login' existe — pode ser mais vulnerável.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Metodologia e evidência

### 486. Download arbitrário de ficheiros → mude para whitebox: decompile DLL/JAR e leia o código

**Categoria:** Metodologia e evidência

**Princípio e por que importa.** LFI/arbitrary file read autorizado do próprio app transforma o teste: de caça cega para leitura de handlers, secrets em config e rotas mortas. A evidência do read é o canário; o valor seguinte é o mapa de ataque derivado do código. Distinto de 'achou LFI, reporte LFI'. O diferencial é a transição metodológica blackbox→whitebox após o read, com ferramentas de decompile citadas.

**Quando se aplica.** Quando você já demonstrou leitura de um ficheiro seu/canário do app in-scope (web.config, .env de staging, .class).

**Como validar em alvo autorizado ou laboratório.** 1) Com o read autorizado, baixe só artefactos do app (binários/config), não dados de clientes. 2) Decompile em máquina local (ILSpy/Luyten ou equivalente). 3) Busque rotas, chaves e AuthZ. 4) Volte ao alvo com testes derivados. 5) Não publique o source no relatório público.

**Exemplo hipotético.** Hipótese: o LFI lê Web.config e App_Data/bin/*.dll; o ILSpy revela /api/internal/impersonate sem AuthZ — você demonstra a rota com a conta A.

**Evidência e critério de sucesso.** O ficheiro canário lido, o trecho decompilado relevante e o novo achado reproduzido.

**Armadilha e falso positivo.** Exfiltrar base de clientes via LFI é fora. Relatórios que anexam o binário inteiro podem violar a política de disclosure.

**Fonte no X.** [@InonShkedy — 23/01/2020 — post](https://x.com/InonShkedy/status/1220429658761592832)

*Resumo fiel do post:* @InonShkedy (API TIP 23/31): achou como baixar ficheiros arbitrários do web server? Mude de black-box para white-box. Baixe o source (DLL: ILSpy; Java: Luyten), leia o código e ache issues novas.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 487. APIs expõem a implementação: seja curioso com users, roles, resources e correlações nas respostas

**Categoria:** Metodologia e evidência

**Princípio e por que importa.** Campos 'sobrando' (roleId, parentId, tenantGuid, flags) são mapa do modelo mental do backend. Ler respostas com disciplina de inventário — não só caçar erro 500 — revela BOLA e BFLA candidatos. A 474 usa GET para nomes de MA. Esta é a postura geral: curiosidade estruturada sobre correlações user↔role↔resource em qualquer resposta.

**Quando se aplica.** Durante qualquer exploração autenticada, especialmente após o primeiro login.

**Como validar em alvo autorizado ou laboratório.** 1) Salve respostas JSON de onboarding, list e detail. 2) Extraia identificadores e relações. 3) Monte hipóteses A/B (trocar parentId, roleId). 4) Teste uma hipótese por vez. 5) Não despeje o HAR inteiro no relatório — selecione o trecho.

**Exemplo hipotético.** Hipótese: /api/me devolve "defaultOrg":77 e "roles":["billing"]; /api/orgs/77/invoices com token de outra org falha, mas /api/orgs/78/invoices com role billing da conta A passa — a correlação guiou o teste.

**Evidência e critério de sucesso.** O trecho de resposta com a correlação e o request A/B derivado.

**Armadilha e falso positivo.** Campo interno ≠ vulnerabilidade. Sem demonstração de AuthZ quebrada, é só recon.

**Fonte no X.** [@InonShkedy — 30/01/2020 — post](https://x.com/InonShkedy/status/1222764033108930566)

*Resumo fiel do post:* @InonShkedy (API TIP 29/30): APIs expõem a implementação. Pentesters devem usar isso para entender users, roles, resources e correlações e achar exploits. Seja sempre curioso com as respostas da API.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Auth, authZ e IDOR

### 415. Se já existe um IDOR divulgado naquele alvo, quase sempre existem irmãos — leia o público e procure o mesmo padrão noutro objeto

**Categoria:** Auth, authZ e IDOR

**Princípio e por que importa.** Controles de autorização se repetem por feature (pedido, arquivo, mensagem, webhook). Um IDOR público é um mapa, não o fim da caçada. A 360 dorka reports do H1 por XSS/OR antigos. Esta é a regra de generalização: um IDOR válido prevê a família, não só o endpoint do write-up.

**Quando se aplica.** Depois de ler um disclose do alvo, ou quando o primeiro IDOR seu acaba de ser aceito (e a 229 pede o reteste da família).

**Como validar em alvo autorizado ou laboratório.** 1) Leia o report público. 2) Liste objetos irmãos (export, anexo, comentário). 3) Teste com duas contas suas, sem paginar dados de terceiros.

**Exemplo hipotético.** Hipótese: o disclose é IDOR em /invoices/{id}; /invoices/{id}/pdf e /invoices/{id}/share ainda leem o objeto da conta B.

**Evidência e critério de sucesso.** O link público e o teste irmão nas suas contas.

**Armadilha e falso positivo.** Não copie o PoC do disclose contra usuários reais. Irmão fora do escopo atual não se testa.

**Fonte no X.** [@zseano — 12/12/2020 — post](https://x.com/zseano/status/1337681290359934976)

*Resumo fiel do post:* @zseano: sem saber em quem hackear ou o que procurar, digira issues divulgadas e procure problemas parecidos. Se há um IDOR... haverá vários outros, como um caso citado no post teria mostrado.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 446. Request smuggling pode subir a severidade de um IDOR que, sozinho, seria inofensivo

**Categoria:** Auth, authZ e IDOR

**Princípio e por que importa.** Um IDOR 'inofensivo' (por exemplo, um endpoint que associa um cartão a um user id sem cookie, mas no qual ninguém espontaneamente entregaria o próprio cartão a outra conta) muda de impacto se um desync fizer o pedido de um fluxo legítimo cair nesse endpoint sob um id que o caçador controla no laboratório. A 276 distingue pipelining de smuggling; a 415 diz que um IDOR implica irmãos. Esta é a cadeia das duas classes: o desync como multiplicador de um IDOR de baixo impacto.

**Quando se aplica.** Quando você tem um IDOR que a triagem chamaria de informational/low e, no mesmo host, um desync autorizado já foi caracterizado.

**Como validar em alvo autorizado ou laboratório.** 1) Leia o artigo complementar para o raciocínio da cadeia, não para copiar um ataque contra terceiros. 2) No laboratório ou com duas contas suas, mostre o IDOR isolado (baixo impacto) e, em separado, o desync isolado. 3) Raciocine o encadeamento sem envenenar a conexão de usuários reais nem exfiltrar cartões alheios. 4) Evidência mínima, limpeza, sem DoS.

**Exemplo hipotético.** Hipótese: /addCard/<id> aceita o id da sua conta B sem sessão; sozinho isso não rouba nada. O write-up complementar mostra como um desync poderia fazer um fluxo de 'adicionar cartão' cair nesse path — no guia você só reproduz a ideia com contas suas, em escopo.

**Evidência e critério de sucesso.** O IDOR de baixo impacto nas suas contas, o desync caracterizado de forma controlada, e o artigo citado como complementar.

**Armadilha e falso positivo.** O artigo descreve afetar o pedido seguinte na conexão compartilhada. Não faça isso contra tráfego de terceiros e não cole a receita operacional. Sem as duas peças, não invente a cadeia.

**Fonte no X.** [@albinowax — 07/12/2019 — post](https://x.com/albinowax/status/1203337024645861376)

*Resumo fiel do post:* @albinowax aponta o write-up de @_hipotermia_: usar request smuggling para aumentar a severidade de um IDOR que de outra forma seria inofensivo. O artigo complementar está em hipotermia.pw/bb/http-desync-idor.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Controle de acesso e IDOR

### 471. BOLA com GUID: ainda assim tente um ID numérico — o AuthZ às vezes aceita os dois e o número é enumerável

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** O formato 'público' do identificador (UUID, e-mail, slug) não prova que o backend só aceita esse formato. Parsers permissivos ou camadas legadas podem resolver também um inteiro. A fronteira de segurança muda: de 'preciso do UUID da vítima' para 'posso enumerar inteiros no mesmo campo'. A 029 (vazamento de UUID) e a 415 (irmãos de IDOR) assumem o mesmo tipo de ID. Esta é a dualidade de tipo no mesmo parâmetro: GUID/e-mail vs inteiro enumerável.

**Quando se aplica.** Quando o parâmetro documentado é UUID/e-mail/slug e o AuthZ devolve 403/404 para o ID 'certo' de B, ou quando você só tem o identificador 'bonito'.

**Como validar em alvo autorizado ou laboratório.** 1) Com a conta A, peça o recurso com o ID canônico (UUID/e-mail). 2) Repita com um inteiro conhecido da conta A (se existir em outro campo). 3) Com a conta B, teste o inteiro da conta A uma vez. 4) Não faça varredura massiva de inteiros — um ou dois IDs seus bastam. 5) Relate se o AuthZ do inteiro for mais fraco que o do GUID.

**Exemplo hipotético.** Hipótese: GET /users?id=inon@lab.test exige AuthZ; GET /users?id=42 da conta B devolve o perfil da conta A porque o backend resolve o inteiro legado.

**Evidência e critério de sucesso.** Os dois requests (GUID vs numérico) com as mesmas contas A/B e a diferença de status/corpo.

**Armadilha e falso positivo.** Enumerar milhares de user_id viola rate limit e ética. Um par A/B controlado basta.

**Fonte no X.** [@InonShkedy — 12/01/2020 — post](https://x.com/InonShkedy/status/1216282083644956674)

*Resumo fiel do post:* @InonShkedy (API TIP 12/31): ao testar BOLA/IDOR, mesmo se o ID for GUID ou não numérico, tente enviar um valor numérico (ex.: /?user_id=111 em vez do e-mail). Às vezes o AuthZ aceita os dois e números são mais fáceis de enumerar.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 472. Bypass de AuthZ em BOLA: wrap em array, wrap JSON, ID duplicado na URL e wildcard

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** Filtros de autorização costumam tipar e comparar o ID de forma ingênua (igualdade de string/int). Mudar a forma do valor (array, objeto aninhado, parâmetro duplicado, coringa) pode fazer o check ler um lado e o handler de negócio ler outro — ou simplesmente falhar aberto. Distinto da 471 (tipo GUID vs número) e da 030 (troca de verbo). Aqui o ID 'certo' já está na mão; o mecanismo é a forma estrutural do valor e a dessincronia parser vs AuthZ.

**Quando se aplica.** Quando a troca direta do ID da vítima devolve 401/403 e o body/query aceita JSON ou parâmetros repetidos.

**Como validar em alvo autorizado ou laboratório.** 1) Grave o request legítimo da conta A. 2) Troque só a forma do ID (array, wrap, duplicata com LEGIT+VÍTIMA suas, wildcard) — objetos A e B seus. 3) Compare status e corpo. 4) Pare no primeiro bypass reproduzível. 5) Não use wildcard contra dados de terceiros.

**Exemplo hipotético.** Hipótese: {"id":111} dá 403 para o 111 da conta B; {"id":[111]} devolve o objeto; ou ?id=AAA&id=BBB faz o AuthZ ver AAA e o handler ler BBB.

**Evidência e critério de sucesso.** O request original, a variante estrutural e a resposta que prova o objeto da conta B na sessão A.

**Armadilha e falso positivo.** Wildcard '*' pode varrer massa de dados — use só em lab com objetos seus. Parsers diferentes (Go vs Rails) reagem distinto: reproduza no stack real.

**Fonte no X.** [@InonShkedy — 27/01/2020 — post](https://x.com/InonShkedy/status/1221704370762338304)

*Resumo fiel do post:* @InonShkedy (API TIP 26/31): ao caçar BOLA e receber 401/403, truques de bypass: envolver o ID em array {"id":[111]}; wrap JSON {"id":{"id":111}}; enviar o ID duas vezes URL?id=LEGIT&id=VICTIM; wildcard {"user_id":"*"}.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 478. Recursos estáticos (foto/vídeo) no IIS/Apache frequentemente fogem do AuthZ da aplicação

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** O handler da API autoriza /api/files/{id}, mas o ficheiro em /uploads/uuid.jpg é servido pelo servidor web sem a mesma checagem. A fronteira de segurança está no caminho estático, não no endpoint JSON. Distinto de BOLA no JSON (029–032) e de XSS em host estático (426/460). Aqui o impacto é leitura direta do binário/objeto de outro usuário via URL estática.

**Quando se aplica.** Quando avatars, anexos ou exports caem em /media, /uploads, /static com UUID ou path previsível.

**Como validar em alvo autorizado ou laboratório.** 1) Como conta A, faça upload de um ficheiro canário. 2) Observe a URL direta (CDN/path). 3) Em sessão anônima ou conta B, peça só essa URL. 4) Se servir sem AuthZ, relate acesso a objeto estático. 5) Não varra diretórios inteiros de terceiros.

**Exemplo hipotético.** Hipótese: a API /api/attachments/9 exige Bearer; https://cdn.alvo.test/u/9/canario.txt responde 200 sem cookie — o estático furou o AuthZ.

**Evidência e critério de sucesso.** A URL estática, o status anônimo/conta B e o conteúdo canário seu.

**Armadilha e falso positivo.** CDN com URL assinada (expiring query) não é o mesmo bug. Confirme que não há assinatura/token no path.

**Fonte no X.** [@InonShkedy — 15/01/2020 — post](https://x.com/InonShkedy/status/1217549650569224192)

*Resumo fiel do post:* @InonShkedy (API TIP 15/31): static resource = photo, video… Web servers (IIS, Apache) tratam estáticos diferente na autorização. Mesmo com AuthZ decente na app, há chance boa de acessar estáticos de outros usuários.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 482. IDs no body/header tendem a ser mais vulneráveis a BOLA que IDs na URL — priorize-os

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** Gateways e WAF historicamente inspecionam path/query; body JSON e headers custom (X-User-Id, X-Org-Id) passam por middleware distinto ou por código gerado que esquece o check. A priorização do teste muda a ordem, não a definição de BOLA. As fichas 029–032/415 cobrem BOLA por vazamento, verbo e irmãos. Esta é a heurística de local do identificador: body/header antes de path.

**Quando se aplica.** Quando o mesmo objeto aparece como /users/123 e como {"user_id":123} ou header X-User-Id.

**Como validar em alvo autorizado ou laboratório.** 1) Liste onde o ID viaja (path, query, body, header). 2) Com contas A/B, troque primeiro o ID no body/header. 3) Compare com a troca no path. 4) Relate o canal que falhou. 5) Um objeto B seu basta.

**Exemplo hipotético.** Hipótese: GET /orders/9 (path da B) → 403; POST /orders/search {"order_id":9} com token A → 200 com o pedido de B.

**Evidência e critério de sucesso.** Os dois canais com o mesmo ID e a diferença de AuthZ.

**Armadilha e falso positivo.** Heurística, não lei. Path também falha com frequência — não ignore o path, só priorize body/header quando o tempo for curto.

**Fonte no X.** [@traceableai — 09/01/2020 — post](https://x.com/traceableai/status/1215361079972286465)

*Resumo fiel do post:* @traceableai (API TIP 9/31): em pentest de API caçando BOLA/IDOR, IDs em bodies/headers HTTP tendem a ser mais vulneráveis que IDs em URLs — foque neles primeiro.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 485. BOLA/IDOR é a 'epidemia' atual das APIs — priorize-o como SQLi foi priorizado há uma década

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** Em APIs modernas com ORM e prepared statements, o risco dominante migra de injeção para falha de autorização por objeto. A alocação de tempo do hunter deve refletir isso: inventário de objetos + duas contas antes de fuzz de injeção. A 387 aconselha iniciantes a começar por access control. Esta é a formulação API/BOLA como prioridade estratégica (não um truque de parâmetro).

**Quando se aplica.** No planejamento de tempo de um alvo API-first ou mobile-backed.

**Como validar em alvo autorizado ou laboratório.** 1) Liste objetos (user, order, file, message, invoice). 2) Crie o par A/B. 3) Para cada objeto, teste leitura/escrita/delete cross-account antes de SQLi/XSS. 4) Só depois abra fuzz de injeção nas mesmas rotas. 5) Evidência mínima por objeto.

**Exemplo hipotético.** Hipótese: numa semana de escopo, os três primeiros dias só em BOLA em /orders, /files e /messages encontram dois P2; o fuzz de SQLi no quarto dia não acha nada.

**Evidência e critério de sucesso.** O plano de tempo e os objetos testados A/B — a ficha é metodológica, não um CVE.

**Armadilha e falso positivo.** Priorizar BOLA não autoriza varredura massiva de IDs. Continua sendo par A/B controlado.

**Fonte no X.** [@InonShkedy — 03/01/2020 — post](https://x.com/InonShkedy/status/1213101557832671232)

*Resumo fiel do post:* @InonShkedy (API TIP 3/31): SQLi era ubíquo há 5–10 anos. BOLA (IDOR) é a nova epidemia de API security. Se você entende explorá-lo, a 'glória' no pentest está garantida.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 488. Funcionário com acesso a contratos por desenho: é BFLA/função, não IDOR de objeto

**Categoria:** Controle de acesso e IDOR

**Princípio e por que importa.** IDOR/BOLA = objeto errado no mesmo papel. BFLA = função/papel que o ator não deveria exercer. Se o papel 'employee' inclui ler contratos, o bug pode ser exposição da função a não-empregados (ou ausência de VPN/SSO), não troca de object id. O glossário do guia 001–100 define BFLA, mas faltava ficha de triagem: quando NÃO rotular de IDOR. Esta evita report mal classificado.

**Quando se aplica.** Quando o achado é 'usuário comum alcançou endpoint de staff' ou 'staff vê todos os contratos, como esperado do papel'.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique o papel da sua conta de teste. 2) Se a função é permitida ao papel, não reporte como IDOR. 3) Se um papel inferior alcança a função, reporte BFLA com o endpoint e o papel. 4) Cite a distinção OWASP no relatório. 5) Não escale privilégio real de staff em produção.

**Exemplo hipotético.** Hipótese: user comum chama /internal/contracts/{id} → 200; isso é BFLA (função interna). Staff chamando /contracts/{id} de qualquer cliente, se for o desenho do papel, não é IDOR.

**Evidência e critério de sucesso.** O papel da sessão, o endpoint e a política de quem deveria chamá-lo.

**Armadilha e falso positivo.** Às vezes staff TEM o papel mas ainda há BOLA entre tenants internos. Separe os dois eixos no relatório.

**Fonte no X.** [@InonShkedy — 11/09/2019 — post](https://x.com/InonShkedy/status/1171860003155660800)

*Resumo fiel do post:* @InonShkedy responde a @Daley: se o endpoint só deveria ser exposto a empregados Verizon, eles teriam acesso a contratos por desenho. Logo não chamaria de IDOR, e sim Broken Function Level Authorization (link OWASP).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## APIs e GraphQL

### 406. Clojure/HoneySQL e Transit (application/transit+json) tratam palavras-chave que o JSON comum não carrega — outro content-type, outro parser

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** Trocar o Content-Type pode acionar um decoder diferente do JSON padrão. No ecossistema Clojure, Transit transporta keywords que o app trata como instrução, não como string. Não é a 333 (JSON + Firefox ;.html) nem a 410 (mapa :raw no HoneySQL): aqui o truque é o codec Transit e a ausência de :raw.

**Quando se aplica.** Quando o alvo fala Clojure, Metabase-like stacks, ou o JS/cliente manda application/transit+json.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique o Content-Type aceito. 2) Envie um corpo Transit mínimo que só leia um campo da sua própria conta. 3) Não use o snippet para extrair senhas de terceiros. 4) Evidência mínima e limpeza.

**Exemplo hipotético.** Hipótese: /api/user aceita application/transit+json e interpreta ~:select de um campo que, em JSON, era só um número.

**Evidência e critério de sucesso.** O Content-Type, o corpo enviado e a diferença na resposta da sua conta.

**Armadilha e falso positivo.** O exemplo do tweet seleciona password — no guia isso é ilustração dual-use. Em produção autorizada, peça um campo inofensivo da sua linha.

**Fonte no X.** [@BRuteLogic — 16/10/2026 — post](https://x.com/BRuteLogic/status/2111106137668141230)

*Resumo fiel do post:* @BRuteLogic descreve um bypass 'doce': Transit (JSON tipado) codifica keywords que o JSON não consegue, e a maioria dos apps Clojure também decodifica isso via biblioteca muuntaja. Content-Type application/transit+json, com um payload de keywords (~:user-id, ~:from, ~:select). A ordem da query é livre e não precisa de :raw.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 407. Confusão de parser no path da API: ; # ? e null (%3B %23 %3F %00) + sufixo .json/.js/.html podem mudar quem autoriza

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** Camadas (gateway, app, static file, autorizador) discordam sobre onde termina o identificador. Um 200 onde deveria haver 401/403 é o sinal, não a wordlist em si. Distinto da 333 (Content-Type JSON + ;.html no Firefox) e da 286 (# quebra encode): aqui a matriz é sufixo de path em API + extensão, para divergência de autorização.

**Quando se aplica.** Em APIs REST versionadas (/v1/users/{id}) atrás de gateway ou CDN que trata extensão como arquivo estático.

**Como validar em alvo autorizado ou laboratório.** 1) No seu objeto (users/SEU_ID), prove o 401/403 em users/ID_DA_CONTA_B. 2) Aplique a matriz de sufixos só nesses dois IDs, baixa intensidade. 3) Um 200 no recurso B é o achado. 4) Não varra IDs de terceiros.

**Exemplo hipotético.** Hipótese: /v1/users/ID_B devolve 403, mas /v1/users/ID_B%3B.json devolve 200 com o JSON da conta B (que você controla).

**Evidência e critério de sucesso.** Os status lado a lado e o corpo da sua segunda conta.

**Armadilha e falso positivo.** Um 200 em arquivo estático inofensivo não é IDOR. O CVE citado é contexto, não um convite a explotar um alvo sem autorização.

**Fonte no X.** [@BRuteLogic — 13/10/2026 — post](https://x.com/BRuteLogic/status/2110008953606197577)

*Resumo fiel do post:* @BRuteLogic publica um one-liner de parser confusion: para cada sufixo entre %3B, %23, %3F e %00 e cada extensão .json, .js e .html, pede /v1/users/1SUFIXOEXTENSAO e marca HIT se a primeira linha for HTTP 200. Diz que %3B ainda funciona em 2026 (cita um CVE).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 410. HoneySQL (Clojure): um campo JSON que deveria ser número, enviado como mapa com a chave :raw, vira SQL literal

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** ORMs/builders com chaves reservadas (:raw, :select…) tratam estrutura como código. O filtro que só olha strings 'OR 1=1' no valor escalar não vê o mapa. Complementa a 406 (Transit sem :raw): esta é a porta :raw no JSON clássico.

**Quando se aplica.** Em stacks Clojure/HoneySQL, painéis tipo Metabase ou qualquer endpoint que aceite um objeto onde a API documenta um inteiro.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique um campo numérico no JSON. 2) Envie um mapa mínimo que só prove avaliação (um ORáculo booleano ou um SELECT da sua linha). 3) Não extraia senhas nem use payloads de takeover. 4) Evidência mínima.

**Exemplo hipotético.** Hipótese: {"id": 12} lista o seu pedido; {"id": {"raw": "12 OR 12=12"}} muda o conjunto de um jeito que prova interpolação, ainda restrito aos seus dados.

**Evidência e critério de sucesso.** Os dois JSON e a diferença na resposta da sua conta.

**Armadilha e falso positivo.** O thread original menciona um CVE de reset de senha. Não reproduza takeover em produção; o padrão :raw basta para o relatório autorizado.

**Fonte no X.** [@BRuteLogic — 15/10/2026 — post](https://x.com/BRuteLogic/status/2110757674237243803)

*Resumo fiel do post:* @BRuteLogic: SQLi com mapas HoneySQL. Um campo JSON que deveria ser número, enviado como mapa, vira SQL. HoneySQL é o builder padrão de apps Clojure e transforma o JSON em queries; algumas chaves são instruções, não dados. :raw significa inserir o valor como SQL literal.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 441. Prototype pollution server-side dá para detectar em caixa-preta sem derrubar o processo Node

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** No servidor a pollution persiste pelo tempo de vida do processo Node: um teste destrutivo vira DoS para todo mundo. A tese do trabalho é que dá para detectar com pedidos inofensivos que mudam o comportamento de forma sutil e previsível (por exemplo espaçamento JSON ou um status de erro observável), e depois neutralizar. A 076 e a 438 são pollution no cliente ou cadeias de gadget. Esta isola o lado servidor e a decisão metodológica: detectar sem DoS.

**Quando se aplica.** Quando o backend fala Node/Express e aceita JSON que parece passar por merge, ou quando um scanner de PP server-side está disponível no seu Burp.

**Como validar em alvo autorizado ou laboratório.** 1) Use só técnicas não destrutivas documentadas na pesquisa complementar (ou o scanner oficial, restrito ao in-scope). 2) Procure uma mudança observável e reversível — não um crash. 3) Neutralize a propriedade depois, como o material ensina. 4) Não use vetores que desligam o processo.

**Exemplo hipotético.** Hipótese: um JSON autorizado com uma propriedade de protótipo documentada altera o espaçamento da resposta seguinte da sua sessão e some quando você envia o pedido de limpeza.

**Evidência e critério de sucesso.** Os pedidos de sonda e de limpeza, a diferença sutil na resposta, e a pesquisa complementar citada. Não reproduzimos gadgets destrutivos.

**Armadilha e falso positivo.** Provar PP server-side 'crashando a app' é fora do esperado neste guia e costuma violar regras do programa. Se você não abrir a pesquisa, não invente os probes.

**Fonte no X.** [@garethheyes — 15/12/2022 — post](https://x.com/garethheyes/status/1603414562304303104)

*Resumo fiel do post:* @garethheyes anuncia a palestra 'Server side prototype pollution: Blackbox detection without the DoS' na OWASP Global AppSec em Dublin. A pesquisa complementar correspondente está em portswigger.net/research/server-side-prototype-pollution.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 447. Um request smuggling de baixo impacto pode ser a peça que completa uma cadeia de XXE

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** XXE às vezes existe mas não alcança um sink útil (a entidade externa não sai, ou o parser só resolve em um hop interno). Um desync de aparência 'low' pode posicionar a resolução da entidade ou o pedido seguinte de um jeito que a XXE isolada não conseguia. Distinta da 446 (smuggling × IDOR). Aqui o segundo elo é XXE, não um IDOR inofensivo.

**Quando se aplica.** Quando você tem XXE cega ou de baixo impacto e, no mesmo host, um desync já caracterizado — ou o inverso.

**Como validar em alvo autorizado ou laboratório.** 1) Trate as duas peças em separado, sempre em escopo e com evidência mínima. 2) Não invente os passos da cadeia do honoki: o post complementar não pôde ser relido. 3) Qualquer resolução de entidade deve apontar para um receptor seu, sem ler arquivos de terceiros. 4) Sem DoS e sem envenenar conexões alheias.

**Exemplo hipotético.** Hipótese: o parser XML resolve uma entidade só quando o pedido chega 'por dentro' do hop seguinte; o desync é o transporte, o canário no seu receptor é a prova — se e somente se você observar isso no laboratório.

**Evidência e critério de sucesso.** A XXE isolada, o desync isolado e o que você de fato observou ao pensar a cadeia. Sem o write-up original, não há receita a transcrever.

**Armadilha e falso positivo.** Não complete esta ficha com detalhes de um post que não vimos. Título mais elogio não autorizam inventar o gadget XXE.

**Fonte no X.** [@albinowax — 18/03/2020 — post](https://x.com/albinowax/status/1240242517469265921)

*Resumo fiel do post:* @albinowax elogia um trabalho do @honoki que mostra como usar uma vulnerabilidade de HTTP request smuggling de baixo impacto para completar uma cadeia de exploit XXE. O post original ligado não estava mais disponível no momento da coleta.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## GraphQL e API

### 498. Backend GraphQL: batch de milhares de OTP num único request para burlar limite por pedido

**Categoria:** GraphQL e API

**Princípio e por que importa.** Rate limit por HTTP request falha se o body empacota N operações (batch/array aliases). Um único POST transporta milhares de tentativas de OTP/senha. A fronteira é a unidade de rate limit (request vs operação). Distinto de race de rate limit (051) e de ausência de limite (264/276). Mecanismo específico: batch GraphQL como multiplicador dentro de um request.

**Quando se aplica.** Quando há GraphQL in-scope e um fluxo OTP/login com limite aparente por request.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme batch/aliases permitidos (introspection ou teste de 2–3 aliases). 2) Com a conta A, envie um batch pequeno de OTPs errados. 3) Se todos forem avaliados sem bloqueio proporcional, documente. 4) Não envie milhares de verdade — evidência com N pequeno. 5) Pare ao demonstrar o bypass do contador.

**Exemplo hipotético.** Hipótese: 5 requests HTTP disparam lockout; 1 request com 50 aliases verifyOtp ainda avalia todos e aceita o código certo da conta A no alias 37.

**Evidência e critério de sucesso.** O body batch, os status por operação e o contador de rate limit que não escalou com N.

**Armadilha e falso positivo.** Flood real de OTP viola política. N=5..20 basta para a prova. Alguns servers limitam batch size — respeite o 429.

**Fonte no X.** [@daoud_youssef — 06/06/2022 — post](https://x.com/daoud_youssef/status/1533815679723491328)

*Resumo fiel do post:* @daoud_youssef responde a @MeAsHacker_HNA: se o backend suporte GraphQL, use graphql batch attack — pode enviar milhares de OTP numa única request.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Lógica de negócio, pagamentos e estados

### 424. Botões de compartilhar em redes: o parâmetro de URL (como &u=) pode virar open redirect de social preview — teste trocando o destino

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Share widgets costumam prefixar u, url, text ou href com o link canônico da página. Se o valor veio da query e não de um canônico do servidor, você desvia o preview. Distinto da 362 (confirmar OR e trocar destino) e da 304/382 (dorks de parâmetros): o sink é o botão de share e o impacto é preview/phishing via a própria UI do alvo.

**Quando se aplica.** Em páginas de produto, artigo ou convite que mostrem botões de Twitter/Facebook/LinkedIn/WhatsApp.

**Como validar em alvo autorizado ou laboratório.** 1) Localize os botões e os href. 2) Veja se u/url/text vêm da query. 3) Troque para o seu canário e veja o link gerado (362). 4) Não dispare o share para pessoas reais.

**Exemplo hipotético.** Hipótese: /item/12?u=https://cdn.alvo.example gera um botão 'compartilhar' que aponta para o seu canário.

**Evidência e critério de sucesso.** O href do botão antes e depois da troca.

**Armadilha e falso positivo.** Um share que sempre usa a URL canônica do servidor não é vulnerável. Open redirect isolado depende da policy (362).

**Fonte no X.** [@zseano — 28/03/2020 — post](https://x.com/zseano/status/1243882526898294784)

*Resumo fiel do post:* @zseano descreve o impacto de um bug divulgado: dá para mudar o parâmetro &u= para qualquer URL, e quando alguém usa os botões de compartilhar, a rede social compartilha a URL do atacante. Para testar, procure os botões de mídia social.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 425. Cartões sandbox: não use só a lista oficial (PayPal e similares) — ela costuma estar no filtro; outros PANs de teste ainda passam

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Blocklists memorizam os PANs de documentação. O conjunto de cartões de teste é maior (outros emissores, outros BINs de sandbox). Passar o filtro com um cartão de teste ainda é lógica de pagamento, não fraude se você para na evidência mínima. A 331 trata de cartão de teste que funciona em produção (evidência mínima, cancelar/estornar). Esta é a decisão tática: a lista óbvia está queimada.

**Quando se aplica.** Em checkouts de alvo autorizado que rejeitam os números da documentação pública do gateway.

**Como validar em alvo autorizado ou laboratório.** 1) Tente um PAN oficial de teste e anote a rejeição. 2) Use outros PANs de documentação de gateways, só no alvo autorizado. 3) Pare no primeiro sinal (pedido em sandbox, autorização de $0 ou estorno imediato). 4) Não conclua compra de bem real (331).

**Exemplo hipotético.** Hipótese: 4242… da documentação é recusado com 'test card not allowed'; outro PAN de sandbox documentado cria um pedido de teste de $1 que você cancela na hora.

**Evidência e critério de sucesso.** As duas respostas do checkout e o cancelamento/estorno.

**Armadilha e falso positivo.** Inventar PAN que não seja de documentação de teste é cartão alheio — fora deste guia. Não compre, não revenda, não tente furar 3DS de terceiros.

**Fonte no X.** [@zseano — 17/02/2020 — post](https://x.com/zseano/status/1229407768785846272)

*Resumo fiel do post:* @zseano, num fio sobre e-commerce: uma dica extra, ao usar cartão sandbox NÃO use só os da página do PayPal; eles tipicamente estão todos filtrados. Cave um pouco e você acha vários outros números sandbox que podem passar de alguns filtros.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 451. Desconto de aniversário em gift card, repetido e reciclado, pode virar dinheiro infinito — no laboratório, com o seu dinheiro

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Uma promoção ligada a um evento (aniversário) que não fica gravada como 'já usada', combinada com gift cards que voltam ao saldo depois de um fluxo de compra/reembolso, fecha um ciclo de criação de valor. A 049 é corrida em cupom/saldo/voto; a 331 é cartão de teste Stripe e evidência mínima. Esta é lógica de promoção recorrente + reciclagem de gift card.

**Quando se aplica.** Quando o app oferece gift cards, crédito de aniversário, ou qualquer bônus que deveria ser único por conta/ano.

**Como validar em alvo autorizado ou laboratório.** 1) Use apenas saldo e cartões seus, no programa autorizado. 2) Aplique o desconto uma vez, tente o ciclo que o texto descreve (repeat & recycle) até o mínimo que prove a tese — um segundo crédito indevido na sua conta. 3) Não drenar a empresa nem criar cartões para terceiros. 4) Evidência mínima e avise o programa.

**Exemplo hipotético.** Hipótese: a conta A ganha 20% no gift card no 'aniversário'; o cartão, depois de um reembolso, volta a aceitar o mesmo desconto no dia seguinte.

**Evidência e critério de sucesso.** Os dois ciclos na sua conta, os IDs dos cartões seus e o saldo extra. A imagem do tweet é complementar e não foi usada como fonte de passos extras.

**Armadilha e falso positivo.** Isso é fraude se feito fora de um programa. No guia, a reprodução para no mínimo que demonstra o ciclo, com dinheiro seu.

**Fonte no X.** [@intigriti — 14/05/2019 — post](https://x.com/intigriti/status/1128217148566966272)

*Resumo fiel do post:* @intigriti / @securinti, dica de bounty: compre gift cards com desconto de aniversário, depois repita e recicle os cartões para gerar dinheiro infinito. O post traz imagem complementar; o texto já sustenta o mecanismo (desconto de aniversário + reciclar gift cards).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Lógica de negócio e mass assignment

### 474. Mass assignment: não chute propriedades — ache um GET que já as devolve todas

**Categoria:** Lógica de negócio e mass assignment

**Princípio e por que importa.** A descoberta do campo privilegiado não precisa ser wordlist. O serializer de leitura costuma expor o modelo completo; o deserializer de escrita, se permissivo, aceita as mesmas chaves. O procedimento é inventário via GET, depois reapresentação controlada no PUT/PATCH. A 033 é o chute clássico (role/isAdmin). A ~124 (propriedades extras no JSON) é o irmão. Esta reforça o método Traceable: GET completo → lista de campos → teste de escrita, sem inventar nomes.

**Quando se aplica.** Quando há um GET de detalhe/objeto e um PUT/PATCH do mesmo recurso, típico de frameworks Rails/Laravel/Spring bind.

**Como validar em alvo autorizado ou laboratório.** 1) GET do objeto da conta A; extraia todas as chaves. 2) Marque as que a UI nunca envia (role, plan, balance, verified, internal). 3) No PUT/PATCH da conta A, reenvie uma chave canário com valor seu. 4) Confirme persistência com novo GET. 5) Não altere objetos de terceiros.

**Exemplo hipotético.** Hipótese: GET /api/me devolve {"email":"a@lab","plan":"free","isStaff":false}; PUT /api/me com isStaff:true persiste na conta A.

**Evidência e critério de sucesso.** O GET com o mapa de campos, o PUT canário e o GET pós-escrita.

**Armadilha e falso positivo.** Campo só de leitura no schema ainda pode aparecer no GET. Se o PUT ignorar, não é finding — é o comportamento esperado.

**Fonte no X.** [@traceableai — 07/01/2020 — post](https://x.com/traceableai/status/1214402222164992007)

*Resumo fiel do post:* @traceableai (API TIP 6/31): Mass Assignment é real. Frameworks modernos encorajam MA sem o time entender o risco. Na exploração, não chute nomes de propriedades: ache um GET que as devolve todas.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 480. Mass assignment para pular 'senha atual': o PUT /update_user aceita password sem o POST /rest_pass

**Categoria:** Lógica de negócio e mass assignment

**Princípio e por que importa.** O step-up 'digite a senha atual' vive num endpoint; o modelo User no update genérico pode expor o campo password/passwordHash. MA no update quebra o step-up e, se houver cookie session, reabre CSRF de troca de senha. A 033/474 são MA genérico de campos privilegiados. A 264 é ausência de rate limit no step-up. Esta é MA como bypass específico do gate 'senha atual', com nota de CSRF.

**Quando se aplica.** Quando existe fluxo 'change password' com senha antiga e um perfil/update genérico paralelo.

**Como validar em alvo autorizado ou laboratório.** 1) Na conta A, observe POST /change_password (exige old). 2) No PUT /users/me, tente password/new_password com valor seu, sem old. 3) Confirme login com a nova senha. 4) Se a sessão for cookie, avalie CSRF no PUT. 5) Não altere senha de terceiros.

**Exemplo hipotético.** Hipótese: POST /rest_pass sem old_password → 400; PUT /update_user {"password":"Nova!lab1"} → 200 e o próximo login da conta A usa a nova.

**Evidência e critério de sucesso.** Os dois endpoints, o PUT sem old e o login subsequente da conta A.

**Armadilha e falso positivo.** Alguns apps aceitam password no update mas exigem header de step-up. Se o step-up estiver presente, não é bypass.

**Fonte no X.** [@InonShkedy — 13/01/2020 — post](https://x.com/InonShkedy/status/1216770040294326272)

*Resumo fiel do post:* @InonShkedy (API TIP 13/31): use Mass Assignment para bypassar mecanismos de segurança. Ex.: POST /api/rest_pass exige senha antiga; PUT /api/update_user vulnerável a MA pode atualizar a senha sem enviar a antiga (e habilita CSRF nesse fluxo).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Autenticação e rate limit

### 476. AuthN em produção costuma ter anti-brute; em non-prod o rate limit frequentemente está desligado — teste o ambiente autorizado

**Categoria:** Autenticação e rate limit

**Princípio e por que importa.** A mesma rota /login pode ter controles diferentes por ambiente. Staging/dev frequentemente herda o código sem o WAF/rate-limit. A fronteira é de configuração, não de lógica de senha. A 051 (race vs rate limit), 264 (step-up sem limite) e 276 (e-mail reset) são achados de ausência de limite. Esta é a decisão de ONDE olhar: non-prod autorizado quando prod está protegido.

**Quando se aplica.** Quando o programa inclui staging/dev no escopo e o /login de produção já bloqueia após N tentativas.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme na política se non-prod está in-scope. 2) Repita o mesmo teste leve de AuthN (poucas tentativas da conta A) no host de staging. 3) Compare headers/status de bloqueio. 4) Relate a ausência de rate limit no ambiente autorizado, sem wordlist. 5) Não use non-prod para atacar contas alheias.

**Exemplo hipotético.** Hipótese: api.alvo.test bloqueia após 5 senhas; staging.alvo.test aceita 30 tentativas da conta A sem captcha — evidência de config frouxa no ambiente in-scope.

**Evidência e critério de sucesso.** Os timestamps e status nos dois hosts com a mesma conta de teste e poucas tentativas.

**Armadilha e falso positivo.** Staging fora de escopo não vira finding. Flood mesmo em staging pode derrubar o ambiente — evidência mínima.

**Fonte no X.** [@traceableai — 20/01/2020 — post](https://x.com/traceableai/status/1219342162904485888)

*Resumo fiel do post:* @traceableai (API TIP 20/31): testando AuthN em produção, há boa chance de anti-brute. DevOps costuma desligar rate limiting em non-production — não esqueça de testá-los.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 484. Nunca assuma um único AuthN: teste /mobile/login, /v3/login, /magic_link e irmãos

**Categoria:** Autenticação e rate limit

**Princípio e por que importa.** Cada superfície de login (mobile, magic link, SSO, legacy) é um handler com política própria de MFA, rate limit e lockout. Endurecer o /login web não protege o /mobile/login. A 408 (grant_type sem MFA) é OAuth. A 476 é non-prod. Esta é multiplicidade de endpoints AuthN no mesmo produto.

**Quando se aplica.** Quando o app tem web+mobile+magic link, ou quando o JS revela rotas de login alternativas.

**Como validar em alvo autorizado ou laboratório.** 1) Inventarie rotas de AuthN no tráfego e no JS. 2) Para cada uma, teste com a conta A: MFA obrigatório? rate limit? resposta verbosa? 3) Compare políticas. 4) Relate a rota mais fraca com evidência mínima. 5) Sem wordlist.

**Exemplo hipotético.** Hipótese: /login web pede TOTP; /api/mobile/login devolve JWT só com senha; /magic_link não expira o token após uso.

**Evidência e critério de sucesso.** A matriz rota×controle (MFA/rate/expiração) com a conta A.

**Armadilha e falso positivo.** Magic link 'sem senha' não é bug se o e-mail for o fator. O bug é ausência de MFA quando a política do produto promete MFA universal.

**Fonte no X.** [@InonShkedy — 02/01/2020 — post](https://x.com/InonShkedy/status/1212620991505084416)

*Resumo fiel do post:* @InonShkedy (API TIP 2/31): nunca assuma que há só uma forma de autenticar. Apps modernas têm vários EPs de AuthN: /api/mobile/login, /api/v3/login, /api/magic_link etc. Ache e teste todos para problemas de AuthN.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Sessão, OAuth e ATO

### 408. Substituição de grant_type pode desligar o MFA (preso só ao fluxo do browser); a presença de password grant já é achado

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** O servidor de autorização deve aplicar o mesmo MFA a todos os grants que emitem token. Se só o authorization_code pede o segundo fator, outro grant vira porta dos fundos. Distinto da 188 (login CSRF OAuth) e da 398 (allowlist *.example.com): aqui o eixo é o grant type e a política de MFA.

**Quando se aplica.** Em SSO, 'continuar com Google/GitHub' e em qualquer Authorization Server que você esteja autorizado a testar, inclusive se o programa inclui MCP.

**Como validar em alvo autorizado ou laboratório.** 1) Liste os grant_types que o AS anuncia (incluindo password). 2) Com um cliente e contas suas, compare o desafio MFA no fluxo do browser versus noutro grant. 3) Password grant presente, mesmo sem bypass, já entra no relatório. 4) Não capture tokens de usuários reais.

**Exemplo hipotético.** Hipótese: o login web pede TOTP, mas grant_type=password com o mesmo user/senha da sua conta devolve o token sem o segundo fator.

**Evidência e critério de sucesso.** Os dois fluxos, os desafios apresentados e o token (mascarado) só da sua conta.

**Armadilha e falso positivo.** Não trate 'MCP é OAuth' como um passo de exploit; trate como superfície a incluir no mapa se estiver no escopo.

**Fonte no X.** [@BRuteLogic — 22/10/2026 — post](https://x.com/BRuteLogic/status/2113286115658457482)

*Resumo fiel do post:* @BRuteLogic: OAuth é a camada de login da web moderna. Uma das técnicas originais que cita é Grant Type Substitution levando a MFA bypass — o MFA está preso só ao fluxo do browser; troque o grant type e o MFA desaparece (cita CVE-2024-37893). A presença do password grant em si já vale reportar. E MCP agora é OAuth, quase ninguém testa.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 459. Corrigir o XSS não invalida o token que o XSS poderia ter levado — sobretudo um refresh token

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Há dois bugs: o sink de XSS e a longevidade/revogação da sessão. Patch no HTML não gira tokens já emitidos. Um refresh token de vida longa amplia o impacto residual depois do fix. Distinto da 426 (XSS sem cookie no host) e da 280 (2FA). Aqui o eixo é a higiene de sessão depois do patch, não o sink em si.

**Quando se aplica.** Quando você reporta XSS autenticado, ou quando discute se 'só XSS' já inclui o roubo de sessão como impacto residual.

**Como validar em alvo autorizado ou laboratório.** 1) No relatório, separe o sink (XSS) da pergunta de revogação (os tokens existentes continuam válidos?). 2) Não exfiltre tokens de terceiros para 'provar' — descreva o que o sink alcança na sua sessão. 3) Se o programa tiver política de session invalidation, cite-a.

**Exemplo hipotético.** Hipótese: o stored XSS da conta A lê document.cookie da sua própria sessão; o programa corrige o markup na semana seguinte, mas o cookie da conta A ainda vale — o report registra as duas peças.

**Evidência e critério de sucesso.** O sink comprovado na sua sessão e o que a política diz sobre revogação após XSS.

**Armadilha e falso positivo.** Não roube sessões alheias para argumentar. 'O token poderia ter sido levado' é impacto hipotético autorizado; exfiltrar o de terceiros não é.

**Fonte no X.** [@terjanq — 07/11/2023 — post](https://x.com/terjanq/status/1721920547582259313)

*Resumo fiel do post:* @terjanq: o XSS pode ser corrigido e você poderia ter obtido o token de sessão há dez anos, ainda válido. As empresas revogam todos os tokens de sessão quando corrigem um XSS? Definitivamente não. Nesse caso o XSS é um problema separado de expor o token, especialmente se for um refresh token.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 473. API só com Authorization header (sem cookie): CSRF fica fora do jogo por desenho

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** CSRF exige que o browser anexe credencial automaticamente (cookie). Bearer/API-key no header Authorization só viaja se o JS da origem atacante o tiver — o que já é XSS/roubo, não CSRF clássico. A decisão de triagem muda: não gaste ciclo montando PoC CSRF contra API bearer-only. A 343 e a 366 encadeiam CSRF com XSS/ping. Esta ficha é o critério negativo: quando NÃO caçar CSRF (AuthN só por header, sem cookie).

**Quando se aplica.** Quando o app mobile/SPA manda só Authorization: Bearer e Set-Cookie está ausente nos fluxos da API.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme se algum cookie de sessão é enviado nas chamadas da API (DevTools/proxy). 2) Se só houver Authorization e ele não for espelhado em cookie, classifique CSRF clássico como N/A para esses endpoints. 3) Redirecione esforço para BOLA, mass assignment e AuthZ. 4) Se existir cookie paralelo (web + API), CSRF volta ao jogo na face web.

**Exemplo hipotético.** Hipótese: o SPA guarda o JWT em memória e manda Authorization; um form cross-site não consegue forjar a chamada. Você anota 'CSRF N/A por desenho' e foca em BOLA no mesmo endpoint.

**Evidência e critério de sucesso.** A captura mostrando Authorization sem Cookie nas rotas da API, ou o cookie presente na face web.

**Armadilha e falso positivo.** SPA que também grava o token em cookie (ou dual auth) ainda sofre CSRF. Verifique os dois canais. XSS que lê o Bearer continua sendo impacto.

**Fonte no X.** [@InonShkedy — 11/01/2020 — post](https://x.com/InonShkedy/status/1216057318288216064)

*Resumo fiel do post:* @InonShkedy (API TIP 11/31): se a API usa Authorization header, esqueça CSRF. Se o mecanismo de autenticação não suporte cookies, a API está protegida contra CSRF por desenho.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 497. Backup codes de 2FA: peça a geração e veja se vazam códigos válidos; explore outros abusos do fluxo

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Backup codes são credenciais de segundo fator de uso único. Bugs típicos: códigos devolvidos em JSON de audit; regeneração sem step-up; códigos antigos ainda válidos após regenerar; geração sem rate limit. O impacto é bypass de 2FA na conta. Não fatiar a mega-lista 2FA em dezenas de fichas (decisão de sessão). Uma ficha focada em backup codes, distinta de MFA grant_type (408) e de rate limit genérico.

**Quando se aplica.** Quando a conta A tem 2FA com backup/recovery codes.

**Como validar em alvo autorizado ou laboratório.** 1) Na conta A, abra o fluxo de backup codes. 2) Observe se a resposta de rede contém os códigos em claro além da UI. 3) Regenere e teste se os antigos ainda valem. 4) Tente gerar sem reauth. 5) Não use códigos de terceiros.

**Exemplo hipotético.** Hipótese: GET /api/2fa/backup-codes devolve a lista em JSON após só o session cookie, sem senha; um XSS + esse EP bypassa 2FA.

**Evidência e critério de sucesso.** O request que vaza/regenera e o login com um código canário da conta A.

**Armadilha e falso positivo.** Mostrar os códigos no HTML da UI após reauth é o desenho esperado — não é bug. O bug é vazamento sem step-up ou reuse após rotação.

**Fonte no X.** [@wtf_yodhha — 15/12/2024 — post](https://x.com/wtf_yodhha/status/1868346870239785360)

*Resumo fiel do post:* @wtf_yodhha (2FA Testing Tips): 16. Backup Code Abuse — após login, gere pedido de backup code e veja se vaza códigos válidos. 21. Backup Code Misuse — explore outras formas de misuse/gerar backup codes.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## XSS e cliente

### 401. RPO (relative path overwrite) ainda produz XSS em programas atuais — não é só coisa de browser antigo

**Categoria:** XSS e cliente

**Princípio e por que importa.** Relative Path Overwrite nasce de CSS/imports com caminho relativo combinados com um path que o atacante controla. O post afirma que a classe ainda aparece em alvos reais e não depende só de IE antigo. Não existia ficha de RPO nas 001–400. O artigo ligado é complementar: não inventamos o gadget visual; usamos a tese textual (vale a pena procurar; não é só browser velho).

**Quando se aplica.** Quando a página importa CSS ou scripts com caminho relativo e a URL admite path extra ou encoding que o servidor normaliza diferente do browser.

**Como validar em alvo autorizado ou laboratório.** 1) Leia o write-up ligado para o mecanismo. 2) No alvo autorizado, procure imports relativos e paths que você controla. 3) Reproduza só com um canário na sua sessão. 4) Não invente passos que estejam só no artigo se você não o abrir.

**Exemplo hipotético.** Hipótese: /app/perfil/ aceita /app/perfil/..%2f e o CSS relativo passa a ser servido de um path que você controla no laboratório, executando o canário.

**Evidência e critério de sucesso.** O import relativo, o path efetivo e o canário na sua sessão, com o write-up citado como complementar.

**Armadilha e falso positivo.** Título sem o artigo não ensina o gadget completo. Se o CSS é absoluto ou o path é rígido, RPO não se aplica.

**Fonte no X.** [@filedescriptor — 05/06/2018 — post](https://x.com/filedescriptor/status/1003941130742853632)

*Resumo fiel do post:* @filedescriptor: finalmente escreveu o RPO XSS no Google. RPO merece mais atenção: encontrou vários bugs de RPO em programas de bug bounty e pentests, e não se limita a browsers antigos.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 420. O desktop filtrou o XSS; a API mobile (ou o app que fala com ela) pode não filtrar o mesmo campo

**Categoria:** XSS e cliente

**Princípio e por que importa.** Dois clientes, dois sanitizers. A 298 já pede para olhar desktop versus mobile como superfícies. Esta isola o caso XSS: o filtro HTML do site não é o da API JSON que o app consome. Não é a 298 genérica: o mecanismo é a divergência de sanitizer entre o front web e a API mobile no mesmo campo.

**Quando se aplica.** Quando o app mobile ou o endpoint /api/mobile|/m.|. o mesmo recurso com outro User-Agent.

**Como validar em alvo autorizado ou laboratório.** 1) Capture o request do campo no desktop e na API mobile (sua conta). 2) Envie o mesmo canário nos dois. 3) Compare o que foi persistido e o que cada cliente renderiza. 4) Só a sua sessão.

**Exemplo hipotético.** Hipótese: a bio no www escapa <; o PATCH /api/mobile/profile grava cru e o WebView do app executa o canário.

**Evidência e critério de sucesso.** Os dois corpos persistidos e o render em cada cliente.

**Armadilha e falso positivo.** User-Agent spoofing agressivo pode sair da policy. Prefira o app oficial ou o endpoint documentado.

**Fonte no X.** [@zseano — 11/11/2020 — post](https://x.com/zseano/status/1326541789155610626)

*Resumo fiel do post:* @zseano: depende de como a API funciona, para que serve, quais params usa. Em geral procura IDORs e também os usa para passar de 'filtros' — uma vez achou XSS filtrado no site desktop, mas a API mobile não filtrava — ou para vazar/manipular informação.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 429. Você não precisa fechar a tag: um filtro que espera o '>' final pode falhar no payload aberto

**Categoria:** XSS e cliente

**Princípio e por que importa.** Alguns sanitizers do próprio app só disparam a regra quando veem o '>' que fecha a tag. Um elemento aberto, com o resto comentado via //, pode chegar ao parser do browser sem passar por essa regra. A 293 pede o contrário — fechar as tags HTML já abertas pelo sink antes de colocar o payload. Aqui o movimento é não fechar a tag do próprio payload, porque o filtro espera esse '>'.

**Quando se aplica.** Quando um <svg onload=...> ou similar é removido só se termina com '>', e o mesmo início sobrevive sem o fechamento.

**Como validar em alvo autorizado ou laboratório.** 1) No sink autorizado, confirme o contexto com um canário inofensivo. 2) Compare a versão fechada com a versão aberta (// no lugar do '>'). 3) Use alerta canário na sua sessão, nunca um payload contra terceiros. 4) Trate isso como teste do sanitizer do app, não como objetivo de furar WAF de borda.

**Exemplo hipotético.** Hipótese: o filtro apaga <svg onload=CANARY> e deixa passar <svg onload=CANARY// no comentário da sua conta.

**Evidência e critério de sucesso.** As duas respostas lado a lado e o canário disparando só na versão aberta, na sua sessão.

**Armadilha e falso positivo.** O exemplo clássico usa alert(1) — no guia isso é ilustração. Em produção autorizada, use um canário que só você vê. Não transforme a dica em receita para burlar WAF de CDN.

**Fonte no X.** [@BRuteLogic — 28/08/2017 — post](https://x.com/BRuteLogic/status/902157479089459200)

*Resumo fiel do post:* @BRuteLogic, dica de XSS: você não precisa fechar as tags. Às vezes o filtro é contornado porque espera um '>' de fechamento, como em <svg onload=alert(1)//

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 430. Comece a tag com letra maiúscula: filtros fracos às vezes só olham o nome em minúsculas

**Categoria:** XSS e cliente

**Princípio e por que importa.** Um blacklist que compara com 'script', 'svg' ou 'img' em minúsculas pode deixar passar <Script>, <Svg> ou <Img> se não normaliza o HTML antes de decidir. Não havia ficha nas 001–425 sobre capitalização do nome da tag como sonda do sanitizer. É um mecanismo distinto da 293 (fechar tags) e da 429 (não fechar o '>').

**Quando se aplica.** Quando o filtro remove a tag em minúsculas e a página ainda aceita HTML no mesmo sink.

**Como validar em alvo autorizado ou laboratório.** 1) Envie o canário com a tag em minúsculas e depois com a inicial maiúscula (ou CASE misto). 2) Veja o HTML persistido na sua sessão. 3) Só descreva o que o parser do app fez. 4) Teste do sanitizer do app, com evidência mínima.

**Exemplo hipotético.** Hipótese: <svg onload=CANARY> é removido, <Svg onload=CANARY> chega intacto no perfil da conta A.

**Evidência e critério de sucesso.** Os dois HTMLs persistidos e o canário visível só na variante maiúscula.

**Armadilha e falso positivo.** Browsers modernos tratam tags HTML como case-insensitive; o que muda é o filtro do app, não o parser do Chrome. Se o app já normaliza para minúsculas antes do blacklist, a sonda falha — e isso também é dado.

**Fonte no X.** [@BRuteLogic — 26/08/2017 — post](https://x.com/BRuteLogic/status/901461909450481664)

*Resumo fiel do post:* @BRuteLogic, dica de XSS: comece sempre as tags com letra maiúscula — você nunca sabe o quão fraco é o filtro do outro lado.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 431. Com <base href> você redireciona scripts relativos do documento — use um receptor seu, não o de terceiros

**Categoria:** XSS e cliente

**Princípio e por que importa.** A tag <base> redefine a URL-base do documento. Um <script src=app.js> relativo passa a ser pedido ao host que você colocou no href. Isso prova execução se o sanitizer deixa <base> e o app carrega JS relativo. O levantamento de títulos das 001–400 não tinha ficha de base href. É um sink de markup diferente da 440 (dangling markup sem <base>).

**Quando se aplica.** Quando a página inclui scripts ou recursos com caminho relativo e o sink aceita HTML o bastante para injetar <base>.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme os scripts relativos no HTML. 2) Injete <base href=//SEU-RECEPTOR?> só na sua sessão, com canário no arquivo que o app pediria. 3) Não aponte o href para um serviço de terceiros contra o alvo — o tweet cita knoxss como exemplo de receptor; no guia o receptor é seu. 4) Evidência mínima e limpeza.

**Exemplo hipotético.** Hipótese: /app/home carrega src=widget.js; com <base href=//canario.seu-lab.test?> o browser pede https://canario.seu-lab.test/widget.js e o canário registra o hit da sua sessão.

**Evidência e critério de sucesso.** O <base> persistido, o request relativo desviado e o hit no seu receptor.

**Armadilha e falso positivo.** Trate filtro/WAF como teste do sanitizer do app, não como meta de furar a WAF de borda. Se os scripts já são absolutos, <base> não os move.

**Fonte no X.** [@BRuteLogic — 07/05/2018 — post](https://x.com/BRuteLogic/status/993549524772802560)

*Resumo fiel do post:* @BRuteLogic: use o servidor do knoxss para provar XSS quando um script nativo chama qualquer arquivo JS com caminho relativo. Pode ajudar a contornar filtro ou WAF. O exemplo é <base href=//knoxss.me? e funciona em http ou https, com // ou \\ , com ? ou # (%23) ou com '>' se preferir.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 432. Num sink com duas reflexões, um payload que fecha a primeira e abre a segunda pode passar se o filtro só olha o que vem depois do handler

**Categoria:** XSS e cliente

**Princípio e por que importa.** Com duas reflexões do mesmo input, um único string pode completar a primeira ocorrência e iniciar a segunda. Se o filtro inspeciona só o que vem imediatamente após o nome do handler, o trecho entre as duas reflexões escapa à regra. Distinto da 429 (tag sem '>') e da 434 (comentário depois do '='): aqui o mecanismo é a reflexão dupla coordenada por um delimitador (crase) que serve aos dois sinks.

**Quando se aplica.** Quando o mesmo parâmetro aparece duas vezes no HTML (atributo + texto, ou dois handlers) e o filtro olha só o entorno de um deles.

**Como validar em alvo autorizado ou laboratório.** 1) Marque as duas reflexões com canários distintos. 2) Monte um payload mínimo que feche o primeiro contexto e abra o segundo, como no exemplo do post. 3) Dispare só na sua sessão. 4) Teste do sanitizer do app, não da WAF de borda.

**Exemplo hipotético.** Hipótese: o nome do produto reflete dentro de um valor entre crases e de novo num atributo; o string do autor liga os dois e o OnLoad do Svg executa o canário da conta A.

**Evidência e critério de sucesso.** As duas reflexões, o payload único e o canário na sua sessão. A demo ligada é complementar.

**Armadilha e falso positivo.** Sem a segunda reflexão o payload não se fecha. Não reporte 'bypass de WAF' como objetivo; descreva o que o sanitizer do app deixou passar.

**Fonte no X.** [@BRuteLogic — 02/08/2021 — post](https://x.com/BRuteLogic/status/1422198227491770368)

*Resumo fiel do post:* @BRuteLogic: isso pode ajudar a contornar algum filtro/WAF se ele só verifica caracteres regulares depois do event handler, em cenários de reflexão múltipla. O exemplo é um payload com crase que abre alert?.(1), fecha aspas e insere <Svg/OnLoad='  (demo no laboratório do autor).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 433. location=textContent executa sem alert(1) — e o 'tag blending' serve para esconder a chamada

**Categoria:** XSS e cliente

**Princípio e por que importa.** Atribuir location ao textContent de um elemento faz o browser navegar para o texto daquele nó. Se esse texto for um javascript: (ou equivalente) que você controla, há execução sem escrever alert( na fonte. Não havia ficha de location=textContent nas 001–425. A 116 trata XSS via API que não dispara em HTML; aqui o sink é DOM e o ponto é abandonar o oráculo alert(1).

**Quando se aplica.** Quando o sanitizer bloqueia alert/prompt/eval mas ainda permite atribuições a location e lê textContent de um nó que você influencia.

**Como validar em alvo autorizado ou laboratório.** 1) No laboratório autorizado, confirme se algum handler ou markup aceita location=textContent. 2) Coloque o canário no textContent de um elemento seu, não num javascript: contra terceiros. 3) O artigo de tag blending é complementar: não invente os truques visuais se você não o abrir. 4) Evidência mínima na sua sessão.

**Exemplo hipotético.** Hipótese: um <svg onload=location=textContent> sobrevive e o textContent do svg é um URL de canário que só a sua sessão visita.

**Evidência e critério de sucesso.** O markup persistido, o textContent e a navegação da sua sessão ao canário. Blog e PoC do autor são complementares.

**Armadilha e falso positivo.** Não reproduza o payload completo do blog se você não o leu. 'Fool a filter' no tweet descreve o sanitizer do app; não use isso como receita contra WAF de CDN.

**Fonte no X.** [@BRuteLogic — 22/11/2022 — post](https://x.com/BRuteLogic/status/1595063679485091842)

*Resumo fiel do post:* @BRuteLogic: esqueça alert(1) de novo. location=textContent. É fácil esconder a chamada da função com a técnica exclusiva de 'Tag Blending', o que abre espaço para enganar um filtro. Mais curto, baseado no post do blog. Há um PoC e o artigo ligados.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 434. Entregue ao filtro o que ele espera, de outro jeito: um comentário pode quebrar a regra que procura '(' depois do '='

**Categoria:** XSS e cliente

**Princípio e por que importa.** O filtro ancora a regra numa sequência rígida (handler, '=', depois '(' antes do '>'). Um comentário de bloco /* ... */ no meio dessa sequência satisfaz o que o filtro 'espera' ver e ao mesmo tempo empurra o '(' para um lugar que a regra não cobre — inclusive passando um '>' dentro do comentário. Distinto da 429 (tag sem fechar) e da 432 (duas reflexões): o mecanismo aqui é o comentário que quebra a âncora handler='...('.

**Quando se aplica.** Quando o sanitizer some com onerror=alert(1) mas aceita o mesmo handler se um comentário aparece entre o '=' e o '('.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme a regra com um canário linear (é removido). 2) Introduza um comentário mínimo como no exemplo do post, ainda com canário. 3) Só na sua sessão. 4) Teste do sanitizer do app.

**Exemplo hipotético.** Hipótese: onerror=CANARY(1) é apagado, mas OnError="CANARY/*>*/(1)" persiste no comentário da conta A e o parser do browser executa depois de fechar o comentário.

**Evidência e critério de sucesso.** As duas variantes e o canário visível só na segunda, na sua sessão.

**Armadilha e falso positivo.** O snippet usa alert(1) como ilustração. Em caçada autorizada substitua por um oráculo seu. Não descreva isso como 'furar a WAF'.

**Fonte no X.** [@BRuteLogic — 20/04/2022 — post](https://x.com/BRuteLogic/status/1516794249269948422)

*Resumo fiel do post:* @BRuteLogic, uma das melhores dicas de bypass de XSS: dê aos filtros o que eles talvez esperem, mas de um jeito diferente. Se o filtro procura principalmente um '(' depois de um event handler mais '=' e antes de um '>', pode ser enganado com <Tag OnEvent="alert/*>*/(1)".

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 436. DOM clobbering também atinge classes: querySelector('.x') devolve o primeiro nó — inclusive um <body class=x>

**Categoria:** XSS e cliente

**Princípio e por que importa.** Clobbering não se limita a id/name virando propriedades de window/document. Se o código faz querySelector('.classe') e você consegue injetar um nó anterior com essa classe (no exemplo, um body com a mesma classe), o primeiro match deixa de ser o que o app esperava. Não havia ficha dedicada de DOM clobbering nos títulos das 001–400. Esta traz o mecanismo concreto (classe + querySelector + primeiro match), não só o nome da classe de bug.

**Quando se aplica.** Quando há HTML injection e o JS da página seleciona nós por classe, especialmente para decidir um sink (URL, token, configuração).

**Como validar em alvo autorizado ou laboratório.** 1) Ache querySelector/querySelectorAll por classe no JS in-scope. 2) Veja se o sink HTML permite um elemento com essa classe antes do nó legítimo. 3) No laboratório, mostre que o primeiro match passou a ser o seu nó (ou o body, como no post). 4) Canário na sua sessão; não clobberar sessão de terceiros.

**Exemplo hipotético.** Hipótese: o app faz querySelector('.cfg') para ler um data-url; você injeta <body class=cfg> e o primeiro match deixa de ser o div interno.

**Evidência e critério de sucesso.** O seletor no JS, o HTML injetado e o nó que querySelector passou a devolver na sua sessão.

**Armadilha e falso positivo.** Sem um sink que leia o resultado do seletor, clobberar a classe é só curiosidade de DOM. O post mostra o mecanismo, não um ATO pronto.

**Fonte no X.** [@garethheyes — 04/12/2022 — post](https://x.com/garethheyes/status/1599365085998481408)

*Resumo fiel do post:* @garethheyes: você pode clobberar classes se o site usa querySelector(). O exemplo é um <div class=x> seguido de <body class=x>; como querySelector devolve o primeiro elemento, ele é clobberado com body.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 438. Prototype pollution não precisa terminar em DOM XSS: procure gadgets que não sejam XSS

**Categoria:** XSS e cliente

**Princípio e por que importa.** A fonte (merge inseguro que polui Object.prototype) é só o começo. O gadget — a propriedade herdada que um sink lê depois — pode ser RCE, SSRF, bypass de authZ ou mudança de comportamento, não apenas um innerHTML. A 076 cobre pollution genérica via merge de JSON. Esta muda o alvo da cadeia: gadget que não é DOM XSS, em vez de parar no alert típico.

**Quando se aplica.** Quando você já tem uma fonte de PP (JSON merge, query, postMessage) e o scanner só aponta gadgets de XSS, ou nenhum gadget óbvio.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme a fonte com um canário de propriedade inofensiva na sua sessão. 2) Procure no código quais propriedades o backend/cliente lê do objeto sem hasOwnProperty. 3) Encadeie só até um efeito observável e autorizado (flag, URL de callback sua). 4) Não persista pollution destrutiva no processo.

**Exemplo hipotético.** Hipótese: o merge aceita __proto__.e o app lê options.timeout ou options.baseURL herdados para montar um pedido ao seu receptor, sem nenhum sink de HTML.

**Evidência e critério de sucesso.** A fonte, a propriedade herdada e o efeito não-XSS na sua conta ou no seu receptor.

**Armadilha e falso positivo.** O autor diz que não aprofundou e não é caçador. Não invente o gadget: ou você o vê no código/comportamento, ou não há report.

**Fonte no X.** [@garethheyes — 24/06/2022 — post](https://x.com/garethheyes/status/1540421640798015490)

*Resumo fiel do post:* @garethheyes: cadeias de gadgets de prototype pollution que não sejam DOM XSS seriam super interessantes; deu uma olhada rápida, não passou muito tempo nisso e não é caçador de bug bounty. Acha que há muitas fontes de prototype pollution que poderiam ser encadeadas.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 439. localStorage no formato getter (localStorage.chave), e não get(), pode virar gadget de prototype pollution

**Categoria:** XSS e cliente

**Princípio e por que importa.** localStorage.key lê a propriedade no objeto. Se a chave não existe como own property, a cadeia de protótipos entra em jogo. localStorage.getItem(key) não segue esse caminho. O formato da API decide se a pollution chega ao valor lido. A 323 fala de chaves de localStorage que refletem XSS; a 076 é PP genérica. Aqui o ponto é o getter versus getItem como gadget específico.

**Quando se aplica.** Quando o JS faz localStorage.token ou localStorage[nome] e você já tem (ou suspeita de) uma fonte de PP na mesma origem.

**Como validar em alvo autorizado ou laboratório.** 1) Busque no JS in-scope usos de localStorage sem getItem/setItem. 2) No laboratório, polua só uma propriedade canário e leia de volta via getter. 3) Não escreva segredos de terceiros no storage. 4) Evidência mínima e recarregue para limpar o lado cliente.

**Exemplo hipotético.** Hipótese: o app faz apiKey = localStorage.apiKey; com PP você faz o getter devolver a URL do seu receptor em vez de undefined, só na sua sessão.

**Evidência e critério de sucesso.** O trecho que usa o getter, a pollution canário e o valor lido de volta.

**Armadilha e falso positivo.** Se o código só usa getItem, este gadget não se aplica. Não trate 'localStorage existe' como finding.

**Fonte no X.** [@garethheyes — 21/10/2022 — post](https://x.com/garethheyes/status/1583455855399555074)

*Resumo fiel do post:* @garethheyes: localStorage é vulnerável a prototype pollution quando o site usa o formato getter e não o método get().

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 440. Dangling markup no DOM também funciona sem a tag <base> — mas o post avisa que pede dois cliques

**Categoria:** XSS e cliente

**Princípio e por que importa.** Dangling markup extrai o HTML que vem depois do ponto de injeção (form, input hidden, etc.) sem precisar de JS. A variante do post dispensa <base> e, em troca, pede duas interações do usuário. O artigo ligado é a fonte do mecanismo completo. Não havia ficha de dangling markup nas 001–400. Distinta da 431, que usa <base href> para desviar scripts relativos.

**Quando se aplica.** Quando há HTML injection sem script, o CSP bloqueia JS, e depois do sink ainda aparece markup sensível (tokens, CSRF, PII da sua conta).

**Como validar em alvo autorizado ou laboratório.** 1) Leia o artigo complementar antes de montar o markup. 2) No alvo autorizado, injete só o suficiente para capturar um canário seu no HTML seguinte, na sua sessão. 3) Não envie o restante da página a um servidor de terceiros. 4) Registre que o fluxo pede dois cliques, como o post afirma.

**Exemplo hipotético.** Hipótese: um comentário aberto no seu perfil captura o token CSRF que o HTML seguinte declara; o laboratório do autor ilustra a variante sem <base>.

**Evidência e critério de sucesso.** O markup injetado, o recorte do HTML seguinte na sua sessão e a citação do artigo complementar. Não inventamos o gadget visual do paper.

**Armadilha e falso positivo.** O Auditor XSS citado é histórico (veja 435). Dois cliques mudam a severidade em muitos programas — declare a interação. Sem abrir o artigo, não descreva passos que estejam só lá.

**Fonte no X.** [@garethheyes — 23/07/2018 — post](https://x.com/garethheyes/status/1021374996898336768)

*Resumo fiel do post:* @garethheyes: dangling markup baseado em DOM, versão 2, sem a tag base, porém exige dois cliques. Também contornava o XSS Auditor. Aponta um laboratório e o post original sobre evadir CSP com dangling markup no DOM.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 442. postMessage que faz parse de JSON e depois um merge é fonte clássica de prototype pollution no cliente

**Categoria:** XSS e cliente

**Princípio e por que importa.** Um listener que faz JSON.parse da mensagem e mergeia o objeto no estado da página trata __proto__ como chave comum. Essa é uma fonte de PP via postMessage, distinta da PP via query string ou body HTTP. A 180/322/336/388 cobrem postMessage genérico ou origens. A 076 é merge de JSON em geral. Esta liga as duas: listener + parse + merge como fonte específica, e registra que o autor não viu em produção.

**Quando se aplica.** Quando a página escuta message, faz JSON.parse e mistura o resultado num objeto existente.

**Como validar em alvo autorizado ou laboratório.** 1) Leia o listener (origem checada? parse? merge?). 2) No laboratório, envie de uma origem sua uma mensagem JSON com uma chave canário de protótipo. 3) Veja se o DOM Invader ou o comportamento confirma. 4) Não dispare mensagens contra páginas de terceiros.

**Exemplo hipotético.** Hipótese: widget.alvo.test aceita postMessage da sua origem de teste, faz parse e Object.assign no config; um canário herdado aparece em config.x.

**Evidência e critério de sucesso.** O listener, a mensagem da sua origem e a propriedade herdada na sua sessão. O autor frisa que não achou o padrão na natureza — trate como hipótese a confirmar.

**Armadilha e falso positivo.** Sem o merge depois do parse, JSON.parse sozinho não polui o protótipo. Não reporte 'o app usa postMessage' como finding.

**Fonte no X.** [@garethheyes — 03/09/2022 — post](https://x.com/garethheyes/status/1565979958685605888)

*Resumo fiel do post:* @garethheyes: isso pode ajudar prototype pollution porque trata __proto__ como propriedade comum, não como setter. Dá para usar em listeners de web messages que fazem parse de JSON e depois têm uma operação de merge. Nunca encontrou isso na natureza, mas o DOM Invader detecta.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 443. Se o gadget roda antes da prototype pollution, a cadeia morre — procure outro gadget ou dispare no hashchange

**Categoria:** XSS e cliente

**Princípio e por que importa.** Fonte e gadget têm ordem temporal. Poluir depois que o código já leu a propriedade não altera o valor já copiado. Um evento posterior (hashchange, navegação interna) pode reler o gadget já poluído. A 438 pede gadgets não-XSS; esta trata da janela de tempo entre a fonte e o uso do gadget — um eixo que nenhuma ficha anterior isolou.

**Quando se aplica.** Quando a sonda de PP funciona (a propriedade herdada existe) mas o sink que você escolheu não muda de comportamento.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme que a pollution já está ativa (getter canário). 2) Veja no JS se o gadget é lido no load inicial ou num evento posterior. 3) Se for no load, busque outro gadget ou um evento (hashchange) que releia. 4) Só na sua sessão; não force reload destrutivo em produção compartilhada.

**Exemplo hipotético.** Hipótese: options.baseURL é lido uma vez no boot; mudar o hash faz o widget reler options e então o canário do seu receptor aparece.

**Evidência e critério de sucesso.** O momento da leitura no JS, o evento que a dispara de novo e o efeito na sua sessão.

**Armadilha e falso positivo.** Um PoC gerado por ferramenta que 'não funciona' não é FP da fonte — pode ser só ordem. Também não é licença para martelar o alvo até algo quebrar.

**Fonte no X.** [@garethheyes — 20/12/2022 — post](https://x.com/garethheyes/status/1605204049330327554)

*Resumo fiel do post:* @garethheyes, a quem o DOM Invader deu um exploit que não funcionava: também depende de quando o site usa o gadget. Se o gadget é usado antes da pollution acontecer, isso impede a exploração. Nesses casos, procure mais gadgets mudando as opções de scan ou dispare o exploit se ocorrer num hashchange, por exemplo.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 455. DOM clobbering vai além de três níveis e não precisa de setTimeout — o mecanismo está no artigo complementar

**Categoria:** XSS e cliente

**Princípio e por que importa.** A limitação popular ('só três níveis de form.x.y.z, e ainda precisa de um timeout') não é o teto real da técnica. O autor afirma que a atualização do artigo demonstra cadeias mais longas e sem esperar um timer. A 436 mostra clobbering de classes via querySelector. Esta trata de outra fronteira: profundidade da cadeia e a independência de setTimeout.

**Quando se aplica.** Quando o JS acessa um caminho longo do tipo obj.a.b.c.d e você consegue HTML injection, ou quando um write-up antigo diz que 'clobbering para em três níveis'.

**Como validar em alvo autorizado ou laboratório.** 1) Abra o artigo complementar antes de montar a cadeia. 2) No laboratório autorizado, reproduza só o que você leu, com um canário na sua sessão. 3) Não invente o markup dos três-mais-níveis se você não abriu o post. 4) Evidência mínima.

**Exemplo hipotético.** Hipótese: o app lê config.api.auth.token.url; o artigo complementar mostra como uma cadeia maior que três níveis pode clobberar esse caminho — você só descreve o markup depois de lê-lo.

**Evidência e critério de sucesso.** O caminho lido no JS e, se você abriu o artigo, o markup reproduzido na sua sessão. Sem a leitura, cite apenas a tese (mais de três níveis, sem timeout).

**Armadilha e falso positivo.** Título sem o artigo não ensina o gadget. Esta ficha registra a fronteira; não inventa o HTML da cadeia longa.

**Fonte no X.** [@garethheyes — 07/02/2020 — post](https://x.com/garethheyes/status/1225714046458105856)

*Resumo fiel do post:* @garethheyes atualizou o post sobre DOM Clobbering para mostrar como clobberar mais de três níveis e sem um timeout. O artigo complementar é portswigger.net/research/dom-clobbering-strikes-back.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 456. Um único <object> com id e um atributo válido já clobbera: document.cookie.title deixa de ser o cookie

**Categoria:** XSS e cliente

**Princípio e por que importa.** Se o HTML injeta <object id=cookie title=...>, document.cookie passa a ser o elemento, não a string de cookies. Aí .title lê o atributo — ou .split quebra, como o autor nota noutro tweet da mesma thread. A 436 clobbera classes via querySelector; a 455 fala de cadeias longas. Esta é a variante mínima: um object, um id reservado (cookie) e um atributo HTML válido como gadget.

**Quando se aplica.** Quando há HTML injection e o JS trata document.cookie (ou outro nome de propriedade do document) como string, chamando .split/.indexOf, ou lê um atributo depois.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme HTML injection na sua sessão. 2) Injete um <object> (ou similar) com o id da propriedade-alvo e um atributo canário. 3) Mostre que a leitura mudou na sua sessão. 4) Não use isso para capturar cookies de terceiros.

**Exemplo hipotético.** Hipótese: o app faz document.cookie.split(';') no boot; com <object id=cookie title=CANARY> a chamada quebra ou document.cookie.title devolve CANARY na sua página.

**Evidência e critério de sucesso.** O markup injetado e o valor lido (ou a exceção) na sua sessão.

**Armadilha e falso positivo.** Browsers mudam o que pode ser clobberado. Reproduza no browser atual do programa. Sem um sink que leia a propriedade, é só demonstração de DOM.

**Fonte no X.** [@garethheyes — 23/02/2018 — post](https://x.com/garethheyes/status/967054231504146434)

*Resumo fiel do post:* @garethheyes, respondendo ao @insertScript: basta um elemento object e você clobbera com nomes de atributo válidos. O exemplo é <object id="cookie" title=123> e depois document.cookie.title.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 457. O Burp já traz payload de blind XSS multi-contexto que avisa o Collaborator quando executa

**Categoria:** XSS e cliente

**Princípio e por que importa.** Blind XSS pede um oráculo fora da página pública. Um payload que cobre vários contextos (HTML, atributo, JS) e dispara um callback no Collaborator reduz o trabalho de inventar um poliglota e espera o painel interno renderizar. A 071 e a 149 apontam onde plantar blind XSS (tickets, User-Agent). Esta é a peça de instrumentação: o payload multi-contexto do Burp + Collaborator como oráculo.

**Quando se aplica.** Quando você planta um canário em campos que um viewer interno pode renderizar depois (071, 149) e quer um único payload que cubra mais de um contexto.

**Como validar em alvo autorizado ou laboratório.** 1) Use o payload multi-contexto do seu Collaborator, com um identificador só seu. 2) Plante apenas em campos autorizados da sua conta ou de tickets seus. 3) Trate o callback do Collaborator como sinal de execução, não como licença para exfiltrar o painel. 4) Evidência mínima e limpeza.

**Exemplo hipotético.** Hipótese: você grava o payload no campo 'bio' da conta A; dias depois o Collaborator registra um hit identificado, e você confirma no painel de preview da sua própria organização de teste.

**Evidência e critério de sucesso.** O identificador do payload, o hit no Collaborator e o campo em que foi plantado.

**Armadilha e falso positivo.** A 279 vale: lookup no Collaborator prova que algo executou ou resolveu, não o impacto completo. Não aponte o callback para infraestrutura de terceiros.

**Fonte no X.** [@garethheyes — 14/12/2017 — post](https://x.com/garethheyes/status/941241055432847360)

*Resumo fiel do post:* @garethheyes, comentando um post sobre blind XSS: o Burp tem um payload de blind XSS multi-contexto e faz um pedido ao Burp Collaborator quando o vetor é executado.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 458. Em apps React, o XSS costuma nascer de dangerouslySetInnerHTML em excesso ou de uma lib terceira que adiciona um sink DOM

**Categoria:** XSS e cliente

**Princípio e por que importa.** O JSX padrão escapa texto. O risco migra para as saídas explícitas (dangerouslySetInnerHTML, e equivalentes) e para dependências que escrevem no DOM por baixo do React. Não havia ficha nas 001–455 sobre o padrão React: menos XSS 'grátis', sinks concentrados em dangerouslySetInnerHTML e libs.

**Quando se aplica.** Quando o alvo é React/Next e o reflexo comum não dispara, ou quando você vê HTML cru num componente.

**Como validar em alvo autorizado ou laboratório.** 1) Busque no JS in-scope por dangerouslySetInnerHTML e por libs que montam HTML (markdown, rich text, preview). 2) Siga o dado até o sink com um canário da sua sessão. 3) Não ataque dependências fora do escopo só porque elas 'parecem vulneráveis' no GitHub. 4) Evidência mínima.

**Exemplo hipotético.** Hipótese: o preview de comentários usa uma lib de markdown que chama .innerHTML; o React ao redor escapa, mas o preview da conta A executa o canário.

**Evidência e critério de sucesso.** O trecho dangerouslySetInnerHTML ou o sink da lib, e o canário na sua sessão.

**Armadilha e falso positivo.** Não reporte 'o app usa React' como finding. O post descreve onde olhar, não uma falha automática.

**Fonte no X.** [@insertScript — 17/07/2020 — post](https://x.com/insertScript/status/1284102303574884352)

*Resumo fiel do post:* @insertScript: depende do framework, mas na experiência dele apps React sofrem menos com XSS. Quando o XSS ocorre, é uso excessivo de dangerouslySetInnerHTML ou alguma biblioteca terceira que adiciona um sink de DOM XSS.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 461. XSS só na página de login: uma janela autenticada + logout via CSRF + o XSS pode ler o que a janela autenticada ainda mostra

**Categoria:** XSS e cliente

**Princípio e por que importa.** O XSS no login roda no contexto deslogado. Se uma outra janela da mesma origem ainda tem o DOM autenticado (e o logout não a destroi), o script do login pode alcançar essa janela depois de um logout CSRF e ler o que ela ainda exibe. A 321 combina self-XSS com login CSRF e localStorage. Esta é outra cadeia: XSS exclusivo do login + CSRF-logout + leitura cross-window do DOM autenticado.

**Quando se aplica.** Quando o único sink de XSS está na tela de login e o app não quebra as outras janelas no logout.

**Como validar em alvo autorizado ou laboratório.** 1) Use duas janelas suas no laboratório autorizado. 2) Mostre o XSS no login com um canário. 3) Mostre que um logout CSRF da sua conta não limpa o DOM da outra janela. 4) Leia só um canário visível na janela autenticada sua — não dados de terceiros.

**Exemplo hipotético.** Hipótese: /login reflete um parâmetro; /dashboard da conta A continua aberto; um logout CSRF deixa o dashboard visível e o script do login lê um canário que você mesmo colocou no perfil.

**Evidência e critério de sucesso.** As duas janelas, o logout CSRF da sua sessão e o canário lido. Sem isso, não descreva a cadeia como comprovada.

**Armadilha e falso positivo.** O autor relata casos que ele mesmo explorou. Não transforme o relato em ataque contra sessões alheias, e não invente o gadget de window.name/opener se você não o observou.

**Fonte no X.** [@terjanq — 22/01/2023 — post](https://x.com/terjanq/status/1617091507923845121)

*Resumo fiel do post:* @terjanq: já explorou casos em que o XSS existia só na página de login. O caminho mais fácil é abrir uma janela com conteúdo autenticado, fazer logout via CSRF, abrir o XSS e ler informação sensível da janela autenticada.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 462. O truque que faltava no clobbering 'de três níveis' é o <iframe> para descer vários níveis a mais

**Categoria:** XSS e cliente

**Princípio e por que importa.** A limitação popular de três níveis (455) pode ser estendida quando um iframe participa da cadeia de nomes/conteúdos. O post nomeia o mecanismo (iframe) e aponta o write-up complementar para os detalhes. A 455 registra que dá para ir além de três níveis e sem timeout, mas manda não inventar o markup. Esta nomeia o trampolim: o iframe, com artigo complementar do próprio terjanq.

**Quando se aplica.** Quando o JS lê um caminho profundo e o HTML injection permite um iframe, ou quando um write-up antigo para em form.a.b.c.

**Como validar em alvo autorizado ou laboratório.** 1) Abra o artigo complementar antes de montar a cadeia. 2) Reproduza só o que você leu, com canário na sua sessão. 3) Não invente o HTML do iframe se você não abriu o post. 4) Evidência mínima.

**Exemplo hipotético.** Hipótese: o app lê window.config.api.auth.token; o artigo complementar mostra como um iframe alonga a cadeia além de três níveis — você só descreve o markup depois de lê-lo.

**Evidência e critério de sucesso.** O caminho no JS e, se o artigo foi lido, o markup reproduzido na sua sessão. Sem a leitura, cite apenas a tese (iframe para passar de três níveis).

**Armadilha e falso positivo.** Título mais a palavra iframe não ensinam o gadget completo. O desafio/artigo ligados são complementares.

**Fonte no X.** [@terjanq — 06/02/2020 — post](https://x.com/terjanq/status/1225437959979229184)

*Resumo fiel do post:* @terjanq, sobre o artigo de DOM Clobbering do @garethheyes: o que falta é o truque com <iframe> para descer bem mais do que três níveis. Incluiu a ideia de iframes na solução de um desafio XSS, com artigo complementar.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 463. Dá para executar XSS sem parênteses — útil quando o sanitizer ou o CSP bloqueiam '(' e ')'

**Categoria:** XSS e cliente

**Princípio e por que importa.** Filtros e CSPs que ancoram a defesa em banir '(' / ')' (ou em impedir chamadas óbvias) não cobrem sinks que invocam uma referência a função — por evento, por conversão de objeto ou por API que chama o que você atribuiu, sem você escrever alert(1). Nenhuma ficha das 001–462 isolou XSS sem parênteses como decisão de sanitizer/CSP. Distinto da 433 (location=textContent) e da 434 (comentário no handler).

**Quando se aplica.** Quando o sanitizer remove '(' e ')' ou o CSP impede eval/Function, mas ainda há handlers ou atribuições a protótipos/eventos.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o que o filtro/CSP bloqueia, com um canário linear. 2) Trate o demo ligado como complementar: não copie a cadeia contra terceiros. 3) No laboratório autorizado, busque um sink que invoque uma referência sem '()' e use um canário seu. 4) Teste do sanitizer/CSP do app, não da WAF de borda.

**Exemplo hipotético.** Hipótese: o filtro apaga alert(1) e deixa passar a atribuição de um handler a uma função built-in; o demo complementar ilustra uma cadeia sem parênteses — você só reproduz o que entender, na sua sessão.

**Evidência e critério de sucesso.** O que o filtro bloqueia, o sink sem '()' observado e o canário. Demo e artigo são complementares; a imagem do tweet não foi usada como fonte de passos.

**Armadilha e falso positivo.** Não transcreva o payload longo da URL de demo como receita operacional. Sem abrir o material complementar, fique na tese (execução sem parênteses) e no que você mesmo observar.

**Fonte no X.** [@terjanq — 22/07/2020 — post](https://x.com/terjanq/status/1286059146509516800)

*Resumo fiel do post:* @terjanq anuncia uma forma de executar XSS arbitrário sem parênteses, que considera uma técnica nova. O post liga um demo e uma imagem; o artigo posterior do mesmo autor detalha o desafio contra CSP estrito.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 467. Um filtro que olha o nome literal da tag pode falhar com encoding no meio (block%quote) e um handler menos óbvio (oncontextmenu)

**Categoria:** XSS e cliente

**Princípio e por que importa.** Dois mecanismos no mesmo exemplo: (1) um % no nome da tag (block%quote) que o filtro não normaliza e o parser resolve; (2) um handler pouco blacklistado (oncontextmenu) que pede um clique direito, mais um comentário HTML para cortar o resto. Distinto da 430 (maiúsculas no nome) e da 429 (tag sem '>'): aqui o nome é quebrado por encoding e o evento não é o onload/onerror clássico.

**Quando se aplica.** Quando o sanitizer remove <blockquote onload=...> mas ainda reflete HTML, ou quando só os handlers famosos estão na blacklist.

**Como validar em alvo autorizado ou laboratório.** 1) Compare o nome literal com a variante encoded, usando canário. 2) Se o handler exigir interação (clique direito), declare isso no impacto. 3) Só na sua sessão. 4) Teste do sanitizer do app; o gif é complementar e não foi transcrito como fonte de passos extras.

**Exemplo hipotético.** Hipótese: <blockquote onload=CANARY> é removido, mas block%quote oncontextmenu=CANARY chega ao HTML da sua conta e dispara no clique direito.

**Evidência e critério de sucesso.** As duas variantes persistidas e o canário na sua sessão, com a interação declarada.

**Armadilha e falso positivo.** Interação do usuário (clique direito) muda a severidade em muitos programas. Não apresente isso como XSS automático sem clique.

**Fonte no X.** [@EdOverflow — 05/11/2016 — post](https://x.com/EdOverflow/status/794981208849584128)

*Resumo fiel do post:* @EdOverflow agradece ao @brutelogic por um bypass de filtro XSS com o payload "><block%quote oncontextmenu%3Dconfirm(1)>Right click me</blockquote><!-- — o post inclui um gif complementar.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 468. XSS 'para sempre' via service worker, num cenário realista, pede XSS e um endpoint JSON — não só o registro do worker

**Categoria:** XSS e cliente

**Princípio e por que importa.** Instalar um service worker persistente exige, além de um sink de script, um recurso que o browser aceite como worker (na prática, resposta com content-type adequado, muitas vezes servida de um endpoint que o app já expõe como JSON/JS). Só o XSS, sem esse recurso na origem, não fecha a persistência. Service worker era lacuna nos títulos das 001–400. O post não ensina o exploit completo; ensina os dois pré-requisitos de um cenário realista.

**Quando se aplica.** Quando você tem XSS na origem e está avaliando persistência além da página atual, ou quando alguém descreve 'XSS + register service worker' como se fosse um passo só.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o XSS com canário na sua sessão. 2) Procure na origem um endpoint que sirva JS/JSON com o tipo que um worker aceitaria — sem inventar o registro. 3) Qualquer teste de worker fica no seu laboratório, é reversível (unregister) e não persiste código em visitantes reais. 4) Evidência mínima.

**Exemplo hipotético.** Hipótese: o XSS da conta A roda em app.alvo.test e existe /api/widget.json na mesma origem; sem esse segundo pedaço, a tese do post diz que o cenário realista não se fecha.

**Evidência e critério de sucesso.** O XSS comprovado e o endpoint candidato (content-type/corpo). Não descrevemos um worker malicioso instalado em terceiros.

**Armadilha e falso positivo.** Persistir um worker na origem compartilhada afeta outros usuários — isso está fora do esperado deste guia. Trate a dica como inventário dos dois pré-requisitos, não como receita de worm.

**Fonte no X.** [@garethheyes — 05/12/2016 — post](https://x.com/garethheyes/status/805891820760793152)

*Resumo fiel do post:* @garethheyes, numa conversa sobre XSS e service workers: num cenário realista você precisa de um endpoint JSON e de XSS.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 469. O próprio framework JavaScript pode ser o desvio da mitigação de XSS — o caso documentado no post é o Mavo

**Categoria:** XSS e cliente

**Princípio e por que importa.** Às vezes o sanitizer do app está correto e o framework que o front usa interpreta markup ou atributos como código (templates, bindings, expressões). O desvio não é o filtro clássico, é o runtime do framework. O artigo ligado detalha o caso Mavo. A 458 aponta dangerouslySetInnerHTML e libs em React. Esta generaliza: o framework em si (aqui, Mavo) pode ser a mitigação furada, e aponta pesquisa complementar em vez de um sink React.

**Quando se aplica.** Quando a página carrega um framework de templates no cliente (Mavo, AngularJS antigo, similares) e o sanitizer HTML parece sólido.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique o framework no cliente. 2) Leia o artigo complementar antes de descrever o gadget do Mavo. 3) No alvo autorizado, teste só o que o artigo sustentar, com canário na sua sessão. 4) Não invente expressões de framework que não estejam no texto que você leu.

**Exemplo hipotético.** Hipótese: o app escapa <script> mas o framework avalia um atributo de template que você controla no perfil da conta A — o detalhe do gadget fica no artigo complementar.

**Evidência e critério de sucesso.** O framework identificado, o canário e a citação do artigo. Sem abrir o paper, registre só a tese (framework como bypass, caso Mavo).

**Armadilha e falso positivo.** Título de pesquisa não substitui o gadget. Cada framework tem sinks diferentes; não transplante o Mavo para o React (458) sem evidência.

**Fonte no X.** [@garethheyes — 08/09/2017 — post](https://x.com/garethheyes/status/906153882786689024)

*Resumo fiel do post:* @garethheyes: 'Abusing JavaScript frameworks to bypass XSS mitigations', com o artigo complementar e a tag #Mavo.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 489. Open redirect no Electron + file:// com origem não-null: carregar ficheiro local e ler o disco

**Categoria:** XSS e cliente

**Princípio e por que importa.** No browser web, file:// é isolado. No Electron, open redirect (ou navegação) para file:// pode cair numa origem file:// privilegiada, permitindo ler o filesystem via XHR/fetch do próprio desktop app. A cadeia OR→LFI local é específica de shell desktop. Open redirect web (082/304/382) sozinho é baixo. Aqui o diferencial é o runtime Electron e a origem file:// não-null que transforma OR em leitura local.

**Quando se aplica.** Quando o alvo tem app Electron/desktop in-scope e há open redirect ou navegação controlável para file:// ou path local.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme Electron in-scope. 2) Ache navegação/redirect controlável. 3) No seu laboratório, aponte para um ficheiro canário seu (file:///tmp/canario.txt). 4) Mostre a leitura no contexto do app. 5) Não exfiltre ficheiros reais do utilizador.

**Exemplo hipotético.** Hipótese: o deep link asana://open?url= aceita file:///Users/lab/canario.txt e o renderer lê o conteúdo via fetch — PoC só com o canário.

**Evidência e critério de sucesso.** A versão do app, o redirect/navegação e o conteúdo do canário lido.

**Armadilha e falso positivo.** Políticas muitas vezes restringem desktop clients. Sem Electron in-scope, pare. Não use o truque para ler dados de terceiros.

**Fonte no X.** [@RenwaX23 — 17/08/2022 — post](https://x.com/RenwaX23/status/1559794523773218816)

*Resumo fiel do post:* @RenwaX23: Asana Electron desktop — open redirect para local file read. Ficheiros locais no Electron têm origem file:// (não null); com outro truque de Mac carrega ficheiro malicioso e rouba qualquer ficheiro do PC. Link Bugcrowd disclosure.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 490. Encadear lows (CSS injection, self-XSS, drag-drop, cookie bomb, login/logout CSRF) para impacto maior

**Categoria:** XSS e cliente

**Princípio e por que importa.** Severidade isolada mente. A cadeia redefine o impacto: self-XSS vira armazenado via login CSRF; CSS injeta exfil; cookie bomb quebra fluxos; drag-drop entrega o payload sem teclado. O relatório deve mostrar a cadeia completa, não cinco P5 separados. A 321 já liga self-XSS+login CSRF+localStorage. Esta ficha é a meta-regra de encadear lows diversos (CSS, drag-drop, cookie bomb, logout CSRF) como estratégia de impacto, apontando o write-up.

**Quando se aplica.** Quando você tem vários P4/P5 no mesmo origin e a política aceita cadeias.

**Como validar em alvo autorizado ou laboratório.** 1) Liste os lows no mesmo host. 2) Monte a sequência mínima no lab (contas suas). 3) Um relatório encadeado com impacto final. 4) Não abra cinco tickets duplicados do mesmo patch. 5) Evidência em vídeo unlisted se ajudar a triagem.

**Exemplo hipotético.** Hipótese: CSS injeta em perfil + self-XSS no preview + login CSRF = leitura da sessão da conta B no lab encadeado — um único report.

**Evidência e critério de sucesso.** Os elos e o impacto final reproduzido; link ao write-up como referência de técnica, não como PoC copiado cegamente.

**Armadilha e falso positivo.** A 421/422: se um patch quebra a cadeia, não fatie em duplicatas. Cookie bomb agressivo pode DoS a vítima — use canário mínimo.

**Fonte no X.** [@RenwaX23 — 10/05/2022 — post](https://x.com/RenwaX23/status/1524049983762309123)

*Resumo fiel do post:* @RenwaX23: escrita sobre 3 reports em que encadeou bugs de severidade baixa para impacto maior, com truques de browser pouco conhecidos — inclui CSS injection, Self-XSS, Drag-Drop XSS, Cookie Bomb, Login-Logout-CSRF e mais (Medium).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 491. XSS em contextos que pedem interação: drag-drop / copy-paste em apps modernas

**Categoria:** XSS e cliente

**Princípio e por que importa.** Alguns sinks (contenteditable, boards Kanban, editores) não disparam com reflexão clássica: o valor só entra no DOM após drop/paste. O vetor é a interação controlada, não o parâmetro de URL. A 490 cita drag-drop na cadeia. Esta isola o mecanismo: sink que só aceita payload via drag/drop ou paste, com procedimento próprio.

**Quando se aplica.** Quando há board, chat rico, ou campo contenteditable que sanitiza o type/teclado mas aceita HTML do drop.

**Como validar em alvo autorizado ou laboratório.** 1) No lab, prepare um payload HTML seu. 2) Arraste/cole no campo in-scope da conta A. 3) Observe se o markup executa ou persiste. 4) Documente a interação necessária. 5) Não peça à triagem para arrastar malware — use canário inofensivo.

**Exemplo hipotético.** Hipótese: o card do board escapa texto digitado, mas um drop de <img src=x onerror=...> da sua página lab executa no board da conta A.

**Evidência e critério de sucesso.** O vídeo/passos da interação e o canário na conta A.

**Armadilha e falso positivo.** Self-XSS sem cadeia (321/490) pode ser N/A. Mostre persistência ou cadeia, ou aceite severidade baixa.

**Fonte no X.** [@RenwaX23 — 04/07/2020 — post](https://x.com/RenwaX23/status/1279499706247401472)

*Resumo fiel do post:* @RenwaX23: write-up curto sobre XSS em contextos que precisam de interação do utilizador, usando drag-drop/copy-paste em apps modernas; também solução do XSS challenge. Link Medium copy-drag-paste-drop.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 500. Clickjacking com impacto: One-tap / YOLO sign-up como exemplo clássico de CJ abusable

**Categoria:** XSS e cliente

**Princípio e por que importa.** CJ ganha severidade quando o frame cobre um fluxo de autenticação/consentimento de um clique (One-tap, OAuth approve, disable 2FA). O caso YOLO/One-tap é o paradigma de impacto — não o missing header genérico. A 492 exige impacto; a 493 critica CJ vazio. Esta entrega o exemplo histórico concreto (One-tap) como modelo do que 'impacto' significa em CJ.

**Quando se aplica.** Quando o alvo embute One-tap, widget de login federado ou botão de consentimento de um clique em página frameable.

**Como validar em alvo autorizado ou laboratório.** 1) Verifique se a página do widget é frameable. 2) No lab, monte overlay que induz um clique na conta A. 3) Mostre estado antes/depois (sessão criada, app autorizado). 4) Cite a classe, não só 'sem XFO'. 5) Não phishe utilizadores reais.

**Exemplo hipotético.** Hipótese: a página de settings com One-tap embutido permite iframe; o PoC cria sessão da conta A num contexto que ela não intencionava — impacto de account binding.

**Evidência e critério de sucesso.** PoC com frame + mudança de estado na conta A; referência ao write-up do filedescriptor como leitura, não como cópia de ataque a Google atual.

**Armadilha e falso positivo.** O caso Google foi corrigido. Use-o como modelo mental; o finding tem de ser no alvo atual in-scope.

**Fonte no X.** [@LiveOverflow — 10/05/2018 — post](https://x.com/LiveOverflow/status/994560352149999616)

*Resumo fiel do post:* @LiveOverflow recomenda a explicação clara de ClickJacking do @filedescriptor, seguida do exemplo de abuso com Google One-tap sign-up (blog.innerht.ml/google-yolo/).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Uploads, cache, CORS e outros vetores

### 402. Para cache poisoning, fuja da homepage: o Param Miner já passou por quase todas as homes de programas

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** A superfície óbvia já foi minerada em massa. Cabeçalhos e parâmetros não chaveados continuam em rotas internas, APIs versionadas e microsites — não na capa. Distinto da 088 (envenenar via header sem chave) e da 318 (colher headers da resposta): aqui a decisão é onde NÃO começar.

**Quando se aplica.** Depois que a home e o login público já foram checados, ou quando o Param Miner na capa só devolve ruído.

**Como validar em alvo autorizado ou laboratório.** 1) Mapeie rotas autenticadas, APIs e microsites in-scope (355). 2) Aplique a mineração de unkeyed inputs aí, com canário e baixa intensidade. 3) Confirme se o objeto fica no cache compartilhado antes de falar em impacto.

**Exemplo hipotético.** Hipótese: a home não reflete X-Forwarded-Host, mas /account/export.pdf sim, e o próximo GET anônimo recebe o canário.

**Evidência e critério de sucesso.** A rota não-home, o input não chaveado e o segundo GET que lê o cache.

**Armadilha e falso positivo.** Atacar a home 'mais uma vez com outra wordlist' raramente muda o resultado que o autor já antecipou.

**Fonte no X.** [@albinowax — 13/08/2018 — post](https://x.com/albinowax/status/1029061774245548032)

*Resumo fiel do post:* @albinowax, num HackerChat: se você está com dificuldade de achar cache poisoning, lembre que ele já rodou o Param Miner na homepage de praticamente todo site de bug bounty. Se quiser achar algum... não mire a homepage.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 403. Achei cache poisoning no Burp e ninguém consegue reproduzir fora dele — isso é um caso documentado, não um FP automático

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** O Burp (proxy, HTTP/1 forçado, headers extras) não é o browser. Um achado que só vive no proxy pede diagnóstico, não descarte imediato nem relatório sem reprodução externa. A 277 pede para não abandonar sucesso como FP. Esta isola o caso cache+Burp, com um paper que trata especificamente dessa falha de reprodução.

**Quando se aplica.** Quando o canário aparece no Repeater/Proxy e some no browser anônimo ou no curl.

**Como validar em alvo autorizado ou laboratório.** 1) Compare o request raw do Burp com o do browser (HTTP/2 vs 1.1, headers automáticos). 2) Tente o mesmo byte a byte fora do proxy. 3) Use a seção do paper se precisar dos detalhes. 4) Só reporte o que um reprodutor sem a sua proxy vê, ou explique a condição.

**Exemplo hipotético.** Hipótese: o Burp manda HTTP/1.1 e o cache chaveia diferente do HTTP/2 do Chrome; o canário só persiste no primeiro.

**Evidência e critério de sucesso.** Os dois requests lado a lado e o GET de verificação em cada stack.

**Armadilha e falso positivo.** Não declare impacto 'em todos os usuários' se só o seu proxy vê o objeto.

**Fonte no X.** [@albinowax — 12/01/2021 — post](https://x.com/albinowax/status/1348983950383996929)

*Resumo fiel do post:* @albinowax atualizou o paper Practical Web Cache Poisoning para explicar o que fazer quando você encontra cache poisoning mas não consegue reproduzir fora do Burp Suite. O artigo é complementar.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 404. Se o cache inclui um cookie específico na chave, as técnicas de cache poisoning também se aplicam por essa via

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** A chave do cache não é só a URL. Um cookie que participa da chave (e que você consegue influenciar no seu laboratório) abre um eixo extra de colisão ou de poisoning. Não é a 088 de header sem chave: aqui o cookie É chave, e isso muda o jogo em vez de ser um unkeyed input.

**Quando se aplica.** Quando você observa Vary: Cookie, um cookie nomeado na chave, ou um CDN que documenta cookies na cache key.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique qual cookie entra na chave. 2) Veja se você consegue fixar ou variar esse cookie entre duas contas/sessões suas. 3) Teste colisão ou injeção conforme o paper, com canário. 4) Não tente envenenar o cache de usuários reais.

**Exemplo hipotético.** Hipótese: o CDN chaveia csrf_token; um valor que você controla colide com o da conta B no laboratório e serve HTML da A.

**Evidência e critério de sucesso.** A chave observada, os dois cookies e o objeto cacheado com o canário da sua sessão.

**Armadilha e falso positivo.** O post aponta um artigo de cookies e outro de entanglement. Não extraia gadgets que estejam só nesses textos se você não os abrir.

**Fonte no X.** [@albinowax — 06/05/2023 — post](https://x.com/albinowax/status/1654767919690031106)

*Resumo fiel do post:* @albinowax, comentando um post sobre bugs de cookie: se o cache inclui um cookie específico na cache key, você talvez consiga usar essas técnicas para web cache poisoning também, apontando o paper de Web Cache Entanglement como analogia. Artigo complementar.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 411. Dois alicerces de bypass de path: arquivo estático sem authZ + camadas que discordam do final do caminho — e %23 (#) como o novo %00

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** Se o autorizador corta no # (fragmento) e o recuperador de arquivo ainda vê o sufixo, um path 'público' pode entregar um objeto que deveria ser protegido — ou o contrário. A 137 usa %23 em filtro de extensão de upload; a 286 mostra # quebrando URL-encode. Esta junta os dois alicerces (estático sem authZ + desacordo de path) como método, não como truque de upload.

**Quando se aplica.** Quando um objeto autenticado e um estático convivem no mesmo prefixo, atrás de CDN ou gateway.

**Como validar em alvo autorizado ou laboratório.** 1) Ache um estático que responde 200 sem cookie. 2) Ache um objeto seu que responde 401/403. 3) Teste finais de path (%23, %00 e irmãos) só nesses dois, para ver se a authZ e o fetch discordam. 4) Não extraia arquivos de terceiros.

**Exemplo hipotético.** Hipótese: /files/SEU.pdf dá 401 sem sessão, mas /files/SEU.pdf%23.css é tratado como estático e devolve o PDF da sua conta.

**Evidência e critério de sucesso.** Os status e o corpo (recorte) da sua conta.

**Armadilha e falso positivo.** A imagem do post não foi transcrita. %23 em upload (137) é outro filtro.

**Fonte no X.** [@BRuteLogic — 08/10/2026 — post](https://x.com/BRuteLogic/status/2108206418314535010)

*Resumo fiel do post:* @BRuteLogic resume a fundação de um bypass simples: (1) arquivo estático não exige autorização; (2) as camadas discordam sobre o final do path. E afirma que %23 (#) é o novo %00.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 423. Um CORS fraco costuma se repetir: se o endpoint insignificante refletiu a Origin, procure o irmão que vaza dado que importa

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** O misconfig de Origin costuma ser de framework/gateway, não de uma rota só. O primeiro hit é o canário; o valor está no endpoint que devolve PII da sua conta. As 078/079 explicam CORS permissivo e as três quebras clássicas. Esta é a decisão de triagem pessoal: não reporte o /health com ACAO * como se fosse o fim — use-o como mapa.

**Quando se aplica.** Quando o primeiro CORS reflexivo aparece num endpoint sem dado sensível.

**Como validar em alvo autorizado ou laboratório.** 1) Anote a regra (reflexão, null, regex). 2) Aplique a mesma Origin nos endpoints autenticados da sua conta que devolvem dado. 3) Reporte o que vaza impacto, mencionando o padrão. 4) Não leia dados de terceiros.

**Exemplo hipotético.** Hipótese: /health reflete a Origin; /api/me com o mesmo header devolve o e-mail da sua conta a um origen que você controla.

**Evidência e critério de sucesso.** Os dois responses com ACAO e o corpo da sua conta (mascarado).

**Armadilha e falso positivo.** CORS em página pública sem credenciais pode ser informative. Impacto exige dado autenticado (078).

**Fonte no X.** [@zseano — 17/04/2020 — post](https://x.com/zseano/status/1251125805834539011)

*Resumo fiel do post:* @zseano: normalmente um bug de CORS leva a outros, então se descobre um CORS num endpoint insignificante ele vai caçar em outro lugar para criar impacto.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 426. Sem cookies no subdomínio do XSS, o próximo passo é CORS frouxo que vaze algo com impacto

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** XSS isolado num host sem cookie da sessão principal não fecha ATO sozinho. O pivô que o post descreve é outro mecanismo: uma origem com ACAO permissivo que devolva dado privilegiado (token, PII, ação) para a origem que você controla no laboratório. A 423 trata CORS fraco como mapa para o irmão com impacto. Aqui o contexto é diferente: você já tem XSS sem cookie compartilhado e o movimento seguinte é o vazamento CORS, não o inventário de irmãos.

**Quando se aplica.** Quando o XSS dispara num host que não compartilha cookie/Authorization com a app principal, ou a origem usa Bearer e o cookie não viaja.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme que o cookie da sessão principal realmente não vai ao host do XSS (DevTools, duas contas suas). 2) Mapeie endpoints in-scope que respondem com ACAO/ACAC frouxos. 3) De um origem sua autorizada, peça só um campo inofensivo da sua própria conta. 4) Não exfiltre dados de terceiros.

**Exemplo hipotético.** Hipótese: o XSS está em static.alvo.test e a API api.alvo.test devolve o e-mail da conta A para qualquer Origin, com ACAO espelhando a origem do laboratório.

**Evidência e critério de sucesso.** A ausência do cookie no host do XSS, o preflight/resposta CORS e o campo da sua conta que atravessou.

**Armadilha e falso positivo.** CORS que só devolve um 200 público não substitui o cookie que faltava. Sem impacto, é mapa, não Critical.

**Fonte no X.** [@zseano — 14/11/2023 — post](https://x.com/zseano/status/1724510776717693428)

*Resumo fiel do post:* @zseano, respondendo a um caçador que achou XSS num subdomínio sem cookies compartilhados com a raiz: se não há cookies disponíveis, em geral procura endpoints com CORS frouxo que vazem alguma coisa impactante.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 444. HTTP/2 no frontend não imuniza o alvo: se ele ainda fala HTTP/1.1, o request smuggling em HTTP/1 continua no jogo — e pode atingir quem usa HTTP/2

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** A imunidade clássica do HTTP/2 é do próprio quadro HTTP/2, não da origem inteira. Se existe um hop HTTP/1.1 no caminho (ou o servidor ainda aceita HTTP/1), o desync continua possível e o objeto envenenado na conexão pode afetar clientes que chegaram por HTTP/2. A 276 ensina a distinguir pipelining de smuggling. Esta responde a outra pergunta: 'o alvo anuncia HTTP/2, então posso pular smuggling?' — não.

**Quando se aplica.** Quando o ALPN mostra h2 mas a origem ainda responde HTTP/1.1, ou quando um CDN termina HTTP/2 e fala HTTP/1 com o origin.

**Como validar em alvo autorizado ou laboratório.** 1) Verifique se HTTP/1.1 ainda é aceito (sem desligar o serviço). 2) Qualquer teste de desync fica restrito ao escopo, com evidência mínima e sem afetar conexões de terceiros. 3) Não use o suporte a HTTP/2 como desculpa para não olhar o hop HTTP/1. 4) Separe pipelining (276) de desync real.

**Exemplo hipotético.** Hipótese: curl --http2 fala h2, mas a mesma origem aceita HTTP/1.1 e o laboratório autorizado reproduz um desync que a 276 já ensinou a não confundir com pipelining.

**Evidência e critério de sucesso.** A oferta HTTP/1.1 ainda viva e, se houver achado, a reprodução controlada — não um usuário real desviado.

**Armadilha e falso positivo.** Não declare 'HTTP/2 é vulnerável a smuggling clássico' de forma genérica: o ponto do autor é o dual-stack e o efeito colateral sobre clientes h2.

**Fonte no X.** [@albinowax — 28/03/2022 — post](https://x.com/albinowax/status/1508340358379458562)

*Resumo fiel do post:* @albinowax, a quem perguntou se o ataque funcionaria com os outros usuários em HTTP/2: você pode usar ataques de request smuggling em HTTP/1 contra alvos que também suportam HTTP/2. Com frequência eles ainda afetam outros usuários (mesmo que estes estejam usando HTTP/2).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 445. Uma WAF que bloqueia pedidos com TE e CL ao mesmo tempo não é mitigação completa de request smuggling

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** O desync existe justamente porque um hop interpreta Transfer-Encoding e o outro, Content-Length. Uma regra que só recusa o pedido quando os dois headers aparecem juntos assume que todos os hops veem os dois — o contrário da premissa da classe. Não é a 276 (pipelining ≠ smuggling) nem um convite a furar WAF. É uma leitura de defesa incompleta, para você não encerrar o teste só porque a WAF recusou o par TE+CL.

**Quando se aplica.** Quando a WAF devolve 403 ao par TE+CL e você está prestes a marcar smuggling como 'mitigado'.

**Como validar em alvo autorizado ou laboratório.** 1) Registre o que cada hop parece ver (sem tentar esconder o pedido da WAF como objetivo). 2) Se o programa autoriza testes de desync, siga a metodologia do autor em laboratório/escopo, com evidência mínima. 3) Não trate 'a WAF bloqueou TE+CL' como prova de ausência. 4) Não descreva receitas para a WAF deixar de ver o TE.

**Exemplo hipotético.** Hipótese: o par TE+CL cai na WAF, mas um hop interno ainda discorda sobre o tamanho do corpo — o relatório, se houver, documenta essa discordância no laboratório, não um bypass da WAF de borda.

**Evidência e critério de sucesso.** A resposta da WAF ao par visível e o comportamento autorizado que mostra que a premissa do desync (um hop não vê o TE) permanece em aberto.

**Armadilha e falso positivo.** Esta ficha não ensina a ocultar headers da WAF. Evadir a WAF de borda como meta continua fora do guia.

**Fonte no X.** [@albinowax — 30/09/2019 — post](https://x.com/albinowax/status/1178606370733600768)

*Resumo fiel do post:* @albinowax: usar uma WAF para bloquear requests que tenham TE e CL não é mitigação completa de HTTP Request Smuggling, porque a premissa inteira dos ataques de desync é que um dos sistemas não vê o header TE.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 448. O que torna o request smuggling poderoso é o reuso de conexão (keepalive), não o pipelining

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** O desync precisa que o próximo pedido de outra pessoa (ou o seu próximo pedido de verificação) viaje na mesma conexão persistente já dessincronizada. Sem keepalive, cada pedido abre um canal novo e o prefixo injetado não encontra vítima. A 276 foca em não confundir pipelining com smuggling. Esta responde por que o smuggling real escala: reuso da conexão, não o pipeline de vários pedidos no mesmo write.

**Quando se aplica.** Quando você está diagnosticando um possível desync e precisa explicar por que um laboratório com connection pool pequeno se comporta diferente da produção, ou por que um teste 'não pega ninguém'.

**Como validar em alvo autorizado ou laboratório.** 1) Observe se a origem oferece keepalive/connection reuse (sem forçar carga). 2) Qualquer verificação autorizada usa a sua própria conexão seguinte como oráculo, não o tráfego de terceiros. 3) Relacione com a 276: duas respostas no mesmo write podem ser só pipelining. 4) Evidência mínima.

**Exemplo hipotético.** Hipótese: no laboratório o pool tem uma conexão só e o seu segundo GET na mesma conexão lê o prefixo; no browser com conexão nova, nada acontece — o keepalive era a condição.

**Evidência e critério de sucesso.** O comportamento com e sem reuso da conexão, documentado nos seus próprios pedidos.

**Armadilha e falso positivo.** Não use essa tese para justificar poluir o connection pool de usuários reais. O poder que o autor descreve é exatamente o que o programa costuma restringir.

**Fonte no X.** [@albinowax — 20/04/2020 — post](https://x.com/albinowax/status/1252203145435938817)

*Resumo fiel do post:* @albinowax, numa thread sobre o tema: não; connection-reuse, também conhecido como keepalive, é o que torna os ataques de request smuggling tão poderosos.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## WebSockets e tempo real

### 499. WebSocket: no handshake, teste Origin estrangeira — aceite confirma CSWSH

**Categoria:** WebSockets e tempo real

**Princípio e por que importa.** CSWSH (Cross-Site WebSocket Hijacking) nasce quando o upgrade autentica por cookie e não valida Origin/Sec. O browser do atacante conecta com os cookies da vítima. A prova é o 101 com Origin estrangeira + ação autenticada. Não havia ficha CSWSH/Origin no volume. Distinto de postMessage Origin (388) — aqui o canal é o upgrade WS.

**Quando se aplica.** Quando o JS abre ws(s):// e a sessão web é cookie-based.

**Como validar em alvo autorizado ou laboratório.** 1) Localize o endpoint WS. 2) No lab, repita o handshake da conta A com Origin https://canario.lab. 3) Se 101, tente uma ação de leitura canário. 4) Relate CSWSH com impacto na conta A. 5) Não hijacke sessões alheias.

**Exemplo hipotético.** Hipótese: wss://alvo.test/chat com Origin: https://canario.lab devolve 101 e a mensagem 'hello' da conta A aparece no client lab.

**Evidência e critério de sucesso.** O handshake (headers) e a primeira frame autenticada.

**Armadilha e falso positivo.** Token no URL do WS ou Auth header imposto pelo cliente JS reduz CSRF/CSWSH clássico. Confirme se o cookie sozinho autentica.

**Fonte no X.** [@yogsec — 03/11/2026 — post](https://x.com/yogsec/status/2117659339003707413)

*Resumo fiel do post:* @yogsec: Bug Bounty Tip — WebSocket via sinais de handshake. Procure ws:// e wss:// no JS. Veja se o server valida Origin no upgrade. Payload de teste: Origin: https://evil.com. Handshake aceito com origin estrangeira confirma CSWSH.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Mobile e cliente nativo

### 470. Antes de patchar pinning, confira iOS e Android e builds antigos — um deles pode não pinnear

**Categoria:** Mobile e cliente nativo

**Princípio e por que importa.** Certificate pinning raramente é uniforme em todas as plataformas e builds. O custo alto (Frida/repack) só se justifica depois de inventariar clientes: Android atual, iOS atual e builds legados ainda aceitos pelo backend. Um canal sem pin é o caminho autorizado mais barato para inspecionar a API. A 244 lista pinning malfeito como superfície mobile genérica. Esta ficha é o procedimento de triagem pré-RE: inventário iOS+Android+versões antigas antes de patchar.

**Quando se aplica.** Quando o tráfego mobile parece opaco e a política permite proxy/SSL-kill apenas no seu dispositivo; ou quando o programa aceita APK/IPA antigos ainda em loja interna.

**Como validar em alvo autorizado ou laboratório.** 1) Instale o build Android atual e o iOS atual (ou equivalente emulador autorizado) da sua conta de teste. 2) Tente inspeção TLS com CA sua sem patch. 3) Se falhar, baixe uma build anterior ainda publicada/aceita e repita. 4) Só então considere bypass no build que pinnea — e só se a política autorizar. 5) Não publique o APK modificado.

**Exemplo hipotético.** Hipótese: o Android 5.12 pinnea; o iOS 5.10 e o Android 4.9 ainda aceitam a CA do laboratório. Você captura a API no build sem pin e documenta a diferença de versão.

**Evidência e critério de sucesso.** A tabela de builds testados (plataforma+versão) e o handshake que passou ou falhou no seu proxy.

**Armadilha e falso positivo.** Bypass de pinning fora de escopo vira N/A e risco legal. Builds muito antigas podem estar fora da política de versão suportada.

**Fonte no X.** [@InonShkedy — 17/01/2020 — post](https://x.com/InonShkedy/status/1218089597030133760)

*Resumo fiel do post:* @InonShkedy (API TIP 17/31): antes de começar a engenharia reversa e patch do cliente, verifique iOS e Android e versões antigas. Há chance decente de o pinning não estar ligado em um deles — economiza tempo.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Vazamento de informação e PII

### 477. APIs vazam PII por desenho: o BE devolve o objeto cru e o FE 'filtra' — ache todos os EPs que devolvem o mesmo recurso

**Categoria:** Vazamento de informação e PII

**Princípio e por que importa.** A filtragem só no cliente não é controle. Qualquer endpoint irmão (download, export, print, preview, webhook) que serialize o mesmo modelo pode expor campos que a UI esconde. O método é inventário de EPs do mesmo recurso, não um único GET da tela. A 380 trata PII em query string indexada. Esta é PII no corpo JSON de endpoints irmãos do mesmo objeto, com a causa 'BE raw + FE filter'.

**Quando se aplica.** Quando a UI omite um campo (CPF, cartão mascarado, endereço) mas o Network mostra o objeto completo, ou quando existem rotas download/export paralelas.

**Como validar em alvo autorizado ou laboratório.** 1) No fluxo da conta A, capture o JSON do recurso sensível. 2) Liste rotas irmãs (download, export, print, pdf, csv). 3) Chame cada uma com o token da conta A e, se aplicável, teste BOLA com o ID da conta B. 4) Relate o campo sensível + o EP que o vaza. 5) Não baixe exports de terceiros.

**Exemplo hipotético.** Hipótese: a tela mascara o cartão; GET /receipts/1 e GET /export_receipt?id=1 da conta A devolvem pan_last4 e billing_address completos; o de B também responde ao token de A.

**Evidência e critério de sucesso.** O JSON com o campo sensível, a rota irmã e o teste A/B se houver BOLA.

**Armadilha e falso positivo.** Campo que a política considera 'seu próprio PII' pode ser informativo. O impacto sobe com BOLA ou com dado de outro usuário.

**Fonte no X.** [@traceableai — 23/01/2020 — post](https://x.com/traceableai/status/1220268098260889602)

*Resumo fiel do post:* @traceableai (API TIP 22/31): APIs tendem a vazar PII por desenho. Engenheiros de BE devolvem JSON cru e confiam no FE para filtrar. Achou um recurso sensível (ex. receipt)? Encontre todos os EPs que o devolvem: /download_receipt, /export_receipt etc.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Evidência, relatório e triagem

### 405. XSS armazenado em todas as páginas via cache poisoning não é severidade 'medium'

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Alcance (todas as páginas autenticadas) e sink (sessão/OAuth) mudam a severidade. Um popup isolado pode ser medium; o mesmo sink servido pelo cache a qualquer visitante não é. Distinto da 237 (não inflar Critical no título) e da 371 (tabela do programa vs VRT): aqui o argumento é o alcance do stored XSS via cache.

**Quando se aplica.** Quando a triagem classifica como medium um XSS que o cache entrega em toda a origem, ou quando você encadeia cache→XSS→OAuth.

**Como validar em alvo autorizado ou laboratório.** 1) Mostre que o objeto envenenado é servido a um segundo cliente seu, em várias rotas. 2) Descreva o sink (sessão, token, OAuth) sem sequestrar terceiros. 3) Ancore na policy do programa (371), não só em adjetivo.

**Exemplo hipotético.** Hipótese: o HTML cacheado de /app/* executa o canário em qualquer página logada da conta B, inclusive no callback OAuth.

**Evidência e critério de sucesso.** Dois GETs em rotas diferentes + o sink OAuth na sua app de laboratório.

**Armadilha e falso positivo.** Um XSS refletido só na home, sem cache compartilhado, não herda este argumento.

**Fonte no X.** [@albinowax — 03/02/2021 — post](https://x.com/albinowax/status/1356892928367550466)

*Resumo fiel do post:* @albinowax elogia um write-up que usou cache poisoning para comprometer um OAuth peculiar... e para provar que stored XSS em todas as páginas não é severidade 'medium'.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 421. Dois bugs no mesmo endpoint: a maioria dos programas corrige os dois e paga só um — confirme a policy antes de fatiar ou brigar

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** A unidade de pagamento costuma ser o controle/raiz, não o número de requests no seu PDF. Saber disso evita relatório inflado e apelo inútil. Não é a 393 (duplicata significa hipótese válida) nem a 400 (rótulo OOS vs duplicate): aqui o tema é dois achados no mesmo handler e a política de pagamento único.

**Quando se aplica.** Quando você tem duas hipóteses no mesmo handler (por exemplo reflexão e IDOR no /export).

**Como validar em alvo autorizado ou laboratório.** 1) Leia a policy sobre duplicates/related issues. 2) Reporte com clareza as duas hipóteses, sem fingir dois crits independentes se compartilham a causa. 3) Se o programa paga extra por impacto distinto, documente a distinção (347).

**Exemplo hipotético.** Hipótese: /export?id= tem IDOR e também reflete o filename. Você descreve os dois mecanismos e aceita um pagamento se a policy unificar.

**Evidência e critério de sucesso.** A linha da policy e o modo como você apresentou as duas teses.

**Armadilha e falso positivo.** O '90%' é estimativa do autor, não uma regra das plataformas. Não cite como estatística oficial.

**Fonte no X.** [@zseano — 10/03/2020 — post](https://x.com/zseano/status/1237332180516384768)

*Resumo fiel do post:* @zseano: depende do programa. Alguns recompensam extra por 2 bugs no mesmo endpoint; alguns pagam só um mas corrigem os dois. Na estimativa dele, 90% corrigem os dois e pagam apenas um.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 422. XSS stored no mesmo campo refletido em dois lugares é um bug; dois payloads independentes no mesmo endpoint podem ser únicos

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** A unidade é o sink de entrada versus o de saída. Um input, vários renders: um controle. Dois inputs distintos (dois campos ou duas persistências): duas decisões de sanitização. Complementa a 421 (pagamento no mesmo endpoint) com o critério técnico de unicidade do stored XSS.

**Quando se aplica.** Ao montar o relatório de um stored XSS que aparece no perfil e no e-mail, ou de dois campos no mesmo form.

**Como validar em alvo autorizado ou laboratório.** 1) Conte quantos pontos de escrita você controla. 2) Se for um, descreva os renders como impacto do mesmo sink. 3) Se forem dois campos, mostre payloads independentes e peça avaliação em separado, sem inflar (237).

**Exemplo hipotético.** Hipótese: o campo 'bio' aparece na página pública e no recibo — um bug. Os campos 'bio' e 'nome da empresa' aceitam markup diferente — dois candidatos.

**Evidência e critério de sucesso.** Os requests de escrita e os pontos de render.

**Armadilha e falso positivo.** Dois renders do mesmo HTML persistido não viram dois bounties só porque você tirou dois prints.

**Fonte no X.** [@zseano — 22/05/2020 — post](https://x.com/zseano/status/1263767298122317824)

*Resumo fiel do post:* @zseano pergunta se é stored: se é um único ponto em que você grava o XSS e ele reflete em dois lugares, sim, é um bug. Se você entra com dois payloads separados, na opinião dele seriam únicos (mesmo no mesmo endpoint).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 435. O cabeçalho X-XSS-Protection pode ser ignorado: os filtros anti-XSS dos browsers já foram desligados

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** X-XSS-Protection não é controle de segurança relevante em browsers modernos. Não use a ausência dele como achado e não use a presença dele como mitigação que 'impede o JS de disparar'. Não havia ficha nas 001–425 sobre ignorar X-XSS-Protection. Distinto da 437 (tabnabbing clássico morto no Chrome 88+): aqui o header/filtro anti-XSS do browser é que deixou de contar.

**Quando se aplica.** Quando um relatório cita X-XSS-Protection: 0 ou a falta do cabeçalho como vulnerabilidade, ou quando alguém afirma que o header vai bloquear o seu XSS.

**Como validar em alvo autorizado ou laboratório.** 1) Verifique o comportamento real no browser atual da sua sessão (o canário dispara ou não?). 2) Não abra um report só pelo header. 3) Se o XSS é real, a evidência é o sink, não o header.

**Exemplo hipotético.** Hipótese: a política lista 'missing X-XSS-Protection' como informational; você deixa isso de fora e reporta só o stored XSS que o canário comprovou.

**Evidência e critério de sucesso.** A reprodução no browser atual, independente do header.

**Armadilha e falso positivo.** Relatar 'missing X-XSS-Protection' em 2026 costuma ser N/A ou informational. Não discuta bypass histórico do XSS Auditor como se ainda valesse no Chrome atual (veja também a 437).

**Fonte no X.** [@BRuteLogic — 07/08/2020 — post](https://x.com/BRuteLogic/status/1291744376834732039)

*Resumo fiel do post:* @BRuteLogic, explicando o cabeçalho: ele pedia ao browser para ligar o filtro anti-XSS. Mas os browsers grandes que o tiveram já o ligavam por padrão e o filtro foi contornado tantas vezes que acabou desligado. Esse cabeçalho pode ser completamente ignorado.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 437. Tabnabbing clássico via target=_blank sem rel=noopener morreu no Chrome 88+ (e já era o padrão em Safari/Firefox)

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** O impacto clássico de tabnabbing — a página aberta retém window.opener e navega a origem original — deixou de valer no Chromium moderno para target=_blank sem rel=opener explícito. Reportar isso como em 2015 é, no vocabulário do post, um report 'lame'. Não havia ficha de tabnabbing nas 001–400. Esta é uma dica negativa/de triagem: a classe clássica deixou de ser válida nos browsers atuais, não um convite a caçar tabnabbing.

**Quando se aplica.** Quando você vê target=_blank sem rel=noopener e está prestes a abrir um report, ou quando a triagem devolve N/A e você precisa entender por quê.

**Como validar em alvo autorizado ou laboratório.** 1) Reproduza no Chrome atual, Safari e Firefox da sua sessão: window.opener deve ser nulo. 2) Só descreva impacto se o app pede rel=opener de propósito e o opener ainda vaza, ou se um browser no escopo ainda não aplica a mudança. 3) Não reporte o padrão antigo como vulnerabilidade atual.

**Exemplo hipotético.** Hipótese: /share abre o destino com target=_blank; no Chrome atual opener é null e o report não segue.

**Evidência e critério de sucesso.** A reprodução nos browsers atuais e, se útil, o anúncio citado (Chrome 88+, comportamento alinhado a Safari/Firefox).

**Armadilha e falso positivo.** Ainda pode haver impacto se o markup usa rel=opener ou se o programa inclui um cliente antigo documentado. Sem isso, não force a classe.

**Fonte no X.** [@garethheyes — 09/11/2020 — post](https://x.com/garethheyes/status/1325729533794848769)

*Resumo fiel do post:* @garethheyes, citando o anúncio de que o Chrome 88+ trata links com target=_blank como noopener por padrão (como Safari e Firefox): esse é o som de centenas de reports fracos de tabnabbing sendo destruídos.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 460. XSS refletido num domínio sem credenciais quase não tem impacto; no domínio que carrega sessão, tem. Se A corrige B, B pode ser duplicata

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Impacto ≠ patch. Um XSS em host estático sem cookie não fecha ATO (426). Dois reports que a mesma correção resolve tendem a ser duplicata, mesmo que os URLs diferem. A 426 é o pivô técnico quando não há cookie. Esta é a regra de triagem/duplicata: mede impacto pelo que o host carrega de credencial, e duplicata pelo que o patch único resolve.

**Quando se aplica.** Quando você tem XSS em um CDN/estático e outro na app autenticada, ou quando pensa em fatiar o mesmo sink em vários reports.

**Como validar em alvo autorizado ou laboratório.** 1) Anote se o host reflete com cookie, token ou storage da sessão. 2) Descreva o impacto real nessa origem. 3) Antes de abrir um segundo report, pergunte se o mesmo patch fecha os dois (421, 422). 4) Não infle o estático como se fosse a app.

**Exemplo hipotético.** Hipótese: static.alvo.test reflete sem cookie (informational); app.alvo.test reflete com a sessão da conta A (o report que importa). Os dois compartilham o mesmo encoder — um patch só.

**Evidência e critério de sucesso.** A presença ou ausência de credencial no host e o alcance do patch.

**Armadilha e falso positivo.** A 299 (efeito que chega no in-scope) ainda vale: um estático que executa no contexto da app não é 'credential-less'.

**Fonte no X.** [@terjanq — 28/09/2021 — post](https://x.com/terjanq/status/1442793858102857732)

*Resumo fiel do post:* @terjanq discorda de uma leitura que olha só 'o que se corrige': o que importa é o impacto. XSS refletido em domínio sem credenciais é praticamente inútil; no domínio com qualquer credencial é mais impactante. Se A corrige B, B talvez seja duplicata.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 466. Copiar e colar o relatório inteiro de outra pessoa costuma zerar o bounty — e é política, não detalhe

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Relatório colado não demonstra que você reproduziu o achado. Programas tratam isso como recusa de pagamento (e às vezes como violação), independente de o bug ser real. A 396 fala de copiar a estrutura das notas de estudo de alguém, não o report de vulnerabilidade. Esta é a regra do lado do programa sobre colar o write-up alheio.

**Quando se aplica.** Quando você acha o mesmo bug que um write-up público descreve, ou quando usa um report antigo como modelo.

**Como validar em alvo autorizado ou laboratório.** 1) Reproduza com evidência sua (contas, canários, timestamps). 2) Escreva o relatório com o que você viu. 3) Cite o write-up público como trabalho relacionado, se for o caso — não o cole. 4) Leia a política do programa sobre reports duplicados/plágio.

**Exemplo hipotético.** Hipótese: um write-up público descreve um IDOR; você reproduz na sua conta B, anexa os seus requests e menciona o artigo, sem colar o texto original.

**Evidência e critério de sucesso.** Os seus requests e a política do programa sobre copy/paste.

**Armadilha e falso positivo.** Modelo de estrutura (396) é diferente de colar o corpo. O segundo é o que o post recusa pagar.

**Fonte no X.** [@EdOverflow — 28/03/2017 — post](https://x.com/EdOverflow/status/846785266648014848)

*Resumo fiel do post:* @EdOverflow, pelo lado de um programa: têm uma política estrita de não pagar bounty se você copiar e colar relatórios inteiros. Aponta a página do programa como exemplo.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 492. Clickjacking sem impacto bem demonstrado é armadilha de iniciante — só reporte com impacto claro

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Clickjacking sem mudança de estado sensível (troca de e-mail, disable 2FA, OAuth approve) é informativo na maioria dos programas. A barra não é 'dá para iframe'; é 'o clique enganado altera segurança da conta'. Complementa One-tap (500) e weekend CJ (493). Esta é a regra de triagem/impacto, não um PoC de frame.

**Quando se aplica.** Antes de abrir report de X-Frame-Options/CSP frame-ancestors ausente.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique a ação sensível sob o frame. 2) Monte PoC que, no seu lab, altera só a conta A. 3) Se a ação for inofensiva (like, UI), não envie ou envie como informational. 4) Leia a política de clickjacking. 5) Não use UI redressing para phishing de terceiros.

**Exemplo hipotético.** Hipótese: iframe em /settings/delete sem frame-ancestors — o PoC mostra que um clique enganado apaga a conta A; isso tem impacto. Iframe na homepage de marketing — não tem.

**Evidência e critério de sucesso.** O PoC com estado antes/depois na conta A e a ação sensível nomeada.

**Armadilha e falso positivo.** Programas listam CJ como out-of-scope sem bypass de proteção adicional. Ausência de header sozinha ≠ bounty.

**Fonte no X.** [@d0nutptr — 16/06/2021 — post](https://x.com/d0nutptr/status/1405325822605422594)

*Resumo fiel do post:* @d0nutptr: dizer 'não cace clickjacking' é um pouco forte, mas é um dos pitfalls fáceis para quem começa. Quem entende impacto o bastante para achar CJ e demonstrar impacto reconhece que o conselho não se aplica a eles.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 493. Clickjacking de fim de semana e DMARC/SPF: clássicos de report de baixo valor — calibre expectativa

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Saturação de triagem: CJ genérico e e-mail auth records saturam filas e raramente pagam. A lição operacional é redirecionar o tempo de fim de semana para AuthZ/BOLA, não abandonar CJ com impacto real (492). A 492 é a barra de impacto de CJ. A 494–496 detalham DMARC/SPF. Esta é a observação de mercado/triagem sobre o volume desses reports.

**Quando se aplica.** Quando você está escolhendo o que caçar num bloco curto de tempo.

**Como validar em alvo autorizado ou laboratório.** 1) Se só achou missing XFO ou missing DMARC, valide a política antes de escrever. 2) Prefira fechar um BOLA A/B. 3) CJ só com impacto (492). 4) Não leve a sátira como ataque a hunters de uma região — é crítica ao tipo de report.

**Exemplo hipotético.** Hipótese: num sábado você ia abrir 'missing DMARC' e 'clickjacking na home'; em vez disso demonstra BOLA em /invoices — a triagem agradece.

**Evidência e critério de sucesso.** N/A (ficha de priorização). Se enviar CJ/DMARC, anexe a cláusula da política que ainda recompensa.

**Armadilha e falso positivo.** Tom do post é sarcástico. No guia usamos só a lição de priorização, sem generalizar sobre geografias.

**Fonte no X.** [@TalBeerySec — 29/07/2024 — post](https://x.com/TalBeerySec/status/1817832628508049772)

*Resumo fiel do post:* @TalBeerySec: reports de clickjacking de fim de semana devem ser um dos principais 'exportes' de países em desenvolvimento; DMARC/SPF em segundo lugar próximo.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 494. Domínio sem DMARC publicado NÃO é finding recompensável na maioria dos programas

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** DMARC ausente é higiene de e-mail, tipicamente known issue / out-of-scope. Sem demonstração de spoof que bypassa um controle do produto in-scope, não há bounty. A 004 já usa SPF/DMARC como exemplo de N/A por política. Esta é a afirmação direta da comunidade de triagem: missing DMARC ≠ rewardable.

**Quando se aplica.** Quando scanners de e-mail apontam 'no DMARC' no domínio do alvo.

**Como validar em alvo autorizado ou laboratório.** 1) Abra a política: secção email/DNS/known issues. 2) Se estiver excluído, não envie. 3) Só escale se houver impacto autenticado no produto (ex. spoof que cria conta confiável no app). 4) Não cobre bounty por registro DNS.

**Exemplo hipotético.** Hipótese: dig TXT _dmarc.alvo.test não retorna registro; a política diz 'email security records not rewarded' — você arquiva o achado.

**Evidência e critério de sucesso.** A cláusula da política; sem ela, o report tende a N/A.

**Armadilha e falso positivo.** Alguns programas aceitam DMARC em ativos críticos com impacto demonstrado — a exceção exige prova, não só 'ausente'.

**Fonte no X.** [@Rossva1189 — 01/08/2022 — post](https://x.com/Rossva1189/status/1554016824936767491)

*Resumo fiel do post:* @Rossva1189: descobrir que um domínio não publica DMARC NÃO é finding recompensável de bug bounty.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 495. E-mailar empresas cobrando US$1000 por SPF 'misconfigured' é o antimodelo de hunter

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Cobrança fria fora da plataforma, por higiene DNS, destrói reputação e ignora escopo. O canal certo é o programa; o achado certo tem impacto no produto. A 494 é a regra técnica (DMARC). Esta é a norma ética/profissional: não cobrar fora da plataforma por SPF.

**Quando se aplica.** Quando alguém sugere 'reportar SPF direto ao CISO' sem programa.

**Como validar em alvo autorizado ou laboratório.** 1) Se não há programa, use o canal oficial de security.txt — sem invoice. 2) Se há programa, siga a plataforma. 3) Não cobre valor por SPF/DMARC. 4) Documente só se a política pedir.

**Exemplo hipotético.** Hipótese: você acha SPF fraco; o security.txt aponta HackerOne; você abre lá e recebe N/A conhecido — sem e-mail cobrando mil dólares.

**Evidência e critério de sucesso.** N/A (norma de conduta).

**Armadilha e falso positivo.** Sátira da autora. Não use o tom contra outros hunters; use a regra: canal oficial + política.

**Fonte no X.** [@cybersecmeg — 14/04/2022 — post](https://x.com/cybersecmeg/status/1514600656757145615)

*Resumo fiel do post:* @cybersecmeg: os 'bug bounty hunters' favoritos dela são os que e-mailam empresas para reportar SPF misconfigured e depois cobram US$1000.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 496. Headers, SSL/TLS e DMARC/SPF: 90% do trabalho corporativo — e quase sempre OOS em bug bounty

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** O que é rotina de defesa em profundidade interna raramente é bounty. Calibrar expectativa evita frustração e ruído na triagem. Consolida 494–495 numa lista curta de classes tipicamente OOS (headers, TLS, DMARC/SPF), distinta da sátira ou do caso DMARC isolado.

**Quando se aplica.** No onboarding de um programa novo, ao ler Out of Scope.

**Como validar em alvo autorizado ou laboratório.** 1) Marque na política: headers, TLS grade, e-mail DNS. 2) Não gaste o primeiro dia nisso. 3) Reserve tempo para AuthZ e lógica. 4) Se a política excepcionalmente recompensa header com impacto, siga a exceção.

**Exemplo hipotético.** Hipótese: o scanner aponta missing nosniff e TLS 1.0; ambos estão OOS — você parte para /api/orders BOLA.

**Evidência e critério de sucesso.** A secção OOS da política.

**Armadilha e falso positivo.** Header que habilita XSS (CSP bypass) ou TLS que quebra AuthN pode voltar ao escopo via impacto — amarre ao bug real.

**Fonte no X.** [@Hogarth45_ — 03/10/2022 — post](https://x.com/Hogarth45_/status/1576954425494876160)

*Resumo fiel do post:* @Hogarth45_: 90% de um emprego de security corporativo é lidar com issues que estão sempre out of scope em bug bounty: HTTP security headers, SSL/TLS, DMARC & SPF etc.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Produtividade, automação segura e IA

### 414. Se você é estudante e hunter, existe pacote educacional de ferramentas — use o que a policy do alvo ainda autoriza

**Categoria:** Produtividade, automação segura e IA

**Princípio e por que importa.** Licenças de estudante existem para Burp, nuvem e similares. Isso reduz a barreira sem substituir método (326, 387). Não é uma técnica de exploração. É uma decisão de estojo, distinta das dicas de Bash/JS/PHP (372–373).

**Quando se aplica.** No começo da carreira, ou ao renovar o e-mail acadêmico.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme que você se enquadra. 2) Candidate-se pelo link oficial do post. 3) Continue respeitando a policy do programa quanto a ferramentas e intensidade.

**Exemplo hipotético.** Hipótese: você ativa a licença de estudante do proxy e usa só o essencial no alvo autorizado, em vez de um scanner aberto na internet.

**Evidência e critério de sucesso.** A licença obtida e a linha da policy sobre ferramentas.

**Armadilha e falso positivo.** Ter a ferramenta não autoriza usá-la fora do escopo. O link exato pode ter mudado; siga o destino oficial, não um espelho.

**Fonte no X.** [@EdOverflow — 11/09/2019 — post](https://x.com/EdOverflow/status/1171719060217876480)

*Resumo fiel do post:* @EdOverflow: se você é estudante e bug bounty hunter, não esqueça de se candidatar ao pacote indicado no link. Muitas das ferramentas listadas ali ajudam quem está começando na indústria.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Índice de fontes deste volume

- **401.** [@filedescriptor — 05/06/2018 — post](https://x.com/filedescriptor/status/1003941130742853632) — 05/06/2018 07:06 (America/Fortaleza)
- **402.** [@albinowax — 13/08/2018 — post](https://x.com/albinowax/status/1029061774245548032) — 13/08/2018 14:47 (America/Fortaleza)
- **403.** [@albinowax — 12/01/2021 — post](https://x.com/albinowax/status/1348983950383996929) — 12/01/2021 10:23 (America/Fortaleza)
- **404.** [@albinowax — 06/05/2023 — post](https://x.com/albinowax/status/1654767919690031106) — 06/05/2023 05:39 (America/Fortaleza)
- **405.** [@albinowax — 03/02/2021 — post](https://x.com/albinowax/status/1356892928367550466) — 03/02/2021 06:10 (America/Fortaleza)
- **406.** [@BRuteLogic — 16/10/2026 — post](https://x.com/BRuteLogic/status/2111106137668141230) — 16/10/2026 11:45 (America/Fortaleza)
- **407.** [@BRuteLogic — 13/10/2026 — post](https://x.com/BRuteLogic/status/2110008953606197577) — 13/10/2026 11:05 (America/Fortaleza)
- **408.** [@BRuteLogic — 22/10/2026 — post](https://x.com/BRuteLogic/status/2113286115658457482) — 22/10/2026 12:07 (America/Fortaleza)
- **409.** [@BRuteLogic — 13/10/2026 — post](https://x.com/BRuteLogic/status/2110041622885089428) — 13/10/2026 13:15 (America/Fortaleza)
- **410.** [@BRuteLogic — 15/10/2026 — post](https://x.com/BRuteLogic/status/2110757674237243803) — 15/10/2026 12:40 (America/Fortaleza)
- **411.** [@BRuteLogic — 08/10/2026 — post](https://x.com/BRuteLogic/status/2108206418314535010) — 08/10/2026 11:42 (America/Fortaleza)
- **412.** [@zseano — 20/10/2026 — post](https://x.com/zseano/status/2112519984534692259) — 20/10/2026 09:23 (America/Fortaleza)
- **413.** [@EdOverflow — 21/12/2017 — post](https://x.com/EdOverflow/status/943846583162101762) — 21/12/2017 11:12 (America/Fortaleza)
- **414.** [@EdOverflow — 11/09/2019 — post](https://x.com/EdOverflow/status/1171719060217876480) — 11/09/2019 06:36 (America/Fortaleza)
- **415.** [@zseano — 12/12/2020 — post](https://x.com/zseano/status/1337681290359934976) — 12/12/2020 05:50 (America/Fortaleza)
- **416.** [@zseano — 15/05/2020 — post](https://x.com/zseano/status/1261291689215512577) — 15/05/2020 10:45 (America/Fortaleza)
- **417.** [@zseano — 31/12/2023 — post](https://x.com/zseano/status/1741386379047874721) — 31/12/2023 06:10 (America/Fortaleza)
- **418.** [@zseano — 27/08/2022 — post](https://x.com/zseano/status/1563536185330348033) — 27/08/2022 11:37 (America/Fortaleza)
- **419.** [@zseano — 30/07/2020 — post](https://x.com/zseano/status/1288878253365694467) — 30/07/2020 13:44 (America/Fortaleza)
- **420.** [@zseano — 11/11/2020 — post](https://x.com/zseano/status/1326541789155610626) — 11/11/2020 12:06 (America/Fortaleza)
- **421.** [@zseano — 10/03/2020 — post](https://x.com/zseano/status/1237332180516384768) — 10/03/2020 07:59 (America/Fortaleza)
- **422.** [@zseano — 22/05/2020 — post](https://x.com/zseano/status/1263767298122317824) — 22/05/2020 06:42 (America/Fortaleza)
- **423.** [@zseano — 17/04/2020 — post](https://x.com/zseano/status/1251125805834539011) — 17/04/2020 09:30 (America/Fortaleza)
- **424.** [@zseano — 28/03/2020 — post](https://x.com/zseano/status/1243882526898294784) — 28/03/2020 09:47 (America/Fortaleza)
- **425.** [@zseano — 17/02/2020 — post](https://x.com/zseano/status/1229407768785846272) — 17/02/2020 11:10 (America/Fortaleza)
- **426.** [@zseano — 14/11/2023 — post](https://x.com/zseano/status/1724510776717693428) — 14/11/2023 16:33 (America/Fortaleza)
- **427.** [@zseano — 03/02/2020 — post](https://x.com/zseano/status/1224481303195783178) — 03/02/2020 20:54 (America/Fortaleza)
- **428.** [@zseano — 25/06/2021 — post](https://x.com/zseano/status/1408442485295222784) — 25/06/2021 12:10 (America/Fortaleza)
- **429.** [@BRuteLogic — 28/08/2017 — post](https://x.com/BRuteLogic/status/902157479089459200) — 28/08/2017 10:14 (America/Fortaleza)
- **430.** [@BRuteLogic — 26/08/2017 — post](https://x.com/BRuteLogic/status/901461909450481664) — 26/08/2017 12:10 (America/Fortaleza)
- **431.** [@BRuteLogic — 07/05/2018 — post](https://x.com/BRuteLogic/status/993549524772802560) — 07/05/2018 14:54 (America/Fortaleza)
- **432.** [@BRuteLogic — 02/08/2021 — post](https://x.com/BRuteLogic/status/1422198227491770368) — 02/08/2021 11:10 (America/Fortaleza)
- **433.** [@BRuteLogic — 22/11/2022 — post](https://x.com/BRuteLogic/status/1595063679485091842) — 22/11/2022 11:36 (America/Fortaleza)
- **434.** [@BRuteLogic — 20/04/2022 — post](https://x.com/BRuteLogic/status/1516794249269948422) — 20/04/2022 12:01 (America/Fortaleza)
- **435.** [@BRuteLogic — 07/08/2020 — post](https://x.com/BRuteLogic/status/1291744376834732039) — 07/08/2020 11:33 (America/Fortaleza)
- **436.** [@garethheyes — 04/12/2022 — post](https://x.com/garethheyes/status/1599365085998481408) — 04/12/2022 08:28 (America/Fortaleza)
- **437.** [@garethheyes — 09/11/2020 — post](https://x.com/garethheyes/status/1325729533794848769) — 09/11/2020 06:18 (America/Fortaleza)
- **438.** [@garethheyes — 24/06/2022 — post](https://x.com/garethheyes/status/1540421640798015490) — 24/06/2022 16:48 (America/Fortaleza)
- **439.** [@garethheyes — 21/10/2022 — post](https://x.com/garethheyes/status/1583455855399555074) — 21/10/2022 10:51 (America/Fortaleza)
- **440.** [@garethheyes — 23/07/2018 — post](https://x.com/garethheyes/status/1021374996898336768) — 23/07/2018 09:42 (America/Fortaleza)
- **441.** [@garethheyes — 15/12/2022 — post](https://x.com/garethheyes/status/1603414562304303104) — 15/12/2022 12:39 (America/Fortaleza)
- **442.** [@garethheyes — 03/09/2022 — post](https://x.com/garethheyes/status/1565979958685605888) — 03/09/2022 05:28 (America/Fortaleza)
- **443.** [@garethheyes — 20/12/2022 — post](https://x.com/garethheyes/status/1605204049330327554) — 20/12/2022 11:10 (America/Fortaleza)
- **444.** [@albinowax — 28/03/2022 — post](https://x.com/albinowax/status/1508340358379458562) — 28/03/2022 04:08 (America/Fortaleza)
- **445.** [@albinowax — 30/09/2019 — post](https://x.com/albinowax/status/1178606370733600768) — 30/09/2019 06:43 (America/Fortaleza)
- **446.** [@albinowax — 07/12/2019 — post](https://x.com/albinowax/status/1203337024645861376) — 07/12/2019 12:34 (America/Fortaleza)
- **447.** [@albinowax — 18/03/2020 — post](https://x.com/albinowax/status/1240242517469265921) — 18/03/2020 08:43 (America/Fortaleza)
- **448.** [@albinowax — 20/04/2020 — post](https://x.com/albinowax/status/1252203145435938817) — 20/04/2020 08:51 (America/Fortaleza)
- **449.** [@jobertabma — 17/02/2017 — post](https://x.com/jobertabma/status/832723140983730176) — 17/02/2017 19:47 (America/Fortaleza)
- **450.** [@jobertabma — 22/09/2016 — post](https://x.com/jobertabma/status/779064154015404032) — 22/09/2016 18:05 (America/Fortaleza)
- **451.** [@intigriti — 14/05/2019 — post](https://x.com/intigriti/status/1128217148566966272) — 14/05/2019 05:35 (America/Fortaleza)
- **452.** [@Rhynorater — 10/04/2024 — post](https://x.com/Rhynorater/status/1778047607396249698) — 10/04/2024 10:09 (America/Fortaleza)
- **453.** [@Rhynorater — 24/04/2024 — post](https://x.com/Rhynorater/status/1783143995536814213) — 24/04/2024 11:40 (America/Fortaleza)
- **454.** [@youvernsDK — 05/11/2026 — post](https://x.com/youvernsDK/status/2118381962683634170) — 05/11/2026 13:36 (America/Fortaleza)
- **455.** [@garethheyes — 07/02/2020 — post](https://x.com/garethheyes/status/1225714046458105856) — 07/02/2020 06:32 (America/Fortaleza)
- **456.** [@garethheyes — 23/02/2018 — post](https://x.com/garethheyes/status/967054231504146434) — 23/02/2018 12:11 (America/Fortaleza)
- **457.** [@garethheyes — 14/12/2017 — post](https://x.com/garethheyes/status/941241055432847360) — 14/12/2017 06:38 (America/Fortaleza)
- **458.** [@insertScript — 17/07/2020 — post](https://x.com/insertScript/status/1284102303574884352) — 17/07/2020 09:27 (America/Fortaleza)
- **459.** [@terjanq — 07/11/2023 — post](https://x.com/terjanq/status/1721920547582259313) — 07/11/2023 13:00 (America/Fortaleza)
- **460.** [@terjanq — 28/09/2021 — post](https://x.com/terjanq/status/1442793858102857732) — 28/09/2021 07:10 (America/Fortaleza)
- **461.** [@terjanq — 22/01/2023 — post](https://x.com/terjanq/status/1617091507923845121) — 22/01/2023 06:27 (America/Fortaleza)
- **462.** [@terjanq — 06/02/2020 — post](https://x.com/terjanq/status/1225437959979229184) — 06/02/2020 12:15 (America/Fortaleza)
- **463.** [@terjanq — 22/07/2020 — post](https://x.com/terjanq/status/1286059146509516800) — 22/07/2020 19:02 (America/Fortaleza)
- **464.** [@EdOverflow — 07/04/2017 — post](https://x.com/EdOverflow/status/850228485352177664) — 07/04/2017 03:07 (America/Fortaleza)
- **465.** [@EdOverflow — 25/07/2017 — post](https://x.com/EdOverflow/status/889870913910448128) — 25/07/2017 12:32 (America/Fortaleza)
- **466.** [@EdOverflow — 28/03/2017 — post](https://x.com/EdOverflow/status/846785266648014848) — 28/03/2017 15:05 (America/Fortaleza)
- **467.** [@EdOverflow — 05/11/2016 — post](https://x.com/EdOverflow/status/794981208849584128) — 05/11/2016 16:14 (America/Fortaleza)
- **468.** [@garethheyes — 05/12/2016 — post](https://x.com/garethheyes/status/805891820760793152) — 05/12/2016 18:49 (America/Fortaleza)
- **469.** [@garethheyes — 08/09/2017 — post](https://x.com/garethheyes/status/906153882786689024) — 08/09/2017 10:54 (America/Fortaleza)
- **470.** [@InonShkedy — 17/01/2020 — post](https://x.com/InonShkedy/status/1218089597030133760) — 17/01/2020 05:36 (America/Fortaleza)
- **471.** [@InonShkedy — 12/01/2020 — post](https://x.com/InonShkedy/status/1216282083644956674) — 12/01/2020 05:53 (America/Fortaleza)
- **472.** [@InonShkedy — 27/01/2020 — post](https://x.com/InonShkedy/status/1221704370762338304) — 27/01/2020 04:59 (America/Fortaleza)
- **473.** [@InonShkedy — 11/01/2020 — post](https://x.com/InonShkedy/status/1216057318288216064) — 11/01/2020 15:00 (America/Fortaleza)
- **474.** [@traceableai — 07/01/2020 — post](https://x.com/traceableai/status/1214402222164992007) — 07/01/2020 01:23 (America/Fortaleza)
- **475.** [@InonShkedy — 20/01/2020 — post](https://x.com/InonShkedy/status/1219173423022104576) — 20/01/2020 05:22 (America/Fortaleza)
- **476.** [@traceableai — 20/01/2020 — post](https://x.com/traceableai/status/1219342162904485888) — 20/01/2020 16:33 (America/Fortaleza)
- **477.** [@traceableai — 23/01/2020 — post](https://x.com/traceableai/status/1220268098260889602) — 23/01/2020 05:52 (America/Fortaleza)
- **478.** [@InonShkedy — 15/01/2020 — post](https://x.com/InonShkedy/status/1217549650569224192) — 15/01/2020 17:50 (America/Fortaleza)
- **479.** [@InonShkedy — 14/01/2020 — post](https://x.com/InonShkedy/status/1216989431472590848) — 14/01/2020 04:44 (America/Fortaleza)
- **480.** [@InonShkedy — 13/01/2020 — post](https://x.com/InonShkedy/status/1216770040294326272) — 13/01/2020 14:12 (America/Fortaleza)
- **481.** [@InonShkedy — 19/01/2020 — post](https://x.com/InonShkedy/status/1218771429337862144) — 19/01/2020 02:45 (America/Fortaleza)
- **482.** [@traceableai — 09/01/2020 — post](https://x.com/traceableai/status/1215361079972286465) — 09/01/2020 16:53 (America/Fortaleza)
- **483.** [@InonShkedy — 01/01/2020 — post](https://x.com/InonShkedy/status/1212292191369990144) — 01/01/2020 05:39 (America/Fortaleza)
- **484.** [@InonShkedy — 02/01/2020 — post](https://x.com/InonShkedy/status/1212620991505084416) — 02/01/2020 03:25 (America/Fortaleza)
- **485.** [@InonShkedy — 03/01/2020 — post](https://x.com/InonShkedy/status/1213101557832671232) — 03/01/2020 11:15 (America/Fortaleza)
- **486.** [@InonShkedy — 23/01/2020 — post](https://x.com/InonShkedy/status/1220429658761592832) — 23/01/2020 16:34 (America/Fortaleza)
- **487.** [@InonShkedy — 30/01/2020 — post](https://x.com/InonShkedy/status/1222764033108930566) — 30/01/2020 03:10 (America/Fortaleza)
- **488.** [@InonShkedy — 11/09/2019 — post](https://x.com/InonShkedy/status/1171860003155660800) — 11/09/2019 15:56 (America/Fortaleza)
- **489.** [@RenwaX23 — 17/08/2022 — post](https://x.com/RenwaX23/status/1559794523773218816) — 17/08/2022 03:49 (America/Fortaleza)
- **490.** [@RenwaX23 — 10/05/2022 — post](https://x.com/RenwaX23/status/1524049983762309123) — 10/05/2022 12:33 (America/Fortaleza)
- **491.** [@RenwaX23 — 04/07/2020 — post](https://x.com/RenwaX23/status/1279499706247401472) — 04/07/2020 16:37 (America/Fortaleza)
- **492.** [@d0nutptr — 16/06/2021 — post](https://x.com/d0nutptr/status/1405325822605422594) — 16/06/2021 21:46 (America/Fortaleza)
- **493.** [@TalBeerySec — 29/07/2024 — post](https://x.com/TalBeerySec/status/1817832628508049772) — 29/07/2024 05:00 (America/Fortaleza)
- **494.** [@Rossva1189 — 01/08/2022 — post](https://x.com/Rossva1189/status/1554016824936767491) — 01/08/2022 05:10 (America/Fortaleza)
- **495.** [@cybersecmeg — 14/04/2022 — post](https://x.com/cybersecmeg/status/1514600656757145615) — 14/04/2022 10:45 (America/Fortaleza)
- **496.** [@Hogarth45_ — 03/10/2022 — post](https://x.com/Hogarth45_/status/1576954425494876160) — 03/10/2022 12:16 (America/Fortaleza)
- **497.** [@wtf_yodhha — 15/12/2024 — post](https://x.com/wtf_yodhha/status/1868346870239785360) — 15/12/2024 14:26 (America/Fortaleza)
- **498.** [@daoud_youssef — 06/06/2022 — post](https://x.com/daoud_youssef/status/1533815679723491328) — 06/06/2022 11:18 (America/Fortaleza)
- **499.** [@yogsec — 03/11/2026 — post](https://x.com/yogsec/status/2117659339003707413) — 03/11/2026 13:45 (America/Fortaleza)
- **500.** [@LiveOverflow — 10/05/2018 — post](https://x.com/LiveOverflow/status/994560352149999616) — 10/05/2018 09:50 (America/Fortaleza)

---

## Contagem das fontes deste volume

- Dicas: **100** (401–500)
- Posts únicos do X citados: **100**
- Autores únicos citados: **24**
- Fichas com reuso transparente de um post já citado neste volume: nenhuma
- Autores (ordem alfabética): @albinowax, @BRuteLogic, @cybersecmeg, @d0nutptr, @daoud_youssef, @EdOverflow, @filedescriptor, @garethheyes, @Hogarth45_, @InonShkedy, @insertScript, @intigriti, @jobertabma, @LiveOverflow, @RenwaX23, @Rhynorater, @Rossva1189, @TalBeerySec, @terjanq, @traceableai, @wtf_yodhha, @yogsec, @youvernsDK, @zseano

Fim do volume 401–500. Total acumulado validado: 500/1000 (100 originais + 100 no volume 101–200 + 100 no 201–300 + 100 no 301–400 + 100 neste). Faltam 500. Produzido em 9 de novembro de 2026 (America/Fortaleza) a partir de leituras públicas no X, sem publicar, curtir, seguir ou contatar nenhuma conta.
