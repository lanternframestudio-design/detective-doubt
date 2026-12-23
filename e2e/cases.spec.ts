import { expect, test } from '@playwright/test';
import { loadBand } from '../src/content';
import { BANDS } from '../src/engine/types';
import { open, planCase, solve } from './solve';

// `npm run e2e:all` plays every case in the game. The normal run plays a sample.
// Per band: the first case, a boss with no liar, and (for the oldest band) a code case that runs in the sandbox worker.
const SOME = ['g34-c01', 'g56-c01', 'g78-c01', 'g910-c01', 'g34-c02', 'g34-c03', 'g34-c06', 'g56-c08', 'g78-c09', 'g910-c07', 'g910-c23', 'g910-c27'];
const EVERY = (await Promise.all(BANDS.map(loadBand))).flatMap((b) => b.cases.map((c) => c.id));
for (const id of process.env.ALL_CASES ? EVERY : SOME)
  test(`plays ${id} from start to finish`, async ({ page }) => {
    const errors = await open(page, id.split('-')[0]!, `/case/${id}`);
    await solve(page, await planCase(id));
    await expect(page.getByTestId('phase-results').getByRole('img', { name: '3 of 3 stars' }).first()).toBeVisible();
    expect(errors).toEqual([]);
  });
