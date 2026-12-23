import { useEffect, useMemo, useState } from 'react';
import { drawParams, allowed, scopeOf, setupKey, startVars } from '../engine/claim';
import { fill } from '../engine/expr';
import { tasks } from '../engine/tasks';
import { BANDS, TOOLS, type Claim, type ToolName, type VarValue } from '../engine/types';
import { TOOL_INFO } from '../tools';
import { useProgress } from '../store/progress';
import { REPEAT } from '../engine/machine';
import { Loading, Page, tellWhy } from '../ui/bits';
import AreaStudio from '../tools/AreaStudio';
import { Dials, ShowMath, Tool } from './case/ToolPanel';
import { loadBand } from '../content';

function Bench({ claim }: { claim: Claim }) {
  const params = useMemo(() => drawParams(claim, 'free'), [claim]);
  const [vars, setVars] = useState(() => startVars(claim, params, 'free'));
  const [ran, setRan] = useState('');
  const ok = allowed(claim, scopeOf(claim, params, vars)), out = ok && ran === setupKey(vars) && !claim.code ? tasks.run(claim, params, vars) : null;
  const [code, setCode] = useState<ReturnType<typeof tasks.run> | null>(null);
  const shown = claim.code ? (ran === setupKey(vars) ? code : null) : out;
  const p = { claim, params, vars, set: (k: string, v: VarValue) => setVars((o) => ({ ...o, [k]: v })), out: shown };
  const run = async () => { if (!ok || shown) { tellWhy(ok ? REPEAT : fill(claim.whenT ?? 'Change the setup.', params)); return; } if (claim.code) { const { inSandbox } = await import('../engine/sandbox'); setCode(await inSandbox('run', claim, params, vars)); } setRan(setupKey(vars)); };
  return (
    <div className="card stack"><p><strong>Idea to play with:</strong> “{fill(claim.say, params)}”</p><div className="tool-box"><Tool {...p} /></div><Dials p={p} />
      {!ok && <p role="status"><strong>{fill(claim.whenT ?? 'Change the setup.', params)}</strong></p>}
      <button className="btn go big" onClick={() => void run()}>RUN</button>
      <div aria-live="polite">{shown && <ShowMath claim={claim} params={params} vars={vars} out={shown} />}</div></div>
  );
}
export default function FreeLab() {
  const band = useProgress((s) => s.band) ?? 'g34';
  const [all, setAll] = useState<Claim[] | null>(null), [tool, setTool] = useState<ToolName>('AreaGrid'), [n, setN] = useState(0);
  useEffect(() => { let live = true; void Promise.all([band, ...BANDS.filter((b) => b !== band)].map(loadBand)).then((x) => { if (live) setAll(x.flatMap((b) => b.claims)); }); return () => { live = false; }; }, [band]);
  const list = (all ?? []).filter((c) => c.tool === tool), claim = list[n % Math.max(1, list.length)];
  return (
    <Page back="/hq" title="Back to HQ">
      <h1>Free Lab</h1><p style={{ margin: '4px 0 14px' }}>Pick any tool. Test as much as you like. Nothing is scored here.</p>
      <label style={{ display: 'block', maxWidth: 420, fontWeight: 700 }}>Tool<select className="field" value={tool} onChange={(e) => { setTool(e.target.value as ToolName); setN(0); }}>{TOOLS.map((t) => <option key={t} value={t}>{TOOL_INFO[t].name}</option>)}</select></label>
      <p style={{ margin: '8px 0 14px' }}>{TOOL_INFO[tool].what}</p>
      {tool === 'AreaGrid' && <AreaStudio />}
      {!all ? <Loading what="Setting up the tools" /> : claim && <section style={{ marginTop: 20, maxWidth: 720 }} className="stack"><div className="row" style={{ justifyContent: 'space-between' }}><h2>Try a claim</h2><button className="btn small" onClick={() => setN(n + 1)}>Another idea ({(n % list.length) + 1} of {list.length})</button></div><Bench key={claim.id} claim={claim} /></section>}
    </Page>
  );
}
