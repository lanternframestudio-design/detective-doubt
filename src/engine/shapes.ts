/** Flat shapes for the Shape Sorter. Sides and angles are measured from the corner points, never typed in. */
type P = [number, number];
const poly = (n: number): P[] => Array.from({ length: n }, (_, i) => [Math.sin((2 * Math.PI * i) / n), -Math.cos((2 * Math.PI * i) / n)]);
const slant = (w: number, side: number, deg: number): P[] => {
  const a = (deg * Math.PI) / 180;
  const dx = side * Math.cos(a), dy = side * Math.sin(a);
  return [[0, 0], [w, 0], [w + dx, dy], [dx, dy]];
};
export const SHAPES: Record<string, P[]> = {
  square: slant(2, 2, 90),
  'tilted square': [[0, -1.4], [1.4, 0], [0, 1.4], [-1.4, 0]],
  rectangle: slant(3, 1.6, 90),
  'thin rectangle': slant(3.4, 0.7, 90),
  rhombus: slant(2, 2, 60),
  'thin rhombus': slant(2, 2, 35),
  parallelogram: slant(3, 1.6, 60),
  trapezium: [[0, 0], [3, 0], [2.3, 1.6], [0.7, 1.6]],
  kite: [[0, -1.6], [1, -0.6], [0, 1.4], [-1, -0.6]],
  'equal triangle': poly(3),
  'right triangle': [[0, 0], [3, 0], [0, 2]],
  'long triangle': [[0, 0], [3.4, 0.4], [1, 1.6]],
  pentagon: poly(5),
  hexagon: poly(6),
  octagon: poly(8),
};
export const SHAPE_NAMES = Object.keys(SHAPES);
export const FOUR_SIDED = SHAPE_NAMES.filter((n) => SHAPES[n]!.length === 4);

const same = (a: number, b: number) => Math.abs(a - b) < 1e-6;
export function shapeFacts(name: string) {
  const pts = SHAPES[name];
  if (!pts) throw new Error(`No shape called ${name}`);
  const n = pts.length;
  const at = (i: number) => pts[(i + n) % n]!;
  const v = pts.map((p, i) => [at(i + 1)[0] - p[0], at(i + 1)[1] - p[1]] as P);
  const lengths = v.map(([x, y]) => Math.hypot(x, y));
  const angles = pts.map((_, i) => {
    const a = v[(i + n - 1) % n]!, b = v[i]!;
    const cos = -(a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b));
    return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
  });
  const parallel = (i: number, j: number) => same(v[i]![0] * v[j]![1] - v[i]![1] * v[j]![0], 0);
  const equalSides = lengths.every((l) => same(l, lengths[0]!));
  const square = angles.filter((a) => same(a, 90)).length;
  const pairs = n === 4 ? Number(parallel(0, 2)) + Number(parallel(1, 3)) : 0;
  return {
    sides: n,
    corners: n,
    equalSides,
    rightAngles: square,
    pairs,
    angleSum: Math.round(angles.reduce((a, b) => a + b, 0) * 1e6) / 1e6,
    isRectangle: n === 4 && square === 4,
    isSquare: n === 4 && square === 4 && equalSides,
    isRhombus: n === 4 && equalSides,
    lengths,
    angles,
  };
}
