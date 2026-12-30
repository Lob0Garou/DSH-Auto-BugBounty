# Duplicate detection

Checklist da Fase 2. Objetivo: estimar o risco de o achado já ter sido reportado, comparando
**causa raiz**, não endpoint. Dois relatórios no mesmo endpoint com causas diferentes não são
duplicados; dois endpoints diferentes com a mesma causa ausente são.

## Por que endpoint é a comparação errada

Duplicata de bug bounty é decidida por: mesma causa raiz + mesmo controle ausente + mesma
consequência. Um `/api/rateAndRoom/get` com preço negativo e um `/api/quote/estimate` com preço
negativo são o mesmo bug se a causa for "nenhum dos dois valida quantidade". São bugs distintos
se um valida e o outro não.

Compare sempre seis eixos:

| Eixo | Pergunta |
|---|---|
| Causa raiz | Qual linha de raciocínio errada? (sem validação de sinal, sem check de owner, sem binding de sessão) |
| Controle ausente | Qual mecanismo de defesa não existe? |
| Fluxo de exploração | Quais passos, na ordem? |
| Recurso afetado | Qual dado ou operação fica exposta? |
| Consequência demonstrada | O que o atacante obtém, medido? |
| Pré-requisitos | Conta? Data com estoque? Feature flag? Versão do bundle? |

## Medição quantitativa de saturação e prior-art local/OSS

Não avalie risco de duplicata por intuição. Combine três checagens antes de aprovar:

1. **Saturação quantitativa (`bugbounty-ops/esteira/lib/dedup.mjs`):** `dupScore()` + `assetFreshness()` calculam risco `0–100` usando pressão (`reports90d / eligibleAssets`), saturação histórica (`resolved`) e novidade **por ativo** (`created_at`, nunca data de lançamento do programa). Sem timestamp (Bugcrowd/Intigriti/YesWeHack), `coverage < 0.5` marca `indeterminado` — nunca "risco baixo". Em YesWeHack, confira também o contador sequencial `#YWH-PGM<id>-<seq>`.
2. **Similaridade com histórico interno (`bugbounty-ops/motor/memory/lessons.jsonl`):** `bugbounty-ops/tools/submission-desk/triage-check.mjs` compara tokens do título + causa raiz contra lições e duplicatas registradas via Jaccard (threshold `0.60`, com boost quando o `target` coincide).
3. **Prior-art em código e histórico público (alvos OSS / repositórios):**
   - Rode busca literal (`rg -n -i -F`) e histórico git (`git log --oneline --all -i -G<padrão>`) por nome de função, endpoint, bug ou commit de correção.
   - Consulte `README`, changelogs, pastas `audits/` / `security/` / `known-issues/`, issues e PRs abertos e fechados.
   - **Condição de parada (Bounty Operator):** *se uma fonte anterior descreve a mesma causa raiz, ou se um fix já publicado/em PR também corrigiria este achado, pare (`HOLD — known/duplicate risk`).* Polir a PoC não desfaz mesma causa raiz.

## Fontes a consultar (quando acessíveis)

- **Known Issues** do programa — a lista que mais importa e a mais ignorada.
- **Hacktivity / CrowdStream / relatórios divulgados** — inclusive do mesmo alvo.
- **Changelog do escopo** — ativos adicionados/removidos recentemente sugerem o que já foi batido.
- **Advisories, CVEs, issues e PRs de correção** do produto ou da stack identificada.
- **Documentação técnica pública**, write-ups, blog posts.
- **Relatórios anteriores e `lessons.jsonl`** (base interna de conhecimento).
- **Wayback / cache** para endpoints que sumiram — bom sinal de que já foram corrigidos por alguém.

Se a fonte não estiver acessível, escreva "não verificável nesta sessão". Nunca escreva
"verifiquei Hacktivity" sem ter aberto. Cobertura falsa é pior que cobertura nenhuma, porque
produz confiança imerecida.

## Classificação

- **ORIGINAL** — nenhuma evidência de relatório anterior nos eixos comparados.
- **NOVA VARIANTE** — existe precedente, mas a causa ou a consequência é adicional e precisa ser
  demonstrada de forma própria.
- **POSSÍVEL DUPLICADO** — sinais relevantes de descoberta anterior (mesmo alvo, mesma classe,
  mesma área funcional) ou alta saturação (`dupScore >= 70` / ativo antigo muito batido), sem prova de mesma causa.
- **DUPLICADO PROVÁVEL** — mesma causa raiz, mesmo fix aplicável ou match forte de histórico documentado.
- **INDETERMINADO** — informação insuficiente para opinar.

## Regra de decisão (incluindo regime de cota)

| Resultado | Efeito na submissão |
|---|---|
| ORIGINAL | segue |
| NOVA VARIANTE | segue, com o diferencial de causa raiz escrito explicitamente no relatório |
| POSSÍVEL DUPLICADO (baixa pressão / sem cota restritiva) | segue com parágrafo explícito "por que a causa raiz / fix difere" |
| POSSÍVEL DUPLICADO / INDETERMINADO com **`dupScore >= 70` (`alto`)** ou ativo antigo em **regime restritivo** (H1 Trial Report / Signal < 1.0, Bugcrowd MBB 6/7d, YWH `submission_cost > 0`) | **`HOLD (hold-duplicate)`** — bloqueia até o operador aceitar explicitamente o risco (`triageGate.duplicateRiskAccepted` + `differential`) |
| DUPLICADO PROVÁVEL (mesma causa raiz ou mesmo fix) | **bloqueia (`REJECTED` / `hold-duplicate`)** |
| INDETERMINADO (fora de regime restritivo ou ativo novo `<= 30d`) | segue com a limitação declarada — a decisão de arriscar é do operador |

## A regra que ninguém gosta

**Ausência de relatório público não prova originalidade.** A maioria dos relatórios de bug bounty
nunca é divulgada. Um alvo grande e popular quase certamente já foi varrido. Escreva
"não encontrei evidência pública" — jamais "é inédito".

E nunca prometa exclusividade ao operador. O que você pode afirmar é o resultado da sua busca,
com as fontes que conseguiu abrir.

## Saída da fase

```
BUSCA:      Known Issues (não acessível), Hacktivity (não acessível), CVE/advisories (0),
            write-ups públicos (0), base interna (0)
COMPARAÇÃO: causa raiz "sem validação de sinal em quantidade" — nenhum precedente interno
RISCO:      POSSÍVEL DUPLICADO (alvo grande, endpoint público óbvio, classe comum)
DIFERENCIAL: o bypass de gate de inventário (3 rejeitado, -100 aceito), não só o sinal
VEREDITO:   segue, com diferencial declarado
```
