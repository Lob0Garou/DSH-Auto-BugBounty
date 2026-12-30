// Guard de transporte do subprocesso: preload `--import` no replayer.
//
// A camada de escopo de dentro do processo cobre varredura e aprofundamento. Ela
// NAO cobre o replayer, que e' outro processo e faz o seu proprio fetch. Este
// preload fecha esse buraco: troca o `fetch` global antes do replayer carregar e
// derruba qualquer request fora do escopo capturado, arredondando redirect para
// `manual` para que o salto tambem seja conferido.
//
// Recusa tambem escopo sem data, no futuro ou vencido — varredura com escopo
// velho e' varredura fora do que o programa autoriza hoje.
import fs from 'node:fs';
import { scopePolicy } from './scope-policy.mjs';

const scope = JSON.parse(fs.readFileSync(process.env.ESTEIRA_CAPTURED_SCOPE, 'utf8'));
const captured = Date.parse(scope.capturedAt);
const age = Date.now() - captured;
if (!Number.isFinite(age) || age < 0 || age > 7 * 86400000) throw new Error('Invalid or stale captured scope');
const allows = scopePolicy(scope);
const fetch = globalThis.fetch;
globalThis.fetch = (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  if (!allows(url)) throw new Error('Request outside captured scope');
  return fetch(input, { ...init, redirect: 'manual' });
};
