import type { Val } from './expr';

export const BANDS = ['g34', 'g56', 'g78', 'g910'] as const;
export type Band = (typeof BANDS)[number];
export const TOOLS = [
  'AreaGrid', 'NumberLine', 'FractionBars', 'FractionPies', 'BaseTenBlocks', 'DecimalGrid', 'PercentGrid', 'ArrayBuilder', 'BalanceScale',
  'AlgebraTiles', 'PatternBuilder', 'ShapeSorter', 'GeometryLab', 'CoordinateGrid', 'FunctionGraph', 'ChanceLab', 'DataPlot', 'RatioTable',
  'PercentBar', 'GrowthChart', 'Clock', 'Ruler', 'VoxelBox', 'CodeStepper', 'CalculatorTrace', 'FactorTiles', 'MultiplesVenn',
] as const;
export type ToolName = (typeof TOOLS)[number];

/** [min, max, step, label] or a list of choices or a paintable grid. */
export type VarDef = [number, number, number, string] | { o: (string | number)[]; l: string } | { cells: number; l: string };
export type VarValue = number | string;
export type Vars = Record<string, VarValue>;
/** What the tool draws. Strings are expressions, keys ending in T are sentences with {holes}. */
export type ViewValue = string | number | boolean | ViewValue[] | { [k: string]: ViewValue };
export type View = Record<string, ViewValue>;
/** A reason and a rule that says when the reason is true. */
export type Reason = [text: string, check: string];

export interface ClaimBase {
  id: string;
  band: Band;
  tier: 1 | 2 | 3 | 4 | 5;
  tool: ToolName;
  title: string;
  say: string;
  truth: string;
  /** Story choices drawn from the seed: numbers, names, things. */
  gen: Record<string, (number | string)[]>;
  vars: Record<string, VarDef>;
  when?: string;
  whenT?: string;
  setT?: string;
  /** p: what the rule says. r: what really happens. The T versions are sentences. */
  p: string;
  pT: string;
  r: string;
  rT: string;
  view: View;
  code?: string;
  hints: [string, string, string];
  why: Reason;
  wrong: Reason[];
  lesson: string;
}
export interface FixTask {
  t: string;
  e: string;
  r?: string;
  code?: boolean;
  tiles: [label: string, expr: string][];
}
export interface Liar extends ClaimBase {
  kind: 'liar';
  /** True exactly for the inputs where the wrong rule still gives the right result. */
  holds: string;
  breaks: string;
  hidden?: boolean;
  fix: FixTask;
}
export interface Honest extends ClaimBase {
  kind: 'honest';
  twinOf: string;
}
export type Claim = Liar | Honest;

export interface CaseDef {
  id: string;
  band: Band;
  n: number;
  boss?: boolean;
  noLiar?: boolean;
  final?: boolean;
  title: string;
  place: string;
  scene: string;
  story: [string, string];
  claims: [string, string, string];
  budget: number;
  par: number;
  outro?: string[];
}
export interface BandContent { band: Band; claims: Claim[]; cases: CaseDef[] }
export type { Val };
