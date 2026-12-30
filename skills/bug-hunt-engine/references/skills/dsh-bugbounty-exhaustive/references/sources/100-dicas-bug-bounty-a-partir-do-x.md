# 100 dicas de bug bounty a partir do X

**Guia prático e técnico para hunters em HackerOne e Bugcrowd**

Pesquisa pública no X compilada em 8 de novembro de 2026 (America/Fortaleza).  
Texto em português brasileiro. Destinado a quem está entrando na prática — inclusive quem já trabalha com DSH e agentes — e quer conselhos variados, ancorados em posts reais, não numa lista genérica com fontes coladas depois.

---

## Aviso de escopo e uso autorizado

Este documento é material de estudo para testes **somente** em alvos para os quais você tem autorização explícita: programas de bug bounty ou VDP nas plataformas, laboratórios oficiais (por exemplo PortSwigger) e aplicações suas. Escopo não é apenas o domínio: inclui operações permitidas, dados que você pode tocar, intensidade, ferramentas e uso de IA. Não execute os procedimentos daqui contra sistemas de terceiros sem programa. Os exemplos são hipotéticos e usam contas, canários e dados que o hunter controla. Não há recomendação de exfiltrar credenciais, manter persistência, evadir WAF ou limites sem permissão, nem causar impacto destrutivo. Quando uma técnica dual-use aparece (SSRF, deserialização, XXE, LFI), o guia pede evidência mínima e limpeza.

Relatos no X **não são prova universal**. Um payload que funcionou no alvo de alguém pode ser inelegível, corrigido ou falso positivo no seu.

---

## Como esta pesquisa foi feita (metodologia e limitações)

- **Origem:** buscas na API pública de posts do X (`search_posts_all` no namespace de leituras públicas), em português e inglês, com ênfase nos meses recentes de 2026 e consultas ao arquivo histórico (2020–2025) para dicas perenes.
- **Campos pedidos:** texto, autor, data, `public_metrics`, URL retornada pela API, `conversation_id`.
- **O que foi excluído como fonte primária:** posts que só chamam curso ou “bug bounty tip” sem conteúdo técnico; posts cujo conteúdo técnico estava apenas em imagem e não pôde ser lido; conteúdo da conta do solicitante como fonte principal; recomendações de burlar WAF ou rotacionar IP para evadir controles.
- **O que foi mantido:** posts com uma tese técnica identificável, mesmo quando o tweet corta aos 280 caracteres. Nesses casos o resumo fiel para no texto visível e a elaboração do guia é separada com clareza.
- **Reuso:** se um mesmo post contém duas dicas independentes, ele pode aparecer em mais de uma ficha, com transparência. Séries de um mesmo autor foram usadas quando as técnicas eram substantivamente distintas — não paráfrases da mesma ideia.
- **Elaboração vs. citação:** cada ficha distingue o que o post contribui e o que o guia explica (procedimento, critério de evidência, ética). Auxílio conceitual de boa prática (por exemplo OWASP) aparece só como contexto, nunca como substituto da origem no X.
- **Limitações reais:** a API devolve recortes; alguns fios não estavam completos no corpus; números de bounty citados por autores não foram tratados como referência; não houve autenticação em conta pessoal para pesquisar (leituras públicas bastam); não executamos testes, scanners nem exploits durante a produção deste guia.

O corpus auditável e o mapeamento dica→fonte estão em `/workspace/x-corpus/`.

---

## Síntese inicial: prioridades para quem está começando

Se você vai caçar esta semana, nesta ordem:

1. **Autorização primeiro.** Leia o escopo duas vezes, releia na hora do envio, e trate known issues e ativos vizinhos como linha vermelha (fichas 003, 004, 007, 008).
2. **Um programa, não vinte.** O primeiro válido depende mais do alvo e do rito do relatório do que de uma wordlist nova (001, 002, 009, 010, 011, 020).
3. **Laboratório antes de produção.** XSS, IDOR e access control em labs oficiais; depois um único programa (009).
4. **Duas contas suas, sempre.** Quase toda ficha de authZ nasce daí (022, 025–038).
5. **Mapa antes de payload.** JS, changelog, API mobile, pilhas ACL/auth/arquivo/SSRF (005, 012–019, 023).
6. **Impacto honesto.** Título que diz quem sofre o quê; 200 OK não prova falha; disclosure sem vítima costuma ser informativo (006, 084, 095, 100).
7. **IA como arquivista, não como spray.** Arquivos pequenos, humano no loop, política de automação respeitada (018, 020, 098).
8. **Classes que pagam o aprendizado inicial:** IDOR/BAC, lógica de estado e cupom, reset/OAuth, SSRF com canário, XSS com visor distinto de self-XSS. Evite gastar o mês só em recon ou só em headers.

---

## Sumário

### Programas, escopo e autorização

- [001. O primeiro bug válido depende mais do programa escolhido do que da técnica isolada](#dica-001)
- [002. Use VDPs autorizados para aprender o rito do relatório antes de perseguir pagamento](#dica-002)
- [003. Leia a página de escopo duas vezes antes de testar e antes de enviar](#dica-003)
- [004. Releia as guidelines imediatamente antes de cada envio — mesmo sem banner de atualização](#dica-004)
- [005. Leia changelog e notas de versão: bugs novos nascem onde o código acabou de mudar](#dica-005)
- [006. Em bug bounty só vale o que afeta negócio, usuários ou servidor — não o inventário de um pentest](#dica-006)
- [007. Testar alvo fora de escopo em programa ao vivo pode levar a banimento](#dica-007)
- [008. Confirme que o ativo do PoC está no escopo antes de investir horas — triagem não corrige isso](#dica-008)
- [009. Um primeiro mês realista: laboratório, relatórios divulgados e um único programa](#dica-009)
- [010. Seu primeiro válido provavelmente será de baixa severidade — e isso ensina o processo](#dica-010)

### Reconhecimento e superfície

- [012. Mapeie a superfície antes de tocar no primeiro endpoint](#dica-012)
- [013. Arquivos JavaScript são mapa de endpoints ocultos, papéis e resíduos de segredo](#dica-013)
- [014. Revise JavaScript histórico no Wayback: segredos saem do bundle atual e permanecem no arquivo](#dica-014)
- [015. JWTs antigos em URLs arquivadas podem vazar identidade, papéis e PII](#dica-015)
- [016. Source maps públicos devolvem o código-fonte original, comentários e às vezes segredos](#dica-016)
- [017. DNS pendente e serviços de nuvem abandonados abrem risco de subdomain takeover](#dica-017)

### Metodologia manual

- [018. Desenhe o mapa do alvo: recon com método (e IA só como assistente disciplinado)](#dica-018)
- [019. Depois do mapa, separe endpoints em pilhas de teste (ACL, auth, arquivo, SSRF)](#dica-019)
- [020. Pare de varrer dezenas de programas; pesquise um alvo com profundidade](#dica-020)
- [021. Antes de cutucar um endpoint, responda o que ele deveria fazer, quem pode e o que cada parâmetro significa](#dica-021)
- [022. Teste sempre a API por trás da interface: o front esconde IDORs que o request ainda aceita](#dica-022)
- [024. Aprofundar-se em uma classe de vulnerabilidade ajuda a achá-la em lugares menos óbvios](#dica-024)

### Auth, authZ e IDOR

- [025. IDOR clássico: trocar o identificador do objeto e ler o recurso de outra conta sua](#dica-025)
- [026. Além de ler: pergunte se você também consegue alterar ou apagar o objeto de outra conta](#dica-026)
- [027. Teste escalada vertical, não só horizontal: chame endpoints de admin com token de usuário comum](#dica-027)
- [028. UUIDs não são autorização: troque o identificador “opaco” entre as suas contas](#dica-028)
- [029. UUIDs vazam em canais laterais — e às vezes o sistema ainda aceita ID sequencial antigo](#dica-029)
- [031. Troque o método HTTP: o GET pode checar posse e o PUT/PATCH/DELETE pular essa checagem](#dica-031)
- [032. IDs aninhados: um org_id válido seu não deveria abrir o user_id de outra organização](#dica-032)
- [033. Mass assignment: campos como role, isAdmin ou verified não deveriam ser aceitos do cliente](#dica-033)
- [034. Funcionalidades de troca de papel exigem autorização no servidor, não só na tela de admin](#dica-034)
- [035. Login válido não garante que todo endpoint da API exija autenticação](#dica-035)
- [036. Jobs assíncronos (export, PDF, processamento) podem ignorar a autorização do pedido original](#dica-036)
- [037. Operações em lote podem aplicar autorização só no primeiro ID da lista](#dica-037)
- [038. Soft-delete e restore: o registro “apagado” pode continuar acessível ou restaurável por outra conta](#dica-038)
- [039. Extraia endpoints do JavaScript e use-os para caçar IDOR e Broken Access Control](#dica-039)

### APIs e GraphQL

- [030. Mutations GraphQL com node ID em Base64 ainda são IDOR se o servidor não checa posse](#dica-030)
- [040. Introspecção GraphQL em produção pode entregar o mapa inteiro, inclusive queries administrativas](#dica-040)
- [041. Batching GraphQL: várias mutations no mesmo POST podem contornar limites aplicados por request](#dica-041)
- [042. Cada mutation GraphQL precisa da sua própria checagem de acesso — o endpoint único engana](#dica-042)
- [043. Não ignore parâmetros JSON “estranhos”: um campo como column pode abrir injeção](#dica-043)
- [044. HTTP Parameter Pollution: o mesmo parâmetro duas vezes pode ser lido de modos diferentes](#dica-044)
- [046. Request smuggling vive na fronteira entre proxy e backend — só teste com autorização e baixo volume](#dica-046)

### Lógica de negócio, pagamentos e estados

- [045. Campos hidden de preço, plano ou “verified” no checkout não são fonte de verdade](#dica-045)
- [048. Cupons e descontos quebram nas bordas: reuso, empilhamento e regras só no cliente](#dica-048)
- [049. Race condition: dezenas de requests paralelos revelam falta de atomicidade em cupom, saldo e voto](#dica-049)
- [050. Respeite (e tente violar com suas contas) as transições de estado que o negócio declara](#dica-050)
- [051. Uma rajada paralela contra o limite de tentativas não é o mesmo que “vencer o login”](#dica-051)
- [052. Scanners quase não acham lógica de negócio — essa caça começa pelo diagrama do produto](#dica-052)

### Sessão, OAuth e ATO

- [047. Nunca trate um user ID como prova de autenticação — login-por-identificador ainda existe](#dica-047)
- [053. Checklist de reset de senha: expiração, entropia, reuso do link e influência do Host](#dica-053)
- [054. O token de reset não deveria vazar no corpo da resposta, em logs ou em referers](#dica-054)
- [055. Links de reset de uso único que ainda funcionam na segunda vez permitem replay](#dica-055)
- [056. Host Header em fluxos de reset pode fazer o e-mail apontar para um domínio que você controla](#dica-056)
- [057. OTPs não deveriam voltar no JSON de resposta do endpoint que os gera ou valida](#dica-057)
- [058. Troca de e-mail sem revalidar a nova caixa é um ATO adiado](#dica-058)
- [059. MFA pode ser obrigatório na UI e opcional em um endpoint irmão](#dica-059)
- [060. Manipular a resposta de “OTP inválido” no proxy não é bypass — a menos que o servidor aceite o próximo passo](#dica-060)
- [061. Session fixation: o ID de sessão de antes do login não deveria sobreviver ao login](#dica-061)
- [062. Trocar a senha deveria invalidar sessões já existentes — inclusive a do celular e a do “remember me”](#dica-062)
- [063. Confusão de algoritmo JWT (none ou RS256→HS256) permite forjar o token se o servidor aceitar](#dica-063)
- [064. Claims de papel, tenant ou scope dentro do JWT devem ser ignoradas se o cliente as alterar](#dica-064)
- [065. O header kid de um JWT não é lugar para path, SQL ou comando — trate qualquer interpolação como sink](#dica-065)
- [066. redirect_uri frouxo no OAuth entrega o authorization code a um destino que você controla](#dica-066)
- [067. Open redirect no domínio confiável vira roubo de token quando entra no fluxo OAuth](#dica-067)
- [068. A política de senha da UI precisa ser a mesma da API — senha fraca aceita no POST é o que conta](#dica-068)

### XSS e cliente

- [069. XSS refletido: input que volta sem encoding no HTML, atributo ou string JavaScript](#dica-069)
- [070. XSS armazenado em nome, bio ou comentário dispara no browser de quem visualiza depois](#dica-070)
- [071. Blind XSS: campos que um painel interno renderiza depois (tickets, User-Agent, notas)](#dica-071)
- [072. DOM XSS: o sink innerHTML (e similares) interpreta markup que veio de um source controlável](#dica-072)
- [073. Upload que serve HTML/SVG com Content-Type errado vira XSS armazenado no domínio de arquivos](#dica-073)
- [075. Uma CSP “bonita” pode ainda deixar caminhos de script — avalie o impacto real, não o header isolado](#dica-075)
- [076. Prototype pollution: mesclar JSON do usuário no objeto base pode alterar o comportamento do app](#dica-076)
- [077. WebSocket sem validação de Origin pode vazar dados da sessão do browser da vítima](#dica-077)

### SSRF e validação de impacto

- [080. SSRF em nuvem: quando o app busca uma URL sua, o destino interno é a pergunta — a prova deve ser mínima](#dica-080)
- [081. Geradores de PDF que renderizam HTML são sinks clássicos de SSRF (e às vezes de XSS no renderer)](#dica-081)
- [082. Parsers de URL discordam: barras invertidas e @ podem fazer a validação ver um host e o fetch ver outro](#dica-082)
- [083. Representações alternativas de loopback (IPv6, octal, decimal) enganam blocklists literais](#dica-083)
- [084. Status 200 não prova SSRF: prove o fetch (canário, conteúdo interno ou diferença clara de tempo/erro)](#dica-084)

### Uploads, cache, CORS e outros vetores

- [074. Todo endpoint de upload merece um checklist: SVG, tipo real, nome com traversal, onde o arquivo é servido](#dica-074)
- [078. CORS permissivo permite que um site não confiável leia respostas autenticadas do browser da vítima](#dica-078)
- [079. Três quebras clássicas de CORS: reflexão literal, wildcard disfarçado e regex frouxa](#dica-079)
- [085. Validação de upload é uma pilha: extensão, MIME, magic bytes, nome, extração de arquivo e ACL do resultado](#dica-085)
- [086. O perigo muitas vezes começa depois do upload: parsers, thumbnails, antivírus e transcoders](#dica-086)
- [087. Web cache deception: o CDN cacheia uma página autenticada porque o path “parece” estático](#dica-087)
- [088. Cache poisoning: headers não chaveados (X-Forwarded-Host, X-Original-URL) podem poluir a resposta de todos](#dica-088)
- [089. SSTI: se o servidor avalia o seu texto como template, uma expressão matemática já prova o sink](#dica-089)
- [090. XXE: parsers XML (SOAP, SVG, OOXML) não deveriam resolver entidades externas](#dica-090)
- [091. LFI: parâmetros de página/template que aceitam wrappers ou traversal leem arquivos locais](#dica-091)
- [092. Open redirect: //destino e variações de scheme/path ainda quebram allowlists ingênuas](#dica-092)
- [099. Deserialização insegura: objetos serializados em cookie ou parâmetro não deveriam ser confiáveis](#dica-099)

### Mobile e nuvem

- [023. Teste a API do aplicativo móvel, não apenas o site: ela costuma ser mais antiga e mais verbosa](#dica-023)
- [093. Buckets S3 com listing público entregam inventário — e às vezes objetos que não deveriam ser públicos](#dica-093)
- [094. Binários mobile (APK/IPA) ainda escondem chaves de API, endpoints e flags de debug](#dica-094)

### Evidência, relatório e triagem

- [011. Filas atrasadas aumentam duplicata: ajuste expectativa e aprofunde em vez de pulverizar](#dica-011)
- [095. O título do relatório deve nomear o impacto, não só a técnica](#dica-095)
- [096. Não descarte um achado “menor” antes de perguntar aonde ele pode levar](#dica-096)
- [097. PoCs simples, reproduzíveis e com o raciocínio de cada passo sobrevivem à triagem](#dica-097)
- [100. Headers de segurança ausentes quase nunca bastam como relatório — meça proteção real e elegibilidade](#dica-100)

### Produtividade, automação segura e IA

- [098. Se for usar um agente, dê a ele arquivos pequenos e focados — não um monólito por classe de bug](#dica-098)

---

## Programas, escopo e autorização

<a id="dica-001"></a>

### 001. O primeiro bug válido depende mais do programa escolhido do que da técnica isolada

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** Escolher um alvo com superfície compreensível, política clara e triagem previsível muda a probabilidade de um primeiro relatório aceito. Programas enormes, saturados ou com escopo ambíguo produzem duplicata, N/A e frustração mesmo quando o hunter já sabe testar IDOR. Sem um programa adequado, o iniciante gasta energia em ativos que dezenas de pessoas já cobriram, ou em políticas que rejeitam a classe de bug que ele sabe encontrar. Isso não é falta de talento; é desalinhamento de alvo.

**Quando se aplica.** Ao entrar em HackerOne ou Bugcrowd, ao voltar de um período sem envios, ou quando vários relatórios seguidos fecham como duplicata/informativo sem aprendizado claro.

**Como validar em alvo autorizado ou laboratório.** 1) Filtre programas públicos com política em português ou inglês claro, asset inventory explícito e exemplos do que é inelegível. 2) Prefira um produto que você consiga criar duas contas próprias e percorrer o fluxo real (cadastro, perfil, convite, exportação). 3) Anote restrições de intensidade, automação, IA e dados de terceiros. 4) Se o objetivo imediato for portfólio e não pagamento, considere um VDP autorizado da mesma plataforma — o relatório ainda precisa de impacto e PoC, mas a fila e a expectativa costumam ser diferentes. 5) Não entre em cinco programas no mesmo dia.

**Exemplo hipotético.** Hipótese: você escolhe um SaaS médio com projetos, convites e exportação de CSV, em vez de um alvo global com milhares de hunters. O primeiro IDOR horizontal entre os seus dois projetos tem chance real de ser o primeiro válido — não porque a falha seja “mais fácil”, e sim porque o fluxo é mapeável e menos saturado.

**Evidência e critério de sucesso.** Sucesso aqui não é bounty: é um relatório que a triagem consegue reproduzir, dentro do escopo declarado, sem violar a política. Guarde prints da página de escopo na data do teste.

**Armadilha e falso positivo.** Popularidade do programa não é qualidade. Um VDP também pode rejeitar achados sem impacto. Não trate a menção a plataformas específicas no post como ranking oficial nem como garantia de pagamento.

**Fonte no X.** [@dd_pwnd — 07/11/2026 — post](https://x.com/dd_pwnd/status/2119181984505446544)

*Resumo fiel do post:* O autor afirma que, para iniciantes, o primeiro bug depende do programa escolhido — não de já ser “bom”. Sugere VDPs (sem pagamento) como forma de obter um write-up limpo que prove capacidade, e menciona que, na experiência dele, Intigriti e YesWeHack tendem a oferecer mais oportunidades nesse sentido (o tweet corta nessa comparação).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-002"></a>

### 002. Use VDPs autorizados para aprender o rito do relatório antes de perseguir pagamento

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** O rito de um bom relatório — escopo, contas, passos, evidência, impacto, limpeza — é uma habilidade distinta de encontrar a falha. Um VDP autorizado oferece um ambiente formal para praticar esse rito sem a pressão imediata da tabela de bounties. Muitos iniciantes descobrem um reflexo XSS ou um IDOR frágil e não sabem transformá-lo em um caso que a triagem aceite. O VDP ensina o formato e a ética (só o necessário, contas próprias, sem persistência) com menor incentivo a “esticar” impacto.

**Quando se aplica.** Quando você ainda não tem relatórios aceitos, ou quando seus envios pagos estão sendo fechados por falta de clareza, não por ausência de bug.

**Como validar em alvo autorizado ou laboratório.** 1) Escolha um VDP explicitamente listado na plataforma, com política lida por completo. 2) Crie contas de teste no formato pedido (por exemplo prefixo hackerone- ou bugcrowd- se a política exigir). 3) Documente cada passo como se um triager fosse repetir amanhã, sem acesso ao seu Burp. 4) Descreva impacto de negócio com o que você observou nas suas contas — não com um cenário especulativo de “o atacante poderia roubar todos os clientes”. 5) Após o envio, compare a resolução (informativo, duplicata, resolvido) com o que você afirmou.

**Exemplo hipotético.** Hipótese: no VDP de uma universidade ou ONG listado na plataforma, você demonstra que o usuário A lê o comprovante do usuário B trocando um ID. O write-up vira peça de portfólio mesmo sem pagamento.

**Evidência e critério de sucesso.** O critério é um relatório autocontido: URL, método, parâmetros, duas sessões, resposta que mostra dado do outro usuário seu, e limpeza. Status HTTP 200 sozinho não prova nada.

**Armadilha e falso positivo.** VDP não é carta branca. Escopo, intensidade e proibição de dados de terceiros continuam valendo. Não use o VDP para “treinar scanner” em massa.

**Fonte no X.** [@dd_pwnd — 07/11/2026 — post](https://x.com/dd_pwnd/status/2119181984505446544)

*Resumo fiel do post:* No mesmo post da dica 001, o autor separa um segundo conselho independente: começar por VDPs, que não pagam, mas geram um write-up limpo como prova de que o hunter consegue fazer o trabalho.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

**Reuso transparente de fonte:** Mesmo post da dica 001; o tweet contém dois conselhos independentes (escolha de programa e uso de VDP para portfólio).

<a id="dica-003"></a>

### 003. Leia a página de escopo duas vezes antes de testar e antes de enviar

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** A política do programa é a autorização operacional: domínios, apps, tipos de teste, dados, ferramentas, intensidade e o que é explicitamente inelegível. Uma leitura rápida deixa passar wildcards, exclusões de self-XSS, rate-limit, takeover de subdomínio ou ambientes de staging. HackerOne e Bugcrowd fecham relatórios como Out of Scope mesmo quando a falha é real. Isso queima tempo, reputação e, em casos graves (teste fora do permitido), pode gerar aviso ou banimento.

**Quando se aplica.** Antes do primeiro request no alvo; de novo na véspera do envio; e sempre que a plataforma mostrar “policy updated”.

**Como validar em alvo autorizado ou laboratório.** 1) Copie a política para um arquivo datado (ou imprima para PDF). 2) Destaque: in-scope, out-of-scope, recompensas por gravidade, requisitos de conta, regras de DoS/automação/IA, dados proibidos e “known issues”. 3) Confira se o host exato do seu PoC (incluindo porta, path e app id) está coberto — um wildcard *.empresa.com não cobre empresa.com nem o app de terceiros em outro TLD. 4) Relia no envio, comparando cada passo do PoC com as exclusões.

**Exemplo hipotético.** Hipótese: você acha XSS no domínio de um parceiro de pagamentos que aparece no fluxo. A política lista apenas app.alvo.com e api.alvo.com. O achado pode ser real e mesmo assim inelegível.

**Evidência e critério de sucesso.** Anexe no relatório (ou guarde localmente) o trecho da política que cobre o ativo e a data em que você leu. Isso protege você e ajuda a triagem.

**Armadilha e falso positivo.** Escopo não é só o domínio. Operações (força bruta, phishing a funcionários, engenharia social), intensidade (scan agressivo) e destinos de dados (exfiltração) também precisam estar autorizados.

**Fonte no X.** [@Dave_Joe_9377 — 13/10/2026 — post](https://x.com/Dave_Joe_9377/status/2110095729276617056)

*Resumo fiel do post:* O autor resume que metade dos fechamentos como duplicata ou fora de escopo vem de quem apenas passou os olhos na política uma vez, e recomenda ler a página de escopo duas vezes.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-004"></a>

### 004. Releia as guidelines imediatamente antes de cada envio — mesmo sem banner de atualização

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** Políticas mudam sem fanfarra. Uma linha nova em “problemas conhecidos”, “inelegíveis” ou “best practices” pode transformar um P3 promissor em N/A da noite para o dia. Você não controla o relógio da plataforma. O que era válido na segunda pode estar listado como known issue na quinta, e a triagem aplicará o texto vigente.

**Quando se aplica.** No momento do clique em Submit; após qualquer pausa de mais de alguns dias; e quando voltar a um programa antigo.

**Como validar em alvo autorizado ou laboratório.** 1) Abra a política na plataforma, não a cópia antiga do seu Notion. 2) Busque por termos do seu achado: XSS, takeover, headers, rate limit, information disclosure, mobile, third-party. 3) Leia Known issues e recently updated. 4) Se o comportamento agora está documentado como aceito ou conhecido, não envie — ou explique por que o seu caso é diferente (impacto maior, outro ativo, correção incompleta) com evidência nova.

**Exemplo hipotético.** Hipótese: você ia reportar ausência de SPF/DMARC. A política ganhou uma frase “email security records are known issues and not rewarded”. Enviar mesmo assim gera N/A e ruído.

**Evidência e critério de sucesso.** Guarde um recorte datado da cláusula relevante. Se a cláusula mudou depois do envio, isso pode fundamentar uma revisão educada — sem confrontar a triagem.

**Armadilha e falso positivo.** Não acuse o programa de “mover o gol” no primeiro contato. Pergunte se o seu caso específico escapa ao known issue. Nunca invente que a cláusula não existia sem o recorte.

**Fonte no X.** [@w1j0y_ — 15/10/2026 — post](https://x.com/w1j0y_/status/2110617685654663327)

*Resumo fiel do post:* O autor relata ter tido um relatório fechado como N/A por uma única frase adicionada silenciosamente à seção de “Known issues”, e recomenda reler as guidelines antes de cada submissão, mesmo quando não há aviso de política atualizada.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-005"></a>

### 005. Leia changelog e notas de versão: bugs novos nascem onde o código acabou de mudar

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** Regressões e controles pela metade aparecem ao lado de features recém-lançadas. O changelog é um mapa de onde a autorização de teste provavelmente encontrará lógica ainda instável. A maioria dos hunters compete nos mesmos fluxos antigos (login, busca, perfil). Quem lê o que mudou na semana testa convites, billing v2 ou um novo export — superfícies menos batidas.

**Quando se aplica.** Programas com blog de produto, status page, app stores, GitHub público, notas de API ou e-mails “what's new” para usuários.

**Como validar em alvo autorizado ou laboratório.** 1) Junte, só de fontes públicas do próprio alvo: changelog, Twitter/X oficial, notas da App Store, diff de OpenAPI se publicado. 2) Marque itens de autenticação, permissões, pagamentos, exportação, integrações e “security fix”. 3) Compare o comportamento antigo (suas notas anteriores ou a versão da API) com o novo. 4) Teste o fluxo novo com duas contas suas, incluindo o caminho de erro e o de rollback. 5) “Security improvement” merece verificação de bypass da correção — sem tentar evadir WAF; o alvo é a lógica recém-alterada.

**Exemplo hipotético.** Hipótese: a nota diz “agora gerentes podem exportar faturas do time”. O endpoint novo /teams/{id}/invoices.csv pode autorizar só o login, não a pertinência ao time.

**Evidência e critério de sucesso.** Mostre o trecho público do changelog, a data, o request do recurso novo e a diferença de autorização entre as suas duas contas.

**Armadilha e falso positivo.** Changelog não autoriza testar um ativo que a política exclui. Também não invente que “security improvements” sempre escondem falha — muita correção é completa.

**Fonte no X.** [@gustavorobertux — 04/11/2026 — post](https://x.com/gustavorobertux/status/2117980189976055933)

*Resumo fiel do post:* Na série “Bug Bounty Tip #4/30”, o autor recomenda ler changelog e release notes em vez de ir direto à aplicação. Destaca funcionalidades novas e o item “security improvements”, que frequentemente indica uma correção incompleta (o tweet corta nesse ponto).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-006"></a>

### 006. Em bug bounty só vale o que afeta negócio, usuários ou servidor — não o inventário de um pentest

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** A autorização de um programa de recompensa filtra por impacto elegível. Cabeçalhos ausentes, versões de software e “boas práticas” sem caminho de abuso costumam ser informativos, ainda que um pentest os listasse. Quem vem de pentest (ou de agentes que listam achados no estilo OWASP completo) satura a triagem com itens sem vítima plausível. Isso atrasa os relatórios bons e reduz a credibilidade do hunter.

**Quando se aplica.** Sempre que você estiver em dúvida se um comportamento é “finding” ou apenas higiene. Também ao revisar a saída de um scanner ou de um agente de IA.

**Como validar em alvo autorizado ou laboratório.** 1) Escreva em uma frase quem é afetado e o que essa pessoa perde (confidencialidade de dado do usuário B, integridade de pagamento, disponibilidade — esta última só se a política permitir teste de impacto). 2) Se a frase depende de “um admin desavisado clica” sem vetor, reavalie. 3) Compare com a tabela de severidade e as exclusões da política. 4) Só então escreva o relatório.

**Exemplo hipotético.** Hipótese: falta X-Frame-Options numa página sem estado autenticado sensível. Em pentest entra como low; em muitos programas de bounty é N/A. Já um IDOR que lê o documento fiscal do outro usuário seu afeta diretamente o negócio.

**Evidência e critério de sucesso.** O relatório precisa mostrar o efeito sobre um recurso ou dado real das suas contas, não apenas a ausência de um controle.

**Armadilha e falso positivo.** Impacto não se inventa. Não transforme um self-XSS em “account takeover de qualquer usuário” sem um vetor de entrega que a política aceite.

**Fonte no X.** [@dk4trin — 22/10/2026 — post](https://x.com/dk4trin/status/2113393512117113099)

*Resumo fiel do post:* Em resposta sobre a diferença entre bug bounty e pentest, o autor destaca escopo e mentalidade: em pentest praticamente tudo se reporta; em bug bounty só é válido o que afeta o negócio, os usuários ou o servidor.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-007"></a>

### 007. Testar alvo fora de escopo em programa ao vivo pode levar a banimento

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** A autorização é o perímetro jurídico e comunitário do teste. “Eu só dei uma olhada” em um host vizinho não listado não é defesa se a política o exclui ou se o programa não o cobre. Plataformas levam a sério desvio de escopo porque o legal safe harbor costuma valer apenas para o que está escrito. Um scan “por engano” em pagamento de terceiro ou em infra corporativa fora da lista pode virar incidente.

**Quando se aplica.** Quando a aplicação redireciona para outro TLD, carrega APIs de parceiros, ou quando a recon descobriu subdomínios tentadores.

**Como validar em alvo autorizado ou laboratório.** 1) Toda vez que o tráfego sair do host autorizado, pare e confira a política. 2) Se o host não está coberto, não envie payloads, não force IDs e não dispare scanner. 3) Você pode registrar a observação internamente e, se a política tiver canal para “asset suggestion”, use esse canal — sem explorar. 4) Documente no relatório apenas o que você testou dentro do permitido.

**Exemplo hipotético.** Hipótese: o app em escopo chama api.parceiro-pagamentos.com. A política diz “third-party services are out of scope”. Encerrar o teste nesse ponto é a decisão correta, mesmo que um IDOR ali pareça óbvio.

**Evidência e critério de sucesso.** Não há “prova de sucesso” em testar fora de escopo. O sucesso é a ausência de requests ofensivos a ativos não autorizados nos seus logs.

**Armadilha e falso positivo.** Recon passiva (registros DNS públicos) não é o mesmo que explorar. Não justifique um PoC ativo com “o subdomínio apareceu no crt.sh”.

**Fonte no X.** [@dd_pwnd — 05/11/2026 — post](https://x.com/dd_pwnd/status/2118350883725390019)

*Resumo fiel do post:* Respondendo a uma comparação entre pentest e bounty, o autor alerta que, num programa ao vivo, testar de fato alvos fora de escopo é uma linha que pode resultar em banimento — ainda que, em pentest, achados informativos também sejam reportados ao cliente.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-008"></a>

### 008. Confirme que o ativo do PoC está no escopo antes de investir horas — triagem não corrige isso

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** Um PoC elegante em ativo fora da lista autorizada não se transforma em achado elegível só porque passou pela primeira triagem. A verificação de asset é etapa tão importante quanto a exploração. Horas de construção de PoC são o recurso mais escasso do iniciante. Descobrir no dia seguinte que o host era um sandbox, um domínio de documentação ou um produto irmão não listado é um desperdício evitável.

**Quando se aplica.** Sempre que o bug aparecer em um host diferente do que você “acha” que é o app principal — CDNs, sandboxes, old., staging., apps white-label.

**Como validar em alvo autorizado ou laboratório.** 1) Antes de polir o PoC, compare o hostname, o bundle id ou o path com a lista in-scope. 2) Em HackerOne, use o seletor de asset do relatório rascunho para ver se o alvo é aceito. 3) Se houver dúvida (wildcard vs sandboxes), pergunte no canal oficial do programa sem enviar exploit. 4) Só então invista em reprodução caprichada.

**Exemplo hipotético.** Hipótese: o XSS dispara em sandbox.facebook-exemplo.com ou em docs-preview.alvo.dev. A política cobre apenas www e api. O PoC funciona e mesmo assim o caso é inelegível.

**Evidência e critério de sucesso.** Um print da linha de escopo ao lado da URL exata do PoC. Não use a triagem inicial como prova de elegibilidade.

**Armadilha e falso positivo.** Não cite valores de bounty de posts alheios como se fossem a sua expectativa. Resolução financeira varia e não valida o método.

**Fonte no X.** [@arshadkazmi42 — 11/10/2026 — post](https://x.com/arshadkazmi42/status/2109377446466441587)

*Resumo fiel do post:* O autor descreve ter encontrado um DOM XSS à noite, gasto horas validando o PoC, enviado de madrugada, visto o relatório ser triado e depois informado de que o ativo estava fora de escopo (ele menciona um pagamento associado a essa resolução; este guia não trata esse valor como referência nem como expectativa).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-009"></a>

### 009. Um primeiro mês realista: laboratório, relatórios divulgados e um único programa

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** Fundamentos em laboratório autorizado e leitura de casos reais preparam melhor do que “sair testando produção” no dia um. A profundidade em um programa supera a superficialidade em vinte. Sem o padrão de um lab, o hunter não distingue reflexão de execução, nem autorização de validação de cliente. Sem ler reports, ele não vê como a triagem espera evidência.

**Quando se aplica.** Nas primeiras quatro semanas de estudo, ou ao recomeçar depois de uma sequência de N/A.

**Como validar em alvo autorizado ou laboratório.** 1) Faça os labs oficiais do PortSwigger (ou equivalentes) das classes citadas — são ambientes autorizados. 2) Na semana de IDOR, pratique sempre com dois usuários do lab. 3) Leia reports divulgados do mesmo tipo de alvo que você pretende caçar (SaaS, e-commerce, mobile API), prestando atenção em passos e impacto, não no valor pago. 4) Escolha um programa e mapeie o fluxo completo antes de qualquer scanner.

**Exemplo hipotético.** Hipótese: depois de concluir os labs de access control, você reconhece imediatamente um UUID de fatura na API do programa escolhido e sabe qual evidência mínima coletar.

**Evidência e critério de sucesso.** O “sucesso” do mês é competência demonstrável: você reproduz um lab sem guia e escreve um relatório simulado completo. Não é um bounty.

**Armadilha e falso positivo.** “50 reports” não significa copiar PoCs para alvos reais. Relatórios divulgados ensinam formato e raciocínio; cada alvo novo exige autorização própria.

**Fonte no X.** [@Dave_Joe_9377 — 15/10/2026 — post](https://x.com/Dave_Joe_9377/status/2110666993628270909)

*Resumo fiel do post:* O autor propõe um primeiro mês concreto: semana 1 com labs PortSwigger (XSS, SQLi); semana 2 com labs de IDOR e controle de acesso; semana 3 lendo 50 relatórios divulgados; semana 4 escolhendo UM programa e indo fundo.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-010"></a>

### 010. Seu primeiro válido provavelmente será de baixa severidade — e isso ensina o processo

**Categoria:** Programas, escopo e autorização

**Princípio e por que importa.** O primeiro objetivo é completar o ciclo: achar, validar com impacto honesto, reportar, dialogar com a triagem e entender a resolução. Severidade alta é consequência de mapa e de método, não de pressa. Quem se recusa a enviar anything abaixo de “P2” atrasa o aprendizado do canal com a plataforma: anexos, CVSS do programa, pedidos de info, divulgação.

**Quando se aplica.** Quando você estiver segurando um achado claro porém limitado (open redirect sem cadeia, disclosure pontual, IDOR de um campo pouco sensível) e a política o considera elegível.

**Como validar em alvo autorizado ou laboratório.** 1) Verifique elegibilidade e known issues. 2) Descreva o impacto real, sem inflar. 3) Envie um relatório limpo. 4) Anote o feedback da triagem (o que pediram, o que consideraram duplicata, como classificaram). 5) Use isso para calibrar o próximo envio.

**Exemplo hipotético.** Hipótese: um open redirect em um parâmetro next= é aceito como low. Você aprende o template de passos. Depois, no mesmo programa, avalia se esse redirect entra em cadeia com OAuth (dica específica mais adiante) — só se a política permitir e houver caminho real.

**Evidência e critério de sucesso.** Aceitação ou resolução, mesmo como low, com um PoC reproduzível. Não trate “informative” como fracasso pessoal se o impacto era de fato limitado.

**Armadilha e falso positivo.** Não envie lixo para “marcar ponto”. Baixa severidade ainda precisa ser um bug verdadeiro e dentro da política — não ausência de cookie flags em página pública, salvo se o programa pagar por isso.

**Fonte no X.** [@Dave_Joe_9377 — 15/10/2026 — post](https://x.com/Dave_Joe_9377/status/2110573882759635065)

*Resumo fiel do post:* O autor afirma que o primeiro bug válido provavelmente será de baixa severidade, e que isso é aceitável porque ensina o processo, o formato do relatório e o modo de pensar da triagem. A severidade viria com o tempo.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

## Reconhecimento e superfície

<a id="dica-012"></a>

### 012. Mapeie a superfície antes de tocar no primeiro endpoint

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Explorar sem mapa é clicar no que todo mundo clica. Recon autorizada — passiva primeiro — revela hosts, painéis, APIs e versões que o front principal não mostra. A falha frequentemente não está em /login do www, e sim num admin antigo, numa API mobile ou num host de preview que a política inclui via wildcard.

**Quando se aplica.** No início de um programa cujo escopo lista domínios, wildcards ou múltiplos apps. Sempre depois de ler o que a política permite em enumeração e scanners.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme que enumeração de subdomínios e probing HTTP estão permitidos (muitos programas aceitam recon passiva e proíbem port scan agressivo). 2) Use fontes passivas (certificados públicos, arquivos do próprio programa) e, se permitido, resolva quais hosts respondem em HTTP(S). 3) Cruze cada host com o escopo antes de qualquer payload. 4) Anote tecnologia, autenticação e se há ambiente claramente de produção vs preview. 5) Só então escolha três fluxos para metodologia manual.

**Exemplo hipotético.** Hipótese: o wildcard cobre *.alvo.com. A enumeração passiva mostra billing.alvo.com e api-legacy.alvo.com. Você verifica o escopo e só então cria contas nesses hosts.

**Evidência e critério de sucesso.** Um inventário datado: host, se está no escopo, código de resposta à home (não como prova de bug) e notas de autenticação.

**Armadilha e falso positivo.** Comandos de enumeração não são autorização para varrer portas, fazer força bruta de DNS agressiva ou atacar hosts fora da lista. Intensidade excessiva pode ser tratada como DoS.

**Fonte no X.** [@gustavorobertux — 01/11/2026 — post](https://x.com/gustavorobertux/status/2117059973863690281)

*Resumo fiel do post:* No “Bug Bounty Tip #1/30”, o autor afirma que quem encontra mais bugs não é o mais rápido, e sim quem mapeia a superfície primeiro. Cita um ponto de partida com enumeração passiva de subdomínios e checagem de HTTP (o tweet corta no comando).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-013"></a>

### 013. Arquivos JavaScript são mapa de endpoints ocultos, papéis e resíduos de segredo

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** O front que você vê é um recorte. O JavaScript empacotado frequentemente contém rotas de administração, feature flags, hosts internos e, às vezes, credenciais esquecidas. Muitos IDORs e escaladas verticais começam com um path /internal/v2/export que nenhum menu mostra, mas que o bundle referencia.

**Quando se aplica.** Qualquer SPA, app React/Vue/Angular ou mobile híbrido cujo tráfego carregue bundles .js grandes. Depois de confirmar que baixar estáticos do alvo no escopo é aceitável (quase sempre é: é o que o browser faz).

**Como validar em alvo autorizado ou laboratório.** 1) No proxy, agrupe as respostas JS do host autorizado. 2) Extraia strings de URL, paths, verbs e nomes de papéis. 3) Busque key, secret, token, Authorization, firebase, stripe, admin, internal — mas trate cada achado como hipótese, não como “chave válida”. 4) Para cada endpoint novo, teste com a sua sessão de usuário comum, sem chutar senhas. 5) Segredos encontrados devem ser reportados pelo impacto (a chave funciona? em qual API? que dado acessa?) usando apenas o mínimo necessário, de preferência mascarando o valor no relatório se a política pedir.

**Exemplo hipotético.** Hipótese: o bundle menciona PUT /api/admin/users/{id}/role. Logado como usuário comum, você chama o endpoint com o id da sua segunda conta de teste e observa se o papel muda — isso já é evidência de escalada vertical.

**Evidência e critério de sucesso.** Trecho do JS (path), o request autenticado da sua conta e a resposta que demonstra autorização ausente ou um segredo que de fato autentica em um serviço no escopo.

**Armadilha e falso positivo.** Uma string que parece chave pode ser um identificador público, um token expirado ou um placeholder. Status 200 ao chamar o endpoint sem prova de dado sensível ou de privilégio não basta.

**Fonte no X.** [@gustavorobertux — 06/11/2026 — post](https://x.com/gustavorobertux/status/2118704958694633772)

*Resumo fiel do post:* No “Bug Bounty Tip #6/30”, o autor chama arquivos JS de mina de ouro e sugere extraí-los antes de clicar manualmente na aplicação, procurando por termos como api, key, token, secret e admin. Menciona chaves, endpoints ocultos e caminhos internos (o tweet corta no final).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-014"></a>

### 014. Revise JavaScript histórico no Wayback: segredos saem do bundle atual e permanecem no arquivo

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** O que foi removido do bundle atual pode continuar público em um snapshot arquivado. A autorização para ler arquivos históricos públicos geralmente existe (são dados já publicados), mas o uso da chave encontrada deve respeitar o escopo e o mínimo de prova. Times “rotacionam” um segredo no código novo e esquecem que o arquivo antigo segue acessível em arquivos da web ou em um path versionado.

**Quando se aplica.** Quando o app tem frontend estático antigo, múltiplos hashes de bundle, ou quando o JS atual parece limpo demais para o tamanho do produto.

**Como validar em alvo autorizado ou laboratório.** 1) A partir de URLs públicas do próprio alvo (Wayback, arquivos de CDN com hash antigo ainda servidos), localize config.js, env.js, settings.js, app.js. 2) Compare versões ao longo do tempo. 3) Extraia candidatos a segredo. 4) Valide com uma chamada mínima a um endpoint no escopo que não altere dados de terceiros — por exemplo, um GET da sua própria conta ou um endpoint de metadados inofensivo. 5) Se a chave for de terceiro (e-mail, pagamento), pare e leia a política: muitos programas excluem serviços de terceiros ou pedem divulgação sem uso.

**Exemplo hipotético.** Hipótese: o env.js de 2024 ainda está no Wayback com um token de mapa ou de analytics que autentica hoje. Você demonstra leitura de um recurso não sensível e reporta, mascarando a chave.

**Evidência e critério de sucesso.** URL histórica, trecho mascarado, e uma resposta que mostre que o segredo ainda é aceito. Sem isso, é só informação antiga.

**Armadilha e falso positivo.** Não varra a chave em dezenas de APIs externas. Não publique o segredo em texto aberto se a política pede redaction. Snapshot inexistente ou 404 não é finding.

**Fonte no X.** [@Swartz068 — 04/11/2026 — post](https://x.com/Swartz068/status/2117931096726016043)

*Resumo fiel do post:* No “Bug Bounty Tip #2: Old JS Secrets”, o autor descreve coletar URLs históricas no Wayback Machine, localizar arquivos como config.js, env.js e app.js, e comparar snapshots de anos diferentes, porque alguns contêm segredos e outros não.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-015"></a>

### 015. JWTs antigos em URLs arquivadas podem vazar identidade, papéis e PII

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** JWTs são só Base64url. Se um token foi parar em query string, fragmento ou referer e um arquivo público o guardou, o payload — mesmo com assinatura inválida hoje — pode conter PII ou um mapa de claims que o app ainda usa. Além da PII em si (elegível em alguns programas quando é dado real de usuário), o payload ensina nomes de claims (role, tenant, is_admin) para testes posteriores de manipulação — em tokens das suas próprias contas.

**Quando se aplica.** Apps que já colocaram tokens em URLs de convite, magic links, websockets ou deep links indexáveis.

**Como validar em alvo autorizado ou laboratório.** 1) No conjunto de URLs históricas do alvo, busque o padrão de JWT. 2) Decodifique só o payload localmente; não precisa “atacar” a assinatura para ler claims. 3) Avalie se há PII de terceiros: se houver, não espalhe, não tente impersonar essas contas e descreva o vazamento com redaction. 4) Se o token ainda for aceito, teste apenas contra recursos da conta à qual ele pertenceria se for a sua; se for de terceiro, interrompa o uso e reporte o vazamento. 5) Confira a política sobre information disclosure e dados de usuários reais.

**Exemplo hipotético.** Hipótese: um magic link de 2023 no Wayback contém um JWT com e-mail e role=user. Isso demonstra exposição histórica de PII. Usar esse token para navegar na conta de outra pessoa ultrapassaria o mínimo de evidência.

**Evidência e critério de sucesso.** URL arquivada, payload decodificado com campos mascarados, e — se aplicável — prova de que o token ainda autentica, limitada ao necessário.

**Armadilha e falso positivo.** Um JWT expirado com nome e e-mail pode ser informativo ou P2, conforme o programa e a sensibilidade. Decodificar não é bypass. Não invente que todo eyJ na URL é sessão válida.

**Fonte no X.** [@Swartz068 — 02/11/2026 — post](https://x.com/Swartz068/status/2117202589918114241)

*Resumo fiel do post:* O autor descreve um fluxo: coletar URLs do Wayback, filtrar strings que parecem JWT (prefixo eyJ), decodificar o payload e verificar se expõem e-mail, nome, ID de usuário, papéis ou outros dados pessoais.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-016"></a>

### 016. Source maps públicos devolvem o código-fonte original, comentários e às vezes segredos

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Source maps existem para debug. Em produção, um arquivo .map acessível sem autenticação entrega o TypeScript/JavaScript original, caminhos internos e, ocasionalmente, chaves deixadas em comentários. O código original acelera o restante da caça (sinks de XSS, endpoints, feature flags) e pode ser, por si, um disclosure se contiver segredos ou lógica proprietária sensível — a elegibilidade depende do programa.

**Quando se aplica.** Fronts modernos (webpack, Vite, Next) cujo JS minificado referencia sourceMappingURL ou aceita o sufixo .map.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique o bundle carregado pela aplicação no escopo. 2) Solicite o .map correspondente ou o URL indicado no comentário sourceMappingURL. 3) Se vier JSON com sources e sourcesContent, inspecione localmente por segredos e rotas. 4) Reporte o acesso não autenticado ao mapa e qualquer segredo validado com prova mínima. 5) Não publique o mapa inteiro no relatório se for grande — anexe trechos relevantes.

**Exemplo hipotético.** Hipótese: https://app.alvo.com/assets/index-ab12.js.map devolve o conteúdo de src/api/admin.ts com a rota /internal/refunds. Você usa essa rota só com suas contas para testar autorização.

**Evidência e critério de sucesso.** Request ao .map, recorte do JSON (sourcesContent) e, se houver segredo, validação mínima. HTTP 200 com HTML de SPA (fallback) não é source map.

**Armadilha e falso positivo.** Muitos programas consideram source map sem segredo como informativo. Não afirme “código-fonte completo roubado” se só há views públicas já inferíveis.

**Fonte no X.** [@yogsec — 12/10/2026 — post](https://x.com/yogsec/status/2109607261496578130)

*Resumo fiel do post:* O autor recomenda procurar bundles como /static/js/main.js e testar o sufixo .map. Se a resposta for JSON com sourcesContent, isso pode indicar source maps expostos, com vazamento do código original (o tweet corta ao listar o impacto).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-017"></a>

### 017. DNS pendente e serviços de nuvem abandonados abrem risco de subdomain takeover

**Categoria:** Reconhecimento e superfície

**Princípio e por que importa.** Se um CNAME (ou, em alguns casos, NS) aponta para um serviço onde o recurso nomeado não existe mais (página de “claim this app”, NoSuchBucket, 404 característico), um terceiro pode registrar esse recurso e passar a responder naquele hostname da organização. O hostname herda cookies de domínio pai em alguns casos, credibilidade de e-mail/OAuth e a confiança do usuário. É uma classe clássica de bounty — e também clássica de falso positivo.

**Quando se aplica.** Inventário de subdomínios no escopo que apontam para GitHub Pages, Heroku, S3, Azure, Shopify, Fastly e similares. Confirme se takeover está in-scope: muitos programas o excluem ou pagam só certos provedores.

**Como validar em alvo autorizado ou laboratório.** 1) Resolva o CNAME do subdomínio no escopo. 2) Visite o destino e identifique a fingerprint conhecida de “recurso não reclamado”. 3) Não “tome” o recurso em conta sua a menos que a política peça uma prova de posse controlada e segura — vários programas aceitam só a fingerprint + o registro DNS, sem takeover real. 4) Se a política exigir prova de controle, use uma página inócua (“security research, contact …”) e remova depois. 5) Nunca sirva payload malicioso no host reclamado.

**Exemplo hipotético.** Hipótese: old-blog.alvo.com é CNAME para algo.github.io e a página diz que o GitHub Pages não está configurado. Você reporta o registro e a fingerprint, sem publicar conteúdo no espaço.

**Evidência e critério de sucesso.** Query DNS, resposta característica do provedor e o trecho da política que cobre takeover. Sem fingerprint clara, não é takeover.

**Armadilha e falso positivo.** Um 404 genérico não basta. NXDOMAIN no próprio nome também não é takeover. Não tente “segurar” o subdomínio para negociar bounty.

**Fonte no X.** [@NitinGavhane_ — 02/11/2026 — post](https://x.com/NitinGavhane_/status/2117265718479855841)

*Resumo fiel do post:* No “Day 67/999”, o autor recomenda testar segurança de subdomínios e registros DNS abandonados, porque um serviço de nuvem desativado ou um DNS mal configurado pode criar risco de subdomain takeover.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

## Metodologia manual

<a id="dica-018"></a>

### 018. Desenhe o mapa do alvo: recon com método (e IA só como assistente disciplinado)

**Categoria:** Metodologia manual

**Princípio e por que importa.** Um mapa é um artefato: hosts, fluxos, papéis, objetos, estados e sinks. Ferramentas e IA ajudam a organizar o que você já coletou; elas não substituem a decisão de o que está autorizado e o que importa. Sem mapa, cada sessão recomeça do zero e a IA “acha” o mesmo XSS refletido que todo scanner acha. Com mapa, você vê que o objeto Pedido tem sete transições e só testou duas.

**Quando se aplica.** Depois da recon inicial e antes de explodir payloads. Também quando você usa agentes (incluindo fluxos com DSH) para organizar notas.

**Como validar em alvo autorizado ou laboratório.** 1) Crie um documento com: atores (você A, você B, papel privilegiado se a política fornecer), objetos (pedido, arquivo, convite) e ações. 2) Se usar IA, alimente-a com o que você coletou do alvo autorizado (JS, OpenAPI, notas), nunca com dados de terceiros. 3) Peça classificação e perguntas, não “me dê exploits”. 4) Valide cada hipótese manualmente no proxy. 5) Descarte skills/prompts que empurrem teste fora de escopo ou evasão de controles.

**Exemplo hipotético.** Hipótese: o agente organiza 40 endpoints extraídos do JS em grupos (ACL, auth, arquivo, URL fetch). Você escolhe o grupo ACL e testa com duas contas — a IA não envia os requests no seu lugar sem revisão.

**Evidência e critério de sucesso.** O mapa versionado e a ligação entre uma hipótese e um request que você de fato fez. Output de LLM sozinho não é evidência.

**Armadilha e falso positivo.** A política pode restringir IA ou automação. “Plain Claude plus free skills” não é autorização para o agente navegar o alvo de forma autônoma se o programa proíbe bots.

**Fonte no X.** [@dd_pwnd — 04/11/2026 — post](https://x.com/dd_pwnd/status/2117975443118707167)

*Resumo fiel do post:* O autor diz que a maioria dos hunters se perde porque nunca “desenhou o mapa”. Sugere usar IA na recon, desde que haja habilidade real por trás; menciona que um modelo genérico com algumas skills livres pode funcionar, que é preciso testá-las e ficar com o que serve à pesquisa, e então ir fundo (o tweet corta).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-019"></a>

### 019. Depois do mapa, separe endpoints em pilhas de teste (ACL, auth, arquivo, SSRF)

**Categoria:** Metodologia manual

**Princípio e por que importa.** A classificação antecipa a pergunta certa. Um endpoint “inocente” de exportação pode ser, ao mesmo tempo, um problema de ACL (qual ID) e de arquivo (qual path). Quem testa tudo como se fosse XSS espalha payloads e perde o IDOR óbvio. A pilha reduz a carga cognitiva e equilibra as classes — evitando passar o dia só em recon.

**Quando se aplica.** Após coletar rotas do proxy, do JS e da documentação. Revise a classificação quando aparecer um fluxo novo.

**Como validar em alvo autorizado ou laboratório.** 1) Para cada rota, marque as pilhas aplicáveis (pode ser mais de uma). 2) Na pilha ACL, prepare duas contas e uma lista de IDs seus. 3) Na pilha auth, use apenas as suas contas e evite força bruta se a política limitar. 4) Na pilha arquivo, use arquivos seus, inofensivos. 5) Na pilha SSRF, use um colaborador que você controla ou destinos explícitos de laboratório — nunca metadados de nuvem de terceiros nem varredura interna ampla.

**Exemplo hipotético.** Hipótese: POST /hooks?url= cai na pilha SSRF; GET /hooks/{id} cai também na pilha ACL. Você testa as duas perguntas em separado, com evidências distintas.

**Evidência e critério de sucesso.** Uma planilha simples (rota, pilha, tesado? resultado) já basta para não se perder e para redigir o relatório depois.

**Armadilha e falso positivo.** Classificação não é finding. Não reporte “este endpoint parece SSRF-shaped” sem demonstrar que o servidor de fato busca o destino.

**Fonte no X.** [@dd_pwnd — 05/11/2026 — post](https://x.com/dd_pwnd/status/2118349374904230215)

*Resumo fiel do post:* No “Bug bounty tip, part 3”, o autor diz que desenhar o mapa não basta: é preciso agrupá-lo. Propõe pilhas: endpoint que recebe ID de objeto (controle de acesso); login/reset/token/MFA (autenticação); upload/download/filename (arquivos); e o que busca URL em seu nome (formato SSRF). O tweet corta ao nomear essa última pilha.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-020"></a>

### 020. Pare de varrer dezenas de programas; pesquise um alvo com profundidade

**Categoria:** Metodologia manual

**Princípio e por que importa.** A saturação por automação torna achados “de scanner” estatisticamente duplicados. A vantagem restante está em entender um produto: papéis, estados, exceções e integrações. Spray-and-pray com nuclei/IA em cem alvos gera os mesmos informativos e os mesmos IDORs óbvios. Profundidade produz lógica de negócio e cadeias.

**Quando se aplica.** Quando sua rotina atual é “abrir programa novo toda noite” ou deixar um agente varrer wordlists em massa.

**Como validar em alvo autorizado ou laboratório.** 1) Escolha um programa (dica 001) e bloqueie tempo contínuo nele. 2) Construa o mapa (dicas 018–019). 3) Se usar automação, limite-a ao que a política permite e ao host autorizado, com rate baixo. 4) Reserve a maior parte do tempo para o proxy e para as suas duas contas. 5) Resista a abrir outro programa só porque o dia não rendeu um envio.

**Exemplo hipotético.** Hipótese: em vez de nuclei em 80 wildcards, você passa três noites no fluxo de reembolso de um único SaaS e descobre uma transição de estado ilegal nas suas próprias faturas.

**Evidência e critério de sucesso.** Notas profundas de um produto (fluxos, IDs, papéis) pesam mais do que um diretório de outputs de scanner.

**Armadilha e falso positivo.** Isso não significa ignorar um achado claro. Significa não substituir pesquisa por volume. Automação autorizada e cuidadosa ainda tem lugar na recon inicial.

**Fonte no X.** [@dd_pwnd — 03/11/2026 — post](https://x.com/dd_pwnd/status/2117729336606237104)

*Resumo fiel do post:* O autor resume: pare de escanear programas e comece a pesquisar um. Observa que agora todos têm algum “hackbot”; se a sua IA encontrou algo, alguém com mais tokens provavelmente encontrou antes — e isso vira duplicata. A recomendação é fazer recon bem-feita e ir fundo, em vez de rodar IA em centenas de alvos (o tweet corta).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-021"></a>

### 021. Antes de cutucar um endpoint, responda o que ele deveria fazer, quem pode e o que cada parâmetro significa

**Categoria:** Metodologia manual

**Princípio e por que importa.** Um request sem modelo mental é fuzzing cego. O modelo mental transforma cada parâmetro num experimento: identidade, objeto, estado, quantia, destino, formato. A triagem reconhece de longe o relatório de quem entendeu o recurso (“o destinatário do convite não pode promover a si mesmo após aceitar”) versus o de quem só trocou id=1 por id=2 em tudo.

**Quando se aplica.** Ao focar qualquer rota autenticada, especialmente mutações (POST/PUT/PATCH/DELETE) e resolvers GraphQL.

**Como validar em alvo autorizado ou laboratório.** 1) Escreva a frase de propósito do endpoint com suas palavras. 2) Liste o ator previsto e o ator proibido (suas duas contas). 3) Extraia parâmetros visíveis e os do JSON. 4) Para cada um, anote o tipo esperado e uma substituição ética (outro ID seu, outro estado, valor negativo, lista vazia). 5) Execute uma mudança de cada vez e observe autorização, validação e efeito persistente.

**Exemplo hipotético.** Hipótese: POST /teams/{tid}/invites {email, role}. Perguntas: posso convidar para o time do usuário B? posso passar role=owner? o e-mail pode ser o meu já membro? Cada resposta negativa ou positiva vira um teste separado.

**Evidência e critério de sucesso.** Notas das perguntas + requests que isolam uma variável. Se tudo muda ao mesmo tempo, você não saberá a causa.

**Armadilha e falso positivo.** “O que poderia ser trocado” não inclui payloads destrutivos (apagar o tenant inteiro, spam de e-mails a terceiros) nem evasão de WAF.

**Fonte no X.** [@dd_pwnd — 07/11/2026 — post](https://x.com/dd_pwnd/status/2119069014936744153)

*Resumo fiel do post:* No “Bug bounty tip, part 4”, o autor distingue: duplicatas vêm de testar; dinheiro (aqui no sentido de achado de qualidade) vem de entender. Propõe escolher um endpoint e, antes de explorá-lo, responder: o que deveria fazer, quem tem permissão, quais parâmetros aceita e pelo que cada um poderia ser trocado, e o que acontece se… (o tweet corta na última pergunta).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-022"></a>

### 022. Teste sempre a API por trás da interface: o front esconde IDORs que o request ainda aceita

**Categoria:** Metodologia manual

**Princípio e por que importa.** Controles de interface (botão ausente, dropdown filtrado, React router) não são autorização. O servidor precisa recusar o request direto com a sessão do usuário sem privilégio. É a origem da maior parte dos IDORs modernos: o app móvel ou o SPA simplesmente não mostra o recurso, mas GET /api/invoices/{id} devolve o JSON completo.

**Quando se aplica.** Qualquer ação que a UI restrinja por papel, plano ou posse: ver fatura, editar membro, baixar anexo, cancelar pedido.

**Como validar em alvo autorizado ou laboratório.** 1) Realize a ação permitida na UI com o usuário A e capture o request. 2) Repita com o usuário B para obter um ID dele (recurso que B criou). 3) No proxy, reenvie o request de A trocando só o ID do objeto para o de B. 4) Compare corpo, não só o status. 5) Teste também o verbo de escrita (PUT/DELETE) se a leitura for bloqueada.

**Exemplo hipotético.** Hipótese: a UI de A não lista a fatura de B. O GET /api/invoices/B-id com o cookie de A devolve o JSON com valor e endereço de B. Isso é IDOR de leitura entre as suas duas contas.

**Evidência e critério de sucesso.** Dois tokens/cookies, o mesmo path, IDs diferentes e um campo que só deveria ser visível ao dono. 403/404 consistentes em todos os verbos indicam controle correto.

**Armadilha e falso positivo.** Um 200 com mensagem genérica (“invoice not found”) não é bypass. Um 200 com o objeto completo é. Não use IDs de terceiros reais.

**Fonte no X.** [@ptestsec — 30/10/2026 — post](https://x.com/ptestsec/status/2116267347392753736)

*Resumo fiel do post:* O autor aconselha testar sempre a API por trás da UI e trocar IDs nos requests, porque o front frequentemente esconde falhas de controle de acesso (IDOR).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-024"></a>

### 024. Aprofundar-se em uma classe de vulnerabilidade ajuda a achá-la em lugares menos óbvios

**Categoria:** Metodologia manual

**Princípio e por que importa.** Especialização não é monotonia: é um olho treinado. Quem vive IDOR começa a vê-lo em jobs assíncronos, exports e IDs aninhados, não só em /user?id=. Duplicatas demais no endpoint clássico sugerem que você está no padrão certo, porém no lugar saturado. A mesma classe, noutro canto do mapa, diferencia o relatório.

**Quando se aplica.** Quando seus válidos (e suas duplicatas) se concentram numa família (por exemplo access control) e você quer sair do “ID na URL”.

**Como validar em alvo autorizado ou laboratório.** 1) Escolha uma classe alinhada ao alvo (BAC/IDOR em SaaS; lógica em e-commerce; OAuth em produtos com SSO). 2) Monte um checklist próprio dessa classe (as fichas deste guia ajudam). 3) Percorra o mapa procurando a classe em sinks não óbvios: webhooks, GraphQL, mobile, PDFs, filas. 4) Continue lendo reports divulgados só dessa família.

**Exemplo hipotético.** Hipótese: você já achou (e tomou duplicata em) IDOR de perfil. Em vez de partir para XSS aleatório, você aplica o mesmo raciocínio ao export CSV assíncrono e encontra a mesma falha com impacto maior.

**Evidência e critério de sucesso.** Série de notas “mesma classe, outro sink”, com PoCs independentes. Não force a classe onde ela não existe.

**Armadilha e falso positivo.** Especialização não justifica ignorar um bug óbvio de outra família que apareceu na sua cara. Também não transforma toda exposição em IDOR.

**Fonte no X.** [@dk4trin — 02/11/2026 — post](https://x.com/dk4trin/status/2117277463373873581)

*Resumo fiel do post:* Respondendo a alguém preso em duplicatas, o autor observa que um duplicata válido já indica caminho certo, e que especializar-se em um tipo de vulnerabilidade às vezes ajuda a encontrá-la mais vezes e em lugares diferentes ou menos óbvios.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

## Auth, authZ e IDOR

<a id="dica-025"></a>

### 025. IDOR clássico: trocar o identificador do objeto e ler o recurso de outra conta sua

**Categoria:** Auth, authZ e IDOR

**Princípio e por que importa.** Se o servidor identifica o objeto só pelo parâmetro que o cliente envia e não verifica se a sessão autenticada é dona (ou membro autorizado) desse objeto, há referência direta insegura. É frequente, ensinável e de impacto claro (dado de outro usuário). Por isso também é bem compreendida pela triagem — desde que a evidência seja entre contas suas.

**Quando se aplica.** Qualquer URL, corpo JSON, header ou rota GraphQL que carregue id, uuid, order, doc, user, account, file, report.

**Como validar em alvo autorizado ou laboratório.** 1) Crie o recurso com o usuário A e anote o ID. 2) Crie recurso equivalente com o usuário B. 3) Autenticado como A, solicite o ID de B. 4) Avalie leitura, edição e exclusão em separado (a exclusão só em recurso seu de teste, nunca em dado alheio real). 5) Repita com IDs não sequenciais se o app os usar.

**Exemplo hipotético.** Hipótese: A acessa /invoice?id=1001 (sua fatura). Com a mesma sessão, /invoice?id=1002 devolve a fatura criada por B, com valor e endereço. Você captura as duas respostas e para ali.

**Evidência e critério de sucesso.** Dois recursos criados por você, duas sessões, e o corpo que prova a posse cruzada. Não basta 200 OK com uma página vazia ou um template genérico.

**Armadilha e falso positivo.** Recursos realmente públicos (perfil aberto, link de compartilhamento intencional) não são IDOR. Confirme se a UI apresenta o item como privado.

**Fonte no X.** [@Dave_Joe_9377 — 13/10/2026 — post](https://x.com/Dave_Joe_9377/status/2110068056974336448)

*Resumo fiel do post:* O autor explica IDOR em poucos segundos: abrir /invoice?id=1001, mudar para 1002 e ver a fatura de outra pessoa. Classifica a falha como uma das mais comuns e melhor pagas em bug bounty — sem detalhar valores.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-026"></a>

### 026. Além de ler: pergunte se você também consegue alterar ou apagar o objeto de outra conta

**Categoria:** Auth, authZ e IDOR

**Princípio e por que importa.** Autorização de leitura e de escrita são controles diferentes. Um GET pode estar correto e o PUT/DELETE no mesmo objeto, não. O impacto de integridade (alterar a fatura de B) costuma superar o de confidencialidade limitada. Muitos hunters param no GET. A triagem, e o negócio, se importam especialmente quando o usuário A consegue mudar estado, preço interno, endereço ou pertinência do recurso de B.

**Quando se aplica.** Depois de um teste de leitura, positivo ou negativo, no mesmo objeto. Também quando a UI não oferece botão de editar — o verbo ainda pode existir.

**Como validar em alvo autorizado ou laboratório.** 1) Com o usuário A, capture um PUT/PATCH/DELETE legítimo no recurso de A. 2) Troque apenas o ID para um recurso criado por B. 3) Use um campo inofensivo e reversível (um apelido, uma nota) — nunca destrua dados que você não possa restaurar. 4) Confirme o efeito autenticado como B. 5) Reverta a alteração.

**Exemplo hipotético.** Hipótese: GET /orders/B-id é 403, mas PATCH /orders/B-id {"note":"teste-autorizado"} com a sessão de A persiste, e B vê a nota. Isso é IDOR de escrita, mesmo sem leitura.

**Evidência e critério de sucesso.** Request de mutação, resposta, e a visualização posterior na conta B. Depois, evidência da limpeza (note removida).

**Armadilha e falso positivo.** Não teste DELETE em cadeia contra objetos que não sejam seus. Um 200 em DELETE de objeto inexistente não prova bypass.

**Fonte no X.** [@gustavorobertux — 02/11/2026 — post](https://x.com/gustavorobertux/status/2117255409258176818)

*Resumo fiel do post:* No “Bug Bounty Tip #2/30”, o autor lembra que IDOR segue comum em 2026 e propõe duas perguntas sempre que houver ID numérico em URL ou corpo: se é possível acessar o recurso de outro usuário trocando o ID, e se é possível modificá-lo ou apagá-lo.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-027"></a>

### 027. Teste escalada vertical, não só horizontal: chame endpoints de admin com token de usuário comum

**Categoria:** Auth, authZ e IDOR

**Princípio e por que importa.** Horizontal é A ler B no mesmo papel. Vertical é um papel inferior exercer função de um papel superior (listar todos os usuários, emitir reembolso, alterar feature flags). O impacto muda de “um colega vê minha fatura” para “qualquer conta vira console”. É uma das razões pelas quais vale minerar JS (dica 013).

**Quando se aplica.** Quando o JS, o OpenAPI ou um app mobile mencionam rotas /admin, /internal, /staff, ou ações como impersonate, refund, verify.

**Como validar em alvo autorizado ou laboratório.** 1) Extraia rotas potencialmente privilegiadas. 2) Com um usuário comum seu, chame-as sem alterar o token (não tente “virar admin” por outro meio ainda). 3) Se a política oferecer conta de papéis diferentes, compare as respostas. 4) Em programas sem conta admin, um 200 com dados globais (lista de todos os tenants) já demonstra verticalidade — sem tentar modificar configurações globais destrutivas. 5) Não force senhas de painel.

**Exemplo hipotético.** Hipótese: o JS cita GET /api/admin/users. Seu usuário comum recebe a listagem paginada de e-mails da instância de teste. Você reporta a leitura; não tenta desativar outros tenants.

**Evidência e critério de sucesso.** Token de papel baixo, endpoint privilegiado, corpo com dado que esse papel não deveria ver. Um 403 genérico em todas as rotas admin indica controle presente.

**Armadilha e falso positivo.** Ambientes em que qualquer usuário autenticado realmente deve listar membros do mesmo workspace pequeno não são vertical privilege escalation. Contextualize o papel.

**Fonte no X.** [@gustavorobertux — 05/11/2026 — post](https://x.com/gustavorobertux/status/2118342583411769617)

*Resumo fiel do post:* No “Bug Bounty Tip #5/30”, o autor lembra que Broken Access Control lidera o OWASP e pede para não testar apenas escalada horizontal (usuário → usuário). Orienta a entrar como usuário comum, obter um endpoint administrativo a partir de JS ou docs da API, e chamá-lo com o token desse usuário (o tweet corta em “Apps”).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-028"></a>

### 028. UUIDs não são autorização: troque o identificador “opaco” entre as suas contas

**Categoria:** Auth, authZ e IDOR

**Princípio e por que importa.** Opacidade do identificador (UUID v4, hash) dificulta enumeração, mas não prova que o servidor checa posse. Se você já conhece o UUID — porque o criou, porque vazou, porque veio num e-mail — a referência direta continua possível. Muitos times tratam “migramos para UUID” como correção de IDOR. A correção real é a consulta com filtro de dono (WHERE id=? AND user_id=session).

**Quando se aplica.** APIs que trocaram IDs numéricos por UUID em pedidos, arquivos, shares e webhooks.

**Como validar em alvo autorizado ou laboratório.** 1) Crie um documento com A e outro com B; copie os UUIDs das respostas. 2) Reenvie o GET/PUT de A com o UUID de B. 3) Se falhar, tente o UUID em outro parâmetro (document_id vs file_id) ou no corpo JSON. 4) Não tente varrer o espaço UUID (é inviável e parece abuso). 5) Se o UUID de B vazou por outro canal (export, e-mail seu de convite), documente a cadeia.

**Exemplo hipotético.** Hipótese: GET /documents/550e8400-... de B, chamado com a sessão de A, devolve o PDF de B. A enumeração cega seria impossível; o IDOR existe mesmo assim porque o ID vazou no fluxo normal (lista compartilhada, e-mail, GraphQL).

**Evidência e critério de sucesso.** Dois UUIDs obtidos legitimamente das suas contas e a resposta cruzada. Não invente que “UUID é previsível” se você não demonstrou predição.

**Armadilha e falso positivo.** Link no formato /shared/{token} pode ser um recurso intencionalmente possuído por quem tem o segredo. Distinga share token de ID de objeto privado.

**Fonte no X.** [@yogsec — 04/11/2026 — post](https://x.com/yogsec/status/2117867114912747823)

*Resumo fiel do post:* O autor recomenda procurar endpoints de pedidos, faturas e documentos que usam UUID ou hashes e verificar se esses IDs são validados contra o usuário da sessão. O teste proposto é trocar o UUID pelo de outro usuário; dados dele na resposta indicariam IDOR.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-029"></a>

### 029. UUIDs vazam em canais laterais — e às vezes o sistema ainda aceita ID sequencial antigo

**Categoria:** Auth, authZ e IDOR

**Princípio e por que importa.** Há duas falhas que se complementam: (1) o identificador “secreto” é vazado em lugares que o usuário B não controla; (2) a API ainda honra o id numérico legado. Qualquer uma das duas reabre o IDOR que o UUID deveria ter fechado. Times corrigem a URL pública e esquecem o CSV de exportação, a mensagem de erro ou o endpoint v1.

**Quando se aplica.** Depois que a troca direta de UUID “não autorizado” falhou, ou quando você vê IDs em e-mails transacionais das suas próprias contas.

**Como validar em alvo autorizado ou laboratório.** 1) Com B, gere um export, um PDF, um convite ou um erro GraphQL e colete os identificadores presentes. 2) Com A, use esse UUID no endpoint privilegiado. 3) Em paralelo, teste o mesmo recurso com /v1/orders/123 se o JSON ainda expõe numeric_id. 4) Use apenas artefatos das suas contas. 5) Reporte a cadeia: onde vazou + o que o endpoint fez com o valor.

**Exemplo hipotético.** Hipótese: o e-mail “sua fatura #42” de B contém o UUID. A não conseguiria adivinhá-lo, mas o anexo de um export de time mal autorizado o entrega. Alternativa: /api/v2/orders/{uuid} é seguro, /api/v1/orders/{n} não é.

**Evidência e critério de sucesso.** O artefato de vazamento (e-mail/export seu) e o request subsequente. Sem o vazamento, não afirme que o UUID é secreto porém quebrado.

**Armadilha e falso positivo.** Referer contendo ID em um recurso público pode ser esperado. Avalie se um terceiro não autenticado de fato o alcança.

**Fonte no X.** [@yogsec — 08/11/2026 — post](https://x.com/yogsec/status/2119390647421718569)

*Resumo fiel do post:* O autor descreve BOLA via vazamento de UUID/GUID em e-mails, exports, PDFs, logs, erros GraphQL, webhooks, headers Referer ou links compartilhados, e sugere colher o UUID da vítima nesses canais e reapresentá-lo autenticado (o tweet também menciona um “sequential ID fallback”).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-031"></a>

### 031. Troque o método HTTP: o GET pode checar posse e o PUT/PATCH/DELETE pular essa checagem

**Categoria:** Auth, authZ e IDOR

**Princípio e por que importa.** Frameworks às vezes aplicam um authorizer no endpoint de leitura e reutilizam o mesmo path para escrita com outro verbo, ligado a outro handler menos protegido. A UI nunca dispara DELETE direto; um proxy sim. É um teste barato e frequentemente esquecido.

**Quando se aplica.** Endpoints REST com o mesmo path servindo vários verbos; APIs geradas por convenção (Rails, Spring, Express) e gateways que roteiam por método.

**Como validar em alvo autorizado ou laboratório.** 1) Capture um GET autorizado ao objeto de A. 2) Reenvie como OPTIONS/HEAD para ver o que o servidor declara, e como PUT/PATCH/DELETE com corpo mínimo. 3) Repita o verbo bem-sucedido contra o objeto de B. 4) Se DELETE funcionar, use-o só em objeto seu criado para o teste. 5) Anote também se um POST no mesmo path cria recurso em nome de outro user_id.

**Exemplo hipotético.** Hipótese: GET /api/documents/88 com A mostra só o documento de A (ou 403 no de B), mas DELETE /api/documents/88-de-B com A remove o arquivo de teste de B.

**Evidência e critério de sucesso.** O GET que parece seguro, o verbo alternativo, e o efeito persistente. Um 405 Method Not Allowed em todos os verbos extras indica que não há handler.

**Armadilha e falso positivo.** Alguns POST duplicados disparam efeitos colaterais (e-mails). Prefira campos sem notificação. Não faça flood de verbos como se fosse fuzz de DoS.

**Fonte no X.** [@yogsec — 07/11/2026 — post](https://x.com/yogsec/status/2118996003676414169)

*Resumo fiel do post:* O autor descreve BOLA por troca de método: endpoints em que GET é corretamente autorizado, mas PUT, PATCH, DELETE ou POST podem pular a checagem no objeto, por exemplo /api/users/{id} ou /api/orders/{id}. Sugere capturar um GET e alterar o verbo (o tweet corta).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-032"></a>

### 032. IDs aninhados: um org_id válido seu não deveria abrir o user_id de outra organização

**Categoria:** Auth, authZ e IDOR

**Princípio e por que importa.** APIs hierárquicas precisam autorizar os dois níveis: pertinência ao pai e posse/papel sobre o filho. Validar só o org_id da sessão (ou só o user_id) deixa um furo. SaaS multi-tenant é o cenário típico de bounty atual. A falha atravessa o isolamento entre organizações — impacto alto e fácil de explicar.

**Quando se aplica.** Rotas com dois ou mais IDs: org/team/project/user, folder/file, campaign/recipient.

**Como validar em alvo autorizado ou laboratório.** 1) Crie a org A (usuário A) e a org B (usuário B), cada uma com um membro ou recurso filho. 2) Chame /orgs/{orgA}/users/{userB}. 3) Chame /orgs/{orgB}/users/{userB} com o token de A (pai alheio + filho alheio). 4) Chame /orgs/{orgB}/users/{userA}. 5) Compare qual par vaza. Não convide usuários reais de terceiros.

**Exemplo hipotético.** Hipótese: A permanece em sua org, mas GET /orgs/ORG_A/invoices/INV_DE_B devolve a fatura porque o servidor checa apenas se A pertence a ORG_A e ignora o dono da invoice.

**Evidência e critério de sucesso.** Os quatro cruzamentos possíveis (matriz 2x2) e qual deles quebra. Isso mostra à triagem que você isolou a condição.

**Armadilha e falso positivo.** Se A e B foram convidados à mesma org de teste, não há isolamento esperado. Use organizações distintas.

**Fonte no X.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118423296668815477)

*Resumo fiel do post:* O autor descreve BOLA por confusão de IDs aninhados em rotas como /api/orgs/{org_id}/users/{user_id} ou query team_id + member_id. O teste é manter o org_id válido do tester e trocar o user_id filho, além de testar pares desalinhados (seu pai + filho da vítima, e o inverso).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-033"></a>

### 033. Mass assignment: campos como role, isAdmin ou verified não deveriam ser aceitos do cliente

**Categoria:** Auth, authZ e IDOR

**Princípio e por que importa.** Mass assignment (ou over-posting) ocorre quando o backend vincula o JSON inteiro ao modelo interno, incluindo atributos privilegiados que a UI nunca envia. Um único campo persistido (role, plan, balance, verified) vira escalada de privilégio ou bypass de verificação, sem precisar de senha de admin.

**Quando se aplica.** POST/PUT/PATCH de cadastro, perfil, onboarding e preferências; também parâmetros ocultos em formulários multipart.

**Como validar em alvo autorizado ou laboratório.** 1) Compare o JSON que a UI envia com o JSON que a API devolve (campos extras no response são candidatos). 2) Reenvie o update da sua conta A incluindo um campo privilegiado de cada vez (isAdmin, role, verified, credits). 3) Relia o perfil e tente uma ação que o novo papel desbloquearia. 4) Não atribua papel de admin a contas de terceiros. 5) Reverta o campo se a plataforma permitir.

**Exemplo hipotético.** Hipótese: PATCH /me {"displayName":"A","isAdmin":true} faz o GET /me posterior devolver isAdmin:true e libera GET /admin/metrics para a conta A.

**Evidência e critério de sucesso.** Request original, request modificado, response persistente e uma ação privilegiada bem-sucedida. Persistência no JSON sem efeito real pode ser só um eco — reporte com cautela.

**Armadilha e falso positivo.** O servidor pode ecoar o campo no response sem honrá-lo na autorização. Só há bug se o privilégio ou o estado de negócio de fato mudar.

**Fonte no X.** [@yogsec — 31/10/2026 — post](https://x.com/yogsec/status/2116465800643317884)

*Resumo fiel do post:* O autor recomenda observar updates de perfil, signup e APIs JSON que exponham no response campos como role, isAdmin ou verified, e testar adicionando role=admin ou isAdmin=true para ver se o campo persiste.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-034"></a>

### 034. Funcionalidades de troca de papel exigem autorização no servidor, não só na tela de admin

**Categoria:** Auth, authZ e IDOR

**Princípio e por que importa.** Qualquer endpoint que altere role, permission, scope ou group membership é um controle crítico. A UI de “somente owners veem esta tela” é irrelevante se o POST aceita o token de um member. É o caminho mais curto para vertical privilege escalation em SaaS: o próprio produto oferece a engrenagem; falta o cadeado.

**Quando se aplica.** Convites, páginas de time, SCIM, webhooks de provisionamento e APIs /roles, /permissions, /members/{id}.

**Como validar em alvo autorizado ou laboratório.** 1) Como owner da sua org de teste, capture o request que promove um membro. 2) Como member (segunda conta na mesma org), reenvie esse request tentando promover a si mesmo ou a um terceiro de teste. 3) Tente também atribuir um papel que a UI não lista (owner, billing_admin). 4) Confirme o efeito relogando. 5) Desfaça os papéis.

**Exemplo hipotético.** Hipótese: POST /teams/T1/members/ME {"role":"owner"} executado por um member comum sucede, e a conta passa a ver faturamento.

**Evidência e critério de sucesso.** Dois papéis documentados antes e depois, o request e a nova capacidade. Sem mudança de capacidade, o campo role no JSON pode ser cosmético.

**Armadilha e falso positivo.** Em orgs de um usuário só, não há segundo papel para comparar. Crie o membro extra. Não tente promover contas que não sejam suas.

**Fonte no X.** [@NitinGavhane_ — 23/10/2026 — post](https://x.com/NitinGavhane_/status/2113538336346276122)

*Resumo fiel do post:* No “Day 60/999”, o autor recomenda testar escalada de privilégio por mudanças de papel e permissão, observando que aplicações frequentemente expõem gestão de papéis que exige autorização estrita no servidor.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-035"></a>

### 035. Login válido não garante que todo endpoint da API exija autenticação

**Categoria:** Auth, authZ e IDOR

**Princípio e por que importa.** Gateways, versões antigas e rotas de “health” mal classificadas às vezes entregam dados de negócio sem cookie, sem Bearer e sem chave. A inconsistência entre /api/v2 (protegido) e /api/v1 ou /internal (aberto) é o achado. Um único endpoint esquecido anula o investimento em SSO e MFA do restante do produto.

**Quando se aplica.** Ao descobrir rotas alternativas (v1, mobile, export, webhooks, grafo). Também após trocar o header Authorization por vazio ou por um token lixo.

**Como validar em alvo autorizado ou laboratório.** 1) Pegue um GET autenticado que devolva dado da sua conta. 2) Reenvie sem cookie/Authorization. 3) Reenvie com token expirado ou de outra conta sua. 4) Repita em cada versão da rota. 5) Se responder 200 com o mesmo JSON sem credencial, você tem broken authentication — ainda assim, só use dados seus.

**Exemplo hipotético.** Hipótese: GET /api/v2/me exige Bearer, mas GET /api/v1/users/ME_ID devolve e-mail e telefone sem nenhum header.

**Evidência e critério de sucesso.** Os dois requests lado a lado. 200 com {"error":"unauthorized"} não é falha. 401/403 consistentes são o comportamento esperado.

**Armadilha e falso positivo.** Endpoints propositalmente públicos (catálogo, status) não exigem auth. Não reporte /health ou assets estáticos sem dado sensível.

**Fonte no X.** [@NitinGavhane_ — 21/10/2026 — post](https://x.com/NitinGavhane_/status/2112752534960103648)

*Resumo fiel do post:* No “Day 58/999”, o autor recomenda testar a consistência da autenticação na API: um login válido não garante que cada endpoint exija autenticação corretamente.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-036"></a>

### 036. Jobs assíncronos (export, PDF, processamento) podem ignorar a autorização do pedido original

**Categoria:** Auth, authZ e IDOR

**Princípio e por que importa.** O request síncrono pode checar papéis; o worker que gera o arquivo horas depois pode receber só um job_id e um object_id, sem o contexto do usuário. Se o status ou o download não revalidam posse, há uma janela de IDOR temporal. Exports e PDFs concentram PII. São menos testados porque o resultado não vem na mesma resposta HTTP.

**Quando se aplica.** Qualquer “estamos preparando seu relatório, você receberá um link”, fila, /jobs/{id}, /exports/{id}, webhooks de “ready”.

**Como validar em alvo autorizado ou laboratório.** 1) Como A, dispare um export de um recurso seu e anote job_id. 2) Como B, consulte /jobs/{job_id} e tente o download. 3) Como A, dispare um job apontando para o object_id de B. 4) Após A perder permissão (sair do time), veja se o job ainda conclui e se o link permanece válido além do razoável. 5) Não aponte jobs para dados de terceiros reais.

**Exemplo hipotético.** Hipótese: A inicia GET /reports/99/export. B, conhecendo o job_id (sequencial), baixa o CSV de A em /exports/job-id/download.

**Evidência e critério de sucesso.** Timeline (início, status, download) com as duas sessões. Um link assinado de curta duração acessível só com o segredo do e-mail de A pode ser o desenho esperado — avalie se B consegue obtê-lo sem o e-mail.

**Armadilha e falso positivo.** Alguns jobs são deliberadamente recuperáveis por quem tem o link secreto (capability URL). Distinga isso de um ID enumerável.

**Fonte no X.** [@NitinGavhane_ — 10/10/2026 — post](https://x.com/NitinGavhane_/status/2108805256562036789)

*Resumo fiel do post:* No “Day 47/999”, o autor recomenda testar jobs assíncronos da API quanto a falhas de autorização, porque tarefas em segundo plano podem continuar após mudança de sessão ou de permissão. Cita geração de relatórios, processamento de arquivos, exports agendados e status do job (o tweet corta).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-037"></a>

### 037. Operações em lote podem aplicar autorização só no primeiro ID da lista

**Categoria:** Auth, authZ e IDOR

**Princípio e por que importa.** Handlers de bulk às vezes autorizam o ator uma vez e em seguida iteram os IDs sem rechecar posse. O primeiro ID (seu) mascara os seguintes (de B). O impacto multiplica: um request altera dezenas de objetos. Scanners raramente montam listas mistas de IDs.

**Quando se aplica.** Endpoints /bulk, /batch, arrays ids[], GraphQL com várias mutations, “selecionar todos” na UI.

**Como validar em alvo autorizado ou laboratório.** 1) Capture um bulk legítimo com dois IDs do usuário A. 2) Substitua o segundo ID por um recurso de B. 3) Envie e verifique o efeito em ambos. 4) Teste também um array só com IDs de B. 5) Use ações reversíveis (arquivar/desarquivar), não wipe.

**Exemplo hipotético.** Hipótese: POST /messages/archive {"ids":["msgA","msgB"]} com a sessão de A arquiva a mensagem de teste de B junto com a de A.

**Evidência e critério de sucesso.** O array enviado, o estado antes/depois nos dois objetos e a limpeza. Se o servidor ignora IDs alheios silenciosamente, o controle existe (talvez sem mensagem clara — isso não é necessariamente bug).

**Armadilha e falso positivo.** Um 200 com “partial success” que lista o ID de B como forbidden é comportamento correto. Leia o corpo, não só o status.

**Fonte no X.** [@NitinGavhane_ — 09/10/2026 — post](https://x.com/NitinGavhane_/status/2108524449041662370)

*Resumo fiel do post:* No “Day 46/999”, o autor recomenda testar operações em lote (bulk) da API, porque um único request pode atualizar ou apagar vários objetos e abrir falhas de controle de acesso. Cita updates em massa, exclusão múltipla e mudanças de status em lote (o tweet corta).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-038"></a>

### 038. Soft-delete e restore: o registro “apagado” pode continuar acessível ou restaurável por outra conta

**Categoria:** Auth, authZ e IDOR

**Princípio e por que importa.** Soft-delete marca deleted_at mas mantém a linha. Se GET por ID ou POST /restore não revalida o dono (ou revalida só o papel admin na UI), um usuário pode ler lixo, restaurar o objeto de B ou recuperar dado que B quis remover. O usuário acredita ter apagado PII. Restaurar ou ler o registro quebra essa expectativa e pode ter implicações de privacidade.

**Quando se aplica.** Lixeiras, “desfazer exclusão”, APIs /trash, /restore, e GETs que passam a devolver 404 “soft” com corpo ainda preenchido.

**Como validar em alvo autorizado ou laboratório.** 1) Como B, crie e em seguida “apague” um recurso. 2) Como A, tente GET no mesmo ID e POST /restore. 3) Como B, confirme se o objeto ressurge. 4) Verifique se buscas globais ainda indexam o item “apagado”. 5) Não restaure dados que não sejam seus.

**Exemplo hipotético.** Hipótese: B exclui o documento Doc-77 (lixeira). A chama POST /documents/Doc-77/restore e o arquivo volta na conta de B, ou pior, na conta de A.

**Evidência e critério de sucesso.** Estados: existente → apagado → acessado/restaurado por outra sessão. Inclua timestamps.

**Armadilha e falso positivo.** Admins do mesmo tenant que a política considera privilegiados podem ter permissão legítima de restore. Compare papéis.

**Fonte no X.** [@NitinGavhane_ — 11/10/2026 — post](https://x.com/NitinGavhane_/status/2109188566807146756)

*Resumo fiel do post:* No “Day 48/999”, o autor recomenda testar soft-delete e restore: apagar um registro nem sempre o remove de fato, e endpoints de restauração podem abrir lacunas de autorização. Sugere verificar se registros apagados seguem acessíveis pela API e examinar os endpoints de restore (o tweet corta).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-039"></a>

### 039. Extraia endpoints do JavaScript e use-os para caçar IDOR e Broken Access Control

**Categoria:** Auth, authZ e IDOR

**Princípio e por que importa.** A combinação das dicas de JS (013) e de IDOR (025–027) é um método: o bundle entrega a rota, o proxy entrega o padrão de autenticação, a troca de ID entrega o impacto. Muitos IDORs nunca aparecem na barra de endereços. Eles vivem em POSTs XHR cujo path só existe no bundle.

**Quando se aplica.** SPAs em que a navegação não muda a URL de forma útil, mas o Network mostra /graphql ou /api/v3/...

**Como validar em alvo autorizado ou laboratório.** 1) Liste paths únicos do JS. 2) Para cada um que aceite um identificador, execute o ciclo de duas contas. 3) Priorize rotas com nomes de objeto (invoice, payout, attachment, transcript). 4) Documente a origem (“encontrado em static/app.js linha …”) para a triagem reproduzir a descoberta. 5) Não dispare todas as rotas ao mesmo tempo com um fuzzer destrutivo.

**Exemplo hipotético.** Hipótese: o JS referencia /api/payouts/{id}/receipt. A UI nunca mostra isso para o seu papel. O GET com o ID do payout de teste de B devolve o comprovante.

**Evidência e critério de sucesso.** Snippet do JS + request autenticado + corpo do outro usuário seu.

**Armadilha e falso positivo.** Nem todo path no JS está implementado; 404 em massa não é finding. Também não reporte a mera existência de /admin no bundle.

**Fonte no X.** [@Commanak46 — 24/10/2026 — post](https://x.com/Commanak46/status/2114052303720431640)

*Resumo fiel do post:* O autor observa que a instrução “é só mudar o ID na URL” parece simples demais, mas IDOR continua comum. Menciona um write-up próprio sobre encontrar IDOR e Broken Access Control usando endpoints descobertos em arquivos JS.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

## APIs e GraphQL

<a id="dica-030"></a>

### 030. Mutations GraphQL com node ID em Base64 ainda são IDOR se o servidor não checa posse

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** GraphQL frequentemente identifica objetos por IDs globais opacos (Relay). Opacidade Base64(Tipo:n) não é um controle de acesso: qualquer cliente decodifica, altera o número e recodifica. A mutation é o lugar onde o impacto aparece (alterar e-mail, apagar post). Hunters que só introspectam queries perdem a escrita.

**Quando se aplica.** Endpoints POST /graphql ou /api/graphql com arguments id, input.id, nodeId, clientMutationId associado a um objeto.

**Como validar em alvo autorizado ou laboratório.** 1) Com A, capture uma mutation legítima. 2) Decodifique o ID (muitas vezes base64 de “User:123”). 3) Substitua pelo ID de um objeto criado por B, recodifique sem mudar o tipo a menos que esteja testando IDOR entre tipos. 4) Envie com o token de A. 5) Evite delete irreversível: prefira um update de campo inofensivo e reverta.

**Exemplo hipotético.** Hipótese: updateDoc(input:{id:"RG9jOjEw"}) — Base64 de Doc:10, documento de A. Doc:11 (de B) recodificado faz A alterar o título do documento de B.

**Evidência e critério de sucesso.** Decodificação mostrada no relatório, a mutation, e o objeto de B modificado. Depois, a correção/limpeza.

**Armadilha e falso positivo.** Alguns IDs são UUIDs verdadeiros dentro do Base64, não inteiros. Não force um ID de tipo User numa mutation de Payment só para causar erro — isso não é impacto.

**Fonte no X.** [@yogsec — 24/10/2026 — post](https://x.com/yogsec/status/2113969992790127042)

*Resumo fiel do post:* O autor aponta mutations como updateUser ou deletePost que recebem IDs de nó em Base64. O teste é decodificar o próprio ID (por exemplo User:123), trocar pelo de outro usuário (User:124), recodificar e reenviar.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-040"></a>

### 040. Introspecção GraphQL em produção pode entregar o mapa inteiro, inclusive queries administrativas

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** A introspecção é um recurso de desenvolvimento. Ligada em produção, enumera tipos, campos, arguments e mutations que a UI não exerce — exatamente o inventário que a dica 019 pede. Você passa de “chutar nomes” para uma lista finita de operações privilegiadas (deleteUser, impersonate, refundOrder).

**Quando se aplica.** Qualquer POST para /graphql, /api/graphql, /gql, ou parâmetros ?query=.

**Como validar em alvo autorizado ou laboratório.** 1) Envie a introspecção mínima, depois uma completa (__schema{types{name,fields{name,args{name,type{name}}}}}} ) se a mínima funcionar. 2) Salve o schema localmente. 3) Marque mutations e queries com nomes sensíveis. 4) Execute-as com o token de usuário comum, contra objetos seus. 5) Introspecção sozinha pode ser informativa em muitos programas: o valor está no que ela revelar e no BAC que você demonstrar em seguida.

**Exemplo hipotético.** Hipótese: a introspecção lista adminDeleteUser(id). Chamada com seu token de usuário comum não apaga ninguém (você não tenta IDs alheios); se ela apagasse a sua segunda conta de teste, o impacto seria evidente — use uma conta descartável criada para isso e só se a política permitir exclusão.

**Evidência e critério de sucesso.** A resposta da introspecção (recorte) e, preferencialmente, uma operação privilegiada que o seu papel não deveria executar. Avise no relatório se você só está reportando a introspecção.

**Armadilha e falso positivo.** Alguns programas listam introspection como aceitável ou out-of-scope. Sem campo sensível nem BAC, prepare-se para informative.

**Fonte no X.** [@Dave_Joe_9377 — 14/10/2026 — post](https://x.com/Dave_Joe_9377/status/2110556263914574290)

*Resumo fiel do post:* O autor sugere tentar a query de introspecção {__schema{types{name}}} e observa que, se estiver habilitada em produção, o hunter pode obter o mapa inteiro da API, incluindo queries só de admin.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-041"></a>

### 041. Batching GraphQL: várias mutations no mesmo POST podem contornar limites aplicados por request

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** Muitos gateways limitam tentativas por request HTTP, não por operação GraphQL. Um array JSON com 20 mutations (ou aliases na mesma query) multiplica o efeito: OTP, convites, cupons, transferências. É uma forma de race e de bypass de rate-limit específico de GraphQL, distinta do flood HTTP clássico — e só deve ser tentada se a política permitir testes de limite com baixa intensidade, nas suas contas.

**Quando se aplica.** Após confirmar que o endpoint aceita arrays [{query,variables}, ...] ou aliases (m1: transfer, m2: transfer).

**Como validar em alvo autorizado ou laboratório.** 1) Identifique uma mutation com efeito limitado (resgatar um cupom seu, enviar um convite para um e-mail seu). 2) Envie duas ou três operações no mesmo batch — não centenas. 3) Veja se o efeito se multiplica além da regra de negócio. 4) Pare no mínimo que demonstra a falha. 5) Limpe (cancele convites, reverta saldos de teste).

**Exemplo hipotético.** Hipótese: a mutation redeemCoupon deveria funcionar uma vez. Um batch com três aliases resgata o mesmo cupom três vezes na conta A, creditando o saldo indevidamente.

**Evidência e critério de sucesso.** O POST único, o array/aliases, e o estado de saldo/cupom antes e depois. Não use isso para saturar o servidor.

**Armadilha e falso positivo.** Programas frequentemente consideram bypass de rate-limit inelegível sem impacto de negócio. Amarre o batch a um efeito (cupom, privilégio), não a “consegui mandar 500 queries”.

**Fonte no X.** [@yogsec — 12/10/2026 — post](https://x.com/yogsec/status/2109565157714104327)

*Resumo fiel do post:* O autor combina introspecção ({__schema{types{name}}}) para mapear mutations e campos ocultos com o abuso de query batching — enviar várias mutations em um único POST (o tweet corta ao descrever o batching).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-042"></a>

### 042. Cada mutation GraphQL precisa da sua própria checagem de acesso — o endpoint único engana

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** Um único POST /graphql autentica a sessão uma vez; cada resolver deveria autorizar de novo. É comum a query “amigável” estar correta e uma mutation irmã, gerada para o app interno, não ter o mesmo guard. A superfície é larga e pouco visível. Introspecção (040) + autorização por mutation é uma combinação produtiva e distinta de IDOR REST.

**Quando se aplica.** Depois de obter a lista de mutations. Priorize update*, delete*, invite*, refund*, transfer*, setRole*.

**Como validar em alvo autorizado ou laboratório.** 1) Escolha uma mutation sensível. 2) Execute-a com o papel mais baixo que você possui, apontando para um objeto da sua segunda conta. 3) Compare com o papel alto, se a política fornecer. 4) Teste arguments opcionais (force, asAdmin, skipChecks) um a um. 5) Nada de mutation destrutiva em dado que você não controla.

**Exemplo hipotético.** Hipótese: a query myInvoices funciona certo, mas mutation markInvoicePaid(id) aceita o id da fatura de B e muda o estado para pago sem B agir.

**Evidência e critério de sucesso.** Nome da mutation, variables, papel do token e o estado persistente do objeto de B.

**Armadilha e falso positivo.** Erro GraphQL com dados internos (stack, SQL) pode ser outro finding (information disclosure), separado do BAC. Não misture os dois no mesmo título se forem independentes.

**Fonte no X.** [@NitinGavhane_ — 18/10/2026 — post](https://x.com/NitinGavhane_/status/2111715992779030869)

*Resumo fiel do post:* No “Day 55/999”, o autor recomenda testar mutations GraphQL em busca de broken access control, porque uma API GraphQL pode expor muitas operações sensíveis através de um único endpoint.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-043"></a>

### 043. Não ignore parâmetros JSON “estranhos”: um campo como column pode abrir injeção

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** APIs de relatório, exportação e “views” dinâmicas frequentemente aceitam nomes de coluna, ordem, filtro ou tipo vindos do cliente. Se esses valores entram em SQL, GraphQL resolvers ou templates sem allowlist, vira injeção ou disclosure de schema. O parâmetro não aparece num formulário óbvio; aparece num JSON de “salvar preferência de tabela”. Scanners genéricos raramente o exercitam com valores semanticamente válidos e depois inválidos.

**Quando se aplica.** Endpoints de busca avançada, export CSV, analytics, datagrids e qualquer JSON com fields, columns, orderBy, sort, type, cast.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique parâmetros que parecem nomes de campo, não valores. 2) Envie um nome legítimo (o que a UI usa). 3) Envie um nome inexistente e observe erros verbosos (como um cast ::int revelando o backend). 4) Só então teste uma injeção mínima e não destrutiva em laboratório ou no alvo autorizado — por exemplo um desequilíbrio de aspas — parando no primeiro eco ou erro que demonstre interpretação. 5) Não use payloads de extração maciça (DUMP, xp_cmdshell, UNION com dezenas de colunas) se um erro já prova o sink.

**Exemplo hipotético.** Hipótese: {"column":"customerName"} funciona; {"column":"customerName::int"} devolve erro de tipo do Postgres, mostrando que o valor foi interpolado. Isso justifica um reporte cuidadoso, sem extrair tabelas inteiras.

**Evidência e critério de sucesso.** O JSON da UI, o JSON alterado, e o erro ou o comportamento que demonstra interpretação. A imagem do post original não foi usada como fonte de passos extras.

**Armadilha e falso positivo.** Um erro genérico 500 não é SQLi. Não transforme um teste autorizado em extração de PII de terceiros.

**Fonte no X.** [@tyrion4O4 — 29/10/2026 — post](https://x.com/tyrion4O4/status/2115768518629077260)

*Resumo fiel do post:* O autor pede para não ignorar parâmetros JSON como column e relata que um erro simples do tipo customerName::int levou a uma SQL Injection confirmada. Há uma imagem anexada; este guia usa apenas o que o texto afirma, sem inventar o conteúdo visual.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-044"></a>

### 044. HTTP Parameter Pollution: o mesmo parâmetro duas vezes pode ser lido de modos diferentes

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** Proxies, frameworks e linguagens discordam se user=1&user=2 vira “1”, “2”, “1,2” ou uma lista. Essa divergência gera bypass de allowlist, logs enganosos e transferências para o destinatário errado (do ponto de vista da vítima do log). WAF ou validação pode inspecionar o primeiro valor “seguro” enquanto o app consome o segundo. É um teste de uma linha, com impacto de lógica se aplicado a to, amount, role, redirect.

**Quando se aplica.** Query strings e application/x-www-form-urlencoded em transferências, convites, redirects e filtros. Também em arrays vs chaves repetidas no mesmo form.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique um parâmetro crítico (to, user_id, url, role). 2) Envie-o duplicado com valores diferentes, invertendo a ordem. 3) Compare o efeito real (quem recebeu a transferência de teste entre as suas contas) com o que a UI/logs mostram. 4) Teste também user[]= e user= misturados. 5) Use valores das suas contas e valores baixos.

**Exemplo hipotético.** Hipótese: /transfer?to=CONTA_A&to=CONTA_B&amount=1 debita 1 unidade da sua conta origem e credita A, mas o comprovante menciona B — ou o contrário. Entre contas suas, isso já demonstra a divergência.

**Evidência e critério de sucesso.** A query exata, o efeito nos dois saldos de teste e, se possível, o comprovante. Sem efeito real, a duplicata de parâmetro é só curiosidade.

**Armadilha e falso positivo.** O exemplo do post usa os rótulos attacker/victim de forma didática; no teste real use apenas contas suas. Não encubra uma transferência indevida para terceiros.

**Fonte no X.** [@gustavorobertux — 07/11/2026 — post](https://x.com/gustavorobertux/status/2119067354411970571)

*Resumo fiel do post:* No “Bug Bounty Tip #7/30”, o autor chama HTTP Parameter Pollution de subestimado. Explica que, se a aplicação processa o primeiro valor de um parâmetro duplicado, vale injetar um segundo — no exemplo, /transfer?to=attacker&to=victim&amount=100, de modo que o backend poderia ler to=attacker enquanto o sistema de log lê to=victim.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-046"></a>

### 046. Request smuggling vive na fronteira entre proxy e backend — só teste com autorização e baixo volume

**Categoria:** APIs e GraphQL

**Princípio e por que importa.** Desync entre Content-Length e Transfer-Encoding (ou entre duas implementações de chunked) faz o proxy enxergar um request e o backend enxergar outro, às vezes prefixando a requisição do próximo usuário. O impacto potencial é alto (bypass de controle no front, cache, sequestro de request). Por isso mesmo o teste é sensível: mal feito, vira DoS ou afeta terceiros.

**Quando se aplica.** Arquiteturas com CDN/proxy + origem, e somente se a política não proibir testes de desync/DoS. Em caso de dúvida, use laboratório (PortSwigger tem labs específicos) em vez do alvo de produção.

**Como validar em alvo autorizado ou laboratório.** 1) Leia a política: smuggling, timeout e DoS costumam ter regras próprias. 2) Prefira reproduzir a técnica em laboratório até entender o que está enviando. 3) No alvo autorizado, comece com probes de detecção de baixo volume descritos em material defensivo (discrepâncias de parsing), sem payloads que enfileirem requests de outros usuários. 4) Se confirmar desync, pare, documente o timing/sintoma mínimo e reporte — não transforme em sequestro contínuo de sessões alheias. 5) Nunca “prove” interceptando request de um usuário real.

**Exemplo hipotético.** Hipótese (laboratório): um lab PortSwigger mostra que CL.TE faz o backend interpretar um segundo request oculto. Você aplica o aprendizado só até o ponto em que o próprio lab confirma o desync.

**Evidência e critério de sucesso.** Diferença reproduzível de interpretação (resposta inesperada ao probe) com poucos requests. Capturas longas de tráfego de terceiros não são aceitáveis como PoC.

**Armadilha e falso positivo.** Smuggling sem autorização explícita e sem cuidado pode cair em regra de DoS. Quando em dúvida, fique no laboratório e descreva a hipótese ao programa pelo canal oficial antes de ir além.

**Fonte no X.** [@NitinGavhane_ — 27/10/2026 — post](https://x.com/NitinGavhane_/status/2115059767689584788)

*Resumo fiel do post:* No “Day 64/999”, o autor recomenda testar riscos de HTTP request smuggling em fronteiras de proxy: quando o proxy reverso e o servidor de aplicação interpretam o mesmo request de modo diferente, controles de segurança podem ser contornados.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

## Lógica de negócio, pagamentos e estados

<a id="dica-045"></a>

### 045. Campos hidden de preço, plano ou “verified” no checkout não são fonte de verdade

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Preço, desconto, quantidade e flags de pagamento devem ser recalculados no servidor a partir de IDs de produto e regras internas. Aceitar price=0.01 do cliente é falha de lógica, não de injeção. O impacto é financeiro e costuma ser elegível quando você demonstra um pedido de teste pago a menos (ou marcado como pago) sem complementar o valor.

**Quando se aplica.** Checkouts, upgrades de plano, cupons aplicados no client, flags isPaid/isVerified no body.

**Como validar em alvo autorizado ou laboratório.** 1) Capture o POST de compra da sua conta com um item de baixo valor. 2) Altere um campo de cada vez: price, quantity, currency, isPaid, plan_id. 3) Conclua o fluxo em modo sandbox se o programa oferecer; evite gerar prejuízo real a um processador — muitos programas pedem compras mínimas e reembolso. 4) Confirme no painel da sua conta o valor cobrado/creditado. 5) Cancele ou peça estorno pelo canal normal se uma cobrança real tiver sido necessária e autorizada pela política.

**Exemplo hipotético.** Hipótese: o body traz {"sku":"PRO","price":49}. Você envia price=1 e o pedido PRO é criado como pago com 1 unidade monetária na sua fatura de teste.

**Evidência e critério de sucesso.** O body original, o modificado, e a fatura/recibo do sistema. Um 200 no checkout sem mudança de cobrança não prova o bypass.

**Armadilha e falso positivo.** Ambientes que recalculam o preço e ignoram o campo do cliente estão corretos mesmo se ecoarem o valor no response. Leia o recibo.

**Fonte no X.** [@yogsec — 04/11/2026 — post](https://x.com/yogsec/status/2117869443183526115)

*Resumo fiel do post:* O autor recomenda observar checkouts, perfis e APIs com campos ocultos como price, role, verified, isPaid, e testar inverter verified de false para true. Se o servidor confiar no valor enviado pelo cliente, há parameter tampering.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-048"></a>

### 048. Cupons e descontos quebram nas bordas: reuso, empilhamento e regras só no cliente

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Regras de cupom (uso único, por e-mail, por valor mínimo, não cumulativo, validade, primeira compra) precisam ser enforced atomicamente no servidor. A UI esconde o campo depois do primeiro uso; a API pode continuar aceitando. Impacto financeiro direto, fácil de mensurar na sua própria fatura de teste, e frequentemente fora do radar de scanners.

**Quando se aplica.** Checkouts com promo, gift cards, créditos de indicação, “ambassador codes”, descontos de plano anual.

**Como validar em alvo autorizado ou laboratório.** 1) Aplique um cupom válido na conta A e conclua um pedido de baixo valor, se a política permitir. 2) Tente reaplicar o mesmo código na mesma conta e na conta B. 3) Tente empilhar dois cupons via API que a UI impede. 4) Tente valores negativos ou percentual acima de 100 se o campo for editável. 5) Documente o valor devido vs o cobrado e peça cancelamento/estorno pelo fluxo normal.

**Exemplo hipotético.** Hipótese: o cupom PRIMEIRA10 deveria ser unique-per-account. A API o aceita de novo no segundo pedido de A, ou o aceita também em B embora fosse single-use global.

**Evidência e critério de sucesso.** Pedidos, códigos, valores e restrição anunciada (print da regra). Sem diferença monetária real, não há bug de cupom.

**Armadilha e falso positivo.** Alguns cupons são mesmo multi-use. Leia a regra publicada. Não use wordlists enormes de cupons (abuso / força bruta).

**Fonte no X.** [@NitinGavhane_ — 20/10/2026 — post](https://x.com/NitinGavhane_/status/2112388827490996633)

*Resumo fiel do post:* No “Day 57/999”, o autor recomenda testar a lógica de cupons e códigos de desconto, porque esses sistemas têm regras complexas que podem falhar no nível da API.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-049"></a>

### 049. Race condition: dezenas de requests paralelos revelam falta de atomicidade em cupom, saldo e voto

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Sem trava (unique constraint, compare-and-swap, idempotency-key), dois workers podem ambos achar que “o cupom ainda não foi usado” e creditar duas vezes. É um dos bugs de lógica mais didáticos e com evidência numérica clara (saldo 2x). Também é fácil passar do ponto e parecer flood.

**Quando se aplica.** Resgates, transferências internas, sme especificamente likes/votos se a política se importar (muitos programas consideram voto duplicado inelegível salvo impacto real).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme que testes de race estão permitidos e evite volumes altos — comece com poucos requests paralelos, não milhares. 2) Prepare o estado (um cupom seu, um saldo pequeno). 3) Dispare N requests idênticos simultâneos (Turbo Intruder, ffuf limitado, ou um script local) contra o endpoint de resgate. 4) Some o efeito. 5) Pare no menor N que demonstre a duplicação e normalize o saldo se possível.

**Exemplo hipotético.** Hipótese: o gift card de 10 unidades resgatado 8 vezes em paralelo credita 80 na carteira de teste de A. Você captura os 8 responses e o extrato.

**Evidência e critério de sucesso.** Timestamp próximo, N responses de sucesso, e o saldo final. Um único sucesso e o resto 409 é o comportamento desejado.

**Armadilha e falso positivo.** 20 requests em um endpoint pesado pode ser visto como DoS se você repetir o experimento muitas vezes. Não use a técnica para furar rate-limit de login alheio.

**Fonte no X.** [@yogsec — 28/10/2026 — post](https://x.com/yogsec/status/2115437100594287061)

*Resumo fiel do post:* O autor aponta cupons, transferências de saldo e endpoints de voto/like como candidatos a race, por operações não atômicas e falta de idempotência. O teste sugerido é enviar 20 requests idênticos em paralelo e observar recompensas duplicadas ou saldos negativos.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-050"></a>

### 050. Respeite (e tente violar com suas contas) as transições de estado que o negócio declara

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Pedidos, tickets, kyc e pagamentos são máquinas de estado (rascunho → pago → enviado → cancelado). Cada transição deveria ser explícita e autorizada. Chamar “reembolsar” num rascunho, ou “pagar” num pedido já cancelado, é o teste. Scanners não entendem o negócio. Hunters que desenham o diagrama de estados encontram atalhos que valem mais do que um XSS refletido.

**Quando se aplica.** Qualquer objeto com status, step, stage, workflow. Compare a UI (botões habilitados) com a API (ainda aceita a transição?).

**Como validar em alvo autorizado ou laboratório.** 1) Liste os estados que a UI mostra para um pedido seu. 2) Capture as transições legítimas. 3) A partir de cada estado, tente transições ilegais (cancelar depois de entregue se a regra proíbe; marcar enviado sem pagamento; reabrir ticket fechado por outro papel). 4) Tente também pular etapas (rascunho → entregue). 5) Use pedidos seus de valor mínimo.

**Exemplo hipotético.** Hipótese: um pedido em cancelled ainda aceita POST /orders/{id}/mark-paid e libera o download do bem digital na conta A.

**Evidência e critério de sucesso.** O estado inicial, o request “ilegal”, o estado final e a regra anunciada (FAQ, UI, docs). Sem regra explícita, argumente pelo senso do negócio com cautela.

**Armadilha e falso positivo.** Nem toda transição omitida na UI é proibida — pode ser um atalho interno legítimo para o mesmo papel. Mostre por que ela quebra uma invariante (pagar zero, receber duas vezes, furar fila).

**Fonte no X.** [@NitinGavhane_ — 15/10/2026 — post](https://x.com/NitinGavhane_/status/2110644635450347795)

*Resumo fiel do post:* No “Day 52/999”, o autor recomenda testar transições de estado na API em busca de falhas de lógica: aplicações costumam permitir ações só quando o objeto está em um estado específico, e validação fraca no backend quebra essas regras.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-051"></a>

### 051. Uma rajada paralela contra o limite de tentativas não é o mesmo que “vencer o login”

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Rate-limits incrementados depois da resposta (não atomicamente) perdem a corrida para requests simultâneos: o contador ainda é “3” para todos, e vários passam. Isso é uma observação de concorrência, não um convite para evadir defesas com rotação de IP ou ferramentas de anonimização. Em OTP, cupom ou transferência, furar o limite muda o impacto. Em login, muitos programas consideram o achado inelegível a menos que você demonstre uma consequência de negócio autorizada (por exemplo, mais tentativas no seu próprio OTP do que a política do app declara).

**Quando se aplica.** Somente se a política permitir testes de rate-limit, e somente contra recursos da sua conta (seu OTP, seu cupom). Nunca contra caixas de login de terceiros.

**Como validar em alvo autorizado ou laboratório.** 1) Leia se rate-limit é in-scope. 2) Dispare um número pequeno de requests paralelos no seu próprio fluxo (por exemplo, reenvio de OTP para o seu e-mail). 3) Conte sucessos vs o limite anunciado. 4) Pare. Não introduza proxies, ranges de IP nem wordlists de senha. 5) No relatório, amarre o excesso a um impacto: OTP da sua conta aceitou N tentativas, cupom resgatado N vezes — não “posso quebrar qualquer conta”.

**Exemplo hipotético.** Hipótese: o app diz “3 tentativas de OTP”. Dez requests paralelos no seu endpoint de verificação resultam em 8 comparações efetivas do código. Você demonstra o excesso no seu número e para.

**Evidência e critério de sucesso.** Limite declarado, N paralelos, N aceitos, timestamps. Sem isso, “20 requests” é só ruído.

**Armadilha e falso positivo.** Não recomende e não pratique rotação de IP, troca de tokens para “resetar” o limite de forma evasiva, ou força bruta. Vários write-ups online misturam isso; aqui o teste ético é a corrida no seu próprio recurso, se permitido.

**Fonte no X.** [@Commanak46 — 23/10/2026 — post](https://x.com/Commanak46/status/2113662887818559869)

*Resumo fiel do post:* O autor relata ter enviado 20 requests em paralelo e visto 15 passarem, descrevendo isso como uma race que contorna rate limiting, e classificando a classe como subnotificada. Menciona um guia mais amplo; este guia usa apenas o fato concreto do teste paralelo.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-052"></a>

### 052. Scanners quase não acham lógica de negócio — essa caça começa pelo diagrama do produto

**Categoria:** Lógica de negócio, pagamentos e estados

**Princípio e por que importa.** Lógica de negócio é inconsistência com as regras do produto, não um payload especial. Por isso ferramentas baseadas em assinatura falham, e o mapa de estados/papéis/valores (dicas 019, 021, 050) é o instrumento. É o antídoto à tentação de passar o dia inteiro em recon e XSS. Para quem trabalha com agentes, a implicação é direta: peça ao agente para modelar regras, não para gerar wordlists.

**Quando se aplica.** Produtos com dinheiro, fidelidade, convites, filas, cupons, planos e aprovações — ou seja, a maior parte dos alvos de HackerOne/Bugcrowd.

**Como validar em alvo autorizado ou laboratório.** 1) Escreva as invariantes (“um cupom não pode creditar mais do que o saldo do próprio cupom”; “quem não pagou não baixa”). 2) Para cada invariante, imagine um request que a viole. 3) Execute com dados seus. 4) Se um agente sugerir casos de teste, revise um a um quanto a autorização e destrutividade antes de rodar.

**Exemplo hipotético.** Hipótese: a invariante “quantidade mínima é 1” cai quando a API aceita quantity=0 ou quantity=-1 e gera crédito. Nenhum nuclei template pensaria nisso sozinho sem o contexto do produto.

**Evidência e critério de sucesso.** A invariante citada (docs ou UI) e o request que a quebra. Sem invariante, o relatório vira opinião.

**Armadilha e falso positivo.** Não use o argumento “scanners não acham” como prova de que o seu caso é crítico. A severidade ainda depende do impacto demonstrado.

**Fonte no X.** [@Commanak46 — 20/10/2026 — post](https://x.com/Commanak46/status/2112603769364242682)

*Resumo fiel do post:* O autor abre um fio dizendo que bugs de lógica de negócio estão entre os que melhor pagam e que scanners costumam perdê-los, e anuncia como ele os caça. O conteúdo técnico utilizável neste guia é essa tese e o convite ao método manual; não inventamos os tweets seguintes do fio se não estiverem no corpus.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

## Sessão, OAuth e ATO

<a id="dica-047"></a>

### 047. Nunca trate um user ID como prova de autenticação — login-por-identificador ainda existe

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Identificador (customer_id, UID, e-mail) responde “quem é”. Autenticação responde “quem provou”. Qualquer mutation ou login social que troque só um ID por um token quebra essa distinção. A cadeia mostra um padrão transferível: endpoint informativo vaza um identificador interno; endpoint de “login técnico” aceita esse identificador como se fosse credencial.

**Quando se aplica.** APIs com operações *Login(uid), impersonate, loginAs, tokenByUserId, magic-link regeneration, ou integrações com IdP externos.

**Como validar em alvo autorizado ou laboratório.** 1) Mapeie queries que recebem um ID e devolvem identificadores extras. Use apenas IDs das suas contas. 2) Mapeie mutations de login/token que não pedem senha, OTP ou assertion. 3) Tente o fluxo completo só entre as suas duas contas: o UID vazado de B + a mutation de login deve (ou não) emitir token de B. 4) Se emitir, você tem ATO — registre o token mascarado, não permaneça na sessão de B além do necessário e encerre-a. 5) Não generalize para o IdP fora do escopo se a política excluir terceiros; reporte o que o app alvo fez.

**Exemplo hipotético.** Hipótese: getProfile(id=B) devolve {idp_uid:"xyz"}. loginWithUid("xyz") devolve Bearer da conta B sem senha. Você troca duas vezes (A→B e a verificação inversa) e encerra as sessões.

**Evidência e critério de sucesso.** As duas operações, os IDs das suas contas, e um request autenticado com o token obtido que lê um dado exclusivo de B (por exemplo um nota que só B criou). Depois, logout.

**Armadilha e falso positivo.** Não tente essa cadeia contra clientes reais citados em write-ups. O caso do post é um relato; o seu PoC deve ser nas suas contas, no alvo autorizado.

**Fonte no X.** [@Bl4ckSec — 29/10/2026 — post](https://x.com/Bl4ckSec/status/2115925136230805525)

*Resumo fiel do post:* O autor relata uma cadeia de account takeover em GraphQL: uma operação getCustomerInfo(customer_id) vazava um UID de um provedor de identidade, e uma segunda operação gigyaLogin(uid) devolvia um access token válido sem senha. A lição explícita é não confiar em user ID como prova de autenticação. Há imagem anexa não usada aqui.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-053"></a>

### 053. Checklist de reset de senha: expiração, entropia, reuso do link e influência do Host

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** O fluxo de recuperação é um login alternativo. Qualquer fraqueza no token, no destino do e-mail ou na invalidação vira ATO da conta que você controla para fins de prova — e, por extensão, de outras se o defeito for sistemático. As quatro perguntas cobrem classes diferentes (TTL, previsibilidade, replay, host header) e evitam o relatório incompleto “enviei reset e chegou um link”.

**Quando se aplica.** Todo programa com “esqueci minha senha”, magic link ou troca de e-mail. Use exclusivamente endereços que você controla.

**Como validar em alvo autorizado ou laboratório.** 1) Dispare um reset para o e-mail da conta A. 2) Observe o token: comprimento, aparecimento em JSON de resposta (dica 056), tempo de vida. 3) Use o link uma vez, tente de novo (dica 055). 4) Compare dois tokens seguidos se a política permitir poucos resets — não faça força bruta. 5) Repita um reset enviando Host/X-Forwarded-Host de um domínio seu de colaboração apenas se a política não proibir header poisoning, e veja se o e-mail aponta para esse domínio (dica 057).

**Exemplo hipotético.** Hipótese: o link de A continua válido depois da senha já ter sido trocada, ou o e-mail traz um token de 4 dígitos numéricos. Você demonstra na conta A e descreve o risco sistêmico sem atacar terceiros.

**Evidência e critério de sucesso.** E-mails seus, timestamps, tentativas de reuso e, se aplicável, o link gerado com Host diferente (apontando ao seu colaborador, não a um site malicioso público).

**Armadilha e falso positivo.** Força bruta de token em produção é frequentemente proibida. Tokens curtos se demonstram pelo formato e pela ausência de rate-limit no seu próprio fluxo, não por estourar o espaço.

**Fonte no X.** [@Dave_Joe_9377 — 14/10/2026 — post](https://x.com/Dave_Joe_9377/status/2110505932165890345)

*Resumo fiel do post:* O autor lista um checklist clássico de account takeover via password reset: o link expira? o token é adivinhável? funciona duas vezes? alterar o header Host muda o domínio do link gerado?

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-054"></a>

### 054. O token de reset não deveria vazar no corpo da resposta, em logs ou em referers

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Se o endpoint que dispara ou valida o reset devolve o token no JSON, ou se a página de destino vaza o token via Referer para terceiros, qualquer XSS, takeover de subdomínio ou simples observação de proxy vira ATO. O e-mail deixa de ser o canal exclusivo. A prova é direta e de alto impacto quando o token aparece na resposta do próprio request autenticado ou não autenticado.

**Quando se aplica.** POST /forgot-password, /reset, /verify-code e redirects subsequentes. Também e-mails HTML com imagens em terceiros após o clique.

**Como validar em alvo autorizado ou laboratório.** 1) Dispare o reset da conta A e inspecione a resposta HTTP (não só o e-mail). 2) Inspecione webhooks e apps de e-mail seus. 3) Clique no link e veja se o token permanece na query ao carregar scripts de terceiros (Referer). 4) Se o token veio no JSON, tente usá-lo para concluir o reset da conta A. 5) Redija o relatório com o token mascarado.

**Exemplo hipotético.** Hipótese: POST /forgot-password {"email":"a@seu.lab"} responde {"reset_token":"..."} sem exigir nada além do e-mail (que pode ser conhecido). Você conclui o reset da sua conta A com esse valor.

**Evidência e critério de sucesso.** Response com o campo mascarado + o POST de confirmação bem-sucedido na conta A. Não use o token de outra pessoa.

**Armadilha e falso positivo.** Uma mensagem “se o e-mail existir, enviaremos o link” sem token no corpo é o desenho correto. Não reporte a mera existência do fluxo.

**Fonte no X.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118514134434316482)

*Resumo fiel do post:* O autor intitula a dica como “Broken Authentication via Password Reset Token Leakage in Auth Flow” e aponta o fluxo de autenticação/reset como lugar para procurar vazamento do token (o texto visível no corpus começa pela tese; o restante do tweet é cortado no arquivo).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-055"></a>

### 055. Links de reset de uso único que ainda funcionam na segunda vez permitem replay

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Um token de recuperação deveria ser invalidado após o primeiro uso bem-sucedido e, de preferência, após a emissão de um novo token. Replay permite que quem observou o link uma vez (e-mail compartilhado, proxy, backup) troque a senha de novo. É um teste de duas linhas com impacto de ATO na conta de teste, fácil da triagem reproduzir.

**Quando se aplica.** Qualquer magic link, convite com aceite, e reset. Também códigos OTP que não incrementam “used”.

**Como validar em alvo autorizado ou laboratório.** 1) Solicite o reset de A e copie o link. 2) Conclua a troca de senha. 3) Abra o mesmo link de novo e tente definir outra senha. 4) Solicite um segundo reset e verifique se o primeiro link morreu. 5) Faça tudo na conta A.

**Exemplo hipotético.** Hipótese: após A já ter novo password, o link antigo ainda abre o formulário e aceita uma terceira senha. Quem tivesse copiado o e-mail manteria acesso persistente.

**Evidência e critério de sucesso.** Dois usos do mesmo URL, timestamps e o fato de você conseguir autenticar com a senha do segundo uso.

**Armadilha e falso positivo.** Alguns fluxos permitem visualizar “link já usado” mas ainda mostram o formulário sem honrar o POST. Confirme a troca efetiva.

**Fonte no X.** [@yogsec — 16/10/2026 — post](https://x.com/yogsec/status/2111086340150575173)

*Resumo fiel do post:* O autor descreve account takeover via reuso de link de reset e aponta para fluxos GET associados (o tweet visível começa com “Look for: GET /” e corta). A tese utilizável é a de que o link não deveria servir duas vezes.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-056"></a>

### 056. Host Header em fluxos de reset pode fazer o e-mail apontar para um domínio que você controla

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Apps que constroem URLs absolutas com request.getHeader("Host") herdam o valor do cliente. No reset, isso entrega o token a um hostname arbitrário — desde que o e-mail o renderize e a vítima (aqui, você mesmo) ou um cliente de e-mail o siga. Combinado com um domínio de colaboração seu, a prova é limpa: o e-mail da conta A contém um link para o seu colaborador, carregando o token.

**Quando se aplica.** Resets, convites, “magic login” e quaisquer e-mails com URL absoluta gerada na hora. Confirme se testes de Host header não são excluded.

**Como validar em alvo autorizado ou laboratório.** 1) No POST de reset da conta A, altere Host ou X-Forwarded-Host para um FQDN que você controla (canário). 2) Se o servidor recusar o Host (conexão TLS/SNI), tente o header extra atrás do proxy do app, sem atacar a infra. 3) Leia o e-mail da conta A. 4) Se o link apontar ao seu canário, não faça phishing a terceiros — a evidência já está no e-mail. 5) Reporte e mencione o risco de cache poisoning se a mesma confiança existir em páginas GET cacheáveis, sem explorar cache contra outros usuários.

**Exemplo hipotético.** Hipótese: o e-mail chega com https://canario.seu-lab.example/reset?token=…. Você registra o hit no canário vindo do seu próprio clique de verificação e mascara o token.

**Evidência e critério de sucesso.** Request com o header, o e-mail (domínio alterado) e, opcionalmente, o log do seu canário. Não use domínios de terceiros inocentes.

**Armadilha e falso positivo.** Muitos front-ends ignoram Host e usam uma config interna; o e-mail permanece correto. Isso não é bug. Também não configure o canário para coletar tokens de desconhecidos.

**Fonte no X.** [@yogsec — 25/10/2026 — post](https://x.com/yogsec/status/2114239004455682544)

*Resumo fiel do post:* O autor recomenda procurar fluxos de reset, páginas cacheáveis e redirects que confiam no header Host, inclusive X-Forwarded-Host. O teste é enviar um Host apontando a um colaborador; um link de reset ou um redirect para esse destino indicaria a injeção (o tweet corta).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-057"></a>

### 057. OTPs não deveriam voltar no JSON de resposta do endpoint que os gera ou valida

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** O fator “algo que você recebeu por e-mail/SMS” deixa de ser segundo fator se o próprio HTTP o devolve ao cliente que pediu o envio — ou pior, a qualquer um que conheça o login. Em apps mal feitos o response de /send-otp inclui {"code":"123456"} “para facilitar o mobile debug”. Em produção, isso anula o MFA.

**Quando se aplica.** Cadastro, login com OTP, step-up, confirmação de pagamento, troca de e-mail. Sempre nas suas contas.

**Como validar em alvo autorizado ou laboratório.** 1) Dispare o envio de OTP para um endereço ou número seu. 2) Inspecione a resposta e os sourcemaps (às vezes o campo vem mascarado na UI e inteiro no JSON). 3) Se o código estiver lá, use-o para concluir o fluxo da conta A sem olhar o e-mail. 4) Verifique se um request sem sessão, só com o login, também o devolve. 5) Mascare o código no relatório.

**Exemplo hipotético.** Hipótese: POST /auth/send-otp {"email":"a@seu.lab"} responde {"otp":"481209"}. Você autentica a conta A imediatamente com esse valor.

**Evidência e critério de sucesso.** O JSON (código mascarado, comprimento visível) e o POST de verificação. Chegada do e-mail correta ao seu inbox não contradiz o vazamento — o problema é o canal extra.

**Armadilha e falso positivo.** Ambientes de staging documentados que devolvem OTP por desenho podem estar fora de escopo ou ser known issue. Confirme.

**Fonte no X.** [@yogsec — 16/10/2026 — post](https://x.com/yogsec/status/2111266152626467037)

*Resumo fiel do post:* O autor descreve account takeover via OTP vazado na resposta, apontando para POST /se… (provavelmente send/verify; o tweet corta). A contribuição textual clara é: procure o código no response.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-058"></a>

### 058. Troca de e-mail sem revalidar a nova caixa é um ATO adiado

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** O e-mail é, na prática, a chave mestra (reset de senha). Se a conta A consegue apontar o login para um endereço sem provar posse — ou se B consegue apontar o e-mail de A para o de B — o próximo reset já é ATO. O impacto não aparece no request de change-email; aparece no reset seguinte. Relatórios fracos esquecem de fechar essa cadeia.

**Quando se aplica.** Configurações de perfil, “adicionar e-mail”, convites que promovem o e-mail a login, e fluxos de merge de conta.

**Como validar em alvo autorizado ou laboratório.** 1) Na conta A, tente alterar o e-mail para uma segunda caixa sua sem clicar no link de confirmação. 2) Veja se o login/reset já usam o novo endereço. 3) Na conta B, tente alterar o e-mail para o endereço de A (outra caixa sua) — isso simula o sequestro se não houver senha/OTP atuais. 4) Não aponte e-mails para caixas de terceiros. 5) Demonstre um reset bem-sucedido na caixa recém-associada.

**Exemplo hipotético.** Hipótese: PATCH /me {"email":"nova@seu.lab"} imediatamente faz “esqueci a senha” enviar o link para nova@, sem confirmação e sem pedir a senha atual da sessão.

**Evidência e critério de sucesso.** O change, a ausência de confirmação, e o e-mail de reset recebido na nova caixa. Reverta o e-mail da conta depois.

**Armadilha e falso positivo.** Alguns produtos permitem o change mas só concluem após o clique — isso é correto. Verifique o comportamento ponta a ponta, não só o 200 do PATCH.

**Fonte no X.** [@yogsec — 27/10/2026 — post](https://x.com/yogsec/status/2115272045672255678)

*Resumo fiel do post:* O autor descreve account takeover via mudança de e-mail não verificada, apontando para POST /c… (change/confirm; o tweet corta). A tese utilizável é a ausência de verificação do novo endereço.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-059"></a>

### 059. MFA pode ser obrigatório na UI e opcional em um endpoint irmão

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** O segundo fator é um estado no meio do login. Qualquer caminho paralelo (API mobile antiga, /login-cookie, “remember this device” mal implementado, token de sessão emitido antes do OTP) anula a MFA. Programas pagam bem por bypass real de MFA porque ele transforma credenciais vazadas (fora do seu teste) em acesso. No seu PoC, você demonstra o caminho paralelo com a sua própria conta protegida por MFA.

**Quando se aplica.** Contas suas com MFA ligada; compare web, mobile e “legacy”. Também step-up para ações sensíveis (trocar e-mail, adicionar chave de API).

**Como validar em alvo autorizado ou laboratório.** 1) Ative MFA na conta A. 2) Complete um login normal e anote os requests. 3) Tente o mesmo login parando antes do OTP e chamando diretamente o endpoint que emite a sessão final. 4) Tente a API mobile ou /oauth/token com só usuário e senha. 5) Não ataque o fator por força bruta.

**Exemplo hipotético.** Hipótese: POST /web/login devolve um pre-token e a UI pede OTP; POST /api/legacy/session com usuário e senha já devolve o cookie completo da conta A.

**Evidência e critério de sucesso.** MFA comprovadamente ligada (print da configuração), o caminho paralelo, e um request autenticado subsequente sem ter informado o OTP.

**Armadilha e falso positivo.** Códigos de recuperação e sessões já existentes são esperados. Bypass é um caminho novo de autenticação, não o uso de um recovery code seu.

**Fonte no X.** [@NitinGavhane_ — 22/10/2026 — post](https://x.com/NitinGavhane_/status/2113230633007014152)

*Resumo fiel do post:* No “Day 59/999”, o autor recomenda testar cenários de bypass de MFA, porque o mecanismo pode parecer sólido na interface enquanto endpoints do backend o aplicam de forma inconsistente.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-060"></a>

### 060. Manipular a resposta de “OTP inválido” no proxy não é bypass — a menos que o servidor aceite o próximo passo

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Há dois mundos: (1) a decisão de MFA vive só no front (o JS libera a home se vir {"success":true}); (2) a decisão vive no servidor (cookie/JWT só é emitido após o OTP certo). Só o caso 1, ou o caso em que o servidor confia num flag que o cliente devolve no próximo request, é bypass real. Iniciantes “bypassam” MFA trocando false por true no response e acham que o server aceitou. Quase sempre só a UI se anima e o próximo request volta 401. Essa dica existe também para evitar falso positivo.

**Quando se aplica.** Fluxos em que o verify-2fa devolve JSON e o cliente navega sem receber um novo Set-Cookie óbvio.

**Como validar em alvo autorizado ou laboratório.** 1) Informe um OTP errado na conta A. 2) No proxy, altere o JSON de resposta para o formato de sucesso. 3) Observe se nasce uma sessão nova de servidor (cookie, authorization code, token). 4) Tente uma ação autenticada (GET /me). 5) Só reporte se a ação autenticada funcionar de verdade, sem o OTP correto.

**Exemplo hipotético.** Hipótese: após forçar {"verified":true} no response, o front mostra o dashboard, mas GET /api/me é 401. Isso é falso positivo — não envie. Se GET /api/me devolver o perfil, aí sim há bypass.

**Evidência e critério de sucesso.** O request de verify com OTP errado, a sessão subsequentemente válida, e um GET autenticado. Sem o GET, não há finding.

**Armadilha e falso positivo.** Nunca afirme bypass com base só no que a UI renderizou. Essa é uma das armadilhas mais comuns da classe.

**Fonte no X.** [@yogsec — 16/10/2026 — post](https://x.com/yogsec/status/2110998861070365014)

*Resumo fiel do post:* O autor descreve “2FA Bypass via Response Manipulation” apontando para POST /verify-2f… (o tweet corta). A tese do título é testar se adulterar a resposta do verify muda o fluxo.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-061"></a>

### 061. Session fixation: o ID de sessão de antes do login não deveria sobreviver ao login

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Se o servidor aceita um session id pré-login (ou um que o cliente escolhe) e, após autenticação bem-sucedida, continua honrando o mesmo id agora “elevado”, um atacante que tenha plantado esse id pode herdar a sessão. Em bounty, você demonstra a não-rotação com o seu próprio navegador. É um precursor clássico de ATO quando combinável com um modo de injetar o id (cookie sem flags, open redirect, subdomain). Isolada, a não-rotação já é um sinal forte e, em muitos programas, elegível se você mostrar que o id pré-login virou sessão autenticada.

**Quando se aplica.** Login com cookies de sessão, SSO que devolve para um callback, e “remember me”.

**Como validar em alvo autorizado ou laboratório.** 1) Anote o cookie de sessão anônimo. 2) Faça login na conta A. 3) Compare o valor do cookie: mudou? 4) Em outra jarra, plante o cookie pré-login antigo e veja se ele agora é tratado como A (só se você mesmo o elevou no primeiro browser). 5) Repita após logout e após login via OAuth.

**Exemplo hipotético.** Hipótese: o cookie sid=abc permanece idêntico após o login de A e, colocado num browser limpo, já entrega GET /me da conta A. Isso demonstra fixação/não-rotação.

**Evidência e critério de sucesso.** Valores de cookie antes e depois, e o GET autenticado no segundo browser. Mascarar o sid no relatório.

**Armadilha e falso positivo.** Alguns apps têm dois cookies (anônimo e autenticado) com nomes diferentes; o anônimo não mudar é normal. Olhe o que de fato autoriza /me.

**Fonte no X.** [@yogsec — 21/10/2026 — post](https://x.com/yogsec/status/2112801800134987922)

*Resumo fiel do post:* O autor descreve session fixation via IDs de sessão não rotacionados e aponta para o fluxo GET /logi… (o tweet corta). A contribuição clara é procurar ausência de rotação no login.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-062"></a>

### 062. Trocar a senha deveria invalidar sessões já existentes — inclusive a do celular e a do “remember me”

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** A motivação típica para trocar senha é comprometimento. Se os tokens já emitidos continuam válidos, o atacante que já tinha a sessão permanece dentro. Invalidação (ou pelo menos um checkbox claro de “sair dos outros dispositivos”) é o controle esperado. É um finding de sessão fácil de explicar e de evidenciar com dois browsers seus. A elegibilidade varia: alguns programas pagam, outros tratam como informativo se houver um botão opcional de logout global.

**Quando se aplica.** Páginas de “change password”, “reset password” (pós-token) e revogação de sessões.

**Como validar em alvo autorizado ou laboratório.** 1) Abra a conta A no browser 1 e no browser 2 (ou app). 2) Troque a senha no browser 1. 3) No browser 2, recarregue um recurso autenticado. 4) Repita após um reset por e-mail. 5) Verifique tokens de API e “remember me”.

**Exemplo hipotético.** Hipótese: depois da nova senha, o browser 2 ainda acessa /settings e consegue criar um token de API. O invasor hipotético que tivesse uma sessão antiga permaneceria.

**Evidência e critério de sucesso.** Timestamps da troca, o request ainda válido no segundo cliente, e se existe (ou não) um controle explícito de revogação que você não viu.

**Armadilha e falso positivo.** Manter a sessão atual (a que trocou a senha) é esperado. O problema são as outras. Não trate “permaneci logado neste aparelho” como bypass se a UI avisou isso.

**Fonte no X.** [@NitinGavhane_ — 13/10/2026 — post](https://x.com/NitinGavhane_/status/2109881119881740426)

*Resumo fiel do post:* No “Day 50/999”, o autor recomenda testar o fluxo de mudança de senha quanto à segurança das sessões: a troca deveria disparar os controles certos, não deixar todas as sessões existentes intocadas por padrão.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-063"></a>

### 063. Confusão de algoritmo JWT (none ou RS256→HS256) permite forjar o token se o servidor aceitar

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** A segurança de um JWT está na verificação da assinatura com o algoritmo esperado e uma chave separada de assinatura e verificação quando assimétrico. Aceitar alg=none, ou verificar RS256 com HMAC usando a chave pública, permite que o cliente invente claims. O impacto é autenticação forjada ou escalada, sem senha. É uma classe clássica, ainda viva em libs desatualizadas.

**Quando se aplica.** Qualquer sessão baseada em JWT. Obtenha primeiro um token legítimo da sua conta A.

**Como validar em alvo autorizado ou laboratório.** 1) Decodifique o header e o payload do seu token (sem alterar ainda). 2) Em laboratório ou no alvo autorizado, gere uma cópia com alg=none e a assinatura vazia ou removida, conforme as variantes conhecidas, e envie contra /me. 3) Se o token usa RS256 e a chave pública é obtível (jwks.json do próprio alvo), teste a confusão RS→HS apenas com essa chave pública, sem tentar “quebrar” segredos. 4) Não altere o sub para um usuário que não seja o seu de teste B a menos que esteja demonstrando impersonação entre as suas duas contas. 5) Se o servidor recusar, a implementação está correta.

**Exemplo hipotético.** Hipótese: o token RS256 de A, reassinado como HS256 com o jwks público e com "sub": id_de_B, é aceito e GET /me devolve o perfil de B.

**Evidência e critério de sucesso.** Token original (mascarado), a alteração de alg, o JWKS se usado, e o /me resultante. Um 401 é o resultado saudável.

**Armadilha e falso positivo.** Muitos servidores rejeitam none de forma segura. Não reporte “enviei alg=none e tomei 401” como finding. Também não tente bruteforce do segredo HMAC.

**Fonte no X.** [@yogsec — 12/10/2026 — post](https://x.com/yogsec/status/2109791742891561431)

*Resumo fiel do post:* O autor descreve JWT Algorithm Confusion: procurar Bearer eyJ… ou cookies com JWT e testar o header {"alg":"none"} ou trocar RS256 por HS256 assinando com a chave pública como se fosse segredo HMAC. Se o servidor aceitar o token forjado, há a falha (o tweet corta).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-064"></a>

### 064. Claims de papel, tenant ou scope dentro do JWT devem ser ignoradas se o cliente as alterar

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Mesmo quando a assinatura é verificada, alguns backends relêem o payload e depois aplicam um “enriquecimento” inconsistente, ou aceitam um segundo token sem assinatura num header paralelo. O teste responsável é: altere claims no seu token e veja se o servidor as honra sem uma assinatura válida — ou se um token unsigned com role=admin passa. Claims são um mapa do que testar (dica 015). A falha não é o JWT conter role; é o servidor acreditar numa role que o cliente escolheu.

**Quando se aplica.** Tokens que já exibem role, plan, tenant_id, is_admin, scopes. Nunca tente “adivinhar” o sub de terceiros.

**Como validar em alvo autorizado ou laboratório.** 1) Decodifique o token da conta A. 2) Altere uma claim privilegiada. 3) Reenvie sem reassinar (deve falhar se a verificação existe). 4) Se você controla um fluxo que emite tokens (conta sua), compare com um token realmente privilegiado se o programa fornecer. 5) A combinação com a dica 063 (reassinar via alg confusion) é válida entre as suas contas, não como brute force de chave.

**Exemplo hipotético.** Hipótese: {"sub":"A","role":"user"} modificado para {"role":"admin"} sem assinatura válida ainda libera /admin/stats. Ou, com alg confusion, o mesmo efeito.

**Evidência e critério de sucesso.** Payload antes/depois, validade da assinatura, e um endpoint que só o papel alto deveria acessar. Sem mudança de autorização, alterar o payload e tomar 401 é o esperado.

**Armadilha e falso positivo.** Decodificar e ler claims não é vulnerabilidade. Relatórios que param no jwt.io são informativos ou N/A.

**Fonte no X.** [@yogsec — 07/11/2026 — post](https://x.com/yogsec/status/2119104506839630153)

*Resumo fiel do post:* O autor descreve privilege escalation via alteração de claims: JWTs com role, org ou permissões, decodificar o payload, mudar para role=admin, org de outro tenant ou scope admin, e reenviar (o tweet corta ao tratar da reassintatura/aceitação).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-065"></a>

### 065. O header kid de um JWT não é lugar para path, SQL ou comando — trate qualquer interpolação como sink

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** kid (key id) deveria ser um identificador opaco consultado numa allowlist de chaves. Se o servidor o usa como caminho de arquivo, fragmento de SQL ou entrada de shell para “carregar a chave”, o atacante escolhe a chave (ou pior). Controlar a chave é equivalente a forjar sessões. Mesmo sem chegar a execução de comando, apontar kid para uma chave vazia ou para um arquivo previsível já demonstra o sink.

**Quando se aplica.** JWTs com header kid, jku, x5u ou jwk (estes dois últimos são vizinhos perigosos: URL de chave controlável).

**Como validar em alvo autorizado ou laboratório.** 1) Observe o kid do seu token. 2) Em laboratório, reproduza as variantes clássicas de forma controlada. 3) No alvo autorizado, teste primeiro valores inócuos que provem interpolação (um kid inexistente que gera erro de arquivo/SQL). 4) Não envie payloads de comando que façam o servidor sair até a internet, e não use traversal para ler arquivos sensíveis além do mínimo que a política aceite como prova (muitos programas preferem só o erro de parsing). 5) Se jku/x5u forem aceitos apontando para o seu JWKS, demonstre a forja do token da conta A — isso já é o impacto, sem precisar de RCE.

**Exemplo hipotético.** Hipótese: alterar kid para uma chave que não existe devolve um erro de filesystem que ecoa o valor. Ou o servidor busca jku no seu colaborador e passa a aceitar tokens assinados por você para a conta A.

**Evidência e critério de sucesso.** Header original, header modificado, e o erro ou a sessão forjada da sua conta. Sem evidência de que o valor foi interpretado, não há finding.

**Armadilha e falso positivo.** Não transforme o PoC em execução de comando nem em exfiltração. Path traversal até /etc/passwd em produção pode exceder o mínimo necessário; prefira o erro demonstrativo ou a forja da própria sessão.

**Fonte no X.** [@zahidoverflow — 08/11/2026 — post](https://x.com/zahidoverflow/status/2119450780524748894)

*Resumo fiel do post:* O autor descreve JWT kid header injection: procurar o campo kid e testar path traversal, um trecho de SQLi e até injeção de comando apontando a um colaborador. Afirma que isso pode levar a bypass de autenticação e forja de chave. Este guia mantém o diagnóstico (kid interpolado é perigoso) e restringe a validação a provas mínimas e não destrutivas.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-066"></a>

### 066. redirect_uri frouxo no OAuth entrega o authorization code a um destino que você controla

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** O authorization code é uma credencial de curta duração. A allowlist de redirect_uri deveria ser exata (scheme, host, path). Prefixos frouxos, wildcards ou validação por “contains” permitem desviar o code. Quem recebe o code e conhece o client_id (público) pode trocá-lo por tokens se não houver PKCE corretamente validado — ATO da conta que autorizou. No PoC, essa conta é a sua.

**Quando se aplica.** Botões “entrar com …”, apps de terceiros no próprio programa, e o authorization server do alvo se estiver no escopo.

**Como validar em alvo autorizado ou laboratório.** 1) Inicie o OAuth da conta A e capture redirect_uri. 2) Substitua por um URI seu (canário) com variações: subdomain, path suffix, @, scheme. 3) Se o provider redirecionar, interrompa no code — não precise completar um roubo real além da sua conta. 4) Troque o code no token endpoint apenas para mostrar que ele funciona, autenticando de volta como A no cliente legítimo se possível, ou simplesmente evidencie o desvio. 5) Verifique PKCE: se o servidor não exige o verifier, o risco sobe.

**Exemplo hipotético.** Hipótese: redirect_uri=https://app.alvo.com/callback é aceito também como https://app.alvo.com.evil.seu-lab/callback ou https://app.alvo.com/callback/../redir-para-o-seu-host. O code da conta A chega ao seu canário.

**Evidência e critério de sucesso.** A URL de autorização alterada, o 302, e o hit no canário com o parâmetro code mascarado.

**Armadilha e falso positivo.** Alguns clientes permitem localhost de propósito para dev e o programa exclui isso. Leia a política. Não use o code desviado contra contas de outras pessoas.

**Fonte no X.** [@yogsec — 30/10/2026 — post](https://x.com/yogsec/status/2116189417169908149)

*Resumo fiel do post:* O autor descreve OAuth misconfiguration: observar redirect_uri, client_id e scope, e testar um redirect_uri apontando para um destino externo. Se o provedor redirecionar o auth code para esse destino, há a falha.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-067"></a>

### 067. Open redirect no domínio confiável vira roubo de token quando entra no fluxo OAuth

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Se redirect_uri precisa ser “algo em alvo.com” e alvo.com tem um open redirect, o code ou o token implícito pode ricochetear para fora. A cadeia é o que muda a severidade. A Intigriti e muitos write-ups repetem: não descarte o redirect menor antes de ver no que ele encaixa (ver também a dica 096). OAuth é o encaixe mais clássico.

**Quando se aplica.** Você já tem (ou encontrou) um open redirect no mesmo site que figura como redirect_uri permitido, ou um endpoint /logout?next=.

**Como validar em alvo autorizado ou laboratório.** 1) Valide o open redirect com um destino seu, de forma inofensiva (dica 095). 2) Monte um redirect_uri que o AS aceite e que passe pelo sink de redirect. 3) Autorize com a conta A. 4) Observe se code/token chega ao seu canário após o salto. 5) Não construa páginas de phishing além do canário de prova.

**Exemplo hipotético.** Hipótese: o AS aceita https://app.alvo.com/out?to=https://canario.seu-lab porque o prefixo é app.alvo.com. O code da conta A aparece no log do canário.

**Evidência e critério de sucesso.** Os dois hops, o parâmetro final com code/token mascarado, e a política cobrindo ambos os ativos.

**Armadilha e falso positivo.** Open redirect sozinho, sem cadeia e sem cookie/token, muitas vezes é low ou excluded. Não infle a severidade sem o encadeamento demonstrado.

**Fonte no X.** [@yogsec — 15/10/2026 — post](https://x.com/yogsec/status/2110620456634266077)

*Resumo fiel do post:* O autor descreve open redirect encadeado a roubo de token OAuth e aponta para GET /redi… (o tweet corta). A tese utilizável é: um redirect aberto não é “só low” se puder ser colocado onde um authorization server confia no host.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-068"></a>

### 068. A política de senha da UI precisa ser a mesma da API — senha fraca aceita no POST é o que conta

**Categoria:** Sessão, OAuth e ATO

**Princípio e por que importa.** Controles só de cliente são cosméticos. Se a UI exige 12 caracteres e um símbolo, mas POST /signup ou /change-password aceita “a”, a política real é “a”. Impacto depende do programa: alguns pagam pouco ou consideram informativo, outros aceitam quando isso permite manter senhas triviais em massa. Seja honesto na severidade.

**Quando se aplica.** Cadastro, troca de senha, reset e APIs mobile equivalentes.

**Como validar em alvo autorizado ou laboratório.** 1) Observe a regra anunciada na UI. 2) Envie pela API uma senha que a viole na conta de teste (ou numa conta criada para isso). 3) Confirme que consegue autenticar com ela. 4) Não tente essa senha em contas de terceiros. 5) Compare também comprimentos extremos e unicode.

**Exemplo hipotético.** Hipótese: a UI bloqueia “123456”, mas POST /api/register {"password":"123456"} cria a conta A e o login funciona.

**Evidência e critério de sucesso.** A regra da UI, o POST, o login subsequente. Sem login bem-sucedido, a API pode ter recusado em silêncio.

**Armadilha e falso positivo.** Não transforme isso em “posso invadir qualquer usuário”. É uma fraqueza de política, não um ATO por si só — a menos que combine com outro bug.

**Fonte no X.** [@NitinGavhane_ — 08/11/2026 — post](https://x.com/NitinGavhane_/status/2119394717783732580)

*Resumo fiel do post:* No “Day 69/999”, o autor recomenda testar o enforcement da política de senha no nível da API, porque a validação no frontend não garante que o backend exija requisitos seguros.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

## XSS e cliente

<a id="dica-069"></a>

### 069. XSS refletido: input que volta sem encoding no HTML, atributo ou string JavaScript

**Categoria:** XSS e cliente

**Princípio e por que importa.** Reflexão não é, por si, XSS. XSS exige que o navegador interprete o seu input como código ou markup no contexto de origem do alvo. O encoding correto em cada contexto (HTML, atributo, JS, URL) é o controle. Ainda é a classe com mais falso positivo (“apareceu no HTML encoded”) e mais relatório inútil (self-XSS sem vetor). Feita certo, prova execução no domínio alvo.

**Quando se aplica.** Parâmetros refletidos em busca, mensagens de erro, redirect pages, headers refletidos, nomes de arquivo.

**Como validar em alvo autorizado ou laboratório.** 1) Envie um marcador único inócuo e ache-o no source. 2) Identifique o contexto (texto, atributo quoted, JS string). 3) Adapte um payload mínimo para esse contexto que chame alert(document.domain) ou um canário seu. 4) Confirme execução no browser, não só a presença no source. 5) Não use payloads que exfiltrem cookies de terceiros; document.domain já prova origem.

**Exemplo hipotético.** Hipótese: /search?q=MARCADOR reflete dentro de <script>var q="MARCADOR"</script>. Um escape de string executa JS no domínio app.alvo.com, e alert(document.domain) mostra esse host.

**Evidência e critério de sucesso.** URL, contexto, captura da execução (alert com document.domain ou hit no seu canário). Reflexão escapada com &lt; não é XSS.

**Armadilha e falso positivo.** Self-XSS (só dispara colando JS no próprio console ou num campo que ninguém mais vê) é excluído na maioria dos programas. CSP pode bloquear o alert e ainda assim haver um sink — documente o que de fato executou.

**Fonte no X.** [@yogsec — 19/10/2026 — post](https://x.com/yogsec/status/2112224724902433026)

*Resumo fiel do post:* O autor descreve XSS via sinais de reflexão: input do usuário reaparecendo sem encoding no corpo HTML, em atributos ou em strings JS, típico de buscas, perfis e páginas de erro. Sugere um payload de script e considera popup executado ou reflexão não escapada no source como sinal.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-070"></a>

### 070. XSS armazenado em nome, bio ou comentário dispara no browser de quem visualiza depois

**Categoria:** XSS e cliente

**Princípio e por que importa.** O input é gravado e reapresentado a outro usuário (ou a você, noutra sessão) sem encoding. Diferente do refletido, o vetor de entrega é o próprio dado persistido. Se outro papel (admin, colega de workspace, visitante público) renderiza o campo, o impacto sobe. Stored em perfil público é o caso típico; stored só visível para você mesmo pode ser self-XSS.

**Quando se aplica.** Campos persistentes: nome, assinatura, comentários, tickets, nomes de arquivo renderizados, webhooks exibidos.

**Como validar em alvo autorizado ou laboratório.** 1) Grave um marcador na conta A. 2) Abra o recurso com a conta B ou com um papel que a política forneça. 3) Se executar, prefira um alerta com document.domain ou um canário. 4) Remova o payload do campo depois — limpeza faz parte do teste responsável. 5) Não deixe stored XSS em campos que terceiros reais possam abrir.

**Exemplo hipotético.** Hipótese: o display name de A contém <img src=x onerror=alert(document.domain)>. O usuário B, ao ver o diretório do time, executa JS na origem do app.

**Evidência e critério de sucesso.** O valor gravado, a página vista por B, e a execução. Depois, print do campo já higienizado.

**Armadilha e falso positivo.** Se só A vê o próprio perfil, muitos programas classificam como self-XSS. Mostre o visor distinto (B ou admin).

**Fonte no X.** [@yogsec — 07/11/2026 — post](https://x.com/yogsec/status/2118988502302122079)

*Resumo fiel do post:* O autor descreve stored XSS em sinais de perfil: display name, bio e comentários renderizados em páginas públicas ou administrativas. Sugere um payload de imagem com onerror e trata um popup no carregamento da página como confirmação.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-071"></a>

### 071. Blind XSS: campos que um painel interno renderiza depois (tickets, User-Agent, notas)

**Categoria:** XSS e cliente

**Princípio e por que importa.** Você não vê a reflexão. Um payload que “telefonará” para um colaborador seu quando (e se) for renderizado num contexto privilegiado é a forma ética de detectar. O impacto potencial é alto (browser de um atendente). Por isso o payload deve ser mínimo, identificável como pesquisa autorizada, e você não deve persistir acesso se um callback administrativo chegar.

**Quando se aplica.** Formulários de contato, nomes em pedidos, headers que o backoffice registra (User-Agent, Referer), currículos, pedidos de nota fiscal. Confirme que a política permite esse tipo de payload outbound.

**Como validar em alvo autorizado ou laboratório.** 1) Use um serviço de blind XSS que você controla, com um payload que só identifique o URL de execução e o Host — não um framework de takeover. 2) Preencha apenas campos do alvo autorizado, identificando-se como researcher se a política pedir. 3) Espere o callback; não assedie equipes. 4) Se vier um callback de um painel, capture o mínimo (origem, path) e reporte sem explorar a sessão alheia. 5) Peça no relatório que removam o payload.

**Exemplo hipotético.** Hipótese: o campo “observações do pedido” da sua compra de teste dispara horas depois um callback cujo Referer é https://admin.alvo.com/tickets/.... Você reporta o URL e não navega autenticado como o atendente.

**Evidência e critério de sucesso.** O campo alimentado, o timestamp do callback, o host/path de origem. Screenshots de dados de clientes reais no painel ultrapassam o mínimo.

**Armadilha e falso positivo.** Não use payloads pensados para roubar cookies e manter acesso. Callback sozinho, sem prova de execução privilegiada, pode ser um preview automático inofensivo — analise o contexto.

**Fonte no X.** [@yogsec — 16/10/2026 — post](https://x.com/yogsec/status/2110962119038669113)

*Resumo fiel do post:* O autor descreve Blind XSS em campos que administradores veem depois — tickets de suporte, feedback, User-Agent, notas de pedido — e sugere um script cujo src aponta a um colaborador. Se disparar no painel admin, indica blind XSS com possível impacto de sessão administrativa (o tweet corta).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-072"></a>

### 072. DOM XSS: o sink innerHTML (e similares) interpreta markup que veio de um source controlável

**Categoria:** XSS e cliente

**Princípio e por que importa.** No DOM XSS, o servidor pode até escapar o HTML inicial; o JavaScript no browser lê location, hash, fragment, postMessage ou um dataset e escreve em innerHTML, outerHTML, document.write, eval ou jQuery.html. O PoC às vezes não aparece no “view source” do primeiro response — só depois que o JS roda. Hunters que só olham o HTML estático perdem a classe.

**Quando se aplica.** SPAs, widgets, preview de markdown, leitores de query string no cliente, e listeners de postMessage.

**Como validar em alvo autorizado ou laboratório.** 1) No DevTools, busque innerHTML, outerHTML, insertAdjacentHTML, document.write no JS do alvo. 2) Identifique o source (location.hash, URLSearchParams, data-*). 3) Construa uma URL sua que carregue o source com markup mínimo. 4) Confirme execução. 5) Não precise de ferramentas pesadas: breakpoints e um marcador costumam bastar.

**Exemplo hipotético.** Hipótese: o app faz el.innerHTML = location.hash.slice(1). A URL https://app.alvo.com/#<img src=x onerror=alert(document.domain)> executa só no cliente.

**Evidência e critério de sucesso.** O trecho de JS, a URL, e a execução. Se o framework usa sanitizer (DOMPurify) e o alert não dispara, não force um “quase XSS”.

**Armadilha e falso positivo.** DOM clobbering e mXSS são variações avançadas; só descreva as que você de fato observou no código, não um catálogo inteiro.

**Fonte no X.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118537055617867906)

*Resumo fiel do post:* O autor descreve DOM XSS via sinks innerHTML: código client-side que pega um valor e o atribui a innerHTML (o tweet corta ao detalhar sources). A tese é procurar essa atribuição perigosa.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-073"></a>

### 073. Upload que serve HTML/SVG com Content-Type errado vira XSS armazenado no domínio de arquivos

**Categoria:** XSS e cliente

**Princípio e por que importa.** Dois controles precisam falhar juntos (ou um só, dependendo do browser): aceitar um conteúdo ativo e servi-lo com um Content-Type (e sniffing) que o navegador execute. Forçar image/png no upload não muda o que o servidor armazenou se ele não revalida o byte mágico e não define Content-Type seguro na saída. Se o arquivo é servido no mesmo site (não num bucket com domínio morto), o JS roda na origem do app — stored XSS com vetor de entrega (você manda o link, ou uma página do app o embute).

**Quando se aplica.** Avatares, tickets com anexo, “importar logo”, mensagens de chat com arquivo.

**Como validar em alvo autorizado ou laboratório.** 1) Envie um SVG ou HTML inofensivo com alerta de document.domain, respeitando extensões permitidas se necessário (arquivo.svg). 2) Observe o Content-Type da resposta de download. 3) Abra a URL num browser. 4) Se executar na origem do app, registre. 5) Remova o arquivo depois.

**Exemplo hipotético.** Hipótese: avatar.svg é aceito e servido de https://app.alvo.com/uploads/uid/avatar.svg com Content-Type image/svg+xml, executando script ao ser aberto ou embutido.

**Evidência e critério de sucesso.** O request de upload, os headers de serviço do arquivo, e a execução. Servido como attachment download com application/octet-stream e Content-Disposition attachment pode mitigar — descreva o que o browser realmente fez.

**Armadilha e falso positivo.** Arquivo num domínio separado sem cookies da origem principal pode reduzir o impacto para “só o domínio estático”. Não infle para ATO sem evidência de cookie ou token acessível.

**Fonte no X.** [@yogsec — 17/10/2026 — post](https://x.com/yogsec/status/2111320940479238613)

*Resumo fiel do post:* O autor descreve XSS via bypass de Content-Type em upload: avatares, documentos ou anexos. O teste é enviar HTML ou SVG forçando Content-Type image/png ou text/plain e depois abrir a URL do arquivo; se o browser interpretar o conteúdo real, há XSS.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-075"></a>

### 075. Uma CSP “bonita” pode ainda deixar caminhos de script — avalie o impacto real, não o header isolado

**Categoria:** XSS e cliente

**Princípio e por que importa.** CSP é um conjunto de diretivas. unsafe-inline, wildcards em script-src, JSONP permitidos, hosts que você consegue postar, ou a ausência de strict-dynamic mudam o que um XSS de fato consegue fazer. Inversamente, a falta de CSP não é, sozinha, um bug pagável na maioria dos programas. Hunters reportam “sem CSP” o tempo todo e tomam N/A. A análise útil é: dado um sink de XSS, a CSP bloqueia ou não o PoC? Há bypass real via host permitido?

**Quando se aplica.** Quando você já tem um sink (ou está avaliando a profundidade de um XSS) e quando a política menciona headers.

**Como validar em alvo autorizado ou laboratório.** 1) Leia o header Content-Security-Policy da página autenticada. 2) Identifique script-src, object-src, base-uri, frame-ancestors. 3) Se houver XSS candidato, teste o PoC com a CSP ativa — o browser é o juiz. 4) Se a CSP permite um host no qual você pode hospedar JS (e esse host está no escopo ou é um serviço de upload do próprio alvo), documente a cadeia. 5) Não reporte “faltou CSP” sem um impacto associado, salvo se o programa pagar por higiene de headers.

**Exemplo hipotético.** Hipótese: script-src 'self' https://uploads.alvo.com. Você já pode subir um .js no uploads (dica 073/074); a CSP, que parecia sólida, na prática autoriza o seu arquivo.

**Evidência e critério de sucesso.** O header, o sink e o PoC que executa (ou a prova de que a CSP bloqueou todas as tentativas razoáveis). Header ausente isolado raramente basta.

**Armadilha e falso positivo.** Não apresente “bypass de CSP” como finding independente se não há XSS. CSP não é um muro que se “vence” por esportes; ela altera o impacto de outro bug.

**Fonte no X.** [@NitinGavhane_ — 25/10/2026 — post](https://x.com/NitinGavhane_/status/2114316567618130170)

*Resumo fiel do post:* No “Day 62/999”, o autor recomenda testar a Content Security Policy pelo impacto no mundo real, porque um header de CSP pode parecer seguro e ainda assim permitir caminhos inseguros de execução de script.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-076"></a>

### 076. Prototype pollution: mesclar JSON do usuário no objeto base pode alterar o comportamento do app

**Categoria:** XSS e cliente

**Princípio e por que importa.** Em JavaScript, objetos herdam de Object.prototype. Se a aplicação copia chaves do usuário recursivamente sem bloquear __proto__, constructor ou prototype, propriedades “globais” passam a existir em objetos que o código mais tarde consulta (isAdmin, isAuthenticated, layout). Pode ser o degrau de um gadget até XSS, bypass de check, ou RCE em stacks Node específicas. Isolada, a poluição precisa de um gadget para ter impacto elegível — e é isso que a triagem pedirá.

**Quando se aplica.** APIs que fazem deep merge de preferências, filtros, configs; libs lodash pick/merge antigas; query parsers que aceitam [] aninhado.

**Como validar em alvo autorizado ou laboratório.** 1) Envie um merge com uma propriedade inócua e única no __proto__ (por exemplo um marcador seu). 2) Depois crie/obtenha outro objeto e veja se o marcador aparece. 3) Se aparecer, procure no JS client ou no comportamento do server um gadget (um if (obj.isAdmin), um innerHTML baseado numa config). 4) Demonstre o gadget com o menor efeito possível. 5) Não tente gadgets de RCE de Node em produção além de um eco controlado, se é que algum se aplicar; prefira impactar a lógica da aplicação.

**Exemplo hipotético.** Hipótese: POST /prefs {"__proto__":{"theme":"MARCADOR"}} faz com que uma página posterior trate theme como definido em objetos vazios e reflita o valor num sink HTML — cadeia até XSS. Sem sink, você reporta a poluição como potencial e deixa claro o que faltou.

**Evidência e critério de sucesso.** O payload, um objeto posteriormente afetado, e o gadget se existir. Poluição sem gadget costuma ser informativa.

**Armadilha e falso positivo.** Muitos runtimes modernos bloqueiam __proto__ no parse. Um 200 ecoando o JSON não significa que o prototype mudou.

**Fonte no X.** [@yogsec — 25/10/2026 — post](https://x.com/yogsec/status/2114242781552234849)

*Resumo fiel do post:* O autor descreve prototype pollution via fuzzing de payload: endpoints de merge JSON, parsers de query string e parâmetros como __proto__[x]=y. Sugere enviar {"__proto__":{"isAdmin":true}} e observar se a propriedade vaza para objetos novos ou altera o comportamento da aplicação.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-077"></a>

### 077. WebSocket sem validação de Origin pode vazar dados da sessão do browser da vítima

**Categoria:** XSS e cliente

**Princípio e por que importa.** O handshake de WebSocket não é sujeito ao Same-Origin Policy da mesma forma que o XHR. Se o servidor aceita qualquer Origin e autentica só pelo cookie, um site malicioso visitado pela vítima (no PoC, você mesmo) pode abrir o socket e ler/escrever em nome dela. Chats e cotações ao vivo carregam dados sensíveis. O PoC é um HTML seu que tenta o handshake com as credenciais do seu browser logado no alvo.

**Quando se aplica.** Apps com wss:// no Network, especialmente se o cookie de sessão não é Restricted / se não há token extra no protocolo.

**Como validar em alvo autorizado ou laboratório.** 1) Observe o handshake legítimo (Origin, cookies, subprotocolo, primeiro frame). 2) Sirva numa origem que você controla uma página que tenta new WebSocket("wss://alvo/...") enquanto você está logado no alvo noutra aba. 3) Se conectar e receber dados da conta A, há a falha. 4) Não envie mensagens ofensivas a outros usuários do chat. 5) Complemente verificando se um token explícito (não cookie) é exigido — se for, o risco cai.

**Exemplo hipotético.** Hipótese: a página no seu laboratório, aberta no mesmo browser em que A está logado em app.alvo.com, recebe pelo socket a lista de notificações privadas de A.

**Evidência e critério de sucesso.** O handshake com Origin estrangeira aceito, um frame com dado da conta A, e a ausência de token extra. Handshake recusado é o comportamento correto.

**Armadilha e falso positivo.** Sockets pensados para dados públicos (placar, status) podem aceitar qualquer Origin de propósito. Mostre dado autenticado.

**Fonte no X.** [@yogsec — 20/10/2026 — post](https://x.com/yogsec/status/2112620092559421910)

*Resumo fiel do post:* O autor descreve sequestro de WebSocket por ausência de checagem de Origin: endpoints wss usados para chat, notificações ou dados ao vivo. O teste é iniciar um handshake cross-origin a partir de outro site e ver se o servidor valida o Origin.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

## SSRF e validação de impacto

<a id="dica-080"></a>

### 080. SSRF em nuvem: quando o app busca uma URL sua, o destino interno é a pergunta — a prova deve ser mínima

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** SSRF é o servidor fazendo um request que o cliente escolheu. Em nuvem, destinos especiais (metadados, redes internas, localhost de consoles) aumentam o impacto — e também o risco de extrapolar a autorização se você puxar segredos de infraestrutura. O finding vale quando você demonstra que o servidor saiu até um destino que o usuário não deveria alcançar. A elegibilidade costuma crescer com a prova de alcance interno, não com o volume do que você leu lá.

**Quando se aplica.** Importadores de URL, webhooks, geradores de preview/PDF, oEmbed, “fetch image from URL”, hooks de CI. Confirme que testes de SSRF estão permitidos.

**Como validar em alvo autorizado ou laboratório.** 1) Aponte o parâmetro para um canário que você controla e confirme o hit (User-Agent, IP de origem). Isso já prova que o servidor busca. 2) Se a política e o bom senso permitirem um probe interno, use um destino inofensivo (por exemplo um serviço de health documentado, ou apenas a comparação de tempo/erro entre um IP interno e um externo). 3) Não baixe o documento de credenciais de metadados nem persista chaves. Muitos programas aceitam o hit no canário + um erro característico de metadata (timeout vs 401 de IMDS) como prova. 4) Pare no mínimo. 5) Relate o sink e o alcance, não um pacote de secrets.

**Exemplo hipotético.** Hipótese: POST /preview {"url":"https://canario.seu-lab"} gera um hit no seu log vindo da infra do alvo. Um segundo teste para um endereço de metadata devolve uma resposta claramente distinta (código/tamanho/tempo), sem você baixar roles.

**Evidência e critério de sucesso.** Log do canário e a diferença de comportamento para o destino interno, sem anexar credenciais. “Apenas 200” no preview não prova SSRF (pode ser um placeholder).

**Armadilha e falso positivo.** Acessar 169.254.169.254 e copiar tokens de role extrapola a evidência mínima e pode violar regras do programa ou a lei. Não faça isso.

**Fonte no X.** [@gustavorobertux — 03/11/2026 — post](https://x.com/gustavorobertux/status/2117617803154883015)

*Resumo fiel do post:* No “Bug Bounty Tip #3/30”, o autor chama SSRF de mina de ouro em nuvem e sugere, quando o app busca uma URL fornecida, apontar a serviços internos, citando o endereço de metadados da AWS e um host interno (o tweet corta). Este guia mantém o sink e exige prova mínima, sem coleta de credenciais de instância.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-081"></a>

### 081. Geradores de PDF que renderizam HTML são sinks clássicos de SSRF (e às vezes de XSS no renderer)

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** O motor de PDF (headless Chrome, wkhtmltopdf, etc.) é um browser do lado do servidor. Tags <img>, <iframe>, <link> e CSS url() disparam fetches com o ponto de vista da infra, não do seu laptop. Mesmo que o parâmetro “url” público seja filtrado, um campo de “observações da fatura” que aceita HTML limitado pode ser o verdadeiro sink.

**Quando se aplica.** Exportar fatura, recibo, certificado, ticket ou “salvar como PDF”. Também “URL para renderizar”.

**Como validar em alvo autorizado ou laboratório.** 1) Coloque num campo da sua fatura de teste uma imagem apontando ao seu canário: <img src="https://canario.seu-lab/pdf.png">. 2) Exporte o PDF e veja se o canário registrou o hit (isso é SSRF/out-of-band). 3) Se o PDF embutir o conteúdo da resposta, você também tem um canal de leitura. 4) Não aponte para metadata com o objetivo de colar chaves no PDF. 5) Limpe o campo depois.

**Exemplo hipotético.** Hipótese: a fatura da conta A inclui a img do canário; ao gerar o PDF, seu servidor recebe um GET do IP do worker de render. O PDF mostra até um pedaço da resposta se o destino devolver uma imagem.

**Evidência e critério de sucesso.** Campo enviado, PDF gerado, log do canário. Se houver conteúdo interno no PDF, recorte o mínimo (por exemplo um título de página de status), jamais um secret.

**Armadilha e falso positivo.** Alguns renderers bloqueiam destinos privados. Um PDF sem a imagem pode ser só CSS quebrado, não prova negativa absoluta — olhe o canário.

**Fonte no X.** [@yogsec — 14/10/2026 — post](https://x.com/yogsec/status/2110219260295581707)

*Resumo fiel do post:* O autor descreve SSRF via gerador de PDF: POST /generate-pdf, /export?url= ou faturas/relatórios que renderizam HTML. Sugere injetar URLs internas em campos renderizados, por exemplo via <img src="http://169.254.169.254/latest/meta-data/"> ou iframe (o tweet corta).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-082"></a>

### 082. Parsers de URL discordam: barras invertidas e @ podem fazer a validação ver um host e o fetch ver outro

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** RFC, browsers, linguagens e libs de “URL allowlist” não concordam sobre userinfo (@), backslash, slashes, IDN e redirecionamentos. Allowlists baseadas em string são especialmente frágeis. É o motivo clássico de “nós bloqueamos localhost” e mesmo assim o worker busca localhost. O teste ético demonstra o diferencial com um canário + um host permitido, não com extração de metadata.

**Quando se aplica.** Qualquer filtro que diga “só nosso CDN” ou “não pode IP interno”, implementado em aplicação (não só em firewall).

**Como validar em alvo autorizado ou laboratório.** 1) Confirme o bloqueio básico (um destino interno óbvio é recusado). 2) Teste variações de parsing usando o seu canário como um dos lados (por exemplo userinfo@canario, backslash, porta, URL encoded). 3) Use o host allowlisted do próprio alvo no outro lado. 4) Veja qual host recebeu o fetch. 5) Evite destinos de metadata se o canário já provou o bypass do filtro.

**Exemplo hipotético.** Hipótese: o filtro aceita qualquer URL que “termine” com cdn.alvo.com. O valor http://canario.seu-lab\@cdn.alvo.com faz o validador aprovar e o fetch bater no canário.

**Evidência e critério de sucesso.** O valor enviado, a decisão do filtro, e o host que de fato recebeu a conexão (log do canário ou erro característico).

**Armadilha e falso positivo.** Não trate cada encoding como um bug separado (IPv6, octal, backslash) se todos contornam o mesmo filtro — agrupe e cite as variantes que funcionaram.

**Fonte no X.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118514436613013785)

*Resumo fiel do post:* O autor descreve bypass de SSRF por diferencial de parser (confusão de barra invertida e @): parâmetros validados por um parser e buscados por outro (url, next, webhook, image). Cita o payload http://169.254.169.254\@allowed-host.com/ — o validador pode ver um host e o fetcher, outro (o tweet corta).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-083"></a>

### 083. Representações alternativas de loopback (IPv6, octal, decimal) enganam blocklists literais

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** Blocklists por string perdem para a criatividade numérica: [::1], 127.0.0.1 em octal, 2130706433 em decimal, 0.0.0.0, 127.1, nomes internos (metadata.google.internal). O fetcher resolve e conecta; o filtro comparou texto. Complementa a dica 082 (parser) com a dica de representação. Juntas, ensinam a não parar no primeiro “localhost blocked”.

**Quando se aplica.** Após um bloqueio literal de localhost/127.0.0.1. Use com moderação e prefira provar com um serviço interno inofensivo ou com diferença de erro, não com coleta de secrets.

**Como validar em alvo autorizado ou laboratório.** 1) Documente o bloqueio original. 2) Tente uma ou duas representações alternativas apontando primeiro a um canário que imite o formato (para ver se o filtro é só textual). 3) Se o alvo aceitar um IP “estranho” e o comportamento (tempo, erro) indicar conexão local, registre. 4) Não faça uma wordlist enorme de encodings contra o host de produção (barulho, possível WAF, cara de scan). 5) Agrupe no mesmo relatório.

**Exemplo hipotético.** Hipótese: url=http://127.0.0.1 é recusado; url=http://[::1]/ devolve a página interna de status do próprio app com um banner característico, sem você navegar além disso.

**Evidência e critério de sucesso.** O bloqueio original, a variante aceita, e um recorte mínimo da resposta interna (um título), não um dump.

**Armadilha e falso positivo.** Alguns fetchers não falam IPv6; timeout não é prova positiva. Também não apresente dez encodings como dez dicas/bugs.

**Fonte no X.** [@yogsec — 07/11/2026 — post](https://x.com/yogsec/status/2119074806192808025)

*Resumo fiel do post:* O autor descreve SSRF via IPv6 e encodings decimal/octal quando 127.0.0.1 e localhost estão bloqueados em parâmetros url, fetch, proxy, dest ou target. Cita http://[::1]/ e http://0177.0.0.1/ como exemplos (o tweet corta).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-084"></a>

### 084. Status 200 não prova SSRF: prove o fetch (canário, conteúdo interno ou diferença clara de tempo/erro)

**Categoria:** SSRF e validação de impacto

**Princípio e por que importa.** Três evidências, em ordem de qualidade: (1) o seu canário recebeu o request do servidor; (2) a resposta da API contém um pedaço identificável do destino; (3) o tempo ou o tipo de erro muda de forma reproduzível entre destinos vivos, fechados e inválidos. A opção 3 é a mais fraca e mais sujeita a falso positivo. Relatórios de SSRF baseados só em “a API devolveu 200 com a URL que eu mandei” são rejeitados o tempo todo — o servidor pode ter salvo a string sem buscar.

**Quando se aplica.** Qualquer sink potencial de SSRF, inclusive os das dicas 080–083. Esta ficha é o critério de qualidade que amarra todas elas.

**Como validar em alvo autorizado ou laboratório.** 1) Sempre comece pelo canário que você controla. 2) Compare um host inexistente, um porto fechado e um porto aberto seu. 3) Só fale em timing se a diferença for grande e estável (vários samples), não um jitter de 30 ms. 4) Nunca use a “prova” como desculpa para varrer a rede interna porta a porta — isso é o tipo de intensidade que programas tratam como ataque. 5) Escreva no relatório qual das três evidências você tem.

**Exemplo hipotético.** Hipótese: url=https://canario.seu-lab registra GET / com User-Agent do worker. url=http://127.0.0.1:9 (porta provavelmente fechada) demora e cai; url=http://127.0.0.1:80 devolve um HTML de nginx interno. Você reporta 1 + um recorte do HTML, e não um scan 1–65535.

**Evidência e critério de sucesso.** Log do canário e/ou recorte interno e/ou tabela curta de timings. 200 com {"status":"ok"} sem esses elementos não basta.

**Armadilha e falso positivo.** Diferença de tempo pode ser rate-limit, fila ou antivirus de upload. Trate timing como apoio, não como prova única se puder evitar.

**Fonte no X.** [@yogsec — 03/11/2026 — post](https://x.com/yogsec/status/2117510546547237116)

*Resumo fiel do post:* O autor descreve SSRF via fuzzing em importadores de imagem, webhooks, geradores de PDF e parâmetros url/image/fetch, sugerindo http://127.0.0.1:80. Diz que conteúdo interno na resposta ou diferença de timing em relação a um fetch externo pode indicar SSRF (o tweet corta).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

## Uploads, cache, CORS e outros vetores

<a id="dica-074"></a>

### 074. Todo endpoint de upload merece um checklist: SVG, tipo real, nome com traversal, onde o arquivo é servido

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** Upload é uma família, não um teste só de extensão. Conteúdo, MIME, nome, local de armazenamento e local de serviço são controles independentes. RCE via PHP só existe se o servidor interpretar o arquivo como código — o que em stacks modernas (S3 + CDN) muitas vezes não acontece. Iniciantes enviam um .php, tomam 200 e reportam RCE. A pergunta certa é: o arquivo foi interpretado onde, com que usuário, e o que isso executou?

**Quando se aplica.** Qualquer “anexar”, incluindo importadores de planilha e avatares. RCE apenas se o contexto (servidor de aplicação servindo o upload) tornar isso plausível e a política permitir o teste.

**Como validar em alvo autorizado ou laboratório.** 1) SVG/HTML para XSS (dica 073). 2) Compare extensão, MIME declarado e magic bytes. 3) Tente um nome com caracteres de path apenas o suficiente para ver se o arquivo escapa o diretório de upload — confirme listando o que você mesmo enviou, sem sobrescrever arquivos do sistema. 4) Identifique o host que serve o arquivo. 5) Só tente artefatos interpretáveis (ex.: um arquivo estático inofensivo com extensão de script) se houver evidência de que a origem os executa; não plante webshells persistentes. Se um eco mínimo (phpinfo desativado, ou um marcador inócuo) confirmar execução, pare e reporte.

**Exemplo hipotético.** Hipótese: o nome avatar.png/../../notas.txt faz o app gravar um arquivo que depois é lido por outro endpoint seu. Ou o SVG executa. Já um .php baixado como anexo do S3, sem execução, não é RCE.

**Evidência e critério de sucesso.** Para XSS, execução; para traversal, o local final do seu arquivo; para “RCE”, output da interpretação, não o mero upload. Remova os arquivos de teste.

**Armadilha e falso positivo.** Não envie webshells com capacidade de proxy ou exfiltração. Muitos programas tratam isso como violação mesmo quando upload está in-scope. Prove o mínimo.

**Fonte no X.** [@gustavorobertux — 08/11/2026 — post](https://x.com/gustavorobertux/status/2119429740624855344)

*Resumo fiel do post:* No “Bug Bounty Tip #8/30”, o autor pede para testar todo upload como se a vida dependesse disso e lista: SVG com script (stored XSS), arquivo PHP/ASPX (RCE), nome com path traversal (../../shell.php) e verificar se o arquivo é servido a partir de… (o tweet corta).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-078"></a>

### 078. CORS permissivo permite que um site não confiável leia respostas autenticadas do browser da vítima

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** CORS é um relaxamento controlado da Same-Origin Policy. Se o servidor reflete qualquer Origin e ainda envia Access-Control-Allow-Credentials: true, o JavaScript de um terceiro consegue ler o JSON autenticado. O impacto é equivalente a CSRF “com leitura”: o site visitado extrai /api/me, não só dispara uma ação. É uma classe clássica e bem paga quando o endpoint devolve PII ou tokens.

**Quando se aplica.** APIs com cookies de sessão (credentialed). Bearer tokens em localStorage não são enviados automaticamente a um terceiro — o cenário crítico é cookie ou header que o browser anexe sozinho.

**Como validar em alvo autorizado ou laboratório.** 1) Recrie um GET autenticado da conta A. 2) Adicione Origin: https://seu-lab.example e veja ACAO e ACAC nos headers. 3) Se ACAO refletir seu Origin e ACAC for true, monte uma página no seu laboratório que faça fetch(..., {credentials:'include'}) para o endpoint e mostre o JSON da conta A (você estará logado). 4) Teste também o preflight (OPTIONS) se o request não for “simples”. 5) Não aponte essa página a usuários reais.

**Exemplo hipotético.** Hipótese: Origin: https://seu-lab.example devolve ACAO: https://seu-lab.example e ACAC: true em GET /api/me. Sua página laboratório alerta o e-mail da conta A.

**Evidência e critério de sucesso.** Headers da resposta, o HTML do PoC (no seu host) e o dado lido da conta A. ACAO * sem credenciais é muito menos grave (não lê respostas autenticadas por cookie).

**Armadilha e falso positivo.** Refletir Origin em um endpoint público sem credenciais raramente é elegível. ACAC true + ACAO * é inválido nos browsers (eles bloqueiam) — confirme o comportamento real do navegador, não só o header.

**Fonte no X.** [@NitinGavhane_ — 26/10/2026 — post](https://x.com/NitinGavhane_/status/2114640896478347280)

*Resumo fiel do post:* No “Day 63/999”, o autor recomenda testar configurações de CORS que possam expor dados sensíveis: uma política permissiva pode permitir que um site não confiável leia respostas do browser de um usuário autenticado.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-079"></a>

### 079. Três quebras clássicas de CORS: reflexão literal, wildcard disfarçado e regex frouxa

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** A implementação da allowlist costuma falhar de três jeitos previsíveis: (1) ecoar a Origin recebida; (2) tratar “*.alvo.com” de um jeito que aceita alvo.com.atacante.tld; (3) uma regex mal ancorada que aceita alvo.com.evil.tld ou alvoocom. Saber qual modo quebrou ajuda a escrever um PoC mínimo e um relatório que a engenharia reconhece na hora.

**Quando se aplica.** Depois do teste genérico da dica 078, se o primeiro Origin aleatório não passou — ainda pode passar uma variação “parecida” com o domínio real.

**Como validar em alvo autorizado ou laboratório.** 1) Reflexão: Origin totalmente distinta. 2) Prefixo/sufixo: https://app.alvo.com.seu-lab.example e https://seu-lab.example/app.alvo.com. 3) Regex: https://notalvo.com, https://alvo.com.evil, https://alvo.com%00.seu-lab se fizer sentido. 4) Sempre combine com ACAC e um fetch real no browser. 5) Documente qual variação foi aceita.

**Exemplo hipotético.** Hipótese: o servidor aceita Origin https://app-alvo.com.seu-lab.example porque a checagem era endsWith("alvo.com") mal aplicada, ou aceita https://alvo.com.evil.seu-lab por uma regex /alvo\.com/ sem âncoras.

**Evidência e critério de sucesso.** A Origin exata aceita, ACAO/ACAC e o fetch lendo um endpoint autenticado da conta A.

**Armadilha e falso positivo.** Não reporte as três variações como três bugs se for o mesmo parser. É um finding com três tentativas, uma causa.

**Fonte no X.** [@Commanak46 — 02/11/2026 — post](https://x.com/Commanak46/status/2117292447944613909)

*Resumo fiel do post:* O autor afirma que CORS mal configurado tem uma das melhores relações esforço/retorno e lista três modos típicos de quebra: reflexão verbatim da Origin, wildcard falso e regex quebrada, mencionando ainda um PoC. Este guia elabora esses três modos a partir dessa lista, sem inventar o conteúdo de links externos.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-085"></a>

### 085. Validação de upload é uma pilha: extensão, MIME, magic bytes, nome, extração de arquivo e ACL do resultado

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** Cada camada pode ser a que falha. Um filtro de extensão não olha o conteúdo; um antivirus olha o conteúdo e ignora o nome; um unzip pode escrever caminhos do arquivo (zip slip); o objeto resultante pode ficar público no storage. É o complemento sistemático da dica 074. Aqui o foco são archives e a ACL do arquivo depois de salvo — dois sinks que a checklist curta do outro post só aponta de relance.

**Quando se aplica.** Importadores de ZIP/DOCX/XLSX (que são zips), “upload de backup”, avatares e qualquer storage que devolva uma URL.

**Como validar em alvo autorizado ou laboratório.** 1) Envie um arquivo cujo conteúdo não bate com a extensão (PNG verdadeiro com nome .html e o inverso) e veja o que é servido. 2) Inspecione Content-Type de saída. 3) Num ZIP de teste criado por você, inclua um nome com traversal controlado apontando para um path que você consiga verificar sem sobrescrever sistema (ou observe se o servidor recusa). 4) Após o upload, tente acessar a URL sem autenticação e com outra conta sua. 5) Remova os arquivos.

**Exemplo hipotético.** Hipótese: o ZIP de importação extrai um arquivo com nome que escapa o diretório de destino, ou a URL https://files.alvo.com/u/UUID fica pública e lista o documento privado da conta A quando aberta no browser anônimo.

**Evidência e critério de sucesso.** Para zip slip, o caminho final observado com um arquivo seu; para ACL, o GET anônimo vs autenticado. Não tente sobrescrever configs do servidor.

**Armadilha e falso positivo.** DOCX/XLSX contendo XML (relativos à dica 090) são outro sink. Separe os findings: extração, XSS, XXE e ACL não são um único bug a menos que formem cadeia real.

**Fonte no X.** [@NitinGavhane_ — 12/10/2026 — post](https://x.com/NitinGavhane_/status/2109651982743224616)

*Resumo fiel do post:* No “Day 49/999”, o autor lista o que checar em uploads: extensão versus conteúdo real, validação de MIME, normalização do nome, renderização de SVG e documentos, comportamento de extração de arquivos (archives) e controles de acesso aos arquivos enviados.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-086"></a>

### 086. O perigo muitas vezes começa depois do upload: parsers, thumbnails, antivírus e transcoders

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** Pipelines pós-upload (ImageMagick, ffmpeg, LibreOffice, extratores de metadados, OCR) têm histórico longo de falhas de parsing. O arquivo passa a ser input de um programa complexo rodando na infra do alvo. Mesmo um upload “bem validado” no sentido de extensão pode explodir no thumbnail. O impacto vai de disclosure (erro verboso, conteúdo de arquivos adjacentes) até RCE em casos graves — estes últimos devem ser provados com o mínimo e preferencialmente primeiro em laboratório.

**Quando se aplica.** Avatares que geram vários tamanhos, “otimizar vídeo”, preview de documentos, leitura automática de EXIF/GPS, antivírus que devolve o nome da ameaça.

**Como validar em alvo autorizado ou laboratório.** 1) Envie um arquivo válido mínimo e observe os jobs (thumb, scan). 2) Envie um arquivo levemente malformado para ver erros verbosos (paths, versões de lib). 3) Se a política e a ética permitirem testes de parser, use amostras conhecidas de laboratório adaptadas para um eco inofensivo — não um exploit destrutivo. 4) Verifique se metadados EXIF (GPS, comentários) são expostos a outros usuários. 5) Remova os arquivos e os previews.

**Exemplo hipotético.** Hipótese: o comentário EXIF do seu JPEG aparece na API pública do avatar; ou um PDF malformado faz o worker devolver um stack trace com caminhos internos e versão do Ghostscript, o que já é disclosure útil para o restante da caça.

**Evidência e critério de sucesso.** O arquivo (ou a descrição dele), o job, e o efeito (metadado vazado, erro verboso, execução mínima). Não anexe malware real.

**Armadilha e falso positivo.** Não envie amostras de exploits públicos de ImageMagick/ffmpeg contra produção sem certeza da política — o efeito pode ser DoS no worker. Comece pelo disclosure de metadados e pelos erros.

**Fonte no X.** [@NitinGavhane_ — 14/10/2026 — post](https://x.com/NitinGavhane_/status/2110271861250727965)

*Resumo fiel do post:* No “Day 51/999”, o autor observa que o upload é só metade da superfície: o que acontece depois que o arquivo é enviado pode revelar falhas sérias (processamento, parsers, conversões).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-087"></a>

### 087. Web cache deception: o CDN cacheia uma página autenticada porque o path “parece” estático

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** O cache decide pelo path/extensão/Content-Type; a origem decide pelo cookie e roteia /profile.css para o mesmo handler de /profile. O próximo visitante (ou você, anônimo) recebe a página autenticada cacheada. É um vazamento sem XSS e sem IDOR clássico. A prova ética usa a sua própria sessão: você visita a URL “decorada” logado e depois a busca deslogado ou de outro IP/cliente.

**Quando se aplica.** Apps atrás de CDN com páginas de conta em GET, e políticas que não excluam cache issues.

**Como validar em alvo autorizado ou laboratório.** 1) Logado como A, acesse /account/settings.js ou /account/settings/foo.css (varie o sufixo). 2) Veja headers de cache (X-Cache, Age, Cache-Control). 3) Em um cliente sem cookies, peça a mesma URL e observe se o HTML da conta A aparece. 4) Se aparecer, você demonstrou o vazamento da sua própria página — pare; não tente colher páginas de outros usuários. 5) Limpe/purge se o programa oferecer canal, ou avise no relatório que o objeto pode estar no CDN.

**Exemplo hipotético.** Hipótese: GET /account/profile/logo.png logado devolve o HTML de perfil de A com Cache-Control que o CDN honra. O GET anônimo seguinte devolve o mesmo HTML, incluindo o e-mail de A.

**Evidência e critério de sucesso.** Os dois GETs (cookie vs sem cookie), headers de cache e o fragmento de PII da conta A. Não anexe cookies de sessão completos.

**Armadilha e falso positivo.** Se o CDN não cacheou (MISS sempre, ou Vary: Cookie correto), não há deception. Não force um purge agressivo que afete o site todo.

**Fonte no X.** [@yogsec — 12/10/2026 — post](https://x.com/yogsec/status/2109565780568494531)

*Resumo fiel do post:* O autor descreve Web Cache Deception: a partir de GET /account/profile, testar sufixos como /account/profile.css ou /account/profile/logo.png. Se a origem ignora o sufixo mas o CDN cacheia a resposta como estático, há risco de vazar PII, tokens ou sessão da vítima.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-088"></a>

### 088. Cache poisoning: headers não chaveados (X-Forwarded-Host, X-Original-URL) podem poluir a resposta de todos

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** A chave do cache (host + path + query, às vezes Accept) precisa incluir tudo que muda o corpo. Se X-Forwarded-Host altera links no HTML e não está na chave, você envenena a cópia pública. Diferente da deception (vaza a página de alguém), o poisoning injeta conteúdo (redirect, JS) na página de todos. O PoC ético envenena uma URL inofensiva com um marcador seu e demonstra que um segundo cliente o vê — depois pede purge.

**Quando se aplica.** GET públicos atrás de CDN, especialmente se a origem reflete Host/X-Forwarded-* em links. Alguns programas restringem testes de cache; leia a política.

**Como validar em alvo autorizado ou laboratório.** 1) Escolha uma página pública de baixo tráfego no escopo, não a homepage se puder evitar. 2) Envie um header candidato com um valor de canário. 3) Veja se o corpo mudou (links apontando ao canário). 4) Sem o header, peça de novo e veja se o veneno persistiu (HIT). 5) Reporte imediatamente e solicite invalidação; não injete script persistente.

**Exemplo hipotético.** Hipótese: GET /sobre com X-Forwarded-Host: canario.seu-lab faz o HTML referenciar https://canario.seu-lab/static/app.js e o CDN entrega isso aos pedidos seguintes sem o header.

**Evidência e critério de sucesso.** Request com header, request sem header (segundo cliente), headers de cache, recorte do HTML. Depois, confirmação de purge se possível.

**Armadilha e falso positivo.** Envenenar a home de um alvo grande afeta usuários reais — escolha a página de menor impacto. Não use a técnica para desfigurar ou para minerar.

**Fonte no X.** [@yogsec — 22/10/2026 — post](https://x.com/yogsec/status/2113139198920380541)

*Resumo fiel do post:* O autor descreve cache poisoning via headers não chaveados, apontando para endpoints GET (o tweet visível menciona essa combinação e corta). A tese é: se um header influencia a resposta mas não faz parte da chave do cache, a resposta alterada é servida a outros.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-089"></a>

### 089. SSTI: se o servidor avalia o seu texto como template, uma expressão matemática já prova o sink

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** SSTI é o motor de template (Jinja, Twig, Freemarker, Liquid, Pug) interpretando input como código de template, não como texto. A prova ética é uma aritmética ou um eco inócuo, não um payload de execução de comando. O impacto potencial é RCE, mas a triagem primeiro quer certeza de que houve avaliação. 49 no lugar de {{7*7}} é essa certeza. Ir direto para um reverse shell em produção é desproporcional e muitas vezes proibido.

**Quando se aplica.** Nomes renderizados em e-mails, assuntos, PDFs, páginas de erro, motores de campanha, “liquid templates” de lojas.

**Como validar em alvo autorizado ou laboratório.** 1) Envie marcadores das famílias {{7*7}}, ${7*7}, <%= 7*7 %>, #{7*7} em um campo seu. 2) Observe o output no HTML, no e-mail e no PDF. 3) Se 49 aparecer, documente o motor provável. 4) Não escale para listagem de arquivos ou processo, salvo se o programa exigir prova extra e autorizar explicitamente — e ainda assim prefira um objeto inócuo do próprio template (por exemplo um identificador da aplicação). 5) Limpe o campo.

**Exemplo hipotético.** Hipótese: o nome da conta A é {{7*7}} e o e-mail de boas-vindas chega com assunto “Olá, 49”. Isso basta para um relatório de SSTI de alto potencial, sem RCE demonstrada.

**Evidência e critério de sucesso.** O input, o output avaliado em pelo menos um canal (página, e-mail ou PDF) e o motor sugerido. Um eco literal de {{7*7}} significa que não houve avaliação.

**Armadilha e falso positivo.** Alguns fronts avaliam templates só no cliente (isso seria XSS/cliente, não SSTI). Mostre que a avaliação aconteceu no e-mail ou no HTML já vindo pronto do servidor.

**Fonte no X.** [@yogsec — 19/10/2026 — post](https://x.com/yogsec/status/2112295387239502110)

*Resumo fiel do post:* O autor descreve SSTI via sinais de template: input do usuário refletido em páginas renderizadas, e-mails e geradores de PDF — nomes, corpos de mensagem, exports. O payload {{7*7}} confirmando 49 na resposta indicaria server-side template injection.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-090"></a>

### 090. XXE: parsers XML (SOAP, SVG, OOXML) não deveriam resolver entidades externas

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** Entidades externas fazem o parser sair a um arquivo local ou a uma URL (e aí vira também SSRF). A prova ética moderna é apontar a entidade para o seu canário (OOB) ou resolver uma entidade interna inofensiva — não despejar /etc/passwd em produção se um callback já demonstra a resolução. O impacto clássico (leitura de arquivo, SSRF, DoS via billion laughs) é alto. Billion laughs é DoS e deve ser evitado. Leitura de arquivo deve ficar no mínimo aceito pela política.

**Quando se aplica.** Qualquer Content-Type XML, SOAP, SAML, SVG, Office, RSS, “import XML”.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique o parser. 2) Envie um XML com entidade apontando ao seu canário (http). 3) Se o canário receber o hit, você tem resolução externa (XXE/SSRF). 4) Evite file:/// de arquivos de sistema se o OOB já prova o sink; se o programa espera um arquivo, use um recurso inócuo ou o mínimo costumeiro sem espalhar o conteúdo no relatório além de uma linha. 5) Não envie payloads de expansão exponencial.

**Exemplo hipotético.** Hipótese: o upload de SVG com <!DOCTYPE x [<!ENTITY e SYSTEM "https://canario.seu-lab/xxe">]><x>&e;</x> gera um GET no canário quando o servidor normaliza o SVG.

**Evidência e critério de sucesso.** O XML (sem bombas), o log do canário e/ou um recorte mínimo de arquivo se isso tiver sido indispensável. Sem resolução, um XML rejeitado não é XXE.

**Armadilha e falso positivo.** Parsers modernos desabilitam entidades externas por padrão. Um 400 genérico é o esperado. Não insista com bombas que tirem o serviço do ar.

**Fonte no X.** [@yogsec — 04/11/2026 — post](https://x.com/yogsec/status/2117885791187996914)

*Resumo fiel do post:* O autor descreve XXE via fuzzing: uploads XML, APIs SOAP, avatares SVG e parsers DOCX/XLSX. Sugere um DOCTYPE com entidade apontando a file:///etc/passwd e trata a reflexão do conteúdo como indicativo de XXE.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-091"></a>

### 091. LFI: parâmetros de página/template que aceitam wrappers ou traversal leem arquivos locais

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** Local File Inclusion é o servidor interpolar um caminho controlável numa inclusão de arquivo. Wrappers PHP (php://filter) permitem ler o fonte sem executá-lo — uma prova mais limpa do que tentar incluir um log para RCE. Leitura de fonte ou de configuração tem impacto claro de disclosure. A prova com o próprio index (arquivo da aplicação) evita vasculhar o sistema operacional.

**Quando se aplica.** Parâmetros de idioma, template, download, view, path, document. Stacks PHP clássicas são o caso de livro, mas o padrão existe noutras.

**Como validar em alvo autorizado ou laboratório.** 1) Ache o parâmetro que muda o conteúdo da página. 2) Tente um traversal mínimo até um arquivo conhecido da própria app (por exemplo o template atual). 3) Se for PHP, o wrapper de filter em Base64 sobre um arquivo da app é uma prova elegante. 4) Não use a falha para ler chaves, shadows ou dados de clientes. 5) Não tente, neste guia, o salto LFI→RCE via logs ou uploads, a menos que você esteja num laboratório.

**Exemplo hipotético.** Hipótese: ?template=php://filter/convert.base64-encode/resource=index devolve o fonte de index.php em Base64, que você decodifica localmente e anexa um recorte.

**Evidência e critério de sucesso.** O parâmetro, o recorte decodificado do arquivo da aplicação. Sem conteúdo de arquivo, traversal que só gera 404 não basta.

**Armadilha e falso positivo.** Alguns programas aceitam /etc/passwd como prova convencional; ainda assim, prefira um arquivo da aplicação e não espalhe o arquivo inteiro se não for necessário. Não reporte path traversal em download que só devolve o seu próprio upload com outro nome — descreva o que de fato vazou.

**Fonte no X.** [@yogsec — 23/10/2026 — post](https://x.com/yogsec/status/2113642786952257717)

*Resumo fiel do post:* O autor descreve LFI em parâmetros page, lang, template e include, sugerindo o wrapper php://filter/convert.base64-encode/resource=index; uma saída em Base64 do fonte confirmaría a inclusão local.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-092"></a>

### 092. Open redirect: //destino e variações de scheme/path ainda quebram allowlists ingênuas

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** Um redirect aberto permite que um host confiável empurre o browser (e, às vezes, tokens em query) para um destino escolhido. A validação por “começa com /” falha diante de //host, /\host, https:/{host} e encoding. Sozinho, muitos programas pagam pouco ou excluem. Encadeado (OAuth, cache, phishing autenticado no domínio pai) o impacto sobe — mas o relatório deve ser honesto sobre o que você realmente encadeou.

**Quando se aplica.** Login, logout, next=, return=, continue=, deep links. Confira se a classe está in-scope.

**Como validar em alvo autorizado ou laboratório.** 1) Capture um redirect legítimo. 2) Substitua por //seu-canario, https://seu-canario e variações de barra. 3) Confirme o Location e o comportamento do browser (alguns resolvem // como scheme-relative). 4) Não construa uma lading page de phishing; o 302 para o seu canário basta. 5) Só então avalie cadeias (dica 067, dica 096).

**Exemplo hipotético.** Hipótese: /login?next=//canario.seu-lab faz o browser, após o login da conta A, ir para o seu canário. Nenhum token vazou neste caso — você reporta open redirect de severidade limitada.

**Evidência e critério de sucesso.** Request, header Location, e se necessário um har do browser. Redirect que permanece no mesmo host não é aberto.

**Armadilha e falso positivo.** javascript: URLs podem ser XSS, não só redirect — classifique corretamente. Não infle para ATO sem token/code.

**Fonte no X.** [@yogsec — 19/10/2026 — post](https://x.com/yogsec/status/2112222980189397044)

*Resumo fiel do post:* O autor descreve open redirect via fuzzing de parâmetros next, url, redirect e fluxos de login/logout. O payload //evil.com, se redirecionar para fora do domínio, indicaria a falha, com menção a escalar em seguida (o tweet corta).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-099"></a>

### 099. Deserialização insegura: objetos serializados em cookie ou parâmetro não deveriam ser confiáveis

**Categoria:** Uploads, cache, CORS e outros vetores

**Princípio e por que importa.** Deserializar dado do cliente com APIs que invocam construtores/métodos (Java ObjectInputStream, PHP unserialize, Python pickle, .NET BinaryFormatter) transforma o blob numa superfície de execução. A prova inicial é o servidor honrar uma alteração inócua do objeto (um campo de username) ou recusar/errar de um jeito que demonstre o parser. O salto para RCE via gadget chain é real em laboratório e historicamente em produção, mas gadgets prontos são desproporcionais como primeiro passo num alvo ao vivo: podem ser destrutivos ou sair do mínimo de evidência.

**Quando se aplica.** Cookies, hidden fields ou tokens com as assinaturas acima, após decodificar Base64.

**Como validar em alvo autorizado ou laboratório.** 1) Identifique a família pelo magic/prefixo. 2) Decodifique localmente e observe os campos. 3) Altere um campo inócuo da sua sessão (um nome), recodifique e reenvie — se o app tratar você com o novo valor, o blob é deserializado e confiável. 4) Para exploração além disso, prefira um laboratório com a mesma stack. 5) Não dispare cadeias de RCE contra produção; se o programa exigir prova extra, converse pelo canal oficial.

**Exemplo hipotético.** Hipótese: o cookie PHPSESS-like contém O:4:"User":1:{s:4:"role";s:4:"user";}. Recodificar role=admin (sem gadget) e ser tratado como admin na conta A já demonstra deserialização insegura com impacto de privilégio. Isso é preferível a um gadget de comando.

**Evidência e critério de sucesso.** O blob original (mascarado), a alteração inócua e o efeito. Só o fato de “parecer pickle” não é bug.

**Armadilha e falso positivo.** Não cole payloads de ysoserial/phpggc “para ver o que acontece” em produção. Além do risco, muitos programas consideram isso teste destrutivo.

**Fonte no X.** [@yogsec — 19/10/2026 — post](https://x.com/yogsec/status/2112174478264524848)

*Resumo fiel do post:* O autor descreve insecure deserialization: cookies ou parâmetros com objetos serializados em Base64, citando assinaturas de Java (rO0AB), PHP (O:), Python (gASV) e .NET (AAEAAAD). Sugere decodificar, modificar e recodificar, ou usar cadeias de gadgets (ysoserial/phpggc). O tweet corta ao falar do que acontece se o servidor aceitar; este guia restringe a validação a provas mínimas e a laboratório quando houver risco de RCE.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

## Mobile e nuvem

<a id="dica-023"></a>

### 023. Teste a API do aplicativo móvel, não apenas o site: ela costuma ser mais antiga e mais verbosa

**Categoria:** Mobile e nuvem

**Princípio e por que importa.** O binário móvel fala com endpoints /v1/, /mobile/ ou hosts api-m que o site já abandonou. Esses endpoints muitas vezes serializam o objeto inteiro (“over-posting” de resposta) enquanto a UI mostra três campos. Hunters que só abrem o www perdem uma superfície paralela, às vezes explicitamente in-scope (iOS/Android) e menos concorrida.

**Quando se aplica.** Quando a política inclui os apps ou o host da API móvel. Você precisará de um dispositivo, emulador ou da interceptação autorizada do tráfego do seu próprio app.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme escopo do bundle id e dos hosts. 2) Instale o app oficial, crie contas suas e intercepte TLS apenas se a política permitir (muitos programas aceitam; alguns restringem engenharia reversa). 3) Compare um mesmo objeto (perfil, pedido) na API web e na API móvel. 4) Procure campos extras (email de terceiros, flags internas, IDs sequenciais). 5) Aplique as mesmas trocas de ID da dica 022.

**Exemplo hipotético.** Hipótese: o site devolve {id, status}; o app em GET /mobile/orders/{id} devolve também payer_email, last4 e internal_notes do pedido do usuário B quando você troca o ID.

**Evidência e critério de sucesso.** Capture do app da sua conta, comparação lado a lado dos JSONs e demonstração de autorização. Não precisa descompilar o app se o tráfego já mostra o excesso.

**Armadilha e falso positivo.** Engenharia reversa agressiva, bypass de certificate pinning ou alteração do binário podem estar fora de escopo. Leia a política. Dado extra do seu próprio usuário pode ser informativo; o de outro usuário seu é impacto.

**Fonte no X.** [@Dave_Joe_9377 — 15/10/2026 — post](https://x.com/Dave_Joe_9377/status/2110843154211500250)

*Resumo fiel do post:* O autor recomenda testar a API do app mobile, não só o website, observando que APIs móveis frequentemente são mais antigas, menos testadas e devolvem mais dados do que o aplicativo exibe.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-093"></a>

### 093. Buckets S3 com listing público entregam inventário — e às vezes objetos que não deveriam ser públicos

**Categoria:** Mobile e nuvem

**Princípio e por que importa.** Um bucket usado para assets pode estar com ACL ou policy que permite ListBucket e/ou GetObject a anônimos. Listing não é o mesmo que leitura de objetos privados; ambos precisam ser verificados com cuidado e sem baixar acervos inteiros. O impacto varia de informativo (lista de JS públicos) a crítico (objetos com dados de clientes). A ética pede que você liste o suficiente para provar e abra no máximo um objeto que seja claramente seu ou claramente um asset já público, sem varrer PII.

**Quando se aplica.** URLs de upload, CDN na frente de S3, e políticas que incluam o storage. Confirme se cloud storage de terceiros está no escopo.

**Como validar em alvo autorizado ou laboratório.** 1) Extraia o nome do bucket de uma URL de asset do alvo. 2) Tente um GET no root do bucket (listing). 3) Se XML de listagem voltar, pare após uns poucos nomes — não paginate o bucket inteiro. 4) Tente GET em um objeto que você mesmo enviou, e apenas observe se objetos com nomes sensíveis existem sem abri-los todos. 5) Reporte a policy (listagem anônima / leitura anônima) com recortes.

**Exemplo hipotético.** Hipótese: https://alvo-uploads.s3.amazonaws.com/ devolve XML com chaves como invoices/2026/.... Você não baixa as faturas; demonstra a listagem e, se a política exigir prova de leitura, baixa somente um arquivo que você tenha enviado.

**Evidência e critério de sucesso.** O XML de listing (recorte) e o GET anônimo. 403 no listing significa que pelo menos ListBucket não está aberto.

**Armadilha e falso positivo.** Baixar em massa dados de clientes é exfiltração, não PoC. Também confirme que o bucket pertence mesmo ao alvo e está no escopo.

**Fonte no X.** [@yogsec — 03/11/2026 — post](https://x.com/yogsec/status/2117660415538978847)

*Resumo fiel do post:* O autor descreve misconfig de S3 via sinais de listing: URLs de asset em *.s3.amazonaws.com (e variações regionais). Diz que um listing XML confirma acesso público ao bucket (o tweet corta após o payload/URL).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-094"></a>

### 094. Binários mobile (APK/IPA) ainda escondem chaves de API, endpoints e flags de debug

**Categoria:** Mobile e nuvem

**Princípio e por que importa.** Qualquer segredo embarcado no cliente é público por definição. A pergunta de bounty é se a chave ainda funciona, o que ela autoriza, e se isso está no escopo (muitos programas aceitam chaves de backend; alguns excluem chaves de analytics). Complementa a API mobile (dica 023): mesmo sem interceptar tráfego, o binário entrega hosts e credenciais que o site nunca mostra.

**Quando se aplica.** Apps iOS/Android no escopo. Prefira a loja oficial ou o link que o programa indicar — evite “espelhos” de terceiros de origem duvidosa.

**Como validar em alvo autorizado ou laboratório.** 1) Confirme que engenharia reversa do app está permitida. 2) Extraia strings e recursos (sem distribuir o binário). 3) Classifique cada candidato: chave pública de mapa, token de crash reporting, ou credencial de cloud. 4) Valide com uma chamada mínima que não altere dados de terceiros. 5) Mascare a chave no relatório e descreva o privilégio real (leitura de um bucket, envio de SMS, etc.).

**Exemplo hipotético.** Hipótese: o APK contém uma AWS key pair que lista um bucket do programa. Você demonstra ListBucket com um recorte e não copia objetos alheios.

**Evidência e critério de sucesso.** O caminho no binário (classe/recurso), o recorte mascarado e a chamada mínima autorizada. String que parece chave mas é inválida ou revogada é informativa.

**Armadilha e falso positivo.** Firebase apiKey de cliente é frequentemente desenhada para ser pública; o impacto está nas regras de segurança do Firebase, não na mera presença da chave. Não reporte toda string eyJ como crítica.

**Fonte no X.** [@yogsec — 18/10/2026 — post](https://x.com/yogsec/status/2111732970511912975)

*Resumo fiel do post:* O autor descreve vazamento de API keys em binários mobile: APK (base.apk) ou IPA obtidos da loja ou de espelhos. Sugere descompilar com jadx, apktool ou strings e buscar api_key, secret, Bearer, firebase, aws, stripe (o tweet corta).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

## Evidência, relatório e triagem

<a id="dica-011"></a>

### 011. Filas atrasadas aumentam duplicata: ajuste expectativa e aprofunde em vez de pulverizar

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Duplicata não mede só “outra pessoa foi mais rápida hoje”. Mede saturação e fila. Quando a triagem atrasa, vários hunters enviam o mesmo achado estável antes de qualquer correção visível. Pulverizar reports médios em dezenas de programas saturados aumenta desgaste emocional e ruído. Ir mais fundo em um produto menos concorrido, ou em um fluxo novo, muda a estatística melhor do que enviar o mesmo IDOR óbvio em cinco alvos quentes.

**Quando se aplica.** Quando você notar muitos “duplicate” rápidos, respostas lentas ou comunicados da plataforma sobre atrasos.

**Como validar em alvo autorizado ou laboratório.** 1) Acompanhe avisos oficiais do programa sobre SLA. 2) Prefira superfícies novas (changelog, API mobile, GraphQL recém-exposto) em vez do endpoint famoso. 3) Antes de enviar um achado “clássico”, busque reports divulgados semelhantes daquele programa. 4) Se bounty não é sua renda principal, está ok reduzir volume e estudar — o post é um conselho de ritmo, não uma ordem.

**Exemplo hipotético.** Hipótese: o mesmo IDOR de fatura em um alvo muito popular já tem dezenas de reports na fila. Você escolhe o fluxo novo de “compartilhar pasta” lançado na semana e testa autorização ali.

**Evidência e critério de sucesso.** Menos envios repetidos do mesmo padrão; mais tempo de mapa por programa. Não há número mágico de duplicatas “aceitável”.

**Armadilha e falso positivo.** Não use atrasos da triagem como desculpa para pressionar o time no relatório nem para republicar o mesmo caso com título novo.

**Fonte no X.** [@InsiderPhD — 09/10/2026 — post](https://x.com/InsiderPhD/status/2108462447648772281)

*Resumo fiel do post:* Katie Paxton-Fear observa que, se bug bounty não é a maior parte da renda no momento, pode fazer sentido reduzir o ritmo até os programas reduzirem o backlog; a chance de duplicata estaria alta porque muitos programas estão atrasados e a triagem só então começava a melhorar um pouco.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-095"></a>

### 095. O título do relatório deve nomear o impacto, não só a técnica

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** A triagem lê dezenas de reports por dia. Um título que já diz quem sofre o quê acelera a classificação e reduz pedidos de “please clarify impact”. A técnica continua no corpo, com passos. Títulos genéricos (“IDOR on API”, “XSS found”) parecem scanner, mesmo quando o bug é bom. Títulos honestamente específicos também impedem você de inflar o caso.

**Quando se aplica.** Em todo envio, depois de ter a evidência na mão — nunca antes, para não escrever um impacto que o PoC não sustenta.

**Como validar em alvo autorizado ou laboratório.** 1) Escreva a frase: “[tipo] em [onde] permite [efeito observável] para [ator]”. 2) Confira se o PoC demonstra exatamente esse efeito. 3) Se o XSS não rouba sessão de admin, não escreva isso. 4) Coloque a técnica, o endpoint e os passos no corpo. 5) Evite adjetivos (“critical devastating RCE”).

**Exemplo hipotético.** Hipótese: em vez de “IDOR in invoices”, use “IDOR horizontal em GET /api/invoices/{id} permite ao usuário A ler a fatura (valor e endereço) do usuário B”. É o que o seu PoC de duas contas mostra.

**Evidência e critério de sucesso.** O próprio título alinhado aos anexos. Inconsistência título↔PoC é uma das maiores fontes de atrito com a triagem.

**Armadilha e falso positivo.** Não copie o exemplo do post se o seu XSS não atinge admin. Prometer “any admin session” sem vetor até o painel é o tipo de inflação que queima reputação.

**Fonte no X.** [@Dave_Joe_9377 — 14/10/2026 — post](https://x.com/Dave_Joe_9377/status/2110216525273509945)

*Resumo fiel do post:* O autor dá uma dica de redação: o título deve ser o impacto, não a técnica. Contrasta “XSS in search parameter” (ruim) com “Stored XSS in search lets attackers take over any admin session” (bom).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-096"></a>

### 096. Não descarte um achado “menor” antes de perguntar aonde ele pode levar

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Bugs são peças. Open redirect, XSS em sandbox, SSRF “cego” só no canário, cache key fraca — isolados pagam pouco; encadeados mudam o modelo de ameaça. Encadear exige tempo no mesmo alvo (dica 020), não um scanner novo. Iniciantes enviam o redirect e partem para outro programa. Quem fica pergunta: isso entra em OAuth (067)? em cache (088)? em um runtime interno?

**Quando se aplica.** Sempre que você tiver um primitive (redirect, leitura parcial, header injection, upload em domínio útil) e a política cobrir os ativos da cadeia.

**Como validar em alvo autorizado ou laboratório.** 1) Anote o primitive e o que ele controla (Location, Host, corpo cacheado, URL fetcheada). 2) Percorra o mapa procurando um consumidor desse controle. 3) Só construa a cadeia com peças que você de fato demonstrou, cada uma com evidência. 4) No relatório, separe as peças e explique a ponta-a-ponta. 5) Não force uma cadeia fictícia para inflar severidade.

**Exemplo hipotético.** Hipótese: você tem um open redirect no mesmo host allowlisted pelo OAuth. Em vez de enviar só o low, você monta a dica 067 e mostra o code da conta A no canário. A severidade deixa de ser a do redirect isolado.

**Evidência e critério de sucesso.** Cada hop com request/response. “Poderia levar a RCE” sem o hop final é especulação — o post cita um write-up em que a cadeia foi de fato completada; o seu relatório só deve reivindicar o que o PoC cobre.

**Armadilha e falso positivo.** Não use o caso alheio (nem valores de bounty mencionados em divulgações) como se fossem o seu resultado. Encadear também não autoriza sair do escopo.

**Fonte no X.** [@intigriti — 07/11/2026 — post](https://x.com/intigriti/status/2119008719207813514)

*Resumo fiel do post:* A conta da Intigriti destaca um write-up em que um open redirect aparentemente de baixa severidade se transforma em RCE após uma semana de investigação, apresentando-o como exemplo de por que não se deve descartar achados menores sem explorar para onde eles podem levar.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-097"></a>

### 097. PoCs simples, reproduzíveis e com o raciocínio de cada passo sobrevivem à triagem

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** Um bom PoC é um roteiro que um triager cansado executa sem o seu Burp project. “Por que este passo existe” evita que ele pule uma pré-condição e marque como N/A. Reports falham por omissão (não disseram que é preciso estar no plano Pro, ou que o ID vem de um export) tanto quanto por falta de bug.

**Quando se aplica.** Na redação de qualquer envio, especialmente cadeias e fluxos com mais de três requests.

**Como validar em alvo autorizado ou laboratório.** 1) Liste pré-condições (papéis, planos, dados criados). 2) Numere passos atômicos: método, URL, headers relevantes, body, resultado esperado. 3) Depois de cada passo crítico, uma frase “isso mostra que…”. 4) Anexe o mínimo de prints/HAR, com PII mascarada. 5) Relia pedindo a um eu futuro que reproduza amanhã sem memória do caso.

**Exemplo hipotético.** Hipótese: o passo 3 diz “substitua invoice_id pelo valor obtido no passo 2 (export CSV da conta B, coluna id) — isso demonstra que o identificador vaza no export e é aceito sem checagem de posse no GET”. O triager não precisa adivinhar a origem do ID.

**Evidência e critério de sucesso.** O próprio relatório: um colega (ou você no dia seguinte) reproduz sem perguntas. Pedidos repetidos de “more info” são um sinal de que o raciocínio não estava no texto.

**Armadilha e falso positivo.** Simplicidade não é pobreza: omitir o request real para “ficar simples” atrapalha. Não entregue um script de exploit completo quando três curls bastam.

**Fonte no X.** [@intigriti — 04/11/2026 — post](https://x.com/intigriti/status/2117921821433401487)

*Resumo fiel do post:* A Intigriti explica por que escolheu um write-up vencedor: simplicidade, passos claros de prova de conceito e o raciocínio por trás de cada passo, o que dá profundidade ao relato.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

<a id="dica-100"></a>

### 100. Headers de segurança ausentes quase nunca bastam como relatório — meça proteção real e elegibilidade

**Categoria:** Evidência, relatório e triagem

**Princípio e por que importa.** CSP, HSTS, X-Content-Type-Options, Referrer-Policy e similares alteram o risco residual de outros bugs. A ausência deles, isolada, é higiene: a maioria das políticas de HackerOne/Bugcrowd classifica isso como informativo ou N/A, salvo quando o programa lista explicitamente “security headers” como pagáveis ou quando a misconfiguração quebra uma proteção que você já está explorando (dica 075). Iniciantes queimam reputação enviando “falta X-Frame-Options na home”. Aprender a ler headers é útil; aprender quando não reportar é igualmente uma dica de bounty.

**Quando se aplica.** Na revisão de uma página autenticada, como contexto de outro achado (XSS, clickjacking em fluxo sensível), ou quando a política tem uma linha específica sobre headers.

**Como validar em alvo autorizado ou laboratório.** 1) Colete os headers da página relevante, autenticada e não autenticada. 2) Compare com o que a política aceita. 3) Se for reportar clickjacking, mostre um fluxo sensível realmente embutível (não a home de marketing) e o impacto. 4) Se a CSP está presente, avalie-a no contexto de um sink (dica 075). 5) Se nada disso se aplica, anote internamente e não envie um relatório só de higiene.

**Exemplo hipotético.** Hipótese: a home pública não manda X-Frame-Options — você não envia. Já /settings/transfer-funds sem frame-ancestors, se a política aceitar clickjacking, merece um PoC que mostre o formulário de transferência da conta A embutido no seu laboratório.

**Evidência e critério de sucesso.** Para um header isolado, quase nunca há “sucesso” pagável. Para clickjacking ou CSP no contexto de XSS, o PoC em browser é a evidência.

**Armadilha e falso positivo.** Não transforme uma lista automática de headers faltantes (saída de scanner ou de agente) em cinco reports. Isso é o oposto da mentalidade da dica 006.

**Fonte no X.** [@NitinGavhane_ — 05/11/2026 — post](https://x.com/NitinGavhane_/status/2118414528203641234)

*Resumo fiel do post:* No “Day 68/999”, o autor recomenda testar headers de segurança HTTP por proteções ausentes, observando que eles oferecem defesas importantes no browser, mas que misconfigurações podem deixar a aplicação exposta. Este guia acrescenta o filtro de elegibilidade típico de bounty, para que a dica não vire um envio de higiene sem impacto.

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

## Produtividade, automação segura e IA

<a id="dica-098"></a>

### 098. Se for usar um agente, dê a ele arquivos pequenos e focados — não um monólito por classe de bug

**Categoria:** Produtividade, automação segura e IA

**Princípio e por que importa.** Modelos se saem melhor com um contexto estreito e uma pergunta estreita. Um “xss.md” de 40 páginas mistura sinks, payloads e política, e o agente começa a sugerir testes irrelevantes ou inseguros. Para quem já trabalha com DSH e agentes, isso é operacional: a qualidade do checklist que o agente aplica no alvo autorizado depende de como você fatiou o conhecimento.

**Quando se aplica.** Ao montar skills, prompts ou pastas de metodologia para um agente que o auxilia na caça — sempre com um humano autorizando cada ação no alvo.

**Como validar em alvo autorizado ou laboratório.** 1) Quebre o material por subclasse e por etapa (recon, hipótese, prova, redação). 2) Inclua em cada arquivo as restrições éticas daquela classe (o que não fazer). 3) Na sessão, carregue só o arquivo da hipótese atual e o mapa do alvo. 4) Peça casos de teste, não exploits prontos contra produção. 5) Revise a saída antes de qualquer request.

**Exemplo hipotético.** Hipótese: você carrega apenas `idor-bulk.md` + o trecho do OpenAPI de /batch. O agente sugere a matriz de IDs A/B da dica 037, em vez de despejar uma wordlist de XSS no mesmo endpoint.

**Evidência e critério de sucesso.** A evidência de que a dica funcionou é prática: menos sugestões fora de contexto e um diário de hipóteses mais limpo. Output de IA nunca substitui o PoC.

**Armadilha e falso positivo.** Um agente sem as restrições (“não varrer, não exfiltrar, não sair do escopo”) vai otimizar para “achar alguma coisa”. O arquivo pequeno deve incluir o que é proibido, não só o que é possível.

**Fonte no X.** [@dd_pwnd — 25/10/2026 — post](https://x.com/dd_pwnd/status/2114328811797950603)

*Resumo fiel do post:* O autor relata uma dica de IA vinda de um vídeo de Jason Haddix: não entregar ao agente um arquivo gigante por classe de bug; dividir em arquivos pequenos e focados (por exemplo stored, reflected e DOM XSS em vez de um único xss.md). Contexto menor, respostas mais afiadas, e o agente deixa de se perder (o tweet corta).

*Elaboração deste guia:* o procedimento, o exemplo hipotético, o critério de evidência e as ressalvas éticas acima são aprofundamento do guia, não citação integral do autor. O tweet original pode estar truncado pelos 280 caracteres; não inventamos o trecho cortado.

## Checklist de fluxo do hunter

Use isto como rotina em cada sessão autorizada, não como desculpa para pular a leitura da política.

1. **Antes de qualquer request**
   - Programa escolhido de propósito (não por moda).
   - Política lida, recortada e datada; known issues relidos.
   - Ativo, operação, intensidade, dados e regras de IA/automação confirmados.
   - Duas contas suas criadas no formato pedido pelo programa.
   - Canário/colaborador seu no ar, se for testar SSRF, Host header, OAuth ou blind XSS.
2. **Mapa**
   - Changelog e JS coletados.
   - Hosts cruzados com o escopo (nada de PoC em vizinho tentador).
   - Endpoints classificados em pilhas (ACL, auth, arquivo, SSRF, lógica).
   - Superfície mobile/API antiga comparada com o www, se estiver no escopo.
3. **Teste**
   - Uma hipótese por vez; uma variável por request.
   - Contas e dados próprios; ações reversíveis; sem flood.
   - Evidência = efeito observável (dado de B, saldo duplicado, execução de JS, hit no canário), nunca só status HTTP.
   - Limpeza (payloads stored, arquivos, papéis, veneno de cache).
4. **Relatório**
   - Título = impacto demonstrado.
   - Passos numerados com o “porquê” de cada um.
   - PII e tokens mascarados.
   - Sem cadeia fictícia e sem inventar vítima.
5. **Depois**
   - Anotar o que a triagem perguntou.
   - Não republicar o mesmo caso com outro título.
   - Se for usar agente na próxima sessão, carregar só o arquivo da hipótese atual.

---

## Glossário curto

- **ATO (account takeover):** tomar o controle de uma conta. Neste guia, demonstrado apenas entre contas do próprio hunter.
- **AuthN / AuthZ:** autenticação (quem é você) versus autorização (o que você pode fazer).
- **BAC (broken access control):** falha de autorização; inclui IDOR, escalada vertical e BFLA.
- **BOLA:** Broken Object Level Authorization — equivalente moderno de IDOR em APIs (OWASP API Top 10).
- **BFLA:** Broken Function Level Authorization — exercer uma função de outro papel.
- **Canário / colaborador:** host que você controla para receber callbacks (SSRF, OAuth, Host header, blind XSS).
- **CSP:** Content Security Policy, header que restringe o que o browser executa.
- **CSRF:** Cross-Site Request Forgery — o browser da vítima envia um request autenticado sem ela querer. Distinto de CORS (que regula *leitura* cross-origin).
- **DOM XSS:** XSS cujo source e sink acontecem no JavaScript do browser.
- **HackerOne / Bugcrowd:** plataformas de bug bounty e VDP. A autorização está na política de cada programa, não “na plataforma” em abstrato.
- **IDOR:** Insecure Direct Object Reference — acesso a um objeto trocando seu identificador sem checagem de posse.
- **IMDS / metadados de nuvem:** serviço interno da instância (exemplo clássico 169.254.169.254). Provar alcance ≠ coletar chaves.
- **JWT:** JSON Web Token. Conteúdo decodificável; a proteção está na assinatura e na verificação do algoritmo.
- **Mass assignment:** o backend aceita campos privilegiados que o cliente não deveria poder gravar.
- **Open redirect:** o servidor redireciona o browser para um destino escolhido pelo usuário.
- **PKCE:** extensão OAuth que amarra o authorization code a um verifier, reduzindo o valor de um code desviado.
- **Race condition:** dois requests paralelos quebram uma invariante que valeria se fossem sequenciais.
- **Self-XSS:** payload que só executa no próprio contexto do hunter, sem vetor de entrega a outra pessoa.
- **SSRF:** Server-Side Request Forgery — o servidor busca um destino escolhido pelo cliente.
- **SSTI:** Server-Side Template Injection — o motor de template avalia input como código de template.
- **Takeover de subdomínio:** um DNS aponta para um serviço no qual o recurso não está mais reclamado.
- **VDP:** Vulnerability Disclosure Program — canal autorizado, em geral sem tabela de pagamento.
- **Web cache deception / poisoning:** enganar o cache para vazar página autenticada (deception) ou para servir conteúdo adulterado a terceiros (poisoning).
- **XXE:** XML External Entity — o parser resolve entidades que leem arquivo ou URL.
- **DSH / agentes:** orquestração de agentes de software. Úteis para organizar mapa e checklists; não autorizam, por si, nenhuma ação no alvo.

---

## Índice de fontes

Cada URL abaixo é a retornada pela API do X para o post usado como origem da ficha. Datas convertidas para America/Fortaleza.

- **001.** [@dd_pwnd — 07/11/2026 — post](https://x.com/dd_pwnd/status/2119181984505446544) — 07/11/2026 18:35 (America/Fortaleza)
- **002.** [@dd_pwnd — 07/11/2026 — post](https://x.com/dd_pwnd/status/2119181984505446544) — 07/11/2026 18:35 (America/Fortaleza)
- **003.** [@Dave_Joe_9377 — 13/10/2026 — post](https://x.com/Dave_Joe_9377/status/2110095729276617056) — 13/10/2026 16:50 (America/Fortaleza)
- **004.** [@w1j0y_ — 15/10/2026 — post](https://x.com/w1j0y_/status/2110617685654663327) — 15/10/2026 03:24 (America/Fortaleza)
- **005.** [@gustavorobertux — 04/11/2026 — post](https://x.com/gustavorobertux/status/2117980189976055933) — 04/11/2026 11:00 (America/Fortaleza)
- **006.** [@dk4trin — 22/10/2026 — post](https://x.com/dk4trin/status/2113393512117113099) — 22/10/2026 19:14 (America/Fortaleza)
- **007.** [@dd_pwnd — 05/11/2026 — post](https://x.com/dd_pwnd/status/2118350883725390019) — 05/11/2026 11:33 (America/Fortaleza)
- **008.** [@arshadkazmi42 — 11/10/2026 — post](https://x.com/arshadkazmi42/status/2109377446466441587) — 11/10/2026 17:15 (America/Fortaleza)
- **009.** [@Dave_Joe_9377 — 15/10/2026 — post](https://x.com/Dave_Joe_9377/status/2110666993628270909) — 15/10/2026 06:40 (America/Fortaleza)
- **010.** [@Dave_Joe_9377 — 15/10/2026 — post](https://x.com/Dave_Joe_9377/status/2110573882759635065) — 15/10/2026 00:30 (America/Fortaleza)
- **011.** [@InsiderPhD — 09/10/2026 — post](https://x.com/InsiderPhD/status/2108462447648772281) — 09/10/2026 04:39 (America/Fortaleza)
- **012.** [@gustavorobertux — 01/11/2026 — post](https://x.com/gustavorobertux/status/2117059973863690281) — 01/11/2026 22:03 (America/Fortaleza)
- **013.** [@gustavorobertux — 06/11/2026 — post](https://x.com/gustavorobertux/status/2118704958694633772) — 06/11/2026 11:00 (America/Fortaleza)
- **014.** [@Swartz068 — 04/11/2026 — post](https://x.com/Swartz068/status/2117931096726016043) — 04/11/2026 07:44 (America/Fortaleza)
- **015.** [@Swartz068 — 02/11/2026 — post](https://x.com/Swartz068/status/2117202589918114241) — 02/11/2026 07:30 (America/Fortaleza)
- **016.** [@yogsec — 12/10/2026 — post](https://x.com/yogsec/status/2109607261496578130) — 12/10/2026 08:29 (America/Fortaleza)
- **017.** [@NitinGavhane_ — 02/11/2026 — post](https://x.com/NitinGavhane_/status/2117265718479855841) — 02/11/2026 11:40 (America/Fortaleza)
- **018.** [@dd_pwnd — 04/11/2026 — post](https://x.com/dd_pwnd/status/2117975443118707167) — 04/11/2026 10:41 (America/Fortaleza)
- **019.** [@dd_pwnd — 05/11/2026 — post](https://x.com/dd_pwnd/status/2118349374904230215) — 05/11/2026 11:27 (America/Fortaleza)
- **020.** [@dd_pwnd — 03/11/2026 — post](https://x.com/dd_pwnd/status/2117729336606237104) — 03/11/2026 18:23 (America/Fortaleza)
- **021.** [@dd_pwnd — 07/11/2026 — post](https://x.com/dd_pwnd/status/2119069014936744153) — 07/11/2026 11:06 (America/Fortaleza)
- **022.** [@ptestsec — 30/10/2026 — post](https://x.com/ptestsec/status/2116267347392753736) — 30/10/2026 17:33 (America/Fortaleza)
- **023.** [@Dave_Joe_9377 — 15/10/2026 — post](https://x.com/Dave_Joe_9377/status/2110843154211500250) — 15/10/2026 18:20 (America/Fortaleza)
- **024.** [@dk4trin — 02/11/2026 — post](https://x.com/dk4trin/status/2117277463373873581) — 02/11/2026 12:27 (America/Fortaleza)
- **025.** [@Dave_Joe_9377 — 13/10/2026 — post](https://x.com/Dave_Joe_9377/status/2110068056974336448) — 13/10/2026 15:00 (America/Fortaleza)
- **026.** [@gustavorobertux — 02/11/2026 — post](https://x.com/gustavorobertux/status/2117255409258176818) — 02/11/2026 11:00 (America/Fortaleza)
- **027.** [@gustavorobertux — 05/11/2026 — post](https://x.com/gustavorobertux/status/2118342583411769617) — 05/11/2026 11:00 (America/Fortaleza)
- **028.** [@yogsec — 04/11/2026 — post](https://x.com/yogsec/status/2117867114912747823) — 04/11/2026 03:30 (America/Fortaleza)
- **029.** [@yogsec — 08/11/2026 — post](https://x.com/yogsec/status/2119390647421718569) — 08/11/2026 08:24 (America/Fortaleza)
- **030.** [@yogsec — 24/10/2026 — post](https://x.com/yogsec/status/2113969992790127042) — 24/10/2026 09:24 (America/Fortaleza)
- **031.** [@yogsec — 07/11/2026 — post](https://x.com/yogsec/status/2118996003676414169) — 07/11/2026 06:16 (America/Fortaleza)
- **032.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118423296668815477) — 05/11/2026 16:20 (America/Fortaleza)
- **033.** [@yogsec — 31/10/2026 — post](https://x.com/yogsec/status/2116465800643317884) — 31/10/2026 06:42 (America/Fortaleza)
- **034.** [@NitinGavhane_ — 23/10/2026 — post](https://x.com/NitinGavhane_/status/2113538336346276122) — 23/10/2026 04:49 (America/Fortaleza)
- **035.** [@NitinGavhane_ — 21/10/2026 — post](https://x.com/NitinGavhane_/status/2112752534960103648) — 21/10/2026 00:47 (America/Fortaleza)
- **036.** [@NitinGavhane_ — 10/10/2026 — post](https://x.com/NitinGavhane_/status/2108805256562036789) — 10/10/2026 03:22 (America/Fortaleza)
- **037.** [@NitinGavhane_ — 09/10/2026 — post](https://x.com/NitinGavhane_/status/2108524449041662370) — 09/10/2026 08:46 (America/Fortaleza)
- **038.** [@NitinGavhane_ — 11/10/2026 — post](https://x.com/NitinGavhane_/status/2109188566807146756) — 11/10/2026 04:45 (America/Fortaleza)
- **039.** [@Commanak46 — 24/10/2026 — post](https://x.com/Commanak46/status/2114052303720431640) — 24/10/2026 14:52 (America/Fortaleza)
- **040.** [@Dave_Joe_9377 — 14/10/2026 — post](https://x.com/Dave_Joe_9377/status/2110556263914574290) — 14/10/2026 23:20 (America/Fortaleza)
- **041.** [@yogsec — 12/10/2026 — post](https://x.com/yogsec/status/2109565157714104327) — 12/10/2026 05:41 (America/Fortaleza)
- **042.** [@NitinGavhane_ — 18/10/2026 — post](https://x.com/NitinGavhane_/status/2111715992779030869) — 18/10/2026 04:08 (America/Fortaleza)
- **043.** [@tyrion4O4 — 29/10/2026 — post](https://x.com/tyrion4O4/status/2115768518629077260) — 29/10/2026 08:31 (America/Fortaleza)
- **044.** [@gustavorobertux — 07/11/2026 — post](https://x.com/gustavorobertux/status/2119067354411970571) — 07/11/2026 11:00 (America/Fortaleza)
- **045.** [@yogsec — 04/11/2026 — post](https://x.com/yogsec/status/2117869443183526115) — 04/11/2026 03:39 (America/Fortaleza)
- **046.** [@NitinGavhane_ — 27/10/2026 — post](https://x.com/NitinGavhane_/status/2115059767689584788) — 27/10/2026 09:35 (America/Fortaleza)
- **047.** [@Bl4ckSec — 29/10/2026 — post](https://x.com/Bl4ckSec/status/2115925136230805525) — 29/10/2026 18:53 (America/Fortaleza)
- **048.** [@NitinGavhane_ — 20/10/2026 — post](https://x.com/NitinGavhane_/status/2112388827490996633) — 20/10/2026 00:41 (America/Fortaleza)
- **049.** [@yogsec — 28/10/2026 — post](https://x.com/yogsec/status/2115437100594287061) — 28/10/2026 10:34 (America/Fortaleza)
- **050.** [@NitinGavhane_ — 15/10/2026 — post](https://x.com/NitinGavhane_/status/2110644635450347795) — 15/10/2026 05:11 (America/Fortaleza)
- **051.** [@Commanak46 — 23/10/2026 — post](https://x.com/Commanak46/status/2113662887818559869) — 23/10/2026 13:04 (America/Fortaleza)
- **052.** [@Commanak46 — 20/10/2026 — post](https://x.com/Commanak46/status/2112603769364242682) — 20/10/2026 14:56 (America/Fortaleza)
- **053.** [@Dave_Joe_9377 — 14/10/2026 — post](https://x.com/Dave_Joe_9377/status/2110505932165890345) — 14/10/2026 20:00 (America/Fortaleza)
- **054.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118514134434316482) — 05/11/2026 22:21 (America/Fortaleza)
- **055.** [@yogsec — 16/10/2026 — post](https://x.com/yogsec/status/2111086340150575173) — 16/10/2026 10:26 (America/Fortaleza)
- **056.** [@yogsec — 25/10/2026 — post](https://x.com/yogsec/status/2114239004455682544) — 25/10/2026 03:13 (America/Fortaleza)
- **057.** [@yogsec — 16/10/2026 — post](https://x.com/yogsec/status/2111266152626467037) — 16/10/2026 22:20 (America/Fortaleza)
- **058.** [@yogsec — 27/10/2026 — post](https://x.com/yogsec/status/2115272045672255678) — 27/10/2026 23:38 (America/Fortaleza)
- **059.** [@NitinGavhane_ — 22/10/2026 — post](https://x.com/NitinGavhane_/status/2113230633007014152) — 22/10/2026 08:26 (America/Fortaleza)
- **060.** [@yogsec — 16/10/2026 — post](https://x.com/yogsec/status/2110998861070365014) — 16/10/2026 04:38 (America/Fortaleza)
- **061.** [@yogsec — 21/10/2026 — post](https://x.com/yogsec/status/2112801800134987922) — 21/10/2026 04:02 (America/Fortaleza)
- **062.** [@NitinGavhane_ — 13/10/2026 — post](https://x.com/NitinGavhane_/status/2109881119881740426) — 13/10/2026 02:37 (America/Fortaleza)
- **063.** [@yogsec — 12/10/2026 — post](https://x.com/yogsec/status/2109791742891561431) — 12/10/2026 20:42 (America/Fortaleza)
- **064.** [@yogsec — 07/11/2026 — post](https://x.com/yogsec/status/2119104506839630153) — 07/11/2026 13:27 (America/Fortaleza)
- **065.** [@zahidoverflow — 08/11/2026 — post](https://x.com/zahidoverflow/status/2119450780524748894) — 08/11/2026 12:23 (America/Fortaleza)
- **066.** [@yogsec — 30/10/2026 — post](https://x.com/yogsec/status/2116189417169908149) — 30/10/2026 12:24 (America/Fortaleza)
- **067.** [@yogsec — 15/10/2026 — post](https://x.com/yogsec/status/2110620456634266077) — 15/10/2026 03:35 (America/Fortaleza)
- **068.** [@NitinGavhane_ — 08/11/2026 — post](https://x.com/NitinGavhane_/status/2119394717783732580) — 08/11/2026 08:40 (America/Fortaleza)
- **069.** [@yogsec — 19/10/2026 — post](https://x.com/yogsec/status/2112224724902433026) — 19/10/2026 13:49 (America/Fortaleza)
- **070.** [@yogsec — 07/11/2026 — post](https://x.com/yogsec/status/2118988502302122079) — 07/11/2026 05:46 (America/Fortaleza)
- **071.** [@yogsec — 16/10/2026 — post](https://x.com/yogsec/status/2110962119038669113) — 16/10/2026 02:12 (America/Fortaleza)
- **072.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118537055617867906) — 05/11/2026 23:52 (America/Fortaleza)
- **073.** [@yogsec — 17/10/2026 — post](https://x.com/yogsec/status/2111320940479238613) — 17/10/2026 01:58 (America/Fortaleza)
- **074.** [@gustavorobertux — 08/11/2026 — post](https://x.com/gustavorobertux/status/2119429740624855344) — 08/11/2026 11:00 (America/Fortaleza)
- **075.** [@NitinGavhane_ — 25/10/2026 — post](https://x.com/NitinGavhane_/status/2114316567618130170) — 25/10/2026 08:22 (America/Fortaleza)
- **076.** [@yogsec — 25/10/2026 — post](https://x.com/yogsec/status/2114242781552234849) — 25/10/2026 03:28 (America/Fortaleza)
- **077.** [@yogsec — 20/10/2026 — post](https://x.com/yogsec/status/2112620092559421910) — 20/10/2026 16:00 (America/Fortaleza)
- **078.** [@NitinGavhane_ — 26/10/2026 — post](https://x.com/NitinGavhane_/status/2114640896478347280) — 26/10/2026 05:50 (America/Fortaleza)
- **079.** [@Commanak46 — 02/11/2026 — post](https://x.com/Commanak46/status/2117292447944613909) — 02/11/2026 13:27 (America/Fortaleza)
- **080.** [@gustavorobertux — 03/11/2026 — post](https://x.com/gustavorobertux/status/2117617803154883015) — 03/11/2026 11:00 (America/Fortaleza)
- **081.** [@yogsec — 14/10/2026 — post](https://x.com/yogsec/status/2110219260295581707) — 14/10/2026 01:00 (America/Fortaleza)
- **082.** [@yogsec — 05/11/2026 — post](https://x.com/yogsec/status/2118514436613013785) — 05/11/2026 22:22 (America/Fortaleza)
- **083.** [@yogsec — 07/11/2026 — post](https://x.com/yogsec/status/2119074806192808025) — 07/11/2026 11:29 (America/Fortaleza)
- **084.** [@yogsec — 03/11/2026 — post](https://x.com/yogsec/status/2117510546547237116) — 03/11/2026 03:53 (America/Fortaleza)
- **085.** [@NitinGavhane_ — 12/10/2026 — post](https://x.com/NitinGavhane_/status/2109651982743224616) — 12/10/2026 11:26 (America/Fortaleza)
- **086.** [@NitinGavhane_ — 14/10/2026 — post](https://x.com/NitinGavhane_/status/2110271861250727965) — 14/10/2026 04:29 (America/Fortaleza)
- **087.** [@yogsec — 12/10/2026 — post](https://x.com/yogsec/status/2109565780568494531) — 12/10/2026 05:44 (America/Fortaleza)
- **088.** [@yogsec — 22/10/2026 — post](https://x.com/yogsec/status/2113139198920380541) — 22/10/2026 02:23 (America/Fortaleza)
- **089.** [@yogsec — 19/10/2026 — post](https://x.com/yogsec/status/2112295387239502110) — 19/10/2026 18:30 (America/Fortaleza)
- **090.** [@yogsec — 04/11/2026 — post](https://x.com/yogsec/status/2117885791187996914) — 04/11/2026 04:44 (America/Fortaleza)
- **091.** [@yogsec — 23/10/2026 — post](https://x.com/yogsec/status/2113642786952257717) — 23/10/2026 11:44 (America/Fortaleza)
- **092.** [@yogsec — 19/10/2026 — post](https://x.com/yogsec/status/2112222980189397044) — 19/10/2026 13:42 (America/Fortaleza)
- **093.** [@yogsec — 03/11/2026 — post](https://x.com/yogsec/status/2117660415538978847) — 03/11/2026 13:49 (America/Fortaleza)
- **094.** [@yogsec — 18/10/2026 — post](https://x.com/yogsec/status/2111732970511912975) — 18/10/2026 05:15 (America/Fortaleza)
- **095.** [@Dave_Joe_9377 — 14/10/2026 — post](https://x.com/Dave_Joe_9377/status/2110216525273509945) — 14/10/2026 00:50 (America/Fortaleza)
- **096.** [@intigriti — 07/11/2026 — post](https://x.com/intigriti/status/2119008719207813514) — 07/11/2026 07:07 (America/Fortaleza)
- **097.** [@intigriti — 04/11/2026 — post](https://x.com/intigriti/status/2117921821433401487) — 04/11/2026 07:08 (America/Fortaleza)
- **098.** [@dd_pwnd — 25/10/2026 — post](https://x.com/dd_pwnd/status/2114328811797950603) — 25/10/2026 09:10 (America/Fortaleza)
- **099.** [@yogsec — 19/10/2026 — post](https://x.com/yogsec/status/2112174478264524848) — 19/10/2026 10:30 (America/Fortaleza)
- **100.** [@NitinGavhane_ — 05/11/2026 — post](https://x.com/NitinGavhane_/status/2118414528203641234) — 05/11/2026 15:45 (America/Fortaleza)

---

## Contagem das fontes deste guia

- Dicas: **100** (001–100)
- Posts únicos do X citados: **99**
- Autores únicos citados: **16**
- Fichas que reutilizam um post já citado, com transparência: 002
- Autores (ordem alfabética): @arshadkazmi42, @Bl4ckSec, @Commanak46, @Dave_Joe_9377, @dd_pwnd, @dk4trin, @gustavorobertux, @InsiderPhD, @intigriti, @NitinGavhane_, @ptestsec, @Swartz068, @tyrion4O4, @w1j0y_, @yogsec, @zahidoverflow

Fim do guia. Produzido em 8 de novembro de 2026 (America/Fortaleza) a partir de leituras públicas no X, sem publicar, curtir, seguir ou contatar nenhuma conta.
