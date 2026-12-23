import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { drawParams, runClaim, startVars } from '../engine/claim';
import { buildDraft, encodeClaim, EXAMPLE, type Dial, type Draft, type Picture } from '../engine/custom';
import { inSandbox } from '../engine/sandbox';
import { BANDS, type Band, type Liar } from '../engine/types';
import type { Report } from '../engine/validate';
import { BAND_INFO, useProgress } from '../store/progress';
import { Btn, copy, download, Page } from '../ui/bits';
import { Dials, Tool } from './case/ToolPanel';

const PICTURES: [Picture, string][] = [['NumberLine', 'Number line'], ['BalanceScale', 'Balance scale'], ['CalculatorTrace', 'Calculator']];
const Field = ({ label, help, children }: { label: string; help?: string; children: ReactNode }) => <label style={{ display: 'block' }}><strong>{label}</strong>{help && <span className="muted" style={{ display: 'block', fontSize: '0.95rem' }}>{help}</span>}{children}</label>;

function Preview({ claim }: { claim: Liar }) {
  const params = useMemo(() => drawParams(claim, 'p'), [claim]), [vars, setVars] = useState(() => startVars(claim, params, 'p'));
  const p = { claim, params, vars, out: runClaim(claim, params, vars), set: (k: string, v: number | string) => setVars((o) => ({ ...o, [k]: v })) };
  return <div className="stack"><h3>Try it</h3><div className="tool-box"><Tool {...p} /></div><Dials p={p} /><p>{p.out.pT}. {p.out.rT}. <strong>{p.out.same ? 'SAME' : 'DIFFERENT'}</strong></p></div>;
}
export default function Studio() {
  const mine = useProgress((s) => s.band);
  const [d, setD] = useState<Draft>({ ...EXAMPLE, band: mine ?? 'g56' }), [busy, setBusy] = useState(false), [msg, setMsg] = useState(''), file = useRef<HTMLInputElement>(null);
  const [done, setDone] = useState<{ claim: Liar | null; report: Report } | null>(null);
  const put = (x: Partial<Draft>) => { setD((o) => ({ ...o, ...x })); setDone(null); setMsg(''); };
  const dial = (i: number, x: Partial<Dial>) => put({ dials: d.dials.map((q, j) => (j === i ? { ...q, ...x } : q)) });
  const text = (k: Exclude<keyof Draft, 'dials' | 'band' | 'picture'>, label: string, help?: string, max = 120) => <Field label={label} help={help}><input className="field" name={k} value={d[k]} maxLength={max} onChange={(e) => put({ [k]: e.target.value })} /></Field>;
  const check = async (raw: unknown) => {
    setBusy(true); setMsg('');
    try { setDone(await inSandbox('check', raw, 4000)); } catch { setDone({ claim: null, report: { id: '', errors: ['The check took too long. Use fewer steps or simpler rules.'], warnings: [], tested: 0, exhaustive: false, breakRate: 0, breakers: [], fixes: { good: 0, bad: 0 } } }); } finally { setBusy(false); }
  };
  const load = async (f: File | undefined) => { if (!f) return; try { if (f.size > 100_000) throw new Error('big'); await check(JSON.parse(await f.text())); } catch { setMsg('That file is not a claim.'); } };
  const link = done?.claim ? `${location.href.split('#')[0]}#/custom?d=${encodeClaim(done.claim)}` : '';
  return (
    <Page back="/hq" title="Back to HQ" wide>
      <h1>Author Studio</h1><p style={{ maxWidth: 720, margin: '6px 0 16px' }}>Write a rule that sounds right but breaks. The checker tests it the same way it tests ours. Then share the link. The whole claim travels in the link, so nothing is uploaded.</p>
      <div style={{ display: 'grid', gap: 22, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', alignItems: 'start' }}>
        <form className="stack" onSubmit={(e) => { e.preventDefault(); void check(buildDraft(d)); }}>
          <fieldset className="card stack"><legend className="legend">1. The claim</legend>
            <Field label="Grade"><select className="field" value={d.band} onChange={(e) => put({ band: e.target.value as Band })}>{BANDS.map((b) => <option key={b} value={b}>{BAND_INFO[b].grade}</option>)}</select></Field>
            {text('title', 'Name of the mistake', undefined, 40)}{text('say', 'What the person says', 'Short, and very sure of itself.')}{text('truth', 'What is really true')}</fieldset>
          <fieldset className="card stack"><legend className="legend">2. The numbers players can change</legend>
            {d.dials.map((x, i) => <div key={i} className="stack" style={{ borderTop: i ? '2px dashed var(--line)' : undefined, paddingTop: i ? 10 : 0 }}><Field label={`Name of number “${x.name}”`}><input className="field" value={x.label} maxLength={30} onChange={(e) => dial(i, { label: e.target.value })} /></Field>
              <div className="row">{(['min', 'max', 'step'] as const).map((k) => <label key={k} style={{ width: 96, fontWeight: 700 }}>{{ min: 'Lowest', max: 'Highest', step: 'Jump by' }[k]}<input className="field" type="number" step="any" value={x[k]} onChange={(e) => dial(i, { [k]: Number(e.target.value) })} /></label>)}</div></div>)}
            <div className="row">{d.dials.length < 3 && <button type="button" className="btn small" onClick={() => put({ dials: [...d.dials, { name: 'abc'[d.dials.length]!, label: `Number ${d.dials.length + 1}`, min: 1, max: 10, step: 1 }] })}>Add a number</button>}{d.dials.length > 1 && <button type="button" className="btn small" onClick={() => put({ dials: d.dials.slice(0, -1) })}>Remove the last one</button>}</div></fieldset>
          <fieldset className="card stack"><legend className="legend">3. The rules</legend>
            <p className="muted">Use the letters above with + − * / ^ and brackets. You can also use sqrt, abs, min, max and round.</p>
            {text('rule', 'The wrong rule', 'What the claim would work out.', 80)}{text('real', 'The real rule', undefined, 80)}{text('other', 'One more wrong rule', 'A tempting wrong part for the repair step.', 80)}{text('unit', 'Unit word (optional)', 'Like squares, or cm.', 16)}
            <Field label="Picture"><select className="field" value={d.picture} onChange={(e) => put({ picture: e.target.value as Picture })}>{PICTURES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></Field></fieldset>
          <fieldset className="card stack"><legend className="legend">4. Hints and reasons</legend>{text('hint1', 'Hint 1: a nudge')}{text('hint2', 'Hint 2: what to try')}{text('hint3', 'Hint 3: a full setup')}{text('why', 'The true reason')}{text('wrong1', 'A wrong reason')}{text('wrong2', 'Another wrong reason')}{text('lesson', 'What to remember')}<p className="muted">The checker can test numbers, but it cannot read your reasons. Read them once more yourself.</p></fieldset>
          <div className="row"><Btn className="btn go big" why={busy && 'The checker is still working. Wait a moment.'}>{busy ? 'Checking…' : 'Check my claim'}</Btn><button type="button" className="btn" onClick={() => file.current?.click()}>Open a claim file</button><input ref={file} type="file" accept=".json" hidden onChange={(e) => { void load(e.target.files?.[0]); e.target.value = ''; }} /></div>
        </form>
        <section className="card stack" aria-live="polite" style={{ position: 'sticky', top: 8 }} data-testid="checked"><h2>Checker</h2>
          {msg && <p><strong>{msg}</strong></p>}
          {!done ? <p>Press “Check my claim”. The checker will try to break it for you.</p> : done.claim ? <>
            <p className="chip" style={{ background: 'var(--good)', color: '#fff' }}>✓ All checks passed</p>
            <p>“{done.claim.say}”</p><p>I ran {done.report.tested.toLocaleString('en')} setups{done.report.exhaustive ? ' (all of them)' : ''}. It breaks in {Math.round(done.report.breakRate * 100)}% of them.</p>
            <ul style={{ paddingLeft: 20, listStyle: 'disc' }}>{done.report.breakers.map((b) => <li key={b}>{b}</li>)}</ul>
            <div className="row"><Link className="btn go" to={link.slice(link.indexOf('#') + 1)}>Play it</Link><button className="btn" onClick={() => void copy(link).then((ok) => setMsg(ok ? 'Link copied.' : 'Your browser blocked copying. Use “Play it”, then copy the address.'))}>Copy link</button><button className="btn" onClick={() => download(`${done.claim!.id}.json`, JSON.stringify(done.claim, null, 2))}>Save as a file</button></div>
            <Preview key={done.claim.id} claim={done.claim} />
          </> : <><p className="chip" style={{ background: 'var(--bad)', color: '#fff' }}>✗ Not ready yet</p><ul style={{ paddingLeft: 20, listStyle: 'disc' }}>{done.report.errors.map((e, i) => <li key={i}>{e}</li>)}</ul></>}
        </section>
      </div>
    </Page>
  );
}
