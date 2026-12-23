import { fmt } from '../engine/expr';
import { C, HUES, orAsk, seq, Stage, T, V, type ToolProps } from './kit';

export default function PatternBuilder(p: ToolProps) {
  const v = V.of(p);
  const k = v.n('k', 1), list = v.items('rows')[0]?.list('v') ?? [], n = list.length, w = 336 / n;
  const top = Math.max(...list.slice(0, Math.max(k, 4)));
  const name = v.bind('k');
  return (
    <Stage h={210} mini={p.mini} label={`A growing pattern. The first numbers are ${list.slice(0, 3).join(', ')}. Looking at place ${k}.`}>
      {seq(n).map((i) => {
        const show = i < 3 || (!!p.out && i < k), val = list[i]!, x = 12 + i * w, h = Math.min(130, (val / top) * 130);
        const dots = val <= 30 && top <= 30;
        return (
          <g key={i} className={name && p.set ? 'tap' : undefined} onClick={() => { if (name && p.set) p.set(name, i + 1); }}>
            <rect x={x} y={8} width={w - 2} height={176} rx={6} fill={i + 1 === k ? C.soft : 'transparent'} stroke={i + 1 === k ? C.ink : 'transparent'} strokeWidth={2} />
            {show && (dots ? seq(val).map((d) => <circle key={d} cx={x + w / 2 - 6 + (d % 2) * 12} cy={148 - Math.floor(d / 2) * 9} r={4.2} fill={HUES[i % 4]} stroke={C.ink} strokeWidth={0.8} className={i > 2 ? 'count' : undefined} style={{ animationDelay: `${d * 20}ms` }} />) : <rect x={x + w * 0.2} y={152 - h} width={w * 0.6} height={Math.max(2, h)} fill={HUES[i % 4]} stroke={C.ink} className={i > 2 ? 'grow' : undefined} />)}
            <T x={x + w / 2} y={174} size={val > 99 ? 11 : 13} bold>{orAsk(show, fmt(val))}</T><T x={x + w / 2} y={200} size={12}>{i + 1}</T>
          </g>
        );
      })}
    </Stage>
  );
}
