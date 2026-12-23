import { useEffect, useState } from 'react';
import { m } from 'framer-motion';
import { drawParams, type ExplainTask, type Slots } from '../../engine/claim';
import { fill } from '../../engine/expr';
import { canAccuse, canClearAll, proofOn, runsOn, testedWell, type CaseEvent, type CaseState, type Suspect } from '../../engine/machine';
import { compute } from '../../engine/sandbox';
import type { Lamp } from '../../engine/tasks';
import type { CaseDef, Liar } from '../../engine/types';
import { CAST, DrSure, Hoot, Person } from '../../art/Character';
import { Scene } from '../../art/Scene';
import { useProgress } from '../../store/progress';
import { Btn, HootSays, NewWords, Speak, StepTitle, tellWhy } from '../../ui/bits';
import { sfx } from '../../ui/sound';

export interface StepProps { s: CaseState; send: (e: CaseEvent) => void; cast: number[]; def: CaseDef; seed: string }
export const nameOf = (i: number) => CAST[i % CAST.length]!.name;
export const claimText = (x: Suspect) => fill(x.claim.say, x.params);

const Caption = ({ children }: { children: string }) => <p style={{ background: 'var(--amber)', color: '#1f2a5a', borderBottom: '3px solid var(--line)', padding: '8px 12px', fontWeight: 700, minHeight: 74 }}>{children}</p>;
export function Comic({ def, cast, onDone }: { def: CaseDef; cast: number[]; onDone: () => void }) {
  const calm = useProgress((q) => q.settings.calm);
  const panels = [
    { t: def.story[0], art: <div style={{ position: 'absolute', width: '32%', right: '6%', bottom: -6 }}><Hoot mood="think" /></div> },
    { t: def.story[1], art: def.boss ? <div style={{ position: 'absolute', width: '42%', left: '29%', bottom: -6 }}><DrSure /></div> : <div style={{ position: 'absolute', width: '42%', left: '8%', bottom: -6 }}><Person who={cast[0]!} mood="think" /></div> },
    { t: def.noLiar ? 'Three people are very sure. Is anyone wrong? Test them all.' : 'Three people are very sure. They cannot all be right.', art: <div style={{ position: 'absolute', inset: 'auto 2% -6px', display: 'flex' }}>{cast.map((c) => <Person key={c} who={c} mood="sure" />)}</div> },
  ];
  return (
    <div className="stack">
      <div className="row" style={{ justifyContent: 'space-between' }}><div><p className="muted">{def.place}</p><StepTitle>{def.title}</StepTitle></div><button className="btn" onClick={onDone}>Skip the comic</button></div>
      <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))' }}>
        {panels.map((p, i) => (
          <m.figure key={i} className="card" style={{ padding: 0, margin: 0, overflow: 'hidden' }} initial={calm ? false : { opacity: 0, y: 24, rotate: i - 1 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ delay: i * 0.25, type: 'spring', stiffness: 220, damping: 20 }}>
            <figcaption><Caption>{p.t}</Caption></figcaption><div style={{ position: 'relative', aspectRatio: '4 / 3', overflow: 'hidden' }}><Scene name={def.scene} />{p.art}</div>
          </m.figure>
        ))}
      </div>
      <button className="btn go big" onClick={onDone}>Meet the suspects</button>
    </div>
  );
}
export function Lineup({ s, send, cast }: StepProps) {
  const text = s.suspects.map(claimText).join(' ');
  return (
    <div className="stack">
      <StepTitle>Who sounds wrong to you?</StepTitle>
      <p>{s.liar === null ? 'Everyone may be honest this time. You must test to find out.' : 'One claim breaks. Two are always true. A claim that sounds right can still be wrong.'}</p>
      <div style={{ display: 'grid', gap: 26, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))', alignItems: 'end' }}>
        {s.suspects.map((x, i) => (
          <article key={x.claim.id} data-testid="suspect">
            <div className="bubble"><p>“{claimText(x)}”</p><div style={{ textAlign: 'right' }}><Speak text={claimText(x)} /></div></div>
            <div style={{ width: 150, margin: '14px auto 0' }}><Person who={cast[i]!} mood="sure" /></div><p style={{ textAlign: 'center' }}><strong>{nameOf(cast[i]!)}</strong>, {CAST[cast[i]! % CAST.length]!.job}</p>
          </article>
        ))}
      </div>
      <NewWords text={text} />
      <button className="btn go big" onClick={() => send({ type: 'OPEN_LAB' })}>Open the lab</button>
    </div>
  );
}
export function Accuse({ s, send, cast }: StepProps) {
  const clear = canClearAll(s), [asked, setAsked] = useState(-1);
  return (
    <div className="stack">
      <StepTitle>Who is wrong?</StepTitle>
      <p>A wrong pick costs one trust heart. You need a DIFFERENT note to prove a lie.</p>
      <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))' }}>
        {s.suspects.map((x, i) => {
          const c = canAccuse(s, i), proof = proofOn(s, i);
          return <article key={x.claim.id} className="card stack"><div style={{ display: 'grid', gridTemplateColumns: '80px 1fr', gap: 10, alignItems: 'center' }}><Person who={cast[i]!} mood={proof ? 'nervous' : 'sure'} /><p>“{claimText(x)}”</p></div><p>{runsOn(s, i).length} {runsOn(s, i).length === 1 ? 'test' : 'tests'}. {proof ? <strong>You have proof of a lie.</strong> : 'No proof of a lie.'}</p><Btn className="btn hot" style={{ width: '100%' }} why={!c.ok && c.why} onClick={() => { setAsked(i); send({ type: 'ACCUSE', suspect: i }); }}>Accuse {nameOf(cast[i]!)}</Btn>{!c.ok && <p style={{ fontWeight: 700 }}>{c.why}</p>}{asked === i && s.message && <div role="alert"><HootSays>{s.message}</HootSays></div>}</article>;
        })}
      </div>
      <div className="card row" style={{ justifyContent: 'space-between' }}><p>{clear.ok ? testedWell(s) ? 'You tested everyone well. Is nobody lying?' : 'Is nobody lying? A few tests can miss a lie. A wrong answer costs one heart.' : clear.why}</p><Btn className="btn cool" why={!clear.ok && clear.why} onClick={() => send({ type: 'ALL_HONEST' })}>Everyone is honest</Btn></div>
      <button className="btn" onClick={() => send({ type: 'BACK_TO_LAB' })}>Back to the lab</button>
    </div>
  );
}
const PLACED = 'This part is in a gap. Tap that gap to take it out.';
export function Fix({ s, send }: StepProps) {
  const who = s.suspects[s.liar!]!, claim = who.claim as Liar, fx = claim.fix;
  const label = (t: string) => (fx.code ? t : fill(t, who.params));
  const n = new Set(fx.t.match(/\[\d\]/g)).size;
  const [slots, setSlots] = useState<Slots>(() => Array<number | null>(n).fill(null));
  const [held, setHeld] = useState<number | null>(null);
  const [lamps, setLamps] = useState<Lamp[] | null>(null);
  const [over, setOver] = useState(false);
  const place = (slot: number, tile: number | null) => { setLamps(null); setHeld(null); setSlots((q) => q.map((x, i) => (i === slot ? tile : x === tile ? null : x))); sfx('tap'); };
  const tap = (t: number) => { if (slots.includes(t)) tellWhy(PLACED); else setHeld(held === t ? null : t); };
  const stop = over ? 'Your rule works. Press “Explain it”.' : slots.includes(null) ? 'Fill every gap first.' : '';
  const parts = label(fx.t).split(/(\[\d\])/);
  const rule = label(fx.t).replace(/\[(\d)\]/g, (_, i: string) => { const t = fx.tiles[slots[Number(i)] ?? -1]; return t ? label(t[0]) : '___'; });
  const test = async () => {
    const l = await compute(claim, 'bench', claim, who.params, slots);
    setLamps(l);
    const pass = l.every((x) => x.pass);
    l.forEach((_, i) => setTimeout(() => sfx('lamp'), i * 90));
    setTimeout(() => sfx(pass ? 'win' : 'wrong'), l.length * 90 + 80);
    if (pass) setOver(true);
    if (!pass) send({ type: 'FIX', pass, rule });
  };
  const body = parts.map((p, i) => {
    const mm = /^\[(\d)\]$/.exec(p);
    if (!mm) return <span key={i}>{p}</span>;
    const k = Number(mm[1]), t = slots[k];
    return <button key={i} data-slot={k} className={`slot ${t != null ? 'full' : ''}`} aria-label={t != null ? `Gap ${k + 1}: ${label(fx.tiles[t]![0])}. Press to clear.` : `Gap ${k + 1}, empty${held !== null ? '. Press to place the part' : '. Pick a part first'}`} onClick={() => place(k, held)}>{t != null ? label(fx.tiles[t]![0]) : '?'}</button>;
  });
  return (
    <div className="stack">
      <StepTitle>Fix the broken rule</StepTitle>
      <p>Drag parts into the gaps. Or tap a part, then tap a gap. Tap a full gap to clear it. Hidden tests will check your rule.</p>
      <div className="card">{fx.code ? <pre className="rule">{body}</pre> : <p className="rule">{body}</p>}</div>
      <div className="row" role="group" aria-label="Parts">
        {fx.tiles.map((t, i) => <m.button key={i} className="btn tile" aria-pressed={held === i} title={slots.includes(i) ? PLACED : undefined} aria-disabled={slots.includes(i) || undefined} drag={!slots.includes(i)} dragSnapToOrigin whileDrag={{ scale: 1.08, zIndex: 9 }} onTap={() => tap(i)} onDragEnd={(e) => { const q = e as PointerEvent; const el = document.elementsFromPoint(q.clientX, q.clientY).map((x) => x.closest<HTMLElement>('[data-slot]')).find(Boolean); if (el) place(Number(el.dataset.slot), i); }}>{label(t[0])}</m.button>)}
      </div>
      <div className="row"><Btn className="btn go big" why={stop} onClick={() => void test()}>Test my rule</Btn>{stop && <span>{stop}</span>}</div>
      {lamps && <section aria-live="polite" aria-label="Hidden tests" className="stack"><h2 className="sub">{lamps.filter((l) => l.pass).length} of {lamps.length} lamps are green</h2><ul style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', padding: 0, margin: 0, listStyle: 'none' }}>{lamps.map((l, i) => <li key={i} className={`lamp ${l.pass ? 'on' : 'off'}`}><i aria-hidden="true">{l.pass ? '✓' : '✗'}</i><span>{l.text}: <strong>{l.pass ? 'works' : 'breaks'}</strong></span></li>)}</ul></section>}
      {over ? <HootSays mood="happy">The rule works now! Next, tell us why the old one broke.<div style={{ marginTop: 8 }}><button className="btn go" onClick={() => send({ type: 'FIX', pass: true, rule })}>Explain it</button></div></HootSays> : s.message && lamps && <HootSays>{s.message}</HootSays>}
    </div>
  );
}
const KINDS: ExplainTask['kind'][] = ['pick', 'order', 'cloze'];
export function Explain({ s, send, def, seed }: StepProps) {
  const i = s.liar ?? def.n % 3, who = s.suspects[i]!, claim = who.claim;
  const [task, setTask] = useState<ExplainTask | null>(null);
  const [one, setOne] = useState<number | null>(null);
  const [order, setOrder] = useState<number[]>([]);
  const [gaps, setGaps] = useState<(number | null)[]>([]);
  const proof = s.notes.find((n) => n.suspect === i && (s.liar === null || !n.same))?.vars;
  useEffect(() => {
    let live = true;
    void compute(claim, 'explain', claim, who.params, KINDS[def.n % 3]!, seed, proof).then((t) => { if (!live) return; setTask(t); if (t.kind === 'order') setOrder(t.cards.map((_, k) => k)); if (t.kind === 'cloze') setGaps(t.blanks.map(() => null)); });
    return () => { live = false; };
    // The task is fixed once the step opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!task) return <p role="status">Getting your proof…</p>;
  const ready = task.kind === 'pick' ? one !== null : task.kind === 'order' || gaps.every((g) => g !== null);
  const stop = ready ? '' : task.kind === 'pick' ? 'Pick an answer first.' : 'Fill every gap first.';
  const check = () => {
    const right = task.kind === 'pick' ? one === task.right : task.kind === 'order' ? order.every((x, k) => x === task.right[k]) : task.blanks.every((b, k) => gaps[k] === b.right);
    const answer = task.kind === 'pick' ? task.options[one!]! : task.kind === 'order' ? order.map((x) => task.cards[x]).join(' / ') : task.blanks.map((b, k) => b.options[gaps[k]!]).join(' / ');
    sfx(right ? 'win' : 'wrong');
    send({ type: 'EXPLAIN', right, answer });
  };
  const move = (k: number, by: number) => setOrder((o) => { const a = [...o], j = k + by; [a[k], a[j]] = [a[j]!, a[k]!]; return a; });
  return (
    <div className="stack" data-testid={`explain-${task.kind}`}>
      <StepTitle>{task.ask}</StepTitle>
      <div className="bubble" style={{ maxWidth: 640 }}>“{claimText(who)}”</div>
      <div style={{ height: 6 }} />
      {task.kind === 'pick' && <div role="radiogroup" aria-label={task.ask} className="stack">{task.options.map((o, k) => <button key={o} role="radio" aria-checked={one === k} className="btn" style={{ width: '100%', justifyContent: 'flex-start', textAlign: 'left' }} onClick={() => setOne(k)}><span aria-hidden="true">{one === k ? '●' : '○'}</span> {o}</button>)}</div>}
      {task.kind === 'order' && <ol style={{ padding: 0, margin: 0, listStyle: 'none' }} className="stack">{order.map((c, k) => <m.li layout key={c} className="card" style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 10, alignItems: 'center' }}><span><strong>{k + 1}.</strong> {task.cards[c]}</span><span className="row" style={{ flexWrap: 'nowrap' }}><Btn className="btn small icon" why={k === 0 && 'This card is already first.'} aria-label={`Move card ${k + 1} up`} onClick={() => move(k, -1)}>↑</Btn><Btn className="btn small icon" why={k === order.length - 1 && 'This card is already last.'} aria-label={`Move card ${k + 1} down`} onClick={() => move(k, 1)}>↓</Btn></span></m.li>)}</ol>}
      {task.kind === 'cloze' && <div className="card stack">{task.blanks.map((b, k) => <label key={k} style={{ display: 'block', fontWeight: 600 }}>{task.parts[k]}<select className="field" value={gaps[k] ?? ''} onChange={(e) => setGaps((g) => g.map((x, j) => (j === k ? Number(e.target.value) : x)))}><option value="" disabled>Pick one</option>{b.options.map((o, j) => <option key={o} value={j}>{o}</option>)}</select>{gaps[k] != null && b.options[gaps[k]!]!.length > 34 && <span style={{ display: 'block', fontWeight: 500, marginTop: 4 }}>{b.options[gaps[k]!]}</span>}</label>)}</div>}
      <NewWords text={(task.kind === 'pick' ? task.options : task.kind === 'order' ? task.cards : task.blanks.flatMap((b) => b.options)).join(' ')} />
      {s.message && <HootSays live>{s.message}</HootSays>}
      <div className="row"><Btn className="btn go big" why={stop} onClick={check}>Close the case</Btn>{stop && <span>{stop}</span>}</div>
    </div>
  );
}
/** The collectible card for a caught lie. */
export function LiarCard({ claim, big }: { claim: Liar; big?: boolean }) {
  const params = drawParams(claim, 'card'), t = (x: string) => fill(x, params);
  return <article className="card" style={{ background: 'var(--tool-soft)', maxWidth: big ? 420 : undefined }}><p className="muted" style={{ fontWeight: 700 }}>Liar Card, tier {claim.tier}{claim.hidden ? ', hidden lie' : ''}</p><h2 className="sub">{claim.title}</h2><p>“{t(claim.say)}”</p><p><strong>Breaks when:</strong> {t(claim.breaks)}</p><p><strong>Really:</strong> {t(claim.truth)}</p><p style={{ marginTop: 6, borderTop: '3px dashed var(--line)', paddingTop: 6, fontWeight: 800 }}>{t(claim.lesson)}</p></article>;
}
