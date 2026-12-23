import { expect, test } from '@playwright/test';
import { open, planCase, solve } from './solve';

// Per band: the first case, a boss with no liar, and (for the oldest band) a code case that runs in the sandbox worker.
for (const id of ['g34-c01', 'g56-c01', 'g78-c01', 'g910-c01', 'g34-c02', 'g34-c03', 'g34-c06', 'g56-c06', 'g78-c09', 'g910-c07', 'g910-c23', 'g910-c27'])
  test(`plays ${id} from start to finish`, async ({ page }) => {
    const errors = await open(page, id.split('-')[0]!, `/case/${id}`);
    await solve(page, await planCase(id));
    await expect(page.getByTestId('phase-results').getByRole('img', { name: '3 of 3 stars' }).first()).toBeVisible();
    expect(errors).toEqual([]);
  });
