# Escada de impacto — o achado provado não fecha em P3

O erro que esta referência corrige, medido no engajamento `fdj`: três achados **provados** (cross-brand
registration, OTP emitido a anônimo, device-id emitindo UUID sem auth) foram fechados como
`fechada-INFORMATIVE` com `sev: T1`. O agente concluiu "zero P1/P2/P3" e parou. Nada estava morto: três
coisas estavam provadas e nenhuma tinha subido um degrau.

Regra zero: **`proven` abaixo do piso é dívida de escalada, não informativo.** Fechar em informativo exige
cada degrau recusado com o probe do degrau.

## O degrau muda UMA coisa por vez

| degrau | o que se acrescenta | o que deixa de ser | registro exigido |
|---|---|---|---|
| 1. observar | comportamento existe | nada — T1 puro | request + resposta |
| 2. reproduzir | segunda execução idêntica, horário documentado | acidente | dois exchanges, mesmo resultado |
| 3. **alcançar outro** | dado/efeito de uma segunda identidade sua (A lê/escreve B) | self-only | payload com o id de B, marcador de B no corpo |
| 4. **efeito** | estado muda e o dono sente: escrita, consumo, geração, revogação | leitura | antes/depois do recurso, `GET` de confirmação |
| 5. **dinheiro ou tenant** | valor, saldo, atribuição, entitlement, plano, outro cliente | efeito cosmético | número monetário ou campo de outro tenant |
| 6. **permanência** | sobrevive a logout, expiração, patch, papel rebaixado, versão | instante | transição: estado antes, gatilho, estado depois |

Degrau 3 sozinho já leva T1 a T2. Degrau 5 é o único que sustenta P1 fora de credencial viva.
Degrau 6 é o que separa "funcionou para mim" de "funciona para quem explorar amanhã".

**Degrau 3 é obrigatório, não opcional.** Achado parado no degrau 2 (só a própria conta, a própria
chave, o próprio sandbox) é fechado pelo triador como **RTFS** — *"own API key against own
subscription, no other vendor/client affected, no security barrier crossed"* (Paddle 69994,
report 998378, CVSS 4.9 CWE-840, −2 créditos). Sem o degrau 3 o registro é `rejected`/`chain_fuel`,
nunca `P3` e nunca submissão; `triage-check.mjs` (`triage:self-only-scope`) e `hunt-closure-gate.mjs`
não contam esse caso como vitória.

## Por família de achado

**Emissão sem auth (OTP, token, device-id, UUID).** O achado é emissão; o impacto é o que ela permite.
Degraus, na ordem: (a) conta sem cadastro recebe o artefato; (b) o artefato é aceito em endpoint que
deveria exigir cadastro; (c) o aceite é repetível — lockout, janela, reuso; (d) emissão em paralelo
sustenta volume (burst com `xargs -P8`, contagem de 200 e headers de rate-limit); (e) o artefato de uma
identity vale na outra. Registre sempre a contagem: `15/15 200, 3.871 ms, zero Retry-After`.

**Cross-brand / cross-region.** O achado é "campo não validado contra a superfície"; o impacto é
**onde a conta nasce**. Degraus: (a) registro sai na marca B com campo da marca A; (b) login do artefato
criado funciona na marca A; (c) dado de A aparece na sessão criada por B; (d) entitlement ou carteira
atravessa; (e) jurisdiction aceita inverte (MT→SE dá `403 registrationDenied`; o inverso aceita?).
Marque o gate real: ele é de jurisdição, não de marca — e isso muda a classe do achado.

**Credencial exposta.** Existir não é valer. Degraus: (a) parse estruturado, não substring; (b) `GET`
read-only com a chave devolvendo dado que anônimo não vê; (c) o dado é de outro escopo/tenant; (d) a chave
executa escrita; (e) billing/quota da chave é de terceiro. Uma validação, com timestamp — validação não é uso.

**Cache e borda.** Degraus: (a) resposta autenticada servida a anônimo; (b) `X-Cache-Status: HIT` sem
cookie; (c) o corpo traz campo de outro usuário; (d) `max-age` alto sustenta janela; (e) variante de
extensão (`;`, `.json`, `%2f`) muda o cacheamento da mesma rota.

**Lógica de negócio e dinheiro.** Degraus: (a) o servidor aceita valor do cliente; (b) o valor é negativo,
zero ou maior que o disponível; (c) o efeito persiste no saldo/pedido; (d) é repetível; (e) sobra saldo,
crédito ou atribuição de indicação.

## Como pedir o degrau (o prompt importa)

```
Achado provado: {{ID}} — {{TITULO}} (sev atual {{SEV}}, nivel {{NIVEL}})
O que já está demonstrado: {{EVIDENCIA}}
Proximo degrau: {{DEGRAU}} — {{O_QUE_ACRESCENTA}}
Não refaça o que já está provado. Não mude de classe.
Entrega: {{ARTEFATO}} com o probe do degrau e o resultado esperado {{RESULTADO}}.
Recusou o degrau: registre o motivo com status.
```

Nunca peça "suba a severidade". Severidade é consequência do degrau; pedir severidade produz adjetivo.

## Quando parar de subir (e aí sim fechar)

Só três motivos, cada um com o probe do degrau recusado:

1. o degrau voltou negativo e o negativo é mensurável (`403`, `401`, corpo idêntico ao controle);
2. o alvo não tem a estrutura do degrau — não existe segunda conta, não existe campo monetário — nomeada;
3. o degrau exige terceiro real (depósito de verdade, membro da equipe) — nomeado com o que falta.

Achado que para em P3 **submete**: P3 com receipt vale mais que P2 especulado. Submetido, volta para a
escada — submissão não encerra a escalada.

## Regra do informativo

`fechada-INFORMATIVE` só é honesto com três coisas na linha: o último degrau tentado, o probe dele e o
motivo mensurável da recusa. Informativo sem degrau tentado é achado jogado fora, e o custo aparece depois:
o programa paga pelo que foi demonstrado, não pelo que quase foi.
