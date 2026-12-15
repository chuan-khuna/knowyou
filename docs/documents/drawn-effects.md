# Drawn effects

The small hand-drawn effects a tap throws: an impact star, a puff of smoke, sparkles, ticks, and Thai sound words such as ปัง! and ตึ้ง!!. byou draws them with [Sakuga VFX](https://github.com/finktheartist/sakuga-vfx) v2, whose custom elements are also byou's push buttons and preset pickers.

Code:

- `src/lib/sakuga/index.ts`: the one door to Sakuga. It loads it, registers the Thai words, sets the palette, and exports the moments.
- `src/lib/sakuga/vendor/sakuga-vfx.js`: the vendored core and components. `scripts/vendor-sakuga.ts` writes it; never edit it by hand.
- `public/sakuga/toggle-frames.webp`: the toggle's painted frames, written by the same script.
- `src/lib/sakuga/words.ts`: the Thai words as paths. `scripts/fx-words.py` writes it.
- `src/lib/sakuga/jsx.d.ts`: the JSX types for the `sakuga-*` elements byou uses.
- `src/components/sakuga-loader.tsx`: mounted once in the root layout, it loads Sakuga after hydration.
- `src/components/anime-switch.tsx`: `AnimeSwitch`, every switch, a `<sakuga-toggle>` driven from React.
- `src/components/result-card.tsx`: `ResultCard`, the gold card at the top of every result, which lands.
- `src/components/score-dial.tsx`: `ScoreDial`, a result's score out of a total on a read-only `<sakuga-dial>`.

## Where it comes from

- **Upstream.** [finktheartist/sakuga-vfx](https://github.com/finktheartist/sakuga-vfx), commit `44754e024fcfe0364a6ff9fe8fc2e2ed7f9faac0` (2026-12-10), the commit that added v2. The licence is MIT, copyright 2026 Justin Finkelman. The notice and the commit are in the header of the vendored file, which ships in the bundle with the code. The home page footer (`SiteFooter`) also credits Sakuga VFX by Justin Finkelman, with a link to its gallery, for the anime look and the effects.
- **The pin is younger than the 7-day rule.** byou installs nothing published in the last 7 days (`bunfig.toml`), and the vendor script applies the same rule to the commit. On 2026-12-15 no v2 commit was 7 days old, and v1 has no `registerWords`, so it cannot take Thai words. The pin was vendored with `--allow-young`. It turns 7 days old on 2026-12-17 21:16 UTC; from then on a plain run passes.
- **What is vendored.** `core.js`, `button/button.js`, `radio/radio.js`, `toggle/toggle.js`, `stepper/stepper.js` and `dial/dial.js`, in one file. Each upstream component file carries a whole copy of the core; the script keeps the core once and strips the copies, so the bundle is about 177 KB instead of 1.3 MB. Take another component when a control needs it: add it to `COMPONENTS` in the script.
- **The toggle's frames.** Upstream inlines the toggle's sprite sheet, 43 painted frames, as about 460 KB of base64 in `toggle.js`. The script writes it out as `public/sakuga/toggle-frames.webp` (338 KB) and points the bundle at `/sakuga/toggle-frames.webp`. Every page shows a switch in its top strip, so every page fetches the sheet, but as an image the browser can cache, not as JS it parses on every load. The built Sakuga chunk is 95 KB (32 KB gzipped).
- **What the script changes.** Every change to upstream's code is an entry in `PATCHES` in the script: exact upstream strings, each found exactly once, and what replaces them. A string that is missing or found twice stops the script, since upstream changed. The bundle's header lists every patch. Besides emptying upstream's katakana `WORDS` table, so no katakana ships even before byou's words are registered, they are:

  | File | Patch |
  | --- | --- |
  | core | A hollow word (the radio's ป๊อก) fills with the palette's fill, not white, so it follows the theme. |
  | core | `afterimageRoll`'s ghosts, the stepper's digit roll, are the palette's deep shade at rising opacity, not fixed lavender. |
  | stepper | `label` names the spinbutton; `decrease-label` and `increase-label` name its caps, defaulting to upstream's English. |
  | stepper | `min` and `max` have setters. React sets a property it finds on an element, and upstream's getters alone would throw. |
  | stepper | A value set before the element is set up is kept. |
  | stepper | Page Up and Page Down step by 10; Home and End go to the ends of the range. |
  | stepper | A step of any size draws as a step of one in its direction. |
  | stepper | A held cap repeats, faster the longer it is held, and stops at the end of the range. |
  | stepper | A cap's hover follows the palette. |
  | dial | `readonly`: no presets, no drag, a plain cursor, a touch scrolls the page, and the gauge is a `meter` with no tab stop. |
  | dial | `label` names it, `readout` replaces its tag (such as "1.4 · Turbo"), and the readout is a part. |
  | dial | A value set before it is set up, or its `value` attribute, places the needle and the redline there. |
  | dial | `still`, and reduced motion: a new value throws no effects and the needle neither shakes nor sparks; reduced motion also snaps the needle. |
  | dial | Its smear fan, its shaking needle's ghost and a preset's hover follow the palette. |

  `vendor.test.ts` checks the words, the hollow fill and the sheet's file.
- **Updating the vendored file.**
  1. Pick an upstream commit at least 7 days old.
  2. Set `COMMIT` in `scripts/vendor-sakuga.ts`.
  3. Run `bun scripts/vendor-sakuga.ts`.
  4. If the script stops at a patch, read the new upstream code, then fix that entry in `PATCHES`.
  5. Run `bun test src/lib/sakuga`. A new word key in a component fails the test until `UPSTREAM_WORDS` maps it to a Thai word.

  `bun scripts/vendor-sakuga.ts --check` exits 1 when the bundle or the sheet on disk differs from what the commit gives. The output depends only on the commit, so a rerun gives the same bytes. Until the pin is 7 days old, the check also needs `--allow-young`.
- **Font.** The words are set in [Playpen Sans Thai](https://github.com/TypeTogether/Playpen-Sans) (TypeTogether and others). The licence is SIL OFL 1.1. It was taken from `google/fonts` at `ofl/playpensansthai`, commit `5026800714d07231937d92eb4cceabf06e05d74e`. The font and its `OFL.txt` are in `scripts/fonts/`. The font is a build input only: the browser gets the words as paths, never the font file.
- **What it does on the page.** It makes no network requests, uses no `eval` and has no dependencies. It injects one `<style>` with upstream's `--sk-*` defaults (byou's values beat them, see Colours). On the first effect it appends one `canvas.sakuga-fx` to `<body>`: fixed over the viewport, no pointer events, `aria-hidden`. A primary `<sakuga-button>` also has a canvas inside its shadow root, behind its face, that reaches 200px past its edges; `html, body { overflow-x: clip }` in `base.css` keeps it from scrolling the page sideways. The canvases draw only while an effect is alive.

## The elements

A Sakuga element replaces a byou control only when it can do the control's whole job: show Thai text, keep the role and state a screen reader hears, work from the keyboard, take its value from React, and fit a 390px phone. byou changes what is inside an element's shadow root only through the vendor script's patches (see What the script changes). A control whose element fails one of these, with no patch chosen, stays plain and draws its moment through `window.SakugaFX` (see Moments). The verdict for every control is in `.scratch/sakuga-components/spec.md`.

One exception was chosen by the user on 2026-12-15: the switches are upstream's toggle as it is drawn, painted frames in upstream's fixed purple with カチッ! painted in. It is the one place byou shows katakana and colours that are not its own.

| Control | Element | Look class |
| --- | --- | --- |
| Answer option (quiz, games) | `sakuga-button variant="secondary"` | `sk-option` |
| เริ่มเลย, เล่นอีกครั้ง, ดูคะแนน, ดูผล | `sakuga-button` (primary) | `sk-primary` |
| ข้อต่อไป | `sakuga-button variant="secondary"` | `sk-primary` |
| ส่ง (daily) | `sakuga-button variant="secondary"` | `sk-primary sk-send` |
| ข้ามข้อนี้ (daily) | `sakuga-button variant="secondary"` | `sk-text` |
| หรือหมายถึง chips (daily) | `sakuga-button variant="secondary"` | `sk-chip` |
| The seed code's dice | `sakuga-button variant="secondary"` | `sk-step` |
| ถูก, ไม่ถูก (game results) | `sakuga-button variant="secondary"` | ถูก `sk-primary` |
| − and + of the real age (Anime Age) | `sakuga-button variant="secondary"` | `sk-round` |
| Persona copy (dev only) | `sakuga-button variant="secondary"` | none |
| Reset (เริ่มใหม่) | `sakuga-button variant="secondary"` | `sk-icon`, `sk-armed` while armed |
| ตั้งค่า presets (quiz, games, daily) | `sakuga-radio` | none |
| ขั้นสูง's count (quiz) | `sakuga-stepper` | none; `::part(stepper)` takes byou's line and drop |
| Switches: เฉลยทุกข้อ, the reveal, the theme, sound (`AnimeSwitch`) | `sakuga-toggle` | none; a strip switch sits in `.strip-switch` with its icon |
| A score out of a total on a result: the quiz's, the daily's (`ScoreDial`) | `sakuga-dial readonly` | none; `::part(readout)` takes byou's display face |

These stay plain: the seed chip (`sakuga-copy` says "Copied!"), `QuestionTimer` and the progress chip (`sakuga-progress` shows a percentage), the seed field and the daily's answer field (`sakuga-input` cannot submit the outside form or turn off autocorrect), the province and university select (no type-ahead for 77 provinces), the daily's title cards, its `aria-disabled` and `aria-expanded` text buttons, the mock ads and the game cards.

### Driving an element from React

- **Props.** React 19 sets a custom element's known properties (`value`, `disabled`) and passes the rest as attributes. `disabled` reaches the button inside, which then takes no tap and no Enter. `variant` is read once, when the element is defined, so `BigButton` changes it by remounting (`key`).
- **Events.** `onClick` on the host fires once per press. `onChange` on `<sakuga-radio>` is the element's own `change` event; read the picked value from `event.currentTarget.value`, a string.
- **Names.** An `aria-label` on the host does not reach the button inside. A button with an icon is named by slotted text in `.sr-only`. A toggle, a stepper and a dial take a `label` attribute instead. `title` on the host still gives the tooltip.
- **A switch.** `AnimeSwitch` passes `checked` as a property and reads the new state from the element's `change` event. A `<label>` around it clicks the host, and that click never reaches the button inside, so the host passes it on with `press`. Space and Enter work on the button inside.
- **Keys.** A number key or Enter calls `press(host)`, which clicks the button inside the shadow root. The element runs its own reaction, and React's `onClick` fires as for a tap, so a key shows the same reaction. A key listener on `window` sees a key from inside an element as coming from the host; `fromButton(event)` tells whether a focused button had it.
- **The ending press.** `hit(host)` calls the element's `impact()`, the primary press's full hit with ปัง!, on either variant, and arms the result landing. `impact()` centres ปัง! on the button and cannot move it, so a button too near the screen's edge for the word (ข้ามข้อนี้) gets the same kind of hit drawn by byou, with the word kept on screen.
- **Before it is defined.** Sakuga loads after hydration. Until then the element is plain markup: CSS draws the same look from the same variables (`:not(:defined)` in `controls.css`), a tap on a button reaches its `onClick`, a tap on a preset picks it (`SettingPicker`), a switch shows its resting frame from the sprite sheet and flips on a tap (`AnimeSwitch`), and the stepper and the dial show their number as text. The buttons join the tab order once defined: on the static build served locally, the chunk is fetched about 50 ms after `DOMContentLoaded`; a slow connection adds its download. Number keys and Enter work throughout.

## The sound words

`scripts/fx-words.py` draws each word as path data:

1. It makes a static instance of Playpen Sans Thai at weight 800.
2. It shapes the word with HarfBuzz, so Thai marks stack on their base.
3. It turns and grows each cluster (a consonant with its marks, or a sign) a little about its own centre, bounces it off the baseline, and slants the whole word forward. The jitter is seeded per word, so a rerun gives the same word.
4. It lifts each mark above the base a little more than the font does. Without this, the thick outline fuses a tone mark with the vowel under it, as in ติ๊ and ตึ้.
5. It writes `[width, height, path]` per word into `src/lib/sakuga/words.ts`.

To change a word, edit `WORDS` in the script and run `uv run scripts/fx-words.py`. `words.test.ts` checks that every word a moment uses exists and is a closed path inside its box.

Once the vendored file has run, `loadSakuga` registers every byou word under its own id, and each upstream word key a component draws under a Thai word (`UPSTREAM_WORDS`): `don`, the button's impact, is ปัง!; `pon`, the radio's pick, and `kacha`, the stepper's step, are ป๊อก; `buon` and `dododo`, the dial reaching Turbo and Overdrive, are ครืน…; and `byun`, the dial's demo sweep, which a read-only dial never plays, is ฟิ้ว. The toggle paints its カチッ! into its frames, so it draws no word. The landing draws byou's own words by id, ฟิ้ว for upstream's ヒュン and ตึ้ง!! for ズドン; the vendored dialog, which draws those, is not vendored. It registers after every file has run, because each upstream file registers its own words when it loads.

| id | Word | Where |
| --- | --- | --- |
| `pang` | ปัง! | a primary button's press (เริ่มเลย, เล่นอีกครั้ง), the press that ends a play; the night-market ad |
| `ting` | ติ๊ง! | a copied seed code or share link; the cafe ad |
| `fiw` | ฟิ้ว | a result card's drop; the sketchbook ad |
| `pok` | ป๊อก | a preset picked, a step of the count; the ramen and manga ads |
| `kruen` | ครืน… | a score dial reaching Turbo or Overdrive |
| `tueng` | ตึ้ง!! | a result card's slam; the figure ad |

Upstream sizes its words for a desktop gallery (ปัง! on a button is 176px wide). `tune.sfxSize` is set to 0.55, so the elements' words land at about 97px on a phone. byou's own moments give their word sizes in screen pixels and keep each word inside the viewport. The core bakes a word once per colour pair into an offscreen canvas, so a word on screen costs one `drawImage` a frame. A word lands a size too big on a spring, wobbles while it stays, and leaves by shrinking.

A word no longer steps around text, as the fork's did. Upstream's elements put their words where they put them; byou's moments pick spots beside their element.

## Loading

`SakugaLoader` calls `loadSakuga()` in an effect, so it runs once per page load, after hydration, never on the server. `loadSakuga` imports the vendored file with a dynamic `import()`, a separate chunk. A failed load leaves the controls plain and working, and the next call tries again.

With `prefers-reduced-motion: reduce`, the core draws nothing, and byou skips its squashes and pops. A result card shows in place without landing, and a score dial shows its needle at the score. Every state change still happens. The one thing that still shows is a primary press's 190 ms ink flash, a colour change, not motion.

Each moment reads its element's page box when it is called, while the element is still on the page, and draws once Sakuga is ready. So a button that the press unmounts, such as an answer or เริ่มเลย, still gets its effect where it was. Coordinates are page coordinates, so an effect scrolls with what it belongs to.

## Colours

Upstream reads one palette, `SakugaFX.P`, every frame, and its elements read `--sk-*` custom properties.

- **The elements.** `tokens.css` sets every `--sk-*` variable from byou's tokens, on `:root` outside any cascade layer, so they beat upstream's zero-specificity defaults in both themes. A look class on the host changes the variables it needs (`controls.css`). Colours reach the button inside only through the variables, so upstream's impact inversion still shows; layout goes through `::part(button)`.
- **The effects.** `tokens.css` also defines the effects palette as `--sk-fx-*` variables. `syncPalette` resolves each to a colour string through a hidden probe `<span>`, since the canvas takes only plain colours, and writes them into `SakugaFX.P`. It runs on load, and again whenever `data-theme` changes or the device's scheme does, so an effect always draws in the theme showing.

| Palette | Colour |
| --- | --- |
| fill | `--color-card` |
| shade | `--color-accent-2` 20% into `--color-card` |
| deep shade | `--color-accent-2` 40% into `--color-card` |
| line | `--color-line` |
| accent | `--color-accent-2` 55% into `--color-card` |
| ink | `--color-ink` |

Solid words are the line colour edged in the fill colour; hollow words are the reverse. There are no per-element tones: every effect draws in the one palette.

## Moments

Nothing loops, nothing runs on hover, and every effect is gone within about 1 s. A switch's painted flip, 1.4 s, is the one longer.

The elements draw their own reaction:

- **A secondary press** (answers, ข้อต่อไป, ส่ง, chips, steps, reset): the button squashes, and three ticks fly off its top-right corner.
- **A primary press** (เริ่มเลย, เล่นอีกครั้ง, ดูคะแนน, ดูผล): ticks on the press, then the hit: a one-frame ink inversion, a burst behind the button, shards, clouds either side, ปัง! above, and smoke rings.
- **A preset picked**: the dot springs in, wedges fly off it, two puffs drift away, and a hollow ป๊อก pops up.
- **A step of the count** (− or +, held, or a key): the pill squashes and tilts, the pressed cap flashes, wedges fly off it with a puff, and the number rolls up (+) or down (−) through a trail of ghosts in the palette's deep shade, with ป๊อก beside it. Held, a cap repeats: 420 ms, then faster down to every 40 ms, so 5 to 169 takes about 8.5 s; End gets there in one key.
- **A score swept** (`ScoreDial`, on a result that lands): 180 ms after the card's slam, the needle swings up from zero to score ÷ total of the way round, mapped to the dial's 0 to 2, through a smear fan. Upstream's thresholds escalate it. From 1.05 (53%) a redline grows behind the needle. From 1.4 (70%), Turbo: the dial squashes, two bolts and speed lines fly off it, and ครืน…. From 1.95 (98%, a full score in practice), Overdrive: the redline fills the dial, the readout turns accent, and a burst goes off behind it with backfire plumes, eight cubes, rim ticks and ครืน…. Above 0.75 (38%) the needle runs hot, shaking and throwing sparks, harder as it climbs; after 1 s `ScoreDial` sets `still` and it rests, so nothing loops.
- **A switch flipped**: its 43 painted frames at 30 a second. Turning on, the knob smears across with a torn tail, slams into the end with a splash crown and カチッ!, and the track floods, sloshes and settles with a glint (1.4 s). Turning off, the dash plays back (0.4 s). The frames are raster, so they draw nothing on the canvas. With reduced motion the switch shows its end frame at once.

The play moments fire from the play logic, beside the sound cue of the same moment (`sound.md`):

| Moment | Export | What draws |
| --- | --- | --- |
| The answer, or ดูคะแนน, ดูผล or the last ข้ามข้อนี้, that ends a play | `hit` | The element's full hit with ปัง!, whatever its variant, and a flag that the result should land |
| A play that ends with no press (a timeout, the reveal switched off) | `expectLanding` | Nothing; the result lands |
| A result's card shows | `resultLanding` (from `ResultCard`) | Upstream's Ground-Slam Dialog `open()`, played on the card with the same springs and timing. The card stays hidden for 1 s, until ปัง! (1.05 s, shrinking from 0.89 s) is half gone. Then it drops from 148px above as a tall, narrow slab turned away from the viewer (0.56 by 1.48, turned 28°), its content hidden, behind a vertical smear and ฟิ้ว. 145 ms later it slams flat on its bottom edge (1.24 by 0.5) and springs back: ground-slam smoke along its foot with crater bolts, three cubes off each side, and ตึ้ง!! 92px above it, kept on screen. Its content shows 95 ms into the rebound, and `afterLanding` settles 180 ms after the slam, for the dial. Only within 1.5 s of a finish and with motion allowed, so a result restored after a refresh, or under reduced motion, shows as it is. The card stays on the page: no backdrop, no focus trap, no buttons |

The controls with no element draw through `SakugaFX`:

| Moment | Export | What draws |
| --- | --- | --- |
| A press on a mock ad, released inside it | `pressEffect` | At the press point: a small impact star, one puff, and the ad's sound word above it (52px wide) |
| A mock ad's entrance | `entranceSparkle` | One sparkle on the art tile's top-right corner, 320 ms after the entrance starts |
| A seed code or share link copied | `copyEffect` | The chip squashes and springs back; ติ๊ง! just above it, a glint on its right end, three ticks off its top-right corner |
| A daily title card picked, as it mends (`TitleCard`, `styles.md`) | `mendEffect` | 240 ms in, as the pieces snap shut: the card pops a size up and back, a glint where it had cracked, and three ticks off its top-right corner |
| A daily title card unpicked, as it breaks | `breakEffect` | A small blast at the crack's impact: a jagged star, five wedges flying off away from the name, a wisp of smoke, and a 260 ms shake of the card. ไม่เลือกเลย breaks the cards 30 ms apart, each with the star alone, so the row reads as a chain |
| The dice beside the seed code | `popValue`, `tumble` (`play-settings.tsx`) | The button's own press; the die tumbles a full turn and the new code pops |

No effect depends on whether an answer was right. The quiz's reveal stays the only thing that shows that.

byou's squashes and pops are Web Animations, skipped under reduced motion. A double-click or a key shows no `:active` state, so CSS alone could not show the press.

## Checking a change

The effects are canvas drawing, so a unit test cannot see them. Drive the page in a real browser and shoot the viewport at chosen moments, about 110 ms after a press for its reaction. For the landing, wait for the card's `data-landing` to turn `dropping`, then `landed`: a screenshot slows the page's frames, so a fixed delay misses them. Check these points in both themes and at 390px:

- The hit frame is clear, and ปัง! is whole on screen.
- The words are Thai and in the theme's colours.
- ตึ้ง!! lands after ปัง! has gone, not on top of it.
- A restored result, and one under reduced motion, never hides or moves its card, and its dial shows the score at once.
- Each effect leaves by shrinking.
- The Thai marks sit right at size.
- The page does not scroll sideways (`scrollWidth` equals the viewport width).
