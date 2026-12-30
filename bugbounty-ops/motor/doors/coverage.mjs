// Tres contaminacoes medidas no denominador da cobertura, todas com guarda:
//   (a) elegibilidade — um programa com 498 ativos e 0 elegiveis; sem
//       filtro o join acusa 448 buracos num programa que nao paga;
//   (b) ativo nao e host — nome de produto, pacote invertido, CIDR, IP;
//   (c) wildcard — exemplo com type:"network", entao type === 'WILDCARD'
//       devolve 0. A fonte da verdade e o regex do scope-policy.
// `webAssets`/`isProbeable` do classify.mjs ja resolvem (b) e (c).

import { webAssets, isProbeable } from '../../esteira/lib/classify.mjs';

const WILDCARD_RE = /^(?:https?:\/\/)?\*\./i;
const MOBILE_RE = /^(ios|android)$/i;

export function hostOf(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return null;
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const host = new URL(withScheme).hostname.toLowerCase();
    if (!host.includes('.')) return null;
    return host.replace(/^www\./, '');
  } catch {
    return null;
  }
}

/**
 * @param {{assets?: Array, hypotheses?: Array}} input
 * @returns {{payable:false, reason:string}|{payable:true, wildcard:number,
 *   http:{declared:number, touched:string[], zero:string[]}, mobile:number, other:number}}
 */
export function computeCoverage({ assets = [], hypotheses = [] } = {}) {
  const eligible = (Array.isArray(assets) ? assets : []).filter((a) => a && a.eligible === true);
  if (eligible.length === 0) {
    return { payable: false, reason: 'programa não pagável — cobertura não calculada' };
  }

  // Wildcard nao entra no denominador HTTP: `.integrations.ex.com` nao e um
  // host que se sonda, e sim uma superficie de descoberta. Fica contado a parte.
  // Mobile tambem sai: `webAssets` do classify filtra type `mobile`, mas o
  // scope.json real usa `ios`/`android`, e um ativo mobile com nome de dominio
  // passaria como host HTTP.
  const wildcardAssets = eligible.filter((a) => WILDCARD_RE.test(String(a.asset ?? '')));
  const httpCandidates = eligible.filter((a) => !WILDCARD_RE.test(String(a.asset ?? ''))
    && !MOBILE_RE.test(String(a.type ?? '')));
  const httpAssets = webAssets(httpCandidates);
  const declared = new Set(httpAssets.map((a) => hostOf(a.asset)).filter(Boolean));

  const touched = new Set();
  for (const row of Array.isArray(hypotheses) ? hypotheses : []) {
    for (const field of ['alvo', 'probe', 'surface', 'endpoint']) {
      const host = hostOf(row?.[field]);
      if (host) touched.add(host);
    }
  }

  return {
    payable: true,
    wildcard: wildcardAssets.length,
    http: {
      declared: declared.size,
      touched: [...declared].filter((h) => touched.has(h)),
      zero: [...declared].filter((h) => !touched.has(h)).sort(),
    },
    mobile: eligible.filter((a) => MOBILE_RE.test(String(a.type ?? ''))).length,
    other: eligible.filter((a) => (!isProbeable(a) || !hostOf(a.asset))
      && !WILDCARD_RE.test(String(a.asset ?? '')) && !MOBILE_RE.test(String(a.type ?? ''))).length,
  };
}
