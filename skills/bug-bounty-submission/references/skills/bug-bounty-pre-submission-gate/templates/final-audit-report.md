# Final audit report — template

Preencha todos os campos. Campo sem resposta se escreve "não verificado nesta sessão" — nunca se
deixa em branco, nunca se preenche por suposição.

---

# Pre-Submission Adversarial Gate — <nome curto do achado>

**Data:** <AAAA-MM-DD>
**Programa:** <Bugcrowd / HackerOne / Intigriti / YesWeHack + nome>
**Relatório auditado:** `<caminho do arquivo>`
**Auditor:** agente de gate, independente dos agentes de descoberta

---

## 0. As 5 perguntas irrefutáveis

| Pergunta | Status | Evidência primária |
|---|---|---|
| 1. Reprodução (escrito-somente, do zero) | <PASS/FAIL> | <steps/HTTP/curl + ambiente> |
| 2. Causa (controle pareado / diferencial sem eco) | <PASS/FAIL> | <par positivo vs negativo> |
| 3. Impacto (ator + figura medida em caixa A) | <PASS/FAIL> | <efeito observado> |
| 4. Autorização (Conta A×B, escopo, sem umbrella exclusion) | <PASS/FAIL> | <citação do escopo + contas> |
| 5. Integridade (wire bruto + cadeia/hashes) | <PASS/FAIL> | <arquivo bruto + digest> |

## 1. Identificação da vulnerabilidade

**Título proposto:** <título do relatório>
**Classe:** <CWE / classe técnica>
**Ativo:** <host>
**Endpoint:** <método + path>
**Requer autenticação:** <sim/não>

## 2. Ativo e escopo

| Dimensão | Resultado | Sustentação |
|---|---|---|
| Ativo in-scope | <sim/não> | <linha do brief> |
| Endpoint coberto | <sim/não> | |
| Atividade permitida | <sim/não> | <exclusões aplicáveis> |
| Ambiente | <produção / staging / sandbox / espelho> | |
| Conta usada | <nenhuma / domínio do programa> | |

**Veredito de escopo:** <submetível / não submetível / submetível com ressalva>

## 3. Originalidade

**Fontes consultadas:** <lista, com "não acessível" onde for o caso>
**Eixos comparados:** causa raiz · controle ausente · fluxo · recurso · consequência · pré-requisitos
**Classificação:** <ORIGINAL | NOVA VARIANTE | POSSÍVEL DUPLICADO | DUPLICADO PROVÁVEL | INDETERMINADO>
**Diferencial em relação ao que já existe:** <parágrafo, obrigatório se POSSÍVEL DUPLICADO>

> Ausência de relatório público não comprova originalidade. Não declare ineditismo.

## 4. Reprodução independente

**Executada por:** este auditor, do zero
**Request reproduzido:** <comando colável>
**Status e tamanho:** <HTTP + bytes>
**Estabilidade:** <N/N chamadas consistentes>

**Par de controle:**

| Variável | Resultado | Leitura |
|---|---|---|
| <caso aceito> | <resposta> | esperado |
| <caso que deveria ser rejeitado> | <resposta> | <falha / bug / esperado> |

**Alternativas descartadas:** cache · mock/fixture · espelho de build · dado artificial ·
intermitência — <como cada uma foi eliminada, ou "não aplicável porque…">

## 5. Evidências confirmadas

- <afirmação> — <arquivo de prova>, medido em <data>
- ...

## 6. Evidências insuficientes

- <afirmação> — <o que falta> — <por que não foi obtido: exclusão de escopo, gate que bloqueia, etc.>

## 7. Impacto efetivamente demonstrado

**A — demonstrado**
- <o que o atacante faz, contra quem, sob quais condições, com a resposta bruta que prova>

**B — plausível, não demonstrado**
- <mecanismo que fecha, passo final ausente, e o motivo do bloqueio>

**C — hipotético (não vai ao relatório)**
- <mencionado apenas para registrar que foi descartado>

**Controle de segurança ultrapassado:** <qual>
**Cadeia completa demonstrada:** <sim/não>

## 8. Severidade

| | |
|---|---|
| Proposta pelo autor | <P?> |
| **Recomendada por este gate** | **<P?>** |
| Piso defensável | <P?> |
| Teto com evidência adicional | <P?> + <qual evidência> |
| Categoria VRT | <categoria, ou "nenhuma descreve — classificar por impacto"> |
| CVSS (se aplicável) | <vetor + score> |

**Pergunta adversarial:** *qual a classificação mais baixa que um triager competente poderia
justificar com estas evidências?* → <P?> porque <motivo>

**Se a proposta for maior que a recomendada:** <o que precisa ser demonstrado para sustentá-la>

## 9. Risco de duplicação

<Nível + motivo + o que reduziria o risco>

## 10. Divergências e contra-argumento do triador

| Ponto | Posição A | Posição B | Resolvida por | Resultado |
|---|---|---|---|---|
| <divergência> | <quem> | <quem> | <evidência primária> | <qual prevalece> |

Sem divergências: escrever "nenhuma identificada".

**Strongest Likely Triager Counterargument:** <objeção mais forte que um triador levantaria (by-design, sem prova de impacto, exclusão guarda-chuva, duplicidade)>
**Resolução por evidência primária:** <arquivo/linha ou troca HTTP bruta que derruba a objeção; se aberto, manter HOLD>
**Checked-and-safe (padrões que seguram, com linha/recibo):** <opcional>

> Consenso entre modelos não é evidência. Divergência crítica ou contra-argumento aberto = HOLD.

## 11. Conformidade com o padrão

Checklist `submission-standard-conformance.md`. Qualquer FAIL aqui impede APPROVED.

| # | Item | Veredito | Evidência |
|---|---|---|---|
| A1 | Título objetivo, sem adjetivo dramático | <PASS/FAIL/N/A> | <título> |
| A2 | Target = host testado, existe na lista | | |
| A3 | Categoria VRT/CWE existe na versão vigente e o asset type bate | | |
| A4 | Severidade/CVSS coerente com o impacto demonstrado (weakest link) | | |
| A5 | Steps numerados, escritos-somente, cada um com request colável | | |
| A6 | PoC anexado: request + response bruto de fio (não resumo JSON) | | |
| A7 | Impact separado em demonstrado (ator+medida) / não demonstrado; sem slop | | |
| A8 | Remediation técnica específica | | |
| A9 | Um achado por submissão | | |
| A10 | Sem credencial, token, cookie ou PII (incl. `.eml`/`.http`) | | |
| B1 | Ativo, atividade e fora de exclusões guarda-chuva (brief completo) | | |
| B2 | Formato, idioma e template do programa | | |
| C1 | Manifest (`case.json` / `EVIDENCE-<achado>.yaml`) presente e coerente | | |
| C2 | O `curl`/HTTP do documento executa como escrito | | |
| C3 | `desk.mjs triage-check` passa (`ok: true`) + 5 perguntas resolvidas | | |
| D1 | Terceiro reproduz só pelo texto, sem depender de screenshots | | |

## 12. Correções necessárias

Ordenadas por obrigatoriedade:

1. **[OBRIGATÓRIA]** <correção>
2. **[RECOMENDADA]** <correção>
3. **[OPCIONAL]** <correção>

## 13. Decisão final

### <APPROVED | APPROVED WITH CORRECTIONS | HOLD | REJECTED>

**Justificativa em uma frase:** <...>

**Se HOLD:** o que resolve — <ação concreta, quem faz, como se verifica>
**Se REJECTED:** o motivo — <não demonstrado / fora de escopo / duplicado / sem impacto>
**Se APPROVED:** a submissão exige autorização explícita do operador. Este gate não envia nada.

**Se houver FAIL em A1–A10, B1, C1 ou C3:** a decisão máxima possível é APPROVED WITH CORRECTIONS.
**Mapeamento de disposição (`triage-check` / Bounty Operator):** `submit` ↔ `APPROVED` · `rewrite-then-submit` ↔ `APPROVED WITH CORRECTIONS` · `prove-first` / `hold-duplicate` ↔ `HOLD` · `drop` ↔ `REJECTED`.

**Custo de estar errado:** <regime de accuracy da conta · ganho se aceito · perda se rebaixado ·
custo esperado positivo ou negativo>

**Evidência que falta é obtível dentro das regras?** <sim → HOLD com ação concreta |
não, exige atividade excluída → REJECTED para submissão>

**Reabertura:** <houve evidência nova desde a primeira decisão? qual? ela mudou o veredito?>

**Ainda submeteria sabendo o que sei agora?** <sim/não — se não, reverta e registre o motivo>

---

*Auditoria conduzida tentando invalidar o achado. Se ele resistiu, resistiu à tentativa real.*
