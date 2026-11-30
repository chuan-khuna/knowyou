# 07: Dragon Ball open questions

**What to build:** 20 open questions for Dragon Ball (Bleach: grow ticket 01's starter set to 20), drafted only from the saved pages in `tmp/dragon-ball/`, each with at least 6 answers named in Thai first then romaji and English aliases, and each answer's rarity set from the rarity proposal with the drafter's judgement.

**Blocked by:** 02

**Status:** ready-for-agent

- [x] Thai spellings follow the title's glossary and name sheet; a Thai name with no page behind it is flagged in the spec's Assumptions.
- [x] Each question asks for one kind of named thing (a member of a group, a technique of a kind, a school, a place), never numbers or personal trivia, matching the quiz content rules.
- [x] `dailyIssues` returns nothing and the source check prints 20/20.

## Comments

- Built on `anime-daily-dragon-ball`: 20 questions, 275 answers; `check` prints 20/20. Thai names with no page behind them, and the scope call (Super in, film-only, GT, Heroes and Daima out), are in `.scratch/anime-daily/notes/dragon-ball.md` rather than the spec, as briefed.

- 2026-11-30: the user chose to keep Dragon Ball Super in the daily (the quiz still leaves it out). Merged with prompts changed to บอกชื่อ, the daily entry moved to `daily.ts`, and Dragon Ball added to the all-anime titles.
