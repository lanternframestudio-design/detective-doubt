import { fmt } from '../engine/expr';
import { C, Grip, HUES, orAsk, Stage, T, Tag, V, type ToolProps } from './kit';

type P = readonly [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const poly = (...q: P[]) => q.map((z) => z.join(',')).join(' ');
const Arc = ({ at, from, to, r, hue }: { at: P; from: number; to: number; r: number; hue: string }) => {
  const a = [at[0] + r * Math.cos(rad(from)), at[1] - r * Math.sin(rad(from))], b = [at[0] + r * Math.cos(rad(to)), at[1] - r * Math.sin(rad(to))];
  return <path d={`M${at[0]} ${at[1]}L${a[0]} ${a[1]}A${r} ${r} 0 ${Math.abs(to - from) > 180 ? 1 : 0} 0 ${b[0]} ${b[1]}z`} fill={hue} fillOpacity={0.6} stroke={C.ink} strokeWidth={1.5} />;
};
const degAt = (cx: number, cy: number) => (x: number, y: number) => (Math.atan2(cy - y, x - cx) * 180) / Math.PI;

export default function GeometryLab(p: ToolProps) {
  const v = V.of(p), show = !!p.out, mode = v.src('mode');
  if (mode === 'angles') {
    const [a, b, c] = [v.n('a'), v.n('b'), v.n('c')], A: P = [70, 180], B: P = [290, 180], base = 220;
    const third = 180 - a - b, L = third > 4 ? (base * Math.sin(rad(b))) / Math.sin(rad(third)) : 170, M = third > 4 ? (base * Math.sin(rad(a))) / Math.sin(rad(third)) : 170;
    const fit = Math.min(1, 150 / Math.max(1, L * Math.sin(rad(a))));
    const l = third > 4 ? L * fit : 150, m = third > 4 ? M * fit : 150;
    const P1: P = [A[0] + l * Math.cos(rad(a)), A[1] - l * Math.sin(rad(a))], P2: P = [B[0] - m * Math.cos(rad(b)), B[1] - m * Math.sin(rad(b))];
    const ok = Math.abs(a + b + c - 180) < 1e-6;
    let turn = 0;
    return (
      <Stage h={256} mini={p.mini} label={`Trying to build a triangle with angles ${a}, ${b} and ${c} degrees.`}>
        <path d={`M${A.join(' ')}H${B[0]}`} stroke={C.ink} strokeWidth={4} strokeLinecap="round" />
        <path d={`M${A.join(' ')}L${P1.join(' ')}M${B.join(' ')}L${P2.join(' ')}`} stroke={C.ink} strokeWidth={4} strokeLinecap="round" />
        <Arc at={A} from={0} to={a} r={26} hue={C.a} /><Arc at={B} from={180 - b} to={180} r={26} hue={C.b} />
        <T x={A[0] - 26} y={A[1] + 16} bold>{`${a}°`}</T><T x={B[0] + 26} y={B[1] + 16} bold>{`${b}°`}</T>
        {show ? (
          <g className="pop">{[[a, C.a], [b, C.b], [c, C.c]].map(([d, hue], i) => { const f = turn; turn += Number(d); return <Arc key={i} at={[180, 248]} from={f} to={Math.min(turn, 359)} r={34} hue={String(hue)} />; })}<path d="M130 248H230" stroke={C.ink} strokeWidth={2} /><T x={64} y={240} size={12} bold>{ok ? 'fills the line' : a + b + c < 180 ? 'a gap is left' : 'too much'}</T><T x={296} y={240} size={12} bold>{`${a} + ${b} + ${c} = ${a + b + c}`}</T></g>
        ) : <T x={180} y={236} bold>{`Third angle wanted: ${v.known('c') ? `${c}°` : '?'}`}</T>}
        <Grip p={p} name={v.bind('a')} x={A[0] + 52 * Math.cos(rad(a))} y={A[1] - 52 * Math.sin(rad(a))} value={degAt(...A)} hue={C.a} /><Grip p={p} name={v.bind('b')} x={B[0] - 52 * Math.cos(rad(b))} y={B[1] - 52 * Math.sin(rad(b))} value={(x, y) => 180 - degAt(...B)(x, y)} hue={C.b} />
      </Stage>
    );
  }
  if (mode === 'sides') {
    const [a, b, c] = [v.n('a'), v.n('b'), v.n('c')], k = Math.min(22, 300 / c), y = 170, ok = a + b > c && a + c > b && b + c > a;
    const cosA = ok ? (a * a + c * c - b * b) / (2 * a * c) : Math.cos(rad(18)), sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
    const kk = ok ? Math.min(k, 150 / Math.max(1, a * sinA)) : Math.min(k, 300 / Math.max(a, b, c)), xs = 180 - (c * kk) / 2;
    const top: P = [xs + a * kk * cosA, y - a * kk * sinA], other: P = ok ? top : [xs + c * kk - b * kk * Math.cos(rad(18)), y - b * kk * Math.sin(rad(18))];
    return (
      <Stage h={222} mini={p.mini} label={`Three sticks of length ${a}, ${b} and ${c}.`}>
        {show ? (
          <g className="pop">
            {ok && <polygon points={poly([xs, y], [xs + c * kk, y], top)} fill={C.soft} />}
            {([[[xs, y], [xs + c * kk, y], C.c], [[xs, y], top, C.a], [[xs + c * kk, y], other, C.b]] as [P, P, string][]).map(([q, r, hue], i) => <g key={i}><line x1={q[0]} y1={q[1]} x2={r[0]} y2={r[1]} stroke={C.ink} strokeWidth={10} strokeLinecap="round" /><line x1={q[0]} y1={q[1]} x2={r[0]} y2={r[1]} stroke={hue} strokeWidth={6} strokeLinecap="round" /></g>)}
            <T x={180} y={204} bold>{ok ? 'The ends meet. It is a triangle.' : 'The ends do not meet.'}</T>
          </g>
        ) : ([a, b, c].map((n, i) => <g key={i}><line x1={30} x2={30 + n * 23} y1={40 + i * 48} y2={40 + i * 48} stroke={C.ink} strokeWidth={12} strokeLinecap="round" /><line x1={30} x2={30 + n * 23} y1={40 + i * 48} y2={40 + i * 48} stroke={HUES[i]} strokeWidth={8} strokeLinecap="round" /><T x={30} y={62 + i * 48} anchor="start" bold>{`Stick ${i + 1}: ${n}`}</T><Grip p={p} name={v.bind('abc'[i]!)} x={30 + n * 23} y={40 + i * 48} value={(px) => (px - 30) / 23} hue={HUES[i]} /></g>))}
      </Stage>
    );
  }
  if (mode === 'right') {
    const [a, b, g] = [v.n('a'), v.n('b'), v.n('g', 90)], cc = Math.sqrt(Math.max(0, a * a + b * b - 2 * a * b * Math.cos(rad(g))));
    const k = Math.min(15, 170 / Math.max(8, b, a)), O: P = [g > 90 ? 185 : 90, 196], A: P = [O[0] + a * k, O[1]], B: P = [O[0] + b * k * Math.cos(rad(g)), O[1] - b * k * Math.sin(rad(g))];
    return (
      <Stage h={232} mini={p.mini} label={`A triangle with sides ${a} and ${b} and an angle of ${g} degrees between them.`}>
        <polygon points={poly(O, A, B)} fill={C.soft} stroke={C.ink} strokeWidth={3} strokeLinejoin="round" />
        {g === 90 ? <path d={`M${O[0] + 14} ${O[1]}v-14h-14`} fill="none" stroke={C.b} strokeWidth={3} className="cased" /> : <Arc at={O} from={0} to={g} r={20} hue={C.b} />}
        <T x={(O[0] + A[0]) / 2} y={O[1] + 20} bold>{`a = ${a}`}</T><T x={O[0] - 34} y={(O[1] + B[1]) / 2 + 4} bold>{`b = ${b}`}</T><T x={O[0] - 14} y={O[1] + 22} size={12}>{`${g}°`}</T>
        <Tag x={Math.min(300, (A[0] + B[0]) / 2 + 40)} y={(A[1] + B[1]) / 2 - 22}>{`c = ${orAsk(show, fmt(Math.round(cc * 100) / 100))}`}</Tag>
        {show && <T x={262} y={24} size={12} bold>{`c² = ${fmt(Math.round(cc * cc * 100) / 100)}`}</T>}{show && <T x={262} y={42} size={12} bold>{`a² + b² = ${a * a + b * b}`}</T>}
        <Grip p={p} name={v.bind('a')} x={A[0]} y={A[1]} value={(x) => (x - O[0]) / k} />
        <Grip p={p} name={v.bind('b')} x={B[0]} y={B[1]} value={(x, y) => Math.hypot(x - O[0], y - O[1]) / k} hue={C.a} />
        <Grip p={p} name={v.bind('g')} x={O[0] + 40 * Math.cos(rad(g))} y={O[1] - 40 * Math.sin(rad(g))} value={degAt(...O)} hue={C.b} r={8} />
      </Stage>
    );
  }
  if (mode === 'circle') {
    const r = v.n('r', 1), k = v.n('k', 1), s = 100 / Math.max(6, r * k), R = r * k * s;
    return (
      <Stage h={244} mini={p.mini} label={`A circle with radius ${r}, and one with radius ${fmt(r * k)}.`}>
        <circle cx={180} cy={112} r={R} fill={C.b} fillOpacity={0.55} stroke={C.ink} strokeWidth={3} strokeDasharray={show ? undefined : '7 5'} />
        <circle cx={180} cy={112} r={r * s} fill={C.a} stroke={C.ink} strokeWidth={3} />
        <line x1={180} x2={180 + R} y1={112} y2={112} stroke={C.ink} strokeWidth={3} /><circle cx={180} cy={112} r={4} fill={C.ink} />
        <T x={180} y={236} bold>{show ? `Area ${fmt(Math.round(Math.PI * r * r * 10) / 10)} → ${fmt(Math.round(Math.PI * r * r * k * k * 10) / 10)}   Around ${fmt(Math.round(2 * Math.PI * r * k * 10) / 10)}` : `Radius ${r} → ${fmt(r * k)}. Area ?`}</T>
        <Grip p={p} name={v.bind('r')} x={180 + r * s} y={112} value={(x) => (x - 180) / s} hue={C.a} /><Grip p={p} name={v.bind('k')} x={180 + R * 0.7071} y={112 + R * 0.7071} value={(x, y) => Math.hypot(x - 180, y - 112) / s / r} hue={C.b} />
      </Stage>
    );
  }
  if (mode === 'centre') {
    const c = v.n('c'), t = v.n('t', 0.5), R = v.has('r') ? 50 + v.n('r') * 8 : 98, O: P = [180, 116];
    const on = (d: number): P => [O[0] + R * Math.cos(rad(d)), O[1] - R * Math.sin(rad(d))];
    const start = 270 - c / 2, A = on(start), B = on(start + c), S = start + c + (360 - c) * t, Q = on(S);
    return (
      <Stage h={250} mini={p.mini} label={`A circle. The arc is ${c} degrees wide from the centre. You stand at ${t} along the rest of the edge.`}>
        <circle cx={O[0]} cy={O[1]} r={R} fill={C.paper} stroke={C.ink} strokeWidth={3} />
        <path d={`M${A.join(' ')}A${R} ${R} 0 0 0 ${B.join(' ')}`} fill="none" stroke={C.b} strokeWidth={8} strokeLinecap="round" className="cased" />
        <path d={`M${A.join(' ')}L${O.join(' ')}L${B.join(' ')}`} fill={C.c} fillOpacity={0.35} stroke={C.ink} strokeWidth={2.5} /><path d={`M${A.join(' ')}L${Q.join(' ')}L${B.join(' ')}`} fill={C.a} fillOpacity={0.35} stroke={C.ink} strokeWidth={2.5} />
        <Tag x={O[0]} y={O[1] + 4} size={12}>{`${c}°`}</Tag>
        <Tag x={Math.max(40, Math.min(320, Q[0] + (Q[0] - O[0]) * 0.22))} y={Math.max(16, Q[1] - 14)}>{show ? `${fmt(Math.round((c / 2) * 10) / 10)}°` : '?'}</Tag>
        <T x={180} y={246} size={12}>Drag the point along the edge</T>
        <Grip p={p} name={v.bind('t')} x={Q[0]} y={Q[1]} value={(x, y) => { let d = degAt(...O)(x, y); while (d < start) d += 360; return d <= start + c ? (d - start < c / 2 ? 1 : 0) : (d - start - c) / (360 - c); }} hue={C.a} />
        <Grip p={p} name={v.bind('c')} x={B[0]} y={B[1]} value={(x, y) => { let d = degAt(...O)(x, y); if (d < -90) d += 360; return Math.abs(d + 90) * 2; }} hue={C.b} />
      </Stage>
    );
  }
  if (mode === 'parallel') {
    const a = v.n('a'), ys = [62, 168], X = (y: number) => 180 + (115 - y) / Math.tan(rad(a));
    return (
      <Stage h={236} mini={p.mini} label={`Two parallel lines crossed by a line at ${a} degrees.`}>
        {ys.map((y) => <path key={y} d={`M20 ${y}H340`} stroke={C.ink} strokeWidth={4} strokeLinecap="round" />)}
        <path d={`M${X(12)} 12L${X(218)} 218`} stroke={C.c} strokeWidth={5} strokeLinecap="round" className="cased" />
        {ys.map((y) => { const q: P = [X(y), y]; return <g key={y}><Arc at={q} from={0} to={a} r={24} hue={C.a} />{show && <><Arc at={q} from={a} to={180} r={18} hue={C.b} /><Arc at={q} from={180} to={180 + a} r={24} hue={C.a} /><Arc at={q} from={180 + a} to={360} r={18} hue={C.b} /></>}<T x={q[0] + 46} y={y - 10} bold>{y === 62 || show ? `${a}°` : '?'}</T><T x={q[0] - 46} y={y - 10} bold>{show ? `${180 - a}°` : '?'}</T></g>; })}
        <Grip p={p} name={v.bind('a')} x={X(24)} y={24} value={degAt(180, 115)} hue={C.c} />
      </Stage>
    );
  }
  if (mode === 'similar') {
    const [a, b, a2, b2] = [v.n('a'), v.n('b'), v.n('a2'), v.n('b2')], s = Math.min(16, 176 / Math.max(11, a2, b2));
    return (
      <Stage h={230} mini={p.mini} label={`A ${a} by ${b} photo, and a new one that is ${a2} by ${b2}.`}>
        {([[14, a, b, C.a], [168, a2, b2, C.b]] as [number, number, number, string][]).map(([x, w, h, hue], i) => <g key={i}><rect x={x} y={202 - h * s} width={w * s} height={h * s} fill={hue} fillOpacity={i && !show ? 0.15 : 0.8} stroke={C.ink} strokeWidth={3} strokeDasharray={i && !show ? '6 4' : undefined} />{(i === 0 || show) && <g stroke={C.ink} strokeWidth={2} fill={C.paper}><ellipse cx={x + (w * s) / 2} cy={202 - (h * s) / 2} rx={w * s * 0.3} ry={h * s * 0.32} /><circle cx={x + w * s * 0.4} cy={202 - h * s * 0.56} r={1.6} /><circle cx={x + w * s * 0.6} cy={202 - h * s * 0.56} r={1.6} /></g>}<T x={x + (w * s) / 2} y={222} bold>{`${w} × ${h}`}</T></g>)}
        {show && <path d={`M168 202l${a2 * s} ${-a2 * s * (b / a)}`} stroke={C.ink} strokeWidth={2} strokeDasharray="5 4" />}
        <Grip p={p} name={v.bind('a')} x={14 + a * s} y={202 - (b * s) / 2} value={(x) => (x - 14) / s} />{v.bind('b') !== v.bind('a') && <Grip p={p} name={v.bind('b')} x={14 + (a * s) / 2} y={202 - b * s} value={(_, y) => (202 - y) / s} />}
      </Stage>
    );
  }
  const w = v.n('w'), h = v.n('h'), s = 22, x = 180 - (w * s) / 2, y = 100 - (h * s) / 2, sq = w === h;
  const line = (d: string, ok: boolean) => <path d={d} stroke={ok ? C.c : C.b} strokeWidth={4} strokeDasharray="8 5" className="pop" />;
  return (
    <Stage h={224} mini={p.mini} label={`A ${w} by ${h} rectangle to fold.`}>
      <rect x={x} y={y} width={w * s} height={h * s} fill={C.a} stroke={C.ink} strokeWidth={3} />
      {show && <>{line(`M180 ${y - 8}v${h * s + 16}`, true)}{line(`M${x - 8} 100h${w * s + 16}`, true)}{line(`M${x} ${y}l${w * s} ${h * s}`, sq)}{line(`M${x} ${y + h * s}l${w * s} ${-h * s}`, sq)}</>}
      <T x={180} y={216} bold>{show ? (sq ? 'All 4 folds match' : '2 folds match. Corner folds miss.') : `${w} × ${h}. How many folds match?`}</T>
      <Grip p={p} name={v.bind('w')} x={x + w * s} y={100} value={(px) => ((px - 180) * 2) / s} /><Grip p={p} name={v.bind('h')} x={180} y={y + h * s} value={(_, py) => ((py - 100) * 2) / s} hue={C.b} />
    </Stage>
  );
}
