import { pretty, run } from '../engine/expr';
import { C, HUES, Stage, T, V, type ToolProps } from './kit';

/** Works a sum out one step at a time by swapping the deepest ready part for its value. */
export function traceSteps(source: string, scope: Record<string, unknown>): string[] {
  const num = (n: number) => (n < 0 ? `(${n})` : String(n));
  let now = source.replace(/\b([a-z])\b(?!\()/g, (m, k: string) => (Object.hasOwn(scope, k) ? num(Number(scope[k])) : m));
  const N = '\\(?-?\\d+(?:\\.\\d+)?(?:e-?\\d+)?\\)?', plain = '\\d+(?:\\.\\d+)?(?:e-?\\d+)?', out = [now];
  const solve = (s: string) => num(Math.round(Number(run(s, {})) * 1e9) / 1e9);
  for (let i = 0; i < 12; i++) {
    let next = now;
    const inner = /(sqrt)?\(([^()]*[-+*/^][^()]*)\)/.exec(now);
    const body = inner && !/^-[\d.e]+$/.test(inner[2]!) ? inner[2]! : null;
    const step = (s: string): string => {
      for (const op of ['\\^', '[*/]', '[-+]']) { const m = new RegExp(`(${op === '\\^' ? `\\(-${plain}\\)|${plain}` : N}) ?(${op}) ?(\\(-${plain}\\)|${plain})`).exec(s); if (m) return s.slice(0, m.index) + solve(m[0]) + s.slice(m.index + m[0].length); }
      return s;
    };
    if (body !== null) { const done = step(body); next = now.slice(0, inner!.index) + (/^\(?-?[\d.e-]+\)?$/.test(done) ? (inner![1] ? `sqrt(${done})` : done) : `${inner![1] ?? ''}(${done})`) + now.slice(inner!.index + inner![0].length); }
    else if (/sqrt\(([\d.]+)\)/.test(now)) next = now.replace(/sqrt\(([\d.]+)\)/, (m) => solve(m));
    else next = step(now);
    if (next === now) break;
    out.push((now = next));
  }
  return out;
}
export default function CalculatorTrace(p: ToolProps) {
  const v = V.of(p), src = v.src('e'), steps = traceSteps(src, v.scope), shown = p.out ? steps : steps.slice(0, 1);
  const rows = Math.max(4, Math.min(7, steps.length));
  const show = (s: string) => { try { return pretty(s); } catch { return s; } };
  return (
    <Stage h={54 + rows * 32} mini={p.mini} label={`Calculator. ${show(steps[0]!)}${p.out ? `. It works out to ${show(steps.at(-1)!)}` : ''}.`}>
      <rect x={20} y={6} width={320} height={42 + rows * 32} rx={16} fill={C.ink} /><rect x={32} y={18} width={296} height={18 + rows * 32} rx={8} fill={C.soft} />
      <T x={44} y={40} anchor="start" size={13}>{pretty(src)}</T>
      {shown.map((s, i) => <g key={i} className={i ? 'pop' : undefined} style={{ animationDelay: `${i * 260}ms` }}><T x={314} y={62 + i * 30} anchor="end" size={17} bold fill={i === steps.length - 1 && p.out ? 'var(--ink)' : C.ink}>{`${i ? '= ' : ''}${show(s)}`}</T>{i > 0 && <circle cx={48} cy={57 + i * 30} r={8} fill={HUES[i % 4]} stroke={C.ink} />}{i > 0 && <T x={48} y={61 + i * 30} size={11} bold>{i}</T>}</g>)}
      {!p.out && <T x={180} y={106} size={13}>RUN shows each step</T>}
    </Stage>
  );
}
