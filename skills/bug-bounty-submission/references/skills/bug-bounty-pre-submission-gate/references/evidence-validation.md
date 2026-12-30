# Evidence validation

Checklist das Fases 3 e 4. Objetivo: provar que a falha existe e que o impacto alegado é o que a
resposta mostra — nem mais, nem menos.

## Before reporting anything

Before reporting anything, ask and answer these. If the answer to all of them is no, do not report it — but never delete it; keep it in your notes as evidence for later.

1. Can a real person be harmed? Stealing their account, their session, their private data, doing things as them, or deleting what is theirs. Only counts if you actually did it and captured the proof — "an attacker could" is not proof.

2. Can the platform itself be harmed or misused? Reading data that was never meant to be public, reaching systems or files that should be internal, executing actions that should require permission, or making it crash or stop serving.

3. If it is a leaked credential: was this credential meant to be shipped to every visitor, or is it a private one that opens doors the public is not allowed through? A credential is only reportable when it unlocks data or actions that a normal visitor cannot touch — and you must show what it unlocked, not just that it exists.

4. If the only thing you can say is "this helps me learn about the target, or helps another attack later" — that is a note, not a report. It stays in your notes forever; you do not lose it, you just do not submit it alone.

5. If a weakness only matters when combined with something else, report it only after you complete that combination. Until then it is half a finding — keep the half, finish the chain, then report the whole.

6. When in doubt, do not drop it — downgrade it. If the impact is real but small, report it at the honest small level. The rule removes noise, not honest small findings.

7. Rejection here never means the surface is finished. A thing that fails the gate today is often the opening move of the thing that passes tomorrow. Keep hunting the same surface from the new angle.

## Padrão de evidência aceitável

Uma afirmação é **suportada** quando existe:

1. **Request bruto de fio (wire-level)** — método, URL, versão HTTP, headers relevantes e corpo exato em bloco colável no texto (**regra escrito-somente da Intigriti**: o triador reproduz sem abrir screenshots).
2. **Response bruto literal do servidor** — salvo em arquivo `.http`, `.eml` ou troca JSON com status + headers + corpo string literal (nunca JSON resumo fabricado por agente, causa real do fechamento `Not Applicable` do caso `77d93045`).
3. **Par de controle / matriz diferencial** — mesmo request com a única variável alterada, mostrando o caso que deveria ser rejeitado e o que foi aceito, com remoção de payloads injetados antes da comparação de corpos.
4. **Data e cadeia de integridade** — timestamp UTC da medição e, quando aplicável para scripts/PoCs, captura determinística + cadeia SHA-256 (`capture` + `replay MATCH`).
5. **Reprodutibilidade independente** — um terceiro chega ao mesmo resultado seguindo apenas as instruções escritas.

Sem o item 3, você tem um resultado, não uma falha. `200 OK` onde você esperava erro só é achado
se você mostrar o mesmo endpoint devolvendo coisa diferente quando deveria.

## O que não é evidência

- Resumo de agente anterior, por mais detalhado que seja — incluindo JSONs de resumo (`{"status": 200, "summary": "..."}`) sem headers e corpo bruto do servidor.
- Screenshot sem o request e os parâmetros visíveis por escrito.
- JSON reconstruído de memória — se não está no arquivo de resposta, não aconteceu.
- "O comportamento é consistente com X" — isso é hipótese, e hipótese não se submete.
- Número citado arredondado ou "aproximado" quando o servidor devolveu valor exato.
- Saída crua de scanner (Nuclei, Dalfox, Burp) ou análise de IA sem confirmação manual reproduzível.

## Protocolo diferencial de duas contas (BOLA / IDOR / BAC)

Para autorização horizontal, vertical ou cross-tenant, use duas contas controladas (sem tocar dados de terceiros):

1. **Conta B (proprietária) → recurso `id_B`:** devolve `200` com marcador único de `B` (prova que o recurso existe e funciona).
2. **Sem sessão / papel proibido → `id_B`:** devolve `401/403` (prova que o recurso exige autorização).
3. **Conta A (atacante) → sentinela inexistente (`999999999` / UUID zerado):** devolve `403/404` (prova que a rota valida posse/existência e descarta eco cego).
4. **Conta A → `id_B`:** mesma operação de `B` devolve `200` com o marcador único de `B` no corpo bruto (prova a quebra da fronteira de autorização).

## Teste do controle pareado, matriz 2×2 e remoção de eco

A forma canônica:

```
variável = 1        -> 200, valor positivo, objeto de preço presente
variável = 3        -> 200, lista vazia   (rejeitado por estoque)
variável = -100     -> 200, valor negativo (aceito)      <-- assimetria = falha
variável = 0        -> 200, exceção interna (sem validação)
```

Duas verificações obrigatórias contra falsos positivos diferenciais:

- **Remoção do eco de payload (`stripPayloads`):** remova o ID ou payload injetado antes de comparar corpos de ataque e controle. `"Match not found: 2"` vs `"Match not found: 999999"` vira `"Match not found: "` em ambos — sem divergência real (`differential` reprova).
- **Matriz 2×2 (sessão × variante):** em bypasses de borda/WAF/encoding, teste `com sessão` vs `sem sessão` contra `literal` vs `variante`. Se `enc_on == lit_on` e `enc_off` só troca `403/0 B` por `401/195 B` sem dado nenhum, não há bypass.

## Oráculos externos e integridade determinística

- **Oráculos fora do LLM:** priorize sinais objetivos do alvo — divergência diferencial (`differential`), callback OOB controlado (`interactsh` — callback confirma, silêncio **não** refuta) e timing ladder proporcional acima do ruído. Falha de rede ou timeout é **inconclusivo**.
- **Cadeia de captura e replay (`poc-hash-chain`):** para PoCs em script/CLI, registre comando, inputs, stdout/stderr, timestamps e links SHA-256 (`capture` + `replay MATCH`) com redação de segredos antes de gravar em disco. Hashes comprovam integridade pós-captura e estabilidade do replay — não substituem controle negativo nem autorização.

Três leituras possíveis, e você precisa dizer qual é:

1. **comportamento esperado** — o endpoint responde a entrada válida, nada estranho;
2. **bug de implementação** — erro 500, exceção, stack trace; é qualidade, não autorização;
3. **falha de segurança** — o controle existia, deveria barrar, e não barrou.

Só a leitura 3 vira achado de segurança. Erro 500 é frequentemente P5 no máximo.

## Descartar explicações alternativas

Antes de aceitar o resultado, elimine:

- **cache** — repita com `Cache-Control: no-cache`, verifique `age`, `x-cache`, `cf-cache-status`;
- **mock / fixture** — o dado é semeado para demonstração? há indício de ambiente de teste?
- **espelho de build** — host `dl…`, `qa…`, `stg…` responde igual por paridade, não prova produção;
- **dado artificial** — preço negativo pode ser sentinela de "indisponível"? teste com valores
  vizinhos para ver se o padrão se mantém;
- **intermitência** — repita 10x. Se o mesmo request alterna entre sucesso e erro, a sua hipótese
  não explica o comportamento, e você precisa dizer isso;
- **coerção silenciosa** — o servidor aceitou a string `"-2"` e rejeitou `-2.0`? então o limite é
  o tipo do token JSON, não uma regra de negócio. Isso muda a causa raiz que você vai relatar.

## As três caixas de impacto

Classifique toda afirmação de impacto em uma delas, e nunca deixe uma escorregar para outra:

**A — demonstrado.** Você executou e tem a resposta bruta. Ex.: "o endpoint devolve
`totalPrice: -12852.40` para quantidade negativa, sem autenticação".

**B — plausível, não demonstrado.** O mecanismo fecha, falta o passo final. Ex.: "se um serviço
interno consumir esse `totalPrice` sem revalidar, ele recebe valor negativo". Vai no relatório
como limitação, com a razão do bloqueio.

**C — hipotético.** Sem evidência. Ex.: "isso pode levar a perda financeira". Não vai.

## Armadilhas vistas em campo

| Armadilha | Como detectar | Correção |
|---|---|---|
| Confundir garantia de cartão com cobrança | ler o texto do próprio alvo (`guaranteeDescription`) | rebaixar e reescrever |
| Confundir emissão de token com autorização | usar o token em endpoint protegido e ver a resposta | se não abre nada, não é falha de autorização |
| Confundir retorno com persistência | tentar o passo seguinte e ver onde para | declarar o gate exato que bloqueou |
| Confundir IV fixo com repetição de ciphertext | comparar mensagens de mesma chave | se a chave é nova por mensagem, IV fixo não repete nada |
| Confundir campo refletido com XSS | testar contexto de execução real | refletir ≠ executar |
| Confundir erro 500 com bypass de auth | ver se o erro ocorre antes ou depois do gate | erro interno prova fragilidade, não acesso |
| "Encontrei N endpoints" | N não é impacto | só entra o que tem consequência medida |

## Saída da fase

```
REPRODUÇÃO:  independente, 2026-11-04, 2 hosts, sem cookie
PAR DE CONTROLE: roomCount 3 -> data:[] | roomCount -100 -> totalPrice -642620.00
CONTROLE NEGATIVO: roomCount 0 -> "Attempted to divide by zero."
ALTERNATIVAS DESCARTADAS: cache (n/a, POST), mock (dados de tarifa reais), espelho (mesmo
            resultado em produção), dado artificial (linearidade exata em toda a faixa)
ESTABILIDADE: 6/6 chamadas consistentes
IMPACTO A: preço negativo retornado sem auth + gate de inventário burlado
IMPACTO B: total negativo persistido em reserva — NÃO DEMONSTRADO, createBooking bloqueia antes
IMPACTO C: perda financeira — sem evidência, não citar
```
