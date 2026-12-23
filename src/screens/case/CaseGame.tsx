import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { LazyMotion, MotionConfig } from 'framer-motion';
import { score, step, type CaseEvent, type CaseState } from '../../engine/machine';
import { rng, shuffle } from '../../engine/rng';
import { compute } from '../../engine/sandbox';
import { makeTranscript, shareText } from '../../engine/transcript';
import type { CaseDef, Claim, Liar } from '../../engine/types';
import { CAST, DrSure } from '../../art/Character';
import { useProgress } from '../../store/progress';
import { Confetti, copy, download, HootSays, Loading, Page, Stars, StepTitle } from '../../ui/bits';
import { sfx } from '../../ui/sound';
import { Lab } from './Lab';
import { Accuse, claimText, Comic, Explain, Fix, LiarCard, Lineup } from './parts';

export type Mode = 'case' | 'tutorial' | 'daily' | 'assignment' | 'custom';
export interface GameProps { def: CaseDef; claims: Claim[]; seed: string; mode: Mode; back: string; after?: ReactNode; onAgain: () => void }
const features = () => import('./motion').then((x) => x.default);

function coach(s: CaseState): string | null {
  const last = s.notes.at(-1);
  switch (s.phase) {
    case 'lineup': return 'Hello! I am Hoot. I doubt everything. Read the three claims. One of them breaks. Then open the lab.';
    case 'lab':
      if (!last) return 'This is a tool. Move the picture or turn a dial. That is free. Then press RUN to test the claim.';
      if (s.notes.some((n) => !n.same)) return 'CRACK! The claim and the real result do not match. That is proof. Press “Make your case”.';
      if (s.notes.length === 1) return 'SAME. So the claim worked this time. One good test is not enough! Change the setup, or test another person.';
      return 'Still SAME. Try a different person at the top. Look for the claim that breaks.';
    case 'accuse': return 'Pick the person with a LIE! note. You have proof, so be brave.';
    case 'fix': return 'Now repair the rule. Put the right parts in the gaps, then test it.';
    case 'explain': return 'Last step. A good detective can say why it broke.';
    default: return null;
  }
}
export default function CaseGame({ def, claims, seed, mode, back, after, onAgain }: GameProps) {
  const [s, setS] = useState<CaseState | null>(null);
  const start = useRef(0);
  const saved = useRef(false);
  const save = useProgress();
  const cast = useMemo(() => shuffle(rng('cast' + seed + def.id), CAST.map((_, i) => i)).slice(0, 3), [seed, def.id]);
  useEffect(() => {
    let live = true;
    saved.current = false;
    setS(null);
    void compute(claims, 'build', def, claims, seed).then((x) => { if (live) { setS(x); start.current = Date.now(); } });
    return () => { live = false; };
  }, [def, claims, seed]);
  const send = (e: CaseEvent) => setS((x) => (x ? step(x, e, Math.round((Date.now() - start.current) / 1000)) : x));
  const phase = s?.phase;
  const record = useMemo(() => (s && phase === 'results' ? makeTranscript(s, { caseId: def.id, caseTitle: def.title, band: def.band, seed, student: save.nickname || 'Player', date: new Date().toISOString() }, (i) => claimText(s.suspects[i]!)) : null), [s, phase, def, seed, save.nickname]);
  useEffect(() => {
    if (!s || phase !== 'results' || saved.current || !record) return;
    saved.current = true;
    const sc = score(s), p = useProgress.getState();
    p.keepTranscript(record);
    if (!sc.closed) return;
    sfx('win');
    const liar = s.liar === null ? undefined : s.suspects[s.liar]!.claim.id;
    if (mode === 'tutorial') p.tutorialDone(def.band);
    if (mode === 'case' || mode === 'assignment' || mode === 'daily') p.finishCase(def.band, mode === 'daily' ? `daily-${seed}` : def.id, { stars: sc.stars, points: sc.points, runs: s.notes.length }, liar);
    if (mode === 'tutorial' && liar) p.finishCase(def.band, 'tutorial', { stars: sc.stars, points: sc.points, runs: s.notes.length }, liar);
    if (mode === 'daily') p.saveDaily(`${seed}-${def.band}`, { stars: sc.stars, share: shareText(s, `Daily ${seed}`, '') });
  }, [s, phase, record, mode, def, seed]);
  if (!s) return <Page back={back} title={def.title}><Loading what="Opening the case" /></Page>;
  const props = { s, send, cast, def, seed };
  const tip = mode === 'tutorial' ? coach(s) : null;
  return (
    <LazyMotion features={features} strict><MotionConfig reducedMotion={save.settings.calm ? 'always' : 'user'}>
      <Page back={back} title={def.title} bar={phase !== 'intro' && phase !== 'results' ? <><span className="chip" style={{ color: 'var(--ink)' }}>Tests {s.budget}</span><span className="chip" style={{ color: 'var(--ink)' }} role="img" aria-label={`Trust hearts: ${s.hearts} of 3`}>{'♥'.repeat(s.hearts)}{'♡'.repeat(3 - s.hearts)}</span></> : null}>
        <div className="stack" data-testid={`phase-${phase}`}>
          {tip && <HootSays live>{tip}</HootSays>}
          {s.message && (phase === 'lab' || phase === 'accuse') && <p role="alert" className="card" style={{ background: 'var(--tool-soft)', fontWeight: 700 }}>{s.message}</p>}
          {phase === 'intro' && <Comic def={def} cast={cast} onDone={() => send({ type: 'START' })} />}
          {phase === 'lineup' && <Lineup {...props} />}
          {(phase === 'lab' || phase === 'accuse') && <div hidden={phase !== 'lab'}><Lab {...props} /></div>}
          {phase === 'accuse' && <Accuse {...props} />}
          {phase === 'fix' && <Fix {...props} />}
          {phase === 'explain' && <Explain {...props} />}
          {phase === 'results' && record && <Results s={s} def={def} mode={mode} seed={seed} record={record} after={after} onAgain={onAgain} />}
        </div>
      </Page>
    </MotionConfig></LazyMotion>
  );
}
function Results({ s, def, mode, seed, record, after, onAgain }: { s: CaseState; def: CaseDef; mode: Mode; seed: string; record: ReturnType<typeof makeTranscript>; after?: ReactNode; onAgain: () => void }) {
  const sc = score(s), liar = s.liar === null ? null : (s.suspects[s.liar]!.claim as Liar);
  const [msg, setMsg] = useState('');
  const share = shareText(s, mode === 'daily' ? `Daily ${seed}` : def.title, location.href.split('#')[0]!);
  if (!sc.closed) return <div className="stack"><StepTitle>The case went cold</StepTitle><HootSays mood="sad">All three trust hearts are gone. That happens to every detective. Look for a DIFFERENT note before you accuse.</HootSays><div className="row"><button className="btn go big" onClick={onAgain}>Try again with new numbers</button><button className="btn" onClick={() => download(`transcript-${def.id}.json`, JSON.stringify(record, null, 2))}>Save my Thinking Transcript</button></div></div>;
  return (
    <div className="stack">
      <Confetti />
      <StepTitle>{s.liar === null ? 'Case closed: everyone was honest!' : 'Case closed!'}</StepTitle>
      {def.outro && <div className="card" style={{ display: 'grid', gridTemplateColumns: '110px 1fr', gap: 16, alignItems: 'center' }}><DrSure mood="sad" /><div className="stack">{def.outro.map((o) => <p key={o}>{o}</p>)}</div></div>}
      <div style={{ display: 'grid', gap: 18, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', alignItems: 'start' }}>
        <section className="card stack"><p style={{ fontSize: '2.6rem', lineHeight: 1 }}><Stars n={sc.stars} /></p>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}><li>{'✓'} Closed the case</li><li>{sc.withinPar ? '✓' : '✗'} Used {s.par} tests or fewer (you used {s.notes.length})</li><li>{sc.clean ? '✓' : '✗'} No wrong accusation or wrong answer</li></ul>
          <p><strong>{sc.points} points.</strong> {sc.hints ? `${sc.hints} ${sc.hints === 1 ? 'hint' : 'hints'} used.` : 'No hints used.'}</p></section>
        {liar ? <LiarCard claim={liar} big /> : <div className="card"><h2 className="sub">No liar here</h2><p>You tested everyone in different ways and nothing broke. It takes skill to say “this one is true”.</p></div>}
      </div>
      <section className="card stack"><h2 className="sub">Share</h2><pre style={{ fontFamily: 'inherit', whiteSpace: 'pre-wrap', margin: 0 }} data-testid="share">{share}</pre>
        <div className="row"><button className="btn small" onClick={() => void copy(share).then((ok) => setMsg(ok ? 'Copied.' : 'Select the text above to copy it.'))}>Copy result</button><button className="btn small" data-testid="save-transcript" onClick={() => { download(`transcript-${def.id}.json`, JSON.stringify(record, null, 2)); setMsg('Saved. Give this file to your teacher.'); }}>Save my Thinking Transcript</button><span role="status">{msg}</span></div></section>
      <div className="row">{after}<button className="btn" onClick={onAgain}>Play again with new numbers</button></div>
    </div>
  );
}
