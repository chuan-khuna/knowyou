# Quiz

How the quizzes are built: the shared quiz module and screen, the question shape, how a play is drawn, the time limit, the score bands, the saved play, how to add a title and how to add a question. Terms follow `GLOSSARY.md`; a quiz is a **Quiz**, not a **Game**. The specs are `.scratch/how-well-do-you-know/spec.md` (the first title), `.scratch/naruto-quiz/spec.md` (Naruto and the shared module), `.scratch/quiz-no-reveal/spec.md` (answers held until the result) `.scratch/quiz-length-and-titles/spec.md` (Dragon Ball, Reborn, any play length and the reveal switch) and `.scratch/isan-native/spec.md` (the time limit and the Isan title).

One quiz module plays every title, and one screen shows it. A title is data: its questions, its glossary and its score bands.

- **Shared module.** `src/games/quiz/`, pure TypeScript with no React: the question shape, the JSON parsers, the rules, the play, the score-band lookup and the saved play. Code outside it imports only from its `index.ts`; `boundaries.test.ts` fails on a deeper import.
- **Title modules.** One folder per title under `src/games/`, holding `questions.json`, `glossary.json`, `bands.ts` and an `index.ts` that exports the title's quiz. A title in the daily also holds `open-questions.json` and a `daily.ts` that exports its daily title, its open questions and its glossary, so the daily's page imports both without the quiz bank. Each has its own `boundaries.test.ts`: code outside the folder imports only `index.ts` and `daily.ts`, and `daily.ts` imports only `@/games/daily`, `@/games/quiz` (for `parseGlossary`), the open questions and the glossary.
- **Shared screen.** `src/components/quiz-screen.tsx`, the intro, question and result screens. `QuizScreen` takes `{ quiz, title, intro }`. It reuses the shared look (`Shell`, `BigButton`, the `stock` and `option` classes, the sound toggle, and `SettingPicker` and `SeedCodeField` from `play-settings.tsx`, which the daily's intro uses too) but not the shared play screen, which is built around a confidence meter and one guess.
- **Routes.** One static route per title. `page.tsx` holds the metadata and renders a small client component that passes the title's quiz, title and intro to `QuizScreen`. The quiz holds functions, which a server page can't pass to a client component.

| Title | Module | Route |
| --- | --- | --- |
| คุณรู้จัก Attack on Titan ดีแค่ไหน | `src/games/attack-on-titan/` | `/attack-on-titan` |
| คุณรู้จัก Bleach ดีแค่ไหน | `src/games/bleach/` | `/bleach` |
| คุณรู้จัก Dragon Ball ดีแค่ไหน | `src/games/dragon-ball/` | `/dragon-ball` |
| คุณรู้จัก Haikyu!! ดีแค่ไหน | `src/games/haikyu/` | `/haikyu` |
| คุณเป็นคนอีสานเนทีฟรึป่าว | `src/games/isan-native/` | `/isan-native` |
| คุณรู้จัก Kuroko no Basket ดีแค่ไหน | `src/games/kuroko-no-basket/` | `/kuroko-no-basket` |
| คุณรู้จัก Naruto ดีแค่ไหน | `src/games/naruto/` | `/naruto` |
| คุณรู้จัก Prince of Tennis ดีแค่ไหน | `src/games/prince-of-tennis/` | `/prince-of-tennis` |
| คุณรู้จัก Reborn ดีแค่ไหน | `src/games/reborn/` | `/reborn` |
| คุณรู้จัก Solo Leveling ดีแค่ไหน | `src/games/solo-leveling/` | `/solo-leveling` |

## Question shape

A title's bank is its `questions.json`, an array with one object per question: its `id` plus the fields below. `parseQuestions` in `src/games/quiz/bank.ts` reads it into a bank keyed by id, and throws on a question of the wrong shape or a repeated id, so a bad edit fails the tests and the build. The type is in `question.ts`:

```ts
type Tier = "easy" | "medium" | "hard" | "very-hard";

interface QuizQuestion {
  readonly tier: Tier;
  readonly prompt: string;   // Thai
  readonly answer: string;   // the right option's label
  readonly decoys: readonly [string, string, string];
  readonly note?: string;    // one line shown with the answer
  readonly source: string;   // https page that confirms the answer
  readonly evidence?: string; // a short quote from source, for review only
}
```

A title's `glossary.json` is an object keyed by the exact option label. Each entry is a `Gloss`, Japanese or Korean, told apart by its fields: `english` plus either `romaji` and `kanji` (`JapaneseGloss`) or `romanization` and `hangul` (`KoreanGloss`, Revised Romanization). Either may have `aka`: other Thai names fans know the same thing by, such as a TV dub's name where the label follows the manga (`"เกี๊ยวซ่า": { "aka": ["…"], … }`). `parseGlossary` in `glosses.ts` reads it, and throws on an entry without `english`, without exactly one complete pair (half a pair, or both pairs), or with an `aka` that isn't a list of strings, listing every such entry. One entry covers that label wherever it appears: as an answer, as a decoy, or named inside a prompt. Add an `aka` only with a page that shows the name in use; the spec is `.scratch/quiz-aka/spec.md`.

## A title's content

A title module builds its quiz from one value:

```ts
interface QuizContent {
  readonly id: string;                               // the route slug; it also names the saved play
  readonly bank: QuestionBank;                       // from questions.json
  readonly glosses: Readonly<Record<string, Gloss>>; // from glossary.json
  readonly bands: readonly ScoreBand[];              // cover 0..20, lowest first
  readonly questionMs?: number;                      // each question's time limit; left out = untimed
}
```

The Isan title has no Japanese or Korean names, so it has no `glossary.json` and passes `glosses: {}`.

`createQuiz(content)` returns a `Quiz`: the content plus `size` (how many questions the bank holds), `start` and `answer`. It throws when a tier has fewer than 5 questions, the share of each tier in a play of 20.

`quizIssues(content)` in `check.ts` checks the rules the types can't express. Each title's `bank.test.ts` requires it to return nothing for the shipped content:

- At least 15 questions in each tier (`MIN_QUESTIONS_PER_TIER`).
- A non-empty prompt, and four non-empty options that are distinct after trimming, so no decoy equals the answer.
- A note, when present, is not empty.
- `source` parses as an `https:` URL.
- Every gloss names an option in the bank, or a term some prompt names (see Prompt terms). `quizIssues` takes the title's other prompts as a second argument, and each title's bank test passes its daily's open questions, so a gloss for a term only an open question names, such as แสงอุษา, passes.
- An `aka` is not empty, doesn't repeat its label or another `aka` of the same entry, and within a question no option's label or `aka` names another option.
- Every score from 0 to 20 falls in exactly one band, and every band has a non-empty title and line.

## A play

A play is its count, its seed and the answer keys so far. `start(seed, count?)` and `answer(play, optionKey)` both rebuild the whole play from those values, so the same count, seed and answers always give the same play.

**Count.** How many questions the play asks, from 5 (`MIN_QUESTIONS_PER_PLAY`) to the bank's size; `start` throws outside that range. It defaults to 20 (`QUESTIONS_PER_PLAY`). The play's `total` is its count. Every finished play has a fan title (below).

**Seed code.** A play's seed written in base 36, so a player can share it (`seed.ts`, spec `.scratch/quiz-seed-code/spec.md`). 36⁶ fits in the 32-bit seed, so the code is the seed itself and the saved play doesn't change. `seedFromCode(code)` reads up to 6 characters, case-insensitive, and returns null for an empty, longer or malformed code. `seedCode(seed)` writes it uppercase, zero-padded to 6. `randomSeed()` draws uniformly from 0 to 36⁶ − 1; every new play from a preset or an empty field, and เล่นอีกครั้ง, use it. A play saved before seed codes may hold a larger seed, which shows a 7-character code that can't be typed back in.

**Share link.** `shareQuery(seed, count)` writes `?seed=B21X0L&n=20`; `readShareQuery(search)` reads it back, or null for a missing or malformed seed or count. Opening a quiz route with a good link shows the intro with ขั้นสูง picked and the count and code filled, and drops the query so a refresh restores the play; a count out of range falls back to the normal start. The link wins over a saved play.

**Drawing.** One seeded generator (mulberry32) drives the whole draw, in this order:

1. Deal the count over the tiers round-robin, easy first, skipping a tier that has run out. 20 gives 5 per tier, 50 gives 13, 13, 12 and 12, and the bank's size gives every question.
2. For each tier, easy first, sort the tier's ids, shuffle them all, and take that tier's share. Sorting first means the order of the bank file doesn't change a draw. Shuffling the whole tier means the generator moves on the same way whatever the count, so 20 and the bank's size draw exactly what the old standard and all-questions modes drew.
3. For each drawn question, shuffle the answer and the three decoys into four options.

**Option keys.** Each option's key is `<question id>:<slot>`, with slot `a` to `d` by position on screen. A key names its question, so an answer log replayed on a changed bank fails instead of quietly answering other questions.

**Glosses.** An option whose label has a glossary entry carries it as `gloss`.

**Prompt terms.** Each card's `terms` lists the glossary labels its prompt names, such as a move in "ผู้เล่นชิเทนโฮจิคนใดเปิดประตูไซกิ คัมปัตสึ โนะ คิวามิ ได้?", each with its gloss. `termsIn` in `glosses.ts` finds them. Thai has no spaces, so a label counts only where it starts and ends on a word boundary from `Intl.Segmenter("th")`: นภา is found in แหวนแห่งนภา but not inside ในภาคอนาคต. Where labels overlap the longest wins, and each label is listed once, in the order it appears. A prompt's terms are worked out once per quiz, not on every draw.

**Phases.** The play is a union on `phase`:

| Field | `asking` | `finished` |
| --- | --- | --- |
| `total`, `seed`, `answerKeys` | yes | yes |
| `answered` | each answer so far, with its question, the right key, the chosen key, `correct`, `timedOut`, the note and the source | all of them |
| `score` | right answers so far | the final score |
| `question` | the current question: id, tier, number 1 to `total`, prompt, prompt terms, four options | |
| `band` | | the score band, for the score scaled to 20 |

`answer` throws on a key that isn't one of the current question's options, and on a finished play.

## The time limit

A title's content may set `questionMs`, each question's time limit in milliseconds. Only the Isan title sets it, to 30 000 (`ISAN_QUESTION_MS`); the anime titles are untimed. `createQuiz` throws on a limit that isn't a whole number above 0.

- **A timeout is an answer.** `quiz.timeOut(play)` records that the current question's time ran out. It enters the answer log under the key `<question id>:timeout`, so the play stays a pure value of its count, seed and answer keys, and a saved play replays a timeout like any answer. Its entry in `answered` has `timedOut: true` and `correct: false`. `answer` accepts a timeout key only on a timed quiz, and only the current question's; an untimed quiz's `timeOut` throws.
- **The clock is the screen's.** `QuizScreen` keeps `askedAt`, when the clock of the question on screen started, and redraws every 200 ms while it runs. At the limit it times the question out through the same path as an answer. The clock runs only while a question is on screen: with the reveal switch on it stops while an answer shows and restarts on ข้อต่อไป; with it off, the next question's clock starts the moment the last one is answered or times out. The score counts right answers only; speed earns nothing.
- **The bar.** `QuestionTimer` in `src/components/question-timer.tsx`, shared with the daily: a mint bar that empties and the whole seconds left, coral in the last 10 seconds (`.timer` in `surfaces.css`).

**The reveal switch.** เฉลยทุกข้อ decides whether each answer shows right away. It is a preference, not part of the play: `src/lib/quiz-reveal.ts` keeps it in localStorage under `knowyou:quiz-reveal`, off by default, one choice for every title, and `useRevealOn` reads it like the sound switch.

- **Off.** An answer goes straight to the next question. Nothing on screen or in the sound says whether it was right until the result.
- **On.** After an answer the screen shows right or wrong before the next question. The screen keeps one number, `seen`: how many answers the player has moved past. While the switch is on and `seen` is less than `play.answered.length`, the last answer is on show; ข้อต่อไป or Enter sets `seen` to the log's length.
- **Flipped mid-play.** Turning it on shows the reveal from the next answer. Turning it off during a reveal, here or in another tab, sets `seen` to the log's length, so the play moves on.

## Score bands

Each title's `bands.ts` holds its bands for a score out of 20, lowest first. `bandFor(bands, score)` returns the one band that holds the score. A play of any other count is scaled first: its band is the one for `Math.round(score * 20 / total)`, so 40 of 50 earns the 16 band and 49 of 50 the 20 band.

**Attack on Titan** (`SCORE_BANDS` in `src/games/attack-on-titan/bands.ts`), as soldier ranks:

| Score | Title | Line |
| --- | --- | --- |
| 0–4 | ชาวบ้านในกำแพง | ยังไม่เคยมองข้ามกำแพงออกไปเลย ลองย้อนดูตั้งแต่ตอนแรกอีกครั้งนะ |
| 5–8 | ทหารฝึกหัดรุ่น 104 | ผ่านการฝึกมาแล้ว แต่ยังต้องหัดบินระหว่างหลังคาอีกเยอะ |
| 9–12 | ทหารหน่วยสำรวจ | กล้าออกไปนอกกำแพงแล้ว พร้อมถวายดวงใจเพื่อมวลมนุษยชาติ |
| 13–16 | หน่วยลีไว | ฝีมือระดับนี้ หัวหน้าลีไวเลือกคุณเข้าหน่วยแน่นอน |
| 17–20 | ทหารที่แข็งแกร่งที่สุดของมนุษยชาติ | คุณรู้ความลับทุกอย่างตั้งแต่กำแพงจนถึงห้องใต้ดิน ไม่มีไททันตัวไหนรอดไปได้ |

**Bleach** (`SCORE_BANDS` in `src/games/bleach/bands.ts`), as Soul Society ranks:

| Score | Title | Line |
| --- | --- | --- |
| 0–4 | ดวงวิญญาณล่องลอย | ยังมองไม่เห็นยมทูตเลย ลองตั้งสมาธิแล้วมองดี ๆ อีกครั้งนะ |
| 5–8 | นักเรียนสถาบันยมทูต | ได้ดาบมาแล้ว แต่ยังไม่ได้ยินเสียงเรียกชื่อของมันเลย |
| 9–12 | ยมทูตผู้ปลดชิไค | ดาบของคุณตอบรับชื่อแล้ว พร้อมออกไปปราบฮอลโลว์ที่โลกมนุษย์ |
| 13–16 | รองหัวหน้าหน่วย | ฝีมือระดับนี้ อีกก้าวเดียวก็ปลดบังไคได้แล้ว |
| 17–20 | หัวหน้าหน่วยพิทักษ์ | คุณรู้จักบลีชทุกซอกทุกมุม ราวกับสวมฮาโอริของหัวหน้าหน่วยมาเอง |

**Dragon Ball** (`SCORE_BANDS` in `src/games/dragon-ball/bands.ts`), as fighter ranks:

| Score | Title | Line |
| --- | --- | --- |
| 0–4 | ชาวบ้านธรรมดา | ยังขี่เมฆสีทองไม่ได้เลย กลับไปส่งนมกับผู้เฒ่าเต่าก่อนนะ |
| 5–8 | ศิษย์สำนักเต่า | ได้เสื้อสีส้มมาแล้ว แต่ยังต้องแบกกระดองเต่าวิ่งอีกหลายรอบ |
| 9–12 | นักสู้ศึกชิงเจ้ายุทธภพ | ฝีมือขนาดนี้ ผ่านเข้ารอบสุดท้ายของศึกชิงเจ้ายุทธภพได้สบาย |
| 13–16 | ซูเปอร์ไซย่า | ผมเปลี่ยนเป็นสีทองแล้ว ความรู้ของคุณระเบิดออกมาเต็มที่ |
| 17–20 | นักรบผู้ปกป้องโลก | ต่อให้จอมมารบูมาก็ไม่กลัว คุณรู้จักดราก้อนบอลทุกซอกทุกมุม |

**Haikyu!!** (`SCORE_BANDS` in `src/games/haikyu/bands.ts`), as volleyball club ranks:

| Score | Title | Line |
| --- | --- | --- |
| 0–4 | คนดูบนอัฒจันทร์ | ยังมองตามลูกไม่ทันเลย ลองดูการแข่งอีกสักแมตช์นะ |
| 5–8 | ปีหนึ่งชมรมวอลเลย์ | ได้เข้าชมรมแล้ว แต่ยังต้องรับลูกตามเมนูซ้อมอีกเยอะ |
| 9–12 | ตัวจริงคาราสุโนะ | ลงสนามได้แล้ว พร้อมกระโดดตบบอลเร็วไปกับเซ็ตเตอร์ |
| 13–16 | เอซของทีม | ฝีมือระดับนี้ ทั้งทีมพร้อมส่งลูกสุดท้ายให้คุณตบ |
| 17–20 | ยักษ์ใหญ่ตัวจิ๋วคนใหม่ | คุณรู้จักไฮคิวทุกซอกทุกมุม ราวกับบินข้ามกำแพงตรงหน้าไปได้แล้ว |

**Kuroko no Basket** (`SCORE_BANDS` in `src/games/kuroko-no-basket/bands.ts`), as basketball ranks:

| Score | Title | Line |
| --- | --- | --- |
| 0–4 | คนดูข้างสนาม | ยังแยกไม่ออกเลยว่าใครคือคุโรโกะ ลองมองดี ๆ อีกครั้งนะ |
| 5–8 | ตัวสำรองชมรมปีหนึ่ง | ได้ใส่เสื้อทีมแล้ว แต่ต้องวิ่งรอบสนามตามเมนูของริโกะอีกเยอะ |
| 9–12 | ตัวจริงเซย์ริน | ลงสนามได้แล้ว พร้อมส่งบอลให้แสงสว่างของทีม |
| 13–16 | ราชันไร้มงกุฎ | ฝีมือระดับนี้ ใคร ๆ ก็ยอมรับ แม้จะยังไม่ได้มงกุฎ |
| 17–20 | รุ่นปาฏิหาริย์ | คุณรู้จักเรื่องนี้ทุกซอกทุกมุม ราวกับเป็นผู้เล่นคนที่หกผู้เป็นเงาเอง |

**Naruto** (`SCORE_BANDS` in `src/games/naruto/bands.ts`), as ninja ranks:

| Score | Title | Line |
| --- | --- | --- |
| 0–4 | นักเรียนโรงเรียนนินจา | ยังสอบคาถาแยกร่างไม่ผ่านเลย กลับไปทบทวนกับอิรุกะเซนเซก่อนนะ |
| 5–8 | เกะนินหน้าใหม่ | ได้ผ้าคาดหัวมาแล้ว แต่ภารกิจที่ได้ยังเป็นแค่ตามหาแมวหาย |
| 9–12 | จูนิน | ผ่านการสอบจูนินมาได้ พร้อมนำทีมออกภารกิจของตัวเองแล้ว |
| 13–16 | โจนินฝีมือฉกาจ | ฝีมือระดับนี้ พร้อมรับเกะนินมาปั้นเป็นทีมของตัวเองแบบคาคาชิแล้ว |
| 17–20 | โฮคาเงะ | ทั้งหมู่บ้านยอมรับคุณแล้ว ใบหน้าของคุณควรไปอยู่บนผาโฮคาเงะ |

**คุณเป็นคนอีสานเนทีฟรึป่าว** (`SCORE_BANDS` in `src/games/isan-native/bands.ts`), as how native the player's Isan is; 13 and up is native:

| Score | Title | Line |
| --- | --- | --- |
| 0–4 | คนต่างถิ่น | เว้าอีสานยังบ่เป็นจักคำ ลองไปกินข้าวเหนียวกับหมู่อีสานจักมื้อเด้อ |
| 5–8 | ลูกหลานหัดเว้า | ฟังออกบ้างแล้ว แต่ยังต้องถามแม่ใหญ่อีกหลายคำ |
| 9–12 | อีสานพลัดถิ่น | เว้าได้ ฟังออก แต่คำผู้เฒ่าเริ่มหลงลืมไปแล้ว |
| 13–16 | อีสานเนทีฟ | คนอีสานแท้ๆ คำเว้าก็ฮู้ ฮีตคองก็ฮู้ |
| 17–20 | ผู้เฒ่ายังยอม | คำเก่าที่คนรุ่นใหม่ลืมไปแล้ว เจ้ายังจำได้หมด |

**Prince of Tennis** (`SCORE_BANDS` in `src/games/prince-of-tennis/bands.ts`):

| Score | Title | Line |
| --- | --- | --- |
| 0–4 | ยังอ่อนหัดนัก | ไปวิ่งรอบสนามอีกสักสิบรอบ แล้วค่อยกลับมาใหม่นะ |
| 5–8 | เด็กเก็บลูกชมรมปีหนึ่ง | ยังได้แต่เก็บลูกข้างสนาม แต่ตัวจริงทุกคนก็เริ่มจากตรงนี้ |
| 9–12 | ตัวจริงของชมรม | ผ่านการคัดตัวมาได้ แต่น้ำผักของอินุอิยังรอคุณอยู่ |
| 13–16 | ตัวแทนระดับคันโต | ฝีมือขนาดนี้ อย่าประมาท แล้วไปให้ถึงระดับประเทศ |
| 17–20 | เจ้าชายแห่งเทนนิส | คุณรู้จักเรื่องนี้ดีราวกับยืนอยู่ในสนามเอง |

**Reborn** (`SCORE_BANDS` in `src/games/reborn/bands.ts`), as mafia ranks:

| Score | Title | Line |
| --- | --- | --- |
| 0–4 | สึนะไม่ได้เรื่อง | ยังไม่โดนกระสุนดับเครื่องชนสักนัด รีบอร์นคงต้องเริ่มสอนใหม่ตั้งแต่ต้น |
| 5–8 | ลูกน้องแฟมิลี่ | เข้าแฟมิลี่มาแล้ว แต่ยังต้องคอยหลบบาซูก้าทศวรรษของแรมโบ้ |
| 9–12 | ผู้พิทักษ์วองโกเล่ | ได้แหวนวองโกเล่มาแล้ว พร้อมออกศึกปกป้องบอสของคุณ |
| 13–16 | สมาชิกวาเรีย | ฝีมือระดับนี้ ซันซัสคงอยากชวนเข้าหน่วยลอบสังหาร |
| 17–20 | บอสวองโกเล่รุ่นที่ 10 | รีบอร์นยอมรับคุณแล้ว คุณพร้อมสืบทอดวองโกเล่ |

**Solo Leveling** (`SCORE_BANDS` in `src/games/solo-leveling/bands.ts`), as hunter ranks:

| Score | Title | Line |
| --- | --- | --- |
| 0–4 | ฮันเตอร์แรงก์ E | ยังเป็นฮันเตอร์ที่อ่อนแอที่สุดอยู่เลย ลองกลับเข้าดันเจี้ยนอีกสักรอบนะ |
| 5–8 | ฮันเตอร์แรงก์ C | ผ่านดันเจี้ยนระดับต่ำมาได้ แต่เควสต์รายวันยังรอคุณอยู่ทุกเช้า |
| 9–12 | ฮันเตอร์แรงก์ A | ฝีมือระดับนี้ กิลด์ใหญ่คงอยากชวนเข้าทีมบุกแล้ว |
| 13–16 | ฮันเตอร์แรงก์ S | คุณอยู่ระดับสูงสุดของสมาคมฮันเตอร์ พร้อมรับมือประตูทุกสีแล้ว |
| 17–20 | ราชาแห่งเงา | คุณรู้จักเรื่องนี้ทุกซอกทุกมุม จนกองทัพเงาพร้อมลุกขึ้นเดินตามคุณ |

## Saved play

The same rules as the games' saved play (`play-screen.md`), in the quiz's own `record.ts`, because `src/lib/play-record.ts` is typed to the game `Engine`.

- **The record.** `{ v: 1, count?, seed, answerKeys, askedAt? }`, with `count` left out for a play of 20, and `askedAt` (epoch milliseconds) only on a timed quiz while a question is on screen, in localStorage under `quizRecordKey(quiz)`: `knowyou:play:<id>`, such as `knowyou:play:prince-of-tennis` or `knowyou:play:naruto`. Each title keeps its own saved play. The reveal switch is not in the record.
- **Older records.** A record saved before counts existed has no `count`, and restores as a play of 20; one with `mode: "all"` restores as the bank's size. Both draw the same play they drew before.
- **When it is saved.** After every answer and timeout, and whenever a question's clock starts. A play with no answers is not saved.
- **When it is cleared.** On เริ่มเลย, on เล่นอีกครั้ง, on a confirmed reset, and when a record fails to restore.
- **Restoring.** `restoreQuiz` starts the play from the seed and replays each key. A record that isn't JSON, has another `v`, an unknown mode, a count that isn't a number or is out of range, a malformed seed or keys, holds a key the play rejects, or holds more answers than the play asks is dropped silently, and the intro shows. A restored play opens at the next question, past any reveal. On a timed quiz its clock carries on from the saved `askedAt` (`restoreAskedAt`), so a refresh buys no time, and a question whose time ran out while the page was closed times out at once. A record with no `askedAt`, saved during a reveal, starts the clock on restore.

## Screens and sound

- **Intro.** The title, the title's intro lines, ตั้งค่า, the เฉลยทุกข้อ switch (a card-wide row, a `<label>`, with an `AnimeSwitch`: upstream's painted `<sakuga-toggle>`, named เฉลยทุกข้อ, `drawn-effects.md`; a tap anywhere on the row flips it, and on, the row turns mint), and เริ่มเลย (or Enter). ตั้งค่า is a radio group (`<sakuga-radio>`, `drawn-effects.md`) of three: `20 ข้อ` and `30 ข้อ` (a play of that count with a random seed) and `ขั้นสูง`; the arrow keys move the pick. 20 is picked when the page opens. ขั้นสูง shows two columns, stacked on a phone: จำนวนข้อ, a `<sakuga-stepper>` (`drawn-effects.md`) for any count from 5 to the bank's size, and รหัสชุดคำถาม, the seed code. The stepper can't be typed in: − and + step by one and repeat while held, and on its spinbutton (named จำนวนข้อ) the arrow keys step by one, Page Up and Page Down by 10, and Home and End go to 5 and the bank's size. Its caps are named ลดจำนวนข้อ and เพิ่มจำนวนข้อ, and each is disabled at its end. It shows the count in brackets, padded to two digits ([05]). The hint under it says the range. รหัสชุดคำถาม takes up to 6 characters, uppercases them as typed and drops anything but A–Z and 0–9; empty means a random seed (see Seed code). A dice button on its right (สุ่มรหัส), a `<sakuga-button>`, fills in a random code: it squashes and throws three ticks, and the die tumbles a turn and pops the new code. Picking a preset springs its dot in and throws a hollow ป๊อก. The dice sits 4px inside the field, so its hover fill never covers the border. Both fields keep their values if the player switches away from ขั้นสูง and back. Enter on a focused button presses that button. Sound `start`.
- **Question.** On a timed quiz, the countdown bar sits under the prompt (see The time limit). Then a progress chip in the top strip (N/total over a thin grey bar in the muted ink colour, `role="progressbar"`), and beside it a mint score chip (a check and the right answers so far) only while the reveal switch is on and the screen is at least `sm` wide (a phone's strip has no room beside three buttons), then the tier as a pill badge (`.tier-badge`, tinted mint, blue, purple or red from easy to very hard), the prompt, and four options. Tap or press 1 to 4. With the switch off: sound `answer` (`guess` on the last answer) and the next question shows. With it on: sound `right` or `wrong` and the reveal shows.
- **Reveal.** Only with the switch on. The options lock. The right option is tagged คำตอบที่ถูก with a check, and a wrong choice is tagged คุณเลือก with a cross, in colour, icon and text. No line above the options repeats it; a screen reader hears ถูกต้อง! or the right answer from a hidden status line, and the note shows when there is one. ข้อต่อไป (ดูคะแนน after the last question) or Enter moves on. A timed-out question shows the bar empty and coral, with หมดเวลา where the seconds were, and no option is tagged คุณเลือก; the hidden status line says หมดเวลา and the right answer.
- **Ad slot.** A prototype for choosing ad positions. Every spot that could take an ad shows a mock ad for a made-up product, so the owner can judge each spot with a believable ad in it; the spots not chosen will be removed. The mocks live in `src/components/ads/`: one component per ad, named `Ads<Slug>` (`AdsRamen`, `AdsManga`, `AdsFigure`, `AdsCafe`, `AdsSketchbook`, `AdsNightMarket`), all exported from `@/components/ads`, so trying another ad in a spot is a one-word change. Each wraps `MockAd`, the shared frame: a muted neo-brutal banner at a fixed height (100px, 120px from `sm`) across the content width, with a 2px ink border, the option cards' radius, a hard 4×5px offset shadow with no blur, and one low-chroma tone per ad mixed from the page's colour tokens (`.mock-ad` in `surfaces.css`). It holds a square art tile of inline SVG, an italic extra-bold headline, one line of Thai copy, a call-to-action pill from `sm` up (text, not a link), and a small `ads` tag in the top-right corner. It is an `aside` labelled โฆษณา; the art and tag are `aria-hidden`, nothing in it takes focus, its text can't be selected, and the pointer turns to a hand over it. Motion, only without a reduced-motion preference: the first time a mock scrolls a quarter into view (an `IntersectionObserver` sets `data-motion`), it fades up 10px with a small spring overshoot, its shadow lands about 160ms later, and the art tile squashes once, with a steam puff or a sparkle on some ads; hover lifts it 1px with a larger shadow, and a press squashes it into its shadow and springs back on release. On top of that, drawn effects (`drawn-effects.md`): the entrance throws one sparkle on the art tile, and a press released inside the mock throws a small impact star, a puff and the ad's manga sound word at the press point (each `Ads<Slug>` passes its `word`). Nothing loops. `AdSlot` (`src/components/ad-slot.tsx`), an empty dashed frame reading `ads` at the same height, stays as the fallback for an empty spot. The fixed height lets a real ad load later without moving the page. The ads carry no ad network or ad tracking (site-wide page views go to Vercel Analytics, see the README); their only script is the vendored Sakuga bundle, loaded from this site after the page hydrates. The spots, with the mock each shows: on the quiz intro, after เริ่มเลย (`AdsCafe`); on the question screen, last, below the keyboard hint (`AdsManga`); on the reveal, last, below ข้อต่อไป and its hint (`AdsSketchbook`); on the result, one after the เล่นอีกครั้ง band and before เฉลย (`AdsFigure`), and one after the เฉลย list (`AdsRamen`). The home page has one between ทายตัวคุณ and ควิซ (`AdsRamen`) and one after ควิซ, before the footer (`AdsNightMarket`). The guessing games' spots are in `play-screen.md`. No spot sits between a prompt and its options, between options, or between the player and เริ่มเลย, ข้อต่อไป or เล่นอีกครั้ง, and none sits inside a sticky band.
- **Seed code in the top strip.** From `sm` up, a chip left of ข้อ N/total shows `รหัส` and the seed code, on the question and reveal screens. Double-click it, or press Enter on it, to copy the code; the chip turns mint and says คัดลอกแล้ว for 1.5 s. Once the clipboard takes it, the chip squashes and springs back and throws a small drawn ติ๊ง!, a glint and three ticks (`copyEffect`, `drawn-effects.md`); a failed copy shows nothing. Seed codes everywhere (chip, result, field) use a monospace font with a slashed zero, so 0 and O never look alike.
- **Reveal switch in the top strip.** An `AnimeSwitch` after a small eye icon, in one `<label>`, beside the reset button and the sound switch on the question and reveal screens. Its name is เฉลยทุกข้อ, its role is `switch` with `aria-checked`, and its `title` says เปิด or ปิด. These screens pass `crowded` to `Shell`, which hides the theme switch below `sm` and the switches' icons below 352px (`theme.md`).
- **Other names.** A label whose gloss has an `aka` shows those names right after it in small muted text: `โกคู โงกุน`. This holds on options, prompt terms and the right answer in เฉลย.
- **Glosses.** Under an option with a gloss, two lines: the original name, then the English name. The original name is `Romaji, 漢字` for a Japanese gloss (`lang="ja-Latn"` and `lang="ja"`) and `romanization, 한글` for a Korean one (`lang="ko-Latn"` and `lang="ko"`). The same shows under the right answer in เฉลย. Under a prompt that names glossary terms, each term shows as a small card (the label in bold, then the same two lines), two cards across from `sm` up, on the question and reveal screens. The labels, the two lines and the term cards are `NameWithAka`, `GlossLines` and `TermNotes` in `src/components/glosses.tsx`, which the daily's question card and reveal list use too.
- **Reset.** The question and reveal screens pass `reset` to `Shell` as `onReset`, so the top strip shows the reset button (`play-screen.md`). A confirmed reset clears the saved play and returns to the intro, with ตั้งค่า, the count and the seed code as the player left them. It starts no play, so it makes no sound, and a refresh straight after it shows the intro.
- **Result.** A gold card (`ResultCard`) with คะแนนของคุณ and the score on a read-only `<sakuga-dial>` (`ScoreDial`, `drawn-effects.md`): the needle stands at score ÷ total of the way round, and the readout says `7/20`. The dial is a `meter` named คะแนน 7 จาก 20, with `7/20` as its value text, and no tab stop. Then the band title and line, the seed code as a chip that copies the share link on double-click or Enter (it says คัดลอกลิงก์แล้ว, with the same drawn ติ๊ง! as the top strip's chip; its tooltip says so), and the count as a chip beside it. Right under that card comes เล่นอีกครั้ง, on a paper band that sticks to the top of the viewport once the page scrolls past it, so เฉลย scrolls under it. Then เฉลย: every question with a check or cross, its right answer, the player's answer on a miss (หมดเวลา for a timeout), and the note when there is one. เล่นอีกครั้ง starts a new play of the same count. Sound `guess` when it opens. Straight after a play, the card lands: it waits 1 s, drops and slams down, and then the needle sweeps up from zero (`drawn-effects.md`, Moments). A result restored after a refresh, or under reduced motion, shows the card and the needle in place.

## How to add a title

1. Create `src/games/<id>/`, with `<id>` the route slug in kebab-case.
2. Add `questions.json` and `glossary.json` in the shapes above, with at least 15 questions in each tier.
3. Add `bands.ts`, exporting the score bands from 0 to 20, lowest first.
4. Add `index.ts`, exporting `createQuiz({ id, bank: parseQuestions(questions), glosses: parseGlossary(glossary), bands })` from `@/games/quiz`. Add `questionMs` for a timed title.
5. Add `bank.test.ts`, requiring `quizIssues` of the quiz to be empty, and copy `boundaries.test.ts` with the module's folder.
6. Add `src/app/<id>/page.tsx` with the metadata, and a client component beside it that renders `QuizScreen` with the quiz, the title and the intro lines.
7. Add the title to `QUIZZES` in `src/app/page.tsx`, in href order.
8. Add the title to the table at the top of this document, and its bands under Score bands.
9. Run `bun test`, `bun run typecheck` and `bun run build`.

## How to add a question

1. Find a page that confirms the answer, such as the series wiki or Wikipedia. Keep to the title's scope:
   - Attack on Titan: the whole manga, chapters 1–139 with the volume 34 extra pages, and the TV anime (four seasons and the *Final Chapters* specials) where it adapts the manga; where the anime changes the manga, the manga wins. No OADs, spin-off manga, light novels, live-action or recap films, *The Last Attack*, games or stage plays. Ask about the Nine Titans and their holders, Titan kinds, branches and squads, walls, districts and countries, gear, nicknames and story events; no ages, heights, Titan heights, kill counts, dates or personal trivia. Source the Attack on Titan wiki's main pages (`attackontitan.fandom.com`), not its `(Anime)` pages. Thai names follow Thai Wikipedia's ผ่าพิภพไททัน (ไททันจู่โจม, หน่วยสำรวจ, พสุธากัมปนาท); write Levi as ลีไว, so no option gives away the Ackerman name. Glosses cover Titans, branches and squads, gear, story terms and katakana place names. The intro warns that the quiz spoils the whole story. The spec is `.scratch/attack-on-titan-quiz/spec.md`.
   - Bleach: the manga (686 chapters), the TV anime (366 episodes) and the *Thousand-Year Blood War* anime; where TYBW changes the manga, the manga wins. No filler arcs, films, novels, games, musicals or the *No Breaths From Hell* one-shot. Ask only about zanpakutō and releases, kidō, techniques, divisions and groups, ranks, places, nicknames and story events. Source the Bleach wiki (`bleach.fandom.com`). Glosses cover Japanese names and the Spanish and German Hollow and Quincy terms. The spec is `.scratch/bleach-quiz/spec.md`.
   - Dragon Ball: the manga and the TV anime Dragon Ball and Dragon Ball Z, canon story only, up to the end of the Majin Buu arc. No filler, films, OVAs, GT, Super, Daima or games. Ask only about named moves, transformations and items, places and groups, teachers and rivals, aliases, and story events. Glosses cover techniques, transformations, fusions and named items, and characters whose other Thai names (a TV dub's, an older edition's) are sourced in `.scratch/quiz-aka/spec.md`, such as โกคู (โงกุน). Keep only the best-known other name, not every spelling.
   - Haikyu!!: the whole manga, chapters 1–402 (the Kamomedai match, the timeskip and the pro and Olympic chapters included), and the anime (four TV seasons and *The Dumpster Battle*) where it adapts the manga. No OVAs, recap films, novels, *Haikyū-bu!!*, games or stage plays. Ask about schools, positions, plays, nicknames, matches and story events, and a few jersey numbers the story turns on (Hinata's #10); no scores, heights, stats, birthdays or personal trivia. Source the Haikyu!! wiki (`haikyuu.fandom.com`). Thai names follow the Siam Inter Comics edition where its blurbs or chapter titles show them (คาราสุโนะ, เนโคมะ, บอลเร็วประหลาด, ราชาเจ้าคอร์ต). Glosses cover schools, plays and nicknames whose kanji a page gives. The spec is `.scratch/haikyu-quiz/spec.md`.
   - Kuroko no Basket: the manga, the three TV seasons and the EXTRA GAME sequel. No *Last Game* film-only changes, novels, games or stage plays. Ask only about moves, schools, team roles, nicknames and story events; no birthdays, heights, numbers, scores or personal trivia. Source the Kuroko no Basuke wiki (`kurokonobasuke.fandom.com`). Glosses cover named moves and abilities. The spec is `.scratch/kuroko-quiz/spec.md`.
   - Naruto: Naruto and Naruto Shippuden, up to the end of the Fourth Shinobi World War. No Boruto, films or games. Glosses cover jutsu, dōjutsu, swords, elements and lands; a land's `aka` holds the Thai Wikipedia names (แคว้นเหล็ก, เทะซึโนะคุนิ).
   - Prince of Tennis: the manga, the TV anime and the National Tournament OVAs, up to the end of the National Tournament. Ask only about moves and special moves, schools, or story events. Don't ask about birthdays, numbers, scores or personal trivia (family, pets, hobbies, food). Its tier examples and Thai name sheet are under Title notes in `anime-quiz-format.md`, the research brief for every anime title.
   - Reborn: the whole Katekyo Hitman Reborn! manga, to the end of the Curse of the Rainbow, and the TV anime where it follows the manga. No anime-only arcs, OVAs, light novels or games. Name the manga when an arc is manga-only. Glosses cover flame attributes, techniques, rings, gear and Tri-ni-sette items.
   - คุณเป็นคนอีสานเนทีฟรึป่าว: Isan words and culture in their central-Isan (Khon Kaen area) meanings: everyday and grammar words, body words, false friends and register, food and cooking verbs, kin words, the twelve merit months, คองสิบสี่, คะลำ, ผูกเสี่ยว, phaya, elder words and old colour words. No sound, tone or script questions, and no word whose meaning varies by locality, such as มื้อฮือ, พ่อตู้ or อีตู่. Prompts are central Thai with the Isan word quoted. Every question has a `note` giving the word's context, and `bank.test.ts` requires it. The spec is `.scratch/isan-native/spec.md`.
   - Solo Leveling: the main story only, webtoon chapters 1–179 and the anime where it adapts them. No side stories, *Ragnarok*, games or novel-only details. Characters keep their Korean names. Source the Solo Leveling wiki (`solo-leveling.fandom.com`), with Thai Wikipedia for Thai names. Glosses are Korean (`romanization`, `hangul`), only where a page gives the hangul. The spec is `.scratch/solo-leveling-quiz/spec.md`.
2. Add an object to the title's `questions.json` with a new, stable `id`. Never reuse or rename an id, because a saved play names its questions by id.
3. Write the prompt, the answer and three plausible decoys in the spellings Thai fans use.
4. If an option, or a move or term the prompt names, is a Japanese or Korean name or a Thai translation of one, add it to the title's `glossary.json`, keyed by the exact label: `romaji`, `kanji` and `english` for a Japanese name, or `romanization`, `hangul` and `english` for a Korean one. Add a Korean gloss only where a page gives the hangul. Write the prompt with the label exactly as the glossary spells it, so the screen finds it.
5. Set the tier, the page's URL as `source`, and a short quote from that page as `evidence`. Add a one-line `note` if it makes the เฉลย better.
6. Run `bun test src/games/<id>`.
