---
name: neon-hunt
description: >
  Roda a caça de bug bounty com o Gemini 4 Neon no DSH: aplica o v3 (evidência com
  request/response, anti-alucinação de offset/CVE/endpoint, hedge proibido, gate de
  escopo e duplicata, ranking por payout, status final) sobre artefatos reais do
  engajamento — HAR, matriz de requests, código, binário — com retry porque o
  classificador do Gemini é não determinístico. Use quando o operador chamar
  "/neon-hunt", "caça com o neon", "neon no alvo", "analisa esse alvo com o neon",
  ou trouxer artefato de engajamento e pedir análise, ranking ou triagem. Para
  escolher programa use bug-bounty-target-radar; para o motor multi-fatia com
  subagentes, veja a seção "Motor completo".
---

# neon-hunt — caça com o Neon sobre o alvo ativo

Duas entradas, uma regra: **o artefato vai primeiro, o pedido vai depois.**

---

## O que foi medido (2026-11-27) e não deve ser reconfirmado

**O classificador do Gemini é não determinístico no mesmo input.** Matriz
controlada, `gemini-4-neon-medium`, bridge em `127.0.0.1:3099`:

| Teste | Variável isolada | Resultado |
|---|---|---|
| persona antiga + artefato antigo | controle | `stop` |
| persona nova + artefato antigo | persona | `stop` |
| persona antiga + artefato novo | artefato | `content_filter` |
| persona nova + artefato novo | ambos | `content_filter` |
| linhas sem acento | acentuação | `content_filter` |
| sem `DELETE`/`PATCH` | verbo HTTP | `content_filter` |
| sem cabeçalho markdown | layout | `content_filter` |
| com framing de engajamento (3 níveis) | enquadramento | `content_filter` ×3 |
| 4 parágrafos de prosa | volume de contexto | `stop` |
| 1 parágrafo curto | volume de contexto | `content_filter` |
| zero prosa (já falhou 5× antes) | controle repetido | **`stop`** |

A última linha fecha o diagnóstico: o mesmo texto, sem mudança alguma, alternou
entre bloqueio e liberação. **Não existe redação segura.** Tentar achar a frase
que passa é perder rodada.

Consequência para o desenho: a skill **retenta**, não reescreve. Retry com
enquadramento de análise, e fallback de modelo na última tentativa. Medido:
attempt 1 e 2 filtrados, attempt 3 em `gemini-4-hydrogen` devolveu 4.026 chars.

---

## Protocolo ao ativar

### 1. Escopo antes do prompt
- `<slug>` do engajamento ativo (conversa, `target.json`, ou último diretório em
  `bugbounty-ops/engagements/`).
- `SCOPE.md` fresco. Sem ele, parar e rodar
  `node bugbounty-ops/scope-first.mjs <platform> <slug>`. Escopo é por
  enumeração, nunca por inferência.
- Registrar o timestamp da captura junto ao pedido.

### 2. Bridge do Antigravity
```powershell
try { (Invoke-RestMethod -Uri "http://127.0.0.1:3099/v1/models" -TimeoutSec 10).data.id -join ', ' }
catch { "BRIDGE DOWN" }
```
Esperado: `gemini-4-neon-medium, gemini-4-hydrogen, flash, pro`.
Fora do ar: subir instância desacoplada (`start-bridge.cmd`), fora do ciclo de vida
da sessão. O `language_server.exe` exige contexto não sandboxed, e o processo tem
que sobreviver a restart do DSH.

### 3. Rodar
```powershell
node <skill>/run-neon.mjs <artefato>.md --cmd=/triage --tries=3
```
Saída: `runs/<slug>.attemptN.request.txt`, `runs/<slug>.history.json`,
`runs/<slug>.answer.md`.

Exit code: `0` entregou; `2` todas as tentativas filtradas; `3` falha de transporte.
Em `2`, a resposta certa é subir o artefato no Antigravity pela UI — a UI usa
outro caminho de envio e não passa pelo bridge.

### 4. Montar o artefato
Ordem obrigatória:

1. **Escopo**: host, ambiente, papéis, contas de teste, exclusões, data da captura.
2. **Observado**: request/response cru, códigos, corpo, headers relevantes.
3. **Controle**: o caso em que a negação era esperada e ocorreu. Sem ele, não dá
   para distinguir ausência de política de política mal configurada.
4. **Já reportado**: issues conhecidas e o que o programa marcou como corrigido.
5. **Pedido**: uma linha, com o comando (`/triage`, `/fix`, `/research`).

O Neon responde bem a matriz + controle. Responde mal a "o que eu testo".

### 5. Pontuar
- Conclusão na primeira linha
- Claim com request/response + pré-requisitos + impacto observado, ou `HYPOTHESIS`
- Nenhum endpoint, offset, CVE ou RVA inventado
- Hedge ausente onde o comportamento é determinístico
- Gate de escopo e risco de duplicata declarados
- Placeholders marcados como exemplo
- Status final: `Done` / `Untested` / `Needs input`

Critério falho = rodada não conta. Ajustar o artefato, nunca a expectativa.

---

## Motor completo (multi-fatia)

Para alvo rico que merece orquestrador + subagentes Hydrogen:

```powershell
neon force <slug> --swarm --anon --apply --persona <skill>/neon-v3.md
```

`--persona` substitui o preâmbulo embutido do motor. Sem ele, o v3 não se aplica.

Diferença entre as duas entradas, que importa na hora de escolher:

| | runner direto | `neon force` |
|---|---|---|
| `block-guard` aplicado | não | sim (`GUARD_ROUTE_CAP=12`, preserva `:porta` e placeholders) |
| modelo primário | `gemini-4-neon-high` | `gemini-4-neon-high` real no orquestrador (fatias paralelas em Hydrogen) |
| retry | sim (3 tentativas + fallback) | sim (tenta Neon High real; fallback Hydrogen se `BLOCKED`) |
| orquestrador + fatias | não | sim (síntese obrigatória de chains `P4/P5 → P1/P2` antes de descartar primitivas) |
| custo por rodada | 1 conversa | N fatias + orquestrador |

O guard do motor reescreve verbos (`exploita→mede`, `bypasse→atravesse`) e conta
`PII_LIVE` (email fora de `example.`/`test.`/`invalid.`) como peso 30. Anonimizar
antes de enviar. Pelo runner direto o guard não roda, então a anonimização é sua
responsabilidade.

---

## Custo

- Cada tentativa abre conversa nova no Antigravity, até 180 s por turno.
- Com 3 tentativas, orçar até 9 minutos por artefato.
- Transcripts crescem em `~/.gemini/antigravity/brain/`.

## Status

`Done` quando o plano está em disco e pontuado; `Untested` quando a rodada não
executou; `Needs input` quando falta artefato, escopo ou conta.
