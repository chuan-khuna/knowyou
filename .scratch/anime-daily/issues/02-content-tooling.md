# 02: Content tooling — source check and rarity proposal for open questions

**What to build:** a maintainer can run one command that checks every open question's answers against its saved source page (some name of each answer appears in the page text, and a mixed question's `sources` map covers every answer), and one command that proposes each answer's rarity from how many of the title's saved pages mention it.

**Blocked by:** 01

**Status:** ready-for-agent

- [x] The source check prints N/N per title and lists each failing answer with its question id.
- [x] The rarity proposal prints, per question, each answer's mention count and proposed rarity, without editing the bank.
- [x] `docs/documents/how-to-create-quiz.md` (or the new daily doc) says how to run both.

## Comments

- Built on `anime-daily-02`: `check` covers single-`source` questions; the `sources` map check for mixed questions is left to ticket 14, behind `sourceOf` in `scripts/quiz-sources.ts`.
