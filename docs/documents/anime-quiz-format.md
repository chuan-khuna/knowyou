# Anime quiz: question format for research

A brief for an agent that researches questions for an anime quiz title, คุณรู้จัก <ชื่อเรื่อง> ดีแค่ไหน. It holds the rules every title shares. Return the questions as one JSON file in the shape below. A maintainer checks them and merges them into `src/games/<slug>/questions.json` and `glossary.json`. How a title is researched end to end is in [how-to-create-quiz.md](how-to-create-quiz.md). How the quiz runs is in [quiz.md](quiz.md).

## What the title gives you

Each title adds its own facts to these rules. Read them before you write a question:

- **Scope.** Which manga, seasons and films count, and the cut-off point. It is in the title's spec, `.scratch/<slug>/spec.md`, and in the title's line under "How to add a question" in [quiz.md](quiz.md).
- **Source.** The title's main wiki, with Wikipedia as the second choice. When the maintainer gives you saved pages in `tmp/<slug>/`, use those pages and nothing else.
- **Thai name sheet.** The Thai spelling of each name, from the edition Thai fans read. It is beside the saved pages, in the spec, or under [Title notes](#title-notes).
- **The bank so far.** `src/games/<slug>/questions.json` and `glossary.json`, when the title already has them. They are the source of truth for existing ids and glossary labels. If you can't read the repository, ask the maintainer for the list.

## How the quiz uses a question

- The player picks how many questions to play, from 5 to the whole bank; 20 is the default. The count is dealt evenly over the tiers, easy first.
- Each question shows a Thai prompt and four options: the answer and three decoys, shuffled.
- With the เฉลยทุกข้อ switch on, each answer shows right or wrong, the right answer and the `note` at once. With it off, nothing shows until the end. Either way the result lists every question with its right answer, the player's answer, and the `note` if there is one.
- If an option, or a term the prompt names, is a Japanese or Korean name, or a Thai translation of one, the screen shows its original and English names under it. That data comes from the glossary.

## Output file

Return one JSON object with two keys: `questions` and `glossary`. This example is from the Prince of Tennis bank:

```json
{
  "questions": [
    {
      "id": "fuji-tsubame-gaeshi",
      "tier": "hard",
      "prompt": "เคาน์เตอร์ของฟูจิที่ทำให้ลูกกลิ้งไปกับพื้นโดยไม่เด้ง ชื่ออะไร?",
      "answer": "นางแอ่นหวนกลับ",
      "decoys": ["พิฆาตหมีสีน้ำตาล", "ปลาวาฬเผือก", "ตบแมลงเม่า"],
      "note": "สึบาเมะ กาเอชิ เคาน์เตอร์แรกของทริปเปิลเคาน์เตอร์",
      "source": "https://princeoftennis.fandom.com/wiki/Triple_Counters",
      "evidence": "Tsubame Gaeshi ... the ball rolls along the ground without bouncing."
    }
  ],
  "glossary": {
    "นางแอ่นหวนกลับ": { "romaji": "Tsubame Gaeshi", "kanji": "燕返し", "english": "Swallow Return" }
  }
}
```

### Question fields

| Field | Required | Rule |
| --- | --- | --- |
| `id` | yes | Lowercase kebab-case, `[a-z0-9-]`, about 2 to 4 words: `<who or what>-<topic>`, such as `kaido-snake`. Must not match an id in the bank. A saved play names its questions by id, so an id is never renamed or reused. |
| `tier` | yes | `easy`, `medium`, `hard` or `very-hard`. See [Tiers](#tiers). |
| `prompt` | yes | Thai. One question, ending with `?`. |
| `answer` | yes | Thai. The right option's exact label. |
| `decoys` | yes | Exactly 3 Thai labels. All four options must be different after trimming spaces. |
| `note` | no | Thai. One line shown with the answer. Leave the field out instead of writing an empty string. |
| `source` | yes | An `https://` page that confirms the answer: the title's main wiki first, then Wikipedia. With saved pages, use the URL on the page file's first line, exactly as written. |
| `evidence` | yes | A short quote from `source`, in the page's own language, that confirms the answer. It stays in the bank for review; the quiz never shows it. |

### Glossary entries

`glossary` is an object keyed by the exact Thai label. Add one entry when an option (answer or decoy), or a move or term the prompt names, is a Japanese or Korean name, or a Thai translation of one. A Japanese entry:

```json
"อาณาจักรน้ำแข็ง": { "romaji": "Kōri no Sekai", "kanji": "氷の世界", "english": "Ice World" }
```

A Korean entry, from Solo Leveling:

```json
"กิลด์อาจิน": { "romanization": "Ajin", "hangul": "아진", "english": "Ahjin Guild" }
```

| Field | Rule |
| --- | --- |
| key | The exact Thai label, character for character. One entry covers that label in every question: as an answer, as a decoy, or named inside a prompt. |
| `romaji` | Japanese only. Hepburn romanisation, with macrons (`Kōri no Sekai`, `Hadōkyū`). |
| `kanji` | Japanese only. The original Japanese, as the series writes it (kanji, kana or both). |
| `romanization` | Korean only. Revised Romanization. |
| `hangul` | Korean only. Give a Korean entry only where a page gives the hangul; never guess it. |
| `english` | The English name the wiki uses. |
| `aka` | Optional. Other Thai names fans know the same thing by, such as a TV dub's name. Add one only with a page that shows the name in use. |

- Do not repeat an entry that is already in the title's `glossary.json`. Reuse its label as written.
- Do not add an entry for a label that no question uses.
- Do not add entries for character names or plain English names (ทวิสต์เสิร์ฟ, ดั้งค์สแมช). The title's notes say whether its groups, such as schools or guilds, get entries.

## Content rules

1. **Scope.** Use only what the title's scope allows. Name the manga in the prompt when an event is manga-only.
2. **Topics.** Ask about named moves and techniques, groups (teams, schools, squads, guilds), places, roles, nicknames, and story events (who fought whom, who won, what happened).
3. **Not allowed.** Birthdays, heights, numbers, scores, and personal trivia such as family, pets, hobbies and food. A title's spec may allow a few numbers the story turns on, such as Haikyu!!'s jersey #10.
4. **One right answer.** The source must confirm the answer. If the manga and anime differ, use a question where they agree, or say which one in the prompt.
5. **No give-aways.** A prompt or note must not name the answer to another question in the bank or in your file. For example, do not name an opponent in a note when another question asks who that opponent was.
6. **No near-duplicates.** Do not ask a fact that an existing question already asks in other words.
7. **Plausible decoys.** Each decoy must be the same kind of thing as the answer: a character for a character, a group for a group, a move for a move. A decoy must be clearly wrong by the source. Do not use a decoy that is also true; for example, do not list a character as a decoy for "who used move X" if that character also used X.
8. **Negative questions.** "ใครไม่ได้อยู่โรงเรียนริคไค?" is allowed. Put the reason in `note` (`ชิชิโดะอยู่เฮียวเท`).
9. **Only what the text confirms.** With saved pages, do not write a question the pages cannot confirm, even one you are sure of. Copy each `evidence` quote from the page file character for character: `bun scripts/quiz-sources.ts check <slug>` searches for it. A page saved as markdown keeps link and emphasis marks, so quote a stretch of plain words between them.

## Tiers

The bank needs at least 15 questions per tier. Aim for a balanced spread; [how-to-create-quiz.md](how-to-create-quiz.md) gives the shipped banks' spreads.

| Tier | Thai label | Who can answer |
| --- | --- | --- |
| `easy` | ง่าย | Anyone who watched the first season |
| `medium` | ปานกลาง | A fan who finished the anime |
| `hard` | ยาก | A fan who remembers match or episode details |
| `very-hard` | ยากมาก | A close reader of the manga |

## Thai spelling

1. Use the title's Thai name sheet.
2. For a name the sheet doesn't have, use the spelling the bank already uses.
3. For a name that neither has, use the spelling of the Thai edition, or else the one most Thai fans use. Keep it the same in every question, and list it in your hand-over as unconfirmed.
4. Write a Japanese name family name first, then given name, with a space, unless the title's notes say otherwise.
5. For a technique, use the Thai translation fans know (นางแอ่นหวนกลับ) or a Thai transliteration (คามาอิทาจิ). An English-named move keeps its English sound in Thai script (ทวิสต์เสิร์ฟ). Add the glossary entry either way when the move has a Japanese or Korean name.

## Before you hand it over

1. Check that the file is valid JSON.
2. Check that every `id` is new and appears once.
3. Check that every question has 3 decoys and 4 distinct options.
4. Confirm that each `evidence` quote is on its `source` page. With saved pages, run `bun scripts/quiz-sources.ts check <slug>` on your file's questions.
5. Check that every Japanese or Korean label has a glossary entry, and that every glossary key is an option in a question or a term a prompt names.
6. Check that every glossary entry has `english` and one complete pair: `romaji` and `kanji`, or `romanization` and `hangul`.
7. Read every prompt and note again, and remove any name that answers another question.
8. List every spelling and every fact you could not confirm from a page.

## Importing (for the maintainer)

1. Append each question, `evidence` included, to the array in `src/games/<slug>/questions.json`.
2. Add each glossary entry to the object in `glossary.json`.
3. Bring names and move labels to the title's Thai name sheet.
4. Check rules 5 and 6 against the whole bank, not only the new file: a new prompt or note can answer an old question, and the other way round.
5. Run `bun scripts/quiz-sources.ts check <slug>`. Ship only when it prints N/N.
6. Run `bun test src/games/<slug>`. It fails on a wrong shape, a repeated id, a gloss no option or prompt uses, or a tier under 15.
7. Write the agent's unconfirmed spellings and facts under `## Assumptions` in the title's spec.

## Title notes

What a title adds to the rules above when its spec doesn't hold it.

### Prince of Tennis

The title has no spec. Its bank is `src/games/prince-of-tennis/`.

**Scope.** The manga, the TV anime and the National Tournament OVAs, up to the end of the National Tournament. Do not use *New Prince of Tennis*, the U-17 camp, films, musicals or games. Ask only about moves and special moves, schools, team roles, pairs, nicknames, and story events (who played whom, who won, what happened in a match). Schools get no glossary entry.

**Tier examples.**

| Tier | Examples in the bank |
| --- | --- |
| `easy` | Ryoma's school, Seigaku's captain, the Golden Pair, Momo's Dunk Smash |
| `medium` | Rikkai's Big Three, Akutsu quits tennis, Inui's data tennis, Tezuka's Zone |
| `hard` | Fuji's triple counters by name, Muga no Kyōchi, the Kanto final pairings |
| `very-hard` | The three Muga gates, Shiraishi's Entaku Shot, why Hyotei went to the Nationals (manga and OVAs) |

**Thai name sheet.**

**Schools.** เซชุน (เซงาคุ), เฮียวเท, ริคไค, ฟุโดมิเนะ, ยามาบุกิ, เซนต์รูดอล์ฟ, รคคาคุ, ชิเทนโฮจิ, ฮิงะ, ชิชิงาคุ

**Seigaku.** เอจิเซ็น เรียวมะ, เทะสึกะ คุนิมิสึ, โออิชิ ชูอิจิโร่, ฟูจิ ชูสึเกะ, คิคุมารุ เอจิ, อินูอิ ซาดาฮารุ, คาวามูระ ทาคาชิ, โมโมชิโระ ทาเคชิ, ไคโด คาโอรุ, ริวซากิ ซูมิเระ (coach)

**Hyotei.** อาโตเบะ เคย์โกะ, คาบาจิ มุเนฮิโระ, โอชิทาริ ยูชิ, มุคาฮิ งาคุโตะ, ชิชิโดะ เรียว, โอโทริ โชทาโร่, ฮิโยชิ วาคาชิ, อาคุตางาวะ จิโร่, ซาคากิ ทาโร่ (coach)

**Rikkai.** ยูคิมูระ เซอิจิ, ซานาดะ เก็นอิจิโร่, ยานางิ เร็นจิ, นิโอ มาซาฮารุ, ยางิว ฮิโรชิ, มารุอิ บุนตะ, แจ็คคัล คุวาฮาระ, คิริฮาระ อาคายะ

**Others.** ทาจิบานะ คิปเป, คามิโอะ อากิระ, อิบุ ชินจิ, อิชิดะ เท็ตสึ, ฟูจิ ยูตะ, มิสึกิ ฮาจิเมะ, อาคุสึ จิน, เซนโงคุ คิโยสุมิ, ชิราอิชิ คุราโนะสุเกะ, โทยามะ คินทาโร่, โอชิทาริ เคนยะ, จิโทเสะ เซ็นริ, อิชิดะ งิน, วาตานาเบะ โอซามุ, คิเทะ เอชิโร่, คาอิ ยูจิโร่, ฮิราโคบะ ริน, ทานิชิ เคย์

**Pairs.** Join two players with `กับ`: `นิโอ มาซาฮารุ กับ ยางิว ฮิโรชิ`. The Ōishi–Kikumaru pair is คู่ทองคำ, not โกลเด้นแพร์.

**Terms.** สเน็ค (บูมเมอแรงสเน็ค), ทันฮอยเซอร์เสิร์ฟ, นัคเคิลเสิร์ฟ, เสิร์ฟล่องหน, เทนนิสข้อมูล (not ดาต้าเทนนิส), อินไซต์.

**Technique names.** นางแอ่นหวนกลับ, อาณาจักรน้ำแข็ง, ลูกถล่มปฐพี, ท่าย่นระยะทาง, เทพบังตา, จั๊กจั่นลอกคราบ (Thai translations); คามาอิทาจิ (transliteration); ทวิสต์เสิร์ฟ, ดั้งค์สแมช, เลเซอร์บีม (English-named).
