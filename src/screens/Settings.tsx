import { useState } from 'react';
import { useProgress, type Settings as S } from '../store/progress';
import { Page } from '../ui/bits';
import { sfx, speak, canSpeak } from '../ui/sound';

export default function Settings() {
  const { settings, setSettings, nickname, setNickname, wipe } = useProgress();
  const [sure, setSure] = useState(false);
  const Toggle = ({ k, name, about, flip }: { k: keyof S; name: string; about: string; flip?: boolean }) => { const on = flip ? !settings[k] : settings[k]; return <div className="card row" style={{ justifyContent: 'space-between' }}><div><strong>{name}</strong><p>{about}</p></div><button className="btn" role="switch" aria-checked={on} aria-label={name} onClick={() => { setSettings({ [k]: !settings[k] }); setTimeout(() => sfx('same')); }}>{on ? 'On' : 'Off'}</button></div>; };
  return (
    <Page back="/hq" title="Back to HQ"><div className="stack" style={{ maxWidth: 680 }}>
      <h1>Settings</h1>
      <Toggle k="muted" flip name="Sound" about="Cracks, stamps and hoots." /><Toggle k="music" name="Music" about="A quiet detective tune. Sound must be on." /><Toggle k="calm" name="Calm mode" about="No movement and no confetti." /><Toggle k="contrast" name="High contrast" about="Black lines, white pages, strong colours." />
      {canSpeak() && <div className="card row" style={{ justifyContent: 'space-between' }}><div><strong>Read aloud</strong><p>Look for the speaker button next to each claim.</p></div><button className="btn" onClick={() => speak('Whooo says so? Test it!')}>Try it</button></div>}
      <div className="card"><label><strong>Your name for the Thinking Transcript</strong><input className="field" value={nickname} maxLength={40} onChange={(e) => setNickname(e.target.value)} placeholder="A nickname is fine" /></label><p className="muted">It stays on this device. It is only in files you choose to save.</p></div>
      <div className="card stack"><strong>Start over</strong><p>This erases all stars, cards and badges on this device.</p>{sure ? <div className="row"><button className="btn hot" onClick={() => { wipe(); setSure(false); }}>Yes, erase it all</button><button className="btn" onClick={() => setSure(false)}>Keep my progress</button></div> : <button className="btn" onClick={() => setSure(true)}>Erase my progress</button>}</div>
    </div></Page>
  );
}
