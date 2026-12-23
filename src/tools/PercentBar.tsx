import { fmt } from '../engine/expr';
import { C, HUES, Stage, T, V, type ToolProps } from './kit';

export default function PercentBar(p: ToolProps) {
  const v = V.of(p), bars = v.items('bars'), top = Math.max(1, ...bars.filter((b) => b.known('v') || p.out).map((b) => b.n('v')), ...bars.map((b) => b.n('v')).slice(0, 1).map((n) => n * 2));
  return (
    <Stage h={bars.length * 58 + 16} mini={p.mini} label={`Bars. ${bars.map((b) => `${b.t('T')}: ${b.known('v') || p.out ? fmt(b.n('v')) : 'unknown'}`).join('. ')}.`}>
      {bars.map((b, i) => {
        const show = b.known('v') || !!p.out, n = b.n('v'), y = 10 + i * 58, prev = i ? bars[i - 1]!.n('v') : n, ch = prev ? ((n - prev) / prev) * 100 : 0;
        return (
          <g key={i}>
            <T x={10} y={y + 14} anchor="start" size={13} bold>{b.t('T')}</T>
            {show ? <rect x={10} y={y + 20} width={Math.max(2, (270 * n) / top)} height={24} fill={HUES[i % 4]} stroke={C.ink} strokeWidth={2} className={b.known('v') ? undefined : 'growx'} /> : <rect x={10} y={y + 20} width={270} height={24} fill="none" stroke={C.ink} strokeWidth={2} strokeDasharray="6 5" />}
            <T x={290} y={y + 37} anchor="start" bold>{show ? fmt(Math.round(n * 100) / 100) : '?'}</T>
            {i > 0 && p.out && <T x={280} y={y + 14} size={12} anchor="end">{`${ch >= 0 ? 'up' : 'down'} ${fmt(Math.round(Math.abs(ch) * 100) / 100)}%`}</T>}
          </g>
        );
      })}
    </Stage>
  );
}
