# Decision economics and reversibility

Este arquivo existe por causa de um erro concreto desta sessão (2026-11-04). O gate aprovou o
A1, o envio foi preparado, e só então apareceram duas informações sobre a plataforma que
inverteram a decisão. Se o contexto ficar só na conversa, o próximo achado repete o erro.

## §1 — Fatos de plataforma verificados (knowledge base mínima)

Registre com data e fonte. Não re-derive de memória, não presuma, não "achou que era assim".

| Fato | Valor | Verificado em | Fonte |
|---|---|---|---|
| Formulário Bugcrowd: severidade | **Não existe campo.** Seção "Technical severity" contém só "VRT Category"; P1–P5 é derivado e fixado pelo triager | 2026-11-04 | DOM vivo do `/submissions/<id>/edit` |
| Dropdown VRT | 38 opções: 37 raízes da VRT 1.19 + `Other` na 38ª, fora da taxonomia | 2026-11-04 | DOM vivo |
| Termos | checkbox obrigatório `#submission_terms_and_conditions` | 2026-11-04 | DOM vivo |
| Botão final | `Report vulnerability` (`button.bc-btn--positive`) | 2026-11-04 | DOM vivo |
| Conta MBB nova | 6 submissões por 7 dias; *all-time accuracy* decide a remoção do limite | 2026-11-04 | aviso no topo do formulário |
| VRT 1.19 | release 2026-07-07; 37 categorias raiz, 315 variantes folha | 2026-11-04 | `bugcrowd.com/vulnerability-rating-taxonomy/1.19.json` |
| VRT 1.19 e lógica de negócio web | **Nenhuma categoria descreve.** `Improper Input Handling` só sob `AI Application Security`; `Price or Fee Manipulation` P2 só sob `Decentralized Application Misconfiguration > Marketplace Security` | 2026-11-04 | mesmo JSON, árvore achatada |
| MGM China Holdings | MBB, `mgmmacau-mbb-og`; `*.mgm.mo` in-scope; exclusões: rate limiting, DoS, phishing, reservas com pagamento, resgates de fidelidade | 2026-11-04 | BLOCO0 DOM |

Fatos de plataforma mudam. Se a data passar de 30 dias, reconfirme antes de usar como premissa.

## §2 — O custo de estar errado é assimétrico

Um gate que mede só "o achado é válido?" erra por omissão. Precisa medir também "o que custa
se eu estiver errado?".

| Cenário | Ganho | Perda |
|---|---|---|
| P4 aceito | recompensa baixa + accuracy neutral/positiva | — |
| P4 rebaixado para P5 / informative | quase nada | accuracy negativa; em MBB novo, mantém o cap de 6/7 dias |
| Falso positivo / duplicata | zero | accuracy negativa + reputação do pesquisador no programa |
| Não submeter um achado real | zero | uma tarde de trabalho — já gasta, irrecuperável de qualquer forma |

**Regra:** em conta com regime de accuracy, um achado cujo piso defensável é P5/informative
**não deve ser submetido**, mesmo sendo tecnicamente real. O custo esperado é negativo. A decisão
não é "o bug existe?", é "submeter melhora ou piora minha posição neste programa?".

Corolário: não olhe a tabela de recompensas para decidir. Olhe o regime de risco da conta.

## §3 — Impacto estruturalmente indemonstrável → REJECTED, não HOLD

Distinção que quase nos fez enviar:

- **HOLD:** falta uma evidência que *alguém pode obter* sem sair das regras. Exemplo: repetir o
  teste amanhã, anexar o response bruto, confirmar o host de produção.
- **REJECTED:** a evidência que falta só se obtém com uma **atividade excluída pelo brief**.
  Exemplo: provar que um preço manipulado persiste numa reserva exige criar reserva com
  pagamento, e o programa proíbe reservas com pagamento.

No segundo caso, escrever "não testado por limitação de escopo" e **ainda assim submeter** é
pedir ao triager que aceite uma hipótese. Isso é exatamente o que o gate existe para impedir.
A limitação vai para o arquivo interno, não para a submissão.

`REJECTED` aqui é decisão de **submissão**, não de existência da falha. O bug pode ser real,
medido e bem documentado — e ainda assim não ser pagável com aquele conjunto de evidências.

## §4 — Aprovação é revisável

A primeira aprovação vale para as informações disponíveis no momento dela. Evidência nova sobre
a plataforma, o programa ou a conta **reabre a decisão**, e a reversão não é falha do gate — é
o gate funcionando.

Nesta sessão: APPROVED WITH CORRECTIONS → REJECTED, depois que o DOM vivo revelou (a) ausência
de campo de severidade com `Other` obrigatório e (b) regime MBB de accuracy. Nenhuma das duas
estava disponível quando o gate rodou pela primeira vez.

**Regra:** antes de qualquer envio, refaça a pergunta "eu ainda submeteria isso sabendo o que
sei agora?". Se a resposta mudou, mude a decisão e registre o motivo.

## §5 — Tabela de decisão

| Situação | Decisão |
|---|---|
| Impacto demonstrado, categoria VRT existe, piso ≥ P3 | APPROVED |
| Impacto demonstrado, correções de texto pendentes | APPROVED WITH CORRECTIONS |
| Falta evidência obtível dentro das regras | HOLD, com a ação concreta |
| Impacto só se prova com atividade excluída | **REJECTED** (submissão) |
| Piso defensável é P5/informative em conta com accuracy | **REJECTED** (submissão) |
| Duplicata provável | **REJECTED** |
| Achado real, mas custo esperado negativo | **arquivar com limitação registrada** |

A última linha é a que este arquivo acrescenta. "Não enviei" também é um resultado do gate.

## §6 — O erro registrado, para não repetir

Um prompt de envio mandava "definir Severity = P4". O agente de envio parou corretamente ao
não encontrar o campo. O erro estava no prompt, que descrevia um formulário inexistente.

Lição operacional: **antes de escrever um prompt de envio, leia o DOM do formulário vivo** e
mapeie os seletores reais. Nunca presuma campos a partir do nome da seção ("Technical severity"
parecia implicar um controle de severidade; não implicava). Um prompt com campo inventado
produz ou parada falsa ou submissão errada.
