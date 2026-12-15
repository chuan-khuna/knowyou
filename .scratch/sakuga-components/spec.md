# Sakuga components

Status: ready-for-agent

## Problem Statement

byou draws its anime reactions with its own fork of the Sakuga VFX v1 core (`src/lib/anime-fx/`). Upstream has since shipped Sakuga VFX v2: 31 drop-in custom elements, a larger effects core, and a `registerWords` hook that lets a page bring its own sound words. The user saw the v2 gallery and decided on 2026-12-15, "สลับทั้งหมด": switch everything. Every byou control that has a Sakuga counterpart should become that `sakuga-*` element, and the fork should go, so that one effects canvas remains and byou follows upstream instead of a private copy.

The earlier spec (`.scratch/anime-components/spec.md`) forked v1 for three reasons. It wanted Thai words, a palette from the page's tokens, and no custom elements. v2 removes the first two reasons: `registerWords` takes byou's words, and the `--sk-*` variables and the mutable `SakugaFX.P` take byou's colours. This switch drops the third reason on purpose. It keeps every player-facing goal of the earlier work.

## Solution

byou vendors the Sakuga VFX v2 core and the components it uses, from a pinned upstream commit, with a script a reviewer can rerun. One client-only module loads them once after hydration. It registers byou's Thai words over every upstream word key, sets the effects palette from the page's tokens in both themes, and exports typed helpers. Push buttons become `<sakuga-button>`, and the count presets become `<sakuga-radio>`. A control whose Sakuga counterpart would break a player-facing goal stays a plain element and fires its moment through `window.SakugaFX`. The fork is deleted.

### The mapping

A Sakuga element replaces a byou control when it can do that control's whole job. It must show Thai text, keep the role and state a screen reader hears, work from the keyboard, take its current value from React, and fit a 390px phone. byou cannot change what sits inside an element's shadow root without patching upstream. So when any of these fails in there, the control stays plain.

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
| − and + of the count field | quiz ขั้นสูง | `sakuga-button variant="secondary"` | The number still pops. |
| Dice (สุ่มรหัส) | quiz ขั้นสูง | `sakuga-button variant="secondary"` | The die still tumbles. |
| ถูก and ไม่ถูก | game results | `sakuga-button variant="secondary"` | ถูก keeps the primary look. |
| − and + of the real age | Anime Age result | `sakuga-button variant="secondary"`, round look | |
| Persona copy (dev only) | Anime Age result | `sakuga-button variant="secondary"` | |
| Reset (เริ่มใหม่) | top strip | `sakuga-button variant="secondary"`, icon look | Its name comes from slotted screen-reader text. |
| Count presets (20 ข้อ, 30 ข้อ, ขั้นสูง) and the daily's presets | intros | `sakuga-radio` | Real radio inputs, arrow keys, a `value` React can set. The picked preset shows a filled dot, not an ink pill: an element's checked row can't be styled from outside. |
| `AnimeSwitch` (เฉลยทุกข้อ) | quiz intro | none: `sakuga-toggle` fails | The toggle is 43 painted frames with カチッ! painted in, in upstream's fixed purple. That breaks "no katakana" and "byou's colours". It is also 600 KB and needs 89px of room above it. The switch stays and fires its moment through `SakugaFX`. |
| Theme switch | top strip | none: `sakuga-toggle` fails | As above. The sun and moon knob and the circle reveal stay. |
| Sound switch, reveal eye | top strip | none | Their counterpart is the toggle, which fails as above. A `sakuga-button` can't carry `aria-pressed` to its inner button. |
| Seed chip (copy) | top strip, results | none: `sakuga-copy` fails | Its shadow root shows English ("Copied!", aria-label "Copy …"). It is at least 248px wide, and on a failed copy it doesn't select the code. |
| `QuestionTimer` | daily, timed quizzes | none: `sakuga-progress` fails | It shows a percentage where the seconds were. On every question it throws a word that stays 2.9 s, and it trails a cloud the whole time. It needs about 180px of height. The bar's role is progressbar, not timer. |
| Confidence meter, progress chip | games, quiz top strip | none: `sakuga-progress` fails | As above, and the chip has no room for it. |
| Count field (typing) | quiz ขั้นสูง | none: `sakuga-stepper` fails | The stepper can't be typed in, and the count runs from 5 to the bank's size, which is over 100. Its labels are English ("Decrease", "Increase"), and it pads 5 to "05". Its − and + become `sakuga-button`s, as above. |
| Seed code field, daily answer field | quiz ขั้นสูง, daily | none: `sakuga-input` fails | Enter can't submit the outside form from a shadow input. It can't pass `autocorrect`, `autocapitalize`, `spellcheck` or `enterkeyhint`, so a phone would autocorrect romaji names. |
| Province and university select | game results | none: `sakuga-select` fails | It lists all 77 provinces in one cascade with no type-ahead. The visible `<label>` can't name its button. |
| Daily title cards | daily intro | none | The cracked card is the control's look. A checkbox would lose it. |
| เลือกทั้งหมด, ไม่เลือกเลย, ดูทั้งหมด | daily | none | They carry `aria-disabled` or `aria-expanded`, which can't reach a `sakuga-button`'s inner button. |
| Mock ads, game cards | everywhere | none | An ad is an `aside`, and a game card is a link. |

### Moments

The moments keep their feel:

- An answer press stays light, because a play has 20 to 45 answers.
- The press that ends a play hits hard with ปัง!. With the reveal off, that is the last answer. With the reveal on, it is ดูคะแนน. In a game, it is the answer that finishes. In the daily, it is ดูผล, or ข้ามข้อนี้ on the last question.
- The result heading lands with a burst and a hollow ตึ้ง!!, unless the result was restored after a refresh.
- Mock ads, the seed copy, the switches, the sound button, a preset pick, and the daily's title cards keep their effects. They are drawn through `SakugaFX`.
- No effect depends on whether an answer was right.
- With reduced motion, the core draws nothing, the buttons don't squash, and every behaviour stays.
- Number keys and Enter press the same button a tap would, so the reaction is the same.
- The canvas is `aria-hidden`.
- Nothing scrolls sideways on a phone.

## User Stories

1. As a player, I want the answer button I press to squash and throw a few ticks, so that my answer feels taken.
2. As a player answering 20 to 45 questions, I want that reaction to stay small, so that it never tires me or hides the next question.
3. As a player, I want the press that ends my play to hit with a burst and ปัง!, so that finishing feels like a hit.
4. As a player, I want the result heading to land with ตึ้ง!!, so that the result feels revealed.
5. As a player, I want เริ่มเลย and เล่นอีกครั้ง to burst with ปัง!, so that starting feels like a hit.
6. As a player, I want ข้อต่อไป and ส่ง to react lightly, so that a long reveal play or many guesses stay calm.
7. As a Thai player, I want every sound word in Thai and no katakana anywhere, so that the words read as words.
8. As a player in dark mode, I want the controls and the effects in the dark theme's colours, so that nothing glares or vanishes.
9. As a player who switches theme mid-play, I want the next effect drawn in the new theme, so that the colours always match the page.
10. As a player who asked for reduced motion, I want no effects and no squashes, and every answer and setting to work the same.
11. As a keyboard player, I want number keys and Enter to show the same reaction as a tap.
12. As a keyboard player, I want Tab, Space and Enter to work on every new control, so that nothing becomes mouse-only.
13. As a screen-reader player, I want every control to keep its name, role and state, and the effects to stay silent.
14. As a player on a phone, I want no sideways scroll and no control wider than the screen.
15. As a player, I want no effect to signal whether an answer was right.
16. As a player, I want the presets to stay one tap each, with the picked one obvious.
17. As a player, I want the mock ads, the seed copy, the switches and the daily's cards to react as they did.
18. As a player on a slow phone, I want the page to look right before the effects load, so that the buttons don't flash unstyled.
19. As a developer, I want one client-only module that loads Sakuga, so that the server never touches `window` and every caller uses typed helpers.
20. As a developer, I want each `sakuga-*` element typed in JSX, so that a wrong attribute fails the typecheck.
21. As a developer, I want a script that vendors the pinned commit and records it, so that a reviewer can rerun it and get the same bytes.
22. As a developer, I want a test that fails when a vendored component uses a word key byou has no Thai word for, so that no katakana slot ever ships empty or foreign.
23. As a developer, I want the `--sk-*` variables mapped to byou's tokens in CSS, so that a new token or theme needs no JavaScript change.
24. As a developer, I want the MIT notice and the footer credit kept, so that the licence is met.

## Implementation Decisions

- **Vendoring.** A script fetches the upstream files at a pinned commit and writes one bundle. The bundle holds the core once, then the button and radio components with their stamped core copies removed, and the MIT notice with the commit in its header. Each upstream file carries a whole copy of the core: stripped, the bundle is about 140 KB instead of 435 KB. The script empties upstream's katakana `WORDS` table, so no katakana ships even before byou's words are registered, and makes `hollow()` fill with the palette's fill instead of white, so a hollow word follows the theme. It refuses a commit younger than 7 days unless told otherwise; the override is printed when the script runs, not written to the header, so the output depends only on the commit. It has a check mode that fails when the bundle is out of date.
- **The pin.** v2 landed on 2026-12-10. On 2026-12-15 no v2 commit is 7 days old, and v1 has no `registerWords`, so v1 can't take Thai words. The pin is `44754e0`, the commit that added v2. The later commit `7528b25` changes only the gallery page, so the vendored files are the same at both. The script is run with its override. The pin turns 7 days old on 2026-12-17. From then on, a plain rerun passes and must give the same bytes.
- **One boundary.** One client-only module under `src/lib/sakuga/` loads the bundle with a dynamic import, from a client component mounted in the root layout, after hydration. It never runs on the server. Once the bundle is loaded, it does four things in order: registers the Thai words, syncs the palette, sets the word size, and resolves a ready promise. Every moment helper waits on that promise. The helpers are `press`, `hit`, `resultLanding` and the plain controls' moments.
- **Words.** byou's Thai words stay in the generated words module, which `scripts/fx-words.py` now writes under `src/lib/sakuga/`. The boundary registers each byou word under its own id. It also registers each upstream key a vendored component uses (`don`, `pon`) to a Thai word: `don` → ปัง!, `pon` → ป๊อก. The words are registered after every vendored file has run, because each extra component file calls `registerWords` with its own words when it loads.
- **Word size.** Upstream's words are sized for a desktop gallery: ปัง! on a button is 176px wide. The boundary sets `tune.sfxSize` once, so the words land near the sizes byou used before (`pang` about 80 to 100px on a phone).
- **Palette.** Upstream reads one global palette, `SakugaFX.P`, every frame. CSS custom properties define byou's effects palette from the tokens, and the boundary resolves them to colour strings through a hidden probe. It does so on load, and again on every change to `data-theme` or to the device's colour scheme. Solid words are the line colour edged in the card colour, and hollow words are the reverse. The `--sk-*` variables are set on `:root` from byou's tokens, outside any cascade layer, so they beat upstream's zero-specificity defaults.
- **Per-element tones go.** Upstream's effects read the palette while they draw, so two effects can't have two tones. The mock ads' own tones, the seed chip's mint and the top strip's gold no longer tint their effects. Everything draws in the one palette.
- **Styling the elements.** A host class picks a look (`sk-option`, `sk-primary`, `sk-text`, `sk-chip`, `sk-step`, `sk-round`, `sk-icon`). Each look sets `--sk-*` variables for colour and layout variables for shape. Colours reach the inner button only through the variables, so upstream's one-frame impact inversion still shows. Layout goes through `::part(button)`. Before the element is defined, the host draws the same look from the same variables (`:not(:defined)`), so the server render looks right.
- **Keys.** A key press finds the button and clicks the button inside its shadow root. The element runs its own reaction, and the click reaches React's handler as a tap would. Before the element is defined, the host itself is clicked.
- **The ending press.** When an answer finishes a play, the play logic calls `hit(button)`. That calls the element's `impact()` and arms the result landing for 1.5 s. A button whose centre is too near the screen's edge for `impact()`'s ปัง! gets the same kind of hit drawn through `SakugaFX`, with the word kept on screen.
- **The result landing.** It is drawn through `SakugaFX` past the end of the heading's last line, kept inside the viewport, with a hollow ตึ้ง!!. It waits until the ending press's ปัง! has mostly gone, so the two words don't stack.
- **What survives from the fork.** The knob keyframes (`knob.ts`) stay, moved out of the fork. The theme switch and `AnimeSwitch` stay plain, and their flip is their feel. `place.ts`, which moved a word clear of text, goes. Upstream's elements put their words where they put them, and byou's own moments pick a spot that is clear by construction.
- **React 19.** React 19 sets a custom element's known properties (`value`, `disabled`) and passes other props as attributes. Checked in Chrome: `onChange` on `<sakuga-radio>` receives the element's own `change` event, and `disabled` reaches the inner button.
- **JSX types.** Each used element (`sakuga-button`, `sakuga-radio`) is declared in React's `JSX.IntrinsicElements` with its attributes.
- **No sideways scroll.** A button's back canvas reaches 200px past its edges. `html` and `body` already clip overflow on the x axis.

## Assumptions

- The mapping verdicts above. A control stays plain when its Sakuga counterpart breaks a player-facing goal from the brief, inside a shadow root byou cannot style or patch from outside. Vendoring with source patches would let more elements in. It was left out to keep the vendored code close to upstream: the script makes only two scripted changes, the emptied words and the hollow fill.
- v2 is pinned 5 days after its release, against the 7-day rule, because no older commit has `registerWords`. The script prints the override when run, and a rerun after 2026-12-17 needs no override.
- The vendored bundle includes only `button` and `radio` with the core. Other components come in when a control needs them.
- `don` maps to ปัง! and `pon` to ป๊อก.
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
  - One quiz (`/kuroko-no-basket`): intro presets, the ขั้นสูง fields, the reveal on and off, the result.
  - One game, start to result.
  - The daily.
  - Each by mouse and by keyboard.
  - Thai words in theme colours, ปัง! on the ending press, and ตึ้ง!! on the result.
  - No sideways scroll at 390px.
  - Screenshots kept.
- `bun test`, `bun run typecheck` and `bun run build` pass.

## Out of Scope

- Patching upstream components (Thai labels inside `sakuga-copy` or `sakuga-stepper`, a themed toggle).
- Upstream's other 29 components.
- Sound changes.
- New sound words or new lettering.

## Further Notes

- Upstream: https://github.com/finktheartist/sakuga-vfx (MIT, © 2026 Justin Finkelman). The footer credit stays.
- The docs change in the same change: `drawn-effects.md` is rewritten, and `styles.md`, `theme.md`, `INDEX.md` and every doc naming `anime-fx` are updated.
