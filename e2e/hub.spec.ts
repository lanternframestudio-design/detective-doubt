import { expect, test } from '@playwright/test';
import { loadBand } from '../src/content';
import { tutorialCase } from '../src/content/tutorial';
import { buildCase } from '../src/engine/build';
import { dailyCase } from '../src/engine/daily';
import { open, solve } from './solve';

test('new player: title, grade, guided case, HQ, and progress is kept', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'Start' }).click();
  await page.getByRole('button', { name: /Grade 3 to 4/ }).click();
  const band = await loadBand('g34'), def = tutorialCase('g34'), seed = 'g34-tutorial-0';
  await expect(page.getByRole('heading', { name: 'Your First Case' })).toBeVisible();
  await solve(page, { s: buildCase(def, band.claimMap, seed), def, seed });
  await page.getByRole('link', { name: 'Go to HQ' }).click();
  await expect(page.getByText('3 stars').first()).toBeVisible();
  await page.reload();
  await expect(page.getByText('3 stars').first()).toBeVisible();
  await page.getByRole('link', { name: 'Open the book' }).click();
  await expect(page.getByText('1 of 22 lies caught')).toBeVisible();
});
test('each grade keeps its own stars, and Challenge Up and Review Down switch', async ({ page }) => {
  const bands = { g34: { cases: { 'g34-c01': { stars: 3, points: 100, runs: 1, plays: 1 } }, cards: [], tutorial: true }, g56: { cases: {}, cards: [], tutorial: true }, g78: { cases: {}, cards: [], tutorial: true }, g910: { cases: {}, cards: [], tutorial: true } };
  await open(page, 'g34', '/hq', { bands });
  await expect(page.getByText('3 stars').first()).toBeVisible();
  await page.getByRole('button', { name: /Challenge Up/ }).click();
  await expect(page.getByText('Fraction Harbour').first()).toBeVisible();
  await expect(page.getByText('0 stars').first()).toBeVisible();
  await page.getByRole('button', { name: /Review Down/ }).click();
  await expect(page.getByText('3 stars').first()).toBeVisible();
});
test('the map opens three cases at a time', async ({ page }) => {
  await open(page, 'g78', '/map');
  await expect(page.locator('.road a')).toHaveCount(3);
  await expect(page.locator('.road li')).toHaveCount(33);
});
test('the daily case is the one for this date', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 2, 4, 10));
  await open(page, 'g56', '/daily');
  const band = await loadBand('g56'), def = dailyCase(band.cases, '2026-03-04');
  await expect(page.getByRole('heading', { name: def.title })).toBeVisible();
  await solve(page, { s: buildCase(def, band.claimMap, '2026-03-04'), def, seed: '2026-03-04' });
  await expect(page.getByTestId('share')).toContainText('Daily 2026-03-04');
});
