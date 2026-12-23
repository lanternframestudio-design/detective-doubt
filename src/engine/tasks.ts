/** Work that can run on the page or inside the sandbox worker. Everything here takes and returns plain data. */
import { buildCase } from './build';
import { explainTask, fillCode, fixPasses, hiddenTests, runClaim, scopeOf, setupText, type ExplainTask, type Outcome, type Params, type Slots } from './claim';
import { runProgram, type ProgramResult } from './minilang';
import type { CaseState } from './machine';
import type { CaseDef, Claim, Liar, Vars } from './types';

export interface Lamp { vars: Vars; text: string; pass: boolean }
export const tasks = {
  build: (def: CaseDef, claims: Claim[], seed: string): CaseState => buildCase(def, new Map(claims.map((c) => [c.id, c])), seed),
  run: (claim: Claim, params: Params, vars: Vars): Outcome => runClaim(claim, params, vars),
  trace: (claim: Claim, params: Params, vars: Vars): ProgramResult => runProgram(fillCode(claim.code ?? '', scopeOf(claim, params, vars)), {}),
  bench: (claim: Liar, params: Params, slots: Slots | null): Lamp[] => hiddenTests(claim, params).map((vars) => ({ vars, text: setupText(claim, params, vars), pass: !!slots && fixPasses(claim, slots, params, vars) })),
  check: async (raw: unknown, budget: number) => (await import('./custom')).checkCustom(raw, budget),
  explain: (claim: Claim, params: Params, kind: ExplainTask['kind'], seed: string, proof?: Vars): ExplainTask => explainTask(claim, params, kind, seed, proof),
};
export type Tasks = typeof tasks;
