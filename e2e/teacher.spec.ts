import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { buildDraft, encodeClaim, EXAMPLE } from '../src/engine/custom';
import { open, planCase, solve } from './solve';

test('a transcript goes from the game to the dashboard', async ({ page }) => {
  await open(page, 'g56', '/case/g56-c01', { nickname: 'Kit' });
  await solve(page, await planCase('g56-c01'));
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByTestId('save-transcript').click()]);
  const path = await file.path(), t = JSON.parse(readFileSync(path, 'utf8')) as { student: string; runs: unknown[] };
  expect(t).toMatchObject({ app: 'detective-doubt', student: 'Kit', caseId: 'g56-c01', result: { closed: true, stars: 3 } });
  await page.goto('./#/teacher');
  await page.getByTestId('files').setInputFiles([{ name: 'kit.json', mimeType: 'application/json', buffer: readFileSync(path) }, { name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('nope') }]);
  await expect(page.getByRole('alert')).toContainText('bad.json');
  await expect(page.getByRole('rowheader', { name: 'Kit' }).first()).toBeVisible();
  await expect(page.getByText('✓ Got it').first()).toBeVisible();
  await expect(page.getByTestId('sample-label')).toHaveCount(0);
  await expect(page.getByTestId('replay')).toContainText('Test 1 of 1');
  await expect(page.getByTestId('replay')).toContainText('DIFFERENT');
  await expect(page.getByTestId('replay').locator('svg').first()).toBeVisible();
});
test('the sample class is clearly labelled and can be replayed', async ({ page }) => {
  await open(page, 'g34', '/teacher');
  await page.getByRole('button', { name: 'Show a sample class' }).click();
  await expect(page.getByTestId('sample-label')).toContainText('SAMPLE DATA');
  await expect(page.getByRole('region', { name: 'Class map table' }).getByRole('row')).toHaveCount(9);
  await page.getByRole('button', { name: 'Next test' }).click();
  await expect(page.getByTestId('replay')).toContainText('Test 2 of');
});
test('an assignment link carries the cases, and the file holds the games', async ({ page }) => {
  await open(page, 'g56', '/assign');
  await page.getByLabel(/1\. The Broken Till/).check();
  await page.getByLabel(/2\. The Square Garden/).check();
  await page.getByLabel('Title (optional)').fill('Monday set');
  const link = (await page.getByTestId('link').textContent())!;
  expect(link).toContain('c=g56-c01,g56-c02');
  await page.goto(link);
  await expect(page.getByRole('heading', { name: 'Monday set' })).toBeVisible();
  await page.getByLabel(/Your name/).fill('Mo');
  await page.getByRole('link', { name: 'Play: The Broken Till' }).click();
  await solve(page, await planCase('g56-c01', 'class'));
  await expect(page.getByRole('link', { name: 'Next case' })).toHaveAttribute('href', /g56-c02/);
  await page.goto(link);
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save my file' }).click()]);
  expect(JSON.parse(readFileSync(await file.path(), 'utf8'))).toHaveLength(1);
});
test('Author Studio checks a claim, and its link can be played', async ({ page }) => {
  await open(page, 'g56', '/studio');
  await page.getByLabel('The wrong rule').fill('a * a');
  await page.getByRole('button', { name: 'Check my claim' }).click();
  await expect(page.getByTestId('checked')).toContainText('Not ready yet');
  await page.getByLabel('The wrong rule').fill('2 * a');
  await page.getByRole('button', { name: 'Check my claim' }).click();
  await expect(page.getByTestId('checked')).toContainText('All checks passed');
  await page.getByRole('link', { name: 'Play it' }).click();
  await expect(page.getByRole('heading', { name: 'Double the Square' })).toBeVisible();
  await page.getByRole('button', { name: 'Skip the comic' }).click();
  await expect(page.getByTestId('suspect')).toHaveCount(3);
});
test('broken links, and links whose claim fails the checks, are refused', async ({ page }) => {
  await open(page, 'g56', '/custom?d=junk');
  await expect(page.getByRole('heading', { name: 'This link is broken' })).toBeVisible();
  await page.goto('./#/custom?d=' + encodeClaim({ ...buildDraft(EXAMPLE), p: 'a * a' }));
  await expect(page.getByRole('heading', { name: 'This link is broken' })).toBeVisible({ timeout: 10_000 });
});
