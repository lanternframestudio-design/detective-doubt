import { C, HUES, seq, Stage, T, V, type ToolProps } from './kit';

export default function PercentGrid(p: ToolProps) {
  const v = V.of(p);
  const parts = v.items('parts');
  const shown = parts.filter((q) => q.known('p') || p.out);
  let at = 0;
  const bands = shown.map((q, i) => { const from = at; at += q.n('p'); return { from, to: at, hue: HUES[(i * 2 + (i ? 1 : 0)) % 4]!, t: q.t('T'), n: q.n('p') }; });
  const s = 18, x = 16, y = 14;
  const name = parts[0]?.bind('p');
  return (
    <Stage h={216} mini={p.mini} label={`A 10 by 10 grid. ${bands.map((b) => `${b.t}: ${Math.round(b.n * 100) / 100} of 100`).join('. ')}.`}>
      {seq(100).map((i) => {
        const b = bands.find((k) => i + 0.5 > k.from && i + 0.5 < k.to + 0.0001);
        return <rect key={i} x={x + (i % 10) * s} y={y + Math.floor(i / 10) * s} width={s} height={s} fill={b?.hue ?? C.paper} stroke={C.ink} strokeWidth={0.8} className={name && p.set ? 'tap' : undefined} onClick={() => { if (name && p.set) { const d = p.claim.vars[name]!; if (Array.isArray(d)) p.set(name, Math.max(d[0], Math.min(d[1], Math.round((i + 1) / d[2]) * d[2]))); } }} />;
      })}
      {bands.map((b, i) => <g key={i} className={i ? 'pop' : undefined}><rect x={214} y={26 + i * 46} width={18} height={18} fill={b.hue} stroke={C.ink} /><T x={240} y={36 + i * 46} anchor="start" size={13} bold>{b.t}</T><T x={240} y={52 + i * 46} anchor="start" size={13}>{`${Math.round(b.n * 100) / 100} squares`}</T></g>)}
      {p.out && bands.length > 1 && <T x={214} y={140} anchor="start" size={13} bold>{`Left: ${Math.round((100 - at) * 100) / 100}`}</T>}
      {shown.length < parts.length && <T x={214} y={88} anchor="start" bold>next cut: ?</T>}
      {v.has('T') && <T x={106} y={210} size={12}>{v.t('T')}</T>}
    </Stage>
  );
}
