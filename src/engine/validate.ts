/** Checks a claim the way a careful tester would. Used by the content validator, the unit tests and Author Studio. */
import { allFixes, allowed, assemble, drawParams, fixPasses, hiddenTests, runClaim, sampleVars, scopeOf, setupKey, setupText, valuesOf, explainTask, type Params } from './claim';
import { compile, fill, run } from './expr';
import { EDGE_SHAPES } from './grid';
import { rng, type Rng } from './rng';
import { claimSchema } from './schema';
import type { Claim, Vars } from './types';

export const EXHAUSTIVE_LIMIT = 20000;
export const RANDOM_RUNS = 10000;
export interface Report { id: string; errors: string[]; warnings: string[]; tested: number; exhaustive: boolean; breakRate: number; breakers: string[]; fixes: { good: number; bad: number } }

function product<T>(lists: T[][]): T[][] {
  return lists.reduce<T[][]>((acc, l) => acc.flatMap((a) => l.map((x) => [...a, x])), [[]]);
}
const size = (lists: unknown[][]) => lists.reduce((n, l) => n * l.length, 1);

/** Every setup if there are few enough. Otherwise edge values in every mix, plus random ones. */
export function* setups(claim: Claim, r: Rng, budget = RANDOM_RUNS): Generator<[Params, Vars]> {
  const gk = Object.keys(claim.gen), vk = Object.keys(claim.vars);
  const make = (row: (string | number)[]): [Params, Vars] => [Object.fromEntries(gk.map((k, i) => [k, row[i]!])), Object.fromEntries(vk.map((k, i) => [k, row[gk.length + i]!]))];
  const lists = [...gk.map((k) => claim.gen[k]!), ...vk.map((k) => valuesOf(claim.vars[k]!))];
  if (isExhaustive(claim)) { for (const row of product(lists)) yield make(row); return; }
  const edges = lists.map((l) => [...new Set([l[0]!, l[1]!, ...l.filter((x) => x === 0 || x === 1 || x === -1).slice(0, 3), l[Math.floor(l.length / 2)]!, l.at(-1)!])]);
  if (size(edges) <= EXHAUSTIVE_LIMIT) for (const row of product(edges)) yield make(row);
  for (const [k, d] of Object.entries(claim.vars)) if ('cells' in d) for (const c of EDGE_SHAPES) yield [drawParams(claim, String(r())), { ...sampleVars(claim, {}, r), [k]: c }];
  for (let i = 0; i < budget; i++) { const p = drawParams(claim, String(i)); yield [p, sampleVars(claim, p, r)]; }
}
export function isExhaustive(claim: Claim): boolean {
  if (Object.values(claim.vars).some((d) => 'cells' in d)) return false;
  return size([...Object.values(claim.gen), ...Object.values(claim.vars).map(valuesOf)]) <= EXHAUSTIVE_LIMIT;
}

const words = (s: string) => s.split(/(?<=[.!?:;])\s+/).map((x) => x.replace(/[^\p{L}\p{N}\s'’.-]/gu, ' ').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length);
/** Longest sentence allowed. "About 12" for the younger bands, so 14 is a failure. */
export const MAX_WORDS = { g34: 14, g56: 14, g78: 22, g910: 24 } as const;

export function validateClaim(claim: Claim, budget = RANDOM_RUNS): Report {
  const rep: Report = { id: claim.id, errors: [], warnings: [], tested: 0, exhaustive: false, breakRate: 0, breakers: [], fixes: { good: 0, bad: 0 } };
  const bad = (m: string) => { if (rep.errors.length < 12) rep.errors.push(m); };
  const shape = claimSchema.safeParse(claim);
  if (!shape.success) { shape.error.issues.slice(0, 6).forEach((i) => bad(`${i.path.join('.')}: ${i.message}`)); return rep; }
  try {
    rep.exhaustive = isExhaustive(claim);
    const r = rng('validate' + claim.id);
    const wrongTrue = claim.wrong.map(() => true);
    const breakers = new Map<string, string>();
    let broke = 0;
    const goodCombos = claim.kind === 'liar' ? new Map<string, number[]>() : null;
    const comboCache = new Map<string, number[][]>();
    for (const [params, vars] of setups(claim, r, budget)) {
      const scope = scopeOf(claim, params, vars);
      if (!allowed(claim, scope)) continue;
      rep.tested++;
      const o = runClaim(claim, params, vars);
      if (typeof o.p !== typeof o.r) bad(`p and r are different kinds at ${setupKey(vars)}`);
      if (typeof o.r === 'number' && Number.isNaN(o.r)) bad(`real result is not a number at ${setupKey(vars)}`);
      if (/undefined|NaN/.test(o.pT + o.rT)) bad(`broken sentence at ${setupKey(vars)}: ${o.pT} / ${o.rT}`);
      if (!o.same) { broke++; if (breakers.size < 3) breakers.set(setupKey(vars), `${setupText(claim, params, vars)}: says “${o.pT}”, real “${o.rT}”`); }
      if (claim.kind === 'honest' && !o.same) bad(`honest claim fails at ${JSON.stringify(params)} ${setupKey(vars)}: ${o.pT} / ${o.rT}`);
      if (claim.kind === 'liar') {
        if ((run(claim.holds, scope) === true) !== o.same) bad(`"holds" is wrong at ${JSON.stringify(params)} ${setupKey(vars)}`);
        const pk = JSON.stringify(params);
        if (!comboCache.has(pk)) {
          const tests = hiddenTests(claim, params);
          comboCache.set(pk, allFixes(claim).filter((c) => tests.every((v) => fixPasses(claim, c, params, v))));
          for (const c of comboCache.get(pk)!) goodCombos!.set(c.join(), c);
        }
        for (const c of comboCache.get(pk)!) if (!fixPasses(claim, c, params, vars)) bad(`repair [${c.map((i) => claim.fix.tiles[i]![0]).join(' | ')}] passes the hidden tests but is wrong at ${pk} ${setupKey(vars)}`);
      }
      if (run(claim.why[1], scope) !== true) bad(`the true reason is false at ${JSON.stringify(params)} ${setupKey(vars)}`);
      claim.wrong.forEach((w, i) => { if (wrongTrue[i] && run(w[1], scope) !== true) wrongTrue[i] = false; });
      if (rep.errors.length >= 12) break;
    }
    rep.breakRate = rep.tested ? broke / rep.tested : 0;
    rep.breakers = [...breakers.values()];
    wrongTrue.forEach((t, i) => { if (t) bad(`wrong reason ${i + 1} is never false: "${claim.wrong[i]![0]}"`); });
    if (claim.kind === 'liar' && !breakers.size) { bad('only 0 setups break it, 3 needed'); return rep; }
    const params = drawParams(claim, 'check');
    const scope = scopeOf(claim, params, sampleVars(claim, params, r));
    for (const s of [claim.say, claim.truth, claim.lesson, ...claim.hints, claim.why[0], ...claim.wrong.map((w) => w[0])]) {
      const full = fill(s, params);
      const longest = Math.max(...words(full));
      if (longest > MAX_WORDS[claim.band]) bad(`sentence has ${longest} words: "${full}"`);
      if (/counterexample|perimeter/i.test(full)) bad(`word to avoid in: "${full}"`);
    }
    checkView(claim.view, scope);
    for (const kind of ['pick', 'order', 'cloze'] as const) {
      const task = explainTask(claim, params, kind, 'check');
      if (task.kind === 'cloze' && task.blanks.some((b) => b.options.length < 2)) bad('fill-the-gap task has too few choices');
      if (task.kind === 'pick' && task.options.length < 3) bad('pick-a-reason task has too few choices');
    }
    if (claim.kind === 'liar') {
      if (breakers.size < 3) bad(`only ${breakers.size} setups break it, 3 needed`);
      if (claim.hidden && rep.breakRate > 0.25) bad(`marked hidden but breaks ${Math.round(rep.breakRate * 100)}% of the time`);
      const total = allFixes(claim).length;
      rep.fixes = { good: goodCombos!.size, bad: total - goodCombos!.size };
      for (const [k, combos] of comboCache) if (!combos.length) bad(`no repair works for ${k}`);
      if (rep.fixes.bad < 2) bad('needs at least 2 wrong repairs');
      if (!claim.fix.code) for (const c of allFixes(claim)) compile(assemble(claim, c, params));
    }
  } catch (e) {
    bad(e instanceof Error ? e.message : String(e));
  }
  return rep;
}
function checkView(v: unknown, scope: Record<string, unknown>, key = ''): void {
  if (typeof v === 'string') { if (key === 'mode') return; if (key.endsWith('T')) fill(v, scope); else run(v, key.endsWith('F') ? { ...scope, x: 1 } : scope); }
  else if (Array.isArray(v)) v.forEach((x) => checkView(x, scope, key));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) checkView(x, scope, k);
}
