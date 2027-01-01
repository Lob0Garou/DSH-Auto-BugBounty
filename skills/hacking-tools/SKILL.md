---
name: hacking-tools
description: >-
  Search the curated yogsec/Hacking-Tools catalog (868 tools, 50 categories) for a tool that fits the current target or blocker. Use when the operator states a barrier — a stack that will not fingerprint, a shell that will not come back, a WAF/EDR in the way, an artifact that will not parse, an AD/cloud/k8s path that stalls — and asks what to use. Triggers: "qual ferramenta", "tem ferramenta pra", "como resolvo isso", "barreira", "travei no", "tool for X", "what do I use for X".
---

# Hacking-Tools catalog lookup

A local, greppable index of [yogsec/Hacking-Tools](https://github.com/yogsec/Hacking-Tools)
built for one job: the operator names a barrier, this skill returns the specific
tools from that catalog that fit, with the link and the reason.

The catalog is a curated list, not a package registry. Descriptions are upstream
text. Nothing in it is vetted, installable-with-one-command, or license-checked —
that judgement is yours and the operator's, per tool, before anything runs.

## Data

| Path | What it is |
|---|---|
| `references/tools.tsv` | The index: `category \t name \t url \t description`, one row per tool. Greppable, ~220 KB. |
| `references/meta.json` | Upstream URL, fetch time, README sha/size, tool and category counts. |
| `scripts/find.mjs` | Ranked search over the index. The normal way in. |
| `scripts/lib/search.mjs` | The ranking implementation (TF-IDF over name/category/description) — read it before trusting a score. |
| `scripts/build-index.mjs` | Rebuild the index from upstream. Needs network. |
| `scripts/self-test.mjs` | Eight known barrier→tool pairs; proves the index still ranks. |
| `references/gaps.md` | What the catalog demonstrably does **not** cover. Read before promising. |

## Workflow

1. **Write the barrier as one line before searching.** Target type + what is
   failing + what you already hold. `"AD interno, tenho um usuário sem
   privilégio, quero caminho até Domain Admin"` is searchable.
   `"preciso escalar"` is not.

2. **Derive three angles, not one query.** The same barrier indexes three ways:
   - the *object* — `active directory`, `s3`, `mqtt`, `can bus`, `apk`;
   - the *action* — `kerberoast`, `enumerate`, `fuzz`, `crack`, `dump`;
   - the *artifact* — `pcap`, `memory dump`, `firmware`, `pcb`, `js bundle`.
   Query all three. A tool that shows up under two angles is the answer.

3. **Run the search.**

   ```bash
   node scripts/find.mjs "<terms>" --limit 6
   node scripts/find.mjs --list                    # 50 categories + counts
   node scripts/find.mjs "<terms>" --category cloud
   node scripts/find.mjs "<terms>" --full          # full descriptions
   node scripts/find.mjs "<terms>" --json
   ```

   Pass paths: run from the skill root, so `scripts/...` and `references/...`
   resolve. Any language works — the synonym table already carries PT-BR
   (`senha`, `subdominios`, `credenciais`, `bucket`, `dump de memoria`,
   `shell reverso`, `positivo/negativo` style phrases included) plus jargon.

4. **Read the descriptions before recommending.** The score is a TF-IDF hint
   about *lexical* fit, not about fitness: a long description that mentions one
   rare word can outrank the obvious tool. Pick 1–3 by what the description says
   the tool does, and discard anything whose own text contradicts the barrier.

5. **Deliver in the fixed shape**, in PT-BR, ranked by fit — not alphabetical,
   not by count:

   ```
   <Tool> — <Category>
   Serve pra: <one sentence tying it to THIS barrier, not a paraphrase of the pitch>
   Roda: <install + invocation line, or "binário/onde achar" when unknown>
   <url>
   ```

   Then one line: which of the three angles found it and what you would try
   first. If the top hit is a list/awesome-repo rather than a tool, say so and
   give the second entry.

## Barrier → query cheat sheet

| Barrier the operator states | Query that lands |
|---|---|
| "não sei os subdomínios" | `subdomain enumeration` |
| "WAF bloqueando o payload" | `waf bypass obfuscation` / `tamper` |
| "não consigo shell de volta" | `shell reverso` · `reverse shell payload` |
| "EDR/AV pega meu binário" | `evasion bypass amsi` |
| "senha/hash na mão" | `password crack hash` |
| "handshake WPA capturado" | `wpa handshake wireless` |
| "AD, usuário comum" | `active directory kerberos privilege` |
| "cloud, credencial da IAM" | `iam cloud privilege` / `bucket s3` |
| "k8s, pod sem nada" | `kubernetes container escape` |
| "binário sem código" | `reverse engineering decompiler` |
| "firmware extraído do roteador" | `firmware embedded uart` |
| "dump de memória/disco" | `dump memoria` / `disk image forensics` |
| "protocolo binário desconhecido" | `fuzzing protocol fuzz` |
| "tráfego que não entendo" | `sniffing packet capture` |
| "log pra caçar o intruso" | `siem log hunting` |
| "malware no sandbox" | `malware analysis sandbox yara` |
| "relatório da entrega" | `report reporting` |

## No match — the honest path

The catalog is wide and shallow. It has 868 tools and zero entries for some
things a real engagement needs (see `references/gaps.md`). When the search comes
back empty or all-wrong:

1. Say plainly that this catalog does not carry it — one line, no apology.
2. Answer from the wider toolkit you already know, and name the tool and repo.
3. Append the gap to `references/gaps.md` (`barrier | what the catalog lacked |
   what actually solved it`), so the next run does not re-derive it.

Never invent a tool name, a URL, or a "repo que existe" to fill the hole, and
never present an upstream marketing sentence as a verified capability.

## Refresh

```bash
node scripts/build-index.mjs                     # pulls the README, rewrites tools.tsv + meta.json
node scripts/build-index.mjs --offline README.md # rebuild from a local copy
node scripts/self-test.mjs                       # 5 barrier→tool assertions
```

Refresh when `references/meta.json.fetched_at` is more than ~30 days old, or when
the operator says the upstream list changed. The parser expects the upstream
shape (`- emoji **[Name](url)** - description`); if `build-index.mjs` reports
fewer than 200 rows it aborts instead of writing a broken index.

## Anti-patterns

- Dumping 15 results "for completeness". Three, ranked, with reasons.
- Searching `hacking` or `security` — those hit nearly every row.
- Recommending a row because the name contains the operator's technology.
- Treating the catalog as authority on install, license or current maintenance:
  say what is known, flag what is not.
- Rebuilding the index mid-engagement without reason — it is a network call and
  it changes what the next answer is based on.
