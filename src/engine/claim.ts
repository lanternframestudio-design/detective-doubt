/** Everything you can do with a claim: draw its numbers, run it, test it, pick tests for the repair bench. */
import { compile, fill, fmt, run, same, type Scope, type Val } from './expr';
import { randomShape, EDGE_SHAPES } from './grid';
import { pick, rng, shuffle, type Rng } from './rng';
import { runProgram } from './minilang';
import type { Claim, Liar, VarDef, VarValue, Vars } from './types';

export type Params = Record<string, number | string>;

export const isRange = (d: VarDef): d is [number, number, number, string] => Array.isArray(d);
export const labelOf = (d: VarDef) => (isRange(d) ? d[3] : d.l);
const snap = (x: number) => Math.round(x * 1e6) / 1e6;
export function valuesOf(d: VarDef): VarValue[] {
  if (isRange(d)) return Array.from({ length: Math.floor((d[1] - d[0]) / d[2] + 1e-6) + 1 }, (_, i) => snap(d[0] + i * d[2]));
  if ('o' in d) return d.o;
  return EDGE_SHAPES;
}
export const sampleVar = (d: VarDef, r: Rng): VarValue => ('cells' in d ? randomShape(r, d.cells) : pick(r, valuesOf(d)));

export function drawParams(claim: Claim, seed: string): Params {
  const r = rng(seed + claim.id);
  return Object.fromEntries(Object.entries(claim.gen).map(([k, v]) => [k, pick(r, v)]));
}
export function scopeOf(claim: Claim, params: Params, vars: Vars): Scope {
  const s: Scope = { ...params, ...vars };
  if (claim.code) s.code = () => runProgram(fillCode(claim.code!, s), {}).result;
  return s;
}
/** Code uses @name for a value from the setup, because { } already means a block. */
export const fillCode = (src: string, scope: Scope) => src.replace(/@([a-zA-Z]\w*)/g, (_, n: string) => {
  if (!Object.hasOwn(scope, n)) throw new Error(`Unknown name @${n}`);
  return String(scope[n]);
});
export const allowed = (claim: Claim, scope: Scope) => !claim.when || run(claim.when, scope) === true;

export interface Outcome { p: Val; r: Val; same: boolean; pT: string; rT: string }
export function runClaim(claim: Claim, params: Params, vars: Vars): Outcome {
  const s = scopeOf(claim, params, vars);
  const p = compile(claim.p).run(s);
  const r = compile(claim.r).run(s);
  const says = (t: string) => fill(t, { ...s, P: p, R: r });
  return { p, r, same: same(p, r), pT: says(claim.pT), rT: says(claim.rT) };
}

export const setupKey = (vars: Vars) => Object.keys(vars).sort().map((k) => `${k}=${vars[k]}`).join('|');
export function setupText(claim: Claim, params: Params, vars: Vars): string {
  if (claim.setT) return fill(claim.setT, scopeOf(claim, params, vars));
  return Object.entries(claim.vars).map(([k, d]) => ('cells' in d ? `${d.l}: painted shape` : `${labelOf(d)}: ${fmt(vars[k])}`)).join(', ');
}

export function sampleVars(claim: Claim, params: Params, r: Rng): Vars {
  for (let i = 0; i < 500; i++) {
    const v = Object.fromEntries(Object.entries(claim.vars).map(([k, d]) => [k, sampleVar(d, r)]));
    if (allowed(claim, scopeOf(claim, params, v))) return v;
  }
  throw new Error(`${claim.id}: no setup fits the rule "${claim.when}"`);
}
/** A liar starts on a lucky setup when it has one, so the first picture gives nothing away. */
export function startVars(claim: Claim, params: Params, seed: string): Vars {
  const r = rng('start' + seed + claim.id);
  let v = sampleVars(claim, params, r);
  for (let i = 0; i < 200 && claim.kind === 'liar' && !runClaim(claim, params, v).same; i++) v = sampleVars(claim, params, r);
  return v;
}
/** Setups that show the lie, smallest search first. */
export function findBreakers(claim: Claim, params: Params, want: number, seed = 'break'): Vars[] {
  const r = rng(seed + claim.id);
  const found = new Map<string, Vars>();
  for (let i = 0; i < 6000 && found.size < want; i++) {
    const v = sampleVars(claim, params, r);
    if (!runClaim(claim, params, v).same) found.set(setupKey(v), v);
  }
  return [...found.values()];
}

export type Tag = 'zero' | 'one' | 'negative' | 'fraction' | 'equal' | 'big';
export function tagsOf(claim: Claim, vars: Vars): Tag[] {
  const t = new Set<Tag>();
  const nums: number[] = [];
  for (const [k, d] of Object.entries(claim.vars)) {
    const v = vars[k];
    if (typeof v !== 'number') continue;
    nums.push(v);
    if (v === 0) t.add('zero');
    if (v === 1) t.add('one');
    if (v < 0) t.add('negative');
    if (!Number.isInteger(v)) t.add('fraction');
    if (isRange(d) && d[1] >= 10 && v >= d[1] * 0.9) t.add('big');
  }
  if (new Set(nums).size < nums.length) t.add('equal');
  return [...t];
}
/** "Varied" means the setups are not all near neighbours of each other. */
export function varied(claim: Claim, setups: Vars[]): boolean {
  if (setups.length < 2) return false;
  if (new Set(setups.map((v) => tagsOf(claim, v).sort().join())).size > 1) return true;
  return Object.entries(claim.vars).some(([k, d]) => {
    const vals = setups.map((v) => v[k]);
    if (!isRange(d)) return new Set(vals).size > 1;
    return Math.max(...(vals as number[])) - Math.min(...(vals as number[])) >= (d[1] - d[0]) * 0.25;
  });
}

/* ---------- repair bench ---------- */
export type Slots = (number | null)[];
export const slotCount = (claim: Liar) => new Set(claim.fix.t.match(/\[\d\]/g)).size;
export function assemble(claim: Liar, slots: Slots, _params?: Params): string {
  return claim.fix.e.replace(/\[(\d)\]/g, (_, i: string) => {
    const tile = claim.fix.tiles[slots[Number(i)] ?? -1];
    if (!tile) throw new Error('Empty slot');
    return claim.fix.code ? tile[1] : `(${tile[1]})`;
  });
}
export function fixPasses(claim: Liar, slots: Slots, params: Params, vars: Vars): boolean {
  const scope = scopeOf(claim, params, vars);
  const want = run(claim.fix.r ?? claim.r, scope);
  try {
    const src = assemble(claim, slots, params);
    const got = claim.fix.code ? runProgram(fillCode(src, scope), {}).result : run(src, scope);
    return same(got, want);
  } catch {
    return false;
  }
}
export function allFixes(claim: Liar): number[][] {
  let out: number[][] = [[]];
  for (let i = 0; i < slotCount(claim); i++)
    out = out.flatMap((c) => claim.fix.tiles.flatMap((_, t) => (c.includes(t) ? [] : [[...c, t]])));
  return out;
}
const testCache = new Map<string, Vars[]>();
/** Picks a short set of hidden tests that catches every wrong repair, and always includes a setup that broke the old rule. */
export function hiddenTests(claim: Liar, params: Params): Vars[] {
  const key = claim.id + JSON.stringify(params);
  const hit = testCache.get(key);
  if (hit) return hit;
  const r = rng('tests' + key);
  const tests = findBreakers(claim, params, 2, 'tests');
  const pool = Array.from({ length: 240 }, () => sampleVars(claim, params, r));
  for (const combo of allFixes(claim)) {
    if (tests.some((v) => !fixPasses(claim, combo, params, v))) continue;
    const killer = pool.find((v) => !fixPasses(claim, combo, params, v));
    if (killer) tests.push(killer);
  }
  const seen = new Set(tests.map(setupKey));
  for (const v of pool) {
    if (tests.length >= 4) break;
    if (!seen.has(setupKey(v))) { seen.add(setupKey(v)); tests.push(v); }
  }
  testCache.set(key, tests);
  return tests;
}
export const goodFix = (claim: Liar, params: Params): number[] | undefined =>
  allFixes(claim).find((c) => hiddenTests(claim, params).every((v) => fixPasses(claim, c, params, v)));

/* ---------- explain task ---------- */
export type ExplainTask =
  | { kind: 'pick'; ask: string; options: string[]; right: number }
  | { kind: 'order'; ask: string; cards: string[]; right: number[] }
  | { kind: 'cloze'; ask: string; parts: string[]; blanks: { options: string[]; right: number }[] };

export function explainTask(claim: Claim, params: Params, kind: ExplainTask['kind'], seed: string, proof?: Vars): ExplainTask {
  const r = rng('explain' + seed + claim.id);
  const liar = claim.kind === 'liar';
  const text = (t: string) => fill(t, params);
  const mix = (right: string, others: string[]) => {
    const options = shuffle(r, [...new Set([right, ...others])]);
    return { options, right: options.indexOf(right) };
  };
  const why = mix(text(claim.why[0]), claim.wrong.map((w) => text(w[0])));
  if (kind === 'pick') return { kind, ask: liar ? 'Why does this claim break?' : 'Why is this claim true every time?', ...why };
  const v = proof ?? (liar ? findBreakers(claim, params, 1)[0]! : sampleVars(claim, params, r));
  const o = runClaim(claim, params, v);
  if (kind === 'order') {
    const steps = liar
      ? [`The claim: “${text(claim.say)}”`, `I set up a test. ${setupText(claim, params, v)}.`, `The claim said: ${o.pT}. The tool showed: ${o.rT}.`, `One break is enough. ${text(claim.why[0])}`]
      : [`The claim: “${text(claim.say)}”`, `I tested it many ways. One was: ${setupText(claim, params, v)}.`, `Every time, the claim and the tool agreed. ${o.rT}.`, `There is a reason it always works. ${text(claim.why[0])}`];
    const mixed = shuffle(r, steps.map((_, i) => i));
    if (mixed.every((x, i) => x === i)) mixed.reverse();
    return { kind, ask: 'Put the proof in order. Start with the claim.', cards: mixed.map((i) => steps[i]!), right: steps.map((_, i) => mixed.indexOf(i)) };
  }
  const others: string[] = [];
  for (let i = 0; i < 60 && others.length < 2; i++) {
    const w = runClaim(claim, params, sampleVars(claim, params, r));
    for (const t of [w.rT, w.pT]) if (t !== o.rT && t !== o.pT && !others.includes(t) && others.length < 2) others.push(t);
  }
  // Some claims always show the same result, so there is nothing to choose between. Ask for the reason instead.
  if (!others.length && o.pT === o.rT) return explainTask(claim, params, 'pick', seed, proof);
  return {
    kind, ask: 'Finish the report. Pick words for each gap.',
    parts: [`I tested this. ${setupText(claim, params, v)}. The claim said:`, 'The tool showed:', 'The reason:'],
    blanks: [mix(o.pT, [o.rT, ...others]), mix(o.rT, [o.pT, ...others]), why],
  };
}
