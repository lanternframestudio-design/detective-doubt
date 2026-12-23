import { useId } from 'react';
import { fmt } from '../engine/expr';
import { C, Grip, HUES, seq, Stage, T, Tag, V, type ToolProps } from './kit';

const nice = (span: number) => [0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 20, 30, 45, 50, 100, 200, 500].find((k) => span / k <= 8) ?? span / 6;
export default function FunctionGraph(p: ToolProps) {
  const v = V.of(p), id = useId(), show = !!p.out;
  const [x0, x1, y0, y1] = [v.n('x0'), v.n('x1', 1), v.n('y0'), v.n('y1', 1)];
  const X = (n: number) => 34 + ((n - x0) / (x1 - x0)) * 316, Y = (n: number) => 200 - ((n - y0) / (y1 - y0)) * 190;
  const curves = v.items('curves').map((c) => ({ f: c.fn('yF'), t: c.t('T') }));
  const N = p.mini ? 60 : 160;
  const path = (f: (x: number) => number) => {
    let d = '', pen = false;
    for (let i = 0; i <= N; i++) { const x = x0 + ((x1 - x0) * i) / N, y = f(x); if (!Number.isFinite(y) || y > y1 + (y1 - y0) * 3 || y < y0 - (y1 - y0) * 3) { pen = false; continue; } d += `${pen ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`; pen = true; }
    return d;
  };
  const sx = nice(x1 - x0), sy = nice(y1 - y0), f0 = curves[0]!.f;
  const marks = (['at', 'at2', 'at3'] as const).filter((k) => v.has(k) && (v.known(k) || show)).map((k, i) => ({ k, x: v.n(k), y: f0(v.n(k)), hue: HUES[(i + 1) % 4]! }));
  const g = curves[1]?.f ?? (() => 0);
  const hits: number[] = [];
  if (v.on('cross') && show) for (let i = 0; i < 1600; i++) { const a = x0 + ((x1 - x0) * i) / 1600, b = x0 + ((x1 - x0) * (i + 1)) / 1600, da = f0(a) - g(a), db = f0(b) - g(b), m = (a + b) / 2; if (Math.abs(da) < 1e-9) hits.push(a); else if (da * db < 0) hits.push(m); }
  const bx = Math.max(x0, Math.min(x1, 0)), by = Math.max(y0, Math.min(y1, 0));
  return (
    <Stage h={238} mini={p.mini} label={`Graph of ${curves.map((c) => c.t).join(' and ')}.${marks.map((m) => ` Marked at x = ${fmt(m.x)}.`).join('')}`}>
      <defs><clipPath id={id}><rect x={34} y={10} width={316} height={190} /></clipPath></defs>
      <rect x={34} y={10} width={316} height={190} fill={C.paper} />
      {seq((x1 - Math.ceil(x0 / sx) * sx) / sx + 1).map((i) => { const n = Math.ceil(x0 / sx) * sx + i * sx; return <g key={i}><line x1={X(n)} x2={X(n)} y1={10} y2={200} stroke={C.grid} /><T x={X(n)} y={214} size={11}>{fmt(Math.round(n * 100) / 100)}</T></g>; })}
      {seq((y1 - Math.ceil(y0 / sy) * sy) / sy + 1).map((i) => { const n = Math.ceil(y0 / sy) * sy + i * sy; return <g key={i}><line x1={34} x2={350} y1={Y(n)} y2={Y(n)} stroke={C.grid} /><T x={30} y={Y(n) + 4} size={11} anchor="end">{fmt(Math.round(n * 100) / 100)}</T></g>; })}
      <path d={`M${X(bx)} 10V200M34 ${Y(by)}H350`} stroke={C.ink} strokeWidth={2} />
      <g clipPath={`url(#${id})`}>{curves.map((c, i) => <path key={i} d={path(c.f)} className="cased" fill="none" stroke={HUES[i % 4]} strokeWidth={4} strokeLinejoin="round" />)}
        {marks.map((m, i) => <line key={i} x1={X(m.x)} x2={X(m.x)} y1={Y(by)} y2={Y(m.y)} stroke={m.hue} strokeWidth={3} strokeDasharray="5 4" />)}</g>
      {curves.map((c, i) => <g key={i}><rect x={40 + i * 160} y={222} width={14} height={8} fill={HUES[i % 4]} stroke={C.ink} strokeWidth={1} /><T x={58 + i * 160} y={231} anchor="start" size={12} bold>{c.t}</T></g>)}
      {marks.map((m, i) => { const inside = m.y >= y0 && m.y <= y1, cy = inside ? Y(m.y) : m.y > y1 ? 12 : 198; return <g key={m.k}><circle cx={X(m.x)} cy={cy} r={6} fill={m.hue} stroke={C.ink} strokeWidth={2} />{show && <Tag x={Math.max(70, Math.min(310, X(m.x)))} y={Math.max(24, Math.min(190, cy - 12 - (marks.slice(0, i).some((o) => Math.abs(X(o.x) - X(m.x)) < 84 && Math.abs(Y(o.y) - cy) < 40) ? (i % 3) * 20 : 0)))} size={11}>{`(${fmt(Math.round(m.x * 1000) / 1000)}, ${fmt(Math.round(m.y * 1000) / 1000)})`}</Tag>}<Grip p={p} name={v.bind(m.k)} x={X(m.x)} y={Y(by)} value={(px) => x0 + ((px - 34) / 316) * (x1 - x0)} hue={m.hue} r={9} /></g>; })}
      {hits.map((h, i) => <circle key={i} cx={X(h)} cy={Y(f0(h))} r={8} fill={C.b} stroke={C.ink} strokeWidth={2.5} className="pop" />)}
      {v.on('cross') && show && !hits.length && <Tag x={192} y={110}>They never meet</Tag>}
      {v.on('cross') && v.has('cross') && curves[1] && <Grip p={p} name={Object.keys(p.claim.vars)[0]} x={344} y={Y(g(x1))} value={(_, py) => y0 + ((200 - py) / 190) * (y1 - y0)} hue={C.b} r={9} />}
    </Stage>
  );
}
