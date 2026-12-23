import type { Band, BandContent, CaseDef, Claim } from '../engine/types';
import { expand, type RawLiar } from './author';
import { buildCases } from './cases';

export interface LoadedBand extends BandContent { claimMap: Map<string, Claim>; caseMap: Map<string, CaseDef> }
const LOADERS: Record<Band, () => Promise<RawLiar[]>> = {
  g34: () => import('./g34').then((m) => m.g34),
  g56: () => import('./g56').then((m) => m.g56),
  g78: () => import('./g78').then((m) => m.g78),
  g910: () => import('./g910').then((m) => m.g910),
};
const cache = new Map<Band, Promise<LoadedBand>>();
export function loadBand(band: Band): Promise<LoadedBand> {
  let p = cache.get(band);
  if (!p) {
    p = LOADERS[band]().then((raw) => {
      const claims = expand(band, raw);
      const cases = buildCases(band, claims);
      return { band, claims, cases, claimMap: new Map(claims.map((c) => [c.id, c])), caseMap: new Map(cases.map((c) => [c.id, c])) };
    });
    cache.set(band, p);
  }
  return p;
}
export const bandOf = (id: string): Band | undefined => (['g34', 'g56', 'g78', 'g910'] as const).find((b) => id.startsWith(b + '-'));
