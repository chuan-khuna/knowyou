# 16: Glosses for the terms in a daily question

**What to build:** the user asked that the words in a daily question show their glossary entry, as the quiz already does: under "บอกชื่อสมาชิกแสงอุษา 1 คน" the player sees แสงอุษา with its romaji, kanji, English and `aka` names. The daily finds the terms with the quiz's `termsIn` against the question's title glossary (mixed questions: every title's glossary), and shows them the way the quiz card does.

**Blocked by:** 14 (it is editing the same screen and module).

**Status:** ready-for-agent

Measured before this ticket: only 34 of 140 title prompts name a glossary term (Bleach 12, Haikyu!! 13, Kuroko 1, Naruto 2, Prince of Tennis 2, Reborn 2, Solo Leveling 2), because the group, school and technique names in the prompts (แสงอุษา, เอสปาด้า, เซย์ริน, วองโกเล่…) have no entries yet.

- [ ] The daily's title entries carry the title's glossary without pulling in its quiz bank; report the route's JS size before and after.
- [ ] The quiz's orphan-gloss rule (`quizIssues`: every gloss names an option or a prompt term) also accepts a term named in the title's open questions, so a new entry for a daily-only term passes.
- [ ] A coverage command lists each title's prompts with the terms found and the prompts with none, so content work can be checked and rerun.
- [ ] Each title's glossary gains entries for the names its prompts use (groups, schools, teams, techniques, places), each from a saved page: romaji, kanji and English for Japanese, Revised Romanization and hangul for Korean, never guessed. Plain descriptive words (ผู้เล่น, ชมรม, สมาชิก) need none.
- [ ] Coverage after: every prompt that names a proper noun shows its gloss; the coverage command's output is in the report.
- [ ] Verified in the browser at 390 px: a question with a term shows its gloss; the reveal list shows the same.
