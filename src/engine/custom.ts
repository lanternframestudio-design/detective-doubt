/** Claims made by teachers and students. They must pass the same checks as our own. */
import { hash } from './rng';
import { claimSchema } from './schema';
import { validateClaim, type Report } from './validate';
import { compile, pretty } from './expr';
import type { Band, Claim, Liar, View } from './types';

export interface Dial { name: string; label: string; min: number; max: number; step: number }
export type Picture = 'NumberLine' | 'BalanceScale' | 'CalculatorTrace';
export interface Draft {
  band: Band; title: string; say: string; truth: string; dials: Dial[]; rule: string; real: string; other: string; unit: string; picture: Picture;
  hint1: string; hint2: string; hint3: string; why: string; wrong1: string; wrong2: string; lesson: string;
}
export const EXAMPLE: Draft = {
  band: 'g56', title: 'Double the Square', say: 'Squaring a number is the same as doubling it.', truth: 'Squaring means a number times itself.',
  dials: [{ name: 'a', label: 'Number', min: 0, max: 12, step: 1 }], rule: '2 * a', real: 'a * a', other: 'a + 2', unit: '', picture: 'NumberLine',
  hint1: 'Two numbers make it look true.', hint2: 'Try a number bigger than 2.', hint3: 'Try 5. Then compare 5 × 5 and 5 + 5.',
  why: 'Squaring uses the number as many times as the number says.', wrong1: 'Squaring always adds 2.', wrong2: 'Doubling always gives a bigger answer than squaring.', lesson: 'One match is not proof. Try more numbers.',
};
/** Fills in everything a full claim needs. `holds` comes straight from the two rules, so it cannot be wrong. */
export function buildDraft(d: Draft): Claim {
  const [rule, real, other] = [d.rule, d.real, d.other].map((s) => s.trim()) as [string, string, string], unit = d.unit.trim() ? ` ${d.unit.trim()}` : '';
  const nice = (s: string) => { try { return pretty(s); } catch { return s; } };
  const first = d.dials[0]?.name ?? 'a', views: Record<Picture, View> = {
    NumberLine: { lo: `min(0, ${rule}, ${real}, ${first})`, hi: `max(10, ${rule}, ${real}, ${first})`, pts: [{ at: first, T: d.dials[0]?.label ?? 'start' }, { at: real, T: 'real' }, { at: rule, T: 'claim' }] },
    BalanceScale: { l: rule, r: real, lT: 'claim', rT: 'real' }, CalculatorTrace: { e: real },
  };
  const clean = (s: string) => s.replace(/[{}]/g, '').trim();
  return {
    kind: 'liar', id: `custom-${hash(JSON.stringify(d)).toString(36)}`, band: d.band, tier: 3, tool: d.picture, title: clean(d.title), say: clean(d.say), truth: clean(d.truth), gen: {},
    vars: Object.fromEntries(d.dials.map((x) => [x.name, [x.min, x.max, x.step, clean(x.label)] as [number, number, number, string]])),
    p: rule, pT: `The claim says {P}${clean(unit) ? ' ' + clean(unit) : ''}`, r: real, rT: `The real answer is {R}${clean(unit) ? ' ' + clean(unit) : ''}`, view: views[d.picture],
    holds: `(${rule}) == (${real})`, breaks: 'You try more than one kind of number.', hints: [clean(d.hint1), clean(d.hint2), clean(d.hint3)],
    fix: { t: 'Real answer = [0]', e: '[0]', tiles: [[nice(rule), rule], [nice(real), real], [nice(other), other]] },
    why: [clean(d.why), 'true'], wrong: [[clean(d.wrong1), 'false'], [clean(d.wrong2), 'false']], lesson: clean(d.lesson),
  };
}
/** Runs inside the sandbox worker, where a slow or hostile claim can be stopped. Code claims are refused. */
export function checkCustom(raw: unknown, budget: number): { claim: Liar | null; report: Report } {
  const fail = (errors: string[]): { claim: null; report: Report } => ({ claim: null, report: { id: 'custom', errors, warnings: [], tested: 0, exhaustive: false, breakRate: 0, breakers: [], fixes: { good: 0, bad: 0 } } });
  const got = claimSchema.safeParse(raw);
  if (!got.success) return fail(got.error.issues.slice(0, 6).map((i) => `${i.path.join(' ')}: ${i.message}`));
  const claim = got.data as Claim;
  if (claim.kind !== 'liar' || claim.code || claim.fix.code || claim.tool === 'CodeStepper') return fail(['Only maths claims with one lie can be shared.']);
  try { compile(claim.p); compile(claim.r); } catch (e) { return fail([e instanceof Error ? e.message : 'A rule cannot be read.']); }
  const report = validateClaim(claim, budget);
  return { claim: report.errors.length ? null : claim, report };
}
export function encodeClaim(c: Claim): string {
  const bytes = new TextEncoder().encode(JSON.stringify(c));
  return btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
/** Reads the link only. The result still has to go through checkCustom. */
export function decodeRaw(text: string): unknown {
  if (!text || text.length > 12000) return null;
  try { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))) as unknown; } catch { return null; }
}
