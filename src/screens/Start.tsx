import { Link, useNavigate } from 'react-router-dom';
import { DrSure, Hoot, Person } from '../art/Character';
import { Scene } from '../art/Scene';
import { BANDS } from '../engine/types';
import { BAND_INFO, starsIn, useProgress } from '../store/progress';
import { Page } from '../ui/bits';

export function Title() {
  const band = useProgress((s) => s.band), done = useProgress((s) => (s.band ? s.bands[s.band].tutorial : false));
  return (
    <main id="main" style={{ position: 'relative', minHeight: '100dvh', overflow: 'hidden', display: 'grid', placeItems: 'center' }}>
      <div style={{ position: 'absolute', inset: 0 }}><Scene name="clocktower" /></div>
      <div className="card" style={{ position: 'relative', width: 'min(92vw, 600px)', textAlign: 'center', margin: '18px 0', padding: 'clamp(16px, 4vw, 30px)' }}>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginBottom: 6 }}><div style={{ width: '25%' }}><Person who={0} mood="sure" /></div><div style={{ width: '31%' }}><Hoot mood="think" /></div><div style={{ width: '25%' }}><DrSure /></div></div>
        <h1 style={{ fontSize: 'clamp(2.4rem, 10vw, 4rem)' }}>Detective Doubt</h1>
        <p style={{ fontWeight: 700, fontSize: '1.15rem', margin: '8px 0 16px' }}>Everyone in town sounds sure. Not everyone is right.<br />Test the claims. Catch the lie. Explain why.</p>
        <div className="row" style={{ justifyContent: 'center' }}><Link className="btn go big" to={!band ? '/grade' : done ? '/hq' : '/tutorial'}>{band ? 'Keep going' : 'Start'}</Link>{band && <Link className="btn" to="/grade">Change grade</Link>}</div>
        <p style={{ marginTop: 14 }}><Link to="/teacher" style={{ display: 'inline-block', padding: '10px 6px', fontWeight: 700, color: 'var(--ink)' }}>For teachers</Link></p>
      </div>
    </main>
  );
}
export function Grade() {
  const go = useNavigate(), { band, bands, setBand } = useProgress();
  return (
    <Page>
      <h1>Choose your grade</h1><p style={{ margin: '6px 0 18px' }}>You can change this any time. Each grade keeps its own progress.</p>
      <div style={{ display: 'grid', gap: 18, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))' }}>
        {BANDS.map((b, i) => { const x = BAND_INFO[b]; return (
          <button key={b} className="card" aria-current={band === b || undefined} style={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', textAlign: 'left', cursor: 'pointer', padding: 0, overflow: 'hidden', color: 'inherit', font: 'inherit' }} onClick={() => { setBand(b); void go(bands[b].tutorial ? '/hq' : '/tutorial'); }}>
            <span style={{ display: 'block', height: 116, borderBottom: '3px solid var(--line)' }}><Scene name={['market', 'harbour', 'library', 'observatory'][i]!} /></span>
            <span style={{ display: 'block', padding: 14 }}><strong style={{ fontSize: '1.45rem', display: 'block', lineHeight: 1.1 }}>{x.grade}</strong><span style={{ display: 'block', fontWeight: 700 }}>{x.town}. {x.ages}.</span><span style={{ display: 'block', marginTop: 6 }}>{x.topics}</span><span className="chip" style={{ marginTop: 10, background: x.hue }}>{band === b ? 'You are here. ' : ''}{starsIn(bands[b])} stars</span></span>
          </button>); })}
      </div>
    </Page>
  );
}
