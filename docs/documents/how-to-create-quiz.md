# How to create a quiz

How a new quiz title goes from an idea to a shipped route, and above all how its data is collected. Terms follow `GLOSSARY.md`; a quiz is a **Quiz**, not a **Game**. How the quiz module runs, and the exact file shapes, are in [quiz.md](quiz.md). The research brief for question writers, for any anime title, is [anime-quiz-format.md](anime-quiz-format.md). The newest worked example is `.scratch/kuroko-quiz/spec.md` with `src/games/kuroko-no-basket/`.

## How the data is collected

A quiz title is data: `questions.json`, `glossary.json` and score bands. No quiz data comes from memory alone. Every question must cite a page that confirms the answer, and quote it.

- `source` is an `https:` URL of the page. The tests check that it parses.
- `evidence` is a short quote from that page, in the page's own language. The quiz never shows it. It stays in the bank so a reviewer can check the answer.
- A question that no page confirms is left out. There is no "unsure" marker.

The shipped titles came in three ways:

| Title | How the data was collected |
| --- | --- |
| Prince of Tennis | A session wrote 120 questions and checked each answer against the series wiki. Research agents then wrote 207 more from the format brief, and a maintainer imported them. |
| Naruto, Dragon Ball, Reborn | The user researched each bank outside the repo, with a topic sheet, hand-over notes and Thai-name sources. The banks were imported as they are. Only the JSON is in the repo. |
| Kuroko no Basket | The series wiki was saved as plain text in `tmp/kuroko/`. Three parallel passes drafted questions from that text. The drafts were merged, and every `evidence` quote was checked against its downloaded page. |
| Bleach, Solo Leveling, Haikyu!! | As Kuroko, with `scripts/quiz-sources.ts` saving the pages and checking every quote. Each title had a Thai name sheet that every pass followed. |
| Attack on Titan | As Kuroko. `quiz-sources.ts` saved 474 wiki pages (every main-series character, Titan, group, place and event page, the arcs and all 139 chapter pages) plus Thai, Japanese and English Wikipedia. A chapter index (`tmp/attack-on-titan/_chapters.tsv`) split three parallel passes by chapter: 1–50, 51–90 and 91–139. Each pass checked its own draft against the pages before the merge, and the merge was read across passes for prompts that named another question's answer. |
| คุณเป็นคนอีสานเนทีฟรึป่าว | As Kuroko, but with no series wiki: three parallel passes (everyday words and false friends; food and kin words; culture and elder words) each searched the web for its own pages, saved them, and drafted from them alone. The sources are Thai Wikipedia, English Wiktionary's Isan entries, isangate.com and other Isan culture pages. A research summary the user pasted was a lead list (`tmp/isan-native/leads.md`), never a source. |

Prefer the Kuroko way for a new title. The agent that writes a question reads only the saved source text, so each answer can be traced to a page, and a quote that is not in the text is caught at once.

`tmp/` is in `.gitignore`. The downloaded text stays on your machine and never enters the repo.

## Steps

1. **Pick the title and write the spec.** Follow the requirements gate in `CLAUDE.md`: grill lightly, then write `.scratch/<slug>/spec.md`. Settle these in the spec:
   - Scope: which manga, seasons and films count, and the cut-off point. Name what is out, such as films, novels, games and filler.
   - Topics: the quizzes ask about named moves, groups, places, roles, nicknames and story events. They do not ask about birthdays, heights, scores, numbers or personal trivia.
   - Source: one main wiki for the series, with Wikipedia as the second choice.
   - Thai spellings: the edition fans use for names (the Kuroko spec uses the Siam Inter Comics edition).
   - Route slug in kebab-case, the Thai title `คุณรู้จัก <ชื่อเรื่อง> ดีแค่ไหน`, and five score bands.
2. **Save the source pages as plain text.** Run `bun scripts/quiz-sources.ts fetch <slug> <page url>...`. It saves one text file per page in `tmp/<slug>/`, with the page URL on the first line. Save main characters, teams or schools, techniques, arcs and episodes. A redirect saves the target page, so cite that URL in `source`. A `/wiki/` URL is read through the MediaWiki API, so it works with a fandom wiki, Wikipedia or Wiktionary; find page titles with the wiki's `api.php`, such as `list=categorymembers`. Any other URL is saved from its HTML; a page told apart from others only by its query string keeps the query, so cite the URL exactly as the file's first line gives it. The script waits a second between requests and backs off when Wikimedia answers 429. It can't read a PDF.
   You can also save a page with Firecrawl Local (`firecrawl-local`, [quickstart](https://docs.firecrawl.dev/quickstarts/firecrawl-local)). It runs on your machine and needs no API key. It renders a page built by JavaScript and keeps tables and lists as markdown. Prefer `fetch` for a `/wiki/` page, because the MediaWiki API text is cleaner. To save a page with it:
   1. Install it with `cargo install firecrawl-local`. If the page needs JavaScript, install Chrome or Chromium too.
   2. Save the page with its `URL:` line first. `check` finds a saved page only by that line, in a `.txt` file:
      ```sh
      url='https://example.fandom.com/wiki/Page'
      { echo "URL: $url"; echo; firecrawl-local scrape "$url" --markdown --public-only; } > tmp/<slug>/Page.txt
      ```
   3. If the URL redirects, write the target page's URL on the first line. Cite that URL in `source`.
   4. Wait a second between pages, as `fetch` does.
   5. Copy each `evidence` quote from a stretch of plain words. Markdown keeps link and bold marks, and `check` matches a quote character for character.

   Write a Thai name sheet beside the pages before drafting, so every pass spells names the same way.
3. **Draft the questions in parallel passes.** Split the source by topic, such as characters, techniques, teams and story arcs, and give each pass to one agent. Brief each agent with the question fields and rules in [anime-quiz-format.md](anime-quiz-format.md), the saved text only, the scope from the spec and the Thai name sheet. Each agent returns one JSON file with `questions` and `glossary`. An agent must not write a question the text cannot confirm.
4. **Merge the passes.** Check the whole set, not each file:
   - Every `id` is new, kebab-case and stable. A saved play names its questions by id, so never rename or reuse one.
   - No two questions ask the same fact in other words.
   - No prompt, note or decoy gives away the answer to another question.
   - Every decoy is the same kind of thing as its answer and is false by the source.
5. **Check every quote.** Run `bun scripts/quiz-sources.ts check <slug>`. It finds the saved page for each `source` and searches it for the `evidence` quote. Fix the question or drop it when the quote is missing. Ship only when it prints N/N.
6. **Balance the tiers.** The module needs at least 15 questions in each tier, and `createQuiz` needs at least 5 in each. The shipped banks have 150 to 169 questions, with a spread like Kuroko's: 33 easy, 46 medium, 47 hard, 43 very hard.

   | Tier | Who can answer |
   | --- | --- |
   | `easy` | Anyone who watched the first season |
   | `medium` | A fan who finished the anime |
   | `hard` | A fan who remembers match or episode details |
   | `very-hard` | A close reader of the manga |

7. **Write the glossary.** Add one entry for each Japanese or Korean name, or Thai translation of one, that an option or a prompt uses. The key is the exact Thai label. A Japanese entry has `romaji`, `kanji` and `english`; a Korean entry has `romanization` (Revised Romanization), `hangul` and `english`. Give a Korean entry only where a page gives the hangul; never guess it. Add an `aka` only with a page that shows the name in use. Plain English names and character names need no entry.
8. **Mark what you could not verify.** The Kuroko spec lists Thai move names and some kanji that came from memory, not from a Thai edition or a page. Write such gaps under `## Assumptions` in the spec so the user can correct them.
9. **Build the module.** Follow "How to add a title" in [quiz.md](quiz.md). In short: `src/games/<slug>/` with `questions.json`, `glossary.json`, `bands.ts`, `index.ts`, `bank.test.ts` and `boundaries.test.ts`; a route in `src/app/<slug>/` with `page.tsx` and a client component; one line in `QUIZZES` in `src/app/page.tsx`. Copy the Kuroko files and change the names.
10. **Test and run.**
    - `bun test src/games/<slug>` checks the shapes, ids, glosses, tier counts and bands. `quizIssues` must return nothing.
    - `bun run typecheck` and `bun run build` check the route.
    - Start `bun run dev`, open `/<slug>` and play one round.
11. **Close the work.** Update the table and the score bands in [quiz.md](quiz.md), add the title's scope under "How to add a question" there, and fix the counts in its spec. Set the spec to `Status: done` with a `## Comments` line for the commit. Keep `tmp/<slug>/` out of the commit.

## Check open questions for the daily

A title's daily bank is `src/games/<slug>/open-questions.json`. The same script checks it against the saved pages in `tmp/<slug>/`, and proposes rarities from them. Every command takes `--tmp <dir>` when the pages are saved outside `tmp/`.

1. Save the source pages as in step 2 above.
2. Run `bun scripts/quiz-sources.ts check <slug>`.
   - The script finds the saved page for each question's `source`.
   - It requires one name of each answer in that page's text.
   - It compares names as whole words, ignoring case, long-vowel marks, spaces and hyphens. "Gokakyu" finds "Gōkakyū"; "Nel" does not find "channel".
3. If an answer fails, add the spelling the page uses as an alias. If no spelling is on the page, drop the answer.
   - You need not list a full name in both orders. The daily reads อิทาจิ อุจิวะ as อุจิวะ อิทาจิ, and `dailyIssues` reports a name that, read in the other order, is another answer's.
   - A given or family name alone does not score. A miss offers the answers that carry it. List it as an alias only when fans call the character by it, such as อิทาจิ.
4. Ship only when the check prints `N/N open questions`. When `questions.json` exists too, the check also prints its quote count.
5. Run `bun scripts/quiz-sources.ts rarity <slug>`. The command does not edit the bank.
   - For each answer, it counts the saved pages that mention any of its names.
   - It ranks the question's answers by that count. The top 15% get N, then R to 40%, SR to 65%, SSR to 85%, and UR for the rest. Tied answers get the same rarity; an answer on no page gets UR.
   - It prints each answer's count, bank rarity and proposed rarity. `~` marks one rarity apart, and `!` marks more.
6. Read the proposal as evidence, not a verdict. Set the final rarity in the bank yourself.
7. Add `src/games/<slug>/daily.ts`, exporting the title's `DailyTitle` with `questions: parseOpenQuestions(openQuestions)` and `glosses: parseGlossary(glossary)`. Import only `@/games/daily`, `@/games/quiz`, the open questions and the glossary in it; `boundaries.test.ts` fails on anything else, so the daily's page never ships the quiz bank.
8. Run `bun scripts/daily-terms.ts <slug>`. The command lists each prompt that names a glossary term (`+`, with its terms) and each that names none (`-`). `bun scripts/daily-terms.ts mixed` reads the mixed questions against every title's glossary.
   - The daily shows a term's gloss under the prompt, as the quiz does.
   - For each proper noun a `-` prompt names (a group, school, team, technique or place), add a glossary entry from a saved page: `romaji`, `kanji` and `english` for a Japanese name, or `romanization`, `hangul` and `english` for a Korean one (`quiz.md`, How to add a question). Write the label exactly as the prompt spells it.
   - The title's bank test passes the open questions to `quizIssues`, so an entry for a term only the daily names passes.
9. Add the title to `ANIME_DAILY_TITLES` in `src/games/anime-daily.ts`, in the home page's order. That one entry puts it in all anime and in ขั้นสูง's title picker, and lets a mixed question take answers from it.

The proposal is weakest where navigation boxes repeat a group's names on every page: most of Bleach's Sternritter answers sit between 48 and 77 pages, and its Kidō answers between 77 and 110. Short aliases that are also English words, such as "Love" or "Rose", add pages that do not name the character. On Bleach's first ten questions the proposal matched the hand-set rarity for 62 of 158 answers, and was within one rarity for 139.

## Write mixed questions for the daily

A mixed question is an open question whose right answers come from several titles, such as "บอกชื่อตัวละครผมสีทอง 1 คน". The daily keeps its own bank of them in `src/games/daily/mixed-questions.json`. Every all-anime play asks exactly one, in the place of one title's question; a play of picked titles asks none. The mixed questions take turns in their own seeded cycle, one each day, so a question comes back only after the others.

A mixed question has the shape of a title's open question, with a `sources` map in place of `source`. The map groups the answers by title id. Under each title, it maps each answer's canonical (first) name to the page that names it:

```json
{
  "id": "blond-hair",
  "question": "บอกชื่อตัวละครผมสีทอง 1 คน",
  "sources": {
    "naruto": { "อุซึมากิ นารูโตะ": "https://naruto.fandom.com/wiki/Naruto_Uzumaki" },
    "haikyu": { "สึกิชิมะ เค": "https://haikyuu.fandom.com/wiki/Kei_Tsukishima" }
  },
  "rarity1": [["อุซึมากิ นารูโตะ", "นารูโตะ", "Naruto Uzumaki", "Naruto"]],
  "rarity2": [["สึกิชิมะ เค", "สึกิชิมะ", "Kei Tsukishima", "Tsukishima"]],
  "rarity3": [],
  "rarity4": [],
  "rarity5": []
}
```

1. Find each answer on its own title's saved pages in `tmp/<title>/`. Take an answer only when its own page states the trait for that character.
2. Use the Thai spelling from the title's `open-questions.json`, `glossary.json` or `questions.json`. If no bank spells the name, add your spelling to `.scratch/anime-daily/notes/mixed.md`.
3. Put each answer's canonical name under its title in `sources`, with the URL from the page's `URL:` line.
4. Run `bun scripts/quiz-sources.ts check mixed`.
   - The script looks for each answer's page in its own title's folder, `tmp/<title>/`.
   - It requires one name of the answer in that page's text.
5. Ship only when the check prints `mixed: N/N`.
6. Run `bun scripts/quiz-sources.ts rarity mixed`. The command ranks each question's answers by the share of their own title's saved pages that mention them, because the title folders differ in size. Set the final rarity yourself.
7. Run `bun test src/games/daily`. `mixedIssues` must return nothing. Its rules are the rules of a title's open question, plus these:
   - Every answer has exactly one page in `sources`, and `sources` has no other names.
   - Every title id in `sources` is in `ANIME_DAILY_TITLES`.
   - The answers come from 2 titles or more.

The reveal list tags each answer of a mixed question with its title, and an SR, SSR or UR card names the answer's title.

## Limits

- `scripts/quiz-sources.ts` checks that a quote is on its page, not that the page backs the answer. A reviewer still reads the question against the quote.
- The open-question check finds a name on the page, not a statement that the answer fits the question. For a mixed question, the name is on the character's own page, so the check proves only the page. `.scratch/anime-daily/notes/mixed.md` quotes each answer's page for the trait; a reviewer reads those quotes.
- For Naruto, Dragon Ball and Reborn, the source notes live outside the repo. Ask the user for them before you extend those banks.
- Thai move names are the weakest data. A name with no Thai edition behind it is a guess; flag it.
