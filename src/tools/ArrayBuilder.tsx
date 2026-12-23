import { C, Grip, orAsk, seq, Stage, T, V, type ToolProps } from './kit';

export default function ArrayBuilder(p: ToolProps) {
  const v = V.of(p);
  if (v.src('mode') === 'share') {
    const total = v.n('total'), groups = Math.max(1, v.n('groups', 1));
    const each = total / groups, w = Math.min(80, 336 / Math.min(groups, 6)), full = Math.floor(each), part = each - full;
    return (
      <Stage h={236} mini={p.mini} label={`${total} things and ${groups} groups.`}>
        {!p.out && seq(total).map((i) => <circle key={i} cx={28 + (i % 12) * 27} cy={22} r={10} fill={C.a} stroke={C.ink} strokeWidth={2} />)}
        {seq(groups).map((g) => {
          const x = 12 + (g % 6) * w, y = 48 + Math.floor(g / 6) * 82;
          return (
            <g key={g}>
              <rect x={x + 2} y={y} width={w - 4} height={74} rx={12} fill={C.soft} stroke={C.ink} strokeWidth={2} />
              {p.out && seq(full).map((i) => <circle key={i} cx={x + w / 2 + ((i % 3) - 1) * Math.min(16, w / 4)} cy={y + 14 + Math.floor(i / 3) * 15} r={6.5} fill={C.a} stroke={C.ink} className="count" style={{ animationDelay: `${(i * groups + g) * 40}ms` }} />)}
              {p.out && part > 0.001 && <path d={`M${x + w / 2} ${y + 62}v-9a9 9 0 ${part > 0.5 ? 1 : 0} 1 ${9 * Math.sin(part * 2 * Math.PI)} ${9 - 9 * Math.cos(part * 2 * Math.PI)}z`} fill={C.b} stroke={C.ink} />}
            </g>
          );
        })}
        <T x={180} y={230} bold>{p.out ? `Each group gets ${Math.round(each * 1000) / 1000}` : 'Each group gets ?'}</T>
      </Stage>
    );
  }
  const rows = v.n('rows'), cols = v.n('cols'), s = 16, x = 70, y = 16;
  return (
    <Stage h={236} mini={p.mini} label={`${rows} rows with ${cols} dots in each row.`}>
      {seq(rows * cols).map((i) => <circle key={i} cx={x + (i % cols) * s + 8} cy={y + Math.floor(i / cols) * s + 8} r={6} fill={C.a} stroke={C.ink} strokeWidth={1.2} className={p.out && !p.mini ? 'count' : undefined} style={{ animationDelay: `${i * 8}ms` }} />)}
      <T x={180} y={230} bold>{`${rows} rows of ${cols} = ${orAsk(!!p.out, String(rows * cols))}`}</T>
      <Grip p={p} name={v.bind('cols')} x={x + cols * s + 6} y={y + (rows * s) / 2} value={(px) => (px - x - 6) / s} /><Grip p={p} name={v.bind('rows')} x={x + (cols * s) / 2} y={y + rows * s + 6} value={(_, py) => (py - y - 6) / s} hue={C.b} />
    </Stage>
  );
}
