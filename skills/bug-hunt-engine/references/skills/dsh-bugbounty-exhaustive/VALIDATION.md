# Validation record

Date: 2027-01-02 (America/Fortaleza). Validation run on Python 3.12 on Windows (git checkout with `core.autocrlf=true`). No live target requests, scanner executions, external writes or DSH configuration changes were performed.

## Verified locally

- `python scripts/self_test.py`: **22 acceptance tests passed** using synthetic local fixtures and temporary SQLite databases (`Ran 22 tests`, `OK`, exit 0), covering `methods-v2` (`M####` IDs, paging, numeric-only ID rejection, single-corpus pair accounting) and all ledger integrity invariants.
- `python scripts/verify_corpus.py`: exit 0 — **1 source file, 1,098,632 canonical source bytes, 1,000 unique IDs in `methods-v2` (`M0001`–`M1000`), 1,000 exact source ranges and 9,000 labeled fields** verified, with the exact nine-field schema enforced (no `Fontes` field, `Fontes:` block or source URL list). The source hash/size and catalog hash match `corpus-manifest.json` under canonical LF normalization, and a corpus declared without a verification rule fails the check instead of being silently skipped.
- Bundle frontmatter check: `SKILL.md` frontmatter uses only the `name` and `description` fields (`name: dsh-bugbounty-exhaustive`).
- Baseline comparison before this change: on this Windows checkout, the previous `verify_corpus.py` failed with `ValueError: Catalog hash mismatch` and `self_test.py` reported 24 errors from the same raw-byte hash check, because `core.autocrlf=true` converted LF files to CRLF. Both scripts now normalize CRLF to LF before hashing and slicing, so LF and CRLF checkouts verify identically.

Acceptance checks cover first-success continuation, full baseline creation (1,000 obligations per context), new-context revalidation, idempotent discovery, URL/origin exclusions, incomplete errors and blockers, required evidence, altered evidence, missing obligations, procedural/technical separation, ordered pairs, component controls, combination and chain-length caps, deferred work, frontier review, persistence and CLI incomplete-status exit codes. An all-excluded synthetic fixture closes only after every obligation has an evidenced disposition and a frontier review; this validates accounting, not live test execution.

## Not established by these checks

- Installation, discovery or loading in the user's active DSH session. The package remains a local deliverable, with installation instructions in `USAGE.md`.
- Autonomous agent compliance over a live or long-running assessment. Local deterministic acceptance checks do not replace a behavioral evaluation.
- The truth or current validity of the 1,000 supplied technical method descriptions, bounty eligibility or their applicability to a future target. Cards are retained as supplied reference data; external source links and author profile links (`Fontes`) were removed from this distribution and were not independently verified.
- Live vulnerabilities, exploitability, scope authorization, rate limiting or network safety. The helper does not send traffic or enforce other tools' behavior. Acting agents must enforce the actual campaign envelope and semantically inspect evidence.
- Mathematical exhaustion of unknown surfaces, payloads or unbounded chains. Coverage is defined in `SKILL.md` and `references/workflow.md` and remains partial whenever obligations or deferred candidates are unresolved.

## Files delivered

- `SKILL.md`: agent entrypoint and coverage contract.
- `USAGE.md`: DSH installation and invocation.
- `assets/campaign.example.json`: deliberately unapproved draft campaign envelope.
- `references/workflow.md` and `references/ledger.md`: execution, branching, combination, resumption and command contracts.
- `references/catalog.json`, `references/corpus-manifest.json` and `references/sources/1000-metodos-bug-bounty-v2.md`: complete `methods-v2` corpus (1,000 method cards, nine mechanism fields each, external links and profiles stripped) and provenance.
- `scripts/hunt_ledger.py`, `scripts/self_test.py`, `scripts/verify_corpus.py`: offline helper and reproducible local checks.
- `VALIDATION.md`: this record.
