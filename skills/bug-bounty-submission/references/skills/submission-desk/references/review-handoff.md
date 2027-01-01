# Independent exact-revision review

Run the available `bug-bounty-pre-submission-gate` in a fresh context distinct from the discoverer and report author. Two distinct independent APPROVED reviews on the exact current digest are required; this review is one of them. Give it the case directory, current revision ID and digest from `status`, normalized manifest, exact field values, actual extracted bundle inventory, original evidence pointers and consolidated issues. Summaries from earlier agents are not evidence. Do not tell the reviewer to defend the chosen priority or assume the author's fixes passed.

Ask it to audit all independent dimensions, report every discovered discrepancy, and distinguish failed from unverified checks. It must compare actor/run relationships, platform rules, claimed effect, reproduction, prior art, supported severity and final package content. Do not broaden target authorization. Missing required reproduction means HOLD.

The reviewer must also audit triager-facing text and attachment selection: run `node bugbounty-ops/tools/submission-desk/triager-ammo-scan.mjs --file <report.md> --fail-on high` (or the report fields in the exact revision) and require high=0 with medium findings reviewed; require `triage:triager-facing-text` and `triage:attachment-hygiene` to pass in `triage-check`; inspect that the selected attachments contain only PoCs, raw receipts and target source excerpts. Flag any scope/elegibility or prior-art note, proposed priority/defensible floor or alternative disposition, "Gate N worked as designed"/"intended design" concession, list of non-claimed impacts without a reproduction role, gate/audit/review jargon, AI-authorship/process language (AI-generated/AI-assisted, LLM, model, prompt, agent, GenAI, tool names, generation logs), or internal artifact (`prior-art-check`, `desk-*`, `quality-gate`, `neon-*`, `review-handoff`, `case.json`, `revision.json`, `scope.json`, internal notes, prompts/chat logs) in report text or attachments. The strongest counterargument is resolved in the case/gate; it must not be reproduced as a concession section in the external report. Mitigation details must remain and be defeated by primary evidence, never hidden. A material reproduction limitation is written positively; non-material residuals stay internal.

Audit sanitization against the originals as a separate deliverable, not just the package scanner: no real license serial/hash, live token/cookie/session, third-party PII, local path, internal host/IP or unnecessary real account/object identifier may remain in report fields or attachments. List every residual technical object ID that is kept (for example installation/subscription UUIDs, tenant labels or trace IDs) and confirm it is necessary for the proof and not a credential. Pattern scanning does not prove absence; the reviewer's `sanitization` category evidence must reflect this audit. Two independent APPROVED reviews must both satisfy the category gate on the exact digest; one approval alone blocks readiness.

Reviewer output JSON for `review --input`:

```json
{
  "digest":"exact current SHA-256 from status",
  "authorContext":"actual author context",
  "reviewerContext":"actual separate reviewer context",
  "decision":"HOLD",
  "categories":[],
  "reproduction":{"status":"unverified","evidence":[]},
  "openIssues":["stable issue IDs and required actions"],
  "evidence":[]
}
```

Populate every category listed in case-contract.md with status and primary evidence references. APPROVED requires all categories passed, required independent reproduction passed, no open issues, the exact current digest, and separate author/reviewer contexts. Valid decisions: APPROVED, APPROVED WITH CORRECTIONS, HOLD, REJECTED. Only the first permits form preparation.

These records document actual review; they are not cryptographic authentication of reviewer identity. Never fabricate reviewer IDs or PASS attestations to satisfy the CLI. If no separate reviewer is available, preserve HOLD.

Submission Desk integrates the corrections. Review a resulting new revision whenever bound content changes. Keep prior decisions as history. The operator approves the final submission through their own click; package review does not authorize that click by an agent.
