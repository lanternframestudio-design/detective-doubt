import { fmt } from '../engine/expr';
import { C, orAsk, seq, Stage, T, V, type ToolProps } from './kit';

const Flat = ({ x, y, s, n, hue }: { x: number; y: number; s: number; n: 10 | 100; hue: string }) => (
  <g><rect x={x} y={y} width={n === 100 ? s * 10 : s} height={s * 10} fill={hue} stroke={C.ink} strokeWidth={1} />{seq(9).map((i) => <path key={i} d={`M${x} ${y + (i + 1) * s}h${n === 100 ? s * 10 : s}${n === 100 ? `M${x + (i + 1) * s} ${y}v${s * 10}` : ''}`} stroke={C.paper} strokeWidth={0.5} />)}</g>
);
/** Click a block in the first number to take it away. The dials add blocks. */
export default function BaseTenBlocks(p: ToolProps) {
  const v = V.of(p);
  const nums = v.items('nums').filter((q) => !q.on('out') || p.out);
  const big = nums.some((q) => q.n('v') >= 100);
  const rowH = big ? 150 : 74;
  const total = v.items('nums').length;
  return (
    <Stage h={total * rowH + 10} mini={p.mini} label={`Base ten blocks. ${nums.map((q) => `${q.t('T')} ${fmt(q.n('v'))}`).join('. ')}.`}>
      {nums.map((q, i) => {
        const n = q.n('v'), y = 10 + i * rowH, th = Math.floor(n / 1000), hu = Math.floor(n / 100) % 10, te = Math.floor(n / 10) % 10, on = n % 10;
        const name = q.bind('v'), s = big ? 4 : 5;
        const take = (by: number) => { if (name && p.set) { const d = p.claim.vars[name]!; const next = n - by; if (Array.isArray(d) && next >= d[0]) p.set(name, next); } };
        return (
          <g key={i} className={q.on('out') ? 'pop' : undefined}>
            <T x={6} y={y + 14} anchor="start" size={13} bold>{q.t('T')}</T>
            <T x={6} y={y + 34} anchor="start" size={16} bold>{orAsk(big ? true : q.known('v') || !!p.out, fmt(n))}</T>
            {seq(th).map((k) => <g key={`t${k}`}><rect x={78 + k * 34} y={y} width={26} height={26} rx={3} fill={C.d} stroke={C.ink} /><T x={91 + k * 34} y={y + 17} size={9} fill={C.paper} bold>1000</T></g>)}
            {seq(hu).map((k) => <Flat key={`h${k}`} x={78 + (k % 5) * 44} y={y + (th ? 32 : 0) + Math.floor(k / 5) * 44} s={4} n={100} hue={C.c} />)}
            {seq(te).map((k) => <g key={`r${k}`} onClick={() => take(10)}><Flat x={(big ? 304 : 78) + k * (big ? 6 : 13)} y={y + (big ? 32 : 0)} s={s} n={10} hue={C.a} /></g>)}
            {seq(on).map((k) => <rect key={`o${k}`} x={(big ? 304 : 224) + (k % 5) * 11} y={y + (big ? 84 : 6) + Math.floor(k / 5) * 11} width={9} height={9} fill={C.b} stroke={C.ink} onClick={() => take(1)} />)}
          </g>
        );
      })}
      {nums.length < total && <T x={180} y={total * rowH - 24} bold>? RUN to see what is left</T>}
    </Stage>
  );
}
