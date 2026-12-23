import { SHAPES, shapeFacts } from '../engine/shapes';
import { C, seq, Stage, T, V, type ToolProps } from './kit';

export function ShapePic({ name, turn = 0, cx, cy, size, marks, hue = C.a }: { name: string; turn?: number; cx: number; cy: number; size: number; marks?: boolean; hue?: string }) {
  const pts = SHAPES[name]!, f = shapeFacts(name), n = pts.length;
  const mx = pts.reduce((a, q) => a + q[0], 0) / n, my = pts.reduce((a, q) => a + q[1], 0) / n;
  const far = Math.max(...pts.map((q) => Math.hypot(q[0] - mx, q[1] - my))), k = size / far, a = (turn * Math.PI) / 180;
  const q = pts.map(([x, y]) => { const X = (x - mx) * k, Y = (y - my) * k; return [cx + X * Math.cos(a) - Y * Math.sin(a), cy + X * Math.sin(a) + Y * Math.cos(a)] as const; });
  const groups = [...new Set(f.lengths.map((l) => l.toFixed(3)))];
  return (
    <g>
      <polygon points={q.map((z) => z.join(',')).join(' ')} fill={hue} stroke={C.ink} strokeWidth={3} strokeLinejoin="round" />
      {marks && seq(n).map((i) => {
        const [x1, y1] = q[i]!, [x2, y2] = q[(i + 1) % n]!, [x0, y0] = q[(i + n - 1) % n]!;
        const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, L0 = Math.hypot(x0 - x1, y0 - y1), wx = (x0 - x1) / L0, wy = (y0 - y1) / L0;
        const ticks = groups.indexOf(f.lengths[i]!.toFixed(3)) + 1, sq = Math.abs(f.angles[i]! - 90) < 1e-6;
        return (
          <g key={i} className="pop">
            {seq(ticks).map((t) => { const o = L / 2 + (t - (ticks - 1) / 2) * 5; return <line key={t} x1={x1 + ux * o - uy * 6} y1={y1 + uy * o + ux * 6} x2={x1 + ux * o + uy * 6} y2={y1 + uy * o - ux * 6} stroke={C.ink} strokeWidth={2.5} />; })}
            {sq && <path d={`M${x1 + ux * 13} ${y1 + uy * 13}l${wx * 13} ${wy * 13}L${x1 + wx * 13} ${y1 + wy * 13}`} fill="none" stroke={C.b} strokeWidth={3} className="cased" />}
          </g>
        );
      })}
    </g>
  );
}
export default function ShapeSorter(p: ToolProps) {
  const v = V.of(p);
  const name = String(v.val('s')), f = shapeFacts(name), key = v.bind('s');
  const def = key ? p.claim.vars[key] : undefined, all = def && 'o' in def ? def.o.map(String) : [];
  return (
    <Stage h={256} mini={p.mini} label={`Shape: ${name}, turned ${v.n('turn')} degrees.`}>
      <ShapePic name={name} turn={v.n('turn')} cx={110} cy={98} size={78} marks={!!p.out} />
      <g><rect x={216} y={18} width={134} height={150} rx={10} fill={C.paper} stroke={C.ink} strokeWidth={2} /><T x={283} y={40} bold>{name}</T>
        {[['Sides', f.sides], ['Equal sides', f.equalSides ? 'all' : 'no'], ['Square corners', f.rightAngles], ['Corners add to', `${f.angleSum}°`]].map(([a, b], i) => <T key={i} x={226} y={66 + i * 26} anchor="start" size={12}>{`${a}: ${p.out ? b : '?'}`}</T>)}</g>
      {all.map((s, i) => {
        const x = 24 + i * (330 / all.length), on = s === name;
        return <g key={s} className={p.set ? 'tap' : undefined} onClick={() => { if (key) p.set?.(key, s); }}><rect x={x - 16} y={204} width={34} height={42} rx={8} fill={on ? C.soft : C.paper} stroke={C.ink} strokeWidth={on ? 3 : 1} /><ShapePic name={s} cx={x + 1} cy={225} size={13} hue={on ? C.a : C.c} /></g>;
      })}
    </Stage>
  );
}
