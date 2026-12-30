---
name: bug-bounty-target-radar
description: >
  Chooses WHICH bug bounty program deserves the next hunting block, before any
  scope capture. Joins four public sources — bug-bounty-roi (economics),
  bounty-watch (freshness + scope lists + change feed), bbscope (live
  authoritative scope) and HuntDeck (cross-platform activity feed: new
  wildcards, flip-flopping programs, paid-90d, HuntScore cross-check) — into
  one ranked shortlist with kill reasons, and
  surfaces scope additions from the last N days that nobody else is watching.
  Use when the operator asks "what should I hunt next", "find me a target",
  "which program is worth it", "anything new on the platforms", "where do I
  start", or when a session opens with no target chosen. Also use to re-rank
  after a dead end, or to check whether a program just opened new surface.
  Do NOT use once a target is chosen — that is bug-hunt-engine. Do NOT
  use to judge a finding (bug-bounty-submission) or to run an
  engagement (bug-hunt-engine).
---

## Runtime — dsh e Pi

O mesmo arquivo roda nos dois harnesses. O que muda:

| | dsh | Pi |
|---|---|---|
| shell | `pwsh` | `bash` |
| raiz do repo | `C:\Users\Yuri\Desktop\Yuri\deepseek-harness` | `/c/Users/Yuri/Desktop/Yuri/deepseek-harness` |
| delegação | `subagent`, `subagent_fork` | não existe — execute em série |
| browser | `browser_session` / `browser_observe` / `browser_run` / `browser_finalize` | `chrome_launch` / `chrome_snapshot` / `chrome_click` / `chrome_type` / `chrome_evaluate` |
| busca web | `web_search` / `web_fetch` | `google_search` (com `urls` para página específica) |
| id de sessão | `DSH_SESSION_ID` | `PI_SESSION_ID` |

Todo caminho `bugbounty-ops/...` é relativo à raiz do repo. Entre nela antes de rodar qualquer comando:

```bash
cd /c/Users/Yuri/Desktop/Yuri/deepseek-harness
```

Se uma instrução abaixo citar uma ferramenta que não existe no harness atual, faça a mesma etapa com o equivalente da tabela ou em série — a etapa é o que importa, não o nome da ferramenta.

# Target Radar — pick the program, not the bug

## Routing and handoff boundary

Trigger only when no target is chosen, the operator asks to compare programs, or
the engine explicitly requests a target-selection recommendation. Do not run for
an existing engagement, a proven finding, generic research or a code audit.
The handoff identifies the chosen program, selection evidence and literal scope
capture status; an existing target.json alone does not prove scope capture passed.
Read past target lessons, including dead ends, before recommending a revisit and
state what changed. Do not start target requests while the task is read-only.

For new engagements, artifacts belong under
`bugbounty-ops/esteira/engagements/<slug>/`. Use
`bugbounty-ops/lib/engagement-paths.mjs` to resolve historical artifacts and inspect
the actual resolver output before passing target.json to bug-hunt-engine. This
contract supersedes historical path examples below. Hand the engine the exact
artifact path and evidence, then stop target selection. Existing engagements
reuse their resolved directory. Nested legacy skills are
reference-only; the four flow entry points remain the only active catalog skills.

Three public repos answer three different questions. None of them answers "what
should I hunt next" alone, and each one is wrong in a specific way.

| Source | Question it answers | What it is blind to |
|---|---|---|
| `sw33tLie/bbscope` | What is the **live, authoritative scope**? | Whether the program pays anything worth the block |
| `TommyClawd/bug-bounty-roi` | What does it **pay per unit of competition**? | Anything outside HackerOne + Bugcrowd |
| `abdulsalam-create/bounty-watch` | What is **fresh and under-hunted right now**? | Real Bugcrowd scope (public data is redacted) |
| `huntdeck.io` (API) | What **changed this week** across all four platforms, and which **new wildcards** scored best? | Demo sees public programs only; `/api/v1/*` JSON is behind Cloudflare for scripts — use the harness browser or self-host |

The tool that joins them is `bugbounty-ops/radar.mjs`. Stdlib only, no auth, no
database. All paths below are relative to the harness root — the directory that
contains `bugbounty-ops/` (`Desktop/Yuri/deepseek-harness`). `cd` there first, or
every command in this skill fails on a missing path.

```bash
node bugbounty-ops/radar.mjs doctor          # what works here, what is missing
node bugbounty-ops/radar.mjs list            # ranked shortlist (filters closed engagements & account limits)
node bugbounty-ops/radar.mjs new --days 14   # scope additions nobody is watching
node bugbounty-ops/radar.mjs show <key>      # one program, full record
node bugbounty-ops/radar.mjs resolve <nome>  # dry-run gate, history & regime check
```

Plus the HuntDeck weekly ritual (see the HuntDeck section): `GET /api/v1/board`,
`GET /api/v1/changes?since=7d&bounty=1`,
`GET /api/v1/targets?kind=wildcards&bounty=1&sort=best` — through the harness's
real Chrome when `/api/v1/*` answers Cloudflare to scripts.

## The thesis: ranking is the wrong primitive

Every one of these repos publishes a ranked list. So does every "best programs"
blog post. If you take the top of a public ranking, you have chosen exactly what
the other hunters reading the same list chose — and the ranking is computed from
signals that are public by construction.

The edge is not in the ranking. It is in three places the ranking cannot see:

1. **Filters other people skip.** Scope written as prose ("Any Citigroup owned
   asset"), Bugcrowd scope that is redacted in public data, mobile-only assets,
   and the two platforms the ROI dataset does not cover at all (Intigriti,
   YesWeHack).
2. **The change feed.** An asset added three days ago is invisible to anyone not
   polling. This is the only signal that decays: `list` is a menu that everyone
   has, `new` is the part that expires.
3. **The asset nobody enumerates.** The radar gives you the scope list. Reading
   it and finding the one host that is not the marketing site is still your job.

So: `list` orders the menu. `new` is where the actual advantage is. Read the
`WHY` column, not the score.

## Critério de identidade (lição de campanha)

Um booleano do perfil derruba mais catálogo do que qualquer score. Numa campanha
de exchange regulada, `multiple_identities: false` (KYC obrigatório) levou
1063 métodos a 53 elegíveis e 528 `needs_context` — o funil não estava no catálogo,
estava na impossibilidade de criar uma segunda identidade. Antes de rankear, pergunte:
**existe superfície alcançável com identidade que consigo criar?**

| flag | fonte | efeito na escolha |
|---|---|---|
| `public_registration: true` | policy/brief | sobe — famílias IDOR/BOLA destravam |
| `test_account_supplied: true` | policy | sobe — identidade resolvida pelo programa |
| `kyc_required: true` sem conta de teste | policy | desce — alvo de leitura, não de caça |

Flags desconhecidas não penalizam: `null` não é `false`. O engine as preenche no F2,
contra a policy lida no escopo — o radar só levanta a hipótese.

**Isto não é um termo do score.** A fórmula do `list` (`pay^0.85 × triage × freshness
× maturity × guardrails × surface / √(hunters+1)`) não tem componente de identidade, e
`resolve --exec` grava `identity` inicialmente com `null` (preenchendo `kyc_required`
e `identity_hints` após o `scope-first.mjs`). A identidade e o **regime de conta** são
critérios aplicados antes da escolha usando `bugbounty-ops/account-profile.json`
(Signal < 1 / Trial Reports no HackerOne, slots MBB 6/7d no Bugcrowd,
`submission_cost` no YesWeHack, reputação mínima no HackenProof e `kyc_available`)
junto com a memória local (`bugbounty-ops/motor/memory/lessons.jsonl`,
`bugbounty-ops/motor/memory/winners.jsonl` e `CLOSED.md` de engajamentos anteriores).

Regra de shortlist: **rode `node bugbounty-ops/radar.mjs resolve <candidato>` (sem
`--exec`) nos top-3 candidatos antes de recomendar um alvo ao operador**, evitando
recomendar um topo de ranking que cai em `duplicate-flood`, `closed-engagement` ou
barreira de conta no `resolve`. Use `--revisit` apenas quando houver evidência nova
que justifique reabrir um programa encerrado.

**O veredito de regime não morre no radar.** Depois do `resolve --exec`, persista o
regime no escopo:

```sh
node bugbounty-ops/tools/scope-meta.mjs --scope <scopeDir>/scope.json --restrictive <true|false>
```

`restrictive: true` quando o programa tem cota (slots MBB 6/7d, Signal < 1, reputação
mínima, `submission_cost`) — e também quando o regime é **indeterminado**: indeterminado
é restritivo, não livre. O preflight reprova captura fresca sem esse campo
(`engagement.mjs::inspectScope`) e o gate de duplicidade usa o valor para decidir se
cobertura cega bloqueia ou apenas avisa. Radar que calcula o regime e não o persiste
entrega o alvo sem a trava que justificou escolhê-lo — foi o que aconteceu em um engajamento anterior.

## Program identity and scope status

Record platform, stable program ID, canonical policy URL, source and observation
time. Label each decision input as observed, estimated or unavailable. Keep the
operator's selection separate from recorded authorization. For scope, record
pending, captured, expired or unavailable, plus the source, version and expiry
where known. A cached, ambiguous or incomplete record cannot authorize external
activity. A re-evaluation records a recommendation for the operator and leaves
the selected program unchanged until the operator confirms a change.

Confirm ambiguous program identities with the operator before recording a
selection. Record source age for each observed or estimated field and identify
any expired inputs explicitly.

## O arquivo target.json

`resolve --exec` writes `bugbounty-ops/esteira/engagements/<slug>/target.json` for a
new engagement, or target.json under the resolved existing directory — plataforma,
slug, motivo, flags de identidade, `focus_assets` (priorizando ativos frescos),
`identity_hints` extraídos da policy, `history` de campanhas/lições, métricas do
programa e timestamp. É a ÚNICA entrada que o `bug-hunt-engine` aceita; sem esse
arquivo o motor não começa.

```bash
node bugbounty-ops/radar.mjs resolve <nome> --exec
# → resolve o programa, grava target.json, roda scope-first.mjs (25k chars de rules),
#   enriquece focus_assets/identity_hints e executa ctl.mjs ingest automaticamente
```

Pass `--no-ingest` only for offline inspection without attaching the scope to the
runner. O arquivo é gravado antes do `scope-first`, então existe mesmo quando a captura
de escopo falha — o handoff registra a decisão, não o sucesso da captura. O
`## Handoff` mais abaixo é o passo operacional; esta seção é o contrato do arquivo.

## Reading `list`

```
#   SCORE PLAT  PROGRAM              AVG    MAX  HUNT HUNTERS  WHY
1   100   h1    Banco Plata          $275   $750    43       8  avg $275 · 8 hunters · 2 wildcards · changed 20d ago
2   72    h1    Wickr                $10k   $50k    25      23  avg $10,000 · 23 hunters · 2 flat assets
```

- **SCORE** is ordinal, 0–100 relative to the top of this run. It is not money,
  not expected value, not a probability. Never quote it as any of those.
- **AVG** is the average accepted payout, not the max. `~$275` means economics
  are unknown and the median prior was applied (see blind spots).
- **HUNTERS** is participants on the program. `?` means unknown.
- **HUNT** is bounty-watch's 0–100 freshness score (freshness 34, new-surface
  momentum 24, attack surface 18, reward 14, low saturation 10). The radar uses
  only its freshness, momentum and low-saturation parts — reward is already in
  `AVG` and surface is already in the surface term. The column shows the full
  score; the formula does not use it whole.
- **WHY** is the actual decision input. It carries surface shape, competition,
  age of last change, triage efficiency, and report volume.

Flags that matter: `--platform h1,bc,it,ywh`, `--min-avg 500`,
`--max-participants 100`, `--econ-only`, `--limit`, `--explain`, `--json`.

`--explain` prints the component breakdown (`pay / triage / fresh / mat / surf /
guard / competition`). Use it when a rank surprises you instead of arguing with
the number.

## What the score does, in one paragraph

`pay^0.85 × triage × freshness × maturity × guardrails × surface / √(hunters+1)`.
Payout is sub-linear because $50k is not 10× better than $5k. `maturity`
(1/(1+resolved/400)^0.3) is the term most people miss: 500 resolved reports means
500 bugs already gone, which is a harder signal than participant count.
Guardrails exist for two specific lies — a program averaging under $300 is not
worth a block no matter how empty it is, and a program advertising a $100k max
while averaging $300 is a headline, not a payout.

Weights live in `W` at the top of `radar.mjs`. Change the weights, not the
formula, when the ordering feels wrong — and say why.

## Hard kills, and why each one is a kill

`list` prints a `KILLED:` line with counts. Rejections are part of the output:

- `no-bounty` — VDP or informational-only. A valid bug pays nothing.
- `paused` / `state:paused` — the program is not accepting. Checked against both
  the ROI `submission_state` and bounty-watch's paused set.
- `no-scope` — empty asset list. Nothing to point at.
- `saturated` — ≥400 participants **and** ≥150 resolved reports. Not "hard", done.
- `shallow-surface` — surface depth below 0.15 with ≤2 assets. One marketing URL
  is not a hunt.
- `no-economics` — only with `--econ-only`.
- `avg<N` / `participants>N` — only when you pass `--min-avg` / `--max-participants`.
  `--min-avg` also rejects programs whose economics are unknown: a prior is not
  evidence that the program pays.
- `closed-engagement` — local `CLOSED.md` already ended this target; pass
  `--revisit` only when new scope/evidence warrants reopening.
- `mbb-cap-exhausted` / `submission-cost>N` / `signal-gate` / `kyc-required` —
  account regime constraints derived from `bugbounty-ops/account-profile.json`.

Two categories are **not** killed, because discarding them would hide the largest
surfaces on the platform:

- **MANUAL REVIEW** — scope is prose, not assets. The radar cannot rank it; you
  open the page. `"Any Citigroup owned asset"` is an enormous surface and an
  enormous duplicate risk at the same time.
- **REDACTED** — Bugcrowd hides scope from unauthenticated fetches, so 23
  programs show `████`. Poll with bbscope (below) to enumerate them.

## The three traps the score cannot see

**1. Duplicate storm.** A brand-new program with a big brand name gets every
hunter at once. Freshness and low saturation both look great, and both are wrong
for the first ~30 days. Check `reports_received_last_90_days` and the resolved
count in `show <key>`. A new program with 0 resolved and 0 reports has no triage
history — you are the test case.

**2. Headline max.** `MAX` is what the program advertises, not what it pays.
The guardrail catches the extreme case (avg < $500 with max > 10× avg). For the
rest, compare `AVG` to `MAX` yourself: a 1:20 ratio means the good bugs are rare
and everything else pays little.

**3. "Few hunters" is ambiguous.** Under 20 participants can mean *unproven and
nobody bothers* or *newly opened and nobody found it yet*. The tiebreaker is the
age of the last scope change and the resolved count. New + wildcard + few
hunters is the good case. Old + few hunters + flat assets is the bad case.

## Blind spots, stated plainly

- **ROI covers HackerOne (374) and Bugcrowd (207) only.** Intigriti and
  YesWeHack are ranked on freshness and surface alone, with economics unknown.
  Filter with `--platform it` or `--platform ywh` to rank them among themselves —
  do not compare their scores against H1 scores.
- **The priors are real but they are priors.** Unknown economics uses the median
  of the scored population ($275 avg, 97 hunters) discounted 20%, so an unknown
  program cannot outrank a known-good one on ignorance. `~$` and `?` mark every
  value that came from a prior.
- **Staleness.** ROI refreshes weekly (24h cache), bounty-watch every 6h (2h
  cache). `doctor` prints the age of each cache. A 3-day-old radar is a guess.
- **Scope strings are the weakest data.** 146 eligible programs were killed for
  shallow surface and 38 went to manual review. That is the data, not a bug.

## HuntDeck — the cross-platform activity feed

`huntdeck.io` aggregates scope and activity over HackerOne, Bugcrowd, Intigriti
and YesWeHack in one REST API (no login, no token; OpenAPI 3.1 at
`/api/v1/openapi.json`). It is the only source here that reads all four
platforms with one ruler — `first_response_hours`, `bounties_paid_90d`,
`hunters`, `flip_flopping` — and the only one whose "new" feed is scored per
target with literal reasons ("Wildcard added 11 hours ago").

Measured constraint: `/api/v1/*` returns a **Cloudflare challenge to scripts**
(node/https gets 403 HTML); the harness's real Chrome gets clean JSON. The HTML
docs (`/api`) load anywhere. On a self-hosted HuntDeck scripts work without
any token.

Weekly ritual (browser if script is challenged):

```bash
# panorama: totals, reopened, paused, flip_flopping, top_hunts
GET /api/v1/board
# o que mudou em programas que pagam
GET /api/v1/changes?since=7d&kind=scope_added,program_added,rewards_changed&bounty=1
# wildcards novas, melhores primeiro (format=txt para pipe; json traz score+reasons)
GET /api/v1/targets?kind=wildcards&bounty=1&sort=best&format=json
# recon handoff: qual programa cobre cada host achado
subfinder -d example.com -silent | curl -s --data-binary @- "https://huntdeck.io/api/v1/match?format=txt"
```

Per-program check replaces half the manual probing — one GET returns
hunt_score (with parts and reasons), program_stats (response hours, paid 90d,
hunters), the brief and announcements:

```bash
GET /api/v1/programs/{platform}/{handle}
```

**HuntScore anatomy** (weights: fresh 0.35 · competition 0.30 · payout 0.25 ·
response 0.10). Cross-checked against the YWH API on mon-espace-sante-mes:
competition 85.6 and payout 71 matched independent measurement 1:1. Divergence
is philosophy: HuntDeck punishes no-new-scope-in-90d (fresh weight 0.35) — it
optimizes for **new land**; this radar optimizes **return per effort**
(density). Decision rule: **HuntDeck nominates, this radar's density
tie-breaks.** A high HuntScore with bad density is a duplicate storm risk; a
quiet program with fresh=0 is calm but picked-over. Use both readings.

What it adds to `list` that no other source here has: `bounties_paid_90d`
(real money, not the promised grid), `hunters` as participants, and
`flip_flopping` (programs that keep opening/pausing — a kill reason this
radar could not measure before). Scope handoff also ships as
`scope.burp.json` / `scope.zap.context` per program.

Limits: demo sees public programs only (`private: 0`); no HackenProof /
Immunefi — keep the `hp` source; HuntScore is their heuristic, not expected
value — same anti-pattern as quoting SCORE here.

## bbscope — the upgrade path

Only needed for three things: private programs, real Bugcrowd scope, and
`db get wildcards` for recon handoff. The radar works without it.

```bash
# Docker (no Go needed)
docker run --rm -v ~/.bbscope.yaml:/root/.bbscope.yaml \
  ghcr.io/sw33tlie/bbscope:latest poll bc --public-only -b -o tu

# or with a Go toolchain
go install github.com/sw33tLie/bbscope/v2@latest
```

Note `poll h1|bc|it|ywh|immunefi` — v2 changed the subcommands; the old
`bbscope h1` form is gone. Config lives at `~/.bbscope.yaml`; `--db` requires
PostgreSQL and is what enables change tracking (`🆕` / `❌` lines). Without a
database, `poll` just prints.

`doctor` tells you which of these is actually available here before you write a
command that fails.

## Handoff

The radar ends where scope capture begins. Do not hunt from this output.

One command does the handoff — the resolver looks the program up in the same index
the radar just used, so you never retype a platform or a slug:

```bash
node bugbounty-ops/radar.mjs resolve visa --exec
```

`resolve` alone prints platform, slug, status and the exact capture command.
`--exec` runs it. Exit `3` means the name was ambiguous (pick from the listed
keys), `4` means it is not in the index (use `scope-first.mjs` explicitly), `5`
means the program is dead and the resolver refused — that is the guardrail doing
its job, not an error to work around.

Then `bug-hunt-engine` owns the rest — the atomic `resolve --exec` flow has
already captured `SCOPE.md` via `scope-first.mjs` (without the legacy 4000-char
policy truncation), enriched `focus_assets` / `identity_hints` on `target.json` and
attached the scope via `ctl.mjs ingest`. The radar's `WHY` line is a hypothesis
about the program; `SCOPE.md` is the record.

After capture, the engine's F2–F7 take over the engagement.

## Anti-patterns

- Quoting the score as expected value, or as a reason a finding is good.
- Hunting the #1 of a public ranking and calling it target selection.
- Treating `~$275` as a real payout. It is a prior, and it is labelled.
- Comparing an Intigriti score against a HackerOne score. Different evidence.
- Skipping `new` because `list` looked fine. `new` is the only output that
  expires.
- Picking a target from a cache older than its TTL. Run `doctor` first.
- Using a `MANUAL REVIEW` program without opening the page. The radar told you it
  cannot see the scope; believing it anyway is the error.
