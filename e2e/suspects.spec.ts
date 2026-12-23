/** Players may test any suspect, in any order, any number of times. And no button is ever off without a reason. */
import { expect, test, type Page } from '@playwright/test';
import { runClaim, setupKey } from '../src/engine/claim';
import type { CaseState } from '../src/engine/machine';
import { TOOLS, type Vars } from '../src/engine/types';
import { open, planCase, reach, runTest, setUp, toLab } from './solve';

const REPEAT = 'You already tried those numbers. Pick new ones.';
const lab = async (page: Page, id: string) => {
  const errors = await open(page, id.split('-')[0]!, `/case/${id}`), { s } = await planCase(id);
  await toLab(page);
  await page.getByTestId('run').waitFor();
  return { s, errors };
};
const run = (page: Page) => page.getByTestId('run');
const left = (page: Page, n: number) => expect(page.getByText(`Tests ${n}`, { exact: true })).toBeVisible();
const any = (s: CaseState, i: number, salt = 'x', used: string[] = []): Vars => reach(s.suspects[i]!, (v) => !used.includes(setupKey(v)), salt);

test('(a) one test on A, then straight to B', async ({ page }) => {
  const { s, errors } = await lab(page, 'g56-c01');
  await runTest(page, s.suspects[0]!, 0, any(s, 0));
  await page.getByRole('tab').nth(1).click();
  await expect(page.getByRole('tab').nth(1)).toHaveAttribute('aria-selected', 'true');
  await expect(run(page)).toBeEnabled();
  await run(page).click();
  await expect(page.getByTestId('result')).toBeVisible();
  await expect(page.getByTestId('note')).toHaveCount(2);
  await expect(page.getByRole('tab').nth(0)).toContainText('(1)');
  await expect(page.getByRole('tab').nth(1)).toContainText('(1)');
  await left(page, s.budget - 2);
  expect(errors).toEqual([]);
});
for (const id of ['g34-c01', 'g910-c07'])
  test(`(b) suspects in the order C, A, B in ${id}, each keeping their own setup`, async ({ page }) => {
    const { s } = await lab(page, id), set = [0, 1, 2].map((i) => any(s, i, `order${i}`));
    for (const i of [2, 0, 1]) await runTest(page, s.suspects[i]!, i, set[i]!);
    await expect(page.getByTestId('note')).toHaveCount(3);
    for (const i of [0, 1, 2]) {
      await page.getByRole('tab').nth(i).click();
      await expect(page.getByRole('tab').nth(i)).toContainText('(1)');
      // The old result only shows when the setup on screen is still the one that was run.
      await expect(page.getByTestId('result')).toContainText(runClaim(s.suspects[i]!.claim, s.suspects[i]!.params, set[i]!).rT);
    }
  });
test('(c) the same setup twice gives a friendly message, for free, and RUN stays on', async ({ page }) => {
  const { s } = await lab(page, 'g78-c01'), v = any(s, 0);
  await runTest(page, s.suspects[0]!, 0, v);
  await run(page).click();
  await expect(page.getByTestId('run-why')).toHaveText(REPEAT);
  await expect(run(page)).toBeEnabled();
  await expect(page.getByTestId('note')).toHaveCount(1);
  await left(page, s.budget - 1);
  await setUp(page, s.suspects[0]!, any(s, 0, 'new', [setupKey(v)]));
  await expect(page.getByTestId('run-why')).toBeEmpty();
  await run(page).click();
  await expect(page.getByTestId('note')).toHaveCount(2);
  await left(page, s.budget - 2);
});
test('(d) at zero tests a message appears, and the board and accusing still work', async ({ page }) => {
  const { s } = await lab(page, 'g56-c01'), used: string[][] = [[], [], []];
  for (let n = 0; n < s.budget; n++) {
    const i = n % 3, v = any(s, i, `n${n}`, used[i]);
    used[i]!.push(setupKey(v));
    await runTest(page, s.suspects[i]!, i, v);
  }
  await left(page, 0);
  for (const i of [0, 1, 2]) {
    await page.getByRole('tab').nth(i).click();
    await expect(run(page)).toBeDisabled();
    await expect(page.getByTestId('run-why')).toHaveText('No tests left. You can still read your board and accuse.');
  }
  await expect(page.getByTestId('note')).toHaveCount(s.budget);
  await page.getByRole('button', { name: 'Make your case' }).click();
  await expect(page.getByRole('button', { name: /^Accuse / }).first()).toBeEnabled();
});
test('(e) one test is enough to accuse: proof wins, no proof is free, honest costs a heart', async ({ page }) => {
  const { s } = await lab(page, 'g34-c02'), at = s.liar!, x = s.suspects[at]!, hearts = (n: number) => expect(page.getByRole('img', { name: `Trust hearts: ${n} of 3` })).toBeVisible();
  const accuse = (i: number) => page.getByRole('button', { name: /^Accuse / }).nth(i);
  await runTest(page, x, at, reach(x, (v) => runClaim(x.claim, x.params, v).same));
  await page.getByRole('button', { name: 'Make your case' }).click();
  // Nobody else was tested. Their buttons are off, say why, and say it again when pressed.
  for (const i of [0, 1, 2]) if (i !== at) { await expect(accuse(i)).toBeDisabled(); await expect(page.getByRole('article').nth(i)).toContainText('Run one test on this person first.'); }
  await accuse((at + 1) % 3).click({ force: true });
  await expect(page.getByTestId('why-bar')).toHaveText('Run one test on this person first.');
  // It must also look off, even with the mouse on it.
  await expect(accuse((at + 1) % 3)).toHaveCSS('background-color', 'rgb(236, 230, 214)');
  await expect(accuse(at)).toBeEnabled();
  await accuse(at).click();
  await expect(page.getByRole('alert')).toContainText('You need proof.');
  await hearts(3);
  await page.getByRole('button', { name: 'Back to the lab' }).click();
  const honest = (at + 1) % 3;
  await runTest(page, s.suspects[honest]!, honest, any(s, honest));
  await page.getByRole('button', { name: 'Make your case' }).click();
  await accuse(honest).click();
  await hearts(2);
  await runTest(page, x, at, reach(x, (v) => !runClaim(x.claim, x.params, v).same));
  await page.getByRole('button', { name: 'Make your case' }).click();
  await accuse(at).click();
  await expect(page.getByTestId('phase-fix')).toBeVisible();
});
test('a liar can be accused after exactly one test, with nobody else tested', async ({ page }) => {
  const { s } = await lab(page, 'g56-c01'), x = s.suspects[s.liar!]!;
  await runTest(page, x, s.liar!, reach(x, (v) => !runClaim(x.claim, x.params, v).same));
  await page.getByRole('button', { name: 'Make your case' }).click();
  await page.getByRole('button', { name: /^Accuse / }).nth(s.liar!).click();
  await expect(page.getByTestId('phase-fix')).toBeVisible();
});
test('a case with no liar can be closed after one test on each person', async ({ page }) => {
  const { s } = await lab(page, 'g34-c06');
  test.skip(s.liar !== null, 'needs a case with no liar');
  for (const i of [1, 2, 0]) await runTest(page, s.suspects[i]!, i, any(s, i));
  await page.getByRole('button', { name: 'Make your case' }).click();
  await page.getByRole('button', { name: 'Everyone is honest' }).click();
  await expect(page.getByTestId('phase-explain')).toBeVisible();
});

/** Every control that is off must carry its reason. Returns how many it saw. */
const audit = async (page: Page, where: string) => {
  const off = await page.locator('button:disabled, input:disabled, select:disabled, [aria-disabled=true]').evaluateAll((els) => els.map((e) => ({ name: e.getAttribute('aria-label') ?? e.textContent, why: e.getAttribute('title') ?? '' })));
  expect(off.filter((x) => x.why.length < 8), where).toEqual([]);
  return off.length;
};
test('no button is off without a reason on any screen', async ({ page }) => {
  test.setTimeout(90_000);
  await open(page, 'g56', '/hq');
  let seen = 0;
  for (const path of ['/', '/grade', '/hq', '/map', '/dex', '/settings', '/assign?c=g56-c01,g56-c02', '/teacher', '/studio']) {
    await page.goto('./#' + path);
    await page.getByRole('heading', { level: 1 }).waitFor();
    if (path === '/teacher') { await page.getByRole('button', { name: 'Show a sample class' }).click(); await page.getByTestId('sample-label').waitFor(); }
    seen += await audit(page, path);
  }
  await page.goto('./#/assign');
  for (let i = 0; i < 8; i++) await page.getByRole('checkbox').nth(i).check();
  await expect(page.getByText('You have 8 cases, and that is the most.')).toBeVisible();
  seen += await audit(page, '/assign with 8 cases');
  await page.goto('./#/lab');
  const tool = page.getByRole('combobox', { name: 'Tool', exact: true });
  for (const t of TOOLS) {
    await tool.selectOption(t);
    await page.locator('.dials').waitFor();
    await page.getByRole('button', { name: 'RUN', exact: true }).click();
    seen += await audit(page, `/lab ${t}`);
  }
  await tool.selectOption('AreaGrid');
  for (const mode of ['Paint', 'Rectangle', 'Scale', 'Cut and Move', 'Triangle', 'Fixed Edge', 'Compare']) { await page.getByRole('button', { name: mode, exact: true }).click(); seen += await audit(page, `/lab ${mode}`); }
  for (const id of ['g34-c01', 'g56-c02', 'g910-c23']) {
    await page.goto(`./#/case/${id}`);
    const { s } = await planCase(id), x = s.suspects[s.liar!]!;
    await toLab(page);
    await page.getByTestId('run').waitFor();
    seen += await audit(page, `${id} lab`);
    await runTest(page, x, s.liar!, reach(x, (v) => !runClaim(x.claim, x.params, v).same));
    seen += await audit(page, `${id} lab after a run`);
    await page.getByRole('button', { name: 'Make your case' }).click();
    seen += await audit(page, `${id} accuse`);
    await page.getByRole('button', { name: /^Accuse / }).nth(s.liar!).click();
    await page.getByTestId('phase-fix').waitFor();
    seen += await audit(page, `${id} fix`);
  }
  expect(seen).toBeGreaterThan(20);
});
