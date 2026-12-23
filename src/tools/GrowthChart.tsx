import { fmt } from '../engine/expr';
import { C, HUES, seq, Stage, T, V, type ToolProps } from './kit';

export default function GrowthChart(p: ToolProps) {
  const v = V.of(p), n = v.n('n'), mul = v.n('mul', 1), add = v.n('add'), vals = [v.n('start')];
  seq(n).forEach(() => vals.push(vals.at(-1)! * mul + add));
  const straight = v.has('line') ? seq(n + 1).map((i) => vals[0]! * (1 + (v.n('line') * i) / 100)) : [];
  const top = Math.max(...vals, 1), w = 316 / Math.max(vals.length, 4), name = v.bind('n');
  return (
    <Stage h={230} mini={p.mini} label={`A growth chart with ${n} steps. It starts at ${fmt(vals[0])}.${p.out ? ` It ends at ${fmt(Math.round(vals.at(-1)! * 100) / 100)}.` : ''}`}>
      <path d="M28 8V188H352" fill="none" stroke={C.ink} strokeWidth={3} />
      {vals.map((y, i) => {
        const h = (y / top) * 160, show = i === 0 || !!p.out, x = 34 + i * w;
        return (
          <g key={i}>
            {show ? <rect x={x} y={188 - h} width={w - 5} height={Math.max(1.5, h)} fill={HUES[i === vals.length - 1 ? 1 : 0]} stroke={C.ink} strokeWidth={1.8} className={i ? 'grow' : undefined} style={{ animationDelay: `${i * 90}ms` }} /> : <rect x={x} y={150} width={w - 5} height={38} fill="none" stroke={C.ink} strokeWidth={1.5} strokeDasharray="4 4" />}
            <T x={x + w / 2 - 2} y={show ? Math.max(14, 182 - h) : 174} size={w < 36 ? 9.5 : 12} bold>{show ? fmt(Math.round(y * (y < 10 ? 100 : 1)) / (y < 10 ? 100 : 1)) : '?'}</T><T x={x + w / 2 - 2} y={203} size={11}>{i}</T>
          </g>
        );
      })}
      {p.out && straight.length > 1 && <path d={straight.map((y, i) => `${i ? 'L' : 'M'}${34 + i * w + w / 2 - 2} ${188 - (y / top) * 160}`).join('')} stroke={C.c} strokeWidth={3} strokeDasharray="6 4" fill="none" />}
      <T x={190} y={222} size={12} bold>{straight.length ? 'steps (dashed line: the claim)' : 'steps'}</T>
      {name && p.set && <g className="tap" onClick={() => { const d = p.claim.vars[name]!; if (Array.isArray(d)) p.set!(name, Math.min(d[1], n + 1)); }}><rect x={312} y={206} width={40} height={22} rx={6} fill={C.soft} stroke={C.ink} strokeWidth={2} /><T x={332} y={222} size={14} bold>+1</T></g>}
    </Stage>
  );
}
