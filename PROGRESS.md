# Progress

One phase per section of the master prompt. A phase is ticked only after lint, typecheck, tests, content validation and build were run and passed.

- [x] Phase 1: The game (scaffold, safe expressions, case state machine, case screens)
- [x] Phase 2: Grade select, tutorial, HQ, town maps, saved progress
- [x] Phase 3: Language (plain words, glossary, reading checks)
- [x] Phase 4: Experiment Kit (AreaGrid in full, all other tools)
- [x] Phase 5: Content (claims, twins, cases, validator, report)
- [x] Phase 6: Teacher and sharing
- [x] Phase 7: Look, sound, access
- [x] Phase 8: Tech and quality (e2e, axe, offline, CI, deploy, budgets)

## Next steps

All 8 phases are done. What still needs a person:

- Turn on GitHub Pages (Settings, Pages, Source: GitHub Actions), then merge to `main`. The workflows have not run on GitHub yet.
- Try it with real students and teachers. Reading level is checked by sentence length only, and nobody has timed the tutorial.
- Try Safari, Firefox, real phones and a real screen reader. Tests ran in desktop Chrome, with phone sizes and touch simulated.

Known limits:

- Honest claims have no repair step. When everyone is honest, the player only explains why.
- An honest twin reuses the wrong reasons of its liar. They are proved wrong for the liar, not for each twin.
- A transcript is a plain file, so a student could edit it.
- Author Studio has 3 pictures and cannot check whether the written reasons make sense.
