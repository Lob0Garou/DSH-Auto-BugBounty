---
name: bug-bounty-target-radar
description: >
  Chooses WHICH bug bounty program deserves the next hunting block, before any
  scope capture. Joins four public sources — bug-bounty-roi, bounty-watch,
  bbscope and HuntDeck — into one ranked shortlist with kill reasons, and
  surfaces recent scope additions. Use when the operator asks "what should I
  hunt next", "find me a target", "which program is worth it", "anything new on
  the platforms", or when a session opens with no target chosen. Do NOT use once
  a target is chosen (bug-hunt-engine), to judge a finding
  (bug-bounty-submission), or to run an engagement (bug-hunt-engine).
---

# Target Radar — pick the program, not the bug

> **Shared doctrine:** `bugbounty-ops/docs/DOCTRINE.md`.

## Runtime — `dsh` e `Pi`

| | `dsh` | `Pi` |
|---|---|---|
| shell | `pwsh` | `bash` |
| raiz do repo | `C:\Users\Yuri\Desktop\Yuri\deepseek-harness` | `/c/Users/Yuri/Desktop/Yuri/deepseek-harness` |
| delegação | `subagent`, `subagent_fork` | série |
| browser | `hb_*` 3-tier: `background` (`9229`) / `isolated` (A/B) → `logged_in` (extensão `37086`, zero popup) → `new_browser` (`9230`); proibido `--auto-connect` / `9222` | `agent-browser --session <nome>` headless (proibido `--auto-connect` / `9222`) |
| busca web | `web_search` / `web_fetch` | `google_search` |

## Routing & Handoff Boundary

Trigger only when no target is chosen, the operator asks to compare programs, or the engine requests a target recommendation. Do not run for an existing engagement, proven finding, generic research, or code audit. Read past lessons and dead ends before recommending a revisit and state what changed. Do not send target requests during selection.

For new engagements, artifacts live under `bugbounty-ops/esteira/engagements/<slug>/`. Use `bugbounty-ops/lib/engagement-paths.mjs` to resolve historical paths. Nested legacy skills are reference-only; the four flow entry points (`bug-bounty-target-radar`, `bug-hunt-engine`, `bug-bounty-swarm`, `bug-bounty-submission`) plus the five official satellites (`bug-bounty-autopilot`, `target-intel`, `neon-force`, `artex-evidence-review`, `strix-pentest`) share `bugbounty-ops/docs/DOCTRINE.md`.

## Sources & Core Commands

| Source | Question it answers | Blind spot |
|---|---|---|
| `sw33tLie/bbscope` | Live, authoritative scope | Economics |
| `TommyClawd/bug-bounty-roi` | Payout per competition | Outside HackerOne + Bugcrowd |
| `abdulsalam-create/bounty-watch` | Freshness + scope lists + change feed | Redacted Bugcrowd scope |
| `huntdeck.io` API | Weekly cross-platform changes + new wildcards | Demo sees public only; `/api/v1/*` uses Cloudflare for scripts (use Chrome) |

Run from `deepseek-harness` root:

```bash
node bugbounty-ops/radar.mjs doctor          # source availability + cache age
node bugbounty-ops/radar.mjs list            # ranked shortlist (flags: --platform h1,bc,it,ywh --min-avg 500 --max-participants 100 --econ-only --limit N --explain --json)
node bugbounty-ops/radar.mjs new --days 14   # fresh scope additions (the decaying edge)
node bugbounty-ops/radar.mjs show <key>      # full record
node bugbounty-ops/radar.mjs resolve <nome>  # dry-run gate, history & regime check (use --revisit only with new evidence)
```

## Thesis: Ranking Is the Wrong Primitive

Public rankings send every hunter to the same top rows. The real edge comes from:
1. **Filters others skip:** prose scope, redacted Bugcrowd programs, mobile-only assets, Intigriti/YesWeHack (missing from ROI).
2. **The change feed (`new`):** assets added days ago decay fast — `list` orders the menu, `new` is the edge.
3. **Under-enumerated assets:** non-marketing hosts inside the scope list.

Read the `WHY` column, not `SCORE`. `SCORE` is ordinal (0–100 relative to run top), never money or expected value. `~$275` / `?` mark median priors (20% discounted), not measured values.

## Formula & Hard Kills

`pay^0.85 × triage × freshness × maturity × guardrails × surface / √(hunters+1)` (weights in `W` at the top of `radar.mjs`).
- `maturity = 1 / (1 + resolved/400)^0.3` captures how picked-over the program already is.
- Guardrails discount avg `< $300` and headline max (`avg < $500` with `max > 10× avg`).

Hard kills printed in `KILLED:`: `no-bounty`, `paused`, `no-scope`, `saturated` (`>= 400` participants **and** `>= 150` resolved), `shallow-surface` (depth `< 0.15`, `<= 2` assets), `no-economics` (`--econ-only`), `avg<N` / `participants>N`, `closed-engagement` (local `CLOSED.md`), and account-regime barriers (`mbb-cap-exhausted`, `submission-cost>N`, `signal-gate`, `kyc-required`).
Not killed: **MANUAL REVIEW** (prose scope — open the page) and **REDACTED** (Bugcrowd — poll with `bbscope`).

**Three traps the score misses:**
1. **Duplicate storm:** brand-new big-brand program with 0 resolved — check `reports_received_last_90_days`.
2. **Headline max:** compare `AVG` vs `MAX`; 1:20 ratio means high payouts are rare.
3. **Ambiguous "few hunters":** new + wildcard + few = good; old + flat + few = bad.

## Identity & Account-Regime Criterion

A single profile boolean drops more methods than any score:
- `public_registration: true` → unlocks IDOR/BOLA.
- `test_account_supplied: true` → multi-identity solved by program.
- `kyc_required: true` (without test account) → read-only/public profile (Perfil B), not A×B hunting.
- Unknown flags stay `null` (never penalized as `false`).

Before recommending a target, run `node bugbounty-ops/radar.mjs resolve <candidato>` (without `--exec`) on the top-3 candidates, checking `bugbounty-ops/account-profile.json` and local memory (`bugbounty-ops/motor/memory/lessons.jsonl`, `winners.jsonl`, `CLOSED.md`).

Persist the regime into `scope.json` right after capture (indeterminate counts as `restrictive: true`):
```bash
node bugbounty-ops/tools/scope-meta.mjs --scope <scopeDir>/scope.json --restrictive <true|false>
```

## Program Identity & Scope Status

Record platform, stable program ID, canonical policy URL, source, and observation time. Label inputs as `observed`, `estimated`, or `unavailable`; mark scope as `pending`, `captured`, `expired`, or `unavailable`. Confirm ambiguous identities with the operator before selecting. Cached, ambiguous, or incomplete records never authorize external traffic.

## HuntDeck Weekly Ritual & `bbscope` Upgrade

Use real Chrome when Cloudflare challenges scripts on `/api/v1/*`:
```text
GET /api/v1/board
GET /api/v1/changes?since=7d&kind=scope_added,program_added,rewards_changed&bounty=1
GET /api/v1/targets?kind=wildcards&bounty=1&sort=best&format=json
GET /api/v1/programs/{platform}/{handle}
```
Decision rule: *HuntDeck nominates, radar density tie-breaks.* (HuntDeck covers H1/BC/IT/YWH; keep `hp` source for HackenProof.)

Optional `bbscope` v2 (private programs, real Bugcrowd scope, wildcard DB):
```bash
docker run --rm -v ~/.bbscope.yaml:/root/.bbscope.yaml ghcr.io/sw33tlie/bbscope:latest poll bc --public-only -b -o tu
```

## Handoff (`target.json`)

```bash
node bugbounty-ops/radar.mjs resolve <nome> --exec
```
Writes `bugbounty-ops/esteira/engagements/<slug>/target.json` (or resolved existing dir), runs `scope-first.mjs`, enriches `focus_assets` / `identity_hints`, and runs `ctl.mjs ingest` (pass `--no-ingest` only for offline inspection).
Exit codes: `3` ambiguous · `4` not in index (use `scope-first.mjs`) · `5` dead program rejected by guardrail.

Then `bug-hunt-engine` owns F2–F7. `SCOPE.md` is the authoritative record; `WHY` is only a hypothesis.

## Blind Spots & Anti-Patterns

- ROI covers H1 + BC only — do not compare Intigriti/YesWeHack scores directly against H1.
- Run `doctor` first (ROI TTL 24h, bounty-watch TTL 2h); never pick from stale caches.
- Never quote `SCORE` or `HuntScore` as expected value, hunt #1 blindly, skip `new`, or assume `MANUAL REVIEW` scope without opening the page.
