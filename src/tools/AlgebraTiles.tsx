import { fmt } from '../engine/expr';
import { C, Grip, HUES, orAsk, seq, Stage, T, V, type ToolProps } from './kit';

export default function AlgebraTiles(p: ToolProps) {
  const v = V.of(p);
  const strips = v.strips('strips');
  if (strips.length) {
    const len = (s: V[]) => s.reduce((n, q) => n + q.n('v') * q.n('times', 1), 0);
    const top = Math.max(10, ...strips.map(len)), k = 330 / top;
    return (
      <Stage h={strips.length * 62 + 30} mini={p.mini} label={`Tile strips. ${strips.map((s, i) => `Strip ${i + 1}: ${s.map((q) => `${q.n('times', 1)} of ${q.t('T')}`).join(' and ')}`).join('. ')}.`}>
        {strips.map((s, i) => {
          let x = 14;
          return (
            <g key={i}>
              {s.flatMap((q, j) => seq(q.n('times', 1)).map((m) => {
                const w = Math.max(q.n('v') * k, 0), at = x; x += w;
                return <g key={`${j}-${m}`}><rect x={at} y={12 + i * 62} width={Math.max(w, 1.5)} height={30} fill={q.t('T') === '1' ? C.b : C.a} stroke={C.ink} strokeWidth={1.5} />{w > 12 && <T x={at + w / 2} y={32 + i * 62} size={13} bold>{q.t('T')}</T>}</g>;
              }))}
              <T x={14} y={58 + i * 62} anchor="start" size={13} bold>{`Length ${orAsk(!!p.out, fmt(len(s)))}`}</T>
            </g>
          );
        })}
        <Grip p={p} name={strips[0]?.[0]?.bind('v')} x={14 + strips[0]![0]!.n('v') * k} y={12} value={(px) => (px - 14) / k} />
      </Stage>
    );
  }
  const across = v.items('across'), down = v.items('down'), bite = v.n('bite');
  const W = across.reduce((n, q) => n + q.n('v'), 0), H = down.reduce((n, q) => n + q.n('v'), 0);
  const s = Math.min(280 / Math.max(W, 6), 190 / Math.max(H, 5)), x0 = 44, y0 = 28;
  const claimed = v.strings('claimT');
  let y = y0;
  return (
    <Stage h={256} mini={p.mini} label={`Area model. Across: ${across.map((q) => q.t('T')).join(' plus ')}. Down: ${down.map((q) => q.t('T')).join(' plus ')}.`}>
      {down.map((r, j) => {
        const h = r.n('v') * s, yy = y; y += h;
        let x = x0;
        return (
          <g key={j}>
            {h > 0 && <T x={x0 - 14} y={yy + h / 2 + 5} bold>{r.t('T')}</T>}
            {across.map((c, i) => {
              const w = c.n('v') * s, xx = x; x += w;
              const missed = p.out && claimed.length > 0 && !claimed.includes(`${j},${i}`);
              return w > 0 && h > 0 ? (
                <g key={i} className={missed ? 'pulse' : undefined}>
                  <rect x={xx} y={yy} width={w} height={h} fill={HUES[(i + j * 2) % 4]} fillOpacity={0.85} stroke={C.ink} strokeWidth={missed ? 4 : 2} strokeDasharray={missed ? '7 4' : undefined} />
                  {j === 0 && <T x={xx + w / 2} y={y0 - 9} bold>{c.t('T')}</T>}
                  {w > 24 && h > 15 && <T x={xx + w / 2} y={yy + h / 2 + 5} size={13} bold>{p.out ? fmt(c.n('v') * r.n('v')) : `${r.t('T')} × ${c.t('T')}`}</T>}
                  {missed && w > 48 && h > 36 && <T x={xx + w / 2} y={yy + h / 2 + 20} size={11}>left out!</T>}
                </g>
              ) : null;
            })}
          </g>
        );
      })}
      {bite > 0 && <g><rect x={x0} y={y0} width={bite * s} height={bite * s} fill={C.paper} stroke={C.ink} strokeWidth={2.5} strokeDasharray="6 4" /><T x={x0 + (bite * s) / 2} y={y0 + (bite * s) / 2 + 4} size={12} bold>{`− ${bite}²`}</T></g>}
      <T x={180} y={248} bold>{`Total area = ${orAsk(!!p.out, fmt(W * H - bite * bite))}`}</T>
      <Grip p={p} name={across[0]?.bind('v')} x={x0 + across[0]!.n('v') * s} y={y0} value={(px) => (px - x0) / s} />
      {down[0]?.bind('v') !== across[0]?.bind('v') && <Grip p={p} name={down[0]?.bind('v')} x={x0} y={y0 + down[0]!.n('v') * s} value={(_, py) => (py - y0) / s} hue={C.b} />}
    </Stage>
  );
}
