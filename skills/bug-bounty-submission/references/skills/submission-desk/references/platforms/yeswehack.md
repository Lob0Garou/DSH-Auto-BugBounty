# YesWeHack profile

Use the canonical program URL under `https://yeswehack.com/programs/<slug>` (also accepted by `submission-desk` `case.mjs`). Inspect the authenticated brief when required, literal scope entries, out-of-scope rules, non-qualifying vulnerabilities, testing policy, accepted language and credit rules.

## Full brief capture and grading grid

Never rely on a truncated brief (`rulesRaw` cut at 4,000 chars hid the "No Impact" and "Testing Policy" sections in past engagements). Before drafting:

1. Read the entire scope list and check whether the tested host/app matches an active in-scope entry.
2. Read every tier row of the program's published **Reward / Impact Grid** and **Non-qualifying / No Impact** list verbatim. Map the finding's demonstrated effect to a specific payable clause in that grid, or stop if it matches a named non-qualifying behavior (e.g., username enumeration, SSRF without internal reach/response, meaningless API key leakage without measured exploitation/billing damage, concurrent requests modifying unimportant data).
3. Record account testing rules (e.g. required email aliases, custom headers like `X-Bug-Bounty`, forbidden automated scanning rates).

## Live form controls and fields

Verify live selectors and constraints in the active YesWeHack submission form before filling:

- **Title**: concise technical mechanism + location + demonstrated effect (no hype adjectives).
- **Scope / Asset**: exact asset from the program's live selector matching the tested host/component.
- **Bug Type / Weakness**: CWE / YesWeHack taxonomy category matching the root cause (not a higher-paying neighbor).
- **Severity / CVSS 3.1**: YesWeHack evaluates with CVSS 3.1 vector/base metrics plus the program's reward grid. Calculate and verify the CVSS 3.1 vector strictly from demonstrated metrics (`validateCvss` checks CVSS 3.1 arithmetic). Do not inflate `C/I/A` or `S:C` without demonstrated proof.
- **Description**: structured Markdown carrying **Summary**, **Steps to Reproduce** (numbered, copy-pasteable HTTP/curl), **Proof of Concept / Payloads & Logs** (verbatim raw request + response pairs, two-account A×B matrix if authorization), **Impact** (actor + measured figure, separated from non-claims), and **Remediation**.
- **Attachments**: sanitized receipts/bundle (`bundle.zip` or individual files if restricted by form upload rules), matching local SHA-256 digests and sizes.


## Self-only vs cross-tenant qualification (RTFS risk)

YesWeHack triagers close as **RTFS** (Read The Fine Scope, CVSS set, credits
lost) any finding whose demonstrated effect comes from the researcher acting
with their **own** key on their **own** account/subscription/customer in the
program's sandbox — wording seen on Paddle case 69994, report 998378: "you used
your own vendor API key against your own subscription; no other vendor or client
is affected and no security barrier is crossed". A self-only finding is a
qualification failure, not a report: before submitting, require a
**cross-actor effect** (two tenants/accounts where the acting principal changes
the other's state — record it as `triageGate.crossActorEffect { actors: [a,b],
observation } or observation cross-actor-effect). Without it, archive as
chain_fuel instead of spending a credit.
## Saturation and credit economics

- **Sequential report counter (`#YWH-PGM<id>-<seq>`)**: disclosed reports and program report counters indicate cumulative pressure. When a program already has hundreds of submitted reports and an older `lastUpdate`, 1-hop obvious vectors carry high duplicate probability.
- **`submission_cost` and `credit_rules`**: programs may deduct submission credits (`submission_cost > 0`, e.g., 2 credits) on filing. Closing as `duplicate` yields 0 bounty, 0 points, and **does not refund `submission_cost`**. Closing as `Not Applicable` / `Informative` damages hunter metrics/credits.
- Because duplicate or non-qualifying submissions burn real credits, escalate high-saturation / prior-art overlap findings to **`HOLD (hold-duplicate)`** unless the report documents a clear root-cause differential.

## Verification and handoff

Read back saved Title, Scope/Asset, Bug Type/CWE, CVSS 3.1 vector/score, Description exact length/slices, and completed attachment digests. Leave the final submit click to the operator, and record confirmation only after observing the live `#YWH-PGM...` report ID and URL.


