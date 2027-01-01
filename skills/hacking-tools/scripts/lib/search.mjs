// Catalog loading + ranked search, shared by find.mjs and self-test.mjs.
// Data: references/tools.tsv (built by build-index.mjs from upstream README).

import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const TSV = join(ROOT, 'references', 'tools.tsv');

// Colloquial / PT-BR / jargon -> vocabulary actually used by the catalog.
const SYN = {
  wifi: ['wireless', 'wi-fi', '802.11', 'wpa', 'deauth'],
  'wi-fi': ['wireless', '802.11'],
  'rede-sem-fio': ['wireless', '802.11'],
  wpa: ['wireless', 'psk', 'handshake'],
  wps: ['wireless', 'reaver'],
  handshake: ['wireless', 'wpa', 'crack'],
  deauth: ['wireless', 'deauthentication'],
  bluetooth: ['ble', 'bluetooth', 'ubertooth'],
  ble: ['bluetooth', 'gatt'],
  zigbee: ['zigbee', 'iot', '802.15.4'],
  senha: ['password', 'credential', 'crack'],
  senhas: ['password', 'credential', 'crack'],
  password: ['password', 'credential', 'crack'],
  senha_fraca: ['password', 'brute'],
  credencial: ['credential', 'password', 'auth'],
  credenciais: ['credential', 'password', 'auth'],
  bruteforce: ['brute', 'password', 'crack'],
  'forca-bruta': ['brute', 'password', 'crack'],
  hash: ['hash', 'ntlm', 'crack', 'kerberoast'],
  ntlm: ['ntlm', 'hash', 'relay'],
  kerberos: ['kerberos', 'kerberoast', 'active directory'],
  kerberoast: ['kerberoast', 'kerberos', 'active directory'],
  asrep: ['asrep', 'kerberos', 'active directory'],
  'active-directory': ['active directory', 'domain', 'bloodhound', 'ad'],
  ad: ['active directory', 'domain', 'ldap'],
  dominio: ['domain', 'active directory'],
  adcs: ['adcs', 'certificate', 'active directory'],
  recon: ['reconnaissance', 'enumeration', 'gathering'],
  enumeracao: ['enumeration', 'enumerate', 'gathering'],
  enumera: ['enumeration', 'enumerate'],
  subdominio: ['subdomain', 'enumeration'],
  subdominios: ['subdomain', 'enumeration'],
  osint: ['osint', 'information gathering', 'intelligence'],
  pessoa: ['osint', 'username', 'social'],
  email: ['email', 'osint', 'harvester'],
  vazamento: ['leak', 'breach', 'credential'],
  leak: ['leak', 'breach'],
  dork: ['dork', 'search engine', 'osint'],
  shodan: ['shodan', 'internet-connected', 'asset'],
  porta: ['port', 'network', 'scan'],
  portas: ['port', 'network', 'scan'],
  portscan: ['port', 'scanner', 'network'],
  varredura: ['scan', 'scanner'],
  scanner: ['scan', 'scanner'],
  host: ['host', 'network', 'discovery'],
  subnet: ['network', 'discovery', 'scan'],
  dns: ['dns', 'zone transfer', 'enumeration'],
  smtp: ['smtp', 'email'],
  snmp: ['snmp', 'network'],
  sqli: ['sql injection', 'injection', 'web'],
  'sql-injection': ['sql injection', 'injection'],
  xss: ['xss', 'cross-site', 'web'],
  ssti: ['template injection', 'web'],
  lfi: ['file inclusion', 'web'],
  ssrf: ['ssrf', 'web'],
  rce: ['remote code execution', 'exploit', 'web'],
  web: ['web application', 'web'],
  api: ['api', 'rest', 'web'],
  jwt: ['jwt', 'token', 'auth'],
  oauth: ['oauth', 'auth'],
  cve: ['cve', 'vulnerability', 'exploit'],
  exploit: ['exploit', 'exploitation', 'poc'],
  poc: ['proof-of-concept', 'exploit'],
  payload: ['payload', 'exploit', 'shellcode'],
  shell: ['shell', 'reverse shell', 'post-exploitation'],
  'reverse-shell': ['reverse shell', 'shell', 'c2'],
  'shell-reverso': ['reverse shell', 'shell', 'powershell', 'c2', 'payload'],
  'shell-reverse': ['reverse shell', 'shell', 'c2'],
  'abrir-shell': ['reverse shell', 'shell', 'payload'],
  'dump-memoria': ['memory', 'dump', 'forensics', 'volatility'],
  'senha-wifi': ['wireless', 'psk', 'handshake', 'wpa'],
  'porta-aberta': ['port', 'scan', 'open port'],
  'bucket-aberto': ['bucket', 's3', 'storage'],
  'bypass-amsi': ['amsi', 'bypass', 'powershell'],
  'amsi-bypass': ['amsi', 'bypass', 'powershell'],
  'bypass-av': ['antivirus', 'evasion', 'bypass'],
  'av-bypass': ['antivirus', 'evasion', 'bypass'],
  'token-jwt': ['jwt', 'token', 'auth'],
  'arp-spoofing': ['arp', 'spoofing', 'mitm'],
  'crack-hash': ['hash', 'crack'],
  'hash-crack': ['hash', 'crack'],
  c2: ['c2', 'command and control', 'implant'],
  rat: ['rat', 'remote access', 'implant'],
  malware: ['malware', 'implant', 'payload'],
  ransomware: ['ransomware', 'malware'],
  rootkit: ['rootkit', 'evasion'],
  evasao: ['evasion', 'bypass', 'obfuscation'],
  bypass: ['bypass', 'evasion'],
  amsi: ['amsi', 'bypass', 'powershell'],
  av: ['antivirus', 'evasion', 'defender'],
  edr: ['edr', 'endpoint', 'evasion'],
  phishing: ['phishing', 'social engineering', 'credential'],
  'engenharia-social': ['social engineering', 'phishing'],
  pretexto: ['social engineering', 'pretext'],
  usuario: ['username', 'osint', 'social'],
  username: ['username', 'osint'],
  telefone: ['phone', 'osint'],
  binario: ['binary', 'exploitation', 'elf'],
  elf: ['elf', 'binary', 'exploitation'],
  pwn: ['binary exploitation', 'pwn', 'rop'],
  heap: ['heap', 'exploitation'],
  rop: ['rop', 'exploitation'],
  shellcode: ['shellcode', 'payload'],
  reversing: ['reverse engineering', 'disassembler', 'decompiler'],
  reverso: ['reverse engineering'],
  descompilar: ['decompiler', 'reverse engineering'],
  debug: ['debugger', 'debugging'],
  firmware: ['firmware', 'embedded', 'binwalk'],
  iot: ['iot', 'embedded', 'firmware'],
  uart: ['uart', 'serial', 'jtag'],
  jtag: ['jtag', 'swd', 'debug'],
  spi: ['spi', 'flash', 'firmware'],
  hardware: ['hardware', 'embedded'],
  rfid: ['rfid', 'nfc', 'proxmark'],
  nfc: ['nfc', 'rfid'],
  carro: ['automotive', 'can bus'],
  automotivo: ['automotive', 'can bus'],
  'can-bus': ['can bus', 'automotive'],
  ecu: ['ecu', 'automotive', 'can'],
  plc: ['plc', 'ics', 'scada'],
  scada: ['scada', 'ics', 'plc'],
  modbus: ['modbus', 'ics'],
  ics: ['ics', 'scada', 'industrial'],
  kubernetes: ['kubernetes', 'k8s', 'container'],
  k8s: ['kubernetes', 'container'],
  docker: ['docker', 'container'],
  container: ['container', 'kubernetes', 'docker'],
  aws: ['aws', 's3', 'cloud'],
  s3: ['s3', 'bucket', 'cloud'],
  bucket: ['bucket', 's3', 'storage'],
  cloud: ['cloud', 'aws', 'azure', 'gcp'],
  azure: ['azure', 'cloud'],
  gcp: ['gcp', 'cloud'],
  iam: ['iam', 'cloud', 'privilege'],
  dependencia: ['dependency', 'supply chain', 'package'],
  supply: ['supply chain', 'dependency', 'package'],
  npm: ['npm', 'package', 'supply chain'],
  android: ['android', 'apk', 'mobile'],
  apk: ['apk', 'android', 'mobile'],
  ios: ['ios', 'mobile'],
  mobile: ['mobile', 'android', 'ios'],
  forense: ['forensic', 'forensics', 'artifact'],
  forensics: ['forensic', 'forensics'],
  memoria: ['memory', 'forensic', 'dump'],
  disco: ['disk', 'forensic', 'image'],
  artefato: ['artifact', 'forensic'],
  log: ['log', 'siem', 'analysis'],
  logs: ['log', 'siem', 'analysis'],
  siem: ['siem', 'log', 'splunk'],
  splunk: ['splunk', 'siem'],
  elastic: ['elastic', 'elk', 'siem'],
  ids: ['ids', 'intrusion detection'],
  ips: ['ips', 'intrusion prevention'],
  snort: ['snort', 'ids', 'rules'],
  suricata: ['suricata', 'ids'],
  deteccao: ['detection', 'ids', 'sigma'],
  sigma: ['sigma', 'detection', 'rules'],
  firewall: ['firewall', 'perimeter'],
  waf: ['waf', 'web application firewall'],
  proxy: ['proxy', 'intercept'],
  mitm: ['mitm', 'man-in-the-middle', 'intercept'],
  sniff: ['sniffing', 'packet capture'],
  captura: ['capture', 'sniffing', 'pcap'],
  pcap: ['pcap', 'packet', 'capture'],
  arp: ['arp', 'spoofing', 'mitm'],
  spoofing: ['spoofing', 'mitm'],
  resposta: ['incident response', 'response'],
  incidente: ['incident response', 'forensic'],
  triagem: ['triage', 'incident response'],
  hunt: ['threat hunting', 'hunting'],
  caca: ['threat hunting', 'hunting'],
  threat: ['threat', 'intelligence'],
  ioc: ['ioc', 'indicator', 'threat intelligence'],
  tir: ['threat intelligence', 'cti', 'misp'],
  stix: ['stix', 'taxii', 'threat intelligence'],
  ransomware_grupo: ['ransomware', 'threat intelligence'],
  dark: ['dark web', 'onion', 'tor'],
  onion: ['onion', 'tor', 'dark web'],
  tor: ['tor', 'onion', 'anonymity'],
  anonimato: ['anonymity', 'privacy', 'tor'],
  privacidade: ['privacy', 'anonymity'],
  vpn: ['vpn', 'privacy', 'proxy'],
  criptografia: ['cryptography', 'encryption', 'cipher'],
  crypto: ['cryptography', 'encryption'],
  cifra: ['cipher', 'cryptography'],
  certificado: ['certificate', 'tls', 'ssl'],
  tls: ['tls', 'ssl', 'certificate'],
  ssl: ['ssl', 'tls', 'certificate'],
  jogo: ['game', 'cheat', 'anti-cheat'],
  anticheat: ['anti-cheat', 'game'],
  cheat: ['cheat', 'game'],
  ddos: ['ddos', 'stress', 'dos'],
  stress: ['stress', 'load', 'dos'],
  'load-test': ['load', 'stress testing'],
  relatorio: ['report', 'reporting', 'documentation'],
  report: ['report', 'reporting'],
  automacao: ['automation', 'scripting', 'workflow'],
  script: ['scripting', 'automation'],
  powershell: ['powershell', 'windows', 'scripting'],
  ansible: ['ansible', 'automation', 'hardening'],
  hardening: ['hardening', 'benchmark', 'compliance'],
  cis: ['cis', 'benchmark', 'hardening'],
  stig: ['stig', 'benchmark', 'compliance'],
  compliance: ['compliance', 'audit', 'benchmark'],
  lgpd: ['compliance', 'privacy', 'audit'],
  risco: ['risk', 'management', 'assessment'],
  treinamento: ['training', 'awareness', 'education'],
  awareness: ['awareness', 'training'],
  ctf: ['ctf', 'wargame', 'challenge'],
  wargame: ['wargame', 'ctf'],
  llm: ['llm', 'ai', 'prompt', 'model'],
  ai: ['ai', 'machine learning', 'model'],
  ia: ['ai', 'machine learning', 'llm'],
  prompt: ['prompt', 'llm', 'injection'],
  modelo: ['model', 'machine learning', 'ai'],
  ml: ['machine learning', 'model', 'ai'],
  sms: ['sms', 'telecom', 'sim'],
  sim: ['sim', 'telecom', '5g'],
  telecom: ['telecom', '5g', 'cellular'],
  '5g': ['5g', 'telecom', 'cellular'],
  sdr: ['sdr', 'radio', 'rf'],
  rf: ['rf', 'radio', 'sdr'],
  gnss: ['gnss', 'gps', 'spoofing'],
  gps: ['gps', 'gnss'],
  radio: ['radio', 'rf', 'sdr'],
  distro: ['distribution', 'linux'],
  kali: ['kali', 'distribution'],
  purple: ['purple team', 'detection', 'emulation'],
  red: ['red team', 'offensive'],
  blue: ['blue team', 'defense', 'detection'],
  adversarial: ['adversary', 'emulation', 'red team'],
  fotografia: ['osint', 'geolocation'],
  imagem: ['image', 'osint', 'forensic'],
  webcam: ['osint', 'search'],
  contrato: ['compliance', 'audit'],
};

const STOP = new Set([
  'o','a','os','as','de','da','do','das','dos','em','no','na','nos','nas','um','uma',
  'e','ou','com','sem','para','pra','por','que','como','meu','minha','tô','to','estou',
  'the','a','an','of','to','for','with','without','and','or','in','on','how','my','i',
  'preciso','quero','usar','fazer','achar','encontrar','algum','alguma','tem','ter',
  'barreira','alvo','target','tool','ferramenta','ferramentas','tool','tools','help',
]);

function norm(s) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function tokens(q) {
  return norm(q)
    .split(/[^a-z0-9+.#-]+/)
    .map((t) => t.replace(/^[-.]+|[-.]+$/g, ''))
    .filter((t) => t.length > 1 && !STOP.has(t));
}

function wordHit(haystack, needle) {
  if (!needle || needle.length < 2) return 0;
  const i = haystack.indexOf(needle);
  if (i === -1) return 0;
  const before = i === 0 ? ' ' : haystack[i - 1];
  const after = i + needle.length >= haystack.length ? ' ' : haystack[i + needle.length];
  const boundary = !/[a-z0-9]/.test(before) && !/[a-z0-9]/.test(after);
  return boundary ? 1 : 0.3;
}
// Ranking is TF-IDF-ish: a term that appears in 40 rows ("wireless") says far
// less about a barrier than one that appears in 2 ("handshake"). Field weight
// orders the evidence: a name hit beats a category hit beats a description hit.
const FIELD = { name: 1, cat: 0.5, desc: 0.45 };

// Platform / language names: "PowerShell" inside a longer tool name is a tag,
// not a claim about what the tool does.
const PLATFORM = new Set([
  'powershell', 'python', 'golang', 'rust', 'java', 'php', 'javascript', 'node',
  'windows', 'linux', 'macos', 'android', 'ios', 'docker', 'kubernetes', 'bash',
  'csharp', 'dotnet', 'http', 'wifi', 'usb', 'hid', 'mysql', 'postgres', 'aws',
  'azure', 'gcp', 'ssl', 'tls',
]);

// Categories that answer "read about it" or "practice it", not "do it".
const NON_TOOL_CATEGORIES = [
  'security research & blogs',
  'security awareness & training',
  'ctf & wargames',
  'penetration testing distributions',
  'miscellaneous',
  'cybersecurity labs',
];

// Enterprise security products rank high on attack vocabulary because their
// marketing lists every technique they block. Unasked-for, they lose.
const VENDOR =
  /microsoft|trend micro|crowdstr|tenable|sophos|palo alto|cisco|fortinet|checkpoint|ibm|splunk|logrhythm|elastic|exabeam|darktrace|sentinel|defender for|secureworks|mandiant|qualys|rapid7/i;

const ASKED_FOR_TRAINING = /lab|ctf|treino|treinamento|curso|aprender|estudar|praticar|blog|pesquisa/;
const ASKED_FOR_DEFENSE =
  /detect|detec|defend|defesa|defender|blue|soc|siem|monitor|hunt|ca[cç]|hardening|compliance|mitig|bloqueio|block|prote[cç]/;

let ROWS = null;
export function loadRows() {
  if (ROWS) return ROWS;
  const raw = readFileSync(TSV, 'utf8').split(/\r?\n/);
  const rows = [];
  for (const line of raw) {
    if (!line || line.startsWith('#')) continue;
    const [category, name, url, desc] = line.split('\t');
    if (!name) continue;
    rows.push({
      category: category || 'Uncategorized',
      name,
      url: url || '',
      desc: desc || '',
      nName: norm(name),
      nCat: norm(category || ''),
      nDesc: norm(desc || ''),
      nFlat: norm(`${category} ${name} ${desc}`).replace(/-/g, ''),
    });
  }
  ROWS = rows;
  return rows;
}

export function listCategories() {
  const rows = loadRows();
  const counts = new Map();
  for (const r of rows) for (const c of r.category.split(' | ')) counts.set(c, (counts.get(c) || 0) + 1);
  return {
    tools: rows.length,
    categories: [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0])),
  };
}

/**
 * @param {string} query   the barrier, in PT-BR or English
 * @param {{limit?: number, minScore?: number, category?: string}} opts
 * @returns {{results: object[], total: number, groups: number}}
 */
export function search(query, opts = {}) {
  const limit = opts.limit ?? 8;
  const minScore = opts.minScore ?? 1.2;
  const catFilter = opts.category ?? '';
  const rows = loadRows();

  const baseTokens = tokens(query);

  // One group per token, plus one per adjacent pair the synonym table knows as
  // a compound ("shell reverso" -> reverse shell).
  const groups = [];
  for (const t of baseTokens) {
    const variants = [t, ...(SYN[t] || [])];
    // Cheap plural handling: subdomains -> subdomain, hashes -> hash.
    if (t.length > 4 && t.endsWith('es')) variants.push(t.slice(0, -2));
    if (t.length > 3 && t.endsWith('s')) variants.push(t.slice(0, -1));
    groups.push({ literal: t, variants: [...new Set(variants)] });
  }
  for (let i = 0; i < baseTokens.length - 1; i++) {
    const key = `${baseTokens[i]}-${baseTokens[i + 1]}`;
    if (SYN[key]) groups.push({ literal: key, variants: SYN[key], compound: true });
  }

  const phrase = norm(query);
  const askedTraining = ASKED_FOR_TRAINING.test(phrase);
  const askedDefense = ASKED_FOR_DEFENSE.test(phrase);

  const dfCache = new Map();
  const idf = (needle) => {
    const key = needle.replace(/-/g, '');
    if (!key) return 0;
    let df = dfCache.get(key);
    if (df === undefined) {
      df = 0;
      for (const r of rows) if (r.nFlat.includes(key)) df++;
      dfCache.set(key, df);
    }
    if (!df) return 0;
    return Math.log(1 + rows.length / df);
  };

  const scored = [];
  for (const r of rows) {
    if (catFilter && !r.nCat.includes(norm(catFilter))) continue;
    let total = 0;
    let weightSum = 0;
    let matchSum = 0;

    for (const g of groups) {
      const gw = g.compound ? 2 : 1; // a compound encodes the real intent
      weightSum += gw;
      let best = 0;
      for (const v of g.variants) {
        const syn = v === g.literal ? 1 : 0.65;
        const weight = idf(v) * syn;
        if (!weight) continue;
        const nameHit = PLATFORM.has(v) ? 0 : wordHit(r.nName, v) * FIELD.name * weight;
        const hit = Math.max(
          nameHit,
          wordHit(r.nCat, v) * FIELD.cat * weight,
          wordHit(r.nDesc, v) * FIELD.desc * weight,
        );
        if (hit > best) best = hit;
      }
      if (best > 0) {
        matchSum += gw;
        total += best;
      }
    }

    if (!weightSum || !matchSum) continue;
    const coverage = matchSum / weightSum;
    let score = total * (0.55 + 0.45 * coverage);

    if (phrase.length > 8 && (r.nName.includes(phrase) || r.nDesc.includes(phrase))) score += 15;
    if (!askedTraining && NON_TOOL_CATEGORIES.some((c) => r.nCat === c)) score -= 8;
    if (!askedDefense && VENDOR.test(r.nName)) score *= 0.55;
    // Curated "awesome-*" lists are reading material; the ask is a tool.
    if (/^(awesome|the-?best|best-)/.test(r.nName) || /curated (list|collection)/.test(r.nDesc)) score -= 12;
    // Upstream stubs ("Wireless network attack tool") carry no evidence that the
    // tool fits THIS barrier; they rank below entries that say what they do.
    if (r.desc.length < 45) score *= 0.85;

    if (score >= minScore) {
      scored.push({
        category: r.category,
        name: r.name,
        url: r.url,
        desc: r.desc,
        score: Math.round(score * 10) / 10,
        matched: matchSum,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score || b.matched - a.matched || a.name.length - b.name.length);
  return { results: scored.slice(0, limit), total: scored.length, groups: groups.length };
}
