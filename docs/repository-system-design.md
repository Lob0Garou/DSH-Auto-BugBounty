# dsh-bugbounty-skills — Repository System Design

Visual map of the repository: the DSH skill layer, the deterministic motor under `bugbounty-ops/`, the state that lives outside git, the three web plugins, and the gates that decide when a hunt may close or a report may ship.

Rendered SVG copies live in [`docs/diagrams/`](diagrams/).

## 1. Context (C4 L1)

```mermaid
flowchart LR
  OP["Operador<br/>(DSH session)"] -->|"Skill tool"| SK["skills/<br/>SKILL.md"]
  SK -->|"CLI calls"| MOTOR["bugbounty-ops/<br/>deterministic motor"]
  MOTOR -->|"HTTP wire"| TGT["Target<br/>(in-scope hosts / APIs)"]
  MOTOR -->|"state, graph, evidence"| STORE[("engagements/&lt;slug&gt;/<br/>state/ · artifacts/")]
  MOTOR -->|"ready package"| DESK["submission-desk/<br/>ready-for-click"]
  P["DSH plugins<br/>vuln-board · hunt-live · new-hunt"] --> STORE
  SK -->|"UI"| P
  MOTOR -->|"model calls"| LLM["LLM endpoints<br/>Gemini Neon · Hydrogen · Strix"]
  DESK -->|"human final click"| PLAT["Bug bounty platform"]
  OP -->|"Submit"| PLAT
```

## 2. Repository map (containers)

```mermaid
flowchart TB
  subgraph REPO["dsh-bugbounty-skills — 225 files"]
    subgraph L1["skills/ · 15 SKILL.md policy packs"]
      AUTO["bug-bounty-autopilot"]
      RADAR["bug-bounty-target-radar"]
      ENGINE["bug-hunt-engine"]
      SWARM["bug-bounty-swarm"]
      SUBMISSION["bug-bounty-submission"]
      INTEL["target-intel · artex-evidence-review"]
      FORCE["neon-force · bug-bounty-frontier"]
      BROWSER["fast-browser · strix-pentest"]
      DEEP["deep-asset-hunt · neon-hunt"]
      LINK["link-strike · hacking-tools"]
    end
    subgraph L2["bugbounty-ops/ · deterministic motor (Node ESM, 114 files)"]
      RAD["radar.mjs · scope-first.mjs"]
      EST["esteira/ctl.mjs<br/>state machine + preflight EXIT 0–10"]
      MOT["motor/<br/>hypothesis-graph · hunt-arsenal · closure-gate<br/>wave-runner · prior-art-gate · memory · surface-probe"]
      TOOLS["tools/<br/>submission-desk · harvest · scope-meta · afrog-scope"]
      DH["deep-hunt/<br/>blind review · decision engine · SQLite"]
      LIB["lib/<br/>engagement-paths · radar-intel · scaledown"]
    end
    subgraph L3["plugins/ · 3 DSH Web plugins"]
      VB["dsh-vuln-board<br/>/api/dsh-vuln-board/state"]
      HL["dsh-hunt-live<br/>/api/dsh-hunt-live/stream"]
      NH["dsh-new-hunt<br/>/api/dsh-new-hunt/create"]
    end
    subgraph L4["ops / CI / docs"]
      CFG["config/ · scripts/ · bin/"]
      CI[".github/workflows/tests.yml"]
      DOCS["README.md · docs/"]
    end
  end
  STATE[("disk state — outside git<br/>engagements/<slug>/ · motor/memory/<br/>deep-hunt/data/state.sqlite")]

  AUTO --> RADAR & ENGINE & SWARM & SUBMISSION
  ENGINE --> EST
  ENGINE --> MOT
  RADAR --> RAD
  RAD --> EST
  EST --> MOT
  MOT --> TOOLS
  ENGINE --> DH
  EST --> LIB
  TOOLS --> STATE
  MOT --> STATE
  DH --> STATE
  VB --> STATE
  HL --> STATE
  NH --> STATE
  CFG --> L1
  CI --> L2
  DOCS --> L1
```

## 3. Autonomous pipeline (5 stages)

```mermaid
flowchart TD
  ENTRY["Trigger: target URL or bug-bounty-target-radar"] --> S0["Stage 0<br/>Scope gate: scope-first.mjs + scope-meta.mjs<br/>preflight --stage scope = exit 0"]
  S0 --> S1["Stage 1<br/>Unlock · accounts A/B · A×B matrix · Firecrawl harvest<br/>ARTEX · swarm Onda 0A/0B · target-intel · neon-force"]
  S1 --> S2["Stage 2<br/>Hunt P1/P2/P3 · P4/P5 impact chaining · regression-diff"]
  S2 -->|"CANDIDATE / proven"| S3["Stage 3<br/>submission-desk · vrt-guard · neon-readiness-gate"]
  S3 -->|"blockers, max 2 rounds"| FIX["Auto-fix evidence / re-verify"]
  FIX --> S3
  S3 -->|"approved-package, 0 blockers"| S4["Stage 4<br/>Platform draft fill · form-check"]
  S4 --> HS["HARD STOP: ready-for-click<br/>(human final click)"]
```

## 4. Engagement state and data flow

```mermaid
flowchart LR
  RAD["radar.mjs resolve --exec"] -->|"target.json"| ENG["esteira/engagements/&lt;slug&gt;/"]
  SF["scope-first.mjs + scope-meta.mjs"] -->|"state/scope.json"| ENG
  SP["surface-probe.mjs"] -->|"state/transport.json"| ENG
  SP -->|"artifacts/contaA.har · contaB.har"| ENG
  HG["hypothesis-graph.mjs"] <-->|"state/hypothesis-graph.json"| ENG
  HA["hunt-arsenal.mjs"] <-->|"state/method-checklist.json<br/>prior-art-index.json"| ENG
  CG["hunt-closure-gate.mjs"] --> GATE{"exit 0?<br/>Path A proven P1–P3<br/>Path B 7 floors"}
  ENG --> CG
  EVI["artifacts/evidence/<br/>&lt;id&gt;.req.txt · .res.txt · .meta.json"] --> CG
  WP["wire-probe.mjs<br/>(private harness)"] -.->|"raw HTTP capture"| EVI
  CG -->|"ready"| DESK["submission-desk/&lt;case&gt;/case.json"]
  MEM[("motor/memory/<br/>lessons.jsonl · winners.jsonl")] <-->|"record / recall"| HA
  HG -->|"sync"| MIRROR["angles.json · dead-ends.jsonl<br/>findings.jsonl · hypotheses.md"]
```

## 5. Gate contract (preflight exit codes)

```mermaid
flowchart LR
  M["motor<br/>motor.json model lock<br/>EXIT 8"] --> T["target<br/>target.json<br/>EXIT 9"]
  T --> S["scope<br/>scope.json fresh<br/>EXIT 2"]
  S --> H["hunt<br/>state/ + angles<br/>EXIT 3 · 4 · 5 · 10"]
  H --> P["proof<br/>spec / pauta<br/>EXIT 6"]
  P --> SUB["submit<br/>SUBMITS/ entry<br/>EXIT 7"]
```

## 6. Closure gate

```mermaid
flowchart TB
  CG["hunt-closure-gate<br/>exit 0"] --> A["Path A · Victory<br/>P1–P3 finding with raw wire + lesson"]
  CG --> B["Path B · Exhaustion<br/>all 7 mechanical floors"]
  B --> F1["1 · arsenal_bootstrap"]
  B --> F2["2 · breadth_evidence"]
  B --> F3["3 · angles_and_surface"]
  B --> F4["4 · chain_synthesis"]
  B --> F5["5 · reinvention_pivots"]
  B --> F6["6 · method_and_hypothesis_exhaustion"]
  B --> F7["7 · memory_recorded"]
  A --> READY["submission-desk → ready-for-click"]
  B --> READY
```

## 7. Deep-hunt subsystem (one-asset loop)

```mermaid
flowchart LR
  CLI["deep-hunt/cli.mjs"] --> PB["packet-builder.mjs<br/>ingestAndSealCase"]
  PB --> SAN["sanitizer.mjs<br/>local sanitization before egress"]
  SAN --> BR["blind-review.mjs<br/>slot_b_first · dual model"]
  ROUTES["routes.json"] --> BR
  BR --> DE["decision-engine.mjs<br/>fail-closed floor P2"]
  DE --> STORE[("deep-hunt/data/state.sqlite<br/>board-snapshot.json")]
  STORE --> TEL["telemetry.mjs<br/>TUI + SSE"]
  CAL["calibrate.mjs"] --> DE
```

## 8. Main hunt loop (sequence)

```mermaid
sequenceDiagram
  actor Op as Operador
  participant Sk as Skill (bug-hunt-engine)
  participant Ctl as esteira/ctl.mjs
  participant M as motor/*
  participant T as Target
  Op->>Sk: "hunt this target" + target.json
  Sk->>Ctl: preflight --target slug
  Ctl-->>Sk: exit 0 (scope OK)
  Sk->>M: hunt-arsenal bootstrap
  M-->>Sk: method-checklist
  loop each wave
    Sk->>M: next-methods / hunt-wave-runner next
    M-->>Sk: next hypothesis / method
    Sk->>T: proving HTTP request
    T-->>Sk: raw response
    Sk->>M: hypothesis-graph update + evidence
  end
  Sk->>M: hunt-closure-gate
  M-->>Sk: exit 0 (Path A or Path B)
  Sk->>Ctl: submission-desk → ready-for-click
```

## Notes

- Scope enforcement is layered, not global: `scope-first.mjs` capture and preflight fail closed at entry; scripted sweep/deepen/replay paths and the replay preload block out-of-scope requests via `scope-policy.mjs`, and browser CDP checks its URL predicate before navigation. Direct agent or CLI requests outside those paths are not intercepted.
- The public repo is a curated subset of the full harness: `wire-probe.mjs`, `hunt-window.mjs`, `import-strix.mjs`, `chain-prover.mjs` and `astra-sol-chain-loop.mjs` are referenced by the skills/docs but are not published. `node --test` runs the 23 committed test files; the full loop needs the private harness.
- Disk state (`engagements/`, `scopes/`, `runs/`, `SUBMITS/`, `credentials.local.json`) is git-ignored — the repo carries code and policy only.
- `plugins/` and `bin/` contain Windows-local paths (`%USERPROFILE%\...`, `/home/<user>/...`) from the authoring machine.
