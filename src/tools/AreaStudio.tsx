/** The full Area Grid: every mode on one bench, with live measuring, undo and reset. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { measure, packCells, parseCells, rectCells } from '../engine/grid';
import { Outline, PaintGrid } from './AreaGrid';
import { C, HIGHEST, LOWEST, seq, Stage, T, type ToolProps } from './kit';
import AreaGrid from './AreaGrid';
import { Btn } from '../ui/bits';
import type { Claim, Vars, VarDef, View } from '../engine/types';

const MODES = ['Paint', 'Rectangle', 'Scale', 'Cut and Move', 'Triangle', 'Fixed Edge', 'Compare'] as const;
type Mode = (typeof MODES)[number];
const bench = (vars: Record<string, VarDef>, view: View): Claim => ({ id: 'studio', band: 'g34', tier: 1, tool: 'AreaGrid', title: '', say: '', truth: '', kind: 'honest', twinOf: '', gen: {}, vars, view, p: '1', r: '1', pT: '', rT: '', hints: ['', '', ''], why: ['', ''], wrong: [], lesson: '' });
const SETUPS: Partial<Record<Mode, { claim: Claim; start: Vars; tell: (v: Record<string, number>) => string }>> = {
  Scale: { claim: bench({ w: [1, 8, 1, 'Wide'], h: [1, 8, 1, 'High'], k: [1, 3, 1, 'Times bigger'] }, { mode: 'scale', w: 'w', h: 'h', k: 'k' }), start: { w: 3, h: 2, k: 2 }, tell: (v) => `Sides are ${v.k} times as long. Area is ${v.k! ** 2} times as big.` },
  'Cut and Move': { claim: bench({ w: [2, 10, 1, 'Wide'], h: [1, 8, 1, 'High'], c: [1, 9, 1, 'Cut after'], s: [0, 8, 1, 'Slide'] }, { mode: 'cut', w: 'w', h: 'h', c: 'c', s: 's' }), start: { w: 7, h: 4, c: 3, s: 3 }, tell: (v) => `The pieces still have ${v.w! * v.h!} squares.` },
  Triangle: { claim: bench({ b: [1, 12, 1, 'Base'], h: [1, 12, 1, 'Height'] }, { mode: 'tri', b: 'b', h: 'h' }), start: { b: 6, h: 4 }, tell: (v) => `The triangle is half of the box: ${(v.b! * v.h!) / 2} squares.` },
  'Fixed Edge': { claim: bench({ w: [1, 11, 1, 'Wide'] }, { mode: 'loop', half: '12', w: 'w' }), start: { w: 4 }, tell: (v) => `The string stays 24 long. The area is ${v.w! * (12 - v.w!)}.` },
  Compare: { claim: bench({ w: [1, 12, 1, 'A wide'], h: [1, 12, 1, 'A high'], w2: [1, 12, 1, 'B wide'], h2: [1, 12, 1, 'B high'] }, { mode: 'compare', w: 'w', h: 'h', w2: 'w2', h2: 'h2' }), start: { w: 12, h: 1, w2: 4, h2: 4 }, tell: (v) => `A: area ${v.w! * v.h!}, edge ${2 * (v.w! + v.h!)}. B: area ${v.w2! * v.h2!}, edge ${2 * (v.w2! + v.h2!)}.` },
};
const EMPTY = 'Paint a square first.', INSIDE = 'The cut must stay inside the shape.';
/** Counts up through the squares, then the edges, so the numbers mean something. */
function Measure({ cells }: { cells: string }) {
  const m = measure(cells), [n, setN] = useState<number | null>(null);
  const total = m.area + m.edge;
  useEffect(() => setN(null), [cells]);
  useEffect(() => {
    if (n === null || n >= total) return;
    const still = document.documentElement.dataset.calm === 'on' || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = setTimeout(() => setN(still ? total : n + 1), still ? 0 : Math.max(18, 900 / total));
    return () => clearTimeout(t);
  }, [n, total]);
  const area = n === null ? m.area : Math.min(n, m.area), edge = n === null ? m.edge : Math.max(0, n - m.area);
  return <div className="row" style={{ justifyContent: 'space-between' }}><p data-testid="measure" style={{ fontWeight: 800, fontSize: '1.15rem' }}><span>Area = {area} {area === 1 ? 'square' : 'squares'}</span>, <span>Edge length = {edge}</span></p><p>Width {m.width}, height {m.height}</p><Btn className="btn small" onClick={() => setN(0)} why={!m.area && EMPTY}>Measure (count them)</Btn></div>;
}
function DrawRect({ size, onDone, cells }: { size: number; cells: string; onDone: (c: string) => void }) {
  const [box, setBox] = useState<[number, number, number, number] | null>(null), from = useRef<[number, number] | null>(null), s = 288 / size;
  const at = (e: React.PointerEvent<SVGSVGElement>) => { const r = e.currentTarget.getBoundingClientRect(), k = 360 / r.width; return [Math.max(0, Math.min(size - 1, Math.floor(((e.clientX - r.left) * k - 36) / s))), Math.max(0, Math.min(size - 1, Math.floor(((e.clientY - r.top) * k - 8) / s)))] as [number, number]; };
  const show = box ? rectCells(box[2], box[3], box[0], box[1]) : parseCells(cells);
  return (
    <svg viewBox="0 0 360 306" className="stage paint" aria-hidden="true" data-testid="rect-draw" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); from.current = at(e); setBox([...from.current, 1, 1]); }} onPointerMove={(e) => { if (!from.current) return; const [a, b] = from.current, [x, y] = at(e); setBox([Math.min(a, x), Math.min(b, y), Math.abs(x - a) + 1, Math.abs(y - b) + 1]); }} onPointerUp={() => { if (box) onDone(packCells(rectCells(box[2], box[3], box[0], box[1]))); from.current = null; setBox(null); }}>
      {seq(size + 1).map((i) => <path key={i} d={`M${36 + i * s} 8v288M36 ${8 + i * s}h288`} stroke={C.grid} strokeWidth={0.8} />)}{show.map(([x, y]) => <rect key={`${x},${y}`} x={36 + x * s} y={8 + y * s} width={s} height={s} fill={C.a} stroke={C.paper} />)}<Outline cells={show} x={36} y={8} s={s} />{box && <T x={36 + (box[0] + box[2] / 2) * s} y={8 + (box[1] + box[3] / 2) * s + 5} bold>{`${box[2]} × ${box[3]}`}</T>}
    </svg>
  );
}
export default function AreaStudio() {
  const [mode, setMode] = useState<Mode>('Paint'), [size, setSize] = useState(12), [hist, setHist] = useState<string[]>([packCells(rectCells(3, 2, 2, 2))]), [big, setBig] = useState(1);
  const [vals, setVals] = useState<Partial<Record<Mode, Vars[]>>>({}), [zoom, setZoom] = useState(false), view = useRef<HTMLDivElement>(null);
  const cells = hist.at(-1)!, put = (c: string) => { setBig(1); setHist((h) => [...h, c].slice(-80)); };
  const set = SETUPS[mode], log = vals[mode] ?? (set ? [set.start] : []), now = log.at(-1);
  const change = (v: Vars) => setVals((o) => ({ ...o, [mode]: [...log, v].slice(-80) }));
  const fits = (v: Vars) => mode !== 'Cut and Move' || Number(v.c) < Number(v.w);
  const tool: ToolProps | null = set && now ? { claim: set.claim, params: {}, vars: now, out: { p: 1, r: 1, same: true, pT: '', rT: '' }, set: (k, v) => { const n = { ...now, [k]: v }; if (fits(n)) change(n); } } : null;
  const m = measure(cells), free = mode === 'Paint' || mode === 'Rectangle';
  const rect = (dw: number, dh: number) => { const w = Math.max(1, Math.min(size, (m.width || 1) + dw)), h = Math.max(1, Math.min(size, (m.height || 1) + dh)); put(packCells(rectCells(w, h))); };
  const body: ReactNode = mode === 'Paint' ? <PaintGrid cells={cells} size={size} onChange={put} show /> : mode === 'Rectangle' ? <DrawRect size={size} cells={cells} onDone={put} /> : tool && <AreaGrid {...tool} />;
  const up = parseCells(cells), s2 = 340 / Math.max(8, (m.width || 1) * big), left = Math.min(...up.map((c) => c[0])), top = Math.min(...up.map((c) => c[1]));
  return (
    <section className="card stack" aria-label="Area Grid bench" style={{ maxWidth: 720 }}>
      <div className="options" role="group" aria-label="Mode">{MODES.map((k) => <button key={k} className="btn" aria-pressed={mode === k} onClick={() => setMode(k)}>{k}</button>)}</div>
      <div className="row"><Btn className="btn small" why={(free ? hist : log).length < 2 && 'Nothing to undo yet.'} onClick={() => (free ? setHist((h) => h.slice(0, -1)) : setVals((o) => ({ ...o, [mode]: log.slice(0, -1) })))}>Undo</Btn><button className="btn small" onClick={() => (free ? put('') : set && change(set.start))}>{free ? 'Clear' : 'Reset'}</button>
        {free && <label className="row" style={{ gap: 6, fontWeight: 700 }}>Grid<select className="field" aria-label="Grid size" style={{ width: 'auto' }} value={size} onChange={(e) => { const n = Number(e.target.value); setSize(n); put(packCells(parseCells(cells).filter((c) => c[0] < n && c[1] < n))); }}>{[6, 8, 12, 16, 24].map((n) => <option key={n} value={n}>{n} by {n}</option>)}</select></label>}
        {free && <button className="btn small" aria-pressed={zoom} onClick={() => setZoom(!zoom)}>Zoom</button>}</div>
      {free && zoom && <div className="row" role="group" aria-label="Move the zoomed grid">{([['Left', -1, 0], ['Right', 1, 0], ['Up', 0, -1], ['Down', 0, 1]] as const).map(([n, x, y]) => <button key={n} className="btn small" onClick={() => view.current?.scrollBy({ left: x * 120, top: y * 120 })}>{n}</button>)}</div>}
      <div ref={view} data-testid="bench" style={{ overflow: free && zoom ? 'auto' : undefined, maxHeight: free && zoom ? 460 : undefined }}><div style={{ width: free && zoom ? '200%' : undefined }} className={free && zoom ? undefined : 'tool-box'}>{body}</div></div>
      {mode === 'Rectangle' && <div className="row"><span>Drag on the grid, or use these:</span><button className="btn small" onClick={() => rect(1, 0)}>Wider</button><button className="btn small" onClick={() => rect(-1, 0)}>Thinner</button><button className="btn small" onClick={() => rect(0, 1)}>Taller</button><button className="btn small" onClick={() => rect(0, -1)}>Shorter</button></div>}
      {free ? <><p className="sr" aria-live="polite">{`Area ${m.area}, edge length ${m.edge}.`}</p><Measure cells={cells} /><div className="row"><strong>Scale it:</strong>{[2, 3].map((k) => <Btn key={k} className="btn small" aria-pressed={big === k} why={!m.area && EMPTY} onClick={() => setBig(big === k ? 1 : k)}>×{k}</Btn>)}</div>
        {big > 1 && <div data-testid="scaled"><Stage h={Math.min(520, m.height * big * s2 + 12)} label={`The shape with sides ${big} times as long.`}>{up.map(([x, y], i) => seq(big * big).map((k) => <rect key={`${x},${y},${k}`} x={8 + ((x - left) * big + (k % big)) * s2} y={6 + ((y - top) * big + Math.floor(k / big)) * s2} width={s2} height={s2} fill={k ? C.c : C.a} stroke={C.paper} className="fly" style={{ animationDelay: `${Math.min(1200, i * 30 + k * 160)}ms` }} />))}</Stage><p aria-live="polite"><strong>New area = {m.area * big * big} squares.</strong> Each old square became {big} × {big} = {big * big} squares. New edge length = {m.edge * big}.</p></div>}</>
        : set && now && <p aria-live="polite" style={{ fontWeight: 700 }}>{set.tell(now as Record<string, number>)}</p>}
      {tool && <div className="row">{Object.entries(set!.claim.vars).map(([k, d]) => Array.isArray(d) && <span key={k} className="chip" style={{ padding: 2 }}><Btn className="btn small icon" aria-label={`${d[3]}: less`} why={Number(now![k]) <= d[0] ? LOWEST : !fits({ ...now, [k]: Number(now![k]) - 1 }) && INSIDE} onClick={() => tool.set!(k, Number(now![k]) - 1)}>−</Btn>{d[3]} {now![k]}<Btn className="btn small icon" aria-label={`${d[3]}: more`} why={Number(now![k]) >= d[1] ? HIGHEST : !fits({ ...now, [k]: Number(now![k]) + 1 }) && INSIDE} onClick={() => tool.set!(k, Number(now![k]) + 1)}>+</Btn></span>)}</div>}
    </section>
  );
}
