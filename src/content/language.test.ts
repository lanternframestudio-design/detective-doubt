import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { drawParams } from '../engine/claim';
import { fill } from '../engine/expr';
import { BANDS } from '../engine/types';
import { MAX_WORDS } from '../engine/validate';
import { TOOL_INFO } from '../tools';
import { loadBand } from './index';
import { tutorialCase } from './tutorial';
import { WORDS, wordsIn } from './words';

const count = (s: string) => Math.max(...s.split(/(?<=[.!?:;])\s+/).map((x) => x.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length));
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${dir}/${f.name}`) : [`${dir}/${f.name}`]));

describe('language', () => {
  it.each(BANDS)('%s: stories are short and everything stays under the limit', async (b) => {
    const d = await loadBand(b), limit = MAX_WORDS[b];
    for (const c of [tutorialCase(b), ...d.cases]) for (const s of [c.title, ...c.story, ...(c.outro ?? [])]) expect(count(s), s).toBeLessThanOrEqual(limit);
    const all = d.claims.flatMap((c) => { const p = drawParams(c, 'l'); return [c.say, c.truth, c.lesson, ...c.hints].map((s) => fill(s, p)); }).flatMap((s) => s.split(/(?<=[.!?])\s+/));
    const mean = all.reduce((n, s) => n + count(s), 0) / all.length;
    expect(mean).toBeLessThan(b === 'g34' || b === 'g56' ? 9 : 13);
  });
  it('tool notes are short', () => { for (const t of Object.values(TOOL_INFO)) expect(count(t.what), t.what).toBeLessThanOrEqual(12); });
  it('explains every listed maths word in a short line', () => {
    for (const [re, word, means] of WORDS) { expect(count(means), word).toBeLessThanOrEqual(18); expect(re.test('zzz')).toBe(false); }
    for (const w of ['negative', 'median', 'mean', 'prime', 'ratio', 'percent', 'slope', 'radius', 'quadratic', 'trapezium', 'tenth', 'hundredth', 'odd', 'area', 'volume', 'fraction', 'decimal']) expect(wordsIn(`the ${w} here`).length, w).toBeGreaterThan(0);
  });
  it('never says "counterexample" to a player', () => {
    for (const f of files('src').filter((x) => /\.tsx?$/.test(x) && !/test|validate/.test(x))) expect(readFileSync(f, 'utf8'), f).not.toMatch(/counter-?example/i);
  });
});
