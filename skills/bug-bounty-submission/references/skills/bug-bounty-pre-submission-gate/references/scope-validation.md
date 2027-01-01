# Scope validation

Checklist da Fase 1. Objetivo: estabelecer, com o texto do programa em mãos, **o que está
autorizado** e **o que está excluído** — e separar essas duas dimensões, que quase nunca são
a mesma lista.

## As três listas que não são a mesma coisa

1. **Ativos in-scope** — hosts, apps, domínios, wildcards. Responde "posso tocar?".
2. **Atividades excluídas** — "No rate limiting tests", "No DoS", "No submissions that process a
   payment", "No MGM loyalty redemptions", "No phishing". Responde "posso fazer isto aqui?".
   Um host in-scope pode ter atividades proibidas.
3. **Known Issues / out-of-scope findings** — classes que o programa não paga mesmo válidas.
   Responde "paga?".

Um achado pode estar in-scope na lista 1, ser tecnicamente válido, e ainda assim ser impagável
pela lista 3. Escreva qual lista se aplica.

## Perguntas obrigatórias

- O ativo exato está listado? Cite a linha literal, com wildcard e tudo.
  `*.mgm.mo` cobre `booking.mgm.mo`? Sim, por definição de wildcard. `dlbooking.mgm.mo`? Também.
  Mas `mgmchinaholdings.com` não, ainda que pareça família.
- O endpoint pertence àquele ativo, ou é outro domínio por trás (CDN, API terceirizada, gateway)?
  Se a requisição sai do host declarado, o escopo é do host de destino, não do da página.
- A **atividade** usada para chegar ali está excluída? Exemplos reais que invalidam relatórios:
  brute force de PIN (excluído como "rate limiting testing"), carga de requests (DoS),
  reserva com cartão (pagamento processado), resgate de pontos (fidelidade).
- O ambiente é produção, staging, sandbox, ou host espelho (`dl…`, `dev…`, `qa…`)?
  Sandbox não é automaticamente inválido — mas afirmação de impacto em produção exige teste em
  produção. Testar em espelho e alegar produção é rejeição.
- A superfície é intencionalmente pública para pesquisadores (demo, playground, endpoint de
  cadastro)? Se sim, achar falha ali ainda vale, mas o impacto é o de um atacante externo real —
  e você precisa dizer por quê.
- Há exigência de conta com e-mail corporativo, conta paga, KYC, residência? Isso muda
  pré-requisitos e frequentemente a severidade.
- O relatório lista contas de teste usadas e estão dentro do permitido (domínio do programa,
  endereço descartável)?
- **O efeito é cross-actor (barreira de segurança ultrapassada) ou self-only?** Um achado cujo
  efeito demonstrado é **um principal agindo no próprio recurso** (chave própria contra a própria
  assinatura/conta/cliente, em sandbox ou não) não é report: o triador fecha como **RTFS**
  (`Read The Fine Scope`) — *"own API key against own subscription, no security barrier crossed"*
  (Paddle 69994, report 998378, CVSS 4.9 CWE-840, −2 créditos). Exija observação
  cross-actor (`triageGate.crossActorEffect { actors: [a,b], observation }` ou obs
  `cross-actor-effect`): dois tenants/contas, quem age muda o estado do outro. Nomear um
  segundo actor solto em claim separada não conta.

## Captura integral do brief (sem truncamento)

Antes de classificar elegibilidade ou severidade, confirme que o `scope.json` / `policy.md` capturado **não está truncado** (ex.: corte em 4.000 caracteres que oculta seções de *Out of Scope*, *Non-qualifying* ou *No Impact*). Se a captura não contiver as seções completas de exclusões e política de testes, a decisão é **`HOLD`** até capturar o brief completo.

## Regra anti-reenquadramento de exclusões guarda-chuva ("Umbrella Exclusions")

Quando a política do programa traz uma cláusula guarda-chuva como `"Anything related to <superfície>"` (ex.: email spoofing/SPF/DMARC/DKIM, rate limiting, username enumeration, API key leakage sem dano), **não tente reclassificar o mesmo efeito observável sob outra CWE** (ex.: trocar spoofing por `CWE-306` adicionando uma seção `"Why this is not the excluded class"`).

- Se o efeito final entregue pelo ataque cai dentro do rótulo excluído na triagem rápida, o triador fecha como **`Informative` ("Refer to the guidelines")** independentemente do mérito técnico da falha.
- **Regra:** detectou exclusão guarda-chuva cobrindo o efeito observável → decisão **`REJECTED`** para submissão (a menos que o brief faça exceção explícita documentada em `triageGate.umbrellaOverride` e o efeito demonstrado seja estritamente distinto, ex.: cobrança real em API key em vez de mera exposição da string).

## Regras de ouro

- **Dentro do escopo ≠ remunerável.** O programa pode ter "out of scope: business logic on
  pricing" mesmo aceitando o host.
- **Sandbox ≠ inválido.** Só vira inválido se o relatório alegar impacto que só existe em produção.
- **Não existir em produção ≠ sem impacto.** Um endpoint de staging com dados reais é achado,
  com severidade de staging.
- **Funcionalidade intencional ≠ implementação segura.** Um oráculo público de criptografia pode
  ser intencional e continuar quebrado.
- **Efeito na própria conta/sandbox ≠ barreira de segurança ultrapassada.** Guard bypass, crédito
  ou proração disparados com a própria chave e a própria assinatura são *inconsistência funcional
  de faturamento* para o triador — RTFS, não P3.
- **Fora de escopo ≠ proibido investigar.** Investigar é livre; submeter é o que perde o valor.

## Standing não é gate de investigação

Escopo e autorização são **insumos do relatório**, não permissão para trabalhar. Não escreva
"aguardo autorização para reconhecer". Reconheça, meça, e registre o que o escopo muda no valor
do achado. O único bloqueio real é escrever em dado de terceiro ou gastar dinheiro real.

## Saída da fase

Para cada dimensão, um veredito com a citação que o sustenta:

```
ATIVO:      booking.mgm.mo — IN SCOPE (`*.mgm.mo`, linha N)
ATIVIDADE:  rateAndRoom/get unauthenticated lookup — NÃO EXCLUÍDA
AMBIENTE:   produção (dlbooking.mgm.mo é paridade de build, mesmo corpo, mesma resposta)
CONTA:      nenhuma necessária
VEREDITO:   submetível quanto a escopo
```

Se qualquer linha falhar, ou o achado cai, ou o texto precisa ser reescrito para a realidade
(por exemplo: declarar "staging" e ajustar impacto).
