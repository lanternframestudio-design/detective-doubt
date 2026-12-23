import { useEffect, useState } from 'react';
import { fillCode } from '../engine/claim';
import type { ProgramResult } from '../engine/minilang';
import { inSandbox } from '../engine/sandbox';
import { Btn } from '../ui/bits';
import { C, Stage, V, type ToolProps } from './kit';

/** Shows the program. After RUN you can walk through it line by line. The program runs in the sandbox worker. */
export default function CodeStepper(p: ToolProps) {
  const v = V.of(p), src = fillCode(p.claim.code ?? '', v.scope), lines = src.split('\n');
  const [trace, setTrace] = useState<ProgramResult | null>(null);
  const [at, setAt] = useState(0);
  const ran = !!p.out && !p.mini;
  useEffect(() => {
    setAt(0); setTrace(null);
    if (!ran) return;
    let live = true;
    inSandbox('trace', p.claim, p.params, p.vars).then((t) => { if (live) setTrace(t); }, () => undefined);
    return () => { live = false; };
  }, [ran, p.claim, p.params, p.vars]);
  if (p.mini) return <Stage h={Math.max(120, lines.length * 17 + 14)} mini label=""><rect x={4} y={4} width={352} height={Math.max(112, lines.length * 17 + 6)} rx={10} fill={C.ink} />{lines.map((l, i) => <text key={i} x={14} y={22 + i * 17} fontSize={12} fontFamily="monospace" fill="#fff" xmlSpace="preserve">{l}</text>)}</Stage>;
  const now = trace?.trace[at];
  return (
    <div className="code-tool">
      <ol className="code" aria-label="Program">{lines.map((l, i) => <li key={i} className={now?.line === i + 1 ? 'here' : undefined} aria-current={now?.line === i + 1 ? 'step' : undefined}><code>{l || ' '}</code></li>)}</ol>
      {trace && now ? (
        <div className="code-side">
          <div className="row"><Btn className="btn small" onClick={() => setAt(Math.max(0, at - 1))} why={at === 0 && 'This is the first step.'}>Back</Btn><Btn className="btn small" onClick={() => setAt(Math.min(trace.trace.length - 1, at + 1))} why={at === trace.trace.length - 1 && 'This is the last step.'}>Next step</Btn><button className="btn small" onClick={() => setAt(trace.trace.length - 1)}>To the end</button></div>
          <p aria-live="polite">Step {at + 1} of {trace.trace.length}, line {now.line}</p>
          <table><thead><tr><th scope="col">Name</th><th scope="col">Value</th></tr></thead><tbody>{Object.entries(now.vars).map(([k, x]) => <tr key={k}><td>{k}</td><td>{x}</td></tr>)}</tbody></table>
          {at === trace.trace.length - 1 && <p><strong>Answer: {String(trace.result)}</strong></p>}
        </div>
      ) : <p className="muted">{ran ? 'Running in the sandbox…' : 'RUN starts the program. Then you can step through it.'}</p>}
    </div>
  );
}
