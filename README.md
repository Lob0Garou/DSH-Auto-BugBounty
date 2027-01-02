<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/banner-light.png">
  <img alt="dsh-bugbounty-skills — evidence-gated bug-bounty engine for DeepSeek Harness" src="docs/assets/banner-light.png">
</picture>

# dsh-bugbounty-skills

**Evidence-gated autonomous bug-bounty engine for DeepSeek Harness (DSH).**

[![tests](https://github.com/Lob0Garou/dsh-bugbounty-skills/actions/workflows/tests.yml/badge.svg)](https://github.com/Lob0Garou/dsh-bugbounty-skills/actions/workflows/tests.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![DSH skills](https://img.shields.io/badge/DSH%20skills-15-blue)
![Node](https://img.shields.io/badge/Node-24-339933)

Fifteen DSH skills plus a deterministic Node motor that takes a scoped target from program selection to a submission-ready package. Hunting is gated on a captured program scope, and replayed requests are blocked when they fall outside it. Every finding carries raw evidence, and the pipeline stops at `ready-for-click` for the final human submit.

### Em português

Motor de bug bounty autônomo e **evidence-gated** para o DeepSeek Harness (DSH): 15 skills + um motor determinístico em Node que leva um alvo com escopo até um pacote pronto para envio. A caça depende de um escopo capturado, e requisições reexecutadas fora dele são bloqueadas. Cada achado precisa de prova bruta (request/response com SHA-256) e o pipeline para em **`ready-for-click`** — o clique final é sempre seu. Comece por [Quickstart](#quickstart), [Skills](#skills) ou [How it works in 30 seconds](#how-it-works-in-30-seconds).

## Why this exists

Autonomous hunters fail in predictable ways: invented endpoints, duplicate reports, scope drift, and findings with no reproducible wire trace. This repository encodes the control layer for those failure modes — the model proposes hypotheses, and deterministic gates decide what counts as evidence and when a case can move forward. Hunting runs with low intervention and stops before platform submission.

- **Scope-first, fail-closed** — `scope-first.mjs` and `esteira` preflight fail closed (preflight exit codes 0, 2–10) without valid scope, target, state, evidence trail, and model lock.
- **Receipts, not claims** — findings carry raw request/response evidence with SHA-256 metadata, tracked in a hypothesis graph and checked by `hunt-closure-gate.mjs` (Path A proof or Path B 7 mechanical floors).
- **A×B authorization matrix** — two test accounts run a 7-operation object lifecycle (open/read, edit, delete, download, share/role, export/job/webhook, revoke + replay) so IDOR/BAC cannot pass on owned-object self-access.
- **Human hard stop** — `bug-bounty-submission` runs sibling expansion, VRT guard, and the Neon readiness gate (maximum 2 fix rounds); 0 blockers produces `approved-package` and `ready-for-click`, never an automatic submission.

## How it works in 30 seconds

```mermaid
flowchart LR
  T["Target URL or<br/>target-radar"] --> S["Scope gate<br/>scope-first + preflight"]
  S --> H["Hunt loop<br/>hypothesis graph · A×B matrix · receipts"]
  H --> G{"Closure gate<br/>Path A proof or<br/>Path B 7 floors"}
  G -->|exit 0| D["Submission desk<br/>VRT guard · readiness gate"]
  D --> R["ready-for-click<br/>human final click"]
  S -->|blocked| X["Stop before<br/>hunting starts"]
```

Full anatomy and exit-code contract: [repository system design](docs/repository-system-design.md) and [bug-hunt-engine system design](docs/bug-hunt-engine-system-design.md).

## Quickstart

**Prerequisites:** DeepSeek Harness (DSH) using `~/.dsh`, Node.js 24, and PowerShell on Windows for the installer. Firecrawl Local harvesters are optional and use the WSL `Ubuntu-24.04` shim installed into `~/.dsh/bin`.

1. Clone:

```powershell
git clone https://github.com/Lob0Garou/dsh-bugbounty-skills.git
cd dsh-bugbounty-skills
```

2. Preview and install (existing skills are backed up under `.flow-backups`):

```powershell
.\scripts\install-skills.ps1 -WhatIf
.\scripts\install-skills.ps1
```

To also install `config/dsh-AGENTS.md` into `%USERPROFILE%\.dsh\AGENTS.md`, add `-InstallAgentsMd` to the install command.

Optional Firecrawl Local harvesters require `firecrawl-local` installed inside your WSL distro. Review and edit the distro and binary path in [`bin/firecrawl-local.cmd`](bin/firecrawl-local.cmd) and [`config/mcp-firecrawl-local.patch.yml`](config/mcp-firecrawl-local.patch.yml) to match your machine before applying the MCP config.

3. Trigger on a direct target URL:

```text
Use bug-bounty-autopilot on this target: https://hackerone.com/TARGET (or https://bugcrowd.com/engagements/TARGET).
Run Stage 0 -> Stage 4 autonomously (Account A + Account B, A×B matrix, Firecrawl Local, Swarm, Target Intel, Neon Force, P4/P5 chaining, Submission Desk + Neon High gate with at most 2 fix rounds) and stop at ready-for-click for my final click.
```

<details>
<summary>Autonomous target radar</summary>

```text
Use bug-bounty-autopilot starting with bug-bounty-target-radar to select the best active program within scope and low noise.
Run Stage 0 -> Stage 4 autonomously (Account A + Account B, A×B matrix, Firecrawl Local, Swarm, Target Intel, Neon Force, P4/P5 chaining, Submission Desk + Neon High gate with at most 2 fix rounds) and stop at ready-for-click for my final click.
```

</details>

Run the standalone suite (**23 test files / 119 tests** — same discovery command as GitHub Actions on `windows-latest`):

```powershell
$ErrorActionPreference = 'Stop'
$tests = Get-ChildItem -Recurse -File -Filter '*.test.mjs' |
  Where-Object { $_.FullName -notmatch 'node_modules' } |
  ForEach-Object { $_.FullName }
if (-not $tests) { throw 'No test files found' }
$env:NODE_OPTIONS = '--test-isolation=none'
node --test @tests
```

## Skills

Each link opens that skill's policy entry point.

**Orchestration (2)**
- [`bug-bounty-autopilot`](skills/bug-bounty-autopilot/SKILL.md) — five-stage master orchestrator from target or radar to `ready-for-click`.
- [`bug-bounty-target-radar`](skills/bug-bounty-target-radar/SKILL.md) — ranks active programs by scope fit, competition, and surface yield.

**Hunting (5)**
- [`bug-hunt-engine`](skills/bug-hunt-engine/SKILL.md) — exploitation engine: hypothesis graph, A×B, wire-first proof, regression diff.
- [`bug-bounty-swarm`](skills/bug-bounty-swarm/SKILL.md) — parallel hunter waves: Onda 0A/0B, seven specialist lanes incl. `killer`.
- [`deep-asset-hunt`](skills/deep-asset-hunt/SKILL.md) — persistent single-asset loop with sealed packets and blind dual-model review.
- [`link-strike`](skills/link-strike/SKILL.md) — link or host to passive recon, evidence artifact, and model dispatch.
- [`strix-pentest`](skills/strix-pentest/SKILL.md) — black-box offensive executor via WSL with scope preflight and result triage.

**Intelligence & escalation (4)**
- [`target-intel`](skills/target-intel/SKILL.md) — docs/JS intelligence, research corpus retrieval, and investigation plans.
- [`neon-force`](skills/neon-force/SKILL.md) — Neon/Hydrogen orchestrator swarm over captured live state and artifacts.
- [`neon-hunt`](skills/neon-hunt/SKILL.md) — Gemini 4 Neon artifact review with the v3 evidence rubric and scope/duplicate gates.
- [`bug-bounty-frontier`](skills/bug-bounty-frontier/SKILL.md) — second opinion on evidence summaries to find what local scans missed.

**Evidence & submission (3)**
- [`artex-evidence-review`](skills/artex-evidence-review/SKILL.md) — evidence grading and artifact verification.
- [`bug-bounty-submission`](skills/bug-bounty-submission/SKILL.md) — VRT guard, readiness gate, packaging, and `ready-for-click` desk.
- [`fast-browser`](skills/fast-browser/SKILL.md) — 3-tier `hb_*` browser routing with isolated multi-account sessions.

**Utility (1)**
- [`hacking-tools`](skills/hacking-tools/SKILL.md) — lookup in the curated 868-tool, 50-category catalog by current barrier.

## Safety model

- **Scope gate before hunting** — `scope-first.mjs` captures the program scope and exits non-zero when no public, eligible scope is captured, and preflight fails closed (non-zero exit codes) until scope and state are valid. Scripted sweep, deepen, and replay paths enforce `scope-policy.mjs` (the replay preload blocks out-of-scope `fetch` calls, and browser CDP checks its URL predicate before navigation). There is no global interception of direct agent or CLI requests.
- **Verifiable evidence** — proof requires raw request/response artifacts with hashes; hypotheses and dead ends live in `state/`.
- **Duplicate pressure** — `prior-art-gate.mjs` combines structural fingerprinting, root-cause clustering, and duplicate-clock scoring before PoC spend.
- **No autonomous submission** — final status is `ready-for-click`; only the operator submits to a platform.

Run this tooling only against targets in scope of a program you are authorized to test.

## Repository layout & deep dives

```text
skills/                15 DSH skill packs (SKILL.md entry points + references)
bugbounty-ops/
  esteira/             engagement state machine, queue, preflight
  motor/               hypothesis graph, hunt arsenal, closure gate, prior-art gate, waves
  tools/               submission-desk, VRT/readiness gates, harvesters, cookie safety
  deep-hunt/           blind dual-model review, decision engine, SQLite state store
  lib/                 engagement paths, radar intel, scaledown, target handoff
plugins/               dsh-vuln-board, dsh-hunt-live, dsh-new-hunt (server routes + client UI)
docs/                  system-design docs and eight rendered diagram sets
scripts/ config/ bin/  installer, healthcheck, MCP patch, AGENTS.md, Firecrawl Local shim
```

This repo ships policy and the deterministic motor. Runtime engagement state (`engagements/<slug>/`, `scopes/`, `runs/`, `SUBMITS/`) stays on disk and is git-ignored.

| Closure gate (Path A / Path B) | Repository map |
| :---: | :---: |
| [<img src="docs/diagrams/06-closure-gate.png" alt="Closure gate — Path A proof or Path B 7 floors" width="440">](docs/repository-system-design.md) | [<img src="docs/diagrams/02-repo-map.png" alt="Repository container map" width="440">](docs/repository-system-design.md) |

- [bug-hunt-engine system design](docs/bug-hunt-engine-system-design.md) — F1–F7 pipeline, exit-code contract, closure floors.
- [Repository system design](docs/repository-system-design.md) — 8 diagrams: context, repo map, pipeline, data flow, exit codes, closure gate, deep-hunt, sequence.

## Contributing

- Keep policy in `skills/` and deterministic logic in `bugbounty-ops/`; avoid hiding business logic only in prose.
- Run the Quickstart test suite before opening a pull request; CI runs on `windows-latest` with Node 24.
- Do not commit engagement dumps, credentials, cookies, or `.env` files (`engagements/`, `scopes/`, `runs/`, `*.pem`, `*.key` are git-ignored).

## License

MIT © 2026 Yuri Queiroz. See [LICENSE](LICENSE).
