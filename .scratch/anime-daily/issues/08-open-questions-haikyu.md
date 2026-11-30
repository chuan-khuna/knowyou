# 08: Haikyu!! open questions

**What to build:** 20 open questions for Haikyu!! (Bleach: grow ticket 01's starter set to 20), drafted only from the saved pages in `tmp/haikyu/`, each with at least 6 answers named in Thai first then romaji and English aliases, and each answer's rarity set from the rarity proposal with the drafter's judgement.

**Blocked by:** 02

**Status:** ready-for-agent

- [x] Thai spellings follow the title's glossary and name sheet; a Thai name with no page behind it is flagged in the spec's Assumptions.
- [x] Each question asks for one kind of named thing (a member of a group, a technique of a kind, a school, a place), never numbers or personal trivia, matching the quiz content rules.
- [x] `dailyIssues` returns nothing and the source check prints 20/20.

## Comments

- Built on `anime-daily-haikyu`: 20 questions with 6 to 22 answers each in `src/games/haikyu/open-questions.json`. `haikyuDaily` is exported, and `bank.test.ts` runs `dailyIssues` on the bank. The source check prints `haikyu: 20/20 open questions have every answer on their source page`.
- The brief asked for Thai names with no source in `.scratch/anime-daily/notes/haikyu.md`, not in the spec's Assumptions, so they are listed there. That file also records the rarity calls that differ from the proposal.
