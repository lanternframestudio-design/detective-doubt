import { describe, expect, it } from 'vitest';
import { loadBand } from '../content';
import { levelOf, merge, readTranscripts, summarise } from './classroom';
import { sampleClass } from './sample';

const list = sampleClass(await loadBand('g56'));
describe('the teacher dashboard', () => {
  it('makes a labelled sample class that passes the real file check', () => {
    expect(list).toHaveLength(48);
    expect(list.every((t) => t.sample && t.student.startsWith('Sample'))).toBe(true);
    const r = readTranscripts([{ name: 'a.json', text: JSON.stringify(list) }]);
    expect(r.bad).toEqual([]);
    expect(r.good).toHaveLength(48);
    expect(new Set(list.map(levelOf)).size).toBe(3);
  });
  it('adds up', () => {
    const c = summarise(list);
    expect(c.students).toHaveLength(8);
    expect(c.mistakes.reduce((n, m) => n + m.played, 0)).toBe(48);
    expect(c.hintLevels.reduce((a, b) => a + b)).toBe(list.reduce((n, t) => n + t.hints.length, 0));
    expect(c.stuck.find((s) => s.step === 'Accusing')!.count).toBe(list.reduce((n, t) => n + t.accusations.filter((a) => !a.right).length, 0));
    expect([...c.mistakes].sort((a, b) => b.share - a.share).map((m) => m.share)).toEqual(c.mistakes.map((m) => m.share));
  });
  it('refuses bad files and counts a repeated file once', () => {
    const r = readTranscripts([{ name: 'x', text: 'hello' }, { name: 'y', text: '{"app":"other"}' }, { name: 'z', text: JSON.stringify({ ...list[0], student: 5 }) }, { name: 'empty', text: '[]' }]);
    expect(r.good).toEqual([]);
    expect(r.bad.map((b) => b.file)).toEqual(['x', 'y', 'z', 'empty']);
    expect(merge(list, list.slice(0, 5))).toHaveLength(48);
  });
  it('copes with no data', () => expect(summarise([])).toMatchObject({ cases: 0, firstTry: 0, mistakes: [] }));
});
