import { Component, lazy, Suspense, useEffect, type ReactNode } from 'react';
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import { useProgress } from './store/progress';
import { Loading } from './ui/bits';
import { music } from './ui/sound';
import { Grade, Title } from './screens/Start';

const Hq = lazy(() => import('./screens/Hq'));
const TownMap = lazy(() => import('./screens/TownMap'));
const CaseRoute = lazy(() => import('./screens/CaseRoute'));
const Dex = lazy(() => import('./screens/Dex'));
const FreeLab = lazy(() => import('./screens/FreeLab'));
const Settings = lazy(() => import('./screens/Settings'));
const Teacher = lazy(() => import('./screens/Teacher'));
const Studio = lazy(() => import('./screens/Studio'));
const Assignment = lazy(() => import('./screens/Assignment'));

class Safety extends Component<{ children: ReactNode; at: string }, { bad: boolean; at: string }> {
  override state = { bad: false, at: this.props.at };
  static getDerivedStateFromError() { return { bad: true }; }
  static getDerivedStateFromProps(p: { at: string }, s: { at: string }) { return p.at === s.at ? null : { bad: false, at: p.at }; }
  override render() {
    return this.state.bad ? <main className="page"><div className="card"><h1>Something broke, and it was not a claim</h1><p>Your progress is safe on this device.</p><p><a className="btn go" href="#/" onClick={() => setTimeout(() => location.reload())}>Back to the start</a></p></div></main> : this.props.children;
  }
}
function Shell() {
  const at = useLocation().pathname;
  const { calm, contrast, muted, music: tune } = useProgress((s) => s.settings);
  useEffect(() => { document.documentElement.dataset.calm = calm ? 'on' : 'off'; document.documentElement.dataset.contrast = contrast ? 'on' : 'off'; }, [calm, contrast]);
  useEffect(() => { music(tune && !muted); return () => music(false); }, [tune, muted]);
  useEffect(() => { scrollTo(0, 0); }, [at]);
  return (
    <Safety at={at}><Suspense fallback={<Loading />}><Routes>
      <Route path="/" element={<Title />} /><Route path="/grade" element={<Grade />} /><Route path="/hq" element={<Hq />} /><Route path="/map" element={<TownMap />} />
      <Route path="/case/:id" element={<CaseRoute mode="case" />} /><Route path="/tutorial" element={<CaseRoute mode="tutorial" />} /><Route path="/daily" element={<CaseRoute mode="daily" />} />
      <Route path="/custom" element={<CaseRoute mode="custom" />} /><Route path="/assign" element={<Assignment />} /><Route path="/assign/:id" element={<CaseRoute mode="assignment" />} />
      <Route path="/dex" element={<Dex />} /><Route path="/lab" element={<FreeLab />} /><Route path="/settings" element={<Settings />} /><Route path="/teacher" element={<Teacher />} /><Route path="/studio" element={<Studio />} />
      <Route path="*" element={<Title />} />
    </Routes></Suspense></Safety>
  );
}
export default function App() { return <HashRouter><Shell /></HashRouter>; }
