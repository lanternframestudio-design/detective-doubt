import { fmt } from '../engine/expr';
import { C, Grip, orAsk, seq, Stage, T, Tag, V, type ToolProps } from './kit';

export default function CoordinateGrid(p: ToolProps) {
  const v = V.of(p), show = !!p.out;
  if (v.has('path')) {
    const pts = v.items('path').map((q) => [q.n('x'), q.n('y')] as const), x1 = v.n('x1', 1), y1 = v.n('y1', 1);
    const X = (n: number) => 50 + (n / x1) * 296, Y = (n: number) => 196 - (n / y1) * 180;
    const d = pts.map((q, i) => `${i ? 'L' : 'M'}${X(q[0])} ${Y(q[1])}`).join('');
    const last = pts.at(-1)!, far = Math.max(...pts.map((q) => q[1]));
    const total = pts.slice(1).reduce((n, q, i) => n + Math.abs(q[1] - pts[i]![1]), 0);
    const name = Object.keys(p.claim.vars)[0];
    return (
      <Stage h={240} mini={p.mini} label={`A trip graph. The furthest point is ${fmt(far)} km.`}>
        <path d="M50 10V196H350" fill="none" stroke={C.ink} strokeWidth={3} />
        {seq(5).map((i) => <g key={i}><line x1={50} x2={346} y1={Y((y1 / 4) * i)} y2={Y((y1 / 4) * i)} stroke={C.grid} /><T x={44} y={Y((y1 / 4) * i) + 4} anchor="end" size={11}>{fmt(Math.round((y1 / 4) * i))}</T></g>)}
        {seq(Math.floor(x1) + 1).map((i) => <T key={i} x={X(i)} y={212} size={11}>{i}</T>)}
        <T x={200} y={232} size={12} bold>{v.t('xT')}</T><T x={56} y={14} anchor="start" size={12} bold>{v.t('yT')}</T>
        <path d={d} fill="none" className="cased" stroke={C.a} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
        {pts.map((q, i) => <circle key={i} cx={X(q[0])} cy={Y(q[1])} r={6} fill={C.b} stroke={C.ink} strokeWidth={2} />)}
        {show && <g><line x1={X(0)} y1={Y(0)} x2={X(last[0])} y2={Y(Math.min(y1, total))} stroke={C.c} strokeWidth={3} strokeDasharray="7 5" className="pop" /><Tag x={230} y={36} size={12}>{`${fmt(total)} km in ${fmt(Math.round(last[0] * 100) / 100)} h`}</Tag></g>}
        <Grip p={p} name={name} x={X(last[0])} y={Y(last[1])} value={(px) => { const t = ((px - 50) / 296) * x1; const prev = pts.at(-2)!; return last[1] > prev[1] ? Number(p.vars[name!]) : far / Math.max(0.1, t - prev[0]); }} />
      </Stage>
    );
  }
  const lo = v.n('lo', -5), hi = v.n('hi', 5), s = 210 / (hi - lo), x0 = 75, y0 = 8;
  const X = (n: number) => x0 + (n - lo) * s, Y = (n: number) => y0 + (hi - n) * s;
  const pts = v.items('pts'), m = v.n('m'), c = v.n('c');
  const ends = (() => { const q: [number, number][] = [[lo, m * lo + c], [hi, m * hi + c]]; return q; })();
  return (
    <Stage h={244} mini={p.mini} label={v.has('m') ? `The line y = ${m}x + ${c} on a grid.` : `A grid with points ${pts.map((q) => `${q.t('T')} at ${q.n('x')}, ${q.n('y')}`).join('; ')}.`}>
      <defs><clipPath id="plot"><rect x={x0} y={y0} width={210} height={210} /></clipPath></defs>
      <rect x={x0} y={y0} width={210} height={210} fill={C.paper} />
      {seq(hi - lo + 1).map((i) => <g key={i} stroke={C.grid}><line x1={X(lo + i)} x2={X(lo + i)} y1={y0} y2={y0 + 210} /><line x1={x0} x2={x0 + 210} y1={Y(lo + i)} y2={Y(lo + i)} /></g>)}
      <path d={`M${X(0)} ${y0}V${y0 + 210}M${x0} ${Y(0)}H${x0 + 210}`} stroke={C.ink} strokeWidth={2.5} />
      {seq(hi - lo + 1).filter((i) => (lo + i) % 2 === 0).map((i) => <g key={i}><T x={X(lo + i)} y={Math.min(y0 + 226, Y(0) + 15)} size={11}>{lo + i}</T>{lo + i !== 0 && <T x={X(0) - 8} y={Y(lo + i) + 4} size={11} anchor="end">{lo + i}</T>}</g>)}
      {v.has('m') && <g><path clipPath="url(#plot)" d={`M${X(ends[0]![0])} ${Y(ends[0]![1])}L${X(ends[1]![0])} ${Y(ends[1]![1])}`} className="cased" stroke={C.a} strokeWidth={5} strokeLinecap="round" />
        {show && v.has('mark') && <g className="pop"><circle cx={X(0)} cy={Y(v.n('mark'))} r={9} fill={C.b} stroke={C.ink} strokeWidth={2} /><Tag x={X(0) + 52} y={Y(v.n('mark')) - 6}>{`y = ${fmt(v.n('mark'))}`}</Tag></g>}
        {show && v.has('stair') && <path clipPath="url(#plot)" className="draw cased" pathLength={1} d={seq(5).map((i) => { const q = i - 2; return `M${X(q)} ${Y(m * q + c)}h${s}v${-m * s}`; }).join('')} fill="none" stroke={C.b} strokeWidth={4} />}
        <Grip p={p} name={v.bind('c')} x={X(0)} y={Y(c)} value={(_, py) => hi - (py - y0) / s} hue={C.d} /><Grip p={p} name={v.bind('m')} x={X(1)} y={Y(Math.max(lo, Math.min(hi, m + c)))} value={(_, py) => hi - (py - y0) / s - c} hue={C.a} />
        <T x={326} y={30} size={12} bold>{`y = ${fmt(m)}x`}</T><T x={326} y={46} size={12} bold>{`${c < 0 ? '−' : '+'} ${Math.abs(c)}`}</T></g>}
      {pts.length > 0 && <g>
        {v.on('join') && <path d={pts.map((q, i) => `${i ? 'L' : 'M'}${X(q.n('x'))} ${Y(q.n('y'))}`).join('')} className="cased" stroke={C.a} strokeWidth={5} fill="none" />}
        {show && pts.length > 1 && <g className="pop"><path d={`M${X(pts[0]!.n('x'))} ${Y(pts[0]!.n('y'))}H${X(pts.at(-1)!.n('x'))}V${Y(pts.at(-1)!.n('y'))}`} fill="none" stroke={C.b} strokeWidth={3} strokeDasharray="6 4" /><T x={34} y={60} size={12} bold>{`up ${fmt(pts.at(-1)!.n('y') - pts[0]!.n('y'))}`}</T><T x={34} y={78} size={12} bold>{`across ${fmt(pts.at(-1)!.n('x') - pts[0]!.n('x'))}`}</T></g>}
        {pts.map((q, i) => <g key={i}><circle cx={X(q.n('x'))} cy={Y(q.n('y'))} r={8} fill={C.c} stroke={C.ink} strokeWidth={2} /><T x={X(q.n('x')) + 14} y={Y(q.n('y')) - 8} bold>{q.t('T')}</T></g>)}
        {Object.hasOwn(p.claim.vars, 'dx') && <g><Grip p={p} name="dx" x={X(pts[1]!.n('x'))} y={Y(pts[0]!.n('y'))} value={(px) => lo + (px - x0) / s - pts[0]!.n('x')} /><Grip p={p} name="dy" x={X(pts[1]!.n('x'))} y={Y(pts[1]!.n('y'))} value={(_, py) => hi - (py - y0) / s - pts[0]!.n('y')} hue={C.c} /></g>}
      </g>}
      {!show && <T x={326} y={210} size={12}>{`Answer: ${orAsk(false, '')}`}</T>}
    </Stage>
  );
}
