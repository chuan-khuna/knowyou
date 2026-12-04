# คุณเป็นคนอีสานเนทีฟรึป่าว

Status: ready-for-agent

## Problem Statement

byou's quizzes all ask about an anime. A player from Isan, or one who grew up around Isan friends, family or food, has no quiz that tests what they know best: Isan words, the meanings that change across regions, the kitchen, kin words, the twelve merit months and the elders' words. The question "are you a real Isan native?" is a natural challenge to share, and today the site can't answer it.

## Solution

A new quiz title, คุณเป็นคนอีสานเนทีฟรึป่าว, on the shared quiz module. Each question has four options and one right answer, and gives the player 30 seconds. A question whose time runs out counts as wrong. The result is a score out of the play's count and one of five bands, and the band's title gives the verdict: 13 or more of 20 is a native. Every question carries a note that gives the word's context: an example, or the central Thai word it pairs with. The note shows with the answer and in เฉลย.

The time limit is a quiz-module feature that any title can turn on. Only this title turns it on; the anime quizzes stay untimed.

## User Stories

1. As a player, I want to find คุณเป็นคนอีสานเนทีฟรึป่าว on the home page's ควิซ list, so that I can start it like any other quiz.
2. As a player, I want the intro to say each question has 30 seconds and that a timeout counts as wrong, so that I know the rules before I start.
3. As a player, I want to pick 20 or 30 questions, or a count and seed code under ขั้นสูง, so that the quiz works like the other quizzes.
4. As a player, I want a bar and a number that count down the 30 seconds on each question, so that I can see how long I have.
5. As a player, I want the bar to change colour in the last 10 seconds, so that I notice I am running out of time.
6. As a player, I want a question to end by itself when the time runs out, so that I can't wait forever on a question I don't know.
7. As a player, I want a timeout to count as a wrong answer, so that speed is part of the test without changing how the score is counted.
8. As a player with เฉลยทุกข้อ on, I want a timed-out question to show หมดเวลา and the right answer with its note, so that I learn the word.
9. As a player with เฉลยทุกข้อ on, I want the clock to stop while I read the answer, so that reading the note never costs me time.
10. As a player with เฉลยทุกข้อ off, I want the next question to appear as soon as I answer or time runs out, with its clock starting then.
11. As a player, I want a refresh to resume my play with the time already used on the current question, so that the page keeps my place.
12. As a player, I want a question whose time ran out while the page was closed to count as timed out when I come back, so that a refresh can't buy extra time.
13. As a player, I want each question to show its level (ง่าย to ยากมาก), so that I know how hard it is.
14. As a player, I want questions from everyday words, false friends, food and the kitchen, kin words, the twelve merit months and phaya, and the elders' words, so that the quiz tests what a native knows from daily life.
15. As a player, I want the easy questions to use words any Thai who knows Isan food or songs has met, and the hardest to use words only elders still say, so that the score separates natives from visitors.
16. As a player, I want every question to have one clear right answer, so that a word whose meaning varies between places never costs me a point.
17. As a player, I want each answer's note to give the word in context, so that the quiz teaches as well as tests.
18. As a player, I want the result to give my score and a band whose title answers "native or not", so that I get a clear verdict to share.
19. As a player, I want เฉลย to list every question with the right answer, my answer or หมดเวลา, and the note, so that I can review what I missed.
20. As a player, I want the seed code and share link on the result, so that a friend can play the same set.
21. As a player, I want the top strip to show my progress, seed code, the reveal switch and reset, so that the timed quiz feels like the other quizzes.
22. As a player of an anime quiz, I want my quiz to stay untimed, so that nothing changes for me.
23. As a player of the daily, I want the daily's timer to look and work as before, so that sharing the timer with the quiz changes nothing for me.
24. As a maintainer, I want every question to cite a page that confirms its answer, with a quote checked against the saved page, so that the bank can be reviewed like the anime banks.
25. As a maintainer, I want the time limit to be one field of a title's content, so that another title could turn it on with one line.

## Implementation Decisions

- **The title.** Slug and route `isan-native`; title คุณเป็นคนอีสานเนทีฟรึป่าว; a title module like the anime titles, with `questions.json`, `bands.ts`, `index.ts` and tests. It has no glosses (Gloss is Japanese or Korean), so its glossary is empty, and it has no daily.
- **The time limit in the quiz module.** A title's content may set a time limit per question, in milliseconds. A quiz with one can record a timeout on the current question. A timeout is an answer log entry with the key `<question id>:timeout`, so the play stays a pure value of its count, seed and answer keys, and a saved play replays timeouts like answers. An answered question says whether it timed out. A quiz with no time limit refuses a timeout key.
- **The clock lives outside the play.** The screen keeps when the current question's clock started. It ticks while a timed quiz is asking and no reveal shows. At the time limit it records a timeout through the same path as an answer: the reveal shows when the switch is on, otherwise the next question shows and its clock starts.
- **The saved play keeps the clock.** The record gains an optional field: when the clock of the question on screen started. It is saved whenever the play or the clock changes, and only while a question is on screen. A record without it, saved during a reveal or before this change, starts the clock when the play is restored. A restored clock already past the limit times the question out at once. A play with no answers is still not saved.
- **One timer component.** The daily's countdown bar becomes a shared component taking the time left and the time limit. The daily and the quiz both use it, and its CSS moves out of the daily's file into the shared surfaces.
- **Bands** (score out of 20; other counts scale as for every title):

  | Score | Title | Line |
  | --- | --- | --- |
  | 0–4 | คนต่างถิ่น | เว้าอีสานยังบ่เป็นจักคำ ลองไปกินข้าวเหนียวกับหมู่อีสานจักมื้อเด้อ |
  | 5–8 | ลูกหลานหัดเว้า | ฟังออกบ้างแล้ว แต่ยังต้องถามแม่ใหญ่อีกหลายคำ |
  | 9–12 | อีสานพลัดถิ่น | เว้าได้ ฟังออก แต่คำผู้เฒ่าเริ่มหลงลืมไปแล้ว |
  | 13–16 | อีสานเนทีฟ | คนอีสานแท้ๆ คำเว้าก็ฮู้ ฮีตคองก็ฮู้ |
  | 17–20 | ผู้เฒ่ายังยอม | คำเก่าที่คนรุ่นใหม่ลืมไปแล้ว เจ้ายังจำได้หมด |

- **Topics.** Everyday and grammar words, body words, false friends and register, food and cooking verbs, kin words, the twelve merit months (ฮีตสิบสอง), คองสิบสี่ and คะลำ, ผูกเสี่ยว, phaya, elder words and old colour words.
- **Tiers.** easy: words any Thai who knows Isan food, songs or friends has met. medium: daily speech that a native uses and central Thais rarely know. hard: kitchen steps, kin words, month-by-month merit details and phaya meanings. very-hard: words only elders still use.
- **Sources.** The Kuroko way from `how-to-create-quiz.md`. Each page is saved to `tmp/isan-native/` with `scripts/quiz-sources.ts`, which now also saves Wiktionary pages and plain HTML pages. Drafting passes write questions only from saved text, and `check` must print N/N. The research summary the user pasted is a lead list (`tmp/isan-native/leads.md`), never a source.

## Testing Decisions

- Test external behaviour through the quiz module's public entry, as `quiz.test.ts` does: a timed fixture title's timeout scores as wrong and says it timed out, replays from a saved record, and is refused by an untimed title. The record keeps and returns the clock's start, drops a malformed one, and an old record still restores.
- The title's `bank.test.ts` requires `quizIssues` to be empty and the bank to be timed at 30 seconds; `boundaries.test.ts` is copied from an anime title.
- The screen is checked by hand in `bun run dev`: a timeout with the reveal on and off, the clock pausing during a reveal, a refresh mid-question, and an anime quiz and the daily unchanged.
- `bun test`, `bun run typecheck` and `bun run build` pass.

## Out of Scope

- Audio, tones, pronunciation and Lao or Tham script questions.
- Words whose meaning varies by locality (มื้อฮือ, พ่อตู้, อีตู่), and Korat Thai, Northern Khmer and Kuy.
- Points for speed, and a switch to turn the timer off.
- A time limit for the anime quizzes, and an Isan daily.
- A glossary of Lao spellings for options.

## Further Notes

The grill settled: a quiz, not a guessing game (Q1); all six topic groups, no sound or script questions, central-Isan meanings, no locality-dependent words (Q2); the timer's rules (Q3); five bands with 13 of 20 as native (Q4).

## Assumptions

- Route `/isan-native`, listed in the ควิซ section in href order, with the blurb in the home page's ข้า/เจ้า voice.
- Prompts are in central Thai with the Isan word quoted, so a non-native can read every question. The band lines are written in light Isan.
- The section line above ควิซ stays as it is, though it speaks of "เรื่องที่เจ้ารัก".
- The glossary's **Quiz** entry widens from "one title" to "one title or topic", and gains the time limit as a term.
- Meanings follow central Isan (Khon Kaen area) usage where sources differ.
- The bank holds 105 questions (24 easy, 27 medium, 28 hard, 26 very hard): 35 everyday words and false friends, 34 food and kin, 36 culture and elder words. All 105 quotes check against saved pages.
- Some answers rest on weaker sources, for the user to correct:
  - หน่วย and กก as classifiers rest only on English Wikipedia's Isan grammar section, which is marked unsourced.
  - หลาม, หวด, จ่อม, ป่น, ข้าวเบือ and ข้าวคั่ว are cited from Thai Wiktionary's central Thai sections, which don't say "Isan"; the meaning is the same.
  - Most culture, elder and very-hard body words cite isangate.com, a community site whose word lists draw on Preecha Phinthong's dictionary without crediting each entry.
  - พ่อน้า = พ่อเลี้ยง rests on one Wiktionary line.
- Left out for lack of an HTML source, or because sources disagree: the month of บุญบั้งไฟ and of บุญซำฮะ, สีแหล่, เหลียง, มวง, เซือบ, ซิ่ม, กระฮอก, เซอะ, หนึ้ง, อูด, เอียบ, ญัวะ, ส่าย, หย่อง, พ่อเถ้า, พ่อดอง, น้าบ่าว, -ใภ้, ตีน and ผัว/เมีย as neutral, คัก, ส่วง, แนว, and ซั้ว (its only source never says it is Isan). Several exist only in PDFs (the Payap and Chiang Mai theses).
