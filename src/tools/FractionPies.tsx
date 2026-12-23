import { C, Grip, HUES, seq, Stage, T, V, type ToolProps } from './kit';

const at = (cx: number, cy: number, r: number, turn: number) => [cx + r * Math.sin(turn * 2 * Math.PI), cy - r * Math.cos(turn * 2 * Math.PI)] as const;
export default function FractionPies(p: ToolProps) {
  const v = V.of(p);
  const pies = v.items('pies');
  const top = Math.max(...pies.map((q) => { const d = q.bind('whole') && p.claim.vars[q.bind('whole')!]; return d ? Number('o' in d ? Math.max(...d.o.map(Number)) : Array.isArray(d) ? d[1] : 1) : q.n('whole', 1); }));
  return (
    <Stage h={210} mini={p.mini} label={`Pies. ${pies.map((q) => `${q.t('T')}, whole pie has ${q.n('whole')}`).join('. ')}.`}>
      {pies.map((q, i) => {
        const cx = pies.length === 1 ? 180 : 95 + i * 170, cy = 92, whole = q.n('whole', 1), n = q.n('n'), d = q.n('d', 1);
        const r = 26 + 54 * Math.sqrt(whole / top);
        const dots = whole <= 60 ? seq(whole) : [];
        return (
          <g key={i}>
            <circle cx={cx} cy={cy} r={r} fill={C.paper} stroke={C.ink} strokeWidth={3} />
            {seq(d).map((k) => { const [x1, y1] = at(cx, cy, r, k / d), [x2, y2] = at(cx, cy, r, (k + 1) / d); return <path key={k} d={`M${cx} ${cy}L${x1} ${y1}A${r} ${r} 0 ${1 / d > 0.5 ? 1 : 0} 1 ${x2} ${y2}z`} fill={k < n ? HUES[i % 4] : 'transparent'} stroke={C.ink} strokeWidth={2} />; })}
            {dots.map((k) => { const [x, y] = at(cx, cy, r * (whole > 14 && k % 2 ? 0.5 : 0.78), (k + 0.5) / whole); return <circle key={k} cx={x} cy={y} r={3} fill={C.ink} />; })}
            <T x={cx} y={188} bold>{q.t('T')}</T>
            <T x={cx} y={205} size={13}>{`= ${p.out ? Math.round((whole * n * 100) / d) / 100 : '?'}`}</T>
            <Grip p={p} name={q.bind('whole')} x={cx + r} y={cy} value={(px) => ((Math.max(26, px - cx) - 26) / 54) ** 2 * top} />
          </g>
        );
      })}
    </Stage>
  );
}
