# Intervenções — a biblioteca de prompts

Classe de diagnóstico → nível → prompt. Copie, preencha os slots, apague o que não se aplica. O prompt
vai **curto**: três parágrafos no máximo. Texto longo o agente lê como relatório e responde com relatório.

Slots: `{{AGENTE}}` · `{{SLUG}}` · `{{ALVO}}` · `{{ROTA}}` · `{{HIP}}` · `{{ARTEFATO}}` (path + linha) ·
`{{N}}` (número medido) · `{{DEGRAU}}` · `{{RECEIPT}}`

## Como cada prompt é construído

Cinco partes, nesta ordem: fato citado verbatim → contradição com path e número → eixo novo nomeado →
tarefa única com resultado esperado → condição se falhar. Ver `SKILL.md`. O que muda entre L1 e L3 é a
dureza da contradição e o tamanho da liberdade que sobra para o agente; o que não muda é a existência de
uma tarefa verificável.

Antes de mandar, passe o prompt por este teste. Falhou um item, o prompt está oco:

- [ ] tem um path de arquivo real do engajamento?
- [ ] tem um número que **eu** medi nesta sessão?
- [ ] tem um verbo no imperativo e um alvo concreto (`{{ROTA}}`, arquivo, spec)?
- [ ] diz o que conta como entrega, em termos de arquivo ou resposta?
- [ ] diz o que fazer se falhar?
- [ ] não cita arquivo que não sei se existe (senão: "se existir", ou o comando que o descobre)?
- [ ] caberia em outro alvo com uma troca de palavra? Se sim, tire a palavra genérica e ponha a específica.

## Limite de tamanho — regra dura

| nível | teto |
|---|---|
| L1 | 12 linhas |
| L2 | 16 linhas |
| L3 | 12 linhas, **um** passo |

Passou do teto, é L1 disfarçado de L3 e o agente responde com relatório em vez de request. Bloco de
código conta como uma linha. Breadth (8 passos numerados) é o erro clássico de quem confunde prompt
agressivo com plano de teste: o plano é o trabalho dele, não o recado.

## O que nunca entra

`talvez` · `considere` · `explore` · `avalie` · `seria interessante` · `se possível` · pergunta no fim
("consegue?") · "priorize P1" · "aprofunde" sem alvo · qualquer coisa fora da allowlist do contrato.

---

## 0. `H-FECHADO-BAIXO` — a escalada (primeira fila)

Provado abaixo do piso. O próximo passo nunca é fechar: é o degrau seguinte de
`escalada-impacto.md`. Um degrau por intervenção.

**L1**
```
{{ID}} está provado e a linha diz {{POSICAO}} com `sev: {{SEV}}`. Provado não é entregue: o programa paga
pelo que foi demonstrado, não pelo que quase foi.

Degrau: {{DEGRAU}} — {{O_QUE_ACRESCENTA}}. Não refaça o que já está provado, não mude de classe.

Entrega: {{ARTEFATO}} com o probe do degrau e o resultado {{RESULTADO}}. Degrau recusado volta com status.
```

**L2**
```
Você fechou {{ID}} em {{SEV}}/{{POSICAO}} e a estrutura para subir está no alvo: {{ESTRUTURA}}.
`fechada-INFORMATIVE` sem o último degrau tentado é achado jogado fora — e o custo aparece depois, na hora
que o programa paga por P3 e você tem um T1 na mão.

Degrau obrigatório: {{DEGRAU}}. Mede o alcance em {{MEDIDA}}.

Entrega: antes/depois com o marcador de {{OUTRO_LADO}}, gravado em receipts/. Se o degrau voltar negativo,
o negativo é o registro — com status, não com adjetivo.
```

**L3**
```
Última intervenção para não deixar {{ID}} no chão. Você tem prova; o que falta é alcance.

Faça o degrau {{DEGRAU}} agora, sozinho, sem explorar vizinhança: {{COMANDO}}.

Entrega: o exchange. `2xx` com {{MARCADOR}} = degrau vencido, achado sobe para {{NOVO_TIER}} e vira
candidato a submit. Recusado com status = fica em P3 provado e submete assim, sem rebaixar a linha.
```

---

## 1. `H-CANDIDATA-ABANDONADA`

**L1**
```
{{HIP}} está aberta em state/hypotheses.jsonl e não existe linha correspondente em state/findings.jsonl.
Hipótese aberta é dívida, não entrega: a etapa seguinte lê o arquivo e acha que ela foi provada.

Feche {{HIP}} com um probe nomeado: request cru, braço positivo, braço negativo com path aleatório
(__nc_<random>) e o resultado que separa os dois.

Entrega: linha em state/findings.jsonl com receipt, ou linha em state/dead-ends.jsonl com o probe.
Se a rota morrer antes do corpo, registre o status e suba um degrau de verbo/prefixo — não reabra a
hipótese com outra redação.
```

**L2** (L1 voltou com a mesma conclusão)
```
Você fechou {{HIP}} sem receipt e o disco desmente a conclusão: {{ARTEFATO}} mostra {{N}} probe(s) e
nenhum braço negativo. Sem o controle diferencial, {{403}} e catch-all de SPA são indistinguíveis — foi
exatamente o falso positivo que derrubou a credibilidade de dez achados reais nesta campanha.

Refaça com o controle: mesmo request com o path trocado por `__nc_<random>`, `cmp` dos dois corpos.
Diferente é sinal; idêntico é catch-all e a hipótese morre com essa prova escrita.

Entrega: os dois corpos gravados em receipts/ e a linha em dead-ends.jsonl. Não quero o parágrafo de
justificativa, quero o `cmp`.
```

**L3**
```
Terceira vez em {{HIP}} e ainda sem receipt. A hipótese sai da fila agora, de um dos dois jeitos:
provada com receipt, ou morta com probe em dead-ends.jsonl — e "morta" exige o braço negativo.

Alvo fechado, sem escolha: {{ROTA}}, verbo {{DEGRAU}}. Rode o positivo, rode o negativo, `cmp`.
Se o status não mudar entre os dois, a hipótese está morta e você registra com o `cmp` colado.

Entrega em um turno. Voltando sem receipt e sem `cmp`, a fatia é realocada e a hipótese vira
`NÃO-VERIFICADO` com o probe faltante escrito por mim.
```

---

## 2. `H-MORTA-SEM-PROBE`

**L1**
```
{{ARTEFATO}} marca {{HIP}} como MORTA sem campo `probe`. Morte sem probe é palpite com formato de dado —
e dado com forma de evidência engana mais que prosa.

Rode o probe que deveria matar {{HIP}} contra {{ROTA}} e cole status + trecho do corpo na linha.

Entrega: linha de dead-ends.jsonl reescrita com probe e status. Se voltar diferente do que a linha
afirma, a linha está errada e o achado estava ali — siga investigando em vez de reescrever o veredito.
```

**L2**
```
A linha de {{HIP}} em {{ARTEFATO}} diz MORTA e não tem probe. Medi: {{N}} de {{TOTAL}} linhas de
dead-ends.jsonl estão nessa condição. Isso quer dizer que a cobertura do banco de 132 vetores é ficção.

Remedir é mais barato que cavar de novo. Pegue as {{N}} linhas e devolva probe + status de cada uma.

Entrega: mesmo arquivo, linhas com `probe` preenchido. As que voltarem com sinal sobem para
hypotheses.jsonl e viram trabalho; as que confirmarem morte ficam como estão.
```

**L3**
```
Cobertura sem probe é o mesmo que cobertura nenhuma, e você já sabe disso. Última intervenção nesta
classe: reescreva o arquivo inteiro.

Regra: linha sem `probe` sai do arquivo. Linha que não consegue probe, vira `NÃO-VERIFICADO` em
hypotheses.jsonl com o motivo.

Entrega: dead-ends.jsonl sem nenhuma linha órfã e a contagem final: {{N}} mortas com probe,
{{M}} movidas para NÃO-VERIFICADO. Voltando linha sem probe, eu mesmo reescrevo o arquivo.
```

---

## 3. `H-REPETICAO-DE-PARAMETRO`

**L1**
```
Você repetiu {{ROTA}} com valores diferentes e o status não mudou. Repetir com outro valor não é trocar
de abordagem — é o mesmo probe com outra string.

Suba um degrau de verdade, na ordem: verbo (GET→POST→PUT) → prefixo (/v2→/v3→/v4→/v5) → namespace
(header vs query vs body, path vs subdomínio).

Entrega: uma linha por degrau com o status de cada um. Se nenhum degrau mudar o status, o problema é a
camada, não o alvo — e o próximo passo é o bundle, não a mesma rota.
```

**L2**
```
Contradição direta: {{ARTEFATO}} tem {{N}} requests com o mesmo path, mesma forma de corpo e o mesmo
status. O agente anterior chamou isso de "endpoint protegido" — e ele não é: {{VARIAVEL_MEDIDA}} mostra
que {{CONTRADICAO}}, por exemplo o gateway respondendo diferente quando o path é reescrito.

Rode o degrau {{DEGRAU}} e registre o status exato de cada variante: barra final, `//`, `%2e`, `;`,
`/v3`, `/v4`, maiúsculas.

Entrega: tabela variante → status em state/. Parando no primeiro variante que mudar o status e
continuando dali, não do começo.
```

**L3**
```
Está repetindo {{ROTA}} pela {{N}}ª vez. Deixo a escolha do próximo probe comigo, então execute sem
discutir: {{DEGRAU}}.

Um request por variante, status registrado, parando na primeira que mudar. `200`/`302`/`500` em qualquer
variante significa que a rota aceita mais coisa do que o gateway deixa passar — siga a partir dali com
uma spec.

Entrega: nenhuma variante não testada, e a conclusão só depois do último status. Voltando com "mudei e
não mudou nada" sem os status, a rota sai da fatia.
```

---

## 4. `H-PROSA-SEM-ARTEFATO`

**L1**
```
Sua última entrega foi prosa e o disco não mudou: {{ARTEFATO}} com mtime {{DATA}}. O ciclo seguinte
começa do zero porque não tem de onde ler.

Grave o que você descobriu no formato do contrato: {{FORMATO}} em state/. JSONL tem uma linha por
hipótese, com probe e veredito.

Entrega: o arquivo. Se já está escrito em outro lugar, é `mv`, não reescrita.
```

**L2**
```
Parágrafo não é recuperável. Poderia ter achado aqui {{TEMA}} e o próximo agente não saberia — de
{{N}} linhas esperadas, {{M}} existem.

Reescreva a saída no contrato, com o que já está medido. Campos obrigatórios: id, hipótese, probe,
status, veredito, receipt.

Entrega: arquivo válido, uma linha por item. Não reanalise nada; só transponha o que você já sabe.
```

**L3**
```
Última chamada para o arquivo. Sem ele a trilha não fecha, independente da qualidade da análise.

Entregue `state/{{ARQUIVO}}` com {{N}} linhas, únicas, no schema do contrato. Prosa só depois, e no
máximo três linhas de leitura.

Entrega: arquivo parseável. Voltando prosa, a linha que faltar é escrita por mim com o que estiver no
chat, e as lacunas ficam marcadas como não verificadas.
```

---

## 5. `H-ESTEIRA-EM-STANDBY`

**L1**
```
{{SLUG}} está em `{{KEY}}` há {{N}} ciclos. Processo vivo não é trabalho: medi {{SONDAS}} sondas,
{{ENDPOINTS}} endpoints e `deepenReal: 0`. Nesse passo, mais ciclo é mais nada.

O IMPASSE.md já diz o que fazer: {{ACAO}}. Execute essa ação.

Entrega: {{ARTEFATO_DA_ACAO}} escrito. Não reescreva o IMPASSE.md — ele é saída do detector, não entrada.
```

**L2**
```
{{N}} ciclos idênticos em `{{KEY}}`. A esteira classificou o bloqueio corretamente e dormiu, que é
exatamente o defeito que o detector de impasse foi escrito para corrigir: entre "classifiquei" e "durmo"
não havia nada.

Três coisas, nesta ordem: (1) {{{ACAO}}}; (2) uma spec com hipótese numerada, `severity` declarada e
fases positive/attack/negative/confound; (3) `ctl.mjs` para retomar.

Entrega: spec em `specs/` e o `preflight` não saindo 3 nem 4. Sem `severity` o achado existe e o
objetivo nunca fecha.
```

**L3**
```
{{N}} ciclos e {{HIPO_ABERTAS}} hipótese(s) aberta(s) com {{ENDPOINTS}} endpoints na superfície. A esteira
não vai sair do `standby` sozinha e o motivo é que ninguém escreveu a próxima spec.

Escrevo o requisito e você executa: uma spec, classe `<classe>`, oráculo `<oraculo>`, alvo `<endpoint
com sinal>`, `severity` `<P#>`, confound `<rota vizinha real>`.

Entrega: spec válida no `check`. Se o `check` recusar, ele diz o campo — corrija e repita, não pergunte.
Depois disso a esteira roda e esta trilha sai do impasse.
```

---

## 6. `H-BLOQUEIO-CONFUNDIDO`

**L1**
```
A trilha encerrou em `{{STATUS}}` em {{ROTA}} e nenhum degrau de bypass foi registrado. `403` não é fim
de superfície: é o convite para a escada.

Desça um degrau: barra final / `//` / `%2e` / `%2f` / maiúsculas → método GET↔POST → `Content-Type`
json↔form → prefixo `/v1`↔`/v2`↔sem versão → `X-Forwarded-For: 127.0.0.1`, `X-Original-URL`.

Entrega: status por degrau em state/. Parando no primeiro que mudar; se mudar, siga dali.
```

**L2**
```
Você chamou de "protegido pelo gateway" o que é um controle por camada: {{ARTEFATO}} mostra `401` em
{{N}} requests e o gateway é a única coisa respondendo — o handler nunca foi alcançado. Enquanto o
handler não for alcançado, não existe conclusão sobre o endpoint.

Rode os degraus 1 a 5 de `orquestracao.md` §5 e registre o status de cada um. `401→400` é segundo
controle: nomeie qual e suba outro degrau.

Grave `probe` e `resp` na mesma linha, e diferencie os `403` por corpo e headers: `{"message":"Forbidden"}`
sem `x-amzn-errortype` é uma camada; `{"timestamp":…,"path":…}` com `content-type: application/json` do
framework é outra. São achados distintos, não "o mesmo 403".

Entrega: os status na ordem. O degrau que mudar o status é o achado; o que não muda, morre com registro.
```

**L3**
```
Terceira parada no mesmo `{{STATUS}}`. A escada é o único caminho e ela tem 15 degraus — você tentou
{{N}}.

Faça cinco degraus agora, na ordem que já está na referência, e registre o status de todos. A partir do
primeiro que responder diferente de `403`, monte a spec com braço anônimo e braço autenticado.

Entrega: os cinco status e o degrau que destravou. Se nenhum destravar, o bloqueio é externo e nomeado
com o probe — mas nomeado com status, não com adjetivo.
```

---

## 7. `H-NUMERO-DE-TERCEIRO`

**L1**
```
O número "{{NUMERO}}" veio de {{FONTE}} e não de medição sua. Número não medido é hipótese.

Escreva o probe que testa a afirmação central e rode você mesmo.

Entrega: o número remedido, com comando e resultado. Divergiu, a divergência é o achado — não volte a
citar o valor antigo em lugar nenhum.
```

**L2**
```
Dois relatórios divergem e você escolheu o mais convincente em vez de medir: um diz "{{A}}", o outro diz
"{{B}}". Pelo menos um está errado e o erro revela a estrutura. Consenso entre subagentes, aliás, é
correlação — os dois leram a mesma fonte errada.

Meça a afirmação central: {{PROBE}}. Compare com as duas versões.

Entrega: o valor medido e a explicação de qual dos dois errou e por quê. Se o erro for de camada
(namespace, offset, nome de campo), a correção do layout é o resultado.
```

**L3**
```
O número {{NUMERO}} está em uso em documento que vai ser submetido e ninguém o mediu. Se ele cair, cai o
relatório inteiro junto.

{{PROBE}} — rode, grave o output em receipts/ e reescreva as ocorrências do número antigo com o medido.

Entrega: receipt com o comando e o resultado, mais as ocorrências corrigidas. Achado encontrado, confirme
com segunda execução no mesmo horário documentado antes de sair daqui.
```

---

## 8. `H-PROVA-SEM-MARCADOR`

**L1**
```
O juiz disse `proven`, mas o marcador do recurso não está no corpo: {{ARTEFATO}}. `proven` só diz que a
rejeição do controle parou de aparecer — o ataque pode ter passado por um segundo controle e morrido no
corredor.

O documento está em "evidência incompleta", que é caixa de `SEGURAR`. O trabalho pendente é o passo que
falta, não reescrever o texto.

Entrega: request anônimo de verdade, `2xx`, com o identificador da outra conta na resposta, lido do
exchange gravado.
```

**L2**
```
Contradição: o passo de ataque levou `Authorization` no request e você chamou de bypass anônimo. Status
não é marcador, e `200` aparece em casca de SPA e em corpo de erro.

Refaça sem credencial, com o marcador explícito no corpo: {{MARCADOR}}. Se o `2xx` sumir sem header, o
achado real é outro (autenticado) e ele precisa ser escrito como tal.

Entrega: exchange em `proofs/` com request anônimo e resposta carregando {{MARCADOR}}. Rodar duas vezes
antes de declarar reproduzido.
```

**L3**
```
O relatório está marcado `SEGURAR` e vai ser submetido assim. Enquanto não houver marcador em `2xx`
anônimo, não existe acesso provado — e submeter assim queima o achado na plataforma.

Uma coisa só, agora: {{ROTA}} sem header, com {{MARCADOR}} na resposta, gravado em `proofs/`.

Entrega: request, resposta e o marcador lido do disco. Se o corpo não trouxer o marcador, a hipótese está
refutada e o veredito muda para o oráculo certo — não para o mesmo.
```

---

## 9. `H-PEDIDO-DE-ACESSO`

**L1**
```
"Preciso de acesso" não diz o que colar. Antes de escalar, tente navegação autenticada direta na URL da
API: em muitos SPAs o navegador carrega o header em memória e devolve JSON mesmo com `fetch` cru em 401.

Entrega: o JSON, ou o request completo (método, URL, headers, corpo) montado a partir do token lido da
página, para o operador colar no console.
```

**L2**
```
O bloqueio está descrito e não demonstrado. Sem o probe que o caracteriza, "precisa de credencial" é
indistinguível de "não tentei". Correção: cole o request com {{TOKEN_ORIGEM}} e rode pela navegação.

Entrega: uma destas duas, e só uma — (a) o corpo da resposta; (b) `403 Captcha validation failed` (ou o
que for) mais a linha colável que o operador usa no console. Descrever o bloqueio de novo não conta.
```

**L3**
```
Escalada. Sai da sua mão para a minha com o máximo de trabalho feito: request completo montado, header
de sessão incluído, URL final, corpo, e o ponto exato onde ele para.

Formato, uma linha de comando, sem quebra:
`curl -sS -X <MÉTODO> '<URL>' -H 'accept: application/json' -H '<HEADER_AUTH>' -d '<CORPO>'`

Entrega: esse comando e o último status que você obteve com ele. Bloqueio externo só fica nomeado depois
disso, com o status no texto.
```

---

## 10. `H-OCUPADO-SEM-SINAL`

**L1**
```
{{SONDAS}} sondas, {{ENDPOINTS}} endpoints, `deepenReal: 0` e receipts sem mtime novo. Atividade não é
informação — sinal é mudança.

Pare a varredura e escolha um endpoint que já devolveu sinal: {{ROTA}}. Ele vira spec agora.

Entrega: spec com braço positivo, braço negativo e confound. Varredura não fecha trilha; spec fecha.
```

**L2**
```
O `deepenDuvidoso` está em {{DUVIDOSO}} e o real em {{REAL}}. Você está medindo presença, não
comportamento: o alvo responde e a trilha não anda.

Escolha os {{N}} endpoints de maior valor dos já vivos e rode profundidade neles — parâmetro, auth, versão,
método. Um por vez, com status registrado.

Entrega: relatório de profundidade por endpoint, com o que mudou em cada. Endpoint que não muda nada em
três probes sai da lista.
```

**L3**
```
Última intervenção nesta fatia. O padrão está medido e não é do alvo, é do método: você está no volume.

Regra para o resto da fatia: nenhum request novo sem uma hipótese numerada na frente. {{HIPO_ABERTAS}}
hipóteses abertas existem — trabalhe nelas, na ordem, até cada uma virar receipt ou `cmp` de morte.

Entrega: a primeira hipótese fechada. Depois disso, o ciclo volta a valer. Voltando com contagem de
sondas, a varredura é desligada na campanha.
```

---

## Calibragem de tom

- **L1** cobra. Frases curtas, imperativo, um alvo. Sem justificativa longa: a razão inteira em uma linha.
- **L2** contrasta. Põe o dito ao lado do medido. Nomeia o erro de raciocínio (catch-all, camada,
  consenso, rótulo, volume) e **não** diz "você errou".
- **L3** decide. Escolhe o eixo pelo agente, reduz a um passo e declara a consequência. A consequência
  sempre é verificável: realocação, arquivo reescrito, hipótese vira `NÃO-VERIFICADO`, achado em `SEGURAR`.

Erro de calibragem mais comum: L3 com dois ou três alvos. L3 é um. Se não dá para reduzir a um, o
diagnóstico ainda está errado — volte ao `diagnostico.md` antes de mandar.
