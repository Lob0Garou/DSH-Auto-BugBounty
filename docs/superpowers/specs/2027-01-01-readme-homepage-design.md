# README Homepage Redesign — Design Spec

Date: 2027-01-01
Repository: `Lob0Garou/dsh-bugbounty-skills` (public, branch `main`, baseline commit `581e54b`)
Status: Approved; implemented on feat/readme-homepage (971aa93).

## 1. Goal

Turn the GitHub repository landing page into a layered front door that:

1. Lets a general visitor understand what the project is and why it matters within 10 seconds.
2. Lets a security practitioner install, verify, and trigger it in under a minute.
3. Lets an engineer or evaluator see the architecture, safety model, and proof gates without leaving the page, with deep links to the two full design documents.

## 2. Approved Decisions

| Decision | Choice |
| :--- | :--- |
| Audience | Layered: universal hero, then practitioner, then contributor/evaluator sections |
| Language | English body; short `Em português` block immediately after the hero; English copy-paste triggers |
| Scope of work | `README.md`, new banner/social assets in `docs/assets/`, GitHub `About` metadata (description, homepage, topics) |
| Results snapshot | Removed entirely from `README.md` (`Limitations & Campaign Snapshot` section deleted, including payout/20-case prose and table). No snapshot text is recreated in `docs/`. |
| Structure | Approach 1: scannable engineering manual, opening with banner, tagline, badges, PT summary, "Why this exists", short pipeline diagram, quickstart, grouped skills, safety model, repo layout + deep dives, contributing, license |

## 3. Scope Boundaries

In scope:
- Rewrite `README.md` in the repository root using the exact section order and copy rules below.
- Add 5 asset files under `docs/assets/`: `banner-dark.svg`, `banner-dark.png`, `banner-light.svg`, `banner-light.png`, `social-preview.png`.
- Update GitHub repository metadata (`description`, `homepage`, `topics`) through `gh repo edit`.
- Update `README.md` links/anchors consistently.

Out of scope:
- Any change to skill code (`skills/`), motor code (`bugbounty-ops/`), plugins (`plugins/`), CI workflow, or `install-skills.ps1` behavior.
- Rewriting git history or force-pushing.
- Uploading live target screenshots or third-party logos.
- Automatic upload of GitHub's social preview image (GitHub has no official REST endpoint for it); the spec produces `docs/assets/social-preview.png` for the operator to upload in **Settings → Social preview**.

## 4. README Structure and Copy Specification

Target length: 130–180 lines, approximately 1,000–1,300 words. Body text is English except section 4.5 (`Em português`).

### 4.1 Banner, Title, Badges, Value Paragraph

1. Banner block placed as the first element in the file, before any heading:

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/banner-light.png">
  <img alt="dsh-bugbounty-skills — evidence-gated bug-bounty engine for DeepSeek Harness" src="docs/assets/banner-light.png">
</picture>
```

2. Heading: `# dsh-bugbounty-skills`
3. Tagline (single bold line): `**Evidence-gated autonomous bug-bounty engine for DeepSeek Harness (DSH).**`
4. Badges (4 badges on one line):

```markdown
[![tests](https://github.com/Lob0Garou/dsh-bugbounty-skills/actions/workflows/tests.yml/badge.svg)](https://github.com/Lob0Garou/dsh-bugbounty-skills/actions/workflows/tests.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![DSH skills](https://img.shields.io/badge/DSH%20skills-15-blue)
![Node](https://img.shields.io/badge/Node-24-339933)
```

5. Value paragraph (exact wording):

> Fifteen DSH skills plus a deterministic Node motor that takes a scoped target from program selection to a submission-ready package. Hunting is gated on a captured program scope, and replayed requests are blocked when they fall outside it. Every finding carries raw evidence, and the pipeline stops at `ready-for-click` for the final human submit.

### 4.2 `### Em português`

Exact wording (one paragraph, 4–6 lines rendered):

> Motor de bug bounty autônomo e **evidence-gated** para o DeepSeek Harness (DSH): 15 skills + um motor determinístico em Node que leva um alvo com escopo até um pacote pronto para envio. A caça depende de um escopo capturado, e requisições reexecutadas fora dele são bloqueadas. Cada achado precisa de prova bruta (request/response com SHA-256) e o pipeline para em **`ready-for-click`** — o clique final é sempre seu. Comece por [Quickstart](#quickstart), [Skills](#skills) ou [How it works in 30 seconds](#how-it-works-in-30-seconds).

### 4.3 `## Why this exists`

Lead paragraph (exact meaning, 3 sentences max in English):
- Autonomous hunters fail in predictable ways: invented endpoints, duplicate reports, scope drift, and findings with no reproducible wire trace.
- This repository encodes the control layer for those failure modes: the model proposes hypotheses, deterministic gates decide what counts as evidence and when a case can move forward.
- The result is low-intervention hunting that stops before platform submission.

Four bullets:
- **Scope-first, fail-closed** — `scope-first.mjs` and `esteira` preflight fail closed (preflight exit codes 0, 2–10) without valid scope, target, state, evidence trail, and model lock.
- **Receipts, not claims** — findings carry raw request/response evidence with SHA-256 metadata, tracked in a hypothesis graph and checked by `hunt-closure-gate.mjs` (Path A proof or Path B 7 mechanical floors).
- **A×B authorization matrix** — two test accounts and a 7-operation object lifecycle (open/read, edit, delete, download, share/role, export/job/webhook, revoke + replay) so IDOR/BAC cannot pass on owned-object self-access.
- **Human hard stop** — `bug-bounty-submission` runs sibling expansion, VRT guard, and the Neon readiness gate (maximum 2 fix rounds); 0 blockers produces `approved-package` and `ready-for-click`, never an automatic submission.

### 4.4 `## How it works in 30 seconds`

One Mermaid block (no second large pipeline image on top of it):

```mermaid
flowchart LR
  T["Target URL or<br/>target-radar"] --> S["Scope gate<br/>scope-first + preflight"]
  S --> H["Hunt loop<br/>hypothesis graph · A×B matrix · receipts"]
  H --> G{"Closure gate<br/>Path A proof or<br/>Path B 7 floors"}
  G -->|exit 0| D["Submission desk<br/>VRT guard · readiness gate"]
  D --> R["ready-for-click<br/>human final click"]
  S -->|blocked| X["Stop before<br/>hunting starts"]
```

One sentence after the diagram linking to `docs/repository-system-design.md` and `docs/bug-hunt-engine-system-design.md` for the full architecture and exit-code contract.

### 4.5 `## Quickstart`

Prerequisites (one paragraph):
`DeepSeek Harness (DSH) using ~/.dsh, Node.js 24, and PowerShell on Windows for the installer. Firecrawl Local harvesters are optional and use the WSL Ubuntu-24.04 shim installed into ~/.dsh/bin.`

Steps:
1. Clone (powershell block):

```powershell
git clone https://github.com/Lob0Garou/dsh-bugbounty-skills.git
cd dsh-bugbounty-skills
```

2. Preview and install skills (powershell block; keep the note that existing skills are backed up under `.flow-backups`):

```powershell
.\scripts\install-skills.ps1 -WhatIf
.\scripts\install-skills.ps1
```

Mention `-InstallAgentsMd` in one sentence as an optional flag for installing `config/dsh-AGENTS.md` to `%USERPROFILE%\.dsh\AGENTS.md`.
Also include one sentence noting optional Firecrawl Local harvesters require `firecrawl-local` installed inside the WSL distro and telling the user to review and edit the distro and binary path in `bin/firecrawl-local.cmd` and `config/mcp-firecrawl-local.patch.yml` to match their machine before applying the MCP config.

3. Trigger on a direct target URL: exact text inside `text` code block:

```text
Use bug-bounty-autopilot on this target: https://hackerone.com/TARGET (or https://bugcrowd.com/engagements/TARGET).
Run Stage 0 -> Stage 4 autonomously (Account A + Account B, A×B matrix, Firecrawl Local, Swarm, Target Intel, Neon Force, P4/P5 chaining, Submission Desk + Neon High gate with at most 2 fix rounds) and stop at ready-for-click for my final click.
```

4. Second trigger inside `<details><summary>Autonomous target radar</summary>`; exact text inside `text` code block:

```text
Use bug-bounty-autopilot starting with bug-bounty-target-radar to select the best active program within scope and low noise.
Run Stage 0 -> Stage 4 autonomously (Account A + Account B, A×B matrix, Firecrawl Local, Swarm, Target Intel, Neon Force, P4/P5 chaining, Submission Desk + Neon High gate with at most 2 fix rounds) and stop at ready-for-click for my final click.
```

5. Verification block directly under Quickstart (plain paragraph followed by the PowerShell block, no extra heading so the Quickstart anchor stays clean):
   Caption: `Run the standalone suite (**23 test files / 119 tests** — same discovery command as GitHub Actions on windows-latest):`
   Command (powershell block, identical to CI):

```powershell
$ErrorActionPreference = 'Stop'
$tests = Get-ChildItem -Recurse -File -Filter '*.test.mjs' |
  Where-Object { $_.FullName -notmatch 'node_modules' } |
  ForEach-Object { $_.FullName }
if (-not $tests) { throw 'No test files found' }
$env:NODE_OPTIONS = '--test-isolation=none'
node --test @tests
```

### 4.6 `## Skills`

All 15 skills are visible (no collapsing of the catalog) and grouped under five bold inline sub-labels, each as a bullet list of links to `skills/<name>/SKILL.md` plus a short one-line role (each line ≤ 140 characters).

1. **Orchestration (2)**
   - `bug-bounty-autopilot` — five-stage master orchestrator from target or radar to `ready-for-click`.
   - `bug-bounty-target-radar` — ranks active programs by scope fit, competition, and surface yield.

2. **Hunting (5)**
   - [`bug-hunt-engine`](skills/bug-hunt-engine/SKILL.md) — exploitation engine: hypothesis graph, A×B, wire-first proof, regression diff.
   - `bug-bounty-swarm` — parallel hunter waves: Onda 0A/0B, seven specialist lanes incl. `killer`.
   - `deep-asset-hunt` — persistent single-asset loop with sealed packets and blind dual-model review.
   - `link-strike` — link or host to passive recon, evidence artifact, and model dispatch.
   - `strix-pentest` — black-box offensive executor via WSL with scope preflight and result triage.

3. **Intelligence & escalation (4)**
   - `target-intel` — docs/JS intelligence, research corpus retrieval, and investigation plan building.
   - [`neon-force`](skills/neon-force/SKILL.md) — Neon/Hydrogen orchestrator swarm over captured live state and artifacts.
   - `neon-hunt` — Gemini 4 Neon artifact review with the v3 evidence rubric and scope/duplicate gates.
   - [`bug-bounty-frontier`](skills/bug-bounty-frontier/SKILL.md) — second opinion on evidence summaries to find what local scans missed.

4. **Evidence & submission (3)**
   - `artex-evidence-review` — evidence grading and artifact verification.
   - `bug-bounty-submission` — VRT guard, readiness gate, packaging, and `ready-for-click` desk.
   - `fast-browser` — 3-tier `hb_*` browser routing with isolated multi-account sessions.

5. **Utility (1)**
   - `hacking-tools` — lookup in the curated 868-tool, 50-category catalog by current barrier.

### 4.7 `## Safety model`

Four bullets + one usage-scope line:
- **Scope gate before hunting** — `scope-first.mjs` captures the program scope and exits non-zero when no public, eligible scope is captured, and preflight fails closed (non-zero exit codes) until scope and state are valid. Scripted sweep, deepen, and replay paths enforce `scope-policy.mjs` (the replay preload blocks out-of-scope `fetch` calls, and browser CDP checks its URL predicate before navigation). There is no global interception of direct agent or CLI requests.
- **Verifiable evidence** — proof requires raw request/response artifacts with hashes; hypotheses and dead ends live in `state/`.
- **Duplicate pressure** — `prior-art-gate.mjs` combines structural fingerprinting, root-cause clustering, and duplicate-clock scoring before PoC spend.
- **No autonomous submission** — final status is `ready-for-click`; only the operator submits to a platform.

Closing single sentence: `Run this tooling only against targets in scope of a program you are authorized to test.`

### 4.8 `## Repository layout & deep dives`

Tree code block (`text`):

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

Two-line prose note: the repo is policy + deterministic motor; runtime engagement state (`engagements/<slug>/`, `scopes/`, `runs/`, `SUBMITS/`) stays on disk and is git-ignored.

Two thumbnails in a 2-column markdown table (existing files, no regeneration needed):

```markdown
| Closure gate (Path A / Path B) | Repository map |
| :---: | :---: |
| [<img src="docs/diagrams/06-closure-gate.png" alt="Closure gate — Path A proof or Path B 7 floors" width="440">](docs/repository-system-design.md) | [<img src="docs/diagrams/02-repo-map.png" alt="Repository container map" width="440">](docs/repository-system-design.md) |
```

Follow with two explicit links:
- `docs/bug-hunt-engine-system-design.md` (F1–F7 pipeline, exit-code contract, closure floors).
- `docs/repository-system-design.md` (8 Mermaid diagrams: context, repo map, pipeline, data flow, exit codes, closure gate, deep-hunt, sequence).

Note (Task 4 quality review): thumbnail uses compact 06-closure-gate.png (1600x432) instead of the 1600x5327 pipeline strip; skill role lines capped at <=140 chars with capability claims checked against each SKILL.md; preflight gate list omits transport (not a preflight EXIT); optional Firecrawl Local WSL path configuration documented.

### 4.9 `## Contributing`

Three short bullets:
- Keep policy in `skills/` and deterministic logic in `bugbounty-ops/` (no business logic hidden only in prose).
- Run the Quickstart test suite before opening a pull request; CI runs on `windows-latest` with Node 24.
- Do not commit engagement dumps, credentials, cookies, or `.env` files (`engagements/`, `scopes/`, `runs/`, `*.pem`, `*.key` are git-ignored).

### 4.10 `## License`

Exact line: `MIT © 2026 Yuri Queiroz. See [LICENSE](LICENSE).`

## 5. Banner and Social Preview Specification

### 5.1 Files and Sizes

| File | Dimensions | Purpose | Max size |
| :--- | :---: | :--- | :---: |
| `docs/assets/banner-dark.svg` | 1600×400 | Dark source vector for README hero | 20 KB |
| `docs/assets/banner-light.svg` | 1600×400 | Light source vector for README hero | 20 KB |
| `docs/assets/banner-dark.png` | 1600×400 | Rendered dark PNG used by `<picture>` | 500 KB |
| `docs/assets/banner-light.png` | 1600×400 | Rendered light PNG (default/fallback in `<picture>`) | 500 KB |
| `docs/assets/social-preview.png` | 1280×640 | GitHub social preview upload | 1,000,000 bytes |

### 5.2 Visual Identity

- Palette:
  - Dark: background `#0B1220`, secondary panel `#131D33`, primary text `#E6EDF3`, secondary text `#9BA8C0`.
  - Light: background `#FFFFFF`, secondary panel `#F1F5FB`, primary text `#0B1220`, secondary text `#475569`.
  - Accents (both variants): indigo `#7AA2F7` and mint `#3DDC97`.
- Note (Task 2 quality review): light variant uses accessible stroke tokens #3B6BD6 (indigo) and #128A55 (mint) for >=4:1 non-text contrast on light surfaces while keeping #3DDC97 mint fills and the #475569 eyebrow label (7.6:1 text contrast); PNGs are rasterized with --disable-lcd-text to avoid RGB subpixel fringing. Dark banner background is flat #0B1220 to preserve uniform separation from the #131D33 panel fill.
- Typography:
  - Wordmark: `Consolas, "Cascadia Mono", monospace`, bold, ~52 px on 1600×400 banner (60 px on 1280×640 social preview).
  - Tagline and chips: `Segoe UI, Arial, sans-serif`, ~24 px tagline, ~20 px chip labels on banner.
- Composition (banner 1600×400):
  - Left-aligned content block with 72 px left margin, vertically centered.
  - Top small label in mint monospace: `DEEPSEEK HARNESS · BUG BOUNTY MOTOR`.
  - Wordmark: `dsh-bugbounty-skills`.
  - Tagline line: `Evidence-gated autonomous bug-bounty engine`.
  - Row of four rounded chips: `15 DSH skills`, `Evidence-gated`, `A×B matrix`, `ready-for-click` (last chip outlined in mint).
  - Right side: minimal abstract pipeline motif — 5 connected rounded nodes or dots with short labels `scope`, `hunt`, `gate`, `desk`, `click`, last node highlighted mint. Simple geometric lines only.
- Social preview (1280×640):
  - Same palette, wordmark, tagline, and 4 chips at 64 px safe margins (60 px wordmark, 32 px tagline).
  - Bottom-left small caption: `github.com/Lob0Garou/dsh-bugbounty-skills`.
- Constraints:
  - No target names, no URLs of external platforms, no third-party logos, no personal file paths (`C:\Users\<user>`, `/home/yuri`), no payout or case-count claims.
  - All text must fit inside the canvas with no clipping or overlap.

### 5.3 Rendering Method

- Write `banner-dark.svg` and `banner-light.svg` directly under `docs/assets/`.
- Rasterize with local Chrome headless from a temporary user-data directory, e.g.:
  `& "C:\Program Files\Google\Chrome\Application\chrome.exe" --headless=new --disable-gpu --no-first-run --hide-scrollbars --user-data-dir="$env:TEMP\dshab-banner-chrome" --window-size=1600,400 --screenshot="<abs path>\banner-dark.png" "file:///<abs path>/banner-dark.svg"`
- Generate `social-preview.png` by wrapping `social-preview` SVG (temporary build file or generated markup in `$env:TEMP`, not committed as a 6th asset) at window size `1280,640`. Only the 5 listed files are committed in `docs/assets/`.
- Verify dimensions and byte size with PIL (`PIL` 12.2.0 is installed) and visually inspect all three PNGs with `read_image` to confirm legibility and absence of overlap/clipping.

## 6. GitHub About Metadata

Apply via `gh repo edit Lob0Garou/dsh-bugbounty-skills`:
- `description` (exact string):
  `Evidence-gated autonomous bug-bounty engine for DeepSeek Harness: 15 DSH skills + deterministic Node motor with scope-first gates, raw-HTTP evidence receipts, A×B authorization matrix, duplicate gate, and a human ready-for-click stop.`
- `homepage`:
  `https://github.com/Lob0Garou/dsh-bugbounty-skills/blob/main/docs/repository-system-design.md`
- `topics` (use `--add-topic` for each of these; the existing five topics are a subset of this set, yielding exactly these nine):
  `agent-skills`, `ai-agents`, `bug-bounty`, `bug-bounty-tools`, `deepseek-harness`, `dsh`, `security`, `security-tools`, `vulnerability-research`.

## 7. Verification Plan (After Implementation)

1. Snapshot removal check: case-insensitive grep on `README.md` finds none of `Campaign Snapshot`, `Confirmed payouts`, `Frozen or duplicate`, `20 cases`, `0 payouts`.
2. Link check: PowerShell/Python script resolves every relative markdown link and image `src` in `README.md` (including `docs/diagrams/06-closure-gate.png`, `docs/diagrams/02-repo-map.png`, `docs/assets/banner-*.png`, `LICENSE`, `docs/*.md`, and all 15 `skills/*/SKILL.md`) to an existing file.
3. Asset check: PIL asserts dimensions `1600×400` for `banner-dark.png` and `banner-light.png` and `1280×640` for `social-preview.png`, and social preview byte size `< 1,000,000`. Visual check with `read_image` on all three PNGs confirms no overlap or clipping.
4. Mermaid check: the single Mermaid block in `README.md` renders HTTP 200 with `<svg` and no syntax error via `https://mermaid.ink/svg/<base64url>`.
5. Test check: run the exact CI command block from a clean checkout of the branch; expected `tests 119`, `pass 119`, `fail 0`, exit code 0.
6. Metadata check: `gh repo view Lob0Garou/dsh-bugbounty-skills --json description,homepageUrl,repositoryTopics,url` returns the exact description, homepage, and nine topics.
7. Remote state check: after user approval to push, `git push origin main` succeeds and `origin/main` contains both the spec file and the updated README/assets; raw `README.md` fetched from GitHub contains `docs/assets/banner-light.png` and the `Em português` block.

## 8. Publication and Social Preview Handoff

- Spec commit is local until implementation is approved and tested; both spec and README changes ship together on `main` in one push after the user confirms.
- After push, print the exact path of `docs/assets/social-preview.png` (local and GitHub URL) and tell the operator to upload it under **Settings → General → Social preview** on GitHub, since GitHub does not expose a REST endpoint for social preview upload.
