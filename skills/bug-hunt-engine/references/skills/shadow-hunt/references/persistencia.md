# Persistência — o que fazer quando a trilha diz "acabou"

Regra zero: **"não há mais nada" é um sintoma, não uma conclusão.** Um agente para por três motivos —
esgotou o banco de hipóteses, bateu num bloqueio que confundiu com ausência de falha, ou aceitou o
número de outro agente sem medir. Os três têm saída, e a saída nunca é encerrar o engajamento.

Antes de qualquer coisa: **P3 e P4 são dinheiro.** Achado provado não é abandonado por ser pequeno.
O que se abandona é hipótese morta, nunca achado vivo rebaixado por vaidade de severidade.

## Before reporting anything

Before reporting anything, ask and answer these. If the answer to all of them is no, do not report it — but never delete it; keep it in your notes as evidence for later.

1. Can a real person be harmed? Stealing their account, their session, their private data, doing things as them, or deleting what is theirs. Only counts if you actually did it and captured the proof — "an attacker could" is not proof.

2. Can the platform itself be harmed or misused? Reading data that was never meant to be public, reaching systems or files that should be internal, executing actions that should require permission, or making it crash or stop serving.

3. If it is a leaked credential: was this credential meant to be shipped to every visitor, or is it a private one that opens doors the public is not allowed through? A credential is only reportable when it unlocks data or actions that a normal visitor cannot touch — and you must show what it unlocked, not just that it exists.

4. If the only thing you can say is "this helps me learn about the target, or helps another attack later" — that is a note, not a report. It stays in your notes forever; you do not lose it, you just do not submit it alone.

5. If a weakness only matters when combined with something else, report it only after you complete that combination. Until then it is half a finding — keep the half, finish the chain, then report the whole.

6. When in doubt, do not drop it — downgrade it. If the impact is real but small, report it at the honest small level. The rule removes noise, not honest small findings.

7. Rejection here never means the surface is finished. A thing that fails the gate today is often the opening move of the thing that passes tomorrow. Keep hunting the same surface from the new angle.

---

## 1. O protocolo de impasse (cinco perguntas, nesta ordem)

Rode as cinco antes de escrever "fechado". Cada uma já destravou uma campanha real.

### P1 — O número que estou usando foi medido por mim?

**Nunca aceite número de subagente sem remedição própria.** Dois relatórios desta campanha afirmaram
em uníssono que "os 14 `WalletAggregate` órfãos são o único ponto onde a contabilidade não fecha".
Medi os 14: **todos com `total = 0`**. O alerta estava invertido — não havia saldo sem lastro.
E a medição própria, no lugar do número errado, expôs o dado que os dois relatórios não viram:
**5.665 wallets com depósito e sem aggregate, 99,8% do pool**.

Procedimento: pegue a afirmação central do relatório, escreva o probe que a testa, rode você mesmo,
compare. Divergiu → a divergência é o achado, não o relatório.

### P2 — Dois relatórios discordam em algum ponto?

Discordância entre fontes é o melhor ponto de entrada que existe, porque pelo menos um está errado e
o erro revela a estrutura.

Caso real: um relatório mediu `SaleState@313 = 1793462460` (2026-10-31) e concluiu "prazo vencido";
outro afirmou que o programa devolve `DeadlineNotPassed`. Incompatíveis. Resolvi medindo:
`claim_start@289 + duration@305 = 2027-10-15`. **`@313` não é o deadline** — a leitura de offset
estava errada, e o agente que disse `DeadlineNotPassed` estava certo. A discordância entregou a
correção do layout.

Sempre que A diz X e B diz não-X, **meça**, não escolha o mais convincente.

### P3 — Usei o namespace certo?

Erro de camada custa caro e parece resultado. Usei o discriminante de **conta** (`lJJ5Qs+tFeM=`,
`Deposit`) como discriminante de **instrução** e recebi `Custom 101 InstructionFallbackNotFound`
em três testes seguidos. Não era a instrução errada: era o namespace errado.

```
conta:      sha256("account:<Nome>")[0:8]
instrução:  sha256("global:<nome>")[0:8]
```

Confirmado nesta campanha: `global:claim = PsbWwdWfbNI=`, `global:purchase = FV1xmsGg8qg=`,
`global:activate_claim = y5nB+2GhWH0=`. Quando o erro é uniforme e genérico, suspeite da camada
antes de suspeitar do alvo.

### P4 — Minha amostra tem tamanho 1?

Amostra de uma conta não infere seed. Testei `["aggregate", wallet]` contra a primeira wallet que
peguei e não derivou — concluí "seed errada". A wallet era **um dos 14 órfãos**. Pega uma conta com
o estado populado, não a primeira que aparece.

Antes de declarar "não existe", confirme que o objeto de teste **tem** a propriedade procurada.

### P5 — Troquei de eixo ou só de parâmetro?

Repetir o mesmo probe com outra string não é mudar de abordagem. Mudar de eixo é mudar a pergunta:

| eixo esgotado | eixo seguinte |
|---|---|
| HTTP/API anônima | navegador autenticado (navegação direta carrega o header) |
| navegador | bundle e source map (a rota que a UI não expõe) |
| bundle | contrato on-chain / binário / firmware |
| contrato | esteira e juiz (já existe veredito automático — use) |
| tudo acima | o que outro pesquisador fez num alvo de código parecido |

---

## 2. O pulo do eixo — a pergunta que sempre rende

**"Outro pesquisador, num alvo com o mesmo código, fez o quê que eu não imaginei?"**

Não é busca genérica por CVE. É busca por **caso análogo**: mesmo framework, mesmo padrão de
arquitetura, mesmo modelo de negócio. O que sai dessa pergunta não é técnica nova, é **primitivo novo**.

O primitivo que destravou esta campanha veio assim, não de scanner: **matrix parameter `;` no path**.
`POST /api/v5/stats/all` → `401 APIGW1`. `POST /api/v5/stats/all;x` → `400` do Spring com
`path":"/stats/all;x"`. O gateway não barrou, reescreveu o path e entregou ao backend. Um caractere
derrubou o único controle de auth de toda a família `/api/v5/*`.

Como pedir isso a um subagente (o prompt importa):

```
Alvo: <stack e versão medidas, não estimadas>
Achado atual: <o que já está provado>
Tarefa: encontre casos REAIS e PÚBLICOS de bypass do mesmo componente/arquitetura
        em outros alvos — relatórios pagos, writeups, talks, commits de fix.
Para cada caso: URL, programa, valor pago, request cru, e o PRIMITIVO
(o mecanismo abstrato, não o payload).
Descarte: lista de CVE genérica, "boas práticas", conselho sem request.
Entregue: primitivo → como se aplica aqui → probe concreto.
```

Resultado real dessa delegação: SSRF em painel de afiliado iGaming (EXNESS #1832494, body
`{"data":{"url":...}}`), race de payout com `&` do shell (HackerOne #429026, 5 requests), auth
bypass de gateway, e a tabela de pagamento real do programa — que **não** era a dos tiers.

**O eixo que o caso análogo entrega quase sempre é de estado, não de payload.** Antes de trocar
de classe, pergunte se o seu controle foi colhido no momento errado: revogação testada só antes
de o dono agir, guarda de versão testada só com o campo presente, papel testado só com o usuário
relogado. Um caso análogo pago (revogação que volta, etag opcional, representação alternativa do
mesmo objeto) vale mais que dez payloads novos na mesma rota — porque ele muda a **forma** da
spec, e forma nova produz resposta nova.

---

## 3. A escada de persistência (suba um degrau, não repita o atual)

Quando um probe falha, o passo seguinte não é o mesmo probe com outro valor. É o degrau acima:

1. **Rota nova** — varra o registro de endpoints do bundle; a UI expõe 20, o bundle tem 105.
2. **Método novo** — `GET` deu 404? A rota é `POST`. `PRST02 "Cannot GET"` prova que existe e recusa o verbo.
3. **Prefixo novo** — `/api/v2` deu 404? Tente `/v3`, `/v4`, `/v5`. Versão antiga costuma esquecer o gate que a nova aplica.
4. **Namespace novo** — conta vs instrução; header vs query vs body; path vs subdomínio.
5. **Eixo novo** — o pulo da seção 2.
6. **Juiz novo** — rode o replay e deixe o veredito automático decidir; `different-mechanism` e
   `rival-confirmed` são informação, não fracasso. Troque o confound, não a hipótese.

Cada degrau tem que produzir **sinal diferente**. Status que não muda em três tentativas = degrau
errado, não alvo fechado.

---

## 4. P3 e P4 são dinheiro — a doutrina

Programa paga por severidade, e severidade sobe quando o impacto sobe. **Nenhum achado provado é
descartado**, e nenhum é rebaixado para "não vale a pena" antes de esgotar a escada de impacto.

O `H-GW-03` desta campanha é P3 hoje: bypass de gateway provado, mas o `StrictHttpFirewall` do
Tomcat mata o `;` com `400` antes do handler. A tentação é arquivar. Errado. O caminho para P2/P1
tem nome e é testável:

- **handler que aceite `;`** — `allowSemicolon` é `true` por default em muita configuração Tomcat.
  O exposto tem `false`; outro cluster interno pode ter `true`. Um endpoint basta.
- **impacto por leitura** — se um serviço interno processar, o achado vira leitura cross-tenant e
  sobe para a faixa de IDOR crítico.
- **composição** — o bypass sozinho é P3; bypass + um IDOR qualquer = cadeia, e cadeia paga pela
  ponta mais forte.

Regra prática: **um achado provado vale mais que dez hipóteses abertas**, e um achado P3 bem escrito
com receipt vale mais que um P2 especulado. Submeta o P3. Depois tente subir com o mesmo receipt.

Corolário: quando a tabela do programa tem linha específica (aqui, "payout manipulation and hijacking
of referral attribution" na faixa financeira), **o alvo é a linha, não a severidade genérica**. Leia
a tabela vinculante, não os tiers.

---

## 5. Quando parar de verdade

Só três condições encerram uma trilha. Registre qual foi, com o número:

| Condição | Prova exigida |
|---|---|
| **Esgotada** | todo item do banco daquela fatia com `MORTA` + probe em `dead-ends.jsonl` |
| **Bloqueada** | o bloqueio é externo e nomeado (captcha, credencial que exige browser, conta que exige depósito real), com o probe que o demonstra |
| **Provada** | existe achado com veredito e receipt |

"Sem sinal" não é nenhuma das três. Sem sinal é o gatilho da seção 1, não o fim.

E a condição mais importante: **bloqueio de uma trilha não bloqueia o engajamento.** Nesta campanha a
corrida de saque morreu por design (a tela não tem campo de valor) e o eixo on-chain morreu com prova
(quatro hipóteses, todas negativas). O engajamento continuou pelos vetores de escrita, que estavam
vivos e inalcançáveis por outro motivo — e esse motivo virou a próxima pergunta.

---

## 6. Checklist de retomada (cole ao acordar um engajamento)

1. Ler `receipts/` — o que está **provado**, não o que foi tentado.
2. Ler `dead-ends.jsonl` — o que já morreu, para não repetir.
3. Listar hipóteses `NÃO-VERIFICADO` — cada uma exige um probe nomeado.
4. Perguntar as cinco de impasse sobre o último "não há mais nada".
5. Escolher o degrau da seção 3 que ainda não foi subido.
6. Se o bloqueio for de credencial/browser, **diga o snippet exato que o operador cola** — não
   devolva "preciso de acesso". Um comando colável vale mais que um parágrafo explicando o bloqueio.

---

## 7. O loop automático — impasse vira execução, não pergunta

Persistência que depende de decisão humana não persiste. O ciclo abaixo roda sozinho e **só volta ao
operador com veredito ou com bloqueio nomeado**.

```
1. VEREDITO     node scripts/replay.mjs check --spec scripts/replay-<slug>.json
                --spec inválida -> o validador DIZ o campo errado. Corrija e repita. Não peça ajuda.
2. EXECUÇÃO     node scripts/replay.mjs run --spec scripts/replay-<slug>.json --out out-<slug>
3. LEITURA      veredito: proven          -> ACHADO. registre receipt e PARE de cavar esta hipótese.
                veredito: different-mechanism (rival X) -> o confound X falhou. CORRIJA O CONFOUND,
                                                           não a hipótese. Volte ao passo 1.
                veredito: refuted          -> hipótese MORTA com prova. Vá para a próxima. Não repita.
4. PRÓXIMA      sem próxima hipótese na fatia -> suba um degrau (§3) e gere nova spec.
5. SÓ ENTÃO     cinco perguntas (§1) respondidas, degraus (§3) esgotados, e ainda assim parado ->
                devolva ao operador com: o que está provado, o que está morto, o bloqueio nomeado,
                e o snippet colável que destrava.
```

Regra de ouro do loop: **o juiz decide, o agente não.** Se o `replay.mjs` devolve veredito, esse
veredito é o estado — não a impressão do subagente. `proven` encerra a hipótese com sucesso;
`refuted` encerra com prova; `different-mechanism` é tarefa, não derrota.

Exemplo real desta campanha: primeira execução devolveu `different-mechanism (rival-confirmed:
pre-existing-state)` porque o passo de controle apontava para uma rota que não existia (404 em vez
de 401) e o juiz leu isso como estado pré-existente. A correção foi trocar a URL do controle por um
endpoint v5 real (`/api/v5/withdrawals/list`) — não mexer na hipótese. Segunda execução: `proven`.

### Descobrir o schema sem documentação

O validador do replay é o próprio contrato. Ele responde em uma linha o campo inválido e a lista
aceita:

```
replay: oraculo desconhecido: "status-diff"; use differential-read, differential-write,
        auth-matrix, field-echo, token-mutation, burst, graphql-node, version-swap
replay: passo cfver: rules_out invalido: "path-traversal"; use shared-storage,
        public-endpoint, pre-existing-state
```

Não adivinhe nem leia o fonte primeiro: **rode `check` e deixe ele ensinar.** Duas iterações fecharam
o schema. O mesmo vale para `fixtures` — o erro nomeia o arquivo que falta e o papel esperado
(`campaigns/<slug>.identities/<role>.json`).

### Bloqueio de browser/credencial dentro do loop

Quando o vetor exige header em memória (token injetado pelo client, não cookie), o loop para por
motivo legítimo — mas a saída não é "preciso de acesso". É:

1. **Navegação autenticada**: em muitos SPAs, `navigate` direto para a URL da API carrega o header e
   devolve JSON completo, mesmo que `fetch` cru dê 401. Teste isso antes de declarar bloqueio.
2. **Snippet colável**: monte o request completo com o token lido da própria página
   (`localStorage`/closure) e entregue uma linha para o operador colar no console. Especifique o
   método, a URL, o header e o corpo — não descreva.
3. **Só então** registre como bloqueio externo nomeado, com o probe que o demonstra (ex.: `POST
   /api/v2/user/login` → `403 Captcha validation failed`, e o cookie `dc_stick` devolvendo `401`).

