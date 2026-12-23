/**
 * Safe expressions for claim data. Built on the math.js parser with a short allow-list:
 * no eval, no assignment, no property access, only the functions listed in FN.
 */
import {
  create, parseDependencies, addDependencies, subtractDependencies, multiplyDependencies, divideDependencies, powDependencies,
  modDependencies, unaryMinusDependencies, unaryPlusDependencies, equalDependencies, unequalDependencies, largerDependencies,
  largerEqDependencies, smallerDependencies, smallerEqDependencies, andDependencies, orDependencies, notDependencies,
} from 'mathjs/number';
import type { MathNode, EvalFunction } from 'mathjs';
import { measure, isJoined, rectCells, packCells } from './grid';
import { shapeFacts } from './shapes';

export type Val = number | boolean | string | number[];
export type Scope = Record<string, unknown>;

const math = create({
  parseDependencies, addDependencies, subtractDependencies, multiplyDependencies, divideDependencies, powDependencies,
  modDependencies, unaryMinusDependencies, unaryPlusDependencies, equalDependencies, unequalDependencies, largerDependencies,
  largerEqDependencies, smallerDependencies, smallerEqDependencies, andDependencies, orDependencies, notDependencies,
}, { matrix: 'Array' }) as unknown as { parse: (s: string) => MathNode; import: (o: object, opt: object) => void };

const list = (x: unknown): number[] => (Array.isArray(x) ? x : ((x as { valueOf(): number[] }).valueOf() as number[]));
const rad = (d: number) => (d * Math.PI) / 180;
export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
const clean = (x: number) => (Math.abs(x) < 1e-12 ? 0 : x);
export const sameNumber = (a: number, b: number) => a === b || Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
export function same(a: Val, b: Val): boolean {
  if (typeof a === 'number' && typeof b === 'number') return sameNumber(a, b);
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => sameNumber(x, b[i]!));
  return a === b;
}
// math.js turns words into numbers before comparing them. Claims compare words too, so compare values as they are.
math.import({ equal: (a: Val, b: Val) => same(a, b), unequal: (a: Val, b: Val) => !same(a, b) }, { override: true });
/** Counts outcomes one by one, so chance answers come from the full list and not from a formula. */
function outcomes(sides: number, n: number, good: (roll: number[]) => boolean): number {
  const total = sides ** n;
  let hits = 0;
  for (let i = 0; i < total; i++) {
    const roll: number[] = [];
    for (let k = 0, v = i; k < n; k++, v = Math.floor(v / sides)) roll.push((v % sides) + 1);
    if (good(roll)) hits++;
  }
  return hits / total;
}
const median = (x: unknown) => {
  const s = [...list(x)].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};
const cut = (n: number, d: number): string => {
  if (!Number.isInteger(n) || !Number.isInteger(d)) return fmt(n / d);
  const g = gcd(n, d) || 1;
  const s = d < 0 ? -1 : 1;
  return d / g === s ? fmt((s * n) / g) : `${fmt((s * n) / g)}/${(s * d) / g}`;
};

export const FN: Record<string, (...a: never[]) => unknown> = {
  abs: Math.abs, floor: Math.floor, ceil: Math.ceil, min: Math.min, max: Math.max,
  sqrt: Math.sqrt, cbrt: Math.cbrt, lg: Math.log10,
  round: (x: number, n = 0) => Math.round(x * 10 ** n + (x < 0 ? -1e-9 : 1e-9)) / 10 ** n,
  /** Round halves up to the nearest 10, 100... */
  near: (x: number, to: number) => Math.round(x / to) * to,
  sind: (d: number) => clean(Math.sin(rad(d))), cosd: (d: number) => clean(Math.cos(rad(d))), tand: (d: number) => clean(Math.tan(rad(d))),
  gcd, lcm: (a: number, b: number) => { for (let k = Math.max(a, b); ; k += Math.max(a, b)) if (k % a === 0 && k % b === 0) return k; },
  isPrime: (n: number) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; },
  factors: (n: number) => { let c = 0; for (let i = 1; i <= n; i++) if (n % i === 0) c++; return c; },
  isWhole: (x: number) => sameNumber(x, Math.round(x)),
  sum: (x: unknown) => list(x).reduce((a, b) => a + b, 0),
  mean: (x: unknown) => list(x).reduce((a, b) => a + b, 0) / list(x).length,
  median, sort: (x: unknown) => [...list(x)].sort((a, b) => a - b), len: (x: unknown) => list(x).length,
  at: (x: unknown, i: number) => list(x)[i - 1] ?? NaN,
  digit: (n: number, place: number) => Math.floor(Math.abs(n) / place) % 10,
  digits: (n: number) => String(Math.abs(n)).replace('.', '').length,
  area: (c: string) => measure(c).area, edge: (c: string) => measure(c).edge,
  boxW: (c: string) => measure(c).width, boxH: (c: string) => measure(c).height, joined: isJoined,
  rectArea: (w: number, h: number) => measure(packCells(rectCells(w, h))).area,
  rectEdge: (w: number, h: number) => measure(packCells(rectCells(w, h))).edge,
  cubes: (w: number, d: number, h: number) => { let c = 0; for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) for (let k = 0; k < h; k++) c++; return c; },
  shape: (name: string, fact: string) => (shapeFacts(name) as unknown as Record<string, unknown>)[fact],
  rollAny: (sides: number, n: number, face: number) => outcomes(sides, n, (r) => r.includes(face)),
  rollSum: (total: number) => outcomes(6, 2, (r) => r[0]! + r[1]! === total),
  rollAll: (sides: number, n: number, face: number) => outcomes(sides, n, (r) => r.every((x) => x === face)),
  heads: (n: number, k: number) => outcomes(2, n, (r) => r.filter((x) => x === 1).length === k),
  /** Angle seen from the edge of a circle. The arc is c degrees wide, t (0 to 1) says where you stand on the rest of the circle. */
  inscribed: (c: number, t: number) => {
    const on = (d: number) => [Math.cos(rad(d)), Math.sin(rad(d))] as const;
    const [a, b, p] = [on(0), on(c), on(c + (360 - c) * t)];
    const u = [a[0] - p[0], a[1] - p[1]] as const, v = [b[0] - p[0], b[1] - p[1]] as const;
    return (Math.acos((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v))) * 180) / Math.PI;
  },
  /** Repeat "times by m, then add c" n times. */
  steps: (start: number, m: number, c: number, n: number) => { let v = start; for (let i = 0; i < Math.min(n, 10000); i++) v = v * m + c; return v; },
  fr: cut,
  pct: (x: number) => `${fmt(Math.round(x * 1e6) / 1e4)}%`,
  money: (x: number) => `$${Number.isInteger(clean(x)) ? x : x.toFixed(2)}`,
  clock: (m: number) => `${Math.floor((((m % 720) + 720) % 720) / 60) || 12}:${String(((m % 60) + 60) % 60).padStart(2, '0')}`,
  pad: (x: number, n: number) => x.toFixed(n),
  cat: (...a: unknown[]) => a.map((x) => (typeof x === 'number' ? fmt(x) : String(x))).join(''),
};

const NODES = new Set(['ConstantNode', 'SymbolNode', 'OperatorNode', 'FunctionNode', 'ParenthesisNode', 'ConditionalNode', 'ArrayNode', 'RelationalNode']);
const CONSTS: Scope = { pi: Math.PI };
export interface Compiled { run: (scope: Scope) => Val; names: string[] }
const cache = new Map<string, Compiled>();

export function compile(source: string): Compiled {
  const hit = cache.get(source);
  if (hit) return hit;
  if (source.length > 600) throw new Error('Rule is too long');
  const node = math.parse(source);
  const names = new Set<string>();
  node.traverse((n, path, parent) => {
    if (!NODES.has(n.type)) throw new Error(`"${source}" uses ${n.type}, which is not allowed`);
    if (n.type === 'FunctionNode') {
      const name = (n as unknown as { fn: { name?: string } }).fn.name ?? '';
      if (!Object.hasOwn(FN, name) && name !== 'code') throw new Error(`Unknown function ${name || '(none)'} in "${source}"`);
    } else if (n.type === 'SymbolNode' && !(parent?.type === 'FunctionNode' && path === 'fn')) {
      const name = (n as unknown as { name: string }).name;
      if (!['true', 'false', 'pi'].includes(name)) names.add(name);
    }
  });
  const code: EvalFunction = node.compile();
  const out: Compiled = {
    names: [...names],
    run: (scope) => {
      const all: Scope = { ...CONSTS, ...FN, ...scope };
      for (const n of names) if (!Object.hasOwn(scope, n)) throw new Error(`Unknown name ${n} in "${source}"`);
      const v: unknown = code.evaluate(all);
      if (v !== null && typeof v === 'object') return list(v);
      return v as Val;
    },
  };
  cache.set(source, out);
  return out;
}
export const run = (source: string, scope: Scope): Val => compile(source).run(scope);

export function fmt(v: unknown): string {
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) return 'no answer';
    const r = Math.abs(v) >= 1000 ? Math.round(v * 100) / 100 : Math.round(v * 10000) / 10000;
    const [w, d] = String(Math.abs(r)).split('.') as [string, string?];
    const whole = w.length > 4 && !w.includes('e') ? w.replace(/\B(?=(\d{3})+$)/g, ',') : w;
    return (r < 0 ? '\u2212' : '') + whole + (d ? '.' + d : '');
  }
  if (typeof v === 'boolean') return v ? 'yes' : 'no';
  if (Array.isArray(v)) return v.map(fmt).join(', ');
  return String(v);
}
const ONE = /(?<![\d.,/\u2212])\b1 (squares|rows|parts|painters|steps|heads|flips|lots|tiles|apples|pens|buns|years|coins|ways|days|rolls|items|cups|people|groups|cubes|layers|copies|counters|pieces|factors|hours|quarters)\b/g;
const single = (w: string) => ({ people: 'person', copies: 'copy' })[w] ?? w.slice(0, -1);
/** Fills {expression} holes in a sentence, and says "1 row" instead of "1 rows". */
export const fill = (template: string, scope: Scope): string => {
  if (!template.includes('{')) return template;
  return template.replace(/\{([^{}]+)\}/g, (_, e: string) => fmt(run(e, scope))).replace(ONE, (_, w: string) => `1 ${single(w)}`);
};

const OPS: Record<string, string> = { '*': '×', '/': '÷', '-': '−', '==': '=', '>=': '≥', '<=': '≤', '!=': '≠', and: 'and', or: 'or' };
/** Turns a rule into plain maths text. With a scope it shows the numbers in place of the letters. */
export function pretty(source: string, scope?: Scope): string {
  const go = (n: MathNode): string => {
    const a = n as unknown as { name: string; value: unknown; op: string; args: MathNode[]; content: MathNode; condition: MathNode; trueExpr: MathNode; falseExpr: MathNode; fn: { name: string }; items: MathNode[]; conditionals: string[]; params: MathNode[] };
    switch (n.type) {
      case 'SymbolNode': return scope && Object.hasOwn(scope, a.name) ? fmt(scope[a.name]) : a.name;
      case 'ConstantNode': return fmt(a.value);
      case 'ParenthesisNode': return `(${go(a.content)})`;
      case 'OperatorNode':
        if (a.args.length === 1) return `${OPS[a.op] ?? a.op}${go(a.args[0]!)}`;
        if (a.op === '^' && /^[23]$/.test(go(a.args[1]!))) return `${go(a.args[0]!)}${go(a.args[1]!) === '2' ? '²' : '³'}`;
        return a.args.map(go).join(` ${OPS[a.op] ?? a.op} `);
      case 'ConditionalNode': return `${go(a.trueExpr)} if ${go(a.condition)}, else ${go(a.falseExpr)}`;
      case 'ArrayNode': return a.items.map(go).join(', ');
      case 'FunctionNode': {
        const names: Record<string, string> = { sqrt: '√', lg: 'log', sind: 'sin', cosd: 'cos', tand: 'tan', rectArea: 'count squares in', rectEdge: 'count edges of', cubes: 'count cubes in' };
        return `${names[a.fn.name] ?? a.fn.name}(${a.args.map(go).join(', ')})`;
      }
      default: return n.toString();
    }
  };
  return go(math.parse(source));
}
