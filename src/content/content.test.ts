import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { drawParams, explainTask, findBreakers, fixPasses, goodFix, hiddenTests, runClaim, sampleVars, startVars } from '../engine/claim';
import { dailyCase } from '../engine/daily';
import { rng } from '../engine/rng';
import { BANDS, TOOLS } from '../engine/types';
import { loadBand } from './index';

const bands = await Promise.all(BANDS.map(loadBand));
const seed = fc.integer({ min: 0, max: 1e9 });

describe.each(bands)('$band content', (b) => {
  const liars = b.claims.filter((c) => c.kind === 'liar'), honest = b.claims.filter((c) => c.kind === 'honest');
  it('meets the counts', () => {
    expect(liars.length).toBeGreaterThanOrEqual(20);
    expect(honest.length).toBeGreaterThanOrEqual(40);
    expect(b.cases.filter((c) => !c.boss).length).toBeGreaterThanOrEqual(20);
    expect(b.cases.filter((c) => c.boss).length).toBeGreaterThanOrEqual(4);
    for (const t of [1, 2, 3, 4, 5]) expect(liars.filter((c) => c.tier === t).length).toBeGreaterThanOrEqual(3);
    expect(liars.filter((c) => c.hidden).length).toBeGreaterThanOrEqual(3);
  });
  it('honest claims never fail', () => { for (const c of honest) fc.assert(fc.property(seed, (n) => { const p = drawParams(c, String(n)); return runClaim(c, p, sampleVars(c, p, rng(n))).same; }), { numRuns: 60 }); });
  it('every liar can be broken, starts on a lucky setup and can be repaired', () => {
    for (const c of liars) for (const s of ['1', '2']) {
      const p = drawParams(c, s);
      const broke = findBreakers(c, p, 1);
      expect(broke, c.id).toHaveLength(1);
      expect(runClaim(c, p, broke[0]!).same).toBe(false);
      startVars(c, p, s);
      const fix = goodFix(c, p)!;
      expect(fix, c.id).toBeTruthy();
      expect(hiddenTests(c, p).every((v) => fixPasses(c, fix, p, v))).toBe(true);
    }
  }, 30000);
  it('every explain task has one right answer among real choices', () => {
    for (const c of b.claims) for (const kind of ['pick', 'order', 'cloze'] as const) {
      const t = explainTask(c, drawParams(c, 'x'), kind, 'x');
      if (t.kind === 'pick') { expect(t.right).toBeGreaterThanOrEqual(0); expect(new Set(t.options).size).toBe(t.options.length); }
      if (t.kind === 'order') expect([...t.right].sort()).toEqual([0, 1, 2, 3]);
      if (t.kind === 'cloze') for (const x of t.blanks) { expect(x.right).toBeGreaterThanOrEqual(0); expect(x.options.length).toBeGreaterThan(1); }
    }
  });
  it('gives the same daily case to everyone on one date', () => {
    expect(dailyCase(b.cases, '2026-03-04').id).toBe(dailyCase([...b.cases], '2026-03-04').id);
    expect(new Set(Array.from({ length: 40 }, (_, i) => dailyCase(b.cases, `2026-03-${i}`).id)).size).toBeGreaterThan(8);
  });
});
it('uses every tool in at least two claims', () => { for (const t of TOOLS) expect(bands.flatMap((b) => b.claims).filter((c) => c.tool === t).length, t).toBeGreaterThanOrEqual(2); });
