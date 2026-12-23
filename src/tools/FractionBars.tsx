import { C, Grip, HUES, seq, Stage, T, V, type ToolProps } from './kit';

export default function FractionBars(p: ToolProps) {
  const v = V.of(p);
  const bars = v.items('bars').filter((b) => !b.on('out') || p.out);
  const all = v.items('bars').length;
  const most = Math.max(1, ...bars.map((b) => b.n('n') / Math.max(1, b.n('d', 1))));
  const W = 270 / Math.max(1, Math.ceil(most - 1e-9));
  return (
    <Stage h={all * 52 + 24} mini={p.mini} label={`Fraction bars. ${bars.map((b) => `${b.t('T')}: ${b.n('n')} of ${b.n('d')} parts`).join('. ')}.`}>
      {bars.map((b, i) => {
        const d = Math.max(1, b.n('d', 1)), n = b.n('n'), y = 10 + i * 52, name = b.bind('n');
        const wholes = Math.max(1, Math.ceil(n / d - 1e-9));
        return (
          <g key={i} className={b.on('out') ? 'pop' : undefined}>
            <T x={8} y={y + 24} anchor="start" size={13} bold>{b.t('T')}</T>
            {seq(d * wholes).map((k) => <rect key={k} x={78 + (k * W) / d} y={y} width={W / d} height={36} fill={k < n ? HUES[i % 4] : C.paper} stroke={C.ink} strokeWidth={d > 24 ? 0.6 : 1.5} />)}
            {seq(wholes).map((k) => <rect key={`w${k}`} x={78 + k * W} y={y} width={W} height={36} fill="none" stroke={C.ink} strokeWidth={3} />)}
            <Grip p={p} name={name} x={78 + (n * W) / d} y={y + 36} value={(px) => ((px - 78) / W) * d} hue={HUES[i % 4]} />
            {!name && !b.on('out') && <Grip p={p} name={b.bind('d')} x={78 + (Math.max(1, n) * W) / d} y={y + 36} value={(px) => (Math.max(1, n) * W) / Math.max(2, px - 78)} hue={HUES[i % 4]} />}
          </g>
        );
      })}
      {!p.out && all > bars.length && <T x={210} y={all * 52 - 10} bold>? RUN to join the parts</T>}
      <line x1={78 + W} x2={78 + W} y1={4} y2={all * 52 + 4} stroke={C.b} strokeWidth={2} strokeDasharray="4 3" /><T x={Math.min(332, 78 + W)} y={all * 52 + 18} size={12}>1 whole</T>
    </Stage>
  );
}
