# Catalog gaps (verified, not assumed)

Checked against `references/tools.tsv` on the fetch recorded in `meta.json`.
Every "absent" line below was verified with a literal grep over the whole index,
not from memory. Re-verify after a refresh:

```bash
grep -iE 'chisel|ligolo|proxychains|socat|sshuttle' references/tools.tsv
```

## Absent as of the current fetch

| What an engagement needs | Status in the catalog | Stand-in it does carry |
|---|---|---|
| Pivoting / tunneling: `chisel`, `ligolo-ng`, `proxychains`, `socat`, `sshuttle` | Zero rows | Nothing equivalent |
| ADCS abuse: `certipy`, `Certify` | Zero rows | Nothing equivalent |
| AD enumeration: `kerbrute`, `enum4linux`/`enum4linux-ng`, `evil-winrm`, standalone `secretsdump` | Zero rows | `Impacket`, `CrackMapExec`, `Rubeus`, `Mimikatz`, `BloodHound` cover part of it |
| `netexec`/`nxc` (CrackMapExec successor) | Zero rows | `CrackMapExec` (unmaintained upstream) |
| ProjectDiscovery recon: `subfinder`, `naabu` | Zero rows | `Amass`, `httpx`, `nuclei`, `ffuf` are present |
| Windows privesc enumeration: `winpeas` | Zero rows | `LinPEAS` only |
| Shell handlers: `pwncat`, `penelope`, `rlwrap` | Zero rows | Nothing equivalent |
| Web: `katana` (crawler, not the post-exploitation framework) | Zero rows | The row named "Katana Framework" is the *other* Katana |

## Structural quirks worth knowing before quoting a row

- The same tool appears in several categories (Ghidra in 8, Burp in 3). The
  category list on a row is not a ranking signal.
- Some rows are duplicates of one tool with different URLs.
- 18 rows carry no URL at all (the "Penetration Testing Distributions" and
  "Scripting & Automation" sections). Quote the name, not a link.
- "Wireless Attacks" exists twice upstream; both were merged into one category.
- Many rows are commercial products, hosted services or training labs rather
  than source code. Say which one you are recommending.

## Gaps found during use

Append one line per barrier the catalog could not serve, so the next run does not
re-derive it:

```
barrier | what the catalog lacked | what actually solved it
```

## Gaps found during use

| barrier | what the catalog lacked | what actually solved it |
|---|---|---|
| gateway GraphQL autenticado com erro de validacao opaco: preciso enumerar campos e auditar sem mensagem de sugestao | nenhuma ferramenta GraphQL real. A unica linha que casa com "graphql" e o Broadside (crawler de JS), e busca por `graphql`, `introspection`, `schema enumeration` devolve 6 resultados irrelevantes (k8s, BLE, CAN) | graphw00f e graphql-cop ja vendorizados no engajamento (Python puro); GraphQL Voyager/Burp como alternativa |
| descoberta de rotas quando o status e uniforme (401 para todo path) e o programa proibe scanner automatizado | so brute-forcers de diretorio (FFUF, Gobuster, Dirsearch), todos scanners | probe sequencial proprio com controle pareado; nenhuma ferramenta do catalogo serve sob essa proibicao |
| obter o binario (APK/IPA) de um app publicado sem conta Google/Apple: 29 mirrors publicos medidos mortos (APKMirror, APKPure, Aptoide, Uptodown, APKCombo, apk.support, apkmonk, apkfollow, d4 API) e o Play anonimo nao serve APK | ZERO ferramentas de aquisicao. Grep literal por `apkeep`, `gplaycli`, `gpapi`, `aurora`, `raccoon`, `apkpure`, `apkmirror`, `testflight` no indice inteiro nao devolve nenhuma linha. A categoria Mobile Security (18 linhas) cobre so ANALISE: MobSF, Frida, Objection, Jadx, Apktool, Drozer, Grapefruit, Ghidra, Androguard, FlowDroid, APKLeaks, Corellium, mobile-security-mcp, Nazar, Pithus, Oversecured, blutter, hermes-dec | cliente Play autenticado (Aurora Store; ou gpapi/gplaycli com conta descartavel + device id) e pedir o build ao programa — foi o que o `state/PROGRAM-QUESTION.md` item 3 fez |
| WAF de borda barrando payload na query string (403 Cloudflare em `<script>`), preciso de tamper/encoding para testar o que esta atras | nenhuma ferramenta de tamper ou fingerprint de WAF: zero linhas para `wafw00f`, `whatwaf`, `nowafpls`. A busca por `waf bypass tamper obfuscation payload 403` devolve o cluster de malware-dev (Inceptor, Veil-Evasion, Havoc, Nishang, ScareCrow, Charlotte) — falha lexica classica em `bypass`/`payload`/`obfuscation` | `SQLmap --tamper` (presente no catalogo) e Burp Repeater com encoding manual; fingerprint de WAF fica fora do catalogo |
| obter o binario Android/iOS de um app fora das lojas (APKMirror geo-bloqueia o BR, APKPure deslistou o pacote, apkcombo estacionado) | nenhuma ferramenta de AQUISICAO de APK/IPA: busca por `apk mirror play store pull device` e `apk android download` devolve apenas analisadores (Jadx, Apktool, APKLeaks, Pithus, mobile-security-mcp), nada que baixe o arquivo | apkeep (https://github.com/drazisil/apkeep) puxa de Google Play/APKPure/F-Droid/Huawei com credencial; ipatool (https://github.com/majd/ipatool) para IPA da App Store; o aparelho do proprio operador via `adb shell pm path` + `adb pull` |
keycloak/oidc realm testing (client enumeration, redirect_uri allowlist, UMA protection API, JWT key confusion) | catalog has no OIDC/Keycloak tool and no 403-bypass tool; top hits were supply-chain and automotive tools | jwt_tool (ticarpi/jwt_tool) for JWT edge cases, byp4xx (lc byp4xx) and nomore403 (devploit/nomore403) for 403/405 method bypass; Keycloak itself needs hand-built probes because its error messages are the oracle
| CAPTCHA v2 bloqueia signup automatizado; clique CDP nao chega ao iframe cross-origin (received:false) | Nenhuma ferramenta de captcha nem de automacao de clique OS-level | pyautogui / AutoHotkey (clicam no cursor real, fora do CDP) |

## 2026-11-24 · bug bounty ZECIBLE (yeswehack)
| barrier | what the catalog lacked | what actually solved it |
|---|---|---|
| "host in-scope com rate limit de 3 req/25min, preciso da superfície sem gastar janela" | nenhum coletor passivo de URLs por arquivo (sem `gau`, sem `getallurls`); o único hit foi Waybackurls | `web.archive.org/cdx/search/cdx` direto (CDX API) — devolveu `/static/openapi.yaml`, `/static/postman.json`, `/robots.txt` e o inventário de rotas do `comptage`/`mydata` sem um pacote ao alvo |
| "preciso saber se uma chave `vkey_live_` vazou em repo público" | não há `trufflehog` nem dork runner; GitLeaks e Intelligence X aparecem, mas GitLeaks só varre repo local e a IX é paga | nada ainda — registrado como linha aberta |
| "origem inalcançável por TCP, quero saber o que ela expunha" | Shodan/Censys entram no índice, mas ambos exigem chave de API nesta estação | sem solução offline hoje; Wayback não tinha captura do host |
reCAPTCHA enterprise em login proprio (imagem) | catalogo nao tem solver de captcha | 2Captcha/Anti-Captcha/CapSolver via API paga, ou login manual no navegador | 2026-12-01
