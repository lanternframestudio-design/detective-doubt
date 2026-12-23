import { Link, Navigate } from 'react-router-dom';
import type { Liar } from '../engine/types';
import { useProgress } from '../store/progress';
import { Loading, Page } from '../ui/bits';
import { LiarCard } from './case/parts';
import { useBand } from './useBand';

export default function Dex() {
  const band = useProgress((s) => s.band), bands = useProgress((s) => s.bands), data = useBand(band);
  if (!band) return <Navigate to="/grade" replace />;
  const have = new Set(bands[band].cards), all = (data?.claims ?? []).filter((c): c is Liar => c.kind === 'liar');
  return (
    <Page back="/hq" title="Back to HQ">
      <h1>Liar Dex</h1><p style={{ margin: '4px 0 16px' }}>{have.size} of {all.length} lies caught. Close a case to win its card.</p>
      {!data ? <Loading /> : <div style={{ display: 'grid', gap: 18, gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))' }}>{all.map((c, i) => (have.has(c.id) ? <LiarCard key={c.id} claim={c} /> : <div key={c.id} className="card" style={{ borderStyle: 'dashed', boxShadow: 'none', minHeight: 150, display: 'grid', placeItems: 'center', textAlign: 'center' }}><p><strong style={{ fontSize: '2rem' }}>?</strong><br />Card {i + 1}. Not caught yet.</p></div>))}</div>}
      <p style={{ marginTop: 18 }}><Link className="btn go" to="/map">Find more lies</Link></p>
    </Page>
  );
}
