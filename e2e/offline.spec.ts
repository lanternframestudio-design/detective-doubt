import { expect, test } from '@playwright/test';
import { open, planCase, solve } from './solve';

test('the game asks for nothing outside its own folder, and the page policy blocks it anyway', async ({ page }) => {
  const outside: string[] = [];
  page.on('request', (r) => { if (!r.url().startsWith('http://localhost:4180/') && !r.url().startsWith('blob:') && !r.url().startsWith('data:')) outside.push(r.url()); });
  const errors = await open(page, 'g56', '/case/g56-c01');
  await solve(page, await planCase('g56-c01'));
  for (const p of ['/hq', '/map', '/dex', '/lab', '/teacher', '/studio']) { await page.goto('./#' + p); await page.getByRole('heading', { level: 1 }).waitFor(); }
  expect(outside).toEqual([]);
  expect(errors).toEqual([]);
  expect(await page.evaluate(() => fetch('https://example.com/').then(() => 'sent', () => 'blocked'))).toBe('blocked');
});
test('works with no internet after one visit', async ({ page, context }) => {
  await open(page, 'g910', '/hq');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await expect.poll(() => page.evaluate(async () => (await Promise.all((await caches.keys()).map(async (k) => (await (await caches.open(k)).keys()).length))).reduce((a, b) => a + b, 0))).toBeGreaterThan(40);
  await context.setOffline(true);
  await page.goto('./#/case/g910-c23');
  await page.reload();
  // A code case, so the sandbox worker has to load offline too.
  await solve(page, await planCase('g910-c23'));
  await expect(page.getByRole('link', { name: 'Next case' })).toBeVisible();
});
