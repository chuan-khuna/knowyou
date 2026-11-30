# 01: Tracer — a Bleach-only daily plays end to end

**What to build:** a player opens the daily route, starts today's daily, answers 7 Bleach open questions by typing (Thai, romaji or English), each with a 30-second timer, free retries and up to 3 "did you mean" chips on a miss, a quiet rarity badge on a hit, skip, and a plain result with the total out of 217 and a result band. This lays the daily module every later ticket builds on.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

Shape (from the architect pass, see spec): the play is a log of what the player did, `{ selection, seed, startedAt, events }` with events `try(text, at)`, `skip(at)` and `next(at)`. Everything else (the drawn questions, each try's outcome, rarity, points, timeouts, phase) is derived from the log, the bank and a `now` passed in. Rarity is `1..5` with labels N R SR SSR UR and points 1 3 7 15 31, in one table.

- [ ] The daily module is pure TypeScript with one index and a boundaries test, like the quiz module.
- [ ] Open questions parse from the spec's JSON shape (`id`, `question`, `source`, `rarity1`..`rarity5`); `dailyIssues` reports shape errors, repeated ids, fewer than 6 answers, two names that normalize alike in one question, and a non-`https:` source.
- [ ] Marking follows the spec's normalize rules; tests cover Thai, romaji with and without macrons, English, spaces and punctuation, and a near miss that suggests but doesn't score.
- [ ] The 30-second timer is derived from the clock passed in; a test opens a question, advances 40 s, and sees a timeout with 0 points.
- [ ] The draw takes a seed and returns 7 questions from one title's seeded cycle; a golden test pins seed 0.
- [ ] At least 8 real Bleach open questions, each from `tmp/bleach` with a `source` page, pass `dailyIssues`.
- [ ] `bun test`, `bun run typecheck` and `bun run build` pass; a real play in the browser is shown with a screenshot.
