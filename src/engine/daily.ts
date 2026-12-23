import { hash } from './rng';
import type { CaseDef } from './types';

/** The same date gives the same case and the same numbers to everyone in a grade. */
export function dailyCase(cases: CaseDef[], date: string): CaseDef {
  const list = cases.filter((c) => !c.boss);
  return list[hash('daily' + date) % list.length]!;
}
