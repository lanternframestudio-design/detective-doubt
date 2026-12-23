import { Link, Navigate } from 'react-router-dom';
import { Scene } from '../art/Scene';
import { BAND_INFO, useProgress } from '../store/progress';
import { Loading, Page, Stars } from '../ui/bits';
import { useBand } from './useBand';

/** A winding road of cases. Everything done, plus the next three, is open. */
export default function TownMap() {
  const band = useProgress((s) => s.band), bands = useProgress((s) => s.bands), data = useBand(band);
  if (!band) return <Navigate to="/grade" replace />;
  const save = bands[band];
  let open = 3;
  return (
    <Page back="/hq" title="Back to HQ">
      <h1>{BAND_INFO[band].town}</h1><p style={{ margin: '4px 0 16px' }}>Follow the road. Boss cases are red. You can always play the next three.</p>
      {!data ? <Loading what="Drawing the map" /> : (
        <ol className="road" style={{ listStyle: 'none', padding: 0, display: 'grid', gap: '22px 34px', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 230px), 1fr))' }}>
          {data.cases.map((c, i) => {
            const got = save.cases[c.id], can = !!got || open > 0;
            if (!got) open--;
            const body = <><span style={{ display: 'block', height: 92, borderBottom: '3px solid var(--line)', filter: can ? undefined : 'grayscale(1)' }}><Scene name={c.scene} /></span><span style={{ display: 'block', padding: 12, background: c.boss ? 'var(--coral)' : undefined, color: c.boss ? '#fff' : undefined, minHeight: 104 }}><strong style={{ display: 'block', lineHeight: 1.15 }}>{c.n}. {c.title}</strong><span style={{ display: 'block' }}>{c.place}</span>{got ? <Stars n={got.stars} /> : <span>{can ? 'Open' : 'Locked'}</span>}</span></>;
            const style = { padding: 0, overflow: 'hidden', display: 'block', textDecoration: 'none', color: 'inherit', marginTop: i % 2 ? 12 : 0 } as const;
            return <li key={c.id}>{can ? <Link className="card" style={style} to={`/case/${c.id}`}>{body}</Link> : <div className="card" style={{ ...style, borderStyle: 'dashed', boxShadow: 'none' }}>{body}</div>}</li>;
          })}
        </ol>
      )}
    </Page>
  );
}
