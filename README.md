# Detective Doubt

*Everyone in town sounds sure. Not everyone is right.*

A story game for ages 8 to 16. Three people each make a claim. One claim is wrong. Players test the claims with hands-on tools, find a number that breaks the bad one, repair the rule and explain why it broke. Made for ConstructEd 2026, "Build beyond the right answer".

- Four grades (3 to 4, 5 to 6, 7 to 8, 9 to 10), each with its own town, cases and progress.
- 27 tools: area grid, fraction bars, number line, graphs, dice, a code stepper and more. All work by mouse, touch and keyboard.
- Some bosses have no liar. Then you must prove that everyone is honest.
- No accounts, no tracking, no server. Progress stays on the device. After one visit it works offline.

## Run it

Needs Node 22.12 or newer.

```bash
npm ci
npm run dev        # play at the address it prints
npm run check      # lint, types, unit tests, content validation, build, size
npm run build && npm run e2e       # browser and accessibility tests (needs Google Chrome)
npm run build && npm run e2e:all   # plays every case in the game through the real screens
```

## For teachers

Open **For teachers** on the start page.

1. **Make an assignment link.** Tick some cases and share the link. Everyone gets the same numbers.
2. Students play, then press **Save my file** and hand you the file.
3. **Open transcript files** in the dashboard. You see which mistakes trap students, where they get stuck, how they use hints, and a replay of every test. The files are read in your browser and never uploaded. **Show a sample class** has made-up data, clearly labelled.
4. **Author Studio** lets you write your own claim. It goes through the same checker as ours, and the whole claim travels inside the link.

## How it is built

| Folder | What is in it |
|---|---|
| `src/content` | All claims and cases, as data. One file per grade |
| `src/engine` | Case state machine, safe expressions, mini code language, validator, sandbox. No screens |
| `src/tools` | The 27 tools |
| `src/screens`, `src/ui`, `src/art` | Screens, sound and original SVG art |
| `scripts` | Content validator, size check, `check.sh` |
| `e2e` | Playwright and axe tests |

**Adding a claim.** Copy an entry in `src/content/g34.ts` (or another grade). A claim has the wrong rule `p`, the real rule `r`, when the wrong rule gets lucky (`holds`), hints, a repair task and two honest look-alikes. Then add a row to `src/content/cases.ts` and run `npm run content:validate`. It tries to break every honest claim, checks that every liar can be caught, and writes `content-report.md`.

**Topic order** follows the usual Hong Kong school year. It is only the order of the rows in `src/content/cases.ts`.

**Safety.** Rules are read by math.js with a short list of allowed parts. There is no `eval`. Code claims use a small language of our own and run in a Web Worker with a time limit. The built page has a security policy that blocks every other site.

## Put it online

`.github/workflows/deploy.yml` runs all checks and then publishes to GitHub Pages on each push to `main`. Turn it on once: **Settings, Pages, Source: GitHub Actions**.
