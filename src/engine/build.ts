import { drawParams, startVars } from './claim';
import { newCase, type CaseState, type Suspect } from './machine';
import { rng, shuffle } from './rng';
import type { CaseDef, Claim } from './types';

export function buildSuspects(claims: Claim[], seed: string): Suspect[] {
  return shuffle(rng('lineup' + seed), claims).map((claim) => {
    const params = drawParams(claim, seed);
    return { claim, params, start: startVars(claim, params, seed) };
  });
}
export function buildCase(def: CaseDef, claims: Map<string, Claim>, seed: string): CaseState {
  const list = def.claims.map((id) => {
    const c = claims.get(id);
    if (!c) throw new Error(`Case ${def.id} needs claim ${id}`);
    return c;
  });
  return newCase(buildSuspects(list, seed), def.budget, def.par);
}
