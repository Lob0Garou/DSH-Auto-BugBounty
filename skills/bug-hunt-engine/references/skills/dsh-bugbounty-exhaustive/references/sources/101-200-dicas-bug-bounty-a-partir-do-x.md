# 100 dicas de bug bounty a partir do X — volume 101–200

**Continuação do guia prático para hunters em HackerOne e Bugcrowd**

Pesquisa pública no X compilada em 8 de novembro de 2026 (America/Fortaleza).  
Texto em português brasileiro. Este volume acrescenta as fichas **101 a 200**, sem repetir semanticamente as 001–100 do volume original.

O original permanece em `/workspace/100-dicas-bug-bounty-a-partir-do-x.pdf` e `.md` (não alterado).

---

## Aviso de escopo e uso autorizado (vale para todas as fichas deste volume)

Teste **somente** alvos com autorização explícita: programas de bug bounty ou VDP, laboratórios oficiais e aplicações suas. Escopo inclui operações, dados, intensidade, ferramentas e uso de IA. Exemplos são hipotéticos e usam contas, canários e dados que o hunter controla. Este guia **não** recomenda exfiltrar segredos, manter persistência, evadir WAF ou limites sem permissão, nem causar impacto destrutivo. Técnicas dual-use (SSRF, command injection, SAML, LDAP) pedem evidência mínima e limpeza. Relatos no X não são prova universal.

A orientação ética global está aqui para não repetir o mesmo parágrafo em cada ficha.

---

## Como este volume foi feito

- **Origem:** leituras públicas no X (`search_posts_all`), com paginação e consultas por lacunas (SAML, OAuth/state, mobile, nuvem, recon diferencial, lógica, triagem) e reaproveitamento de candidatos do corpus da primeira edição que **não** tinham sido usados.
- **Deduplicação:** cada ficha varia mecanismo, hipótese, procedimento de evidência, contexto material ou uma decisão metodológica real em relação às 001–100 e às irmãs deste volume. Não é reformulação nem combinação artificial vetor×endpoint.
- **Autores:** 25 autores distintos; não nos limitamos aos dois autores mais frequentes da primeira edição.
- **Posts:** 94 URLs únicas para 100 fichas. Fichas que compartilham um post o declaram (um tweet com várias teses independentes).
- **Fontes mais finas:** alguns posts (sobretudo roundups de write-ups) nomeiam a classe e apontam um artigo; o resumo fiel para no texto visível e a elaboração é do guia.
- **Imagens:** conteúdo técnico que existia só em card/imagem não foi inventado.
- **Sem testes em alvos reais, sem publicação, likes ou follows.**

---

## O que este volume acrescenta (leitura rápida)

Se você já leu as 001–100, priorize aqui:

1. **Mecanismos que a primeira edição não isolou:** SSI, SQLi de segunda ordem, remember-me, DNS rebinding, takeover por NS, .git, R2 .dev, Salesforce self-signup, hd= do Google, SOME/JSONP em WordPress, cupom com espaço, LDAP anônimo, SAML wrapping, login CSRF OAuth, postMessage, CSPT, cookie tossing, command injection, MCP exposto, CORS `null`.
2. **Recon que não é só subdomínio:** aquisições, ASN, WHOIS reverso, trackers, Shodan/índices, vagas, CSS, slides, Reddit, fotos oficiais, Project Sonar, JS de áreas OOS (ler, não atacar).
3. **Decisões de método e de relatório:** não inflar Critical, text injection não é XSS, RTFM, objetivo antes de payload, não desistir no 403, tip viral pode estar errado, seguir a cadeia, nomear a classe, trabalhar com o programa depois do envio, IA fraca em lógica.
4. **OAuth/sessão além do básico:** revogação de refresh, scope extra, migração que apaga 2FA, verificação por parâmetro, pré-ATO, homógrafo IDN.

---

## Sumário

### Programas, escopo e autorização

- [171. Janela de patch de CVE pública: quando o programa avisa que acabou, o achado entra no jogo](#-171-janela de patch de cve pública: quando o programa avisa que acabou, o achado entra no jogo)
- [185. Código velho continua pagando: programas maduros não estão 'já vasculhados demais'](#-185-código velho continua pagando: programas maduros não estão 'já vasculhados demais')

### Reconhecimento e superfície

- [104. Plugins WordPress vazam versões, rotas e às vezes segredos em arquivos estáticos](#-104-plugins wordpress vazam versões, rotas e às vezes segredos em arquivos estáticos)
- [106. Takeover por delegação NS pendurada é outro bug que o CNAME órfão](#-106-takeover por delegação ns pendurada é outro bug que o cname órfão)
- [109. Forced browsing: o arquivo existe sem hiperlink — .env, zip e backups no docroot](#-109-forced browsing: o arquivo existe sem hiperlink — .env, zip e backups no docroot)
- [115. Diretório .git exposto entrega o repositório, não só um arquivo solto](#-115-diretório .git exposto entrega o repositório, não só um arquivo solto)
- [123. package.json em produção às vezes traz a credencial que o front não deveria ter](#-123-package.json em produção às vezes traz a credencial que o front não deveria ter)
- [127. Arquivos .swp do vim guardam o buffer — strings e vim -r leem o que o editor deixou](#-127-arquivos .swp do vim guardam o buffer — strings e vim -r leem o que o editor deixou)
- [133. Datasets públicos (Project Sonar e similares) revelam hosts que o enumerador de subdomínio não vê](#-133-datasets públicos (project sonar e similares) revelam hosts que o enumerador de subdomínio não vê)
- [136. GitLab: o path /-/snippets em instância mal configurada entrega código e credenciais](#-136-gitlab: o path /-/snippets em instância mal configurada entrega código e credenciais)
- [139. Ferramentas de desenvolvimento esquecidas em produção são superfície, não enfeite](#-139-ferramentas de desenvolvimento esquecidas em produção são superfície, não enfeite)
- [140. Takeover de DNS rende mais com uma lista curada de fingerprints do que no chute](#-140-takeover de dns rende mais com uma lista curada de fingerprints do que no chute)
- [141. Nomes internos já vazaram em datasets — procure-os antes de inventar wordlists](#-141-nomes internos já vazaram em datasets — procure-os antes de inventar wordlists)
- [143. RTFM: a documentação oficial costuma revelar o bug antes do primeiro payload](#-143-rtfm: a documentação oficial costuma revelar o bug antes do primeiro payload)
- [144. Vagas de emprego da empresa revelam projetos, nuvem e o que ainda não tem dono de segurança](#-144-vagas de emprego da empresa revelam projetos, nuvem e o que ainda não tem dono de segurança)
- [145. Folhas CSS demais às vezes apontam endpoints e estados que a UI não mostra](#-145-folhas css demais às vezes apontam endpoints e estados que a ui não mostra)
- [146. Fotos oficiais e do escritório às vezes mostram senhas no quadro — trate como dado público vazado](#-146-fotos oficiais e do escritório às vezes mostram senhas no quadro — trate como dado público vazado)
- [148. SlideShare e apresentações públicas vazam arquitetura, lógica e screenshots de admin](#-148-slideshare e apresentações públicas vazam arquitetura, lógica e screenshots de admin)
- [151. Páginas fora de escopo servem para ler, não para atacar: elas denunciam o que o alvo no escopo esconde](#-151-páginas fora de escopo servem para ler, não para atacar: elas denunciam o que o alvo no escopo esconde)
- [153. Reddit também é recon: reclamações, screenshots e 'estamos migrando o endpoint'](#-153-reddit também é recon: reclamações, screenshots e 'estamos migrando o endpoint')
- [156. JS e HTML de áreas fora de escopo ainda citam buckets e ferramentas internas](#-156-js e html de áreas fora de escopo ainda citam buckets e ferramentas internas)
- [159. Host desconhecido no event log do Burp pode ser um recurso incluído pronto para takeover](#-159-host desconhecido no event log do burp pode ser um recurso incluído pronto para takeover)
- [162. Aquisições entram no mapa: o programa herda produtos, DNS e dívida de segurança](#-162-aquisições entram no mapa: o programa herda produtos, dns e dívida de segurança)
- [163. Enumere o ASN: IPs da organização revelam hosts que o DNS público não nomeia](#-163-enumere o asn: ips da organização revelam hosts que o dns público não nomeia)
- [164. WHOIS reverso: o mesmo registrante ou e-mail administrativo puxa domínios irmãos](#-164-whois reverso: o mesmo registrante ou e-mail administrativo puxa domínios irmãos)
- [165. Trackers de anúncio e analytics denunciam propriedades digitais que o DNS da marca não lista](#-165-trackers de anúncio e analytics denunciam propriedades digitais que o dns da marca não lista)
- [166. Shodan e buscadores de dispositivos: use-os como índice passivo, não como scanner seu](#-166-shodan e buscadores de dispositivos: use-os como índice passivo, não como scanner seu)

### Metodologia manual

- [134. Dica viral pode estar errada: a Intigriti já retirou um tip de RCE em Rails que não era preciso](#-134-dica viral pode estar errada: a intigriti já retirou um tip de rce em rails que não era preciso)
- [135. Pense em cadeia: XSS em domínio sandbox + vazamento + CSRF + OAuth pode virar ATO](#-135-pense em cadeia: xss em domínio sandbox + vazamento + csrf + oauth pode virar ato)
- [142. 403 é um sinal de que o recurso existe — não é o fim do teste](#-142-403 é um sinal de que o recurso existe — não é o fim do teste)
- [147. Caça por objetivo ('quero X do usuário Y') supera o tour de vulnerabilidades de livro](#-147-caça por objetivo ('quero x do usuário y') supera o tour de vulnerabilidades de livro)
- [175. Não pare no primeiro bug: listing leva a config, que leva a host interno, que leva a outra classe](#-175-não pare no primeiro bug: listing leva a config, que leva a host interno, que leva a outra classe)
- [181. Se o tip não funcionou no seu programa, descubra por quê — o controle que bloqueou é a próxima hipótese](#-181-se o tip não funcionou no seu programa, descubra por quê — o controle que bloqueou é a próxima hipótese)
- [182. Tem gente achando bug sem 'recon de verdade': o produto entendido às vezes vale mais que a wordlist](#-182-tem gente achando bug sem 'recon de verdade': o produto entendido às vezes vale mais que a wordlist)

### Auth, authZ e IDOR

- [124. Salesforce Aura: um cadastro aberto contorna o 'só usuários autenticados'](#-124-salesforce aura: um cadastro aberto contorna o 'só usuários autenticados')
- [174. Quando trocar o ID dá 403, enviar id[]=[seu, da vítima] às vezes devolve os dois objetos](#-174-quando trocar o id dá 403, enviar id[]=[seu, da vítima] às vezes devolve os dois objetos)
- [186. Se você não consegue ler o recurso, convide alguém (sua segunda conta) que o endpoint trate como membro](#-186-se você não consegue ler o recurso, convide alguém (sua segunda conta) que o endpoint trate como membro)
- [194. Um login, vários clientes: bypass de autenticação cross-tenant em SaaS multi-inquilino](#-194-um login, vários clientes: bypass de autenticação cross-tenant em saas multi-inquilino)

### APIs e GraphQL

- [105. SQLi de segunda ordem: o payload sossega no armazenamento e quebra outra query depois](#-105-sqli de segunda ordem: o payload sossega no armazenamento e quebra outra query depois)
- [117. Parâmetros GET e POST escondidos no formulário HTML ainda são superfície](#-117-parâmetros get e post escondidos no formulário html ainda são superfície)
- [120. Propriedades extras no JSON de resposta são candidatos a mass assignment na volta](#-120-propriedades extras no json de resposta são candidatos a mass assignment na volta)
- [125. Codificar ?, # e / na API vira path traversal quando o gateway decodifica tarde demais](#-125-codificar ?, # e / na api vira path traversal quando o gateway decodifica tarde demais)
- [177. WebSocket não herda automaticamente a autorização do REST: teste o canal depois do upgrade](#-177-websocket não herda automaticamente a autorização do rest: teste o canal depois do upgrade)
- [187. Client-side path traversal: o front monta a URL errada e o browser pede o objeto da vítima](#-187-client-side path traversal: o front monta a url errada e o browser pede o objeto da vítima)
- [195. GraphQL: a mutation 'segura' ainda pode devolver um campo vizinho que a authZ esqueceu](#-195-graphql: a mutation 'segura' ainda pode devolver um campo vizinho que a authz esqueceu)

### Lógica de negócio, pagamentos e estados

- [130. Espaço no final do cupom: o cliente faz trim, o servidor compara o valor cru e o código 'novo' empilha](#-130-espaço no final do cupom: o cliente faz trim, o servidor compara o valor cru e o código 'novo' empilha)
- [138. null e array vazio são valores, não 'ausência': eles furam a lógica do backend](#-138-null e array vazio são valores, não 'ausência': eles furam a lógica do backend)

### Sessão, OAuth e ATO

- [103. Cookie 'remember me' previsível é autenticação persistente sem senha](#-103-cookie 'remember me' previsível é autenticação persistente sem senha)
- [112. Bypass de verificação de e-mail por variação do endereço, não por troca no perfil](#-112-bypass de verificação de e-mail por variação do endereço, não por troca no perfil)
- [113. Homógrafo IDN no e-mail: o que você lê não é o que o backend registra](#-113-homógrafo idn no e-mail: o que você lê não é o que o backend registra)
- [126. No login Google de ativo restrito, o parâmetro hd= pode abrir a porta ao seu e-mail](#-126-no login google de ativo restrito, o parâmetro hd= pode abrir a porta ao seu e-mail)
- [172. Revogar o app OAuth não basta se o refresh token antigo ainda gera acesso](#-172-revogar o app oauth não basta se o refresh token antigo ainda gera acesso)
- [183. Verificação de e-mail que aceita um parâmetro 'já verificado' é um checkbox, não um fator](#-183-verificação de e-mail que aceita um parâmetro 'já verificado' é um checkbox, não um fator)
- [184. Pré-ATO: mudar e-mail sem verificar + sessão que não morre reserva a conta da vítima antes dela existir](#-184-pré-ato: mudar e-mail sem verificar + sessão que não morre reserva a conta da vítima antes dela existir)
- [188. Login CSRF em OAuth: sem state, o code da vítima pode ser resgatado na sua sessão](#-188-login csrf em oauth: sem state, o code da vítima pode ser resgatado na sua sessão)
- [189. SAML: mover a assinatura para o nó errado faz o IdP 'validar' um assertion que você reescreveu](#-189-saml: mover a assinatura para o nó errado faz o idp 'validar' um assertion que você reescreveu)
- [192. Escopo OAuth que o consent screen não mostrou: o token chega com permissão extra](#-192-escopo oauth que o consent screen não mostrou: o token chega com permissão extra)
- [193. Migração de conta via OAuth que apaga o 2FA: o atalho social vira downgrade de autenticação](#-193-migração de conta via oauth que apaga o 2fa: o atalho social vira downgrade de autenticação)

### XSS e cliente

- [110. XSS no gerador de PDF: o script vive no documento renderizado, não na página HTML](#-110-xss no gerador de pdf: o script vive no documento renderizado, não na página html)
- [116. Se o XSS não dispara no HTML, tente o mesmo sink pela API](#-116-se o xss não dispara no html, tente o mesmo sink pela api)
- [121. O nome do parâmetro também é um sink de XSS, não só o valor](#-121-o nome do parâmetro também é um sink de xss, não só o valor)
- [129. CSP rígida em WordPress ainda cai por JSONP e Same Origin Method Execution](#-129-csp rígida em wordpress ainda cai por jsonp e same origin method execution)
- [149. Blind XSS no User-Agent do formulário de contato: o viewer é o painel interno, não a página pública](#-149-blind xss no user-agent do formulário de contato: o viewer é o painel interno, não a página pública)
- [180. postMessage sem checagem de origin: o iframe do alvo executa o que outro site mandar](#-180-postmessage sem checagem de origin: o iframe do alvo executa o que outro site mandar)
- [198. Cookie tossing: um XSS stored em um irmão do domínio planta o cookie que força o próximo login](#-198-cookie tossing: um xss stored em um irmão do domínio planta o cookie que força o próximo login)

### SSRF e validação de impacto

- [102. SSRF por cadeia de redirecionamento: o allowlist valida o primeiro hop, não o último](#-102-ssrf por cadeia de redirecionamento: o allowlist valida o primeiro hop, não o último)
- [107. DNS rebinding quebra o filtro que resolve o hostname uma só vez](#-107-dns rebinding quebra o filtro que resolve o hostname uma só vez)
- [132. Listas de bypass de URL (open redirect e SSRF) existem para o parser, não para o WAF](#-132-listas de bypass de url (open redirect e ssrf) existem para o parser, não para o waf)
- [154. Alfanuméricos circulados (ⓔⓧⓐⓜⓟⓛⓔ) furam deny-lists de host em SSRF e open redirect](#-154-alfanuméricos circulados (ⓔⓧⓐⓜⓟⓛⓔ) furam deny-lists de host em ssrf e open redirect)
- [157. Olhe os headers da requisição que o servidor faz para fora: às vezes vai um Bearer junto](#-157-olhe os headers da requisição que o servidor faz para fora: às vezes vai um bearer junto)

### Uploads, cache, CORS e outros vetores

- [101. SSI: includes no servidor ainda executam o que o HTML clássico só exibiria](#-101-ssi: includes no servidor ainda executam o que o html clássico só exibiria)
- [108. Directory listing não é 'só um índice': é o mapa do que ninguém linkou](#-108-directory listing não é 'só um índice': é o mapa do que ninguém linkou)
- [114. Open redirect pelo path, não pelo esquema: o filtro bloqueia //evil e libera /\evil](#-114-open redirect pelo path, não pelo esquema: o filtro bloqueia //evil e libera /\evil)
- [137. Upload: um # encoded (%23) pode enganar o filtro de extensão](#-137-upload: um # encoded (%23) pode enganar o filtro de extensão)
- [150. Open redirect à la Black2Fan: uma wordlist de destinos no dirsearch encontra o parâmetro que a UI não mostra](#-150-open redirect à la black2fan: uma wordlist de destinos no dirsearch encontra o parâmetro que a ui não mostra)
- [191. CRLF: uma quebra de linha no input vira header (ou log) que você não deveria controlar](#-191-crlf: uma quebra de linha no input vira header (ou log) que você não deveria controlar)
- [197. Command injection: o input que o servidor entrega ao shell não é 'mais um XSS de backend'](#-197-command injection: o input que o servidor entrega ao shell não é 'mais um xss de backend')
- [200. Origin null no CORS não é um detalhe: sandboxes e arquivos locais herdam a permissão](#-200-origin null no cors não é um detalhe: sandboxes e arquivos locais herdam a permissão)

### Mobile e nuvem

- [111. Takeover de bucket S3 por referência pendurada não é o mesmo que listing](#-111-takeover de bucket s3 por referência pendurada não é o mesmo que listing)
- [122. Cloudflare R2 com .dev ligado publica o bucket inteiro para teste — e às vezes esquece de desligar](#-122-cloudflare r2 com .dev ligado publica o bucket inteiro para teste — e às vezes esquece de desligar)
- [128. APKLeaks (e similares) extraem URLs e segredos do APK sem você caçar string à mão](#-128-apkleaks (e similares) extraem urls e segredos do apk sem você caçar string à mão)
- [131. LDAP anonymous bind ainda devolve gente e infra quando ninguém pediu autenticação](#-131-ldap anonymous bind ainda devolve gente e infra quando ninguém pediu autenticação)
- [161. O APK é uma lista de hosts: extraia endpoints e hostnames antes de pensar em port scan](#-161-o apk é uma lista de hosts: extraia endpoints e hostnames antes de pensar em port scan)
- [173. URL pré-assinada: teste expiração, verbos, reuso e overwrite — o link não é um detalhe](#-173-url pré-assinada: teste expiração, verbos, reuso e overwrite — o link não é um detalhe)
- [190. Buckets de nuvem da marca aparecem em dorks: backups e faturas não deveriam ser índice do Google](#-190-buckets de nuvem da marca aparecem em dorks: backups e faturas não deveriam ser índice do google)
- [196. Ponte JavaScript do WebView: a página na WebView fala com o telefone se o interface estiver exposto](#-196-ponte javascript do webview: a página na webview fala com o telefone se o interface estiver exposto)

### Evidência, relatório e triagem

- [118. Pense duas vezes antes de marcar o relatório como Critical](#-118-pense duas vezes antes de marcar o relatório como critical)
- [119. Injeção de texto não vira XSS porque você deu outro nome](#-119-injeção de texto não vira xss porque você deu outro nome)
- [152. Ao reportar XSS, não use só alert(1) — mostre um impacto que a triagem consiga traduzir](#-152-ao reportar xss, não use só alert(1) — mostre um impacto que a triagem consiga traduzir)
- [158. PoC em YouTube unlisted: as views mostram se a triagem abriu o vídeo — e o arquivo não some do e-mail](#-158-poc em youtube unlisted: as views mostram se a triagem abriu o vídeo — e o arquivo não some do e-mail)
- [169. Depois do Submit começa outro trabalho: a HackerOne abriu clínica sobre como lidar com programas](#-169-depois do submit começa outro trabalho: a hackerone abriu clínica sobre como lidar com programas)
- [176. Banner de versão não é RCE: PHP2Shell (e similares) exigem condição real, não só o número](#-176-banner de versão não é rce: php2shell (e similares) exigem condição real, não só o número)
- [178. Duplicata no JS atual não encerra o caso: o snapshot antigo do Wayback pode ser outro vazamento](#-178-duplicata no js atual não encerra o caso: o snapshot antigo do wayback pode ser outro vazamento)
- [179. Dê nome ao monstro: se você não classifica o bug, a triagem também não consegue defendê-lo](#-179-dê nome ao monstro: se você não classifica o bug, a triagem também não consegue defendê-lo)

### Produtividade, automação segura e IA

- [155. GNU parallel no recon: mais throughput com a mesma wordlist, sem transformar o alvo em DoS](#-155-gnu parallel no recon: mais throughput com a mesma wordlist, sem transformar o alvo em dos)
- [160. Siga no GitHub os hunters que você respeita e olhe o que eles estreitaram ou fizeram fork](#-160-siga no github os hunters que você respeita e olhe o que eles estreitaram ou fizeram fork)
- [167. Pesquisadores dizem que IA ainda é fraca em lógica de negócio e em exploits encadeados — reserve isso para você](#-167-pesquisadores dizem que ia ainda é fraca em lógica de negócio e em exploits encadeados — reserve isso para você)
- [168. Com a rotina sendo commodity, o chão sobe — mire o trabalho mais complexo que o programa já paga](#-168-com a rotina sendo commodity, o chão sobe — mire o trabalho mais complexo que o programa já paga)
- [170. A maioria dos researchers já monta agentes, MCP ou pipelines — o diferencial é o contexto pequeno e o humano no loop](#-170-a maioria dos researchers já monta agentes, mcp ou pipelines — o diferencial é o contexto pequeno e o humano no loop)
- [199. Servidor MCP exposto é superfície nova: do recon ao OAuth frouxo do próprio agente](#-199-servidor mcp exposto é superfície nova: do recon ao oauth frouxo do próprio agente)

---

## Programas, escopo e autorização

### 171. Janela de patch de CVE pública: quando o programa avisa que acabou, o achado entra no jogo

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** Depois de um CVE amplo, programas responsáveis pedem um período de correção e só então autorizam o teste daquela classe na infra deles. Caçar durante a janela pode ser OOS ou até hostil; caçar depois, no ativo listado, é exatamente o que o anúncio pede. Hunters ou disparam o exploit no dia do advisory (e levam aviso) ou esquecem o programa quando a janela fecha — que é quando o residual paga.

**Quando se aplica.** Quando um programa ou plataforma anuncia janela de patch para um CVE específico e, depois, a reabertura. Não generalize a infra da HackerOne para outros alvos.

**Como validar em alvo autorizado ou laboratório.** 1) Guarde o texto e a data do anúncio (abertura e fechamento da janela). 2) Confirme que o seu ativo está no escopo atual. 3) Verifique a versão/comportamento residual com evidência mínima, sem payload destrutivo. 4) Envie só o que ainda reproduzir, com impacto claro. 5) Não use o CVE como desculpa para varrer IPs sem amarração (166).

**Exemplo hipotético.** Hipótese: o programa declara a janela de um CVE de parser encerrada. No seu host no wildcard a versão antiga ainda responde de um jeito documentado no advisory. Você demonstra o comportamento mínimo e para.

**Evidência e critério de sucesso.** Recorte datado do anúncio + evidência da condição residual no ativo autorizado.

**Armadilha e falso positivo.** Aplicar o mesmo CVE em um programa que não fez esse anúncio, ou durante a janela, é recusa certa e risco de ban.

**Fonte no X.** [@Hacker0x01 — 22/10/2026 — post](https://x.com/Hacker0x01/status/2113322319196152211)

*Resumo fiel do post:* A HackerOne comunicou que as instâncias PHP conhecidamente vulneráveis na infra operada por eles foram corrigidas e que, concluída a janela de patch, achados passam a estar no escopo do programa de bounty deles, pedindo que quem vir algo que tenha escapado reporte com evidência clara.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 185. Código velho continua pagando: programas maduros não estão 'já vasculhados demais'

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** A ficha 005 manda olhar o que mudou ontem. Esta manda não abandonar o que não mudou: invariantes profundas, pontas raramente tocadas e premissas de 'isso sempre foi assim' sobrevivem a anos de hunters rasos. Iniciantes fogem de alvos 'velhos' por medo de duplicata. Os números da Immunefi (em DeFi, mas a lição de método vale) mostram críticos tardios no mesmo código.

**Quando se aplica.** Programas longos em que você já tem mapa e suspeita de um fluxo 'chato' que ninguém descreve nos write-ups recentes. Também quando o changelog parou e o produto segue crítico (billing, custódia, permissões).

**Como validar em alvo autorizado ou laboratório.** 1) Escolha um fluxo antigo e desenhe a invariante ('um empréstimo não pode ser liquidado duas vezes', 'um convite expira'). 2) Teste as bordas atuais, não o tutorial de 2022. 3) Compare com issues públicas já corrigidas para não reenviar o mesmo. 4) Não interprete 'código velho' como licença para exploits destrutivos.

**Exemplo hipotético.** Hipótese: o endpoint de cancelamento de assinatura existe desde 2019. Você descobre que cancelar e reativar em sequência reaplica um crédito promocional de boas-vindas — lógica que caçadores novos nunca abriram.

**Evidência e critério de sucesso.** O comportamento atual, não a idade do arquivo. A estatística da Immunefi contextualiza a decisão de ficar; não é gravidade do seu caso.

**Armadilha e falso positivo.** O post é sobre protocolos on-chain. A transferência da lição para web/SaaS é elaboração do guia: a estatística não prova que o seu SaaS está vulnerável.

**Fonte no X.** [@immunefi — 06/11/2026 — post](https://x.com/immunefi/status/2118731893893919044)

*Resumo fiel do post:* A Immunefi observa que, em 2026, dezenas de protocolos de lending/CDP foram hackeados e que a maioria já estava no ar há mais de um ano. No bounty deles, 1 em 3 críticos veio um ano ou mais após o programa abrir. Bugs continuam aparecendo em código antigo.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Reconhecimento e superfície

### 104. Plugins WordPress vazam versões, rotas e às vezes segredos em arquivos estáticos

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** O ecossistema WordPress publica, por convenção, readme.txt, changelog e assets em /wp-content/plugins/<slug>/. Esses arquivos não são 'código-fonte secreto', mas revelam versão exata, hooks e, em plugins mal empacotados, leftovers de configuração. A versão exata muda a hipótese (CVE aplicável versus rumor). Às vezes o próprio plugin deixa uma chave de API de mapa, um endpoint de debug ou um backup. É recon material, não 'WordPress desatualizado = bounty'.

**Quando se aplica.** Alvos que são ou hospedam WordPress no escopo, incluindo wp-content acessível, lojas e jornalismo. Confirme que o programa não marca disclosure de versão como inelegível.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique slugs em HTML, CSS e JS (/wp-content/plugins/foo/). 2) Recupere apenas readme.txt, readme.md e changelog do plugin no mesmo host no escopo. 3) Anote versão e compare com avisos públicos sem disparar exploit de RCE. 4) Procure leftovers óbvios (config.example, .env.bak) no mesmo diretório — sem directory brute agressivo. 5) Se achar uma chave, prove posse mínima (um request inofensivo à API da chave, se autorizada) e revogue/não abuse.

**Exemplo hipotético.** Hipótese: /wp-content/plugins/invoice-export/readme.txt declara a versão 2.3.1 e um changelog 'fixed unauthorized download'. Você testa o endpoint documentado de exportação só com as suas faturas — e confirma se a correção existe de fato.

**Evidência e critério de sucesso.** URL do arquivo estático, trecho não sensível que fundamenta a hipótese, e o comportamento do endpoint correspondente nas suas contas. Versão sozinha raramente paga.

**Armadilha e falso positivo.** Muitos programas listam 'software version disclosure' como N/A. Não transforme um readme público em relatório de RCE sem explorar o bug no seu ambiente autorizado.

**Fonte no X.** [@yogsec — 08/11/2026 — post](https://x.com/yogsec/status/2119391936079704117)

*Resumo fiel do post:* O autor descreve vazamento de informação sensível via plugin WordPress: readme.txt, changelog e endpoints de plugin que expõem versões, chaves ou dados de configuração. O tweet lista sinais e o teste de buscar esses arquivos conhecidos.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 106. Takeover por delegação NS pendurada é outro bug que o CNAME órfão

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Takeover por CNAME órfão (ficha 017) nasce de um alias para um SaaS. Takeover por NS nasce de uma delegação: o pai ainda aponta ns1.provedor-abandonado.com para zona.filha, e quem registrar esse NS controla todos os nomes abaixo. A superfície é a zona inteira, não um host. Scanners de takeover focados em fingerprints de CNAME (GitHub Pages, Azure) ignoram NS mortos.

**Quando se aplica.** Quando dig NS filha.alvo.com devolve nameservers de um registrar, DNS hosting ou serviço de white-label que você consegue verificar como livres — e a política do programa aceita takeover de DNS.

**Como validar em alvo autorizado ou laboratório.** 1) A partir de nomes no escopo, colete NS (não só CNAME/A). 2) Para cada NS fora da operação atual do alvo, verifique se a conta/zona correspondente ainda existe no provedor, só com os meios públicos documentados (página de signup, NXDOMAIN na zona, documentação do vendor). 3) Não registre o NS nem publique registros para 'provar' sequestro em produção; descreva a pré-condição e, se o programa pedir prova, use o fluxo oficial de safe harbor. 4) Documente a cadeia: zona pai → NS → estado 'unclaimed'.

**Exemplo hipotético.** Hipótese: staging.alvo.com é delegada a ns1.dns-antigo-vendor.net. A zona nesse vendor foi encerrada. Qualquer pessoa que abra uma conta e reclame o mesmo identificador passaria a responder consultas de *.staging.alvo.com.

**Evidência e critério de sucesso.** Saída de dig NS + evidência pública de que o provedor não tem a zona (página de erro do vendor, NXDOMAIN autoritativo). Não publique um TXT de prova sem autorização explícita.

**Armadilha e falso positivo.** NS de terceiros ativos (CDN, e-mail) não são dangling. Reclamar de fato o NS sem permissão pode ser visto como acesso não autorizado mesmo em bounty — leia a política de takeover com cuidado.

**Fonte no X.** [@yogsec — 07/11/2026 — post](https://x.com/yogsec/status/2119082332636479516)

*Resumo fiel do post:* O autor descreve subdomain takeover via dangling NS: subdomínios delegados a nameservers externos (dig NS) cujo provedor já não hospeda a zona. O teste é verificar se a delegação aponta para um NS que você poderia reclamar.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 109. Forced browsing: o arquivo existe sem hiperlink — .env, zip e backups no docroot

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Forced browsing é autorização por obscuridade ao contrário: o servidor entrega o recurso a quem adivinhar a URL, sem índice e sem login. É distinto de directory listing (108) e de IDOR (o identificador aqui é o path estático, não o objeto de outro usuário). Deploys deixam .env, dump.sql.zip, backup.tar.gz, phpinfo.php e .DS_Store no docroot. Não há link; o hunter que só navega a UI nunca vê.

**Quando se aplica.** Após mapear a stack (extensão, servidor, CMS), em host no escopo, com wordlist curta e baixa intensidade — a política costuma limitar fuzzing de arquivos.

**Como validar em alvo autorizado ou laboratório.** 1) Monte uma lista curta e justificada (não 100 mil paths): .env, .git/HEAD (ficha 115), backup.zip, www.zip, phpinfo.php, config.php.bak, de acordo com a stack observada. 2) Peça um path por vez, sem flood. 3) Se responder 200 com conteúdo de configuração, pare no mínimo (umas poucas chaves mascaradas). 4) Não use o achado para entrar em serviços de terceiros com as credenciais vazadas.

**Exemplo hipotético.** Hipótese: GET /api/.env devolve APP_KEY e uma URL de banco. Você mascara os valores no relatório e demonstra só as primeiras linhas suficientes para a triagem reconhecer o formato.

**Evidência e critério de sucesso.** Request/resposta com o arquivo estático e trecho mascarado. 403/401 não é finding; 200 com corpo genérico de SPA também não.

**Armadilha e falso positivo.** Wordlists enormes viram DoS e violam política. 'Arquivo encontrado' sem dado sensível (um index.html de placeholder) é informativo.

**Fonte no X.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118350349753065600)

*Resumo fiel do post:* O autor descreve forced browsing: acessar diretamente paths previsíveis (backups, arquivos de configuração, painéis) que a aplicação não linka na UI. O tweet enquadra isso como enumeração de recursos ocultos via payloads de path.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 115. Diretório .git exposto entrega o repositório, não só um arquivo solto

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Servir .git/ é servir a história do código: blobs, commits, a vezes senhas antigas e endpoints removidos. É forced browsing especializado — o hunter reconstrói o repo, não apenas lê um .env. Deploys 'copiar pasta' levam o .git para produção. Um GET em /.git/HEAD é barato e decisivo.

**Quando se aplica.** Qualquer host no escopo, especialmente estáticos, staging e sites gerados por CI que publicam o working tree. Confirme que o programa não proíbe download do repositório; muitos pedem só a prova de HEAD/config.

**Como validar em alvo autorizado ou laboratório.** 1) Peça /.git/HEAD e /.git/config no host exato do escopo (e em subpaths de apps). 2) Se HEAD for um ref textual, você já tem evidência. 3) Não despeje o repositório inteiro se um arquivo já demonstra o impacto; se o programa exigir, use ferramenta local só até um commit que mostre um segredo mascarado. 4) Não publique o dump.

**Exemplo hipotético.** Hipótese: https://app.alvo.example/.git/HEAD responde 'ref: refs/heads/main' e /.git/config revela a URL remota interna. Isso basta para um P3/P2 de disclosure, sem clonar 800 MB.

**Evidência e critério de sucesso.** Corpo de HEAD e de config (mascare URLs com credencial). Clone completo é opcional e pode violar intensidade.

**Armadilha e falso positivo.** Alguns CDNs devolvem 200 com página genérica para qualquer path. Confirme o conteúdo git. 403 em /.git/ com HEAD liberado ainda é finding se o objeto for acessível.

**Fonte no X.** [@yogsec — 24/10/2026 — post](https://x.com/yogsec/status/2114169470046589401)

*Resumo fiel do post:* O autor descreve exposição de .git: GET /.git/HEAD ou /.git/config no docroot; se HEAD devolver 'ref: refs/heads/main', o repositório está acessível e pode ser baixado com git-dumper ou GitHacker.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 123. package.json em produção às vezes traz a credencial que o front não deveria ter

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** O package.json (e package-lock, .npmrc, yarn.lock) vai para o bundle quando o deploy publica o diretório do Node em vez do build. Além de versões, scripts preinstall e campos config podem conter tokens de registry, API keys e URLs internas. É um leftover de pipeline, não um 'secret no JS minificado' genérico. Quem só procura aws_secret no bundle pode passar ao lado do /static/package.json cru.

**Quando se aplica.** Apps Node/React/Next cujo source map ou path sugira que o root do projeto está servido; também em /.hidden/ e em preview deployments.

**Como validar em alvo autorizado ou laboratório.** 1) Tente /package.json, /package-lock.json, /.npmrc no host no escopo e em paths de assets. 2) Leia scripts e config; ignore dependências óbvias. 3) Se houver token, prove o tipo (registry npm, bot de CI) com um uso mínimo e autorizado — ou só mostre o prefixo mascarado se qualquer uso sair do escopo. 4) Não publique o arquivo.

**Exemplo hipotético.** Hipótese: https://preview.alvo.example/package.json contém "registry": "https://npm.alvo.example/" e um _authToken. O token lê o registry privado da organização.

**Evidência e critério de sucesso.** URL, campos relevantes mascarados, e o que o token autoriza no mínimo. Um package.json só com dependências públicas é informativo (versão).

**Armadilha e falso positivo.** Muitos front-ends publicam um package.json propositalmente limpo. Não reporte versão de lodash como vulnerabilidade.

**Fonte no X.** [@intigriti — 11/07/2024 — post](https://x.com/intigriti/status/1811327830552195541)

*Resumo fiel do post:* A Intigriti recomenda examinar arquivos package.json: em alguns casos eles incluem credenciais em texto claro, como no exemplo ilustrado no post.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 127. Arquivos .swp do vim guardam o buffer — strings e vim -r leem o que o editor deixou

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** O vim grava um swap (.arquivo.swp) com o conteúdo em edição. Se o deploy ou um backup publica esse arquivo, você recupera pedaços de código, .env e senhas que nunca deveriam ter saído da estação do dev. É um leftover de editor, não um .git e não um .env 'oficial'. Scanners genéricos às vezes ignoram o ponto inicial + extensão swp.

**Quando se aplica.** Forced browsing justificado (ficha 109) ou listing (108) que revele .*.swp, 4913 (arquivo temporário vim) e *~, em host no escopo.

**Como validar em alvo autorizado ou laboratório.** 1) Se o listing mostrar .config.php.swp ou você descobrir o path pelo nome do arquivo fonte, baixe só esse objeto. 2) Rode strings localmente; se for um swap vim, vim -r em cópia isolada (não no servidor). 3) Extraia o mínimo que prove o vazamento (uma chave mascarada, um trecho de config). 4) Não varra o site inteiro atrás de .swp.

**Exemplo hipotético.** Hipótese: /app/.env.swp contém pedaços de AWS_ACCESS_KEY_ID. strings no arquivo local mostra o prefixo; você mascara o resto no relatório.

**Evidência e critério de sucesso.** URL do .swp e trecho mascarado extraído offline. Sem dado sensível, é só disclosure de leftover.

**Armadilha e falso positivo.** Swap binário parece lixo: não reporte um arquivo ilegível como 'possível senha'. Evite wordlists massivas só de extensões de editor.

**Fonte no X.** [@intigriti — 15/06/2021 — post](https://x.com/intigriti/status/1404796054143385601)

*Resumo fiel do post:* A Intigriti, creditando @D0rkerDevil, recomenda usar vim e strings para procurar dados sensíveis em arquivos .swap / .swp.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 133. Datasets públicos (Project Sonar e similares) revelam hosts que o enumerador de subdomínio não vê

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Varreduras históricas da internet (Sonar, censys, datasets de certificados, scans passados) guardam nomes e serviços que hoje não estão no DNS público do alvo, mas ainda respondem ou ainda estão no escopo. Subdomain enum ao vivo depende do DNS atual. O dataset histórico mostra um vpn-old.alvo.com que ainda tem a porta aberta no IP de então.

**Quando se aplica.** Recon passivo, antes de qualquer scan ativo. Confirme que consultar datasets públicos é permitido (quase sempre sim) e que o host encontrado está no escopo antes de testá-lo.

**Como validar em alvo autorizado ou laboratório.** 1) Busque o domínio do programa em datasets públicos de certificado e de scan (Sonar, crt.sh, etc.). 2) Cruze cada hostname/IP com a política. 3) Só então faça um probe HTTP mínimo nos que estiverem no escopo. 4) Não use o dataset como desculpa para varrer faixas inteiras de IP fora do wildcard.

**Exemplo hipotético.** Hipótese: um registro histórico aponta ci-legacy.alvo.com num IP ainda anunciado pelo ASN da empresa (ficha 163). O host está no wildcard e serve um Jenkins com signup aberto.

**Evidência e critério de sucesso.** A consulta ao dataset (print ou query), a data do registro, e o probe atual no host no escopo.

**Armadilha e falso positivo.** Dado histórico não prova que o serviço é do alvo hoje. Confirme propriedade (certificado, conteúdo, ASN) antes de testar.

**Fonte no X.** [@intigriti — 21/05/2020 — post](https://x.com/intigriti/status/1263485297716756480)

*Resumo fiel do post:* A Intigriti cita @TorbenCapiau, que obteve um bounty usando o Project Sonar da Rapid7, e aponta o artigo dele.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 136. GitLab: o path /-/snippets em instância mal configurada entrega código e credenciais

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** GitLab expõe snippets (e às vezes explore público) em paths previsíveis. Se a instância está no escopo e a visibilidade está 'public' por padrão ou o guest vê snippets internos, o path /-/snippets vira um índice de segredos. Hunters olham /users/sign_in e não os recursos públicos do produto. É um path de produto, não forced browsing genérico.

**Quando se aplica.** GitLab self-hosted ou gitlab.* no escopo (confirme: GitLab.com da empresa não é o mesmo que gitlab.interno.alvo.com). Sem o host no programa, não teste.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o software (headers, página de login GitLab). 2) Acesse /-/snippets e /explore publicamente, sem senha. 3) Se listar snippets, abra só os que parecem de configuração/testes — não baixe repositórios privados de terceiros. 4) Mascare tokens. 5) Verifique também se o registro de usuário está aberto (impacto separado).

**Exemplo hipotético.** Hipótese: https://git.alvo.com/-/snippets lista um snippet 'prod env' com uma variável mascarável. O acesso foi totalmente anônimo.

**Evidência e critério de sucesso.** URL, print da listagem (PII mascarada) e um trecho mínimo de segredo. Sem conteúdo sensível, snippets públicos intencionais não pagam.

**Armadilha e falso positivo.** GitLab.com fora do escopo, ou snippets deliberadamente públicos de um projeto open-source da empresa, não são finding.

**Fonte no X.** [@intigriti — 25/03/2021 — post](https://x.com/intigriti/status/1375078783338876929)

*Resumo fiel do post:* A Intigriti, creditando @heald_ben, descreve que acrescentar /-/snippets a uma URL às vezes resulta em bounty crítico: o truque recupera código-fonte, credenciais e chaves de instâncias GitLab mal configuradas.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 139. Ferramentas de desenvolvimento esquecidas em produção são superfície, não enfeite

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Profiler, GraphiQL, Django Debug Toolbar, Spring Boot actuator verboso, /__webpack_hmr e painéis de fila (Sidekiq, Horizon, Flower) nascem para o ambiente de dev e sobram no deploy. Eles vazam queries, env e às vezes permitem ações. Não é forced browsing de arquivo (.env) nem versão de plugin: é um produto de desenvolvimento inteiro exposto.

**Quando se aplica.** Após identificar o framework, teste um conjunto curto de paths conhecidos desse framework, com baixa intensidade, no host no escopo.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o framework (headers, cookies, stack). 2) Peça apenas os paths típicos daquela stack (ex.: /graphiql, /_debug, /actuator/health já é esperado; /actuator/env é o interessante). 3) Se o painel abrir sem autenticação, capture um recorte não destrutivo (uma env mascarada, uma query). 4) Não dispare jobs nem apague filas.

**Exemplo hipotético.** Hipótese: /graphiql responde em produção e a introspecção está ligada (ficha 040). Além do schema, o painel permite montar queries com a sessão do cookie admin que você nem tem — no seu teste, você só lê tipos e para.

**Evidência e critério de sucesso.** URL, print do painel e um dado mínimo que não deveria ser público. Um /health 200 não é finding.

**Armadilha e falso positivo.** A imagem original do tip pode listar paths específicos que não repetimos aqui para não inventar o recorte. Use paths documentados da stack observada.

**Fonte no X.** [@intigriti — 28/08/2021 — post](https://x.com/intigriti/status/1431582344201265157)

*Resumo fiel do post:* A Intigriti, creditando @alph4byt3, lembra de se colocar no lugar do dev: às vezes ferramentas de desenvolvimento não são removidas do código de produção, e aponta uma ferramenta do autor para ajudar a achá-las. O detalhe visual está na imagem; a tese textual é o leftover de dev tools.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 140. Takeover de DNS rende mais com uma lista curada de fingerprints do que no chute

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Cada vendor (GitHub Pages, Azure, Shopify, Fastly…) tem uma assinatura de 'recurso não reclamado'. Uma lista mantida evita tanto o falso positivo ('página 404 genérica') quanto o miss de um vendor obscuro. A ficha 017 ensina o conceito de takeover por CNAME. Aqui a decisão metodológica é trabalhar com fingerprints atualizados, porque vendors mudam a mensagem de erro.

**Quando se aplica.** Depois de coletar CNAMEs e NS do alvo no escopo, antes de tentar qualquer reclamação de recurso.

**Como validar em alvo autorizado ou laboratório.** 1) Resolva CNAME de cada subdomínio no escopo. 2) Compare o alvo do CNAME e o corpo HTTP com uma lista curada atual (por exemplo as mantidas pela comunidade de can-i-take-over-xyz). 3) Confirme que o recurso está realmente unclaimed, não apenas com 404 de um tenant existente. 4) Siga a política para prova (muitas vezes basta a evidência pré-takeover).

**Exemplo hipotético.** Hipótese: docs.alvo.com CNAME para algo.cloudapp.azure.com devolve o fingerprint atual de 'DNS name reserved but unclaimed'. A lista evitou confundir com um 404 comum da Azure.

**Evidência e critério de sucesso.** CNAME, corpo/código que casa com o fingerprint da lista (cite a entrada) e data da consulta. Sem match atual, não force o relatório.

**Armadilha e falso positivo.** Listas envelhecem. Um fingerprint antigo gera falso positivo e um relatório que a triagem fecha em minutos.

**Fonte no X.** [@intigriti — 19/06/2021 — post](https://x.com/intigriti/status/1406213934663847937)

*Resumo fiel do post:* A Intigriti, creditando @streaak, aponta uma lista curada de fingerprints de DNS takeover e recomenda usá-la a quem ainda busca o primeiro subdomain takeover.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 141. Nomes internos já vazaram em datasets — procure-os antes de inventar wordlists

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Hostnames internos (corp, vpn, jenkins, nome-de-projeto) aparecem em certificados públicos, mobile apps, JS e repositórios. Ferramentas que agregam isso poupam o chute e reduzem a tentação de varrer a intranet. É recon passivo de namespace, distinto de enum clássica de subdomínio e de Project Sonar (133), embora as fontes se sobreponham: o foco aqui é o nome 'interno' que o DNS público atual já não resolve.

**Quando se aplica.** Fase de mapa, sem enviar tráfego a faixas privadas. Só resolva e teste nomes que caírem no escopo público do programa.

**Como validar em alvo autorizado ou laboratório.** 1) Recolha nomes de JS, APK, certificados e menções públicas. 2) Tente resolver no DNS público. 3) Os que resolverem para um host no wildcard entram no probe HTTP normal. 4) Os que não resolverem ficam no caderno (podem servir a SSRF depois, com canário e autorização) — não tente alcançá-los na rede corporativa.

**Exemplo hipotético.** Hipótese: o APK cita https://payroll-int.alvo.com. O nome não resolve publicamente, mas aparece de novo num certificado histórico. Você documenta o nome e só o testa se um ativo no escopo o alcançar (por exemplo um proxy autorizado).

**Evidência e critério de sucesso.** A fonte do nome (APK/JS/cert) e o que você fez com ele sem cruzar o perímetro.

**Armadilha e falso positivo.** Usar a lista de internos para disparar SSRF cego contra a rede da empresa sem evidência mínima e fora da política é abuso, não recon.

**Fonte no X.** [@intigriti — 02/03/2020 — post](https://x.com/intigriti/status/1234487771504500736)

*Resumo fiel do post:* A Intigriti, creditando @ehsahil, afirma que encontrar domínios internos nunca foi tão fácil graças a uma ferramenta compartilhada pelo autor (o post aponta o link). A tese é a descoberta de nomes internos por fontes publicadas, não o scan da rede interna.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 143. RTFM: a documentação oficial costuma revelar o bug antes do primeiro payload

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Docs de API, guias de integração e manuais de admin descrevem endpoints, parâmetros opcionais, webhooks e modos de impersonation que a UI esconde. O mapa nasce ali, não na wordlist. Hunters pulam a doc porque 'não é hacking'. Quem lê encontra ?as_user=, dry_run=false, e o modo de paginação que vaza o total de outros tenants.

**Quando se aplica.** Alvos com developer portal, OpenAPI, docs de webhook, SDKs e 'help center' técnico. Leia também a política: alguns endpoints de docs estão fora do escopo de teste, mas ainda informam o que testar no host autorizado.

**Como validar em alvo autorizado ou laboratório.** 1) Baixe ou leia a doc pública (e a versão datada). 2) Marque operações que mencionam admin, impersonate, export, debug, sandbox. 3) Compare com o que a UI chama. 4) Exercite no host no escopo, com as suas contas, o que a doc promete e o que ela esquece de restringir. 5) Guarde o trecho da doc no relatório — a triagem adora isso.

**Exemplo hipotético.** Hipótese: a doc cita POST /v2/invoices/{id}/resend com o campo bcc. A UI não tem bcc. O campo aceita um e-mail seu e reenvia a fatura da conta B (sua) — ou, se falhar a authZ, de outra conta sua.

**Evidência e critério de sucesso.** Citação da documentação + request correspondente + efeito. Sem o request, a doc sozinha não é bug.

**Armadilha e falso positivo.** Doc desatualizada descreve um endpoint que já morreu (404). Isso não é finding. A Intigriti também popularizou o RTFM em 2019, creditando @KarimPwnz; a tese é a mesma.

**Fonte no X.** [@securinti — 05/08/2017 — post](https://x.com/securinti/status/893837191297859584)

*Resumo fiel do post:* Inti De Ceukelaire (@securinti) resume: RTFM. A documentação frequentemente revela bugs antes mesmo de você começar a hackear.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 144. Vagas de emprego da empresa revelam projetos, nuvem e o que ainda não tem dono de segurança

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Job posts anunciam 'experiência com Salesforce Marketing Cloud, Kafka e um monorepo em GitLab self-hosted' — um mapa de produtos e de dívidas. Projetos 'a contratar' costumam ser superfícies novas (ficha 005) ainda pouco testadas. O time de RH não pensa em bounty. Quem lê vagas chega ao produto certo antes de quem só enumera subdomínios.

**Quando se aplica.** Qualquer programa corporativo com página de carreiras, LinkedIn ou Greenhouse públicos.

**Como validar em alvo autorizado ou laboratório.** 1) Colete vagas recentes de engenharia, SRE, dados e pagamentos. 2) Extraia nomes de ferramentas, nuvens, regiões e produtos internos. 3) Cruze com DNS, JS e changelog. 4) Teste só o que cair no escopo. 5) Não contate o RH nem use engenharia social com recrutadores.

**Exemplo hipotético.** Hipótese: a vaga 'engenheiro da carteira cripto interna' cita um host wallet-api. Você confirma wallet-api.alvo.com no wildcard e encontra um endpoint de webhooks sem assinatura (tema da ficha 173 no espírito: integração nova).

**Evidência e critério de sucesso.** Trecho público da vaga, data, e o ativo correspondente no escopo. A vaga sozinha não se reporta.

**Armadilha e falso positivo.** Vaga antiga descreve stack já descomissionada. Confirme existência atual.

**Fonte no X.** [@securinti — 23/08/2017 — post](https://x.com/securinti/status/900328002952863744)

*Resumo fiel do post:* @securinti recomenda ler as vagas da empresa-alvo: elas frequentemente revelam projetos novos e detalhes de infraestrutura.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 145. Folhas CSS demais às vezes apontam endpoints e estados que a UI não mostra

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Classes como .admin-only, #modal-impersonate, url(/api/internal/flags.svg) e content: 'TODO /v2/billing/preview' sobrevivem no CSS compilado mesmo quando o HTML correspondente não é renderizado para o seu papel. É recon de frontend distinta de JS (013): o CSS não executa lógica, mas nomeia estados e recursos.

**Quando se aplica.** SPAs e sites com CSS próprio (não só um framework utilitário). Baixe os .css referenciados pelo HTML no escopo.

**Como validar em alvo autorizado ou laboratório.** 1) Colete os CSS (incluindo @import). 2) Busque por /api, admin, hidden, impersonate, debug, token, preview, staff. 3) Transforme achados em hipóteses de endpoint ou de papel. 4) Teste no host autorizado com as suas contas. 5) Ignore minificados genéricos de Bootstrap sem classes do domínio.

**Exemplo hipotético.** Hipótese: o CSS contém .page-staff-payouts e um background url('/internal/payouts/export.csv'). O path existe e a conta A baixa o CSV da conta B se o ID estiver previsível.

**Evidência e critério de sucesso.** Trecho do CSS + request ao recurso. Uma classe .admin sem recurso correspondente não é bug.

**Armadilha e falso positivo.** Nomes de classe herdados de um design system ('.hidden', '.sr-only') não são pistas. Não reporte o CSS como information disclosure se ele só esconde um botão na UI.

**Fonte no X.** [@securinti — 27/08/2017 — post](https://x.com/securinti/status/901813572300365824)

*Resumo fiel do post:* @securinti recomenda inspecionar as folhas de estilo da empresa-alvo: semântica ruim pode conter pistas de endpoints escondidos no backend.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 146. Fotos oficiais e do escritório às vezes mostram senhas no quadro — trate como dado público vazado

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Marketing publica tours do escritório, stories e fotos de 'cultura'. Quadros brancos, post-its e telas ao fundo vazam URLs internas, senhas temporárias e diagramas de rede. É OSINT de imagem, não engenharia social com funcionários. Ninguém 'hackeia' o quadro: a empresa já fotografou o segredo. O hunter só observa o material público.

**Quando se aplica.** Páginas de carreiras, Flickr/Instagram oficiais, posts de evento, Google Maps fotos do escritório — fontes públicas, sem criar perfil falso para seguir funcionários.

**Como validar em alvo autorizado ou laboratório.** 1) Restrinja-se a canais oficiais ou claramente públicos da organização. 2) Se vir um segredo (senha, QR de Wi-Fi interno, URL com token), documente a URL da foto e o recorte. 3) Não tente usar a senha em sistemas reais além de um teste mínimo se a política permitir (muitas pedem só a denúncia do vazamento). 4) Não identifique pessoas na foto além do necessário.

**Exemplo hipotético.** Hipótese: o post 'novo HQ' no blog mostra um quadro com 'grafana / admin / Welcome123' e o hostname grafana.alvo.com, que está no escopo. Você reporta o vazamento e não varre o Grafana.

**Evidência e critério de sucesso.** URL da mídia pública e o recorte (mascare se a plataforma do relatório for visível a muitos). Uso da senha é opcional e arriscado.

**Armadilha e falso positivo.** Fotos de terceiros (funcionário no Instagram pessoal) levantam questão ética e de escopo. Prefira o canal oficial. Não reporte 'talvez tivesse uma senha ilegível'.

**Fonte no X.** [@securinti — 25/08/2017 — post](https://x.com/securinti/status/900995799609376769)

*Resumo fiel do post:* @securinti sugere procurar fotos feitas na empresa-alvo: há chance de encontrar senhas em texto no quadro ou na parede.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 148. SlideShare e apresentações públicas vazam arquitetura, lógica e screenshots de admin

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Times de vendas e engenharia sobem decks com diagramas de rede, URLs de staging, prints de painéis e regras de desconto. É documentação não oficial, tão útil quanto o changelog (005) e mais solta. O material foi publicado para investir ou treinar, não para o hunter — e por isso contém o que o help center sanitizou.

**Quando se aplica.** Programas de empresas que apresentam em conferências (slides em SlideShare, SpeakerDeck, Google Slides públicos, YouTube de talks).

**Como validar em alvo autorizado ou laboratório.** 1) Busque o nome da empresa + produto + 'architecture' / 'demo' em repositórios de slides. 2) Extraia URLs, nomes de serviço e regras de negócio. 3) Valide no alvo atual e no escopo. 4) Screenshots de admin são hipótese, não prova: tente alcançar o equivalente com as suas contas, não com a credencial que apareceu no slide (a menos que esteja claramente pública e a política peça verificação mínima).

**Exemplo hipotético.** Hipótese: um deck de 2024 mostra o fluxo 'cupom de parceiro ignora o teto de desconto se channel=events'. Você testa channel=events no seu checkout.

**Evidência e critério de sucesso.** Link do slide, página e data + o request que confirma a regra no sistema atual.

**Armadilha e falso positivo.** Slide de 2014 descreve um produto morto. Confirme atualidade. Não reporte o slide como disclosure se ele não contém segredo e só ensina o produto.

**Fonte no X.** [@securinti — 02/09/2017 — post](https://x.com/securinti/status/903927417349263360)

*Resumo fiel do post:* @securinti recomenda verificar a conta SlideShare da empresa-alvo: slides frequentemente incluem lógica de negócio, detalhes técnicos e capturas de tela.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 151. Páginas fora de escopo servem para ler, não para atacar: elas denunciam o que o alvo no escopo esconde

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** A autorização para testar não é a autorização para ignorar. Um blog de marketing, um status page ou um app irmão fora do wildcard ainda podem citar hosts, buckets e parâmetros do produto que está no programa. Você lê; não envia payload. A ficha 007 pede para não testar o que está fora. Esta complementa: extrair inteligência passiva do OOS é recon, não violação — desde que você não explore o OOS.

**Quando se aplica.** Quando o programa exclui claramente um host vizinho, um ambiente ou um produto irmão que ainda é público.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique o que é OOS na política. 2) Navegue como usuário anônimo: leia HTML, JS e docs. 3) Anote nomes, IDs de conta de cloud e endpoints. 4) Leve as hipóteses para o host que ESTÁ no escopo. 5) Se o JS do OOS contiver um segredo que claramente pertence ao programa, relate o vazamento apontando a fonte, sem explorar o host excluído.

**Exemplo hipotético.** Hipótese: status.marketing-parceiro.com (OOS) cita api-internal.alvo.com e um nome de fila. Você só testa api-internal.alvo.com se ele estiver no wildcard.

**Evidência e critério de sucesso.** A nota de recon (URL OOS + o que foi lido) e o teste subsequente no ativo autorizado. Sem payload no OOS.

**Armadilha e falso positivo.** Alguns programas proíbem até interagir com OOS. Na dúvida, fique no que é público sem autenticação e não force login no excluído.

**Fonte no X.** [@EdOverflow — 09/09/2017 — post](https://x.com/EdOverflow/status/906508792841605120)

*Resumo fiel do post:* @EdOverflow recomenda: se um endpoint está fora de escopo, use-o para recon. Páginas OOS frequentemente revelam informação que não aparece nos alvos dentro do escopo.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 153. Reddit também é recon: reclamações, screenshots e 'estamos migrando o endpoint'

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Usuários e funcionários (em contas pessoais) descrevem incidentes, URLs de staging, procedimentos de suporte e features beta em subreddits de produtos, de cidades e de 'customer service'. É OSINT textual, como vagas (144) e slides (148). Google no domínio do alvo não indexa tudo que um cliente irritado postou com print do painel.

**Quando se aplica.** Produtos com comunidade visível (apps de banco, SaaS, games). Fique em posts públicos; não se passe por suporte.

**Como validar em alvo autorizado ou laboratório.** 1) Busque o nome do produto + palavras como staging, 'admin sent me', 'workaround', 'beta invite', error codes. 2) Extraia URLs e fluxos. 3) Valide no escopo atual. 4) Não contate os autores do post. 5) Não use relatos de terceiros como PII no seu relatório.

**Exemplo hipotético.** Hipótese: um post de 2025 mostra um print de invoice-old.alvo.com/share/<token>. Você verifica se o host ainda está no wildcard e se tokens de share são previsíveis com os seus próprios links.

**Evidência e critério de sucesso.** Link do post público (ou recorte) + o teste no ativo autorizado. O desabafo sozinho não é bug.

**Armadilha e falso positivo.** Informação de Reddit pode ser de um scam ou de um produto homônimo. Confirme propriedade. Evite subreddits de funcionários que exijam login invasivo.

**Fonte no X.** [@EdOverflow — 28/04/2018 — post](https://x.com/EdOverflow/status/990329444165398530)

*Resumo fiel do post:* @EdOverflow recomenda usar o Reddit também para fins de reconhecimento.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 156. JS e HTML de áreas fora de escopo ainda citam buckets e ferramentas internas

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** A ficha 151 fala de OOS como fonte geral. Esta especializa o artefato: o JavaScript empacotado de um app excluído frequentemente hardcoda o bucket do app incluído, ou vice-versa. Times compartilham um design system e um storage entre produtos. O programa corta o produto B; o bucket do produto A continua no JS do B.

**Quando se aplica.** Multi-produto, white-label e grupos com vários hosts dos quais só alguns estão no wildcard.

**Como validar em alvo autorizado ou laboratório.** 1) Baixe os JS públicos do host OOS sem autenticar-se se a política for restritiva. 2) Extraia URLs de storage e APIs. 3) Teste apenas as que caem no escopo (listing, takeover, IDOR de objeto seu). 4) Cite no relatório que a referência veio de um host OOS — transparência ajuda a triagem a reproduzir.

**Exemplo hipotético.** Hipótese: o app blog.alvo-cdn.net (OOS) carrega config.js com https://alvo-prod-invoices.s3.amazonaws.com. Esse bucket está no escopo via política de storage ou via domínio de download do produto principal.

**Evidência e critério de sucesso.** Trecho do JS (URL do arquivo OOS) + o teste no recurso autorizado.

**Armadilha e falso positivo.** Não transforme isso em licença para criar conta e fuçar o produto OOS. Extração passiva de JS público é o limite seguro.

**Fonte no X.** [@_ayoubfathi_ — 20/10/2017 — post](https://x.com/_ayoubfathi_/status/921561908884529152)

*Resumo fiel do post:* @_ayoubfathi_ recomenda olhar o HTML e os JS de áreas fora de escopo: às vezes revelam outros domínios de ferramentas internas ou, principalmente, buckets S3.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 159. Host desconhecido no event log do Burp pode ser um recurso incluído pronto para takeover

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** A página no escopo referencia um script, fonte ou iframe num hostname que não resolve. Isso é exatamente o pré-requisito de takeover (017, 111, 140) — e o Burp te entrega o nome de graça enquanto você navega. Hunters filtram o event log como ruído. Ali estão os CNAMEs mortos que a enum DNS não viu porque ninguém os perguntou diretamente.

**Quando se aplica.** Durante a navegação autenticada com proxy, especialmente em páginas com muitos third-parties (analytics, chat, fontes, CDNs antigas).

**Como validar em alvo autorizado ou laboratório.** 1) Não descarte 'unknown host' / DNS resolution failed. 2) Anote o hostname e o recurso que o pediu (script src, CSS, imagem). 3) Resolva CNAME/NS e compare com fingerprints (140). 4) Só avance para prova de takeover se o nome estiver no escopo ou se a política aceitar third-party takeover com impacto no ativo do programa.

**Exemplo hipotético.** Hipótese: a página logada carrega https://static-legacy.alvo.com/app.js e o Burp registra falha de DNS. static-legacy.alvo.com é CNAME para um bucket S3 inexistente (111).

**Evidência e critério de sucesso.** Linha do event log + a tag HTML que referencia o host + a análise DNS. Sem o vínculo com a página no escopo, o host órfão pode ser irrelevante.

**Armadilha e falso positivo.** Unknown host também ocorre por typo do próprio app em dev ou por bloqueio local. Confirme com dig fora do Burp.

**Fonte no X.** [@llt4l — 02/11/2018 — post](https://x.com/llt4l/status/1058249646886121472)

*Resumo fiel do post:* @llt4l recomenda investigar quando o Burp reclama de unknown host no event log: pode ser um recurso incluído de um site vulnerável a takeover.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 162. Aquisições entram no mapa: o programa herda produtos, DNS e dívida de segurança

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** M&A arrasta apps antigos, wildcards esquecidos e painéis com a marca antiga. O programa às vezes atualiza o escopo meses depois do comunicado ao mercado. Quem só enumera o domínio 'mãe' perde o produto recém-comprado que ainda usa cliente-antigo.com — e que pode já estar no texto da política ('incluindo subsidiárias') ou prestes a entrar.

**Quando se aplica.** Empresas públicas ou ativas em M&A (notícias, blog de investidores, Crunchbase público).

**Como validar em alvo autorizado ou laboratório.** 1) Liste aquisições recentes em fontes públicas. 2) Compare marcas e domínios com a política atual (não presuma que tudo foi incluído). 3) Se o domínio da adquirida estiver no escopo, trate-o como produto novo (005) e menos saturado. 4) Se não estiver, anote e não teste.

**Exemplo hipotético.** Hipótese: a alvo.com comprou a startup pagina.com. A política diz '*.alvo.com e propriedades adquiridas listadas no asset inventory'. pagina.com aparece no inventory — você enumera e testa só o que está escrito.

**Evidência e critério de sucesso.** Comunicado público + recorte da política + o ativo testado. Sem o recorte, aquisição não autoriza teste.

**Armadilha e falso positivo.** Testar a adquirida 'porque saiu no jornal' é OOS clássico (007).

**Fonte no X.** [@Bugcrowd — 20/10/2026 — post](https://x.com/Bugcrowd/status/2112600024102109229)

*Resumo fiel do post:* A Bugcrowd lista táticas de recon, entre elas delimitar o escopo a partir de aquisições da empresa-alvo. Outras táticas do mesmo post viram fichas seguintes.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

**Reuso transparente de fonte:** Mesmo post da Bugcrowd também fundamenta as fichas 163–166 (ASN, WHOIS reverso, trackers e dados públicos tipo Shodan). Cada tática é um método independente.

### 163. Enumere o ASN: IPs da organização revelam hosts que o DNS público não nomeia

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** O ASN agrega os prefixos IPv4/IPv6 que a organização anuncia. Dentro deles há VPNs, painéis e APIs com certificado ou host header que a enum de subdomínio não viu. Subdomínio depende de um nome. ASN depende de um endereço. São inventários diferentes.

**Quando se aplica.** Alvos com ASN próprio (não só Cloudflare compartilhado). Recon passivo primeiro (whois, bgp.he.net, datasets).

**Como validar em alvo autorizado ou laboratório.** 1) Identifique ASNs pelo nome legal da empresa em fontes públicas. 2) Liste prefixos. 3) Cruze com certificados (crt.sh) e datasets (133) para obter nomes. 4) Probe HTTP só em IPs/nomes que você conseguir amarrar ao escopo (certificado do wildcard, conteúdo da marca, ou IP explicitamente listado). 5) Não varra o prefixo inteiro com todas as portas.

**Exemplo hipotético.** Hipótese: AS64500 da alvo anuncia 203.0.113.0/24. Um certificado para vpn.alvo.com aponta para 203.0.113.18, nome que não estava na sua enum DNS inicial.

**Evidência e critério de sucesso.** ASN, prefixo, o nome/certificado que amarra o IP ao alvo, e o probe no ativo no escopo.

**Armadilha e falso positivo.** ASN compartilhado de hosting (AWS, um MSP) mistura dezenas de clientes. Sem amarração, o IP não é do programa.

**Fonte no X.** [@Bugcrowd — 20/10/2026 — post](https://x.com/Bugcrowd/status/2112600024102109229)

*Resumo fiel do post:* No mesmo post de táticas de recon, a Bugcrowd recomenda enumerar ASNs da empresa-alvo.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

**Reuso transparente de fonte:** Mesmo post da ficha 162; aqui o método é a enumeração de sistema autônomo e dos prefixos anunciados.

### 164. WHOIS reverso: o mesmo registrante ou e-mail administrativo puxa domínios irmãos

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Empresas registram marcas auxiliares (alvo-cdn.net, alvo-mail.com, o produto antigo) com o mesmo e-mail administrativo ou a mesma organização. WHOIS reverso lista esses nomes; a política decide se você pode tocá-los. A enum a partir de um único domínio raiz não vê o TLD irmão. O registrante vê.

**Quando se aplica.** Depois de identificar o registrante público (quando o WHOIS não está totalmente redacted). Fontes públicas de reverse WHOIS bastam.

**Como validar em alvo autorizado ou laboratório.** 1) Colete organização e e-mails admin públicos do domínio principal. 2) Consulte reverse WHOIS em fontes públicas. 3) Cruze cada domínio com a política e com menções no JS/app. 4) Teste somente o que estiver no escopo ou for explicitamente adjacente autorizado.

**Exemplo hipotético.** Hipótese: o e-mail dns-admin@alvo.com aparece em alvo.com e em alvo-payments.net. A política lista alvo-payments.net no inventory — você descobre um painel de boletos que a enum de alvo.com não alcançava.

**Evidência e critério de sucesso.** Recorte do WHOIS (mascare dados pessoais de indivíduos) + recorte da política + o ativo testado.

**Armadilha e falso positivo.** Privacy protection (redacted) limita o método. Não compre dados de brokers duvidosos nem persevere contra pessoas físicas.

**Fonte no X.** [@Bugcrowd — 20/10/2026 — post](https://x.com/Bugcrowd/status/2112600024102109229)

*Resumo fiel do post:* O mesmo post da Bugcrowd inclui reverse WHOIS lookups como tática de recon.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

**Reuso transparente de fonte:** Mesmo post das fichas 162–166; o método desta ficha é o WHOIS reverso (registrante, e-mail admin, organização).

### 165. Trackers de anúncio e analytics denunciam propriedades digitais que o DNS da marca não lista

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Um Google Analytics, GTM, Meta Pixel ou similar tem um ID estável. O mesmo ID em dois hosts sugere o mesmo dono. Superfícies de campanha (lp.marca-promocao.com) entram no mapa se a política as cobrir. Marketing cria previews e landings em domínios descartáveis. O pixel é a costura.

**Quando se aplica.** Sites com analytics visível no HTML, e ferramentas públicas que indexam IDs de tracker (uso passivo).

**Como validar em alvo autorizado ou laboratório.** 1) Extraia IDs de tracker do HTML/JS do alvo no escopo. 2) Busque o mesmo ID em índices públicos. 3) Liste hosts candidatos. 4) Confirme propriedade (conteúdo, certificado, menção oficial) e escopo antes de qualquer teste.

**Exemplo hipotético.** Hipótese: UA-123456 do www.alvo.com aparece também em promo-inverno.alvo-eventos.net, que a política cobre via 'domínios de campanha'. A landing tem um IDOR no formulário de reserva.

**Evidência e critério de sucesso.** ID extraído + o índice público + a confirmação de escopo. O ID sozinho não autoriza testar qualquer site que o reutilize por engano (agência compartilhada).

**Armadilha e falso positivo.** Agências reutilizam containers em vários clientes. Sem outras amarras, o host pode ser de outra empresa — OOS e risco legal.

**Fonte no X.** [@Bugcrowd — 20/10/2026 — post](https://x.com/Bugcrowd/status/2112600024102109229)

*Resumo fiel do post:* O mesmo post da Bugcrowd recomenda verificar trackers de anúncio e analytics como parte do recon.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

**Reuso transparente de fonte:** Mesmo post das fichas 162–166; o método desta ficha é correlacionar IDs de analytics/ads entre propriedades.

### 166. Shodan e buscadores de dispositivos: use-os como índice passivo, não como scanner seu

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Alguém já perguntou as portas e os banners. Consultar o índice por hostname, certificado ou ASN (163) revela painéis, Elasticsearch e Docker APIs sem você ser o scanner. A política que proíbe port scan agressivo raramente proíbe consultar um buscador público. Você herda o dado e decide o que está no escopo.

**Quando se aplica.** Recon inicial de programas com wildcard amplo ou com histórico de infra exposta.

**Como validar em alvo autorizado ou laboratório.** 1) Consulte o índice por hostname, certificado SSL e, se sólido, ASN. 2) Filtre resultados claramente do alvo. 3) Confirme o escopo (um Redis na nuvem pode estar fora). 4) Se um serviço no escopo estiver aberto, faça a prova mínima (banner, uma query read-only se autorizada) e não extraia bases. 5) Não use o índice para montar um ataque a um IP sem amarração.

**Exemplo hipotético.** Hipótese: a busca pelo certificado de *.alvo.com mostra um host com Elasticsearch na 9200. A política inclui esse hostname. Você confirma o cluster sem listar índices de clientes — um GET / que devolve o nome do cluster basta para abrir o diálogo com a triagem, se disclosure de serviço for elegível.

**Evidência e critério de sucesso.** Query (sem sua API key) + recorte do resultado + confirmação de escopo + interação mínima.

**Armadilha e falso positivo.** Banners antigos no Shodan podem estar fechados hoje. Sempre reconfirme. Dados de terceiros no mesmo IP (hosting compartilhado) não são do alvo.

**Fonte no X.** [@Bugcrowd — 20/10/2026 — post](https://x.com/Bugcrowd/status/2112600024102109229)

*Resumo fiel do post:* O mesmo post da Bugcrowd cita usar o Shodan (o texto corta no 'Use Shodan to') entre as táticas de recon.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

**Reuso transparente de fonte:** Mesmo post das fichas 162–165; o método desta ficha é consultar índices passivos da internet (Shodan e equivalentes) em vez de varrer você mesmo.

## Metodologia manual

### 134. Dica viral pode estar errada: a Intigriti já retirou um tip de RCE em Rails que não era preciso

**Categoria:** Metodologia manual

**Princípio e por que importa.** Um tip com mil likes não é uma especificação. Reproduza a hipótese em laboratório e leia a documentação da biblioteca antes de gastar a semana — ou de enviar um relatório baseado numa premissa falsa. Cadeias 'do payload X nasce RCE' envelhecem, dependem de versão e às vezes nunca foram verdadeiras. Relatórios calcados nisso viram N/A e ruído.

**Quando se aplica.** Sempre que for aplicar um tip de rede social, gist ou thread, especialmente se ele promete RCE, bypass universal ou 'uma linha só'.

**Como validar em alvo autorizado ou laboratório.** 1) Extraia a tese do tip em uma frase (pré-condição, ação, efeito). 2) Verifique a pré-condição no seu alvo (versão, config, feature ligada). 3) Reproduza primeiro num laboratório ou app seu. 4) Só então leve ao programa, com evidência do seu caso. 5) Se a comunidade corrigir o tip, atualize suas notas.

**Exemplo hipotético.** Hipótese: um tip afirma que todo Rails com um header X aceita RCE. No seu laboratório a versão atual ignora o header. Você não envia o relatório 'RCE potencial' ao programa só porque o tweet existe.

**Evidência e critério de sucesso.** Aqui o sucesso é negativo: você evita um falso positivo documentando a versão e o teste que refutou o tip.

**Armadilha e falso positivo.** O extremo oposto — desconfiar de tudo e não testar — também custa bugs reais. Use o tip como hipótese, não como fé nem como lixo automático.

**Fonte no X.** [@intigriti — 09/04/2020 — post](https://x.com/intigriti/status/1248289600344391687)

*Resumo fiel do post:* A Intigriti avisou ter removido o último tip destacado sobre RCE em aplicativos Ruby on Rails porque ele não era 100% preciso, e agradeceu quem apontou o erro.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 135. Pense em cadeia: XSS em domínio sandbox + vazamento + CSRF + OAuth pode virar ATO

**Categoria:** Metodologia manual

**Princípio e por que importa.** Peças isoladas podem ser low ou inelegíveis (XSS em sandbox, URL de checkpoint, CSRF 'menor'). Encadeadas sob as mesmas contas de teste, elas movem um token de fato. A decisão metodológica é não descartar primitivas (ficha 096) e escrever a cadeia com evidência de cada elos. A triagem rejeita 'XSS + imagina que o usuário cola o token'. Ela aceita 'no meu fluxo, o elo A produziu B, que permitiu C, medido assim'.

**Quando se aplica.** Quando você já tem duas ou mais primitivas no mesmo programa e suspeita que uma fornece input para a outra (origem, cookie, redirect, code).

**Como validar em alvo autorizado ou laboratório.** 1) Desenhe a cadeia em prosa: premissa, elo, observação. 2) Reproduza cada elo nas suas contas, isoladamente, com evidência. 3) Só então execute o encadeamento mínimo até o impacto (por exemplo, sessão da conta B sob seu controle). 4) No relatório, numere os elos e o que cada um contribui — não esconda um elo frágil. 5) Limpe XSS stored, autorizações OAuth e sessões.

**Exemplo hipotético.** Hipótese: um XSS num sandbox lê um fragmento; esse fragmento contém um code OAuth de um fluxo que você iniciou na conta B; o code é trocado no endpoint token. Sem o XSS o code não vaza; sem o code o XSS é self-XSS no sandbox.

**Evidência e critério de sucesso.** Capturas de cada elo e o estado final (você autenticado como B). Se um elo falhar, relate os que funcionam no impacto real deles.

**Armadilha e falso positivo.** Não invente o elo que falta ('o usuário seria engenheirado a clicar'). Cadeias com engenharia social pesada costumam ser recusadas.

**Fonte no X.** [@intigriti — 07/11/2026 — post](https://x.com/intigriti/status/2119008722458460550)

*Resumo fiel do post:* A Intigriti resume um write-up de @samm0uda: XSS num domínio sandbox do Facebook combinado com vazamento de URL de checkpoint, CSRF e um code OAuth do Gmail resultou em ATO. Cinco peças, um impacto.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 142. 403 é um sinal de que o recurso existe — não é o fim do teste

**Categoria:** Metodologia manual

**Princípio e por que importa.** 403 autentica a existência e, muitas vezes, a regra que faltou (papel, header, método, path canônico). Desistir ali é abandonar um recurso mapeado. Continuar não significa 'bypass de WAF': significa variar o contexto autorizado. 200 não prova bug (084); 403 não prova segurança. A decisão metodológica é perguntar por que foi negado.

**Quando se aplica.** Paths autenticados, painéis, APIs versionadas e arquivos que devolvem 403 em vez de 404, sempre no escopo.

**Como validar em alvo autorizado ou laboratório.** 1) Compare o mesmo path: anônimo versus conta A versus conta B versus conta privilegiada sua, se o programa fornecer. 2) Compare método (GET/POST/PUT/HEAD/OPTIONS — ficha 030). 3) Compare path canônico (barra final, case, encoding simples). 4) Compare Content-Type e corpo vazio versus JSON. 5) Não invente headers de 'bypass de ACL de borda' como objetivo; se testar X-Original-URL ou similares, trate como hipótese de dessincronia de proxy documentada, com um único request e sem evasão de WAF.

**Exemplo hipotético.** Hipótese: GET /api/admin/stats dá 403 na conta A e 200 na conta staff de laboratório — esperado. GET /api/admin/stats/ na conta A dá 200 com números globais: a regra do 403 não cobriu o path com barra.

**Evidência e critério de sucesso.** Matriz pequena de contexto versus status/corpo. Um 403 que vira 200 com dado indevido é o finding; um 403 persistente não é.

**Armadilha e falso positivo.** Tutoriais de '50 bypasses de 403' misturam dessincronia real com evasão de controle. Este guia autoriza só a primeira, com evidência no app, não na borda.

**Fonte no X.** [@intigriti — 26/06/2021 — post](https://x.com/intigriti/status/1408750648250798086)

*Resumo fiel do post:* A Intigriti, creditando @vis_hacker, pergunta quem desiste ao ver 403 Forbidden e pede para parar de fazer isso, usando o tip com critério. O detalhe tático do post está numa imagem que não reproduzimos; a tese textual é não tratar 403 como parede final.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 147. Caça por objetivo ('quero X do usuário Y') supera o tour de vulnerabilidades de livro

**Categoria:** Metodologia manual

**Princípio e por que importa.** Payloads sem pergunta produzem reflexos sem impacto. Um objetivo ('ler a fatura da conta B', 'trocar o e-mail da conta A sem senha') organiza o mapa, o teste e o título do relatório (095). Iniciantes 'testam XSS' em 40 campos e não sabem o que pedir à triagem. O objetivo vira critério de sucesso.

**Quando se aplica.** Depois do mapa inicial do produto, ao escolher a sessão de teste do dia. Combina com especializar-se (024) e com pilhas (019).

**Como validar em alvo autorizado ou laboratório.** 1) Escreva o objetivo em uma linha, referindo contas suas (A, B). 2) Liste os fluxos que tocam esse objeto (ver, editar, exportar, compartilhar, webhook). 3) Teste só esses fluxos nesta sessão. 4) Se o objetivo falhar, anote o controle que impediu — isso informa o próximo objetivo, não um spray aleatório.

**Exemplo hipotético.** Hipótese: objetivo do dia = 'exportar o CSV de pedidos da conta B estando logado como A'. Você ignora o campo de busca com XSS reflexivo e concentra-se nos endpoints de export e share.

**Evidência e critério de sucesso.** O relatório nasce naturalmente do objetivo: A fez a ação, B sofreu o efeito, evidência anexa.

**Armadilha e falso positivo.** Objetivo vago ('quebrar o login') devolve você ao modo livro. Seja mensurável e limitado às suas contas.

**Fonte no X.** [@securinti — 04/09/2016 — post](https://x.com/securinti/status/772501445795016704)

*Resumo fiel do post:* @securinti recomenda, em vez de procurar vulnerabilidades de livro como XSS em todo lugar, focar em objetivos específicos: 'quero obter X do usuário Y'.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 175. Não pare no primeiro bug: listing leva a config, que leva a host interno, que leva a outra classe

**Categoria:** Metodologia manual

**Princípio e por que importa.** Cada finding é também um artefato de recon para o próximo. O listing (108) entrega o nome do arquivo de config; a config entrega um hostname interno; o hostname informa um SSRF já autorizado (080) com evidência mínima. A cadeia é o método; cada elo ainda precisa de evidência própria (135). Hunters reportam o listing e vão embora. O valor — e o impacto real — costuma estar dois passos adiante, sempre dentro da política e sem exfiltração.

**Quando se aplica.** Depois de qualquer disclosure 'pequeno' (listing, path, versão, leftover) no mesmo programa.

**Como validar em alvo autorizado ou laboratório.** 1) Extraia do primeiro achado apenas o que ele ensina (nomes, hosts, chaves mascaradas). 2) Formule a próxima hipótese no escopo. 3) Prove o próximo elo com evidência mínima e limpeza. 4) Decida se é um relatório encadeado ou vários, conforme a política de duplicates e o que a triagem consegue corrigir. 5) Não use um elo para justificar um teste OOS ou destrutivo.

**Exemplo hipotético.** Hipótese: /backups/ lista app.env.sample com INTERNAL_API=http://payments-int:8080. Você já tem um import de URL autorizado; aponta o canário primeiro, depois demonstra que o backend resolve o nome interno, sem baixar o banco.

**Evidência e critério de sucesso.** Artefato de cada elo e a decisão de onde parar. Segredos de produção não precisam ser extraídos para provar a cadeia.

**Armadilha e falso positivo.** A imagem do post pode sugerir um caminho específico; não copie uma cadeia que você não reproduziu. Encadear no papel sem evidência é especulação.

**Fonte no X.** [@tyrion4O4 — 08/11/2026 — post](https://x.com/tyrion4O4/status/2119502257230315687)

*Resumo fiel do post:* @tyrion4O4 descreve uma cadeia: directory listing → configs expostas → descoberta de host interno → SSRF → path traversal → API admin interna → exposição de segredos. O conselho é não parar no primeiro achado e seguir a cadeia.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 181. Se o tip não funcionou no seu programa, descubra por quê — o controle que bloqueou é a próxima hipótese

**Categoria:** Metodologia manual

**Princípio e por que importa.** Um tip é uma hipótese com pré-condições. Quando ela falha, o alvo te ensinou um controle (normalização, allowlist, CSRF token, decode único). Esse controle tem borda — e a borda é o próximo teste, não a repetição do mesmo payload. Desistir no 'não deu' ou insistir no mesmo payload são os dois desperdícios. A ficha 134 pede para desconfiar do tip viral; esta pede para estudar o fracasso específico no seu alvo.

**Quando se aplica.** Depois de um teste negativo que você esperava positivo (IDOR 403, XSS escapado, URL recusada).

**Como validar em alvo autorizado ou laboratório.** 1) Escreva a pré-condição do tip e o que você observou (status, corpo, header, normalização). 2) Identifique o controle ('escapei HTML', 'recusou host', 'exigiu token'). 3) Formule uma variação que dialogue com esse controle (116, 132, 138, 174) — uma de cada vez. 4) Se o controle for sólido, anote e mude de objetivo (147). 5) Não interprete 'contorno' como evasão de WAF.

**Exemplo hipotético.** Hipótese: next=//canario foi bloqueado com 'external URL'. O corpo de erro cita uma regex ^/. Você testa destinos path-based (114) em vez de repetir //.

**Evidência e critério de sucesso.** A nota do controle observado e o teste seguinte. Um relatório não nasce do fracasso sozinho.

**Armadilha e falso positivo.** O post fala em 'workaround'. Neste guia, workaround é outra hipótese no app, não burlar a borda ou o rate-limit.

**Fonte no X.** [@TheCybrSecNetwk — 24/12/2020 — post](https://x.com/TheCybrSecNetwk/status/1342054535502692352)

*Resumo fiel do post:* @TheCybrSecNetwk aconselha: se um tip de bug bounty não funciona no programa que você testa, não desista. Tente entender por que não funcionou; provavelmente você encontrará um contorno.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 182. Tem gente achando bug sem 'recon de verdade': o produto entendido às vezes vale mais que a wordlist

**Categoria:** Metodologia manual

**Princípio e por que importa.** Recon é meio, não religião. Em SaaS com convite, billing e papéis, horas no fluxo autenticado (022, 147) encontram IDOR e lógica que nenhum subscraper entrega. O extremo oposto — zero mapa — também falha em wildcards enormes. Iniciantes adiam o primeiro request autenticado até 'terminar o recon'. O programa médio de produto único se resolve entendendo estados, não listando 8 mil hosts.

**Quando se aplica.** Programas de um produto (SaaS, app) em que você já consegue criar duas contas e percorrer o fluxo. Menos aplicável a orgs com wildcard gigante e muita dívida de infra.

**Como validar em alvo autorizado ou laboratório.** 1) Se o produto cabe na cabeça, comece pelo fluxo (criar, compartilhar, exportar, cobrar, sair). 2) Faça um recon leve e dirigido (JS da sessão, changelog, hosts que o próprio app chama). 3) Só invista em enum pesada se o mapa autenticado estancar ou se a política for claramente de superfície ampla. 4) Não use este tip para justificar preguiça em programas de infra.

**Exemplo hipotético.** Hipótese: você passa a sessão inteira no fluxo de 'transferir titularidade do workspace' e encontra um estado em que o ex-membro ainda aprova pagamentos. Nenhum subdomínio novo foi necessário.

**Evidência e critério de sucesso.** Um válido nascido do fluxo. Se você só 'não fez recon' e também não fez mapa de fluxo, não há o que celebrar.

**Armadilha e falso positivo.** A anedota do autor não é licença universal. Wildcard de e-commerce com dezenas de marcas ainda exige inventário (162–166).

**Fonte no X.** [@dk4trin — 06/11/2026 — post](https://x.com/dk4trin/status/2118765492680704450)

*Resumo fiel do post:* @dk4trin relata um hunter que publica bounties com frequência e, perguntado sobre recon, respondeu de um jeito que sugeriu não operar o ritual clássico de enumeração — o autor se espanta, mas o fato fica: nem todo válido nasce de um pipeline barulhento.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Auth, authZ e IDOR

### 124. Salesforce Aura: um cadastro aberto contorna o 'só usuários autenticados'

**Categoria:** Auth, authZ e IDOR

**Princípio e por que importa.** O controle está no 'precisa estar logado', não no 'precisa ser membro desta org'. Se Experience Cloud / Aura permite self-registration, o hunter deixa de ser anônimo e passa a invocar ações que o componente considerava internas. Hunters veem 401 em Apex/Aura e desistem. O fluxo de signup é o bypass — mecanismo de autorização por presença de sessão, não por papel.

**Quando se aplica.** Alvos que usam Salesforce Experience, communities, .my.site.com, Aura endpoints (/aura, /sfsites), quando o programa inclui esse host e permite criar conta.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique a community no escopo. 2) Procure SelfRegister, /s/login/SelfRegister e endpoints Aura documentados publicamente. 3) Crie uma conta sua, sem nome de cliente real. 4) Recoloque as ações que antes davam 401 e veja o que passa a responder. 5) Teste IDOR entre a sua conta e uma segunda conta sua na mesma community, não contra dados de clientes.

**Exemplo hipotético.** Hipótese: /aura retorna guest access denied para getInvoices. Após o self-signup, a mesma action lista registros do 'catálogo interno' que deveriam ser só de parceiros aprovados.

**Evidência e critério de sucesso.** Request anônimo (negado), evidência do signup permitido, request autenticado com o dado que não deveria ser de self-service. Não extraia PII de tenants reais.

**Armadilha e falso positivo.** Muitas communities são publicamente cadastráveis por desenho (suporte, fórum). O finding é o que essa conta nova alcança, não o botão 'registrar'.

**Fonte no X.** [@intigriti — 14/09/2024 — post](https://x.com/intigriti/status/1834881023613485106)

*Resumo fiel do post:* A Intigriti recomenda, ao testar Salesforce, verificar se o cadastro está aberto. Alguns componentes Aura restringem uso a autenticados, mas o self-signup permite contornar essa restrição criando uma conta.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 174. Quando trocar o ID dá 403, enviar id[]=[seu, da vítima] às vezes devolve os dois objetos

**Categoria:** Auth, authZ e IDOR

**Princípio e por que importa.** A checagem de posse itera mal sobre coleções: valida o primeiro ID (seu) e inclui os demais no resultado, ou autoriza o request inteiro se qualquer ID for seu. É um mecanismo de deserialização de parâmetro (array versus escalar), distinto do IDOR simples (025) e do HTTP parameter pollution (044). O 403 no caso escalar convence o hunter de que 'está seguro'. O mesmo endpoint fala outra língua quando recebe uma lista.

**Quando se aplica.** APIs que já mostraram um parâmetro de ID, especialmente em PHP/Rails (que adoram id[]) e em JSON que aceita tanto número quanto array.

**Como validar em alvo autorizado ou laboratório.** 1) Reproduza o 403 ao pedir só o objeto da conta B. 2) Reenvie o mesmo request com id[]=A&id[]=B, ou JSON {"id":[A,B]}, ou id=A,B — um formato por vez. 3) Se a resposta trouxer dados de B, você tem o bypass. 4) Não peça listas enormes. 5) Confirme que não é um endpoint de busca cujo contrato é devolver múltiplos (nesse caso a authZ de cada item é que importa).

**Exemplo hipotético.** Hipótese: GET /api/invoices?id=B → 403. GET /api/invoices?id[]=A&id[]=B → 200 com as duas faturas. A evidência é o corpo contendo o objeto de B.

**Evidência e critério de sucesso.** Os dois requests, status e o recorte do objeto de B (dados seus de teste). Sem o objeto de B no corpo, um 200 vazio não basta.

**Armadilha e falso positivo.** Frameworks que ignoram a notação de array e leem só o primeiro ID produzem falso alarme. Leia o corpo.

**Fonte no X.** [@CyberMehul — 28/10/2026 — post](https://x.com/CyberMehul/status/2115294971331023328)

*Resumo fiel do post:* @CyberMehul descreve um edge case de IDOR: id=attacker → id=victim resulta em 403, mas id[]=[attacker_id, victim_id] devolve 200 com os detalhes dos dois.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 186. Se você não consegue ler o recurso, convide alguém (sua segunda conta) que o endpoint trate como membro

**Categoria:** Auth, authZ e IDOR

**Princípio e por que importa.** Muitos produtos separam 'ler' de 'convidar'. A authZ do GET /conversation/X falha para você, mas POST /conversation/X/invite aceita um membro novo — e o convidado (sua conta B) passa a ler o que a conta A não lia, ou o inverso: você se auto-convida para o objeto da conta B. É autorização por associação, não troca de ID (025) nem papéis verticais (027). Hunters param no 403 de leitura. O botão de convite/compartilhar é outro verbo, muitas vezes com uma regra mais frouxa ('qualquer autenticado pode adicionar'), porque o time pensou só no IDOR clássico.

**Quando se aplica.** Chats, documentos, projetos, faturas compartilháveis e qualquer objeto com membros, links de share ou 'add collaborator', com duas contas suas.

**Como validar em alvo autorizado ou laboratório.** 1) Com a conta A, tente GET no objeto da conta B e confirme o 403. 2) Tente o endpoint de convite/share no mesmo objeto, adicionando a conta A ou um alias seu. 3) Se o convite passar, leia o objeto com a identidade recém-associada. 4) Teste também convites para e-mail não cadastrado (link de share) e papéis (viewer vs editor). 5) Remova o convite depois.

**Exemplo hipotético.** Hipótese: GET /api/chats/B devolve 403 para A. POST /api/chats/B/invites com email da conta A devolve 201. A conta A passa a ler o histórico do chat B.

**Evidência e critério de sucesso.** O 403 original, o request de convite e a leitura posterior do objeto da conta B (dados seus de teste). Sem a leitura, um convite 'órfão' pode ser só um e-mail extra.

**Armadilha e falso positivo.** Convites intencionais em objetos públicos ou em 'qualquer um com o link' documentados não são finding. Não convide identidades reais de terceiros. Transparência: a fonte no X é o título de um write-up em roundup.

**Fonte no X.** [@bountywriteups — 19/10/2026 — post](https://x.com/bountywriteups/status/2112071003564396686)

*Resumo fiel do post:* @bountywriteups lista o write-up 'I Couldn’t Read the Chat, So I Invited Someone Who Could'. O tweet nomeia o truque: quem não tem permissão de leitura usa o fluxo de convite para trazer outra identidade até o objeto.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 194. Um login, vários clientes: bypass de autenticação cross-tenant em SaaS multi-inquilino

**Categoria:** Auth, authZ e IDOR

**Princípio e por que importa.** SaaS multi-tenant deve amarrar a sessão a um tenant. Se o cookie ou o JWT (sem claim de tenant, ou com tenant editável) abre o workspace de outro cliente só com o slug na URL, você atravessou o isolamento — verticalmente diferente de IDOR intra-tenant (025). O impacto sobe: não é o dado do outro usuário no mesmo cliente, é o cliente inteiro ao lado. Programas de SaaS pagam essa classe bem quando demonstrada com dois tenants seus.

**Quando se aplica.** Produtos com organizações, workspaces, 'accounts' ou hostnames por cliente (cliente.alvo.com), quando a política autoriza criar dois tenants.

**Como validar em alvo autorizado ou laboratório.** 1) Crie os tenants T1 e T2 com contas distintas. 2) Autentique em T1 e peça um recurso de T2 trocando slug, Host, X-Tenant-Id ou o path /t/T2/. 3) Teste também o JWT: se houver tenant_id no payload, não o force sem olhar a assinatura (063–065 já cobrem JWT); aqui o foco é o servidor ignorar o tenant da sessão. 4) Pare no primeiro dado de T2 visível.

**Exemplo hipotético.** Hipótese: o cookie de T1 + GET https://t2.alvo.com/api/members devolve a lista do tenant T2. O Host header decide o tenant; a sessão não.

**Evidência e critério de sucesso.** Requests nos dois hostnames/slugs, cookie inalterado, e um dado claramente de T2 (sua segunda org).

**Armadilha e falso positivo.** Alguns IdPs permitem a mesma pessoa em vários tenants de propósito (você 'muda de workspace'). O finding é acessar T2 sem ser membro.

**Fonte no X.** [@bountywriteups — 24/10/2026 — post](https://x.com/bountywriteups/status/2113877976773542240)

*Resumo fiel do post:* @bountywriteups lista 'When One Login Works Across Multiple Customers: Understanding Cross-Tenant Authentication Bypass'. O tweet nomeia o problema (um login vale em vários clientes/tenants).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## APIs e GraphQL

### 105. SQLi de segunda ordem: o payload sossega no armazenamento e quebra outra query depois

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** A query do request atual pode estar parametrizada. A perigosa é a de amanhã: um job, um export CSV, um autocomplete admin ou um relatório que concatena o valor armazenado. A injeção não aparece no response do POST original. Scanners e a maior parte dos hunters testam só a resposta imediata. Segunda ordem exige mapa de onde o dado reaparece — mecanismo distinto de SQLi no parâmetro column (ficha 043).

**Quando se aplica.** Cadastro de nome/empresa/endereço, tickets de suporte, tags, webhooks gravados e qualquer campo que um outro papel (incluindo você mesmo numa sessão admin de laboratório) consulta depois.

**Como validar em alvo autorizado ou laboratório.** 1) Com conta sua, grave um canário SQL inofensivo no campo (por exemplo um apostrofo isolado ou um valor que você controle). 2) Percorra os lugares onde o alvo reexibe ou filtra esse valor: busca, relatório, e-mail, export, painel. 3) Se uma dessas telas der erro de SQL, tempo anômalo ou um resultado 'aberto demais' só para o seu canário, documente o par gravação→consulta. 4) Em laboratório oficial (PortSwigger tem labs de second-order) complete o exercício antes de qualquer alvo real. 5) Não use UNION para extrair dados de terceiros.

**Exemplo hipotético.** Hipótese: você cadastra a empresa como test' . O POST /profile devolve 200. Dias depois (ou no mesmo fluxo) GET /admin/search?q=test na sua conta staff de laboratório devolve erro de sintaxe SQL citando o valor armazenado.

**Evidência e critério de sucesso.** Request de escrita, request de leitura posterior, e a diferença (erro SQL, linha extra só sua, ou tempo). Sem o segundo request não há segunda ordem.

**Armadilha e falso positivo.** Um apostrofo refletido em HTML não é SQLi. WAF no POST e ausência de WAF no job assíncrono é um detalhe útil, não licença para extrair o banco.

**Fonte no X.** [@yogsec — 08/11/2026 — post](https://x.com/yogsec/status/2119303561058349190)

*Resumo fiel do post:* O autor descreve second-order SQL injection: o input é gravado primeiro (username, endereço, ticket) e reutilizado depois em painéis admin ou relatórios. O teste é cadastrar um valor como ' OR '1'='1' -- e observar se uma consulta posterior quebra ou altera o resultado.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 117. Parâmetros GET e POST escondidos no formulário HTML ainda são superfície

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** Hidden inputs, campos desabilitados e query strings que a UI não mostra carregam preços, role, tenant_id, locale ou next=. O browser envia o que está no DOM; o hunter edita o que o servidor ainda honra. É o irmão de mass assignment (033) no mundo de formulários: você não inventa o nome do campo — o HTML já o entrega.

**Quando se aplica.** Qualquer <form>, checkout, convite e settings server-rendered, e também formulários 'decorativos' em cima de XHR.

**Como validar em alvo autorizado ou laboratório.** 1) Leia o HTML da página (não só o que o olho vê): hidden, disabled, data-* que a script copia para o body. 2) Anote nome e valor. 3) Reenvie o form alterando um campo por vez (preço, quantidade, user_id, redirect). 4) Compare com o JSON da API por trás, se houver. 5) Não altere pagamento de terceiros; use o seu pedido.

**Exemplo hipotético.** Hipótese: um hidden plan=free acompanha o upgrade. Trocar para plan=enterprise conclui a assinatura no plano alto sem o fluxo de billing — se o servidor não revalida.

**Evidência e critério de sucesso.** HTML original com o hidden, request alterado e efeito no seu objeto (plano, preço, permissão).

**Armadilha e falso positivo.** Campo hidden que o servidor ignora não é bug. Preço no cliente sem impacto no billing é cosmetic.

**Fonte no X.** [@intigriti — 03/06/2019 — post](https://x.com/intigriti/status/1135553385665630213)

*Resumo fiel do post:* A Intigriti, creditando @Kuromatae666, recomenda ficar atento a parâmetros GET e POST ocultos, especialmente em páginas com formulários HTML.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 120. Propriedades extras no JSON de resposta são candidatos a mass assignment na volta

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** A API de leitura frequentemente serializa campos que a UI de escrita não expõe: isInternal, creditBalance, renderedHtml, ownerId. Se o deserializer do PUT/PATCH for permissivo, devolver essas chaves com valores seus é o método de descoberta da mass assignment — distinto de 'chutar isAdmin' (033). Você não precisa de wordlist: o próprio servidor ensina o schema ao responder o GET.

**Quando se aplica.** Qualquer par GET+PUT/PATCH/POST de objeto (perfil, pedido, tenant, feature flag), com duas contas suas.

**Como validar em alvo autorizado ou laboratório.** 1) GET o objeto e liste todas as chaves, inclusive aninhadas. 2) Compare com o body que a UI envia no save. 3) As chaves que só aparecem na leitura entram no próximo write, uma a uma, com valores que você saiba interpretar. 4) Verifique se persistiram no GET seguinte. 5) Não alterne papéis de terceiros; use flags e campos das suas contas.

**Exemplo hipotético.** Hipótese: GET /api/me devolve "referralCredit": 0 e "notesInternal": null. A UI nunca envia esses campos. PATCH /api/me {"referralCredit": 50} credita 50 na sua conta.

**Evidência e critério de sucesso.** GET original, PATCH com a chave extra, GET posterior mostrando a persistência. Uma chave ignorada não é finding.

**Armadilha e falso positivo.** Campos calculados (createdAt) podem voltar no GET mesmo se o write os ignorou — confirme lado a lado. Isso complementa, e não substitui, a ficha 033.

**Fonte no X.** [@intigriti — 11/11/2019 — post](https://x.com/intigriti/status/1193872519368982528)

*Resumo fiel do post:* A Intigriti, creditando @YassineAboukir, recomenda inspecionar respostas JSON em busca de propriedades adicionais e enviá-las de volta.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 125. Codificar ?, # e / na API vira path traversal quando o gateway decodifica tarde demais

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** O gateway vê /api/files/report%2e%2e%2f%2e%2e%2fetc%2fpasswd ou /download/%2F%2E%2E%2Fcomo um único segmento. O backend decodifica depois e atravessa o diretório, ou interpreta %23 como fragmento que some numa camada e permanece em outra. Filtros bloqueiam ../ em claro e deixam a forma percent-encoded passar. É traversal por dessincronia de decode, distinto de LFI em ?file= (091) e de forced browsing (109).

**Quando se aplica.** APIs de download, export, template e qualquer path parameter que vire caminho de arquivo ou proxy interno, no escopo e com evidência mínima.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique um path param que claramente mapeia arquivo ( /files/{name}, /export/{id}.csv ). 2) Envie %2e%2e%2f, %2f, %23 e %3f em posições diferentes, um por vez. 3) Compare com o mesmo path sem encoding. 4) Se ler um arquivo, escolha um canário seu ou um arquivo público do app (robots, changelog), não /etc/shadow. 5) Documente qual camada decodificou.

**Exemplo hipotético.** Hipótese: GET /api/docs/guia%2e%2e%2fchangelog.md devolve o changelog que /api/docs/../changelog.md recusa. O worker de arquivos decodificou depois da allowlist.

**Evidência e critério de sucesso.** Dois requests lado a lado (bloqueado versus lido) e um trecho não sensível do arquivo alcançado.

**Armadilha e falso positivo.** Gateway que devolve o path decodificado num 400 HTML não é traversal. Não use o achado para ler segredos de sistema em produção autorizada se um arquivo inofensivo já prova o bug.

**Fonte no X.** [@intigriti — 05/04/2021 — post](https://x.com/intigriti/status/1379044920074375175)

*Resumo fiel do post:* A Intigriti relata que simplesmente codificar os caracteres ?, # e / em APIs levou a path traversal e a um bounty de cinco dígitos para @plenumlab.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 177. WebSocket não herda automaticamente a autorização do REST: teste o canal depois do upgrade

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** O handshake (Origin, cookie, JWT na query) é uma porta; as mensagens depois (subscribe invoice.123) são outra. Times endurecem o REST e deixam o canal realtime com um switch 'usuário autenticado = pode assinar qualquer tópico'. A ficha 077 trata de Origin; esta trata de authZ por tópico/mensagem. Hunters param no 101 Switching Protocols. O bug mora no frame JSON que pede o recurso da conta B.

**Quando se aplica.** Apps com chat, notificações, cotações, dashboards ao vivo, clientes que abrem wss:// depois do login.

**Como validar em alvo autorizado ou laboratório.** 1) Capture o upgrade da conta A e as mensagens de subscribe. 2) Troque o identificador do tópico para um recurso da conta B (suas duas contas). 3) Teste também upgrade com token da A e subscribe da B, e upgrade sem cookie se o REST exigir sessão. 4) Não flood de mensagens. 5) Feche o socket ao terminar.

**Exemplo hipotético.** Hipótese: um frame JSON subscribe no canal orders.B com a sessão de A começa a empurrar os pedidos da conta B. O REST GET /orders/B continuava 403.

**Evidência e critério de sucesso.** Frames enviados/recebidos (mascare payloads) mostrando dado de B. Upgrade bem-sucedido sozinho não é finding.

**Armadilha e falso positivo.** Alguns canais são intencionalmente públicos (ticker). Confirme a expectativa de privacidade. Não deixe o socket aberto gerando tráfego.

**Fonte no X.** [@NitinGavhane_ — 17/10/2026 — post](https://x.com/NitinGavhane_/status/2111312805374668909)

*Resumo fiel do post:* @NitinGavhane_ no dia 54 recomenda testar conexões WebSocket em busca de falhas de autorização, porque recursos em tempo real podem ter controles diferentes das APIs REST.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 187. Client-side path traversal: o front monta a URL errada e o browser pede o objeto da vítima

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** CSPT não é LFI no servidor. O JavaScript concatena um input (../, id, slug) num path same-origin (/api/users/${input}/profile) e o browser, com o cookie da vítima, pede /api/users/admin/profile ou um endpoint perigoso (export, delete). O servidor pode até estar correto em authZ por sessão; o front escolheu o recurso. É o irmão cliente do traversal de API (125) e um gatilho frequente de XSS DOM ou de CSRF 'open redirect interno'. Scanners de servidor não veem.

**Quando se aplica.** SPAs que constroem fetch(`/api/...${userInput}`), especialmente com parâmetros de URL ou de postMessage (180).

**Como validar em alvo autorizado ou laboratório.** 1) Busque no JS concatenação de path com input. 2) Injete ../ e um segmento que aponte para um endpoint seu ou da conta B que a sessão A possa chamar. 3) Observe o request real no proxy. 4) Se o browser da A pedir o recurso da B e o servidor devolver, você tem o impacto (IDOR assistido pelo front). 5) Avalie também se o path atravessa para um sink de JavaScript (open redirect interno + DOM XSS).

**Exemplo hipotético.** Hipótese: /app#/files?path=docs/a.txt vira fetch('/media/'+path). Com path=../../api/export?user=B o front pede o export da conta B com o cookie de A.

**Evidência e critério de sucesso.** Trecho do JS, o input e o request resultante. Sem o request desviado, não há CSPT.

**Armadilha e falso positivo.** O servidor recusar o path atravessado elimina o impacto (o front errou, a API salvou). Relate só se houver efeito. Transparência: o tweet é um índice de títulos.

**Fonte no X.** [@bountywriteups — 21/10/2026 — post](https://x.com/bountywriteups/status/2112795026279506162)

*Resumo fiel do post:* @bountywriteups lista, entre write-ups, 'Client-Side Path Traversal: When Your Frontend Sends the Wrong Request'. O tweet só nomeia a classe e o mote (o frontend envia o request errado); o procedimento é elaboração do guia.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 195. GraphQL: a mutation 'segura' ainda pode devolver um campo vizinho que a authZ esqueceu

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** A ficha 041 pede autorização por mutation. Esta desce um nível: a mutation resolve, mas um campo aninhado (user.ssn, org.billingToken, account.internalNote) não reaplica authZ e vaza no mesmo payload. O atacante pergunta mais campos, não outra operação. Times protegem createUser e esquecem createUser { passwordHash }. A introspecção (040), se ligada, entrega o cardápio de campos.

**Quando se aplica.** GraphQL no escopo, especialmente com tipos ricos e com introspecção disponível ou schema vazado no JS.

**Como validar em alvo autorizado ou laboratório.** 1) Liste campos do tipo retornado (introspecção ou docs). 2) Na operação que você já pode chamar, peça campos privilegiados um a um. 3) Compare o que a UI pede com o que o schema oferece. 4) Use só objetos seus e de uma segunda conta sua. 5) Não baixe o grafo inteiro.

**Exemplo hipotético.** Hipótese: a query invoice(id:) autoriza a fatura da conta A. Pedir invoice { customer { email paymentMethod { last4 secret } } } devolve secret de um método que a UI nunca mostra, ou — se o id for da conta B e só o campo raiz for checado — devolve o objeto inteiro de B.

**Evidência e critério de sucesso.** Query mínima, a autorização esperada e o campo extra no JSON. Um campo null com erro de authZ é o comportamento correto.

**Armadilha e falso positivo.** Campo nulo por design (não resolvido para seu papel) não é bypass. Sem o valor privilegiado, não há finding.

**Fonte no X.** [@bountywriteups — 02/11/2026 — post](https://x.com/bountywriteups/status/2117190982714466657)

*Resumo fiel do post:* @bountywriteups lista 'The Mutation Everyone Tested, and the One Field Nobody Did: GraphQL Field-Level Authorization'. O tweet contrapõe a mutation testada ao campo não testado.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Lógica de negócio, pagamentos e estados

### 130. Espaço no final do cupom: o cliente faz trim, o servidor compara o valor cru e o código 'novo' empilha

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Normalização assimétrica. A UI envia NIGHT20; um request direto com NIGHT20[espaço] não casa com o registro de 'já usado' e aplica o desconto de novo. É distinto da corrida no resgate (049), porque aqui um único request sequencial já basta. O desenvolvedor testou só o fluxo da UI, que já manda o valor aparado. O hunter que fala com a API vê a comparação cru-versus-cru falhar de um jeito que favorece o desconto extra.

**Quando se aplica.** Cupons, gift cards, códigos de indicação e qualquer 'token de benefício' com checagem de unicidade, quando você controla o pedido.

**Como validar em alvo autorizado ou laboratório.** 1) Aplique o cupom pela UI e capture o valor enviado. 2) Repita via API com variações de normalização: espaço à direita/esquerda, tab, unicode space, case. 3) Veja se o pedido acumula desconto ou se o código é aceito de novo. 4) Não zere o estoque nem crie dezenas de pedidos; um segundo desconto indevido no seu pedido basta. 5) Compare com a corrida paralela (049) para não misturar os relatos.

**Exemplo hipotético.** Hipótese: NIGHT20 dá 20%. Reenviar coupon='NIGHT20 ' reduz mais 20% no mesmo checkout porque o set de usados contém só 'NIGHT20'.

**Evidência e critério de sucesso.** Dois requests sequenciais, valores exatos (com espaços visíveis, por exemplo entre aspas ou hex) e o total do seu pedido antes/depois.

**Armadilha e falso positivo.** Alguns sistemas interpretam o espaço como cupom inválido (erro), não como cupom novo. Sem desconto extra não há finding.

**Fonte no X.** [@intigriti — 28/10/2026 — post](https://x.com/intigriti/status/2115385102263878052)

*Resumo fiel do post:* A Intigriti descreve o caminho encontrado por dd5: o cliente remove espaços do cupom antes de enviar, mas a checagem de duplicata no servidor não faz o mesmo. 'NIGHT20 ' (com espaço) passa como código novo e empilha com NIGHT20.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 138. null e array vazio são valores, não 'ausência': eles furam a lógica do backend

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Validadores tratam '', 0, false, null, [] e {} de formas diferentes. Um campo obrigatório 'amount' recusa ""; aceita null e cai num ramo que aplica desconto zero ou que pula a checagem de saldo. Um array vazio pode bypassar um for-each de autorização. Hunters mandam strings. O cliente real (mobile, GraphQL) manda null. Esse é um mecanismo de estado/tipo, não de IDOR nem de mass assignment de campo extra.

**Quando se aplica.** JSON APIs, GraphQL e qualquer body tipado, especialmente checkout, cupom, convites e flags opcionais.

**Como validar em alvo autorizado ou laboratório.** 1) Pegue um request válido. 2) Para um campo crítico por vez, substitua por null, [], {}, ausente, e 0. 3) Observe ramos: preço, autorização, default inesperado. 4) Use o seu pedido/objeto. 5) Documente o tipo enviado (JSON null não é a string 'null').

**Exemplo hipotético.** Hipótese: {"items":[{"id":1,"qty":1}],"coupon":"NIGHT20"} aplica o cupom uma vez. {"items":[{"id":1,"qty":1}],"coupon":null} pula a validação 'coupon already used' e ainda aplica um desconto residual de um cupom anterior na sessão.

**Evidência e critério de sucesso.** Bodies lado a lado e o efeito de negócio (total, permissão). Um 500 por null é só falta de tratamento de erro — descreva impacto ou não reporte.

**Armadilha e falso positivo.** 500 sem side effect é informativo. Não confunda com GraphQL batching (041) nem com HPP (044).

**Fonte no X.** [@intigriti — 02/03/2021 — post](https://x.com/intigriti/status/1366738852078096389)

*Resumo fiel do post:* A Intigriti, creditando @dewcode91, recomenda tentar valores null ou arrays vazios para contornar lógica de backend — 'às vezes a resposta não existe... literalmente'.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Sessão, OAuth e ATO

### 103. Cookie 'remember me' previsível é autenticação persistente sem senha

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** O 'lembrar-me' é um autenticador de longa duração. Se o valor é um e-mail em base64, um HMAC com segredo fraco, um user_id sem assinatura ou um seletor+validador mal separado, quem manipula o cookie herda a sessão sem passar pelo login. Reset de senha e logout costumam invalidar a sessão curta e esquecer o token persistente. É um mecanismo distinto de session fixation (061) e de 'trocar senha não mata sessões' (062).

**Quando se aplica.** Checkbox 'manter conectado', cookies com vida de semanas, nomes remember*, persistent*, stay_signed_in, em programas que autorizam duas contas suas.

**Como validar em alvo autorizado ou laboratório.** 1) Login na conta A com 'lembrar-me'. 2) Isole o cookie novo e decodifique (base64, hex, JWT, pair selector:validator). 3) Verifique se há identificador em claro, timestamp ou hash de senha/e-mail. 4) Na conta B, faça o mesmo e compare a estrutura. 5) Em laboratório ou com as suas duas contas, tente reconstruir o cookie de B a partir da regra observada em A — ou copiar o seletor de B com o validador de A para ver se a checagem é incompleta. 6) Não tente forjar cookies de terceiros.

**Exemplo hipotético.** Hipótese: remember=base64('42|alice@lab.example'). Trocar para base64('43|hunter-b@lab.example') autentica como B sem senha. A evidência é o perfil de B aberto no browser onde só A havia logado com o cookie forjado a partir da regra.

**Evidência e critério de sucesso.** Sessão autenticada da conta B após apenas a troca/forja do cookie, com o request e o Set-Cookie originais anexados (valores mascarados).

**Armadilha e falso positivo.** Muitos tokens remember são aleatórios e só valem como sequestro se vazarem (XSS, log). Sem previsibilidade ou falta de amarração, não há finding. Não brute-force o validador.

**Fonte no X.** [@yogsec — 08/11/2026 — post](https://x.com/yogsec/status/2119392846516027599)

*Resumo fiel do post:* O autor aponta cookies remember_token/persistent_auth após o login e recomenda decodificá-los, procurar valores previsíveis (usuário, e-mail, hash de dado conhecido) ou trocar o valor pelo de outra conta para forjar a sessão persistente.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 112. Bypass de verificação de e-mail por variação do endereço, não por troca no perfil

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Filtros aplicam trim, case-folding ou unicode de forma inconsistente entre 'esse e-mail já existe?', 'enviar o link' e 'marcar como verificado'. Uma variação (espaço, ponto no Gmail, subtag +tag, caractere invisível) faz o sistema achar que é outro endereço na hora do envio e o mesmo na hora de vincular a conta. Isso não é 'trocar e-mail no perfil sem verificar' (ficha 058): o hunter nunca autentica como a vítima; ele cria uma conta nova que o backend associa ao e-mail canônico dela.

**Quando se aplica.** Cadastro com verificação obrigatória, especialmente se o alvo trata e-mail como login e não documenta normalização. Use apenas endereços seus (caixa +tag, dois aliases que você controla).

**Como validar em alvo autorizado ou laboratório.** 1) Com dois aliases seus que um humano considera 'o mesmo' ou 'quase o mesmo' (ex.: voce+a@gmail.com e voce@gmail.com, se o alvo e o provedor permitirem), observe qual deles recebe o e-mail e qual fica gravado. 2) Teste espaço à direita, maiúsculas e pontuação permitida. 3) Compare as respostas de 'e-mail em uso'. 4) Nunca registre o e-mail de um terceiro.

**Exemplo hipotético.** Hipótese: POST /register com email='voce@lab.example ' (espaço) envia o link para voce@lab.example, mas grava a conta como voz distinta até a verificação; ao clicar, o backend faz trim e marca voce@lab.example como verificado numa conta que você controla, bloqueando o dono real de se cadastrar.

**Evidência e critério de sucesso.** Diferença visível entre o valor enviado, o valor armazenado (resposta JSON) e a caixa que recebeu o link — tudo com endereços seus.

**Armadilha e falso positivo.** Gmail-dot e +tag são comportamento do provedor, não do alvo. Se o alvo documenta a normalização, pode ser esperado. Não tente 'tomar' conta alheia.

**Fonte no X.** [@yogsec — 15/10/2026 — post](https://x.com/yogsec/status/2110845801203454331)

*Resumo fiel do post:* O autor descreve ATO via bypass de verificação: registrar com o e-mail da vítima e manipular variações (espaços no final e outras) no campo de e-mail entre POST /register e /verify-email, para concluir a verificação sem a caixa da vítima.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 113. Homógrafo IDN no e-mail: o que você lê não é o que o backend registra

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Unicode permite letras visualmente idênticas em outros alfabetos. Se a UI mostra 'admin@alvo.com' e o backend armazena 'admin@аlvo.com' (cirílico), a verificação vai para o domínio do hunter e o suporte humano pode tratar as duas contas como a mesma. É um mecanismo de confusão visual, distinto da variação ASCII da ficha 112 e da troca de e-mail sem verificar (058).

**Quando se aplica.** Cadastro, convites e telas de suporte que exibem e-mail sem punycode. Você precisa controlar o domínio IDN ou um alias local-part com caractere confusável, o que na prática se testa com as suas próprias caixas.

**Como validar em alvo autorizado ou laboratório.** 1) Crie um endereço seu com um caractere homógrafo documentado (lista Unicode confusables), não com o domínio de terceiros. 2) Cadastre-o e compare: valor no JSON, valor no e-mail de verificação (punycode xn--...), valor na UI. 3) Se a UI renderiza ASCII 'falso' e o backend aceita o IDN, documente a discrepância. 4) Avalie impacto real: o risco típico é phishing interno ou suporte resetando a conta errada — descreva sem fingir ATO completo se não houver.

**Exemplo hipotético.** Hipótese: você cadastra hunter@аlvo.example (cirílico) e a área de 'membros do time' mostra hunter@alvo.example. Um admin desatento aprova um convite privilegiado olhando só a UI.

**Evidência e critério de sucesso.** Bytes do e-mail (hex ou punycode) versus screenshot da UI. Sem essa comparação o relatório parece um cadastro normal.

**Armadilha e falso positivo.** Muitos programas consideram homógrafo em e-mail como phishing/social e o rejeitam se não houver falha de normalização no servidor. Não registre variações do domínio do alvo que você não controla.

**Fonte no X.** [@yogsec — 02/11/2026 — post](https://x.com/yogsec/status/2117089496793768174)

*Resumo fiel do post:* O autor descreve ATO via IDN homograph no e-mail: caracteres Unicode que se parecem com ASCII (por exemplo 'а' cirílico versus 'a' latino) fazem o endereço parecer o da vítima na UI, mas apontam para um domínio ou local-part que o atacante controla.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 126. No login Google de ativo restrito, o parâmetro hd= pode abrir a porta ao seu e-mail

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** hd (hosted domain) pede ao Google que prefira contas de um Workspace. É um hint de UX, não autorização. Se o app confia no hd da URL ou só verifica 'veio do Google' sem checar o domínio da conta no id_token, qualquer conta Google entra no ativo 'interno'. O caçador vê a tela 'use seu e-mail corporativo' e assume allowlist no servidor. O bypass é completar OAuth com a conta pessoal e observar se o backend aceita.

**Quando se aplica.** Ativos com 'Sign in with Google' aparentemente limitados a um domínio, painéis internos no escopo, staging com OAuth de produção.

**Como validar em alvo autorizado ou laboratório.** 1) Capture a URL de autorização e localize hd=empresa.com. 2) Troque ou remova hd e autentique com uma conta Google sua que não seja desse domínio (conta de teste). 3) Inspecione o id_token: o app deveria validar hd/email no token, não na query. 4) Se entrar, pare — você já demonstrou acesso indevido com a sua conta. 5) Não mexa em dados de funcionários.

**Exemplo hipotético.** Hipótese: intranet-staging.alvo.com redireciona para accounts.google.com/o/oauth2?hd=alvo.com. Removendo hd, você conclui o login com hunter@gmail.com e vê o painel.

**Evidência e critério de sucesso.** URL original com hd, URL modificada, e uma tela autenticada da sua conta pessoal (mascare tokens).

**Armadilha e falso positivo.** Alguns apps usam hd só para UX e ainda recusam o e-mail no callback — isso é o comportamento correto. Confirme o escopo: painéis internos às vezes estão fora.

**Fonte no X.** [@intigriti — 17/04/2021 — post](https://x.com/intigriti/status/1383397368691789825)

*Resumo fiel do post:* A Intigriti, creditando @m4ll0k, recomenda: ao ver login Google @empresa.com em ativos restritos, verificar se o parâmetro hd= no URL permite entrar ou cadastrar com o próprio e-mail.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 172. Revogar o app OAuth não basta se o refresh token antigo ainda gera acesso

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** OAuth tem três tempos: access token, refresh token e a lista de grants revogados. Se a revogação no painel não invalida refresh tokens já emitidos, ou se dois refreshes paralelos geram duas sessões válidas quando a rotação deveria invalidar a anterior, o 'revogar acesso' é teatro. Usuários revogam depois de um susto (app suspeito, XSS). Se o token sobrevive, o ATO persiste. É distinto de redirect_uri (067) e de login CSRF (188).

**Quando se aplica.** Apps que você autoriza no alvo (uma app de teste sua), com painel 'aplicativos conectados' e tokens que você possa observar.

**Como validar em alvo autorizado ou laboratório.** 1) Autorize um cliente OAuth que você controla, com as contas A (dono) e o app de teste. 2) Guarde access e refresh. 3) Revogue pelo painel. 4) Tente o refresh: se devolver um access novo, a revogação falhou. 5) Em paralelo, teste dois refreshes simultâneos (race de rotação) só com os seus tokens. 6) Não mantenha o grant depois do teste.

**Exemplo hipotético.** Hipótese: após 'Revogar', POST /oauth/token com o refresh antigo ainda devolve access_token. Você acessa /api/me da conta A com esse access — evidência de revogação incompleta.

**Evidência e critério de sucesso.** Timeline: autorização, revogação (print do painel), request de refresh posterior e o recurso acessado. Máscara dos tokens.

**Armadilha e falso positivo.** Access token com TTL ainda válido por 5 minutos após a revogação pode ser esperado; descreva a janela. Refresh que sobrevive horas ou indefinidamente é o núcleo.

**Fonte no X.** [@Commanak46 — 12/10/2026 — post](https://x.com/Commanak46/status/2109692480677659010)

*Resumo fiel do post:* @Commanak46 descreve um relatório real de HackerOne sobre race em OAuth, rotação de refresh token e falhas de revogação: o usuário revoga o acesso do app, mas um token antigo continua funcionando.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 183. Verificação de e-mail que aceita um parâmetro 'já verificado' é um checkbox, não um fator

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** O backend às vezes confia num campo verified=true, email_verified=1 ou status=active enviado pelo cliente no registro ou na confirmação. Não há token da caixa de correio: há um boolean que você controla. Distinto das variações de endereço (112) e da troca de e-mail no perfil (058). O front nunca mostra o checkbox; o mobile ou um cliente antigo ainda envia o campo. Quem só testa o link de e-mail não vê o atalho.

**Quando se aplica.** Cadastro, onboarding e callbacks de verificação em que o body JSON ou o query string já carregam flags de estado.

**Como validar em alvo autorizado ou laboratório.** 1) Capture o POST de registro e o GET/POST de verificação. 2) Procure flags booleanas ou enums de estado. 3) Reenvie com a flag positiva sem clicar no link da caixa (use um e-mail seu cujo link você não abre). 4) Confirme no /me ou na UI se a conta ficou verificada. 5) Não use e-mail de terceiros.

**Exemplo hipotético.** Hipótese: POST /register {"email":"voce@lab.example","verified":true} cria a conta já habilitada para convidar membros, pulando o e-mail de confirmação que a política do produto exige para ações privilegiadas.

**Evidência e critério de sucesso.** Body original, body alterado e o estado 'verified' na resposta seguinte, com o e-mail seu não consultado (você não abriu o link).

**Armadilha e falso positivo.** Alguns campos verified são informativos na resposta e ignorados na escrita. Confirme persistência. O write-up completo está no link do tweet; não atribuímos ao autor do post os detalhes que ele não escreveu.

**Fonte no X.** [@bugbountywizard — 09/10/2026 — post](https://x.com/bugbountywizard/status/2108455572022673841)

*Resumo fiel do post:* @bugbountywizard aponta o write-up 'Bypassing Email Verification with Simple Parameter Tampering' de Kingsamoray50. O tweet nomeia o mecanismo (tamper de parâmetro na verificação); os passos abaixo são elaboração do guia.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 184. Pré-ATO: mudar e-mail sem verificar + sessão que não morre reserva a conta da vítima antes dela existir

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Você cria uma conta com um e-mail que controla, depois a altera para o endereço da vítima sem nova verificação (próximo da 058) e mantém a sessão (próximo da 062). Quando a vítima se registra 'de verdade', o sistema diz que o e-mail existe — ou pior, funde as contas — e você já está logado nela. A novidade é o timing: a conta alvo ainda não existia. 058 e 062 isoladas já são findings. Juntas, no onboarding, viram reserva antecipada da identidade.

**Quando se aplica.** Produtos em que o e-mail é o identificador principal e o cadastro é aberto. Use apenas aliases seus (simule a 'vítima' com uma caixa que você controla e ainda não cadastrou).

**Como validar em alvo autorizado ou laboratório.** 1) Cadastre a conta A com alias1. 2) Troque o e-mail para alias2 sem clicar em verificação, se o app permitir. 3) Sem logout, tente cadastrar alias2 numa sessão anônima — observe a mensagem. 4) Veja se a sessão da A agora é dona de alias2. 5) Nunca use o e-mail de uma pessoa real.

**Exemplo hipotético.** Hipótese: a sessão da conta A, após a troca não verificada para alias2@lab.example, continua autenticada. O registro fresco de alias2 falha com 'já existe'. Você, em A, opera como se fosse o dono futuro desse endereço.

**Evidência e critério de sucesso.** Timeline das duas caixas suas, requests de update e de registro, e o estado das sessões. Sem a caixa 'vítima' sob seu controle, não teste.

**Armadilha e falso positivo.** Alguns apps criam um pending email e mantêm o antigo até verificar — comportamento correto. Descreva exatamente o que persistiu.

**Fonte no X.** [@bugbountywizard — 28/10/2026 — post](https://x.com/bugbountywizard/status/2115390808719601922)

*Resumo fiel do post:* @bugbountywizard aponta o write-up 'Pre-Account Takeover via Missing Email Verification on Update Email & Missing Session Invalidation' de v01d19. O tweet nomeia a combinação (atualizar e-mail sem verificar e não invalidar sessão).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 188. Login CSRF em OAuth: sem state, o code da vítima pode ser resgatado na sua sessão

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** O parâmetro state amarra o callback à sessão que iniciou o login. Sem state (ou com state não validado), um atacante inicia o fluxo, engana a vítima a autorizar, e o authorization code cai numa sessão que não é a dela — ou o inverso: o code da vítima é trocado na sessão do atacante, ligando a conta. Distinto de redirect_uri frouxo (067) e de revogação (172). Vítimas 'só clicam em Login with Google' num site terceiro. O resultado é conta vinculada ao atacante ou sessão trocada, sem roubar senha.

**Quando se aplica.** Qualquer 'Entrar com…' (Google, GitHub, SSO interno). Você precisa de duas sessões suas e de um cliente OAuth de teste, nunca da conta de um terceiro.

**Como validar em alvo autorizado ou laboratório.** 1) Inicie o OAuth na sessão A e capture a URL de autorização (veja se há state). 2) Complete o login na sessão B com essa URL, ou entregue o callback à sessão A após autorizar como B — o desenho exato depende do fluxo. 3) Observe se B fica autenticado como A, se as contas se vinculam, ou se o code é aceito fora da sessão inicial. 4) Documente a ausência de validação de state e o efeito. 5) Desfaça o vínculo.

**Exemplo hipotético.** Hipótese: a sessão anônima do hunter (A) inicia OAuth sem state. A conta B autoriza o app (simulação da vítima, sob seu controle). O callback entregue ao browser de A autentica A como B.

**Evidência e critério de sucesso.** URLs de autorização e callback (sem client_secret), presença/ausência de state, e o usuário resultante em /me.

**Armadilha e falso positivo.** State presente mas previsível é uma variante; state aleatório não verificado é outra. Confirme no servidor, não só na URL. Use apenas contas suas.

**Fonte no X.** [@bugbountywizard — 22/10/2026 — post](https://x.com/bugbountywizard/status/2113289301970821525)

*Resumo fiel do post:* @bugbountywizard aponta o write-up 'OAuth Login CSRF via Missing State Validation and Cross-Session Authorization Code Redemption' de Abdo Alkaser. O título já nomeia a ausência de state e o resgate do code em outra sessão.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 189. SAML: mover a assinatura para o nó errado faz o IdP 'validar' um assertion que você reescreveu

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** A verificação SAML e a leitura do Subject/Attribute às vezes olham caminhos XML diferentes. Se a Signature cobre um assertion original e o app lê um assertion irmão que você inseriu, o cryptographic check passa e o nome do usuário muda. É uma dessincronia de XPath, não 'SAML sem assinatura'. SSO empresarial (Okta, ADFS, um IdP próprio) concentra muita autorização. Um wrapping bem demonstrado em laboratório explica ATO cross-account entre as suas duas identidades de teste.

**Quando se aplica.** Programas que incluem o ACS SAML (callback) e permitem que você seja IdP de teste ou que manipule a resposta no proxy entre um IdP de laboratório e o SP do alvo. Sem isso, treine primeiro nos labs públicos de SAML.

**Como validar em alvo autorizado ou laboratório.** 1) Estude wrapping em laboratório (assertions duplicados, Signature no nó pai versus no filho). 2) No alvo autorizado, capture uma resposta SAML das suas contas. 3) Não tente 'virar' um funcionário real; altere apenas atributos entre duas identidades que você controla, se o programa permitir esse teste. 4) Prove que o SP aceitou o atributo do nó não assinado. 5) Restaure o fluxo normal.

**Exemplo hipotético.** Hipótese: em laboratório, você duplica o Assertion, assinado permanece com NameID=A e o não assinado (que o SP lê) diz NameID=B. O app abre a sessão B após um login iniciado como A.

**Evidência e critério de sucesso.** Diff do XML (assinatura ainda referente ao nó original) e a sessão resultante. Sem a distinção dos nós, não chame de wrapping.

**Armadilha e falso positivo.** Manipular SAML de produção sem laboratório e sem contas próprias é alto risco e muitas vezes OOS. Comece pelos labs. O valor do bounty citado no tweet não é referência.

**Fonte no X.** [@bugbountywizard — 09/10/2026 — post](https://x.com/bugbountywizard/status/2108507705174614320)

*Resumo fiel do post:* @bugbountywizard aponta o write-up 'Moving a Signature to the Wrong Node: SAML XML Signature Wrapping' de t4nv1, mencionando um bounty alto. O mecanismo nomeado é signature wrapping (a assinatura permanece válida num nó enquanto outro nó, o que a aplicação lê, foi alterado).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 192. Escopo OAuth que o consent screen não mostrou: o token chega com permissão extra

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** O cliente pede scope=read. A tela mostra 'ler perfil'. O authorization server devolve um token que também aceita write ou um scope interno (admin:all). A autorização visual do usuário não casa com o token emitido. Usuários (e revisores) decidem pelo texto da tela. Se o token é mais poderoso, um app terceiro honesto ou um XSS no cliente ganha mais do que foi lido.

**Quando se aplica.** Fluxos OAuth/OIDC em que você pode registrar um cliente de teste ou usar um público com PKCE, comparando a tela, o pedido e o token (introspection ou tentativa de chamada).

**Como validar em alvo autorizado ou laboratório.** 1) Inicie o fluxo pedindo o mínimo de scopes. 2) Capture o que a tela exibiu e o que veio no token (scope claim, ou introspection se disponível). 3) Tente uma API mais privilegiada com esse token, só em recursos seus. 4) Compare também o que acontece se você adicionar um scope extra na URL de autorização sem ele aparecer na tela. 5) Revogue o grant.

**Exemplo hipotético.** Hipótese: você pede profile email. A tela cita só o perfil. O token acessa POST /api/webhooks (criação de webhook na sua conta), que exigiria o scope webhook.write.

**Evidência e critério de sucesso.** URL de autorização, print da tela de consentimento, conteúdo de scope do token (mascarado) e a chamada privilegiada em recurso seu.

**Armadilha e falso positivo.** Alguns IdPs não ecoam scopes no token e autorizam por cliente registrado — confirme a documentação. Fonte do tweet é um título em lista.

**Fonte no X.** [@bountywriteups — 07/11/2026 — post](https://x.com/bountywriteups/status/2118971987397955915)

*Resumo fiel do post:* @bountywriteups lista 'The Permission the Consent Screen Never Mentioned: OAuth Scope Escalation Through Token'. O tweet nomeia a escalada de escopo no token versus o que a tela de consentimento exibiu.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 193. Migração de conta via OAuth que apaga o 2FA: o atalho social vira downgrade de autenticação

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** A conta tem 2FA. O fluxo 'conectar Google' ou 'entrar com o e-mail já existente via SSO' cria uma sessão plena sem pedir o segundo fator, ou funde uma identidade OAuth nova na conta e herda o login sem 2FA nas próximas vezes. O usuário acha que o 2FA protege qualquer entrada. O atalho de migração foi escrito como 'conveniência' e esqueceu o fator.

**Quando se aplica.** Contas que oferecem senha+2FA e também SSO, com a opção de vincular. Use duas identidades suas (e-mail e um IdP de teste).

**Como validar em alvo autorizado ou laboratório.** 1) Ative 2FA na conta A e confirme que a senha sozinha não entra. 2) Percorra 'conectar/entrar com OAuth' usando um IdP que você controla no mesmo e-mail (ou o fluxo de merge que o app oferecer). 3) Observe se a sessão nasce sem o segundo fator. 4) Desconecte o IdP depois. 5) Não teste em conta alheia.

**Exemplo hipotético.** Hipótese: após vincular Google (sua conta de teste), 'Entrar com Google' entrega a sessão da conta A sem TOTP, embora o login por senha ainda exija o código.

**Evidência e critério de sucesso.** Política de 2FA visível, o fluxo OAuth e a sessão resultante sem desafio do segundo fator.

**Armadilha e falso positivo.** Alguns apps documentam que SSO substitui 2FA (decisão de produto). Leia a ajuda. Se estiver documentado, o finding some ou vira informativo.

**Fonte no X.** [@bountywriteups — 08/11/2026 — post](https://x.com/bountywriteups/status/2119367088510738831)

*Resumo fiel do post:* @bountywriteups lista '2FA Bypass via OAuth Account Migration' entre write-ups. O tweet nomeia o mecanismo (bypass de 2FA pela migração/conexão de conta OAuth).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

**Reuso transparente de fonte:** O mesmo post também cita cookie tossing (ficha 198); aqui isolamos a migração OAuth versus 2FA.

## XSS e cliente

### 110. XSS no gerador de PDF: o script vive no documento renderizado, não na página HTML

**Categoria:** XSS e cliente

**Princípio e por que importa.** O PDF não é um blob opaco. Renderers baseados em HTML/Chromium executam JavaScript ou carregam URLs no momento da geração. Isso é distinto de SSRF via renderer (081): aqui o impacto é execução no contexto de quem abre o PDF ou no próprio worker, não o fetch interno. O HTML da fatura pode escapar <script>, mas o pipeline do PDF usa outro motor, outra CSP e outro conjunto de esquemas (file:, javascript:, attachments).

**Quando se aplica.** Exportar para PDF, 'gerar contrato', recibos, certificados e qualquer feature que transforme HTML ou markdown em PDF, com dados que você controla.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique o campo que aparece no PDF. 2) Envie HTML simples (um <b>canario</b> ou um link) e veja se o estilo atravessa. 3) Se o renderer aceitar markup, teste um payload mínimo de execução (alert em laboratório; num programa real, um canário que só incrementa um contador seu). 4) Abra o PDF em leitor atualizado e no preview do próprio app. 5) Não anexe malware nem tente escapar do worker para o disco.

**Exemplo hipotético.** Hipótese: o campo 'observações da fatura' aceita <img src=https://canario.hunter.example/pdf.png>. O PDF gerado faz o worker buscar essa imagem — evidência de HTML ativo no renderer. Se um <script> no mesmo campo executar no preview web do PDF, você tem XSS armazenado no fluxo de documento.

**Evidência e critério de sucesso.** PDF anexo (ou print do preview) + hit no canário ou execução visível. Diferencie 'HTML renderizado como texto' de 'HTML interpretado'.

**Armadilha e falso positivo.** Alguns leitores desabilitam JS em PDF; impacto pode ficar em 'HTML injection no documento' e ser rebaixado. Não chame de RCE no worker sem evidência desse salto.

**Fonte no X.** [@yogsec — 03/11/2026 — post](https://x.com/yogsec/status/2117652438971040064)

*Resumo fiel do post:* O autor descreve XSS via gerador de PDF: campos que alimentam um renderer (nome, nota, fatura) aceitam script ou HTML que o motor (wkhtmltopdf, headless Chrome, etc.) interpreta ao gerar o PDF.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 116. Se o XSS não dispara no HTML, tente o mesmo sink pela API

**Categoria:** XSS e cliente

**Princípio e por que importa.** A UI escapa o que o usuário digita no formulário; o endpoint JSON que alimenta o mesmo registro pode aceitar HTML cru, outro Content-Type ou um campo que a tela nem mostra. O sink (perfil, comentário, ticket) é o mesmo; a porta de entrada muda. Hunters desistem no input visível. Quem fala com /api/v1/profile como a SPA fala encontra o campo bio_html intacto.

**Quando se aplica.** SPAs, aplicativos mobile (ficha 023) e qualquer tela cujo POST de UI não coincide com o JSON que você viu no DevTools.

**Como validar em alvo autorizado ou laboratório.** 1) Grave o save pela UI e isole o JSON real. 2) Repita o POST/PUT/PATCH direto na API com um payload HTML mínimo num campo refletido. 3) Recarregue a UI e veja se o sink executa. 4) Teste também criar o objeto só pela API (a UI pode nem expor o campo). 5) Use contas suas; limpe o stored XSS.

**Exemplo hipotético.** Hipótese: o formulário escapa <script> na bio. PUT /api/profile {"bio":"<img src=x onerror=...>", "bioFormat":"html"} grava o HTML, e a página pública do perfil executa.

**Evidência e critério de sucesso.** Request da API, resposta de leitura e execução na UI (print ou canário). Sem a execução, é HTML injection stored.

**Armadilha e falso positivo.** API e UI em origens diferentes mudam o impacto (self-XSS versus stored para outros). Não force um WAF: se a API recusa, documente e siga.

**Fonte no X.** [@intigriti — 04/04/2019 — post](https://x.com/intigriti/status/1113781939838779392)

*Resumo fiel do post:* A Intigriti aconselha: se nenhum payload de XSS está disparando, tente inseri-lo através da API. O post é de 2019 e aponta para um material ilustrado; a tese textual é suficiente: o vetor HTML da UI não é o único caminho até o sink.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 121. O nome do parâmetro também é um sink de XSS, não só o valor

**Categoria:** XSS e cliente

**Princípio e por que importa.** Frameworks refletem a query string inteira em páginas de erro, debug, analytics e logs HTML: ?<img src=x onerror=...> =1 ou um nome que quebra um atributo. O valor pode ser escapado; o nome, não. Wordlists e scanners mutam valores. Quem escreve o HTML de 'invalid parameter FOO' concatena a chave crua.

**Quando se aplica.** Páginas 400/404 com eco da query, painéis de debug, WAF custom blocks que citam o parâmetro, e redirects que copiam a QS para o HTML.

**Como validar em alvo autorizado ou laboratório.** 1) Envie um nome de parâmetro com caracteres de quebra (aspas, <, espaços) e um valor inócuo. 2) Observe HTML de erro, templates e qualquer página que liste 'parâmetros recebidos'. 3) Se o nome aparecer num contexto executável, construa o PoC mínimo. 4) Repita em POST bodies application/x-www-form-urlencoded, onde a chave também viaja.

**Exemplo hipotético.** Hipótese: /search?<svg onload=alert(1)> =test devolve uma página 'Unknown filter <svg...>'. O browser executa. O mesmo valor em q= era escapado.

**Evidência e critério de sucesso.** URL completa, HTML do sink destacando o nome (não o valor) e a execução. Sem execução, volte à ficha 119.

**Armadilha e falso positivo.** Proxies e alguns servidores descartam nomes 'estranhos' antes do app — o 400 genérico não é XSS. Evite payloads barulhentos em produção autorizada.

**Fonte no X.** [@intigriti — 20/09/2019 — post](https://x.com/intigriti/status/1175072093186265088)

*Resumo fiel do post:* A Intigriti, creditando @p4fg, lembra quem busca XSS: não esqueça os nomes dos parâmetros.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 129. CSP rígida em WordPress ainda cai por JSONP e Same Origin Method Execution

**Categoria:** XSS e cliente

**Princípio e por que importa.** SOME abusa de um endpoint JSONP na mesma origem: o callback vira chamada de método em um objeto do DOM (location, ou um gadget). A CSP que bloqueia script inline e origens externas não bloqueia um <script src=/wp-json/...?callback=...> da própria origem. A ficha 075 trata de 'CSP que parece segura'. Aqui o mecanismo concreto é JSONP + SOME em WordPress, um gadget específico e ainda comum.

**Quando se aplica.** Alvos WordPress com CSP report-only ou enforced, endpoints /wp-json/, /?rest_route= ou plugins que oferecem callback=, e um sink XSS que 'só' precisava de script na origem.

**Como validar em alvo autorizado ou laboratório.** 1) Mapeie endpoints JSONP (callback=, jsonp=) na mesma origem no escopo. 2) Confirme que o callback é refletido como identificador JavaScript. 3) Em laboratório, estude gadgets SOME publicamente documentados antes de montar o PoC. 4) Demonstre que um XSS até então inerte sob a CSP passa a navegar ou a chamar um método relevante. 5) Não use isso para persistir no browser da vítima além do PoC nas suas contas.

**Exemplo hipotético.** Hipótese: você tem HTML injection no comentário, mas a CSP bloqueia inline. Um <script src="/wp-admin/admin-ajax.php?action=...&callback=window.location.assign"> (gadget simplificado e hipotético) executa porque o script é same-origin.

**Evidência e critério de sucesso.** CSP observada, URL JSONP com callback refletido, e o efeito (redirect ou execução) no seu browser. Sem o XSS/injection inicial, JSONP sozinho pode ser só um endpoint frouxo.

**Armadilha e falso positivo.** Muitos JSONP modernos restringem o callback a [A-Za-z0-9_]. Sem gadget, não há bypass de CSP. Não invente um callback que o post não mostrou — o post aponta a classe SOME+JSONP no WordPress.

**Fonte no X.** [@intigriti — 07/11/2026 — post](https://x.com/intigriti/status/2119008721321787803)

*Resumo fiel do post:* A Intigriti resume que sites WordPress costumam ter endpoints JSONP abusáveis para Same Origin Method Execution (SOME), o que permite contornar CSP por completo quando o alvo roda WP com esses endpoints.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 149. Blind XSS no User-Agent do formulário de contato: o viewer é o painel interno, não a página pública

**Categoria:** XSS e cliente

**Princípio e por que importa.** Formulários de suporte gravam metadados da requisição (User-Agent, Referer, IP, idioma) e os exibem num painel interno em HTML. O sink não está na resposta que você vê; está no browser de quem atende o ticket. Isso especializa a ficha 071 (blind/stored XSS) num canal concreto — o header, não o corpo da mensagem. O campo mensagem é sanitizado; o User-Agent, tratado como 'dado de infraestrutura', vai cru para um <td>.

**Quando se aplica.** Contato, report abuse, KYC, 'feedback' e qualquer fluxo que você saiba (ou suspeite) que um humano interno abre. Use um colaborador de blind XSS seu.

**Como validar em alvo autorizado ou laboratório.** 1) Configure um payload de blind XSS em um serviço que você controla (apenas callback, sem roubar sessão de terceiros). 2) Altere o User-Agent (e, em testes separados, Referer e headers similares) e envie o formulário com conteúdo inócuo. 3) Espere o hit. 4) No relatório, explique o canal (UA) e o que o callback mostrou (URL do painel, se o programa considerar isso aceitável). 5) Não persista no browser do triager além da prova.

**Exemplo hipotético.** Hipótese: você envia o form de contato com UA contendo um <script src=https://bxss.hunter.example/c>. Dois dias depois o colaborador recebe um hit com Referer https://support-admin.alvo.com/tickets/1842 — evidência de execução no painel.

**Evidência e critério de sucesso.** Pedido do formulário, o UA enviado e o callback (com dados de terceiros mascarados). Sem hit, não reporte 'possível blind XSS'.

**Armadilha e falso positivo.** Alguns programas pedem que blind XSS não capture cookies de funcionários, só um alert/callback. Respeite. User-Agent barulhento também quebra logs: use um payload por teste.

**Fonte no X.** [@securinti — 14/09/2017 — post](https://x.com/securinti/status/908348405650522113)

*Resumo fiel do post:* @securinti recomenda colocar um payload de blind XSS no user-agent antes de preencher um formulário de contato.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 180. postMessage sem checagem de origin: o iframe do alvo executa o que outro site mandar

**Categoria:** XSS e cliente

**Princípio e por que importa.** window.addEventListener('message', ...) que aceita event.data de qualquer event.origin e o passa a um sink (eval, innerHTML, atribuição de location, ou um handler de autenticação) entrega o DOM da origem-alvo a uma página que você controla. É DOM XSS com canal cross-origin, distinto da fonte location.hash (072). Widgets, SSO embutido e previews usam postMessage o tempo todo. Um * no origin ou uma checagem por endsWith('.alvo.com') malfeita abre o ATO sem um XSS clássico na página.

**Quando se aplica.** Apps com iframes, login embutido, extensões web e qualquer listener visível no JS. Você precisa de uma página sua para enviar a mensagem.

**Como validar em alvo autorizado ou laboratório.** 1) Busque no JS por addEventListener('message' e onmessage. 2) Leia se origin é validado com igualdade estrita contra uma allowlist. 3) Em laboratório, sirva uma página sua que faça iframe no alvo (se o alvo permitir) ou que abra o alvo e envie postMessage. 4) Envie um data inofensivo que prove o sink (um título, um canário). 5) Não roube a sessão de terceiros; use a conta A logada no alvo.

**Exemplo hipotético.** Hipótese: o listener faz document.getElementById('user').innerHTML = event.data.html sem olhar origin. Sua página https://canario.hunter.example envia a mensagem e executa script no origin do alvo onde a conta A está logada.

**Evidência e critério de sucesso.** Trecho do listener (origin ausente ou fraco), a página remetente sua e o efeito no alvo. Sem o sink, um listener permissivo pode ser só ruído.

**Armadilha e falso positivo.** Muitos listeners ignoram mensagens malformadas. Não reporte 'encontrei postMessage' sem o sink e sem a falha de origin. O write-up linkado no tweet é a leitura complementar; não atribuímos ao autor do tweet os passos que ele não escreveu.

**Fonte no X.** [@bugbountywizard — 09/10/2026 — post](https://x.com/bugbountywizard/status/2108577710595571781)

*Resumo fiel do post:* @bugbountywizard aponta o write-up 'Cross-Origin postMessage DOM XSS: From a Missing Origin Check to Authenticated Account Compromise' de RedHunter01. O tweet nomeia o mecanismo (falta de checagem de origin no postMessage) e o impacto (comprometimento autenticado); o procedimento abaixo é elaboração do guia.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 198. Cookie tossing: um XSS stored em um irmão do domínio planta o cookie que força o próximo login

**Categoria:** XSS e cliente

**Princípio e por que importa.** Cookies sem Prefix (__Host-, __Secure-) e com Domain=.alvo.com podem ser definidos a partir de um subdomínio irmão. Um XSS stored em sandbox.alvo.com escreve um cookie de sessão ou de OAuth state que o www.alvo.com enviará no próximo request, forçando a vítima a uma sessão do atacante (login CSRF persistente) ou trocando um token. XSS em sandbox muitas vezes é low (135). Com tossing, o cookie sobe de host e o impacto chega ao app principal.

**Quando se aplica.** Há XSS (ou HTML injection poderosa) num subdomínio do mesmo pai e o cookie da aplicação principal não está prefixado/restrito.

**Como validar em alvo autorizado ou laboratório.** 1) Liste cookies do app principal (Domain, Path, Secure, Prefix). 2) A partir do XSS no irmão, tente document.cookie = 'session=...; Domain=.alvo.com; Path=/' com um valor da sua conta A. 3) No www, veja se a vítima (conta B, sua) passa a enviar esse cookie. 4) O efeito típico é B navegar autenticado como A, ou um state OAuth trocado. 5) Limpe os cookies depois.

**Exemplo hipotético.** Hipótese: o XSS em help.alvo.com define session=<token da conta A>; Domain=.alvo.com. Ao abrir app.alvo.com na mesma jarra de cookies (seu browser de teste da conta B), B vira A.

**Evidência e critério de sucesso.** Atributos originais do cookie, o script no irmão e o request do app principal com o cookie plantado. Sem o Domain amplo, o tossing falha.

**Armadilha e falso positivo.** Cookies __Host- não aceitam Domain e bloqueiam esse truque. Não plante cookies em browsers de terceiros — só no seu laboratório de duas contas.

**Fonte no X.** [@bountywriteups — 08/11/2026 — post](https://x.com/bountywriteups/status/2119367088510738831)

*Resumo fiel do post:* @bountywriteups lista, no mesmo post da ficha 193, 'From Stored XSS to Forced Login via Cookie Tossing'. O mecanismo nomeado é cookie tossing a partir de um XSS stored, levando a um login forçado.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

**Reuso transparente de fonte:** Mesmo post da ficha 193 (2FA via migração OAuth); aqui o mecanismo é outro (tossing de cookie + XSS).

## SSRF e validação de impacto

### 102. SSRF por cadeia de redirecionamento: o allowlist valida o primeiro hop, não o último

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** Muitos filtros de URL-fetch permitem só destinos 'bons' (o próprio CDN, um parceiro, ou o colaborador do hunter). Se a aplicação segue 301/302/307, o hop seguinte pode ser 169.254.169.254, localhost ou um host interno — e o filtro já disse sim. A checagem acontece uma vez, na URL que você enviou. O cliente HTTP do backend é que decide seguir Location. Isso é um mecanismo diferente de encoding (ficha 082) ou de DNS rebinding (ficha 107).

**Quando se aplica.** Importadores de URL, geradores de preview, webhooks de teste, 'fetch this image' e scrapers, quando a política autoriza callback para um host seu e proíbe varredura interna agressiva.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme que o alvo busca a URL que você controla (hit no seu canário). 2) Faça o canário responder 302 Location para um destino inofensivo também seu, para provar que o backend segue redirects. 3) Só então, se o escopo permitir SSRF interno com evidência mínima, aponte o Location para um serviço documental do laboratório ou para um path interno sem coletar segredos (por exemplo a raiz HTTP de um host de documentação já descrito, ou um canário interno se o programa fornecer). 4) Não varra portas nem baixe o IMDS. 5) Limite a um único hop demonstrável.

**Exemplo hipotético.** Hipótese: 'importar avatar por URL' aceita https://canario.hunter.example/r. Esse path devolve 302 para https://canario.hunter.example/seen. O logo do usuário passa a ser o corpo de /seen — o backend seguiu o redirect. Isso já é a evidência do mecanismo; o relatório descreve o risco interno sem explorá-lo.

**Evidência e critério de sucesso.** Dois hits no canário (URL inicial e destino do Location) com o User-Agent do servidor, ou o corpo do destino embutido na resposta do alvo. Não é prova um 200 na importação.

**Armadilha e falso positivo.** Alguns clientes não seguem redirects cross-scheme ou limitam o número de hops — ausência de follow não é bypass falho, é controle. Não use a cadeia para atingir metadados de nuvem e extrair tokens.

**Fonte no X.** [@yogsec — 08/11/2026 — post](https://x.com/yogsec/status/2119401121508720887)

*Resumo fiel do post:* O autor descreve SSRF via redirect chain bypass: o filtro valida a URL inicial, mas o servidor segue redirecionamentos até um destino interno. O teste é hospedar um endpoint seu que responda 302 para um endereço interno.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 107. DNS rebinding quebra o filtro que resolve o hostname uma só vez

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** O controle 'proíbe IP privado' costuma fazer resolve() uma vez, marcar o hostname como seguro e só então conectar. Se o TTL é mínimo e a próxima resposta DNS é 127.0.0.1 ou 169.254.169.254, a conexão foge da allowlist. É outro mecanismo que encoding de IP (082) ou redirect HTTP (102). É uma corrida entre o validador e o resolvedor, não uma trapaça de escrita do IP nem um 302 HTTP. Quem só testa encodings e redirects deixa essa janela de DNS sem exame.

**Quando se aplica.** URL-fetch que aceita hostname (não só IP), especialmente se a validação e o fetch são etapas separadas, em laboratório ou com canário cujo DNS você controla.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o fetch contra um hostname seu de TTL alto apontando para o canário — prova o cliente. 2) Em laboratório (por exemplo os labs de SSRF/DNS rebinding da Web Security Academy ou um DNS local seu), configure duas respostas A: primeira pública, segunda loopback. 3) Observe se o alvo conecta na segunda. 4) Não aponte a segunda resposta para metadados de nuvem de um programa real para coletar credenciais; o hit no seu listener interno de laboratório basta. 5) Relate a janela (TTL, duas resoluções).

**Exemplo hipotético.** Hipótese: preview.alvo.com busca https://rb.hunter.example/img. A primeira query A devolve 203.0.113.10 (seu VPS). A validação passa. A conexão seguinte resolve 127.0.0.1 e o preview renderiza a página interna do próprio app de laboratório.

**Evidência e critério de sucesso.** Logs DNS com as duas respostas e o corpo/erro que só faria sentido se o backend tivesse falado com o segundo IP. Não anexe secrets de IMDS.

**Armadilha e falso positivo.** Muitos runtimes fazem pin do IP após o resolve (happy eyeballs + cache). Rebinding que falha não é finding. Ferramentas públicas de rebinding exigem que o destino esteja no escopo e que você não atinja terceiros.

**Fonte no X.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118423714006282561)

*Resumo fiel do post:* O autor descreve bypass de filtro SSRF via DNS rebinding (e open redirects): o alvo valida o IP público no momento da checagem, mas uma resolução posterior aponta para um endereço interno.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 132. Listas de bypass de URL (open redirect e SSRF) existem para o parser, não para o WAF

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** Allowlists de URL falham por parser differential: o que o validador Python acha que é path, o cliente HTTP acha que é host. Uma lista sistemática (backslash, userinfo, encoded dots, enclosed alphanumerics — ficha 154) cobre mais do que dois payloads de memória. A ficha 082 trata encodings de IP; 114 trata path de redirect. Aqui a decisão metodológica é usar uma wordlist especializada de URLs, não inventar um payload por vez.

**Quando se aplica.** Qualquer validador de destino (redirect, webhook, import, SSRF) depois que os casos óbvios falharam, em alvo autorizado e com canário seu.

**Como validar em alvo autorizado ou laboratório.** 1) Fixe o validador (qual campo, qual erro de 'URL inválida'). 2) Carregue uma lista pública de bypasses de URL no Intruder/repeater, com baixa intensidade e um único destino: o seu canário. 3) Classifique respostas: rejeitado, aceito sem fetch, fetch no canário, fetch inesperado. 4) Não aponte a lista para IPs internos. 5) Documente qual forma passou e por quê (print da URL canônica).

**Exemplo hipotético.** Hipótese: url=https://canario.hunter.example é bloqueada (domínio não allowlisted) mas url=https://alvo.com.canario.hunter.example ou url=https://alvo.com%252F@canario.hunter.example passa e o backend busca o canário.

**Evidência e critério de sucesso.** Payload específico que passou, hit no canário e o comportamento da URL 'limpa' recusada. A wordlist em si não é o finding.

**Armadilha e falso positivo.** Usar a lista contra metadados de nuvem ou para evasão de WAF sai do propósito. A ferramenta aponta bypass de validação de URL, não de controle de acesso da borda.

**Fonte no X.** [@intigriti — 24/06/2022 — post](https://x.com/intigriti/status/1540290402019942400)

*Resumo fiel do post:* A Intigriti lembra que, ao tentar contornar validação de URL para open redirect ou SSRF, eles publicaram dois anos antes a ferramenta 'redirector', que gera uma lista de bypasses amigável ao Burp.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 154. Alfanuméricos circulados (ⓔⓧⓐⓜⓟⓛⓔ) furam deny-lists de host em SSRF e open redirect

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** Alguns validadores fazem string-match em '127.0.0.1' ou 'evil.com' e esquecem que Unicode Normalization ou o próprio parser de URL traduz ⓔ para e. O host visualmente 'estranho' vira o host bloqueado depois da normalização — ou o contrário: a deny-list vê caracteres seguros e o cliente HTTP resolve o domínio real. É uma classe de encoding distinta de IP decimal/hex (082) e de enclosed-não, distinta de path backslash (114): o alfabeto do hostname muda.

**Quando se aplica.** Validadores que recusam explicitamente uma lista de hosts (localhost, metadata, o próprio domínio) mas aceitam unicode no hostname, em testes de redirect e de fetch com canário seu.

**Como validar em alvo autorizado ou laboratório.** 1) Reproduza o bloqueio da deny-list com o host em ASCII. 2) Gere o mesmo hostname com enclosed alphanumerics ou outras formas unicode documentadas (não uma sopa aleatória). 3) Aponte só para o seu canário (para ver se o fetch/redirect ocorre) ou, em laboratório, para o host interno do lab. 4) Compare a URL depois da normalização (print do que o backend logou, se visível). 5) Não use isso para evadir WAF de borda.

**Exemplo hipotético.** Hipótese: dest=https://localhost é bloqueado. dest=https://ⓛⓞⓒⓐⓛⓗⓞⓢⓣ (em laboratório) passa na string-match e o backend busca 127.0.0.1. No programa real, você demonstra o mesmo mecanismo com ⓒⓐⓝⓐⓡⓘⓞ.hunter.example.

**Evidência e critério de sucesso.** URL enviada, evidência de que o destino efetivo foi o bloqueado (hit, Location, corpo) e a forma unicode usada.

**Armadilha e falso positivo.** Muitos parsers modernos rejeitam enclosed alphanumerics no host. Se o browser não navega, não há open redirect. Não reporte um 400 como bypass.

**Fonte no X.** [@EdOverflow — 18/11/2017 — post](https://x.com/EdOverflow/status/931862992643411975)

*Resumo fiel do post:* @EdOverflow observa que alfanuméricos circulados (exemplo.ⓒⓞⓜ escrito com enclosed alphanumerics) podem ser usados para contornar listas de exclusão em SSRF ou open redirects.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 157. Olhe os headers da requisição que o servidor faz para fora: às vezes vai um Bearer junto

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** Quando o alvo busca uma URL sua (preview, webhook de teste, importação), ele pode reenviar a sessão interna, uma API key de parceiro ou um token de service-to-service. Seu canário vê o que a vítima jamais veria no browser. SSRF é discutido como 'alcançar o IMDS'. O ganho mais comum e mais fácil de provar com ética é o header que chega no colaborador que você controla.

**Quando se aplica.** Qualquer fetch server-side que você consiga apontar para o seu listener (e a política permita callback).

**Como validar em alvo autorizado ou laboratório.** 1) Suba um listener que registre método, path, headers e corpo, sem redirecionar para lugar nenhum. 2) Dispare o fetch com a URL do listener. 3) Revise Authorization, Cookie, X-Api-Key, X-Forwarded-* e correlacione com o seu próprio request. 4) Se vier um token, prove o tipo no mínimo (por exemplo, que ele autentica um endpoint de documentação no escopo) e não o use para pivotar. 5) Rotacione/avise no relatório para o time revogar.

**Exemplo hipotético.** Hipótese: 'testar webhook' envia POST para https://canario.hunter.example/hook com Authorization: Bearer eyJ.... O token é de um bot interno que lê /api/internal/health no escopo.

**Evidência e critério de sucesso.** Log do canário (token mascarado) e, se couber, um request mínimo que mostre o privilégio do token em recurso seu ou de documentação. Não anexe o JWT completo se o canal do relatório for amplo.

**Armadilha e falso positivo.** Alguns alvos enviam o mesmo Bearer do usuário (você) — isso não é vazamento interno. Diferencie token seu de token de serviço.

**Fonte no X.** [@samwcyo — 22/12/2017 — post](https://x.com/samwcyo/status/944057275743899648)

*Resumo fiel do post:* @samwcyo recomenda sempre inspecionar os headers das requisições externas feitas pelo servidor: às vezes eles carregam coisas interessantes, como um Authorization Bearer.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Uploads, cache, CORS e outros vetores

### 101. SSI: includes no servidor ainda executam o que o HTML clássico só exibiria

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** SSI é um pré-processador de HTML no servidor. Se o input chega a uma diretiva <!--#include virtual=...--> ou <!--#exec -->, o motor interpreta o que você enviou antes de devolver a página — não é XSS e não é LFI clássico. Hunters saturam XSS e LFI em .php/.aspx e passam por páginas estáticas ou legado Apache com Includes On. O impacto (leitura de arquivo, às vezes execução) nasce de um recurso de templating antigo, não de um framework moderno.

**Quando se aplica.** Quando o alvo serve .shtml, .shtm, .stm, ou quando a resposta HTML contém comentários no formato <!--#...--> e o servidor é Apache/nginx com módulo SSI, em ativo explicitamente no escopo.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme Includes no banner, headers ou extensão. 2) Em campos refletidos na página (nome, busca, cabeçalho customizado que o app ecoa), envie uma diretiva de include apontando para um arquivo inofensivo seu ou para um path conhecido de documentação, nunca para /etc/shadow como primeiro passo. 3) Compare a resposta com e sem a diretiva. 4) Se o include for processado, demonstre leitura mínima de um arquivo não sensível do próprio app (ex.: um robots.txt interno já público ou um canário que você colocou, se o programa permitir upload). 5) Não encadeie exec para 'provar RCE' se a leitura já estabelece o motor SSI.

**Exemplo hipotético.** Hipótese: o campo 'cidade' de um formulário de contato reaparece num recibo gerado como .shtml. Enviar <!--#include virtual='/canary.txt' --> faz o recibo trazer o conteúdo de canary.txt do docroot, o que o HTML puro não faria.

**Evidência e critério de sucesso.** Antes/depois do mesmo request: a diretiva some e o conteúdo de um arquivo controlado ou documentado aparece no HTML. Status 200 sozinho não prova SSI.

**Armadilha e falso positivo.** Reflexo HTML da string <!--#include --> sem processamento é só texto, não injeção. Vários programas tratam leitura de arquivos de sistema como impacto alto demais se você exfiltrar dados reais — fique no mínimo necessário e limpe.

**Fonte no X.** [@yogsec — 08/11/2026 — post](https://x.com/yogsec/status/2119279437858677141)

*Resumo fiel do post:* O autor descreve Server-Side Include Injection: procurar arquivos e endpoints .shtml ou diretivas <!--#include --> e testar payloads de include para ler arquivos ou executar comandos no servidor que processa SSI.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 108. Directory listing não é 'só um índice': é o mapa do que ninguém linkou

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** Quando o servidor lista o diretório, ele revela nomes que a UI nunca mostrou: backups, CSV de export, .bak, logs. O bug é a listagem (e o que ela torna alcançável), não um IDOR sobre um ID conhecido. Hunters pedem /admin e ignoram /uploads/2024/ porque 'não tem link'. O índice é o link.

**Quando se aplica.** Diretórios de upload, export, static, backup e logs, em hosts no escopo. Confirme se o programa considera listing puro como elegível — muitos pedem um arquivo sensível alcançável a partir da lista.

**Como validar em alvo autorizado ou laboratório.** 1) A partir de URLs reais (upload que você fez, path de anexo), suba um nível e peça o diretório com barra final. 2) Se vier um índice HTML (Apache/nginx/IIS), documente-o. 3) Baixe somente um arquivo seu ou um arquivo claramente de teste/documentação para provar acesso; não baixe bases de clientes. 4) Se o índice lista faturas de outros, pare no nome visível e descreva o risco — não abra o PDF alheio.

**Exemplo hipotético.** Hipótese: você envia avatar.png e descobre que GET /media/avatars/ lista todos os hashes. Entre eles há export-2026-10.csv. Você reporta a listagem e o nome do CSV sem baixar o conteúdo de terceiros.

**Evidência e critério de sucesso.** Resposta HTML do autoindex com nomes visíveis (mascare PII). Se possível, o download de um arquivo que você mesmo enviou pelo mesmo índice.

**Armadilha e falso positivo.** Listing de um diretório vazio ou só com assets públicos costuma ser informativo. Não use a lista como convite para baixar o backup inteiro.

**Fonte no X.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118421999559270714)

*Resumo fiel do post:* O autor descreve directory listing habilitado em caminhos como /backup/, /uploads/, /logs/: acessar o path e verificar se o servidor devolve um índice automático de arquivos, o que pode expor código, credenciais ou backups.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 114. Open redirect pelo path, não pelo esquema: o filtro bloqueia //evil e libera /\evil

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** A ficha 092 cobre o clássico //evil.com (protocol-relative). Aqui o mecanismo é a interpretação do path: /%2F%2Fevil.com, /\evil.com, /test@evil.com ou //evil.com\@alvo.com fazem o parser da allowlist ver um path interno e o browser (ou o Location) ir para fora. WAF e allowlists aprendem a recusar next=https://evil e next=//evil. Eles raramente tratam a mesma URL depois de normalização de barra invertida, backslash no path ou decoded slashes.

**Quando se aplica.** Login, logout, convites e pagamentos com returnTo/next/redirect, quando os testes óbvios já falharam e o destino ainda é refletido num Location ou num meta refresh.

**Como validar em alvo autorizado ou laboratório.** 1) Reproduza o redirect legítimo para um path interno seu. 2) Varie só a forma do destino: barras invertidas, encoding de / e \, userinfo (user@host), e path que começa com o prefixo permitido seguido de @ ou \. 3) Observe Location, Refresh e JS (window.location). 4) Confirme no browser real, não só no proxy — parsers diferem. 5) Não use o redirect para phishing de terceiros; o PoC aponta para um canário seu.

**Exemplo hipotético.** Hipótese: next=/home é aceito. next=/\canario.hunter.example é rejeitado pelo olho humano como path, mas o browser resolve como host canario.hunter.example após o Location.

**Evidência e critério de sucesso.** Request, header Location e print do browser no seu canário. Se só o proxy mostrar Location mas o browser recusar, diga isso.

**Armadilha e falso positivo.** Alguns 'path redirects' caem em 404 interno — não são open redirect. Não recicle o PoC da ficha 092 trocando só o domínio.

**Fonte no X.** [@yogsec — 07/11/2026 — post](https://x.com/yogsec/status/2118987967511351790)

*Resumo fiel do post:* O autor descreve open redirect via path signals: além dos parâmetros ?next= e ?url=, o path da URL de redirect pode ser manipulado para escapar do domínio permitido quando o parser de path e o parser de redirect discordam.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 137. Upload: um # encoded (%23) pode enganar o filtro de extensão

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** O validador vê fatura.pdf%23.php ou fatura.php%23.pdf e extrai a 'extensão' de um lado do marcador; o filesystem ou o servidor web interpreta o outro. O # (%23) é especial porque na URL ele começa um fragmento — um parser corta, o outro não. É um parser differential pontual no upload, distinto da stack geral (085) e do SVG (074).

**Quando se aplica.** Uploads com allowlist de extensão, quando os testes de dupla extensão (file.php.pdf) já foram recusados e o arquivo volta a ser servido por um servidor que parseia a URL.

**Como validar em alvo autorizado ou laboratório.** 1) Envie um arquivo inofensivo seu (um HTML ou um texto) com nomes variando a posição de %23 e da extensão permitida. 2) Observe o nome gravado, o Content-Type de leitura e se o arquivo executa ou é servido como o tipo perigoso. 3) Prefira provar XSS stored ou leitura inesperada a subir um webshell. 4) Apague o arquivo depois.

**Exemplo hipotético.** Hipótese: avatar.php%23.jpg passa na allowlist 'jpg' e é salvo como avatar.php. Pedir /uploads/avatar.php serve o conteúdo com interpretador — no seu teste, um HTML que só dispara um canário, não um shell.

**Evidência e critério de sucesso.** Nome original, nome no storage, resposta ao GET e o efeito (execução ou tipo MIME errado). Sem execução nem conteúdo ativo, pode ser só nome estranho.

**Armadilha e falso positivo.** Alguns storages gravam o nome literal com %23 e servem como download — sem impacto. Não faça upload de malware.

**Fonte no X.** [@intigriti — 15/03/2021 — post](https://x.com/intigriti/status/1371454019533692930)

*Resumo fiel do post:* A Intigriti, creditando @seifelsallamy, afirma que, ao testar upload, um # encoded (%23) às vezes ajuda a contornar restrições de tipo de arquivo.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 150. Open redirect à la Black2Fan: uma wordlist de destinos no dirsearch encontra o parâmetro que a UI não mostra

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** Além de next= na tela de login, redirects escondem-se em /out, /exit, /redirect, /l, /link e parâmetros com nomes pouco óbvios. Uma wordlist de paths/parâmetros de redirect + um destino canário encontra o endpoint que o mapa da UI perdeu. A ficha 092 testa o parâmetro que você já viu. Aqui a decisão é enumerar candidatos a redirector com uma lista especializada, em baixa intensidade.

**Quando se aplica.** Recon de conteúdo autorizado, host no escopo, política que permite fuzzing leve de path. Sempre com um único destino: o seu canário.

**Como validar em alvo autorizado ou laboratório.** 1) Use uma lista curta e conhecida de paths/parâmetros de open redirect, não a wordlist genérica de 200k. 2) Aponte o destino para o canário. 3) Filtre 30x com Location externo e meta refresh. 4) Confirme no browser. 5) Pare no primeiro redirector bom e teste bypasses (114, 132) nele, em vez de varrer o site inteiro.

**Exemplo hipotético.** Hipótese: /link?u=https://canario.hunter.example responde 302 para o canário e não aparece em nenhum menu. A wordlist acertou o path /link.

**Evidência e critério de sucesso.** Request, Location e visitação do canário. Um 302 para o próprio host não é open redirect.

**Armadilha e falso positivo.** Fuzz agressivo de path é o item que mais gera aviso em programas. Qualidade da lista > volume. Não use destinos de terceiros.

**Fonte no X.** [@EdOverflow — 20/10/2017 — post](https://x.com/EdOverflow/status/921420481219133440)

*Resumo fiel do post:* @EdOverflow recomenda acrescentar uma wordlist específica ao dirsearch para achar open redirects no estilo descrito por @Black2Fan.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 191. CRLF: uma quebra de linha no input vira header (ou log) que você não deveria controlar

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** Bytes %0d%0a em um valor que o servidor copia para um header (Location, Set-Cookie, um log HTML) permitem injetar um header extra ou antecipar o corpo. O impacto varia: split de resposta, cookie injection, XSS via header, ou poluição de log que um viewer HTML executa. É um mecanismo de framing HTTP, não XSS clássico nem open redirect puro — embora possa encadear com ambos.

**Quando se aplica.** Parâmetros refletidos em Location, em Set-Cookie, em redirects e em export de logs visíveis em HTML, no escopo.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique um valor que volte num header. 2) Insira %0d%0aX-Canary:%20hugo e veja se o header X-Canary aparece na resposta. 3) Se aparecer, avalie um impacto concreto (Set-Cookie na sua sessão, ou um corpo HTML que execute no browser) sem montar um malware. 4) Prefira laboratório para response splitting completo. 5) Não use CRLF para envenenar cache de terceiros em massa (088 já cobre cache; aqui o núcleo é a quebra de linha).

**Exemplo hipotético.** Hipótese: /redir?url=https://alvo.com%0d%0aSet-Cookie:%20x=1 faz a resposta incluir Set-Cookie: x=1 além do Location. Você demonstra o header extra na sua sessão.

**Evidência e critério de sucesso.** Request e headers da resposta destacando a linha injetada. Sem o header extra, o %0d%0a só foi sanitizado.

**Armadilha e falso positivo.** Frameworks modernos recusam CR/LF em headers. Um 400 é controle, não bug. Transparência: fonte é título em roundup.

**Fonte no X.** [@bountywriteups — 29/10/2026 — post](https://x.com/bountywriteups/status/2115708613079781773)

*Resumo fiel do post:* @bountywriteups lista 'CRLF Injection: When a Newline Becomes a Weapon' entre write-ups. O tweet nomeia a classe; o procedimento é elaboração do guia.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 197. Command injection: o input que o servidor entrega ao shell não é 'mais um XSS de backend'

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** Se o backend concatena o seu valor numa linha que vai para system/exec/popen (`ping`, conversão de vídeo, um helper de imagem), metacaracteres de shell (; | $() ``) quebram o comando. O impacto é execução no servidor — evidência mínima e limpeza são obrigatórios. É distinto de SSTI (089), de SSI (101) e de deserialização (099): o interpretador é o shell do SO.

**Quando se aplica.** Features que claramente orquestram ferramentas externas (ping/diagnóstico autorizado, conversão de mídia, processamento de PDF, git helpers), no escopo e preferindo primeiro um laboratório.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique o recurso que cheira a wrapper (tempo de resposta longo, output com cara de CLI). 2) Em laboratório, pratique a injeção com um comando inofensivo (por exemplo um echo que você reconheça). 3) No alvo autorizado, tente um efeito mínimo e não destrutivo que prove a execução (um delay documentado ou a inclusão de uma string sua no output), nunca um reverse shell. 4) Pare na evidência mínima. 5) Não explore para persistência nem para ler segredos além do necessário.

**Exemplo hipotético.** Hipótese: o diagnóstico de rede aceita host=canario.hunter.example; echo HUNTER-CANARY e o output da página inclui HUNTER-CANARY depois do ping.

**Evidência e critério de sucesso.** Input, output com o canário e a ausência desse texto no caso-controle (sem metacaractere). Sem isso, um erro de 'invalid host' não é RCE.

**Armadilha e falso positivo.** Não use payloads de reverse shell em programas reais. Muitos consideram diagnósticos OOS; leia a política. Fonte: título em roundup.

**Fonte no X.** [@bountywriteups — 20/10/2026 — post](https://x.com/bountywriteups/status/2112429839387078762)

*Resumo fiel do post:* @bountywriteups lista 'Command Injection: When the Shell Runs Your Input'. O tweet nomeia a classe (o shell executa o que você enviou).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

**Reuso transparente de fonte:** O mesmo post também cita CORS com origin null (ficha 200) e uma race compartilhada; aqui isolamos a injeção de comando.

### 200. Origin null no CORS não é um detalhe: sandboxes e arquivos locais herdam a permissão

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** A ficha 078 cobre CORS permissivo e três modos de quebra. Origin null surge de sandbox iframe, redirecionamentos opacos e alguns contextos file:. Se o servidor responde Access-Control-Allow-Origin: null com credenciais, uma página em iframe sandbox no seu domínio lê respostas autenticadas do alvo quando a vítima a visita. Devs bloqueiam * e ainda tratam o string 'null' como 'sem origem, tanto faz'. O browser envia Origin: null de verdade em contextos que o atacante controla.

**Quando se aplica.** APIs que já mostraram ACAO dinâmico. Teste depois do checklist da 078, especificamente com o header Origin: null.

**Como validar em alvo autorizado ou laboratório.** 1) Repita um request autenticado da conta A com Origin: null. 2) Veja se ACAO é null e se ACAC é true. 3) Monte, em laboratório, um iframe sandbox que faça o fetch com cookies (quando o browser permitir esse contexto) ou documente a leitura possível. 4) Não exfiltre dados de terceiros. 5) Compare com Origin aleatória — se só null é refletido, descreva esse caso.

**Exemplo hipotético.** Hipótese: GET /api/me com Origin: null devolve ACAO: null e ACAC: true. Um iframe sandbox no seu canário, visitado pela sessão A, lê o JSON de /api/me.

**Evidência e critério de sucesso.** Request/resposta com os headers CORS e, se possível, a leitura no contexto sandbox das suas contas. Sem ACAC, a leitura autenticada geralmente não ocorre.

**Armadilha e falso positivo.** Alguns browsers restringiram credenciais com null. Teste no browser atual e relate o que de fato leu. Sem leitura, headers sozinhos podem ser informativos.

**Fonte no X.** [@bountywriteups — 20/10/2026 — post](https://x.com/bountywriteups/status/2112429839387078762)

*Resumo fiel do post:* @bountywriteups lista, no mesmo post da ficha 197, 'Why developers should never trust a null origin (Portswigger CORS lab #2)'. O tweet aponta a origem null como erro clássico de CORS.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

**Reuso transparente de fonte:** Mesmo post da ficha 197 (command injection); aqui o mecanismo é CORS refletindo ou permitindo Origin: null.

## Mobile e nuvem

### 111. Takeover de bucket S3 por referência pendurada não é o mesmo que listing

**Categoria:** Mobile e nuvem

**Princípio e por que importa.** Listing (ficha 093) é ler objetos de um bucket existente e mal configurado. Takeover é o bucket não existir mais enquanto CNAME, URL assinada antiga ou referência em JS continuam apontando para esse nome — e o namespace S3 é global. Deploys trocam de conta AWS e esquecem o DNS ou a URL hardcoded. O invasor que criar o bucket entrega JS, imagens ou páginas de reset no domínio percebido como do alvo.

**Quando se aplica.** URLs *.s3.amazonaws.com, s3-website, r2, GCS com nomes derivados da marca, e CNAMEs para esses hosts, quando o programa aceita takeover de storage.

**Como validar em alvo autorizado ou laboratório.** 1) Extraia nomes de bucket de JS, e-mails, DNS e HTML. 2) Verifique se o bucket responde NoSuchBucket versus AccessDenied (existe mas é alheio). 3) Não crie o bucket na conta real da AWS para 'provar' se a política não autorizar explicitamente essa prova; documente NoSuchBucket + a referência no ativo do alvo. 4) Se o programa exigir PoC, use o procedimento de safe harbor deles.

**Exemplo hipotético.** Hipótese: cdn.alvo.com é CNAME para assets-alvo-prod.s3.amazonaws.com e a API da AWS devolve NoSuchBucket. Qualquer criação desse nome serviria arquivos sob o hostname do alvo.

**Evidência e critério de sucesso.** Referência no ativo no escopo + resposta NoSuchBucket (ou equivalente GCS/R2). Criar o bucket sem autorização pode ultrapassar o teste.

**Armadilha e falso positivo.** AccessDenied significa que o bucket existe — não é takeover. Não suba um PoC XSS no bucket se você o criou sem ler a política.

**Fonte no X.** [@yogsec — 27/10/2026 — post](https://x.com/yogsec/status/2114963742253527055)

*Resumo fiel do post:* O autor descreve S3 bucket takeover via dangling references: o app ou o JS ainda apontam para um bucket que ninguém reivindica. Quem criar o bucket no mesmo nome pode servir conteúdo no lugar do destino original.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 122. Cloudflare R2 com .dev ligado publica o bucket inteiro para teste — e às vezes esquece de desligar

**Categoria:** Mobile e nuvem

**Princípio e por que importa.** R2 oferece um hostname *.r2.dev para preview público durante o desenvolvimento. Não é um CNAME de produção nem um listing clássico de S3: é um switch de 'torne isto publicamente navegável' que sobra no bucket de faturas e backups. O time testa upload pelo link .dev e promove o mesmo bucket a produção. Scanners de S3 ACL não cobrem esse hostname.

**Quando se aplica.** Alvos que usam Cloudflare (DNS, headers cf-ray, wrangler, menções a R2 no JS). Procure URLs pub-*.r2.dev ou o padrão documentado pela Cloudflare no período.

**Como validar em alvo autorizado ou laboratório.** 1) Extraia identificadores de bucket R2 do JS, de uploads que você fez e do DNS. 2) Tente o hostname de preview documentado pela Cloudflare para aquele bucket — sem brute de milhares de nomes. 3) Se listar ou servir objetos, acesse só um arquivo seu ou um objeto claramente não pessoal. 4) Relate o switch ligado, não um dump.

**Exemplo hipotético.** Hipótese: o front faz upload para um bucket cujo preview pub-<id>.r2.dev serve o PDF da sua fatura sem autenticação e, na mesma listagem, revela chaves de objetos de outros usuários. Você documenta a listagem e não baixa os PDFs alheios.

**Evidência e critério de sucesso.** URL .dev, listagem ou objeto acessível, e a referência no ativo do alvo que liga o bucket à organização.

**Armadilha e falso positivo.** Um bucket .dev de um projeto open-source intencionalmente público não é finding. Confirme a relação com o programa.

**Fonte no X.** [@intigriti — 19/11/2024 — post](https://x.com/intigriti/status/1858815739248931183)

*Resumo fiel do post:* A Intigriti alerta que buckets Cloudflare R2 podem ter a funcionalidade R2 .dev habilitada, tornando o conteúdo acessível a qualquer pessoa para fins de teste, inclusive arquivos sensíveis se a feature permanecer ligada.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 128. APKLeaks (e similares) extraem URLs e segredos do APK sem você caçar string à mão

**Categoria:** Mobile e nuvem

**Princípio e por que importa.** O APK empacota endpoints, chaves de mapa, buckets e feature flags que a UI web já retirou. Uma ferramenta que varre resources, DEX e configs acelera o mapa — o finding não é 'usei a ferramenta', é o segredo ou host no escopo que ela revelou. Complementa 'testar a API por trás do app' (023) com uma etapa de extração estática antes de interceptar tráfego.

**Quando se aplica.** Programa inclui o app Android ou a API que ele chama. Você baixa o APK da store oficial ou do link do programa, nunca de um sideload duvidoso.

**Como validar em alvo autorizado ou laboratório.** 1) Obtenha o APK autorizado (Play Store / link do programa). 2) Rode a extração estática em máquina sua (APKLeaks ou jadx + busca). 3) Classifique URLs: no escopo, fora, terceiros. 4) Segredos (AWS, Firebase, maps) só são reportados se ainda válidos e ligados ao alvo; prove com uso mínimo. 5) Não publique o APK descompilado.

**Exemplo hipotético.** Hipótese: a extração lista https://internal-api.alvo.com/v0/ e uma chave Firebase. A política inclui *.alvo.com; a chave lê um bucket que contém exports de teste seus.

**Evidência e critério de sucesso.** Trecho do output (URL/chave mascarada), o arquivo de origem no APK e a validação mínima. Uma URL de analytics pública não é finding.

**Armadilha e falso positivo.** Chaves de maps com restrição de package name costumam ser low/informativo. Respeite a política de engenharia reversa do programa.

**Fonte no X.** [@intigriti — 11/06/2021 — post](https://x.com/intigriti/status/1403316204337520647)

*Resumo fiel do post:* A Intigriti, creditando @_superhero1, recomenda APKLeaks como ferramenta eficiente para extrair links e segredos de aplicativos Android .apk.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 131. LDAP anonymous bind ainda devolve gente e infra quando ninguém pediu autenticação

**Categoria:** Mobile e nuvem

**Princípio e por que importa.** Anonymous bind é um modo legado do LDAP. Se a porta 389/636 de um host no escopo aceita bind vazio e responde a buscas, o diretório vaza nomes, e-mails, grupos e hostnames — sem nenhuma credencial. Hunters web não tocam em LDAP. O serviço aparece em VPN, staging e appliances 'internos' que o escopo de rede às vezes inclui.

**Quando se aplica.** A política lista o host ou a faixa, e testes de serviço (não só HTTP) são permitidos. Sem isso, nem tente a porta.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme que o host e a porta estão no escopo de rede. 2) Em laboratório ou no host autorizado, tente um bind anônimo somente de leitura com um filtro mínimo (ex.: objectClass limitado). 3) Se responder, colete um ou dois atributos não sensíveis (um hostname, um e-mail da sua conta de teste se existir) e pare. 4) Não extraia o diretório inteiro. 5) Feche a conexão.

**Exemplo hipotético.** Hipótese: ldap://dir-staging.alvo.com aceita bind anônimo e devolve cn e mail de contas de laboratório. Três variações (base distinta, filtro distinto, starttls) podem ser três relatos se a política tratar instâncias separadas — ou um só, se forem o mesmo diretório.

**Evidência e critério de sucesso.** Comando de bind (sem credencial), um recorte mascarado da resposta e a prova de que não havia autenticação.

**Armadilha e falso positivo.** Muitos programas excluem serviços de diretório ou exigem permissão explícita para portas não HTTP. Directory dump é excesso.

**Fonte no X.** [@intigriti — 30/10/2026 — post](https://x.com/intigriti/status/2116109619009335649)

*Resumo fiel do post:* A Intigriti destaca um write-up de três achados P3 via login LDAP anônimo: servidores aceitavam consultas sem autenticação e devolviam dados internos de usuários e infraestrutura.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 161. O APK é uma lista de hosts: extraia endpoints e hostnames antes de pensar em port scan

**Categoria:** Mobile e nuvem

**Princípio e por que importa.** O binário mobile menciona hosts que o www nunca linka (api-v2, realtime, ingest, deeplinks). Essa extração é recon de superfície. O port scan amplo que o tweet sugere é opcional e frequentemente restrito — a decisão ética é separar as duas coisas. A ficha 128 fala de ferramentas (APKLeaks) e de segredos. Esta fala do produto da extração: o inventário de hostnames como entrada do mapa, inclusive para a ficha 023 (API por trás do app).

**Quando se aplica.** Programa inclui o app ou a API. Você baixa o APK do canal oficial.

**Como validar em alvo autorizado ou laboratório.** 1) Extraia strings/URLs (jadx, APKLeaks, grep). 2) Classifique hosts contra o escopo. 3) Faça probe HTTP/S mínimo nos que estiverem cobertos. 4) Só execute verificação de porta se a política permitir explicitamente testes de rede, com poucas portas justificadas (80, 443, e a que o próprio APK cita), nunca um scan de 65k. 5) Deeplinks vão para uma ficha de cliente; aqui o foco é o hostname.

**Exemplo hipotético.** Hipótese: o APK cita wss://realtime.alvo.com e https://media-ingest.alvo.com. Ambos no wildcard. O primeiro vira teste de autorização WebSocket (177); o segundo, de upload.

**Evidência e critério de sucesso.** Trecho do APK com o hostname e o probe autorizado. Um scan de portas sem autorização não deve aparecer no seu relatório como método.

**Armadilha e falso positivo.** O tweet original menciona port scan de forma direta; este guia restringe essa parte. Preferir extração + probe no que o app já declara.

**Fonte no X.** [@vanshitmalhotra — 17/08/2019 — post](https://x.com/vanshitmalhotra/status/1162791867777314816)

*Resumo fiel do post:* @vanshitmalhotra recomenda mirar apps Android para obter endpoints e hostnames e, em seguida, rodar um port scan. Mantemos a extração; o scan de portas só entra se a política autorizar e com intensidade baixa.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 173. URL pré-assinada: teste expiração, verbos, reuso e overwrite — o link não é um detalhe

**Categoria:** Mobile e nuvem

**Princípio e por que importa.** A URL assinada carrega permissão (GET/PUT), recurso e prazo. Se o app emite um PUT com prazo longo, sem Content-Length amarrado, ou reutilizável após o 'expirar' aparente da UI, quem pega o link lê ou sobrescreve o objeto. IDs no path ainda precisam de authZ (IDOR clássico). Hunters tratam o link do S3/GCS/R2 como entrega opaca. O bug está nos parâmetros da assinatura e no que o backend autorizou ao gerá-la.

**Quando se aplica.** Uploads diretos ao storage, downloads de anexo, exports e avatares com URLs longas assinadas (X-Amz-Signature, X-Goog-Signature, etc.).

**Como validar em alvo autorizado ou laboratório.** 1) Peça um upload/download nas suas contas e isole a URL assinada. 2) Observe método, expiry, headers assinados. 3) Tente GET numa URL de PUT e vice-versa; tente usá-la depois do expiry da UI; tente um segundo PUT no mesmo URL com um arquivo seu menor. 4) Troque o key/path para um objeto da conta B (só objetos seus). 5) Não sobrecarregue o bucket.

**Exemplo hipotético.** Hipótese: a URL de upload da conta A aceita um segundo PUT horas depois e também aceita GET, devolvendo o arquivo. Qualquer pessoa com o link lê o anexo 'privado'.

**Evidência e critério de sucesso.** URL com a assinatura mascarada, os parâmetros visíveis (método, expiry) e os requests que ultrapassam o contrato (reuso, verbo, objeto de B).

**Armadilha e falso positivo.** Reuso dentro do expiry é o desenho normal. Finding exige desvio (expiry ignorado, verbo extra, objeto de outrem, overwrite após conclusão).

**Fonte no X.** [@fsimonsec — 23/10/2026 — post](https://x.com/fsimonsec/status/2113745475669278825)

*Resumo fiel do post:* @fsimonsec descreve a superfície de presigned URLs: verificar expiração, operações permitidas, reuso do URL e overwrite não autorizado de objetos, além de IDOR ao manipular IDs ou paths de objeto.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 190. Buckets de nuvem da marca aparecem em dorks: backups e faturas não deveriam ser índice do Google

**Categoria:** Mobile e nuvem

**Princípio e por que importa.** Storage mal marcado como público entra no índice de buscadores e de motores de bucket. A descoberta é passiva (dork, não spray de nomes) e o impacto depende do que o índice revela — listing, objeto acessível, backup. É o caminho de descoberta complementar ao listing que você já conhece (093, 108) e ao takeover (111): aqui o Google (ou similar) já visitou o bucket.

**Quando se aplica.** Recon passivo inicial, com o nome da organização e padrões comuns de bucket (s3.amazonaws.com, storage.googleapis.com, blob.core.windows.net, r2.dev).

**Como validar em alvo autorizado ou laboratório.** 1) Use buscas públicas com o nome da marca e os hostnames de storage, sem automatizar milhares de consultas. 2) Abra só resultados claramente ligados ao alvo. 3) Se um bucket listar objetos, trate como na ficha 108: não baixe faturas alheias. 4) Confirme o escopo (alguns buckets de marketing são públicos de propósito).

**Exemplo hipotético.** Hipótese: uma busca por site:s3.amazonaws.com "alvo" revela alvo-invoices-prod com listing de PDFs. Você reporta o listing e um nome de objeto genérico, sem baixar os PDFs.

**Evidência e critério de sucesso.** Query, URL do bucket e um recorte da listagem (PII mascarada). Sem objeto acessível ou listing, um resultado de busca vazio não é finding.

**Armadilha e falso positivo.** Não reproduzimos um dork específico que só existia na imagem. Não compre listas de buckets vazados de terceiros.

**Fonte no X.** [@intigriti — 26/11/2024 — post](https://x.com/intigriti/status/1861352453695795210)

*Resumo fiel do post:* A Intigriti lembra que o alvo provavelmente usa buckets para arquivos não estruturados (incluindo backups e faturas) e aponta um Google dork simples para encontrar buckets populares ligados ao alvo. O dork em si está no visual do post; a tese textual é buscar esses buckets por pesquisa pública.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 196. Ponte JavaScript do WebView: a página na WebView fala com o telefone se o interface estiver exposto

**Categoria:** Mobile e nuvem

**Princípio e por que importa.** addJavascriptInterface expõe métodos Java a qualquer script na WebView. Se a WebView carrega URL parcialmente controlável (deeplink, preview, XSS stored), o script chama funções nativas (ler arquivo, pegar token, abrir intents). É um salto de origem web para o dispositivo, não um XSS comum. O XSS no domínio embutido, sozinho, pode ser low. Com a ponte, vira impacto mobile (094 e 023 se encontram aqui).

**Quando se aplica.** Apps Android no escopo que usam WebView para conteúdo misto (ajuda, checkout, preview). Você precisa do APK e de um dispositivo/emulador seu.

**Como validar em alvo autorizado ou laboratório.** 1) No APK, busque addJavascriptInterface e os métodos exportados. 2) Veja que origens a WebView carrega (shouldOverrideUrlLoading, allowlist). 3) Se uma origem aceitar HTML seu (XSS, preview de markdown, URL de ajuda), chame um método inofensivo da ponte (por exemplo um que só devolva um flag) para provar o salto. 4) Não leia a agenda ou arquivos pessoais do emulador além do mínimo. 5) Respeite a política de engenharia reversa.

**Exemplo hipotético.** Hipótese: a ponte jsBridge.getAuthToken() é chamável de uma página de ajuda que reflete um parâmetro. Seu HTML na WebView lê o token da conta A no app e mostra só o prefixo.

**Evidência e critério de sucesso.** Trecho do interface no APK, a origem carregada e a chamada bem-sucedida (valor mascarado). Sem a chamada, a existência da ponte pode ser intencional para o próprio front.

**Armadilha e falso positivo.** Pontes restritas a file:///android_asset/ do app não são acessíveis de um site externo. Prove o caminho até elas.

**Fonte no X.** [@bountywriteups — 03/11/2026 — post](https://x.com/bountywriteups/status/2117542100724298023)

*Resumo fiel do post:* @bountywriteups lista 'The Bridge Between a Web Page and the Phone Itself: Abusing an Android WebView JavaScript Interface'. O tweet nomeia a ponte WebView ↔ app nativo.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Evidência, relatório e triagem

### 118. Pense duas vezes antes de marcar o relatório como Critical

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Critical é impacto demonstrado em confidencialidade, integridade ou disponibilidade no pior caso realista das suas contas — não o adjetivo que você espera que pague mais. Gravidade inflada atrasa a fila e reduz sua credibilidade. A triagem calibra o hunter. Quem pede Critical para um XSS refletido sem sessão perde prioridade na próxima vez, inclusive quando tiver um ATO verdadeiro.

**Quando se aplica.** Na hora de escolher severity na plataforma e no título. Especialmente em disclosure, open redirect e headers.

**Como validar em alvo autorizado ou laboratório.** 1) Descreva o efeito observado nas suas contas, sem cadeia fictícia. 2) Compare com a tabela do programa (não com um tweet de payout). 3) Se o salto para Critical depende de um segundo bug que você não tem, relate o que existe (High/Medium) e mencione o encaixe hipotético como nota, não como fato. 4) Aceite recálculo educado da triagem.

**Exemplo hipotético.** Hipótese: você leu as faturas da conta B (suas duas contas). Isso é High típico de IDOR, não Critical, a menos que o programa defina leitura de PII financeira em massa como Critical e você tenha demonstrado escala sem exfiltrar terceiros.

**Evidência e critério de sucesso.** O relatório autocontido já é a evidência; a 'vitória' aqui é a triagem concordar com a faixa ou explicar o recorte.

**Armadilha e falso positivo.** Subestimar de propósito também atrapalha (o time pode arquivar como low e atrasar o patch). Seja honesto, não estratégico.

**Fonte no X.** [@intigriti — 26/07/2019 — post](https://x.com/intigriti/status/1154724307337170944)

*Resumo fiel do post:* A Intigriti aconselha pensar duas vezes antes de classificar um relatório como 'critical', com um tom de que inflar gravidade cansa a triagem.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 119. Injeção de texto não vira XSS porque você deu outro nome

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Text injection / HTML injection sem execução, sem quebra de contexto privilegiado e sem impacto de negócio costuma ser inelegível. Relabelar como 'stored XSS', 'content spoofing crítico' ou 'defacement' sem evidência nova não muda a política. A fila de triagem está cheia de <i>teste</i> refletido. Enviar isso como XSS queima um slot e a paciência do programa.

**Quando se aplica.** Sempre que o input reaparece como texto ou markup inerte. Antes de abrir o relatório, pergunte: executa? engana um fluxo sensível (OAuth, login)? altera uma decisão automática?

**Como validar em alvo autorizado ou laboratório.** 1) Tente um payload de execução mínimo no sink real. 2) Se só o texto muda, procure um contexto melhor (atributo, JSON, PDF, e-mail HTML) — isso seria outra ficha, não um rename. 3) Se nada executar e a política exclui text injection, não envie. 4) Se houver impacto específico (link falso num e-mail transacional que o cliente clica para pagar), descreva esse impacto sem chamar de XSS.

**Exemplo hipotético.** Hipótese: o nome do produto aceita <u>barato</u> e a loja mostra sublinhado, sem script. É text/HTML injection. Reportar como 'stored XSS' será rejeitado; reportar como defacement também, se a política excluir.

**Evidência e critério de sucesso.** A decisão correta muitas vezes é não reportar. Se reportar, mostre o impacto não-XSS com clareza.

**Armadilha e falso positivo.** CSP pode transformar um XSS real em 'só texto' no browser atual — documente a execução em um contexto onde a política não bloqueia, ou aceite o rebaixamento.

**Fonte no X.** [@intigriti — 18/05/2019 — post](https://x.com/intigriti/status/1129789254442323968)

*Resumo fiel do post:* A Intigriti declara que não aceita text injection e que dar outro nome ao achado não ajuda.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 152. Ao reportar XSS, não use só alert(1) — mostre um impacto que a triagem consiga traduzir

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** alert(1) prova execução e pouco mais. A triagem quer saber o contexto (cookie de sessão HttpOnly ou não, CSRF token no DOM, ação que o script faria na origem) sem que você exfiltre dados reais. Um PoC que muda o título da página, lê um token dummy ou chama um canário seu comunica melhor. Relatórios com 'veja o popup' perdem tempo em vai-e-vem. Impacto narrado com evidência no DOM acelera a gravidade justa (ficha 118).

**Quando se aplica.** Qualquer XSS (refletido, stored, DOM, blind). Em blind, o callback já substitui o alert.

**Como validar em alvo autorizado ou laboratório.** 1) Prove a execução com um efeito mínimo e visível (document.title, um fetch ao seu canário, um prompt inofensivo). 2) Descreva o que o JavaScript naquela origem poderia alcançar: sessão, ações CSRF, dados na página. 3) Não capture cookies de terceiros nem instale persistência. 4) Se o cookie for HttpOnly, não finja session hijack; fale das ações same-origin.

**Exemplo hipotético.** Hipótese: o stored XSS no nome do projeto executa e o seu script lê o CSRF token do <meta> e mostra só os primeiros caracteres no título. A triagem vê o impacto de ação autenticada sem um alert genérico.

**Evidência e critério de sucesso.** Print ou vídeo do efeito escolhido + o payload + o contexto (página, papel). Sem execução, volte à ficha 119.

**Armadilha e falso positivo.** document.domain ou payloads barulhentos podem quebrar a sessão do triager. Mantenha o PoC educado. Alguns programas ainda pedem alert por tradição — nesse caso, ofereça os dois.

**Fonte no X.** [@EdOverflow — 12/11/2017 — post](https://x.com/EdOverflow/status/929747484548747264)

*Resumo fiel do post:* @EdOverflow recomenda que, ao reportar XSS, você tente não usar alert(1).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 158. PoC em YouTube unlisted: as views mostram se a triagem abriu o vídeo — e o arquivo não some do e-mail

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Vídeos grandes estouram anexos da plataforma. Unlisted no YouTube (ou equivalente) dá um link estável e um sinal fraco de que alguém reproduziu. É logística de relatório, não técnica de exploração. Hunters reenviam o mesmo MP4 três vezes e acusam a triagem de inação. Uma view não prova análise, mas prova que o link foi tocado.

**Quando se aplica.** PoCs que precisam de interação (mobile, XSS DOM, race) e ultrapassam o limite de anexo, ou quando a plataforma pede link.

**Como validar em alvo autorizado ou laboratório.** 1) Grave o mínimo (contas de teste, passos numerados, sem PII). 2) Suba como unlisted, sem listar, sem monetizar, sem título que exponha o alvo ('XSS na Empresa X'). 3) Coloque o link no relatório e a senha se o host permitir proteção. 4) Não use as views para cobrar a triagem de forma agressiva. 5) Quando o relatório fechar, restrinja ou apague o vídeo se ele ainda mostrar um bug não corrigido.

**Exemplo hipotético.** Hipótese: seu PoC de race no checkout tem 45 segundos. Você sobe unlisted com título genérico ('PoC laboratório 2026-11 H1-12345') e cola o link no relatório do HackerOne.

**Evidência e critério de sucesso.** O próprio relatório contém o link. Views são um metadado auxiliar, não prova de impacto.

**Armadilha e falso positivo.** Vídeo público indexável vaza o bug. Unlisted não é privado: quem tiver o link assiste. Não inclua tokens reais na gravação.

**Fonte no X.** [@MrTrizaeron — 15/08/2016 — post](https://x.com/MrTrizaeron/status/765204570079236097)

*Resumo fiel do post:* @MrTrizaeron recomenda enviar o PoC para o YouTube como unlisted, para acompanhar pelas views se o time de segurança abriu o relatório.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 169. Depois do Submit começa outro trabalho: a HackerOne abriu clínica sobre como lidar com programas

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Triage tem fila, contexto incompleto e pressão de SLA. O hunter que responde cedo, aceita recálculo fundamentado e não transforma dúvida em acusação reduz o ciclo e aumenta a chance de o impacto ser entendido. Muitos válidos morrem em silêncio ou em tom hostil. A clínica existe porque o gargalo não é só técnico.

**Quando se aplica.** Assim que o relatório muda de estado (triaged, pending more info, informative com justificativa). Também antes do primeiro envio, para calibrar expectativas.

**Como validar em alvo autorizado ou laboratório.** 1) Leia o que a plataforma pede em 'more info' e responda ponto a ponto, com evidência nova se necessário. 2) Se discordar da gravidade, argumente com o efeito observado e com a tabela do programa, sem escalar no primeiro round. 3) Não abra relatório duplicado para 'fazer barulho'. 4) Agradeça correções; peça disclosure segundo a política, não por pressão pública.

**Exemplo hipotético.** Hipótese: a triagem pede para confirmar se o IDOR também afeta o export. Você reproduz só esse passo nas suas contas e responde no fio, em vez de abrir um segundo relatório 'IDOR no export'.

**Evidência e critério de sucesso.** O fio do relatório é o registro. Sucesso é resolução clara (fix, informative justificado, duplicate documentado), não 'ganhar' a discussão.

**Armadilha e falso positivo.** Médias e posts públicos atacando um programa específico queimam convites. Use os canais da plataforma. A clínica não substitui a política escrita.

**Fonte no X.** [@Hacker0x01 — 04/11/2026 — post](https://x.com/Hacker0x01/status/2117901419260887285)

*Resumo fiel do post:* A HackerOne anunciou a Community Clinic 'Working with Programs Successfully', em que o Customer Success mostra o que acontece depois que o relatório chega e como o pesquisador pode colaborar melhor com o programa.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 176. Banner de versão não é RCE: PHP2Shell (e similares) exigem condição real, não só o número

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** CVE famoso + versão aparentemente vulnerável = hipótese. Finding é a condição explorável no ativo autorizado, com evidência mínima. Banners mentem (reverse proxy, container, backports). Após divulgadores barulhentos, as filas recebem mil relatórios 'seu PHP está vulnerável' baseados num header. Eles fecham N/A e atrasam quem tem um caso real (171).

**Quando se aplica.** Qualquer advisory amplo (PHP, Log4j, library JS) quando o scanner ou o banner 'bate' no alvo.

**Como validar em alvo autorizado ou laboratório.** 1) Trate o banner como pista. 2) Confirme a condição prévia do advisory (módulo ligado, path, configuração) em laboratório primeiro. 3) No alvo autorizado, prove só a pré-condição (por exemplo um comportamento inofensivo documentado), não um exploit completo. 4) Se a política pediu para não testar esse CVE, pare. 5) Não publique PoC destrutivo.

**Exemplo hipotético.** Hipótese: o header diz PHP 8.x aparentemente afetado. Você verifica o comportamento específico do advisory num endpoint de teste e ele não se reproduz — não envia 'RCE crítico'. Se se reproduzir de forma mínima, descreve a condição e para.

**Evidência e critério de sucesso.** Pré-condição observada versus o que o advisory exige. Versão sozinha, nunca.

**Armadilha e falso positivo.** Exploits públicos de RCE em produção, mesmo 'autorizada', podem ser destrutivos ou fora da intensidade permitida. Prefira laboratório e evidência da condição.

**Fonte no X.** [@AxleHacker — 22/10/2026 — post](https://x.com/AxleHacker/status/2113406392455618646)

*Resumo fiel do post:* @AxleHacker alerta que PHP2Shell é um problema do motor PHP, não prova de que todo site WordPress é explorável. Não trate um banner de versão como RCE confirmado; cheque escopo e regras e evite tentativas de exploit ao vivo sem autorização explícita.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 178. Duplicata no JS atual não encerra o caso: o snapshot antigo do Wayback pode ser outro vazamento

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** A correção do arquivo 'vivo' não retrata a história. CDNs e o Wayback servem o bundle antigo com a mesma chave, às vezes ainda válida. É um relatório distinto do 'segredo no JS atual' (e complementar à ficha 014, que usa o Wayback para achar JS e JWTs — aqui o ponto é o processo após a duplicata). Fechar o ciclo emocional da duplicata cedo demais deixa a chave antiga no ar. O time precisa saber que o histórico também entrega o segredo.

**Quando se aplica.** Depois de um duplicate ou de um fix em arquivo estático versionado por hash, quando a chave ainda autentica e o bundle antigo é publicamente alcançável.

**Como validar em alvo autorizado ou laboratório.** 1) Guarde a URL e o hash do JS original. 2) Procure a mesma URL ou o mesmo filename-hash em arquivos públicos (Wayback, CDN, referências). 3) Confirme se a chave ainda é válida com uso mínimo. 4) Só abra um novo relatório se a política tratar o histórico como superfície (muitos tratam) e se o primeiro caso já foi resolvido ou claramente separado. 5) Não pressione com tom de 'vocês erraram o duplicate'.

**Exemplo hipotético.** Hipótese: app.alvo.com/static/main.abc123.js foi limpo (duplicate do seu primeiro report). web.archive.org ainda serve main.abc123.js com a chave viva. Você reporta o URL histórico e a validade atual da chave.

**Evidência e critério de sucesso.** URL histórica, data do snapshot, prova mínima de validade da chave, e referência ao relatório anterior.

**Armadilha e falso positivo.** Chave já rotacionada no snapshot antigo é informativo (como no desfecho do autor). Não insista em bounty nesse caso.

**Fonte no X.** [@Swartz068 — 06/11/2026 — post](https://x.com/Swartz068/status/2118658727083704598)

*Resumo fiel do post:* @Swartz068 relata ter reportado uma API key sensível num JS público, recebido duplicate, esperado o resolved e depois reportado a mesma exposição num JS antigo no Wayback Machine, com resultado P3 informativo e pontuação.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 179. Dê nome ao monstro: se você não classifica o bug, a triagem também não consegue defendê-lo

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Taxonomia não é pedantismo: ela escolhe o teste (duas contas? um browser de terceiro?) e o título (095). Confundir CORS com CSRF, ou text injection com XSS (119), gera PoC errado e recusa. Relatórios 'possível vulnerabilidade no parâmetro id' forçam a triagem a adivinhar. Relatórios 'IDOR horizontal de leitura na fatura' já carregam o critério de sucesso.

**Quando se aplica.** No momento de formular a hipótese e de novo no título/resumo do envio.

**Como validar em alvo autorizado ou laboratório.** 1) Escreva em uma linha a classe e o objeto (IDOR de leitura em /invoices/{id}). 2) Confira se o seu PoC testa exatamente essa classe (para IDOR, duas contas; para CSRF, um site terceiro seu; para lógica, a invariante de negócio). 3) Se a evidência casar com outra classe, renomeie — não force o monstro errado. 4) Use o glossário do programa quando ele existir.

**Exemplo hipotético.** Hipótese: você ia titular 'XSS no export'. O que você tem é um CSV com fórmula que o Excel executa (CSV injection). Renomear muda o PoC (arquivo aberto no LibreOffice) e a elegibilidade.

**Evidência e critério de sucesso.** O título alinhado ao PoC. A triagem que reproduz sem perguntar 'o que você quis dizer?' é o sinal verde.

**Armadilha e falso positivo.** Nome errado de propósito para caber numa faixa de pagamento é a ficha 118 ao contrário. Não faça isso.

**Fonte no X.** [@theXSSrat — 31/10/2026 — post](https://x.com/theXSSrat/status/2116578968807645268)

*Resumo fiel do post:* @theXSSrat escreve 'know your monsters': cada bug tem uma forma — CSRF parece um link inofensivo, IDOR é um número um passo acima, lógica é o cupom usado duas vezes. Sem nomear, você não encontra e não escreve de um jeito que a triagem acredite.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Produtividade, automação segura e IA

### 155. GNU parallel no recon: mais throughput com a mesma wordlist, sem transformar o alvo em DoS

**Categoria:** Produtividade, automação segura e IA

**Princípio e por que importa.** Recon paralelo bem limitado termina o mapa no mesmo dia sem disparar 200 threads contra um único host. parallel (ou xargs -P com teto baixo) distribui tarefas independentes: resolver DNS, pedir um path em vários hosts, cruzar listas. Hunters ou vão um a um (lentos) ou disparam masscan no ASN (perigosos). A decisão metodológica é paralelizar trabalho embaraçosamente paralelo com orçamento de intensidade.

**Quando se aplica.** Enumerações que a política permite (DNS, probe HTTP leve em wildcards grandes), nunca em força bruta de login ou em um único endpoint frágil.

**Como validar em alvo autorizado ou laboratório.** 1) Leia o teto de automação da política. 2) Divida o trabalho por host ou por tarefa, com -j pequeno (começando em 2–5). 3) Adicione timeout e retries baixos. 4) Registre o que foi pedido para não repetir. 5) Se o alvo degradar, pare — parallel não é desculpa para DoS.

**Exemplo hipotético.** Hipótese: você tem 80 subdomínios no wildcard. parallel -j 4 chama um httpx/curl com timeout de 5s em cada um e gera o mapa do dia, em vez de 80 terminais ou um -t 200.

**Evidência e critério de sucesso.** Aqui o 'finding' é um processo: o mapa completo no prazo, sem aviso do programa por volume. Se receber um aviso, sua paralelização passou do ponto.

**Armadilha e falso positivo.** Paralelizar login, reset ou checkout é abuso. Também não paralelize SSRF contra a rede interna.

**Fonte no X.** [@EdOverflow — 11/08/2019 — post](https://x.com/EdOverflow/status/1160518010190422018)

*Resumo fiel do post:* @EdOverflow anunciou uma newsletter de tip com o título de melhorar a performance de reconhecimento usando GNU parallel.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 160. Siga no GitHub os hunters que você respeita e olhe o que eles estreitaram ou fizeram fork

**Categoria:** Produtividade, automação segura e IA

**Princípio e por que importa.** A ferramenta certa (um fingerprint novo, um decoder, um template de recon) nasce na timeline de quem caça de verdade. Stars e forks são um feed de hipótese, não um kit de spray automático. Market de Twitter/X empurra curso e wordlist genérica. O GitHub de um hunter mostra o que ele realmente usa na semana.

**Quando se aplica.** Manutenção do seu kit, especialmente depois de escolher uma especialidade (024): GraphQL, mobile, nuvem.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique autores de write-ups que você já validou (não celebridades vazias). 2) Veja stars/forks recentes, leia o README e rode só em laboratório. 3) Integre uma ferramenta de cada vez, com limite de intensidade. 4) Não execute pipelines que você não entende contra um programa real.

**Exemplo hipotético.** Hipótese: três hunters de SaaS estreitaram um parser de JS que extrai URLs de source maps. Você testa no seu laboratório e depois no JS do alvo, encontrando um mapa que a ficha 015 descreve.

**Evidência e critério de sucesso.** O valor aparece no mapa ou no bug que a ferramenta ajudou a achar. 'Instalei a tool X' não se reporta.

**Armadilha e falso positivo.** Repos de '1000 nuclei templates' empurram volume e falso positivo. Prefira ferramentas específicas à sua pilha da semana.

**Fonte no X.** [@hakluke — 05/09/2019 — post](https://x.com/hakluke/status/1169628681972535296)

*Resumo fiel do post:* @hakluke recomenda seguir os melhores hunters no GitHub e examinar as ferramentas que eles marcaram com estrela ou fizeram fork: às vezes se encontram joias.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 167. Pesquisadores dizem que IA ainda é fraca em lógica de negócio e em exploits encadeados — reserve isso para você

**Categoria:** Produtividade, automação segura e IA

**Princípio e por que importa.** Modelos ajudam a resumir JS, sugerir parâmetros e redigir o relatório (020, 098). Eles ainda erram estado, pré-condições e cadeias (135). A decisão de sessão é: IA na rotina, humano no objetivo (147) e na cadeia. Quem pede 'encontre todos os bugs' ao agente compete com todo mundo que fez o mesmo pedido. Quem usa o agente para mapear e reserva a cabeça para cupom, papel e encadeamento diferencia o relatório.

**Quando se aplica.** Ao planejar a semana e ao configurar agentes (170). Também ao revisar um output de IA que 'encontrou 47 vulnerabilidades'.

**Como validar em alvo autorizado ou laboratório.** 1) Delegue ao modelo tarefas locais: organizar notes, extrair URLs de um JS que você já baixou, rascunhar passos. 2) Não delegue a decisão de impacto nem o encadeamento. 3) Teste lógica com duas contas e um objetivo escrito. 4) Se o modelo sugerir uma cadeia, reproduza elo a elo (135) antes de acreditar.

**Exemplo hipotético.** Hipótese: o agente marca 12 reflexos XSS e perde o fato de que o cupom da conta A se aplica ao pedido da conta B via um parâmetro de equipe. Esse segundo achado é o que o relatório da HackerOne diz que a IA menos encontra.

**Evidência e critério de sucesso.** Sua nota de sessão separando o que o modelo listou e o que você validou à mão. O finding de lógica traz a evidência das contas, não o print do chat.

**Armadilha e falso positivo.** O dado da HackerOne é pesquisa de opinião, não lei da natureza. Modelos mudam. Não use o número como argumento de gravidade no relatório.

**Fonte no X.** [@Hacker0x01 — 28/10/2026 — post](https://x.com/Hacker0x01/status/2115473870366900439)

*Resumo fiel do post:* A HackerOne pergunta quais vulnerabilidades as ferramentas de IA são piores em encontrar e cita o Security Research Report: 62% dos pesquisadores apontaram business logic e 41%, exploits em múltiplos elos.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 168. Com a rotina sendo commodity, o chão sobe — mire o trabalho mais complexo que o programa já paga

**Categoria:** Produtividade, automação segura e IA

**Princípio e por que importa.** Headers, reflexos óbvios e wordlists viram commodity. O programa responde pagando menos nessas classes e mais em authZ profunda, cadeias e lógica. Sua especialização (024) precisa acompanhar essa mudança de mercado. Continuar só no que o agente do vizinho também encontra aumenta duplicata (010) e N/A. Complexidade aqui não é 'payload mais obscuro': é mais contexto de produto.

**Quando se aplica.** Quando seus últimos relatórios fecharam como duplicata de classes rasas, ou quando o programa publica tabela maior para business logic.

**Como validar em alvo autorizado ou laboratório.** 1) Olhe a tabela e os reports resolvidos públicos do programa (quando existirem). 2) Escolha um fluxo gordo (billing, convites, SCIM, export). 3) Use IA para acelerar o mapa desse fluxo, não para gerar 80 hipóteses rasas. 4) Meça sucesso por válidos na classe nova, não por volume enviado.

**Exemplo hipotético.** Hipótese: você para de reportar absence de SPF (inelegível) e passa a semana no fluxo de troca de titularidade de um projeto compartilhado — onde a IA do relatório aponta que humanos ainda vencem.

**Evidência e critério de sucesso.** A mudança aparece no seu histórico da plataforma (menos noise, mais válidos médios). Não cite o tweet da HackerOne como se fosse política do programa.

**Armadilha e falso positivo.** Complexidade sem evidência vira relatório especulativo. O teto sobe para quem demonstra, não para quem só anuncia cadeia.

**Fonte no X.** [@Hacker0x01 — 12/10/2026 — post](https://x.com/Hacker0x01/status/2109686538195865757)

*Resumo fiel do post:* A HackerOne resume o Security Report: 68% dos pesquisadores migraram para bugs de maior complexidade e maior bounty à medida que a IA assume o trabalho rotineiro. O chão sobe, o teto também.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 170. A maioria dos researchers já monta agentes, MCP ou pipelines — o diferencial é o contexto pequeno e o humano no loop

**Categoria:** Produtividade, automação segura e IA

**Princípio e por que importa.** Ferramenta própria não é trapaça: é arquivo de hipótese, parser de JS, checklist. O risco é o agente navegar o alvo sozinho, fora da política de automação, com contexto demais (098) ou com dados de terceiros. Se dois terços do campo estão instrumentando o fluxo, recusar qualquer automação deixa você lento; aceitar automação cega deixa você barulhento ou banido.

**Quando se aplica.** Ao criar um agente de apoio (organização de notes, extração local, rascunho). Nunca como substituto da autorização.

**Como validar em alvo autorizado ou laboratório.** 1) Leia a cláusula de IA/automação do programa. 2) Restrinja o agente a arquivos locais que você coletou. 3) Proíba, no seu próprio procedimento, que ele dispare requests sem a sua confirmação. 4) Um servidor MCP seu deve falar com o seu filesystem e com o proxy, não com a API do alvo diretamente, salvo política clara. 5) Revise cada hipótese antes do Repeater.

**Exemplo hipotético.** Hipótese: seu agente lê o OpenAPI que você baixou e sugere cinco endpoints de export para a sessão de hoje. Você escolhe dois, testa à mão com as contas A e B, e descarta três como fora do objetivo.

**Evidência e critério de sucesso.** O valor está no mapa e nos testes que você executou. Não reporte 'o agente encontrou'.

**Armadilha e falso positivo.** MCP exposto (199) vira superfície. Não publique seu servidor de agente com token de plataforma.

**Fonte no X.** [@Hacker0x01 — 29/10/2026 — post](https://x.com/Hacker0x01/status/2115836228507447472)

*Resumo fiel do post:* A HackerOne cita que 67% dos researchers construíram ou estão construindo agentes customizados, servidores MCP ou pipelines de LLM, e que só 7,3% não planejam montar nada.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

### 199. Servidor MCP exposto é superfície nova: do recon ao OAuth frouxo do próprio agente

**Categoria:** Produtividade, automação segura e IA

**Princípio e por que importa.** MCP (Model Context Protocol) expõe ferramentas (filesystem, browser, APIs) a um modelo. Se o servidor fica escutando na internet sem auth, ou com OAuth/redirect frouxo, quem falar com ele herda as ferramentas — inclusive tokens que o hunter ou a empresa conectou. É a ficha 170 vista do outro lado: a arma vira alvo. A adoção que a HackerOne mediu (170) amplia a superfície. Programas que incluem 'infra de IA' ou hosts de ferramentas passam a ter um extra no mapa.

**Quando se aplica.** Escopo que cubra painéis de agente, hosts de desenvolvedor, ou um produto que ofereça MCP. Confirme antes; a maioria dos MCPs locais não está no programa.

**Como validar em alvo autorizado ou laboratório.** 1) Só interaja com um MCP se o host estiver no escopo ou for seu. 2) Verifique se há autenticação, allowlist de origem e redirect OAuth (067, 188, 192). 3) Liste as ferramentas anunciadas sem invocá-las de forma destrutiva. 4) Se uma ferramenta ler um arquivo seu de teste, isso prova o acesso. 5) Não use um MCP alheio fora de programa para 'ver o que acontece'.

**Exemplo hipotético.** Hipótese: mcp.alvo.com responde sem auth com uma tool read_file. Você pede um arquivo canário que o próprio programa disponibilizou no ambiente de teste e demonstra a leitura.

**Evidência e critério de sucesso.** Endpoint, handshake sem auth (ou OAuth frágil) e uma invocação mínima em dado seu. Não exfiltre o filesystem real.

**Armadilha e falso positivo.** Muitos itens do mesmo tweet são guias de instalação de MCP de engenharia reversa — irrelevantes aqui. Fique na tese do servidor exposto e no OAuth.

**Fonte no X.** [@bountywriteups — 17/10/2026 — post](https://x.com/bountywriteups/status/2111344116072411202)

*Resumo fiel do post:* @bountywriteups lista 'Exposed MCP Server: From Recon to OAuth Security Flaws' entre outros links. O tweet nomeia a classe (MCP exposto e falhas OAuth associadas).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado; não inventamos o trecho cortado.

## Índice de fontes deste volume

- **101.** [@yogsec — 08/11/2026 — post](https://x.com/yogsec/status/2119279437858677141) — 08/11/2026 01:02 (America/Fortaleza)
- **102.** [@yogsec — 08/11/2026 — post](https://x.com/yogsec/status/2119401121508720887) — 08/11/2026 09:06 (America/Fortaleza)
- **103.** [@yogsec — 08/11/2026 — post](https://x.com/yogsec/status/2119392846516027599) — 08/11/2026 08:33 (America/Fortaleza)
- **104.** [@yogsec — 08/11/2026 — post](https://x.com/yogsec/status/2119391936079704117) — 08/11/2026 08:29 (America/Fortaleza)
- **105.** [@yogsec — 08/11/2026 — post](https://x.com/yogsec/status/2119303561058349190) — 08/11/2026 02:38 (America/Fortaleza)
- **106.** [@yogsec — 07/11/2026 — post](https://x.com/yogsec/status/2119082332636479516) — 07/11/2026 11:59 (America/Fortaleza)
- **107.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118423714006282561) — 05/11/2026 16:22 (America/Fortaleza)
- **108.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118421999559270714) — 05/11/2026 16:15 (America/Fortaleza)
- **109.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118350349753065600) — 05/11/2026 11:30 (America/Fortaleza)
- **110.** [@yogsec — 03/11/2026 — post](https://x.com/yogsec/status/2117652438971040064) — 03/11/2026 13:17 (America/Fortaleza)
- **111.** [@yogsec — 27/10/2026 — post](https://x.com/yogsec/status/2114963742253527055) — 27/10/2026 03:13 (America/Fortaleza)
- **112.** [@yogsec — 15/10/2026 — post](https://x.com/yogsec/status/2110845801203454331) — 15/10/2026 18:30 (America/Fortaleza)
- **113.** [@yogsec — 02/11/2026 — post](https://x.com/yogsec/status/2117089496793768174) — 02/11/2026 00:00 (America/Fortaleza)
- **114.** [@yogsec — 07/11/2026 — post](https://x.com/yogsec/status/2118987967511351790) — 07/11/2026 05:44 (America/Fortaleza)
- **115.** [@yogsec — 24/10/2026 — post](https://x.com/yogsec/status/2114169470046589401) — 24/10/2026 22:37 (America/Fortaleza)
- **116.** [@intigriti — 04/04/2019 — post](https://x.com/intigriti/status/1113781939838779392) — 04/04/2019 09:34 (America/Fortaleza)
- **117.** [@intigriti — 03/06/2019 — post](https://x.com/intigriti/status/1135553385665630213) — 03/06/2019 11:26 (America/Fortaleza)
- **118.** [@intigriti — 26/07/2019 — post](https://x.com/intigriti/status/1154724307337170944) — 26/07/2019 09:05 (America/Fortaleza)
- **119.** [@intigriti — 18/05/2019 — post](https://x.com/intigriti/status/1129789254442323968) — 18/05/2019 13:42 (America/Fortaleza)
- **120.** [@intigriti — 11/11/2019 — post](https://x.com/intigriti/status/1193872519368982528) — 11/11/2019 09:46 (America/Fortaleza)
- **121.** [@intigriti — 20/09/2019 — post](https://x.com/intigriti/status/1175072093186265088) — 20/09/2019 12:39 (America/Fortaleza)
- **122.** [@intigriti — 19/11/2024 — post](https://x.com/intigriti/status/1858815739248931183) — 19/11/2024 07:13 (America/Fortaleza)
- **123.** [@intigriti — 11/07/2024 — post](https://x.com/intigriti/status/1811327830552195541) — 11/07/2024 06:13 (America/Fortaleza)
- **124.** [@intigriti — 14/09/2024 — post](https://x.com/intigriti/status/1834881023613485106) — 14/09/2024 06:05 (America/Fortaleza)
- **125.** [@intigriti — 05/04/2021 — post](https://x.com/intigriti/status/1379044920074375175) — 05/04/2021 09:15 (America/Fortaleza)
- **126.** [@intigriti — 17/04/2021 — post](https://x.com/intigriti/status/1383397368691789825) — 17/04/2021 09:30 (America/Fortaleza)
- **127.** [@intigriti — 15/06/2021 — post](https://x.com/intigriti/status/1404796054143385601) — 15/06/2021 10:40 (America/Fortaleza)
- **128.** [@intigriti — 11/06/2021 — post](https://x.com/intigriti/status/1403316204337520647) — 11/06/2021 08:40 (America/Fortaleza)
- **129.** [@intigriti — 07/11/2026 — post](https://x.com/intigriti/status/2119008721321787803) — 07/11/2026 07:07 (America/Fortaleza)
- **130.** [@intigriti — 28/10/2026 — post](https://x.com/intigriti/status/2115385102263878052) — 28/10/2026 07:08 (America/Fortaleza)
- **131.** [@intigriti — 30/10/2026 — post](https://x.com/intigriti/status/2116109619009335649) — 30/10/2026 07:07 (America/Fortaleza)
- **132.** [@intigriti — 24/06/2022 — post](https://x.com/intigriti/status/1540290402019942400) — 24/06/2022 08:07 (America/Fortaleza)
- **133.** [@intigriti — 21/05/2020 — post](https://x.com/intigriti/status/1263485297716756480) — 21/05/2020 12:02 (America/Fortaleza)
- **134.** [@intigriti — 09/04/2020 — post](https://x.com/intigriti/status/1248289600344391687) — 09/04/2020 13:40 (America/Fortaleza)
- **135.** [@intigriti — 07/11/2026 — post](https://x.com/intigriti/status/2119008722458460550) — 07/11/2026 07:07 (America/Fortaleza)
- **136.** [@intigriti — 25/03/2021 — post](https://x.com/intigriti/status/1375078783338876929) — 25/03/2021 10:35 (America/Fortaleza)
- **137.** [@intigriti — 15/03/2021 — post](https://x.com/intigriti/status/1371454019533692930) — 15/03/2021 10:31 (America/Fortaleza)
- **138.** [@intigriti — 02/03/2021 — post](https://x.com/intigriti/status/1366738852078096389) — 02/03/2021 10:15 (America/Fortaleza)
- **139.** [@intigriti — 28/08/2021 — post](https://x.com/intigriti/status/1431582344201265157) — 28/08/2021 08:40 (America/Fortaleza)
- **140.** [@intigriti — 19/06/2021 — post](https://x.com/intigriti/status/1406213934663847937) — 19/06/2021 08:35 (America/Fortaleza)
- **141.** [@intigriti — 02/03/2020 — post](https://x.com/intigriti/status/1234487771504500736) — 02/03/2020 11:36 (America/Fortaleza)
- **142.** [@intigriti — 26/06/2021 — post](https://x.com/intigriti/status/1408750648250798086) — 26/06/2021 08:35 (America/Fortaleza)
- **143.** [@securinti — 05/08/2017 — post](https://x.com/securinti/status/893837191297859584) — 05/08/2017 11:12 (America/Fortaleza)
- **144.** [@securinti — 23/08/2017 — post](https://x.com/securinti/status/900328002952863744) — 23/08/2017 09:04 (America/Fortaleza)
- **145.** [@securinti — 27/08/2017 — post](https://x.com/securinti/status/901813572300365824) — 27/08/2017 11:28 (America/Fortaleza)
- **146.** [@securinti — 25/08/2017 — post](https://x.com/securinti/status/900995799609376769) — 25/08/2017 05:18 (America/Fortaleza)
- **147.** [@securinti — 04/09/2016 — post](https://x.com/securinti/status/772501445795016704) — 04/09/2016 15:27 (America/Fortaleza)
- **148.** [@securinti — 02/09/2017 — post](https://x.com/securinti/status/903927417349263360) — 02/09/2017 07:27 (America/Fortaleza)
- **149.** [@securinti — 14/09/2017 — post](https://x.com/securinti/status/908348405650522113) — 14/09/2017 12:15 (America/Fortaleza)
- **150.** [@EdOverflow — 20/10/2017 — post](https://x.com/EdOverflow/status/921420481219133440) — 20/10/2017 13:58 (America/Fortaleza)
- **151.** [@EdOverflow — 09/09/2017 — post](https://x.com/EdOverflow/status/906508792841605120) — 09/09/2017 10:25 (America/Fortaleza)
- **152.** [@EdOverflow — 12/11/2017 — post](https://x.com/EdOverflow/status/929747484548747264) — 12/11/2017 13:27 (America/Fortaleza)
- **153.** [@EdOverflow — 28/04/2018 — post](https://x.com/EdOverflow/status/990329444165398530) — 28/04/2018 17:38 (America/Fortaleza)
- **154.** [@EdOverflow — 18/11/2017 — post](https://x.com/EdOverflow/status/931862992643411975) — 18/11/2017 09:33 (America/Fortaleza)
- **155.** [@EdOverflow — 11/08/2019 — post](https://x.com/EdOverflow/status/1160518010190422018) — 11/08/2019 08:47 (America/Fortaleza)
- **156.** [@_ayoubfathi_ — 20/10/2017 — post](https://x.com/_ayoubfathi_/status/921561908884529152) — 20/10/2017 23:20 (America/Fortaleza)
- **157.** [@samwcyo — 22/12/2017 — post](https://x.com/samwcyo/status/944057275743899648) — 22/12/2017 01:09 (America/Fortaleza)
- **158.** [@MrTrizaeron — 15/08/2016 — post](https://x.com/MrTrizaeron/status/765204570079236097) — 15/08/2016 12:12 (America/Fortaleza)
- **159.** [@llt4l — 02/11/2018 — post](https://x.com/llt4l/status/1058249646886121472) — 02/11/2018 03:49 (America/Fortaleza)
- **160.** [@hakluke — 05/09/2019 — post](https://x.com/hakluke/status/1169628681972535296) — 05/09/2019 12:09 (America/Fortaleza)
- **161.** [@vanshitmalhotra — 17/08/2019 — post](https://x.com/vanshitmalhotra/status/1162791867777314816) — 17/08/2019 15:22 (America/Fortaleza)
- **162.** [@Bugcrowd — 20/10/2026 — post](https://x.com/Bugcrowd/status/2112600024102109229) — 20/10/2026 14:41 (America/Fortaleza)
- **163.** [@Bugcrowd — 20/10/2026 — post](https://x.com/Bugcrowd/status/2112600024102109229) — 20/10/2026 14:41 (America/Fortaleza)
- **164.** [@Bugcrowd — 20/10/2026 — post](https://x.com/Bugcrowd/status/2112600024102109229) — 20/10/2026 14:41 (America/Fortaleza)
- **165.** [@Bugcrowd — 20/10/2026 — post](https://x.com/Bugcrowd/status/2112600024102109229) — 20/10/2026 14:41 (America/Fortaleza)
- **166.** [@Bugcrowd — 20/10/2026 — post](https://x.com/Bugcrowd/status/2112600024102109229) — 20/10/2026 14:41 (America/Fortaleza)
- **167.** [@Hacker0x01 — 28/10/2026 — post](https://x.com/Hacker0x01/status/2115473870366900439) — 28/10/2026 13:00 (America/Fortaleza)
- **168.** [@Hacker0x01 — 12/10/2026 — post](https://x.com/Hacker0x01/status/2109686538195865757) — 12/10/2026 13:44 (America/Fortaleza)
- **169.** [@Hacker0x01 — 04/11/2026 — post](https://x.com/Hacker0x01/status/2117901419260887285) — 04/11/2026 05:47 (America/Fortaleza)
- **170.** [@Hacker0x01 — 29/10/2026 — post](https://x.com/Hacker0x01/status/2115836228507447472) — 29/10/2026 13:00 (America/Fortaleza)
- **171.** [@Hacker0x01 — 22/10/2026 — post](https://x.com/Hacker0x01/status/2113322319196152211) — 22/10/2026 14:31 (America/Fortaleza)
- **172.** [@Commanak46 — 12/10/2026 — post](https://x.com/Commanak46/status/2109692480677659010) — 12/10/2026 14:07 (America/Fortaleza)
- **173.** [@fsimonsec — 23/10/2026 — post](https://x.com/fsimonsec/status/2113745475669278825) — 23/10/2026 18:32 (America/Fortaleza)
- **174.** [@CyberMehul — 28/10/2026 — post](https://x.com/CyberMehul/status/2115294971331023328) — 28/10/2026 01:09 (America/Fortaleza)
- **175.** [@tyrion4O4 — 08/11/2026 — post](https://x.com/tyrion4O4/status/2119502257230315687) — 08/11/2026 15:48 (America/Fortaleza)
- **176.** [@AxleHacker — 22/10/2026 — post](https://x.com/AxleHacker/status/2113406392455618646) — 22/10/2026 20:05 (America/Fortaleza)
- **177.** [@NitinGavhane_ — 17/10/2026 — post](https://x.com/NitinGavhane_/status/2111312805374668909) — 17/10/2026 01:26 (America/Fortaleza)
- **178.** [@Swartz068 — 06/11/2026 — post](https://x.com/Swartz068/status/2118658727083704598) — 06/11/2026 07:56 (America/Fortaleza)
- **179.** [@theXSSrat — 31/10/2026 — post](https://x.com/theXSSrat/status/2116578968807645268) — 31/10/2026 14:12 (America/Fortaleza)
- **180.** [@bugbountywizard — 09/10/2026 — post](https://x.com/bugbountywizard/status/2108577710595571781) — 09/10/2026 12:17 (America/Fortaleza)
- **181.** [@TheCybrSecNetwk — 24/12/2020 — post](https://x.com/TheCybrSecNetwk/status/1342054535502692352) — 24/12/2020 07:28 (America/Fortaleza)
- **182.** [@dk4trin — 06/11/2026 — post](https://x.com/dk4trin/status/2118765492680704450) — 06/11/2026 15:00 (America/Fortaleza)
- **183.** [@bugbountywizard — 09/10/2026 — post](https://x.com/bugbountywizard/status/2108455572022673841) — 09/10/2026 04:12 (America/Fortaleza)
- **184.** [@bugbountywizard — 28/10/2026 — post](https://x.com/bugbountywizard/status/2115390808719601922) — 28/10/2026 07:30 (America/Fortaleza)
- **185.** [@immunefi — 06/11/2026 — post](https://x.com/immunefi/status/2118731893893919044) — 06/11/2026 12:47 (America/Fortaleza)
- **186.** [@bountywriteups — 19/10/2026 — post](https://x.com/bountywriteups/status/2112071003564396686) — 19/10/2026 03:39 (America/Fortaleza)
- **187.** [@bountywriteups — 21/10/2026 — post](https://x.com/bountywriteups/status/2112795026279506162) — 21/10/2026 03:36 (America/Fortaleza)
- **188.** [@bugbountywizard — 22/10/2026 — post](https://x.com/bugbountywizard/status/2113289301970821525) — 22/10/2026 12:20 (America/Fortaleza)
- **189.** [@bugbountywizard — 09/10/2026 — post](https://x.com/bugbountywizard/status/2108507705174614320) — 09/10/2026 07:39 (America/Fortaleza)
- **190.** [@intigriti — 26/11/2024 — post](https://x.com/intigriti/status/1861352453695795210) — 26/11/2024 07:13 (America/Fortaleza)
- **191.** [@bountywriteups — 29/10/2026 — post](https://x.com/bountywriteups/status/2115708613079781773) — 29/10/2026 04:33 (America/Fortaleza)
- **192.** [@bountywriteups — 07/11/2026 — post](https://x.com/bountywriteups/status/2118971987397955915) — 07/11/2026 04:41 (America/Fortaleza)
- **193.** [@bountywriteups — 08/11/2026 — post](https://x.com/bountywriteups/status/2119367088510738831) — 08/11/2026 06:51 (America/Fortaleza)
- **194.** [@bountywriteups — 24/10/2026 — post](https://x.com/bountywriteups/status/2113877976773542240) — 24/10/2026 03:19 (America/Fortaleza)
- **195.** [@bountywriteups — 02/11/2026 — post](https://x.com/bountywriteups/status/2117190982714466657) — 02/11/2026 06:44 (America/Fortaleza)
- **196.** [@bountywriteups — 03/11/2026 — post](https://x.com/bountywriteups/status/2117542100724298023) — 03/11/2026 05:59 (America/Fortaleza)
- **197.** [@bountywriteups — 20/10/2026 — post](https://x.com/bountywriteups/status/2112429839387078762) — 20/10/2026 03:24 (America/Fortaleza)
- **198.** [@bountywriteups — 08/11/2026 — post](https://x.com/bountywriteups/status/2119367088510738831) — 08/11/2026 06:51 (America/Fortaleza)
- **199.** [@bountywriteups — 17/10/2026 — post](https://x.com/bountywriteups/status/2111344116072411202) — 17/10/2026 03:30 (America/Fortaleza)
- **200.** [@bountywriteups — 20/10/2026 — post](https://x.com/bountywriteups/status/2112429839387078762) — 20/10/2026 03:24 (America/Fortaleza)

---

## Contagem das fontes deste volume

- Dicas: **100** (101–200)
- Posts únicos do X citados: **94**
- Autores únicos citados: **25**
- Fichas com reuso transparente de um post já citado neste volume: 162, 163, 164, 165, 166, 193, 197, 198, 200
- Autores (ordem alfabética): @_ayoubfathi_, @AxleHacker, @bountywriteups, @bugbountywizard, @Bugcrowd, @Commanak46, @CyberMehul, @dk4trin, @EdOverflow, @fsimonsec, @Hacker0x01, @hakluke, @immunefi, @intigriti, @llt4l, @MrTrizaeron, @NitinGavhane_, @samwcyo, @securinti, @Swartz068, @TheCybrSecNetwk, @theXSSrat, @tyrion4O4, @vanshitmalhotra, @yogsec

Fim do volume 101–200. Produzido em 8 de novembro de 2026 (America/Fortaleza) a partir de leituras públicas no X, sem publicar, curtir, seguir ou contatar nenhuma conta.
