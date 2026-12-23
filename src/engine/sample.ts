/** A made-up class for trying the dashboard. Each "student" plays through the real case machine, so the data has the real shape. */
import { buildCase } from './build';
import { fill } from './expr';
import { sampleVars, varied } from './claim';
import { proofOn, runsOn, step, type CaseEvent, type CaseState } from './machine';
import { rng } from './rng';
import { makeTranscript, type Transcript } from './transcript';
import type { BandContent, Claim } from './types';

const NAMES = ['Sample Student A', 'Sample Student B', 'Sample Student C', 'Sample Student D', 'Sample Student E', 'Sample Student F', 'Sample Student G', 'Sample Student H'];
export function sampleClass(b: BandContent & { claimMap: Map<string, Claim> }): Transcript[] {
  const cases = b.cases.filter((c) => !c.claims.some((id) => b.claimMap.get(id)!.code)).slice(0, 6);
  return NAMES.flatMap((student, k) => cases.map((def, j) => {
    const r = rng(`sample-${k}-${j}`), care = 0.45 + k * 0.07, seed = 'class';
    let s: CaseState = buildCase(def, b.claimMap, seed), t = 0;
    const send = (e: CaseEvent) => { t += 4 + Math.floor(r() * 22); s = step(s, e, t); };
    const test = (i: number) => { for (let n = 0; n < 6; n++) { const v = sampleVars(s.suspects[i]!.claim, s.suspects[i]!.params, r), at = s.notes.length; if (s.budget <= 0) send({ type: 'REFILL' }); send({ type: 'RUN', suspect: i, vars: v }); if (s.notes.length > at) return; } };
    send({ type: 'START' }); send({ type: 'OPEN_LAB' });
    for (let round = 0; round < 14 && (s.phase === 'lab' || s.phase === 'accuse'); round++) {
      test(round % 3);
      if (r() > care && round > 1) send({ type: 'HINT', suspect: round % 3 });
      const known = [0, 1, 2].find((i) => proofOn(s, i));
      if (known !== undefined) { send({ type: 'OPEN_ACCUSE' }); send({ type: 'ACCUSE', suspect: known }); }
      else if (r() > care + 0.25) { const i = round % 3; send({ type: 'OPEN_ACCUSE' }); send({ type: 'ACCUSE', suspect: i }); if ((s.phase as string) === 'accuse') send({ type: 'BACK_TO_LAB' }); }
      else if (s.liar === null && s.suspects.every((x, i) => runsOn(s, i).length > 1 && varied(x.claim, runsOn(s, i).map((n) => n.vars)))) { send({ type: 'OPEN_ACCUSE' }); send({ type: 'ALL_HONEST' }); }
    }
    if (s.phase === 'fix') { if (r() > care) send({ type: 'FIX', pass: false, rule: 'A first try' }); send({ type: 'FIX', pass: true, rule: 'The repaired rule' }); }
    if (s.phase === 'explain') {
      const c = s.suspects[s.liar ?? 0]!;
      if (r() > care + 0.15) send({ type: 'EXPLAIN', right: false, answer: fill(c.claim.wrong[0]![0], c.params) });
      send({ type: 'EXPLAIN', right: true, answer: fill(c.claim.why[0], c.params) });
    }
    return { ...makeTranscript(s, { caseId: def.id, caseTitle: def.title, band: b.band, seed, student, date: `2026-01-${String(5 + j).padStart(2, '0')}T09:${10 + k}:00.000Z` }, (i) => fill(s.suspects[i]!.claim.say, s.suspects[i]!.params)), sample: true };
  }));
}
