/** Shared parts for every tool: reading the view, drag handles that also work from the keyboard, and a drawing stage. */
import { useId, useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { compile, fill, run, type Scope, type Val } from '../engine/expr';
import { isRange, labelOf, scopeOf, valuesOf, type Outcome, type Params } from '../engine/claim';
import type { Claim, VarValue, Vars, View, ViewValue } from '../engine/types';

export const LOWEST = 'This is as low as it goes.', HIGHEST = 'This is as high as it goes.';
export interface ToolProps {
  claim: Claim;
  params: Params;
  vars: Vars;
  /** Missing when the tool is only a picture. */
  set?: (name: string, value: VarValue) => void;
  /** The result, only after RUN. Tools hide their measurements until then. */
  out: Outcome | null;
  mini?: boolean;
}

/** Reads one level of a claim's view. Strings are expressions, keys ending in T are sentences. */
export class V {
  constructor(private raw: View, readonly scope: Scope, private claim: Claim, private params: Params) {}
  static of(p: ToolProps) { return new V(p.claim.view, scopeOf(p.claim, p.params, p.vars), p.claim, p.params); }
  has(k: string) { return this.raw[k] !== undefined; }
  val(k: string): Val | undefined { const r = this.raw[k]; return typeof r === 'string' ? run(r, this.scope) : typeof r === 'number' || typeof r === 'boolean' ? r : undefined; }
  n(k: string, d = 0): number { const v = this.val(k); return typeof v === 'number' && Number.isFinite(v) ? v : d; }
  on(k: string) { return this.val(k) === true; }
  t(k: string, d = '') { const r = this.raw[k]; return typeof r === 'string' ? fill(r, this.scope) : d; }
  src(k: string, d = '') { const r = this.raw[k]; return typeof r === 'string' ? r : d; }
  list(k: string): number[] { const v = this.val(k); return Array.isArray(v) ? v : []; }
  items(k: string): V[] { const r = this.raw[k]; return Array.isArray(r) ? r.filter((x): x is View => typeof x === 'object' && !Array.isArray(x)).map((x) => new V(x, this.scope, this.claim, this.params)) : []; }
  strips(k: string): V[][] { const r = this.raw[k]; return Array.isArray(r) ? r.map((row) => (row as View[]).map((x) => new V(x, this.scope, this.claim, this.params))) : []; }
  strings(k: string): string[] { const r = this.raw[k]; return Array.isArray(r) ? r.filter((x): x is string => typeof x === 'string') : []; }
  rows(k: string): { v: number; known: boolean; bind?: string }[][] {
    const r = this.raw[k];
    return Array.isArray(r) ? r.map((row) => (row as ViewValue[]).map((c) => ({ v: Number(run(String(c), this.scope)), known: this.knownSrc(String(c)), bind: this.bindSrc(String(c)) }))) : [];
  }
  fn(k: string) { const c = compile(this.src(k)); return (x: number) => { const y = c.run({ ...this.scope, x }); return typeof y === 'number' ? y : NaN; }; }
  private bindSrc(s: string) { return Object.hasOwn(this.claim.vars, s) ? s : undefined; }
  bind(k: string) { return this.bindSrc(this.src(k)); }
  private knownSrc(s: string) { return this.bindSrc(s) !== undefined || compile(s).names.every((n) => Object.hasOwn(this.params, n)); }
  /** True when the player set this value, so showing it gives nothing away. */
  known(k: string) { const r = this.raw[k]; return typeof r !== 'string' || this.knownSrc(r); }
}

export const C = { ink: 'var(--ink)', a: 'var(--tool-a)', b: 'var(--tool-b)', c: 'var(--tool-c)', d: 'var(--tool-d)', grid: 'var(--tool-grid)', paper: 'var(--tool-paper)', soft: 'var(--tool-soft)' };
export const HUES = [C.a, C.b, C.c, C.d];

export function Stage({ w = 360, h, label, mini, children, onKeyDown, tabIndex }: { w?: number; h: number; label: string; mini?: boolean; children: ReactNode; onKeyDown?: (e: KeyboardEvent) => void; tabIndex?: number }) {
  const id = useId();
  if (mini) return <svg viewBox={`0 0 ${w} ${h}`} className="stage mini" aria-hidden="true">{children}</svg>;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="stage" role="group" aria-labelledby={id} onKeyDown={onKeyDown} tabIndex={tabIndex}>
      <title id={id}>{label}</title>
      {children}
    </svg>
  );
}
export function T({ x, y, children, size = 13, anchor = 'middle', bold, fill: f = C.ink, className }: { x: number; y: number; children: ReactNode; size?: number; anchor?: 'start' | 'middle' | 'end'; bold?: boolean; fill?: string; className?: string }) {
  return <text x={x} y={y} fontSize={size} textAnchor={anchor} fontWeight={bold ? 700 : 500} fill={f} className={className}>{children}</text>;
}
/** A label with a paper background, readable on top of any picture. */
export function Tag({ x: at, y, children, size = 13 }: { x: number; y: number; children: string; size?: number }) {
  const w = children.length * size * 0.56 + 12, x = Math.max(w / 2 + 2, Math.min(358 - w / 2, at));
  return (
    <g className="pop">
      <rect x={x - w / 2} y={y - size} width={w} height={size * 1.5} rx={6} fill={C.paper} stroke={C.ink} strokeWidth={1.5} />
      <T x={x} y={y + 1} size={size} bold>{children}</T>
    </g>
  );
}

export function svgPoint(e: PointerEvent<SVGElement>): [number, number] {
  const svg = e.currentTarget.ownerSVGElement ?? (e.currentTarget as unknown as SVGSVGElement);
  const m = svg.getScreenCTM();
  if (!m) return [0, 0];
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  return [p.x, p.y];
}
export function nearest(p: ToolProps, name: string, raw: number): VarValue {
  const def = p.claim.vars[name]!;
  if (isRange(def)) {
    const k = Math.round((Math.max(def[0], Math.min(def[1], raw)) - def[0]) / def[2]);
    return Math.round((def[0] + k * def[2]) * 1e6) / 1e6;
  }
  return valuesOf(def).reduce((a, b) => (Math.abs(Number(b) - raw) < Math.abs(Number(a) - raw) ? b : a));
}
export function nudge(p: ToolProps, name: string, by: number): VarValue {
  const vals = valuesOf(p.claim.vars[name]!);
  const i = vals.findIndex((v) => v === p.vars[name]);
  return vals[Math.max(0, Math.min(vals.length - 1, i + by))]!;
}
/** A round grip on a picture. Drag it, or focus it and use the arrow keys. */
export function Grip({ p, name, x, y, value, hue = C.d, r = 11 }: { p: ToolProps; name?: string; x: number; y: number; value: (px: number, py: number) => number; hue?: string; r?: number }) {
  const down = useRef(false);
  if (!p.set || p.mini || !name) return null;
  const set = p.set;
  const vals = valuesOf(p.claim.vars[name]!);
  const go = (v: VarValue) => { if (v !== p.vars[name]) set(name, v); };
  const key = (e: KeyboardEvent) => {
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5, Home: -999, End: 999 }[e.key];
    if (by === undefined) return;
    e.preventDefault();
    go(nudge(p, name, by));
  };
  return (
    <g
      role="slider" tabIndex={0} aria-label={fill(labelOf(p.claim.vars[name]!), { ...p.params, ...p.vars })} aria-valuemin={0} aria-valuemax={vals.length - 1} aria-valuenow={vals.indexOf(p.vars[name]!)} aria-valuetext={String(p.vars[name])}
      className="grip" onKeyDown={key}
      onPointerDown={(e) => { down.current = true; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => { if (down.current) go(nearest(p, name, value(...svgPoint(e)))); }}
      onPointerUp={() => { down.current = false; }} onPointerCancel={() => { down.current = false; }}
    >
      <circle cx={x} cy={y} r={22} fill="transparent" />
      <circle cx={x} cy={y} r={r} fill={hue} stroke={C.paper} strokeWidth={3} />
      <circle cx={x} cy={y} r={r + 1.5} fill="none" stroke={C.ink} strokeWidth={1.5} />
    </g>
  );
}
export const seq = (n: number) => Array.from({ length: Math.max(0, Math.floor(n + 1e-9)) }, (_, i) => i);
/** Shows a value, or a question mark until the test is run. */
export const orAsk = (show: boolean, s: string) => (show ? s : '?');
