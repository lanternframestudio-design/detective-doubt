import { C, Grip, orAsk, seq, Stage, T, V, type ToolProps } from './kit';

export default function DecimalGrid(p: ToolProps) {
  const v = V.of(p);
  const a = Math.round(v.n('a') * 100), b = Math.round(v.n('b') * 100);
  if (v.src('mode') === 'times') {
    const s = 19, x = 85, y = 22, ca = a / 10, cb = b / 10;
    return (
      <Stage h={256} mini={p.mini} label={`A 10 by 10 grid. ${ca} columns in one colour, ${cb} rows in another.`}>
        {seq(100).map((i) => { const c = i % 10, r = Math.floor(i / 10), both = c < ca && r < cb; return <rect key={i} x={x + c * s} y={y + r * s} width={s} height={s} fill={both ? (p.out ? C.b : C.d) : c < ca ? C.a : r < cb ? C.c : C.paper} fillOpacity={both ? 1 : 0.55} stroke={C.ink} strokeWidth={0.7} className={both && p.out && !p.mini ? 'count' : undefined} style={{ animationDelay: `${(c + r) * 25}ms` }} />; })}
        <T x={x + (ca * s) / 2} y={16} bold>{String(a / 100)}</T><T x={x - 20} y={y + (cb * s) / 2 + 4} bold>{String(b / 100)}</T>
        <T x={180} y={234} bold>{`Crossed squares: ${orAsk(!!p.out, String(ca * cb))} of 100`}</T>
        <Grip p={p} name={v.bind('a')} x={x + ca * s} y={y} value={(px) => (px - x) / s / 10} hue={C.a} /><Grip p={p} name={v.bind('b')} x={x} y={y + cb * s} value={(_, py) => (py - y) / s / 10} hue={C.c} />
      </Stage>
    );
  }
  const s = 15;
  const one = (x: number, n: number, key: 'a' | 'b', hue: string) => (
    <g>
      {seq(100).map((i) => { const c = Math.floor(i / 10), r = i % 10; return <rect key={i} x={x + c * s} y={12 + r * s} width={s} height={s} fill={i < n ? hue : C.paper} stroke={C.ink} strokeWidth={0.7} />; })}
      {seq(11).map((i) => <line key={i} x1={x + i * s} x2={x + i * s} y1={12} y2={12 + 150} stroke={C.ink} strokeWidth={1.8} />)}
      <T x={x + 75} y={182} bold>{String(n / 100)}</T><T x={x + 75} y={200}>{`${orAsk(!!p.out, String(n))} squares`}</T>
      <Grip p={p} name={v.bind(key)} x={x + (n / 10) * s} y={12} value={(px) => (px - x) / s / 10} hue={hue} />
    </g>
  );
  return <Stage h={208} mini={p.mini} label={`Two 10 by 10 grids. A covers ${a} of 100 squares. B covers ${b}.`}>{one(16, a, 'a', C.a)}{one(194, b, 'b', C.b)}</Stage>;
}
