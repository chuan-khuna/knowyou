# Spec: Anime daily

Status: ready-for-agent

Terms follow `GLOSSARY.md`; this spec adds **Daily**, **Open question**, **Rarity**, **Title selection**, **Mixed question** and **Streak** there. The mechanic follows Zebra (https://www.playzebra.io/faq) and the user's own Walrus (https://github.com/chuan-khuna/play-walrus, `docs/documents/game-design.md`), which already built it for developer trivia. The quiz module (`docs/documents/quiz.md`) and the data method (`docs/documents/how-to-create-quiz.md`) are the in-repo models.

## Problem Statement

byou's anime quizzes test one fact per question with four options, so a fan always picks from a list and the best answer is the only answer. There is nothing to come back to each day, and nothing rewards knowing the deep cuts: a fan who names Kakuzu scores the same as one who names Itachi. Fans of only two or three series also can't play anything that spans titles.

## Solution

A **Daily**: seven **Open questions** a day, such as "บอกชื่อสมาชิกแสงอุษา 1 คน", each with 30 seconds. The player types a name. Any right answer scores, and its **Rarity** (N, R, SR, SSR, UR) sets how much: a rarer right answer scores more. Everyone who picks the same **Title selection** on the same day gets the same seven questions, so friends can compare. All anime is the default selection; a player may instead pick one title or several. Advanced settings take a seed code, so any play can be shared or replayed. The first daily play of each day keeps the **Streak**; later plays are practice. A refresh keeps the play, the result and the streak.

## User Stories

1. As a fan, I want seven new questions every day, so that I have a reason to come back.
2. As a fan, I want every player with my title selection to get the same seven questions, so that comparing scores is fair.
3. As a fan, I want to type my answer instead of picking from options, so that I prove I know the name.
4. As a fan, I want any right answer to score, so that I am never punished for naming the obvious one.
5. As a deep fan, I want a rarer right answer to score more, so that knowing minor characters pays off.
6. As a fan, I want to see each answer's rarity (N to UR) as soon as it is accepted, so that I feel the pull of a rare hit.
7. As a fan, I want 30 seconds per question, so that the play stays quick and I can't look answers up at leisure.
8. As a fan, I want to see the time left, so that I know when to commit or skip.
9. As a fan, I want a miss to cost nothing but time, so that a typo or a wrong guess doesn't end the question.
10. As a fan, I want a close spelling suggested when my answer misses, so that a typo in Thai or romaji doesn't cost me a right answer.
11. As a Thai fan, I want Thai names accepted, so that I can answer the way I read the manga.
12. As a fan, I want romaji and English names accepted too, with or without long-vowel marks (Gōkakyū or Gokakyu), so that the spelling I know counts.
13. As a fan, I want to skip a question, so that I can move on when I am stuck.
14. As a fan, I want a question to lock once I score on it, so that the play moves forward.
15. As a fan, I want to play all anime by default, so that I don't have to set anything up.
16. As a fan of only a few series, I want to pick one title or several, so that the daily asks only about what I watched.
17. As a fan who picked titles, I want everyone with the same picks to get the same daily, so that my friends and I can still compare.
18. As a fan, I want questions that span several anime, such as which character has yellow hair, so that the all-anime daily feels like more than eight quizzes glued together.
19. As a fan, I want advanced settings that take a seed code, so that I can replay a play or play the one a friend sent.
20. As a fan, I want a share link that carries the seed and my title selection, so that a friend opens exactly my play.
21. As a fan, I want my first daily play of the day to count for my streak, so that the streak means one honest try per day.
22. As a fan, I want replays and seed plays marked as practice, so that I can keep playing without touching my streak.
23. As a fan, I want my streak shown on the daily, so that I want to keep it going.
24. As a fan, I want a refresh in the middle of a play to resume it with the time already spent, so that a reload neither loses my play nor buys me time.
25. As a fan, I want a refresh after I finish to show my result again, so that I can come back to share it.
26. As a fan, I want my total and a result title at the end, so that I know how well I did.
27. As a fan, I want the result to show every question with all its right answers grouped by rarity, so that I learn the names I missed.
28. As a fan, I want my own answer highlighted in that list, so that I see where it sat.
29. As a fan, I want a spoiler-free share line of seven rarity marks, my points, the seed code and my titles, so that I can post it in a group chat without giving answers away.
30. As a fan, I want the new day to start at midnight Thailand time, so that the daily changes when I expect.
31. As a fan, I want a daily question not to come back for weeks, so that the all-anime daily stays fresh.
32. As a fan, I want the daily on the home page beside the quizzes, so that I can find it.
33. As a fan, I want the daily to follow the site's theme, sound switch and look, so that it feels like part of byou.
34. As a maintainer, I want each question to cite a page that confirms its answers, so that no answer comes from memory.
35. As a maintainer, I want a script that checks every answer's name appears on its source page, so that a bad answer is caught before it ships.
36. As a maintainer, I want the bank checked by tests (shape, ids, answer counts, no answer listed twice in a question), so that a bad edit fails the build.
37. As a maintainer, I want to add questions without changing code, so that the bank can grow.

## Implementation Decisions

- **A new kind of play.** A Daily is neither a Quiz (one right answer) nor a Game (it guesses nothing). It gets its own pure module beside the quiz module, with no React, exporting from one index and guarded by a boundaries test like every title module.
- **Question shape.** Each open question is one JSON object. The user set the shape of the answers: `rarity1` to `rarity5`, each a list of answers, each answer a list of names whose first entry is the canonical Thai name and the rest its aliases (romaji, English, other Thai spellings). `rarity1` is the most common, `rarity5` the rarest. Each question also has a stable `id` and a `source`.

  ```json
  {
    "id": "akatsuki-member",
    "question": "บอกชื่อสมาชิกแสงอุษา 1 คน",
    "source": "https://naruto.fandom.com/wiki/Akatsuki",
    "rarity1": [["อุจิวะ อิทาจิ", "อิทาจิ", "Itachi Uchiha", "Uchiha Itachi", "Itachi"]],
    "rarity2": [["เพน", "Pain", "Pein"]],
    "rarity3": [],
    "rarity4": [],
    "rarity5": [["คาคุสึ", "Kakuzu"]]
  }
  ```

- **Where questions live.** Each title module holds its own open questions, 20 per title, beside its quiz bank, so a title stays one folder of data. The mixed questions, 20, live in the daily module.
- **Mixed questions.** Answers come from several titles, so one page can't confirm them all. A mixed question carries a `sources` map from each answer's canonical name to its page instead of one `source`, grouped by the answer's title id (`"sources": { "naruto": { "อุซึมากิ นารูโตะ": "https://…" } }`), so each answer also records its title and the reveal can tag it.
- **Rarity and points.** N, R, SR, SSR, UR for `rarity1` to `rarity5`, worth 1, 3, 7, 15 and 31 points (Walrus's curve, extended to five). A miss, skip or timeout is 0. The maximum is 217.
- **Result title.** Five result bands over the total, each with a Thai title and a line, in the voice of the quiz score bands.
- **Marking.** An answer matches when its normalized form equals the normalized form of any name of any answer in the question, or of a name of two or more words read in the other order, so อิทาจิ อุจิวะ and Uchiha Itachi score for อุจิวะ อิทาจิ and Itachi Uchiha. Normalizing is NFKC, lowercase, Latin diacritics removed (ō to o), and everything except letters, digits and Thai marks dropped, so spaces, dots and hyphens never matter. Thai vowels and tone marks are kept. A name read in the other order never takes the place of another answer's listed name. Two names in one question that normalize alike, or a name that read in the other order normalizes like another answer's, are a bank error. A given or family name alone scores only when the bank lists it as an alias.
- **Prompt terms.** A question card and its reveal block show the glossary terms the prompt names, such as แสงอุษา, with their other Thai names, original and English names, as the quiz card does (`termsIn`, `TermNotes`). A title's question reads its title's quiz glossary, which each title's `daily.ts` carries without the quiz bank; a mixed question reads every title's, the first title's gloss winning where two share a term. `bun scripts/daily-terms.ts` lists which prompts name a term.
- **Suggestions.** On a miss, up to 3 answers are offered as "did you mean": first those carrying a name part the input normalizes to (a part is a space-separated word of a name of two or more words, normalized, with 2 letters or more), so อุจิวะ or Uchiha offers Itachi and Obito in the Akatsuki question; then those with a name, in either order, within a small Damerau-Levenshtein distance (scaled by length, as in Walrus). Each chip carries a name the bank lists, so picking one submits it and scores. Chips are ordered by distance, a part counting as 0, then by Thai collation of the canonical name. No chip shows a rarity, and neither rarity nor the bank's order sets their order. The cap stays at 3, and a part that more than 3 answers carry offers none of them: it names a group, such as the 16 Uchihas in the Uchiha clan question or the 13 "High" schools, and a fixed 3 of them would be free answers for typing the group back, while all of them would be the type-ahead list this spec rejects. In the shipped banks, 6,061 name parts are carried by 1 to 3 answers of their question and 50 by more.
- **Timer and tries.** 30 seconds per question. A miss costs nothing and the player may try again until time runs out. A hit or a skip locks the question. A timeout locks it with 0. Then the next question opens.
- **Answers ship with the page.** The site is a static export with no server, so the answers are in the browser bundle, as they already are for the quizzes. A player who reads the bundle can cheat; this is accepted.
- **Seed and the draw.** A play is named by its title selection and a seed code (the existing 6-character base-36 code). Each title's questions are put in one fixed seeded order, a cycle. A seed is a position in every cycle: the play takes, for each chosen title, the next questions from that position. The daily's seed is the number of days since launch, counted in Asia/Bangkok time, so day after day walks through each cycle and a title's question returns only after its other 19 have been asked in the all-anime daily. A typed seed uses the same draw, so a seed code is a day number: 00000A is the daily of launch day + 10 for the chosen titles. Where a title's walk stands is how many questions it gave on every seed before, so its cycle continues with no gap or repeat even on days it gives none.
- **Spreading the seven.** The seven questions are spread as evenly as possible over the chosen titles, with which titles get the extra question decided by the seed: the titles take turns in a fixed hashed order, and the extras go round them one seed at a time, so over a run of days every title gives the same share. The seven are asked in a seeded order. All anime asks one question from each of 6 of the 8 titles, chosen by the seed, plus exactly one mixed question. Mixed questions appear only when all anime is chosen.
- **Title selection.** All anime by default. Advanced settings let the player pick any non-empty set of titles and type a seed code. The share link carries both, like the quiz's `?seed=`.
- **Streak.** A Bangkok date counts when the player finished a play with that date's daily seed (any title selection) as their first finished play that day. The streak is the number of counted dates in a row ending today or yesterday. Plays with other seeds and later plays are practice.
- **Saved play.** One browser record for the daily, in its own versioned key: the play in progress (selection, seed, each question's tries with timestamps and when it opened), the finished results by date, and the counted dates. Parsing checks every field and drops a bad record without throwing. A refresh resumes a play in progress with the time already spent; a question whose 30 seconds passed while away is a timeout.
- **Screens.** An intro (today's daily, the streak, advanced settings), the question screen, and the result screen with the reveal and the share line. The user picked from a throwaway prototype (input A, B, C × result 1, 2, 3):
  - **Answer input: free type with "did you mean", plus a card pull for rare hits.** Enter submits. A miss shakes, says the name isn't in this question's answers, and offers up to 3 answers as chips, with no rarity on them. An N or R hit shows a quiet rarity badge and its points. An SR, SSR or UR hit flips a gacha-style card whose frame shows the rarity (SR purple, SSR gold, UR rainbow), then Next. The type-ahead list was rejected: picking from every name turns recall into recognition.
  - **Result: the reveal list.** A summary card (total out of 217, result band, the seven rarity marks, streak, seed code, title selection, share), then one block per question in order: the player's tries, their scoring answer highlighted, and every right answer grouped by rarity, the first 8 of each rarity shown with "ดูทั้งหมด" for the rest. The player's own answer always shows.
- **Home page and route.** One card on the home page, and one static route at `/rarest` (the user's pick). Working title on the page: ตอบให้แรร์ (see Assumptions).
- **Content method.** The Kuroko way in `how-to-create-quiz.md`. Save the wiki pages for Dragon Ball, Kuroko no Basket, Naruto, Prince of Tennis and Reborn with `scripts/quiz-sources.ts` (Bleach, Haikyu!! and Solo Leveling are already saved), draft each title's 20 open questions from the saved text in parallel, and extend the source check so it finds each answer's name on its saved page.
- **Rarity research.** A script counts how many of a title's saved pages mention each answer's names, and proposes a rarity from that. The drafter sets the final rarity.

## Assumptions

The user vetoes these here. Each is the recommended answer from the grill or a call taken without asking.

- Points 1 / 3 / 7 / 15 / 31 replace the 1 / 2 / 3 / 5 / 8 floated in chat, to follow Walrus's steeper curve.
- Each open question has at least 6 answers, with `rarity1` and at least two other rarities non-empty. A rarity may be empty.
- The play length is fixed at 7. Advanced settings take titles and a seed code, but not a count.
- Misses are free within the 30 seconds, as in Walrus. Zebra takes one answer; Walrus's retries suit typed Thai better.
- Suggestions on a miss are on. They reach names a few letters away and answers carrying a typed given or family name, so they fix typos and finish a half-remembered name without telling its rarity.
- Launch day, the day the daily's seed counts from, is the day the daily ships.
- Thai spellings follow each title's existing glossary and name sheet. A Thai name with no page behind it is flagged in the title's notes, as the quiz method does.
- The working title is ตอบให้แรร์, and the share line uses one mark per rarity (N ⬜, R 🟦, SR 🟪, SSR 🟨, UR 🟥) and ⬛ for no score.
- The five result-band titles are written during the build and reviewed by the user.
- The daily gets its own document, `docs/documents/daily.md`, listed in `INDEX.md`.

- Dragon Ball's open questions include Dragon Ball Super (the user's call, 2026-11-30); its quiz still covers Dragon Ball and Z only.

## Testing Decisions

- Tests assert what a player or a maintainer can observe through the daily module's public interface: start a play for a selection and seed, submit text at a given time, skip, time out, finish; read the score, rarities, result band and reveal. No test reaches into the draw's internals.
- A golden test pins the questions a fixed date and selection draw, so a change to the draw is a deliberate edit.
- Marking tests cover Thai, romaji with and without macrons, English, extra spaces and punctuation, a near miss that returns a suggestion but no score, a full name in either order, a family name shared by two answers that offers both and scores neither, and the chips' order unchanged when the rarities are shuffled.
- Timer tests pass the clock in, so a refresh after 40 seconds times out the open question without real waiting.
- Each title's bank test runs a `dailyIssues` check like `quizIssues`: shape, unique ids, answer counts, no two names normalizing alike within a question, `https:` sources, and the mixed `sources` map covering every answer.
- The saved-play record has parse tests in the manner of `src/lib/play-record.test.ts`: round trip, a bad record dropped, a streak across a missed day.
- `scripts/quiz-sources.ts check` prints N/N for every open question before it ships.
- Done is a real play in the browser, not a test run: today's daily played end to end with a Thai answer and a romaji answer accepted, a refresh mid-question and after the result, and the streak shown, with screenshots.

## Out of Scope

- Rarity from real player answers. That needs a server and answer logs; the tiers are editorial for now.
- Accounts, friends, leaderboards and syncing across devices.
- A collection or reward to spend points on, such as Zebra's animals.
- A history page of past plays.
- Questions for titles not on the home page, and Anime Age, Province and University.
- Hiding the answers from the bundle.

## Further Notes

- Walrus's game-design doc is the closest prior art: its normalize, suggest, scoring, seed and storage modules map one to one onto this module. Read it before building; port behaviour, not code style, and follow this repo's `@/` imports.
- This spans several PRs (content for 8 titles plus mixed, the module, the screens). After the user picks prototypes, split it with `.agents/skills/to-tickets/SKILL.md` and work blockers first.
