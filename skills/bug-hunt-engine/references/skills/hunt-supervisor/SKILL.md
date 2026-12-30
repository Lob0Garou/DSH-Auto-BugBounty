---
name: hunt-supervisor
description: Reference-only controller for stalled bug-bounty work. Measures local artifacts, creates one pending intervention and waits for the owning session to deliver it and record an explicit measured outcome. STOP is unconditional. Goal qualification uses the agreed severity floor and replay evidence, never file timestamps or labels alone.
---

# Hunt supervisor controller

This nested skill is reference material for bug-hunt-engine. Node provides a
durable clock and local checkpoint; it never calls an LLM, sends an intervention,
performs a target request or continues hunting after the owning session ends.

The live owning session remains responsible for the cycle until a truthful
checkpoint: read pending intervention, deliver it, perform only the authorized
test, evaluate measured evidence, and record the outcome. A local clock process
is not a substitute for that controller.

## One pending intervention, explicit delivery and outcome

Use the installed script under
`~/.dsh/skills/bug-hunt-engine/references/skills/hunt-supervisor/scripts/loop.mjs`,
or the corresponding versioned source while preparing the delivery. Run from the
harness root; HUNT_ROOT can point at an isolated fixture root.

```text
node <loop-script> tick --target <slug> --piso <agreed-floor> --goal-id <actual-id> --controller-session <actual-session-id>
node <loop-script> entrega --target <slug> --id SV-n
node <loop-script> resultado --target <slug> --id SV-n --verdict repetiu --obs "Measured barrier and next discriminator"
node <loop-script> resultado --target <slug> --id SV-n --verdict avancou --obs "Measured result" --receipt state/receipts/<receipt>
node <loop-script> tick --target <slug>
```

Use actual existing identifiers only; omit optional goal/session flags when no
native goal was requested. Bindings, tree, floor, counters, pending intervention
and log survive restart. The floor derives from the existing loop or runner
checkpoint when omitted; a conflicting floor or goal/session binding is rejected.

Pending remains until delivery and an explicit outcome have been evaluated.
An undelivered intervention is neither repeated nor marked failed by a timeout.
An unchanged pending instruction is not regenerated on each tick. Wrong IDs,
duplicate conflicting outcomes and progress without new observed receipt content
are rejected. Repeating the same outcome is idempotent, including recovery after
an interrupted result append. New filenames, mtime, heartbeat or probe counts
never produce an automatic progress verdict. A progress receipt is an observation,
not proof of impact or of goal completion.

`start --interval 20 [--max-iter N]` runs repeated observation ticks while
the controller is alive; max-iter is a checkpoint bound for that invocation.
Every tick advances the durable iteration counter, including empty diagnostics.
Three failed outcomes in a class require a different diagnosed angle or an
explicit reallocation checkpoint. Levels come from the outcome ledger:
zero failures L1, one failure L2, two or more L3.

## STOP and proof

`stop --target <slug> --motivo "operator instruction"` records STOP.
STOP has priority over all qualification and requires no P3, receipt, justification
or other proof. It interrupts a sleeping clock promptly, persists across restart
and is never deleted by start. A corrupt checkpoint blocks resume but does not
prevent recording STOP. No command silently clears STOP.

cert independently rechecks the current replay result and oracles against the
agreed floor. Textual proven/reproduced labels or forged severity alone cannot
complete the qualification. A qualified below-floor finding remains an impact
escalation candidate. A supervisor floor match is a fact for the owning session;
the session still owns its native goal and submission-readiness decision.

## Resume and artifacts

New engagements prefer the canonical esteira tree; existing legacy state remains
readable. A saved checkpoint pins its tree across restart, including v1 migration.
Ambiguous checkpoints require an explicit choice; a live PID blocks a duplicate
clock process. Clock metadata never chooses a tree by mtime.

loop.json is written atomically. loop.log and intervencoes.jsonl are append-only.
A durable v2 outcome event repairs a crash before its checkpoint update.
state/next_action carries supervisor action, pending ID and optional bindings.
Existing controller hypothesis, discriminator, evidence, result and prerequisites
are preserved; clock updates live in its supervisor namespace. Preserve a corrupt
checkpoint or stale write-lock for explicit recovery instead of discarding it.

The session must read the intervention's fact, contradiction, new axis, task and
failure condition, then supply the exact measured discriminator and control.
Read `references/diagnostico.md`, `references/intervencoes.md`,
`references/escalada-impacto.md`, `references/retomada.md`
and `references/registro.md` for the current phase. This controller contract
takes precedence over historical examples that infer progress from file changes.
