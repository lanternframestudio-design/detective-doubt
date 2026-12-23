import { fmt } from '../engine/expr';
import { C, HUES, seq, Stage, T, V, type ToolProps } from './kit';

export default function Ruler(p: ToolProps) {
  const v = V.of(p), bars = v.items('bars'), top = Math.max(...bars.map((b) => b.n('v')));
  const step = [1, 2, 5, 10, 20, 50, 100, 200].find((s) => top / s <= 10) ?? 100, end = Math.ceil(top / step) * step, X = (n: number) => 16 + (n / end) * 326;
  const name = Object.keys(p.claim.vars)[0], per = name ? bars[0]!.n('v') / Math.max(1, Number(p.vars[name])) : 1;
  return (
    <Stage h={96 + bars.length * 42} mini={p.mini} label={`A ruler up to ${end} centimetres. ${bars.map((b) => b.t('T')).join('. ')}.`}>
      {bars.map((b, i) => <g key={i}><rect x={16} y={10 + i * 42} width={X(b.n('v')) - 16} height={18} rx={9} fill={HUES[i % 4]} stroke={C.ink} strokeWidth={2.5} /><T x={18} y={43 + i * 42} anchor="start" size={12} bold>{b.t('T')}</T></g>)}
      <g transform={`translate(0 ${16 + bars.length * 42})`} className="tap" onClick={(e) => { if (!p.set || !name) return; const svg = e.currentTarget.ownerSVGElement!, m = svg.getScreenCTM()!, x = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()).x, d = p.claim.vars[name]!; if (Array.isArray(d)) p.set(name, Math.max(d[0], Math.min(d[1], Math.round((((x - 16) / 326) * end) / per)))); }}>
        <rect x={10} y={0} width={340} height={44} rx={4} fill={C.d} stroke={C.ink} strokeWidth={2.5} />
        {seq((end / step) * 10 + 1).map((i) => <line key={i} x1={X((i * step) / 10)} x2={X((i * step) / 10)} y1={0} y2={i % 10 ? (i % 5 ? 7 : 11) : 17} stroke={C.ink} strokeWidth={i % 10 ? 1 : 2.2} />)}
        {seq(end / step + 1).map((i) => <T key={i} x={X(i * step)} y={34} size={11} bold>{i * step}</T>)}
      </g>
      <T x={180} y={80 + bars.length * 42} size={13} bold>{p.out ? `The ruler reads ${fmt(bars.at(-1)!.n('v') === top ? top : bars[bars.length > 1 && bars[0]!.n('v') < top ? 1 : 0]!.n('v'))} cm` : 'centimetres'}</T>
    </Stage>
  );
}
