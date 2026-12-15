# Documents

One bullet per document: `- Title — one-line summary`.

- [Anime Age engine design](anime-age-engine.md) — the engine contract, question facts schema and derivation model for the Anime Age game
- [Anime quiz: question format for research](anime-quiz-format.md) — the JSON shape, glossary, content rules, tiers and Thai spelling rules for an agent that researches questions for any anime quiz title, with notes per title (Prince of Tennis's scope and Thai name sheet)
- [Drawn effects](drawn-effects.md) — Sakuga VFX v2, vendored at a pinned commit with its MIT licence, the patches the vendor script applies, which byou controls are `sakuga-*` elements and which stay plain, driving them from React, the Thai sound words drawn from Playpen Sans Thai, how it loads, its colours from the tokens, and which moment draws which effect
- [Province engine design](province-engine.md) — the Province game's facts, question schema, engine, pick questions, maps from Natural Earth, and measured results
- [How to create a quiz](how-to-create-quiz.md) — how a new quiz title is researched from source pages, checked, built and shipped, with how each shipped title's data was collected, how to check a daily bank's open questions and propose their rarities, how to list which daily prompts name a glossary term, how to add a title to the daily, and how to write the daily's mixed questions
- [Quiz](quiz.md) — the shared quiz module and screen, the question shape, play length and the reveal switch, how a play is drawn, the time limit, prompt terms, each title's score bands, the saved play, and how to add a title or a question
- [Shared play screen](play-screen.md) — how the shared play screen runs a play, how a play is saved and restored across a refresh, and the reset button
- [Theme switch](theme.md) — light and dark through `light-dark()` tokens, the stored choice, the no-flash head script, and where the switch shows
- [UI sound](sound.md) — the uisfx sounds, the pack, which moment plays which cue, the mute switch, and the licence
- [University engine design](university-engine.md) — the University game's facts, lean question schema, engine, pick questions, and measured results
- [Styles](styles.md) — where the CSS lives in src/styles, the load order, why an override sits after its base rule, and how the daily's title cards sit cracked and muted until a pick mends them
