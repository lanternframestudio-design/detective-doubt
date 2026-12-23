import { Link, Navigate } from 'react-router-dom';
import { Hoot } from '../art/Character';
import { Scene } from '../art/Scene';
import { BANDS } from '../engine/types';
import { BADGE_GOAL, BADGES, BAND_INFO, rankOf, starsIn, useProgress } from '../store/progress';
import { Page, Stars } from '../ui/bits';
import { today, useBand } from './useBand';

export default function Hq() {
  const p = useProgress(), band = p.band, data = useBand(band);
  if (!band) return <Navigate to="/grade" replace />;
  const save = p.bands[band], stars = starsIn(save), rank = rankOf(stars), info = BAND_INFO[band], at = BANDS.indexOf(band);
  const next = data?.cases.find((c) => !save.cases[c.id]);
  const daily = p.daily[`${today()}-${band}`], up = BANDS[at + 1], down = BANDS[at - 1];
  return (
    <Page>
      <section className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ position: 'relative', height: 190, borderBottom: '3px solid var(--line)' }}><Scene name="workshop" /><div style={{ position: 'absolute', width: 124, left: '6%', bottom: -8 }}><Hoot mood="happy" /></div></div>
        <div style={{ padding: 16 }} className="stack"><div className="row" style={{ justifyContent: 'space-between' }}><div><h1>Detective HQ</h1><p><strong>{info.town}</strong>, {info.grade}</p></div><p><strong style={{ fontSize: '1.3rem' }}>{rank.name}</strong><br />{stars} stars{rank.next ? `. ${rank.next[1]} at ${rank.next[0]}` : ''}</p></div>
          <p>Certainty Fog is spreading. It makes people say wrong rules with total confidence. {next ? `Your next case: ${next.title}.` : data ? 'You closed every case. The fog is gone!' : ''}</p>
          <div className="row">{next && <Link className="btn go big" to={`/case/${next.id}`}>Next case</Link>}<Link className="btn big" to="/map">Town map</Link></div></div>
      </section>
      <div style={{ display: 'grid', gap: 18, marginTop: 20, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 235px), 1fr))' }}>
        <section className="card stack"><h2>Daily Case</h2><p>{daily ? 'You solved it today. Come back tomorrow!' : 'One new case each day. Everyone in your grade gets the same one.'}</p>{daily && <p><Stars n={daily.stars} /></p>}<Link className="btn cool" to="/daily">{daily ? 'Play it again' : 'Play today’s case'}</Link></section>
        <section className="card stack"><h2>Liar Dex</h2><p>You caught {save.cards.length} {save.cards.length === 1 && !data ? 'lie' : 'lies'}{data ? ` of ${data.claims.filter((c) => c.kind === 'liar').length}` : ''}.</p><Link className="btn" to="/dex">Open the book</Link></section>
        <section className="card stack"><h2>Free Lab</h2><p>Play with every tool. No cases, no limits.</p><Link className="btn" to="/lab">Go to the lab</Link></section>
        <section className="card stack"><h2>Too easy? Too hard?</h2><div className="stack">{up && <button className="btn" onClick={() => p.setBand(up)}>Challenge Up: {BAND_INFO[up].grade}</button>}{down && <button className="btn" onClick={() => p.setBand(down)}>Review Down: {BAND_INFO[down].grade}</button>}</div></section>
      </div>
      <section style={{ marginTop: 26 }}><h2>Testing badges</h2><p>Good detectives try tricky numbers. A test that breaks a lie counts twice.</p>
        <ul style={{ listStyle: 'none', padding: 0, display: 'grid', gap: 12, marginTop: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))' }}>{BADGES.map((b) => { const n = Math.min(BADGE_GOAL, p.habits[b.tag] ?? 0), got = n >= BADGE_GOAL; return <li key={b.tag} className="card" style={{ background: got ? 'var(--amber)' : undefined }}><strong>{got ? '✓ ' : ''}{b.name}</strong><p>{b.how}</p><p>{got ? 'You have it!' : `${n} of ${BADGE_GOAL}`}</p></li>; })}</ul></section>
      <nav className="row" style={{ marginTop: 24 }} aria-label="More"><Link className="btn small" to="/tutorial">Play the tutorial</Link><Link className="btn small" to="/studio">Author Studio</Link><Link className="btn small" to="/teacher">Teachers</Link><Link className="btn small" to="/settings">Settings</Link></nav>
    </Page>
  );
}
