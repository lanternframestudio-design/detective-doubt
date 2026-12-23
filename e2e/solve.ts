/** Plays a case through the real buttons and dials. It rebuilds the same case from the seed to know what to press. */
import { expect, type Page } from '@playwright/test';
import { loadBand, bandOf } from '../src/content';
import { buildCase } from '../src/engine/build';
import { allowed, explainTask, goodFix, isRange, runClaim, sampleVars, scopeOf, setupKey, valuesOf, varied } from '../src/engine/claim';
import type { CaseState, Suspect } from '../src/engine/machine';
import { rng } from '../src/engine/rng';
import { fill } from '../src/engine/expr';
import type { CaseDef, Liar, Vars } from '../src/engine/types';

const STAMPS: Record<string, string> = { Square: '1,1;2,1;1,2;2,2', Line: '1,1;2,1;3,1;4,1;5,1', L: '1,1;1,2;1,3;2,3;3,3', U: '1,1;1,2;1,3;2,3;3,1;3,2;3,3', Ring: '1,1;2,1;3,1;1,2;3,2;1,3;2,3;3,3' };
export async function planCase(id: string, seed = `${id}-0`): Promise<{ s: CaseState; def: CaseDef; seed: string }> {
  const band = await loadBand(bandOf(id)!), def = band.caseMap.get(id)!;
  return { s: buildCase(def, band.claimMap, seed), def, seed };
}
/** A setup you can reach with the dials. */
export function reach(x: Suspect, want: (v: Vars) => boolean, salt = 'e2e'): Vars {
  const r = rng(salt);
  for (let i = 0; i < 4000; i++) {
    const v = sampleVars(x.claim, x.params, r);
    for (const [k, d] of Object.entries(x.claim.vars)) if ('cells' in d) v[k] = Object.values(STAMPS)[Math.floor(r() * 5)]!;
    if (allowed(x.claim, scopeOf(x.claim, x.params, v)) && want(v)) return v;
  }
  throw new Error(`${x.claim.id}: no reachable setup`);
}
export async function setUp(page: Page, x: Suspect, vars: Vars) {
  const box = page.locator('.dials').first();
  for (const [k, d] of Object.entries(x.claim.vars)) {
    const v = vars[k]!;
    if ('cells' in d) { await box.getByRole('button', { name: Object.keys(STAMPS).find((n) => STAMPS[n] === v)!, exact: true }).click(); continue; }
    if (!isRange(d) && (typeof d.o[0] === 'string' || d.o.length <= 6)) { await box.getByRole('group', { name: fill(d.l, { ...x.params, ...vars }), exact: true }).getByRole('button', { name: String(v), exact: true }).click(); continue; }
    await page.locator(`#dial-${k}`).fill(String(valuesOf(d).indexOf(v)));
  }
}
export async function runTest(page: Page, x: Suspect, i: number, vars: Vars) {
  await page.getByRole('tab').nth(i).click();
  await setUp(page, x, vars);
  await page.getByTestId('run').click();
  await expect(page.getByTestId('result')).toContainText(runClaim(x.claim, x.params, vars).same ? 'SAME' : 'DIFFERENT');
}
export async function toLab(page: Page) {
  await page.getByRole('button', { name: 'Skip the comic' }).click();
  await expect(page.getByTestId('suspect')).toHaveCount(3);
  await page.getByRole('button', { name: 'Open the lab' }).click();
}
export async function solve(page: Page, plan: { s: CaseState; def: CaseDef; seed: string }) {
  const { s, def, seed } = plan;
  await toLab(page);
  let proof: Vars | undefined;
  const at = s.liar ?? def.n % 3;
  if (s.liar !== null) {
    const x = s.suspects[s.liar]!, claim = x.claim as Liar;
    proof = reach(x, (v) => !runClaim(x.claim, x.params, v).same && setupKey(v) !== setupKey(x.start));
    await runTest(page, x, s.liar, proof);
    await expect(page.getByTestId('note').last()).toContainText('LIE!');
    await page.getByRole('button', { name: 'Make your case' }).click();
    await page.getByRole('button', { name: /^Accuse / }).nth(s.liar!).click();
    const fix = goodFix(claim, x.params)!;
    const parts = page.getByRole('group', { name: 'Parts' }).getByRole('button');
    for (const [slot, tile] of fix.entries()) { await parts.nth(tile).click(); await expect(parts.nth(tile)).toHaveAttribute('aria-pressed', 'true'); await page.locator(`[data-slot="${slot}"]`).click(); await expect(parts.nth(tile)).toBeDisabled(); }
    await page.getByRole('button', { name: 'Test my rule' }).click();
    await page.getByRole('button', { name: 'Explain it' }).click();
  } else {
    for (const [i, x] of s.suspects.entries()) {
      const a = reach(x, () => true, 'a'), b = reach(x, (v) => varied(x.claim, [a, v]), 'b');
      if (i === at) proof = a;
      await runTest(page, x, i, a); await runTest(page, x, i, b);
    }
    await page.getByRole('button', { name: 'Make your case' }).click();
    await page.getByRole('button', { name: 'Everyone is honest' }).click();
  }
  const x = s.suspects[at]!, t = explainTask(x.claim, x.params, (['pick', 'order', 'cloze'] as const)[def.n % 3]!, seed, proof);
  await expect(page.getByTestId(`explain-${t.kind}`)).toBeVisible();
  if (t.kind === 'pick') await page.getByRole('radio').nth(t.right).click();
  if (t.kind === 'cloze') for (const [k, b] of t.blanks.entries()) await page.locator('select').nth(k).selectOption(String(b.right));
  if (t.kind === 'order') {
    const now = t.cards.map((_, k) => k);
    for (const [k, want] of t.right.entries()) for (let j = now.indexOf(want); j > k; j--) { await page.getByRole('button', { name: `Move card ${j + 1} up` }).click(); now.splice(j - 1, 2, now[j]!, now[j - 1]!); }
  }
  await page.getByRole('button', { name: 'Close the case' }).click();
  await expect(page.getByTestId('phase-results')).toContainText('Case closed');
}
export const save = (band: string, more: object = {}) => JSON.stringify({ state: { band, bands: Object.fromEntries(['g34', 'g56', 'g78', 'g910'].map((b) => [b, { cases: {}, cards: [], tutorial: true }])), ...more }, version: 1 });
export async function open(page: Page, band: string, path: string, more: object = {}) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript((v) => { if (!localStorage.getItem('detective-doubt')) localStorage.setItem('detective-doubt', v); }, save(band, more));
  await page.goto('./#' + path);
  return errors;
}
