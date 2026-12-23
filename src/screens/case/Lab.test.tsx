// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { loadBand } from '../../content';
import { buildCase } from '../../engine/build';
import { REPEAT, step, type CaseEvent, type CaseState } from '../../engine/machine';
import { Lab } from './Lab';

const band = await loadBand('g56'), def = band.caseMap.get('g56-c01')!;
let now: CaseState;
function Bench() {
  const [s, setS] = useState(() => step(step(buildCase(def, band.claimMap, 'lab'), { type: 'START' }), { type: 'OPEN_LAB' }));
  now = s;
  return <Lab s={s} send={(e: CaseEvent) => setS((x) => step(x, e))} cast={[0, 1, 2]} def={def} seed="lab" />;
}
beforeEach(() => { vi.stubGlobal('scrollTo', () => undefined); render(<Bench />); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const tab = (i: number) => screen.getAllByRole('tab')[i]!;
const pick = (i: number) => { fireEvent.click(tab(i)); expect(tab(i).getAttribute('aria-selected')).toBe('true'); };
const run = async (notes: number) => { fireEvent.click(screen.getByTestId('run')); await vi.waitFor(() => expect(now.notes).toHaveLength(notes)); };
const dials = () => [...document.querySelectorAll<HTMLInputElement>('.dials input[type=range]')].map((x) => x.value);

it('lets you select and test the suspects in any order', async () => {
  for (const [k, i] of [2, 0, 1].entries()) {
    pick(i);
    expect(screen.getByTestId('run').getAttribute('aria-disabled')).toBeNull();
    await run(k + 1);
  }
  expect(now.notes.map((n) => n.suspect)).toEqual([2, 0, 1]);
  for (const i of [1, 2, 0]) pick(i);
});
it('keeps the settings and result of each suspect when you switch', async () => {
  pick(0);
  const dial = document.querySelector<HTMLInputElement>('.dials input[type=range]')!;
  fireEvent.change(dial, { target: { value: dial.value === '0' ? '1' : '0' } });
  const mine = dials();
  await run(1);
  const result = screen.getByTestId('result').textContent;
  pick(1);
  expect(screen.queryByTestId('result')).toBeNull();
  pick(0);
  expect(dials()).toEqual(mine);
  expect(within(screen.getByTestId('result')).getByText(/SAME|DIFFERENT/)).toBeTruthy();
  expect(screen.getByTestId('result').textContent).toBe(result);
});
it('answers a repeat with a friendly line that goes away when you switch', async () => {
  await run(1);
  const left = now.budget;
  fireEvent.click(screen.getByTestId('run'));
  expect(screen.getByTestId('run-why').textContent).toBe(REPEAT);
  expect(screen.getByTestId('run').getAttribute('aria-disabled')).toBeNull();
  expect(now).toMatchObject({ budget: left });
  expect(now.notes).toHaveLength(1);
  pick(1);
  expect(screen.getByTestId('run-why').textContent).toBe('');
});
