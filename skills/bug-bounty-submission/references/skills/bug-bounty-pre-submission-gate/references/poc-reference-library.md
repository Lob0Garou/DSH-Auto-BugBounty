# PoC Reference Library — Evidence-Grade Submission Standard

Síntese operacional derivada dos sete repositórios de referência, das exigências oficiais das quatro plataformas (HackerOne, Bugcrowd, Intigriti, YesWeHack) e dos pós-mortems locais de triagem. O objetivo não é gerar um script ou texto longo: é produzir evidência técnica que resista à contestação de um triador cético.

---

## §1 — As 5 perguntas irrefutáveis

Toda submissão precisa responder às cinco perguntas com evidência primária verificável, sem margem para interpretação:

| # | Pergunta | O que responde (artefato mínimo) | Falha se faltar |
|---|---|---|---|
| 1 | **Reprodução** — outro pesquisador reproduz do zero? | Passos numerados com comando/HTTP literal colável, pré-requisitos explícitos, estado inicial conhecido e controle de limpeza | `Not Applicable` ("não reproduzível / teórico") |
| 2 | **Causa** — qual comportamento técnico comprova a falha? | Par de controle / matriz diferencial (ex.: 2×2 ou ataque vs controle negativo) provando assimetria do controle ausente, descartando eco de payload, cache e mock | `Informative` ("comportamento esperado / bug de 500 sem bypass") |
| 3 | **Impacto** — o que o atacante efetivamente faz? | Ator + mecanismo + efeito medido com número/registro real (caixa A demonstrada), separado de limites não testados (caixa B) | Rebaixamento de severidade ou `Informative` |
| 4 | **Autorização** — prova acesso/alteração indevida em escopo? | Protocolo Conta A × Conta B (ou anônimo × autenticado) dentro da lista literal de ativos e sem atividade excluída nem exclusão guarda-chuva | `Out of Scope` / `Informative` ("Refer to the guidelines") |
| 5 | **Integridade** — resultados verificáveis sem dados inventados? | Request/response HTTP bruto capturado em fio (nunca resumo de agente), hashes SHA-256 / cadeia de captura e zero discrepância texto ↔ arquivo | `Not Applicable` ("text-based claims without raw evidence") |

---

## §2 — Exigências por plataforma

| Plataforma | Exigência central na triagem | Armadilha comum que fecha o report |
|---|---|---|
| **HackerOne** | Reprodução detalhada, impacto demonstrado e contraste **Expected vs Actual**; CVSS 4.0/3.1 alinhado ao efeito medido | Contas com Signal < 1.0 / *Trial Reports*: duplicado ou `Informative` queima cota sem creditar fechamento |
| **Bugcrowd** | Target literal, classificação VRT vigente (`Other` quando nenhuma descreve — não existe campo Severity selecionável no form) e PoC reproduzível | Anexar JSON resumido em vez de respostas cruas do servidor fecha como `Not Applicable`; em MBB novo (6/7d) derruba accuracy |
| **Intigriti** | PoC funcional e **instruções completas por escrito** — o triager deve reproduzir só com o texto, sem precisar ler screenshots para montar a request | Depender de print de tela para mostrar URL, headers ou body; misturar múltiplos achados no mesmo report |
| **YesWeHack** | Resumo, reprodução, PoC, **payloads/logs crus**, impacto e CVSS 3.1 coerente com a tabela do programa | Não ler a tabela completa de *No Impact / Non-qualifying* ou ignorar saturação visível em `#YWH-PGM<id>-<seq>` queimando `submission_cost` |

> **Regra do GitHub Bug Bounty (aplicável a todas):** resultados de scanners (Nuclei, Dalfox, Burp) e análises de IA são **pontos de partida, não provas**. Nunca cole saída crua de scanner nem afirmações genéricas de impacto.

---

## §3 — Pipeline de PoC verificável (6 estágios)

Separe a **produção/validação de evidência** da **formatação do relatório**:

```
1. Hypothesis
   └─ Identifica a condição de segurança violada e a fronteira exata de autorização.
2. Independent Validation  [ref: Armur-Ai/Pentest-Swarm-AI]
   └─ Oráculos determinísticos fora do LLM:
      • Differential response (ataque 2xx vs controle 401/403/404 ou divergência de corpo após strip dos payloads injetados)
      • OOB callback (interactsh/canário controlado — callback prova execução; silêncio NÃO refuta)
      • Timing ladder (atraso escala proporcionalmente ao payload acima do piso de ruído)
      Checks no desk: `kind: "raw-http"` e `kind: "differential"`.
3. Evidence Capture        [ref: HZDF-2026/poc-evidence]
   └─ Captura automática do comando real + stdout/stderr + inputs/outputs + timestamps + cadeia SHA-256 (`chain.jsonl`),
      com `--redact` antes de gravar segredos em disco e `--normalize` para campos variáveis (timestamps/nonces).
      LIMITE HONESTO: hashes SHA-256 provam integridade pós-captura e determinismo no replay (`MATCH`/`DRIFT`),
      NÃO certificam honestidade do script nem existência da vulnerabilidade sem controle negativo.
      Check no desk: `kind: "poc-hash-chain"`.
4. Clean Reproduction      [ref: Intigriti Help Center]
   └─ Reexecutar a partir de estado inicial conhecido e conferir estabilidade (N/N).
      Garantir reprodução integral somente pelas instruções escritas e blocos HTTP/curl coláveis.
5. Adversarial Review      [ref: bountyoperator/bounty-operator]
   └─ Revisão independente em contexto separado como "o triager que paga a conta":
      • Checar cada claim contra arquivo/linha ou troca HTTP literal (confirmed | overstated | contradicted | unverifiable).
      • Formular o Strongest Likely Triager Counterargument e resolvê-lo com evidência primária antes do envio.
      • Registrar padrões seguros em Checked-and-safe (com linha/recibo que guarda).
      • Veredito: `submit` | `rewrite-then-submit` | `prove-first` | `hold-duplicate` | `drop`.
      • Nota por weakest link (`overall = min(clarity, impact, reproducibility)`).
6. Submission Builder      [ref: bugcrowd/templates & ZephrFish & Awesome-Bugbounty-Writeups]
   └─ Montar o texto específico da plataforma após aprovação da evidência:
      • `bugcrowd/templates`: estrutura oficial por categoria VRT, Business Impact, Steps, PoC e Remediation acionável.
      • `ZephrFish/BugBountyTemplates`:
        - `API.md` (BOLA/IDOR, Broken Auth, Mass Assignment, Authentication Context, matriz de endpoints)
        - `SSRF.md` (tipo basic/blind/partial, protocolos testados, bypasses, recursos internos alcançados)
        - `Blank.md` / `short.md` (escala de clareza por complexidade — atenção: não copiar ratings antigos sem checar a VRT atual).
      • `Awesome-Bugbounty-Writeups`: estudar escaladas reais (ex.: Self-XSS → ATO/XSS persistente, SSRF cego → leitura interna) para só reportar após fechar o elo demonstrável.
      • `shuvonsec/bug-bounty-report-generator`: usar apenas como referência negativa do que NÃO automatizar — severidade estática de template e boilerplate ("could lead to...") causam rebaixamento e `Informative`.
```

---

## §4 — Protocolo diferencial de duas contas (BOLA / IDOR / BAC)

Para falhas de autorização horizontal, vertical ou cross-tenant, a evidência mais difícil de contestar usa **duas contas controladas pelo pesquisador**, sem tocar dados de terceiros:

1. **Conta B (proprietária do recurso de teste):** executa a operação no recurso `id_B` → registra `HTTP 200` com o marcador único de `B` (prova que a funcionalidade e o recurso existem).
2. **Controle sem sessão / outra role:** executa a mesma requisição contra `id_B` sem credencial (ou com papel proibido) → registra `HTTP 401/403` (prova que o endpoint exige autenticação/autorização).
3. **Conta A (pesquisador/atacante) contra sentinela inexistente:** executa contra `id_sentinela` (`999999999` ou UUID zerado) → registra `HTTP 403/404` (prova que o endpoint valida posse/existência e descarta eco cego ou mock estático).
4. **Conta A contra `id_B` (ataque):** executa a **exata mesma operação** da Conta B usando o token da Conta A → registra `HTTP 200` retornando ou alterando o recurso de `B` (com o marcador único de `B` na resposta bruta).

> **Armadilhas que invalidam BOLA/IDOR:**
> - **Echo de ID:** `id=2` retorna `"Not found: 2"` e `id=999` retorna `"Not found: 999"` — após remover o ID injetado (`stripPayloads`), os corpos são idênticos (`differential` reprova).
> - **Swap de erro na borda (matriz 2×2):** `403/0 B` vs `401/195 B` sem dado nenhum e com resposta autenticada idêntica (`enc_on == lit_on`) não é bypass.
> - **Self-action:** operar apenas no próprio recurso ou com Guid do próprio atacante sem leitura/escrita em outro principal.

---

## §5 — Checklist de qualidade de 12 pontos da PoC

Antes de liberar para revisão independente (`desk.mjs triage-check` + gate):

- [ ] **1. Escopo e autorização confirmados** — ativo literal in-scope, captura <= 7d (e <= 24h no desk), sem exclusão de atividade nem exclusão guarda-chuva.
- [ ] **2. Pré-requisitos documentados** — contas, roles, flags, estoque/estado ou versão exata declarados.
- [ ] **3. Estado inicial conhecido** — o relatório deixa explícito de onde o terceiro parte para reproduzir.
- [ ] **4. Requisição HTTP completa** — método, URL, versão, headers relevantes e corpo exato coláveis no texto escrito.
- [ ] **5. Resposta HTTP original preservada** — status, headers relevantes e corpo bruto do servidor em arquivo anexo (nunca resumo ou JSON reconstruído).
- [ ] **6. Resultado esperado documentado** — o comportamento seguro/autorizado esperado (com controle negativo medido).
- [ ] **7. Resultado efetivamente observado** — o que o servidor devolveu na execução real.
- [ ] **8. Impacto demonstrado, não presumido** — ator + ação + medida em caixa A; limites em caixa B; zero especulação de caixa C.
- [ ] **9. Reprodução repetida com sucesso** — estabilidade N/N confirmada; nenhum fluke ou cache confundido com bug.
- [ ] **10. Timestamps e identificadores** — data UTC, runId, ator e hashes SHA-256 dos artefatos de evidência.
- [ ] **11. Credenciais, tokens e PII protegidos** — redação consistente mantendo igualdade/diferença entre atores (`[TOKEN_...]`, `[EMAIL_...]`).
- [ ] **12. Limpeza ou reversão registrada** — contas/registros criados durante o teste foram removidos ou declarados para cleanup sem afetar terceiros.

---

## §6 — Mapa dos 7 repositórios analisados (o que usar e o que evitar)

| Repositório | O que incorporar no fluxo | Cuidado / Limitação |
|---|---|---|
| `bugcrowd/templates` | Estrutura oficial por categoria VRT, Business Impact, Steps, PoC e Recommendations | Não copiar severidades sem checar a VRT vigente e o impacto real medido |
| `ZephrFish/BugBountyTemplates` | `API.md` (BOLA, Auth, Mass Assignment, Auth Context), `SSRF.md`, `Blank.md`, checklist de evidências | Exemplos antigos; nunca copiar severidades/CVSS padrão sem validar |
| `devanshbatham/Awesome-Bugbounty-Writeups` | Padrões reais de como pesquisadores fecham cadeias de impacto (Self-XSS → ATO, SSRF → leitura) | Usar como referência de escalada antes de reportar, não como prova de severidade |
| `bountyoperator/bounty-operator` | Revisão adversarial independente (`submit / rewrite-then-submit / prove-first / hold-duplicate / drop`), checagem claim↔linha, prior-art `git log -G` e Strongest Counterargument | Segunda camada de revisão; não substitui verificação humana nem prova ao vivo |
| `HZDF-2026/poc-evidence` | Captura determinística de PoC, stdout/stderr, cadeia SHA-256, `replay` (`MATCH`/`DRIFT`), `--redact` e `--normalize` | Ferramenta de integridade; hash não prova que o comando não foi manipulado nem que a falha existe |
| `Armur-Ai/Pentest-Swarm-AI` | Oráculos externos não-LLM (differential com payload-strip, OOB, timing), `dedup` por Jaccard de tokens e `qualitygate` | Oráculos são verificação técnica complementar; executar apenas em alvos autorizados |
| `shuvonsec/bug-bounty-report-generator` | Organização mínima de índices/anexos | **Não** usar severidades fixas nem boilerplate genérico de impacto ("could lead to...") — gera `Informative` |

---

## §7 — Protocolo `Before → Mutate → Verify-After` e contrato de script Shell

Derivado da análise de repositórios públicos de verificação em shell (`capivara-research`, `Mor-Golan`, `ozcanpng`, `d4ytox`):

1. **Nunca use `HTTP 200` do endpoint de escrita como prova única.** Handlers como `admin-ajax.php`, GraphQL e RPC frequentemente retornam `HTTP 200` com `{"success":false}` ou `{"errors":[...]}` tanto em sucesso quanto em falha.
2. **Sequência obrigatória (`check.kind = "state-mutation"`):**
   - `beforeSource`: leitura independente provando que o marcador único (`marker`) **não existe** no estado inicial.
   - `mutateSource`: requisição de alteração usando o marcador único.
   - `afterSource`: leitura independente provando que o `marker` **passou a existir** após a mutação.
   - `cleanupSource` (opcional, recomendado): leitura pós-reversão provando que o `marker` foi removido.
3. **Contrato mínimo de script Shell de verificação (`poc/`):**
   - `set -euo pipefail`, alvo parametrizado via `$1` / `TARGET` e **trava de escopo** no topo (recusa executar fora do host autorizado).
   - Diretório temporário isolado (`mktemp -d`) com limpeza automática (`trap cleanup EXIT`) e reversão de estado pré/pós-teste.
   - Cabeçalho documentando alvo, versão testada, pré-requisitos e **por que o comportamento não se enquadra em classe excluída** (insumo direto para `triageGate.strongestCounterargument`).
   - Exit code padronizado (`0` = verificação concluída e reproduzida, compatível com `poc-hash-chain`).
   - Captura de cabeçalhos/respostas brutos (`--dump-header` / `.req.txt` + `.res.txt`) sempre passando pelo sanitizador (`package.mjs`) antes do empacotamento — inclusive se usar `curl --trace-ascii`.
4. **Triager Hostil estruturado (`triageGate.objections` / `counterargumentEvidence`):**
   - Para classes de alto risco (`BOLA/BAC`, `state-mutation`, `auth/token`, `SSRF/OOB`), o contra-argumento mais forte do triador **precisa** apontar para evidência primária válida (`source` + `lines`/`pointer`) que o refuta, bloqueando justificativas puramente discursivas.
