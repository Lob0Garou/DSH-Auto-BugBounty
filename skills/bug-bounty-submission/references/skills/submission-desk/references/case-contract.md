# Case and CLI contract

CLI: `C:/Users/Yuri/Desktop/Yuri/deepseek-harness/bugbounty-ops/tools/submission-desk/desk.mjs`.
Commands take explicit absolute paths; no default engagement or program. All data records are JSON. Existing YAML manifests remain read-only sources; map them into the JSON contract while preserving claim IDs and references. Never copy secret values into chat to perform the mapping.

```text
node <desk.mjs> import --engagement <absolute-dir> --platform hackerone --program-url https://hackerone.com/example --finding F-1 --input <absolute-input.json>
node <desk.mjs> audit --case <absolute-case-dir>
node <desk.mjs> triage-check --case <absolute-case-dir>
node <desk.mjs> revise --case <absolute-case-dir> --input <absolute-corrected-input.json>
node <desk.mjs> package --case <absolute-case-dir>
node <desk.mjs> status --case <absolute-case-dir>
node <desk.mjs> review --case <absolute-case-dir> --input <absolute-review.json>
node <desk.mjs> form-check --case <absolute-case-dir> --input <absolute-readback.json>
node <desk.mjs> confirm-submitted --case <absolute-case-dir> --input <absolute-confirmation.json>
```

`--revision 0001` selects an existing revision for inspection/records. Exit 0: command/check passed; 1: failed or required-unverified check; 2: invalid input or file/tool failure. `status`, `audit` and `triage-check` are read-only. `form-check` without `--input` only checks an already recorded observation. No command opens a browser, sends a request, or clicks Submit. Supported `--platform` values: `hackerone`, `bugcrowd`, `intigriti`, `yeswehack`.

Case location: `<engagement>/submission-desk/<finding-id>/case.json`; numbered `revisions/0001/revision.json` are never replaced. Revisions store the supplied input. A package is created once per revision. Corrections use `revise`, then package and review the new revision. Review/form record histories and events remain available locally.

Input structure:

```json
{
  "authorContext": "actual-author-context-id",
  "discovererContext": "actual-discoverer-context-id",
  "rootCause": "A precise statement to be checked",
  "sourceRoots": ["C:/explicit/source-root"],
  "sources": [
    {"id":"receipt","path":"C:/explicit/source-root/response.json","kind":"evidence"},
    {"id":"scope","path":"C:/explicit/source-root/scope.json","kind":"scope"},
    {"id":"policy","path":"C:/explicit/source-root/policy.md","kind":"policy"}
  ],
  "claims": [{"id":"C1","text":"The literal observation","status":"demonstrated","runIds":["run-1"],"actors":["A"],"environment":"version/configuration","evidence":[{"source":"receipt","pointer":"/status","expected":200}],"controls":["negative control reference"],"limits":["What this run did not demonstrate"]}],
  "observations": [{"id":"O1","runId":"run-1","actor":"A","kind":"response","outcome":"success","source":"receipt"}],
  "fields": {"title":{"value":"Proposed title","claimIds":["C1"]}},
  "checks": [],
  "semanticChecks": [],
  "attachments": [{"source":"receipt","path":"receipts/response.json"}]
}
```

Complete `fields` with title, description, impact, asset, weakness and severity, plus any additional required live fields. Each is `{value, claimIds}`. The text is authored by the preparing agent; the tool does not generate claims from arbitrary prose. Weakness/severity may state a program-accepted value or an explicitly reviewed unclassified choice only if the live form allows it.

Field prose is triager-facing only. Keep scope/elegibility and prior-art reasoning, `defensibleFloor`/alternative dispositions, `triageGate` counterarguments, claims limits, audits, reviews and author/agent context in the revision/case; never paste them into `fields` or attachments. Do not include AI-authorship/process language (AI-generated/AI-assisted, LLM, model, prompt, agent, GenAI, tool names, generation logs), gate/review jargon, or `prior-art-check`, `desk-*`, `quality-gate`, `neon-*`, `review-handoff`, `case.json`, `revision.json`, `scope.json`, internal notes or prompts/chat logs in the platform bundle. `triage:triager-facing-text` and `triage:attachment-hygiene` enforce this; mitigation facts remain and must be defeated by primary evidence, not hidden or conceded.

Claim statuses: `demonstrated`, `partially demonstrated`, `plausible`, `hypothetical`, `contradicted`. Exclude hypothetical/contradicted claims from report facts. Partial/plausible claims must be clearly qualified in prose and independently checked. Evidence accepts a source plus JSON `pointer`/`expected`, or one-based inclusive `lines: [start,end]`/`expected`. Source-only references establish file presence, not correctness of a statement.

Observation kinds describe the measured action, e.g. `cookie-read` or `registration`; outcome is `success`, `failure` or `discarded`. A claim can require `requiredObservationKind` with `observationIds`. Chains declare `{id, observations:[ordered IDs], relationships:[actor/object links]}`; complete-chain proof requires one run. Separate cross-run observations rather than guessing continuity.

Checks: `{id,kind:'count',inputs:[observation IDs],expected:number}`; `{id,kind:'time-delta',inputs:[start,end],unit:'seconds'|'milliseconds',expected:number,tolerance:number}`; `{id,kind:'cvss',version:'3.1',vector:'CVSS:3.1/...',score:number}`; `{id,kind:'raw-http',sources:[source IDs]}` (verifies wire HTTP lines or full JSON wire exchange rather than summary-only JSON); `{id,kind:'differential',attackSource,controlSource,stripPayloads:[...],minDivergence:0.05}` (verifies 2xx attack vs denied control or post-strip body divergence); `{id,kind:'poc-hash-chain',source,expectedExitCode:0,requireReplayMatch:true}` (verifies SHA-256 `chain.jsonl`/`manifest.json` integrity and `MATCH` replay). Only CVSS 3.1 base metrics are implemented. Other versions/metrics require independent verification and are not silently passed.

Optional `triageGate` consumed by `triage-check`: `{strongestCounterargument, counterargumentResolution, umbrellaOverride, duplicateRiskAccepted, differential}`. Text-like attachments including `.eml` and `.http` are sanitized as text in derived package copies (`package.mjs`).

Semantic categories: `scope`, `controls-chain`, `documentation-prior-art`, `impact-severity`, `claim-report`, `sanitization`, `reproducibility`, `form-conformance`. Each record has `{category,status:'pass'|'fail'|'unverified',evidence:[source references]}`. Populate from actual checks, not template defaults. A required unverified category blocks approval.

Readiness requires **two distinct independent APPROVED reviews on the exact current digest**. The current `review.json` is the latest record; previous reviews remain in `history/`. Both records must have a separate `reviewerContext`, all eight categories passing with evidence, independent reproduction passing, and no open issues. A single approval leaves `review:dual-approval` blocked, and the promotion cache rejects a single-approval summary.

The scope source is a normalized JSON snapshot with `programUrl`, `capturedAt` and relevant policy/asset content; retain the original capture as an additional source if conversion is necessary. Only its top-level `capturedAt` is excluded from the semantic hash, so equivalent refreshes do not invalidate approval. Other bound content changes do. Scope freshness requires capture within 24 hours, never future-dated.

Optional `inspections`: `{digest,status:'pass',reviewerContext,evidence}` for the exact binary attachment bytes. Optional `pseudonyms`: `{value,label}` local replacement rules; keep originals/local maps out of attachments. Automatic secret labels preserve equality/difference, but do not prove account identity. Review the derived records against originals. Pattern scans do not prove sanitization: each reviewer must audit residual real identifiers (license serial/hash, account and object IDs, tenant labels, paths, internal hosts/IPs) and record which non-secret technical IDs remain and why; a real serial/hash, live credential/session or third-party PII is a failure.

`requirements` is the observed live form contract described in form-operation.md. If it requires executable PoC, add `pocVerification:{status:'pass',negativeControl:'pass',version,environment,evidence:[source references]}` based on real separately authorized local execution. No execution is triggered by this record.
