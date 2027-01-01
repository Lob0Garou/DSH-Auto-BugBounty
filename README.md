# dsh-bugbounty-skills

[![tests](https://github.com/Lob0Garou/dsh-bugbounty-skills/actions/workflows/tests.yml/badge.svg)](https://github.com/Lob0Garou/dsh-bugbounty-skills/actions/workflows/tests.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

DeepSeek Harness (DSH) skills and motor for autonomous end-to-end bug bounty (`~/.dsh/skills`, `bugbounty-ops/`, Firecrawl Local MCP, ARTEX evidence review, Swarm execution, and Neon High submission readiness gating).

Designed for low-intervention hunting focused on **P1 / P2 / P3** findings, chained **P4 + P5** escalations, multi-user **A×B Object-Lifecycle** IDOR/BAC coverage, deterministic readiness verification, and a strict **Hard Stop (`ready-for-click`)** before platform submission.

---

## Architecture & Autonomous Pipeline

```mermaid
flowchart TD
    Entry["Trigger: Target URL or bug-bounty-target-radar"] --> Stage0["Stage 0: Scope Gate (scope-first.mjs) & Target Selection"]
    Stage0 --> Stage1["Stage 1: Unlock, Accounts A & B, A×B Matrix Init, Firecrawl Local Harvest, ARTEX, Swarm Onda 0A/0B, Target Intel, Neon Force"]
    Stage1 --> Stage2["Stage 2: P1/P2/P3 Hunt + P4/P5 Impact Chaining + Regression Diff"]
    Stage2 -->|CANDIDATE / Proven| Stage3["Stage 3: Submission Desk + VRT Guard + Neon High Readiness Gate"]
    Stage3 -->|Blockers found, max 2 rounds| FixLoop["Auto-Fix Evidence / Re-Verify"]
    FixLoop --> Stage3
    Stage3 -->|approved-package, 0 blockers| Stage4["Stage 4: Platform Draft Fill + Form Check"]
    Stage4 --> HardStop["HARD STOP: ready-for-click (Human Final Click)"]
```

For the full runtime anatomy of the core hunting skill — six layers, the F1–F7 pipeline, the exit-code gate contract, and the closure floors — see [`docs/bug-hunt-engine-system-design.md`](docs/bug-hunt-engine-system-design.md).

For the repository-level map (skills, motor, plugins, gates and data flow) with eight diagrams, see [docs/repository-system-design.md](docs/repository-system-design.md).

---

## Included Skills

| Skill | Role in Pipeline |
| :--- | :--- |
| [`bug-bounty-autopilot`](skills/bug-bounty-autopilot/SKILL.md) | Master 5-stage orchestrator from target selection or URL to `ready-for-click` draft. |
| [`bug-bounty-target-radar`](skills/bug-bounty-target-radar/SKILL.md) | Ranks fresh programs (`radar.mjs`), competition density, scope fit, and surface yield. |
| [`bug-hunt-engine`](skills/bug-hunt-engine/SKILL.md) | Core exploitation engine: `prove-it`, Owned-Test-Account Trap guard, `A×B Object-Lifecycle Matrix`, serial walk vs stateless fan-out, and `regression-diff.mjs`. |
| [`bug-bounty-swarm`](skills/bug-bounty-swarm/SKILL.md) | Wave-based parallel hunters: Onda 0A (`firecrawl-local` + JS mining), Onda 0B, 7 specialized lanes + `killer` escalation lane. |
| [`bug-bounty-submission`](skills/bug-bounty-submission/SKILL.md) | Strict triage & packaging desk: sibling expansion, blind validator, `vrt-guard.mjs`, `neon-readiness-gate.mjs` (max 2 fix rounds), `HOLD`, and `desk.mjs`. |
| [`target-intel`](skills/target-intel/SKILL.md) | Docs/JS intelligence (`intel.mjs`), Firecrawl Local research index (`_corpus-bb/research-2026`), docs crawl, and method retrieval (`query.mjs`). |
| [`artex-evidence-review`](skills/artex-evidence-review/SKILL.md) | Evidence grading and artifact verification (`artex-bridge.mjs`). |
| [`neon-force`](skills/neon-force/SKILL.md) | Deep attack surface probing and escalation pressure (`neon-force.mjs`). |
| [`bug-bounty-frontier`](skills/bug-bounty-frontier/SKILL.md) | Novel attack paths when standard checklists plateau (`frontier.mjs`). |
| [`fast-browser`](skills/fast-browser/SKILL.md) | High-speed browser state inspection, dual-session isolation (Account A vs Account B), and replay capture. |
| [`strix-pentest`](skills/strix-pentest/SKILL.md) | Structured offensive checks and verification playbooks. |
| [`deep-asset-hunt`](skills/deep-asset-hunt/SKILL.md) | One-asset persistent assessment loop: sealed evidence packets, blind dual-model review, and a fail-closed decision engine. |
| [`neon-hunt`](skills/neon-hunt/SKILL.md) | Gemini 4 Neon hunt over engagement artifacts: v3 evidence rubric, scope/duplicate gate, payout ranking. |
| [`link-strike`](skills/link-strike/SKILL.md) | Link/host to model chain: passive recon, artifact assembly, Gemini 4 Neon dispatch with retry. |
| [`hacking-tools`](skills/hacking-tools/SKILL.md) | Search the curated yogsec/Hacking-Tools catalog (868 tools, 50 categories) by barrier. |

---

## Deterministic CLI & Motor Engines (`bugbounty-ops/`)

- **Research Harvester & 45-Day Fresh Distiller:** `bugbounty-ops/tools/harvest-research.mjs` (`crawl`, `map`, `index`, `fresh45`) + `bugbounty-ops/tools/harvest-fresh-45d.mjs` — crawls Medium public RSS + PortSwigger/Assetnote/Doyensec/ProjectDiscovery/Trail of Bits via `firecrawl-local` (0 credits), filters paywalls & AI slop, and distills rolling 45-day write-ups into `bugbounty-ops/motor/methods/fresh-45d.jsonl`.
- **Method Catalog & Query:** `bugbounty-ops/motor/methods/core-p1p2.jsonl` + `fresh-45d.jsonl` + `bugbounty-ops/motor/methods/query.mjs` (`m-01`..`m-22` + rolling 45-day methods with recency boost).
- **Regression Diff:** `bugbounty-ops/motor/regression-diff.mjs` — detects surface/behavior deltas across snapshots and re-tests.
- **Prior-Art & Duplicate-Clock Gate:** `bugbounty-ops/motor/prior-art-gate.mjs` — 3-gate anti-duplicate engine combining DefectDojo-style structural fingerprinting, Open-Kritt `dedupe_step_3` pre-PoC root-cause clustering, local/GHSA/OSV.dev prior-art indexing, and Duplicate Clock (`LOW`/`MEDIUM`/`HIGH`) collision-velocity scoring.
- **Neon High Readiness Gate:** `bugbounty-ops/tools/submission-desk/neon-readiness-gate.mjs` — evaluates complete submission packages and enforces `approved-package` with zero blockers before platform draft filling (`desk.mjs`).
- **Cookie & Session Safety:** `bugbounty-ops/tools/cookie-safety.mjs` + `cookie-safety.test.mjs` — static guard preventing unsafe Chrome cookie extraction patterns across scripts.
- **Submission Desk & VRT Guard:** `bugbounty-ops/tools/submission-desk/{desk,validate,readiness,vrt-guard,package,promote,reports}.mjs`.

---

## A×B Object-Lifecycle Matrix & Revoked Collaborator Replay

Two-account authorization testing (`m-21` & `m-22` in `core-p1p2.jsonl`) is first-class in `bug-bounty-autopilot` (`state/ab-matrix.json`) and `bug-hunt-engine`:

1. **Account A** creates, owns, and configures a target object (`invoice`, `file`, `message`, `project`, `report`, `webhook`, `API key`).
2. **Account B** (cross-tenant / different org / lower-role user) executes the **7-Operation Lifecycle Matrix** against Account A's object IDs/tokens:
   - `Open / Read` (`GET`)
   - `Edit / Patch` (`PUT` / `PATCH`)
   - `Delete / Archive` (`DELETE`)
   - `Download / Presigned URL`
   - `Share / Invite / Role Escalation`
   - `Export / Async Job / Webhook Trigger`
   - `Revoke + Replay` (`m-22`: invite B → capture token/session/presigned link/subscription → revoke B → replay after revocation across REST, GraphQL, WebSocket, and async exports)

Every cross-user violation must prove real tenant/victim impact (never failing into the Owned-Test-Account Trap where A accesses A).

---

## Firecrawl Local Setup

- **Windows shim:** [`bin/firecrawl-local.cmd`](bin/firecrawl-local.cmd) delegates to WSL `Ubuntu-24.04` (`/home/yuri/.local/bin/firecrawl-local`) with zero cloud credits.
- **DSH MCP snippet:** [`config/mcp-firecrawl-local.patch.yml`](config/mcp-firecrawl-local.patch.yml) exposes `mcp-firecrawl-local` (`--public-only --browser never`). Merge into `%USERPROFILE%\.dsh\profiles\web\cordis.patch.yml`.

---

## Installation

Preview what will be installed (non-destructive `-WhatIf`):

```powershell
.\scripts\install-skills.ps1 -WhatIf
```

Install skills + `firecrawl-local.cmd` into `%USERPROFILE%\.dsh` (automatically backs up existing skills to `%USERPROFILE%\.dsh\skills\.flow-backups\`):

```powershell
.\scripts\install-skills.ps1
```

Optional: also install [`config/dsh-AGENTS.md`](config/dsh-AGENTS.md) to `%USERPROFILE%\.dsh\AGENTS.md`:

```powershell
.\scripts\install-skills.ps1 -InstallAgentsMd
```

---

## Verification

Run the full standalone Node test suite from the repository root (Windows/PowerShell):

```powershell
$tests = Get-ChildItem -Recurse -File -Filter '*.test.mjs' |
  Where-Object { $_.FullName -notmatch 'node_modules' } |
  ForEach-Object { $_.FullName }
$env:NODE_OPTIONS = '--test-isolation=none'
node --test @tests
```

The local gate runs **23 test files / 119 tests**; GitHub Actions runs the same discovery command on `windows-latest`.

---

## Copy-Paste Triggers (DSH Autopilot)

### 1. Direct Target URL
```text
Use bug-bounty-autopilot neste alvo: https://hackerone.com/TARGET (ou https://bugcrowd.com/engagements/TARGET).
Execute Stage 0 -> Stage 4 de forma autônoma (Conta A + Conta B, Matriz A×B, Firecrawl Local, Swarm, Target Intel, Neon Force, chaining de P4/P5, Submission Desk + Neon High Gate com no máximo 2 rounds de correção) e pare apenas em ready-for-click para meu clique final.
```

### 2. Autonomous Target Radar Hunt
```text
Use bug-bounty-autopilot começando pelo bug-bounty-target-radar para selecionar o melhor programa ativo dentro do escopo e baixo ruído.
Execute Stage 0 -> Stage 4 de forma autônoma (Conta A + Conta B, Matriz A×B, Firecrawl Local, Swarm, Target Intel, Neon Force, chaining de P4/P5, Submission Desk + Neon High Gate com no máximo 2 rounds de correção) e pare apenas em ready-for-click para meu clique final.
```

---

## Limitations & Campaign Snapshot — 2026-12-29

The first complete campaign through the gate covered 20 cases. These counts come from the local
frozen register generated at `2026-12-28T23:19:19Z` and reviewed on 2026-12-29; they are local
records, not a platform-audited benchmark.

| Outcome | Cases |
|---|---:|
| Approved packages awaiting human submission | 2 |
| Logged submissions (1 `New`, 2 `N/A`, 1 duplicate note) | 4 |
| Frozen or duplicate cases | 14 |
| **Total** | **20** |

Confirmed payouts or accepted bounties: **0** as of 2026-12-29.

The harness organises hypotheses, preserves reproduction evidence, and stops a report at the
gate. It does not prove a bounty rate or a revenue outcome. The two approved packages still need
a human to submit them; the four logged submissions are tracked by their platform status. The
snapshot is refreshed when the desk state changes.

---

## License

MIT © 2026 Yuri Queiroz. See [LICENSE](LICENSE).
