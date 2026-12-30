---
name: bug-bounty-scope-first
description: >
  Passo OBRIGATÓRIO antes de qualquer caça em programa de bug bounty de
  plataforma (Bugcrowd, HackerOne, Intigriti): ir até a plataforma, capturar o
  escopo vigente e transformá-lo em artefato antes de disparar a primeira
  requisição contra o alvo. Use sempre que o pedido for "caçar bug em X",
  "começar no programa Y", "analisa esse alvo", ou quando existir apenas o nome
  do programa e nenhum `SCOPE.md` na sessão. Basta o nome: `radar.mjs resolve`
  acha plataforma e slug no índice e captura. Também use para revalidar escopo de
  engajamento já aberto, porque escopo e faixas mudam. NÃO use para caçar, para
  escrever relatório, nem para avaliar submissão (isso é
  bug-bounty-pre-submission-gate).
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

# Scope-First — o escopo vem antes do alvo

Regra dura: **nenhuma requisição contra o alvo antes de existir um `SCOPE.md` capturado da plataforma nesta operação.** Escopo de memória, de resumo de sessão anterior ou de "eu lembro que era P3 até 750" não é escopo — é chute com carimbo.

O custo de pular isso já foi medido: um bloco inteiro queimado em um alvo cujo caminho de acesso exigia convite, e outro em um alvo que a plataforma bloqueia por challenge, enquanto a superfície realmente aberta do mesmo programa (Fishbowl, HTTP puro, 200/401) ficou intocada. O erro não foi técnico: foi começar sem ler o escopo vigente.

## Passo 1 — capturar

O nome do alvo basta. Não peça plataforma, slug nem arquivo: o resolver já tem o
índice (934 programas, cache do radar) e devolve os dois.

```bash
node bugbounty-ops/radar.mjs resolve visa
```

```
Visa  ->  h1:visa

  platform   hackerone
  slug       visa
  status     eligible
  command    node bugbounty-ops/scope-first.mjs hackerone visa
```

Para resolver e capturar na mesma chamada:

```bash
node bugbounty-ops/radar.mjs resolve visa --exec
```

`--exec` roda o `scope-first.mjs` com a plataforma e o slug resolvidos e propaga o
exit code dele. Um comando, um artefato.

| exit do `resolve` | significado | ação |
|---|---|---|
| 0 | resolvido (e capturado, com `--exec`) | seguir para o passo 2 |
| 3 | nome ambíguo — lista os candidatos com `key` e status | repetir com o `key` exato |
| 4 | não encontrado no índice | usar a forma explícita abaixo |
| 5 | alvo **morto** (saturado, sem bounty, fila travada) | não capturar; escolher outro |

Alvo morto não é obstáculo técnico, é decisão de investimento: `duplicate-flood`
significa que o programa recebe centenas de relatórios e resolve quase nenhum —
seu achado entra numa fila parada. `--force` existe, mas exige motivo escrito no
relatório de abertura.

Forma explícita, para o que o índice não cobre — Immunefi, programa privado, link
que você já tem na mão:

```bash
node bugbounty-ops/scope-first.mjs hackerone <handle>
node bugbounty-ops/scope-first.mjs bugcrowd <slug>
node bugbounty-ops/scope-first.mjs intigriti <company>/<handle>
node bugbounty-ops/scope-first.mjs https://bugcrowd.com/engagements/<slug>
```

Se o programa é novo e o `resolve` não acha, o cache está velho: `node
bugbounty-ops/radar.mjs refresh` antes de tentar de novo.

Saídas: `bugbounty-ops/scopes/<plataforma>-<slug>/SCOPE.md` e `scope.json`.

| exit | significado | ação |
|---|---|---|
| 0 | escopo capturado, ≥1 ativo elegível | caça liberada |
| 2 | sem escopo público (locked/privado/vazio) | **PARAR** e reportar o bloqueio exato |
| 1 | erro de captura (slug errado, mudança de endpoint) | corrigir antes de qualquer coisa |

## Passo 2 — ler o que o programa declarou

Antes de pensar em fatia, extrair do `SCOPE.md`:

1. **Lista literal de ativos** e o tipo de cada um (web, api, mobile).
2. **Faixas P1–P5**, incluindo `null` — `null` costuma significar **fora de escopo**, não "a definir".
3. **Foco declarado pelo programa por ativo** (no Bugcrowd vem na coluna Focus Area(s)). Isso decide a fatia: o ativo marcado "Broken Access Control" é onde BOLA/IDOR rende; o marcado "Injection" é onde injeção rende.
4. **Out of scope explícito** — inclui páginas institucionais, blog, help center.
5. **Exclusões** (P5, DoS, rate limit, user enumeration, self-XSS, clickjacking, public API schema).
6. **Contadores de saturação**: Hall of Fame, relatórios pagos, média de pagamento, known issues. Isso é risco de duplicata, e risco de duplicata pesa mais que o teto do prêmio.

## Passo 3 — sondar a borda, não o alvo

Ainda não é caça: é saber o que responde. Para cada ativo in-scope, uma requisição de topo e registrar código + `Cf-Mitigated` + `Location`.

- `200` → superfície aberta, testável por CLI.
- `401`/`403` JSON → API viva, exige credencial.
- `403` com `Cf-Mitigated: challenge` → desafio gerenciado: só browser com `cf_clearance` passa. Não é bloqueio, é custo.
- `404` na raiz de um caminho `/*` → é rota de SPA, não endpoint; a API mora em outro host.
- `307`/`308` para outro locale → geo-redirect; teste na variante literal do alvo.

Registrar isso no relatório de abertura. O padrão "o alvo que o programa mais quer é o que está fechado por convite" aparece justamente aqui.

## Passo 4 — decidir o palco

Só agora escolher a fatia, e por evidência de borda:

- ativo aberto a CLI + cadastro self-service → é onde S1/S3/S4/S6 rodam de verdade;
- ativo com challenge → depende de sessão de browser; planejar o custo;
- ativo com convite/aprovação → **condicionado**; não forçar, não contatar comercial;
- mobile → só com dispositivo/proxy; se não houver, declarar fora de alcance e não fingir cobertura.

## Anti-padrões que já custaram tempo

- Wildcard `/*` lido como "todos os subdomínios". Não é: subdomínio não listado está fora.
- "É da mesma empresa, então dá para reportar" — pode, mas **inelegível a prêmio**. Não gasta tempo.
- Localização (`.com.br`, `.de`) tratada como alvo novo: mesma base de código, **um pagamento só**.
- Conta fora do domínio exigido pela plataforma (`@bugcrowdninja.com`): relatório inelegível, mesmo com achado real.
- Known Issues em 401 tratado como "não existe known issue". 401 é lacuna de registro; capturar pelo browser autenticado.

## Critério de saída

A caça só começa quando existem, no disco: `SCOPE.md` com timestamp, lista de ativos com status de borda, e a fatia escolhida com justificativa. Sem isso, o trabalho é preparação — e preparação se declara como tal.

O exit code confirma:

```bash
node bugbounty-ops/esteira/ctl.mjs preflight --target <slug> --stage scope
```

`0` libera · `2` significa sem escopo, escopo ilegível ou captura com mais de 7 dias — recapturar antes de mirar. O preflight lê o `scope.json` que você acabou de anexar; ele não substitui a captura, só confirma que o que está no disco é usável.
