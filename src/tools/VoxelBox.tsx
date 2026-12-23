import { C, orAsk, seq, Stage, T, V, type ToolProps } from './kit';

/** Only the faces you can see are drawn, so big boxes stay quick. */
function Box({ w, d, h, x, y, s, ghost, anim }: { w: number; d: number; h: number; x: number; y: number; s: number; ghost?: boolean; anim?: boolean }) {
  const q = (i: number, j: number, k: number) => [x + (i - j) * s * 0.866, y + (i + j) * s * 0.5 - k * s] as const;
  const face = (key: string, pts: (readonly [number, number])[], hue: string, i: number) => <polygon key={key} points={pts.map((z) => z.join(',')).join(' ')} fill={ghost ? 'none' : hue} stroke={C.ink} strokeWidth={s < 9 ? 0.6 : 1.2} strokeDasharray={ghost ? '3 3' : undefined} className={anim ? 'count' : undefined} style={anim ? { animationDelay: `${i * 5}ms` } : undefined} />;
  if (ghost) return <g>{face('t', [q(0, 0, h), q(w, 0, h), q(w, d, h), q(0, d, h)], '', 0)}{face('l', [q(0, d, h), q(w, d, h), q(w, d, 0), q(0, d, 0)], '', 0)}{face('r', [q(w, d, h), q(w, 0, h), q(w, 0, 0), q(w, d, 0)], '', 0)}</g>;
  return (
    <g>
      {seq(w * h).map((n) => { const i = n % w, k = Math.floor(n / w); return face(`l${n}`, [q(i, d, k + 1), q(i + 1, d, k + 1), q(i + 1, d, k), q(i, d, k)], C.a, k * w + i); })}
      {seq(d * h).map((n) => { const j = n % d, k = Math.floor(n / d); return face(`r${n}`, [q(w, j, k + 1), q(w, j + 1, k + 1), q(w, j + 1, k), q(w, j, k)], C.c, k * d + j); })}
      {seq(w * d).map((n) => { const i = n % w, j = Math.floor(n / w); return face(`t${n}`, [q(i, j, h), q(i + 1, j, h), q(i + 1, j + 1, h), q(i, j + 1, h)], C.d, w * h + n); })}
    </g>
  );
}
export default function VoxelBox(p: ToolProps) {
  const v = V.of(p), [w, d, h] = [v.n('w'), v.n('d'), v.n('h')], two = v.has('w2'), [w2, d2, h2] = [v.n('w2'), v.n('d2'), v.n('h2')];
  const need = (a: number, b: number, c: number) => ({ w: (a + b) * 0.866, h: (a + b) * 0.5 + c });
  const n1 = need(w, d, h), n2 = two ? need(w2, d2, h2) : n1;
  const s = Math.min(22, two ? 330 / (n1.w + n2.w + 1) : 300 / n1.w, 176 / Math.max(n1.h, n2.h));
  const x1 = two ? 14 + d * s * 0.866 : 180 + ((d - w) * s * 0.866) / 2, base = 190;
  return (
    <Stage h={232} mini={p.mini} label={`A box ${w} wide, ${d} deep and ${h} tall${two ? `, and a new box ${w2} by ${d2} by ${h2}` : ''}.`}>
      <Box w={w} d={d} h={h} x={x1} y={base - (w + d) * s * 0.5} s={s} anim={!two && !!p.out && !p.mini} />
      {two && <Box w={w2} d={d2} h={h2} x={14 + (w + d) * s * 0.866 + 14 + d2 * s * 0.866} y={base - (w2 + d2) * s * 0.5} s={s} ghost={!p.out} anim={!p.mini} />}
      <T x={two ? 80 : 180} y={222} bold>{two ? `${w * d * h} cubes` : `${w * d} in a layer, ${h} ${h === 1 ? 'layer' : 'layers'}: ${orAsk(!!p.out, String(w * d * h))}`}</T>{two && <T x={250} y={222} bold>{`New box: ${orAsk(!!p.out, String(w2 * d2 * h2))} cubes`}</T>}
    </Stage>
  );
}
