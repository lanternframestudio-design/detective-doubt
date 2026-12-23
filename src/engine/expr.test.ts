import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { compile, fill, pretty, run, same } from './expr';
import { isJoined, measure, packCells, rectCells } from './grid';
import { runProgram } from './minilang';
import { SHAPE_NAMES, shapeFacts } from './shapes';

describe('safe expressions', () => {
  it('works out maths and compares words', () => {
    expect(run('2 * a + 1', { a: 3 })).toBe(7);
    expect(run('s == "kite"', { s: 'kite' })).toBe(true);
    expect(same(0.1 + 0.2, 0.3)).toBe(true);
    expect(fill('{a} and {a * 1000}', { a: -2 })).toBe('−2 and −2000');
    expect(fill('{n} rows of {n}, {n + 10} rows, 1.{n} parts', { n: 1 })).toBe('1 row of 1, 11 rows, 1.1 parts');
    expect(pretty('a ^ 2 + b', { a: 3, b: 4 })).toBe('3² + 4');
  });
  it.each(['import("fs")', 'a.constructor', 'f(x) = x', 'a = 3', 'constructor("return 1")()', 'cat.constructor("x")', '{a: 1}', 'evaluate("1")', 'a["b"]', '1; 2', 'toString()', '__proto__', '"abc"[1]'])('refuses %s', (bad) => {
    expect(() => compile(bad).run({ a: 1 })).toThrow();
  });
});
describe('the grid', () => {
  it('measures every rectangle', () => fc.assert(fc.property(fc.integer({ min: 1, max: 24 }), fc.integer({ min: 1, max: 24 }), (w, h) => {
    expect(measure(packCells(rectCells(w, h)))).toMatchObject({ area: w * h, edge: 2 * (w + h), width: w, height: h });
  })));
  it('counts inside edges of a ring and spots loose pieces', () => {
    expect(measure('0,0;1,0;2,0;0,1;2,1;0,2;1,2;2,2')).toMatchObject({ area: 8, edge: 16 });
    expect(isJoined('0,0;1,1')).toBe(false);
    expect(isJoined('0,0;1,0')).toBe(true);
  });
  it('knows its shapes', () => { for (const n of SHAPE_NAMES) expect(shapeFacts(n)).toBeTruthy(); });
});
describe('the mini code language', () => {
  it('runs loops with a trace', () => {
    const r = runProgram('let s = 0;\nfor (let i = 1; i <= 4; i++) {\n  s = s + i;\n}\nreturn s;', {});
    expect(r.result).toBe(10);
    expect(r.trace.length).toBeGreaterThan(4);
  });
  it('stops endless loops', () => expect(() => runProgram('while (true) { }\nreturn 1;', {})).toThrow());
  it.each(['return window;', 'return this;', 'return "a".constructor;', 'fetch("x"); return 1;', 'return globalThis;', 'let f = function() {}; return 1;'])('refuses %s', (bad) => expect(() => runProgram(bad, {})).toThrow());
});
