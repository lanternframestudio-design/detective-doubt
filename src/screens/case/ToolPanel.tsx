import { Suspense } from 'react';
import { fill, pretty } from '../../engine/expr';
import { isRange, labelOf, scopeOf, setupText, valuesOf, type Outcome, type Params } from '../../engine/claim';
import type { Claim, VarValue, Vars } from '../../engine/types';
import { TOOL_VIEWS } from '../../tools';
import { nudge, type ToolProps } from '../../tools/kit';
import { Loading } from '../../ui/bits';

export function Tool(p: ToolProps) {
  const View = TOOL_VIEWS[p.claim.tool];
  return <Suspense fallback={p.mini ? <div style={{ height: 90 }} /> : <Loading what="Getting the tool" />}><View {...p} /></Suspense>;
}
const STAMPS: [string, string][] = [['Square', '1,1;2,1;1,2;2,2'], ['Line', '1,1;2,1;3,1;4,1;5,1'], ['L', '1,1;1,2;1,3;2,3;3,3'], ['U', '1,1;1,2;1,3;2,3;3,1;3,2;3,3'], ['Ring', '1,1;2,1;3,1;1,2;3,2;1,3;2,3;3,3'], ['Clear', '']];
/** The dials do everything the picture does, so no drag is ever needed. */
export function Dials({ p }: { p: ToolProps & { set: (n: string, v: VarValue) => void } }) {
  const scope = scopeOf(p.claim, p.params, p.vars);
  return (
    <div className="dials">
      {Object.entries(p.claim.vars).map(([k, d]) => {
        const v = p.vars[k]!, own = labelOf(d).includes('{'), label = fill(labelOf(d), scope);
        if ('cells' in d) return <fieldset key={k} className="dial"><legend className="top">Start from a shape</legend><div className="options">{STAMPS.map(([n, c]) => <button key={n} className="btn" onClick={() => p.set(k, c)}>{n}</button>)}</div></fieldset>;
        if (!isRange(d) && (typeof d.o[0] === 'string' || d.o.length <= 6)) {
          const opts = [...new Set(d.o)];
          return <fieldset key={k} className="dial"><legend className="top">{label}</legend><div className="options">{opts.map((o) => <button key={String(o)} className="btn" aria-pressed={o === v} onClick={() => p.set(k, o)}>{String(o)}</button>)}</div></fieldset>;
        }
        const vals = valuesOf(d), at = vals.indexOf(v), id = `dial-${k}`;
        return (
          <div key={k} className="dial">
            <div className="top"><label htmlFor={id}>{label}</label>{!own && <output htmlFor={id}>{String(v).replace('-', '−')}</output>}</div>
            <div className="turn">
              <button className="btn" aria-label={`${label}: less`} onClick={() => p.set(k, nudge(p, k, -1))} disabled={at <= 0}>−</button>
              <input id={id} type="range" min={0} max={vals.length - 1} step={1} value={at} aria-valuetext={own ? label : String(v)} onChange={(e) => p.set(k, vals[Number(e.target.value)]!)} />
              <button className="btn" aria-label={`${label}: more`} onClick={() => p.set(k, nudge(p, k, 1))} disabled={at >= vals.length - 1}>+</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
const FRIENDLY = /^(?:[\d\s+\-*/^().,%]|\b(?:sqrt|lg|sind|cosd|tand|max|min|abs|rectArea|rectEdge|cubes|round|pi|[a-zA-Z]\d?)\b)+$/;
/** Links the picture to the rule: letters first, then the numbers the player chose. */
export function ShowMath({ claim, params, vars, out }: { claim: Claim; params: Params; vars: Vars; out: Outcome }) {
  const row = (title: string, src: string, words: string) => {
    const nice = FRIENDLY.test(src) && /[a-zA-Z]/.test(src);
    return <div><strong>{title}</strong>{nice ? <p>{pretty(src)} <span aria-hidden="true">→</span><span className="sr">becomes</span> {pretty(src, { ...params, ...vars })}</p> : null}<p>{words}</p></div>;
  };
  return <div className="card stack"><h3>Show me the maths</h3><p className="muted">{setupText(claim, params, vars)}</p>{row('The claim', claim.p, out.pT)}{row('What the tool found', claim.r, out.rT)}</div>;
}
