import { C, seq, Stage, T, V, type ToolProps } from './kit';

export default function MultiplesVenn(p: ToolProps) {
  const v = V.of(p), a = v.n('a', 2), b = v.n('b', 3), hi = a * b;
  const A = seq(hi).map((i) => (i + 1) * a).filter((x) => x <= hi), B = seq(hi).map((i) => (i + 1) * b).filter((x) => x <= hi), both = A.filter((x) => x % b === 0);
  const cell = (list: number[], x: number, w: number, cols: number) => list.slice(0, 12).map((n, i) => <T key={n} x={x + (w / cols) * ((i % cols) + 0.5)} y={74 + Math.floor(i / cols) * 22} size={13} bold>{i === 11 && list.length > 12 ? '…' : n}</T>);
  return (
    <Stage h={226} mini={p.mini} label={`Two circles, the ${a} times table and the ${b} times table.${p.out ? ` Shared: ${both.join(', ')}.` : ''}`}>
      <circle cx={130} cy={112} r={96} fill={C.a} fillOpacity={0.4} stroke={C.ink} strokeWidth={3} /><circle cx={230} cy={112} r={96} fill={C.b} fillOpacity={0.4} stroke={C.ink} strokeWidth={3} />
      <T x={86} y={44} bold>{`${a}s`}</T><T x={274} y={44} bold>{`${b}s`}</T>
      {p.out ? <g className="pop">{cell(A.filter((x) => x % b !== 0), 44, 86, 3)}{cell(B.filter((x) => x % a !== 0), 230, 86, 3)}{both.slice(0, 5).map((n, i) => <T key={n} x={180} y={82 + i * 24} size={i ? 14 : 20} bold>{n}</T>)}</g> : <T x={180} y={118} size={22} bold>?</T>}
      <T x={180} y={222} size={12}>{p.out ? `First shared number: ${both[0]}` : 'RUN fills the circles'}</T>
    </Stage>
  );
}
