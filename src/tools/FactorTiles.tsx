import { C, seq, Stage, T, V, type ToolProps } from './kit';

export default function FactorTiles(p: ToolProps) {
  const v = V.of(p), n = v.n('n'), k = Math.max(1, v.n('k', 1)), first = v.has('first') ? v.n('first') : n;
  const tall = k <= 4, rows = Math.ceil(n / k), s = tall ? Math.min(26, 336 / Math.max(rows, 8)) : Math.min(26, 336 / k), left = n % k;
  return (
    <Stage h={206} mini={p.mini} label={`${n} tiles${p.out ? ` in rows of ${k}, with ${left} left over` : ''}.`}>
      <T x={180} y={18} bold>{v.has('first') ? `${first} tiles and ${n - first} tiles` : `${n} tiles`}</T>
      {seq(n).map((i) => {
        const a = Math.floor(i / k), b = i % k, spare = p.out && i >= n - left;
        const [x, y] = p.out ? (tall ? [12 + a * s, 34 + b * s] : [12 + b * s, 40 + a * s]) : [14 + (i % 20) * 16.6, 40 + Math.floor(i / 20) * 20];
        const z = p.out ? s : 16;
        return <rect key={i} x={x} y={y} width={z - 2} height={z - 2} rx={3} fill={spare ? C.b : i < first ? C.a : C.d} stroke={C.ink} strokeWidth={spare ? 2.5 : 1.2} className={p.out && !p.mini ? 'count' : undefined} style={{ animationDelay: `${i * 12}ms` }} />;
      })}
      <T x={180} y={178} bold>{p.out ? `Rows of ${k}: ${Math.floor(n / k)} full, ${left} left over` : 'RUN puts them in rows'}</T>
      {p.out && left > 0 && <T x={180} y={198} size={12}>The odd ones out have a thick edge</T>}
    </Stage>
  );
}
