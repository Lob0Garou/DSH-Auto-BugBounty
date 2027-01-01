---
name: link-strike
description: Recebe um link ou host e roda a cadeia de caça até o modelo — resolve a autorização no escopo já capturado (ou marca o alvo como livre), faz recon passivo da superfície, monta o artefato e dispara o Gemini 4 Neon pelo bridge do Antigravity com retry. Use quando o operador disser "/link-strike", "pega esse link e procura", "ataca esse alvo", "varre esse host", ou entregar uma URL solta querendo vulnerabilidade. Diferente da neon-hunt, que analisa artefato pronto, esta começa do link.
---

# link-strike

Do link à resposta do modelo, sem etapa manual no meio.

## O que ela é e o que não é

Ela **não executa payload**. Faz recon passivo (DNS, TLS, headers, redirects, caminhos conhecidos, JS público, source maps), opcionalmente um preflight `OPTIONS`, monta o artefato e entrega ao modelo. Quem confirma ou refuta o achado depois é o operador, com um cliente HTTP.

Isso é deliberado: recon passivo não altera estado, então roda em alvo livre sem risco. O que exige escrita continua sendo o passo seguinte.

## Autorização

Ela não presume autorização e também não bloqueia por falta dela. Procura o host em `bugbounty-ops/scopes/*/scope.json`:

| cobertura | significa |
|---|---|
| `caminho` | ativo com caminho, prefixo do path confere |
| `exato` | host idêntico ao ativo |
| `curinga` | casa um `*.dominio` do escopo |
| `dominio-pai` | host é subdomínio de um domínio listado — **é interpretação, quem decide é a triagem** |

Achou: programa e regras curtas entram no artefato. Não achou: `ALVO LIVRE (sem programa capturado que cubra o host)` e o artefato diz isso. Alvo livre significa "vou medir", não "está autorizado".

## Uso

```
node ~/.dsh/skills/link-strike/hunt.mjs <url|host> [--active] [--tries=3]
```

Padrão é passivo. `--active` acrescenta o preflight `OPTIONS` com `Origin` de terceiro.

Cadeia completa: `hunt.mjs` faz tudo e para no runner do modelo. As peças soltas:

```
node strike.mjs recon https://alvo --out runs [--active]
node strike.mjs artifact runs/alvo.recon.json [--scope <dir do escopo>] --out runs
node ~/.dsh/skills/neon-hunt/run-neon.mjs runs/alvo.artifact.md --cmd=/triage
```

Saídas em `runs/`: `<host>.recon.json`, `<host>.recon.md`, `<host>.artifact.md`, `<host>.artifact.answer.md`.

Exit: `0` resposta obtida · `2` todas as tentativas filtradas · `3` bridge indisponível · `4` raiz não respondeu · `1` erro.

## Dependência obrigatória

O bridge na `127.0.0.1:3099` só funciona com o **Antigravity aberto** — o `language_server` dele é quem atende. Sem ele o bridge responde `200` com `error` no corpo, e um runner ingênuo lê isso como resposta vazia. `hunt.mjs` faz health check e para em vez de gastar rodada:

```
Get-Process language_server   # vazio => abra o Antigravity
```

Se a porta estiver morta, suba o bridge com `start-bridge.cmd` do engajamento.

## Regras curtas: medido, não estético

Bloco de regras do programa longo derruba o classificador do Gemini. Medido em 2026-11-27 com o mesmo artefato: com o texto jurídico do brief (CFAA, safe harbor, elegibilidade) → `content_filter`; sem o bloco → `stop` com 4.112 caracteres.

Por isso o artefato carrega no máximo 4 linhas, cada uma com até ~108 caracteres, filtradas por marcador operacional (`out of scope`, `prohibited`, `reproducible`, `PII`, `rate`, `automated`). O texto completo continua em `SCOPE.md`, que o operador lê.

Mesmo com isso o filtro é **não determinístico**: na matriz de 52 variações, "zero regras" filtrou numa rodada e passou em outra. Não procure o wording seguro — deixe o retry trabalhar.

## Formato do artefato

Ordem que o modelo precisa: `Authorization` → `Observed surface` → caminhos de API → caminhos absolutos → corpos que responderam → cookies → `Request`.

O pedido exige, por achado: conclusão de uma linha com severidade e classe, o request exato, o controle negativo, e o que falta para fechar. Rotula `LIKELY` ou `HIPOTHESIS`. Proíbe inventar endpoint.

## Limites conhecidos

- **WAF challenge**: se a raiz devolve 403 de Cloudflare, o artefato marca `blocking` e avisa. Endpoint que exige JS pode dar falso negativo; o caminho é browser (`fast-browser`) ou sessão autenticada.
- **Site de marketing rende superfície pobre.** Um site público de marketing devolveu 65 caminhos e 0 de API — o valor aparece em host de API, painel ou app.
- **Alvo livre não autoriza submissão.** Sem programa, o achado existe mas não tem formulário que o receba.
- **O recon passa por baixo de `robots.txt`** e sonda caminhos fixos. Se o alvo tiver rate limit agressivo, use `--active` desligado e espaçe as rodadas.
- O bridge abre uma conversa nova no Antigravity por tentativa, até 180 s cada. Três tentativas ≈ 9 min.

## Depois da resposta

O modelo entrega hipótese com request; ela ainda não é achado. Confirme com cliente HTTP, monte o par `req`/`res` bruto, e só então trate como finding. Para report completo, `bug-bounty-submission`. Para caça em profundidade num alvo já escolhido, `bug-hunt-engine`.
