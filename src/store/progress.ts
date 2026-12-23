/** Everything the game remembers. It is saved in this browser only and never sent anywhere. */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Band } from '../engine/types';
import type { Transcript } from '../engine/transcript';

export type BadgeTag = 'zero' | 'one' | 'negative' | 'fraction' | 'equal' | 'big';
export interface CaseSave { stars: number; points: number; runs: number; plays: number }
export interface BandSave { cases: Record<string, CaseSave>; cards: string[]; tutorial: boolean }
export interface Settings { muted: boolean; music: boolean; calm: boolean; contrast: boolean }
export interface Progress {
  band: Band | null;
  bands: Record<Band, BandSave>;
  habits: Partial<Record<BadgeTag, number>>;
  settings: Settings;
  nickname: string;
  words: string[];
  daily: Record<string, { stars: number; share: string }>;
  transcripts: Transcript[];
  setBand: (b: Band) => void;
  setSettings: (s: Partial<Settings>) => void;
  setNickname: (n: string) => void;
  tutorialDone: (b: Band) => void;
  sawWords: (w: string[]) => void;
  tested: (tags: BadgeTag[], broke: boolean) => void;
  finishCase: (b: Band, id: string, r: { stars: number; points: number; runs: number }, card?: string) => void;
  saveDaily: (key: string, r: { stars: number; share: string }) => void;
  keepTranscript: (t: Transcript) => void;
  wipe: () => void;
}
const emptyBand = (): BandSave => ({ cases: {}, cards: [], tutorial: false });
const fresh = () => ({
  band: null, bands: { g34: emptyBand(), g56: emptyBand(), g78: emptyBand(), g910: emptyBand() }, habits: {}, nickname: '', words: [], daily: {}, transcripts: [],
  settings: { muted: true, music: false, calm: false, contrast: false },
});

export const useProgress = create<Progress>()(persist((set) => ({
  ...fresh(),
  setBand: (band) => set({ band }),
  setSettings: (s) => set((p) => ({ settings: { ...p.settings, ...s } })),
  setNickname: (nickname) => set({ nickname: nickname.slice(0, 40) }),
  tutorialDone: (b) => set((p) => ({ bands: { ...p.bands, [b]: { ...p.bands[b], tutorial: true } } })),
  sawWords: (w) => set((p) => (w.every((x) => p.words.includes(x)) ? p : { words: [...new Set([...p.words, ...w])] })),
  tested: (tags, broke) => set((p) => {
    const habits = { ...p.habits };
    for (const t of tags) habits[t] = (habits[t] ?? 0) + (broke ? 2 : 1);
    return { habits };
  }),
  finishCase: (b, id, r, card) => set((p) => {
    const s = p.bands[b], old = s.cases[id];
    return { bands: { ...p.bands, [b]: { ...s, cards: card && !s.cards.includes(card) ? [...s.cards, card] : s.cards,
      cases: { ...s.cases, [id]: { stars: Math.max(old?.stars ?? 0, r.stars), points: Math.max(old?.points ?? 0, r.points), runs: r.runs, plays: (old?.plays ?? 0) + 1 } } } } };
  }),
  saveDaily: (key, r) => set((p) => (p.daily[key] ? p : { daily: { ...p.daily, [key]: r } })),
  keepTranscript: (t) => set((p) => ({ transcripts: [...p.transcripts, t].slice(-40) })),
  wipe: () => set(fresh()),
}), { name: 'detective-doubt', version: 1 }));

export const BADGES: { tag: BadgeTag; name: string; how: string }[] = [
  { tag: 'zero', name: 'Zero Hunter', how: 'Test with 0.' },
  { tag: 'one', name: 'One Watcher', how: 'Test with 1.' },
  { tag: 'negative', name: 'Negative Navigator', how: 'Test with a number below zero.' },
  { tag: 'fraction', name: 'Fraction Finder', how: 'Test with a fraction or decimal.' },
  { tag: 'equal', name: 'Twin Spotter', how: 'Test with two equal numbers.' },
  { tag: 'big', name: 'Big Number Breaker', how: 'Test with a very big number.' },
];
export const BADGE_GOAL = 6;
export const RANKS: [need: number, name: string][] = [[0, 'Rookie'], [6, 'Constable'], [15, 'Detective'], [27, 'Sergeant'], [42, 'Inspector'], [58, 'Chief Inspector']];
export const starsIn = (s: BandSave) => Object.values(s.cases).reduce((n, c) => n + c.stars, 0);
export function rankOf(stars: number) {
  const i = RANKS.findLastIndex(([need]) => stars >= need);
  return { name: RANKS[i]![1], next: RANKS[i + 1], level: i };
}
export const BAND_INFO: Record<Band, { grade: string; town: string; ages: string; topics: string; hue: string }> = {
  g34: { grade: 'Grade 3 to 4', town: 'Tally Town', ages: 'Ages 8 to 10', topics: 'Big numbers, first fractions, area, shapes and patterns', hue: 'var(--tool-d)' },
  g56: { grade: 'Grade 5 to 6', town: 'Fraction Harbour', ages: 'Ages 10 to 12', topics: 'Fractions, decimals, percent, ratio, volume and chance', hue: 'var(--tool-a)' },
  g78: { grade: 'Grade 7 to 8', town: 'Algebra Heights', ages: 'Ages 12 to 14', topics: 'Negatives, algebra, equations, scale and slope', hue: 'var(--tool-b)' },
  g910: { grade: 'Grade 9 to 10', town: 'Curve City', ages: 'Ages 14 to 16', topics: 'Quadratics, graphs, trig, growth, chance and code', hue: 'var(--tool-c)' },
};
