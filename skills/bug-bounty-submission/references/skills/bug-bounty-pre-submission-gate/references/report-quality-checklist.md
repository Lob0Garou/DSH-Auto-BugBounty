# Report quality checklist

Checklist da Fase 7. Critério central: **outro pesquisador reproduz seguindo só o texto, sem
acreditar nas conclusões do autor.** O submission desk exige **duas revisões independentes
APPROVED no mesmo digest**; cada uma aplica esta lista, inclusive a auditoria de sanitização.

## Estrutura mínima

- [ ] Título objetivo — descreve a **consequência demonstrada** (estado realmente observado), nunca hipótese futura nem efeito dramático.
- [ ] Resumo do 1º parágrafo (3–5 linhas): **quem faz o quê**, **pré-requisito**, **recurso protegido** e **estado final observado**.
- [ ] Ativo, endpoint exatos e **escopo em 4 eixos** (cláusula do ativo, ownership do recurso, ambiente/release e fixtures controladas).
- [ ] Pré-requisitos e restrições listados **antes** da justificativa de severidade (staging/testnet, sessão prévia, interação da vítima, posição de rede, billing não verificado).
- [ ] **Bloco de Prova Decisiva inline no corpo:** estado `Before` redigido, `Observed After`, controle pareado e um **Attachment Index** curto (o triador entende o achado antes de abrir qualquer ZIP).
- [ ] Passos de reprodução numerados e **autossuficientes por escrito** (regra Intigriti), cada um com request HTTP/curl literal colável no texto.
- [ ] Evidência bruta para cada passo — request/response bruto do servidor (nunca resumo de agente), e screenshots apenas como complemento.
- [ ] Par de controle com a única variável alterada (e matriz Conta A × Conta B para BOLA/IDOR/BAC).
- [ ] Impacto demonstrado abrindo com **ator + mecanismo + figura medida**, estritamente separado do não demonstrado.
- [ ] Contra-argumento mais forte resolvido **no gate/caso** com evidência primária (`triageGate.strongestCounterargument` / `counterargumentResolution`); o relatório externo **não** declara uma seção de contra-argumento nem concede design intencional — mostra o fato e a prova que o derrota.
- [ ] Limpeza / reversão e efeitos colaterais de estado (contas/registros criados no teste) documentados.
- [ ] Severidade justificada pelo impacto (piso defensável / *weakest link*), com categoria explicada ou ausência declarada.
- [ ] Remediação técnica acionável, específica ao componente, não "sanitizar entradas".
- [ ] Texto estritamente triager-facing e autocontido: **nenhuma** nota de escopo/elegibilidade, prior-art/duplicidade, `Proposed priority`/`proposed severity`/`defensible floor`/disposição alternativa (`informational`, `intended design`), jargão de gate/revisão (`triage gate`, `quality gate`, `Analyst Notes`, `Triage Context`, etc.), autodowngrade ou concessão "Gate N worked as designed"; nenhuma coordenação entre casos (`case identifier P-06`, `case-variant sibling`, `consolidated package`, `submit only one of the two`, `avoid splitting one root cause`), nenhuma referência a `attached submission report`/`Program Scope section` e nenhuma moldura "counterarguments".
- [ ] **Nenhuma menção a IA** (AI-generated/AI-assisted, LLM, modelo, prompt, agente, GenAI, ChatGPT/DeepSeek/Ragabash etc.) no relatório, nos metadados ou nos anexos; voz técnica do operador, não diário de geração.
- [ ] Anexos contêm apenas PoCs, receipts brutos e fontes/trechos do alvo; **nenhum** `prior-art-check`, `desk-audit`, `desk-triage`, `quality-gate`, `neon-review`, `review-handoff`, `case.json`, `revision.json`, `scope.json`, nota interna, prompt/chat log ou bundle interno de revisão.
- [ ] Mitigações/controles existentes foram mantidos e derrotados por prova primária (não escondidos, não concedidos como "working as designed").

## Consistência — onde os relatórios quebram

- [ ] Todo número no texto aparece no arquivo de resposta. Confira um por um.
- [ ] O JSON citado é **literal do servidor**, não reconstruído.
- [ ] A tabela de resultados e o corpo contam a mesma história — inclusive nos casos vazios e de
  erro, que são os mais fáceis de escrever errado.
- [ ] Datas do texto batem com as datas dos arquivos.
- [ ] Contagens ("N requisições") batem com o que foi feito.
- [ ] Nenhuma afirmação usa "portanto" ligando dois fatos que não estão conectados pela evidência.
- [ ] Nenhuma seção contradiz outra (impacto vs. limitações é o par mais comum).

## Segurança do próprio relatório

- [ ] Nenhum token, cookie, JWT, CSRF, senha, PIN ou chave.
- [ ] Nenhum identificador de conta real de terceiro.
- [ ] Nenhum PII de cliente — nem mascarado parcialmente, se desnecessário.
- [ ] Nenhum hostname interno, IP privado ou path de infraestrutura.
- [ ] Contas de teste citadas apenas se o programa exigir; caso contrário, "conta de teste
      criada conforme o brief".
- [ ] Nenhum arquivo anexado que contenha segredo ou sessão viva.
- [ ] Auditoria de sanitização feita **contra os originais**, não só pelo scanner de padrões:
      nenhum serial/hash real, sessão viva, PII de terceiro, path local ou host/IP interno.
      IDs técnicos residuais que permanecem (por exemplo installation/subscription UUID,
      `friendlyName`/tenant, trace IDs) são mínimos, necessários à prova e justificados no caso;
      o scanner automático não prova ausência.

## Linguagem e filtro anti-slop

- [ ] Sem adjetivo no lugar de medida ("crítico", "grave", "massivo" sem número).
- [ ] Sem boilerplate de scanner ou especulação ("could lead to", "potentially allows", "may allow an attacker", "automated scanner detected") no relatório; sem seção/lista de limitações-não-alegações — o que é material vira pré-requisito positivo e o resto fica no caso interno.
- [ ] Sem promessa de impacto futuro nem "em teoria".
- [ ] Sem ironia e sem desprezo pelo alvo.
- [ ] Limitação material aparece como **pré-requisito positivo** ("requer X; X foi usado"), não como lista de "não testado/não medido/não afirmado" ou seção de não-alegações que antecipa o encerramento. Resíduo de teste sem função de reprodução vai para o caso interno.
- [ ] Nenhuma frase decide elegibilidade/escopo, duplicidade/prior-art, prioridade/piso, design intencional ou impossibilidade ("o triager pode...", "a plataforma está livre para...", "é uma determinação de elegibilidade", "GREEN_LIGHT", "duplicate clock"). Isso é julgamento interno do `triageGate`/caso, não texto do triager.
- [ ] Nenhuma menção a IA/autoria/processo (AI-generated, AI-assisted, LLM, modelo, prompt, agente, GenAI, nomes de ferramenta/assistente) no relatório, metadados ou anexos; anexos limitados a PoC/receipt/fonte do alvo (sem gates, auditoria, revisão, prior-art, case/revision/scope, notas internas ou chat logs).

## O teste final

Responda honestamente: **um triager que desconfia de você consegue reproduzir só com o texto?**

Se a resposta depende de "ele vai entender o contexto", o texto está incompleto. Se depende de
"ele tem acesso ao ambiente", escreva isso como pré-requisito. Se depende de acreditar em você,
não está pronto.

## Bloqueios duros

Qualquer item abaixo impede a submissão, independentemente da qualidade do resto:

- credencial ou sessão viva no texto ou nos anexos;
- afirmação de impacto sem evidência correspondente;
- reprodução que não funciona quando executada como escrita;
- contradição entre tabela e corpo;
- conta de terceiro ou dado de cliente envolvido;
- frase no relatório que decide escopo/elegibilidade, duplicidade/prior-art, prioridade/piso ou design intencional contra o achado;
- mitigação/controle existente escondido, ou narrado como "worked as designed" sem demonstrar o caminho que o atravessa;
- menção a IA/modelo/prompt/agente/ferramenta de geração ou a qualquer gate/auditoria/revisão interna no texto ou em anexo;
- anexo com `prior-art-check`, `desk-*`, `quality-gate`, `neon-*`, `review-handoff`, `case.json`, `revision.json`, `scope.json`, nota interna, prompt/chat log ou bundle interno de revisão.
