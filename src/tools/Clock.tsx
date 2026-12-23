import { FN } from '../engine/expr';
import { C, Grip, seq, Stage, T, V, type ToolProps } from './kit';

const clock = FN.clock as unknown as (m: number) => string;
export default function Clock(p: ToolProps) {
  const v = V.of(p), a = v.n('a'), b = v.n('b'), end = v.on('fixed') ? undefined : Object.keys(p.claim.vars).find((k) => k !== v.bind('a'));
  const face = (cx: number, m: number, title: string, name: string | undefined, base: number) => {
    const at = (turn: number, r: number) => [cx + r * Math.sin(turn * 2 * Math.PI), 100 - r * Math.cos(turn * 2 * Math.PI)] as const;
    const [hx, hy] = at(m / 720, 36), [mx, my] = at(m / 60, 58);
    return (
      <g>
        <T x={cx} y={16} bold>{title}</T><circle cx={cx} cy={100} r={74} fill={C.paper} stroke={C.ink} strokeWidth={5} />
        {seq(60).map((i) => { const [x1, y1] = at(i / 60, 70), [x2, y2] = at(i / 60, i % 5 ? 67 : 63); return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={C.ink} strokeWidth={i % 5 ? 1 : 2.5} />; })}
        {seq(12).map((i) => { const [x, y] = at((i + 1) / 12, 53); return <T key={i} x={x} y={y + 4} size={12} bold>{i + 1}</T>; })}
        <line x1={cx} y1={100} x2={hx} y2={hy} stroke={C.ink} strokeWidth={7} strokeLinecap="round" /><line x1={cx} y1={100} x2={mx} y2={my} stroke={C.b} strokeWidth={5} strokeLinecap="round" className="cased" /><circle cx={cx} cy={100} r={5} fill={C.ink} />
        <Grip p={p} name={name} x={mx} y={my} value={(x, y) => { let t = (Math.atan2(x - cx, 100 - y) / (2 * Math.PI)) * 60; if (t < 0) t += 60; let to = Math.floor(m / 60) * 60 + t; if (to - m > 30) to -= 60; if (m - to > 30) to += 60; return to - base; }} hue={C.b} r={9} />
        <T x={cx} y={194} size={16} bold>{clock(m)}</T>
      </g>
    );
  };
  return (
    <Stage h={232} mini={p.mini} label={`Two clocks. Start ${clock(a)}. End ${clock(b)}.`}>
      {face(90, a, 'Start', v.bind('a'), 0)}{face(270, b, 'End', end, a)}
      <T x={180} y={224} bold>{p.out ? `The long hand moved ${b - a} minutes` : 'How many minutes?'}</T>
    </Stage>
  );
}
