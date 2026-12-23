import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { bandOf } from '../content';
import { BANDS, type Band } from '../engine/types';
import { BAND_INFO, useProgress } from '../store/progress';
import { Btn, copy, download, Loading, Page, Stars } from '../ui/bits';
import { useBand } from './useBand';

/** The cases are in the link itself, so there is no server and nothing to look up. */
function Student({ ids, title }: { ids: string[]; title: string }) {
  const band = bandOf(ids[0]!)!, data = useBand(band), { nickname, setNickname, transcripts } = useProgress();
  const list = ids.map((id) => data?.caseMap.get(id)).filter((c) => c !== undefined), mine = transcripts.filter((t) => ids.includes(t.caseId) && t.student === (nickname || 'Player'));
  const best = (id: string) => Math.max(-1, ...mine.filter((t) => t.caseId === id && t.result.closed).map((t) => t.result.stars));
  const next = list.find((c) => best(c.id) < 0), query = `?c=${ids.join(',')}`;
  if (!data) return <Page><Loading what="Opening your cases" /></Page>;
  if (!list.length) return <Page><div className="card"><h1>This link is broken</h1><p>Ask your teacher for a new one.</p></div></Page>;
  return (
    <Page back="/" title="Start page"><div className="stack" style={{ maxWidth: 720 }}>
      <h1>{title || 'Your cases from class'}</h1><p>{BAND_INFO[band].grade}. Everyone in class gets the same numbers. Solve the cases, then save your file for your teacher.</p>
      <label className="card" style={{ display: 'block' }}><strong>1. Your name or nickname</strong><input className="field" value={nickname} maxLength={40} onChange={(e) => setNickname(e.target.value)} /></label>
      <section className="card stack"><strong>2. Solve these</strong><ol style={{ padding: 0, listStyle: 'none' }} className="stack">{list.map((c) => { const n = best(c.id); return <li key={c.id} className="row" style={{ justifyContent: 'space-between' }}><span><strong>{c.title}</strong>, {c.place}. {n >= 0 ? <Stars n={n} /> : 'Not done yet'}</span><Link className={`btn small ${c.id === next?.id ? 'go' : ''}`} to={`/assign/${c.id}${query}`} aria-label={`${n >= 0 ? 'Play again' : 'Play'}: ${c.title}`}>{n >= 0 ? 'Again' : 'Play'}</Link></li>; })}</ol></section>
      <section className="card stack"><strong>3. Save your Thinking Transcript</strong><p>{mine.length ? `${mine.length} ${mine.length === 1 ? 'game' : 'games'} ready to save.` : 'Play a case first.'}</p><Btn className="btn go" why={!mine.length && 'Play a case first.'} onClick={() => download(`transcripts-${(nickname || 'player').replace(/[^\p{L}\p{N}]+/gu, '-')}.json`, JSON.stringify(mine, null, 2))}>Save my file</Btn></section>
    </div></Page>
  );
}
const FULL = 'You have 8 cases, and that is the most. Untick one to swap it.';
function Builder() {
  const [band, setBand] = useState<Band>(useProgress.getState().band ?? 'g56'), [ids, setIds] = useState<string[]>([]), [title, setTitle] = useState(''), [msg, setMsg] = useState(''), data = useBand(band);
  const link = `${location.href.split('#')[0]}#/assign?c=${ids.join(',')}${title ? `&t=${encodeURIComponent(title)}` : ''}`;
  return (
    <Page back="/teacher" title="Teacher Dashboard"><div className="stack">
      <h1>Make an assignment link</h1><p>Pick up to 8 cases. The link holds the list, so you can post it anywhere.</p>
      <div className="row"><label style={{ fontWeight: 700 }}>Grade<select className="field" value={band} onChange={(e) => { setBand(e.target.value as Band); setIds([]); }}>{BANDS.map((b) => <option key={b} value={b}>{BAND_INFO[b].grade}</option>)}</select></label><label style={{ fontWeight: 700, flex: '1 1 240px', maxWidth: 420 }}>Title (optional)<input className="field" value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} /></label></div>
      <section className="card stack" style={{ position: 'sticky', top: 6, zIndex: 3 }}><strong>{ids.length ? `Link for ${ids.length} ${ids.length === 1 ? 'case' : 'cases'}` : 'Your link shows up here'}</strong>{ids.length >= 8 && <p role="status">{FULL}</p>}{ids.length > 0 && <><p style={{ overflowWrap: 'anywhere' }} data-testid="link">{link}</p><div className="row"><button className="btn go" onClick={() => void copy(link).then((ok) => setMsg(ok ? 'Copied.' : 'Select the link to copy it.'))}>Copy link</button><a className="btn" href={link}>Open it</a><span role="status">{msg}</span></div></>}</section>
      {!data ? <Loading /> : <ul style={{ listStyle: 'none', padding: 0, display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))' }}>{data.cases.map((c) => { const lie = c.claims.map((id) => data.claimMap.get(id)!).find((x) => x.kind === 'liar'), on = ids.includes(c.id); return <li key={c.id}><label className="card" style={{ display: 'grid', gridTemplateColumns: '28px 1fr', gap: 10, cursor: 'pointer', height: '100%', background: on ? 'var(--tool-soft)' : undefined }}><input type="checkbox" style={{ width: 24, height: 24 }} checked={on} disabled={!on && ids.length >= 8} title={!on && ids.length >= 8 ? FULL : undefined} onChange={() => { setMsg(''); setIds(on ? ids.filter((x) => x !== c.id) : [...ids, c.id]); }} /><span><strong>{c.n}. {c.title}</strong><br />{lie ? `Mistake: ${lie.title}` : 'No liar in this one'}</span></label></li>; })}</ul>}
    </div></Page>
  );
}
export default function Assignment() {
  const [q] = useSearchParams(), all = (q.get('c') ?? '').split(',').filter((id) => /^g\d+-c\d+$/.test(id)).slice(0, 8), band = bandOf(all[0] ?? '');
  return band ? <Student ids={all.filter((id) => bandOf(id) === band)} title={(q.get('t') ?? '').slice(0, 60)} /> : <Builder />;
}
