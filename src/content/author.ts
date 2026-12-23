/** Short authoring format. `expand` turns each entry into one liar claim and its two honest look-alikes. */
import type { Band, Claim, Reason, ToolName, VarDef, View } from '../engine/types';

export interface RawTwin {
  say: string; p: string; pT: string; r: string; rT: string; why: Reason; tip: string;
  gen?: Record<string, (number | string)[]>; vars?: Record<string, VarDef>; when?: string | null; whenT?: string; setT?: string; view?: View; code?: string; lesson?: string; tool?: ToolName;
}
export interface RawLiar {
  tier: 1 | 2 | 3 | 4 | 5; tool: ToolName; title: string; say: string; truth: string;
  gen?: Record<string, (number | string)[]>; vars: Record<string, VarDef>; when?: string; whenT?: string; setT?: string;
  p: string; pT: string; r: string; rT: string; holds: string; breaks: string; hidden?: true; view: View; code?: string;
  hints: [string, string, string]; fix: { t: string; e: string; tiles: [string, string][]; r?: string; code?: true };
  why: Reason; wrong: Reason[]; lesson: string; twins: [RawTwin, RawTwin];
}
const FIRST_TIPS = [
  'Start with small numbers. Then try something very different.',
  'Look for odd ones out. Try the smallest and the biggest setup.',
  'Change just one thing at a time and watch the picture.',
];
export function expand(band: Band, raw: RawLiar[]): Claim[] {
  return raw.flatMap((x, i): Claim[] => {
    const id = `${band}-${String(i + 1).padStart(2, '0')}`;
    const { twins, gen, ...rest } = x;
    const liar: Claim = { kind: 'liar', id, band, ...rest, gen: gen ?? {} };
    return [liar, ...twins.map((t, j): Claim => {
      const when = t.when === null ? undefined : (t.when ?? x.when);
      return {
        kind: 'honest', id: id + 'ab'[j], twinOf: id, band, tier: x.tier, tool: t.tool ?? x.tool, title: `Honest twin of ${x.title}`,
        say: t.say, truth: `This is true every time. ${t.why[0]}`, gen: t.gen ?? gen ?? {}, vars: t.vars ?? x.vars,
        ...(when ? { when, whenT: t.whenT ?? x.whenT } : {}), ...(t.setT ? { setT: t.setT } : !t.vars && x.setT ? { setT: x.setT } : {}),
        p: t.p, pT: t.pT, r: t.r, rT: t.rT, view: t.view ?? x.view, ...(t.code ?? (t.tool ? undefined : x.code) ? { code: t.code ?? x.code } : {}),
        hints: [FIRST_TIPS[(i + j) % 3]!, t.tip, `This one keeps passing. ${t.why[0]}`],
        why: t.why, wrong: t.vars || t.code || t.gen || t.when !== undefined ? x.wrong.map(([w]): Reason => [w, 'false']) : x.wrong, lesson: t.lesson ?? t.why[0],
      };
    })];
  });
}
