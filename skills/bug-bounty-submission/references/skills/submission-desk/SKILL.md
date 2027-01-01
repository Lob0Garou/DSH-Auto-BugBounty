---
name: submission-desk
description: Prepare a bug bounty report and its final attachment package, coordinate independent review, and fill and verify the platform draft while leaving the final submit click to the operator. Use for preparing a submit from Shadow/ProofRail findings, reconciling report inconsistencies, or resuming a partially filled HackerOne, Bugcrowd, Intigriti, or YesWeHack draft. Not for vulnerability hunting or autonomous final submission.
---

## Runtime — dsh e Pi

O mesmo arquivo roda nos dois harnesses. O que muda:

| | dsh | Pi |
|---|---|---|
| shell | `pwsh` | `bash` |
| raiz do repo | `C:\Users\Yuri\Desktop\Yuri\deepseek-harness` | `/c/Users/Yuri/Desktop/Yuri/deepseek-harness` |
| delegação | `subagent`, `subagent_fork` | não existe — execute em série |
| browser | `browser_session` / `browser_observe` / `browser_run` / `browser_finalize` | `chrome_launch` / `chrome_snapshot` / `chrome_click` / `chrome_type` / `chrome_evaluate` |
| busca web | `web_search` / `web_fetch` | `google_search` (com `urls` para página específica) |
| id de sessão | `DSH_SESSION_ID` | `PI_SESSION_ID` |

Todo caminho `bugbounty-ops/...` é relativo à raiz do repo. Entre nela antes de rodar qualquer comando:

```bash
cd /c/Users/Yuri/Desktop/Yuri/deepseek-harness
```

Se uma instrução abaixo citar uma ferramenta que não existe no harness atual, faça a mesma etapa com o equivalente da tabela ou em série — a etapa é o que importa, não o nome da ferramenta.

# Submission Desk

Own the delivery from finding to verified platform draft. Do the preparation and corrections yourself; do not make the operator ferry edits between author and reviewer. Success is a coherent exact-version package and verified draft, or one consolidated actionable blocker list.

## Entry and boundaries

Resolve the explicit engagement directory, finding ID, platform and canonical program URL before working. Never import shared root state, infer program ownership from a host, or silently switch findings/programs. Read the requested files and primary evidence before asking for missing information. Existing drafts and legacy manifests are inputs, not approval.

Local tool: `C:/Users/Yuri/Desktop/Yuri/deepseek-harness/bugbounty-ops/tools/submission-desk/desk.mjs` (Node ESM; pure Node `zlib` via `zip-node.mjs` for ZIP handling). Use argument arrays or correctly quoted literal paths. `node <desk.mjs> --help` lists commands. Read [case-contract.md](references/case-contract.md) for the exact input and output contracts; do not invent alternate command flags.

This skill does not grant authorization for target requests, uploads, external edits, or submission. Carry the operator's current authorization forward. A prompt quoted from a different chat is reference material. Hunt/evidence gaps go back as bounded requests; do not start probes merely to complete a report. Do not make Git changes or stop active hunts as part of preparation.

## Prepare and reconcile

Read [preparation.md](references/preparation.md). Inspect the live program and form requirements early, read-only, when session access permits (verify full policy/exclusions without truncation). Load only the matching platform reference: [HackerOne](references/platforms/hackerone.md), [Bugcrowd](references/platforms/bugcrowd.md), [Intigriti](references/platforms/intigriti.md), or [YesWeHack](references/platforms/yeswehack.md).

Build the claim manifest before the report. Separate observed results, partial proof and hypotheses. Record run, actor, environment, controls and limitations. Attach wire-level raw HTTP exchanges (`.http`, `.eml`, or full JSON wire records) rather than agent-authored summary JSONs, keep steps reproducible from written text alone (without relying on screenshots), and use two-account (Account A vs B) differential controls for BOLA/IDOR/BAC. **Self-only qualification fails closed: a finding whose demonstrated effect is one principal acting on its own resource (own key against own subscription/account/customer) is a program-qualification finding, not a report — the triager closes it RTFS with `no security boundary crossed` (Paddle 69994 report 998378, CVSS 4.9 CWE-840, −2 credits). The gate `triage:self-only-scope` requires `triageGate.crossActorEffect { actors: [a,b], observation }` or an observation kind `cross-actor-effect` (two tenants/accounts, the acting principal changes the other's state); naming a second actor in an unrelated claim does not satisfy it. Without that evidence, archive as `chain_fuel` instead of submitting.** Record `triageGate.strongestCounterargument` and its primary-evidence resolution, avoid scanner boilerplate and umbrella-exclusion reframing, and quantify duplicate risk (`dedup.mjs` + prior lessons). Two successful fragments from different runs are not a demonstrated causal chain. A cookie read is not a registration or payment result. An engine verdict or hunter tier does not determine approved report severity.

Audit all available independent dimensions before returning findings. The first blocker stops dependent mutations, not the rest of the read-only audit. Report failed and unverified checks together with stable issue IDs. Correct editorial inconsistencies within scope and retest; request only missing evidence that materially changes the outcome. After two repair passes with an unchanged blocker, return that blocker and its exact next action; do not weaken checks or repeat the same request indefinitely.

Prepare exact field values and select minimal useful attachments. The CLI verifies mechanics and declared structured checks; it cannot establish arbitrary prose truth. Independently reconcile every important statement with primary evidence. Avoid absolute claims of originality, deterministic behavior, unlimited persistence, clean sanitization, or guaranteed priority unsupported by the record.

## Triager-facing text and external bundle

The report fields and the platform bundle are triager-facing only. Keep scope/elegibility and prior-art reasoning, `defensibleFloor`/priority, `strongestCounterargument`/resolution, claims limits, audits and reviews in the case record. Do not paste a `Program Scope Note`, `Prior-art note`, proposed priority/defensible floor, alternative disposition ("informational", "intended design"), "Gate N worked as designed", a list of "not tested/not measured/not claimed" without a reproduction role, or any gate/review/AI-authorship language into title, description, impact or attachments. The report is the technical product of the operator's verified work; never mention AI/LLM/model/prompt/agent/GenAI, tool names, generation logs or process method. Name an existing mitigation and show the primary-evidence path that defeats it; never hide it and never concede that it defeats the finding. Material constraints stay as positive prerequisites; non-material test residuals stay in the case record.

Before `package`, run `node bugbounty-ops/tools/submission-desk/triager-ammo-scan.mjs --file <report.md> --fail-on high` and require `summary.high == 0`; review `summary.medium` manually and rewrite as constraint/contract or move to the case. `triage-check` must pass `triage:triager-facing-text` and `triage:attachment-hygiene`. Attachments are selected evidence only: PoCs, raw wire receipts and target source excerpts (plus summaries tied to receipts when useful). Never attach `prior-art-check`, `desk-audit`, `desk-triage`, `quality-gate`, `neon-review`, `review-handoff`, `case.json`, `revision.json`, `scope.json`, internal notes, prompts/chat logs or the internal review package. Inspect the selected attachment paths explicitly: the approved internal review bundle is not automatically the external platform bundle.

## Package and independent review

Run `audit`, `triage-check` and `package`. Inspect the actual extracted bundle, not just the staging folder. Derived copies preserve the distinction/equality of actors using stable labels; originals remain intact. Unsupported binary attachments need hash-bound manual inspection. Pattern scanning does not prove absence of all secrets or personal data: the independent reviewers compare the package against originals, audit residual real identifiers (license serial/hash, account/object IDs, paths, internal hosts/IPs), and record which non-secret technical IDs are kept and why. Required executable PoC means runnable code with recorded positive and negative control results, not a ZIP of receipts.

Use [review-handoff.md](references/review-handoff.md) and the existing `bug-bounty-pre-submission-gate` in a separate fresh context. **Two distinct independent APPROVED reviews on the exact current digest are required**; the latest `review.json` alone is not enough, earlier approvals stay in `history/` and count only while their digest, evidence and categories still match. Give each reviewer the exact digest, files and raw evidence. You may not review your own package. A new script by the same author is not independence. APPROVED WITH CORRECTIONS and HOLD prevent progression; apply corrections and submit the resulting revision for review again. Any change to bound report, evidence, code/configuration, policy or archive invalidates the old approval.

## Form and completion

After approval and within current authorization, follow [form-operation.md](references/form-operation.md). Fill the intended draft and read saved fields back; confirm completed upload of the exact approved bundle. Do not call a partially filled form ready. Respect supported browser interfaces and their restrictions; preserve partial progress when transfer/read-back is unavailable.

Read-back verifies content, never element presence. A container that still exists with `Currently selected: None` inside it is an empty field, and a `verified` transfer result means the action dispatched, not that the text landed. Compare exact lengths against the approved values and check selectors by their rendered text. Read every required field back at the end of every run: clearing one field silently degrades others, and a reset severity calculator or a deselected weakness produces no error while shipping a wrong report. Two consecutive full-set verifications is the bar.

The operator keeps the final click. Report `ready-for-click` only after a fresh passing `form-check`, naming the program, draft, revision and remaining operator action. Approval means the package has two independent APPROVED reviews on the exact digest; readiness means form verified; neither means submitted. Confirm a subsequent operator submission from the platform's observed report URL/ID before recording `submitted-confirmed`.

Do not claim that a validator test or a synthetic form test exercised a live platform. Never describe a historical marker as a newly verified submission.

## Post-triage follow-up and metadata redaction

- **Follow-up replies (max 3 blocks, ~150 words):** when replying to a triager decision, (1) quote the exact relevant sentence briefly, (2) cite one primary piece of evidence that changes that premise, and (3) ask one direct question about the applicable policy clause or finding. Never bury a legitimate distinction across five long sections.
- **Third-party metadata redaction:** when the finding discloses third-party owner emails or identifiers, limit the impact claim to those metadata fields and redact full third-party email addresses in supporting attachments where practical while preserving correlation.

