/** Shapes on a square grid. A shape is a sorted string of cells: "x,y;x,y". */
import type { Rng } from './rng';

export type Cell = readonly [number, number];
export const parseCells = (s: string): Cell[] =>
  s ? s.split(';').map((c) => c.split(',').map(Number) as unknown as Cell) : [];
export const packCells = (cells: readonly Cell[]): string =>
  [...new Map(cells.map((c) => [c.join(','), c])).values()].sort((a, b) => a[1] - b[1] || a[0] - b[0]).map((c) => c.join(',')).join(';');
export const rectCells = (w: number, h: number, x0 = 0, y0 = 0): Cell[] =>
  Array.from({ length: Math.max(0, w * h) }, (_, i) => [x0 + (i % w), y0 + Math.floor(i / w)] as const);

export function measure(s: string) {
  const cells = parseCells(s);
  const has = new Set(cells.map((c) => c.join(',')));
  let edge = 0;
  for (const [x, y] of cells)
    for (const n of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (!has.has(n.join(','))) edge++;
  const xs = cells.map((c) => c[0]);
  const ys = cells.map((c) => c[1]);
  const width = cells.length ? Math.max(...xs) - Math.min(...xs) + 1 : 0;
  const height = cells.length ? Math.max(...ys) - Math.min(...ys) + 1 : 0;
  return { area: cells.length, edge, width, height };
}

export function isJoined(s: string): boolean {
  const cells = parseCells(s);
  if (!cells.length) return false;
  const left = new Set(cells.map((c) => c.join(',')));
  const stack = [cells[0] as Cell];
  left.delete(stack[0]!.join(','));
  while (stack.length) {
    const [x, y] = stack.pop()!;
    for (const n of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as Cell[])
      if (left.delete(n.join(','))) stack.push(n);
  }
  return left.size === 0;
}

const art = (rows: string[]): string =>
  packCells(rows.flatMap((r, y) => [...r].flatMap((c, x) => (c === '#' ? [[x, y] as const] : []))));
/** Shapes with bends, bays and holes. The tricky ones break lazy rules. */
export const EDGE_SHAPES = [
  art(['#']),
  art(['##']),
  art(['######']),
  art(['###', '###', '###']),
  art(['#..', '#..', '###']),
  art(['#.#', '#.#', '###']),
  art(['###', '#.#', '###']),
  art(['#.#.#', '#####']),
  art(['.#.', '###', '.#.']),
  art(['####', '#..#', '#..#', '####']),
];

export function randomShape(r: Rng, size: number): string {
  if (r() < 0.25) return EDGE_SHAPES[Math.floor(r() * EDGE_SHAPES.length)]!;
  const cells: Cell[] = [[Math.floor(size / 2), Math.floor(size / 2)]];
  const has = new Set([cells[0]!.join(',')]);
  const n = 1 + Math.floor(r() * Math.min(16, size * size));
  for (let tries = 0; cells.length < n && tries < 400; tries++) {
    const [x, y] = cells[Math.floor(r() * cells.length)]!;
    const d = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const)[Math.floor(r() * 4)]!;
    const c: Cell = [x + d[0], y + d[1]];
    if (c[0] < 0 || c[1] < 0 || c[0] >= size || c[1] >= size || has.has(c.join(','))) continue;
    has.add(c.join(','));
    cells.push(c);
  }
  return packCells(cells);
}
