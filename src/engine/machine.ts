/** The case as a pure state machine. Screens send events, this decides what they do. */
import { setupKey, varied, runClaim, type Outcome, type Params } from './claim';
import type { Val } from './expr';
import type { Claim, Vars } from './types';

export type Phase = 'intro' | 'lineup' | 'lab' | 'accuse' | 'fix' | 'explain' | 'results';
export interface Suspect { claim: Claim; params: Params; start: Vars }
export interface Note { suspect: number; vars: Vars; key: string; same: boolean; p: Val; r: Val; pT: string; rT: string }
export interface LogEntry { t: number; type: string; [k: string]: unknown }
export interface CaseState {
  phase: Phase;
  suspects: Suspect[];
  liar: number | null;
  notes: Note[];
  budget: number;
  par: number;
  hearts: number;
  hints: Record<number, number>;
  refills: number;
  wrongAccusations: number;
  wrongFixes: number;
  wrongAnswers: number;
  closed: boolean;
  message: string;
  log: LogEntry[];
}
export type CaseEvent =
  | { type: 'START' }
  | { type: 'OPEN_LAB' }
  | { type: 'RUN'; suspect: number; vars: Vars; outcome?: Outcome }
  | { type: 'REFILL' }
  | { type: 'HINT'; suspect: number }
  | { type: 'OPEN_ACCUSE' }
  | { type: 'BACK_TO_LAB' }
  | { type: 'ACCUSE'; suspect: number }
  | { type: 'ALL_HONEST' }
  | { type: 'FIX'; pass: boolean; rule: string }
  | { type: 'EXPLAIN'; right: boolean; answer: string };

export const HEARTS = 3;
export const REFILL_SIZE = 3;
/** Runs needed on each suspect before "everyone is honest" can be filed. */
export const HONEST_RUNS = 2;

export function newCase(suspects: Suspect[], budget: number, par: number): CaseState {
  const liar = suspects.findIndex((s) => s.claim.kind === 'liar');
  return {
    phase: 'intro', suspects, liar: liar < 0 ? null : liar, notes: [], budget, par, hearts: HEARTS, hints: {}, refills: 0,
    wrongAccusations: 0, wrongFixes: 0, wrongAnswers: 0, closed: false, message: '', log: [],
  };
}
export const runsOn = (s: CaseState, i: number) => s.notes.filter((n) => n.suspect === i);
export const proofOn = (s: CaseState, i: number) => s.notes.find((n) => n.suspect === i && !n.same);
export const isRepeat = (s: CaseState, i: number, vars: Vars) => s.notes.some((n) => n.suspect === i && n.key === setupKey(vars));

export type AccuseCheck = { ok: true } | { ok: false; why: string };
export function canAccuse(s: CaseState, i: number): AccuseCheck {
  if (!runsOn(s, i).length) return { ok: false, why: 'Run at least one test on this person first.' };
  return { ok: true };
}
export function canClearAll(s: CaseState): AccuseCheck {
  if (s.notes.some((n) => !n.same)) return { ok: false, why: 'One of your notes has a LIE! stamp. So someone is wrong.' };
  for (const [i, x] of s.suspects.entries()) {
    const runs = runsOn(s, i);
    if (runs.length < HONEST_RUNS) return { ok: false, why: `Test every person at least ${HONEST_RUNS} times first.` };
    if (!varied(x.claim, runs.map((n) => n.vars))) return { ok: false, why: 'Your tests are too alike. Try very different setups.' };
  }
  return { ok: true };
}

export function step(s: CaseState, e: CaseEvent, t = 0): CaseState {
  const next = (patch: Partial<CaseState>, extra: Record<string, unknown> = {}): CaseState => ({
    ...s, message: '', ...patch, log: [...s.log, { t, ...e, ...extra }],
  });
  const no = (message: string): CaseState => ({ ...s, message });
  switch (e.type) {
    case 'START': return s.phase === 'intro' ? next({ phase: 'lineup' }) : s;
    case 'OPEN_LAB': return s.phase === 'lineup' ? next({ phase: 'lab' }) : s;
    case 'BACK_TO_LAB': return s.phase === 'accuse' ? next({ phase: 'lab' }) : s;
    case 'OPEN_ACCUSE': return s.phase === 'lab' ? next({ phase: 'accuse' }) : s;
    case 'RUN': {
      const who = s.suspects[e.suspect];
      if (s.phase !== 'lab' || !who) return s;
      if (isRepeat(s, e.suspect, e.vars)) return no('You already ran this setup. It is free to change it.');
      if (s.budget <= 0) return no('No tests left. Accuse now, or ask Hoot for more.');
      const o = e.outcome ?? runClaim(who.claim, who.params, e.vars);
      const note: Note = { suspect: e.suspect, vars: e.vars, key: setupKey(e.vars), same: o.same, p: o.p, r: o.r, pT: o.pT, rT: o.rT };
      return next({ notes: [...s.notes, note], budget: s.budget - 1 }, { outcome: undefined, same: o.same, says: o.pT, real: o.rT });
    }
    case 'REFILL':
      return s.phase === 'lab' && s.budget <= 0 ? next({ budget: REFILL_SIZE, refills: s.refills + 1 }) : s;
    case 'HINT': {
      if (s.phase !== 'lab' || !s.suspects[e.suspect]) return s;
      const level = s.hints[e.suspect] ?? 0;
      return level >= 3 ? s : next({ hints: { ...s.hints, [e.suspect]: level + 1 } }, { level: level + 1 });
    }
    case 'ACCUSE': {
      if (s.phase !== 'accuse') return s;
      const check = canAccuse(s, e.suspect);
      if (!check.ok) return no(check.why);
      if (e.suspect === s.liar) {
        if (!proofOn(s, e.suspect)) return no('You need proof. Find one test that comes out DIFFERENT.');
        return next({ phase: 'fix' }, { right: true });
      }
      return wrong(next({}, { right: false }), 'That person is honest. You lose one trust heart.');
    }
    case 'ALL_HONEST': {
      if (s.phase !== 'accuse') return s;
      const check = canClearAll(s);
      if (!check.ok) return no(check.why);
      if (s.liar === null) return next({ phase: 'explain' }, { right: true });
      return wrong(next({}, { right: false }), 'Someone here is still wrong. You lose one trust heart.');
    }
    case 'FIX':
      if (s.phase !== 'fix') return s;
      return e.pass ? next({ phase: 'explain' }) : next({ wrongFixes: s.wrongFixes + 1, message: 'Some lamps are red. Change a part and test again.' });
    case 'EXPLAIN':
      if (s.phase !== 'explain') return s;
      return e.right ? next({ phase: 'results', closed: true }) : next({ wrongAnswers: s.wrongAnswers + 1, message: 'Not quite. Look at your proof and try again.' });
  }
}
function wrong(s: CaseState, message: string): CaseState {
  const hearts = s.hearts - 1;
  return { ...s, hearts, wrongAccusations: s.wrongAccusations + 1, message, phase: hearts <= 0 ? 'results' : 'lab' };
}

export interface Score { stars: number; closed: boolean; withinPar: boolean; clean: boolean; points: number; hints: number }
export function score(s: CaseState): Score {
  const withinPar = s.closed && s.notes.length <= s.par;
  const clean = s.closed && s.wrongAccusations === 0 && s.wrongAnswers === 0;
  const hints = Object.values(s.hints).reduce((a, b) => a + b, 0);
  const raw = 100 - hints * 5 - Math.max(0, s.notes.length - s.par) * 3 - s.wrongAccusations * 15 - s.wrongAnswers * 10 - s.wrongFixes * 3;
  return { stars: Number(s.closed) + Number(withinPar) + Number(clean), closed: s.closed, withinPar, clean, hints, points: s.closed ? Math.max(10, raw) : 0 };
}
