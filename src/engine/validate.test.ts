import { describe, expect, it } from 'vitest';
import { loadBand } from '../content';
import type { Claim, Liar } from './types';
import { validateClaim } from './validate';

// The checker is only worth trusting if it catches broken claims. So break some on purpose.
const { claims } = await loadBand('g34');
const liar = claims.find((c) => c.kind === 'liar' && c.id === 'g34-10') as Liar;
const twin = claims.find((c) => c.kind === 'honest' && c.twinOf === liar.id)!;
const problems = (c: Claim) => validateClaim(c, 1500).errors.join('\n');

describe('the content checker', () => {
  it('passes good claims', () => { expect(problems(liar)).toBe(''); expect(problems(twin)).toBe(''); });
  it('catches an honest claim that is false', () => expect(problems({ ...twin, p: 'false', pT: 'It says no' } as Claim)).toMatch(/honest claim fails|different kinds/));
  it('catches a liar that never breaks', () => expect(problems({ ...liar, p: liar.r, pT: liar.rT, holds: 'true' })).toMatch(/only 0 setups/));
  it('catches a wrong "holds" rule', () => expect(problems({ ...liar, holds: 'false' })).toMatch(/holds/));
  it('catches a repair bench with no right answer', () => expect(problems({ ...liar, fix: { ...liar.fix, tiles: liar.fix.tiles.map(([t]) => [t, '-999'] as [string, string]) } })).toMatch(/no repair works/));
  it('catches a "wrong" reason that is really true', () => expect(problems({ ...liar, wrong: [[liar.wrong[0]![0], 'true'], ...liar.wrong.slice(1)] })).toMatch(/never false/));
  it('catches long sentences and hard words', () => {
    expect(problems({ ...liar, say: 'This is a very long sentence that keeps on going and going until no young reader could follow it.' })).toMatch(/words/);
    expect(problems({ ...liar, truth: 'Find a counterexample.' })).toMatch(/word to avoid/);
  });
  it('catches unknown names, unsafe code and missing parts', () => {
    expect(problems({ ...liar, p: 'secret + 1' })).not.toBe('');
    expect(problems({ ...liar, p: 'a.constructor' })).not.toBe('');
    expect(problems({ ...liar, hints: [] as never })).toMatch(/hints/);
  });
});
