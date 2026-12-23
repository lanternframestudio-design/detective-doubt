import { rng } from '../engine/rng';
import { C, Grip, orAsk, seq, Stage, T, V, type ToolProps } from './kit';

const DOTS: Record<number, [number, number][]> = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
export const Die = ({ x, y, s, n, hot }: { x: number; y: number; s: number; n: number; hot?: boolean }) => <g><rect x={x} y={y} width={s} height={s} rx={s / 5} fill={hot ? C.b : C.paper} stroke={C.ink} strokeWidth={2} />{DOTS[n]!.map(([a, b], i) => <circle key={i} cx={x + s / 2 + a * s * 0.26} cy={y + s / 2 + b * s * 0.26} r={s * 0.09} fill={C.ink} />)}</g>;
const Coin = ({ x, y, r, h }: { x: number; y: number; r: number; h: boolean | null }) => <g><circle cx={x} cy={y} r={r} fill={h === null ? C.paper : h ? C.d : C.c} stroke={C.ink} strokeWidth={2} /><T x={x} y={y + r * 0.36} size={r} bold>{h === null ? '?' : h ? 'H' : 'T'}</T></g>;
/** The simulator: 300 tries, always the same for the same setup so a note can be replayed. */
function tries(key: string, good: (r: () => number) => boolean) { const r = rng('sim' + key); return seq(300).reduce((n) => n + (good(r) ? 1 : 0), 0); }
const Bar = ({ y, hits }: { y: number; hits: number }) => <g className="pop"><rect x={20} y={y} width={320} height={14} rx={7} fill={C.paper} stroke={C.ink} strokeWidth={2} /><rect x={20} y={y} width={(320 * hits) / 300} height={14} rx={7} fill={C.b} stroke={C.ink} strokeWidth={2} /><T x={180} y={y + 32} size={12} bold>{`Simulator: ${hits} of 300 tries`}</T></g>;

export default function ChanceLab(p: ToolProps) {
  const v = V.of(p), show = !!p.out, mode = v.src('mode');
  if (mode === 'coins') {
    const n = v.n('n');
    if (v.on('next')) {
      const hits = tries(`next${n}`, (r) => r() < 0.5);
      return (
        <Stage h={190} mini={p.mini} label={`${n} heads in a row so far, then one more flip.`}>
          <T x={180} y={18} bold>{`${n} heads so far. What is next?`}</T>
          {seq(n).map((i) => <Coin key={i} x={26 + i * 36} y={52} r={15} h />)}<Coin x={26 + n * 36} y={52} r={17} h={null} />
          {show ? <><T x={180} y={102} bold>The next coin: 1 side of 2 is tails</T><Bar y={122} hits={hits} /></> : <T x={180} y={120}>RUN flips the next coin 300 times</T>}
        </Stage>
      );
    }
    const all = 2 ** n, cols = all <= 8 ? all : 8, w = 336 / cols, hits = tries(`all${n}`, (r) => seq(n).every(() => r() < 0.5) || n === 0);
    return (
      <Stage h={250} mini={p.mini} label={`${n} coins. There are ${all} outcomes in the list.`}>
        <T x={180} y={16} bold>{`All ways ${n} coin${n === 1 ? '' : 's'} can land: ${orAsk(show, String(all))}`}</T>
        {seq(all).map((i) => { const x = 12 + (i % cols) * w, y = 24 + Math.floor(i / cols) * 20, win = i === 0; return <g key={i}><rect x={x + 1} y={y} width={w - 2} height={18} rx={4} fill={show && win ? C.d : C.paper} stroke={C.ink} strokeWidth={show && win ? 3 : 1} /><T x={x + w / 2} y={y + 13} size={Math.min(11, w / (n * 0.75))} bold>{seq(n).map((k) => ((i >> (n - 1 - k)) & 1 ? 'T' : 'H')).join('')}</T></g>; })}
        {show && <Bar y={204} hits={hits} />}
      </Stage>
    );
  }
  if (mode === 'dice') {
    const n = v.n('n', 1), two = n >= 2, s = 24, hits = tries(`dice${n}`, (r) => seq(n).some(() => r() < 1 / 6));
    return (
      <Stage h={256} mini={p.mini} label={`${n} dice rolls. The grid shows the first ${two ? 'two rolls' : 'roll'}.`}>
        {seq(n).map((i) => <Die key={i} x={10} y={8 + i * 38} s={30} n={6} />)}
        <T x={70} y={16} anchor="start" size={12} bold>{two ? 'First roll across, second roll down' : 'One roll'}</T>
        {seq(two ? 36 : 6).map((i) => { const a = (i % 6) + 1, b = Math.floor(i / 6) + 1, hit = a === 6 || (two && b === 6), both = two && a === 6 && b === 6; return <g key={i}><rect x={100 + (i % 6) * s} y={26 + Math.floor(i / 6) * s} width={s} height={s} fill={show && hit ? (both ? C.b : C.d) : C.paper} stroke={C.ink} strokeWidth={both && show ? 3 : 1} />{both && show && <T x={112 + (i % 6) * s} y={43 + Math.floor(i / 6) * s} size={12} bold>×2</T>}</g>; })}
        {seq(6).map((i) => <T key={i} x={90} y={43 + i * s} size={12}>{two ? i + 1 : ''}</T>)}
        <T x={300} y={70} size={12} bold>{two ? orAsk(show, '11 of 36') : orAsk(show, '1 of 6')}</T><T x={300} y={86} size={11}>have a 6</T>
        {n > 2 && <T x={300} y={116} size={11}>{`Then ${n - 2} more`}</T>}
        {show && <Bar y={206} hits={hits} />}
      </Stage>
    );
  }
  if (mode === 'counters') {
    const a = v.n('a'), b = v.n('b'), n = a + b;
    return (
      <Stage h={216} mini={p.mini} label={`A bag with ${a} red and ${b} blue counters.`}>
        <path d="M40 40q140 -34 280 0q26 70 -20 126q-120 22 -240 0q-46 -56 -20 -126z" fill={C.soft} stroke={C.ink} strokeWidth={3} />
        {seq(n).map((i) => { const x = 72 + (i % 9) * 27, y = 58 + Math.floor(i / 9) * 27, red = i < a; return <g key={i}><circle cx={x} cy={y} r={11} fill={red ? C.b : C.c} stroke={C.ink} strokeWidth={2} /><T x={x} y={y + 4} size={11} bold>{red ? 'R' : 'B'}</T></g>; })}
        <T x={180} y={206} bold>{`Red ${a}, blue ${b}, all ${orAsk(show, String(n))}`}</T>
      </Stage>
    );
  }
  const a = Math.round(v.n('a') * 10), b = Math.round(v.n('b') * 10), s = 18, x = 90, y = 24;
  return (
    <Stage h={248} mini={p.mini} label={`A chance grid. ${v.t('aT')}: ${a} of 10 columns. ${v.t('bT')}: ${b} of 10 rows.`}>
      {seq(100).map((i) => { const c = i % 10, r = Math.floor(i / 10), A = c < a, B = r < b, on = A && B; return <g key={i}><rect x={x + c * s} y={y + r * s} width={s} height={s} fill={on ? (show ? C.b : C.d) : A ? C.a : C.paper} fillOpacity={on ? 1 : 0.6} stroke={C.ink} strokeWidth={0.8} />{on && <circle cx={x + c * s + s / 2} cy={y + r * s + s / 2} r={3} fill={C.ink} />}</g>; })}
      <T x={x + (a * s) / 2} y={16} size={12} bold>{`${v.t('aT')} ${a * 10}%`}</T><T x={x - 8} y={y + (b * s) / 2} size={12} bold anchor="end">{v.t('bT')}</T><T x={x - 8} y={y + (b * s) / 2 + 15} size={12} bold anchor="end">{`${b * 10}%`}</T>
      <T x={180} y={230} bold>{`Both (dots): ${orAsk(show, String(a * b))} of 100`}</T>
      <Grip p={p} name={v.bind('a')} x={x + a * s} y={y + 10 * s} value={(px) => (px - x) / s / 10} hue={C.a} /><Grip p={p} name={v.bind('b')} x={x + 10 * s} y={y + b * s} value={(_, py) => (py - y) / s / 10} hue={C.b} />
    </Stage>
  );
}
