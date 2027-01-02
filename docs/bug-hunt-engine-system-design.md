# bug-hunt-engine — System Design

Runtime anatomy of the `bug-hunt-engine` skill and the `bugbounty-ops/` motor that executes it: six layers, one state graph as the source of truth, and mechanical exit-code gates at every stage boundary.

Sources read: `skills/bug-hunt-engine/SKILL.md`, `docs/DOCTRINE.md`, `bugbounty-ops/motor/*.mjs`, `bugbounty-ops/esteira/ctl.mjs`, `bugbounty-ops/esteira/lib/preflight.mjs`, and the nested references (`hunt-supervisor`, `shadow-hunt`, `proofrail`, `hypotheses-engine`, `dsh-bugbounty-exhaustive`).

## 1. Context (C4 L1)

```mermaid
flowchart LR
  OP["Operator / DSH session"] --> ENG["bug-hunt-engine<br/>(skill + motor)"]
  RADAR["bug-bounty-target-radar<br/>radar.mjs resolve --exec"] -->|"target.json"| ENG
  ENG -->|"raw wire HTTP"| TGT["In-scope target"]
  ENG -->|"hb_* / afrog / browser"| TGT
  ENG -->|"state, graph, evidence"| DISK[("engagements/&lt;slug&gt;/<br/>state/ + artifacts/")]
  ENG -->|"window-context"| GUI["DSH vuln-board :3080"]
  ENG -->|"handoff: wire + impact + floor"| SUB["bug-bounty-submission"]
  ENG -->|"Wave N / swarm"| SW["bug-bounty-swarm<br/>Neon · Hydrogen · Strix"]
  SUP["hunt-supervisor<br/>loop.mjs (tick/entrega/resultado/stop)"] -.-> ENG
  ENG -->|"cross-campaign memory"| MEM[("motor/memory/<br/>lessons.jsonl · winners.jsonl")]
```

## 2. Containers and components

```mermaid
flowchart TB
  subgraph L0["L0 · Entry and governance"]
    OP["Operator (STOP overrides everything)"]
    SK["bug-hunt-engine skill"]
    MOTOR["motor.mjs inherit|pin|verify<br/>motor.json (model lock)"]
  end

  subgraph L1["L1 · Conveyor control"]
    CTL["ctl.mjs<br/>ingest · preflight · start · status · report · stop · list"]
    PRE["preflight.mjs<br/>EXIT 0/2..10 · stages motor→target→scope→hunt→proof→submit"]
    WIN["hunt-window.mjs<br/>GET /api/dsh-vuln-board/state"]
    CG["hunt-closure-gate.mjs<br/>Path A victory · Path B exhaustion (7 floors)"]
    ANGLES["check-angles.mjs · check-waves.mjs<br/>prior-art-gate.mjs · doors.mjs"]
  end

  subgraph L2["L2 · Hunt core (F1–F7)"]
    F1["F1 scope<br/>scope-first.mjs + scope-meta.mjs"]
    F15["F1.5 edge v2<br/>surface-probe.mjs + afrog-scope.mjs"]
    F18["F1.8 A/B snapshot<br/>HAR A · HAR B · ab-matrix"]
    F2["F2 profile<br/>target.json + scope + transport"]
    F3["F3 arsenal & memory<br/>hunt-arsenal.mjs · memory.mjs<br/>prior-art-gate · regression-diff"]
    F4["F4 graph & angles<br/>hypothesis-graph.mjs · ctl init-campaign"]
    F5["F5 wire-first execution<br/>wire-probe.mjs (+ --neg-url)"]
    F6["F6 branching & chains<br/>add-primitive · propose-chains<br/>chain-prover.mjs"]
    F7["F7 checkpoint & closure<br/>hunt-closure-gate.mjs · memory record"]
    WAVE["hunt-wave-runner.mjs<br/>next · adversarial-review"]
    SWARM["neon-force.mjs · astra-sol-chain-loop.mjs<br/>import-strix.mjs · intel.mjs · frontier.mjs"]
  end

  subgraph L3["L3 · State — engagements/&lt;slug&gt;/"]
    T["target.json (single entrypoint)"]
    SC["state/scope.json (capturedAt, programRegime, vrtOptions, knownIssues)"]
    TR["state/transport.json (transport/v2: json_catch_all_200, login_redirect_3xx, global_401_gate, hosts{}, preferred_client)"]
    G["state/hypothesis-graph.json<br/>surfaces · hypotheses · primitives · chains · rotations"]
    GL["synced legacy mirrors: angles.json · dead-ends.jsonl · findings.jsonl · hypotheses.md · dead-ends.md"]
    MC["state/method-checklist.json · methods_consulted.json · prior-art-index.json · tool-ledger.json"]
    AB["state/ab-matrix.json · credentials.local.json (local only) · artifacts/contaA.har · contaB.har"]
    EV["artifacts/evidence/&lt;id&gt;.req.txt · .res.txt · .meta.json (SHA-256)"]
    J["state/next_action · journal · browser-coverage.jsonl · collisions.jsonl"]
    DESK["submission-desk/&lt;case&gt;/case.json"]
  end

  subgraph L4["L4 · Knowledge"]
    M["motor/methods/* (query.mjs, cbh-disclosed-loader.mjs)<br/>CBH 85 skills · 1000-method corpus"]
    MEM[("motor/memory/lessons.jsonl · winners.jsonl<br/>includes refuted/rejected/duplicate/informative")]
    REF["references/skills: shadow-hunt · proofrail · hypotheses-engine<br/>dsh-bugbounty-exhaustive · hunt-supervisor · scope-first"]
  end

  subgraph L5["L5 · External"]
    XTGT["Target (HTTP wire, hosts, APIs)"]
    XBR["hb_* browser: background 9229 · isolated · logged_in 37086 · new_browser 9230"]
    XAF["afrog MCP (safe/full, scoped)"]
    XGUI["DSH vuln-board :3080"]
    XSW["Swarms: gemini-4-hydrogen-high · gemini-4-neon-high · Strix"]
  end

  OP --> SK --> CTL
  SK --> MOTOR
  CTL --> PRE
  CTL --> WIN
  WIN --> XGUI
  WIN -->|"snapshot"| J
  PRE --> T & SC & G & MC
  CG --> G & EV & DESK & MEM

  F1 --> SC
  F15 --> TR
  F15 --> XTGT
  F18 --> AB
  F2 --> TR
  F3 --> MC & M & MEM
  F4 --> G
  F4 --> GL
  F5 --> XTGT
  F5 --> EV
  F5 --> TR
  F6 --> G
  F7 --> CG
  F7 --> MEM
  WAVE --> CTL
  SWARM --> ANGLES
  SWARM --> XSW

  T --> F1
  SC --> F2
  TR --> F5
  G --> F5
  G --> CG
  EV -->|"via closure-gate"| DESK
```

## 3. F1–F7 pipeline

```mermaid
flowchart LR
  F1["F1 scope<br/>gate: preflight --stage scope = 0"] --> F15["F1.5 edge v2<br/>writes transport.json"]
  F15 --> F18["F1.8 A/B<br/>(Profile A)"]
  F18 --> F2["F2 profile<br/>feature w/ evidence_ref"]
  F2 --> F3["F3 arsenal bootstrap<br/>+ memory + prior-art"]
  F3 --> F4["F4 graph + angles.json (≥3 angles, 7 fields)<br/>gate: check-angles --require-methods = 0"]
  F4 --> F5["F5 wire-probe<br/>raw .req/.res + neg-url<br/>exit 6 = circuit-breaker"]
  F5 --> F6["F6 primitives P4/P5 → chains"]
  F6 --> F7["F7 checkpoint<br/>journal + next_action + closure-gate"]
  F7 -->|"closure exit 0"| DONE{"Path A: victory<br/>P1–P3 + wire + memory"}
  F7 -->|"closure exit 1"| LOOP["hunt-wave-runner next<br/>pivot / clean wave"]
  LOOP --> F4
  F5 -->|"new door"| F2
  F6 -->|"chain fuel"| F4
  DONE -->|"yes"| SUBMIT["handoff to bug-bounty-submission"]
```

## 4. Execution loop

```
OBSERVE ──► MODEL ──► CHOOSE ──► EXECUTE ──► CONFRONT ──► UPDATE
   ▲          │         │           │            │           │
   │          ▼         ▼           ▼            ▼           ▼
   │      state +   next-methods wire-probe  5 Gates +   graph + mark-method
   │      journal + prior-art    + neg-url   impact-gate + journal + next_action
   │      ledger    gate
   │
   └────────── DEEPEN or REDIRECT ◄──────────────────────────┘
```

## 5. Exit-code contract (the motor's interface)

| Tool | Exit | Meaning |
|---|---|---|
| `preflight.mjs` | 0 | OK |
| | 2 | no scope / expired scope (`NO_SCOPE`) |
| | 3 | empty `state/` (`NO_STATE`) |
| | 4 | open trail: hypothesis without `findings.jsonl` (`TRAIL_OPEN`) |
| | 5 | finding without receipt (`NO_RECEIPT`) |
| | 6 | no spec: pauta did not run (`NO_SPEC`) |
| | 7 | no entry in `SUBMITS/` (`NO_SUBMIT`) |
| | 8 | no model lock (`NO_LOCK`) |
| | 9 | no `target.json` (`NO_TARGET`) |
| | 10 | `angles.json` missing or < 3 complete angles (`INVALID_ANGLES`) |
| `wire-probe.mjs` | 0 | capture ok |
| | 2 | scope missing/invalid/expired |
| | 4 | invalid usage / out-of-scope URL |
| | 6 | circuit-breaker: 429 / CF 1015 / challenge / lockout |
| `prior-art-gate` | 0 | proceed |
| | 2 | `HOLD_DUPLICATE` (same-root) |
| | 3 | `CHAIN_OR_SKIP` |
| `hunt-closure-gate` | 0 | Path A (victory) or Path B (exhaustion: 7 floors) |
| | 1 | still open → run `hunt-wave-runner next` |
| `motor.mjs` | 0 | ok |
| | 3 | no lock |
| | 4 | malformed / invalid usage |
| | 5 | provider/model divergence |

## 6. The 7 closure floors (Path B)

1. `arsenal_bootstrap` — `hunt-arsenal bootstrap` ran + `methods_consulted` exists + `prior-art-index` exists.
2. `breadth_evidence` — ≥ `min-classes` (default 4) classes tested + ≥ 3 evidence files.
3. `angles_and_surface` — valid `angles.json` (≥ 3, 7 fields) + A×B ≥ 1 op when `multiple_identities`.
4. `chain_synthesis` — P4/P5 primitives require ≥ 1 chain and an attempt.
5. `reinvention_pivots` — ≥ 2 substantive rotations + non-refusing `adversarial-review`.
6. `method_and_hypothesis_exhaustion` — terminal checklist + no open untested hypothesis.
7. `memory_recorded` — lesson recorded in `motor/memory/lessons.jsonl` for the target.

## 7. Design invariants

- **Wire-first:** an agent summary never replaces `.req.txt`/`.res.txt` with SHA-256.
- **5 Gates:** real structure → media type → sibling consistency → differential negative control → attacker position.
- **State is the truth:** `hypothesis-graph.json` is the source of truth and syncs the legacy mirrors read by older gates.
- **Operator STOP overrides everything;** `hunt-supervisor` persists STOP and never clears it.
- **Model lock:** subagents inherit the session's provider/model (`motor.json`); overrides are rejected.
- **Scope fail-closed (entry and scripted paths):** `scope-first.mjs` capture and preflight fail closed at entry, and scripted sweep/deepen/replay paths plus the replay preload block out-of-scope requests via `scope-policy.mjs`. Direct agent or CLI requests outside those paths are not intercepted.
- **Anti-theater:** closing requires pivot rounds + adversarial review; any open untested hypothesis suspends the gate.
- **Cost control:** `rate_limit_tripped` / exit 6 stops bursts; 10 mutations/min per test account; 2 failures force a climb on the Impasse Ladder.
