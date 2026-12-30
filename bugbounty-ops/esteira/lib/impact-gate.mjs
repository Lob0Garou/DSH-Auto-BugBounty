// Gate de impacto — o que a RESPOSTA prova, independente do rotulo do juiz.
//
// Dois casos reais, cada um custou um documento errado:
//
// 1. O juiz disse `proven` (a rejeicao APIGW1 sumiu), mas o passo de ataque
//    devolveu 400 do segundo controle. O documento saiu "P2 provado" e era um
//    bloqueio. Dai a regra do status: rejeicao diferente nao e' acesso.
// 2. O passo de ataque devolveu 200 — e o documento saiu como acesso. Mas 200
//    aparece em casca de SPA, em corpo de erro e em request que levou credencial
//    junto. Status sozinho nao demonstra efeito. Dai a regra da evidencia: o
//    resultado tem que estar completo E o oraculo tem que ter confirmado o que a
//    resposta significa.
//
// Regra dura: "provar acesso" exige resultado completo (schema v2, `proven`,
// passos positivo E negativo gravados) + o marcador que o oraculo confirmou. Para
// `auth-matrix` exige tambem que o ataque seja anonimo de verdade — sem header de
// credencial e sem credencial na query — e com corpo nao vazio.
//
// Tudo aqui e' funcao pura sobre result.json. Sem rede, sem disco, sem relogio.
//
// Niveis:
//   access-proven        auth-matrix anonimo, 2xx, marcador do recurso protegido confirmado
//   effect-proven        outro oraculo com efeito confirmado pelos controles
//   insufficient-evidence tem 2xx, mas falta a confirmacao do efeito
//   boundary-crossed     atravessou o 1o controle, travado por outro (401->400/403)
//   blocked              mesma rejeicao do controle — nem atravessou
//   no-proof             sem passos gravados

/**
 * Classifica o que os passos gravados demonstram.
 * @param {?{steps?:Array}} result result.json da prova
 * @returns {{level:string, access:boolean, status:?number, posStatus:?number, reason:string}}
 */
export function classifyObservedImpact(result) {
  const steps = (Array.isArray(result?.steps) ? result.steps : []).filter((s) => s?.response);
  if (!steps.length) {
    return { level: 'no-proof', access: false, status: null, posStatus: null, reason: 'sem passos gravados na prova' };
  }

  const statusOf = (s) => Number(s?.response?.status) || 0;
  const attacks = steps.filter((s) => s?.phase === 'attack');
  const is2xx = (s) => statusOf(s) >= 200 && statusOf(s) < 300;
  // Credencial no header ou na query reabre o mesmo furo: request autenticado que
  // "funciona" nao prova bypass anonimo.
  const semCredencial = (s) => {
    const h = s?.request?.headers;
    if (h && Object.keys(h).some((k) => /authorization|cookie|token|api[-_]?key|secret|session/i.test(k))) return false;
    return !/[?&][^=&]*(?:token|key|secret|session|auth|signature)[^=&]*=/i.test(s?.request?.url || '');
  };

  // Resultado completo e' pre-condicao de qualquer nivel de acesso: sem positivo e
  // sem negativo gravados, o proprio juiz nao teve contra o que comparar.
  const complete = result.schema === 'replay-result/v2' && result.verdict === 'proven' &&
    steps.some((s) => s.phase === 'positive') && steps.some((s) => s.phase === 'negative');

  // Uma spec pode ter VARIOS passos de ataque — o formato de classe de estado
  // (antes da transicao / depois dela). O primeiro da lista pode ser justamente o
  // braco que ainda estava negado, entao a escolha e' pelo que prova: 2xx anonimo
  // com corpo; o primeiro ataque 2xx e' so o fallback.
  const okAttacks = attacks.filter(is2xx);
  const comCorpo = (s) => typeof s.response.body === 'string' && s.response.body.trim();
  const hit = okAttacks.find((s) => semCredencial(s) && comCorpo(s)) || okAttacks[0];

  if (complete && result.oracle === 'auth-matrix') {
    const headers = hit?.request?.headers;
    if (result.reason === 'anon-reached-authed-resource' && result.impact_basis === 'auth-bypass' &&
        headers && hit && semCredencial(hit) && comCorpo(hit)) {
      return {
        level: 'access-proven', access: true, status: statusOf(hit), posStatus: null,
        reason: `passo de ataque devolveu HTTP ${statusOf(hit)} anonimo com o marcador do recurso protegido confirmado`,
      };
    }
  } else if (complete && result.oracle && result.reason && result.impact_basis) {
    return {
      level: 'effect-proven', access: true, status: hit ? statusOf(hit) : null, posStatus: null,
      reason: `efeito confirmado pelos controles do oraculo \`${result.oracle}\` (${result.impact_basis})`,
    };
  }

  if (hit) {
    return {
      level: 'insufficient-evidence', access: false, status: statusOf(hit), posStatus: null,
      reason: `passo de ataque devolveu HTTP ${statusOf(hit)}, mas o resultado nao mostra o marcador que prova o efeito`,
    };
  }

  const pos = steps.find((s) => s?.phase === 'positive');
  const posStatus = pos ? statusOf(pos) : null;
  // O ultimo ataque e' o que decide: em spec de transicao ele e' o braco colhido
  // DEPOIS do gatilho, e o anterior pode ter sido o controle negativo legitimo.
  const atkStatus = attacks.length ? statusOf(attacks[attacks.length - 1]) : statusOf(steps[steps.length - 1]);

  // Rejeicao DIFERENTE da do controle: o request passou pelo primeiro controle e
  // foi travado por outro. Mecanismo interessante; acesso, nao.
  if (posStatus && atkStatus && atkStatus !== posStatus) {
    return {
      level: 'boundary-crossed', access: false, status: atkStatus, posStatus,
      reason: `controle devolveu HTTP ${posStatus}, ataque devolveu HTTP ${atkStatus} — o request atravessou o primeiro controle e foi travado por outro; NENHUM recurso protegido foi servido`,
    };
  }

  return {
    level: 'blocked', access: false, status: atkStatus || null, posStatus,
    reason: `ataque devolveu HTTP ${atkStatus || '?'}, mesma rejeicao do controle — o request nao atravessou nada`,
  };
}

/** Frase para o cabecalho do documento. Dura, sem adjetivo. */
export function gateBanner(gate) {
  if (!gate || gate.access) return null;
  const linhas = {
    'insufficient-evidence': 'O status HTTP por si so nao demonstra o efeito: 200 aparece em casca de SPA, em corpo de erro e em request que levou credencial junto. Falta o marcador que o oraculo confirma — recurso, controle e corpo do ataque.',
    'boundary-crossed': 'O veredito `proven` do juiz significa apenas que a rejeicao do PRIMEIRO controle desapareceu. Os exchanges mostram que o request foi travado por um SEGUNDO controle. Nenhum dado foi acessado. Submeter isto como auth-bypass/P2 e overclaim e vira N/A.',
    blocked: 'Os exchanges mostram o mesmo status no controle e no ataque: o request nao atravessou o controle algum. `proven` aqui e artefato de oraculo, nao achado.',
    'no-proof': 'A prova nao tem passos gravados. Nao ha como distinguir acesso de bloqueio.',
  };
  return linhas[gate.level] || linhas['no-proof'];
}
