# Submission standard conformance

Checklist de conformidade. Objetivo: verificar se o relatório **está no padrão** exigido — da
plataforma, do programa e do pipeline interno — antes de discutir mérito técnico.

Rodar em dois momentos: no início (barato, estrutural) e de novo no fim, contra o texto final.
Um relatório tecnicamente correto e fora do padrão é rejeitado por triagem automática, e isso
custa a mesma rodada de reputação que um falso positivo.

## A. Padrão da plataforma

Confirme contra o formulário **vivo**, não de memória — os campos e rótulos mudam. Para detalhes por plataforma, consulte também `~/.dsh/skills/bug-bounty-submission/references/skills/submission-desk/references/platforms/hackerone.md`, `~/.dsh/skills/bug-bounty-submission/references/skills/submission-desk/references/platforms/bugcrowd.md`, `~/.dsh/skills/bug-bounty-submission/references/skills/submission-desk/references/platforms/intigriti.md` e `~/.dsh/skills/bug-bounty-submission/references/skills/submission-desk/references/platforms/yeswehack.md`.

| Item | Critério | Falha típica |
|---|---|---|
| Título | descreve a falha técnica + local + efeito; sem adjetivo dramático, sem "critical", sem emoji | "Critical RCE devastating" |
| Target | o ativo selecionado é exatamente o host testado e existe na lista do programa | escolher `*.example.com` quando o teste foi em `booking.example.com` sem dizer qual |
| VRT / Weakness | Bugcrowd: VRT vigente (`Other` na 38ª opção se nenhuma servir). H1/Intigriti/YWH: CWE/Bug Type exato | `Price or Fee Manipulation` (blockchain) num alvo web |
| Severity / CVSS | Bugcrowd: **não é campo selecionável** (derivada da VRT). H1: CVSS 4.0/3.1 ou rating. YesWeHack: CVSS 3.1 + grid de criticidade | prompt que manda "selecionar P4" no Bugcrowd, ou `S:C`/`I:H` inflado |
| Description | o que está quebrado, em 3–5 linhas, antes do contexto, com **Expected vs Actual** | começar pela história da investigação |
| Steps to reproduce | numerados; **autossuficientes por escrito** (regra Intigriti); cada passo com HTTP/curl colável | "navegue até a página e manipule o parâmetro" ou só print |
| PoC | request + response **bruto de fio** anexado e trechos colados no corpo | JSON resumo de agente ou screenshot sem request visível |
| Impact | ator + figura medida; pré-requisitos materiais em forma positiva; limites/não-alegações e impactos não medidos ficam no caso interno; zero boilerplate | "could lead to financial loss"; lista de "no production/no cross-tenant" |
| Remediation | ação técnica específica ao componente | "sanitize all inputs" |
| CVSS | só se o programa usa CVSS; validar aritmética com `validateCvss` | vetor inventado para lógica de negócio |
| Scanner output | ausente ou reconfirmado com prova manual; nunca despejo cru de scanner/IA | relatório do Burp/Nuclei colado sem prova |
| Texto triager-facing | apenas prova e fato técnico; sem nota de escopo/elegibilidade, prior-art/duplicidade, `Proposed priority`/`defensible floor`/disposição alternativa, concessão "worked as designed", lista de não-alegações, jargão de gate/revisão ou menção a IA/modelo/prompt/agente/ferramenta | "Program Scope Note", "Proposed priority: P3", "Gate 4 worked as designed", "AI-assisted" |
| Anexos externos | somente PoCs, receipts brutos e fontes/trechos do alvo; nenhum `prior-art-check`, `desk-*`, `quality-gate`, `neon-*`, `review-handoff`, `case.json`, `revision.json`, `scope.json`, nota interna, prompt/chat log ou bundle interno de revisão | anexar o ZIP inteiro da revisão interna |
| Credenciais / PII | ausentes do texto e dos anexos (inclusive `.eml` e `.http`) | token de sessão ou e-mail real no print/anexo |
| Terms & conditions | confirmações obrigatórias do formulário marcadas somente com autorização | botão de submit desabilitado ou validação silenciosa |
| Rascunho | editar o rascunho já criado pela plataforma, não abrir nova submissão | dois rascunhos / submissão duplicada |

Regras que a plataforma cobra e que quebram submissão:

- Um achado por submissão. Relatório com "também encontrei X" é descartado ou dividido.
- Título não pode conter o nome do cliente ou do ativo em caixa alta.
- Anexo acima do limite de tamanho é truncado silenciosamente — confira antes.
- Idioma: o padrão da plataforma é inglês, salvo o programa dizer outro.

## B. Padrão do programa

| Item | Critério |
|---|---|
| Ativo | está na lista in-scope, literal, com o wildcard correto |
| Atividade | não está na lista de exclusões de **atividade** (não de ativos) |
| Conta | segue a regra de conta de teste (ex.: domínio do programa) |
| Formato exigido | template, campos obrigatórios, idioma, prazo de reteste |
| Known Issues | o achado não está listado como não-remunerável |
| Duplicata | diferencial escrito, se houver precedente |
| Divulgação | o relatório não viola a política de divulgação |

## C. Padrão interno do pipeline

| Item | Critério |
|---|---|
| Manifest | `case.json` + revisão `submission-case/v1` (ou legado `EVIDENCE-<achado>.yaml`) com toda claim classificada |
| Coerência | o relatório não contradiz o manifest (claim `plausible` não vira fato no texto) |
| Reprodutibilidade | o `curl`/HTTP do documento executa como escrito, do zero (`raw-http` / `differential` / `poc-hash-chain` quando aplicável) |
| Rastreabilidade | cada afirmação aponta para um arquivo de prova existente no pacote extraído |
| Gate & Triage-check | `node bugbounty-ops/tools/submission-desk/desk.mjs triage-check --case <caseDir>` passa (`ok: true`) com `strongestCounterargument` resolvido; aprovação feita por quem não descobriu nem redigiu |
| Texto triager-facing | `node bugbounty-ops/tools/submission-desk/triager-ammo-scan.mjs --file <report.md> --fail-on high` exit 0 (`summary.high == 0`); `triage:triager-facing-text` e `triage:attachment-hygiene` passam; cada `medium` foi reescrito como constraint positivo ou movido ao caso; sem IA, gate ou nota interna no relatório/anexos |
| 5 Perguntas | Reprodução, Causa, Impacto, Autorização e Integridade todas com evidência primária |

## D. O teste de fora (escrito-somente)

Um terceiro, sem acesso ao ambiente interno, sem acreditar no autor e **sem precisar abrir screenshots para montar requisições**, reproduz seguindo só o texto?

- depende de "ele vai entender o contexto" → incompleto;
- depende de ler imagem para descobrir headers/URL/body → `FAIL` (regra Intigriti);
- depende de acesso interno → declarar como pré-requisito;
- depende de acreditar no autor → não está pronto.

## Saída da verificação

Tabela com `PASS` / `FAIL` / `N/A` por item, e a evidência de cada veredito:

```
A1 Título                  PASS   "Unauthenticated negative roomCount..."  (sem adjetivo)
A2 Target                  PASS   booking.example.com, in-scope *.example.com
A3 VRT / Weakness          PASS   Other + justificativa / CWE exata
A4 Severity / CVSS         PASS   P4 / CVSS 3.1 verificado, coerente com impacto demonstrado
A5 Steps (escrito-somente) PASS   HTTP/curl colável inline, verificado nesta sessão
A6 PoC (raw wire)          PASS   receipts/wire-proof.http (headers + corpo bruto do servidor)
A7 Impact                  PASS   A/B separados; ator + medida; zero scanner slop
A8 Remediation             PASS   Range(1,max) + guard explícito
A9 Triager-facing          PASS   triager-ammo-scan high=0; sem scope/prior-art/priority/IA; anexos só prova externa
B1 Atividade / Umbrella    PASS   brief completo capturado; fora de exclusões guarda-chuva
C1 Manifest                PASS   claims classificadas, digests conferidos
C2 Texto & anexos          PASS   triage:triager-facing-text e triage:attachment-hygiene pass; medium revisado
C3 Triage-check & 5 Qs     PASS   desk.mjs triage-check ok:true; counterargument resolvido
D1 Teste de fora           PASS   reproduzido por auditor independente só com o texto
```

**Regra de decisão:** qualquer `FAIL` em A1–A9, B1, C1–C3 ou D1 impede `APPROVED`. O melhor resultado
possível é `APPROVED WITH CORRECTIONS` com a lista do que corrigir.

## O erro que este checklist existe para evitar

Relatório tecnicamente irretocável, fora do padrão, rejeitado sem leitura. Acontece mais do que
falso positivo, e é mais barato de prevenir — porque a correção é mecânica.
