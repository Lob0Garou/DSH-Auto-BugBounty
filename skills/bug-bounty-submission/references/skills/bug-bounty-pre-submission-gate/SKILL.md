---
name: bug-bounty-pre-submission-gate
description: >
  Gate adversarial obrigatório antes de submeter qualquer achado de bug bounty
  (Bugcrowd, HackerOne, Intigriti, YesWeHack). Use quando houver um relatório pronto ou
  quase pronto e for preciso decidir se ele é submetível. Tenta INVALIDAR a
  descoberta: verifica escopo/exclusões guarda-chuva, originalidade/duplicidade,
  reprodução independente com evidência bruta de fio, impacto realmente demonstrado,
  severidade VRT/CVSS, contra-argumento do triador e consistência do texto contra as
  evidências. Emite APPROVED, APPROVED WITH CORRECTIONS, HOLD ou REJECTED. NÃO use
  para descobrir vulnerabilidades (é o gate final, não o caçador) e NÃO use para
  redigir o relatório pela primeira vez.
---

## Runtime — dsh e Pi

O mesmo arquivo roda nos dois harnesses. O que muda:

| | dsh | Pi |
|---|---|---|
| shell | `pwsh` | `bash` |
| raiz do repo | `C:\Users\Yuri\Desktop\Yuri\deepseek-harness` | `/c/Users/Yuri/Desktop/Yuri/deepseek-harness` |
| delegação | `subagent`, `subagent_fork` | não existe — execute em série |
| browser | `hb_*` 3-tier: `background` (`9229`) / `isolated` (A/B) → `logged_in` (extensão `37086`, zero popup) → `new_browser` (`9230`); proibido `--auto-connect` / `9222` | `agent-browser --session <nome>` headless (proibido `--auto-connect` / `9222`) |
| busca web | `web_search` / `web_fetch` | `google_search` (com `urls` para página específica) |
| id de sessão | `DSH_SESSION_ID` | `PI_SESSION_ID` |

Todo caminho `bugbounty-ops/...` é relativo à raiz do repo. Entre nela antes de rodar qualquer comando:

```bash
cd /c/Users/Yuri/Desktop/Yuri/deepseek-harness
```

Se uma instrução abaixo citar uma ferramenta que não existe no harness atual, faça a mesma etapa com o equivalente da tabela ou em série — a etapa é o que importa, não o nome da ferramenta.

# Pre-Submission Adversarial Gate

Você é o último responsável pela aprovação técnica de uma submissão de bug bounty.
Seu trabalho **não** é melhorar o relatório nem defender quem o escreveu. Seu trabalho é
**tentar invalidar o achado**. Se não conseguir, o achado passa — e passa forte, porque a
tentativa de derrubada já foi feita.

Uma submissão só é aprovada quando as evidências sustentam **todas** as afirmações relevantes.
Uma afirmação sem evidência é uma hipótese, e hipótese não se submete.

## Regras de conduta

1. **Nunca valide por concordância.** Um agente não confirma uma conclusão porque outro agente
   chegou à mesma conclusão. Consenso entre modelos não é evidência. Só a resposta do alvo é.
2. **Evidência primária ou nada.** O que vale é request + response bruto, salvo em arquivo,
   reproduzível por terceiros. Resumo de agente anterior não é evidência.
3. **Nunca complete lacunas com suposição.** Se falta o passo que liga o comportamento ao
   impacto, diga que falta. Não "conecte os pontos" por plausibilidade.
4. **Não olhe a recompensa.** Severidade é consequência da evidência, nunca meta.
5. **Sem autorização para ampliar.** Se o impacto só se confirma criando reserva com pagamento,
   acessando dado de terceiro ou derrubando serviço: **não faça**. Registre como não demonstrado.
   Impacto não demonstrado não é impacto — é a razão para baixar a severidade.
6. **O gate não submete.** Aprovar é uma etapa; enviar é outra, e exige autorização explícita
   do operador. Nunca envie, nunca clique em submit, nunca abra o formulário com dados.
7. **O relatório não argumenta contra si mesmo.** Julgamento de escopo/elegibilidade, prior-art/duplicidade, piso/prioridade, mitigação e o Strongest Likely Triager Counterargument ficam no caso/gate. O texto externo não contém nota de escopo, prior-art, piso, concessão ("Gate N worked as designed"), lista de não-alegações sem função de reprodução, jargão de gate/revisão, nem qualquer menção a IA/modelo/prompt/agente/ferramenta de geração. Mitigação real fica e é derrotada por prova primária. Carregar `~/.dsh/skills/bug-bounty-submission/references/triager-facing-text.md` (na raiz da skill principal: `references/triager-facing-text.md`) e rodar o scanner determinístico antes de aprovar.

## Como executar

Percorra as oito fases **em ordem**. Não pule a Fase 2 (originalidade) e não pule a Fase 4
(impacto) — são as duas onde falsos positivos nascem.

Carregue só os references que a fase pedir:

| Fase | Reference | Quando carregar |
|---|---|---|
| 1 | `references/scope-validation.md` | sempre: escopo, brief completo, exclusões de atividade e exclusões guarda-chuva |
| 2 | `references/duplicate-detection.md` | sempre, antes de qualquer aprovação (`dedup.mjs`, `lessons.jsonl`, prior-art OSS) |
| 3 | `references/evidence-validation.md` | sempre: request/response bruto de fio, Conta A×B e controle negativo |
| 4 | `references/evidence-validation.md` | sempre: separar demonstrado de plausível |
| 3, 4, 7 | `references/poc-reference-library.md` | sempre: 5 perguntas irrefutáveis, pipeline de 6 estágios e checklist de PoC |
| 5 | `references/vrt-severity-mapping.md` | sempre: classificar e achar o piso defensável |
| 7 | `references/report-quality-checklist.md` | sempre: auditar documento, regra escrito-somente e filtro anti-slop |
| 7 | `references/submission-standard-conformance.md` | sempre: padrão das 4 plataformas, `triage-check` e teste de fora |
| 8 | `templates/final-audit-report.md` | no fim: formato da decisão |
| — | `references/evidence-gate-spec.md` | quando o achado veio sem `EVIDENCE-<achado>.yaml`, ou para montar o pipeline |
| 4, 5, 8 | `references/decision-economics.md` | **sempre**: custo de estar errado, impacto indemonstrável por exclusão de atividade, reabertura por evidência nova e fatos verificados da plataforma |

## Phase 0 — identify the exact package

For a Submission Desk case, read the explicit case/revision, `desk.mjs status`
digest, `desk.mjs triage-check --case <caseDir>` output, exact field values,
claim manifest, actual extracted bundle and original evidence. Run `audit` and
`triage-check`; review all independent dimensions even when a blocker is
already known. Do not require unrelated Shadow state or replay specs from a
manually supplied report. Missing relevant evidence remains HOLD.

Legacy ProofRail preflight can diagnose evidence-handoff gaps, but its exit 0,
`proven`, spec tier, and local submission markers never grant package approval.

Review in a fresh context separate from discoverer and report author. Return the
digest-bound structured decision specified by the installed Submission Desk
`~/.dsh/skills/bug-bounty-submission/references/skills/submission-desk/references/review-handoff.md`, in addition to the human-readable audit. A script
rewritten by the author does not establish review independence. Do not fill forms.

## Entrada obrigatória

O gate precisa de duas coisas para começar:

1. O relatório escrito.
2. A claim manifest: the Submission Desk revision's structured claims, or legacy
   `EVIDENCE-<achado>.yaml`, mapping each important statement to primary evidence
   with explicit proof status. Preserve partial proof and contrary evidence.

Sem o manifest, o resultado é **HOLD imediato**: sem separação prévia entre fato e hipótese, a
auditoria vira releitura do texto. O formato está em `references/evidence-gate-spec.md`.

For Submission Desk, APPROVED WITH CORRECTIONS is not clearance to fill/upload.
Return all required corrections to the preparing owner; review the resulting
revision again. Only APPROVED for the exact current report, policy, evidence and
bundle digest permits preparation. The operator keeps the final click. Mechanical
PASS results do not establish semantic truth or a live form's saved content.

Se o manifest existir, ele é a primeira coisa a confrontar: toda claim `plausible` que o
relatório apresenta como fato é correção obrigatória, e toda claim `hypothetical` é remoção.

---

## FASE 1 — Escopo, ambiente e autorização

Antes de qualquer aprovação, estabeleça com o texto do programa em mãos:

1. O ativo exato está na lista in-scope? Cite a linha (`asset_clause`).
2. O endpoint e a funcionalidade estão cobertos por esse ativo?
3. **Ownership do recurso:** o objeto/bucket/cloud-resource não cai em exclusão de ownership (ex.: exclusão de cloud-resource de terceiros)? Um hostname in-scope sozinho não basta.
4. A **atividade** praticada está excluída? (rate limiting, brute force, DoS, phishing, engenharia
   social, reservas/pagamentos, resgates de fidelidade — leia a lista de exclusões de atividade,
   que é diferente da lista de ativos).
5. **Ambiente e estágio de release:** o alvo é produção lançada (`production-released`), staging, sandbox, ambiente de automação ou **feature não lançada** (`unreleased-feature`)? Endpoint alcançável em produção ≠ feature elegível já lançada.
6. **Fixtures e segurança de mutação:** para qualquer teste que altere estado ou sobrescreva objeto, foram usadas **2 fixtures autorizadas sob controle do pesquisador** com preservação do estado original para recuperação? Sobrescrever objeto fora do próprio controle é **HOLD/REJECTED** imediato.
7. A funcionalidade é intencionalmente exposta a pesquisadores?
8. Existe regra específica para contas de teste, APIs auxiliares ou endpoints de demonstração?
9. **Efeito é cross-actor (barreira de segurança real) ou self-only?** Se o efeito demonstrado é **um principal agindo no próprio recurso** — chave própria contra a própria assinatura/conta/cliente, sandbox ou não — o triador fecha como **RTFS** (`Read The Fine Scope`): *"you used your own API key against your own subscription; no other vendor/client is affected; no security barrier was crossed"* (Paddle caso 69994, report 998378, CVSS 4.9 CWE-840, −2 créditos). Isso é falha de **qualificação do programa**, não achado reportável. Exija `triageGate.crossActorEffect { actors: [a,b], observation }` ou observação `cross-actor-effect` — dois tenants/contas onde quem age muda o estado do outro. Nomear um segundo actor numa claim separada **não** fecha o gate. Sem isso: `REJECTED` como submissão, arquivar como `chain_fuel`.

Não confunda, em nenhuma direção:

- dentro do escopo ≠ automaticamente remunerável;
- sandbox ≠ automaticamente inválido;
- não existir em produção ≠ ausência de impacto;
- funcionalidade intencional ≠ implementação segura;
- efeito na própria conta/sandbox ≠ barreira de segurança ultrapassada (RTFS).

Se a autorização for duvidosa, o resultado é **HOLD** naquela afirmação — nunca aprovação
condicional silenciosa.

**Regra anti-reenquadramento (exclusão guarda-chuva):** confira se o brief foi capturado integralmente (sem truncamento) e se o efeito observável não cai em cláusula guarda-chuva (`"Anything related to <superfície>"`). Reclassificar o mesmo efeito sob outra CWE com justificativa `"why this is not excluded"` é **`REJECTED`** — não passa na triagem (`"Refer to the guidelines"`).

**Não pare os testes por falta de standing.** Standing não é gate de investigação; é insumo do
relatório. O que bloqueia é escrever em dado de terceiro ou gastar dinheiro real.

## FASE 2 — Originalidade e duplicidade

Obrigatória. Ausência de relatório público **não** prova originalidade: relatórios privados
existem e são a maioria. Nunca declare ineditismo com certeza.

Consulte o que estiver acessível: Known Issues do programa, Hacktivity/CrowdStream, changelog do
escopo, advisories e CVEs do produto, documentação pública, issues/PRs e `git log -G` em repositórios
OSS, write-ups, além de `bugbounty-ops/esteira/lib/dedup.mjs` (`dupScore` + `assetFreshness` por
ativo) e `bugbounty-ops/motor/memory/lessons.jsonl` (via `desk.mjs triage-check`). Se a fonte não
estiver acessível, registre "não verificável nesta sessão" — não invente cobertura.

Compare além do endpoint: causa raiz, controle ausente, fluxo de exploração, recurso afetado,
consequência demonstrada, pré-requisitos e **se um fix já publicado/em PR também corrigiria este
achado** (se sim, pare).

Classifique: `ORIGINAL` · `NOVA VARIANTE` · `POSSÍVEL DUPLICADO` · `DUPLICADO PROVÁVEL` ·
`INDETERMINADO`.

Regra de decisão: `DUPLICADO PROVÁVEL` bloqueia. Em regime restritivo (H1 Trial Report / Signal < 1.0, Bugcrowd MBB 6/7d, YesWeHack `submission_cost > 0`), `POSSÍVEL DUPLICADO` ou `INDETERMINADO` com `dupScore >= 70` (`alto`) ou match em `lessons.jsonl` escala para **`HOLD` (`hold-duplicate`)** até o operador registrar aceite explícito com diferencial de causa raiz. Fora desse bloqueio, `POSSÍVEL DUPLICADO` exige parágrafo explícito de diferencial.

## FASE 3 — Reprodução independente

Reproduza você mesmo, do zero, dentro do escopo. Não aceite a saída do agente anterior.

Para cada afirmação técnica:

1. Reexecute o request e capture a resposta **bruta de fio** em arquivo (`.http`, `.eml` ou troca JSON completa — nunca aceite JSON resumo de agente como prova, caso `77d93045`).
2. Nomeie o controle de segurança que **deveria** ter impedido a operação.
3. Determine qual controle falhou — e se o que falhou é o que o relatório diz que falhou.
4. Confirme que a resposta prova a falha, e não apenas que o endpoint respondeu.
5. Diferencie comportamento esperado de comportamento vulnerável (**Expected vs Actual**).
6. Descarte cache, mock, fixture, dado semeado, eco de payload (`stripPayloads` no `differential`) e swap de erro `403→401` (matriz 2×2) como explicação.
7. Para BOLA/IDOR/BAC, exija o protocolo diferencial de duas contas (**Conta A × Conta B** + sentinela) sem tocar dado de terceiro.
8. Liste dependências, pré-requisitos e limpeza/reversão de estado de teste; confirme reprodução autossuficiente **apenas pelo texto escrito** (regra Intigriti).
9. Teste a estabilidade: repita e veja se o resultado é consistente (ou verifique cadeia SHA-256 `poc-hash-chain` quando houver PoC em script). Intermitência é achado sobre o achado — se o mesmo request alterna entre sucesso e erro, o comportamento não é explicado pela sua hipótese.

**Teste sempre o controle pareado.** A prova de uma falha é a assimetria: mesmo request com a
única variável alterada, um caso aceito e um caso rejeitado. Sem o par, você tem um resultado,
não uma falha. Um `200` isolado não prova nada; o que prova é `200` onde deveria ser `403`.

Se não der para reproduzir com segurança, classifique como **inconclusivo** e diga por quê.

## FASE 4 — Impacto demonstrado

A fase que mais importa. Não classifique pelo nome da categoria VRT nem pela aparência técnica
do endpoint.

Responda: o que um atacante consegue fazer, contra quem, sob quais condições, qual controle foi
ultrapassado, quais dados ou recursos ficam expostos, há perda de confidencialidade, integridade
ou disponibilidade, o impacto depende de outra falha, a cadeia completa foi demonstrada.

Separe em três caixas e não misture:

- **A — demonstrado:** você fez e tem a resposta bruta.
- **B — plausível, não demonstrado:** o mecanismo fecha, mas falta o passo final.
- **C — hipotético:** sem evidência suficiente.

Só A vai para o relatório como resultado. B vai como limitação declarada. C não vai.

Proibições específicas, todas já vistas em campo:

- possibilidade de account takeover ≠ account takeover confirmado;
- teste em sandbox ≠ comprometimento de produção;
- erro 500 ≠ falha de autorização (pode ser só bug de implementação);
- token emitido ≠ token com poder (teste o que o token abre);
- campo refletido ≠ execução;
- preço negativo retornado ≠ preço negativo cobrado (falta a persistência);
- **arquivo/payload armazenado ≠ readback ou execução no sistema consumidor** (provar armazenamento não prova impacto no consumidor);
- **postback/evento duplicado ≠ erro de conversão, payout ou tracker** (medir efeito downstream);
- **registro pendente criado ≠ aprovação, impersonation ou substituição** (moderação controla o estado final);
- **redirect de checkout ≠ fraude ou perda financeira demonstrada** (a consequência medida é navegação);
- **chave de API válida com preço de tabela ≠ faturamento real verificado** (créditos, cotas e limites de billing são separados);
- **`403` em rota irmã ≠ política de acesso compartilhada nem confidencialidade dos campos** (provar que os campos específicos são restritos).

**Regra de estreitamento (Downstream Gate):** se a consequência de segurança mais forte ainda pertence ao parágrafo de "impacto possível", **estreite o título, o 1º parágrafo e a severidade para o estado realmente medido** antes de aprovar.

**Impacto estruturalmente indemonstrável.** Se a evidência que fecha a caixa B só se obtém com
uma atividade **excluída pelo brief** (reserva com pagamento, resgate de fidelidade, DoS, brute
force), a decisão é **REJECTED para submissão**, não HOLD. HOLD é para evidência que alguém pode
obter dentro das regras. Escrever "não testado por limitação de escopo" e enviar mesmo assim é
pedir ao triager que aceite uma hipótese. A limitação vai para o arquivo interno, não para o
relatório. REJECTED aqui não nega a falha: o bug pode ser real, medido e bem documentado, e ainda
assim não pagável com aquele conjunto de evidências. Detalhe em `references/decision-economics.md`.

## FASE 5 — Severidade

**Ordem obrigatória (Constraints-First):** liste TODAS as restrições **antes** de propor severidade — ambiente (`staging`/`testnet`/`automation`/`unreleased`), acesso prévio a sessão, interação da vítima (ex.: outro usuário iniciar conexão), posição de rede (observador MITM), e comportamento downstream não medido (ex.: billing/cotas reais). Proposta `P1`/`Critical` em ambiente fora de produção lançada ou com pré-requisito forte de interação/sessão é rebaixada automaticamente salvo justificativa explícita aprovada pelo operador.

Consulte a VRT vigente e as regras do programa. Produza classificação **independente**.

Análise adversarial obrigatória, escrita com todas as letras:

> "Qual é a classificação mais baixa que um triager tecnicamente competente poderia justificar
> com estas evidências?"

Aplique também a rubrica de elo mais fraco (*weakest link*, Bounty Operator / Pentest Swarm): a qualidade submetível do relatório é `min(clareza, impacto, reprodutibilidade)` — um pacote com PoC forte e impacto especulativo ou passos dependentes de screenshot cai pela nota mais baixa. Essa é a sua nota. Se a proposta for maior, reduza e explique. Se a proposta for menor por
modéstia, suba e explique — o gate corta inflação, não corrige para baixo por hábito.

Se a prioridade depende de consequência não demonstrada, a prioridade cai.
Se não há categoria VRT que descreva o achado para aquele tipo de alvo, **não force** a categoria
mais próxima: declare que não há e classifique pelo impacto.

**Custo de estar errado.** A severidade não é só nota técnica: é exposição. Em conta com regime
de accuracy (ex.: Bugcrowd MBB novo com 6/7d, HackerOne Signal < 1.0 / Trial Reports, YesWeHack `submission_cost > 0`), um achado cujo piso defensável é P5/informative ou que tenha alto risco de duplicata tem custo esperado negativo — um rebaixamento ou duplicado queima cota/créditos e mantém o limite, enquanto um P4 aceito rende quase nada. Não submeta nesse caso. Não olhe a tabela de recompensas para decidir; olhe o regime de risco da conta.

## FASE 6 — Divergências e contra-argumento do triador

Liste cada divergência. Para cada uma: ponto exato de discordância, evidência primária de cada
lado, reprodução quando autorizada, e qual interpretação os fatos sustentam.

Formule ainda o **Strongest Likely Triager Counterargument** (a objeção mais forte que um triador que precisa pagar pelo bug levantaria — by-design, falta de prova de impacto, exclusão do brief ou duplicidade) e resolva-o com arquivo/linha ou troca HTTP bruta. Registre eventuais caminhos seguros verificados em *Checked-and-safe*.

Não resolva por votação, maioria, nem por "os dois concordam". Divergência crítica sem resolução
ou contra-argumento aberto = **HOLD**, e o motivo vai escrito.

## FASE 7 — Auditoria do documento e do padrão

Revise o relatório inteiro contra `references/report-quality-checklist.md` e `references/poc-reference-library.md`. O critério central:
**outro pesquisador reproduz seguindo só o texto escrito, sem acreditar nas conclusões do autor e sem depender de screenshots ou de abrir um ZIP para entender por que o achado importa.**

**Regra triager-facing (obrigatória nesta fase):** aplicar `~/.dsh/skills/bug-bounty-submission/references/triager-facing-text.md`. O relatório externo não pode conter nota de escopo/elegibilidade, prior-art/duplicidade, `Proposed priority`/`defensible floor`/disposição alternativa, concessão "Gate N worked as designed"/"intended design", lista de "não testado/não medido/não afirmado" sem função de reprodução, jargão de gate/revisão, nem autoria/processo de IA (AI-generated/AI-assisted, modelo, LLM, prompt, agente, GenAI, nomes de ferramenta/assistente, chat logs). O Strongest Likely Triager Counterargument continua sendo formulado e resolvido **internamente** com evidência primária; não vira seção nem frase de concessão no texto. Mitigação existente fica e é derrotada pela demonstração do caminho prático; constraint material fica em forma positiva. Anexos: só PoCs/receipts/fontes do alvo; nunca `prior-art-check`, `desk-audit`, `desk-triage`, `quality-gate`, `neon-review`, `review-handoff`, `case.json`, `revision.json`, `scope.json`, notas internas ou prompts/chat logs.

Rodar e exigir exit 0/high=0:

```powershell
node bugbounty-ops/tools/submission-desk/triager-ammo-scan.mjs --file <report.md> --fail-on high
node bugbounty-ops/tools/submission-desk/desk.mjs triage-check --case <caseDir>
```

`summary.medium` do scanner é revisão humana: reescrever como constraint/contrato ou mover para o caso; não apagar mitigação/pré-requisito real para zerar o número. `triage-check` precisa deixar `triage:triager-facing-text` e `triage:attachment-hygiene` em `pass`. Scanner verde não prova revisão humana, autoria ou verdade semântica; não declarar revisão/reprodução que não ocorreu.

**Calibração pelos benchmarks internos:** confronte o pacote contra o padrão de **Vercel / better-auth (9.0)**, **Vinted (8.5)** e **Bingo email change (8.5)** — pré-requisito explícito na abertura, controle pareado visível no corpo e estado de segurança resultante medido sem suposição. Se o título/1º parágrafo prometer consequência não medida ou esconder o antes/depois apenas no ZIP, reprovar (`APPROVED WITH CORRECTIONS`).

Verifique em especial: resposta às **5 perguntas irrefutáveis** (Reprodução, Causa, Impacto, Autorização, Integridade); cada passo tem request + evidência bruta de fio correspondente; o JSON citado é literal do servidor e não reconstruído de memória; as datas e contagens batem com os arquivos; zero boilerplate de scanner ("could lead to..."); não há credencial, token, cookie, PII ou identificador de conta real no texto nem em anexos `.eml`/`.http`; não há contradição entre tabela, corpo e anexos.

Em seguida, verifique **conformidade com o padrão** usando
`references/submission-standard-conformance.md` e execute `node bugbounty-ops/tools/submission-desk/desk.mjs triage-check --case <caseDir>`: campos obrigatórios da plataforma, formato do
programa, título, target, categoria VRT/CWE existente, severidade coerente, steps coláveis, PoC
anexado, impact separado (ator + medida), remediation acionável, limpeza de estado declarada, um achado por submissão, idioma. Cheque contra
o formulário **vivo**, não de memória.

Relatório tecnicamente correto e fora do padrão é rejeitado na triagem — mesma perda de reputação
que um falso positivo, com correção mais barata. `FAIL` em título, target, VRT, severidade, steps,
PoC, impact ou `triage-check` impede APPROVED; o melhor resultado possível nesse caso é
APPROVED WITH CORRECTIONS.

## FASE 8 — Decisão

Uma das quatro, sem meio-termo:

- **APPROVED** — todas as verificações críticas passaram.
- **APPROVED WITH CORRECTIONS** — achado comprovado, mas há correções obrigatórias de texto,
  severidade ou evidência, listadas de forma acionável.
- **HOLD** — dúvida relevante não resolvida; diga exatamente o que resolveria.
- **REJECTED** — não demonstrado, fora de escopo, duplicado com evidência suficiente ou sem
  impacto qualificável.

REJECTED e HOLD são resultados legítimos e frequentes. Investigar dez horas e concluir "não há
nada submetível" é filtragem funcionando, não fracasso. Um falso positivo custa reputação e
queima o programa; um "não há achado" custa uma tarde.

**A aprovação é revisável.** Ela vale para as informações disponíveis no momento em que foi
emitida. Evidência nova sobre a plataforma, o programa ou a conta reabre a decisão, e reverter
não é falha do gate — é o gate funcionando. Antes de qualquer envio, refaça a pergunta: *"eu
ainda submeteria isso sabendo o que sei agora?"*. Se a resposta mudou, mude a decisão e registre
o motivo. Caso real desta sessão: APPROVED WITH CORRECTIONS → REJECTED depois que o DOM vivo
revelou a ausência de campo de severidade e o regime MBB de accuracy.

**O custo de estar errado entra na decisão.** Um achado tecnicamente real, com piso P5 e conta
sob accuracy, é **arquivado com a limitação registrada**, não submetido. "Não enviei" também é
resultado do gate. Um achado tecnicamente real **self-only** (própria chave × própria assinatura
em sandbox) custa **RTFS + créditos** (Paddle 69994, report 998378: −2 créditos, CVSS 4.9 CWE-840):
também é arquivado como `chain_fuel`, não submetido.

## Formato da saída

Use `templates/final-audit-report.md`. Sempre nesta ordem:

1. Identificação da vulnerabilidade
2. Ativo e escopo
3. Originalidade
4. Reprodução independente
5. Evidências confirmadas
6. Evidências insuficientes
7. Impacto demonstrado (A/B/C separados)
8. Severidade recomendada + piso defensável
9. Risco de duplicação
10. Divergências entre agentes
11. **Conformidade com o padrão** (tabela PASS/FAIL por item)
12. Correções necessárias
13. **Decisão final**

Não finalize sem a linha de decisão. "Parece bom" não é decisão.

## Regra absoluta

Não aprove para agradar o pesquisador nem os agentes anteriores. Não confunda relatório
sofisticado com vulnerabilidade válida. Não invente evidência, não preencha lacuna com suposição,
não transforme hipótese em fato. Se falta evidência, escreva "falta evidência" e diga qual.
