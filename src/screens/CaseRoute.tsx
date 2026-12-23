import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { bandOf, type LoadedBand } from '../content';
import { tutorialCase } from '../content/tutorial';
import { dailyCase } from '../engine/daily';
import type { Band, CaseDef, Claim, Liar } from '../engine/types';
import { useProgress } from '../store/progress';
import { Loading, Page } from '../ui/bits';
import CaseGame, { type Mode } from './case/CaseGame';
import { inSandbox } from '../engine/sandbox';
import { today, useBand } from './useBand';

function pickCase(mode: Mode, band: Band, data: LoadedBand, id: string | undefined): CaseDef | undefined {
  if (mode === 'tutorial') return tutorialCase(band);
  if (mode === 'daily') return dailyCase(data.cases, today());
  return data.caseMap.get(id ?? '');
}
export default function CaseRoute({ mode }: { mode: Mode }) {
  const { id } = useParams(), [query] = useSearchParams(), mine = useProgress((s) => s.band);
  const [again, setAgain] = useState(0);
  const [found, setCustom] = useState<Liar | null | undefined>(undefined), link = mode === 'custom' ? (query.get('d') ?? '') : null, custom = link === null ? null : found;
  useEffect(() => {
    if (link === null) return;
    let live = true;
    setCustom(undefined);
    void import('../engine/custom').then(({ decodeRaw }) => inSandbox('check', decodeRaw(link), 800)).then((x) => x.claim, () => null).then((x) => { if (live) setCustom(x); });
    return () => { live = false; };
  }, [link]);
  const band = mode === 'case' || mode === 'assignment' ? bandOf(id ?? '') : (custom?.band ?? mine);
  const data = useBand(band);
  const plays = useMemo(() => (band && id ? (useProgress.getState().bands[band].cases[id]?.plays ?? 0) : 0), [band, id]);
  const game = useMemo((): { def: CaseDef; claims: Claim[] } | null => {
    if (!data || !band) return null;
    if (mode === 'custom') {
      if (!custom) return null;
      const honest = data.claims.filter((c) => c.kind === 'honest' && !c.code).slice(4, 6);
      return { def: { id: 'custom', band, n: 1, title: custom.title, place: 'Author Studio', scene: 'library', story: ['Somebody made this case just for you.', 'Two helpers from town join in.'], claims: [custom.id, honest[0]!.id, honest[1]!.id], budget: 9, par: 5 }, claims: [custom, ...honest] };
    }
    const def = pickCase(mode, band, data, id);
    return def ? { def, claims: def.claims.map((c) => data.claimMap.get(c)!) } : null;
  }, [data, band, mode, custom, id]);
  if (custom === undefined) return <Page><Loading what="Checking the claim" /></Page>;
  if (mode === 'custom' && custom === null) return <Page><div className="card"><h1>This link is broken</h1><p>The claim in it does not pass the checks. Ask for a new link.</p></div></Page>;
  if (!band) return <Navigate to="/grade" replace />;
  if (!data) return <Page><Loading what="Opening the case" /></Page>;
  if (!game) return <Page><div className="card"><h1>No such case</h1><Link className="btn go" to="/hq">Back to HQ</Link></div></Page>;
  const list = query.get('c') ?? '', order = list.split(',').filter(Boolean), nextAssigned = order[order.indexOf(id ?? '') + 1];
  const seed = mode === 'daily' ? today() : mode === 'assignment' && !again ? 'class' : `${game.def.id}-${plays + again}`;
  const next = data.cases[game.def.n];
  const after = mode === 'case' && next ? <><Link className="btn go big" to={`/case/${next.id}`}>Next case</Link><Link className="btn" to="/map">Map</Link></>
    : mode === 'assignment' ? <Link className="btn go big" to={nextAssigned ? `/assign/${nextAssigned}?c=${list}` : `/assign?c=${list}`}>{nextAssigned ? 'Next case' : 'Back to the list'}</Link>
    : <Link className="btn go big" to="/hq">Go to HQ</Link>;
  return <CaseGame key={`${mode}-${game.def.id}-${again}`} def={game.def} claims={game.claims} seed={seed} mode={mode} back={mode === 'assignment' ? `/assign?c=${list}` : mode === 'case' ? '/map' : mode === 'tutorial' ? '/grade' : '/hq'} after={after} onAgain={() => { setAgain(again + 1); scrollTo(0, 0); }} />;
}
