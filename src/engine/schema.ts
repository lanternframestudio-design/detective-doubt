import { z } from 'zod';
import { BANDS, TOOLS } from './types';

// zod can build faster checks with new Function. We never allow that, here or in the page policy.
z.config({ jitless: true });

const text = z.string().min(3);
const label = z.string().min(1);
const num = z.number().finite();
const value = z.union([num, z.string()]);
const varDef = z.union([
  z.tuple([num, num, num.positive(), label]).refine((v) => v[1] > v[0], 'max must be above min').refine((v) => (v[1] - v[0]) / v[2] <= 5000, 'too many steps between min and max'),
  z.object({ o: z.array(value).min(2), l: label }).strict(),
  z.object({ cells: z.number().int().min(3).max(24), l: label }).strict(),
]);
const reason = z.tuple([text, z.string().min(1)]);
const view: z.ZodType = z.lazy(() => z.union([z.string(), num, z.boolean(), z.array(view), z.record(z.string(), view)]));
const base = {
  id: z.string().regex(/^[a-z0-9-]+$/), band: z.enum(BANDS), tier: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  tool: z.enum(TOOLS), title: text, say: text, truth: text, gen: z.record(z.string(), z.array(value).min(1)),
  vars: z.record(z.string(), varDef).refine((v) => Object.keys(v).length > 0, 'needs a dial to turn'),
  when: z.string().optional(), whenT: z.string().optional(), setT: z.string().optional(),
  p: z.string().min(1), pT: text, r: z.string().min(1), rT: text, view: z.record(z.string(), view), code: z.string().optional(),
  hints: z.tuple([text, text, text]), why: reason, wrong: z.array(reason).min(2), lesson: text,
};
export const liarSchema = z.object({
  ...base, kind: z.literal('liar'), holds: z.string().min(1), breaks: text, hidden: z.boolean().optional(),
  fix: z.object({ t: z.string().regex(/\[0\]/), e: z.string().regex(/\[0\]/), r: z.string().optional(), code: z.boolean().optional(), tiles: z.array(z.tuple([z.string().min(1), z.string().min(1)])).min(3) }).strict(),
}).strict();
export const honestSchema = z.object({ ...base, kind: z.literal('honest'), twinOf: z.string() }).strict();
export const claimSchema = z.discriminatedUnion('kind', [liarSchema, honestSchema]);
export const caseSchema = z.object({
  id: z.string(), band: z.enum(BANDS), n: z.number().int().min(1), boss: z.boolean().optional(), noLiar: z.boolean().optional(), final: z.boolean().optional(),
  title: text, place: text, scene: text, story: z.tuple([text, text]), claims: z.tuple([z.string(), z.string(), z.string()]),
  budget: z.number().int().min(3), par: z.number().int().min(2), outro: z.array(text).optional(),
}).strict();
const t = z.number().min(0);
export const transcriptSchema = z.object({
  app: z.literal('detective-doubt'), version: z.literal(1), sample: z.boolean().optional(), student: z.string().max(60), caseId: z.string().max(80), caseTitle: z.string().max(200),
  band: z.enum(BANDS), seed: z.string().max(80), date: z.string().max(40),
  suspects: z.array(z.object({ claimId: z.string().max(80), say: z.string().max(400), kind: z.enum(['liar', 'honest']), params: z.record(z.string(), value) })).max(3),
  runs: z.array(z.object({ suspect: z.number().int().min(0).max(2), vars: z.record(z.string(), value), same: z.boolean(), says: z.string().max(300), real: z.string().max(300), t })).max(200),
  hints: z.array(z.object({ suspect: z.number().int(), level: z.number().int(), t })).max(20),
  accusations: z.array(z.object({ suspect: z.number().int().nullable(), right: z.boolean(), t })).max(50),
  fixes: z.array(z.object({ pass: z.boolean(), rule: z.string().max(1500), t })).max(200),
  explains: z.array(z.object({ right: z.boolean(), answer: z.string().max(1500), t })).max(100),
  result: z.object({ stars: z.number(), closed: z.boolean(), points: z.number(), runs: z.number(), par: z.number(), seconds: t }),
});
