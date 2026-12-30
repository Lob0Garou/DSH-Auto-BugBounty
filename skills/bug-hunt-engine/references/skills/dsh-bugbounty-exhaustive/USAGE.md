# DSH package usage

This is a portable skill bundle, not an installed plugin or a standalone scanner. It includes both corpus layers — 1000 original tip cards and 1000 v2 method cards — their original files, an offline coverage ledger and resumable campaign instructions. No target has been assessed while building this package.

## Install in an existing DSH environment

Copy the entire `dsh-bugbounty-exhaustive` directory, including `SKILL.md`, `scripts`, `assets` and `references`, as one direct child of either:

- `<projectRoot>/.dsh/skills/dsh-bugbounty-exhaustive/` for that project; or
- `<dshHome>/skills/dsh-bugbounty-exhaustive/` for user-level discovery.

The standard DSH home is `~/.dsh`, subject to the environment's configured DSH home. Prefer the project root used by the actual DSH session. Do not nest the bundle under an extra category/ZIP directory. If a bundle with the same name already exists, compare and back it up before replacing it.

These discovery roots and direct-child `SKILL.md` format follow the [official DSH skills documentation](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/subsystems/skills.md), consulted on 2026-11-11, and the locally inspected filesystem provider. Installed runtime discovery has not been exercised by this package's offline checks. Confirm the skill appears in your DSH skill catalog; reload the session if needed. Environment-specific configuration may override the provider roots.

## Invoke

Select the skill in DSH, or instruct the agent in plain language:

> Use the dsh-bugbounty-exhaustive skill for this authorized target. Read the attached program scope and rules, use the existing granted authorization, and create or resume a campaign in the chosen engagement directory. Account for every ID in both corpus layers (`original` 001–1000 and `methods-v2` M0001–M1000) on every material context, continue after findings, revalidate new branches, and review all ordered pairs — including cross-layer pairs — plus causally supported longer chains. Preserve the ledger and report exact incomplete work if a limit prevents continuation.

Supply the actual target, scope/policy, authorized operations, test account labels and operating limits. A target URL alone is insufficient for every technique. The agent should prepare offline work when prerequisites are missing and continue independent permitted work. It should not repeat approvals already granted for the same bounded actions.

The draft `assets/campaign.example.json` intentionally has empty authorization/policy fields, no allowed operations and automation disabled. Review and fill it from actual permission before active tests. The helper checks only some structural fields; the acting agent must validate and enforce the complete envelope.

## Validate the local bundle

From the skill directory:

```powershell
python scripts/self_test.py
python scripts/verify_corpus.py
python scripts/hunt_ledger.py cards --id 643 --full
python scripts/hunt_ledger.py cards --id m0001 --full
python scripts/hunt_ledger.py cards --corpus methods-v2 --offset 999 --limit 1
```

Python 3.10+ is sufficient; no package installation is required. The first two commands run only local fixtures and integrity checks. They generate no target traffic. `verify_corpus.py` checks **both layers** — every ID, every source hash, every source line range and both field schemas — and fails if a declared corpus has no verification rule. See `references/ledger.md` for campaign commands.

## Understand the guarantee

The skill requires every ID of both layers to receive an individual disposition, reruns applicable technical checks in new contexts, and adds every ordered pair of applicable technical IDs — same-layer and cross-layer — as a candidate review. Meaningful longer chains grow from observed causal edges. It does not promise mathematical coverage of all payloads, unknown surfaces or infinite combinations.

Limits preserve outstanding work as partial coverage. Not-applicable and documented obligations are counted separately from executed tests. Ledger closure needs intact evidence and frontier review; actual completion also needs semantic review of scope, controls, variants, discovery and cleanup. A prompt/skill cannot guarantee indefinite agent execution after its host runtime stops. Its SQLite ledger and checkpoint enable resumption.
