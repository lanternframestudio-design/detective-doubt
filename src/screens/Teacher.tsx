import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { loadBand, bandOf } from '../content';
import { isRange, valuesOf } from '../engine/claim';
import { levelOf, merge, readTranscripts, summarise, type Level } from '../engine/classroom';
import type { Transcript } from '../engine/transcript';
import type { Claim } from '../engine/types';
import { BAND_INFO, useProgress } from '../store/progress';
import { Btn, Page, Stars } from '../ui/bits';
import { Tool } from './case/ToolPanel';
import { useBand } from './useBand';

const some = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
const LEVEL: Record<Level, { mark: string; text: string; bg: string; ink: string }> = {
  clear: { mark: '✓', text: 'Got it', bg: 'var(--good)', ink: '#fff' }, help: { mark: '△', text: 'With help', bg: 'var(--amber)', ink: '#1f2a5a' }, trapped: { mark: '✗', text: 'Trapped', bg: 'var(--bad)', ink: '#fff' },
};
/** One bar per row, one colour, with the number written next to it. */
function Bars({ rows, max, label }: { rows: { key: string; name: string; value: number; text: string; tip: string }[]; max: number; label: string }) {
  return (
    <div role="list" aria-label={label} style={{ display: 'grid', gap: 10 }}>{rows.map((r) => (
      <div key={r.key} role="listitem" title={r.tip} className="bar-row"><span>{r.name}</span><span className="bar-line"><span aria-hidden="true" style={{ display: 'block', height: 16, width: `${max ? (r.value / max) * 100 : 0}%`, minWidth: r.value ? 4 : 0, background: 'var(--teal)', borderRadius: '0 4px 4px 0' }} /></span><strong style={{ whiteSpace: 'nowrap' }}>{r.text}</strong></div>
    ))}</div>
  );
}
/** A picture is only drawn if the numbers in the file are ones the claim really allows. */
function fits(c: Claim, params: Record<string, unknown>, vars: Record<string, unknown>): boolean {
  return Object.entries(c.gen).every(([k, v]) => (v as unknown[]).includes(params[k])) && Object.entries(c.vars).every(([k, d]) => ('cells' in d ? /^[\d,;]*$/.test(String(vars[k])) : (isRange(d) ? valuesOf(d) : d.o).includes(vars[k] as never)));
}
function Replay({ t }: { t: Transcript }) {
  const [at, setAt] = useState(0), data = useBand(t.band), run = t.runs[at], who = run && t.suspects[run.suspect], claim = who && data?.claimMap.get(who.claimId);
  const after = t.accusations.map((a) => `${a.right ? 'Right' : 'Wrong'} accusation at ${a.t} s: ${a.suspect === null ? 'everyone is honest' : `person ${a.suspect + 1}`}`);
  return (
    <div className="card stack" data-testid="replay"><h3>{t.student}: {t.caseTitle}</h3><p><Stars n={t.result.stars} /> {some(t.result.runs, 'test')}, par {t.result.par}, {some(t.hints.length, 'hint')}, {t.result.seconds} seconds.</p>
      {!run ? <p>This student ran no tests.</p> : <>
        <div className="row no-print"><Btn className="btn small" why={at === 0 && 'This is the first test.'} onClick={() => setAt(at - 1)}>Back</Btn><Btn className="btn small" why={at >= t.runs.length - 1 && 'This is the last test.'} onClick={() => setAt(at + 1)}>Next test</Btn><span aria-live="polite"><strong>Test {at + 1} of {t.runs.length}</strong>, at {run.t} seconds</span></div>
        <p>Person {run.suspect + 1} said: “{who!.say}” <span className="chip">{who!.kind === 'liar' ? 'wrong claim' : 'true claim'}</span></p>
        <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))' }}>
          {claim && !claim.code && fits(claim, who!.params, run.vars) ? <div style={{ border: '2px solid var(--line)', borderRadius: 12, overflow: 'hidden' }}><Tool claim={claim} params={who!.params} vars={run.vars} out={{ p: 0, r: 0, same: run.same, pT: run.says, rT: run.real }} mini /></div> : <p className="muted">Setup: {Object.entries(run.vars).map(([k, v]) => `${k} = ${v}`).join(', ')}</p>}
          <div className="stack"><p><strong>The claim said:</strong> {run.says}</p><p><strong>Real result:</strong> {run.real}</p><p className="chip">{run.same ? 'SAME' : 'DIFFERENT'}</p></div>
        </div></>}
      {(after.length > 0 || t.fixes.length > 0 || t.explains.length > 0) && <details><summary style={{ cursor: 'pointer', fontWeight: 700, padding: '8px 0' }}>What happened next</summary><ul style={{ paddingLeft: 20, listStyle: 'disc' }}>{after.map((a, i) => <li key={`a${i}`}>{a}</li>)}{t.fixes.map((f, i) => <li key={`f${i}`}>Repair {f.pass ? 'worked' : 'failed'} at {f.t} s: {f.rule}</li>)}{t.explains.map((e, i) => <li key={`e${i}`}>{e.right ? 'Right' : 'Wrong'} reason at {e.t} s: {e.answer}</li>)}</ul></details>}
    </div>
  );
}
export default function Teacher() {
  const [list, setList] = useState<Transcript[]>([]), [bad, setBad] = useState<{ file: string; why: string }[]>([]), [open, setOpen] = useState(0), pick = useRef<HTMLInputElement>(null);
  const mine = useProgress((s) => s.transcripts), band = useProgress((s) => s.band);
  const c = useMemo(() => summarise(list), [list]), sample = list.some((t) => t.sample);
  const add = (more: Transcript[]) => { setList((l) => merge(l.filter((t) => !t.sample), more)); setOpen(0); };
  const read = async (files: FileList | File[]) => { const r = readTranscripts(await Promise.all([...files].slice(0, 300).map(async (f) => ({ name: f.name, text: f.size > 2_000_000 ? ' '.repeat(2_000_001) : await f.text() })))); setBad(r.bad); if (r.good.length) add(r.good); };
  const short = (s: string) => (s.length > 70 ? s.slice(0, 68) + '…' : s);
  return (
    <Page back="/" title="Start page" wide>
      <h1>Teacher Dashboard</h1><p style={{ maxWidth: 720, margin: '6px 0 14px' }}>Students save a Thinking Transcript after each case and hand you the file. Open the files here. They are read in this browser and never sent anywhere. Close the page and they are gone.</p>
      <div className="row no-print" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void read(e.dataTransfer.files); }}>
        <input ref={pick} type="file" accept=".json,application/json" multiple hidden data-testid="files" onChange={(e) => { if (e.target.files) void read(e.target.files); e.target.value = ''; }} />
        <button className="btn go" onClick={() => pick.current?.click()}>Open transcript files</button>
        <button className="btn" onClick={() => void Promise.all([import('../engine/sample'), loadBand(band ?? 'g56')]).then(([m, b]) => { setBad([]); setList(m.sampleClass(b)); setOpen(0); })}>Show a sample class</button>
        {mine.length > 0 && <button className="btn" onClick={() => add(mine)}>Games from this device ({mine.length})</button>}
        {list.length > 0 && <><button className="btn" onClick={() => print()}>Print report</button><button className="btn" onClick={() => setList([])}>Clear</button></>}
      </div>
      <nav className="row no-print" aria-label="Teacher tools" style={{ marginTop: 10 }}><Link className="btn small" to="/assign">Make an assignment link</Link><Link className="btn small" to="/studio">Author Studio</Link></nav>
      {bad.length > 0 && <div role="alert" className="card" style={{ marginTop: 14 }}><strong>{bad.length} {bad.length === 1 ? 'file was' : 'files were'} not read.</strong><ul>{bad.slice(0, 8).map((b, i) => <li key={i}>{b.file}: {b.why}</li>)}</ul></div>}
      {!list.length ? <div className="card" style={{ marginTop: 18 }}><h2>No files yet</h2><p>Open some files, or look at the sample class to see what you will get.</p></div> : (
        <div style={{ marginTop: 18, display: 'grid', gap: 22, gridTemplateColumns: 'minmax(0, 1fr)' }}>
          {sample && <p className="card" data-testid="sample-label" style={{ background: 'var(--amber)', color: '#1f2a5a', fontWeight: 800 }}>SAMPLE DATA. These students are made up. This is not your class.</p>}
          <dl style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', margin: 0 }}>{([['Students', String(c.students.length)], ['Cases played', String(c.cases)], ['Cases closed', `${c.closed} of ${c.cases}`], ['No wrong accusation', `${Math.round(c.firstTry * 100)}%`], ['Hints per case', c.hintsPerCase.toFixed(1)]] as const).map(([k, v]) => <div key={k} className="card"><dt className="muted">{k}</dt><dd style={{ margin: 0, fontWeight: 800, fontSize: '1.7rem', lineHeight: 1.1 }}>{v}</dd></div>)}</dl>
          <section className="card stack"><h2>Which mistakes trap students?</h2><p className="muted">Share of games with a wrong accusation, a wrong reason or a cold case. Teach the top ones first.</p>
            <Bars label="Mistakes that trap students" max={1} rows={c.mistakes.map((m) => ({ key: m.id, name: short(m.say), value: m.share, text: `${Math.round(m.share * 100)}% (${m.trapped} of ${m.played})`, tip: `${m.say} Trapped ${m.trapped}, needed help ${m.help}, played ${m.played}.` }))} /></section>
          <section className="card stack"><h2>Class map</h2><div className="row">{Object.values(LEVEL).map((l) => <span key={l.text} className="chip"><span aria-hidden="true" style={{ background: l.bg, color: l.ink, borderRadius: 4, padding: '0 6px' }}>{l.mark}</span>{l.text}</span>)}<span className="muted">Empty: not played</span></div>
            <div style={{ overflowX: 'auto' }} tabIndex={0} role="region" aria-label="Class map table"><table className="map-table"><thead><tr><th scope="col">Student</th>{c.mistakes.map((m) => <th key={m.id} scope="col">{short(m.say)}</th>)}</tr></thead>
              <tbody>{c.students.map((s) => <tr key={s.name}><th scope="row">{s.name}</th>{c.mistakes.map((m) => { const l = s.cells[m.id]; return <td key={m.id} style={l ? { background: LEVEL[l].bg, color: LEVEL[l].ink } : undefined}>{l ? `${LEVEL[l].mark} ${LEVEL[l].text}` : ''}</td>; })}</tr>)}</tbody></table></div></section>
          <div style={{ display: 'grid', gap: 22, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))' }}>
            <section className="card stack"><h2>Where do they get stuck?</h2><Bars label="Stuck points" max={Math.max(...c.stuck.map((s) => s.count))} rows={c.stuck.map((s) => ({ key: s.step, name: `${s.step}: ${s.about}`, value: s.count, text: String(s.count), tip: `${s.count} times, by ${s.students} students` }))} /></section>
            <section className="card stack"><h2>Hint use</h2><Bars label="Hints by level" max={Math.max(...c.hintLevels)} rows={c.hintLevels.map((n, i) => ({ key: String(i), name: ['Hint 1: a nudge', 'Hint 2: what to try', 'Hint 3: a full setup'][i]!, value: n, text: String(n), tip: `${n} times` }))} /></section>
          </div>
          <section className="card stack"><h2>Students</h2><div style={{ overflowX: 'auto' }} tabIndex={0} role="region" aria-label="Student table"><table className="map-table"><thead><tr>{['Student', 'Cases closed', 'Stars', 'Tests per case', 'Hints per case'].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{c.students.map((s) => <tr key={s.name}><th scope="row">{s.name}</th><td>{s.closed} of {s.cases}</td><td>{s.stars}</td><td>{(s.tests / s.cases).toFixed(1)}</td><td>{(s.hints / s.cases).toFixed(1)}</td></tr>)}</tbody></table></div></section>
          <section className="stack"><h2>Replay the experiments</h2><label className="no-print" style={{ display: 'block', maxWidth: 560, fontWeight: 700 }}>Game<select className="field" value={open} onChange={(e) => setOpen(Number(e.target.value))}>{list.map((t, i) => <option key={i} value={i}>{t.student}: {t.caseTitle} ({LEVEL[levelOf(t)].text})</option>)}</select></label>{list[open] && <Replay key={open + list[open].date} t={list[open]} />}<p className="muted">Grades seen: {[...new Set(list.map((t) => BAND_INFO[bandOf(t.caseId) ?? t.band].grade))].join(', ')}.</p></section>
        </div>
      )}
    </Page>
  );
}
