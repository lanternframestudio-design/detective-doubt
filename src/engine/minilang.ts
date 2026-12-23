/**
 * A tiny safe language that looks like JavaScript. It is parsed and walked here; nothing is ever passed to the browser's own
 * script engine. It has no access to the page, the network or storage, and it stops after MAX_STEPS.
 */
export type MVal = number | boolean | string | MVal[] | undefined;
export interface TraceStep { line: number; vars: Record<string, string> }
export interface ProgramResult { result: number | boolean | string; trace: TraceStep[]; steps: number }
const MAX_STEPS = 20000;

type Tok = { t: 'num' | 'str' | 'id' | 'op' | 'end'; v: string; line: number };
type Ex =
  | { k: 'lit'; v: MVal } | { k: 'id'; n: string } | { k: 'list'; items: Ex[] } | { k: 'bin'; op: string; a: Ex; b: Ex } | { k: 'un'; op: string; a: Ex }
  | { k: 'idx'; a: Ex; i: Ex } | { k: 'len'; a: Ex } | { k: 'call'; n: string; args: Ex[] };
type St =
  | { k: 'let'; n: string; e: Ex; line: number } | { k: 'set'; n: string; i?: Ex; e: Ex; line: number } | { k: 'if'; c: Ex; a: St[]; b: St[]; line: number }
  | { k: 'while'; c: Ex; body: St[]; step?: St; line: number } | { k: 'for'; init: St; loop: St; line: number } | { k: 'return'; e: Ex; line: number } | { k: 'break'; line: number };

function lex(src: string): Tok[] {
  const out: Tok[] = [];
  const re = /(\n)|([ \t\r]+|\/\/[^\n]*)|(\d+(?:\.\d+)?)|"([^"\n]*)"|([A-Za-z_]\w*)|(===|!==|<=|>=|&&|\|\||\+\+|--|\+=|-=|\*=|[-+*/%<>=!()[\]{};,.])/y;
  let line = 1;
  while (re.lastIndex < src.length) {
    const at = re.lastIndex;
    const m = re.exec(src);
    if (!m) throw new Error(`Line ${line}: I do not know "${src[at]}"`);
    if (m[1]) line++;
    else if (m[3] !== undefined) out.push({ t: 'num', v: m[3], line });
    else if (m[4] !== undefined) out.push({ t: 'str', v: m[4], line });
    else if (m[5] !== undefined) out.push({ t: 'id', v: m[5], line });
    else if (m[6] !== undefined) out.push({ t: 'op', v: m[6], line });
  }
  out.push({ t: 'end', v: '', line });
  return out;
}

function parse(src: string): St[] {
  const toks = lex(src);
  let i = 0;
  const peek = () => toks[i]!;
  const is = (v: string) => peek().v === v && peek().t !== 'str';
  const eat = (v?: string): Tok => {
    const t = toks[i++]!;
    if (v !== undefined && (t.v !== v || t.t === 'str')) throw new Error(`Line ${t.line}: expected "${v}" but saw "${t.v || 'the end'}"`);
    return t;
  };
  const maybe = (v: string) => (is(v) ? (i++, true) : false);
  const LEVELS = [['||'], ['&&'], ['===', '!=='], ['<', '>', '<=', '>='], ['+', '-'], ['*', '/', '%']];
  const expr = (lv = 0): Ex => {
    if (lv === LEVELS.length) return unary();
    let a = expr(lv + 1);
    while (peek().t === 'op' && LEVELS[lv]!.includes(peek().v)) a = { k: 'bin', op: eat().v, a, b: expr(lv + 1) };
    return a;
  };
  const unary = (): Ex => (is('-') || is('!') ? { k: 'un', op: eat().v, a: unary() } : postfix());
  const postfix = (): Ex => {
    let a = atom();
    for (;;) {
      if (maybe('[')) { a = { k: 'idx', a, i: expr() }; eat(']'); }
      else if (maybe('.')) { const p = eat(); if (p.v !== 'length') throw new Error(`Line ${p.line}: only .length works here`); a = { k: 'len', a }; }
      else return a;
    }
  };
  const atom = (): Ex => {
    const t = eat();
    if (t.t === 'num') return { k: 'lit', v: Number(t.v) };
    if (t.t === 'str') return { k: 'lit', v: t.v };
    if (t.v === '(') { const e = expr(); eat(')'); return e; }
    if (t.v === '[') { const items: Ex[] = []; while (!is(']')) { items.push(expr()); if (!maybe(',')) break; } eat(']'); return { k: 'list', items }; }
    if (t.t === 'id') {
      if (t.v === 'true' || t.v === 'false') return { k: 'lit', v: t.v === 'true' };
      if (maybe('(')) { const args: Ex[] = []; while (!is(')')) { args.push(expr()); if (!maybe(',')) break; } eat(')'); return { k: 'call', n: t.v, args }; }
      return { k: 'id', n: t.v };
    }
    throw new Error(`Line ${t.line}: I did not expect "${t.v || 'the end'}"`);
  };
  const block = (): St[] => { eat('{'); const out: St[] = []; while (!is('}')) out.push(stmt()); eat('}'); return out; };
  const assign = (): St => {
    const line = peek().line;
    if (is('let') || is('const')) { eat(); const n = eat().v; eat('='); return { k: 'let', n, e: expr(), line }; }
    const n = eat().v;
    let idx: Ex | undefined;
    if (maybe('[')) { idx = expr(); eat(']'); }
    const self: Ex = idx ? { k: 'idx', a: { k: 'id', n }, i: idx } : { k: 'id', n };
    const op = eat().v;
    if (op === '++' || op === '--') return { k: 'set', n, i: idx, e: { k: 'bin', op: op[0]!, a: self, b: { k: 'lit', v: 1 } }, line };
    if (op === '=') return { k: 'set', n, i: idx, e: expr(), line };
    if (op.length === 2 && op[1] === '=') return { k: 'set', n, i: idx, e: { k: 'bin', op: op[0]!, a: self, b: expr() }, line };
    throw new Error(`Line ${line}: I expected "="`);
  };
  const stmt = (): St => {
    const line = peek().line;
    if (maybe('if')) { eat('('); const c = expr(); eat(')'); const a = block(); return { k: 'if', c, a, b: maybe('else') ? (is('if') ? [stmt()] : block()) : [], line }; }
    if (maybe('while')) { eat('('); const c = expr(); eat(')'); return { k: 'while', c, body: block(), line }; }
    if (maybe('for')) { eat('('); const init = assign(); eat(';'); const c = expr(); eat(';'); const step = assign(); eat(')'); return { k: 'for', init, loop: { k: 'while', c, body: block(), step, line }, line }; }
    if (maybe('return')) { const e = expr(); eat(';'); return { k: 'return', e, line }; }
    if (maybe('break')) { eat(';'); return { k: 'break', line }; }
    const s = assign();
    eat(';');
    return s;
  };
  const out: St[] = [];
  while (peek().t !== 'end') out.push(stmt());
  return out;
}

const show = (v: MVal): string => (Array.isArray(v) ? `[${v.map(show).join(', ')}]` : v === undefined ? 'nothing' : typeof v === 'string' ? `"${v}"` : String(v));
const CALLS: Record<string, (...a: number[]) => number> = { floor: Math.floor, round: Math.round, abs: Math.abs, max: Math.max, min: Math.min, sqrt: Math.sqrt };

export function runProgram(src: string, input: Record<string, MVal>): ProgramResult {
  const program = parse(src);
  const vars = new Map<string, MVal>(Object.entries(input));
  const trace: TraceStep[] = [];
  let steps = 0;
  const tick = (line: number) => {
    if (++steps > MAX_STEPS) throw new Error('This program never stops');
    if (trace.length < 400) trace.push({ line, vars: Object.fromEntries([...vars].map(([k, v]) => [k, show(v)])) });
  };
  const ev = (e: Ex): MVal => {
    switch (e.k) {
      case 'lit': return e.v;
      case 'list': return e.items.map(ev);
      case 'id': if (!vars.has(e.n)) throw new Error(`Nothing is called ${e.n}`); return vars.get(e.n);
      case 'len': { const a = ev(e.a); return Array.isArray(a) || typeof a === 'string' ? a.length : undefined; }
      case 'idx': { const a = ev(e.a); const n = ev(e.i); return Array.isArray(a) && typeof n === 'number' ? a[n] : undefined; }
      case 'call': { const f = Object.hasOwn(CALLS, e.n) ? CALLS[e.n] : undefined; if (!f) throw new Error(`No function called ${e.n}`); return f(...(e.args.map(ev) as number[])); }
      case 'un': { const a = ev(e.a); return e.op === '-' ? -(a as number) : !a; }
      case 'bin': {
        const a = ev(e.a);
        if (e.op === '&&') return a ? ev(e.b) : a;
        if (e.op === '||') return a ? a : ev(e.b);
        const b = ev(e.b);
        const x = a as number, y = b as number;
        switch (e.op) {
          case '===': return a === b;
          case '!==': return a !== b;
          case '+': return typeof a === 'string' || typeof b === 'string' ? `${a}${b}` : a === undefined || b === undefined ? NaN : x + y;
          case '-': return x - y; case '*': return x * y; case '/': return x / y; case '%': return x % y;
          case '<': return x < y; case '>': return x > y; case '<=': return x <= y; default: return x >= y;
        }
      }
    }
  };
  let answer: MVal;
  type Sig = 'break' | 'return' | undefined;
  const exec = (list: St[]): Sig => {
    for (const s of list) {
      if (s.k === 'for') { exec([s.init]); const g = exec([s.loop]); if (g) return g; continue; }
      if (s.k === 'while') {
        for (;;) {
          const go = ev(s.c);
          tick(s.line);
          if (!go) break;
          const g = exec(s.body);
          if (g === 'return') return g;
          if (g === 'break') break;
          if (s.step) exec([s.step]);
        }
        continue;
      }
      if (s.k === 'if') { const c = ev(s.c); tick(s.line); const g = exec(c ? s.a : s.b); if (g) return g; continue; }
      if (s.k === 'let') vars.set(s.n, ev(s.e));
      else if (s.k === 'set') {
        if (!vars.has(s.n)) throw new Error(`Line ${s.line}: nothing is called ${s.n}`);
        if (s.i) { const a = vars.get(s.n); if (!Array.isArray(a)) throw new Error(`${s.n} is not a list`); const copy = [...a]; copy[ev(s.i) as number] = ev(s.e); vars.set(s.n, copy); }
        else vars.set(s.n, ev(s.e));
      } else if (s.k === 'return') answer = ev(s.e);
      tick(s.line);
      if (s.k === 'return') return 'return';
      if (s.k === 'break') return 'break';
    }
    return undefined;
  };
  exec(program);
  const result = answer === undefined ? 'nothing' : Array.isArray(answer) ? show(answer) : answer;
  return { result, trace, steps };
}
