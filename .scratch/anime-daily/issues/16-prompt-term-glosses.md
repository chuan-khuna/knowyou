# 16: Glosses for the terms in a daily question

**What to build:** the user asked that the words in a daily question show their glossary entry, as the quiz already does: under "บอกชื่อสมาชิกแสงอุษา 1 คน" the player sees แสงอุษา with its romaji, kanji, English and `aka` names. The daily finds the terms with the quiz's `termsIn` against the question's title glossary (mixed questions: every title's glossary), and shows them the way the quiz card does.

**Blocked by:** 14 (it is editing the same screen and module).

**Status:** ready-for-agent

Measured before this ticket: only 34 of 140 title prompts name a glossary term (Bleach 12, Haikyu!! 13, Kuroko 1, Naruto 2, Prince of Tennis 2, Reborn 2, Solo Leveling 2), because the group, school and technique names in the prompts (แสงอุษา, เอสปาด้า, เซย์ริน, วองโกเล่…) have no entries yet.

- [x] The daily's title entries carry the title's glossary without pulling in its quiz bank; report the route's JS size before and after. Measured from the static export: the route's own JS went from 330.6 KB (81.0 KB gzip) to 378.9 KB (98.2 KB gzip), and all of /rarest's JS from 951.8 KB (272.6 KB gzip) to 1000.4 KB (290.0 KB gzip). The growth is the seven glossaries; no quiz prompt is in the route's JS (0 of 30 sampled per title).
- [x] The quiz's orphan-gloss rule (`quizIssues`: every gloss names an option or a prompt term) also accepts a term named in the title's open questions, so a new entry for a daily-only term passes. `quizIssues(quiz, otherPrompts)`; each title's bank test passes its open questions.
- [x] A coverage command lists each title's prompts with the terms found and the prompts with none, so content work can be checked and rerun. `bun scripts/daily-terms.ts [<slug>|mixed ...]`. Before the glossary work: Bleach 12/20, Haikyu!! 13/20, Kuroko 1/20, Naruto 2/20, Prince of Tennis 2/20, Reborn 2/20, Solo Leveling 2/20, mixed 0/20; 34/160 in all.
- [ ] (Content, open: fanned out to the glossary agents.) Each title's glossary gains entries for the names its prompts use (groups, schools, teams, techniques, places), each from a saved page: romaji, kanji and English for Japanese, Revised Romanization and hangul for Korean, never guessed. Plain descriptive words (ผู้เล่น, ชมรม, สมาชิก) need none.
- [ ] (Content, open.) Coverage after: every prompt that names a proper noun shows its gloss; the coverage command's output is in the report.
- [x] Verified in the browser at 390 px: a question with a term shows its gloss; the reveal list shows the same. Bleach, seed 000001: หัวหน้าหน่วย (Taichō, 隊長, Captain) and หน่วยพิทักษ์ 13 หน่วย showed under question 1 and under its reveal block; questions naming no term showed no card. The Bleach quiz still shows its term cards.

## Comments

- Code done in 1634e17: title glossaries in the daily, the orphan-gloss rule, `scripts/daily-terms.ts`, and the term cards on the question and reveal. The two content criteria stay open for the glossary entries, which other agents write; rerun `bun scripts/daily-terms.ts` for the coverage after.
