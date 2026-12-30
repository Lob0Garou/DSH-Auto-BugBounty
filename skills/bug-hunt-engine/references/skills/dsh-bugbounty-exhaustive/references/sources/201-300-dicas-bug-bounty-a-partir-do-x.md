# 100 dicas de bug bounty a partir do X — volume 201–300

**Continuação do guia prático para hunters em HackerOne e Bugcrowd**

Pesquisa pública no X compilada em 8 de novembro de 2026 (America/Fortaleza).  
Texto em português brasileiro. Este volume acrescenta as fichas **201 a 300**. Integra as antigas 201–266 com as 267–300 e substitui o PDF/MD parcial 201–266, para o ZIP não duplicar números.

O original permanece em `/workspace/100-dicas-bug-bounty-a-partir-do-x.pdf` e `.md` (não alterado).

---

## Aviso de escopo e uso autorizado (vale para todas as fichas deste volume)

Teste **somente** alvos com autorização explícita: programas de bug bounty ou VDP, laboratórios oficiais e aplicações suas. Escopo inclui operações, dados, intensidade, ferramentas e uso de IA. Exemplos são hipotéticos e usam contas, canários e dados que o hunter controla. Este guia **não** recomenda exfiltrar segredos, manter persistência, evadir WAF de borda ou limites como objetivo abusivo, nem causar impacto destrutivo. Testes de sanitizer e de contexto XSS do próprio app, com canário e evidência mínima, entram quando o post os sustenta. Técnicas dual-use (SSRF, command injection, SAML, LDAP) pedem evidência mínima e limpeza. Relatos no X não são prova universal.

A orientação ética global está aqui para não repetir o mesmo parágrafo em cada ficha.

---

## Como este volume foi feito

- **Origem:** leituras públicas no X (`search_posts_all`), com paginação e consultas por lacunas (SAML, OAuth/state, mobile, nuvem, recon diferencial, lógica, triagem) e reaproveitamento de candidatos do corpus da primeira edição que **não** tinham sido usados.
- **Deduplicação:** cada ficha varia mecanismo, hipótese, procedimento de evidência, contexto material ou uma decisão metodológica real em relação às 001–100 e às irmãs deste volume. Não é reformulação nem combinação artificial vetor×endpoint.
- **Autores:** 35 autores distintos; autores diversificados; o @bugbountywizard aparece várias vezes só como roundup de write-ups que nomeiam a classe (transparência na ficha), ao lado de autores originais (izzysecurity, 0x3bas, EdOverflow, NahamSec, fsimonsec, soyel_mago e outros).
- **Posts:** 100 URLs únicas para 100 fichas. Fichas que compartilham um post o declaram (um tweet com várias teses independentes).
- **Fontes mais finas:** alguns posts (sobretudo roundups de write-ups) nomeiam a classe e apontam um artigo; o resumo fiel para no texto visível e a elaboração é do guia.
- **Imagens:** conteúdo técnico que existia só em card/imagem não foi inventado.
- **Sem testes em alvos reais, sem publicação, likes ou follows.**

---

## O que este volume acrescenta (leitura rápida)

Se você já leu as 001–200, priorize aqui:

1. **Lacunas pedidas:** Cognito com atributos graváveis (201), hijack de deeplink Android interceptando auth_code (202), webhook de pagamento com replay/forgery (203), NoSQL `$ne` (204) e a cadeia NoSQL→HMAC (205), overflow de saldo (206), CDN que publica o objeto após o PUT pré-assinado (214), chave de sessão reusada entre domínios/Firebase (215).
2. **ATO por autorização e CSRF:** bypass de cabeçalho CSRF (207), CSRF clássico com impacto de conta à la Yahoo (208), integração Featurebase atravessando programas (209), telefone desvinculado + troca de e-mail (210), OTP no cadastro — não no reset (211), subusuário que apaga a empresa (213).
3. **XSS com sink específico:** nome de loja em alerta administrativo (212) e address line 2 do checkout como BXSS (221).
4. **gRPC e Firebase (lacunas que este lote ainda cobre):** decodificar protobuf de gRPC-Web para testar IDOR (225) e security rules do Firebase/Firestore testadas direto na API, fora da UI (226).
5. **227–266 (método, triagem, inventário e vetores distintos):** newsletters e RI, vídeo do PoC antes do texto, reteste de duplicate, cadeias vs causa raiz, calendário de fim de ano, decisões do cliente vs triager, notas, IA/FP (cURL e contexto), título que infla, edições da triagem, safe harbor ≠ pentest, mobile menos concorrido, reputação na triagem, programa pausado, severity ≠ priority, cache-buster, repo vs chain, OR→auth code, filename XSS, SQLi em form keys, sessões PHP, phpinfo+XSS, UUID vs ID vs e-mail, reset multi-destinatário, WP Engine config, sitemap offset, Pulsar default creds, fixation+XSS, PDF iframe SSRF, aliases de localhost, rate limit no delete account, config.env.js, permutações de subdomínio.
6. **Recon e método históricos ainda atuais:** erros em páginas 404 (216), git log além do working tree (217), apps pagos/setup manual (218), corpo do 301/302 autenticado (219), nome de bucket S3 atrás de CDN (220), ativos de hackathon (222), ler o trabalho de outros hunters no mesmo alvo (223), cota plana de 3 trial reports no HackerOne (224).
7. **267–300:** throttle e formulários de contato (267); HPP em que a ACL lê o primeiro ID e o retriever devolve o segundo (268); ğ que vira '?' na whitelist de URL (269); hosts inalcançáveis guardados para SSRF (270); JWT alg=none (271); issues GitHub Vulnerable/Edge case (272); wordlist a partir do `find` no repo OSS (273); endpoints arquivados ainda vivos (274); GitLab `/explore` (275); pipelining versus smuggling (276); não abandonar o sucesso como FP (277); XFO `allow-from` no Chrome (278); DNS no Collaborator ≠ SSRF (279); sessão que sobrevive a logout/reset/login/2FA (280); rate limit de e-mail de reset com evidência mínima (281); social handle abandonado (282); CSRF POST→GET e `_method` (283); canário único XSS/SQLi/SSTI (284); terminadores de linha (285); `#` que quebra a URL-encode (286); oráculos SQLi `31338-1`, barra invertida e `!!0` (287–289); XSS fora do DOM, hidden, SVG/Math, fechar tags, `<`, `&apos;`/`&colon;` e entidades no `javascript:` (290–296); Google Groups `/a/dominio/forum` (297); desktop versus mobile (298); origem OOS com efeito in-scope (299); seca de achados como falha de mapa, não prova de alvo inexpugnável (300).

---

## Sumário

### Programas, escopo e autorização

- [218. Apps pagos ou que exigem setup manual continuam pouco testados — vale o tempo de configuração](#-218-apps pagos ou que exigem setup manual continuam pouco testados — vale o tempo de configuração)
- [224. No HackerOne, o tope plano de 3 trial reports é compartilhado entre os programas em que você não tem signal — escolha o tiro](#-224-no hackerone, o tope plano de 3 trial reports é compartilhado entre os programas em que você não tem signal — escolha o tiro)
- [232. No fim do ano os programas atrasam resposta, payout e escopo novo — calibre a expectativa, não a pressa](#-232-no fim do ano os programas atrasam resposta, payout e escopo novo — calibre a expectativa, não a pressa)
- [240. Safe harbor de bug bounty não é o mesmo que um contrato de pentest — sobretudo se houver incident de dados](#-240-safe harbor de bug bounty não é o mesmo que um contrato de pentest — sobretudo se houver incident de dados)
- [243. Pouca gente reporta Android e iOS — o campo é mais difícil, e por isso ainda menos concorrido](#-243-pouca gente reporta android e ios — o campo é mais difícil, e por isso ainda menos concorrido)
- [244. Na HackerOne, reputação passa a ser creditada na triagem do finding válido — não só quando o bounty cai](#-244-na hackerone, reputação passa a ser creditada na triagem do finding válido — não só quando o bounty cai)
- [245. Programa que não responde é pausado pela plataforma — você não precisa vigiar um poço sem balde](#-245-programa que não responde é pausado pela plataforma — você não precisa vigiar um poço sem balde)
- [299. Se o efeito chega ao domínio in-scope, reporte — mesmo quando a origem for out-of-scope](#-299-se o efeito chega ao domínio in-scope, reporte — mesmo quando a origem for out-of-scope)

### Reconhecimento e superfície

- [216. A página 404 também pode vazar erro — não olhe só o 500](#-216-a página 404 também pode vazar erro — não olhe só o 500)
- [217. Não leia só o working tree: o log do Git guarda o que o commit atual já apagou](#-217-não leia só o working tree: o log do git guarda o que o commit atual já apagou)
- [220. S3 atrás de CDN: no HTTPS, se a resposta for a mesma, o nome do bucket costuma ser o próprio domínio](#-220-s3 atrás de cdn: no https, se a resposta for a mesma, o nome do bucket costuma ser o próprio domínio)
- [222. Ativos de hackathon (APIs temporárias, credenciais de evento, repos de workshop) ficam para trás](#-222-ativos de hackathon (apis temporárias, credenciais de evento, repos de workshop) ficam para trás)
- [227. Assine o newsletter do alvo: feature nova no e-mail é escopo fresco que a fila ainda não mapeou](#-227-assine o newsletter do alvo: feature nova no e-mail é escopo fresco que a fila ainda não mapeou)
- [249. Sites de Relação com Investidores às vezes publicam PDFs 'Internal Use' e 'Confidential' que não deveriam estar lá](#-249-sites de relação com investidores às vezes publicam pdfs 'internal use' e 'confidential' que não deveriam estar lá)
- [250. Se o programa lista o repositório GitHub e os contratos on-chain, verifique se os dois são o mesmo código](#-250-se o programa lista o repositório github e os contratos on-chain, verifique se os dois são o mesmo código)
- [254. Directory listing em servidor PHP: os paths clássicos de sessão são o próximo passo do mapa — não um prêmio extra automático](#-254-directory listing em servidor php: os paths clássicos de sessão são o próximo passo do mapa — não um prêmio extra automático)
- [258. Em WordPress atrás de WP Engine, /_wpeprivate/config.json é um endpoint clássico de information disclosure](#-258-em wordpress atrás de wp engine, /_wpeprivate/config.json é um endpoint clássico de information disclosure)
- [260. Apache Pulsar Manager no mapa: credenciais default conhecidas e o PostgreSQL vizinho na mesma senha](#-260-apache pulsar manager no mapa: credenciais default conhecidas e o postgresql vizinho na mesma senha)
- [265. Inclua /config.env.js (e similares) na lista de paths: o frontend às vezes publica o env inteiro](#-265-inclua /config.env.js (e similares) na lista de paths: o frontend às vezes publica o env inteiro)
- [266. Permutações de subdomínio (e ferramentas que as geram) expandem o mapa além do que o certificado listou](#-266-permutações de subdomínio (e ferramentas que as geram) expandem o mapa além do que o certificado listou)
- [272. No GitHub, is:issue label:Vulnerable e label:Edge case são mapa de hipóteses — não exploit pronto](#-272-no github, is:issue label:vulnerable e label:edge case são mapa de hipóteses — não exploit pronto)
- [273. Wordlist imediata: clone o repositório open-source do alvo e use os caminhos do find](#-273-wordlist imediata: clone o repositório open-source do alvo e use os caminhos do find)
- [274. Endpoints arquivados que ainda respondem: inventário vivo, não só o JavaScript antigo](#-274-endpoints arquivados que ainda respondem: inventário vivo, não só o javascript antigo)
- [275. GitLab do alvo: depois de /users/sign_in, abra /explore — a busca pode listar projetos sem você estar 'dentro'](#-275-gitlab do alvo: depois de /users/sign_in, abra /explore — a busca pode listar projetos sem você estar 'dentro')
- [282. Links de rede social quebrados: handle abandonado vira phishing e risco de reputação](#-282-links de rede social quebrados: handle abandonado vira phishing e risco de reputação)
- [297. Nos domínios do programa, abra groups.google.com/a/DOMINIO/forum — Groups às vezes expõe lista interna](#-297-nos domínios do programa, abra groups.google.com/a/dominio/forum — groups às vezes expõe lista interna)

### Metodologia manual

- [219. Leia o corpo do 301/302, sobretudo quando a redireção pede autenticação — e teste CRLF e open redirect ali](#-219-leia o corpo do 301/302, sobretudo quando a redireção pede autenticação — e teste crlf e open redirect ali)
- [223. Antes de gastar o dia no alvo, leia o trabalho que outros hunters já publicaram sobre ele](#-223-antes de gastar o dia no alvo, leia o trabalho que outros hunters já publicaram sobre ele)
- [234. Antes de fuçar: avalie o que se destaca, quais são as features núcleo, como se autentica — e cruze com o escopo](#-234-antes de fuçar: avalie o que se destaca, quais são as features núcleo, como se autentica — e cruze com o escopo)
- [235. Diminua o atrito de tomar nota: caderno ao lado da escrita, atalho para o arquivo, o meio que você realmente usa](#-235-diminua o atrito de tomar nota: caderno ao lado da escrita, atalho para o arquivo, o meio que você realmente usa)
- [277. Depois de uma sequência de ideias que falham, não descarte o sucesso em 30 segundos como se fosse FP](#-277-depois de uma sequência de ideias que falham, não descarte o sucesso em 30 segundos como se fosse fp)
- [284. Um canário só (qwe mais aspas, menor-x e fecha-tag) serve de sonda para XSS, SQLi e SSTI](#-284-um canário só (qwe mais aspas, menor-x e fecha-tag) serve de sonda para xss, sqli e ssti)
- [298. A mesma feature no desktop e no mobile são superfícies diferentes — anote as duas](#-298-a mesma feature no desktop e no mobile são superfícies diferentes — anote as duas)
- [300. Sem achado ainda: não conclua que o alvo é inexpugnável — volte às notas e ao que não foi testado](#-300-sem achado ainda: não conclua que o alvo é inexpugnável — volte às notas e ao que não foi testado)

### Auth, authZ e IDOR

- [213. Um subusuário que apaga a empresa é falha de papel, não um IDOR de um único objeto](#-213-um subusuário que apaga a empresa é falha de papel, não um idor de um único objeto)
- [256. No endpoint que espera UUID, tente também um ID numérico e um e-mail — o tipo do identificador pode ser a autorização](#-256-no endpoint que espera uuid, tente também um id numérico e um e-mail — o tipo do identificador pode ser a autorização)
- [264. Na exclusão da conta, o campo 'senha atual' às vezes não tem rate limit — é step-up sem proteção de adivinhação](#-264-na exclusão da conta, o campo 'senha atual' às vezes não tem rate limit — é step-up sem proteção de adivinhação)
- [268. id=você&id=vítima: a ACL lê o primeiro ID e a consulta devolve também o segundo](#-268-id=você&id=vítima: a acl lê o primeiro id e a consulta devolve também o segundo)

### APIs e GraphQL

- [204. NoSQL injection por operadores ($ne e afins) muda o filtro e pode pular o login](#-204-nosql injection por operadores ($ne e afins) muda o filtro e pode pular o login)
- [225. gRPC-Web em protobuf binário ainda esconde IDORs — decodifique, edite o campo e reenvie](#-225-grpc-web em protobuf binário ainda esconde idors — decodifique, edite o campo e reenvie)
- [253. Em SQLi, teste também as chaves do formulário — a proteção às vezes cai só sobre os valores](#-253-em sqli, teste também as chaves do formulário — a proteção às vezes cai só sobre os valores)
- [259. Se /sitemap.xml respeita offset= e o conteúdo muda, o sitemap pode ser dinâmico — e um candidato a SQLi no parâmetro](#-259-se /sitemap.xml respeita offset= e o conteúdo muda, o sitemap pode ser dinâmico — e um candidato a sqli no parâmetro)
- [287. id=31338-1 devolvendo o mesmo item que id=31337 é oráculo de expressão SQL](#-287-id=31338-1 devolvendo o mesmo item que id=31337 é oráculo de expressão sql)
- [288. Jo\hn ok e Jo\\hn not found: oráculo de MySQL/MariaDB com query raw em vez de PDO](#-288-jo\hn ok e jo\\hn not found: oráculo de mysql/mariadb com query raw em vez de pdo)
- [289. !!0 em parâmetro numérico: oráculo de que o backend fala MySQL (e pode estar interpolando)](#-289-!!0 em parâmetro numérico: oráculo de que o backend fala mysql (e pode estar interpolando))

### Lógica de negócio, pagamentos e estados

- [203. Webhook de pagamento sem memória: a mesma notificação se reexecuta e uma assinatura fraca se forja](#-203-webhook de pagamento sem memória: a mesma notificação se reexecuta e uma assinatura fraca se forja)
- [205. A mesma injeção NoSQL que pula o segredo pode extraí-lo às cegas com $regex e forjar o HMAC](#-205-a mesma injeção nosql que pula o segredo pode extraí-lo às cegas com $regex e forjar o hmac)
- [206. Overflow (ou wrap) de inteiro infla saldo sem passar pelo preço unitário](#-206-overflow (ou wrap) de inteiro infla saldo sem passar pelo preço unitário)
- [281. Sem rate limit no e-mail de reset: evidência com poucos pedidos — o impacto é custo e abuso, não flood real](#-281-sem rate limit no e-mail de reset: evidência com poucos pedidos — o impacto é custo e abuso, não flood real)

### Sessão, OAuth e ATO

- [201. No Cognito, atributos que o próprio usuário pode reescrever viram ATO e escalada a admin](#-201-no cognito, atributos que o próprio usuário pode reescrever viram ato e escalada a admin)
- [207. A defesa de CSRF baseada só num cabeçalho pode ser contornada e fechar ATO](#-207-a defesa de csrf baseada só num cabeçalho pode ser contornada e fechar ato)
- [208. Um único request de mudança de estado sem proteção CSRF ainda basta para ATO — o caso Yahoo ilustra o clássico com impacto](#-208-um único request de mudança de estado sem proteção csrf ainda basta para ato — o caso yahoo ilustra o clássico com impacto)
- [209. Integração de terceiros (Featurebase e afins) pode virar um ATO que atravessa vários programas](#-209-integração de terceiros (featurebase e afins) pode virar um ato que atravessa vários programas)
- [210. Telefone desvinculado + troca de e-mail sem reautenticação entrega a conta](#-210-telefone desvinculado + troca de e-mail sem reautenticação entrega a conta)
- [211. O bypass de OTP no cadastro não é o mesmo bug do OTP no reset — teste o onboarding](#-211-o bypass de otp no cadastro não é o mesmo bug do otp no reset — teste o onboarding)
- [251. Não reporte o open redirect na hora: veja se o callback de um login de terceiros vaza o auth code](#-251-não reporte o open redirect na hora: veja se o callback de um login de terceiros vaza o auth code)
- [257. No reset de senha, tente fazer o aviso ir também para um e-mail seu — manipulação de parâmetro ou CRLF no campo](#-257-no reset de senha, tente fazer o aviso ir também para um e-mail seu — manipulação de parâmetro ou crlf no campo)
- [261. Cadeia session fixation + XSS sem autenticação: você planta um token e espera a vítima autenticar nele](#-261-cadeia session fixation + xss sem autenticação: você planta um token e espera a vítima autenticar nele)
- [271. Assinar o JWT não basta se o servidor ainda aceita alg=none](#-271-assinar o jwt não basta se o servidor ainda aceita alg=none)
- [280. Logout, reset de senha, novo login e ativação de 2FA deveriam quebrar ou regenerar sessão — teste os quatro](#-280-logout, reset de senha, novo login e ativação de 2fa deveriam quebrar ou regenerar sessão — teste os quatro)
- [283. CSRF: o POST com body que vira GET na query — e o override _method=POST](#-283-csrf: o post com body que vira get na query — e o override _method=post)

### XSS e cliente

- [212. Stored XSS no nome da loja que alimenta um alerta administrativo atinge um viewer privilegiado](#-212-stored xss no nome da loja que alimenta um alerta administrativo atinge um viewer privilegiado)
- [221. No checkout, a segunda linha do endereço é um sink clássico de XSS cego (etiqueta, ERP, transportadora)](#-221-no checkout, a segunda linha do endereço é um sink clássico de xss cego (etiqueta, erp, transportadora))
- [252. O nome do arquivo enviado também é sink de XSS — em sistemas Unix o filename pode carregar HTML](#-252-o nome do arquivo enviado também é sink de xss — em sistemas unix o filename pode carregar html)
- [255. phpinfo exposto entrega configuração e, encadeado a um XSS seu, pode servir de peça para ATO — relate os dois elos](#-255-phpinfo exposto entrega configuração e, encadeado a um xss seu, pode servir de peça para ato — relate os dois elos)
- [285. Inventário de terminadores de linha (%0A, %0D, NEL, LS, PS) para XSS e CRLF](#-285-inventário de terminadores de linha (%0a, %0d, nel, ls, ps) para xss e crlf)
- [286. Um '#' na query pode interromper a URL-encode e soltar markup no href](#-286-um '#' na query pode interromper a url-encode e soltar markup no href)
- [290. HTML avaliado fora do DOM (innerHTML ou .html()) ainda pode disparar XSS via img](#-290-html avaliado fora do dom (innerhtml ou .html()) ainda pode disparar xss via img)
- [291. Input hidden não é sink morto: o post afirma que XSS ainda pode disparar ali](#-291-input hidden não é sink morto: o post afirma que xss ainda pode disparar ali)
- [292. SVG ou Math como wrapper: teste o sanitizer do próprio app — não a WAF de borda como objetivo](#-292-svg ou math como wrapper: teste o sanitizer do próprio app — não a waf de borda como objetivo)
- [293. Feche as tags HTML já abertas antes de colocar o payload de XSS](#-293-feche as tags html já abertas antes de colocar o payload de xss)
- [294. Se o filtro apaga '<' e '>', teste também \u003c e \u003e](#-294-se o filtro apaga '<' e '>', teste também \u003c e \u003e)
- [295. Entidades HTML &apos; e &colon; quando o filtro do sink bloqueia aspas ou dois-pontos](#-295-entidades html &apos; e &colon; quando o filtro do sink bloqueia aspas ou dois-pontos)
- [296. Entidades numéricas no meio de javascript: (&#09;, &#10;, &#13; e faixas &#01;–&#32;)](#-296-entidades numéricas no meio de javascript: (&#09;, &#10;, &#13; e faixas &#01;–&#32;))

### SSRF e validação de impacto

- [262. PDF gerado com iframe é um canal de SSRF: o motor de renderização busca o src por você](#-262-pdf gerado com iframe é um canal de ssrf: o motor de renderização busca o src por você)
- [263. Inventário de aliases de localhost para SSRF: o validador bloqueia uma grafia e o cliente HTTP aceita outra](#-263-inventário de aliases de localhost para ssrf: o validador bloqueia uma grafia e o cliente http aceita outra)
- [269. Caractere como ğ: parsers que não o rendem viram '?' e cortam a whitelist de URL](#-269-caractere como ğ: parsers que não o rendem viram '?' e cortam a whitelist de url)
- [270. Hosts inalcançáveis no scan de subdomínio não se jogam fora: guardam hipótese de SSRF](#-270-hosts inalcançáveis no scan de subdomínio não se jogam fora: guardam hipótese de ssrf)
- [279. O Collaborator diz que houve lookup DNS: o lookup aconteceu — isso ainda não prova SSRF explorável](#-279-o collaborator diz que houve lookup dns: o lookup aconteceu — isso ainda não prova ssrf explorável)

### Uploads, cache, CORS e outros vetores

- [214. Depois do PUT pré-assinado, o CDN pode servir o objeto com GET público — o controle do S3 não é o da borda](#-214-depois do put pré-assinado, o cdn pode servir o objeto com get público — o controle do s3 não é o da borda)
- [248. Ao testar cache, use sempre um cache-buster — envenenar o objeto dos outros usuários não é PoC, é incidente](#-248-ao testar cache, use sempre um cache-buster — envenenar o objeto dos outros usuários não é poc, é incidente)

### Mobile e nuvem

- [202. Hijack de deeplink no Android intercepta o auth_code do OAuth e fecha um ATO](#-202-hijack de deeplink no android intercepta o auth_code do oauth e fecha um ato)
- [215. A mesma chave vazada assinar sessões em vários domínios Google/Firebase multiplica o blast radius](#-215-a mesma chave vazada assinar sessões em vários domínios google/firebase multiplica o blast radius)
- [226. Regras do Firebase/Firestore se testam direto na API — o app UI mente, o .read/:write não](#-226-regras do firebase/firestore se testam direto na api — o app ui mente, o .read/:write não)

### Evidência, relatório e triagem

- [228. Grave o vídeo do PoC antes de escrever o relatório — a reprodução acha o furo que o texto esconderia](#-228-grave o vídeo do poc antes de escrever o relatório — a reprodução acha o furo que o texto esconderia)
- [229. Duplicate não é o fim: reteste o PoC com calendário e pergunte o status do original](#-229-duplicate não é o fim: reteste o poc com calendário e pergunte o status do original)
- [230. Sua cadeia de ATO pode ser duplicated ao open redirect que outra pessoa reportou — documente o salto extra](#-230-sua cadeia de ato pode ser duplicated ao open redirect que outra pessoa reportou — documente o salto extra)
- [231. Três endpoints diferentes podem ser um único duplicate se a causa raiz for a mesma](#-231-três endpoints diferentes podem ser um único duplicate se a causa raiz for a mesma)
- [233. Muitos 'não é problema / fora de escopo / working as intended' são decisão do cliente, não falha do triager](#-233-muitos 'não é problema / fora de escopo / working as intended' são decisão do cliente, não falha do triager)
- [236. Relatórios gerados por IA que soam convincentes e não têm finding real sobrecarregam o programa — o caso cURL](#-236-relatórios gerados por ia que soam convincentes e não têm finding real sobrecarregam o programa — o caso curl)
- [237. Título que infla o impacto atrasa a triagem, corrói confiança e costuma reduzir o payout](#-237-título que infla o impacto atrasa a triagem, corrói confiança e costuma reduzir o payout)
- [238. Quando a triagem oferece edições no seu relatório, trate isso como loop de qualidade — não como ofensa](#-238-quando a triagem oferece edições no seu relatório, trate isso como loop de qualidade — não como ofensa)
- [239. Antes de mandar um relatório redigido por modelo, pergunte se ele passaria na triagem — o teste da HackerOne com credential stuffing](#-239-antes de mandar um relatório redigido por modelo, pergunte se ele passaria na triagem — o teste da hackerone com credential stuffing)
- [241. IA sem o contexto da aplicação fabrica falso positivo em massa — não copie isso para a fila de triagem](#-241-ia sem o contexto da aplicação fabrica falso positivo em massa — não copie isso para a fila de triagem)
- [242. Sem PoC, até uma classe CVE conhecida é tratada como falso positivo — o caso Janus no APK](#-242-sem poc, até uma classe cve conhecida é tratada como falso positivo — o caso janus no apk)
- [246. Se a plataforma pede avaliação da triagem, use o canal — é o feedback estruturado, não um desabafo no X](#-246-se a plataforma pede avaliação da triagem, use o canal — é o feedback estruturado, não um desabafo no x)
- [247. Severidade não é prioridade: comunique o fator de negócio que faz o time consertar agora](#-247-severidade não é prioridade: comunique o fator de negócio que faz o time consertar agora)
- [276. Duas respostas para um request: primeiro distinga pipelining de request smuggling](#-276-duas respostas para um request: primeiro distinga pipelining de request smuggling)
- [278. X-Frame-Options allow-from não é defesa no Chrome — não classifique o alerta como FP só por causa dele](#-278-x-frame-options allow-from não é defesa no chrome — não classifique o alerta como fp só por causa dele)

### Produtividade, automação segura e IA

- [267. Throttle na automação — e não dispare formulários de contato que uma pessoa lê do outro lado](#-267-throttle na automação — e não dispare formulários de contato que uma pessoa lê do outro lado)

---

## Programas, escopo e autorização

### 218. Apps pagos ou que exigem setup manual continuam pouco testados — vale o tempo de configuração

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** A fila de hunters se concentra no marketing site e no app gratuito com cadastro em um clique. Produtos que pedem cartão de teste, onboarding humano, VPN de parceiro ou uma licença que o programa fornece (ou reembolsa) têm histórico de review curto e features antigas. Não é um vetor: é uma decisão de onde gastar a semana. Distinto de 'leia o escopo' (007) porque aponta um viés concreto de cobertura — custo e atrito — e não um host fora da política.

**Quando se aplica.** O programa lista um produto pago, um 'enterprise self-hosted' ou um fluxo que pede ao time um convite. Confirme reembolso/licença de teste antes de gastar dinheiro seu.

**Como validar em alvo autorizado ou laboratório.** 1) Leia se o programa oferece sandbox, cupom ou reembolso. 2) Peça acesso pelos canais oficiais, sem social-engineer o suporte. 3) Monte o produto com o mínimo e mapeie o que o app gratuito não tem (billing interno, SSO obrigatório, papéis enterprise). 4) Priorize essas superfícies. 5) Não compre licença real de produção de um cliente terceiro para 'chegar mais perto'.

**Exemplo hipotético.** Hipótese: o wildcard inclui billing.alvo.com, mas o plano pago é o único que habilita SCIM. Você pede o plano de teste ao programa e testa o SCIM com usuários seus — superfície que a fila do app free nunca abriu.

**Evidência e critério de sucesso.** Aqui o 'sucesso' é metodológico: um mapa do produto pago e, se houver finding, a prova de que ele só existia naquele plano. Sem finding, a dica ainda vale como escolha de alvo, não como relatório.

**Armadilha e falso positivo.** Gastar dinheiro sem garantia de reembolso é risco seu, não do programa. Alguns produtos pagos estão fora de escopo justamente por isso — leia o texto.

**Fonte no X.** [@uraniumhacker — 19/04/2018 — post](https://x.com/uraniumhacker/status/987036977009541120)

*Resumo fiel do post:* @uraniumhacker recomenda testar aplicações da empresa que custam dinheiro ou exigem setup manual: a chance é que pouca gente ou ninguém as tenha testado, deixando-as vulneráveis.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 224. No HackerOne, o tope plano de 3 trial reports é compartilhado entre os programas em que você não tem signal — escolha o tiro

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** Trial reports existem para proteger programas de volume sem sinal. Com um teto único e baixo, cada envio sem reputação no programa consome um recurso global. A decisão metodológica vira: só envie o finding mais claro, com impacto e reprodução, ou trabalhe primeiro onde você já tem signal. Não é uma vulnerabilidade: é regra de plataforma que muda a economia do hunter. Distinto de 'não infle Critical' e de qualidade de relatório (095/097), porque o custo agora é a cota compartilhada, não só a reputação local.

**Quando se aplica.** Qualquer envio a um programa HackerOne em que a sua conta ainda está em trial / sem signal. Confira o texto vigente no próprio HackerOne: regras de plataforma mudam.

**Como validar em alvo autorizado ou laboratório.** 1) Antes de enviar, veja quantos trial reports você tem e se o programa exige signal. 2) Reserve os tiros para cadeias com evidência fechada (reprodução, impacto, escopo). 3) Evite o duplicate óbvio (223) e o 'info' que você já sabe que será Informative. 4) Se for triado ou resolvido, a cota pode resetar — use esse fato para não disparar três infos no mesmo dia. 5) Não abra contas alternativas para furar o teto: isso viola as regras da plataforma.

**Exemplo hipotético.** Hipótese: você tem três trial e dois findings — um IDOR bem fechado e um header informativo. Envia só o IDOR ao programa novo; o header espera ou vai a um programa em que você já tem signal.

**Evidência e critério de sucesso.** Não há PoC de bug aqui. O 'sucesso' é não queimar a cota e, se enviar, ter um relatório que a triagem consiga aceitar. Documente para você o saldo de trial (print da UI), porque o número muda.

**Armadilha e falso positivo.** Este post descreve uma migração de 2026; valide o número atual na sua conta. Não trate a regra como vulnerabilidade do HackerOne e não tente contorná-la.

**Fonte no X.** [@soyel_mago — 19/10/2026 — post](https://x.com/soyel_mago/status/2112227905719734619)

*Resumo fiel do post:* @soyel_mago explica que o HackerOne migrou as contas restantes para o tope plano de 3 trial reports: acabou o cap por tiers; são três tentativas compartilhadas entre todos os programas em que você não cumpre signal, com reset se algo for triado ou resolvido, ou após 90 dias em pausa.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 232. No fim do ano os programas atrasam resposta, payout e escopo novo — calibre a expectativa, não a pressa

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** Calendário corporativo (freeze, férias, orçamento) muda o SLA que você sente. Interpretar silêncio de dezembro como descaso leva a follow-ups agressivos e a trocar de alvo no pior momento. Distinto da 245 (plataforma pausa programa não responsivo): aqui o atraso é sazonal e esperado, não um defeito da fila.

**Quando se aplica.** Novembro–janeiro, ou qualquer janela em que o próprio programa avise freeze.

**Como validar em alvo autorizado ou laboratório.** 1) Leia avisos de holiday freeze na política. 2) Evite gastar trial reports em findings 'quase prontos' só para não perder o ano. 3) Use a janela para laboratório, disclosed e o mapa (234). 4) Follow-up no ritmo da 229, não diário.

**Exemplo hipotético.** Hipótese: você enviou em 15/12 e não teve triagem até 10/01. Em vez de abrir disputa no dia 20/12, você espera o retorno do calendário e pergunta uma vez em janeiro.

**Evidência e critério de sucesso.** Esta é dica de organização: o sucesso é não queimar relacionamento nem cota por ansiedade sazonal.

**Armadilha e falso positivo.** Freeze não autoriza você a pressionar o time por canais fora da plataforma.

**Fonte no X.** [@zseano — 17/11/2023 — post](https://x.com/zseano/status/1725503976160772532)

*Resumo fiel do post:* @zseano observa que, perto do fim do ano, programas de bug bounty começam a desacelerar: respostas atrasadas, payouts atrasados, pouco escopo novo. Pede paciência nos dois meses seguintes.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 240. Safe harbor de bug bounty não é o mesmo que um contrato de pentest — sobretudo se houver incident de dados

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** Safe harbor cobre pesquisa de boa-fé nos termos da política. Não é um guarda-chuva ilimitado para exfiltração, retenção de PII ou impacto que vire incidente. Um contrato de pentest define escopo, seguro e responsabilidades por escrito; o programa público define o que você pode tocar, não o que acontece se você levar os dados embora. A 007 já diz para não sair do escopo. Esta isola a diferença jurídica/prática entre VDP/BB e um SOW de pentest — decisão de quanto evidência mínima coletar.

**Quando se aplica.** Qualquer teste que aproxime dados reais de usuários, dumps ou conversões em massa.

**Como validar em alvo autorizado ou laboratório.** 1) Leia o safe harbor e as proibições de acesso a dados. 2) Fique no mínimo: um registro seu, um canário, um ID vizinho e pare. 3) Não copie bases 'para analisar depois'. 4) Se o finding exige mostrar PII, redija e descreva em vez de anexar.

**Exemplo hipotético.** Hipótese: um export CSV inclui a linha da conta B (sua) e, no preview, outras linhas. Você captura só o cabeçalho e a sua linha, reporta o excesso e não baixa o arquivo completo.

**Evidência e critério de sucesso.** O recorte mínimo e a citação da cláusula de dados da política.

**Armadilha e falso positivo.** Este post não é aconselhamento jurídico. Em dúvida, fique aquém — nunca além — do que a política autoriza.

**Fonte no X.** [@k8em0 — 31/10/2019 — post](https://x.com/k8em0/status/1189929642658082818)

*Resumo fiel do post:* @k8em0 pergunta se a cláusula de legal safe harbor num programa protege os pesquisadores da mesma forma que um contrato de pentest quando o alvo autoriza o teste. A resposta que o post antecipa: não, não se houver um data breach.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 243. Pouca gente reporta Android e iOS — o campo é mais difícil, e por isso ainda menos concorrido

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** A fila se concentra no web app gratuito (218 é o primo pago/web). Mobile exige toolchain, contas de store e paciência, o que afasta volume. A decisão é investir tempo de setup num asset que o programa já listou e quase ninguém toca. A 202 isolou deeplink Android; esta é a escolha de onde caçar, não o vetor.

**Quando se aplica.** O programa inclui APK/IPA ou um app na loja, e oferece contas de teste ou permite as suas.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o pacote no escopo. 2) Monte o laboratório (emulador/dispositivo seu, proxy com bypass de certificado só no seu aparelho). 3) Comece por superfícies que o web não tem (deeplink, backup, storage, certificate pinning malfeito). 4) Não publique o APK modificado.

**Exemplo hipotético.** Hipótese: o wildcard inclui o app de marca. Você gasta a semana no fluxo de deeplink e no armazenamento local da sua sessão, em vez de mais um IDOR no marketing site.

**Evidência e critério de sucesso.** O mapa mobile e, se houver finding, a prova de que ele vive no app. Sem finding, a escolha ainda é válida como método.

**Armadilha e falso positivo.** Reverse engineering agressivo pode ser OOS. Leia a política de engenharia reversa e de lojas.

**Fonte no X.** [@PedroKetzer — 06/02/2025 — post](https://x.com/PedroKetzer/status/1887566030123245945)

*Resumo fiel do post:* @PedroKetzer observa que dificilmente vê reportes relacionados a testes de Android ou iOS, que é um campo promissor, com vulnerabilidades igualmente interessantes; reconhece que não é estudo fácil, mas pode ser recompensador.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 244. Na HackerOne, reputação passa a ser creditada na triagem do finding válido — não só quando o bounty cai

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** O sinal público do hunter se move no momento em que o relatório é aceito como válido, não meses depois no wire. Isso muda o incentivo: um relatório limpo que a triagem consiga aceitar (097, 228, 237) rende reputação mesmo se o payout atrasar (232). Complementa 224 (trial cap): reputação e signal são moedas diferentes; entender quando cada uma se move evita ansiedade e relatórios prematuros.

**Quando se aplica.** Contas HackerOne, sobretudo no início, quando o signal destrava programas.

**Como validar em alvo autorizado ou laboratório.** 1) Confira a tabela vigente de reputação na ajuda da H1 — regras mudam. 2) Priorize relatórios que a triagem consiga validar depressa. 3) Não atrase o envio de um finding sólido só para 'esperar o bounty do anterior'.

**Exemplo hipotético.** Hipótese: seu IDOR é triado e você recebe a reputação de válido enquanto o programa ainda discute o valor. Isso já melhora o signal para o próximo convite.

**Evidência e critério de sucesso.** O evento de reputação no perfil após o triage, separado do evento de pagamento. Valide o número atual na sua conta: o anúncio é de 2018.

**Armadilha e falso positivo.** Não trate o anúncio histórico como a tabela de 2026 sem conferir. Nunca abra contas alternativas para farmar reputação.

**Fonte no X.** [@Hacker0x01 — 27/06/2018 — post](https://x.com/Hacker0x01/status/1012065032488665088)

*Resumo fiel do post:* @Hacker0x01 anunciou que, a partir daquela data (2018), a reputação seria concedida na triagem. Num reply no mesmo dia, esclareceu: 7 de reputação por bug válido na triagem, e a reputação de bounty quando o pagamento ocorre.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 245. Programa que não responde é pausado pela plataforma — você não precisa vigiar um poço sem balde

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** A responsabilidade de SLA não é só sua. Se o programa some, a plataforma tem (ou deveria ter) um mecanismo de pausa. Continuar enviando para um poço consome trial reports e energia. Distinto da paciência sazonal (232): aqui o silêncio é falha operacional, e a resposta institucional é pausar o programa.

**Quando se aplica.** Filas paradas muito além do SLA publicado, fora de holiday freeze.

**Como validar em alvo autorizado ou laboratório.** 1) Anote a data do envio e o SLA. 2) Um follow-up educado. 3) Se o programa for pausado, não force canais paralelos. 4) Leve o mapa para um alvo responsivo em vez de empilhar tickets no silêncio.

**Exemplo hipotético.** Hipótese: dois relatórios seus passaram de 90 dias sem triagem e a página do programa aparece como paused. Você interrompe novos envios para aquele ativo.

**Evidência e critério de sucesso.** O status do programa na plataforma e as datas. Não é finding — é decisão de portfólio.

**Armadilha e falso positivo.** Não acusar publicamente o time. Use os canais da plataforma.

**Fonte no X.** [@Hacker0x01 — 08/07/2018 — post](https://x.com/Hacker0x01/status/1015812659432902656)

*Resumo fiel do post:* @Hacker0x01 responde que é péssimo quando um programa fica sem resposta, e que por isso programas não responsivos serão pausados, para que o hunter não precise se preocupar se a triagem virá a tempo.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 299. Se o efeito chega ao domínio in-scope, reporte — mesmo quando a origem for out-of-scope

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** Escopo é sobre impacto no ativo que o programa se comprometeu a proteger, não só sobre o hostname em que o request nasce. Um callback, CDN, painel de parceiro ou DNS OOS que altera o comportamento do host in-scope é, no mínimo, informação que o time costuma querer. A 251 trata de não reportar open redirect cedo demais para encadear. Esta é a pergunta inversa de política: origem OOS + efeito in-scope ainda merece relatório, com expectativa honesta de bounty menor.

**Quando se aplica.** Quando a cadeia atravessa um terceiro, um bucket ou um subdomínio marcado as out of scope, mas o efeito visível (leitura, escrita, ATO, conteúdo) é no alvo listado.

**Como validar em alvo autorizado ou laboratório.** 1) Documente origem (OOS) e efeito (in-scope) com requests da sua conta. 2) Leia a política: alguns programas excluem explicitamente o terceiro. 3) No relatório, diga os dois lados e não inflacione a severidade para cobrir o 'talvez paguem menos'. 4) Não teste o ativo OOS além do necessário para mostrar o efeito no in-scope.

**Exemplo hipotético.** Hipótese: um painel de suporte marcado OOS permite alterar o e-mail da sua conta no app in-scope sem verificação. Você reporta a cadeia e alerta que a origem é OOS, como o post prevê.

**Evidência e critério de sucesso.** A prova do efeito no domínio in-scope e a transparência sobre a origem. Sem expandir o teste no terceiro fora do que a política cobre.

**Armadilha e falso positivo.** Alguns programas recusam qualquer coisa que toque OOS. 'O time gostaria de saber' não é garantia de pagamento — é critério de reportar com honestidade.

**Fonte no X.** [@zseano — 30/03/2020 — post](https://x.com/zseano/status/1244629056605347845)

*Resumo fiel do post:* @zseano responde: se você consegue afetar o domínio in-scope, reportaria; o programa pode recompensar menos porque o bug se origina num domínio OOS, mas o time provavelmente ainda quer saber.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Reconhecimento e superfície

### 216. A página 404 também pode vazar erro — não olhe só o 500

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Times instrumentam 500 com cuidado e esquecem o template de 404, o fallback de SPA e o proxy que, ao não achar o path, devolve stack trace, versão de runtime, host interno ou um dump do request. O hunter que só provoca exceções 'reais' perde esse sink. Recon de erro costuma ser 'mande input estranho e espere 500'. Esta ficha muda o gatilho: um path que não existe, um Accept estranho no 404, um host desconhecido no virtual host.

**Quando se aplica.** Qualquer alvo web autorizado, sobretudo com 404 customizado, CDNs e apps que misturam estático e dinâmico.

**Como validar em alvo autorizado ou laboratório.** 1) Peça um path inexistente (e variações: barra no fim, extensão .json, .php, cabeçalho Accept: application/json). 2) Compare o corpo do 404 com o 200 e com um 500 deliberadamente simples (um ID seu inválido). 3) Anote versões, traces, nomes de arquivo e hosts internos. 4) Não force 404 em massa a ponto de parecer scanner barulhento.

**Exemplo hipotético.** Hipótese: GET /this-path-does-not-exist.json devolve 404 com um stack Symfony e o caminho /var/www/alvo. O HTML de 404 para humanos é limpo; só o negociador JSON vaza.

**Evidência e critério de sucesso.** Request, status 404, o recorte do vazamento. Um 404 genérico sem dado interno não é finding.

**Armadilha e falso positivo.** Páginas 404 com o nome do path refletido podem ser XSS refletido — trate nesse caso como XSS (e contextualize), não como 'erro 404'. Também não reporte o simples '404 existe'.

**Fonte no X.** [@evaristegal0is — 16/12/2017 — post](https://x.com/evaristegal0is/status/942086222910025728)

*Resumo fiel do post:* @evaristegal0is resume em uma linha: a página de erro 404 pode ter erros.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 217. Não leia só o working tree: o log do Git guarda o que o commit atual já apagou

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Um .git exposto (115) ou um espelho público entrega mais do que o HEAD. git log -p, blobs órfãos e commits revertidos ainda carregam chaves, URLs internas e comentários 'temporary password'. O working tree limpo é uma fotografia; o histórico é o filme. A 115 pede para achar o diretório .git. Esta assume que você já tem um repo autorizado (espelho público, .git no escopo, ou o próprio código que o programa divulgou) e muda a pergunta: o que o histórico revela que o HEAD não revela?

**Quando se aplica.** Repositórios públicos da organização no escopo, .git já confirmado como acessível, ou monorepos que o programa apontou como alvo de review.

**Como validar em alvo autorizado ou laboratório.** 1) Clone só o que a política autoriza. 2) Percorra git log --all, git log -p em paths de config e git rev-list --objects para blobs grandes. 3) Procure padrões de segredo com ferramenta local, no clone, sem disparar o alvo. 4) Se achar uma credencial, relate o vazamento e não use a credencial contra o sistema — peça rotação. 5) Não force download de .git se o programa proíbe scanners pesados; um request ao /.git/HEAD já foi coberto na 115.

**Exemplo hipotético.** Hipótese: o HEAD do repo público não tem mais AWS keys, mas um commit de 2019 ainda as contém. Você reporta o hash e o recorte, sem usar a chave.

**Evidência e critério de sucesso.** Hash do commit, path, recorte redigido do segredo e a prova de que ele não está no HEAD (ou de que ainda está). Sem segredo ou dado interno, um log verboso não é bug.

**Armadilha e falso positivo.** Não faça checkout de binários enormes nem clone de todos os forks por padrão. Respeite repositórios claramente pessoais de funcionários se a política os excluir.

**Fonte no X.** [@EdOverflow — 19/04/2018 — post](https://x.com/EdOverflow/status/986991389178253318)

*Resumo fiel do post:* @EdOverflow recomenda não inspecionar só o código-fonte: verifique também os logs do Git, e aponta truques simples para incluir isso no fluxo de reconhecimento.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 220. S3 atrás de CDN: no HTTPS, se a resposta for a mesma, o nome do bucket costuma ser o próprio domínio

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** CloudFront e outros CDNs na frente de um website endpoint do S3 às vezes revelam, no HTTPS direto ao origin ou num erro de certificado/host, que o bucket foi criado com o mesmo nome do domínio público (exemplo.com como bucket). HTTP e HTTPS podem discordar (um cai no CDN, o outro no endpoint S3). A 173 fala do que fazer com uma pré-assinatura; takeovers de bucket dangling já apareceram. Esta é uma heurística de nomeação: descobrir o identificador do bucket para depois checar política, listing e takeover com teses já isoladas — sem repetir essas teses aqui.

**Quando se aplica.** Sites estáticos, assets e documentação servidos por CDN na frente de S3, no wildcard autorizado.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique um host que cheire a S3 (headers, erros x-amz, enumeração passiva). 2) Compare HTTP vs HTTPS e Host direto vs via CDN. 3) Se o HTTPS devolver uma resposta 'nativa' S3 e o nome bater com o domínio, registre o candidato a bucket. 4) A partir daí, use só checagens autorizadas e não destrutivas (existência, listing se público, política visível). 5) Não tente criar o bucket de um domínio que você não controla.

**Exemplo hipotético.** Hipótese: static.alvo.com via HTTP é o CDN; via HTTPS, sem o Host do CDN, o origin responde como o website endpoint do bucket static.alvo.com. Você anota o nome e verifica se o listing público está aberto — se estiver, reporta o listing (108), não esta heurística sozinha.

**Evidência e critério de sucesso.** As duas respostas (HTTP/HTTPS ou CDN/origin), o nome inferido e o próximo teste autorizado. A heurística isolada, sem um controle de acesso falho, é recon, não relatório.

**Armadilha e falso positivo.** Buckets nem sempre repetem o domínio; a dica do autor é uma heurística de 2018, ainda útil mas não universal. Erros de certificado não autorizam você a ignorar o hostname.

**Fonte no X.** [@_ayoubfathi_ — 16/02/2018 — post](https://x.com/_ayoubfathi_/status/964444632556953601)

*Resumo fiel do post:* @_ayoubfathi_ recomenda: achou um S3 atrás de um CDN e não consegue o nome do bucket? Mude para HTTPS e, se a resposta for a mesma, o nome do bucket deve ser o próprio nome de domínio.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 222. Ativos de hackathon (APIs temporárias, credenciais de evento, repos de workshop) ficam para trás

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Hackathons, campuses e workshops criam API keys com prazo, subdomínios event-2024, Firebase de demo e repos org/hackathon-starter. O evento acaba; o ativo não. É recon de ciclo de vida, vizinha da 144 (vagas) e distinta dela: a origem é um evento pontual, não um anúncio de emprego. A 144 usa vagas e descrições de emprego como OSINT; esta procura o rastro de um evento (repos de workshop, chaves temporárias, hosts event-YYYY) que ninguém desligou depois do encerramento.

**Quando se aplica.** Empresas que patrocinam ou organizam hackathons visíveis (devpost, páginas /hackathon, posts antigos), com o ativo ainda no wildcard ou claramente da organização e no escopo.

**Como validar em alvo autorizado ou laboratório.** 1) Busque o nome da empresa + hackathon, campus, 'workshop API key', repos com esse tema. 2) Verifique se o host ou o repo ainda responde e se está no escopo atual. 3) Se achar credencial de evento, reporte o vazamento e não use a credencial além de um ping inofensivo que prove validade (por exemplo, uma chamada /me na sandbox do evento), se a política permitir. 4) Não se inscreva em evento passado se passando por participante para obter chave nova.

**Exemplo hipotético.** Hipótese: github.com/alvo/hackathon-2023 ainda tem um .env de workshop com a URL api-hackathon.alvo.com e um token. O host está no wildcard e o token ainda autentica um /me de laboratório.

**Evidência e critério de sucesso.** O artefato público, a data do evento, o host/credencial ainda vivos e o recorte redigido. Um repo de workshop sem segredo é só contexto.

**Armadilha e falso positivo.** Credenciais de participantes pessoas físicas podem ser dados pessoais — redija. Não ataque um Firebase de um time terceiro que só usou a marca da empresa.

**Fonte no X.** [@EdOverflow — 17/04/2018 — post](https://x.com/EdOverflow/status/986316960303591424)

*Resumo fiel do post:* @EdOverflow recomenda procurar ativos relacionados a hackathons: empresas às vezes dão aos participantes acesso especial a endpoints de API ou credenciais temporárias; ele já encontrou repositórios Git montados para hackathons cheios de informação sensível.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 227. Assine o newsletter do alvo: feature nova no e-mail é escopo fresco que a fila ainda não mapeou

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Recon não é só DNS. O marketing oficial anuncia o que o time acabou de ligar — e o que ainda não passou por dezenas de hunters. A decisão é tratar o newsletter, o changelog e o 'what's new' como inventário autorizado, não como ruído. Distinto de vagas (144) e de slides (148): a fonte é comunicação da própria empresa com clientes, temporalmente alinhada a um deploy.

**Quando se aplica.** Programas cujo produto tem newsletter pública, blog de release ou e-mail de 'new in'. Não crie contas falsas só para receber marketing se a política desaprovar.

**Como validar em alvo autorizado ou laboratório.** 1) Assine com um e-mail seu de laboratório. 2) Quando chegar um anúncio de feature, anote URL, papéis e o que mudou. 3) Confirme que o host está no wildcard atual. 4) Teste essa superfície antes de voltar ao mapa genérico.

**Exemplo hipotético.** Hipótese: o e-mail 'apresentamos Comentários v2' cita comments.alvo.com/beta. Você verifica o escopo e testa o novo campo de comentário com um canário XSS na sua conta.

**Evidência e critério de sucesso.** O recorte do e-mail/changelog, a URL no escopo e o teste na feature nova. O boletim sozinho não é bug.

**Armadilha e falso positivo.** Landing pages de campanha podem estar fora do wildcard. Não reportar 'recebi um e-mail de marketing'.

**Fonte no X.** [@evanconnelly — 11/08/2023 — post](https://x.com/evanconnelly/status/1690046835220434945)

*Resumo fiel do post:* @evanconnelly conta que uma dica ouvida no ctbbpodcast foi assinar newsletters da empresa para saber de features e de escopo novos; um e-mail sobre uma funcionalidade recente o levou a testá-la e encontrar um XSS.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 249. Sites de Relação com Investidores às vezes publicam PDFs 'Internal Use' e 'Confidential' que não deveriam estar lá

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** IR, 'investors', 'sec filings' e salas de imprensa são públicos por design, mas o CMS às vezes recebe o PDF interno errado (planilha de acessos, contrato, lista de funcionários). É recon de documento, não de subdomínio. Distinto de slides (148) e de vagas (144): o corpus é o pacote de RI, e o sinal é o próprio carimbo de classificação.

**Quando se aplica.** Empresas de capital aberto ou grupos com página /ri, /investors, /shareholders no wildcard ou claramente da organização e no escopo de divulgação.

**Como validar em alvo autorizado ou laboratório.** 1) Liste as URLs de RI no escopo (ou use-as só como leitura pública se a política permitir OSINT). 2) Baixe o que já é público e busque Internal Use, Confidential, 'do not distribute', senhas, inventários. 3) Relate o documento e a URL, sem republicar PII. 4) Não force listagens autenticadas do CMS de RI se estiverem OOS.

**Exemplo hipotético.** Hipótese: /ri/arquivos/ata-2024.pdf está público e a primeira página diz 'Internal Use Only' com uma tabela de acessos VPN. Você reporta a URL e um recorte redigido.

**Evidência e critério de sucesso.** URL, carimbo de classificação e o tipo de dado que não deveria ser público. Um PDF financeiro oficial (formulário conhecido) não é finding.

**Armadilha e falso positivo.** Balanços oficiais são públicos por obrigação. O finding é o documento classificado no lugar errado, não o 20-F.

**Fonte no X.** [@BolhaSec — 25/06/2023 — post](https://x.com/BolhaSec/status/1673069480140734470)

*Resumo fiel do post:* @BolhaSec recomenda procurar, em grandes companhias, os sites de Relação com o Investidor: documentações financeiras e afins; muitas vezes escapam documentos que não deveriam estar expostos. Buscar trechos como Internal Use e Confidential nesses PDFs.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 250. Se o programa lista o repositório GitHub e os contratos on-chain, verifique se os dois são o mesmo código

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Bounties web3 pagam sobre o que está implantado, não sobre o que está no README. Um repo 'atualizado' que não corresponde ao bytecode em produção esconde diffs (pausas de admin, fees, callbacks) onde mora o bug — ou faz você gastar dias num código que não está no escopo real. A 217 lê o git log. Esta confronta duas superfícies que o próprio programa declarou: fonte vs. chain.

**Quando se aplica.** Programas que incluem contratos e um repo (Immunefi e similares), com verificação de bytecode possível via exploradores públicos.

**Como validar em alvo autorizado ou laboratório.** 1) Anote addresses e o commit que o programa aponta. 2) Compare bytecode verificado (ou o match do explorador) com o build do commit. 3) Se divergir, teste o que está na chain — e relate a divergência como dado de inventário se ela mesma for um risco (proxy não verificado, implementação diferente). 4) Não interaja com fundos de terceiros.

**Exemplo hipotético.** Hipótese: o README aponta o commit abc123, mas o proxy em produção aponta para uma implementação com uma função harvest extra. Você prioriza essa função no código verificado da chain.

**Evidência e critério de sucesso.** Address, commit, e o diff (ou o mismatch do explorador). Sem mismatch, a checagem ainda vale como higiene e não é relatório.

**Armadilha e falso positivo.** Compiladores diferentes produzem bytecode diferente sem haver troca de lógica. Use o match do explorador antes de acusar.

**Fonte no X.** [@MartinMarchev — 04/01/2024 — post](https://x.com/MartinMarchev/status/1742822412104741047)

*Resumo fiel do post:* @MartinMarchev recomenda: se o projeto listou tanto o repositório GitHub quanto os contratos on-chain no programa, sempre verifique se os dois coincidem.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 254. Directory listing em servidor PHP: os paths clássicos de sessão são o próximo passo do mapa — não um prêmio extra automático

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Listing (108) mostra o que o alias permite ler. Em PHP, sessões em arquivo têm nomes previsíveis (sess_*) e às vezes caem num alias mal configurado. O salto é de 'lista de diretório' para 'leitura de identificador de sessão' — ainda no mesmo servidor autorizado, com evidência mínima. A 108 para no listing. Esta dá o inventário específico a perseguir quando o listing é PHP.

**Quando se aplica.** Listing confirmado em host PHP no escopo, sem varrer a rede interna além desses paths conhecidos de sessão.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o listing no alias que você já tem autorização para ver. 2) Tente apenas os paths de sessão listados, em requests pontuais. 3) Se um listing de sessões abrir, NÃO baixe os arquivos de terceiros: reporte o listing e um nome de arquivo redigido. 4) Se achar a sua própria sessão, use-a só para provar o impacto sobre você.

**Exemplo hipotético.** Hipótese: /var/lib/php/sessions/ está listável. Você vê um sess_* seu (gerado nesta sessão de teste) e reporta o alias, sem coletar os demais.

**Evidência e critério de sucesso.** O listing pontual e o recorte redigido. Dump de sessões alheias viola a 240.

**Armadilha e falso positivo.** Muitos desses paths não estão expostos via HTTP mesmo com listing em outro alias. 404 não é finding. Não use a sessão de outra pessoa.

**Fonte no X.** [@therceman — 27/06/2025 — post](https://x.com/therceman/status/1938678338408825082)

*Resumo fiel do post:* @therceman recomenda: se encontrar directory listing num servidor PHP, verifique paths comuns de arquivos de sessão (/var/lib/php5/, /var/lib/php/session/, /sessions/, paths de Plesk, /tmp/, /var/tmp/, /dev/shm/).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 258. Em WordPress atrás de WP Engine, /_wpeprivate/config.json é um endpoint clássico de information disclosure

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Plataformas de hosting deixam rotas internas de configuração com nomes previsíveis. WP Engine usou _wpeprivate para metadados que não deveriam ser públicos. É inventário de path de provedor, não de plugin genérico (já coberto noutro volume). Complementa listings e phpinfo (255) com um path específico de um host comum em alvos corporativos.

**Quando se aplica.** Hosts WordPress no wildcard, um request pontual, sem fuzz de todo o prefixo _wpe.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique sinais de WP Engine (headers, DNS, página de erro). 2) Peça GET /_wpeprivate/config.json uma vez. 3) Se vier JSON com segredos ou topologia, recorte e relate. 4) Não persiga outros paths internos do provedor fora do que a política autoriza.

**Exemplo hipotético.** Hipótese: o JSON público lista um bucket, um hostname interno ou credenciais de ambiente. Você reporta a URL e um recorte redigido.

**Evidência e critério de sucesso.** O status, o recorte e a prova de que não exige autenticação. 404 é o esperado e não é finding.

**Armadilha e falso positivo.** Alguns alvos já bloqueiam o path. Não tente evasão. Não publique o JSON completo se contiver segredos.

**Fonte no X.** [@therceman — 10/07/2025 — post](https://x.com/therceman/status/1943378315554799979)

*Resumo fiel do post:* @therceman lembra de verificar o endpoint /_wpeprivate/config.json em sites (geralmente WordPress) por information disclosure.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 260. Apache Pulsar Manager no mapa: credenciais default conhecidas e o PostgreSQL vizinho na mesma senha

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Software de streaming chega ao wildcard via lift-and-shift e fica com a senha de tutorial. O inventário é o serviço + a credencial default + o banco ao lado — três checagens pontuais, não um scan de internet. Distinto de listing (108) e de phpinfo (255): aqui o objeto é um painel de mensageria com senha de documentação.

**Quando se aplica.** Portas ou hosts no wildcard que cheirem a Pulsar (banner, path, docs do próprio alvo), e a política permite login com default creds em painéis expostos.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme que o host/porta está no escopo. 2) Tente só os pares citados, uma vez cada, no painel. 3) Se entrar, pare: capture um print do seu usuário default e saia. 4) Só então, se a 5432 do mesmo host estiver no escopo, tente o mesmo par uma vez — sem dump. 5) Relate exposição de painel com credencial default.

**Exemplo hipotético.** Hipótese: manager.alvo.com:9527 aceita admin/apachepulsar e mostra o cluster vazio de laboratório. Você reporta o acesso default e não publica tópicos alheios.

**Evidência e critério de sucesso.** O host, a porta, o par que funcionou (é público na documentação) e um print da sessão recém-aberta. Sem credencial válida, não é finding.

**Armadilha e falso positivo.** Não tente essas senhas em massa na internet. Não altere tópicos nem drope o banco. Se a política proibir default-cred testing, siga a política.

**Fonte no X.** [@therceman — 21/10/2023 — post](https://x.com/therceman/status/1715843182108303593)

*Resumo fiel do post:* @therceman recomenda testar o alvo por Apache Pulsar Manager com os pares pulsar/pulsar e admin/apachepulsar, portas default 8080, 9527 e 7750; se a interface aparecer, tentar PostgreSQL na 5432 com as mesmas credenciais.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 265. Inclua /config.env.js (e similares) na lista de paths: o frontend às vezes publica o env inteiro

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Builds front (Vue, Nuxt, Angular, apps internas) despejam variáveis de ambiente num JS estático para configurar a API. O arquivo não é .env no sentido de servidor, mas frequentemente carrega chaves de terceiros, feature flags e hosts internos que o mapa de JS 'oficial' não lista. Distinto de 'leaked keys no JS' genérico: é um path previsível de inventário, como o _wpeprivate (258).

**Quando se aplica.** SPAs no wildcard. Um request pontual por host, sem fuzz barulhento.

**Como validar em alvo autorizado ou laboratório.** 1) Peça /config.env.js, /env.js, /config.js e o equivalente que o próprio index.html referenciar. 2) Se vierem chaves ou hosts internos, recorte e relate. 3) Confirme se a chave é secreta de verdade (muitas apiKey de Firebase são públicas por design — 226) antes de chamar de Critical.

**Exemplo hipotético.** Hipótese: /config.env.js lista um MAPS_SECRET, um endpoint interno e um feature flag de admin. Você reporta o arquivo e distingue o que é segredo do que é config pública.

**Evidência e critério de sucesso.** A URL, o recorte redigido e a classificação honesta de cada chave. 404 não é finding.

**Armadilha e falso positivo.** Não reportar apiKey pública de SDK como vazamento (226). Não publicar o arquivo completo.

**Fonte no X.** [@0x2458 — 09/01/2024 — post](https://x.com/0x2458/status/1744666573707817319)

*Resumo fiel do post:* @0x2458 recomenda adicionar o endpoint /config.env.js à lista; afirma que há informação bem sensível ali.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 266. Permutações de subdomínio (e ferramentas que as geram) expandem o mapa além do que o certificado listou

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Depois de achar api, dev e staging, as permutações (api-dev, dev-api, api.staging) geram candidatos que nem o CT nem o DNS passivo entregaram. É inventário derivado, não um scan aleatório de wordlist gigante. Distinto da enumeração passiva genérica: o insumo são os nomes já confirmados do próprio alvo, recombinados.

**Quando se aplica.** Wildcards com alguns subdomínios já válidos, e política que permite resolução DNS e probes leves.

**Como validar em alvo autorizado ou laboratório.** 1) Junte os subdomínios já confirmados. 2) Gere permutações com ferramenta ou lista curta (dev, staging, admin, api, -old). 3) Resolva e faça probe leve com teto baixo (155). 4) Cruze o que responder com o escopo atual antes de testar.

**Exemplo hipotético.** Hipótese: você tem shop e api. A permutação api-shop.alvo.com resolve e está no wildcard; você inclui no mapa do dia.

**Evidência e critério de sucesso.** A semente, a permutação e o host vivo no escopo. Um NXDOMAIN não é finding.

**Armadilha e falso positivo.** Permutar sem teto vira ruído e pode parecer scanner. Não teste o que a permutação inventou fora do wildcard.

**Fonte no X.** [@intigriti — 17/09/2022 — post](https://x.com/intigriti/status/1571101909414551559)

*Resumo fiel do post:* @intigriti traz uma dica de recon de @Six2dez1 sobre permutações de subdomínio, mencionando que se pode usar Amass ou Gotator para fazê-lo automaticamente.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 272. No GitHub, is:issue label:Vulnerable e label:Edge case são mapa de hipóteses — não exploit pronto

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Issues públicas de projetos que o alvo usa (ou que o próprio alvo publica) já nomeiam classes, versões e bordas. Buscar por essas labels reduz invenção: você parte de um relato que alguém documentou, depois verifica se o componente e a versão do alvo autorizado coincidem. Distinto de RTFM (181/143) e de 'leia o trabalho de outros hunters no mesmo programa' (223): aqui o corpus é o tracker de issues do software, com labels específicas.

**Quando se aplica.** Quando o stack do alvo inclui software open-source com repositório público, ou o próprio alvo mantém repos visíveis.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique componentes e versões in-scope (headers, JS, changelog, jobs). 2) No tracker ligado no post, busque as labels Vulnerable e Edge case nesses projetos. 3) Anote a hipótese e a versão afetada. 4) Só reproduza no alvo autorizado ou em laboratório da mesma versão — o issue não é PoC contra o programa.

**Exemplo hipotético.** Hipótese: o alvo serve um painel cuja versão aparece no footer. Uma issue label:Vulnerable descreve um IDOR numa rota /api/export. Você testa a rota no seu tenant, com os seus dados, e confirma ou descarta.

**Evidência e critério de sucesso.** O link da issue, a versão observada no alvo e o resultado do teste autorizado. Sem copiar exploit de issue como se fosse o seu achado.

**Armadilha e falso positivo.** Issue antiga em versão que o alvo já atualizou é falso positivo. Label Vulnerable em projeto alheio não autoriza testar instâncias de terceiros fora do programa.

**Fonte no X.** [@EdOverflow — 07/02/2021 — post](https://x.com/EdOverflow/status/1358441647059664898)

*Resumo fiel do post:* @EdOverflow: is:issue label:Vulnerable e is:issue label:"Edge case" são seus amigos no site ligado no post.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 273. Wordlist imediata: clone o repositório open-source do alvo e use os caminhos do find

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Os paths reais do código (rotas, templates, scripts, pastas de admin) são melhores candidatos do que uma wordlist genérica. O find no working tree lista o que o projeto de fato contém, inclusive o que a UI não linka. A 141 pede para procurar nomes que já vazararam antes de inventar wordlist. A 266 permuta subdomínios já conhecidos. Esta gera vocabulário de arquivos e rotas a partir do próprio tree do software que o alvo corre.

**Quando se aplica.** Quando o alvo usa um CMS, painel, SDK ou produto com código público, ou publica parte do monorepo.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme que o repositório é público e relevante para o alvo autorizado. 2) Clone em laboratório (não no servidor do programa). 3) Rode o find descrito no post e derive uma lista de paths. 4) Teste só paths plausíveis no alvo, com intensidade baixa, respeitando robots/política. 5) Não baixe o .git interno de um host in-scope como se fosse este passo (isso é 115/217).

**Exemplo hipotético.** Hipótese: o alvo corre um fork visível de um painel. O find lista admin/export.csv e internal/debug. Você pede GET nesses paths no seu tenant e documenta o que existir.

**Evidência e critério de sucesso.** O comando, um recorte da lista e os requests autorizados que confirmaram um path não linkado. Sem varrer a internet com essa wordlist.

**Armadilha e falso positivo.** find * -follow pode seguir symlinks longos; rode localmente. Código público não autoriza atacar todas as instâncias do software.

**Fonte no X.** [@EdOverflow — 31/10/2019 — post](https://x.com/EdOverflow/status/1189908868282929154)

*Resumo fiel do post:* @EdOverflow mostra como gerar wordlists na hora a partir de repositórios Git de projetos open-source: git clone do repo, entrar no diretório e find * -follow.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 274. Endpoints arquivados que ainda respondem: inventário vivo, não só o JavaScript antigo

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** O arquivo histórico (Wayback e similares) guarda URLs que a UI atual escondeu. O passo que falta é perguntar quais dessas URLs ainda respondem hoje no host in-scope — não apenas ler o conteúdo antigo de um JS (014, 178). A 014 revisa JavaScript histórico em busca de segredos. A 178 trata de snapshot antigo como vazamento distinto do arquivo atual. Esta é inventário de endpoints ainda vivos a partir do arquivo, via as ferramentas citadas (os nomes exatos estão nos t.co; não os inventamos).

**Quando se aplica.** Na fase de mapa, depois de ter os hosts in-scope e antes de concluir que 'só existem as rotas da SPA atual'.

**Como validar em alvo autorizado ou laboratório.** 1) A partir dos hosts autorizados, colete URLs arquivadas com as ferramentas apontadas no post. 2) Verifique quais ainda respondem (status, corpo, autenticação). 3) Priorize rotas que mudam com sessão da sua conta ou que devolvem dado. 4) Intensidade baixa; sem varrer o arquivo da internet inteira.

**Exemplo hipotético.** Hipótese: /legacy/export.json aparece no arquivo de 2019 e hoje, autenticado na sua conta, ainda devolve um JSON. Isso entra no mapa mesmo a UI não tendo mais o botão.

**Evidência e critério de sucesso.** A URL arquivada, o request atual e a prova de que o endpoint vive. Sem tratar 404 em massa como achado.

**Armadilha e falso positivo.** URL arquivada de outro host ou de um programa diferente não autoriza o teste. Ferramenta que 'ainda está viva' não significa vulnerabilidade por si.

**Fonte no X.** [@EdOverflow — 09/04/2019 — post](https://x.com/EdOverflow/status/1115629700230057984)

*Resumo fiel do post:* @EdOverflow: as duas ferramentas do @TomNomNom ligadas no post são um bom jeito de buscar endpoints arquivados que ainda estão vivos.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 275. GitLab do alvo: depois de /users/sign_in, abra /explore — a busca pode listar projetos sem você estar 'dentro'

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** O login panel não é o fim do mapa. Em GitLab, /explore e a busca global às vezes listam projetos públicos, snippets ou wikis que o time acreditava internos — inclusive com segredos commitados. A 115 é exposição de .git. A 217 pede git log além do HEAD. A 222 cobre leftovers de hackathon. Esta é a superfície específica do GitLab web: explore + search após achar o /users/sign_in.

**Quando se aplica.** Quando o recon (certificados, títulos, paths) aponta um GitLab in-scope ou claramente da organização do programa.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme que a instância está no escopo (ou peça esclarecimento se for cinza). 2) Abra /users/sign_in e, sem forçar credencial, tente /explore e a busca. 3) Se projetos aparecerem sem login, registre a listagem. 4) Evidência mínima: um achado redigido (path de arquivo ou snippet com segredo mascarado). Não extraia coleções de chaves nem as reuse.

**Exemplo hipotético.** Hipótese: gitlab.alvo.example/explore lista um projeto 'onboarding' público com um .env de staging. Você reporta a URL do arquivo e um valor mascarado, e não usa a credencial.

**Evidência e critério de sucesso.** A URL de /explore, a busca, o projeto visível e o segredo mascarado. Sem clonar em massa nem autenticar com credencial alheia.

**Armadilha e falso positivo.** GitLab.com público de um projeto open-source não é, por si, vazamento do programa. Instância fora de escopo fica no relatório só se a política aceitar e o efeito for no ativo in-scope (veja 299).

**Fonte no X.** [@EdOverflow — 17/04/2018 — post](https://x.com/EdOverflow/status/986214497965740032)

*Resumo fiel do post:* @EdOverflow: procure instâncias GitLab nos alvos ou pertencentes ao alvo. No painel de login (/users/sign_in), navegue até /explore. Se entrar, use a busca para achar senhas, chaves etc.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 282. Links de rede social quebrados: handle abandonado vira phishing e risco de reputação

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** O rodapé que aponta para @empresa antiga é um ativo de confiança: o visitante acredita que o perfil é oficial. Se o handle expirou ou foi registrado por outra pessoa, a marca passou a endossar um perfil que não controla. Distinto de dangling DNS/NS (v2) e de takeover de subdomain: o recurso é o identificador na rede social, encontrado pelos links do próprio site in-scope.

**Quando se aplica.** Na revisão de rodapé, página de imprensa, app mobile e campanhas antigas que ainda linkam perfis.

**Como validar em alvo autorizado ou laboratório.** 1) Extraia os links oficiais de X, Instagram, Facebook, LinkedIn, YouTube, TikTok etc. 2) Abra cada um e anote: ativo e da marca, 404, ou ativo de outra pessoa. 3) Se estiver livre ou em mãos de terceiros, registre o URL do site que ainda aponta para ele e o estado do perfil — sem tentar tomar o handle. 4) Impacto: phishing e reputação; não invente prejuízo financeiro sem evidência.

**Exemplo hipotético.** Hipótese: alvo.example/contato aponta para um perfil cujo handle a marca abandonou e que hoje exibe conteúdo de um desconhecido. Você reporta as duas URLs e prints, sem se passar pela marca.

**Evidência e critério de sucesso.** O link no ativo in-scope e o estado atual do perfil. Sem engenharia social contra clientes.

**Armadilha e falso positivo.** Perfil só com 'página não encontrada' pode ser recadastrável; isso não autoriza você a registrá-lo. Confirme a política para broken link / social takeover.

**Fonte no X.** [@therceman — 09/10/2023 — post](https://x.com/therceman/status/1711440292736319558)

*Resumo fiel do post:* @therceman: teste o alvo por links de rede social quebrados. Empresas mudam de handle e esquecem de atualizar o site. Handles sequestrados servem para phishing e podem gerar perda de reputação e até financeira.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 297. Nos domínios do programa, abra groups.google.com/a/DOMINIO/forum — Groups às vezes expõe lista interna

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Google Groups for Business no path /a/<domínio>/forum é um ativo esquecido: fóruns internos indexáveis, threads com hostnames, anexos ou e-mails de funcionários. O mapa começa pelos domínios que você já tem autorização para investigar. Não é OSINT genérico nem permutação de subdomínio (266): é um path fixo, confirmado pela URL expandida do post, aplicado à lista de domínios do programa.

**Quando se aplica.** Depois de montar o inventário de roots e subdomínios in-scope (incluindo marcas adquiridas).

**Como validar em alvo autorizado ou laboratório.** 1) Para cada domínio autorizado, abra https://groups.google.com/a/<domínio>/forum. 2) Anote se a lista é pública, pede login ou 404. 3) Se threads internas forem visíveis sem conta da organização, registre um exemplo redigido (título, não PII de terceiros). 4) Não entre com credencial alheia nem scrape em massa.

**Exemplo hipotético.** Hipótese: groups.google.com/a/alvo.example/forum lista um grupo 'eng-releases' público com um hostname de staging. Você reporta a URL do grupo e o recorte, sem baixar a lista inteira de membros.

**Evidência e critério de sucesso.** A URL do Groups, o que é visível sem autenticação indevida, e o dado interno mascarado se houver PII.

**Armadilha e falso positivo.** Grupo inexistente (404) não é achado. Informação já pública de suporte não é 'interno'. Confirme o escopo de third-party/Google.

**Fonte no X.** [@intigriti — 30/03/2020 — post](https://x.com/intigriti/status/1244622523297390592)

*Resumo fiel do post:* @intigriti republica @vulnh0lic: faça uma lista dos seus (private) bug bounty domains; para cada domínio, vá ao destino do t.co (a API de entidades expande para https://groups.google.com/a/DOMAIN/forum); procure domínios que exponham informação interna.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Metodologia manual

### 219. Leia o corpo do 301/302, sobretudo quando a redireção pede autenticação — e teste CRLF e open redirect ali

**Categoria:** Metodologia manual

**Princípio e por que importa.** Proxies e clientes seguem o Location e descartam o body. Backends antigos ainda escrevem HTML, tokens ou o recurso inteiro no corpo do 302. Se o 302 é autenticado, esse corpo pode ser a página que o usuário 'já não vê'. O mesmo response é um sink clássico de CRLF (injeção de cabeçalho no Location) e de open redirect. Open redirect genérico já apareceu; esta ficha muda o hábito de inspeção (olhar o body, não só o Location) e o contexto (resposta autenticada).

**Quando se aplica.** Logins, logout, troca de tenant, 'continue=' e qualquer 30x depois de um cookie de sessão, no seu proxy.

**Como validar em alvo autorizado ou laboratório.** 1) No proxy, desligue o follow-redirect para esses requests. 2) Compare Location e body: há HTML, JWT, PII da sua conta, um formulário? 3) Se houver dado da sua sessão no body de um 302 que um intermediário cacheia, avalie vazamento. 4) No parâmetro que alimenta o Location, teste open redirect para o seu canário e, em laboratório, um CRLF simples (%0d%0a) para ver se sai um cabeçalho extra — sem tentar smuggling agressivo nem cache poisoning fora do que a 088 já cobre. 5) Só o seu canário como destino.

**Exemplo hipotético.** Hipótese: GET /settings (logado) devolve 302 para /login?next= com o HTML completo das settings no body, incluindo o e-mail da sua conta. Ou next=%0d%0aX-Test:%20ok adiciona um cabeçalho no response do seu laboratório.

**Evidência e critério de sucesso.** Status 30x, Location, recorte do body e, se for o caso, o cabeçalho extra ou o redirect para o seu canário.

**Armadilha e falso positivo.** Um 302 com body vazio é normal. CRLF que não se reflete não é finding. Não use a injeção de cabeçalho para plantar cookies em terceiros.

**Fonte no X.** [@sandh0t — 18/06/2018 — post](https://x.com/sandh0t/status/1008636721163067393)

*Resumo fiel do post:* @sandh0t recomenda sempre verificar o conteúdo de uma página de redireção (302/301), especialmente se exigir autenticação, e lembra que esses responses são um bom lugar para testar CRLF injection e open redirect.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 223. Antes de gastar o dia no alvo, leia o trabalho que outros hunters já publicaram sobre ele

**Categoria:** Metodologia manual

**Princípio e por que importa.** Relatórios divulgados, write-ups, gists e threads sobre o mesmo programa mostram sinks já fechados, parâmetros que ainda existem e cantos que ninguém seguiu. Não é 'copiar o PoC': é começar o mapa onde a comunidade parou e procurar o vizinho (outro verbo, outro papel, outro tenant). Diferente de 'leia dicas virais com ceticismo' (volume anterior) e de RTFM (181): aqui a fonte é o corpus de hunters no mesmo alvo, não o manual do vendor nem um tip genérico.

**Quando se aplica.** Qualquer programa com disclosed reports, um #bugbountytip histórico mencionando o produto, ou um write-up indexado — sempre respeitando o que ainda está em embargo.

**Como validar em alvo autorizado ou laboratório.** 1) Abra os disclosed do programa e 2–3 write-ups recentes. 2) Anote classe, endpoint e o que foi corrigido. 3) Pergunte: o mesmo sink existe noutro verbo, noutro app do wildcard, noutro papel? 4) Não reenvie um relatório idêntico ao divulgado: a triagem marca duplicate e você queimou um trial report (224). 5) Cite o trabalho anterior no seu relatório se ele fundamentar a hipótese.

**Exemplo hipotético.** Hipótese: um disclosed de 2024 mostra IDOR de leitura em /invoices/{id}. Você não reenvia o mesmo GET; testa o DELETE, o PDF export e o papel member — e encontra (ou não) o vizinho.

**Evidência e critério de sucesso.** A metodologia se prova no seu mapa: a lista do que já foi relatado e o ângulo novo. Um relatório que só reproduz o divulgado não deve ser enviado.

**Armadilha e falso positivo.** Write-ups podem estar desatualizados ou ser de um produto homônimo. Confirme o programa e a data do patch.

**Fonte no X.** [@nullenc0de — 20/02/2019 — post](https://x.com/nullenc0de/status/1098353013977165825)

*Resumo fiel do post:* @nullenc0de recomenda, como tip, sempre verificar o trabalho dos outros, e aponta um link de apoio no post.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 234. Antes de fuçar: avalie o que se destaca, quais são as features núcleo, como se autentica — e cruze com o escopo

**Categoria:** Metodologia manual

**Princípio e por que importa.** Entrar no proxy sem pergunta vira clique aleatório. Um parágrafo de plano (atores, login, objetos de negócio, o que está no wildcard) transforma a sessão seguinte em teste, não em passeio. A 018 pede um mapa assistido; esta nomeia o conteúdo mínimo do mapa (features núcleo + login + destaque vs escopo) e o hábito de voltar a ele.

**Quando se aplica.** Todo primeiro dia num alvo novo, e de novo quando uma feature nova entra (227).

**Como validar em alvo autorizado ou laboratório.** 1) Em 30–60 minutos, anote login, papéis visíveis, objetos (pedido, fatura, convite) e o que a política inclui/exclui. 2) Marque o que 'se destaca' (admin, billing, export). 3) Só então abra o proxy numa hipótese. 4) No fim do dia, atualize o mapa.

**Exemplo hipotético.** Hipótese: o app tem login SSO, convites e export CSV. O wildcard exclui o blog. Você gasta o dia no convite e no export, não no blog de marketing.

**Evidência e critério de sucesso.** O próprio mapa (notas). Sem finding, a dica ainda valeu como método.

**Armadilha e falso positivo.** O plano não pode virar burocracia que impede explorar um desvio interessante — desde que o desvio esteja no escopo.

**Fonte no X.** [@InsiderPhD — 28/12/2020 — post](https://x.com/InsiderPhD/status/1343567349421641730)

*Resumo fiel do post:* @InsiderPhD responde a alguém que parece não estar tomando notas nem entrando com um plano: antes de começar, faça uma avaliação inicial — o que se destaca, quais as features núcleo, como é o login — cruze isso com o escopo e continue voltando a esse mapa.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 235. Diminua o atrito de tomar nota: caderno ao lado da escrita, atalho para o arquivo, o meio que você realmente usa

**Categoria:** Metodologia manual

**Princípio e por que importa.** Método que depende de uma ferramenta que você não abre não existe. A decisão prática é colar o suporte de nota no fluxo real (papel na mão dominante, hotkey, scratch no mesmo workspace do Burp). A 234 diz o que anotar. Esta diz como fazer a anotação acontecer de fato.

**Quando se aplica.** Se você termina o dia sem saber qual ID testou, esta ficha é para você.

**Como validar em alvo autorizado ou laboratório.** 1) Escolha um único destino de notas por alvo. 2) Coloque-o a um atalho ou a um gesto. 3) Anote hipótese, request-id e resultado em uma linha. 4) Não mude de app de notas no meio do programa.

**Exemplo hipotético.** Hipótese: um arquivo alvo.md aberto ao lado do Burp, com hotkey; cada request interessante vira uma linha 'PUT /invites 403 com papel member'.

**Evidência e critério de sucesso.** Notas que você consegue reler uma semana depois. Ferramenta sofisticada e vazia não conta.

**Armadilha e falso positivo.** Não cole secrets de terceiros nas notas em nuvem sem redigir.

**Fonte no X.** [@InsiderPhD — 12/02/2022 — post](https://x.com/InsiderPhD/status/1492662274737197059)

*Resumo fiel do post:* @InsiderPhD dá como dica extra tornar o ato de tomar notas o menos doloroso possível: caderno e caneta do lado da escrita, atalhos para acessar as notas, etc.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 277. Depois de uma sequência de ideias que falham, não descarte o sucesso em 30 segundos como se fosse FP

**Categoria:** Metodologia manual

**Princípio e por que importa.** O cansaço de negativos calibra mal o próximo positivo. Um comportamento estranho depois de uma tarde seca merece o mesmo ritual de evidência que o primeiro teste do dia — não um descarte emocional. Distinto de 'não desistir na primeira tentativa' genérico e da 242 (sem PoC vira FP mesmo com CVE). Aqui o viés é o inverso: abandonar um sucesso real porque a sequência anterior treinou você a esperar FP.

**Quando se aplica.** No fim de uma sessão longa, quando um request de repente se comporta diferente e a reação imediata é 'deve ser cache/fluke'.

**Como validar em alvo autorizado ou laboratório.** 1) Pare e registre o request/resposta brutos antes de mexer mais. 2) Reproduza uma vez com cache-buster e outra conta ou sessão limpa, se o caso permitir. 3) Só classifique como FP se a reprodução falhar ou se houver explicação benigna documentada. 4) Não force um 'crit' para compensar o dia ruim.

**Exemplo hipotético.** Hipótese: após dezenas de IDs 403, um GET autenticado na sua segunda conta devolve 200 com dado cruzado. Em vez de fechar o Burp, você salva o raw, repete e confirma. Isso vira relatório; o '30 segundos e desisti' teria apagado o caso.

**Evidência e critério de sucesso.** O raw salvo no momento do primeiro sucesso e a reprodução seguinte. Sem narrativa de sorte.

**Armadilha e falso positivo.** O post é autobiográfico de pesquisa, não uma garantia de que todo fluke é bug. Reprodução continua obrigatória.

**Fonte no X.** [@albinowax — 04/04/2024 — post](https://x.com/albinowax/status/1775886421234221402)

*Resumo fiel do post:* @albinowax descreve um erro recorrente na pesquisa: depois de várias ideias falharem em sequência, perde o otimismo e, quando algo enfim funciona, assume que é falso positivo após 30 segundos e abandona.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 284. Um canário só (qwe mais aspas, menor-x e fecha-tag) serve de sonda para XSS, SQLi e SSTI

**Categoria:** Metodologia manual

**Princípio e por que importa.** Antes de uma família de exploits, um input que seja ao mesmo tempo marcador visível e quebra de contexto reduz o número de requests e o ruído. O valor do post é o desenho do canário, não um bypass de filtro. Distinto das fichas de SQLi detector (287–289) e das de encoding XSS (294–296): aqui a decisão é metodológica — um único probe no início do teste de campo.

**Quando se aplica.** No primeiro contato com um parâmetro refletido, um campo de busca ou um nome que volta em HTML, JSON ou template.

**Como validar em alvo autorizado ou laboratório.** 1) Envie o canário do post no campo, na sua conta. 2) Procure qwe no HTML/JSON e veja se as aspas ou o <x sobreviveram, se o </ quebrou uma tag, ou se 49 apareceu no lugar de 7*7. 3) Só então aprofunde o contexto que realmente refletiu. 4) Canário, não extração de dado alheio nem WAF de borda.

**Exemplo hipotético.** Hipótese: o nome exibido no perfil reflete qwe"<x e o HTML vira um elemento x. Você passou a ter um sink HTML. Se em outro campo {{[7*7]}} vira 49, a hipótese vira SSTI e o teste continua no laboratório, com evidência mínima.

**Evidência e critério de sucesso.** O request do canário e o recorte da resposta onde ele aparece (ou é avaliado). Sem partir daí para dump de banco.

**Armadilha e falso positivo.** Sobrevivência do canário não é, sozinha, XSS ou SQLi exploráveis — é sinal para o próximo passo. O extra SSTI do post é detecção (7*7), não RCE.

**Fonte no X.** [@therceman — 13/10/2023 — post](https://x.com/therceman/status/1712945067155988711)

*Resumo fiel do post:* @therceman propõe um payload único para achar XSS e SQLi: qwe'"<x</ — qwe é fácil de digitar e achar no HTML; aspas quebram JS/HTML e SQLi; <x testa injeção HTML; </ testa breakout de script. Extra para SSTI/CSTI: {{[7*7]}}${7*7} seguido do mesmo canário.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 298. A mesma feature no desktop e no mobile são superfícies diferentes — anote as duas

**Categoria:** Metodologia manual

**Princípio e por que importa.** User-Agent, layout, deep links, WebView e endpoints 'm.' ou /mobile/ frequentemente exercitam outro código, outro WAF de app ou outro conjunto de parâmetros. Passar só pelo desktop deixa metade da feature sem nota. A 235 discute o atrito de tomar notas. A 243 diz que mobile é menos concorrido. Esta junta a decisão prática do post: cada feature merece nota e o ângulo desktop versus mobile é um eixo explícito, não um extra opcional.

**Quando se aplica.** Em qualquer fluxo importante (login, pagamento, convite, upload) que exista em site e em app/site móvel no mesmo programa.

**Como validar em alvo autorizado ou laboratório.** 1) Percorra a feature no desktop anotando parâmetros e hipóteses. 2) Repita no user-agent móvel ou no app in-scope, comparando requests. 3) Registre o que só existe num dos lados (header, path, deeplink). 4) Teste as diferenças com as suas contas, sem duplicar o mesmo bug só porque o host mudou de www para m.

**Exemplo hipotético.** Hipótese: a troca de e-mail no desktop exige senha; no /mobile/settings o mesmo campo vai sem step-up. A nota das duas passagens torna o gap visível; reportar os dois hosts como 'dois crits' seria a 231 (mesma causa raiz).

**Evidência e critério de sucesso.** As duas sequências de request e a diferença real de comportamento. Sem inventar um gap que as notas não mostram.

**Armadilha e falso positivo.** O post também promove o site/metodologia do autor; usamos só as duas decisões visíveis (notas por feature e ângulo desktop/mobile).

**Fonte no X.** [@zseano — 23/12/2021 — post](https://x.com/zseano/status/1473969273810960384)

*Resumo fiel do post:* @zseano, aconselhando um hunter no app Barker: use a metodologia e as infos do site; escreva notas enquanto percorre cada feature; e não esqueça de testar de ângulos diferentes (desktop vs mobile).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 300. Sem achado ainda: não conclua que o alvo é inexpugnável — volte às notas e ao que não foi testado

**Categoria:** Metodologia manual

**Princípio e por que importa.** A seca é um dado sobre o seu mapa, não uma prova de que o programa acabou. O próximo passo é interrogatório das notas (o que ficou 'mais tarde', o que foi visto só de um ângulo) e do escopo ainda intocado — não trocar de alvo por tédio. Distinto da 020 (pare de pular de programa) e da 277 (não abandone um sucesso como FP). Aqui o viés é declarar o alvo 'seguro demais' no meio do trabalho.

**Quando se aplica.** Depois de dias sem relatório válido, antes de abandonar um programa que você já mapeou.

**Como validar em alvo autorizado ou laboratório.** 1) Releia as notas e marque hipóteses 'aberto', 'não reproduzi', 'só desktop', 'só a conta free'. 2) Liste áreas do escopo que não viraram request (billing, convites, export, mobile — 298). 3) Escolha uma delas para a próxima sessão, em vez de um programa novo. 4) Escopo grande ajuda, como o post diz, mas só se você voltar a ele com pergunta nova.

**Exemplo hipotético.** Hipótese: você 'terminou' o app principal e não achou IDOR. As notas mostram que o export CSV e o app mobile nem foram abertos. A próxima sessão começa aí, não num programa zero.

**Evidência e critério de sucesso.** A própria lista de buracos no mapa. Não é métrica de bugs — é prova de que a seca foi medida.

**Armadilha e falso positivo.** Às vezes o alvo realmente está maduro e o retorno cai; isso não autoriza afrouxar escopo ou inventar impacto. Escopo grande sem método só adia a mesma seca.

**Fonte no X.** [@zseano — 25/06/2021 — post](https://x.com/zseano/status/1408409824094732291)

*Resumo fiel do post:* @zseano responde a uma conversa sobre alvo difícil: começaria perguntando por quê — eles são *tão* seguros assim? Há algo que passou? Há algum lugar que você ainda não testou? O que nas notas merece mais investigação? Por isso gosta de escopo grande, com sempre o que cutucar.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Auth, authZ e IDOR

### 213. Um subusuário que apaga a empresa é falha de papel, não um IDOR de um único objeto

**Categoria:** Auth, authZ e IDOR

**Princípio e por que importa.** Papéis 'member', 'accountant' ou 'invited' deveriam ter um verbo máximo (ler, criar lançamento). Se DELETE /company/{id} ou um 'close account' passa com a sessão do subusuário, o modelo de autorização errou o verbo e o objeto raiz — a tenant inteira some, não um recibo isolado. IDORs das fichas anteriores trocam um ID para ler ou editar o objeto do vizinho. Aqui o ID pode ser o correto (a empresa do próprio convite); o que falta é a checagem de papel. É vertical, não horizontal.

**Quando se aplica.** Produtos com organizações, convites e papéis (owner/admin/member), usando duas contas suas: owner e subuser.

**Como validar em alvo autorizado ou laboratório.** 1) Como owner, crie a org e convide o seu segundo usuário com o menor papel. 2) Com a sessão do subuser, tente os verbos destrutivos: delete company, transfer ownership, disable billing, drop database de laboratório. 3) Se o delete passar, documente e — se a UI não tiver restore — avise o programa imediatamente: é impacto alto e pode ser destrutivo. 4) Prefira um 'delete' que o sandbox permita desfazer; nunca apague a org de um terceiro.

**Exemplo hipotético.** Hipótese: o membro convidado chama DELETE /api/orgs/{sua_org} e recebe 204; o owner, ao recarregar, vê a empresa inexistente. Você solicita restore ao programa.

**Evidência e critério de sucesso.** Papel do subuser (convite), o request destrutivo, a resposta e o estado da org. Um 403 é o comportamento esperado.

**Armadilha e falso positivo.** Alguns produtos deixam qualquer membro encerrar a conta por design — leia a documentação. Mesmo assim, encerrar sem reautenticação ainda pode ser um finding de falta de step-up, com gravidade menor.

**Fonte no X.** [@bountywriteups — 31/10/2026 — post](https://x.com/bountywriteups/status/2116454024673481062)

*Resumo fiel do post:* @bountywriteups lista o write-up 'A Sub-User Could Delete a Company in Munshi' (e outros títulos no mesmo tweet). Usamos apenas a tese do subusuário que apaga a empresa; não extraímos daqui o webhook, já coberto na 203 por outra fonte.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

**Reuso transparente de fonte:** Este post também cita o webhook sem memória (tese já usada na 203 a partir de outra URL) e um título de Spring4Shell, que não vira ficha aqui.

### 256. No endpoint que espera UUID, tente também um ID numérico e um e-mail — o tipo do identificador pode ser a autorização

**Categoria:** Auth, authZ e IDOR

**Princípio e por que importa.** Backends com compatibilidade (UUID novo + ID legado, como a dica histórica do @hunter0x7 citada pela Intigriti) às vezes aplicam a checagem de posse só a um dos formatos. O mesmo objeto resolve por uuid, por pk e por e-mail, e só o primeiro está protegido. A 028 trata UUID opaco como não-autorização (trocar o UUID). Esta muda o tipo do identificador, não só o valor.

**Quando se aplica.** APIs cujos paths ou bodies usam UUID visível, com duas contas suas.

**Como validar em alvo autorizado ou laboratório.** 1) Capture o UUID do objeto da conta A. 2) Com a sessão de B, peça o mesmo recurso por UUID (controle), depois por um inteiro baixo e pelo e-mail de A — se a política permitir enumerar o seu próprio e-mail cruzado. 3) Pare no primeiro objeto da conta A que B não deveria ver. 4) Não varra IDs em massa.

**Exemplo hipotético.** Hipótese: /api/user/a8ae-… com a sessão de B dá 403, mas /api/user/12 (o pk legado de A, visível noutro JSON) devolve o perfil de A.

**Evidência e critério de sucesso.** Os três formatos, as duas sessões e o objeto acessado indevidamente (o seu). Sem diferença, o tipo extra só 404 — não é finding.

**Armadilha e falso positivo.** Não use esta dica para enumerar e-mails de terceiros. Prefira os identificadores das contas que você controla.

**Fonte no X.** [@therceman — 24/06/2025 — post](https://x.com/therceman/status/1937575093179146286)

*Resumo fiel do post:* @therceman recomenda, ao testar um campo/API de tipo UUID, trocar o valor para um ID numérico ou um e-mail: /api/user/<uuid>, /api/user/1, /api/user/user@a.test.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 264. Na exclusão da conta, o campo 'senha atual' às vezes não tem rate limit — é step-up sem proteção de adivinhação

**Categoria:** Auth, authZ e IDOR

**Princípio e por que importa.** Muitos times protegem o /login e esquecem o reauth de ações destrutivas (apagar conta, baixar dados, trocar e-mail). Sem rate limit, o campo vira oráculo offline-online da senha de uma sessão já roubada ou de um computador desbloqueado — impacto típico de P4, não de ATO sozinho. Não é o OTP no JSON (057) nem o unbind de telefone (210): é ausência de limite num step-up de senha.

**Quando se aplica.** Fluxos de delete account, export de dados e mudança de e-mail que pedem a senha atual, na SUA conta.

**Como validar em alvo autorizado ou laboratório.** 1) No seu perfil, dispare a ação com a senha errada umas poucas vezes (o suficiente para ver se aparece bloqueio — não um ataque de adivinhação). 2) Se após vários erros o endpoint continuar respondendo sem capcha, lockout ou atraso, documente os status e pare. 3) Relate como falta de rate limit no step-up, com a gravidade que a política atribui a isso. 4) Nunca rode wordlist contra a conta de outra pessoa.

**Exemplo hipotético.** Hipótese: DELETE /account com current_password errada devolve 400 indefinidamente na sua conta, sem lockout após N tentativas visíveis. Você para depois de um punhado de provas e reporta P4/info conforme o programa.

**Evidência e critério de sucesso.** Os status das tentativas suas, a ausência de bloqueio e o ponto de parada deliberado.

**Armadilha e falso positivo.** Força bruta além do mínimo é abuso e costuma ser OOS. A dica é detectar a falta de controle, não quebrar a senha.

**Fonte no X.** [@alone_breecher — 22/05/2023 — post](https://x.com/alone_breecher/status/1660751480943697920)

*Resumo fiel do post:* @alone_breecher recomenda: ao tentar deletar a conta no perfil, verificar se há restrição de força bruta na confirmação de senha; se não houver, reportar (classifica como P4).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 268. id=você&id=vítima: a ACL lê o primeiro ID e a consulta devolve também o segundo

**Categoria:** Auth, authZ e IDOR

**Princípio e por que importa.** HTTP Parameter Pollution vira falha de autorização quando o controle de acesso inspecta só o primeiro valor e o retriever itera os dois, concatena ou usa o último. O 401 no ID isolado da vítima convence o hunter de que 'está bloqueado'; o par de IDs conta outra história. A 044 descreve HPP genérico (primeiro versus segundo valor em injeção). A 174 cobre id[]=[você, vítima] quando o escalar dá 403. Esta hipótese é específica: 401 no ID alheio isolado + 200 com os dois IDs vazando o perfil do outro. Não é o mesmo que array nem que injeção.

**Quando se aplica.** Em APIs de perfil, fatura, pedido ou documento em que trocar o ID sozinho dá 401/403.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o 200 no seu ID e o 401/403 no ID da segunda conta que você controla. 2) Repita o request com o parâmetro duplicado na query (e, se fizer sentido no app, no body), na ordem você+outra e o inverso. 3) Compare o JSON: veio só o seu objeto, os dois, ou o da outra conta? 4) Não use IDs de terceiros.

**Exemplo hipotético.** Hipótese: GET /api/v1/users/profile?id=A devolve o perfil A; ?id=B devolve 401; ?id=A&id=B devolve 200 com os campos de A e de B. A evidência é o corpo com o e-mail da conta B, que você controla.

**Evidência e critério de sucesso.** Três responses lado a lado (seu ID, ID da outra conta, ambos) e o campo que prova a leitura cruzada. Sem ID de usuário real alheio ao seu laboratório.

**Armadilha e falso positivo.** Alguns gateways ficam com o primeiro valor e ignoram o segundo: isso é 044 sem impacto de authZ, não este caso. Repetir o parâmetro em ferramenta que o normaliza pode mascarar o teste.

**Fonte no X.** [@intigriti — 01/05/2020 — post](https://x.com/intigriti/status/1256183450622668802)

*Resumo fiel do post:* @intigriti republica a dica de @pxmme1337 com o exemplo textual: GET /api/v1/users/profile?id=MYID devolve 200 com os seus dados; o mesmo path com id=ANOTHERUSERID devolve 401; id=MYID&id=ANOTHERUSERID devolve 200 com os seus dados e os do outro usuário.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## APIs e GraphQL

### 204. NoSQL injection por operadores ($ne e afins) muda o filtro e pode pular o login

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** Backends que montam a query Mongo/document-store direto do JSON do cliente tratam chaves como $ne, $gt, $regex ou $where como operadores, não como literais. Um login {"email":"voce@lab","password":{"$ne":null}} deixa de comparar a senha e passa a pedir 'password diferente de nulo'. 043 e 105 cobrem SQL e SQLi de segunda ordem. O mecanismo aqui é outro parser: não há aspas de SQL, há operadores do documento. Também não é mass assignment genérico (o alvo é o filtro da query).

**Quando se aplica.** APIs que aceitam JSON aninhado em login, busca, 'esqueceu a senha' ou listagens, principalmente stacks Node/Express com Mongoose ou similares, no seu laboratório ou programa autorizado.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique corpos JSON e query strings que viram filtro (email, password, id, status). 2) Envie, só na sua conta ou em dados seus, um valor que deveria falhar (senha errada) e depois o mesmo campo como objeto operador. 3) Compare status, corpo e cookie/token. 4) Em listagens, um operador que amplia o filtro além dos seus objetos é o sinal — pare no primeiro objeto extra e não paginar o tenant inteiro. 5) Reverta qualquer documento seu que tenha sido reescrito.

**Exemplo hipotético.** Hipótese: POST /login com senha errada devolve 401; o mesmo e-mail seu com password como operador de desigualdade devolve 200 e sessão. Ou GET /items?status[$ne]=hidden lista itens que o seu papel não deveria ver — você para no primeiro item e reporta o filtro.

**Evidência e critério de sucesso.** Os dois requests (literal vs operador), a diferença de autorização, e o recorte mínimo do dado extra se houver. Não anexe dumps.

**Armadilha e falso positivo.** Um 500 de parser não é injeção explorável. Alguns WAFs bloqueiam $ne no JSON — não tente contornar o WAF; descreva o bloqueio e o teste que passou em laboratório equivalente, se for o caso.

**Fonte no X.** [@Zerodaylabowner — 26/10/2026 — post](https://x.com/Zerodaylabowner/status/2114611732656107986)

*Resumo fiel do post:* @Zerodaylabowner descreve NoSQL injection via sinais de erro: procurar login, busca e APIs que falem com MongoDB, parâmetros JSON e formas como id[$ne]=; um corpo com operador $ne nulo que altera a resposta ou atravessa o login confirma a classe.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 225. gRPC-Web em protobuf binário ainda esconde IDORs — decodifique, edite o campo e reenvie

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** Muitos frontends modernos falam gRPC-Web (HTTP/2 ou HTTP/1 com corpo protobuf) e o proxy mostra um blob. O hunter que só testa REST/JSON nunca vê user_id, invoice_id ou tenant_id nesses campos. Decodificar o protobuf — com schema ou por heurística — devolve a mesma hipótese de autorização da API clássica, noutro codec. As fichas de IDOR e de GraphQL não cobrem este transporte. A decisão metodológica é tratar gRPC-Web como API de primeira classe: o mecanismo (referência insegura a objeto) é antigo, o obstáculo (binário) é novo e é o que os hunters pulam.

**Quando se aplica.** Apps que no DevTools ou no proxy mostram content-type application/grpc-web, application/grpc-web+proto ou grpc-web-text, no escopo do programa. Use a extensão ou um decodificador local; não precisa do .proto se a ferramenta inferir os campos.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique chamadas gRPC-Web no fluxo autenticado da sua conta. 2) Decodifique o corpo (extensão, grpcui em laboratório, ou a ferramenta do autor). 3) Anote IDs, papéis e tenants. 4) Como nas APIs JSON, troque só um identificador entre duas contas suas e reenvie o protobuf reencodado. 5) Compare a resposta decodificada. 6) Não dispare um fuzz massivo de métodos gRPC; um verbo por hipótese, no seu dado.

**Exemplo hipotético.** Hipótese: GetInvoice(invoice_id=SEU_UUID) volta o PDF da sua fatura. Você coloca o UUID da fatura da sua segunda conta, reencoda e o servidor devolve o documento dela. Sem decodificar o protobuf, esse campo nem aparecia no Repeater.

**Evidência e critério de sucesso.** Corpo original e alterado (em JSON decodificado), as duas respostas e as duas contas suas. Um 403 no ID trocado é o comportamento esperado — não é finding.

**Armadilha e falso positivo.** Não reporte 'encontrei gRPC' como vulnerabilidade. A extensão é meio, não o bug. Também não use a ferramenta para varrer métodos internos fora do que a UI do alvo autorizado aciona, se a política limitar o teste a fluxos expostos.

**Fonte no X.** [@lu3ky13 — 28/07/2026 — post](https://x.com/lu3ky13/status/2082088889875837393)

*Resumo fiel do post:* @lu3ky13 anuncia uma extensão de Burp para gRPC-Web: decodifica protobuf em JSON, permite editar qualquer campo, reencoda ao enviar e funciona sem arquivos .proto; observa que caçar IDOR em apps modernos fica mais fácil.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 253. Em SQLi, teste também as chaves do formulário — a proteção às vezes cai só sobre os valores

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** ORMs e denylists costumam sanitizar $_POST['q'] e ignorar o nome do campo quando o servidor monta 'ORDER BY {key}' ou um INSERT dinâmico com as chaves recebidas. A hipótese muda: o payload não está no valor, está no identificador do campo. 043/105 cobrem SQLi no valor e a de segunda ordem. Esta muda o lugar do input (a key).

**Quando se aplica.** Formulários e APIs form-urlencoded ou multipart em que as chaves parecem ir para a query (sort=, campos dinâmicos de filtro).

**Como validar em alvo autorizado ou laboratório.** 1) Identifique um request com pares chave=valor. 2) Altere só uma chave, com um canário inofensivo primeiro (typo) para ver erro SQL. 3) Se houver eco de erro ou diferença temporal no seu dado, documente. 4) Não use stacked queries destrutivas. O %09 é para espaço na própria query, não para evadir WAF de borda.

**Exemplo hipotético.** Hipótese: sort=date é interpolado. sort=date%09HEX vira uma cláusula diferente e um listar seus próprios itens atrasa 3s no laboratório — você reporta o ponto, não um dump.

**Evidência e critério de sucesso.** O request com a key alterada, a diferença observável e o recorte de erro se houver. Sem diferença, não há injeção.

**Armadilha e falso positivo.** Não transformar isso em bypass de WAF. Se o controle que bloqueia é o WAF, descreva o comportamento da app em laboratório equivalente, não uma receita de evasão.

**Fonte no X.** [@therceman — 29/06/2025 — post](https://x.com/therceman/status/1939421751194083638)

*Resumo fiel do post:* @therceman recomenda, ao testar SQL injection, não esquecer as chaves do formulário além dos valores; desenvolvedores podem aplicar a proteção só nos values. Para espaços, sugere tab URL-encoded (%09); para outros símbolos, o URL encoding correspondente.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 259. Se /sitemap.xml respeita offset= e o conteúdo muda, o sitemap pode ser dinâmico — e um candidato a SQLi no parâmetro

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** Sitemaps estáticos ignoram query strings. Sitemaps gerados por query usam LIMIT/OFFSET no banco. Um offset que altera o XML é o sinal para testar o parâmetro como você testaria qualquer inteiro interpolado — com evidência temporal ou booleana mínima, no seu laboratório, sem stacked query destrutiva. Não é SQLi genérico no search box (043): o input é um parâmetro pouco olhado numa URL que hunters tratam como arquivo estático.

**Quando se aplica.** Presença de sitemap.xml no host autorizado.

**Como validar em alvo autorizado ou laboratório.** 1) Compare /sitemap.xml e /sitemap.xml?offset=2 (e offset=0). 2) Se a lista de URLs mudar de forma consistente com paginação, trate offset como input. 3) Use um canário temporal simples só o suficiente para ver diferença no seu próprio request, se a política permitir esse tipo de teste. 4) Não extraia o schema.

**Exemplo hipotético.** Hipótese: offset=0 lista os posts 1–10; offset=2 lista 3–12. Um offset deliberadamente não numérico gera erro SQL no XML. Você reporta o parâmetro e o recorte de erro, sem o sleep agressivo em produção se a política restringir.

**Evidência e critério de sucesso.** Os dois XMLs (com/sem offset) e, se houver injeção, a diferença observável mínima.

**Armadilha e falso positivo.** Sitemap paginado sem injeção é só uma feature. Não reporte a paginação. Respeite limites de tempo: sleep longo é vizinho de DoS.

**Fonte no X.** [@therceman — 20/10/2023 — post](https://x.com/therceman/status/1715443973970423855)

*Resumo fiel do post:* @therceman recomenda: ao achar /sitemap.xml, verifique se aceita o parâmetro offset=2; se o conteúdo mudar, o sitemap pode ser gerado dinamicamente e ser vulnerável a SQL injection. Ilustra um offset com sleep de 3 segundos.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 287. id=31338-1 devolvendo o mesmo item que id=31337 é oráculo de expressão SQL

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** Se o backend avalia aritmética no parâmetro, o valor não está sendo tratado só como literal. Esse é um oráculo de detecção — ainda não é extração de dados. Há SQLi clássica nas 001–200; esta ficha isola o teste de expressão em parâmetro numérico (query ou JSON), com o exemplo concreto 31338-1 do post.

**Quando se aplica.** Em IDs numéricos de detalhe (pedido, fatura, artigo) que você já pode ler com autorização, ou em objetos da sua conta.

**Como validar em alvo autorizado ou laboratório.** 1) Peça o objeto 31337 (ou o ID real do seu recurso). 2) Peça ID expresso como N+1-1 na query e, depois, como string no JSON. 3) Se o mesmo objeto voltar, você tem avaliação de expressão. 4) Pare na detecção para o relatório inicial; não extraia tabelas nem dados de outros tenants.

**Exemplo hipotético.** Hipótese: GET /orders/1001 da sua conta devolve o pedido; GET /orders/1002-1 devolve o mesmo pedido 1001. O body JSON com o campo id como texto 1002-1 se comporta igual.

**Evidência e critério de sucesso.** Os dois (ou três) requests e os IDs dos objetos devolvidos. Sem UNION, sem dump.

**Armadilha e falso positivo.** Alguns routers interpretam 1002-1 como outra rota ou devolvem 400. Cache pode servir o objeto anterior: use cache-buster (248). Detectar não autoriza explorar o banco.

**Fonte no X.** [@therceman — 30/09/2023 — post](https://x.com/therceman/status/1708139147305623912)

*Resumo fiel do post:* @therceman ensina a detectar SQLi potencial em parâmetros numéricos na query ou no body JSON: ?id=31337 (ou body com id 31337) devolve o item 31337; ?id=31338-1 (ou body com a string 31338-1) devolve o mesmo item 31337.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 288. Jo\hn ok e Jo\\hn not found: oráculo de MySQL/MariaDB com query raw em vez de PDO

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** No MySQL, a barra invertida escapa o próximo caractere em strings de query raw. Uma barra só 'some' (Jo\hn ainda casa com John); duas barras viram uma barra literal e a busca falha. PDO/parâmetros ligados não se comportam assim. Distinto do oráculo aritmético (287) e do !!0 (289): aqui o sinal é o escape de string do MySQL, não avaliação numérica.

**Quando se aplica.** Em busca, nome, e-mail ou slug que filtram por string e devolvem 'ok' versus 'não encontrado'.

**Como validar em alvo autorizado ou laboratório.** 1) Com um valor que existe na sua conta (John), confirme o 200/encontrado. 2) Envie Jo\hn e Jo\\hn como no post. 3) Se o padrão ok/ok/not-found se repetir, documente-o como fingerprint de raw query. 4) Não avance para extração de dados alheios.

**Exemplo hipotético.** Hipótese: a busca de produtos da sua loja encontra 'Gadget'; encontra 'Ga\dget'; não encontra 'Ga\\dget'. Isso reproduz o oráculo do post no seu dado.

**Evidência e critério de sucesso.** Os três requests e as três respostas. Sem wordlist contra o banco.

**Armadilha e falso positivo.** Backslash também é escape de URL e de JSON: confirme o que realmente chegou ao servidor (log do Burp). O padrão não prova, sozinho, uma injeção explorável — só o flavor e o estilo da query.

**Fonte no X.** [@therceman — 29/09/2023 — post](https://x.com/therceman/status/1707648023268938127)

*Resumo fiel do post:* @therceman: use barra invertida em parâmetros string para detectar MySQL/MariaDB e preferência por raw queries em vez de PDO. ?name=John ok; ?name=Jo\hn ok; ?name=Jo\\hn not found. Se esse comportamento aparecer, há chance de SQLi.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 289. !!0 em parâmetro numérico: oráculo de que o backend fala MySQL (e pode estar interpolando)

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** !!0 é uma expressão que o MySQL avalia como verdadeiro/1. Se um parâmetro que deveria ser um ID numérico aceita !!0 e se comporta como o ID 1 (ou como 'verdadeiro'), o valor está sendo interpretado pela engine, não só comparado como literal. Complementa 287 (aritmética 31338-1) e 288 (escape de string). São três oráculos diferentes: expressão aritmética, escape e coerção booleana MySQL.

**Quando se aplica.** No mesmo tipo de parâmetro numérico em que 287 fez sentido, para confirmar flavor.

**Como validar em alvo autorizado ou laboratório.** 1) Observe o comportamento do ID 1 (ou de um recurso seu conhecido). 2) Envie !!0 no mesmo parâmetro, na query e no body. 3) Compare a resposta com a do ID 1 e com um literal não numérico (abc). 4) Use o resultado como fingerprint; a imagem do 'porquê' não foi lida e não inventamos a prova algébrica além do que o texto afirma.

**Exemplo hipotético.** Hipótese: GET /items/1 devolve o item 1; GET /items/!!0 devolve o mesmo item; GET /items/abc devolve 400. O parâmetro está sendo avaliado à moda MySQL.

**Evidência e critério de sucesso.** Os três comportamentos lado a lado no seu laboratório. Sem extração.

**Armadilha e falso positivo.** O post liga 'potencialmente vulnerável' ao fingerprint — não pule da detecção para dump. Sem a imagem, não afirmamos a identidade exata !!0 == 1 além da pergunta que o autor faz.

**Fonte no X.** [@therceman — 01/10/2023 — post](https://x.com/therceman/status/1708581493797224526)

*Resumo fiel do post:* @therceman: dá para checar se o site corre exatamente MySQL e é potencialmente vulnerável a SQLi usando !!0 como input em parâmetros numéricos da query ou do body. O post pergunta, sem responder no texto, por que o MySQL trata !!0 como 1. Há imagem; não transcrevemos a explicação visual.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Lógica de negócio, pagamentos e estados

### 203. Webhook de pagamento sem memória: a mesma notificação se reexecuta e uma assinatura fraca se forja

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Provedores de pagamento avisam o comerciante com um POST assinado (HMAC ou JWT). Se o endpoint aceita o mesmo corpo válido mais de uma vez (sem nonce, event_id ou janela de timestamp), um replay credita duas vezes. Se a verificação da assinatura for opcional, usar um segredo previsível, ou aplicar HMAC só em parte do corpo, o hunter autenticado no papel de comerciante (ou com um evento próprio) consegue forjar um evento. As fichas 045 e 049 tratam de preço oculto e de corrida em cupom/saldo. Aqui o bug vive no canal assíncrono: o estado muda porque um webhook chega, não porque o usuário clica em pagar de novo.

**Quando se aplica.** Checkout, assinaturas, estornos e 'payment.succeeded' no escopo, com documentação do provedor visível ou um sandbox que o programa autorize.

**Como validar em alvo autorizado ou laboratório.** 1) Com uma compra sua de valor mínimo (ou sandbox), capture o webhook no seu endpoint ou no backend do alvo se a política permitir inspecionar a entrega. 2) Anote cabeçalhos de assinatura (Stripe-Signature, X-Hub-Signature-256, timestamp, v1=). 3) Reenvie o mesmo corpo+assinatura uma vez — se o saldo/pedido mudar de novo, há replay. 4) Altere um campo material (valor, status, id do pedido seu) e reenvie: se passar sem assinatura nova, a checagem é incompleta. 5) Não invente eventos contra pedidos de terceiros e não persista o segredo se ele vazar no cliente.

**Exemplo hipotético.** Hipótese: o alvo credita o seu pedido ao receber {"order":"SEU","status":"paid"} com HMAC. Reenviar o mesmo POST credita de novo. Ou o backend aceita o corpo alterado para paid sem validar o HMAC sobre o valor.

**Evidência e critério de sucesso.** Dois estados do seu pedido (antes/depois do replay) ou o campo forjado aceito + a assinatura usada. Sem mudança de estado, é só um 200 de 'ok, recebi'.

**Armadilha e falso positivo.** Muitos provedores reenviam por design até o 2xx; o bug é o efeito de negócio duplicado, não o segundo HTTP. Também não reporte 'não achei o segredo HMAC' como vulnerabilidade.

**Fonte no X.** [@bugbountywizard — 31/10/2026 — post](https://x.com/bugbountywizard/status/2116507573230936140)

*Resumo fiel do post:* @bugbountywizard aponta o write-up de T4nv1. Corroboração no artigo (medium.com/@t4nv1, 30/10/2026): o endpoint de notificação de pagamento era tratado com confiança de chamada interna; o autor isola duas falhas distintas — sem verificação de assinatura e sem memória do que já foi processado — que, juntas, marcam pedidos como pagos e liberam bens digitais. Relatar os dois em separado evita subestimar a cadeia.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 205. A mesma injeção NoSQL que pula o segredo pode extraí-lo às cegas com $regex e forjar o HMAC

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Se o backend coloca o JSON do cliente direto na query, o mesmo ponto que aceita um client_secret como objeto com operador $ne costuma aceitar o mesmo campo com operador $regex e um prefixo. Respostas diferentes (token vs 401) vazam o segredo um prefixo de cada vez. Com o material da chave e o formato canônico documentado (método, path, query, hash do body, timestamp, nonce), o HMAC deixa de ser uma segunda barreira. A 204 para no bypass do filtro. A elaboração anterior desta ficha imaginava mutar campos cobertos pelo HMAC; o artigo sustenta outro segundo salto: extração cega do segredo via $regex e forja da assinatura. Distinto também do replay (203), que reutiliza um mac já válido.

**Quando se aplica.** Laboratório ou desafio autorizado em que você já observou NoSQL no login/credencial e o alvo documenta (ou o erro revela) um esquema HMAC adicional. Não use extração caractere a caractere contra um programa ao vivo além do mínimo que prove o oráculo — e só no seu próprio cliente.

**Como validar em alvo autorizado ou laboratório.** 1) Reproduza o bypass com um operador de desigualdade no campo que deveria ser string (a 204). 2) Confirme se o mesmo campo aceita $regex comparando duas prefixos (um que deve falhar, um que você controla no lab). 3) Pare no reconhecimento do oráculo (respostas distintas); não publique o segredo extraído. 4) Se o lab documentar o canônico, mostre que, com um segredo de teste seu, a assinatura abre o endpoint privilegiado. 5) Relate a cadeia e o fato de o tipo não ter sido validado como string.

**Exemplo hipotético.** Hipótese de laboratório: login do client report-signer aceita client_secret como objeto $ne e depois como $regex. Você demonstra o oráculo com dois prefixos e, no mesmo lab, assina /internal/export com o formato documentado. Em programa real, você para ao provar o oráculo no seu próprio client_id e pede correção do parser.

**Evidência e critério de sucesso.** Request com tipo objeto vs string, a diferença de resposta do $regex, e — só no lab — a chamada assinada ao endpoint privilegiado. Sem oráculo, volte à 204.

**Armadilha e falso positivo.** O artigo é de um challenge com flag; não o apresente como bounty de produção. Extração completa de uma chave alheia em programa ao vivo é desproporcional: prove o mecanismo e pare. Não reproduza o segredo publicado no write-up.

**Fonte no X.** [@bugbountywizard — 01/11/2026 — post](https://x.com/bugbountywizard/status/2116879332245397930)

*Resumo fiel do post:* @bugbountywizard aponta o write-up de Daniel Adeyi. Corroboração no artigo (medium.com/@danieladeyi001): o texto descreve um challenge (Whisper API Gateway), não um programa ao vivo. A cadeia sustentada é NoSQL $ne no client_secret → bypass de autenticação → extração cega do signing secret com $regex → HMAC-SHA256 canônico → acesso ao endpoint privilegiado. Limitação: transferência técnica de um lab/challenge.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 206. Overflow (ou wrap) de inteiro infla saldo sem passar pelo preço unitário

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** O artigo mostra um wrap em int64 durante uma conversão (amount × taxa de câmbio), não um campo de preço escondido. O gateway de pagamento recebe o valor já wrapado (cobrança mínima) e a carteira interna credita o amount original enorme: dois números diferentes na mesma transação. Em Go o overflow de inteiro não dispara erro — só silencia e volta ao outro extremo. O mecanismo é aritmético, não de corrida nem de campo oculto. A evidência é o valor depois da operação ser incompatível com a soma honesta dos operandos.

**Quando se aplica.** Carteiras internas, pontos, cupons em quantidade, 'adicionar saldo de teste' e transferências entre contas suas, com valores que a política não considere abuso financeiro. Prefira sandbox ou moeda de laboratório.

**Como validar em alvo autorizado ou laboratório.** 1) Anote o tipo aparente (se o JSON mostra números grandes ou se há limite de UI). 2) Com duas contas suas, tente quantidades no entorno de 2^31-1, 2^32-1 e 2^63-1, ou um crédito negativo que o front esconde. 3) Compare saldo esperado e saldo persistido. 4) Pare no primeiro wrap da sua carteira; estorne ou avise o programa se o saldo de laboratório ficar irreal. 5) Não use o wrap para comprar algo que você não possa devolver.

**Exemplo hipotético.** Hipótese alinhada ao artigo: POST de top-up com amount no teto de int64 (9223372036854775807). O backend multiplica pela taxa interna; o wrap vai para o gateway (cobrança ínfima) e o saldo da sua carteira de laboratório sobe ao valor pré-overflow. Você estorna ou avisa o programa imediatamente.

**Evidência e critério de sucesso.** Operandos, tipo/tamanho se visível, saldo antes/depois e o identificador do seu pedido/carteira. Sem wrap real, um 400 de 'quantity too large' é proteção funcionando.

**Armadilha e falso positivo.** JavaScript Number perde precisão acima de 2^53; um eco arredondado no front não é overflow no backend. Confirme o valor persistido (fatura, API de saldo), não só o HTML.

**Fonte no X.** [@bugbountywizard — 10/10/2026 — post](https://x.com/bugbountywizard/status/2108836494102388900)

*Resumo fiel do post:* @bugbountywizard aponta o write-up de Mohamed Mehina. Corroboração no artigo (medium.com/@mohamedmehina31): o campo amount era int64 (o erro de unmarshal em Go denunciou o tipo); não havia teto; amount máximo vezes a taxa de câmbio (USD→EGP) estourou em silêncio; o gateway cobrou o valor wrapado (3 EGP) e a plataforma creditou o amount pré-overflow. Limitação: o post no X só nomeia a classe; o detalhe aritmético vem do artigo.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 281. Sem rate limit no e-mail de reset: evidência com poucos pedidos — o impacto é custo e abuso, não flood real

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** O endpoint de reset é um gerador de custo se não houver teto por conta, por IP e por destinatário. A evidência não exige milhões de mensagens: exige demonstrar que o teto não existe (ou é inútil) com um volume pequeno e documentar o risco financeiro. A 264 é rate limit no campo de senha atual da exclusão (step-up). A 051 é rajada contra limite de login. Esta é ausência de limite num envio que gera custo em provedor de e-mail.

**Quando se aplica.** Em forgot-password, convite, verificação e qualquer fluxo que dispare e-mail de um provedor pago.

**Como validar em alvo autorizado ou laboratório.** 1) Com o seu e-mail e a sua conta, faça poucos pedidos sequenciais (o bastante para ver se há bloqueio). 2) Pare no primeiro sinal de limite ou após um número baixo e documentado. 3) No relatório, explique o custo potencial e o abuso (flood da caixa da própria vítima, se a política aceitar), sem executar esse abuso. 4) Não aponte o reset para caixa de terceiros.

**Exemplo hipotético.** Hipótese: POST /forgot-password com o seu e-mail aceita 30 pedidos em um minuto, todos gerando mensagem. Você para nos 30, anexa os IDs de request e descreve o risco de custo — não manda milhões.

**Evidência e critério de sucesso.** Série curta de requests, respostas 200 sem throttle, e a chegada dos e-mails na sua caixa. Sem volume de ataque.

**Armadilha e falso positivo.** Alguns programas listam 'missing rate limit on password reset' como known issue de severidade baixa. Flood real viola a política e vira você o incidente.

**Fonte no X.** [@therceman — 11/10/2023 — post](https://x.com/therceman/status/1712053145826734522)

*Resumo fiel do post:* @therceman: low-hanging fruit de ausência de rate limit em e-mails de saída; exemplo no forgot/reset password, em que um usuário pediria milhões de vezes. Enviar e-mail via terceiro custa dinheiro, então pode ser prejuízo direto.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Sessão, OAuth e ATO

### 201. No Cognito, atributos que o próprio usuário pode reescrever viram ATO e escalada a admin

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** User pools do Cognito expõem atributos padrão (email, email_verified, phone_number_verified) e customizados (custom:role, custom:tenant, custom:isAdmin). Se o app client marca esses atributos como writable pelo usuário, um UpdateUserAttributes autenticado substitui o que o backend deveria tratar como verdade do IdP. A primeira edição falou de verificação de e-mail (058) e de parâmetros que pulam verificação (187), mas não isolou o IdP gerenciado: o usuário autenticado edita o próprio registro no user pool, sem IDOR clássico e sem mexer no JSON de outro ID.

**Quando se aplica.** Alvos que usam Cognito (Hosted UI, Amplify, SDK) e estão no escopo da política de nuvem/IAM do programa. Confirme o user pool antes de testar.

**Como validar em alvo autorizado ou laboratório.** 1) Crie duas contas suas no alvo autorizado. 2) No fluxo de perfil/SDK, inspecione UpdateUserAttributes, AdminUpdateUserAttributes exposto ao cliente, ou o payload do Hosted UI. 3) Tente alterar só os seus atributos: email_verified, phone_number_verified, custom:role, custom:admin, custom:tenantId — um de cada vez, com valor que você controla. 4) Recarregue tokens (refresh ou login novo) e veja se o access/id token reflete o atributo. 5) Não edite o registro de terceiros; o impacto de ATO se demonstra se, ao marcar o próprio e-mail como verificado ou o próprio papel como admin, você passa a ver painéis ou ações privilegiadas da sua conta. 6) Limpe os atributos ao terminar.

**Exemplo hipotético.** Hipótese: o app client deixa custom:role gravável. Você muda o seu de user para admin, pede um token novo e o JWT passa a incluir o claim. A evidência é a diferença entre os dois tokens da mesma conta, não o sequestro de um colega de programa.

**Evidência e critério de sucesso.** Request/response do UpdateUserAttributes na sua conta, os dois JWTs (antes/depois) com o claim alterado, e a ação administrativa que só esse claim libera. Sem isso, é um campo de perfil inofensivo.

**Armadilha e falso positivo.** Alguns atributos writable são deliberados (apelido, locale). Relatar 'consigo mudar o meu nome' não é ATO. Também não trate um laboratório de Cognito fora do escopo como se fosse o programa.

**Fonte no X.** [@izzysecurity — 07/11/2026 — post](https://x.com/izzysecurity/status/2119154807415947668)

*Resumo fiel do post:* @izzysecurity relata que, num programa HackerOne contra uma Fortune 500, o Amazon Cognito permitia que qualquer usuário reescrevesse os próprios atributos — o que levou a tomar a conta de qualquer membro e obter admin.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 207. A defesa de CSRF baseada só num cabeçalho pode ser contornada e fechar ATO

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** O bypass sustentado no artigo não é um header genérico: o front manda JSON com Rfcsrf; o servidor aceita o mesmo update como application/x-www-form-urlencoded sem o header — formato que um <form> HTML cross-site consegue enviar sem preflight. Se o formulário inclui o e-mail da conta, a cadeia até o reset precisa ser demonstrada; CSRF no perfil sozinho não é ATO automático. A 188 é login CSRF em OAuth (vítima loga na conta do atacante). Aqui a vítima já autenticada sofre uma ação (troca de e-mail, acréscimo de OAuth app, geração de token) porque a defesa escolhida — um header — não sobrevive ao browser real.

**Quando se aplica.** Formulários e APIs JSON de mudança de e-mail, senha, sessão ou OAuth linking, no seu laboratório com duas contas suas.

**Como validar em alvo autorizado ou laboratório.** 1) Reproduza a ação sensível com o cabeçalho que o front manda e anote o efeito. 2) Repita sem o cabeçalho, com outro content-type simples, ou a partir de uma página HTML sua (lab) que só faz o POST cross-site usando a sessão da conta-vítima sua. 3) Se a ação passar, faça a cadeia até um impacto de conta (e-mail da conta-vítima vira um endereço seu de laboratório). 4) Não hospede a página de CSRF em domínio de terceiros alheio ao exercício e limpe a conta depois.

**Exemplo hipotético.** Hipótese alinhada ao artigo: o update de perfil em JSON exige Rfcsrf. O mesmo update, sem o header e com Content-Type form-urlencoded, muda o e-mail da conta B (sua) quando B visita um form HTML de laboratório. Só então você tenta o reset nesse e-mail — e declara o limite se a verificação do endereço novo impedir o ATO.

**Evidência e critério de sucesso.** O request sem (ou com) o header, a mudança de estado na conta-vítima que você controla, e o passo que fecha o ATO. Sem mudança de estado, o bypass não existe.

**Armadilha e falso positivo.** SameSite=Lax bloqueia POST cross-site em browsers modernos para muitos cookies; um PoC que só funciona com SameSite=None ou via get precisa ser descrito com essa condição. Não chame de ATO um CSRF que só altera um preferência cosmética.

**Fonte no X.** [@bugbountywizard — 28/10/2026 — post](https://x.com/bugbountywizard/status/2115294214229729301)

*Resumo fiel do post:* @bugbountywizard aponta o write-up de Duckeg97 (Ahmed Mamdouh, collab Alharbe0). Corroboração no artigo (medium.com/@duckeg97): o update de perfil em JSON levava o header Rfcsrf; ao remover o header e mudar o Content-Type para application/x-www-form-urlencoded o servidor aceitou a mudança (incluindo e-mail) a partir de um form HTML. O autor enfatiza que CSRF no perfil só vira ATO se a troca de e-mail e o reset fecharem a cadeia.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 208. Um único request de mudança de estado sem proteção CSRF ainda basta para ATO — o caso Yahoo ilustra o clássico com impacto

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** CSRF clássico não precisa de header bypass (207): basta um endpoint que muda e-mail, senha, telefone ou um fator de recuperação e aceita o cookie de sessão em um POST ou GET cross-site, sem token, sem SameSite efetivo e sem checagem de Origin. O impacto deixa de ser 'a vítima clica sem querer' e vira 'eu assumo a conta'. Hunters tratam CSRF como low por hábito. Esta ficha isola a decisão de ir até o request que transfere o controle da conta — distinto de 207 (contornar um header) e de 188 (login CSRF).

**Quando se aplica.** Fluxos de e-mail, telefone, senha, recovery codes e 'connected apps' em alvos antigos ou com cookies sem SameSite, sempre com contas suas.

**Como validar em alvo autorizado ou laboratório.** 1) Liste as ações que, se feitas pela vítima logada, entregam a conta a você (trocar e-mail para o seu, adicionar um OAuth app seu, emitir um recovery code). 2) Tente cada uma a partir de uma página de laboratório, sem token CSRF. 3) Complete o passo seguinte (reset, login pelo e-mail novo) só na conta-vítima que você criou. 4) Grave a cadeia inteira; um CSRF órfão sem o passo de ATO deve ser reportado com a gravidade do que ele realmente muda.

**Exemplo hipotético.** Hipótese: POST /settings/email?new=seu-lab@exemplo sem token troca o e-mail da conta B (sua) quando B visita a sua página de laboratório. Você confirma o e-mail novo e passa a autenticar como B.

**Evidência e critério de sucesso.** Página CSRF de laboratório, request disparado, mudança do fator de recuperação e o login subsequente na conta B. A triagem precisa ver os dois hops.

**Armadilha e falso positivo.** Relatos clássicos de programas grandes não se repetem automaticamente no alvo de hoje. Reproduza no programa atual. GET que só redireciona sem mutar estado não é CSRF.

**Fonte no X.** [@intigriti — 17/10/2026 — post](https://x.com/intigriti/status/2111383475982852117)

*Resumo fiel do post:* @intigriti resume um write-up: CSRF leva a account takeover no Yahoo; um request de mudança de estado desprotegido foi o suficiente para tomar a conta por completo. Trata como exemplo clássico que ainda vale pelo impacto.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 209. Integração de terceiros (Featurebase e afins) pode virar um ATO que atravessa vários programas

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Conectores de changelog/feedback (Featurebase e similares) são um IdP paralelo: a sessão do widget não é a sessão do produto, mas o produto trata o usuário do widget como o mesmo sujeito. Sem o mecanismo interno do artigo (403), a decisão metodológica que o card sustenta é testar o conector como superfície própria e só nos hosts que cada política incluir — um bug ali se multiplica pelos programas que embarcam o mesmo SaaS. Não é o OAuth do alvo (188–189) nem um IDOR interno: o bug mora no conector. A decisão metodológica é testar a integração como superfície própria, e só nos hosts que cada política incluir.

**Quando se aplica.** O produto no escopo embute Featurebase (ou similar) visível em /changelog, /feedback ou um script de terceiro, e a política não exclui expressamente esse processador — ou o processador tem programa próprio.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique o widget e o fluxo de identidade (JWT no iframe, HMAC na URL, SSO). 2) Crie contas suas no alvo A e examine o token que o alvo emite para o widget: alg, aud, sub, expiry, se o e-mail vem sem verificar. 3) Se a chave ou o token parecerem fracos, limite o PoC à sua conta e ao host autorizado. 4) Só mencione 'múltiplos programas' se você confirmar o mesmo conector em outro alvo também autorizado — sem testar programas que você não tem permissão. 5) Reporte a cada programa o impacto local; não use um bug para pular de tenant sem autorização.

**Exemplo hipotético.** Hipótese: o alvo A embute Featurebase com um JWT HS256 cujo segredo vaza no JavaScript do próprio A. Você forja um JWT para o seu usuário de laboratório e entra no widget como ele. Se o alvo B, também no seu escopo, usa o mesmo padrão, você documenta a repetição sem atravessar dados de clientes reais.

**Evidência e critério de sucesso.** Token original (sua conta), o que foi alterado, a sessão no widget e o limite de tenant. Sem sessão no widget, é só um JWT decorativo.

**Armadilha e falso positivo.** Muitos programas declaram o SaaS de suporte como terceiros fora de escopo. Leia a política. Não ataque o tenant de Featurebase de outro cliente.

**Fonte no X.** [@bugbountywizard — 05/11/2026 — post](https://x.com/bugbountywizard/status/2118382955831914866)

*Resumo fiel do post:* @bugbountywizard aponta o write-up 'Account Takeover Across Multiple Programs via Featurebase Integration'. O card do X descreve 'an account takeover vulnerability in a third-party provider widely used by many bug bounty programs'. Limitação: o artigo em infosecwriteups.com devolveu 403/Cloudflare nesta execução; não corroboramos o mecanismo interno (JWT, SSO ou HMAC). Sustentamos só a tese visível: o ATO mora no conector de terceiros compartilhado por vários programas.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 210. Telefone desvinculado + troca de e-mail sem reautenticação entrega a conta

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Uma verificação por telefone só autoriza a troca de e-mail se o número já estiver vinculado e verificado naquela conta. O artigo mostra o contrário: o cliente manda identifier/identifier_type=phoneNumber num GraphQL de verificação e o backend aceita um número que nunca pertenceu à sessão autenticada. O código OTP prova posse do número; não prova autorização sobre a conta. A 058 cobre troca de e-mail sem verificar o endereço novo. Aqui o buraco é autorização entre fatores: o telefone deixa de ser âncora e o e-mail muda no mesmo encadeamento, mesmo que o e-mail novo seja verificado.

**Quando se aplica.** Perfil com telefone e e-mail editáveis, fluxos 'remover telefone' e 'alterar e-mail', com duas contas suas.

**Como validar em alvo autorizado ou laboratório.** 1) Na conta B (sua), inicie a troca de e-mail e intercepte as operações GraphQL (ou REST equivalentes) de envio de código e de update. 2) No SendVerificationCode, troque o identifier por um telefone seu que NÃO está vinculado a B. 3) Se o código chegar nesse número, complete UpdateUserEmailWithVerificationCode usando o mesmo identifier não vinculado e um e-mail seu novo. 4) Só então tente o reset nesse e-mail. 5) Não use números de terceiros.

**Exemplo hipotético.** Hipótese: B tem e-mail e telefone próprios. Você pede o código para um segundo número seu, jamais ligado a B; o backend envia e aceita esse código para gravar attacker-lab@exemplo como e-mail de B.

**Evidência e critério de sucesso.** Os dois requests (unbind + change), as respostas, e o login via reset no e-mail novo. A cadeia completa é o ATO; um unbind isolado é no máximo medium, declare isso.

**Armadilha e falso positivo.** Não use o telefone de terceiros nem serviços de SMS alheios. Números temporários podem violar a política. Prefira números de laboratório do próprio programa.

**Fonte no X.** [@bugbountywizard — 13/10/2026 — post](https://x.com/bugbountywizard/status/2109848611681083717)

*Resumo fiel do post:* @bugbountywizard aponta o write-up de O. Mohmed Ascii / @0xmorv. Corroboração no artigo (medium.com/@0xmorv): as operações GraphQL SendVerificationCode e UpdateUserEmailWithVerificationCode aceitaram um telefone que não estava vinculado à conta como identifier para autorizar a troca de e-mail — não se trata de 'desvincular e depois trocar', e sim de o backend não exigir que o identificador pertença à conta autenticada.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 211. O bypass de OTP no cadastro não é o mesmo bug do OTP no reset — teste o onboarding

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** O controle de posse no cadastro é independente do controle no reset. O artigo sustenta que foi possível criar a conta sem um OTP válido; não descreve se o servidor aceitou um passo pulado, um flag no cliente ou um código reusado. A decisão metodológica é testar o finalize do onboarding como se a verificação pudesse ser só no front — e parar no fato observado, sem inventar o truque que o autor omitiu. A 057 é OTP vazando no JSON de um fluxo já existente (em geral reset). Esta ficha pede explicitamente o onboarding: criar conta, não recuperar.

**Quando se aplica.** Cadastros com verificação de telefone ou e-mail antes de emitir sessão, no seu próprio número/e-mail de laboratório.

**Como validar em alvo autorizado ou laboratório.** 1) Inicie o cadastro com um identificador seu. 2) Tente concluir o passo seguinte sem informar o OTP, com um OTP deliberadamente errado, ou pulando a tela no cliente (desabilitar o JS que bloqueia o botão, replay do request de finalize). 3) Não faça força bruta do código. 4) Se a conta for criada, documente exatamente o que o servidor aceitou — e não um método que o artigo não descreveu.

**Exemplo hipotético.** Hipótese: o front exige o OTP, mas o POST de finalize da sua tentativa, enviado sem o código ou com um código errado, ainda cria a sessão. Você reporta esse fato observado, sem especular um flag interno que não viu.

**Evidência e critério de sucesso.** O request que deveria exigir o OTP, o que foi enviado no lugar, e a sessão/conta criada. Sem conta criada, não chame de bypass.

**Armadilha e falso positivo.** Adivinhar OTP por enumeração é, na prática, ataque ao limite — a maioria dos programas proíbe. Prefira lógica (flag, código ecoado, código reusado) a adivinhação.

**Fonte no X.** [@bugbountywizard — 18/10/2026 — post](https://x.com/bugbountywizard/status/2111840302545940914)

*Resumo fiel do post:* @bugbountywizard aponta o write-up de Falgun Sondagar. Corroboração no artigo (medium.com/@Falgun_Sondagar): o autor confirma bypass do passo de OTP na criação de conta da plataforma internacional da Mahindra e relata o caminho de disclosure (silêncio da empresa, escalada ao CERT-In). Limitação explícita: o artigo omite o método técnico de propósito; não inventamos um truque (flag verified, código no JSON, etc.). Sustentamos só que o finalize do cadastro não exigiu OTP válido no servidor.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 251. Não reporte o open redirect na hora: veja se o callback de um login de terceiros vaza o auth code

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Open redirect sozinho é muitas vezes low ou OOS. O mesmo parâmetro no redirect_uri/callback de OAuth transforma o desvio em interceptação do código — impacto de ATO, próximo da 202 (deeplink) mas no fluxo web. A 230 avisou que um ATO pode ser duplicated ao OR original. Esta é a decisão anterior: fechar o salto antes do primeiro envio.

**Quando se aplica.** Você tem um OR no wildcard e o app oferece 'entrar com Google/GitHub/etc.' no escopo.

**Como validar em alvo autorizado ou laboratório.** 1) Documente o OR com o seu canário (sem enviar ainda). 2) Localize o login de terceiros e os parâmetros redirect_uri, next, callback, returnTo. 3) Coloque o destino do OR ali e complete o login com a SUA conta. 4) Se o code aparecer no seu canário, troque-o pelo token só da sua conta. 5) Relate a cadeia, não só o redirect.

**Exemplo hipotético.** Hipótese: /out?url= aceita https://canario.hunter. Você coloca esse destino no redirect_uri do OAuth do app, faz login na sua conta e o canário recebe ?code=.

**Evidência e critério de sucesso.** O hit no canário com o code da sua sessão e, se possível, a troca por token da sua conta. Sem o code, volte a tratar como OR simples e leia a política (muitos pagam pouco ou nada).

**Armadilha e falso positivo.** Não intercepte códigos de terceiros. Alguns IdPs validam o redirect_uri contra allow-list — nesse caso o salto não existe.

**Fonte no X.** [@therceman — 13/05/2023 — post](https://x.com/therceman/status/1657467731367583748)

*Resumo fiel do post:* @therceman recomenda não reportar um open redirect imediatamente; procurar um endpoint de login com serviços de terceiros e tentar usar o open redirect no parâmetro de callback. Se funcionar, o auth code vaza para o domínio externo.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 257. No reset de senha, tente fazer o aviso ir também para um e-mail seu — manipulação de parâmetro ou CRLF no campo

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Alguns backends aceitam email=vítima&email=voce, email=vítima,voce ou um %0d%0a no cabeçalho gerado a partir do campo. A vítima recebe o fluxo normal; você recebe uma cópia do link ou do token. Não é o Host header (056) nem a troca do e-mail da conta (058/210). O mecanismo é duplicar o destinatário da mensagem de reset, não alterar a âncora da conta.

**Quando se aplica.** Fluxos de reset no escopo, usando só endereços que você controla (duas caixas suas, nunca a de terceiros).

**Como validar em alvo autorizado ou laboratório.** 1) Dispare o reset da conta B para o e-mail legítimo de B (seu). 2) Repita adicionando um segundo parâmetro/valor com outro e-mail seu, ou um CRLF simples rumo a um cabeçalho extra visível no que você recebe (não faça SMTP smuggling agressivo). 3) Se a segunda caixa receber o link, use-o só na conta B que você criou. 4) Relate o campo e o segundo destinatário.

**Exemplo hipotético.** Hipótese: email=b@lab&email=copia@lab faz as duas caixas suas receberem o mesmo link de reset da conta B.

**Evidência e critério de sucesso.** As duas mensagens recebidas (redigidas) e o request. Sem o segundo e-mail, o teste falhou — não force variações de evasão.

**Armadilha e falso positivo.** CRLF para injetar destinatários em sistemas reais pode ser visto como abuso de e-mail. Fique nos seus endereços e pare no primeiro sucesso. Não ataque a caixa de outra pessoa.

**Fonte no X.** [@therceman — 19/06/2025 — post](https://x.com/therceman/status/1935796384810385421)

*Resumo fiel do post:* @therceman sugere tentar enviar múltiplos e-mails (um à vítima e outro ao atacante) na página de password reset, via manipulação de parâmetro ou injeção CRLF no campo de e-mail.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 261. Cadeia session fixation + XSS sem autenticação: você planta um token e espera a vítima autenticar nele

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Fixation clássica entrega à vítima um identificador que você já conhece. O XSS não autenticado (página de login, erro, marketing na mesma origem) é a caneta que escreve esse identificador no browser dela. Quando ela loga, o servidor promove o identificador que você já observa. Não é XSS stored genérico nem o CSRF de e-mail (207/208): o XSS não rouba o cookie HttpOnly — ele escreve o token que você escolheu.

**Quando se aplica.** Você tem um XSS na origem do login (sem precisar de sessão) e o app aceita um token/session id previsível ou reciclável, no seu laboratório com duas contas/browsers seus.

**Como validar em alvo autorizado ou laboratório.** 1) No browser A (atacante-lab), obtenha um identificador de sessão pré-login se o app emitir um. 2) Via XSS no browser B (vítima-lab, sua segunda sessão), grave esse identificador onde o app lê (cookie não HttpOnly, localStorage). 3) Complete o login no browser B. 4) Veja se o browser A passou a estar autenticado como B. 5) Sem XSS de terceiros e sem cron contra usuários reais.

**Exemplo hipotético.** Hipótese: a página de /login reflete um XSS. Você planta o session id do browser A no localStorage do browser B, faz login como seu usuário B e o browser A herda a sessão.

**Evidência e critério de sucesso.** Os dois browsers, o identificador plantado e a sessão promovida. Sem o login da vítima-lab, é só XSS.

**Armadilha e falso positivo.** A parte 'cron pingando até alguém logar' em produção seria espera sobre usuários reais — não faça isso. Demonstre com as suas duas sessões. Não evada HttpOnly.

**Fonte no X.** [@therceman — 17/10/2023 — post](https://x.com/therceman/status/1714349702609600714)

*Resumo fiel do post:* @therceman descreve ATO por cadeia: session fixation + XSS sem autenticação — obter um token válido porém expirado/ainda não autenticado, gravá-lo em session/storage via XSS, deixar um cron pingando um endpoint com esse token, esperar a vítima autenticar usando o token, e receber o sinal de ATO.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 271. Assinar o JWT não basta se o servidor ainda aceita alg=none

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Um token 'assinado' cujo header pode ser trocado para alg=none (ou None/NONE) e cuja assinatura é esvaziada vira afirmação sem criptografia. O servidor que respeita o alg do header em vez de uma allowlist fixa valida o vazio como sucesso. Não havia ficha só de alg=none nas 001–266 (SAML wrapping é 189; JWT genérico aparece em outros contextos). A hipótese aqui é estreita: o verificador honra none.

**Quando se aplica.** Em APIs que mandam JWT em cookie, Authorization ou body, sobretudo se o header é visível e o código do app não fixa o algoritmo.

**Como validar em alvo autorizado ou laboratório.** 1) Com o token da sua conta, identifique o header e o alg atual. 2) Em laboratório, gere uma cópia com alg=none (e variações de caixa) e assinatura vazia, sem inventar claims de outro usuário no primeiro passo. 3) Se o servidor aceitar o token da sua própria conta assim, isso já é evidência do verificador quebrado. 4) Só então avalie, com contas que você controla, se uma claim como sub pode ser trocada. A imagem do tweet não foi transcrita.

**Exemplo hipotético.** Hipótese: Authorization: Bearer <seu JWT>. A cópia com header alg=none e payload igual é aceita em GET /me e devolve o mesmo perfil. Isso prova que a assinatura não está sendo exigida.

**Evidência e critério de sucesso.** Request com o JWT original, request com alg=none da sua conta, e a resposta autenticada. Sem forjar sessão de terceiros.

**Armadilha e falso positivo.** Muitos servers rejeitam none de propósito; um 401 não é achado. Não trate 'JWT sem kid' como esta classe. Detalhes visuais do card não entram nesta ficha.

**Fonte no X.** [@intigriti — 13/02/2020 — post](https://x.com/intigriti/status/1227956931454783489)

*Resumo fiel do post:* @intigriti alerta: você está assinando os JWT? Ótimo... a menos que alguém consiga mudar o algoritmo de assinatura para none. Cita @yassineaboukir. Há imagem/card no post; o texto visível sustenta só a tese alg=none.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 280. Logout, reset de senha, novo login e ativação de 2FA deveriam quebrar ou regenerar sessão — teste os quatro

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Sessão é um conjunto de momentos, não um cookie único. Se qualquer um desses quatro eventos deixa a sessão antiga intacta, um token roubado ou uma sessão em outro dispositivo sobrevive ao que o usuário acredita ter sido um corte. A 184 combina e-mail sem verificação + sessão que não morre no pré-ATO. Aqui o post isolou quatro eventos de ciclo de vida, inclusive 2FA que não reautentica sessões irmãs. Não é o mesmo recorte.

**Quando se aplica.** Em apps com logout, forgot-password, login e painel de 2FA — especialmente se houver lista de 'sessões ativas'.

**Como validar em alvo autorizado ou laboratório.** 1) Abra duas sessões da sua conta (dois browsers ou profiles). 2) Em A, faça logout e veja se o request autenticado em B ainda passa. 3) Repita o desenho para reset de senha (a sessão pré-reset sobrevive?). 4) Compare o token antes e depois de um login fresco. 5) Ative 2FA em A e veja se B continua sem desafio. 6) Só as suas sessões.

**Exemplo hipotético.** Hipótese: você troca a senha da conta A; o cookie antigo no segundo browser ainda acessa /me e o painel de billing. Isso é sessão que sobreviveu ao reset, um dos quatro casos do post.

**Evidência e critério de sucesso.** Timestamps e tokens (mascarados) antes/depois de cada evento, nas duas sessões suas. Sem manter acesso a conta alheia.

**Armadilha e falso positivo.** Algumas políticas pagam pouco por 'logout não mata cookie' isolado; descreva o impacto (token persistente após reset ou 2FA). Não peça ao usuário vítima para clicar em nada.

**Fonte no X.** [@therceman — 11/10/2023 — post](https://x.com/therceman/status/1712056989633630716)

*Resumo fiel do post:* @therceman lista 'Failed to invalidate session': depois do logout a sessão segue ativa; depois do reset de senha a sessão segue ativa; no login o token não é regenerado; ao ativar 2FA, as outras sessões não são pedidas o código.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 283. CSRF: o POST com body que vira GET na query — e o override _method=POST

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Defesas de CSRF que só olham o verbo, ou que só exigem token em POST com body, falham se o framework aceita o mesmo handler via GET ou via override _method. Um link ou uma imagem autenticada dispara a ação. A 207 é CSRF por remover cabeçalho e rebaixar Content-Type para form-urlencoded. A 030 troca método em IDOR. Esta combina a conversão POST→GET e o parâmetro _method nomeado no post.

**Quando se aplica.** Em ações de estado (preferência, convite, exclusão, troca de e-mail) protegidas na aparência por POST+token.

**Como validar em alvo autorizado ou laboratório.** 1) Pegue um POST da sua conta (de preferência ação reversível: idioma, newsletter). 2) Repita como GET com os campos na query, sem o token CSRF. 3) Se 405, tente o mesmo GET/POST com _method=POST|PUT|PATCH. 4) Confirme a mudança de estado na sua conta. 5) Não use o exemplo /users/delete contra conta alheia nem como primeiro teste destrutivo.

**Exemplo hipotético.** Hipótese: POST /settings/newsletter com csrf e body vira GET /settings/newsletter?opt_in=false sem token e desliga o opt-in da sua conta. Ou GET /settings/newsletter?opt_in=false&_method=POST faz o mesmo.

**Evidência e critério de sucesso.** Request original, request convertido, e o estado antes/depois na sua conta. Sem CSRF contra terceiros.

**Armadilha e falso positivo.** Muitos apps rejeitam GET para mutação; um 404/405 não é achado. O path /users/delete do tweet é ilustrativo — não é convite para apagar usuários.

**Fonte no X.** [@therceman — 07/10/2023 — post](https://x.com/therceman/status/1710765899857232141)

*Resumo fiel do post:* @therceman: há chance de CSRF ao mudar um POST com parâmetros no body para um GET com os mesmos parâmetros na query. Além disso, tente adicionar _method=POST (ou PUT/PATCH) na query. Exemplo no post: /users/delete?user_id=5&_method=POST.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## XSS e cliente

### 212. Stored XSS no nome da loja que alimenta um alerta administrativo atinge um viewer privilegiado

**Categoria:** XSS e cliente

**Princípio e por que importa.** No artigo, o sink é explícito: um componente Rails que faz .html_safe na mensagem de alerta, alimentado por um flash de falha de exclusão em lote que interpola o nome da loja sem a convenção I18n *_html (que escaparia sozinha). A fonte é um campo editável por admin de menor privilégio; o viewer é outro admin, quando a operação destrutiva falha. Não é XSS stored genérico de perfil público. Sem o viewer privilegiado, um alert(1) no próprio painel é self-XSS ou XSS de tenant. Com o alerta admin, a mesma string vira impacto de sessão administrativa — desde que você consiga fazer o admin-lab ver o alerta, não um admin real alheio.

**Quando se aplica.** Marketplaces, SaaS multi-loja e painéis em que o nome da loja é editável e existe um centro de notificações administrativo no escopo, com conta admin de laboratório se o programa fornecer.

**Como validar em alvo autorizado ou laboratório.** 1) Com um papel que possa editar o nome da loja (de preferência o de menor privilégio que o programa oferecer), grave um canário inofensivo no nome. 2) Dispare uma exclusão em lote que o produto recuse pelo menos para essa loja (loja padrão, última loja, etc.). 3) Observe o alerta/flash de falha no admin de laboratório. 4) Se o canário executar, descreva o viewer privilegiado e remova o nome.

**Exemplo hipotético.** Hipótese: você altera o nome da sua loja de laboratório; o painel /admin/alerts renderiza o nome sem escape e o seu canário executa na sessão do admin que o programa lhe deu.

**Evidência e critério de sucesso.** Fonte (campo do nome), sink (HTML do alerta), o efeito mínimo no admin-lab e o papel da vítima. Sem execução no viewer privilegiado, volte a tratar como stored XSS comum.

**Armadilha e falso positivo.** Não tente 'chamar a atenção' de um admin de produção com payload barulhento. Se o programa não oferece admin de teste, relate o stored no seu viewer e explique o sink potencial sem forçar o contato.

**Fonte no X.** [@bugbountywizard — 17/10/2026 — post](https://x.com/bugbountywizard/status/2111349155113410618)

*Resumo fiel do post:* @bugbountywizard aponta o write-up de Zyad Atef. Corroboração no artigo (medium.com/@zyadatef2462003): num admin Rails, o componente de alerta renderiza @message.html_safe; a única trilha que o alimenta é o flash de falha de bulk store-destroy, que interpola o nome da loja por uma chave I18n sem sufixo _html (não escapa) e junta com HTML cru. Um admin de menor confiança que edita o nome atinge um admin de maior confiança quando a exclusão em lote falha.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 221. No checkout, a segunda linha do endereço é um sink clássico de XSS cego (etiqueta, ERP, transportadora)

**Categoria:** XSS e cliente

**Princípio e por que importa.** Address line 2, 'complemento' e 'reference' viajam para impressão de etiqueta, PDFs de packing slip, ERPs e painéis da transportadora — viewers que você não vê no browser do cliente. É XSS cego de verdade, não o stored no próprio perfil. XSS stored genérico e PDF XSS (já isolado) não descrevem este campo de negócio. A decisão é plantar um canário seu no fluxo de pedido real, com compra mínima ou sandbox, e esperar o viewer de backoffice.

**Quando se aplica.** E-commerces no escopo em que você pode criar um pedido de valor mínimo, cancelável, com endereço seu ou de laboratório do programa.

**Como validar em alvo autorizado ou laboratório.** 1) Crie o pedido com dados seus. 2) No address line 2 (e só aí, para isolar o sink), coloque um canário BXSS que chame um colaborator seu — não um payload destrutivo. 3) Conclua ou cancele o pedido conforme a política (não gere custo real irrecuperável). 4) Se o canário disparar, o viewer (admin, ERP, transportadora) renderizou HTML. 5) Relate o sink e o horário do hit; não persiga o funcionário que abriu.

**Exemplo hipotético.** Hipótese: o complemento 'Apto 12' vira, no seu pedido de laboratório, um canário. Horas depois o seu colaborator registra um hit com User-Agent de um painel interno. Você não tenta pivotar para esse painel se ele estiver fora do escopo: o finding é o BXSS no fluxo de pedido.

**Evidência e critério de sucesso.** O pedido seu, o campo, o hit no canário (headers) e, se visível, o PDF/etiqueta. Sem hit, o campo pode ainda ser sink — declare que não houve execução observada.

**Armadilha e falso positivo.** Não use endereço de terceiros. Pedidos reais que disparam logística cara podem ser abuso; prefira sandbox. Se a transportadora está fora de escopo, o impacto ainda é válido como 'dado sai para um renderer HTML', mas não ataque o domínio dela.

**Fonte no X.** [@NahamSec — 17/04/2018 — post](https://x.com/NahamSec/status/986296664452296704)

*Resumo fiel do post:* @NahamSec recomenda: se você for fazer um pedido para testar o fluxo de um e-commerce, deixe um payload de BXSS na segunda linha do endereço, para uma possível surpresa.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 252. O nome do arquivo enviado também é sink de XSS — em sistemas Unix o filename pode carregar HTML

**Categoria:** XSS e cliente

**Princípio e por que importa.** Filtros de upload olham extensão e conteúdo e esquecem o Content-Disposition / a listagem que ecoa o filename. Um nome com markup executa na página de 'meus arquivos' ou no painel admin que lista o anexo. A 074 falava de traversal no filename. A 221 é BXSS no endereço. Aqui o vetor é o próprio nome do arquivo como HTML.

**Quando se aplica.** Uploads que depois renderizam o nome em HTML (lista de anexos, e-mail interno, admin).

**Como validar em alvo autorizado ou laboratório.** 1) Envie um arquivo inócuo (CSV/imagem sua). 2) No proxy, altere só o filename para um canário textual que o HTML interpretaria (sem payload destrutivo). 3) Abra a listagem na sua conta e, se existir, no admin-lab. 4) Remova o arquivo depois.

**Exemplo hipotético.** Hipótese: a lista /files mostra o nome cru. Você envia relatorio.csv com um filename canário e o navegador do seu usuário executa o markup na origem do app.

**Evidência e critério de sucesso.** O filename enviado, o HTML da listagem e o efeito mínimo. Sem execução, pode ser só um nome estranho — não reporte como XSS.

**Armadilha e falso positivo.** Alguns SOs/clientes recusam caracteres. Não use isso para escrever paths de sistema (isso é a 074). Não recomendamos evasão de WAF no nome.

**Fonte no X.** [@therceman — 15/10/2023 — post](https://x.com/therceman/status/1713577368688771520)

*Resumo fiel do post:* @therceman recomenda testar XSS em arquivos enviados: filenames podem conter tags HTML em sistemas Unix; em geral é preciso editar o nome manualmente no upload (por exemplo no Burp). Dá o exemplo de um CSV cujo nome contém uma tag img com onerror.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 255. phpinfo exposto entrega configuração e, encadeado a um XSS seu, pode servir de peça para ATO — relate os dois elos

**Categoria:** XSS e cliente

**Princípio e por que importa.** phpinfo() não é só fingerprint de versão: pode ecoar variáveis de ambiente, paths e, em setups ruins, pedaços de cookie. Sozinho já é info disclosure. Com um XSS na mesma origem (o seu canário), o script lê o que a página expôs naquela origem. Distinto de um XSS isolado e de um listing (254): o artefato é uma página de diagnóstico encadeável.

**Quando se aplica.** Você encontra /phpinfo.php, /info.php ou similar no wildcard, e — só se existir — um XSS na mesma origem.

**Como validar em alvo autorizado ou laboratório.** 1) Abra o phpinfo com um request pontual e recorte o que é segredo (sem colar o HTML inteiro no relatório). 2) Peça a remoção da página. 3) Só fale em cadeia com XSS se você tiver um XSS seu na mesma origem e demonstrar a leitura de um dado seu (canário), não o cookie de terceiros. 4) Limpe.

**Exemplo hipotético.** Hipótese: /info.php lista uma variável com um token da sua sessão de teste. Um stored XSS seu na mesma origem lê esse token. Você demonstra os dois elos com dados seus.

**Evidência e critério de sucesso.** A URL do phpinfo, o recorte redigido, e o XSS (se houver) na mesma origem. Sem o segundo elo, reporte só a exposição.

**Armadilha e falso positivo.** Não transforme isso em roubo de sessão alheia. Muitos programas pagam phpinfo sozinho como low; não infle para ATO sem a cadeia.

**Fonte no X.** [@therceman — 25/06/2025 — post](https://x.com/therceman/status/1937936465138217268)

*Resumo fiel do post:* @therceman observa que uma página phpinfo exposta revela desde segredos de configuração até cookies de sessão de usuário; encadeada a XSS, isso pode levar a account takeover.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 285. Inventário de terminadores de linha (%0A, %0D, NEL, LS, PS) para XSS e CRLF

**Categoria:** XSS e cliente

**Princípio e por que importa.** Filtros que só bloqueiam %0d%0a deixam passar outros separadores Unicode ou bytes de controle que o parser HTTP, o header injector ou o JavaScript ainda tratam como quebra de linha. O valor do post é a lista, para teste autorizado de reflexão e de injeção de cabeçalho. Não é 'mais um encoding XSS': é um inventário explícito de terminadores, inclusive NEL, LS e PS, para duas classes (XSS e CRLF).

**Quando se aplica.** Quando um input seu volta em cabeçalho (Location, Set-Cookie, Link) ou em contexto JavaScript/HTML que reage a quebra de linha.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique o sink (header vs corpo). 2) Teste, um a um, os terminadores do post no valor que você controla. 3) Em header, evidência mínima é um cabeçalho extra inofensivo (p.ex. um X-Canary) na resposta da sua sessão — não SMTP, não envenenar cookie de terceiros. 4) Em XSS, mostre a quebra de contexto no HTML da sua conta.

**Exemplo hipotético.** Hipótese: o parâmetro next é copiado para Location. %0d%0a é filtrado, mas %E2%80%A8 (LS) quebra o header e você observa um X-Canary refletido na resposta do seu request.

**Evidência e critério de sucesso.** O byte ou sequência usada, o header/corpo resultante e o canário. Sem abuso de e-mail nem de sessão alheia.

**Armadilha e falso positivo.** Alguns proxies normalizam essas sequências; falta de efeito não é 'bypass que falhou', é parser diferente. Não use a lista para montar cabeçalhos de ataque a terceiros.

**Fonte no X.** [@therceman — 14/10/2023 — post](https://x.com/therceman/status/1713147697782251546)

*Resumo fiel do post:* @therceman lista terminadores de linha para XSS e CRLF injection: LF %0A, VT %0B, FF %0C, CR %0D, CR+LF %0D%0A, NEL %C2%85, LS %E2%80%A8 e PS %E2%80%A9.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 286. Um '#' na query pode interromper a URL-encode e soltar markup no href

**Categoria:** XSS e cliente

**Princípio e por que importa.** O fragmento (#) não é enviado ao servidor, mas se o encoder trata o valor depois de uma interpretação de URL, tudo após # pode escapar da percent-encode e cair cru no HTML. O href fecha no # e o restante vira markup irmão. Distinto de open redirect e de encoding genérico: o post documenta a interação específica entre URL-encode obrigatória e o caractere # que a desliga a partir daquele ponto.

**Quando se aplica.** Em parâmetros refletidos dentro de href, src ou Location gerados a partir da query string, quando < e aspas aparecem encoded.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme que o seu input normal sai percent-encoded no href. 2) Insira %23 no meio do valor e observe se o que vem depois permanece literal no HTML. 3) Use um canário visível (um elemento inofensivo ou o SVG do post só no seu laboratório). 4) Não dispare o canário contra outros usuários.

**Exemplo hipotético.** Hipótese: ?go=qwe%23"><i>canary</i> produz <a href="/qwe#"></a><i>canary</i> no HTML da página que você pediu. Isso demonstra a quebra da encode; o impacto depende do contexto (self-XSS vs stored).

**Evidência e critério de sucesso.** Dois HTML lado a lado: sem # (tudo encoded) e com # (markup solto). Sem vítima.

**Armadilha e falso positivo.** Se o # for encoded como %23 e permanecer encoded, o caso do post não se reproduziu. alert() no tweet é ilustração; prefira canário e evidência mínima.

**Fonte no X.** [@therceman — 04/10/2023 — post](https://x.com/therceman/status/1709612705412260080)

*Resumo fiel do post:* @therceman descreve um caso raro: o app fazia URL-encode de todos os símbolos da query; ?go=qwe'"<x virava href com %27%22%3Cx. Inserir # (%23) quebrou a encoding: ?go=qwe%23"><svg/onload=alert(1)> passou a produzir <a href="/qwe#"> seguido do SVG.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 290. HTML avaliado fora do DOM (innerHTML ou .html()) ainda pode disparar XSS via img

**Categoria:** XSS e cliente

**Princípio e por que importa.** Parte dos sanitizers e CSPs mentais do hunter assume 'se não está no document, não corre'. APIs que parseiam HTML em um fragmento solto ainda avaliam certos elementos (o post cita img) durante o parse ou o assignment. A tese do DOM desconectado aparece neste texto com orientação de busca (.innerHTML / .html(). Não dependemos de outro tweet só com imagem.

**Quando se aplica.** Em SPAs e painéis que constroem HTML em memória (toasts, markdown, preview) a partir de um campo que você controla.

**Como validar em alvo autorizado ou laboratório.** 1) No JS do alvo autorizado, busque .innerHTML e .html( como o post sugere. 2) Veja se o resultado é inserido no document ou só avaliado. 3) Com um canário em img (src no seu laboratório, sem roubar sessão), teste se o fetch ou o evento dispara mesmo no fragmento. 4) Evidência mínima na sua conta.

**Exemplo hipotético.** Hipótese: um preview de comentário faz .innerHTML = texto na sua sessão, sem append imediato. Um <img src=canário> gera o request ao canário. Isso confirma avaliação fora do document visível.

**Evidência e critério de sucesso.** O sink encontrado no JS, o input seu e o hit do canário ou o evento observado. Sem payload de sessão alheia.

**Armadilha e falso positivo.** Nem todo innerHTML em fragmento dispara img; browsers mudam. Não inventamos outros tags além do img que o post nomeia.

**Fonte no X.** [@therceman — 24/09/2023 — post](https://x.com/therceman/status/1705862114571591712)

*Resumo fiel do post:* @therceman: é possível executar XSS fora do DOM. Mesmo com o DOM desconectado (HTML não inserido diretamente no document), HTML avaliado pode disparar o payload via tag img. Inspecione o código em busca de sinks: pesquise .innerHTML ou .html(.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 291. Input hidden não é sink morto: o post afirma que XSS ainda pode disparar ali

**Categoria:** XSS e cliente

**Princípio e por que importa.** Filtros e hunters costumam ignorar type=hidden porque o usuário não 'vê' o valor. Se o valor é refletido no HTML e o contexto permite quebra de atributo ou ativação sem interação visível, o sink existe. O texto sustenta a existência do caso, não um PoC específico. Não descrevemos accesskey, autofocus ou form tricks que a imagem talvez mostre: só a decisão de não descartar o hidden input como sink.

**Quando se aplica.** Quando um campo que você controla (nome, tracking, CSRF refletido, hidden de wizard) reaparece num input type=hidden.

**Como validar em alvo autorizado ou laboratório.** 1) Localize a reflexão no hidden. 2) Veja se aspas e tags saem literais no atributo value ou se quebram o tag. 3) Teste, no laboratório, se há caminho de ativação documentado no próprio HTML (sem inventar o da imagem). 4) Se só houver reflexão sem execução, reporte com a gravidade que a política der a HTML injection, não a XSS stored inventada.

**Exemplo hipotético.** Hipótese: o parâmetro ref volta em <input type=hidden name=ref value='SEU_VALOR'>. Se aspas não são encoded, o atributo quebra; a execução depende de um vetor real no restante da página, que você só afirma se observar.

**Evidência e critério de sucesso.** O HTML refletido e, se houver execução, o canário. Sem copiar um PoC que só existia no card.

**Armadilha e falso positivo.** Reflexão em hidden sem breakout é, em muitos programas, informational. Não complete o PoC com técnicas que o tweet não escreveu.

**Fonte no X.** [@therceman — 03/07/2024 — post](https://x.com/therceman/status/1808417992155210083)

*Resumo fiel do post:* @therceman: há um jeito de executar XSS mesmo quando o payload está dentro de um elemento input hidden. O post aponta uma imagem; o mecanismo visual não foi transcrito e não é inventado aqui.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 292. SVG ou Math como wrapper: teste o sanitizer do próprio app — não a WAF de borda como objetivo

**Categoria:** XSS e cliente

**Princípio e por que importa.** Sanitizers baseados em lista de tags às vezes deixam SVG ou MathML passarem e avaliam o que está dentro. Isso é teste do filtro de saída do aplicativo (ou de uma biblioteca que ele escolheu), com canário, em alvo autorizado. O post menciona WAF filters. Avaliamos pelo contexto: a tese útil e permitida é o wrapper SVG/Math contra o sanitizer do app. Não incluímos receita para furar WAF de borda de terceiros nem evasão como objetivo abusivo.

**Quando se aplica.** Quando o app aceita um subset de HTML (bio, comentário, README, e-mail rico) e o seu <script> ou evento óbvio é removido, mas outras tags passam.

**Como validar em alvo autorizado ou laboratório.** 1) Envie um canário simples e veja o que o sanitizer mantém. 2) Se tags SVG ou Math sobreviverem, coloque o canário dentro delas — sem copiar um markup que só existia na imagem. 3) Evidência: o HTML persistido na sua conta e, se executar, um alerta/canário local. 4) Não trate 'passar da WAF da CDN' como meta do relatório.

**Exemplo hipotético.** Hipótese: a bio aceita <b> e remove <script>. Um <svg> (ou <math>) com o seu canário permanece no HTML salvo e dispara no preview da sua sessão.

**Evidência e critério de sucesso.** O HTML salvo (antes/depois do sanitizer) na sua conta. Sem payload contra outros usuários e sem tutorial de evasão de WAF de borda.

**Armadilha e falso positivo.** SVG/Math permitidos de propósito (editor rico) não são bypass. Se só a imagem detalhava o gadget, esta ficha pára na tese do wrapper.

**Fonte no X.** [@therceman — 01/07/2025 — post](https://x.com/therceman/status/1940126180465586223)

*Resumo fiel do post:* @therceman: você pode esconder o payload XSS dentro de um elemento SVG ou Math para passar de sanitizers XSS customizados ou filtros de WAF. Há imagem; o wrapper visual exato não foi transcrito.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 293. Feche as tags HTML já abertas antes de colocar o payload de XSS

**Categoria:** XSS e cliente

**Princípio e por que importa.** Se o seu input cai no meio de um <textarea>, <title>, <style>, <noscript> ou atributo aberto, o parser ainda está num contexto que não executa script. Fechar a tag (ou o atributo) corrente é o primeiro passo para voltar ao HTML em que um canário faria sentido. A decisão metodológica — 'feche o que já está aberto' — está no texto. A lista visual da imagem não é inventada aqui; citamos contextos clássicos só como hipótese a confirmar no HTML real, não como conteúdo do card.

**Quando se aplica.** Quando o canário aparece no fonte mas não executa, e o HTML ao redor mostra uma tag ainda aberta.

**Como validar em alvo autorizado ou laboratório.** 1) Diff o HTML ao redor do seu input. 2) Identifique a tag ou aspas abertas. 3) Tente fechá-las no próprio valor (com evidência no fonte) e só então coloque um canário simples. 4) Sem inventar a sequência da imagem se ela não se confirmar no fonte.

**Exemplo hipotético.** Hipótese: o nome cai dentro de <textarea>…SEU_NOME</textarea> mal fechado, ou o </textarea> é encoded. Se o seu valor consegue fechar a textarea no fonte da sua página, o restante passa a ser HTML irmão.

**Evidência e critério de sucesso.** O HTML antes e depois da tentativa de fechamento, na sua sessão. Execução só se observada de fato.

**Armadilha e falso positivo.** Fechar tag no fonte sem execução continua sendo HTML injection. Não complete o PoC com gadgets que o tweet não escreveu.

**Fonte no X.** [@therceman — 05/07/2025 — post](https://x.com/therceman/status/1941575106238742967)

*Resumo fiel do post:* @therceman: há tags HTML que precisam ser fechadas antes de aplicar um payload XSS. O post aponta uma imagem; quais tags e o markup exato não foram transcritos.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 294. Se o filtro apaga '<' e '>', teste também \u003c e \u003e

**Categoria:** XSS e cliente

**Princípio e por que importa.** O filtro que opera sobre os caracteres literais '<' e '>' não é o mesmo que o decoder JavaScript/JSON que transforma \u003c no caractere '<' depois. A ordem (filtro → decode versus decode → filtro) decide se o canário revive. O post traz o exemplo textual completo, ao contrário de 291–293. Distinto também de entidades HTML (295, 296): aqui o encoding é o unicode escape de JS.

**Quando se aplica.** Em parâmetros que voltam dentro de um script, de um JSON embutido ou de um contexto que faz unescape unicode depois de uma faxina de tags.

**Como validar em alvo autorizado ou laboratório.** 1) Envie o canário com '<' e '>' e veja se sumiram. 2) Envie a forma \u003c ... \u003e do post. 3) Inspecione se o HTML/JS final contém '<' reais após o decode. 4) Canário na sua sessão; alert do exemplo é ilustração.

**Exemplo hipotético.** Hipótese: ?q=<img ...> é gravado vazio; ?q=\u003cimg src onerror=canário\u003e vira <img ...> no JSON que a página avalia. O filtro rodou cedo demais.

**Evidência e critério de sucesso.** As duas respostas e o fonte final. Sem evasão de WAF de borda como objetivo.

**Armadilha e falso positivo.** Se o unescape não acontece, \u003c permanece literal e inofensivo. Não generalize para 'todo filtro unicode falha'.

**Fonte no X.** [@therceman — 14/06/2025 — post](https://x.com/therceman/status/1933929371066159424)

*Resumo fiel do post:* @therceman: sempre teste encodings diferentes do payload XSS. Exemplo: ?q=<img src onerror=alert(1)> versus ?q=\u003cimg src onerror=alert(1)\u003e. Pode haver filtro que remove '<' e '>' mas não os símbolos unicode \u003c e \u003e.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 295. Entidades HTML &apos; e &colon; quando o filtro do sink bloqueia aspas ou dois-pontos

**Categoria:** XSS e cliente

**Princípio e por que importa.** O HTML decoder transforma &apos; em aspas e &colon; em ':' depois que o filtro já olhou a string crua. Isso é teste do sanitizer/encoder do próprio sink, com canário, em alvo autorizado. O post usa a palavra WAF. Mantemos o conteúdo técnico benigno de bounty (filtro do app/sink) e não o enquadramos como receita para furar WAF de borda de um programa ou de terceiros.

**Quando se aplica.** Quando um href, onclick ou URL refletida remove ' ou : mas aceita entidades nomeadas.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme que a aspas ou o ':' literais são removidos ou bloqueados. 2) Envie as formas %26apos; e %26colon; do post. 3) Veja o HTML final: a entidade foi decodificada no atributo? 4) Use um canário local; não persiga o WAF da CDN.

**Exemplo hipotético.** Hipótese: href javascript: é filtrado pelo ':' ; href javascript&colon;canário permanece e o browser trata como javascript:. Você demonstra no seu laboratório, na sua sessão.

**Evidência e critério de sucesso.** O valor enviado, o HTML persistido ou refletido e o comportamento no browser da sua conta.

**Armadilha e falso positivo.** Alguns sinks não decodificam entidades em URLs (comportamento varia). Não apresente isso como 'bypass de Cloudflare'.

**Fonte no X.** [@therceman — 02/10/2023 — post](https://x.com/therceman/status/1708928430081818992)

*Resumo fiel do post:* @therceman mostra entidades HTML para passar de filtros (o texto fala em WAF filters) com dois casos: (1) bloqueio de aspas simples — ?url=home%26apos;-alert(1)// vira onclick com &apos;; (2) bloqueio de dois-pontos — ?url=javascript%26colon;alert(1) vira href javascript&colon;alert(1).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 296. Entidades numéricas no meio de javascript: (&#09;, &#10;, &#13; e faixas &#01;–&#32;)

**Categoria:** XSS e cliente

**Princípio e por que importa.** Filtros que buscam o prefixo literal 'javascript:' falham se o browser, depois de decodificar entidades, remontar o esquema a partir de pedaços separados por tab, newline ou outros controles C0. Distinto de 295 (entidades nomeadas &apos;/&colon;): aqui são entidades numéricas inseridas em posições específicas do esquema javascript:, com faixas citadas no texto.

**Quando se aplica.** Em href/src que aceitam URL e cujo filtro procura a string javascript: crua.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme que javascript: literal é bloqueado ou encoded. 2) Aplique as posições A/B/C e as entidades que o post lista, com um canário no lugar de alert. 3) Inspecione o atributo já decodificado e o clique no seu laboratório. 4) Só a sua sessão.

**Exemplo hipotético.** Hipótese: href='javascript:...' é removido; href='&#27;javas&#09;cript&#13;:void 0' sobrevive e o browser navega ao esquema javascript. Você demonstra com void/canário, não com payload de sessão.

**Evidência e critério de sucesso.** O href final no fonte e o comportamento ao ativar o link na sua página de teste.

**Armadilha e falso positivo.** Browsers modernos endureceram javascript: em alguns contextos; reproduza antes de reportar. Não é tutorial de evasão de WAF de borda.

**Fonte no X.** [@therceman — 06/10/2023 — post](https://x.com/therceman/status/1710302738326692085)

*Resumo fiel do post:* @therceman: injete entidades HTML em pontos diferentes da URL javascript: num href. Marca A no começo (&#01; até &#32;), marca B no meio de javas/cript (&#09;, &#10;, &#13;) e marca C antes dos dois-pontos (mesmos). Exemplo: href="&#27;javas&#09;cript&#13;:alert(1)".

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## SSRF e validação de impacto

### 262. PDF gerado com iframe é um canal de SSRF: o motor de renderização busca o src por você

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** Geradores de PDF (wkhtmltopdf, headless Chrome, Prince) resolvem HTML como um browser. Um iframe ou object cujo src você controla vira um fetch server-side. O achado não é 'PDF XSS' (já isolado): é o motor saindo a buscar um URL. Complementa SSRF clássico (080/082) com o sink específico do HTML-to-PDF.

**Quando se aplica.** Features de exportar para PDF, fatura, currículo ou relatório que aceitam HTML ou markdown seu, no escopo.

**Como validar em alvo autorizado ou laboratório.** 1) Injete no seu documento um iframe cujo src é o seu canário HTTP (não comece por file:// de sistema em produção). 2) Se o canário receber o hit do servidor, há SSRF. 3) Em laboratório, você pode mostrar file: de um arquivo seu de teste. 4) Não varra a rede interna além do mínimo (um host canário ou o metadata do lab, se autorizado).

**Exemplo hipotético.** Hipótese: o campo 'notas' da sua fatura aceita HTML. Você coloca um iframe para https://canario.hunter e o PDF chega; o canário registra o User-Agent do renderer.

**Evidência e critério de sucesso.** O HTML enviado, o hit no canário e, se visível, o PDF. Sem hit, o iframe foi sanitizado.

**Armadilha e falso positivo.** O exemplo file://etc/passwd do post é ilustrativo de lab; em programa real prefira o canário e evidência mínima (240). Não use o SSRF para pivotar.

**Fonte no X.** [@therceman — 23/06/2024 — post](https://x.com/therceman/status/1804985640796516390)

*Resumo fiel do post:* @therceman sugere usar a tag iframe para information disclosure via SSRF em PDFs gerados, ilustrando iframe com src file:// etc/passwd.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 263. Inventário de aliases de localhost para SSRF: o validador bloqueia uma grafia e o cliente HTTP aceita outra

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** Deny-lists são conjuntos de strings. Resolvers aceitam grafias equivalentes do mesmo loopback. Ter um inventário curto e testá-lo contra o seu canário (ou, no lab, contra o loopback do lab) é diferente de inventar encodings novos a cada alvo. 082 cobre IP decimal/hex; 154 cobre alfanuméricos circulados. Esta é a lista prática de aliases de loopback, como inventário, não como evasão de WAF.

**Quando se aplica.** SSRF ou open redirect em que 'localhost' e '127.0.0.1' já foram bloqueados explicitamente, no seu laboratório ou com canário.

**Como validar em alvo autorizado ou laboratório.** 1) Reproduza o bloqueio com localhost e 127.0.0.1. 2) Tente, uma a uma e com baixo volume, as grafias da lista apontando ao seu canário ou ao serviço de lab — não a metadata de nuvem de produção se a política restringir. 3) Documente qual grafia passou e o destino efetivo. 4) Pare no primeiro bypass demonstrável.

**Exemplo hipotético.** Hipótese: url=http://localhost é bloqueado; url=http://127.1 chega ao seu listener local de laboratório. Você reporta a grafia aceita.

**Evidência e critério de sucesso.** A grafia enviada, o bloqueio das formas óbvias e o hit no destino de lab/canário.

**Armadilha e falso positivo.** Não use a lista para furar WAF de borda nem para varrer a rede interna. Metadata de nuvem só em lab ou quando a política autorizar explicitamente esse impacto.

**Fonte no X.** [@therceman — 24/06/2024 — post](https://x.com/therceman/status/1805311705188110469)

*Resumo fiel do post:* @therceman lista aliases de localhost para testes de SSRF: localhost, *.localhost, 127.1, 127.0.0.0, 127.0.0.1, formas decimal e octal/hex, [::1], [::], 0, entre outras.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 269. Caractere como ğ: parsers que não o rendem viram '?' e cortam a whitelist de URL

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** A checagem e o uso da URL passam por parsers diferentes. Se o validador compara uma string e o cliente HTTP interpreta '?' como início de query, o sufixo depois do caractere especial deixa de fazer parte do que foi comparado — ou o host efetivo muda. Distinto de open redirect clássico e de encoding percentual genérico: o mecanismo nomeado é um caractere que o parser degrada para '?' (o post cita ğ). Não inventamos outros mapeamentos que o tweet não mostra.

**Quando se aplica.** Em allowlists de redirect, webhook, avatar, preview ou SSRF que aceitam um prefixo de URL e rejeitam o restante.

**Como validar em alvo autorizado ou laboratório.** 1) Encontre o ponto que exige que a URL comece com um host ou path permitido. 2) Insira, no meio do valor, o caractere citado (ğ) e observe se a URL efetiva vira algo como prefixo-permitido?resto. 3) Confira se o destino real (Location, fetch, webhook) segue a URL parseada, não a string validada. 4) Evidência mínima no seu laboratório; sem apontar o redirect para terceiro.

**Exemplo hipotético.** Hipótese: o app só aceita URLs que começam com https://cdn.alvo.example/. O valor https://cdn.alvo.example/ğhttps://seu-canario.lab é aceito pelo validador (o sufixo some depois do '?') e o cliente segue outro destino. Você confirma com um canário seu.

**Evidência e critério de sucesso.** A URL enviada, a que o validador aceitou e a que de fato foi pedida (Location ou hit no canário). Sem vítima externa.

**Armadilha e falso positivo.** Nem todo parser transforma ğ em '?'; o post descreve 'alguns'. Se o caractere é rejeitado ou passa literal, não há bypass. O card/imagem do tweet não foi usado como fonte de outros caracteres.

**Fonte no X.** [@intigriti — 24/04/2020 — post](https://x.com/intigriti/status/1253676624488398850)

*Resumo fiel do post:* @intigriti destaca a dica de @bugraeskici: numa whitelist de URL, teste caracteres especiais (exemplo: ğ); alguns parsers não os rendem e os trocam por '?', o que permite burlar a whitelist.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 270. Hosts inalcançáveis no scan de subdomínio não se jogam fora: guardam hipótese de SSRF

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** Um nome que resolve e não responde na sua rede, ou que responde só internamente, ainda é um identificador. Em SSRF, o servidor vê outra topologia: o mesmo hostname pode ser alcançável de dentro e permitir leitura ou interação que você não tem da internet. A 263 inventaria aliases de localhost. A 266 gera permutações de subdomínio. Esta é a decisão de não jogar fora o negativo do recon: o host 'morto' para você pode estar vivo para o servidor.

**Quando se aplica.** Depois de enumerar subdomínios, ao montar a lista de candidatos a SSRF (preview, webhook, import, PDF, avatar).

**Como validar em alvo autorizado ou laboratório.** 1) Separe hosts que resolvem e falham em conectar (timeout, RST, filtrado) daqueles que nem resolvem. 2) Anote o nome, o IP se houver e o erro. 3) Quando houver sink de SSRF autorizado, peça ao servidor para buscar esse hostname — não um alvo externo. 4) Evidência: diferença entre o que você vê e o que o servidor vê (corpo, tempo, DNS), com canário ou host do próprio escopo.

**Exemplo hipotético.** Hipótese: assets-internal.alvo.example resolve para RFC1918 e do seu laptop dá timeout. O exportador de PDF do app, in-scope, busca essa URL e devolve um fragmento da intranet. Você reporta o fetch interno, não um scan da rede.

**Evidência e critério de sucesso.** A lista salva + um request SSRF autorizado cujo resultado só se explica pelo servidor alcançar o host. Sem varredura ampla de IPs internos.

**Armadilha e falso positivo.** Host inalcançável não é, sozinho, uma vulnerabilidade. Não use a lista para atacar infraestrutura fora do programa.

**Fonte no X.** [@intigriti — 10/04/2020 — post](https://x.com/intigriti/status/1248588962505113600)

*Resumo fiel do post:* @intigriti republica @rootxharsh: se no scan de subdomínios você encontra hosts inalcançáveis, não os descarte — salve-os; podem servir depois para explorar SSRF.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 279. O Collaborator diz que houve lookup DNS: o lookup aconteceu — isso ainda não prova SSRF explorável

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** Resolução DNS sem fetch subsequente (ou com fetch só do hostname de canário em contexto benigno: preview de link, antivírus, e-mail gateway) é um fato de rede, não automaticamente SSRF com leitura ou impacto. O scanner está certo sobre o evento e pode estar errado sobre a classe. Distinto da 270 (guardar hosts mortos para SSRF) e da 046. Esta é critério de evidência: DNS hit ≠ bug. O autor recusa o rótulo simples de FP e pede nuance.

**Quando se aplica.** Quando o Collaborator ou similar registra só DNS, sem HTTP subsequente, em export, webhook, PDF ou preview.

**Como validar em alvo autorizado ou laboratório.** 1) Separe o evento (DNS aconteceu) da conclusão (o servidor busca URL arbitrária e devolve conteúdo). 2) Tente um canário HTTP seu e veja se há GET posterior, cabeçalhos ou corpo refletido. 3) Se só houver DNS, descreva isso com honestidade ou não reporte, conforme a política. 4) Sem apontar o canário para redes de terceiros.

**Exemplo hipotético.** Hipótese: o campo 'website' dispara um lookup do seu canário e nenhum HTTP. Você anota o fato e não envia 'SSRF crítico'. Se depois o exportador de PDF fizer GET e devolver um trecho, aí sim sobe a classe.

**Evidência e critério de sucesso.** O log do canário (só DNS vs DNS+HTTP) e a resposta do app. Sem inflar o título para SSRF completo.

**Armadilha e falso positivo.** Alguns programas aceitam DNS-only como informação; outros não. Não chame o scanner de mentiroso — chame a interpretação de incompleta.

**Fonte no X.** [@albinowax — 28/04/2022 — post](https://x.com/albinowax/status/1519665258054537217)

*Resumo fiel do post:* @albinowax, em resposta: não classificaria exatamente como falso positivo; quando o Burp diz que ocorreu uma interação DNS, ela ocorreu. Há, porém, muitos casos em que um DNS lookup não indica uma vulnerabilidade.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Uploads, cache, CORS e outros vetores

### 214. Depois do PUT pré-assinado, o CDN pode servir o objeto com GET público — o controle do S3 não é o da borda

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** A URL pré-assinada autoriza um verbo (PUT) por um tempo. O risco da 173 é a pré-assinatura vazar ou ser larga demais. O risco desta ficha é o passo seguinte: um comportamento de CloudFront/proxy (origin access errada, path previsível, cache de um GET sem auth) torna público o que o bucket ainda acha privado. Threat model diferente: você não precisa da pré-assinatura de outra pessoa; precisa saber o path (ou adivinhar o UUID do seu próprio upload) e pedir GET no hostname do CDN.

**Quando se aplica.** Uploads de imagem/anexo que passam por S3 + CloudFront/Fastly, no seu arquivo e no seu path.

**Como validar em alvo autorizado ou laboratório.** 1) Faça o upload de um canário seu pela UI e anote a URL pré-assinada (PUT) e a URL de leitura que o app depois usa (CDN). 2) Compare cabeçalhos e auth: o GET no CDN exige cookie/assinatura ou devolve o objeto a um cliente anônimo? 3) Teste um GET anônimo no mesmo path. 4) Se o objeto for 'privado' na narrativa do produto (documento, foto de perfil restrita) e o CDN entregar sem auth, há quebra de controle de acesso na borda. 5) Não enumere paths de terceiros.

**Exemplo hipotético.** Hipótese: você envia um PDF marcado como privado; o app mostra https://cdn.alvo/user/SEU_ID/canario.pdf. Um GET sem cookie devolve o PDF. O bucket, inspecionado via a API do app, ainda lista o arquivo como private.

**Evidência e critério de sucesso.** PUT (sua pré-assinatura), política aparente no app, GET anônimo no CDN e o corpo do seu canário. Sem o GET anônimo, o modelo descrito pelo autor é só arquitetura, não um bug.

**Armadilha e falso positivo.** Avatares e imagens de marketing são públicos por design. O finding existe quando o produto promete privacidade (anexo de ticket, documento de KYC de laboratório, arquivo de projeto privado).

**Fonte no X.** [@fsimonsec — 23/10/2026 — post](https://x.com/fsimonsec/status/2113745263416201593)

*Resumo fiel do post:* @fsimonsec descreve o fluxo típico de upload na AWS: o backend gera uma URL pré-assinada, o cliente faz PUT direto no S3, e um CDN ou proxy reverso pode depois servir o arquivo por um subdomínio público via GET.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 248. Ao testar cache, use sempre um cache-buster — envenenar o objeto dos outros usuários não é PoC, é incidente

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** Testes de cache escrevem numa camada compartilhada. Sem um parâmetro único (cb=seu-id), o seu payload pode ser servido a terceiros. A parte textual que sustentamos é essa decisão ética e operacional; o truque específico de Akamai estava na imagem e não foi inventado. A 088 ensina o mecanismo de headers não chaveados. Esta isola o cuidado para não transformar o teste em impacto a usuários reais.

**Quando se aplica.** Qualquer hipótese de cache poisoning, deception ou CDN (214), no seu laboratório ou programa autorizado.

**Como validar em alvo autorizado ou laboratório.** 1) Acrescente um query param único e inócuo em todos os requests de teste. 2) Confirme que a resposta com o buster não é servida sem ele (ou seja, que você não gravou a chave compartilhada). 3) Se gravar sem querer a chave global, avise o programa imediatamente. 4) Não tente 'provar impacto' servindo o objeto a outra pessoa real.

**Exemplo hipotético.** Hipótese: você testa um header não chaveado em /app.js?cb=SEU_CANARIO e observa o corpo refletido só nessa URL. Sem o cb, o JS público permanece limpo.

**Evidência e critério de sucesso.** A URL com buster, a resposta correspondente e a prova de que a URL sem buster não ficou contaminada.

**Armadilha e falso positivo.** O detalhe 'como envenenar Akamai' não está no texto do post — não o reconstruímos. Cache-buster não autoriza evasão de WAF.

**Fonte no X.** [@intigriti — 24/09/2022 — post](https://x.com/intigriti/status/1573638430101278723)

*Resumo fiel do post:* @intigriti apresenta uma dica de cache poisoning (com detalhe de Akamai no card/imagem de @0x1int) e lembra, no texto: use sempre um cache-buster para não causar problemas.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Mobile e nuvem

### 202. Hijack de deeplink no Android intercepta o auth_code do OAuth e fecha um ATO

**Categoria:** Mobile e nuvem

**Princípio e por que importa.** Se o app registra um intent-filter (scheme/host/path) para o redirect_uri do OAuth e o filtro não é exclusivo (android:autoVerify ausente ou assetlinks.json incompleto), outro app no mesmo aparelho pode registrar o mesmo scheme e receber o código. Quem tem o auth_code troca por tokens da vítima. A ficha 196 cobre a ponte JS de um WebView; esta é outra superfície mobile: o SO entrega o intent a um app que não é o legítimo. Não é XSS, não é login CSRF (188) e não é vazamento do código na URL de um browser desktop.

**Quando se aplica.** Programa inclui o app Android, ou um laboratório seu com o mesmo padrão de redirect custom-scheme. Só o seu dispositivo e as suas contas.

**Como validar em alvo autorizado ou laboratório.** 1) Extraia o AndroidManifest e liste schemes/hosts de deeplink, principalmente os usados após login OAuth/OIDC. 2) Verifique autoVerify e se o assetlinks.json do host confirma o pacote. 3) Instale, no seu aparelho de teste, um app mínimo seu que registre o mesmo scheme. 4) Dispare o login OAuth da sua conta no app-alvo e observe qual app recebe o intent. 5) Se o seu app de teste receber o auth_code, troque-o pelo token endpoint só contra a sua própria conta, para provar que o código é suficiente. 6) Desinstale o app de teste.

**Exemplo hipotético.** Hipótese: o app declara myapp://oauth/callback sem App Links verificados. O seu app de laboratório captura myapp://oauth/callback?code=... da sua própria sessão e o token endpoint devolve access_token. Isso é ATO na hipótese de um app malicioso pré-instalado no aparelho da vítima.

**Evidência e critério de sucesso.** Manifest (filtro), ausência ou falha do assetlinks, o intent recebido pelo seu app de teste com o code da sua conta, e a troca por token. Sem a troca, ainda há hijack de deeplink, mas o impacto de ATO fica hipotético — declare o limite.

**Armadilha e falso positivo.** Schemes únicos e verificados com Digital Asset Links não são hijackáveis por um segundo app. Não publique o seu app de teste em lojas e não intercepte códigos de terceiros.

**Fonte no X.** [@0x3bas — 15/10/2026 — post](https://x.com/0x3bas/status/2110619298276471290)

*Resumo fiel do post:* @0x3bas descreve um P2 em app Android: hijack de deep link que vazou o OAuth auth_code e levou a account takeover completo, com write-up ligado no post.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 215. A mesma chave vazada assinar sessões em vários domínios Google/Firebase multiplica o blast radius

**Categoria:** Mobile e nuvem

**Princípio e por que importa.** Um segredo de assinatura (HMAC de sessão, service account, token de Firebase) compartilhado entre hosts e produtos faz com que o vazamento em um ponto — um app de docs, um domínio velho, um pacote Android de exemplo — valide sessão em todos os outros. O bug não é só 'chave no JS'; é o scope da chave. A 173 fala de pré-assinatura S3. JWT genérico e desserialização já apareceram. Aqui o mecanismo é reuso deliberado ou acidental da mesma material de chave entre Firebase, domínios irmãos e artefatos mobile.

**Quando se aplica.** Alvos com vários hosts Google-like (Firebase Auth, vários subdomínios, apps Android no mesmo projeto) e um segredo visível em artefato público que o programa considere dentro do escopo.

**Como validar em alvo autorizado ou laboratório.** 1) Se encontrar uma chave ou um token de assinatura em um host autorizado (JS, APK, docs), anote onde ela apareceu — não a reproduza no relatório além do necessário. 2) Verifique, com uma sessão sua, se o mesmo material valida um cookie/JWT em outro host do wildcard ou no Firebase do mesmo projeto. 3) Demonstre o raio: 'esta chave, neste host A, gera sessão válida no host B'. 4) Peça rotação; não reutilize a chave contra contas de terceiros.

**Exemplo hipotético.** Hipótese: um APK de docs de laboratório traz um HMAC key que também assina o cookie de session.alvo.com. Você gera um cookie para o seu usuário de teste e entra em session.alvo.com sem passar pelo login.

**Evidência e critério de sucesso.** O artefato-fonte (host A), a prova de que o material assina o host B, e a sessão da sua conta. Uma chave de Firebase só do seu projeto de laboratório não é o produto do programa.

**Armadilha e falso positivo.** Chaves de exemplo (AIza... de projetos sample) e credenciais claramente de terceiro estão fora. Não extraia um pacote pickle além do que a 099 já ensina: se aparecer, trate como desserialização, não como esta ficha.

**Fonte no X.** [@ai4cybersec — 12/10/2026 — post](https://x.com/ai4cybersec/status/2109817758028566567)

*Resumo fiel do post:* @ai4cybersec comenta um write-up: a mesma chave vazada assinava sessões em sete domínios Google, incluindo Firebase e docs de Android para desenvolvedores; também lembra de não usar pickle em nada que atravesse a fronteira do cliente. Usamos a tese da chave reutilizada — o alerta de pickle sobrepõe a desserialização da 099 e não vira ficha à parte.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 226. Regras do Firebase/Firestore se testam direto na API — o app UI mente, o .read/:write não

**Categoria:** Mobile e nuvem

**Princípio e por que importa.** O apiKey/projectId do Firebase no frontend é público por design (não é o vazamento). A trava são as Security Rules. Regras como allow read, write: if true, .read/.write: true no Realtime Database, ou if request.auth != null sem amarrar request.auth.uid ao dono do documento, deixam leitura (e às vezes escrita) aberta a qualquer cliente que fale com o endpoint REST, independente do que a UI mostra. A 215 isolou chave de sessão reusada entre domínios/Firebase. Esta isola o modelo de autorização do datastore: você não forja JWT; pergunta ao Firestore/RTDB o que as regras realmente permitem, fora do caminho feliz do app.

**Quando se aplica.** Apps no escopo que embutem firebaseConfig (apiKey, projectId, databaseURL) no JS ou no APK, e a política inclui esse backend (é o backend do produto, não um Firebase de terceiro).

**Como validar em alvo autorizado ou laboratório.** 1) Extraia o firebaseConfig do app no escopo. 2) Sem autenticar, tente um GET no REST do Realtime Database ou uma listagem leve do Firestore da sua coleção canário. 3) Autentique com a sua conta (signIn do próprio app) e repita, pedindo um documento seu e, se a regra parecer larga, um único documento vizinho que você criou com a segunda conta. 4) Se a escrita anônima estiver aberta, grave um documento canário com um texto seu e apague-o em seguida. 5) Não baixe a coleção inteira e não altere dados de terceiros.

**Exemplo hipotético.** Hipótese: o app só mostra os seus tickets, mas GET https://<project>.firebaseio.com/tickets.json (com o apiKey público, sem auth) devolve também o ticket da sua conta B. Ou allow read: if request.auth != null deixa qualquer usuário logado ler /users/{outro}. Você para no primeiro documento extra (o da conta B).

**Evidência e critério de sucesso.** O firebaseConfig (projectId), os dois requests (anônimo e autenticado), o recorte mínimo do documento extra que você controla, e as rules inferidas pelo comportamento — não precisa (nem deve) baixar o arquivo de rules de admin.

**Armadilha e falso positivo.** Reportar o apiKey como 'chave vazada' é falso positivo clássico. Confirme que o projeto é do alvo no escopo (mesmo projectId do app). Writes abertos são alto impacto: prove com um canário e limpe; não destrua.

**Fonte no X.** [@Bug_Breakdown — 04/11/2026 — post](https://x.com/Bug_Breakdown/status/2118019611191099893)

*Resumo fiel do post:* @Bug_Breakdown descreve o caminho mais fácil para uma base inteira: o desenvolvedor deixa a porta aberta; o pesquisador achou um backend Firebase totalmente exposto ao contornar a UI do app e testar as security rules diretamente. O tweet nomeia a classe 'Misconfigured Security Rules'.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Evidência, relatório e triagem

### 228. Grave o vídeo do PoC antes de escrever o relatório — a reprodução acha o furo que o texto esconderia

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Escrever primeiro congela uma narrativa que às vezes não fecha. Gravar primeiro força a cadeia real: contas, cookies, ordem dos requests. O que falha no take é o que a triagem também não reproduziria. Complementa 097 (PoC simples) e 152 (impacto além do alert): aqui a decisão é de ordem de trabalho, não de formato.

**Quando se aplica.** Qualquer finding com mais de um passo, especialmente ATO, CSRF e lógica.

**Como validar em alvo autorizado ou laboratório.** 1) Feche o PoC nas suas contas. 2) Grave um take curto (sem PII de terceiros). 3) Só então redija passos que acompanhem o vídeo. 4) Se o take falhar, corrija o bug ou o relato — não 'explique em volta'.

**Exemplo hipotético.** Hipótese: você ia escrever 'troque o e-mail e faça reset'. No vídeo, o reset exige um OTP no telefone que você tinha esquecido. Você ajusta o PoC antes do submit.

**Evidência e critério de sucesso.** O arquivo de vídeo (ou o fato de a reprodução ter sido feita) e o relatório alinhado a ele.

**Armadilha e falso positivo.** Vídeo longo e barulhento atrapalha. Um minuto com os dois hops críticos vale mais que dez minutos de navegar o menu.

**Fonte no X.** [@Rhynorater — 18/03/2023 — post](https://x.com/Rhynorater/status/1637092994322165760)

*Resumo fiel do post:* @Rhynorater recomenda gravar o vídeo do PoC antes de escrever o relatório: se o bug tiver algum erro, você descobre ao reproduzir para o vídeo, e não depois de ter escrito o texto inteiro.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 229. Duplicate não é o fim: reteste o PoC com calendário e pergunte o status do original

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Duplicate significa 'alguém chegou antes', não 'o programa já pagou e fechou'. Originais às vezes são informativos fracos, param sem patch ou caducam. Um follow-up educado com 'o PoC ainda reproduz em AAAA-MM' ajuda o time a destravar o pagamento a quem sustentou a evidência. Distinto de 'duplicate ainda é achado válido' como consolo: aqui há um ritual (reteste + pergunta pelo original) com desfecho de bounty no relato do autor.

**Quando se aplica.** Duplicates em que o seu PoC continua reproduzindo e a política permite comentários no relatório.

**Como validar em alvo autorizado ou laboratório.** 1) Anote o ID do original se a plataforma mostrar. 2) Uma vez por mês, reproduza só o necessário nas suas contas. 3) Comente com data, resultado e pergunta educada sobre o status do original. 4) Pare se pedirem para não insistir ou se o PoC morrer.

**Exemplo hipotético.** Hipótese: seu IDOR de fatura foi duplicated ao relatório 12345. Três meses depois o endpoint ainda devolve a fatura da conta B. Você comenta isso e pergunta se 12345 foi resolvido.

**Evidência e critério de sucesso.** Os comentários datados e o PoC ainda válido. Não é garantia de pagamento — o autor relata um caso em que foi.

**Armadilha e falso positivo.** Spam de follow-up irrita a triagem. Um comentário sóbrio por ciclo basta. Não hostilize o primeiro reporter.

**Fonte no X.** [@therceman — 27/03/2025 — post](https://x.com/therceman/status/1905242738150224105)

*Resumo fiel do post:* @therceman recomenda retestar periodicamente relatórios marcados como duplicate. Relatou um bug, recebeu duplicate, rechecou o PoC todo mês e perguntou o status do original; depois de seis follow-ups, recebeu bounty.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 230. Sua cadeia de ATO pode ser duplicated ao open redirect que outra pessoa reportou — documente o salto extra

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Programas agrupam pelo componente raiz. Se o seu ATO depende de um open redirect já conhecido, a triagem pode pagar (ou fechar) só o redirect e engolir o resto. A defesa é mostrar o salto que o relatório original não deu: o leak do code, o token, o reset. Não é o mesmo que 229 (retestar). É modelagem do que torna a sua submissão não-redundante no momento do envio.

**Quando se aplica.** Qualquer cadeia que reutilize um primitivo comum (OR, XSS refletido, IDOR de leitura) para um impacto maior.

**Como validar em alvo autorizado ou laboratório.** 1) Antes de enviar, busque disclosed e seu histórico no programa por aquele primitivo. 2) No título e no resumo, nomeie o impacto final e o passo que o primitivo sozinho não alcança. 3) Se duplicated assim mesmo, use 229 e pergunte se o original cobria o salto.

**Exemplo hipotético.** Hipótese: você encadeia next= no callback OAuth até vazar o auth_code da sua conta. Um disclosed de 2025 só mostra o redirect para evil.example. Seu relatório explica a troca do code por token — o que o original não demonstrou.

**Evidência e critério de sucesso.** A comparação lado a lado (o que o original mostra vs o seu hop extra) e o PoC da cadeia.

**Armadilha e falso positivo.** Se o original já descrevia o leak do code, é duplicate justo. Não force diferença cosmética.

**Fonte no X.** [@YourFinalSin — 07/03/2025 — post](https://x.com/YourFinalSin/status/1897848665693213141)

*Resumo fiel do post:* @YourFinalSin relata que um ATO foi marcado como duplicate porque alguém já havia reportado o open redirect usado na cadeia do ATO.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 231. Três endpoints diferentes podem ser um único duplicate se a causa raiz for a mesma

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** A unidade de pagamento costuma ser o defeito (middleware de authZ, decoder, filtro), não a URL. Multiplicar o mesmo padrão em /invoices, /orders e /files sem mostrar um controle diferente vira um único caso — e três tiros no trial cap (224). O inverso da 230: lá a cadeia extra justifica um relatório; aqui a variação de path não justifica três.

**Quando se aplica.** Depois de achar o mesmo comportamento em mais de um endpoint do mesmo app.

**Como validar em alvo autorizado ou laboratório.** 1) Descreva a causa raiz comum. 2) Liste os endpoints extras como impacto/reprodução adicional no mesmo relatório. 3) Só abra um segundo relatório se um endpoint tiver controle distinto (papel, método, tenant).

**Exemplo hipotético.** Hipótese: GET /api/v1/invoices/{id}, /orders/{id} e /files/{id} repetem o mesmo middleware. Você envia um relatório com os três paths e um PoC em cada, em vez de três tickets.

**Evidência e critério de sucesso.** Os três requests e a justificativa de que compartilham o mesmo controle.

**Armadilha e falso positivo.** Às vezes o programa pede um ticket por asset. Leia a política. Na dúvida, um relatório bem organizado com apêndice de paths é mais seguro que três trial reports.

**Fonte no X.** [@YourFinalSin — 30/12/2024 — post](https://x.com/YourFinalSin/status/1873901678338203680)

*Resumo fiel do post:* @YourFinalSin relata ter tido três relatórios marcados como duplicate por um único relatório anterior, apesar de os endpoints serem diferentes.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 233. Muitos 'não é problema / fora de escopo / working as intended' são decisão do cliente, não falha do triager

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** A triagem traduz a política do programa. Brigar com o analista porque o cliente considera um comportamento intencional gasta capital social e não muda o veredito. O caminho útil é ler a política, apontar o trecho que você interpreta diferente e aceitar a prerrogativa do dono do risco. Distinto de 169 (trabalhar com o programa depois do envio): aqui o ponto é atribuir corretamente quem decide N/A, WAI e OOS.

**Quando se aplica.** Qualquer mediação em que o status parecer 'injusto' à primeira leitura.

**Como validar em alvo autorizado ou laboratório.** 1) Separe o que é processo da plataforma do que é decisão do cliente. 2) Responda com o trecho da política e o impacto, sem atacar o triager. 3) Se a política for ambígua, peça clarificação formal para o próximo teste — não uma briga sobre o ticket atual.

**Exemplo hipotético.** Hipótese: seu relatório de enumeração de e-mail volta 'working as intended'. A política realmente lista user enum como informativo. Você arquiva e não discute o analista.

**Evidência e critério de sucesso.** A citação da política ao lado do status. Sem isso, a discordância é só opinião.

**Armadilha e falso positivo.** Há erros reais de triagem; eles se resolvem com reprodução adicional (228), não com sarcasmo público sobre o analista.

**Fonte no X.** [@InsiderPhD — 02/09/2024 — post](https://x.com/InsiderPhD/status/1830584963323892076)

*Resumo fiel do post:* @InsiderPhD lista desfechos que não são culpa da triagem: 'not a security issue' (o cliente já recebeu e disse N/A), 'working as intended' (decisão do cliente), 'use our official bounty program' (orçamento do cliente), 'out of scope' (decisão do cliente), e low.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 236. Relatórios gerados por IA que soam convincentes e não têm finding real sobrecarregam o programa — o caso cURL

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Texto fluente não é evidência. IA acelera o rascunho e também a alucinação de CVEs, paths e impactos. Enviar isso é custo para o maintainer e queima a sua reputação (e o trial cap). Distinto da ressalva genérica de 'IA fraca em lógica': aqui o efeito institucional (programa real tensionado por volume de FP) é o ponto, com o cURL como exemplo nomeado.

**Quando se aplica.** Qualquer rascunho em que um modelo sugeriu a classe, o path ou a gravidade.

**Como validar em alvo autorizado ou laboratório.** 1) Trate o texto da IA como rascunho. 2) Reproduza cada passo você mesmo (228). 3) Apague qualquer claim que você não viu. 4) Se não houver PoC, não envie — a 242 mostra o destino disso.

**Exemplo hipotético.** Hipótese: o modelo descreve um overflow num parser que você não exercitou. Você descarta o parágrafo e só envia o IDOR que de fato reproduziu nas suas duas contas.

**Evidência e critério de sucesso.** O PoC observado por você. Sem ele, o relatório é o tipo de volume que o post critica.

**Armadilha e falso positivo.** Não use este argumento para desdenhar findings reais escritos com ajuda de IA — o problema é a ausência de finding, não o corretor gramatical.

**Fonte no X.** [@Bugcrowd — 18/02/2026 — post](https://x.com/Bugcrowd/status/2024194716959429032)

*Resumo fiel do post:* @Bugcrowd observa que todo falso positivo consome tempo de revisão e, empilhados, tensionam até programas fortes: foi o que aconteceu com o cURL após uma onda de relatórios de vulnerabilidade gerados por IA, convincentes na forma e vazios de achado real.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 237. Título que infla o impacto atrasa a triagem, corrói confiança e costuma reduzir o payout

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** O título é uma promessa. 'Critical RCE' que no corpo é um XSS reflected no seu próprio perfil faz o analista descontar o restante do relatório — inclusive o que era sólido. A 118 pede para pensar duas vezes antes de marcar Critical no campo de severidade. Esta isola o título como ato de comunicação que, por si, muda o tratamento e o pagamento.

**Quando se aplica.** Na hora de nomear o relatório, depois de ter o PoC (228).

**Como validar em alvo autorizado ou laboratório.** 1) Escreva o título com a classe real e o impacto que o PoC demonstra (095 ajuda). 2) Reserve 'account takeover' para cadeia fechada. 3) Se a plataforma pedir uma severidade, alinhe-a ao título.

**Exemplo hipotético.** Hipótese: você tem XSS stored no nome da loja que executa no seu admin-lab. O título fica 'Stored XSS no alerta admin via nome da loja (viewer privilegiado de laboratório)', não 'Critical RCE no e-commerce'.

**Evidência e critério de sucesso.** A coerência título ↔ corpo ↔ PoC. Incoerência visível é o antipadrão do post.

**Armadilha e falso positivo.** Subestimar demais também esconde impacto real. O ponto médio é o que você demonstrou.

**Fonte no X.** [@Bugcrowd — 12/01/2026 — post](https://x.com/Bugcrowd/status/2010675898861715897)

*Resumo fiel do post:* @Bugcrowd afirma que inflar severidade ajuda menos do que parece: quando o título superestima o impacto, isso atrasa a triagem, enfraquece a confiança e muitas vezes resulta em payout menor.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 238. Quando a triagem oferece edições no seu relatório, trate isso como loop de qualidade — não como ofensa

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Um pedido de 'adicione o request da conta B' ou 'redija o token' não é rejeição. É a chance de o mesmo ticket ficar reproduzível sem gastar um novo trial report. Fecha o ciclo com 097 e 228: depois do envio ainda há um gesto cooperativo previsto pela plataforma.

**Quando se aplica.** Qualquer programa cuja UI mostre suggested edits, comentários de clarificação ou 'needs more info'.

**Como validar em alvo autorizado ou laboratório.** 1) Leia o pedido até o fim. 2) Responda com o artefato pedido (request, vídeo, redaction), não com um novo relatório paralelo. 3) Agradeça objetivamente e pergunte se falta algo. 4) Guarde o padrão do pedido nas suas notas (235) para o próximo envio.

**Exemplo hipotético.** Hipótese: a triagem pede o header Cookie redigido e o ID da conta B. Você anexa isso no mesmo ticket em vez de abrir outro.

**Evidência e critério de sucesso.** A thread de edição e a versão final do relatório. O finding em si não muda — a comunicabilidade muda.

**Armadilha e falso positivo.** Editar o relatório para incluir um impacto que você não demonstrou é inflar (237), não cooperar.

**Fonte no X.** [@Bugcrowd — 09/06/2021 — post](https://x.com/Bugcrowd/status/1402794106183618571)

*Resumo fiel do post:* @Bugcrowd anuncia que o time de triagem passou a poder oferecer edições nas submissões: o feedback melhora a qualidade e o impacto do relatório para o pesquisador e para o programa.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 239. Antes de mandar um relatório redigido por modelo, pergunte se ele passaria na triagem — o teste da HackerOne com credential stuffing

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Um texto genérico de 'credential stuffing impacta usuários e a marca...' sem evidência específica do alvo é o tipo de relatório que a triagem devolve. O teste institucional convida você a ler o seu rascunho com o olho do analista. Irmão da 236 (FP em massa no cURL): aqui o objeto é a qualidade de um único relatório commodity escrito por modelo, apontado pela própria plataforma.

**Quando se aplica.** Sempre que um modelo redigir introdução, impacto ou remediação para você.

**Como validar em alvo autorizado ou laboratório.** 1) Leia o rascunho em voz alta. 2) Risque frases que serviriam para qualquer alvo. 3) Substitua por request, conta e efeito que você viu. 4) Se depois da limpeza não sobrar PoC, não envie.

**Exemplo hipotético.** Hipótese: o modelo escreveu dois parágrafos sobre stuffing. Você os apaga e deixa: 'o /login da conta B aceita 30 senhas seguidas sem bloqueio; anoto os timestamps e paro'.

**Evidência e critério de sucesso.** O relatório final específico ao alvo. Se ainda parecer o exemplo que a H1 zombou, reescreva.

**Armadilha e falso positivo.** Credential stuffing e força bruta são frequentemente OOS ou abuso. Mesmo um relatório bem escrito precisa estar autorizado pela política.

**Fonte no X.** [@Hacker0x01 — 12/12/2022 — post](https://x.com/Hacker0x01/status/1602333016570953728)

*Resumo fiel do post:* @Hacker0x01 pergunta se alguém já usou a ferramenta para escrever um bug report; declara não acreditar que ela seja melhor que hunters e mostra um relatório de credential stuffing gerado por ela, perguntando se passaria na triagem da HackerOne.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 241. IA sem o contexto da aplicação fabrica falso positivo em massa — não copie isso para a fila de triagem

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** O modelo não viu o seu mapa (234) nem o cookie da conta B. Sem esse contexto ele inventa IDOR onde há filtro, XSS onde há escape, 'critical' onde há self-impact. Colar isso na plataforma é o mecanismo social por trás da 236. A 236 fala do efeito institucional (cURL). Esta fala do gesto individual em português: validar no contexto antes de colar.

**Quando se aplica.** Depois de qualquer sessão em que você pediu a um modelo para 'achar bugs neste request'.

**Como validar em alvo autorizado ou laboratório.** 1) Não envie uma linha que você não reproduziu. 2) Confrontar cada claim com o comportamento real da app (dois papéis, dois IDs seus). 3) Se o modelo insistir numa classe e a app negar, anote o FP nas notas — não no HackerOne.

**Exemplo hipotético.** Hipótese: o modelo diz que /api/me é IDOR. Você troca o ID e recebe só os seus dados. Não há relatório.

**Evidência e critério de sucesso.** A reprodução negativa (o FP descartado) é sucesso desta dica.

**Armadilha e falso positivo.** Modelos também acertam. Descartar sem testar é o erro simétrico.

**Fonte no X.** [@Copas_Sec — 29/04/2026 — post](https://x.com/Copas_Sec/status/2049506368739000615)

*Resumo fiel do post:* @Copas_Sec comenta que a quantidade de falso positivo que o Claude gera quando não entende o contexto da aplicação é absurda, e que não espanta ver triagers lotados: gente que não entende o alvo só faz ctrl-c ctrl-v no que o modelo devolve.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 242. Sem PoC, até uma classe CVE conhecida é tratada como falso positivo — o caso Janus no APK

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Nomear a CVE não substitui mostrar o efeito no artefato do programa. A triagem não pode aplicar um boletim genérico à build do alvo sem um passo reproduzível (app assinado de laboratório, comportamento observado). Une evidência mínima (240) e anti-inflação (237): a classe pode ser real e o relatório ainda morrer por falta de PoC.

**Quando se aplica.** Findings de 'a versão X está vulnerável ao CVE Y' em mobile, libs e imagens Docker.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique a versão no artefato do escopo. 2) Construa um PoC mínimo no seu laboratório (APK seu, container seu) que mostre o efeito no objeto do programa. 3) Se não conseguir, relate como hipótese informativa ou não envie. 4) Não peça à triagem que 'confie no CVE'.

**Exemplo hipotético.** Hipótese: o APK do programa usa assinatura V1. Você demonstra, num aparelho de teste que a política cobre, o comportamento Janus com um APK seu derivado — ou admite que não fechou o passo e não chama de bypass.

**Evidência e critério de sucesso.** O passo que mostra a assinatura sendo aceita indevidamente, ou a honestidade de que isso não foi demonstrado.

**Armadilha e falso positivo.** Explorar CVE ofensivamente fora do que a política autoriza (modificar o binário de terceiros em loja pública) não é o caminho.

**Fonte no X.** [@sushicomabacate — 26/10/2023 — post](https://x.com/sushicomabacate/status/1717594602188718265)

*Resumo fiel do post:* @sushicomabacate resume: foi considerado falso positivo porque não conseguiu entregar a PoC. O APK tinha a classe CVE-2017-13156 (Janus APK Signature bypass) em assinatura V1 em Androids 5 a 8, mas sem prova o veredito foi FP.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 246. Se a plataforma pede avaliação da triagem, use o canal — é o feedback estruturado, não um desabafo no X

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Feedback estruturado (nota + comentário privado) corrige processo sem queimar o analista em público. É o complemento civil da 233: você pode discordar do desfecho e ainda avaliar o trato. A 238 é o programa editando o seu relatório. Esta é você avaliando o processo da triagem.

**Quando se aplica.** Após um ciclo de triagem, quando a UI oferece rating.

**Como validar em alvo autorizado ou laboratório.** 1) Avalie o trato (clareza, tempo, respeito), não só se você ganhou. 2) Seja específico e sem PII. 3) Não use o X para substituir esse canal.

**Exemplo hipotético.** Hipótese: o analista pediu um vídeo e fechou em dois dias após você enviar. Você avalia positivo e menciona a clareza do pedido.

**Evidência e critério de sucesso.** O próprio ato de avaliar. Não há PoC.

**Armadilha e falso positivo.** Nota baixa por discordar da severidade (quando a política respalda o analista) é ruído. Separe trato de veredito.

**Fonte no X.** [@Hacker0x01 — 06/11/2020 — post](https://x.com/Hacker0x01/status/1324773525379375111)

*Resumo fiel do post:* @Hacker0x01 anuncia um sistema de avaliação da triagem: se a experiência foi boa ou se há o que melhorar, o hunter pode registrar isso pelo novo triage rating.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 247. Severidade não é prioridade: comunique o fator de negócio que faz o time consertar agora

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** CVSS alto sem usuários afetados pode esperar; um medium que quebra o checkout de hoje não espera. O hunter que só grita 'Critical' (118, 237) fala a língua da nota; o que descreve usuários, receita e facilidade de abuso fala a língua da fila interna do programa. A 118 discute a etiqueta Critical. Esta discute o descompasso entre a nota e a ordem em que o time realmente age — útil para o parágrafo de impacto.

**Quando se aplica.** No fechamento do relatório, depois do PoC.

**Como validar em alvo autorizado ou laboratório.** 1) Separe a classe (o que é) do motivo para agir já (quem é atingido, com que esforço, em que fluxo de dinheiro ou confiança). 2) Não invente usuários afetados. 3) Se o PoC exige precondições raras, diga isso — honestidade acelera a prioridade certa.

**Exemplo hipotético.** Hipótese: IDOR de fatura da conta B, qualquer usuário autenticado, sem passo extra. O impacto diz 'qualquer membro lê o PDF financeiro de outro membro do mesmo plano', não só 'CVSS 7.5'.

**Evidência e critério de sucesso.** O parágrafo de impacto amarrado ao PoC. Sem número de usuários reais inventados.

**Armadilha e falso positivo.** Os 'três fatores' detalhados estão no blog ligado, não no tweet. Não os inventamos: usamos só a tese visível (severity ≠ priority).

**Fonte no X.** [@Hacker0x01 — 14/11/2023 — post](https://x.com/Hacker0x01/status/1724541494562861443)

*Resumo fiel do post:* @Hacker0x01 observa que, na priorização de vulnerabilidades, severity does not equal priority, e aponta um post com três fatores para uma estratégia orientada a dados.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 276. Duas respostas para um request: primeiro distinga pipelining de request smuggling

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Pipelining (vários pedidos numa conexão HTTP/1.1, respostas em ordem) é comum e benigno. Smuggling é desacordo entre front e back sobre onde termina um request. Os dois podem parecer 'duas respostas'; tratar o primeiro como o segundo gera FP e gasta a fila da triagem. A 046 introduz request smuggling na fronteira. Esta é a decisão de validação: não chamar de smuggling o que o artigo do autor descreve como pipelining. O procedimento fino está no texto ligado; usamos a tese visível no tweet.

**Quando se aplica.** Quando uma ferramenta ou um teste manual devolve duas respostas, timeout deslocado ou um 'desync' em HTTP/1.1.

**Como validar em alvo autorizado ou laboratório.** 1) Não reporte só o print de 'duas respostas'. 2) Leia o texto ligado pelo autor e aplique os critérios de distinção lá descritos, no alvo autorizado. 3) Confirme se o efeito atravessa a fronteira (um request seu afeta o request seguinte, de outra conexão ou de outra conta que você controla) ou se é só a conexão reutilizada falando em ordem. 4) Sem payloads destrutivos e sem afetar usuários reais.

**Exemplo hipotético.** Hipótese: o scanner acusa CL.0. Você repete o caso com uma conexão e vê a segunda resposta pertencer ao segundo pedido seu, em ordem — pipelining, não smuggling. Não envia o relatório.

**Evidência e critério de sucesso.** A descrição de por que é pipelining ou por que o desacordo de parser é real, amarrada ao artigo e ao seu PoC mínimo. Sem copiar o artigo inteiro.

**Armadilha e falso positivo.** O post não transcreve o algoritmo completo no tweet; não inventamos os testes do blog. Ferramenta com FP conhecido de pipelining (o autor já comentou isso em outros posts) merece retrabalho manual.

**Fonte no X.** [@albinowax — 19/08/2025 — post](https://x.com/albinowax/status/1957812829379059861)

*Resumo fiel do post:* @albinowax pergunta se duas respostas para um request são 'só pipelining' e aponta o texto 'Beware the false false-positive: how to distinguish HTTP pipelining from request smuggling'.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 278. X-Frame-Options allow-from não é defesa no Chrome — não classifique o alerta como FP só por causa dele

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** allow-from nunca foi honrado no Chrome. Uma página autenticada que só tem esse cabeçalho (sem CSP frame-ancestors) ainda pode ser embutida nesse navegador. O 'mitigating header' que o time aponta como FP pode não mitigar o browser dos usuários. A 100 pede para não reportar ausência de X-Frame-Options na home pública. Esta é a face inversa: não descartar um clickjacking real só porque existe allow-from. Complementares, não duplicatas.

**Quando se aplica.** Quando o scanner acusa clickjacking e o time (ou você) argumenta que XFO allow-from já resolve.

**Como validar em alvo autorizado ou laboratório.** 1) Leia o cabeçalho real (allow-from vs DENY/SAMEORIGIN vs CSP frame-ancestors). 2) No laboratório, tente embutir a página autenticada da sua conta no Chrome. 3) Se o fluxo sensível renderizar no iframe, o allow-from não defendeu. 4) Reporte o fluxo (transferência, troca de e-mail), não o header isolado da home.

**Exemplo hipotético.** Hipótese: /settings/transfer tem X-Frame-Options: allow-from https://parceiro.example e nenhuma CSP. No Chrome o formulário da sua conta abre num iframe do seu laboratório. Isso sustenta o caso; a home de marketing continua fora (100).

**Evidência e critério de sucesso.** O header capturado, o iframe no Chrome e o recorte do fluxo sensível da sua conta. Sem usuário terceiro.

**Armadilha e falso positivo.** Se frame-ancestors estiver presente e correto, allow-from antigo é irrelevante. Não envie 'falta XFO' genérico.

**Fonte no X.** [@albinowax — 11/12/2018 — post](https://x.com/albinowax/status/1072492749600055297)

*Resumo fiel do post:* @albinowax: há o equívoco de que X-Frame-Options: allow-from hxxp://example.com/ impede framing. Não é seguro porque o Chrome não suporta allow-from e nunca vai suportar. Por isso, deixe de reportar o check de XFO do Burp como falso positivo.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Produtividade, automação segura e IA

### 267. Throttle na automação — e não dispare formulários de contato que uma pessoa lê do outro lado

**Categoria:** Produtividade, automação segura e IA

**Princípio e por que importa.** Automação sem ritmo vira abuso operacional mesmo quando o alvo está no escopo. Formulário de contato, 'fale conosco' e webhooks de suporte caem numa caixa humana: mil canários não são evidência, são incidente de atendimento. A 051 trata de rajada contra rate limit de login; a 264, de ausência de limite no campo de senha da exclusão. Esta é decisão metodológica de intensidade e de canal: o que não deve ser automatizado porque o destinatário é uma pessoa.

**Quando se aplica.** Antes de ligar scanner ou script em qualquer fluxo que envie e-mail, ticket ou notificação a um humano.

**Como validar em alvo autorizado ou laboratório.** 1) Liste endpoints que disparam e-mail ou fila humana (contato, suporte, convite, 'report abuse'). 2) Teste esses fluxos à mão, com a sua conta e um ou dois envios. 3) No restante da superfície, coloque delay, teto por minuto e identificação no User-Agent se a política pedir. 4) Se a política proíbe automação em algum path, obedeça.

**Exemplo hipotético.** Hipótese: o programa inclui www.alvo.example. Você não dispara 5.000 POSTs em /contact com o canário no campo mensagem; valida XSS refletido com um envio e lê a resposta HTTP, sem esperar que o time de suporte abra o ticket.

**Evidência e critério de sucesso.** Registro de que o fluxo humano foi testado com volume mínimo, e de que o restante da automação teve throttle. Sem reclamação de spam como 'prova'.

**Armadilha e falso positivo.** Alguns programas tratam flood de contato como violação, não como achado. Ausência de captcha no formulário público, sozinha, costuma ser N/A.

**Fonte no X.** [@intigriti — 25/03/2020 — post](https://x.com/intigriti/status/1242819087945908225)

*Resumo fiel do post:* @intigriti pede: se você usa automação, faça throttle dos requests ou evite spammar formulários de contato; as pessoas do outro lado agradecem.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Índice de fontes deste volume

- **201.** [@izzysecurity — 07/11/2026 — post](https://x.com/izzysecurity/status/2119154807415947668) — 07/11/2026 16:47 (America/Fortaleza)
- **202.** [@0x3bas — 15/10/2026 — post](https://x.com/0x3bas/status/2110619298276471290) — 15/10/2026 03:30 (America/Fortaleza)
- **203.** [@bugbountywizard — 31/10/2026 — post](https://x.com/bugbountywizard/status/2116507573230936140) — 31/10/2026 09:28 (America/Fortaleza)
- **204.** [@Zerodaylabowner — 26/10/2026 — post](https://x.com/Zerodaylabowner/status/2114611732656107986) — 26/10/2026 03:54 (America/Fortaleza)
- **205.** [@bugbountywizard — 01/11/2026 — post](https://x.com/bugbountywizard/status/2116879332245397930) — 01/11/2026 10:05 (America/Fortaleza)
- **206.** [@bugbountywizard — 10/10/2026 — post](https://x.com/bugbountywizard/status/2108836494102388900) — 10/10/2026 05:26 (America/Fortaleza)
- **207.** [@bugbountywizard — 28/10/2026 — post](https://x.com/bugbountywizard/status/2115294214229729301) — 28/10/2026 01:06 (America/Fortaleza)
- **208.** [@intigriti — 17/10/2026 — post](https://x.com/intigriti/status/2111383475982852117) — 17/10/2026 06:07 (America/Fortaleza)
- **209.** [@bugbountywizard — 05/11/2026 — post](https://x.com/bugbountywizard/status/2118382955831914866) — 05/11/2026 13:40 (America/Fortaleza)
- **210.** [@bugbountywizard — 13/10/2026 — post](https://x.com/bugbountywizard/status/2109848611681083717) — 13/10/2026 00:28 (America/Fortaleza)
- **211.** [@bugbountywizard — 18/10/2026 — post](https://x.com/bugbountywizard/status/2111840302545940914) — 18/10/2026 12:22 (America/Fortaleza)
- **212.** [@bugbountywizard — 17/10/2026 — post](https://x.com/bugbountywizard/status/2111349155113410618) — 17/10/2026 03:50 (America/Fortaleza)
- **213.** [@bountywriteups — 31/10/2026 — post](https://x.com/bountywriteups/status/2116454024673481062) — 31/10/2026 05:55 (America/Fortaleza)
- **214.** [@fsimonsec — 23/10/2026 — post](https://x.com/fsimonsec/status/2113745263416201593) — 23/10/2026 18:31 (America/Fortaleza)
- **215.** [@ai4cybersec — 12/10/2026 — post](https://x.com/ai4cybersec/status/2109817758028566567) — 12/10/2026 22:25 (America/Fortaleza)
- **216.** [@evaristegal0is — 16/12/2017 — post](https://x.com/evaristegal0is/status/942086222910025728) — 16/12/2017 14:37 (America/Fortaleza)
- **217.** [@EdOverflow — 19/04/2018 — post](https://x.com/EdOverflow/status/986991389178253318) — 19/04/2018 12:34 (America/Fortaleza)
- **218.** [@uraniumhacker — 19/04/2018 — post](https://x.com/uraniumhacker/status/987036977009541120) — 19/04/2018 15:35 (America/Fortaleza)
- **219.** [@sandh0t — 18/06/2018 — post](https://x.com/sandh0t/status/1008636721163067393) — 18/06/2018 06:05 (America/Fortaleza)
- **220.** [@_ayoubfathi_ — 16/02/2018 — post](https://x.com/_ayoubfathi_/status/964444632556953601) — 16/02/2018 07:21 (America/Fortaleza)
- **221.** [@NahamSec — 17/04/2018 — post](https://x.com/NahamSec/status/986296664452296704) — 17/04/2018 14:33 (America/Fortaleza)
- **222.** [@EdOverflow — 17/04/2018 — post](https://x.com/EdOverflow/status/986316960303591424) — 17/04/2018 15:54 (America/Fortaleza)
- **223.** [@nullenc0de — 20/02/2019 — post](https://x.com/nullenc0de/status/1098353013977165825) — 20/02/2019 19:45 (America/Fortaleza)
- **224.** [@soyel_mago — 19/10/2026 — post](https://x.com/soyel_mago/status/2112227905719734619) — 19/10/2026 14:02 (America/Fortaleza)
- **225.** [@lu3ky13 — 28/07/2026 — post](https://x.com/lu3ky13/status/2082088889875837393) — 28/07/2026 10:00 (America/Fortaleza)
- **226.** [@Bug_Breakdown — 04/11/2026 — post](https://x.com/Bug_Breakdown/status/2118019611191099893) — 04/11/2026 13:36 (America/Fortaleza)
- **227.** [@evanconnelly — 11/08/2023 — post](https://x.com/evanconnelly/status/1690046835220434945) — 11/08/2023 14:05 (America/Fortaleza)
- **228.** [@Rhynorater — 18/03/2023 — post](https://x.com/Rhynorater/status/1637092994322165760) — 18/03/2023 11:06 (America/Fortaleza)
- **229.** [@therceman — 27/03/2025 — post](https://x.com/therceman/status/1905242738150224105) — 27/03/2025 09:57 (America/Fortaleza)
- **230.** [@YourFinalSin — 07/03/2025 — post](https://x.com/YourFinalSin/status/1897848665693213141) — 07/03/2025 00:15 (America/Fortaleza)
- **231.** [@YourFinalSin — 30/12/2024 — post](https://x.com/YourFinalSin/status/1873901678338203680) — 30/12/2024 22:19 (America/Fortaleza)
- **232.** [@zseano — 17/11/2023 — post](https://x.com/zseano/status/1725503976160772532) — 17/11/2023 10:19 (America/Fortaleza)
- **233.** [@InsiderPhD — 02/09/2024 — post](https://x.com/InsiderPhD/status/1830584963323892076) — 02/09/2024 09:34 (America/Fortaleza)
- **234.** [@InsiderPhD — 28/12/2020 — post](https://x.com/InsiderPhD/status/1343567349421641730) — 28/12/2020 11:39 (America/Fortaleza)
- **235.** [@InsiderPhD — 12/02/2022 — post](https://x.com/InsiderPhD/status/1492662274737197059) — 12/02/2022 21:49 (America/Fortaleza)
- **236.** [@Bugcrowd — 18/02/2026 — post](https://x.com/Bugcrowd/status/2024194716959429032) — 18/02/2026 15:50 (America/Fortaleza)
- **237.** [@Bugcrowd — 12/01/2026 — post](https://x.com/Bugcrowd/status/2010675898861715897) — 12/01/2026 08:31 (America/Fortaleza)
- **238.** [@Bugcrowd — 09/06/2021 — post](https://x.com/Bugcrowd/status/1402794106183618571) — 09/06/2021 22:05 (America/Fortaleza)
- **239.** [@Hacker0x01 — 12/12/2022 — post](https://x.com/Hacker0x01/status/1602333016570953728) — 12/12/2022 13:02 (America/Fortaleza)
- **240.** [@k8em0 — 31/10/2019 — post](https://x.com/k8em0/status/1189929642658082818) — 31/10/2019 12:38 (America/Fortaleza)
- **241.** [@Copas_Sec — 29/04/2026 — post](https://x.com/Copas_Sec/status/2049506368739000615) — 29/04/2026 12:09 (America/Fortaleza)
- **242.** [@sushicomabacate — 26/10/2023 — post](https://x.com/sushicomabacate/status/1717594602188718265) — 26/10/2023 14:30 (America/Fortaleza)
- **243.** [@PedroKetzer — 06/02/2025 — post](https://x.com/PedroKetzer/status/1887566030123245945) — 06/02/2025 15:16 (America/Fortaleza)
- **244.** [@Hacker0x01 — 27/06/2018 — post](https://x.com/Hacker0x01/status/1012065032488665088) — 27/06/2018 17:08 (America/Fortaleza)
- **245.** [@Hacker0x01 — 08/07/2018 — post](https://x.com/Hacker0x01/status/1015812659432902656) — 08/07/2018 01:19 (America/Fortaleza)
- **246.** [@Hacker0x01 — 06/11/2020 — post](https://x.com/Hacker0x01/status/1324773525379375111) — 06/11/2020 14:59 (America/Fortaleza)
- **247.** [@Hacker0x01 — 14/11/2023 — post](https://x.com/Hacker0x01/status/1724541494562861443) — 14/11/2023 18:35 (America/Fortaleza)
- **248.** [@intigriti — 24/09/2022 — post](https://x.com/intigriti/status/1573638430101278723) — 24/09/2022 08:40 (America/Fortaleza)
- **249.** [@BolhaSec — 25/06/2023 — post](https://x.com/BolhaSec/status/1673069480140734470) — 25/06/2023 17:43 (America/Fortaleza)
- **250.** [@MartinMarchev — 04/01/2024 — post](https://x.com/MartinMarchev/status/1742822412104741047) — 04/01/2024 05:16 (America/Fortaleza)
- **251.** [@therceman — 13/05/2023 — post](https://x.com/therceman/status/1657467731367583748) — 13/05/2023 16:27 (America/Fortaleza)
- **252.** [@therceman — 15/10/2023 — post](https://x.com/therceman/status/1713577368688771520) — 15/10/2023 12:27 (America/Fortaleza)
- **253.** [@therceman — 29/06/2025 — post](https://x.com/therceman/status/1939421751194083638) — 29/06/2025 17:32 (America/Fortaleza)
- **254.** [@therceman — 27/06/2025 — post](https://x.com/therceman/status/1938678338408825082) — 27/06/2025 16:18 (America/Fortaleza)
- **255.** [@therceman — 25/06/2025 — post](https://x.com/therceman/status/1937936465138217268) — 25/06/2025 15:10 (America/Fortaleza)
- **256.** [@therceman — 24/06/2025 — post](https://x.com/therceman/status/1937575093179146286) — 24/06/2025 15:14 (America/Fortaleza)
- **257.** [@therceman — 19/06/2025 — post](https://x.com/therceman/status/1935796384810385421) — 19/06/2025 17:26 (America/Fortaleza)
- **258.** [@therceman — 10/07/2025 — post](https://x.com/therceman/status/1943378315554799979) — 10/07/2025 15:34 (America/Fortaleza)
- **259.** [@therceman — 20/10/2023 — post](https://x.com/therceman/status/1715443973970423855) — 20/10/2023 16:04 (America/Fortaleza)
- **260.** [@therceman — 21/10/2023 — post](https://x.com/therceman/status/1715843182108303593) — 21/10/2023 18:31 (America/Fortaleza)
- **261.** [@therceman — 17/10/2023 — post](https://x.com/therceman/status/1714349702609600714) — 17/10/2023 15:36 (America/Fortaleza)
- **262.** [@therceman — 23/06/2024 — post](https://x.com/therceman/status/1804985640796516390) — 23/06/2024 18:11 (America/Fortaleza)
- **263.** [@therceman — 24/06/2024 — post](https://x.com/therceman/status/1805311705188110469) — 24/06/2024 15:47 (America/Fortaleza)
- **264.** [@alone_breecher — 22/05/2023 — post](https://x.com/alone_breecher/status/1660751480943697920) — 22/05/2023 17:56 (America/Fortaleza)
- **265.** [@0x2458 — 09/01/2024 — post](https://x.com/0x2458/status/1744666573707817319) — 09/01/2024 07:25 (America/Fortaleza)
- **266.** [@intigriti — 17/09/2022 — post](https://x.com/intigriti/status/1571101909414551559) — 17/09/2022 08:40 (America/Fortaleza)
- **267.** [@intigriti — 25/03/2020 — post](https://x.com/intigriti/status/1242819087945908225) — 25/03/2020 11:22 (America/Fortaleza)
- **268.** [@intigriti — 01/05/2020 — post](https://x.com/intigriti/status/1256183450622668802) — 01/05/2020 08:27 (America/Fortaleza)
- **269.** [@intigriti — 24/04/2020 — post](https://x.com/intigriti/status/1253676624488398850) — 24/04/2020 10:26 (America/Fortaleza)
- **270.** [@intigriti — 10/04/2020 — post](https://x.com/intigriti/status/1248588962505113600) — 10/04/2020 09:29 (America/Fortaleza)
- **271.** [@intigriti — 13/02/2020 — post](https://x.com/intigriti/status/1227956931454783489) — 13/02/2020 11:05 (America/Fortaleza)
- **272.** [@EdOverflow — 07/02/2021 — post](https://x.com/EdOverflow/status/1358441647059664898) — 07/02/2021 12:45 (America/Fortaleza)
- **273.** [@EdOverflow — 31/10/2019 — post](https://x.com/EdOverflow/status/1189908868282929154) — 31/10/2019 11:15 (America/Fortaleza)
- **274.** [@EdOverflow — 09/04/2019 — post](https://x.com/EdOverflow/status/1115629700230057984) — 09/04/2019 11:57 (America/Fortaleza)
- **275.** [@EdOverflow — 17/04/2018 — post](https://x.com/EdOverflow/status/986214497965740032) — 17/04/2018 09:07 (America/Fortaleza)
- **276.** [@albinowax — 19/08/2025 — post](https://x.com/albinowax/status/1957812829379059861) — 19/08/2025 11:32 (America/Fortaleza)
- **277.** [@albinowax — 04/04/2024 — post](https://x.com/albinowax/status/1775886421234221402) — 04/04/2024 11:01 (America/Fortaleza)
- **278.** [@albinowax — 11/12/2018 — post](https://x.com/albinowax/status/1072492749600055297) — 11/12/2018 11:06 (America/Fortaleza)
- **279.** [@albinowax — 28/04/2022 — post](https://x.com/albinowax/status/1519665258054537217) — 28/04/2022 10:10 (America/Fortaleza)
- **280.** [@therceman — 11/10/2023 — post](https://x.com/therceman/status/1712056989633630716) — 11/10/2023 07:46 (America/Fortaleza)
- **281.** [@therceman — 11/10/2023 — post](https://x.com/therceman/status/1712053145826734522) — 11/10/2023 07:30 (America/Fortaleza)
- **282.** [@therceman — 09/10/2023 — post](https://x.com/therceman/status/1711440292736319558) — 09/10/2023 14:55 (America/Fortaleza)
- **283.** [@therceman — 07/10/2023 — post](https://x.com/therceman/status/1710765899857232141) — 07/10/2023 18:15 (America/Fortaleza)
- **284.** [@therceman — 13/10/2023 — post](https://x.com/therceman/status/1712945067155988711) — 13/10/2023 18:35 (America/Fortaleza)
- **285.** [@therceman — 14/10/2023 — post](https://x.com/therceman/status/1713147697782251546) — 14/10/2023 08:00 (America/Fortaleza)
- **286.** [@therceman — 04/10/2023 — post](https://x.com/therceman/status/1709612705412260080) — 04/10/2023 13:53 (America/Fortaleza)
- **287.** [@therceman — 30/09/2023 — post](https://x.com/therceman/status/1708139147305623912) — 30/09/2023 12:18 (America/Fortaleza)
- **288.** [@therceman — 29/09/2023 — post](https://x.com/therceman/status/1707648023268938127) — 29/09/2023 03:46 (America/Fortaleza)
- **289.** [@therceman — 01/10/2023 — post](https://x.com/therceman/status/1708581493797224526) — 01/10/2023 17:35 (America/Fortaleza)
- **290.** [@therceman — 24/09/2023 — post](https://x.com/therceman/status/1705862114571591712) — 24/09/2023 05:29 (America/Fortaleza)
- **291.** [@therceman — 03/07/2024 — post](https://x.com/therceman/status/1808417992155210083) — 03/07/2024 05:30 (America/Fortaleza)
- **292.** [@therceman — 01/07/2025 — post](https://x.com/therceman/status/1940126180465586223) — 01/07/2025 16:11 (America/Fortaleza)
- **293.** [@therceman — 05/07/2025 — post](https://x.com/therceman/status/1941575106238742967) — 05/07/2025 16:09 (America/Fortaleza)
- **294.** [@therceman — 14/06/2025 — post](https://x.com/therceman/status/1933929371066159424) — 14/06/2025 13:47 (America/Fortaleza)
- **295.** [@therceman — 02/10/2023 — post](https://x.com/therceman/status/1708928430081818992) — 02/10/2023 16:34 (America/Fortaleza)
- **296.** [@therceman — 06/10/2023 — post](https://x.com/therceman/status/1710302738326692085) — 06/10/2023 11:35 (America/Fortaleza)
- **297.** [@intigriti — 30/03/2020 — post](https://x.com/intigriti/status/1244622523297390592) — 30/03/2020 10:48 (America/Fortaleza)
- **298.** [@zseano — 23/12/2021 — post](https://x.com/zseano/status/1473969273810960384) — 23/12/2021 07:50 (America/Fortaleza)
- **299.** [@zseano — 30/03/2020 — post](https://x.com/zseano/status/1244629056605347845) — 30/03/2020 11:14 (America/Fortaleza)
- **300.** [@zseano — 25/06/2021 — post](https://x.com/zseano/status/1408409824094732291) — 25/06/2021 10:00 (America/Fortaleza)

---

## Contagem das fontes deste volume

- Dicas: **100** (201–300)
- Posts únicos do X citados: **100**
- Autores únicos citados: **35**
- Fichas com reuso transparente de um post já citado neste volume: 213
- Autores (ordem alfabética): @0x2458, @0x3bas, @_ayoubfathi_, @ai4cybersec, @albinowax, @alone_breecher, @BolhaSec, @bountywriteups, @Bug_Breakdown, @bugbountywizard, @Bugcrowd, @Copas_Sec, @EdOverflow, @evanconnelly, @evaristegal0is, @fsimonsec, @Hacker0x01, @InsiderPhD, @intigriti, @izzysecurity, @k8em0, @lu3ky13, @MartinMarchev, @NahamSec, @nullenc0de, @PedroKetzer, @Rhynorater, @sandh0t, @soyel_mago, @sushicomabacate, @therceman, @uraniumhacker, @YourFinalSin, @Zerodaylabowner, @zseano

Fim do volume 201–300. Total acumulado validado: 300/1000 (100 originais + 100 no volume 101–200 + 100 neste). Faltam 700 para o pedido de +900. Produzido em 8 de novembro de 2026 (America/Fortaleza) a partir de leituras públicas no X, sem publicar, curtir, seguir ou contatar nenhuma conta.
