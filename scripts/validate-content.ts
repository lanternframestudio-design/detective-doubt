/**
 * npm run content:validate
 * Runs each band in its own process at the same time, then writes content-report.md. Exits with 1 if anything is wrong.
 */
import { execFile } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { BANDS, TOOLS, type Band } from '../src/engine/types';
import { loadBand } from '../src/content';
import { validateClaim, MAX_WORDS, RANDOM_RUNS, type Report } from '../src/engine/validate';
import { caseSchema } from '../src/engine/schema';
import { buildCase } from '../src/engine/build';
import { drawParams } from '../src/engine/claim';
import { fill } from '../src/engine/expr';

interface BandReport {
  band: Band; errors: string[]; reports: (Report & { say: string; kind: string; tier: number; tool: string; hidden: boolean })[];
  cases: number; bosses: number; noLiar: number;
}
const MIN = { liars: 20, twins: 40, cases: 20, bosses: 4, tier: 3, hidden: 3 };

async function checkBand(band: Band): Promise<BandReport> {
  const { claims, cases, claimMap } = await loadBand(band);
  const errors: string[] = [];
  const reports = claims.map((c) => ({ ...validateClaim(c), say: fill(c.say, drawParams(c, 'report')), kind: c.kind, tier: c.tier, tool: c.tool, hidden: c.kind === 'liar' && !!c.hidden }));
  for (const r of reports) for (const e of r.errors) errors.push(`${r.id}: ${e}`);
  const liars = claims.filter((c) => c.kind === 'liar');
  const need = (ok: boolean, m: string) => { if (!ok) errors.push(`${band}: ${m}`); };
  need(new Set(claims.map((c) => c.id)).size === claims.length, 'claim ids must be unique');
  need(liars.length >= MIN.liars, `needs ${MIN.liars} liars`);
  need(claims.length - liars.length >= MIN.twins, `needs ${MIN.twins} honest twins`);
  for (const t of [1, 2, 3, 4, 5]) need(liars.filter((c) => c.tier === t).length >= MIN.tier, `tier ${t} needs ${MIN.tier} liars`);
  need(liars.filter((c) => c.hidden).length >= MIN.hidden, `needs ${MIN.hidden} hidden lies`);
  const bosses = cases.filter((c) => c.boss);
  need(cases.length - bosses.length >= MIN.cases, `needs ${MIN.cases} cases`);
  need(bosses.length >= MIN.bosses, `needs ${MIN.bosses} boss cases`);
  need(cases.at(-1)?.final === true, 'the last case must be the finale');
  const used = new Set<string>();
  for (const c of cases) {
    const p = caseSchema.safeParse(c);
    if (!p.success) errors.push(`${c.id}: ${p.error.issues[0]?.message}`);
    const kinds = c.claims.map((id) => claimMap.get(id)?.kind);
    need(!kinds.includes(undefined), `${c.id} uses a claim that does not exist`);
    need(kinds.filter((k) => k === 'liar').length === (c.noLiar ? 0 : 1), `${c.id} must have ${c.noLiar ? 'no liar' : 'exactly one liar'}`);
    need(new Set(c.claims).size === 3, `${c.id} repeats a claim`);
    c.claims.forEach((id) => used.add(id));
    for (const s of c.story) for (const line of s.split(/(?<=[.!?])\s+/)) need(line.split(/\s+/).length <= MAX_WORDS[band], `${c.id} story line is too long: "${line}"`);
    for (const seed of ['a', 'b', 'c']) buildCase(c, claimMap, seed);
  }
  for (const l of liars) need(used.has(l.id), `${l.id} is not used by any case`);
  return { band, errors, reports, cases: cases.length - bosses.length, bosses: bosses.length, noLiar: cases.filter((c) => c.noLiar).length };
}

const only = process.env.VALIDATE_BAND as Band | undefined;
if (only) {
  process.stdout.write('@@' + JSON.stringify(await checkBand(only)));
} else {
  const t0 = Date.now();
  const child = (band: Band) => new Promise<BandReport>((ok, fail) => {
    execFile(process.execPath, ['node_modules/vite-node/dist/cli.mjs', 'scripts/validate-content.ts'], { env: { ...process.env, VALIDATE_BAND: band }, maxBuffer: 1 << 28 }, (err, out, stderr) => {
      const at = out.indexOf('@@');
      if (at < 0) fail(err ?? new Error(stderr)); else ok(JSON.parse(out.slice(at + 2)) as BandReport);
    });
  });
  const all: BandReport[] = [];
  const queue = [...BANDS];
  await Promise.all(Array.from({ length: Math.max(1, Math.min(4, cpus().length)) }, async () => { for (let b = queue.shift(); b; b = queue.shift()) all.push(await child(b)); }));
  all.sort((a, b) => BANDS.indexOf(a.band) - BANDS.indexOf(b.band));
  const errors = all.flatMap((b) => b.errors);
  const toolUse = new Map<string, number>(TOOLS.map((t) => [t, 0]));
  for (const b of all) for (const r of b.reports) toolUse.set(r.tool, (toolUse.get(r.tool) ?? 0) + 1);
  for (const [t, n] of toolUse) if (n < 2) errors.push(`tool ${t} is used by ${n} claims, 2 needed`);

  const name: Record<Band, string> = { g34: 'Grade 3-4', g56: 'Grade 5-6', g78: 'Grade 7-8', g910: 'Grade 9-10' };
  const esc = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ');
  const out: string[] = [
    '# Content report', '', 'Written by `npm run content:validate`. Do not edit by hand.', '',
    `Result: **${errors.length ? `${errors.length} problems` : 'all checks passed'}**`, '',
    '| Band | Liars | Honest twins | Cases | Boss cases | No-liar bosses | Hidden lies | Liars per tier 1 to 5 | Setups tested |', '|---|---|---|---|---|---|---|---|---|',
    ...all.map((b) => {
      const l = b.reports.filter((r) => r.kind === 'liar');
      return `| ${name[b.band]} | ${l.length} | ${b.reports.length - l.length} | ${b.cases} | ${b.bosses} | ${b.noLiar} | ${l.filter((r) => r.hidden).length} | ${[1, 2, 3, 4, 5].map((t) => l.filter((r) => r.tier === t).length).join(' / ')} | ${b.reports.reduce((n, r) => n + r.tested, 0).toLocaleString('en')} |`;
    }), '',
    '## What was checked', '',
    '- Every claim and case fits the schema, and every sentence shown for a band is short enough.',
    `- Every honest claim passed every setup: all of them when there are 20,000 or fewer, otherwise edge values plus ${RANDOM_RUNS.toLocaleString('en')} random setups.`,
    '- Every liar breaks for at least 3 setups, and its "holds" rule matches the maths on every setup tested.',
    '- Every repair that passes the hidden tests is right on every setup tested. All other repairs fail at least one hidden test.',
    '- Every wrong reason is false for some setup of the liar it belongs to. Honest twins reuse the reasons of their liar.',
    '- Every case has exactly one liar, or none if it is a no-liar boss.', '',
    '## Tools used by claims', '', '| Tool | Claims |', '|---|---|', ...[...toolUse].map(([t, n]) => `| ${t} | ${n} |`), '',
    ...(errors.length ? ['## Problems', '', ...errors.map((e) => `- ${esc(e)}`), ''] : []),
    ...all.flatMap((b) => [`## ${name[b.band]}: liars and what breaks them`, '', '| Id | Tier | Tool | Claim | Breaks | Three setups that break it | Wrong repairs caught |', '|---|---|---|---|---|---|---|',
      ...b.reports.filter((r) => r.kind === 'liar').map((r) => `| ${r.id} | ${r.tier}${r.hidden ? ' (hidden)' : ''} | ${r.tool} | ${esc(r.say)} | ${Math.round(r.breakRate * 100)}% | ${r.breakers.map((x, i) => `${i + 1}. ${esc(x)}`).join('<br>')} | ${r.fixes.bad} of ${r.fixes.bad} |`), '']),
  ];
  writeFileSync('content-report.md', out.join('\n'));
  for (const b of all) console.log(`${name[b.band].padEnd(11)} ${b.reports.filter((r) => r.kind === 'liar').length} liars, ${b.reports.filter((r) => r.kind === 'honest').length} twins, ${b.cases} cases, ${b.bosses} bosses, ${b.reports.reduce((n, r) => n + r.tested, 0)} setups tested`);
  errors.slice(0, 40).forEach((e) => console.error('PROBLEM ' + e));
  console.log(errors.length ? `${errors.length} problems. See content-report.md` : `Content is valid (${((Date.now() - t0) / 1000).toFixed(1)}s). Wrote content-report.md`);
  process.exit(errors.length ? 1 : 0);
}
