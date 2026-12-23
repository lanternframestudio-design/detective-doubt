/** Turns a pile of Thinking Transcripts into answers a teacher can use. Pure functions, no screens. */
import { transcriptSchema } from './schema';
import type { Transcript } from './transcript';

export type Level = 'clear' | 'help' | 'trapped';
/** trapped: a wrong accusation, a wrong reason or a cold case. help: got there, but over par or with 2+ hints on the lie. */
export function levelOf(t: Transcript): Level {
  if (!t.result.closed || t.accusations.some((a) => !a.right) || t.explains.some((e) => !e.right)) return 'trapped';
  const liar = t.suspects.findIndex((s) => s.kind === 'liar');
  return t.result.runs > t.result.par || t.hints.filter((h) => liar < 0 || h.suspect === liar).length >= 2 ? 'help' : 'clear';
}
export const lieOf = (t: Transcript) => t.suspects.find((s) => s.kind === 'liar') ?? null;
export interface Mistake { id: string; say: string; played: number; trapped: number; help: number; share: number }
export interface Stuck { step: string; about: string; count: number; students: number }
export interface StudentRow { name: string; cases: number; closed: number; stars: number; hints: number; tests: number; cells: Record<string, Level> }
export interface Classroom { students: StudentRow[]; mistakes: Mistake[]; stuck: Stuck[]; hintLevels: [number, number, number]; cases: number; closed: number; firstTry: number; hintsPerCase: number }

const RANK: Record<Level, number> = { clear: 0, help: 1, trapped: 2 };
export function summarise(list: Transcript[]): Classroom {
  const students = new Map<string, StudentRow>(), mistakes = new Map<string, Mistake>(), hintLevels: [number, number, number] = [0, 0, 0];
  const stuck = { test: [0, new Set<string>()], accuse: [0, new Set<string>()], fix: [0, new Set<string>()], explain: [0, new Set<string>()] } as Record<string, [number, Set<string>]>;
  const hit = (k: string, name: string, n: number) => { if (n > 0) { stuck[k]![0] += n; stuck[k]![1].add(name); } };
  let closed = 0, first = 0, hints = 0;
  for (const t of list) {
    const s = students.get(t.student) ?? { name: t.student, cases: 0, closed: 0, stars: 0, hints: 0, tests: 0, cells: {} };
    students.set(t.student, s);
    const level = levelOf(t), lie = lieOf(t), id = lie?.claimId ?? 'none', say = lie?.say ?? 'No liar: clear everyone';
    s.cases++; s.closed += Number(t.result.closed); s.stars += t.result.stars; s.hints += t.hints.length; s.tests += t.result.runs;
    if (s.cells[id] === undefined || RANK[level] > RANK[s.cells[id]]) s.cells[id] = level;
    const m = mistakes.get(id) ?? { id, say, played: 0, trapped: 0, help: 0, share: 0 };
    m.played++; m.trapped += Number(level === 'trapped'); m.help += Number(level === 'help'); m.share = m.trapped / m.played;
    mistakes.set(id, m);
    for (const h of t.hints) if (h.level >= 1 && h.level <= 3) hintLevels[h.level - 1]!++;
    hints += t.hints.length; closed += Number(t.result.closed);
    const badAccuse = t.accusations.filter((a) => !a.right).length;
    first += Number(t.result.closed && badAccuse === 0);
    hit('test', t.student, Number(t.result.runs > t.result.par)); hit('accuse', t.student, badAccuse); hit('fix', t.student, t.fixes.filter((f) => !f.pass).length); hit('explain', t.student, t.explains.filter((e) => !e.right).length);
  }
  const row = (k: string, step: string, about: string): Stuck => ({ step, about, count: stuck[k]![0], students: stuck[k]![1].size });
  return {
    students: [...students.values()].sort((a, b) => a.name.localeCompare(b.name)),
    mistakes: [...mistakes.values()].sort((a, b) => b.share - a.share || b.played - a.played || a.id.localeCompare(b.id)),
    stuck: [row('test', 'Testing', 'cases that went over par'), row('accuse', 'Accusing', 'wrong accusations'), row('fix', 'Fixing', 'repairs that failed'), row('explain', 'Explaining', 'wrong reasons')],
    hintLevels, cases: list.length, closed, firstTry: list.length ? first / list.length : 0, hintsPerCase: list.length ? hints / list.length : 0,
  };
}
export interface ReadResult { good: Transcript[]; bad: { file: string; why: string }[] }
/** Files can come from anywhere, so each one is checked against the schema. A file may hold one transcript or a list. */
export function readTranscripts(files: { name: string; text: string }[]): ReadResult {
  const out: ReadResult = { good: [], bad: [] };
  for (const f of files) {
    if (f.text.length > 2_000_000) { out.bad.push({ file: f.name, why: 'The file is too big.' }); continue; }
    let data: unknown;
    try { data = JSON.parse(f.text); } catch { out.bad.push({ file: f.name, why: 'This is not a transcript file.' }); continue; }
    const items = Array.isArray(data) ? data.slice(0, 500) : [data];
    const ok = items.map((x) => transcriptSchema.safeParse(x));
    if (!items.length || ok.some((r) => !r.success)) out.bad.push({ file: f.name, why: 'Some parts are missing or changed.' });
    for (const r of ok) if (r.success) out.good.push(r.data as Transcript);
  }
  return out;
}
/** The same file dropped twice should not count twice. */
export function merge(a: Transcript[], b: Transcript[]): Transcript[] {
  const key = (t: Transcript) => [t.student, t.caseId, t.seed, t.date].join('|');
  return [...new Map([...a, ...b].map((t) => [key(t), t])).values()];
}
