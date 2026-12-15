# Sakuga components

Status: ready-for-agent

## Problem Statement

byou draws its anime reactions with its own fork of the Sakuga VFX v1 core (`src/lib/anime-fx/`). Upstream has since shipped Sakuga VFX v2: 31 drop-in custom elements, a larger effects core, and a `registerWords` hook that lets a page bring its own sound words. The user saw the v2 gallery and decided on 2026-12-15, "สลับทั้งหมด": switch everything. Every byou control that has a Sakuga counterpart should become that `sakuga-*` element, and the fork should go, so that one effects canvas remains and byou follows upstream instead of a private copy.

After the first round, which kept four controls plain, the user decided on 2026-12-15, in four lines:

- "switch -> use their switch"
- "จำนวนข้อ custom -> Kinetic Stepper"
- "ผลลัพธ์อยากให้ landing แบบ Ground-Slam Dialog"
- "คะแนน -> Overdrive Tachometer Dial"

So every switch becomes upstream's toggle as it is drawn, the custom count becomes `sakuga-stepper`, a result lands like upstream's Ground-Slam Dialog, and a score out of a total shows on `sakuga-dial`. The copy chip, the progress bars, the inputs and the select stay plain. Where an element needs to say Thai or follow byou's rules, the vendor script patches it.

The earlier spec (`.scratch/anime-components/spec.md`) forked v1 for three reasons. It wanted Thai words, a palette from the page's tokens, and no custom elements. v2 removes the first two reasons: `registerWords` takes byou's words, and the `--sk-*` variables and the mutable `SakugaFX.P` take byou's colours. This switch drops the third reason on purpose. It keeps every player-facing goal of the earlier work.

## Solution

byou vendors the Sakuga VFX v2 core and the components it uses, from a pinned upstream commit, with a script a reviewer can rerun. One client-only module loads them once after hydration. It registers byou's Thai words over every upstream word key, sets the effects palette from the page's tokens in both themes, and exports typed helpers. Push buttons become `<sakuga-button>`, the count presets become `<sakuga-radio>`, every switch becomes `<sakuga-toggle>`, the custom count becomes `<sakuga-stepper>`, and a result's score becomes a read-only `<sakuga-dial>`. Every result's card lands with the Ground-Slam Dialog's choreography, drawn with the core. A control whose Sakuga counterpart would break a player-facing goal stays a plain element and fires its moment through `window.SakugaFX`. The fork is deleted.

### The mapping

A Sakuga element replaces a byou control when it can do that control's whole job. It must show Thai text, keep the role and state a screen reader hears, work from the keyboard, take its current value from React, and fit a 390px phone. byou cannot change what sits inside an element's shadow root without patching upstream. The first round kept a control plain when any of these failed in there. The second round patches the vendored source where the user picked an element: each patch is generic and driven by an attribute, and is listed under Implementation Decisions.

| byou control | Where | Sakuga element | Notes |
| --- | --- | --- | --- |
| Answer option | quiz, every game | `sakuga-button variant="secondary"` | Light: a squash and three ticks. The answer that ends a play calls the element's `impact()`, the full hit with ปัง!. |
| เริ่มเลย | quiz, games, daily | `sakuga-button` (primary) | The hit: burst, clouds, ปัง!. |
| เล่นอีกครั้ง | quiz and game results (`PlayAgainBar`), daily result | `sakuga-button` (primary) | The hit with ปัง!. |
| ดูคะแนน, ดูผล | quiz reveal, daily | `sakuga-button` (primary) | This press ends the play, so it hits with ปัง!. |
| ข้อต่อไป | quiz reveal, daily | `sakuga-button variant="secondary"`, primary look | Light, because a reveal play presses it up to 45 times. |
| ส่ง | daily answer field | `sakuga-button variant="secondary"`, primary look | Light: a play sends many guesses. A click handler, not `type="submit"`: the element's submit works only once it is defined. |
| ข้ามข้อนี้ | daily | `sakuga-button variant="secondary"`, text look | On the last question it ends the play, so it hits. It sits too near the edge for `impact()`'s ปัง!, so the same kind of hit is drawn by byou with the word kept on screen. |
| Suggestion chip (หรือหมายถึง) | daily | `sakuga-button variant="secondary"`, chip look | |
| Dice (สุ่มรหัส) | quiz ขั้นสูง | `sakuga-button variant="secondary"` | The die still tumbles. |
| ถูก and ไม่ถูก | game results | `sakuga-button variant="secondary"` | ถูก keeps the primary look. |
| − and + of the real age | Anime Age result | `sakuga-button variant="secondary"`, round look | |
| Persona copy (dev only) | Anime Age result | `sakuga-button variant="secondary"` | |
| Reset (เริ่มใหม่) | top strip | `sakuga-button variant="secondary"`, icon look | Its name comes from slotted screen-reader text. |
| Count presets (20 ข้อ, 30 ข้อ, ขั้นสูง) and the daily's presets | intros | `sakuga-radio` | Real radio inputs, arrow keys, a `value` React can set. The picked preset shows a filled dot, not an ink pill: an element's checked row can't be styled from outside. |
| `AnimeSwitch` (เฉลยทุกข้อ) | quiz intro | `sakuga-toggle` (2026-12-15) | As upstream draws it: 43 painted frames, upstream's purple and the painted カチッ!, the one accepted exception to "no katakana" and "byou's colours". Role `switch`, `aria-checked`, named by a `label` attribute. Shown at 0.46 size. |
| Theme switch | top strip | `sakuga-toggle` (2026-12-15) | Named โหมดมืด, after a moon icon. The sun and moon knob goes; the circle reveal stays, grown from the switch. |
| Sound switch, reveal eye | top strip | `sakuga-toggle` (2026-12-15) | Named เสียง and เฉลยทุกข้อ, each after its icon. `role="switch"` and `aria-checked` replace `aria-pressed`. |
| Seed chip (copy) | top strip, results | none: `sakuga-copy` fails | Its shadow root shows English ("Copied!", aria-label "Copy …"). It is at least 248px wide, and on a failed copy it doesn't select the code. |
| `QuestionTimer` | daily, timed quizzes | none: `sakuga-progress` fails | It shows a percentage where the seconds were. On every question it throws a word that stays 2.9 s, and it trails a cloud the whole time. It needs about 180px of height. The bar's role is progressbar, not timer. |
| Confidence meter, progress chip | games, quiz top strip | none: `sakuga-progress` fails | As above, and the chip has no room for it. |
| Count field and its − and + | quiz ขั้นสูง | `sakuga-stepper` (2026-12-15) | It replaces the typing field and both buttons. 5 to the bank's size (169 for Kuroko). Named จำนวนข้อ, caps ลดจำนวนข้อ and เพิ่มจำนวนข้อ, by patched attributes. Patched keys and hold-to-repeat make a count over 100 reachable. Upstream's padding stays: 5 shows as 05. |
| Result card (the landing) | every result | none: the Ground-Slam Dialog's `open()`, drawn with the core (2026-12-15) | The result stays a page, so `sakuga-dialog` (a backdrop, a focus trap, its own buttons, no slot) is not vendored. Its drop, slam, smear, smoke and cubes play on byou's gold card. |
| Score out of a total | quiz result, daily result | `sakuga-dial`, read-only (2026-12-15) | A `meter` named คะแนน 7 จาก 20, value text and readout 7/20. The guessing games have no score, so no dial. |
| Seed code field, daily answer field | quiz ขั้นสูง, daily | none: `sakuga-input` fails | Enter can't submit the outside form from a shadow input. It can't pass `autocorrect`, `autocapitalize`, `spellcheck` or `enterkeyhint`, so a phone would autocorrect romaji names. |
| Province and university select | game results | none: `sakuga-select` fails | It lists all 77 provinces in one cascade with no type-ahead. The visible `<label>` can't name its button. |
| Daily title cards | daily intro | none | The cracked card is the control's look. A checkbox would lose it. |
| เลือกทั้งหมด, ไม่เลือกเลย, ดูทั้งหมด | daily | none | They carry `aria-disabled` or `aria-expanded`, which can't reach a `sakuga-button`'s inner button. |
| Mock ads, game cards | everywhere | none | An ad is an `aside`, and a game card is a link. |

### Moments

The moments keep their feel:

- An answer press stays light, because a play has 20 to 45 answers.
- The press that ends a play hits hard with ปัง!. With the reveal off, that is the last answer. With the reveal on, it is ดูคะแนน. In a game, it is the answer that finishes. In the daily, it is ดูผล, or ข้ามข้อนี้ on the last question.
- A result's card lands like the Ground-Slam Dialog: hidden until the ending press's ปัง! is half gone, a drop with a smear and ฟิ้ว, then a slam with smoke, crater bolts, cubes and ตึ้ง!!. A result restored after a refresh, or under reduced motion, does not land.
- A score's needle sweeps up from zero after the slam, with the dial's own escalation, and rests after 1 s.
- A switch plays its painted flip. A step of the count rolls the number.
- Mock ads, the seed copy, a preset pick, and the daily's title cards keep their effects. They are drawn through `SakugaFX`.
- No effect depends on whether an answer was right.
- With reduced motion, the core draws nothing, the buttons don't squash, and every behaviour stays.
- Number keys and Enter press the same button a tap would, so the reaction is the same.
- The canvas is `aria-hidden`.
- Nothing scrolls sideways on a phone.

## User Stories

1. As a player, I want the answer button I press to squash and throw a few ticks, so that my answer feels taken.
2. As a player answering 20 to 45 questions, I want that reaction to stay small, so that it never tires me or hides the next question.
3. As a player, I want the press that ends my play to hit with a burst and ปัง!, so that finishing feels like a hit.
4. As a player, I want the result to slam down with ตึ้ง!!, so that the result feels revealed.
5. As a player, I want เริ่มเลย and เล่นอีกครั้ง to burst with ปัง!, so that starting feels like a hit.
6. As a player, I want ข้อต่อไป and ส่ง to react lightly, so that a long reveal play or many guesses stay calm.
7. As a Thai player, I want every sound word in Thai and no katakana, so that the words read as words. The switches' painted カチッ! is the one exception, chosen by the user.
8. As a player in dark mode, I want the controls and the effects in the dark theme's colours, so that nothing glares or vanishes.
9. As a player who switches theme mid-play, I want the next effect drawn in the new theme, so that the colours always match the page.
10. As a player who asked for reduced motion, I want no effects and no squashes, and every answer and setting to work the same.
11. As a keyboard player, I want number keys and Enter to show the same reaction as a tap.
12. As a keyboard player, I want Tab, Space and Enter to work on every new control, so that nothing becomes mouse-only.
13. As a screen-reader player, I want every control to keep its name, role and state, and the effects to stay silent.
14. As a player on a phone, I want no sideways scroll and no control wider than the screen.
15. As a player, I want no effect to signal whether an answer was right.
16. As a player, I want the presets to stay one tap each, with the picked one obvious.
17. As a player, I want the mock ads, the seed copy and the daily's cards to react as they did.
18. As a player on a slow phone, I want the page to look right before the effects load, so that the buttons don't flash unstyled.
19. As a developer, I want one client-only module that loads Sakuga, so that the server never touches `window` and every caller uses typed helpers.
20. As a developer, I want each `sakuga-*` element typed in JSX, so that a wrong attribute fails the typecheck.
21. As a developer, I want a script that vendors the pinned commit and records it, so that a reviewer can rerun it and get the same bytes.
22. As a developer, I want a test that fails when a vendored component uses a word key byou has no Thai word for, so that no katakana slot ever ships empty or foreign.
23. As a developer, I want the `--sk-*` variables mapped to byou's tokens in CSS, so that a new token or theme needs no JavaScript change.
24. As a developer, I want the MIT notice and the footer credit kept, so that the licence is met.
25. As a player choosing a long play, I want to reach any count up to the bank's size without 160 taps, so that ขั้นสูง is usable without typing.
26. As a player, I want my score as a needle and as text, so that I see it at a glance and a screen reader hears it.
27. As a developer, I want every change to upstream's source to be a named, anchored patch in the vendor script that fails loudly when upstream moves, so that a re-vendor never silently drops one.

## Implementation Decisions

- **Vendoring.** A script fetches the upstream files at a pinned commit and writes one bundle. The bundle holds the core once, then the button, radio, toggle, stepper and dial components with their stamped core copies removed, and the MIT notice with the commit in its header. Each upstream file carries a whole copy of the core: stripped, the bundle is about 177 KB instead of 1.3 MB. The toggle's sprite sheet, about 460 KB of base64 inlined in `toggle.js`, is written out as `public/sakuga/toggle-frames.webp` (338 KB), and the bundle points at that URL. The script empties upstream's katakana `WORDS` table, so no katakana ships even before byou's words are registered, and makes `hollow()` fill with the palette's fill instead of white, so a hollow word follows the theme. It refuses a commit younger than 7 days unless told otherwise; the override is printed when the script runs, not written to the header, so the output depends only on the commit. It has a check mode that fails when the bundle or the sheet is out of date.
- **Patches.** Every other change to upstream's source is an entry in the script's `PATCHES`: a reason and a list of exact find-and-replace edits. Each find must occur exactly once, or the script stops with the file, the count and the reason. The script's header and the bundle's header list them all:
  - core: a hollow word fills with the palette's fill; `afterimageRoll`'s ghosts draw in the palette's deep shade with stepped opacity, so they show in the dark theme.
  - stepper: `label` names the spinbutton; `decrease-label` and `increase-label` name the caps (default Decrease and Increase); `min` and `max` can be set as properties; a value set before set-up is kept and clamped; Page Up and Page Down step by 10, Home and End go to the ends; a step of any size is drawn as a step of one; a held cap repeats (420 ms, then faster to every 40 ms); a cap's hover follows the palette.
  - dial: `readonly` drops the presets and the drag, and makes the gauge a `meter` with no tab stop; `label` names it; `readout` replaces its tag and is its value text; the readout is a part; a value set before set-up places the needle there; `still`, and reduced motion, throw no effects and no heat, and reduced motion snaps the needle; its smear, ghost and hover colours follow the palette.
- **The pin.** v2 landed on 2026-12-10. On 2026-12-15 no v2 commit is 7 days old, and v1 has no `registerWords`, so v1 can't take Thai words. The pin is `44754e0`, the commit that added v2. The later commit `7528b25` changes only the gallery page, so the vendored files are the same at both. The script is run with its override. The pin turns 7 days old on 2026-12-17. From then on, a plain rerun passes and must give the same bytes.
- **One boundary.** One client-only module under `src/lib/sakuga/` loads the bundle with a dynamic import, from a client component mounted in the root layout, after hydration. It never runs on the server. Once the bundle is loaded, it does four things in order: registers the Thai words, syncs the palette, sets the word size, and resolves a ready promise. Every moment helper waits on that promise. The helpers are `press`, `hit`, `resultLanding` and the plain controls' moments.
- **Words.** byou's Thai words stay in the generated words module, which `scripts/fx-words.py` now writes under `src/lib/sakuga/`. The boundary registers each byou word under its own id. It also registers each upstream key a vendored component uses to a Thai word: `don` → ปัง!, `pon` and `kacha` → ป๊อก, `buon` and `dododo` → ครืน…, `byun` → ฟิ้ว. The landing draws ฟิ้ว for upstream's `hyun` and ตึ้ง!! for `zudon` by byou's ids. No new lettering. The words are registered after every vendored file has run, because each extra component file calls `registerWords` with its own words when it loads.
- **Word size.** Upstream's words are sized for a desktop gallery: ปัง! on a button is 176px wide. The boundary sets `tune.sfxSize` once, so the words land near the sizes byou used before (`pang` about 80 to 100px on a phone).
- **Palette.** Upstream reads one global palette, `SakugaFX.P`, every frame. CSS custom properties define byou's effects palette from the tokens, and the boundary resolves them to colour strings through a hidden probe. It does so on load, and again on every change to `data-theme` or to the device's colour scheme. Solid words are the line colour edged in the card colour, and hollow words are the reverse. The `--sk-*` variables are set on `:root` from byou's tokens, outside any cascade layer, so they beat upstream's zero-specificity defaults.
- **Per-element tones go.** Upstream's effects read the palette while they draw, so two effects can't have two tones. The mock ads' own tones, the seed chip's mint and the top strip's gold no longer tint their effects. Everything draws in the one palette.
- **Styling the elements.** A host class picks a look (`sk-option`, `sk-primary`, `sk-text`, `sk-chip`, `sk-step`, `sk-round`, `sk-icon`). Each look sets `--sk-*` variables for colour and layout variables for shape. Colours reach the inner button only through the variables, so upstream's one-frame impact inversion still shows. Layout goes through `::part(button)`. Before the element is defined, the host draws the same look from the same variables (`:not(:defined)`), so the server render looks right.
- **Keys.** A key press finds the button and clicks the button inside its shadow root. The element runs its own reaction, and the click reaches React's handler as a tap would. Before the element is defined, the host itself is clicked.
- **The ending press.** When an answer finishes a play, the play logic calls `hit(button)`. That calls the element's `impact()` and arms the result landing for 1.5 s. A button whose centre is too near the screen's edge for `impact()`'s ปัง! gets the same kind of hit drawn through `SakugaFX`, with the word kept on screen.
- **The result landing.** `ResultCard`, the gold card at the top of every result, calls `resultLanding` before paint. Within 1.5 s of a finish and with motion allowed, the card hides for 1 s, until the ending press's ปัง! (1.05 s, shrinking from 0.89 s) is half gone. Then it plays the dialog's `open()` with the core's `Spring`, `smearTrail`, `groundSlamSmoke`, `yutaponCubes` and `sfx`: a 145 ms drop from 148px above as a narrow turned slab with its content hidden, then a slam flat on its bottom edge that springs back, its content showing 95 ms in. `afterLanding` settles 180 ms after the slam, and the score dial sweeps then.
- **The score dial.** `ScoreDial` reads at its first render whether the result is landing. If it is, the needle starts at zero, sweeps to 2 × score ÷ total once `afterLanding` settles, and gets `still` 1 s later, so its heat stops and nothing loops. Otherwise it starts in place with `still`.
- **What survives from the fork.** The knob keyframes (`knob.ts`) went with the second round, when the switches became `sakuga-toggle`. `place.ts`, which moved a word clear of text, goes. Upstream's elements put their words where they put them, and byou's own moments pick a spot that is clear by construction.
- **React 19.** React 19 sets a custom element's known properties (`value`, `disabled`) and passes other props as attributes. Checked in Chrome: `onChange` on `<sakuga-radio>` receives the element's own `change` event, and `disabled` reaches the inner button.
- **JSX types.** Each used element (`sakuga-button`, `sakuga-radio`, `sakuga-toggle`, `sakuga-stepper`, `sakuga-dial`) is declared in React's `JSX.IntrinsicElements` with its attributes.
- **No sideways scroll.** A button's back canvas reaches 200px past its edges. `html` and `body` already clip overflow on the x axis.

## Assumptions

- The mapping verdicts above. In the first round a control stayed plain when its Sakuga counterpart broke a player-facing goal inside its shadow root. The second round, on the user's four picks, patches the vendored source instead (Patches).
- v2 is pinned 5 days after its release, against the 7-day rule, because no older commit has `registerWords`. The script prints the override when run, and a rerun after 2026-12-17 needs no override.
- The vendored bundle includes `button`, `radio`, `toggle`, `stepper` and `dial` with the core. Other components come in when a control needs them. `sakuga-dialog` is not vendored: it has no slot for byou's content, a backdrop and a focus trap, and hard-coded demo text, and the result must stay a page.
- `don` maps to ปัง!, `pon` and `kacha` to ป๊อก, `buon` and `dododo` to ครืน…, and `byun` to ฟิ้ว. `shu`, the dialog's close, is not used: a result never closes. ฟิ้ว stands for ヒュン and ตึ้ง!! for ズドン in the landing.

Second round (2026-12-15), decided by the agent, for the user to veto:

- The toggle's sheet is a static file in `public/`, so the CSS fallback before Sakuga loads can draw the resting frame from it too.
- The switches show at 0.46 size, not 0.5, so a quiz's top strip fits one line at 320px with an icon before each switch.
- Each top-strip switch sits after a small icon (moon, speaker, eye) in one `<label>`, because four identical purple switches can't be told apart. On a crowded strip below 352px the icons hide.
- The theme's circle reveal grows from the switch's centre as the flip starts, not at the slam.
- The knob's own dash and slam effects, and the switch and sound effects drawn through `SakugaFX`, go: the toggle draws its own flip.
- A switch tapped before Sakuga loads flips through React.
- A switch rests on its frame 42, with upstream's sparkle.
- The stepper also takes Page Up and Page Down (10) and hold-to-repeat: 5 to 169 takes about 8.5 s held, or one End.
- The stepper keeps upstream's 05 padding; three digits show as 169, with the roll intact.
- The landing waits 1 s, not the old 700 ms, because ปัง! is still full size at 700 ms.
- ตึ้ง!! keeps upstream's place, 92px above the card, but is kept on screen.
- The landing uses the front smoke only, and the pancake comes from the scale springs, with no SVG bow or crease.
- The dial is a `meter` with the readout as value text, and the readout is a part, so byou sets it in its display face at 22px.
- A landing result's needle runs hot for 1 s after its sweep, then rests. Upstream keeps it shaking and sparking forever above 0.75, which would break "nothing loops".
- `afterimageRoll`'s ghosts are patched for the dark theme, a change the brief did not list.
- ข้อต่อไป, ส่ง, ถูก and ไม่ถูก use the light secondary reaction.
- A preset pick now throws upstream's radio reaction, with ป๊อก, in place of three ticks.
- The reset button keeps its two-tap confirm. `sakuga-hold-button` would change it to press-and-hold, and it is 196px wide, too wide for the top strip.
- The effects palette: fill is the card colour. Shade is `--color-accent-2` 20% into the card. Deep shade is the same tone at 40%. Line is `--color-line`. Accent is `--color-accent-2` 55% into the card. Ink is `--color-ink`.
- Under reduced motion, upstream's one-frame inversion on a primary press still shows. It is a colour change, not motion.
- Before the bundle loads, a `sakuga-button` is not in the tab order (locally the chunk is fetched about 50 ms after `DOMContentLoaded`). Taps, number keys and Enter still work in that time, and a tap on a preset still picks it.

## Testing Decisions

- A good test checks what a caller can observe, not drawing internals.
- **Words.** Every byou word is a closed path inside its box. This test moves from the fork.
- **The vendored bundle.** Every word key a vendored component passes to `sfx` has a Thai word registered. The bundle holds no katakana outside comments. It names its pinned commit and carries the MIT notice.
- **Vendoring.** The script's check mode passes on the committed bundle.
- **Browser** (real Chrome, light and dark):
  - The home page.
  - One quiz (`/kuroko-no-basket`): intro presets, the เฉลยทุกข้อ switch off and on, the ขั้นสูง stepper by tap, hold and keys, the reveal on and off, the result's landing and dial, low and full score.
  - One game, start to result.
  - The daily.
  - Each by mouse and by keyboard.
  - Thai words in theme colours, ปัง! on the ending press, and ตึ้ง!! on the result's slam after ปัง! has gone.
  - A restored result and reduced motion: no landing, the needle in place.
  - Every top strip on one line at 320, 360 and 390px.
  - No sideways scroll at 390px.
  - Screenshots kept.
- `bun test`, `bun run typecheck` and `bun run build` pass.

## Out of Scope

- Upstream's other 26 components, `sakuga-dialog` among them.
- A themed toggle: the user chose it as upstream draws it.
- Sound changes.
- New sound words or new lettering.

## Further Notes

- Upstream: https://github.com/finktheartist/sakuga-vfx (MIT, © 2026 Justin Finkelman). The footer credit stays.
- The docs change in the same change: `drawn-effects.md` is rewritten, and `styles.md`, `theme.md`, `INDEX.md` and every doc naming `anime-fx` are updated. The second round updates `drawn-effects.md`, `styles.md`, `theme.md`, `quiz.md`, `sound.md`, `play-screen.md` and `INDEX.md`.
