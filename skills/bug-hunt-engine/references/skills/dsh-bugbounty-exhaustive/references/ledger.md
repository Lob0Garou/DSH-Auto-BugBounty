# Offline ledger interface

Python 3.10+ standard library only. This helper does not run network requests, scanners, shell payloads or vulnerability tests. All command input files are JSON data. Use one campaign directory per assessment and one writer at a time. SQLite transactions retain results and append-only event records.

Resolve `scripts/hunt_ledger.py` relative to the loaded skill, then use its absolute path. Examples below use `$ledger`, `$db` and `$run` PowerShell variables for those paths. On other systems use equivalent shell variables and quoting.

## Start and retrieve cards

```powershell
$skill = 'C:\path\to\dsh-bugbounty-exhaustive'
$ledger = Join-Path $skill 'scripts\hunt_ledger.py'
$run = 'C:\path\to\engagements\authorized-campaign'
$db = Join-Path $run 'campaign.sqlite'
python $ledger cards --offset 0 --limit 10 --full
python $ledger cards --id M0643 --full
python $ledger init --db $db --config (Join-Path $run 'campaign.json')
```

Copy the example configuration into the campaign directory, fill it from actual authorization/program rules, and review it before active traffic. `init` requires a nonempty campaign label, authorization reference, exact allowed origins and positive ledger caps. It refuses an existing database. **These structural checks do not verify the authorization's substance.** The agent must inspect the actual policy and permission, not merely populate a label.

`cards` without `--full` returns discovery metadata only. With `--full` it includes every field and the card body. Read bounded pages and advance the offset through all 1,000 records. IDs are `M0001` through `M1000` (`--id` accepts case-insensitive `M####`, for example `m0001`; numeric-only IDs such as `1` are rejected). `--corpus methods-v2` is accepted as a filter. The helper checks catalog integrity against the manifest (normalizing CRLF/LF so Windows and Unix checkouts behave the same) and binds a campaign to the catalog hash.

Campaigns created against an older catalog hash are refused with an error; start a new campaign database with `init` against the current catalog instead of modifying an old database in place.

## Add an observed context

Example `surface.json`:

```json
{
  "url": "https://app.example.test/api/items",
  "context": {
    "action": "read",
    "role": "controlled-member-a",
    "tenant_relation": "own-tenant",
    "object_type": "synthetic-item",
    "lifecycle": "active",
    "version": "observed-v1"
  },
  "reason": "Observed API action from the authorized test application"
}
```

```powershell
python $ledger surface --db $db --file (Join-Path $run 'surface.json')
python $ledger next --db $db --layer baseline --limit 10
```

The returned `s-...` ID identifies the exact URL/context pair. Repeating that pair is idempotent. A new context creates another full set of 1,000 pending obligations, one per catalog ID. For a child include `"parent": "s-<returned-parent-id>"`. Record the evidence of discovery in the campaign evidence/checkpoint and its pointer in `reason`; the helper does not discover endpoints.

Only exact configured HTTP(S) origins are accepted. Basic excluded-path and URL checks are included. They do not enforce network egress, DNS ownership, redirect destinations, program operation permissions or every possible URL normalization. Perform those checks with the request tooling. Use canonical URLs without credentials or fragments; never put secrets in URL queries or context labels.

## Assess one obligation

Save the actual task ID returned by `next`, for example `s-...:M0025`, in `assessment.json`:

```json
{
  "task_id": "s-REPLACE:M0025",
  "state": "ready",
  "kind": "test",
  "reason": "The controlled object and second controlled identity satisfy this card's prerequisites",
  "oracle": "Only the owning controlled identity can read its synthetic object",
  "prerequisites": "Valid sessions for both controlled accounts; a known synthetic object; permitted read operation"
}
```

```powershell
python $ledger assess --db $db --file (Join-Path $run 'assessment.json')
```

`kind` is `test` or `procedure`; mixed candidates must be `test`. `state` is:

| Assessment | Meaning | Required evidence |
|---|---|---|
| `ready` | Applicable, with an oracle defined before execution | `oracle`, `prerequisites`, individual rationale |
| `not_applicable` | Proven absence of a prerequisite in this context, or explicit exclusion | Reason and nonempty `evidence` paths |
| `blocked` | Prerequisite, source clarity, permission, tool, account or permitted capability unavailable | Specific reason and next recovery action in that reason |

For `not_applicable`, include `"evidence": ["evidence/technology-and-scope.txt"]`. No mass assessment command exists. Reading a category or failing to discover a feature is not enough. For a mixed `ready` assessment, also supply `hypothesis` and `compatibility` explaining the causal relationship. Use the full card records, not only their titles.

Assessing again reopens the obligation, clears its current result and invalidates the surface review. Previous assessments/results remain in `events` with artifact hashes. Prefer a new versioned surface when the application context changed; reopening is for a retry or correction on the same context.

## Record an actual result

Store redacted evidence **inside the campaign directory**. Paths in JSON are relative to the database's parent. A bundle may contain several observations and control sections; document which is which. The helper hashes the files, rejects outside paths and verifies hashes during `status`.

Example shape, to fill only after an actual test:

```json
{
  "task_id": "s-REPLACE:M0025",
  "state": "not_reproduced",
  "reason": "The observed server-side boundary held for every enumerated permitted variant",
  "observed": "Controlled account B was denied access while controlled owner A could read the synthetic object",
  "evidence": ["evidence/M0025-owner.txt", "evidence/M0025-nonowner.txt"],
  "controls": {
    "baseline": "evidence/M0025-owner.txt",
    "negative": "evidence/M0025-nonowner.txt"
  },
  "reproduced": false
}
```

```powershell
python $ledger record --db $db --file (Join-Path $run 'result.json')
```

The obligation must be `ready` before recording.

| Result | Meaning |
|---|---|
| `confirmed` | Meaningful boundary violation reproduced with baseline/negative control and minimal proof |
| `not_reproduced` | Valid execution and controls, with no violation observed in the enumerated variants |
| `inconclusive` | Execution attempted but observation cannot support a positive or negative conclusion |
| `documented` | Procedural obligation completed, with evidence; unavailable to technical checks |

All results require `reason`, `observed` and at least one artifact. Confirmed/negative technical results require baseline and negative-control paths among their evidence. Confirmation also requires `reproduced: true`. These are required attestations, not automated validation of their truth.

Mixed technical results additionally require `methods` to match the task's exact ordered ID list and `controls.component_1`, `controls.component_2`, etc., referencing the individually tested component evidence. Confirm the whole chain separately. Preserve applicable subcheck/variant coverage in the evidence bundle; the helper does not infer it from a single result.

The helper cannot tell whether a log contains a 429, a real control, a false claim or fabricated proof. The acting agent must apply the semantic evidence rules. Changed/deleted evidence makes structural closure fail.

## Expand and review combinations

```powershell
python $ledger pairs --db $db --surface 's-REPLACE'
python $ledger next --db $db --layer mixed --limit 10
```

`pairs` considers every ordered pair of assessed, applicable technical baseline IDs. Existing pairs are idempotent. Blocked/unassessed/non-applicable methods do not enter the current universe; their baseline states keep coverage incomplete. When they become applicable, repeat `pairs`. Applicable negative single-method outcomes remain in the universe.

Each candidate starts pending; it must receive a causal compatibility assessment before execution or an evidenced non-applicability disposition. It cannot be relabeled as a procedure. The maximum number of materialized mixed tasks is global to the campaign; missing ordered pairs remain visible in `status` (`unmaterialized_ordered_pairs` and `ordered_pair_coverage`), even after the cap is reached.

For a causally supported longer chain, save `mix.json`:

```json
{
  "surface_id": "s-REPLACE",
  "methods": ["M0012", "M0025", "M0032"],
  "hypothesis": "Replace with a concrete hypothesis supported by observations on controlled resources",
  "preconditions": "Replace with the actual compatible data flow and permission requirements",
  "oracle": "Replace with the observable property that proves or falsifies the complete chain"
}
```

```powershell
python $ledger mix --db $db --file (Join-Path $run 'mix.json')
```

The IDs above only illustrate the schema; they do not assert compatibility. Every component must already be an applicable technical method on that surface. Method order is part of identity. Different security contexts need separate surfaces; enumerate variants within a task's evidence rather than silently replacing its hypothesis.

If a chain or new surface exceeds a resource/length cap, the helper saves a deferred-candidate event and refuses to add it. Pair expansion instead reports its unmaterialized-pair count. Neither path can close successfully while that work is outstanding.

To resume an operational cap already authorized for increase, use `limits` with a JSON file containing `reason` and `limits` with increased existing integer caps. It cannot reduce caps or change scope. Resource changes do not authorize extra actions. Then retry the candidate. Inspect `events` to locate deferred event sequence numbers. Mark a deferred candidate resolved using `resolve-deferred` with `event_seq`, `reason`, `evidence`, and `disposition: "materialized"` after adding it, or `disposition: "not_applicable"` with individual evidence. No blanket dismissal is allowed.

## Review frontier, status, export and resume

After completing a surface's work, write `review.json`:

```json
{
  "surface_id": "s-REPLACE",
  "reason": "Describe the actual reviewed frontier and evidence",
  "branch_review": "Describe new endpoints, roles, states and their child surface IDs, or evidence for no new context",
  "higher_order_review": "Describe causal extensions added as mixed tasks, or why no further causal edges remain",
  "evidence": ["evidence/frontier-review.md"]
}
```

```powershell
python $ledger review --db $db --file (Join-Path $run 'review.json')
python $ledger status --db $db
python $ledger export --db $db
python $ledger events --db $db
```

`status` returns exit code **0** only for structural closure, **2** for incomplete coverage, **1** for an error. New assessments/results, newly added combinations and child contexts invalidate relevant surface reviews. Review is a required, evidenced agent attestation; it does not perform discovery itself.

In `status`, `corpus_coverage` reports `methods-v2` baseline counts (`expected`, `total`, `states`, `completed_technical_tests`, `documented_procedures`, `excluded`), and `ordered_pair_coverage` reports `expected` and `materialized` ordered pairs across all applicable technical IDs.

`export` returns all tasks, optionally filtered by `--surface` and `--layer` (`--corpus methods-v2` is also accepted). `events` includes attempt history and deferred candidates. `next` retrieves pending/ready tasks in FIFO creation order with the same optional filters; it does not retry blocked/inconclusive work automatically. Reassess that work when its prerequisites change.

Persist `runtime.json`, `checkpoint.md`, findings, cleanup obligations and redacted evidence beside the database. Close the process before making a SQLite backup; no automatic migration is provided. Resume the same database with the same catalog after checking live permissions and sessions. Always apply the semantic completion gate in [workflow.md](workflow.md).
