import { describe, expect, it } from 'vitest';
import { buildDraft, checkCustom, decodeRaw, encodeClaim, EXAMPLE } from './custom';

describe('custom claims', () => {
  it('the example passes the same checks as our own claims, and survives the link', () => {
    const c = buildDraft(EXAMPLE), r = checkCustom(decodeRaw(encodeClaim(c)), 1500);
    expect(r.report.errors).toEqual([]);
    expect(r.claim).toEqual(c);
    expect(r.report.breakers).toHaveLength(3);
  });
  it('works with every picture', () => { for (const picture of ['NumberLine', 'BalanceScale', 'CalculatorTrace'] as const) expect(checkCustom(buildDraft({ ...EXAMPLE, picture }), 500).report.errors).toEqual([]); });
  it('refuses a claim that is always true', () => expect(checkCustom(buildDraft({ ...EXAMPLE, rule: 'a ^ 2' }), 500).report.errors.join()).toMatch(/only 0 setups/));
  it('refuses rules it cannot read, code and junk', () => {
    expect(checkCustom(buildDraft({ ...EXAMPLE, rule: 'alert(1)' }), 500).claim).toBeNull();
    expect(checkCustom({ ...buildDraft(EXAMPLE), code: 'while(true){}' }, 500).claim).toBeNull();
    expect(checkCustom(decodeRaw('%%%'), 500).claim).toBeNull();
    expect(checkCustom(buildDraft({ ...EXAMPLE, dials: [{ name: 'a', label: 'Number', min: 0, max: 1e12, step: 0.001 }] }), 500).report.errors.join()).toMatch(/too many steps/);
  });
});
