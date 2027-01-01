---
name: bug-hunt-engine
description: >
  Runs or resumes a scoped bug-bounty engagement for an already chosen target.
  Use for "hunt this target", "liga o motor", or "continua a caça" and a
  target.json handoff. Do not use to choose a program (bug-bounty-target-radar),
  request specialist intelligence only (bug-bounty-swarm), prepare a proven
  report (bug-bounty-submission), or perform a general code review.
---

# BUG HUNT ENGINE — o motor de ponta a ponta

> **Doutrina única (precedência máxima):** [DOCTRINE.md](file:///c:/Users/Yuri/Desktop/Yuri/deepseek-harness/bugbounty-ops/docs/DOCTRINE.md) (`bugbounty-ops/docs/DOCTRINE.md`). Contratos de evidência bruta (`wire-probe.mjs`), 5 portas, pisos por classe, Matriz A×B de 7 ops, budget de taxa (`429`/CF `1015`), Anti-Under-Exploitation e 3 Perfis de Alvo vivem lá — não duplique prosa aqui.

## Routing, estado e entrada única

- **Entrada obrigatória:** `bugbounty-ops/esteira/engagements/<slug>/target.json` (produzido por `node bugbounty-ops/radar.mjs resolve <nome> --exec`). Resolva caminhos históricos com `bugbounty-ops/lib/engagement-paths.mjs`.
- **Contexto da barra lateral:** no início da sessão e antes de cada onda, rode `node bugbounty-ops/motor/hunt-window.mjs` (grava `artifacts/window-context.json`). Não peça listas de painel/cadeias no chat.
- **Metadados de programa obrigatórios (`scope.json`):** `programRegime.restrictive`, `vrtOptions[]` e `knownIssues.captured`/`source` (`node bugbounty-ops/tools/scope-meta.mjs --scope <scope.json>`). Exija `node bugbounty-ops/esteira/ctl.mjs preflight --target <slug> --stage scope` exit `0` **antes** do primeiro request.
- **Rota herdada:** rode `node bugbounty-ops/motor/motor.mjs inherit` e `verify` (sem flags). Todo subagente herda o modelo/API da sessão corrente; nunca passe overrides de provider/model/chave.
- **Goal nativo (DSH):** chame `get_goal` na abertura; crie ou retome (`update_goal action resume`) quando solicitado pelo operador ou sob `bug-bounty-autopilot`. Persista `state/next_action` em todo checkpoint.
- **Memória pré-F3 e pré-barreira:** leia `state/`, `journal`, ledger, ondas anteriores e `bugbounty-ops/motor/memory/lessons.jsonl` na íntegra (inclui `refuted`/`rejected`/`duplicate`/`not-applicable`/`informative`). Registre IDs consultados e nunca repita dead-end inalterado.

Before the first test, persist `state/angles.json`: at least three distinct, target-specific angles, each with `angle_id`, `surface`, `class`, `proving_request`, `expected_discriminator`, `control` and `stop_condition` — the seven fields `bugbounty-ops/esteira/lib/preflight.mjs` enforces — plus the advisory `target`, `hypothesis`, `evidence_refs`, `prior_dead_ends` and `priority_reason`.
(`class` deve ser um dos tokens canônicos de `bugbounty-ops/esteira/lib/bridge.mjs`; `proving_request` deve começar com `VERB https://...`.)

## Roteamento pelos 3 Perfis de Alvo (`bugbounty-ops/docs/DOCTRINE.md` §7)

- **Perfil A (SaaS Multi-Tenant / `multiple_identities: true`):** provisionar Conta A/B → Matriz A×B 7 ops → ARTEX → `neon-force --swarm`.
- **Perfil B (Público / Edge / KYC / sem conta):** pular A×B e ARTEX autenticado; focar `surface-probe.mjs` multi-host, JS Mining, `afrog` cirúrgico, OAuth/SSO/CORS/Cache/Redirect e `regression-diff.mjs`.
- **Perfil C (Código-Fonte / SDK / Mobile):** priorizar auditoria estática / `patch-diff` e extração de rotas/GraphQL do APK/bundle antes de gerar tráfego.

## Fases e gates por exit code

| Fase | O que | Comando / Contrato | Gate |
|---|---|---|---|
| **F1 escopo** | capturar e anexar escopo vigente | `node bugbounty-ops/scope-first.mjs <plat> <slug>` + `node bugbounty-ops/tools/scope-meta.mjs --scope <scope.json>` + `node bugbounty-ops/esteira/ctl.mjs ingest <scope.json>` | `preflight --stage scope` exit `0` |
| **F1.5 borda (v2)** | transporte multi-host, baseline duplo `/__nc_<r1,r2>`, sessão com CSRF dinâmico, `afrog` fail-closed | `node bugbounty-ops/motor/surface-probe.mjs --target <slug> --url <https://host>` + `node bugbounty-ops/tools/afrog-scope.mjs --target <slug>` | grava `state/transport.json` (`transport/v2`: `json_catch_all_200`, `login_redirect_3xx`, `global_401_gate`, `hosts{}`) e `state/afrog-policy.yaml` |
| **F1.8 snapshot A/B** | (Perfil A) provisionar Conta A/B, capturar HARs e rotas, injetar no ARTEX | `artifacts/contaA.har`, `artifacts/contaB.har`, `state/credentials.local.json`, `state/ab-matrix.json` | habilita prova A×B real e fecha *Owned-Test-Account Trap* |
| **F2 perfil** | fato por feature com `evidence_ref` | `target.json` + `scope.json` + `state/transport.json` | feature `true`/`false` sem `evidence_ref` reprova |
| **F3 arsenal & memória** | bootstrap unificado + índice prior-art + regressão | `node bugbounty-ops/motor/hunt-arsenal.mjs bootstrap --target <slug>` (gera `state/method-checklist.json`, `state/methods_consulted.json`, `prior-art-index.json`) + `node bugbounty-ops/motor/memory.mjs dead-ends --features <f1,f2>` | `lessons.jsonl` e `winners.jsonl` consultados |
| **F4 grafo & ângulos** | grafo dirigido + `angles.json` + campanha | `node bugbounty-ops/motor/hypothesis-graph.mjs` (`add-surface`, `add-hypothesis`, `sync`) + `node bugbounty-ops/esteira/ctl.mjs init-campaign --target <slug>` | `node bugbounty-ops/motor/check-angles.mjs --target <slug> --require-methods` exit `0` |
| **F5 execução wire-first** | executar métodos (`next-methods`), Matriz A×B, capturar raw HTTP com circuit-breaker | `node bugbounty-ops/motor/wire-probe.mjs --target <slug> --id <id> --method <VERB> --url <url> [--neg-url <url>]` + `mark-method` | `artifacts/evidence/<id>.req.txt` + `.res.txt`; `exit 6` = parar rajadas (`429`/CF `1015`/lockout); `preflight --stage hunt` exit `0` |
| **F6 ramificação & chains** | porta nova → child surface; primitivas P4/P5 → chains | `hypothesis-graph.mjs add-primitive` + `propose-chains` | porta descoberta sem filho = ciclo aberto |
| **F7 checkpoint & fecho** | journal + `next_action` + gate mecânico de fechamento | `node bugbounty-ops/motor/hunt-closure-gate.mjs --target <slug>` | exit `0` obrigatório antes de declarar exaustão ou vitória (vitória exige raw wire ou pacote aprovado) |

## O ciclo

`OBSERVAR` (state + journal + ledger + `artifacts/window-context.json`) → `MODELAR` (perfil + memória) → `ESCOLHER` (`next-methods` / `prior-art-gate.mjs check`) → `EXECUTAR` (`wire-probe.mjs` com controle negativo) → `CONFRONTAR` (5 portas + `impact-gate`) → `ATUALIZAR` (grafo + `mark-method` + journal + `next_action`) → `APROFUNDAR` ou `REDIRECIONAR`.

## Protocolo de barreira e orquestração

Quando uma classe trava (2 falhas na mesma abordagem ou 20 min sem avanço):
1. Nomear a barreira medida (ex.: `403 Cf-Mitigated`, escape percent-encoded, `json_catch_all_200`).
2. `node bugbounty-ops/motor/hunt-arsenal.mjs pivot --target <slug> --barrier "<medido>"` e `node bugbounty-ops/motor/methods/query.mjs --features <...> --classes <...> --barrier "<medido>" --target <slug>`.
3. Acionar `bug-bounty-swarm` Onda N (inclua `killer` antes de promover P1/P2). Validar e ingerir:
   - `node bugbounty-ops/motor/check-waves.mjs --target <slug>` (exit `0`)
   - `node bugbounty-ops/esteira/merge-wave.mjs <slug> <waveNumber>` (zero recusados; `duplicate-collision` vai para `state/collisions.jsonl`; `REPRODUZIDO` exige HTTP 2xx/3xx + controle negativo)
4. Se houver >= 2 primitivas `chain_fuel` ou 2 barreiras seguidas sem P1/P2 (e artefatos suficientes em disco), atualizar `artifacts/dsh-context.md` e rodar `neon force <slug> --swarm --anon --apply` (subagentes `gemini-4-hydrogen-high` + Orquestrador `gemini-4-neon-high`).
5. Pass-2 adversarial / onda limpa: `node bugbounty-ops/motor/hunt-wave-runner.mjs adversarial-review --target <slug>` e `next --target <slug>`.
6. Subir a Escada de Impasse (`rota → método → prefixo → namespace → eixo → juiz`) — nunca repetir payload na mesma parede.

## Disciplina de execução (resumo)

- **Browser serial × fan-out stateless:** orquestrador dirige **1** sessão autenticada em série (`state/browser-coverage.jsonl`); subagentes (máx. 3–4) nunca tocam o browser compartilhado.
- **Pre-PoC Prior-Art Gate:** rode `node bugbounty-ops/motor/prior-art-gate.mjs check --target <slug> --input <candidate.json>` antes de PoC pesada (`exit 2` = `HOLD_DUPLICATE`, `exit 3` = `CHAIN_OR_SKIP`, `exit 0` = seguir).
- **Regressão em revisitas:** `node bugbounty-ops/motor/regression-diff.mjs --target <slug>` antes de re-testar superfície limpa.
- **Skip list:** CORS sem leitura de segredo, enumeração isolada, headers ausentes, rate-limit sem segredo obtido, Pure DoS.
- **Transporte e oráculo:** usar `preferred_client` de `state/transport.json`; não declarar rota morta só com `GET`; em GraphQL mascarado, extrair query real do bundle/APK; todo replay passa por `bugbounty-ops/esteira/lib/replay-fetch-guard.mjs` e `bugbounty-ops/esteira/lib/dedup.mjs`.
- **Supervisor de loop (quando travado/repetitivo):**
  `node ~/.dsh/skills/bug-hunt-engine/references/skills/hunt-supervisor/scripts/loop.mjs start --target <slug> --tree <manual|esteira>` (ver `references/skills/hunt-supervisor/SKILL.md`).
- **Strix opcional:** se usar `strix-pentest`, sempre ingerir pela ponte `node bugbounty-ops/motor/import-strix.mjs --target <slug> --run-dir <run-dir>` (entra como `open`, nunca `proven`).

## Revisão de onda e handoff

Ao fim de cada onda, gere a tabela de revisão (ID · status · P confirmada · P provisória · evidência · lacuna). Em **modo interativo**, apresente ao operador e respeite `STOP` imediato; sob **`bug-bounty-autopilot`**, persista a tabela em `state/wave-review.md` e continue até uma das 4 interrupções permitidas do autopilot.

**Handoff para `bug-bounty-submission`:** somente achado provado com HTTP bruto de fio (`artifacts/evidence/*.req.txt` + `.res.txt`), impacto `access-proven`/`effect-proven`, `defensibleFloor` (`P1`–`P5`), `rootCauseId` e teto ofensivo/cadeia consolidada (`bugbounty-ops/docs/DOCTRINE.md` §5). Registre lição ao fechar: `node bugbounty-ops/motor/memory.mjs record ...` (e `backfill-winners` / `promote` quando `paid`).

## Fronteiras

Não escolhe alvo, não monta submissão, não clica em Submit, não usa subagente fora da política `inherit-chat`.
