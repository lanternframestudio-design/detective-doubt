import { useEffect, useMemo, useState, type ComponentProps, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { create } from 'zustand';
import { Hoot, type Mood } from '../art/Character';
import { useProgress, BAND_INFO } from '../store/progress';
import { canSpeak, speak } from './sound';

export function TopBar({ back, title, children }: { back?: string; title?: string; children?: ReactNode }) {
  const band = useProgress((s) => s.band), muted = useProgress((s) => s.settings.muted), set = useProgress((s) => s.setSettings);
  return (
    <header className="topbar">
      <Link className="brand" to={back ?? '/'}><span aria-hidden="true">{back ? '←' : '🔍'}</span>{back && <span className="sr">Back.</span>}<span>{title ?? 'Detective Doubt'}</span></Link>
      <div className="row tools">
        {children}
        {band && <Link className="btn small" to="/grade" aria-label={`${BAND_INFO[band].grade.replace('Grade ', 'G').replace(' to ', '–')}, change grade`}>{BAND_INFO[band].grade.replace('Grade ', 'G').replace(' to ', '–')}</Link>}
        <button className="btn small" aria-label={muted ? 'Sound off' : 'Sound on'} aria-pressed={!muted} onClick={() => set({ muted: !muted })}><span className="wide">{muted ? 'Sound off' : 'Sound on'}</span><span className="thin" aria-hidden="true">{muted ? '🔇' : '🔊'}</span></button>
      </div>
    </header>
  );
}
const useWhy = create<{ text: string; n: number }>(() => ({ text: '', n: 0 }));
/** Says in a bar at the bottom why a button did nothing. It works for touch, mouse, keyboard and screen readers. */
export const tellWhy = (text: string) => useWhy.setState((s) => ({ text, n: s.n + 1 }));
function WhyBar() {
  const { text, n } = useWhy();
  useEffect(() => { const t = setTimeout(() => useWhy.setState({ text: '' }), 4500); return () => clearTimeout(t); }, [n]);
  useEffect(() => () => useWhy.setState({ text: '' }), []);
  return <p role="status" className={text ? 'why-bar' : 'sr'} data-testid="why-bar">{text}</p>;
}
/** A button that can be off, but never silently: `why` turns it off, shows as a tooltip, and is said when it is pressed. */
export function Btn({ why, onClick, title, ...p }: Omit<ComponentProps<'button'>, 'disabled'> & { why?: string | false | null }) {
  return <button {...p} title={why || title} aria-disabled={why ? true : undefined} onClick={why ? (e) => { e.preventDefault(); tellWhy(why); } : onClick} />;
}
export function Page({ back, title, bar, children, wide }: { back?: string; title?: string; bar?: ReactNode; children: ReactNode; wide?: boolean }) {
  return <><a className="skip btn" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to the page</a><TopBar back={back} title={title}>{bar}</TopBar><main id="main" tabIndex={-1} className="page" style={wide ? { maxWidth: 1280 } : undefined}>{children}<WhyBar /></main></>;
}
export function Speak({ text }: { text: string }) {
  if (!canSpeak()) return null;
  return <button className="btn small icon" onClick={() => speak(text)} aria-label={`Read aloud: ${text}`}><span aria-hidden="true">🔊</span></button>;
}
export function HootSays({ children, mood = 'think', live }: { children: ReactNode; mood?: Mood; live?: boolean }) {
  return <div style={{ display: 'grid', gridTemplateColumns: '64px minmax(0, 1fr)', gap: 16, alignItems: 'end' }}><Hoot mood={mood} /><div className="bubble side" aria-live={live ? 'polite' : undefined}>{children}</div></div>;
}
export const Stars = ({ n, of = 3 }: { n: number; of?: number }) => <span role="img" aria-label={`${n} of ${of} stars`} style={{ letterSpacing: 2, whiteSpace: 'nowrap' }}>{'★'.repeat(n)}<span style={{ opacity: 0.55 }}>{'☆'.repeat(Math.max(0, of - n))}</span></span>;
export function Confetti() {
  const calm = useProgress((s) => s.settings.calm);
  const bits = useMemo(() => Array.from({ length: 44 }, (_, i) => ({ left: `${(i * 37) % 100}%`, background: ['#ffb627', '#d9432a', '#17807e', '#6a4fb3'][i % 4], animationDuration: `${2 + ((i * 7) % 20) / 10}s`, animationDelay: `${((i * 13) % 12) / 10}s` })), []);
  const [on, setOn] = useState(true);
  useEffect(() => { const t = setTimeout(() => setOn(false), 5200); return () => clearTimeout(t); }, []);
  if (calm || !on || matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  return <div className="confetti" aria-hidden="true">{bits.map((s, i) => <i key={i} style={s} />)}</div>;
}
export function NewWords({ text }: { text: string }) {
  const seen = useProgress((s) => s.words), saw = useProgress((s) => s.sawWords);
  const [list, setList] = useState<[string, string][]>([]);
  useEffect(() => {
    let live = true;
    void import('../content/words').then(({ wordsIn }) => { if (live) setList(wordsIn(text).filter(([, w]) => !useProgress.getState().words.includes(w)).map(([, w, m]) => [w, m])); });
    return () => { live = false; };
  }, [text]);
  useEffect(() => () => { if (list.length) saw(list.map(([w]) => w)); }, [list, saw]);
  const fresh = list.filter(([w]) => !seen.includes(w));
  if (!fresh.length) return null;
  return <section className="card" aria-label="New words"><h2 className="sub">New {fresh.length === 1 ? 'word' : 'words'}</h2><dl>{fresh.map(([w, m]) => <div key={w} style={{ marginTop: 4 }}><dt style={{ display: 'inline', fontWeight: 800 }}>{w}</dt><dd style={{ display: 'inline', margin: 0 }}>: {m}</dd></div>)}</dl></section>;
}
export function Loading({ what = 'Loading' }: { what?: string }) { return <p role="status" style={{ padding: 24, textAlign: 'center', fontWeight: 700 }}>{what}…</p>; }
export function download(name: string, text: string, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type })), a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export async function copy(text: string): Promise<boolean> { try { await navigator.clipboard.writeText(text); return true; } catch { return false; } }
/** Moves focus to a heading when a step changes, so keyboard and screen-reader players land in the right place. */
const land = (el: HTMLHeadingElement | null) => { if (el) { el.focus({ preventScroll: true }); scrollTo(0, 0); } };
export function StepTitle({ children }: { children: ReactNode }) {
  return <h1 className="step" tabIndex={-1} ref={land}>{children}</h1>;
}
