import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import { expect, it } from 'vitest';
import { loadBand } from '../content';
import { BANDS } from '../engine/types';
import { CAST, Person } from './Character';
import { Scene, SCENE_NAMES } from './Scene';

it('has at least 25 different people and 10 scenes', () => {
  expect(CAST.length).toBeGreaterThanOrEqual(25);
  expect(new Set(CAST.map((c) => c.name)).size).toBe(CAST.length);
  expect(new Set(CAST.map((_, i) => renderToString(h(Person, { who: i, mood: 'sure' })))).size).toBe(CAST.length);
  expect(SCENE_NAMES.length).toBeGreaterThanOrEqual(10);
});
it('shows a different face for each mood', () => { expect(new Set((['sure', 'happy', 'think', 'nervous', 'shock', 'sad'] as const).map((m) => renderToString(h(Person, { who: 3, mood: m })))).size).toBe(6); });
it('has a drawing for every place a case is set in', async () => { for (const b of BANDS) for (const c of (await loadBand(b)).cases) { expect(SCENE_NAMES, c.id).toContain(c.scene); expect(renderToString(h(Scene, { name: c.scene }))).toContain('<svg'); } });
