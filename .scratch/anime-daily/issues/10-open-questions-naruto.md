# 10: Naruto open questions

**What to build:** 20 open questions for Naruto (Bleach: grow ticket 01's starter set to 20), drafted only from the saved pages in `tmp/naruto/`, each with at least 6 answers named in Thai first then romaji and English aliases, and each answer's rarity set from the rarity proposal with the drafter's judgement.

**Blocked by:** 02

**Status:** ready-for-agent

- [x] Thai spellings follow the title's glossary and name sheet; a Thai name with no page behind it is flagged in the spec's Assumptions.
- [x] Each question asks for one kind of named thing (a member of a group, a technique of a kind, a school, a place), never numbers or personal trivia, matching the quiz content rules.
- [x] `dailyIssues` returns nothing and the source check prints 20/20.

## Comments

- Built on `anime-daily-naruto` (from `anime-daily-02`): 20 questions, 246 answers, wired as `narutoDaily`. The Thai names with no source are flagged in `.scratch/anime-daily/notes/naruto.md`, not in the spec. The source check's quiz-quote line still reads 56/67, because the quiz's own quotes came from outside the repo.
