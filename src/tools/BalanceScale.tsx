import { fmt } from '../engine/expr';
import { C, seq, Stage, T, V, type ToolProps } from './kit';

/** Until RUN the scale is held level. RUN lets go and puts the suspect's answer on it. */
export default function BalanceScale(p: ToolProps) {
  const v = V.of(p);
  const o = p.out;
  const diff = !o ? 0 : typeof o.p === 'number' && typeof o.r === 'number' ? o.p - o.r : v.n('l') - v.n('r');
  const tilt = Math.max(-14, Math.min(14, diff * 2.5));
  const rad = (tilt * Math.PI) / 180, dx = 118 * Math.cos(rad), dy = 118 * Math.sin(rad);
  const pan = (side: -1 | 1, label: string, n: number, hue: string) => {
    const x = 180 + side * dx, y = 78 + side * dy, k = Math.min(20, Math.max(0, Math.round(n)));
    return (
      <g className="slide">
        <path d={`M${x} ${y}l-44 62h88z`} fill="none" stroke={C.ink} strokeWidth={2} /><path d={`M${x - 54} ${y + 62}h108q-10 22 -54 22t-54 -22z`} fill={hue} stroke={C.ink} strokeWidth={2.5} />
        {seq(k).map((i) => <circle key={i} cx={x - 40 + (i % 10) * 9} cy={y + 56 - Math.floor(i / 10) * 9} r={4} fill={C.d} stroke={C.ink} strokeWidth={0.8} />)}
        <T x={x} y={y + 102} bold size={14}>{label}</T>
      </g>
    );
  };
  return (
    <Stage h={236} mini={p.mini} label={`Balance scale. Left: ${v.t('lT')}. Right: ${v.t('rT')}.${o ? (Math.abs(tilt) < 0.01 ? ' It is level.' : ' It tips.') : ''}`}>
      <path d="M180 78V212M140 214h80" stroke={C.ink} strokeWidth={6} strokeLinecap="round" /><circle cx={180} cy={76} r={9} fill={C.b} stroke={C.ink} strokeWidth={2} />
      <line x1={180 - dx} y1={78 - dy} x2={180 + dx} y2={78 + dy} stroke={C.ink} strokeWidth={6} strokeLinecap="round" className="slide" />
      {pan(-1, v.t('lT'), v.n('l'), C.a)}{pan(1, v.t('rT').replace(/box \S+/, 'box'), v.n('r'), C.c)}
      <T x={180} y={22} bold size={14}>{!o ? 'Held level. Press RUN to let go.' : typeof o.p === 'number' ? `With the claim (${fmt(o.p)}) on it: ${Math.abs(tilt) < 0.01 ? 'level' : 'it tips!'}` : Math.abs(tilt) < 0.01 ? 'It stays level' : 'It tips!'}</T>
      {o && typeof o.r === 'number' && <T x={180} y={42} size={13}>{`It is level with ${fmt(o.r)}`}</T>}
    </Stage>
  );
}
