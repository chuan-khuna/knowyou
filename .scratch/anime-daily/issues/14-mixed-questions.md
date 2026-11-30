# 14: Mixed questions

**What to build:** 20 mixed open questions whose answers span several titles (such as a character with yellow hair), each answer confirmed by its own page through a `sources` map. Every all-anime play asks exactly one mixed question in place of one title's; a play with chosen titles never asks one.

**Blocked by:** 02, 05

**Status:** ready-for-agent

- [x] Every answer's title is one on the home page, and its page is in that title's `tmp/` folder. `mixedIssues` reads the bank against `ANIME_DAILY_TITLES`, and `check mixed` finds each page in its own title's folder.
- [x] `dailyIssues` returns nothing and the source check prints 20/20. `mixedIssues` returns nothing (`mixed.test.ts`), and `bun scripts/quiz-sources.ts check mixed` prints `mixed: 20/20`.
- [x] A golden test shows the all-anime daily for a fixed date with its one mixed question. `mixed.test.ts` pins 1 Dec 2026: six titles' questions and หลายเรื่อง: บอกชื่อโค้ชทีมกีฬา 1 คน.
- [x] Verified in the browser at 390 px on 30 Nov 2026: the all-anime play asked one mixed question (บอกชื่อกัปตันทีมกีฬา 1 คน) at 2 of 7; a near miss "Shōyō Hinat" offered Shōyō Hinata; Shōyō Hinata scored SR and its card named Haikyu!!; the reveal tagged all 35 of the question's answers with their titles and highlighted ฮินาตะ โชโย · Haikyu!!. A Bleach + Naruto play asked 4 Naruto and 3 Bleach questions and no mixed one.
