# Validation record

Date: 2026-11-11 (America/Fortaleza). Validation used Python 3.12.10 on Windows. No live target requests, scanner executions, external writes or DSH configuration changes were performed.

## Verified locally

- `python scripts/self_test.py`: **24 acceptance tests passed** using synthetic local fixtures and temporary SQLite databases, including the v2 layer (`M####` IDs, corpus paging, cross-layer pair accounting) and legacy-ledger extension.
- `python scripts/verify_corpus.py`: **9 source files, 3,348,971 source bytes, 2,000 unique IDs in two corpora (`original` 001–1000 and `methods-v2` M0001–M1000), 2,000 exact source ranges and 20,019 labeled fields** verified, with both field schemas enforced. Every source hash and the catalog hash match their manifest, and a corpus declared without a verification rule fails the check instead of being silently skipped.
- The skill-creator `quick_validate.py` check: **Skill is valid!** The bundle uses only the portable required `name` and `description` frontmatter fields.

Acceptance checks cover first-success continuation, full baseline creation, new-context revalidation, idempotent discovery, URL/origin exclusions, incomplete errors and blockers, required evidence, altered evidence, missing obligations, procedural/technical separation, ordered pairs, component controls, combination and chain-length caps, deferred work, frontier review, persistence and CLI incomplete-status exit codes. An all-excluded synthetic fixture closes only after every obligation has an evidenced disposition and a frontier review; this validates accounting, not live test execution.

## Compatibility evidence

The [official DSH skills documentation](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/subsystems/skills.md) was retrieved on the validation date. The local DSH filesystem-provider source and documentation were also inspected for `SKILL.md`, kebab-case identity, direct-child discovery and the project/user DSH skill roots. The package does not depend on DSH-specific executable APIs; its helper uses the Python standard library.

## Not established by these checks

- Installation, discovery or loading in the user's active DSH session. The package remains a local deliverable, with installation instructions in `USAGE.md`.
- Autonomous agent compliance over a live or long-running assessment. An independent delegated pressure-test was attempted, but the model provider rejected that request and returned no behavioral evaluation. Local deterministic acceptance checks do not replace this missing evaluation.
- The truth or current validity of the 2,000 supplied technical claims (1000 X-sourced tips and 1000 v2 methods), bounty eligibility or their applicability to a future target. All source material is retained as supplied reference data.
- Live vulnerabilities, exploitability, scope authorization, rate limiting or network safety. The helper does not send traffic or enforce other tools' behavior. Acting agents must enforce the actual campaign envelope and semantically inspect evidence.
- Mathematical exhaustion of unknown surfaces, payloads or unbounded chains. Coverage is defined in `SKILL.md` and `references/workflow.md` and remains partial whenever obligations or deferred candidates are unresolved.

## Files delivered

- `SKILL.md`: agent entrypoint and coverage contract.
- `USAGE.md`: DSH installation and invocation.
- `assets/campaign.example.json`: deliberately unapproved draft campaign envelope.
- `references/workflow.md` and `references/ledger.md`: execution, branching, combination, resumption and command contracts.
- `references/catalog.json`, `references/corpus-manifest.json` and nine `references/sources/*.md` files: complete supplied corpus (both layers) and provenance.
- `scripts/hunt_ledger.py`, `scripts/self_test.py`, `scripts/verify_corpus.py`: offline helper and reproducible local checks.
- `VALIDATION.md`: this record.
