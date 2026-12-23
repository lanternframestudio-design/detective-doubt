import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { goodFix, runClaim, setupKey, valuesOf } from '../src/engine/claim';
import type { Liar } from '../src/engine/types';
import { open, planCase, reach, runTest, solve } from './solve';

const axe = async (page: Page, where: string) => {
  await page.waitForTimeout(350);
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
  expect(r.violations.map((v) => `${where}: ${v.id} ${v.nodes.slice(0, 3).map((n) => `${n.target.join(' ')} ${n.failureSummary?.split('\n')[1] ?? ''}`).join(' | ')}`)).toEqual([]);
};
const fits = async (page: Page, where: string) => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${where} is too wide`).toBeLessThanOrEqual(0);
const SCREENS: [string, RegExp, string?][] = [['/', /Detective Doubt/], ['/grade', /Choose your grade/], ['/hq', /Detective HQ/], ['/map', /Fraction Harbour/], ['/dex', /Liar Dex/], ['/lab', /Free Lab/], ['/settings', /Settings/], ['/teacher', /Teacher Dashboard/, 'Show a sample class'], ['/studio', /Author Studio/, 'Check my claim'], ['/assign', /Make an assignment/], ['/assign?c=g56-c01,g56-c02', /Your cases from class/]];
for (const contrast of [false, true])
  test(`every screen passes axe and fits a phone${contrast ? ' in high contrast' : ''}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await open(page, 'g56', '/', { settings: { muted: true, music: false, calm: true, contrast } });
    for (const [path, title, press] of SCREENS) {
      await page.goto('./#' + path);
      await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
      if (press) { await page.getByRole('button', { name: press }).click(); await expect(press === 'Check my claim' ? page.getByText('All checks passed') : page.getByTestId('sample-label')).toBeVisible(); }
      await fits(page, path);
      await axe(page, path);
    }
  });
for (const id of ['g34-c02', 'g56-c03', 'g78-c04', 'g910-c23'])
  test(`every step of ${id} passes axe and fits a phone`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await open(page, id.split('-')[0]!, `/case/${id}`, { settings: { muted: true, music: false, calm: true, contrast: false } });
    const { s } = await planCase(id), x = s.suspects[s.liar!]!;
    const both = async (n: string) => { await fits(page, n); await axe(page, `${id} ${n}`); };
    await expect(page.getByTestId('phase-intro')).toBeVisible(); await both('comic');
    await page.getByRole('button', { name: 'Skip the comic' }).click(); await both('lineup');
    await page.getByRole('button', { name: 'Open the lab' }).click(); await page.getByTestId('run').waitFor(); await both('lab');
    await runTest(page, x, s.liar!, reach(x, (v) => !runClaim(x.claim, x.params, v).same && setupKey(v) !== setupKey(x.start)));
    await page.getByRole('button', { name: 'Show me the maths' }).click(); await page.getByRole('button', { name: 'Hint 1 of 3' }).click(); await both('lab after a run');
    await page.getByRole('button', { name: 'Make your case' }).click(); await both('accuse');
    await page.getByRole('button', { name: /^Accuse / }).nth(s.liar!).click(); await both('fix');
    const parts = page.getByRole('group', { name: 'Parts' }).getByRole('button');
    for (const [slot, tile] of goodFix(x.claim as Liar, x.params)!.entries()) { await parts.nth(tile).click(); await page.locator(`[data-slot="${slot}"]`).click(); }
    await page.getByRole('button', { name: 'Test my rule' }).click(); await page.getByRole('button', { name: 'Explain it' }).waitFor(); await both('fix lamps');
    await page.getByRole('button', { name: 'Explain it' }).click(); await page.locator('[data-testid^=explain-]').waitFor(); await both('explain');
  });
test('the results screen passes axe, and calm mode has no confetti', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await open(page, 'g34', '/case/g34-c01', { settings: { muted: true, music: false, calm: true, contrast: false } });
  await solve(page, await planCase('g34-c01'));
  await expect(page.locator('.confetti')).toHaveCount(0);
  await fits(page, 'results'); await axe(page, 'results');
});
test('a whole case can be played with only the keyboard', async ({ page }) => {
  await open(page, 'g56', '/case/g56-c01');
  const { s } = await planCase('g56-c01'), x = s.suspects[s.liar!]!;
  /** Presses Tab until the wanted thing has focus, like a real keyboard player. */
  const tabTo = async (by: 'name' | 'testid' | 'id', want: string) => {
    for (let i = 0; i < 90; i++) {
      await page.keyboard.press('Tab');
      const now = await page.evaluate(() => { const el = document.activeElement as HTMLElement | null; return { name: el?.getAttribute('aria-label') ?? el?.textContent ?? '', testid: el?.dataset.testid ?? '', id: el?.id ?? '' }; });
      if (by === 'name' ? now.name.includes(want) : now[by] === want) return;
    }
    throw new Error(`Could not reach ${want} with Tab`);
  };
  const press = async (name: string) => { await tabTo('name', name); await page.keyboard.press('Enter'); };
  await page.getByTestId('phase-intro').waitFor();
  await press('Skip the comic'); await press('Open the lab');
  const name = (await page.getByRole('tab').nth(s.liar!).textContent())!;
  if (s.liar !== 0) await press(name.trim().slice(0, 6));
  // Turn every dial to a setup that breaks the claim, with only Home and the arrow keys.
  const proof = reach(x, (v) => !runClaim(x.claim, x.params, v).same);
  for (const [k, d] of Object.entries(x.claim.vars)) {
    await tabTo('id', `dial-${k}`); await page.keyboard.press('Home');
    for (let n = valuesOf(d).indexOf(proof[k]!); n > 0; n--) await page.keyboard.press('ArrowRight');
  }
  await tabTo('testid', 'run'); await page.keyboard.press('Space');
  await expect(page.getByTestId('result')).toContainText('DIFFERENT');
  await press('Make your case'); await press(`Accuse ${name.split(' (')[0]!.trim()}`);
  for (const [slot, tile] of goodFix(x.claim as Liar, x.params)!.entries()) {
    const part = (await page.getByRole('group', { name: 'Parts' }).getByRole('button').nth(tile).textContent())!;
    await press(part); await press(`Gap ${slot + 1}`);
  }
  await press('Test my rule'); await press('Explain it');
  await expect(page.locator('[data-testid^=explain-]')).toBeVisible();
});
test('sound is off at first and starts only when asked', async ({ page }) => {
  await page.addInitScript(() => { const w = window as unknown as { made: number; AudioContext: typeof AudioContext }; w.made = 0; const A = w.AudioContext; w.AudioContext = class extends A { constructor() { super(); w.made++; } }; });
  await open(page, 'g34', '/case/g34-c01');
  await page.getByRole('button', { name: 'Skip the comic' }).click(); await page.getByRole('button', { name: 'Open the lab' }).click(); await page.getByTestId('run').click();
  await page.getByTestId('result').waitFor(); await page.waitForTimeout(700);
  expect(await page.evaluate(() => (window as unknown as { made: number }).made)).toBe(0);
  await page.getByRole('button', { name: 'Sound off' }).click();
  await page.getByRole('button', { name: /^Hint 1/ }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { made: number }).made)).toBeGreaterThan(0);
});
