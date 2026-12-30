# VRT severity mapping

Checklist da Fase 5. Objetivo: classificar pelo impacto demonstrado, não pelo nome da categoria.

## A regra que resolve 80% dos casos

A VRT descreve a **categoria**, não o seu achado. Se a categoria não descreve o seu achado, não
force a mais próxima: declare que não há e classifique pelo impacto. Forçar categoria é a forma
mais rápida de o triager rebaixar o relatório inteiro.

Antes de escolher, pergunte: *a prioridade daquela categoria pressupõe uma consequência que eu
demonstrei?* Se não, a categoria não é sua.

## Onde a VRT 1.19 coloca (e não coloca) lógica de negócio

Fatos verificados na versão 1.19:

- **Não existe** categoria genérica "Business Logic Errors" para alvos web. Removida do modelo.
- `Price or Fee Manipulation` é **P2**, mas vive exclusivamente em
  `Decentralized Application Misconfiguration > Marketplace Security` — contexto blockchain.
  Citar essa categoria para um alvo web é erro de mapeamento, e o triager vê na hora.
- Os equivalentes web caem em `Improper Input Handling` (variantes P5) ou em
  `Server Security Misconfiguration` (P4/P5 conforme o caso).
- `Cryptographic Weakness > Insufficient Entropy > Initialization Vector (IV) Reuse` é **P5**.
  `Predictable IV` é **P4**.
- `Broken Access Control (BAC) > IDOR` escala por objeto: `View Sensitive Information (Iterable)`
  P3, `Modify Sensitive Information (Iterable)` P2, `Complex Object Identifiers GUID/UUID` P4,
  `View Non-Sensitive Information` P5.

Sempre reconfirme na versão vigente antes de citar — a VRT muda. Se não puder confirmar, escreva
"categoria não confirmada na versão vigente" em vez de afirmar.

## Escada de decisão por impacto

| Impacto demonstrado | Faixa defensável |
|---|---|
| RCE, SQLi com dados, auth bypass administrativo | P1 |
| Acesso a dado de outro usuário, escalada de privilégio, IDOR de escrita | P2 |
| IDOR de leitura de dado sensível, SSRF interna com dado | P3 |
| Manipulação de valor/lógica sem persistência, erro interno alcançável, exposição de metadado | P4 |
| Hardening, header, versão de software, práticas | P5 |

Manipulação de preço/lógica sem prova de persistência é **P4**, não P2. O salto para P2 exige
mostrar que o valor manipulado é consumido por algo que age.

## CVSS quando pedido

Use CVSS 3.1 apenas se o programa usar CVSS. Para lógica de negócio, o vetor costuma ficar:

```
AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:L/A:N   -> 5.3 (médio)
```

Justificativa: sem autenticação (`PR:N`), sem interação (`UI:N`), impacto em integridade limitado
(`I:L`) porque a alteração não foi persistida, nada de confidencialidade ou disponibilidade.
Se houver persistência demonstrada, `I:H` e o score sobe. **Não suba `I` sem persistência.**

## A pergunta adversarial obrigatória

Escreva literalmente, no relatório de auditoria:

> "Qual é a classificação mais baixa que um triager tecnicamente competente poderia justificar
> com estas evidências?"

Essa é a nota recomendada. Motivos:

- se você propõe P3 e o piso é P5, você entrega ao triager a decisão fácil de rebaixar 2 níveis;
- se você propõe o piso e defende bem, o rebaixamento já não é possível — não há para onde descer;
- credibilidade se acumula entre relatórios. Um P4 bem defensável vale mais que um P2 rebaixado.

## Inflação — sinais de que você está fazendo

- A severidade depende de uma consequência que você não testou.
- Você usa "pode levar a", "potencialmente", "em teoria" na seção de impacto.
- Você cita a categoria pelo nome para justificar a nota, e não o efeito medido.
- A proposta subiu depois de você ver a tabela de recompensas.
- Você precisa de uma cadeia de duas falhas e só tem uma.

## Deflação — sinais de que você está fazendo

- O achado tem persistência demonstrada e você classificou como P5 por modéstia.
- O acesso cruzado de dados é real e você chamou de "informativo".
- Você reduziu porque o alvo é grande e você assumiu que seria duplicata.

## Saída da fase

```
PROPOSTA DO AUTOR:  P4
IMPACTO DEMONSTRADO: preço negativo retornado + bypass de gate de inventário, sem persistência
PISO DEFENSÁVEL:    P4 (com argumento de P5 se o programa tratar "sem persistência" como info)
TETO:               P3, apenas com prova de que o valor é consumido a jusante
CATEGORIA:          nenhuma categoria VRT web descreve isto; NÃO citar Price or Fee Manipulation
                    (blockchain-only). Classificar como input validation / lógica de negócio.
RECOMENDAÇÃO:       P4
```

## O formulário real do Bugcrowd (verificado 2026-11-04)

Isto corrige um erro comum de quem escreve o prompt de submissão: **não existe campo
"Severity" no formulário**. A prioridade não é selecionada pelo pesquisador.

- A seção chama-se **"Technical severity"** e contém **apenas** o dropdown **"VRT Category"**.
  A prioridade P1–P5 é derivada da variante VRT escolhida e fixada pelo triager.
- O dropdown tem **38 opções**: as 37 categorias raiz da VRT 1.19 mais **`Other`** na 38ª
  posição. `Other` fica **fora** da taxonomia e é o mecanismo oficial para achados sem
  categoria. Selecioná-lo não afirma severidade nenhuma — deixa a classificação para o triager.
- P4, nesse contexto, é **sugestão escrita no corpo da Description**, nunca uma seleção.
  Escreva `Suggested priority: P4` e justifique com o impacto demonstrado.
- Checkbox obrigatório: `#submission_terms_and_conditions` — "I have followed the brief and
  agree to Bugcrowd's terms & conditions".
- Botão final: `Report vulnerability` (`button.bc-btn--positive`).
- Campos: `#submission_caption` (title), `#submission_bug_url` (URL, optional),
  `#submission_description` (Markdown), `Attachments (optional)`.

Consequência para o gate: um relatório que diga "configure Severity = P4" está descrevendo um
formulário que não existe. Isso é `FAIL` de conformidade, não detalhe de redação. A ausência de
categoria VRT honesta **não bloqueia** a submissão — `Other` resolve — mas obriga a declarar no
corpo por que nenhuma categoria serve.

Programas **MBB (Managed Bug Bounty)** mostram aviso de cota: contas novas têm 6 submissões por
7 dias e *all-time accuracy*. Um falso positivo ou uma severidade inflada rebaixada derruba a
accuracy e mantém o limite. Nesses programas, o piso defensável pesa mais ainda: um P4 aceito
vale mais que um P2 rebaixado.
