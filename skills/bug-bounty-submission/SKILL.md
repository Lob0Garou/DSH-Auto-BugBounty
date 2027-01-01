---
name: bug-bounty-submission
description: >
  Audits and prepares a bug-bounty report for an already proven finding with
  receipts and demonstrated impact, or an explicit request to prepare a report.
  Do not use for target selection, hunting, unproven suspicions or specialist
  intelligence. Return missing proof to bug-hunt-engine. Final submission is
  always the operator's action; drafting does not authorize platform mutations.
---

# BUG BOUNTY SUBMISSION — gate profundo, pacote único

> **Doutrina única:** `bugbounty-ops/docs/DOCTRINE.md` (pisos por classe, Anti-Under-Exploitation, Unified Chain Rule, wire-first e fast-track `ready_if_aligned_to_floor`).

## Roteamento e entrada

Exige linha provada em `state/findings.jsonl` com HTTP bruto de fio (`artifacts/evidence/*.req.txt` + `.res.txt`), impacto `access-proven`/`effect-proven`, `defensibleFloor`, `rootCauseId` e escopo válido (`<= 7d` na campanha e **`<= 24h` no `submission-desk`**). Resolva paths com `bugbounty-ops/lib/engagement-paths.mjs`; saídas novas em `bugbounty-ops/esteira/engagements/<slug>/`. Lacuna de prova volta para `bug-hunt-engine`. **Submit final é sempre humano.**

**Trava Pré-Desk (detalhe em `DOCTRINE.md` §5):**
- **Proibido fragmentar cadeias:** 2+ primitivas conectadas → devolva ao `bug-hunt-engine` até existir 1 captura HTTP ponta a ponta e 1 único caso consolidado no desk.
- **Teto ofensivo esgotado:** não entre no desk em sintoma parcial P3/P4 enquanto houver teste concreto P1/P2 aberto (serviços internos SSRF sem header IMDS, *Revoked Collaborator Replay*, persistência pós-revogação). Declare de primeira o `defensibleFloor` honesto suportado pelos wires.

## As 5 perguntas irrefutáveis e Proof Recipes (`triage-check.mjs` fail-closed)

Todo pacote responde sem ambiguidade a: **Reprodução** (terceiro reproduz só pelo texto + bloco HTTP/comando colável + `Expected` vs `Observed`), **Causa** (controle pareado sem eco nem `HTTP 200` com erro), **Impacto** (ator + caixa A medida, zero boilerplate de scanner), **Autorização** (in-scope, fora de exclusões guarda-chuva) e **Integridade** (HTTP bruto de fio + SHA-256).

Checks estritos impostos por `triage-check.mjs` (não são opcionais):
- **BOLA / IDOR (`CWE-639`):** `actors.size >= 2` **+** `triageGate.idAcquisition` (`iterable|predictable|leaked-ref|revoked-collaborator|public-identifier`) com evidência resolvível para `leaked-ref`/`revoked-collaborator` (`triage:bola-id-acquisition`).
- **Escrita / Settings / Stored XSS (`CWE-79/352/915`):** `Before → Mutate → Verify-After` (`state-mutation`) em 2 fixtures controladas + restauração.
- **Auth / Token / Session (`CWE-287/384/613`):** uso do token/sessão em recurso protegido, não só emissão.
- **SSRF / OOB / Blind (`CWE-918`):** em P1–P3, **DNS-only é bloqueado** (exige OOB HTTP/alcance interno/corpo ou `dnsOnlyFloorOverride` + piso P4/P5). Check `time-delta` exige `samples >= 4`, `interleaved: true` (A-B-A-B) e `statusStable !== false`.
- **Info Disclosure (`CWE-200`):** exigência **positiva** de `triageGate.confidentialityEvidence` resolvível ou obs `restricted-read`/`confidentiality-proof` (não depende de auto-confissão de `403` irmão).
- **Prior Art (`triage:prior-art-overlap`):** **obrigatório** (`triageGate.priorArtCheck`) para qualquer P1–P3 ou engajamento com `state/prior-art-index.json`. `same-root` bloqueia (`HOLD_DUPLICATE`).

Referência de PoCs: `references/skills/bug-bounty-pre-submission-gate/references/poc-reference-library.md`.

**Auditoria de texto (nota >= 8.5):** consequência demonstrada no título e 1º parágrafo (estreitar ao estado medido se downstream não foi testado); prova decisiva inline antes dos anexos + Attachment Index curto; **Constraints-First** (listar staging/testnet, interação da vítima, sessão prévia antes de propor severidade). Benchmarks internos: **Vercel / better-auth (9.0)**, **Vinted (8.5)**, **Bingo email change (8.5)**.

## Regra de texto triager-facing (obrigatória antes de package/form)

O relatório externo contém **só** o que o triager lê: componente/versão, código, contrato violado, pré-requisitos materiais, cadeia de chamada, passos, prova e impacto medido. Julgamento interno fica no caso (`case.json`, `triageGate`, `priorArtCheck`, `claims.limits`, auditoria/revisão) — nunca é argumentado no texto.

- **Proibido no relatório:** nota de escopo/elegibilidade (`Program Scope Note`, "Scope note", "Program Scope section", "target row does not name", "eligibility determination", interpretação de exclusão); nota de prior-art/duplicidade (`GREEN_LIGHT`, `duplicate clock`, índice local, submissões privadas invisíveis, "fix recente pode existir"); coordenação entre casos/consolidação (`case identifier P-06`, `case-variant sibling`, `consolidated package`, `submit only one of the two`, `avoid splitting one root cause`, `documented under case`); referência a outro relatório (`attached submission report`, "veja a seção Program Scope do relatório anexo"); moldura de contra-argumento (`counterarguments`); piso/prioridade/autoavaliação (`Proposed priority`, `proposed severity`, `defensible floor`, `variable-priority leaf`, "informational or intended-behavior disposition", "o triager poderia tratar como...", "a plataforma está livre para..."); concessão de controle ("Gate N worked as designed", "não contradiz o contrato"); listas de "não testado/não medido/não afirmado" sem função de reprodução; e qualquer jargão de gate/auditoria/revisão.
- **Mitigação existente fica e é derrotada por prova primária:** nomear o controle e demonstrar o caminho prático que o atravessa. O que sai é a conclusão contra o achado, não o fato de o controle existir (exigência HackerOne). Se o achado depender de design intencional, exclusão ou impacto não demonstrado, o gate reprova — apagar a admissão não o torna válido.
- **Uso de IA não aparece no relatório:** nunca escrever AI-generated/AI-assisted/LLM/modelo/prompt/agente/GenAI, nomes de modelo/ferramenta/assistente (ChatGPT, DeepSeek, Ragabash etc.), logs de geração, chat transcripts ou "metodologia de IA" no texto, nos metadados ou nos anexos. IA é ferramenta de bancada; o relatório é o produto técnico assumido pelo operador. Nada de rastro indireto (Author/Analyst/Triage Context, quality gate, caminhos locais, IDs de revisão/manifest).
- **Anexos são só prova externa:** PoCs, receipts brutos, fontes/trechos do alvo e summaries ligados aos receipts. **Nunca** anexar `prior-art-check`, `desk-audit`, `desk-triage`, `quality-gate`, `neon-review`, `review-handoff`, `case.json`, `revision.json`, `scope.json`, notas internas, prompts/chat logs ou o bundle interno de revisão. O bundle aprovado para revisão interna não é automaticamente o bundle externo.
- **Fronteira:** constraint material fica escrito positivamente ("o teste inicia o servidor com `--allow-deletes`"; "o cliente respondeu accept e cada chamada de bypass produziu um prompt"; "o servidor roda com a identidade X, que tem as permissões; o denylist é o controle que impede o chamador MCP de usá-las via `execute`"). Identidade que já podia via REST vira essa formulação de fronteira, não "o chamador já podia".
- **Gate determinístico:** antes de `package`/`form-check`, rodar `node bugbounty-ops/tools/submission-desk/triager-ammo-scan.mjs --file <report.md> --fail-on high` (exit 0; `summary.high == 0`). `summary.medium` é revisão humana: reescrever como constraint/contrato ou mover para o caso; não apagar mitigação/pré-requisito real para zerar o número. `desk.mjs triage-check` inclui `triage:triager-facing-text` e `triage:attachment-hygiene` fail-closed.
- **Autoria/reprodução:** o operador precisa reproduzir, conferir cada afirmação e assumir a versão final; scanner verde não prova revisão humana nem autoria. Não declarar revisão/reprodução que não ocorreu.

Detalhe completo, exemplos "antes/depois", allowlist de anexos e checklist de 8 itens: `references/triager-facing-text.md`.

## Fluxo de validação em etapas

### Fase 0 — Independent Escalation (`P8A`) e Sibling Expansion
Para todo P2/P3/P4 provado (time-box **20 min** read-only, parar após 3 candidatos reprovados):
1. Teste endpoints irmãos no mesmo controller/módulo e versões `/v1/` vs `/v2/` / mobile para consolidar o raio real do mesmo root cause num único report.
2. Cheque a Tabela A→B→C (`IDOR GET → PUT/PATCH/DELETE + idAcquisition`, `Open Redirect → OAuth`, `SSRF DNS → interno/IMDS`, `Stored XSS → admin/PDF`, `Key em JS → liveness + authority`, `Upload PNG → SVG/HTML/path traversal`, `Prompt Injection → IDOR/tool abuse`).
3. Opcional: `neon ask <caso.md> --anon --question "Existe escalada direta deste achado para P1/P2 dentro do escopo? Qual o experimento minimo?"`.

### Fase 0.2 — Blind Validator & Submission-Only File
Entregue **apenas** os passos coláveis do rascunho a uma revisão limpa: reprodução do zero (`prove-it`), Identity Check (4 perguntas), *Owned-Test-Account Trap*, e Reproduction-Completeness Gate (reprovar se o triador precisar adivinhar versão/ID/cookie/listener). **Owned-Test-Account Trap (self-only) é bloqueio de qualificação, não só de IDOR: se o efeito demonstrado é UM principal agindo no próprio recurso (chave própria × própria assinatura/conta/cliente em sandbox), o triador fecha como RTFS — `nenhuma barreira de segurança foi ultrapassada` (Paddle 69994 report 998378, CVSS 4.9 CWE-840, −2 créditos). Feche o gate com `triageGate.crossActorEffect { actors: [a,b], observation }` ou obs `cross-actor-effect` (dois tenants/contas, quem age muda o estado do outro); se não houver, arquive como `chain_fuel` em vez de submeter. Ver `triage:self-only-scope` em `triage-check.mjs`.** O Markdown final contém **apenas** texto pronto para colar na plataforma (zero "Analyst Notes", zero boilerplate OWASP, zero nota de escopo/prior-art/prioridade/contra-argumento, zero menção a IA/modelo/prompt/ferramenta de geração; ver `references/triager-facing-text.md`).

### Fase 0.5 — VRT da plataforma (obrigatória antes do formulário)
```powershell
node bugbounty-ops/tools/submission-desk/vrt-guard.mjs --suggest P3 --branch "Broken Access Control"
node bugbounty-ops/tools/submission-desk/vrt-guard.mjs --vrt "<id|slug|caminho>" --severity P3
```
Ordem imutável: **consequência medida → `defensibleFloor` → folha VRT fixa (`fields.platformVrt`)**. `promote` exige `platformVrt` para P1–P4. Folha `variable: true` exige `triageGate.variableLeafJustification` e severidade igual ao piso.

### Fase 2 — `HOLD` de duplicidade e Convergência (`P10`)
Segura o caso em `HOLD` quando: (a) regime restritivo com `knownIssues.captured !== true` sem `blindCoverageReason` + `duplicateRiskAccepted`; (b) submissão anterior no mesmo ativo sem `priorSubmissionId` + `rootCauseId` distinto + `differential >= 80 chars`; (c) texto/receipt cita submissão anterior; (d) `dupScore >= 70` sem `differential`; (e) `prior-art-gate.mjs check` retorna `same-root` (se `same-symptom-different-root`, abrir o 1º parágrafo explicando por que o fix anterior não fecha esta causa-raiz).

Classifique em 8 eixos (incluindo *se o mesmo patch corrige ambos*): `LIKELY_DUPLICATE` | `POSSIBLE_DUPLICATE` | `NOT_DUPLICATE`, e decida `material_contribution` (`STRENGTHENS_CANONICAL` | `NONE` | `DISTINCT_SECURITY_BOUNDARY`).

### Vínculo rascunho ↔ caso
`case.json` carrega `rootCauseId`. Ao salvar o rascunho, `desk.mjs confirm-submitted --case <caseDir> --revision <rev> --confirmation <readback.json>` grava `{submission_id, draft_id, finding_id, root_cause_id, asset, at}`.

### Fase 0.8 — Neon High Readiness Gate (ciclo único de correção)
```powershell
node bugbounty-ops/tools/submission-desk/desk.mjs audit --case <caseDir>
node bugbounty-ops/tools/submission-desk/desk.mjs triage-check --case <caseDir>
node bugbounty-ops/tools/submission-desk/triager-ammo-scan.mjs --file <report.md> --fail-on high
node bugbounty-ops/tools/submission-desk/desk.mjs package --case <caseDir>
node bugbounty-ops/tools/submission-desk/neon-readiness-gate.mjs --case <caseDir> --model gemini-4-neon-high --min-floor P3 --record-review
```
- `exit 0` (`READY`) com `--record-review` grava **uma** aprovação independente; o desk exige **duas aprovações independentes APPROVED no digest exato** (`review:dual-approval` bloqueia com uma só). Registre a segunda revisão em contexto separado (`desk.mjs review --case <caseDir> --input <review.json>`) antes de `approved-package`; só então preencha o draft e rode `desk.mjs form-check --case <caseDir> --input <readback.json>` até `ready-for-click`. A revisão dupla aplica o checklist de sanitização (auditoria contra os originais, não só scanner). **Nunca clicar em Submit.**
- `exit 1` (`NEEDS_FIX`) → ler `neon-correction-plan.md`, aplicar **todas** as correções em 1 único ciclo (`desk.mjs revise` → re-package → re-gate; usar fast-track `ready_if_aligned_to_floor` quando disponível). Máx. 2 rodadas autônomas.
- `exit 2` (`REJECT`) → registrar em `dead-ends.jsonl`/`lessons.jsonl` e retornar ao motor.

## Follow-up de triagem (máx. 3 blocos / ~150 palavras)
1. **Citação curta** (1–2 linhas do ponto exato do triador).
2. **1 evidência decisiva** (único recibo bruto que muda aquela premissa).
3. **1 pergunta objetiva** sobre a cláusula de política ou achado.

## Registro e aprendizado (`memory.mjs`)
Grave todo resultado literal da plataforma (inclusive `informative` e `not-applicable`):
```powershell
node bugbounty-ops/motor/memory.mjs record --campaign <camp> --target <slug> --platform <plat> \
  --features <f1,f2> --chain <c1,c2> --barrier "<barreira>" --door "<porta>" \
  --outcome <paid|duplicate|informative|not-applicable|rejected|refuted> \
  --reason "<frase literal do triador>" --root-cause-id <id>
```
Quando `paid`, rode `node bugbounty-ops/motor/memory.mjs backfill-winners` (ou `promote`) e mantenha `state/duplicate-base.jsonl` atualizado.

Referências: `references/skills/bug-bounty-pre-submission-gate/SKILL.md`, `references/skills/submission-desk/SKILL.md`, `references/skills/submission-desk/references/platforms/yeswehack.md`.

