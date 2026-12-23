import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { loadBand } from '../content';
import { buildCase } from './build';
import { findBreakers, sampleVars, tagsOf, varied } from './claim';
import { canClearAll, score, step, type CaseEvent, type CaseState } from './machine';
import { rng } from './rng';
import { makeTranscript, shareText } from './transcript';
import { transcriptSchema } from './schema';

const band = await loadBand('g34');
const boss = band.cases.find((c) => c.claims.every((id) => band.claimMap.get(id)!.kind === 'honest'))!;
const lying = band.cases.find((c) => c.claims.some((id) => band.claimMap.get(id)!.kind === 'liar'))!;
const make = (def = lying, seed = 's') => buildCase(def, band.claimMap, seed);
const play = (s: CaseState, ...events: CaseEvent[]) => events.reduce((x, e) => step(x, e), s);
const lab = (s: CaseState) => play(s, { type: 'START' }, { type: 'OPEN_LAB' });
const breakIt = (s: CaseState): CaseEvent => { const x = s.suspects[s.liar!]!; return { type: 'RUN', suspect: s.liar!, vars: findBreakers(x.claim, x.params, 1)[0]! }; };

describe('the case state machine', () => {
  it('plays a perfect case for three stars', () => {
    let s = lab(make());
    s = play(s, breakIt(s), { type: 'OPEN_ACCUSE' }, { type: 'ACCUSE', suspect: s.liar! });
    expect(s.phase).toBe('fix');
    s = play(s, { type: 'FIX', pass: true, rule: 'x' }, { type: 'EXPLAIN', right: true, answer: 'y' });
    expect(s.phase).toBe('results');
    expect(score(s)).toMatchObject({ stars: 3, closed: true, withinPar: true, clean: true, points: 100 });
  });
  it('blocks a repeated setup for free', () => {
    let s = lab(make());
    const run = breakIt(s);
    s = play(s, run);
    const again = step(s, run);
    expect(again.budget).toBe(s.budget);
    expect(again.notes).toHaveLength(1);
    expect(again.message).toMatch(/already/);
  });
  it('asks for a run, then for proof, without taking a heart', () => {
    let s = play(lab(make()), { type: 'OPEN_ACCUSE' });
    s = step(s, { type: 'ACCUSE', suspect: s.liar! });
    expect(s).toMatchObject({ phase: 'accuse', hearts: 3 });
    s = play(s, { type: 'BACK_TO_LAB' });
    s = play(s, { type: 'RUN', suspect: s.liar!, vars: s.suspects[s.liar!]!.start }, { type: 'OPEN_ACCUSE' }, { type: 'ACCUSE', suspect: s.liar! });
    expect(s).toMatchObject({ phase: 'accuse', hearts: 3 });
    expect(s.message).toMatch(/proof/);
  });
  it('takes a heart for accusing an honest person, and the case goes cold at zero', () => {
    let s = lab(make());
    const honest = s.suspects.findIndex((_, i) => i !== s.liar);
    s = play(s, { type: 'RUN', suspect: honest, vars: s.suspects[honest]!.start });
    for (const left of [2, 1, 0]) { s = play(s, { type: 'OPEN_ACCUSE' }, { type: 'ACCUSE', suspect: honest }); expect(s.hearts).toBe(left); }
    expect(s).toMatchObject({ phase: 'results', closed: false });
    expect(score(s).stars).toBe(0);
  });
  it('clears a boss case with no liar only after enough different tests', () => {
    let s = lab(make(boss));
    expect(s.liar).toBeNull();
    expect(canClearAll(s).ok).toBe(false);
    for (const [i, x] of s.suspects.entries()) {
      const r = rng(i); const first = sampleVars(x.claim, x.params, r);
      let second = first;
      while (!varied(x.claim, [first, second])) second = sampleVars(x.claim, x.params, r);
      s = play(s, { type: 'RUN', suspect: i, vars: first }, { type: 'RUN', suspect: i, vars: second });
    }
    expect(s.notes.every((n) => n.same)).toBe(true);
    s = play(s, { type: 'OPEN_ACCUSE' }, { type: 'ALL_HONEST' });
    expect(s.phase).toBe('explain');
  });
  it('gives more tests when they run out, so nobody is stuck', () => {
    let s = lab(make());
    const r = rng(1); let guard = 0;
    while (s.budget > 0 && guard++ < 500) { const i = guard % 3; s = step(s, { type: 'RUN', suspect: i, vars: sampleVars(s.suspects[i]!.claim, s.suspects[i]!.params, r) }); }
    expect(s.budget).toBe(0);
    expect(step(s, { type: 'REFILL' }).budget).toBe(3);
  });
  it('hints cost points but never stars, and stop at three', () => {
    let s = lab(make());
    for (let i = 0; i < 5; i++) s = step(s, { type: 'HINT', suspect: s.liar! });
    expect(s.hints[s.liar!]).toBe(3);
    s = play(s, breakIt(s), { type: 'OPEN_ACCUSE' }, { type: 'ACCUSE', suspect: s.liar! }, { type: 'FIX', pass: true, rule: '' }, { type: 'EXPLAIN', right: true, answer: '' });
    expect(score(s)).toMatchObject({ stars: 3, points: 85 });
  });
  it('never breaks its own rules, whatever is clicked', () => {
    const ev = fc.oneof(
      ...(['START', 'OPEN_LAB', 'REFILL', 'OPEN_ACCUSE', 'BACK_TO_LAB', 'ALL_HONEST'] as const).map((type) => fc.constant({ type })),
      fc.record({ type: fc.constant('RUN' as const), suspect: fc.nat(3), n: fc.nat(50) }), fc.record({ type: fc.constant('HINT' as const), suspect: fc.nat(3) }), fc.record({ type: fc.constant('ACCUSE' as const), suspect: fc.nat(3) }),
      fc.record({ type: fc.constant('FIX' as const), pass: fc.boolean(), rule: fc.constant('') }), fc.record({ type: fc.constant('EXPLAIN' as const), right: fc.boolean(), answer: fc.constant('') }),
    );
    fc.assert(fc.property(fc.array(ev, { maxLength: 50 }), fc.boolean(), (events, noLiar) => {
      let s = make(noLiar ? boss : lying);
      for (const e of events) {
        if (e.type === 'RUN') { const x = s.suspects[e.suspect]; s = step(s, { type: 'RUN', suspect: e.suspect, vars: x ? sampleVars(x.claim, x.params, rng(e.n)) : {} }); } else s = step(s, e);
        expect(s.budget).toBeGreaterThanOrEqual(0);
        expect(s.hearts).toBe(3 - s.wrongAccusations);
        if (s.phase === 'fix') expect(s.notes.some((n) => n.suspect === s.liar && !n.same)).toBe(true);
        if (s.closed) expect(s.phase).toBe('results');
      }
    }), { numRuns: 150 });
  });
  it('writes a transcript the dashboard can read, and a share text without spoilers', () => {
    let s = lab(make());
    s = play(s, breakIt(s), { type: 'OPEN_ACCUSE' }, { type: 'ACCUSE', suspect: s.liar! }, { type: 'FIX', pass: true, rule: 'r' }, { type: 'EXPLAIN', right: true, answer: 'a' });
    const t = makeTranscript(s, { caseId: lying.id, caseTitle: lying.title, band: 'g34', seed: 's', student: 'Kit', date: '2026-01-01' }, (i) => s.suspects[i]!.claim.say);
    expect(transcriptSchema.parse(JSON.parse(JSON.stringify(t))).runs).toHaveLength(1);
    const share = shareText(s, lying.title, '');
    expect(share).toContain('⭐⭐⭐');
    for (const x of s.suspects) expect(share).not.toContain(x.claim.title);
  });
  it('spots the kinds of numbers that earn badges', () => {
    const claim = { ...band.claims[0]!, vars: { a: [-5, 20, 0.5, 'a'], b: [0, 20, 1, 'b'] } } as (typeof band.claims)[0];
    expect(tagsOf(claim, { a: 0, b: 0 })).toEqual(expect.arrayContaining(['zero', 'equal']));
    expect(tagsOf(claim, { a: -2.5, b: 20 })).toEqual(expect.arrayContaining(['negative', 'fraction', 'big']));
  });
});
