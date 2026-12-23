import { fmt } from '../engine/expr';
import { C, Grip, HUES, orAsk, seq, Stage, T, V, type ToolProps } from './kit';

export default function DataPlot(p: ToolProps) {
  const v = V.of(p), show = !!p.out, mode = v.src('mode');
  if (mode === 'bars') {
    const from = v.n('from'), Y = (n: number) => 190 - ((n - from) / (110 - from)) * 170;
    return (
      <Stage h={232} mini={p.mini} label={`A bar chart that starts at ${from}. ${v.items('bars').map((b) => `${b.t('T')} is ${b.n('v')}`).join(', ')}.`}>
        {seq(6).map((i) => { const n = from + ((100 - from) / 5) * i; return <g key={i}><line x1={50} x2={330} y1={Y(n)} y2={Y(n)} stroke={C.grid} /><T x={44} y={Y(n) + 4} anchor="end" size={12}>{fmt(Math.round(n))}</T></g>; })}
        {v.items('bars').map((b, i) => <g key={i}><rect x={90 + i * 120} y={Y(b.n('v'))} width={70} height={Math.max(0, 190 - Y(b.n('v')))} fill={HUES[i]} stroke={C.ink} strokeWidth={2.5} /><T x={125 + i * 120} y={210} bold>{b.t('T')}</T>{show && <T x={125 + i * 120} y={Y(b.n('v')) - 16} bold>{b.n('v')}</T>}<Grip p={p} name={b.bind('v')} x={125 + i * 120} y={Y(b.n('v'))} value={(_, py) => from + ((190 - py) / 170) * (110 - from)} hue={HUES[i]} /></g>)}
        <path d="M50 14V190H336" fill="none" stroke={C.ink} strokeWidth={3} /><T x={180} y={228} size={12} bold>{`The chart starts at ${from}`}</T>
      </Stage>
    );
  }
  if (mode === 'scatter') {
    const X = (n: number) => 50 + (n / 60) * 290, Y = (n: number) => 186 - (n / 9) * 170;
    return (
      <Stage h={234} mini={p.mini} label="A scatter graph of ice creams and sunburns. The dots go up together.">
        <path d="M50 10V186H346" fill="none" stroke={C.ink} strokeWidth={3} />
        {[10, 12, 16, 19, 22, 25, 27, 30, 33, 35].map((h, i) => <circle key={h} cx={X(h + (i % 3) - 1)} cy={Y(h / 5 + ((i % 2) - 0.5) * 0.5)} r={5} fill={C.c} stroke={C.ink} strokeWidth={1.2} />)}
        <path d={`M${X(8)} ${Y(1.6)}L${X(40)} ${Y(8)}`} stroke={C.c} strokeWidth={2} strokeDasharray="6 5" />
        {seq(7).map((i) => <T key={i} x={X(i * 10)} y={202} size={11}>{i * 10}</T>)}{seq(5).map((i) => <T key={i} x={42} y={Y(i * 2) + 4} size={11} anchor="end">{i * 2}</T>)}
        <T x={195} y={222} size={12} bold>{v.t('xT')}</T><T x={58} y={18} size={12} bold anchor="start">{v.t('yT')}</T>
        <line x1={X(v.n('px'))} x2={X(v.n('px'))} y1={186} y2={20} stroke={C.b} strokeWidth={2} strokeDasharray="4 4" />
        {show && <g className="pop"><circle cx={X(v.n('px'))} cy={Y(v.n('py'))} r={9} fill={C.b} stroke={C.ink} strokeWidth={2.5} /><T x={Math.min(290, X(v.n('px')))} y={Y(v.n('py')) + 26} bold size={12}>{`today: ${fmt(v.n('py'))}`}</T></g>}
      </Stage>
    );
  }
  const d = v.list('d'), lo = v.n('lo'), hi = v.n('hi', 12), X = (n: number) => 26 + ((n - lo) / (hi - lo)) * 308, y = 130;
  const mean = d.reduce((a, b) => a + b, 0) / d.length, s = [...d].sort((a, b) => a - b), med = s[Math.floor(s.length / 2)]!;
  const src = v.src('d').replace(/[[\]\s]/g, '').split(','), seen: Record<string, number> = {}, step = hi - lo <= 12 ? 1 : Math.ceil((hi - lo) / 60) * 10;
  return (
    <Stage h={210} mini={p.mini} label={`A dot plot of ${d.join(', ')}.`}>
      <line x1={14} x2={346} y1={y} y2={y} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
      {seq((hi - lo) / step + 1).map((i) => <T key={i} x={X(lo + i * step)} y={y + 20} size={11}>{lo + i * step}</T>)}
      {d.map((n, i) => { const k = (seen[n] = (seen[n] ?? 0) + 1) - 1, name = Object.hasOwn(p.claim.vars, src[i] ?? '') ? src[i] : undefined, cy = y - 16 - k * 26; return <g key={i}><circle cx={X(n)} cy={cy} r={11} fill={HUES[i % 4]} stroke={C.ink} strokeWidth={2} /><T x={X(n)} y={cy + 4} size={11} bold>{n}</T><Grip p={p} name={name && src.indexOf(name) === i ? name : undefined} x={X(n)} y={cy} value={(px) => lo + ((px - 26) / 308) * (hi - lo)} hue={HUES[i % 4]} /></g>; })}
      {v.on('mean') && (show ? <g className="pop"><path d={`M${X(mean)} ${y + 24}l-12 20h24z`} fill={C.b} stroke={C.ink} strokeWidth={2} /><T x={Math.max(60, Math.min(300, X(mean)))} y={y + 60} size={12} bold>{`mean ${fmt(Math.round(mean * 100) / 100)} (balance point)`}</T></g> : <T x={180} y={y + 50} size={12}>Where will it balance?</T>)}
      {v.on('median') && show && <g className="pop"><path d={`M${X(med)} 14v${y - 44}`} stroke={C.c} strokeWidth={4} strokeDasharray="7 4" /><T x={Math.max(56, Math.min(300, X(med)))} y={12} size={12} bold>{`middle ${orAsk(show, fmt(med))}`}</T></g>}
    </Stage>
  );
}
