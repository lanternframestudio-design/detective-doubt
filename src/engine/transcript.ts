import { score, type CaseState } from './machine';
import type { Band } from './types';

export interface Transcript {
  app: 'detective-doubt';
  version: 1;
  sample?: boolean;
  student: string;
  caseId: string;
  caseTitle: string;
  band: Band;
  seed: string;
  date: string;
  suspects: { claimId: string; say: string; kind: 'liar' | 'honest'; params: Record<string, number | string> }[];
  runs: { suspect: number; vars: Record<string, number | string>; same: boolean; says: string; real: string; t: number }[];
  hints: { suspect: number; level: number; t: number }[];
  accusations: { suspect: number | null; right: boolean; t: number }[];
  fixes: { pass: boolean; rule: string; t: number }[];
  explains: { right: boolean; answer: string; t: number }[];
  result: { stars: number; closed: boolean; points: number; runs: number; par: number; seconds: number };
}
export function makeTranscript(s: CaseState, info: { caseId: string; caseTitle: string; band: Band; seed: string; student: string; date: string }, say: (i: number) => string): Transcript {
  const of = (type: string) => s.log.filter((e) => e.type === type);
  const sc = score(s);
  return {
    app: 'detective-doubt', version: 1, ...info,
    suspects: s.suspects.map((x, i) => ({ claimId: x.claim.id, say: say(i), kind: x.claim.kind, params: x.params })),
    runs: of('RUN').map((e) => ({ suspect: e.suspect as number, vars: e.vars as Record<string, number | string>, same: e.same as boolean, says: e.says as string, real: e.real as string, t: e.t })),
    hints: of('HINT').map((e) => ({ suspect: e.suspect as number, level: e.level as number, t: e.t })),
    accusations: s.log.filter((e) => e.type === 'ACCUSE' || e.type === 'ALL_HONEST').map((e) => ({ suspect: (e.suspect as number | undefined) ?? null, right: e.right as boolean, t: e.t })),
    fixes: of('FIX').map((e) => ({ pass: e.pass as boolean, rule: e.rule as string, t: e.t })),
    explains: of('EXPLAIN').map((e) => ({ right: e.right as boolean, answer: e.answer as string, t: e.t })),
    result: { stars: sc.stars, closed: sc.closed, points: sc.points, runs: s.notes.length, par: s.par, seconds: s.log.at(-1)?.t ?? 0 },
  };
}
/** Emoji result. It never names the claim or the liar, so it spoils nothing. */
export function shareText(s: CaseState, title: string, link: string): string {
  const sc = score(s);
  const row = s.notes.map((n) => (n.same ? '🟦' : '💥')).join('') || '⬜';
  return [`Detective Doubt: ${title}`, `${'⭐'.repeat(sc.stars)}${'☆'.repeat(3 - sc.stars)}  ${'❤️'.repeat(s.hearts)}${'🤍'.repeat(3 - s.hearts)}`, row, `Tests: ${s.notes.length} (par ${s.par})${sc.hints ? `  💡${sc.hints}` : ''}`, link].filter(Boolean).join('\n');
}
