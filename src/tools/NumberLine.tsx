import { fmt } from '../engine/expr';
import { C, Grip, HUES, seq, Stage, T, Tag, V, type ToolProps } from './kit';

export default function NumberLine(p: ToolProps) {
  const v = V.of(p);
  const lo = v.n('lo'), hi = v.n('hi', 20);
  const X = (n: number) => 22 + ((n - lo) / (hi - lo)) * 316;
  const y = 130;
  const span = hi - lo;
  const step = [0.5, 1, 2, 5, 10, 20, 50, 100, 200].find((s) => span / s <= 11) ?? span / 10;
  const from = Math.ceil(lo / step) * step;
  const pts = v.items('pts');
  return (
    <Stage h={200} mini={p.mini} label={`Number line from ${fmt(lo)} to ${fmt(hi)}. ${pts.filter((q) => q.known('at')).map((q) => `${q.t('T')} at ${fmt(q.n('at'))}`).join(', ')}.`}>
      <line x1={12} x2={348} y1={y} y2={y} stroke={C.ink} strokeWidth={3} strokeLinecap="round" />
      {seq((hi - from) / step + 1).map((i) => { const n = from + i * step; return <g key={i}><line x1={X(n)} x2={X(n)} y1={y - 7} y2={y + 7} stroke={C.ink} strokeWidth={2} /><T x={X(n)} y={y + 24} size={12}>{fmt(n)}</T></g>; })}
      {lo < 0 && hi > 0 && <line x1={X(0)} x2={X(0)} y1={y - 16} y2={y + 10} stroke={C.b} strokeWidth={4} className="cased" />}
      {v.on('mid') && <g><line x1={X((lo + hi) / 2)} x2={X((lo + hi) / 2)} y1={y - 26} y2={y + 6} stroke={C.b} strokeWidth={2.5} strokeDasharray="4 3" /><T x={X((lo + hi) / 2)} y={y - 32} size={12}>halfway</T></g>}
      {v.items('hops').map((h, i) => {
        const a = h.n('a'), b = h.n('b');
        if (!p.out) return <T key={i} x={180} y={30} bold>{`${h.t('T')} → ?`}</T>;
        const up = Math.min(80, 26 + Math.abs(X(b) - X(a)) * 0.35);
        return <g key={i}><path d={`M${X(a)} ${y - 10}Q${(X(a) + X(b)) / 2} ${y - 10 - up * 1.6} ${X(b)} ${y - 12}`} fill="none" stroke={C.c} strokeWidth={4} strokeLinecap="round" className="draw cased" pathLength={1} /><Tag x={Math.max(40, Math.min(320, (X(a) + X(b)) / 2))} y={Math.max(18, y - 14 - up * 0.9)}>{h.t('T')}</Tag></g>;
      })}
      {pts.map((q, i) => {
        const known = q.known('at');
        if (!known && !p.out) return null;
        const n = q.n('at'), x = X(n), below = i % 2 === 1;
        const text = `${q.t('T')}${q.t('T') === fmt(n) ? '' : ` = ${fmt(n)}`}`, half = text.length * 3.6;
        return (
          <g key={i} className={known ? undefined : 'pop'}>
            <circle cx={x} cy={y} r={8} fill={HUES[i % 4]} stroke={C.ink} strokeWidth={2} />
            <T x={Math.max(half + 2, Math.min(358 - half, x))} y={below ? y + 44 + (i > 1 ? 15 : 0) : y - 21 - (i > 1 ? 15 : 0)} size={12} bold>{text}</T>
            <Grip p={p} name={q.bind('at')} x={x} y={y} value={(px) => lo + ((px - 22) / 316) * (hi - lo)} hue={HUES[i % 4]} />
          </g>
        );
      })}
    </Stage>
  );
}
