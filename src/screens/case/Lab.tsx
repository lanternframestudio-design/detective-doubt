import { useMemo, useState } from 'react';
import { allowed, scopeOf, setupKey, setupText, tagsOf } from '../../engine/claim';
import { fill } from '../../engine/expr';
import { runsOn, type CaseState, type Note } from '../../engine/machine';
import { compute } from '../../engine/sandbox';
import type { VarValue, Vars } from '../../engine/types';
import { Person, type Mood } from '../../art/Character';
import { TOOL_INFO } from '../../tools';
import { useProgress } from '../../store/progress';
import { HootSays, NewWords, Speak, StepTitle } from '../../ui/bits';
import { sfx } from '../../ui/sound';
import { Dials, ShowMath, Tool } from './ToolPanel';
import type { StepProps } from './parts';
import { claimText, nameOf } from './parts';

export function EvidenceNote({ s, n, i }: { s: CaseState; n: Note; i: number }) {
  const who = s.suspects[n.suspect]!;
  return (
    <li className="note" data-testid="note">
      <div style={{ background: '#fffdf7', border: '2px solid var(--line)', marginBottom: 4 }}><Tool claim={who.claim} params={who.params} vars={n.vars} out={n} mini /></div>
      <p><strong>Test {i + 1}.</strong> {setupText(who.claim, who.params, n.vars)}</p><p>{n.rT}</p>
      {n.same ? <span className="stamp same">SAME</span> : <span className="stamp slam">LIE!</span>}
    </li>
  );
}
export function Lab({ s, send, cast }: StepProps) {
  const [sel, setSel] = useState(0);
  const [hist, setHist] = useState<Vars[][]>(() => s.suspects.map((x) => [x.start]));
  const [math, setMath] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fresh, setFresh] = useState(-1);
  const tested = useProgress((p) => p.tested);
  const who = s.suspects[sel]!, claim = who.claim, vars = hist[sel]!.at(-1)!;
  const key = setupKey(vars);
  const note = s.notes.find((n) => n.suspect === sel && n.key === key) ?? null;
  const ok = useMemo(() => allowed(claim, scopeOf(claim, who.params, vars)), [claim, who.params, vars]);
  const put = (v: Vars) => setHist((h) => h.map((x, i) => (i === sel ? [...x, v].slice(-60) : x)));
  const set = (name: string, value: VarValue) => { if (vars[name] !== value) put({ ...vars, [name]: value }); };
  const toolProps = { claim, params: who.params, vars, set, out: note };
  const hints = s.hints[sel] ?? 0;
  const run = async () => {
    if (busy) return;
    setBusy(true);
    sfx('run');
    try {
      const outcome = await compute(claim, 'run', claim, who.params, vars);
      send({ type: 'RUN', suspect: sel, vars, outcome });
      setFresh(s.notes.length);
      tested(tagsOf(claim, vars), !outcome.same);
      setTimeout(() => sfx(outcome.same ? 'same' : 'crack'), 260);
      if (!outcome.same) setTimeout(() => sfx('stamp'), 620);
    } finally { setBusy(false); }
  };
  const cracked = note && !note.same && s.notes.indexOf(note) === fresh;
  const mood: Mood = note ? (note.same ? 'happy' : 'shock') : runsOn(s, sel).some((n) => !n.same) ? 'nervous' : 'sure';
  return (
    <div className="stack">
      <StepTitle>Experiment Lab</StepTitle>
      <div className="row" role="tablist" aria-label="Whose claim to test">
        {s.suspects.map((x, i) => <button key={x.claim.id} role="tab" aria-selected={i === sel} className="btn small" onClick={() => { setSel(i); setMath(false); }}>{nameOf(cast[i]!)} <span className="muted" style={{ color: 'inherit' }}>({runsOn(s, i).length})</span>{runsOn(s, i).some((n) => !n.same) ? ' LIE!' : ''}</button>)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '76px 1fr', gap: 16, alignItems: 'end' }}><Person who={cast[sel]!} mood={mood} /><div className="bubble side row" style={{ flexWrap: 'nowrap', justifyContent: 'space-between' }}><span>“{claimText(who)}”</span><Speak text={claimText(who)} /></div></div>
      <div className="lab-grid" style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 330px), 1fr))', alignItems: 'start' }}>
        <section className={`card stack ${cracked ? 'cracking' : ''}`} key={cracked ? `c${fresh}` : 'tool'} aria-label="Tool">
          <div className="row" style={{ justifyContent: 'space-between' }}><h2 className="sub">{TOOL_INFO[claim.tool].name}</h2><div className="row" style={{ gap: 6 }}><button className="btn small" disabled={hist[sel]!.length < 2} onClick={() => setHist((h) => h.map((x, i) => (i === sel ? x.slice(0, -1) : x)))}>Undo</button><button className="btn small" onClick={() => put(who.start)}>Reset</button></div></div>
          <div className="tool-box" data-testid="tool"><Tool {...toolProps} /></div>
          <p className="sr" aria-live="polite">{ok ? setupText(claim, who.params, vars) : fill(claim.whenT ?? '', who.params)}</p>
          <Dials p={toolProps} />
          {!ok && <p role="status" style={{ fontWeight: 700 }}>{fill(claim.whenT ?? 'Change the setup first.', who.params)}</p>}
          <button className="btn go big" style={{ width: '100%' }} onClick={() => void run()} disabled={!ok || !!note || busy || s.budget <= 0} data-testid="run">{note ? 'Already tested. Change something' : s.budget <= 0 ? 'No tests left' : `RUN (${s.budget} left)`}</button>
          {s.budget <= 0 && <div className="row"><p>You can accuse now. Or Hoot can find 3 more tests. That costs a star.</p><button className="btn small" onClick={() => send({ type: 'REFILL' })}>Get 3 more tests</button></div>}
        </section>
        <div className="stack">
          <section aria-live="polite" aria-label="Result">
            {note ? (
              <div className={`card stack ${cracked ? 'pop' : ''}`} data-testid="result">
                <div className="versus"><div><strong>{nameOf(cast[sel]!)} says</strong><p>{note.pT}</p></div><div><strong>Real result</strong><p>{note.rT}</p></div></div>
                <div className={`verdict ${note.same ? 'yes' : 'no'}`}>{!note.same && <svg viewBox="0 0 40 40" width={34} aria-hidden="true"><path className="split" pathLength={1} d="M22 1l-8 13 9 6-10 8 6 11" fill="none" stroke="currentColor" strokeWidth={5} strokeLinejoin="round" /></svg>}{note.same ? 'SAME' : 'DIFFERENT'}</div>
                <button className="btn small" aria-expanded={math} onClick={() => setMath(!math)}>{math ? 'Hide the maths' : 'Show me the maths'}</button>
                {math && <ShowMath claim={claim} params={who.params} vars={vars} out={note} />}
              </div>
            ) : <div className="card"><p>Move the picture or the dials. Setting up is free. Then press RUN to see what really happens.</p></div>}
          </section>
          <HootSays live>{hints === 0 ? 'Whooo says so? Pick a setup that could break the claim.' : fill(claim.hints[hints - 1]!, who.params)}
            <div className="row" style={{ marginTop: 6 }}><button className="btn small" disabled={hints >= 3} onClick={() => { sfx('hoot'); send({ type: 'HINT', suspect: sel }); }}>{hints >= 3 ? 'No more hints' : `Hint ${hints + 1} of 3`}</button></div></HootSays>
          {hints > 0 && <NewWords text={claim.hints.slice(0, hints).join(' ')} />}
          <button className="btn hot big" style={{ width: '100%' }} onClick={() => send({ type: 'OPEN_ACCUSE' })}>Make your case</button>
        </div>
      </div>
      <section aria-label="Evidence board"><h2 className="sub">Evidence board</h2>
        {s.notes.length ? <ol style={{ listStyle: 'none', padding: 0, display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', marginTop: 8 }}>{s.notes.map((n, i) => <EvidenceNote key={i} s={s} n={n} i={i} />)}</ol> : <p className="muted">Every test you run gets pinned here.</p>}
      </section>
    </div>
  );
}
