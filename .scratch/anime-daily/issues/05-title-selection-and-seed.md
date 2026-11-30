# 05: Title selection, advanced seed code and share link

**What to build:** all anime is the default; advanced settings let the player pick one or more titles and type a seed code. The same date (or seed) and the same title selection give the same 7 questions in every browser. The share link carries the seed and the selection and opens that exact play.

**Blocked by:** 04

**Status:** ready-for-agent

- [x] The 7 questions spread as evenly as possible over the chosen titles, which titles get the extra one decided by the seed.
- [x] The daily seed is the day number since launch in Asia/Bangkok; each title's questions walk a fixed seeded cycle, so in the all-anime daily a question returns only after the title's other questions.
- [x] Golden tests pin a fixed date for all anime, for one title and for two titles.
- [x] Today the extra questions go to the first titles in the selection, and with 8 titles the 8th gets none; replace that with the seed deciding, and all anime as 6 titles + 1 mixed (spec). The seed decides now; the 6 + 1 split waits on ticket 14's mixed questions, at the seam marked in `draw`.
- [x] The daily page no longer ships the quiz banks: ticket 01 measured a 188 KB chunk holding the whole Bleach quiz bank because the route imports the Bleach index (about 1.2 MB with 8 titles). Give each title's open questions an entry that doesn't pull in its quiz, keeping the boundaries tests meaningful, and report the before and after chunk sizes. Measured from the static export: the route's own JS was 236.0 KB (63.8 KB gzip) for Bleach alone with its quiz bank, and is 216.5 KB (58.9 KB gzip) for all seven titles' open questions and no quiz bank.
- [x] Move the route from `/daily` to `/rarest` (the user's pick); the share link and every mention in code, docs and tickets follow.
- [x] Wire every title whose open questions are merged (Bleach, Haikyu!!, Kuroko no Basket, Naruto, Prince of Tennis, Reborn, Solo Leveling now; Dragon Ball waits on the user's Super decision), so adding a title is one entry. Until mixed questions exist (ticket 14), all anime asks one question from each of 7 titles chosen by the seed.
- [x] Ticket 04's scrolled result shot (`36-light-reveal-expanded.png`) shows เล่นอีกครั้ง sitting over the reveal list; check whether it is a sticky bar or a capture artifact, and keep it off content. It was the sticky `pin="top"` band; the daily now shows เล่นอีกครั้ง unpinned under the summary card.
- [x] Every open question asks with บอกชื่อ (tell the name), not ตั้งชื่อ (coin a name): the 140 prompts are swapped, Reborn's 6 บุปผาอาลัย prompt reads บอกชื่อสมาชิก, and `dailyIssues` reports a prompt that says ตั้งชื่อ.
