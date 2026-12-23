import { fmt } from '../engine/expr';
import { C, HUES, Stage, T, V, type ToolProps } from './kit';

export default function RatioTable(p: ToolProps) {
  const v = V.of(p), rows = v.rows('rows'), heads = v.has('headT') ? v.strings('headT').map((h) => h.replace(/\{(\w+)\}/g, (_, k: string) => String(p.params[k] ?? k))) : [];
  const cols = rows[0]?.length ?? 2, w = 220 / cols;
  const step = (name: string | undefined, by: number) => { if (!name || !p.set) return; const d = p.claim.vars[name]!; if (Array.isArray(d)) p.set(name, Math.max(d[0], Math.min(d[1], Number(p.vars[name]) + by * d[2]))); };
  const top = Math.max(1, ...rows.flatMap((r) => r.map((c) => (c.known || p.out ? Math.abs(c.v) : 0))));
  return (
    <Stage h={60 + rows.length * 74} mini={p.mini} label={`A ratio table. ${rows.map((r, i) => `Row ${i + 1}: ${r.map((c, j) => `${heads[j] ?? ''} ${c.known || p.out ? fmt(Math.round(c.v * 100) / 100) : 'unknown'}`).join(', ')}`).join('. ')}.`}>
      {heads.map((h, j) => <T key={j} x={14 + w * (j + 0.5)} y={22} bold size={h.length > 12 ? 11 : 13}>{h}</T>)}
      {v.on('chain') && <T x={292} y={22} size={11}>b made equal</T>}
      {rows.map((r, i) => r.map((c, j) => {
        const show = c.known || !!p.out, x = 14 + j * w, y = 32 + i * 74, n = Math.round(c.v * 100) / 100;
        return (
          <g key={`${i}${j}`}>
            <rect x={x} y={y} width={w - 4} height={42} rx={8} fill={c.bind ? C.soft : C.paper} stroke={C.ink} strokeWidth={2} />
            <T x={x + w / 2 - 2} y={y + 28} size={19} bold className={show && !c.known ? 'pop' : undefined}>{show ? fmt(n) : '?'}</T>
            {c.bind && p.set && [-1, 1].map((by) => <g key={by} className="tap" onClick={() => step(c.bind, by)}><rect x={by < 0 ? x : x + w - 30} y={y} width={26} height={42} fill="transparent" /><T x={by < 0 ? x + 13 : x + w - 17} y={y + 28} size={18} bold>{by < 0 ? '−' : '+'}</T></g>)}
            {show && <rect x={246} y={y + j * 14} width={(104 * Math.abs(c.v)) / top} height={11} fill={HUES[j % 4]} stroke={C.ink} strokeWidth={1.2} className={c.known ? undefined : 'growx'} />}
          </g>
        );
      }))}
      {rows.length > 1 && <T x={14} y={50 + rows.length * 74} anchor="start" size={12}>{v.has('work') && p.out ? `Total work: ${fmt(v.n('work'))} in both rows` : 'Tap − or + in the yellow box'}</T>}
    </Stage>
  );
}
