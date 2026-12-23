import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { measure, packCells, parseCells, rectCells, type Cell } from '../engine/grid';
import { C, Grip, orAsk, seq, Stage, svgPoint, T, Tag, V, type ToolProps } from './kit';

const Cells = ({ cells, x, y, s, hue, count, delay = 12, from }: { cells: readonly Cell[]; x: number; y: number; s: number; hue: string; count?: boolean; delay?: number; from?: string }) => (
  <g>
    {cells.map(([cx, cy], i) => (
      <rect key={`${cx},${cy}`} x={x + cx * s} y={y + cy * s} width={s} height={s} fill={hue} stroke={C.paper} strokeWidth={Math.min(1.5, s / 8)} className={count ? (from ?? 'count') : undefined} style={count ? { animationDelay: `${Math.min(900, i * delay)}ms` } : undefined} />
    ))}
  </g>
);
const Lines = ({ x, y, w, h, s }: { x: number; y: number; w: number; h: number; s: number }) => (
  <g stroke={C.grid} strokeWidth={0.8}>
    {seq(w + 1).map((i) => <line key={`v${i}`} x1={x + i * s} x2={x + i * s} y1={y} y2={y + h * s} />)}
    {seq(h + 1).map((i) => <line key={`h${i}`} x1={x} x2={x + w * s} y1={y + i * s} y2={y + i * s} />)}
  </g>
);
/** The walk around the outside of a shape, drawn side by side with the squares it holds. */
export const Outline = ({ cells, x, y, s }: { cells: readonly Cell[]; x: number; y: number; s: number }) => {
  const has = new Set(cells.map((c) => c.join(',')));
  const d = cells.map(([a, b]) => [
    has.has(`${a},${b - 1}`) ? '' : `M${x + a * s} ${y + b * s}h${s}`, has.has(`${a},${b + 1}`) ? '' : `M${x + a * s} ${y + (b + 1) * s}h${s}`,
    has.has(`${a - 1},${b}`) ? '' : `M${x + a * s} ${y + b * s}v${s}`, has.has(`${a + 1},${b}`) ? '' : `M${x + (a + 1) * s} ${y + b * s}v${s}`,
  ].join('')).join('');
  return <path d={d} stroke={C.ink} strokeWidth={3} strokeLinecap="round" fill="none" />;
};
const facts = (area: number, edge: number, show: boolean) => `Area = ${orAsk(show, String(area))}   Edge = ${orAsk(show, String(edge))}`;

/** Paint cells by click or drag. From the keyboard: arrows move, Space paints. */
export function PaintGrid({ cells, size, onChange, show, mini }: { cells: string; size: number; onChange?: (c: string) => void; show: boolean; mini?: boolean }) {
  const [cur, setCur] = useState<Cell>([0, 0]);
  const [focus, setFocus] = useState(false);
  const mode = useRef<boolean | null>(null);
  const live = useRef(cells);
  live.current = cells;
  const s = 288 / size, ox = 36, oy = 8;
  const list = parseCells(cells);
  const m = measure(cells);
  const put = (c: Cell, on: boolean) => {
    if (c[0] < 0 || c[1] < 0 || c[0] >= size || c[1] >= size) return;
    const now = parseCells(live.current);
    const rest = now.filter((k) => k[0] !== c[0] || k[1] !== c[1]);
    const next = packCells(on ? [...rest, c] : rest);
    if (next !== live.current) { live.current = next; onChange?.(next); }
  };
  const at = (e: PointerEvent<SVGElement>): Cell => { const [x, y] = svgPoint(e); return [Math.floor((x - ox) / s), Math.floor((y - oy) / s)]; };
  const has = (c: Cell) => parseCells(live.current).some((k) => k[0] === c[0] && k[1] === c[1]);
  const key = (e: KeyboardEvent) => {
    const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (d) { e.preventDefault(); setCur(([x, y]) => [Math.max(0, Math.min(size - 1, x + d[0]!)), Math.max(0, Math.min(size - 1, y + d[1]!))]); }
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); put(cur, !has(cur)); }
  };
  return (
    <Stage h={330} mini={mini} label={`Paint grid, ${size} by ${size}. ${m.area} squares painted.`}>
      <Lines x={ox} y={oy} w={size} h={size} s={s} />
      <Cells cells={list} x={ox} y={oy} s={s} hue={C.a} count={show && !mini} />
      <Outline cells={list} x={ox} y={oy} s={s} />
      {show && m.area > 0 && <rect x={ox + Math.min(...list.map((c) => c[0])) * s - 3} y={oy + Math.min(...list.map((c) => c[1])) * s - 3} width={m.width * s + 6} height={m.height * s + 6} fill="none" stroke={C.b} strokeWidth={2} strokeDasharray="6 4" />}
      {onChange && !mini && (
        <g
          role="application" tabIndex={0} aria-label={`Paint grid. Arrow keys move, Space paints. Square ${cur[0] + 1} across, ${cur[1] + 1} down, ${has(cur) ? 'painted' : 'empty'}.`} data-testid="paint"
          className="paint" onKeyDown={key} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
          onPointerDown={(e) => { const c = at(e); e.currentTarget.setPointerCapture(e.pointerId); mode.current = !has(c); setCur(c); put(c, mode.current); }}
          onPointerMove={(e) => { if (mode.current !== null) put(at(e), mode.current); }}
          onPointerUp={() => { mode.current = null; }} onPointerCancel={() => { mode.current = null; }}
        >
          <rect x={ox} y={oy} width={size * s} height={size * s} fill="transparent" />
          {focus && <rect x={ox + cur[0] * s} y={oy + cur[1] * s} width={s} height={s} fill="none" stroke={C.b} strokeWidth={3} />}
        </g>
      )}
      <T x={180} y={320} bold>{facts(m.area, m.edge, show)}</T>
    </Stage>
  );
}

export default function AreaGrid(p: ToolProps) {
  const v = V.of(p);
  const mode = v.src('mode');
  const show = !!p.out;
  if (mode === 'paint') {
    const name = v.bind('c')!;
    const def = p.claim.vars[name]!;
    return <PaintGrid cells={String(p.vars[name])} size={'cells' in def ? def.cells : 8} onChange={p.set && ((c) => p.set!(name, c))} show={show} mini={p.mini} />;
  }
  if (mode === 'compare') {
    const [w, h, w2, h2] = [v.n('w'), v.n('h'), v.n('w2'), v.n('h2')];
    const across = Math.max(12, w, w2), down = Math.max(12, h, h2);
    const s = Math.min(160 / across, 190 / down);
    const one = (x: number, a: number, b: number, hue: string, name: string, ka: string, kb: string) => {
      const cells = rectCells(a, b), m = measure(packCells(cells));
      return (
        <g>
          <T x={x + 80} y={14} bold>{name}</T>
          <Lines x={x} y={22} w={Math.floor(160 / s)} h={Math.floor(190 / s)} s={s} />
          <Cells cells={cells} x={x} y={22} s={s} hue={hue} count={show && !p.mini} /><Outline cells={cells} x={x} y={22} s={s} />
          <T x={x + 80} y={232} size={13} bold>{`Area ${orAsk(show, String(m.area))}`}</T><T x={x + 80} y={250} size={13}>{`Edge ${orAsk(show, String(m.edge))}`}</T>
          <Grip p={p} name={v.bind(ka)} x={x + a * s} y={22 + (b * s) / 2} value={(px) => (px - x) / s} />
          <Grip p={p} name={v.bind(kb)} x={x + (a * s) / 2} y={22 + b * s} value={(_, py) => (py - 22) / s} />
        </g>
      );
    };
    return <Stage h={260} mini={p.mini} label={`Two shapes. A is ${w} by ${h}. B is ${w2} by ${h2}.`}>{one(12, w, h, C.a, `A: ${w} × ${h}`, 'w', 'h')}{one(188, w2, h2, C.b, `B: ${w2} × ${h2}`, 'w2', 'h2')}</Stage>;
  }
  if (mode === 'scale') {
    const [w, h, k] = [v.n('w'), v.n('h'), v.n('k', 2)];
    const big = Math.max(w, h) * Math.max(k, 1);
    const s = Math.min(16, 190 / Math.max(big, 8));
    const small = rectCells(w, h);
    return (
      <Stage h={262} mini={p.mini} label={`A ${w} by ${h} shape, and the same shape with sides ${k} times as long.`}>
        <T x={70} y={14} bold>{`${w} × ${h}`}</T><T x={250} y={14} bold>{`sides × ${k}`}</T>
        <Lines x={8} y={22} w={Math.floor(130 / s)} h={Math.floor(200 / s)} s={s} /><Cells cells={small} x={8} y={22} s={s} hue={C.a} /><Outline cells={small} x={8} y={22} s={s} />
        <Lines x={155} y={22} w={Math.floor(198 / s)} h={Math.floor(200 / s)} s={s} />
        {show ? seq(k * k).map((i) => {
          const cx = 155 + (i % k) * w * s, cy = 22 + Math.floor(i / k) * h * s;
          return <g key={i} className={p.mini ? undefined : 'fly'} style={{ animationDelay: `${i * 160}ms` }}><Cells cells={small} x={cx} y={cy} s={s} hue={i % 2 === Math.floor(i / k) % 2 ? C.a : C.c} /><Outline cells={small} x={cx} y={cy} s={s} /></g>;
        }) : <rect x={155} y={22} width={k * w * s} height={k * h * s} fill="none" stroke={C.ink} strokeWidth={2} strokeDasharray="6 5" />}
        <T x={70} y={250} bold>{`Area ${w * h}`}</T><T x={250} y={250} bold>{show ? `Area ${k * k * w * h} = ${k * k} ${k === 1 ? 'copy' : 'copies'}` : 'Area ?'}</T>
        <Grip p={p} name={v.bind('w')} x={8 + w * s} y={22 + (h * s) / 2} value={(px) => (px - 8) / s} /><Grip p={p} name={v.bind('h')} x={8 + (w * s) / 2} y={22 + h * s} value={(_, py) => (py - 22) / s} />
      </Stage>
    );
  }
  if (mode === 'cut') {
    const [w, h, c, slide] = [v.n('w'), v.n('h'), v.n('c'), v.n('s')];
    const s = 17, cut = Math.min(c, w);
    const left = rectCells(cut, h), right = rectCells(w - cut, h);
    const x2 = 20 + (cut + (slide ? 1 : 0)) * s, y2 = 20 + Math.min(slide, 8) * s * 0.5;
    return (
      <Stage h={260} mini={p.mini} label={`A ${w} by ${h} shape cut after column ${cut}. The second piece slid down by ${slide}.`}>
        <Lines x={20} y={20} w={19} h={12} s={s} />
        <Cells cells={left} x={20} y={20} s={s} hue={C.a} count={show && !p.mini} /><Outline cells={left} x={20} y={20} s={s} />
        <g className="slide"><Cells cells={right} x={x2} y={y2} s={s} hue={C.b} count={show && !p.mini} /><Outline cells={right} x={x2} y={y2} s={s} /></g>
        <T x={180} y={254} bold>{show ? `${cut * h} + ${(w - cut) * h} = ${w * h} squares` : `Before the cut: ${w * h} squares. Now: ?`}</T>
        <Grip p={p} name={v.bind('c')} x={20 + cut * s} y={20} value={(px) => (px - 20) / s} />
        <Grip p={p} name={v.bind('s')} x={x2 + ((w - cut) * s) / 2} y={y2 + h * s} value={(_, py) => (py - 20 - h * s) / (s * 0.5)} hue={C.b} />
      </Stage>
    );
  }
  if (mode === 'tri') {
    const [b, h] = [v.n('b'), v.n('h')];
    const s = Math.min(26, 330 / Math.max(b, 12), 190 / Math.max(h, 8));
    const x = 15, y = 12, cells = rectCells(b, h);
    return (
      <Stage h={236} mini={p.mini} label={`A triangle with base ${b} and height ${h}, inside its box.`}>
        <Lines x={x} y={y} w={Math.floor(330 / s)} h={Math.floor(196 / s)} s={s} />
        <Cells cells={cells} x={x} y={y} s={s} hue={C.soft} /><Outline cells={cells} x={x} y={y} s={s} />
        <path d={`M${x} ${y + h * s}h${b * s}L${x} ${y}z`} fill={C.a} stroke={C.ink} strokeWidth={2.5} />
        {show && <path d={`M${x + b * s} ${y}H${x}L${x + b * s} ${y + h * s}z`} fill={C.b} fillOpacity={0.75} stroke={C.ink} strokeWidth={2} strokeDasharray="5 4" className="pop" />}
        <T x={180} y={230} bold>{`Box ${b * h} squares. Triangle ${orAsk(show, String((b * h) / 2))}`}</T>
        <Grip p={p} name={v.bind('b')} x={x + b * s} y={y + h * s} value={(px) => (px - x) / s} /><Grip p={p} name={v.bind('h')} x={x} y={y + h * s} value={(_, py) => (py - y) / s} hue={C.b} />
      </Stage>
    );
  }
  const loop = mode === 'loop';
  const w = v.n('w'), h = loop ? v.n('half') - w : v.n('h');
  const s = Math.min(24, 330 / Math.max(w, 12), 190 / Math.max(h, 10)), x = 15, y = 10;
  const cells = rectCells(w, h), m = measure(packCells(cells));
  return (
    <Stage h={236} mini={p.mini} label={`A ${w} by ${h} rectangle${loop ? ` made from a loop of string ${m.edge} long` : ''}.`}>
      <Lines x={x} y={y} w={Math.floor(330 / s)} h={Math.floor(196 / s)} s={s} />
      <Cells cells={cells} x={x} y={y} s={s} hue={C.a} count={show && !p.mini} /><Outline cells={cells} x={x} y={y} s={s} />
      {show && w > 0 && <Tag x={x + (w * s) / 2} y={y + (h * s) / 2 + 5}>{`${w} × ${h} = ${m.area}`}</Tag>}
      <T x={180} y={230} bold>{loop ? `String = ${m.edge}   Area = ${orAsk(show, String(m.area))}` : facts(m.area, m.edge, show)}</T>
      <Grip p={p} name={v.bind('w')} x={x + w * s} y={y + (h * s) / 2} value={(px) => (px - x) / s} />
      {v.bind('h') !== v.bind('w') && <Grip p={p} name={v.bind('h')} x={x + (w * s) / 2} y={y + h * s} value={(_, py) => (py - y) / s} />}
    </Stage>
  );
}
