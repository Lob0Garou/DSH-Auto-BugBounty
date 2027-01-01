---
name: target-intel
description: >
  Use when starting or resuming a specific bug-bounty target and the operator asks
  "/target-intel", "inteligência do alvo", "estado do alvo", "o que já sabemos disso",
  "contexto pro modelo", "plano de investigação", or when a hunt restarts cold after
  days and must resume from the most advanced state already reached instead of from
  scratch. Reads the engagement on disk, keeps only knowledge that is relevant to that
  target, correlates class/surface/precedent, and emits a target intelligence package
  plus a sanitized context for the seat (authorized context, observed evidence,
  unvalidated hypotheses and validation goals kept apart). Do not use to choose a
  program, to run requests, to get one specialist opinion, or to write a report.
---

# target-intel — Intelligence & Context Orchestration for one target

One activation, one target. The output is not a document fetch: it is the accumulated
state of that target, a correlation over it, a package, and a prepared context.

## Position in the pipeline

| Skill | Decides |
| --- | --- |
| `bug-bounty-target-radar` | which program deserves the next block |
| **`target-intel`** | **what we already know about this one, what it means, what is next** |
| `bug-hunt-engine` | runs the requests of the engagement |
| `bug-bounty-swarm` | one bounded specialist opinion for a barrier wave |
| `bug-bounty-submission` | the report for an already proven finding |

`target-intel` sits between radar and engine. It never sends a request to the target and
never writes a submission. It reads, keeps, correlates, packages. Shared contract:
`bugbounty-ops/docs/DOCTRINE.md`.

## The principle it implements

"Cada nova execução deve partir do estado mais avançado que já alcançamos naquele alvo."

That state is already on disk, scattered across `state/angles.json`, `SUBMITS/`,
`submission-desk/_sources/receipts-*/`, `swarm/wave0-*.json`, `VULNERABILIDADES.md`,
`dsh-context.md` and `brief/*.md`. Cold-starting a hunt throws it away. This skill loads it,
cuts it to the target, and hands back a plan that begins where the last one stopped.

The live DSH vuln-board right sidebar is another on-disk source: `node bugbounty-ops/motor/hunt-window.mjs --target <slug>`
(or run inside the engagement dir) reads the GUI payload (target, scope assets, vulns by tier,
chains by status, deep-hunt cases) and writes `<engagement>/artifacts/window-context.json`.
Use it instead of asking the operator for sidebar data; when the GUI is down the same command
falls back to the `dsh-vuln-board` plugin module.

## Engine

`node bugbounty-ops/motor/intel.mjs <cmd> <slug>` — run from the repo root.

| cmd | Does | Writes (in `brief/intel/`) |
| --- | --- | --- |
| `collect` | stage 1: state of the target from disk | `<slug>-intel.json` |
| `relate` | stage 2: relevant knowledge + graph | `<slug>-graph.json`, `<slug>-graph.cypher`, knowledge cache |
| `pack` | stage 3: sanitized seat context | `<slug>-gemini-context.md`, `<slug>-context-receipt.json` |
| `brief` | stage 4: intelligence package | `<slug>-intel.md`, `<slug>-next-tests.json` |
| `update` | stage 5: fold new evidence in | `<slug>-evidence.jsonl` |
| `run` | stages 1→4 in one pass | all of the above |

Flags: `--refresh` (ignore the knowledge cache), `--aggressive` (harder wording pass),
`--ttl <hours>` (cache life, default 12), `--evidence <file>` (required by `update`),
`--out <dir>`.

Exit codes: `0` ok · `1` usage · `2` no engagement dir for that slug.

## Stage 1 — collect

Inputs read, defensively (missing file = gap, never a crash):

- `state/angles.json` → hypotheses: `angle_id`, `surface`, `class`, `hypothesis`,
  `proving_request`, `control`, `expected_discriminator`, `stop_condition`, `next_test`,
  `evidence_refs[]`, `prior_dead_ends[]`
- `SUBMITS/*.md` → proven findings, priority from the file name (`p2-…`), finding id from
  the file name (`…-f48.md` → `F-48`), `## title` / `## asset` fields, `.approval.json`
  presence. `INDEX.md`, `README.md` and `_sources.md` are tables of contents, never findings
- `VULNERABILIDADES.md`, `SUPERVISAO.md` → declared findings with `P1..P5`, parsed as
  `<id> · <severity> <qualifier> · <title>`, so the qualifier ("no registro, absorvido por
  F-48") survives as a status instead of being flattened into the title
- `submission-desk/_sources/receipts-*/` → counted `.req.txt` / `.res.txt` pairs
- `swarm/wave0-*.json` → waves and classes already covered
- `bugbounty-ops/scopes/**` → assets, tiers, `SCOPE.md`
- `dsh-context.md` → live capture freshness
- `brief/*<slug|brand>*.md` → prior seat transcripts

Every item keeps its file path. An item without a path is not evidence; it is a gap, and
`gaps[]` says so.

## Stage 2 — relate

Two jobs, both cheap enough to run on every activation (≈14 s over ~14k files).

**Relevance, not retrieval.** Terms come from the target itself — brand, host labels,
surfaces, classes, vocabulary of the proven findings and open hypotheses, stopwords
removed. Each corpus file is scored by weighted term frequency with a cap per term
(a file repeating one word 400× must not outrank a file that matches eight). Only files
above the floor survive; the top 40 are kept with two snippets each. Corpora and weights:
`_corpus-bb/research-2026` ×1.5 (harvested locally at 0 credits via `node bugbounty-ops/tools/harvest-research.mjs` + `firecrawl-local` with tag-indexed `INDEX.md`), `_corpus-bb/reports` ×1, `dicas-x` ×1.4, `bugbounty-ops/findings` ×1.6, other engagements'
`SUBMITS`/`swarm`/`state` ×1.3. Cache keyed by a hash of the term list, TTL 12 h.

**Docs-crawl & Regression Diff integration:**
- Passive target documentation crawled via `firecrawl-local` into `<engagementDir>/artifacts/docs-crawl/` (API specs, role tables, recent changelogs) feeds Onda 0A/0B and `dsh-context.md` to contrast documented permissions against live A×B behavior.
- On revisiting a target days/weeks later (or after a public fix), run `node bugbounty-ops/motor/regression-diff.mjs --target <slug>` to deterministically diff `state/snapshots/` and emit `REGRESSION.md` (prioritizing new secrets → `403/401 → 200` flips → new routes/docs → tech-stack drift).

**Graph.** Nodes: `Target`, `Host`, `Surface`, `VulnClass`, `Hypothesis`, `ProvenFinding`,
`Knowledge`, `Artifact`, `NextTest`. Edges: `EXPOSES`, `HAS_SURFACE`, `ON_HOST`,
`ON_SURFACE`, `SAME_CLASS_AS`, `SUPPORTED_BY`, `MEASURED_BY`, `PROVEN_ON`, `NEXT_TEST`,
`UNEXPLORED`. `MEASURED_BY` is the lift made visible: a hypothesis pointing at the proven
finding that sits on its surface. `ProvenFinding` nodes are keyed by `proven:F-<n>` when the
ledger gives an id, because a single ledger path as the key collapses every finding into one
hub and hides the shape. `hubs` ranks nodes by degree — the class or surface that most of the
engagement hangs on.

The graph is written locally as JSON **and** as Cypher (`<slug>-graph.cypher`). If
`NEO4J_HTTP_URL` is set (plus `NEO4J_USER`/`NEO4J_PASS` or `NEO4J_TOKEN`) the statements
are pushed to `/db/neo4j/tx/commit`; without it the run reports `neo4j: … nao configurado`
and continues. The local graph is the source of truth either way.

## Stage 3 — pack

Produces the sanitized context. Structure is fixed, because the meaning of the text
depends on which bucket a line sits in:

```
1. Contexto autorizado [A]     program, assets, rules
2. Evidencia observada [E]     each fact with its artifact path; dead ends; receipts
3. Hipoteses nao validadas [H] claim, deciding signal, proving request, control, stop
4. Objetivos de validacao [G]  what still has to be measured
5. Precedentes relevantes [E]  external docs sharing class/surface (method, not finding)
6. Lacunas                     what blocks a decision
7. Grafo                       hubs
```

Sanitization order, and it matters: absolute paths become bare file names → secrets are
cut → identity collapses to placeholders (host as a whole label, brand as a whole word,
brand compressed inside a label or file name) → the wording pass runs inside the
envelope. Each step records a count in `<slug>-context-receipt.json`, so what was removed
is auditable and reproducible.

Cut: private keys, JWTs, `Bearer` values, session/cookie values, `sk-`/`pk_`/`ghp_`/`xox*`
keys, AWS key ids, secrets in query strings, e-mail, CPF, phone. Not cut: hashes, client
ids, request ids, parameter names, header names, error strings — they are evidence, and a
redaction that eats them makes the pack useless. A phone-shaped match needs a separator
and must not sit inside a longer digit run, which is why an id inside a URL survives.

**The honesty gate.** A line may be stated as fact only when it carries an artifact ref
(`artefato:`, `refs:`, or a path with extension). A line that claims `provado`,
`confirmado`, `reproduzido`, `verified` without a ref is rewritten in place as
`[H] (nao validado) … nao verificado`. This is the code form of "nunca transformar
hipótese em fato", and the count lands in `demoted_claims`.

**What sanitization is not.** It removes identity and credentials so the material can be
reasoned over; it does not soften a finding, does not stay silent about a class, and does
not reframe an offensive step as analysis. Masking prohibited activity is not a feature of
this layer, and neither is inventing evidence.

## Stage 4 — brief

`<slug>-intel.md`, in this order: estado atual (counts and freshness) · vulnerabilidades
provadas with `F-<n>` id, severity, `## asset`, approval state and ledger status (for
example "no registro, absorvido por F-48") · hipóteses não validadas with prior dead ends ·
correlações (class → angles, top corpus docs) · cadeias de exploit candidatas · métodos
mais promissores (proof request + control) · lacunas de conhecimento · próximos testes
(one block per angle: surface, test, proving request, control, deciding signal, and the
proven findings already sitting on that surface) · prioridades P1/P2 declared and
effective.

**Effective priority.** An angle's declared priority is a belief from when it was written.
A proven P1/P2 on the same hostname, or a proven id cited in the angle's own text, lifts a
P3 test to `P2` and prints `[P3 → P2 (ligado a F-49)]`. A proven P4 never lifts anything.
Matching is hostname-shaped only: a brand word appears in every angle and would promote the
whole board.

`<slug>-next-tests.json` is the same list in machine form, for `bug-hunt-engine` to
consume directly: `{id, priority, effective_priority, linked_proven, class, surface,
proving_request, control, discriminator, stop_condition}`.

## Stage 5 — update

`update <slug> --evidence <file>` appends one record to `<slug>-evidence.jsonl`:
timestamp, path, sha1 prefix, byte size, and the `P1..P5` lines found inside. Run
`collect` again afterwards so the next `run` starts from the new state. Append-only: the
ledger is the audit trail of how the target's knowledge grew.

## Judgment calls

- A proven finding without an approval file is still proven; approval is a separate state,
  reported as `approved: false`, not as doubt about the measurement.
- `prior_dead_ends` are printed in the pack on purpose: re-proposing a measured dead end is
  the most common way a restarted hunt wastes a block.
- P1/P2 with no `proving_request` is listed under gaps, not under next tests.
- The pack may be large (≈31 KB for 19 angles). That is the point — it is the state, not a
  summary. Never trim sections 1–4 to save tokens; trim corpus snippets instead.
- If the target has no engagement dir there is nothing to resume: exit `2`, do not create
  one, that is the engine's job.

## Non-goals

No HTTP request to the target. No scope capture (that is `scope-first.mjs`, and it gates
the hunt before this skill runs). No report drafting. No program choice. No synthetic
hypothesis: every hypothesis in the package came from `angles.json` or from the corpus, and
the ones from the corpus are labelled as precedent, not as this target's finding.
