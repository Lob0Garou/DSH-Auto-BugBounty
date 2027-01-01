---
name: bug-bounty-swarm
description: >
  Produces bounded specialist intelligence for an already selected, scoped
  bug-bounty target or an engine barrier wave. Use when bug-hunt-engine opens
  wave 0/N or the operator explicitly asks for target intelligence. Do not use
  for program selection, generic research, running the engagement, or preparing
  a submission; return evidence and hypotheses to bug-hunt-engine.
---

# BUG BOUNTY SWARM — especialistas em ondas

> **Doutrina única:** `bugbounty-ops/docs/DOCTRINE.md` (5 portas, pisos por classe, Matriz A×B, wire-first, rate budget).

## Entrada, ângulos e isolamento

Leia o handoff do engine, escopo literal, receipts de barreira, `state/angles.json`, journal, ledger, ondas anteriores e `bugbounty-ops/motor/memory/lessons.jsonl` na íntegra antes de propor qualquer hipótese. Registre fontes consultadas, dead-ends evitados e que nova evidência reabriria um dead-end.

Cada especialista cobre um ângulo distinto ancorado em evidência local ou fonte verificável (`angle_id`, `target`, `surface`, `evidence_refs` não vazio, `prior_dead_ends`, `control`, `stop_condition`, `priority_reason`, `proving_request`, `expected_discriminator`). Não rotule probe não executado como provado. Para novos engajamentos, grave em `bugbounty-ops/esteira/engagements/<slug>/swarm/wave<N>-<specialist>.json` (ou diretório resolvido por `bugbounty-ops/lib/engagement-paths.mjs`).

**Não faz:** não escolhe alvo (`bug-bounty-target-radar`), não monta/submete report (`bug-bounty-submission`) e não substitui o ledger do `bug-hunt-engine`. Exclua credenciais, cookies e PII dos arquivos de onda.

## Política ativa de roteamento: `inherit-chat`

Nunca selecione ou liste modelos filhos (`list_subagent_models` proibido). Omita overrides de `provider`, `model`, `reasoning` e credenciais em todo spawn. Rode `node bugbounty-ops/motor/motor.mjs inherit` e `verify` (sem flags) antes de abrir a onda. Emita `"route": "inherit-chat"` em todo `wave*.json`.

Depois da onda, cobre a trava no disco:
```bash
node bugbounty-ops/motor/check-waves.mjs --target <slug>
```
Exit `0` libera; exit `1` invalida a onda fora da trava; exit `3` indica falta de `motor.json` (`motor.mjs inherit`).

## Ondas

| Onda | Quando | Composição |
|---|---|---|
| **0A (passiva)** | abertura | `intel` (docs públicos, matriz de papéis, changelogs 90d via `firecrawl-local` → `artifacts/docs-crawl/`, disclosures pagos), `edge-infra`, `client-side` (JS Mining → `routes.js`/`openapi.json`/`schema.graphql`) |
| **0B (autenticada)** | pós-identidade/borda ou app móvel | `auth-session`, `logic-money` (doc×API A×B); `mobile-api` **somente** se app/API mobile estiver no escopo |
| **Síntese/Chaining** | após 0B (ou 2 barreiras sem P1/P2) | delegar ao `neon-force` (`neon force <slug> --swarm --anon --apply`): subagentes **Hydrogen (`gemini-4-hydrogen-high`)** auditam `authz`/`state`/`code`/`ledger` em paralelo e o **Orquestrador Neon (`gemini-4-neon-high`)** sintetiza chains **P4→P1** direto em `state/angles.json` |
| **N (barreira)** | a cada barreira do motor | 2–3 especialistas relevantes + `killer` antes de promover candidatos P1/P2 |

## Os 7 especialistas

| Especialista | Slug | Foco |
|---|---|---|
| auth/sessão | `auth-session` | login, tokens, SSO, sessão compartilhada, divergência doc×API de roles |
| lógica/dinheiro | `logic-money` | regras de negócio, preços, cupons, saldos, multi-tenant, invariantes pós-checkout |
| client-side | `client-side` | JS Mining: bundles, source maps, chaves expostas, rotas SPA, sinks, `postMessage`, body-vs-token |
| borda/infra | `edge-infra` | CDN/WAF, headers, cache, DNS, certs, siblings (`api.*`, `auth.*`, `account.*`) |
| mobile/API | `mobile-api` | apps no escopo, APIs não documentadas, versões `/v1/` vs `/v2/` |
| intel | `intel` | brechas recentes, disclosures pagos, changelogs/docs (`artifacts/docs-crawl/`), known issues |
| refutador | `killer` | aplica 5 portas, Identity Check (4 perguntas), *Owned-Test-Account Trap* e pisos de `bugbounty-ops/docs/DOCTRINE.md` §3 antes da PoC; devolve `kind: "refutation"` (`MORTA`), `CANDIDATE` (1 pré-requisito) ou confirmação de fronteira |

**Trava anti-alucinação para `intel`:** nunca cite CVE/artigo de memória. Salve em `state/receipts/intel/<id>/` (`request.txt` + `response.txt`, marcando `source_verified: true`) e preencha `affected_version` vs `target_version`.

## Contrato de saída e colisão de duplicatas

Emita `route: "inherit-chat"`, `class` canônica (37 tokens de `bugbounty-ops/esteira/lib/bridge.mjs`), `endpoint` completo (`https://...`), `proving_request` e `negative_request` parseáveis (`METHOD URL ...`), e `dead_ends` estruturados (`{ surface, blocker_observed, reopen_if }`).

Antes de qualquer hipótese, inclua `known_issues` (copiado de `scope.json.knownIssues`) e `root_causes_already_proven`. Se a hipótese colidir com `root_causes_already_proven` ou `known_issues.classes` sem diferencial, emita **`kind: "duplicate-collision"`** (o `merge-wave.mjs` contabiliza em `state/collisions.jsonl` e **não** insere em `hypotheses.jsonl`).

```json
{
  "wave": 0,
  "route": "inherit-chat",
  "specialist": "auth-session",
  "model": "inherited-model",
  "known_issues": { "captured": false, "source": "scope.json", "classes": [] },
  "root_causes_already_proven": [],
  "findings": [{
    "title": "Compare ownership checks on the observed account route",
    "kind": "hypothesis",
    "target": "example.invalid",
    "endpoint": "https://example.invalid/api/account",
    "class": "idor",
    "confidence": "UNVERIFIED",
    "claim": "The local route inventory exposes an ownership decision to verify.",
    "receipt": "",
    "angle_id": "ownership-observed-route",
    "surface": "/api/account",
    "evidence_refs": ["receipts/route-inventory.txt"],
    "prior_dead_ends": [],
    "proving_request": "GET https://example.invalid/api/account",
    "negative_request": "GET https://example.invalid/api/account sem cookie",
    "expected_discriminator": "Authorized control succeeds and cross-account request is denied.",
    "control": "GET https://example.invalid/api/account sem cookie",
    "stop_condition": "Stop on missing test-account authorization or scope mismatch.",
    "priority_reason": "Route exists in target-specific inventory.",
    "next_test": "Confirm scope and run wire-probe with paired negative control."
  }],
  "dead_ends": []
}
```

## Integração e trava anti-FP no merge

Após `check-waves.mjs` exit `0`, ingira com:
```bash
node bugbounty-ops/esteira/merge-wave.mjs <slug> <waveNumber>
```
O `merge-wave.mjs` só promove `confidence: "CONFIRMED"` para `findings.jsonl` (`REPRODUZIDO`) quando o receipt no disco tem **HTTP `2xx/3xx`**, **não** é `text/html` em classe de API (exceto `allow_html: true`) e possui **controle negativo pareado** (`negative.res.txt`/`control.res.txt` ou `negative_control_verified: true`). Caso contrário, rebaixa para `hypotheses.jsonl` com `demoted_reason`. Exija zero arquivos recusados.
