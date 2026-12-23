import { expect, test, type Page } from '@playwright/test';
import { open, planCase, toLab } from './solve';

const spot = async (page: Page, id: string, size: number, x: number, y: number) => {
  const svg = page.locator('svg.stage').first(), b = (await (id === 'rect' ? page.getByTestId('rect-draw') : svg).boundingBox())!, k = b.width / 360, s = 288 / size;
  return [b.x + (36 + (x + 0.5) * s) * k, b.y + (8 + (y + 0.5) * s) * k] as const;
};
const drag = async (page: Page, a: readonly [number, number], b: readonly [number, number]) => { await page.mouse.move(...a); await page.mouse.down(); await page.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, { steps: 6 }); await page.mouse.move(...b, { steps: 6 }); await page.mouse.up(); };

test.describe('Area Grid', () => {
  test('click paints, drag paints, undo and clear work', async ({ page }) => {
    await open(page, 'g34', '/lab');
    const m = page.getByTestId('measure');
    await expect(m).toHaveText('Area = 6 squares, Edge length = 10');
    await page.getByRole('button', { name: 'Clear' }).click();
    await page.getByTestId('paint').scrollIntoViewIfNeeded();
    await page.mouse.click(...await spot(page, 'paint', 12, 1, 1));
    await expect(m).toHaveText('Area = 1 square, Edge length = 4');
    await drag(page, await spot(page, 'paint', 12, 2, 1), await spot(page, 'paint', 12, 5, 1));
    await expect(m).toHaveText('Area = 5 squares, Edge length = 12');
    await page.getByRole('button', { name: 'Undo' }).first().click();
    await expect(m).toHaveText('Area = 4 squares, Edge length = 10');
  });
  test('the keyboard can paint', async ({ page }) => {
    await open(page, 'g34', '/lab');
    await page.getByRole('button', { name: 'Clear' }).click();
    await page.getByTestId('paint').focus();
    for (const k of ['Space', 'ArrowRight', 'Space', 'ArrowDown', 'Space']) await page.keyboard.press(k);
    await expect(page.getByTestId('measure')).toHaveText('Area = 3 squares, Edge length = 8');
  });
  test('drag makes a rectangle, scale times 2 makes four times the area, measure counts', async ({ page }) => {
    await open(page, 'g34', '/lab');
    await page.getByRole('button', { name: 'Rectangle' }).click();
    await page.getByTestId('rect-draw').scrollIntoViewIfNeeded();
    await drag(page, await spot(page, 'rect', 12, 1, 1), await spot(page, 'rect', 12, 4, 3));
    const m = page.getByTestId('measure');
    await expect(m).toHaveText('Area = 12 squares, Edge length = 14');
    await page.getByRole('button', { name: '×2' }).click();
    await expect(page.getByTestId('scaled')).toContainText('New area = 48 squares');
    await page.getByRole('button', { name: '×3' }).click();
    await expect(page.getByTestId('scaled')).toContainText('New area = 108 squares');
    await page.getByRole('button', { name: /^Measure/ }).click();
    await expect(m).toHaveText('Area = 12 squares, Edge length = 14');
  });
  test('every other mode responds to its buttons', async ({ page }) => {
    await open(page, 'g34', '/lab');
    for (const [mode, button, text] of [['Scale', 'Times bigger: more', 'Area is 9 times as big'], ['Cut and Move', 'Wide: more', '32 squares'], ['Triangle', 'Base: more', '14 squares'], ['Fixed Edge', 'Wide: more', 'The area is 35'], ['Compare', 'B wide: more', 'B: area 20, edge 18']] as const) {
      await page.getByRole('button', { name: mode, exact: true }).click();
      const bench = page.getByRole('region', { name: 'Area Grid bench' });
      await bench.getByRole('button', { name: button, exact: true }).click();
      await expect(bench).toContainText(text);
    }
  });
  test('a 24 by 24 grid zooms on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await open(page, 'g34', '/lab');
    await page.getByLabel('Grid size').selectOption('24');
    const before = (await page.locator('svg.stage').first().boundingBox())!.width;
    await page.getByRole('button', { name: 'Zoom' }).click();
    expect((await page.locator('svg.stage').first().boundingBox())!.width).toBeGreaterThan(before * 1.8);
    await page.getByRole('button', { name: 'Right', exact: true }).click();
    await expect.poll(() => page.getByTestId('bench').evaluate((e) => e.scrollLeft)).toBeGreaterThan(50);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
});
test('a picture handle works by mouse, by touch and by arrow keys, and undo puts it back', async ({ browser }) => {
  const page = await (await browser.newContext({ hasTouch: true, viewport: { width: 390, height: 800 } })).newPage();
  await open(page, 'g34', '/case/g34-c04');
  await toLab(page);
  const { s } = await planCase('g34-c04'), tab = s.suspects.findIndex((x) => ['AreaGrid', 'FractionBars', 'NumberLine'].includes(x.claim.tool));
  await page.getByRole('tab').nth(Math.max(0, tab)).click();
  const grip = page.getByTestId('tool').getByRole('slider').first();
  await grip.waitFor();
  const read = () => grip.getAttribute('aria-valuenow');
  const start = await read();
  await grip.focus(); await page.keyboard.press(start === '0' ? 'ArrowRight' : 'Home');
  await expect.poll(read).not.toBe(start);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect.poll(read).toBe(start);
  await grip.scrollIntoViewIfNeeded();
  const b = (await grip.boundingBox())!, at = [b.x + b.width / 2, b.y + b.height / 2] as const;
  const way = start === (await grip.getAttribute('aria-valuemax')) ? -90 : 90, to = [at[0] + way, at[1]] as const;
  await drag(page, at, to);
  await expect.poll(read).not.toBe(start);
  await page.getByRole('button', { name: 'Undo' }).click();
  const cdp = await page.context().newCDPSession(page), now = await read();
  const c = (await grip.boundingBox())!, p = { x: c.x + c.width / 2, y: c.y + c.height / 2 };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p] });
  for (const f of [0.5, 1]) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: p.x + way * f, y: p.y }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect.poll(read).not.toBe(now);
});
test('running the same setup twice is blocked and free', async ({ page }) => {
  await open(page, 'g78', '/case/g78-c01');
  await toLab(page);
  await page.getByTestId('run').click();
  await expect(page.getByTestId('note')).toHaveCount(1);
  await expect(page.getByTestId('run')).toBeDisabled();
  await expect(page.getByText(`Tests ${(await planCase('g78-c01')).s.budget - 1}`, { exact: true })).toBeVisible();
});

test('a picture without handles can be pulled', async ({ page }) => {
  await open(page, 'g34', '/case/g34-c01');
  await toLab(page);
  await expect(page.getByTestId('tool')).toContainText('Drag the picture sideways');
  const dial = page.locator('.dials input[type=range]').first(), before = await dial.inputValue(), box = (await page.getByTestId('pull').boundingBox())!;
  const at = [box.x + box.width / 2, box.y + box.height / 2] as const;
  await drag(page, at, [at[0] + (before === '0' ? 150 : -250), at[1]]);
  expect(await dial.inputValue()).not.toBe(before);
});
