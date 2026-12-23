# Working rules for Detective Doubt

## Process
- Work in the 8 phases of `PROGRESS.md`, in order. After each phase run every check, fix failures, commit `Phase N: name`, tick the phase.
- Never say something works unless you ran it and saw it pass.
- The final report lists exact commands and results, content counts per band and known gaps.
- If you run out of room: commit, write the exact next steps in `PROGRESS.md`, stop cleanly.

## Hard product rules
- Original art, characters and sounds only.
- No tracking, no accounts, no network calls at runtime. Progress is saved on the device only.
- Four bands: Grade 3-4, 5-6, 7-8, 9-10. Topic order follows the usual Hong Kong school year. Do not tag claims with standards codes.
- English only, written for the youngest player in the band. Grades 3-6: about 12 words a sentence at most. Say "a number that breaks the claim", not "counterexample". Explain each maths word the first time it appears.
- No typing answers and no plain multiple choice for testing claims. Every claim runs in a hands-on tool.
- Tools: mouse, touch and keyboard; undo and reset; screen-reader text; works at 360 px; respects reduced motion.
- Honest suspects pass every test. Hints cost score only and never block play.
- Text (not only colour or sound) always carries the signal. WCAG AA.

## Content rules
- Claims are data in `src/content`. Never hard-code a claim in a screen.
- Expressions use math.js through `src/engine/expr.ts`. No `eval`, no `new Function` on content. Code claims use the mini language in a sandboxed Worker.
- `npm run content:validate` must pass. It writes `content-report.md`.

## Quality bar
- TypeScript strict. First load under 250 KB gzip, tools lazy-loaded. Lighthouse 90+.
- Checks: `npm run check` runs lint, typecheck, unit tests, content validation and build. `npm run e2e` runs Playwright and axe.
