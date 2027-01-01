# Texto triager-facing: sem contra-argumentos, sem rastro de IA

Este reference é uma trava de texto da skill `bug-bounty-submission`. Ele vale para cada campo que o triager lê: título, descrição, impacto, passos, remediação e nomes dos anexos. O relatório é uma peça técnica sobre o alvo; **não** é o diário da bancada, do gate, do funil ou da ferramenta que ajudou a redigir.

## 1. Regra de ouro: o caso guarda o julgamento, o relatório guarda a prova

O caso do Submission Desk guarda: `triageGate.strongestCounterargument`, `counterargumentResolution`, `objections`, `priorArtCheck`, `scope`/elegibilidade, `defensibleFloor`, `platformVrt`, `claims.limits`, auditoria, revisão e histórico. O texto público do relatório guarda: componente/versão, código, contrato violado, pré-requisitos materiais, cadeia de chamada, passos, prova bruta, impacto medido e remediação.

Se uma frase responde "o programa pode encerrar isto como N/A/informativo/duplicado?" ou "o triager pode dizer que isso é design intencional?" — ela fica no caso, não no relatório. O gate interno resolve o contra-argumento com evidência primária; o relatório mostra apenas o fato e a demonstração que o derrota.

## 2. Nunca escrever no relatório externo

| Vazamento | Exemplos que já apareceram em relatórios | Destino correto |
|---|---|---|
| Elegibilidade/escopo argumentado | `Program Scope Note`, "the target row does not name this repository", "mapping is an interpretation", "the policy excludes open-source/public repositories", "it is a program eligibility determination", "this report does not claim the row overrides the exclusion", "discloses the tension" | Caso interno / `scope`; se o triager perguntar, responder em follow-up objetivo com os fatos. |
| Prior-art/duplicidade | `Prior-art note`, `GREEN_LIGHT`, `duplicate clock LOW/MEDIUM`, "local index only", "private/undisclosed submissions are not visible", "a recent fix may exist" | `triageGate.priorArtCheck` e caso interno. Nunca no relatório nem em anexo. |
| Severidade/autoavaliação | "Proposed priority: P3", "defensible floor: P3", "variable-priority leaf", "revised from an earlier provisional P3", "an informational or intended-behavior disposition is possible", "a triager could reasonably treat this as lower priority or informational", "the platform remains free to adjust priority" | Campos `severity`, `platformVrt`, `defensibleFloor` do caso. O texto só descreve o efeito medido. |
| Concessão de controle | "Gate 4 elicitation worked as designed; the bypass is specifically of Gate 1", "the measured behavior is consistent with that documented branch", "not a contradiction of it" | Nomear o controle existente e demonstrar o caminho prático que o atravessa: "Gate 4 é confirmação por chamada, não override do Gate 1; o contrato do denylist diz que esses paths não podem ser alcançados". |
| Autodowngrade / lista de não-alegações | "no privilege escalation … no cross-user or cross-tenant access … no production impact were demonstrated/claimed", "no production tenant, customer instance or customer data was touched", "broader surface was not measured" | Manter o que é pré-requisito material, em forma positiva ("local Octopus Server 2027.0.13618", "identity X holds the permissions", "minted keys inherit X's permissions", "GET /api/users/me returned 200"). O resto vai para `claims.limits`/caso. Não lista de impactos que você não mediu. |
| Identidade já podia via REST | "the configured Octopus identity can mint keys and delete resources through direct REST" | "O servidor roda com a identidade X, que possui essas permissões; o denylist é o controle que impede o chamador MCP de usá-las via `execute`." O fato de a identidade ter permissão fica; o limite do MCP é nomeado. |
| Jargão de bancada | "triage gate", "quality gate", "triage-check", "submission desk", "desk audit", "Neon readiness", "Analyst Notes", "Triage Context", "Author Context", "review gate", "internal notes" | Caso interno. O relatório não narra o pipeline de qualidade. |
| Autoria/uso de IA | "AI-generated", "AI-assisted", "generated/written/drafted by AI", "as an AI", "AI language model", "GenAI", "ChatGPT", "DeepSeek", "Ragabash", "gerado por IA", "com ajuda de IA", prompts, logs de modelo, nomes de ferramentas/agentes | **Nunca no relatório, nos metadados, nos comentários do PoC ou nos anexos.** IA é ferramenta de bancada; o relatório fala do alvo, não da produção do texto. |
| Coordenação entre casos/duplicidade | "case identifier P-06", "its case-variant sibling", "consolidated package", "submit only one of the two to avoid splitting one root cause", "duplicate report/finding", "sibling report", "documented under case" | Caso interno (`rootCauseId`, `triageGate.priorArtCheck`, `chains`). Um relatório por submissão; decisão de consolidar/descartar duplicata não é texto do triager. |
| Relatório autocontido / referência a anexo | "attached submission report", "Program Scope section of the attached report", "see Program Scope section", "full negative controls, counterarguments … attached report" | O relatório contém o achado, passos e prova inline; anexos são só PoC/receipt/fonte. Nada de apontar para outro relatório ou seção de conformidade. |
| Moldura de contra-argumento | "Full negative controls, counterarguments and raw HTTP receipts", "counterarguments" | Caso/gate (`strongestCounterargument`, `counterargumentResolution`). No relatório, nomear o controle existente e mostrar a sequência de requests que o derrota — sem rótulo "counterargument". |

### Fronteira: constraint ≠ counterargument

- **Constraint material fica, escrito positivamente.** "The delete test starts the MCP server with `--allow-deletes`"; "The client implements elicitation and answered accept; every bypassed non-GET produced one prompt"; "The server runs with identity `labadmin`, which holds the permissions; the denylist is what prevents the caller from using them through `execute`." O leitor precisa disso para reproduzir e não deve ser surpreendido.
- **Mitigação existente é contabilizada pela HackerOne.** Obrigatório mostrar o controle que existe **e** o caminho prático de exploração que o derrota. Não esconder o controle e não escrever que ele "funcionou como projetado" e que "o defeito é outro". O que sai é a conclusão contra o achado; o fato e a demonstração ficam.
- **Limitação sem função de reprodução vai para o caso.** "Não testei plugin corrigido/OIDC", "não exercitei a matriz completa de permissões", "não medi a superfície irmã" são resíduos internos, não frases de impacto. Se forem materiais para reproduzir, viram pré-requisito: "O teste requer X; X foi usado".
- **Só apagar não resolve.** Se o achado realmente depende de design intencional, exclusão de escopo ou impacto que você não conseguiu demonstrar, o gate deve reprovar ou devolver para o motor. Retirar a admissão do relatório sem mudar a substância seria esconder evidência contrária, não limpar texto.

## 3. Uso de IA: o que não deve transparecer

1. **Sem authorship/process disclosure.** O relatório não diz que foi gerado, assistido, rascunhado ou revisado por IA/LLM/modelo/agente; não cita ChatGPT/DeepSeek/Claude/Gemini/Copilot/Ragabash ou quaisquer nomes de ferramenta; não inclui prompt, chat transcript, logs de geração ou "metodologia de IA". A voz é a do operador técnico sobre o alvo.
2. **Sem rastro indireto.** Não deixar seções de "metodologia", "quality gate", "triage", "Analyst Notes", "Triage Context", "Author Context", "Potential Escalation", nem templates com meta-comentário. Não incluir caminhos locais da bancada, IDs de revisão/caso, hashes de manifest interno ou nomes de arquivos de auditoria no relatório ou nos anexos.
3. **Anexos também são texto do relatório.** Nada de chat log, prompt, transcrição de agente, `.cursor`/agente, benchmark interno, `prior-art-check`, `desk-audit`, `desk-triage`, `quality-gate`, `neon-review`, `review-handoff`, `case.json`, `revision.json`, `scope.json` ou notas internas. O bundle da plataforma contém apenas o que o triager precisa: PoCs, receipts brutos, trechos de código-fonte do alvo e, se necessários, summaries de execução ligados aos receipts. **O bundle interno de revisão não é o bundle externo.**
4. **IA não muda a responsabilidade.** O operador precisa reproduzir, conferir cada fato/linha/hash/HTTP e assumir o texto final. O scanner determinístico não prova revisão humana nem autoria; não declarar reprodução/revisão que não aconteceu. Uma aprovação do gate vale para o digest exato daquela revisão.
5. **Sem disclaimers que convidam o triager a encerrar.** Nada de "não é uma prova de", "a superfície maior não foi medida", "poderia ser design intencional", "o triager pode considerar". Se a frase não ajuda o leitor a reproduzir ou a entender o impacto medido, ela não pertence ao relatório.

## 4. Estrutura recomendada do relatório externo

Use o padrão dos relatórios aceitos (ex.: MCP/ACL): `Summary`, `Affected Component and Version`, `Code Context` (commit + linhas exatas), `Why This Is a Vulnerability` (contrato/fluxo + tabela de controles e bypass + controles negativos), `Test Environment and Prerequisites` (positivo, sem lista de não-alegações), `Reachability and Call Chain`, `Steps to Reproduce` (Expected/Observed), `Proof of Concept and Captured Evidence` (prova decisiva inline), `Evidence Index`, `Impact` (efeito medido e fronteira quebrada), `Suggested Remediation`, `References`.

Fora da estrutura externa: `Program Scope Note`, `Prior-art note`, `Constraints and Scope of Measured Impact` com lista de "not measured", seção de prioridade/defensible floor, seção de contra-argumento, coordenação entre casos (`case identifier`, `consolidated package`, `submit only one`), referências a "attached submission report"/"Program Scope section", notas de gate/revisão e qualquer menção a IA. O texto precisa ser autocontido e não pode apontar para outro relatório ou para uma seção de escopo anexa.

## 5. Gates determinísticos e checklist

```powershell
node bugbounty-ops/tools/submission-desk/triager-ammo-scan.mjs --file <report.md> --fail-on high
node bugbounty-ops/tools/submission-desk/desk.mjs triage-check --case <caseDir>
```

- `triager-ammo-scan.mjs`: `--fail-on high` precisa retornar exit `0` (`summary.high == 0`). `summary.medium` é revisão humana: cada hit é reescrito como constraint positivo ou movido para o caso; não apagar um pré-requisito ou uma mitigação real só para zerar o número.
- `desk.mjs triage-check`: `triage:triager-facing-text` e `triage:attachment-hygiene` precisam estar `pass`; o gate também exige `triage:counterargument` interno resolvido com evidência. `triage-check` não substitui a leitura semântica.

Checklist final (0–8 pontos; qualquer "não" bloqueia):

1. Alguma frase no relatório decide elegibilidade, escopo, duplicidade, prior-art ou severidade, ou coordena com outro caso ("case identifier P-06", "submit only one of the two", "consolidated package", "sibling")? → mover para o caso; o relatório é autocontido e uma submissão por relatório.
2. Alguma frase concede que um controle "funcionou como projetado" ou que o achado é "intended/accepted design"? → reescrever como contrato + bypass, ou devolver o caso ao gate.
3. A lista de "não medimos/não testamos/não afirmamos" sumiu do texto externo, mantendo apenas pré-requisitos materiais positivos? → ajustar.
4. Alguma menção a IA, LLM, modelo, prompt, agente, geração, ferramenta/assistente ou nome próprio de IA aparece no relatório, nos metadados ou nos anexos? → remover.
5. Alguma seção de gate/auditoria/revisão/prior-art/escopo foi colada no relatório ou no bundle? → remover do externo e preservar no caso.
6. Os controles de segurança que existem foram mantidos e derrotados por prova primária (não escondidos, não concedidos)? → ajustar.
7. Todos os anexos são PoC/receipt/fonte do alvo, e nenhum é `prior-art-check`, `desk-*`, `quality-gate`, `neon-*`, `review-handoff`, `case.json`, `revision.json`, `scope.json` ou nota interna? → limpar o bundle.
8. O operador reproduziu e conferiu cada afirmação sem depender de narrativa de IA e pode assumir o texto? → se não, não há submissão; devolver ao gate/reprodução.

## 6. Follow-up quando o triager levanta a objeção

A objeção não vai para o relatório preventivamente. Se o triager fechar/rebaixar/perguntar, responder em no máximo 3 blocos (~150 palavras): (1) citação curta do ponto exato, (2) uma evidência primária/decisiva que muda a premissa, (3) uma pergunta objetiva sobre a cláusula ou o achado. Sem cinco seções, sem autojustificativa, sem repetir prior-art/gates internos.
