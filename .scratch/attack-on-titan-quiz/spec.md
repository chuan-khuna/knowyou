# Spec: Attack on Titan quiz

Status: ready-for-agent

Terms follow `GLOSSARY.md`. The quiz module and screen are in `docs/documents/quiz.md`, the data method in `docs/documents/how-to-create-quiz.md`, and the question rules in `docs/documents/anime-quiz-format.md`. The Haikyu!! title (`.scratch/haikyu-quiz/spec.md`, `src/games/haikyu/`) is the model.

## Problem Statement

Attack on Titan fans have no quiz. The series is a finished manga with named Titans, military branches, walls and districts, gear and a long chain of reveals, which give clear facts with same-kind decoys.

## Solution

A new title, คุณรู้จัก Attack on Titan ดีแค่ไหน at `/attack-on-titan`, listed under ควิซ on the home page, with at least 150 researched questions over the four tiers and glosses for the Japanese names and Thai translations its options and prompts use.

## User Stories

1. As an Attack on Titan fan, I want a quiz with a fan title, so that I can test how well I know the series.
2. As a fan who watched only the first season, I want the easy tier to cover what that season shows, so that I can still score.
3. As a fan who finished the anime, I want medium and hard questions on the basement, Marley, the Rumbling and the Nine Titans, so that finishing the story pays off.
4. As a manga reader, I want very hard questions on chapter details and the volume 34 extra pages, so that close reading pays off.
5. As a player, I want a Titan, branch or term option to show its Japanese and English names, so that I recognise it whichever name I know.
6. As a player, I want every right answer backed by a wiki page, so that the เฉลย is trustworthy.
7. As a player who has not finished the series, I want the intro to warn that the quiz spoils the whole story, so that I can choose to stop.

## Implementation Decisions

- **Module.** `src/games/attack-on-titan/`, built like Haikyu!!: `questions.json`, `glossary.json`, `bands.ts`, `index.ts`, `bank.test.ts`, `boundaries.test.ts`. Route `src/app/attack-on-titan/`, listed in `QUIZZES` in href order. Untimed, like the other anime titles.
- **Scope** (decided in chat, 2026-12-15). The whole manga, chapters 1–139, with the volume 34 extra pages, plus the TV anime (all four seasons, *The Final Season* and its two *Final Chapters* specials) where it adapts the manga. Where the anime changes the manga, the manga wins.
- **Tiers.**

  | Tier | Who can answer |
  | --- | --- |
  | `easy` | Anyone who watched the first anime season |
  | `medium` | A fan who finished the anime |
  | `hard` | A fan who remembers episode and battle details |
  | `very-hard` | A close reader of the manga |

- **Source.** Each question cites a `https://attackontitan.fandom.com/wiki/...` page, saved as plain text under `tmp/attack-on-titan/`, and quotes it in `evidence`. The wiki's main pages follow the manga and Kodansha's English names; its `(Anime)` pages are not used. Wikipedia is the second choice.
- **Bands**, as soldier ranks:

  | Score | Title | Line |
  | --- | --- | --- |
  | 0–4 | ชาวบ้านในกำแพง | ยังไม่เคยมองข้ามกำแพงออกไปเลย ลองย้อนดูตั้งแต่ตอนแรกอีกครั้งนะ |
  | 5–8 | ทหารฝึกหัดรุ่น 104 | ผ่านการฝึกมาแล้ว แต่ยังต้องหัดบินระหว่างหลังคาอีกเยอะ |
  | 9–12 | ทหารหน่วยสำรวจ | กล้าออกไปนอกกำแพงแล้ว พร้อมถวายดวงใจเพื่อมวลมนุษยชาติ |
  | 13–16 | หน่วยลีไว | ฝีมือระดับนี้ หัวหน้าลีไวเลือกคุณเข้าหน่วยแน่นอน |
  | 17–20 | ทหารที่แข็งแกร่งที่สุดของมนุษยชาติ | คุณรู้ความลับทุกอย่างตั้งแต่กำแพงจนถึงห้องใต้ดิน ไม่มีไททันตัวไหนรอดไปได้ |

## Assumptions

Taken without a grilling round; veto here.

- **Out of scope.** The OADs and OVAs (*Ilse's Notebook*, *No Regrets*, *Lost Girls*, the Junior High and Chibi Theater shorts), the spin-off manga (*Before the Fall*, *No Regrets*, *Lost Girls*, *Junior High*, *Spoof on Titan*, *The Harsh Mistress of the City*, *Garrison Girl*), the light novels, the live-action films, the recap films, *The Last Attack*, the games and the stage plays.
- **Topics.** As the other titles: the Nine Titans and who held them, Titan kinds, military branches and squads, walls, districts and countries, gear and weapons, nicknames and titles, and story events. No ages, heights, birthdays, Titan heights in metres, kill counts, dates or personal trivia.
- **Route slug** `attack-on-titan`, title คุณรู้จัก Attack on Titan ดีแค่ไหน, keeping the English series name as the other anime titles do. Home page blurb: จงถวายดวงใจ แล้วดูว่าเจ้าคือทหารระดับใด.
- **Spoiler line.** The intro carries one line saying the quiz covers the whole story to the last chapter.
- **Thai spellings** follow Thai Wikipedia's ผ่าพิภพไททัน article where it writes the name (its character, Titan and group headings), which names Vibulkij (วิบูลย์กิจ) as the Thai publisher. No Vibulkij volume or listing was checked. Every other name is a house spelling, listed in `tmp/attack-on-titan/_names.md` and below once drafting ends.
- **Glosses** cover the Nine Titans, Titan kinds, the branches and squads, gear, and story terms that are Japanese names or Thai translations of them, with the kanji the wiki gives. Character names need no entry.

## Testing Decisions

`bun test src/games/attack-on-titan` (shape, ids, glosses, tier counts, bands; `quizIssues` empty), `bun scripts/quiz-sources.ts check attack-on-titan` printing N/N, then `bun run typecheck` and `bun run build`. Play one round at `/attack-on-titan` in `bun run dev`.

## Out of Scope

New quiz features; any change to other titles' banks; adding the title to the daily.
