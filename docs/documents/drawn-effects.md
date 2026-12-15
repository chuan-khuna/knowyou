# Drawn effects

The small hand-drawn effects a tap throws: an impact star, a puff of smoke, sparkles, ticks, and Thai sound words such as ปัง! and ตึ้ง!!. byou draws them with [Sakuga VFX](https://github.com/finktheartist/sakuga-vfx) v2, whose custom elements are also byou's push buttons and preset pickers.

Code:

- `src/lib/sakuga/index.ts`: the one door to Sakuga. It loads it, registers the Thai words, sets the palette, and exports the moments.
- `src/lib/sakuga/vendor/sakuga-vfx.js`: the vendored core and components. `scripts/vendor-sakuga.ts` writes it; never edit it by hand.
- `public/sakuga/toggle-frames.webp`: the toggle's painted frames, written by the same script.
- `src/lib/sakuga/words.ts`: the Thai words as paths. `scripts/fx-words.py` writes it.
- `src/lib/sakuga/jsx.d.ts`: the JSX types for the `sakuga-*` elements byou uses.
- `src/components/sakuga-loader.tsx`: mounted once in the root layout, it loads Sakuga after hydration.
- `src/lib/knob.ts`: the drawn switches' knob keyframes, which are byou's own.

## Where it comes from

- **Upstream.** [finktheartist/sakuga-vfx](https://github.com/finktheartist/sakuga-vfx), commit `44754e024fcfe0364a6ff9fe8fc2e2ed7f9faac0` (2026-12-10), the commit that added v2. The licence is MIT, copyright 2026 Justin Finkelman. The notice and the commit are in the header of the vendored file, which ships in the bundle with the code. The home page footer (`SiteFooter`) also credits Sakuga VFX by Justin Finkelman, with a link to its gallery, for the anime look and the effects.
- **The pin is younger than the 7-day rule.** byou installs nothing published in the last 7 days (`bunfig.toml`), and the vendor script applies the same rule to the commit. On 2026-12-15 no v2 commit was 7 days old, and v1 has no `registerWords`, so it cannot take Thai words. The pin was vendored with `--allow-young`. It turns 7 days old on 2026-12-17 21:16 UTC; from then on a plain run passes.
- **What is vendored.** `core.js`, `button/button.js`, `radio/radio.js`, `toggle/toggle.js`, `stepper/stepper.js` and `dial/dial.js`, in one file. Each upstream component file carries a whole copy of the core; the script keeps the core once and strips the copies, so the bundle is about 177 KB instead of 1.3 MB. Take another component when a control needs it: add it to `COMPONENTS` in the script.
- **The toggle's frames.** Upstream inlines the toggle's sprite sheet, 43 painted frames, as about 460 KB of base64 in `toggle.js`. The script writes it out as `public/sakuga/toggle-frames.webp` (338 KB) and points the bundle at `/sakuga/toggle-frames.webp`, so the JS every page loads stays small and the sheet is fetched only where a toggle shows.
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

A Sakuga element replaces a byou control only when it can do the control's whole job: show Thai text, keep the role and state a screen reader hears, work from the keyboard, take its value from React, and fit a 390px phone. byou cannot change what is inside an element's shadow root, so when any of these fails in there, the control stays plain and draws its moment through `window.SakugaFX` (see Moments). The verdict for every control is in `.scratch/sakuga-components/spec.md`.

| Control | Element | Look class |
| --- | --- | --- |
| Answer option (quiz, games) | `sakuga-button variant="secondary"` | `sk-option` |
| เริ่มเลย, เล่นอีกครั้ง, ดูคะแนน, ดูผล | `sakuga-button` (primary) | `sk-primary` |
| ข้อต่อไป | `sakuga-button variant="secondary"` | `sk-primary` |
| ส่ง (daily) | `sakuga-button variant="secondary"` | `sk-primary sk-send` |
| ข้ามข้อนี้ (daily) | `sakuga-button variant="secondary"` | `sk-text` |
| หรือหมายถึง chips (daily) | `sakuga-button variant="secondary"` | `sk-chip` |
| − and + of the count, the dice | `sakuga-button variant="secondary"` | `sk-step` |
| ถูก, ไม่ถูก (game results) | `sakuga-button variant="secondary"` | ถูก `sk-primary` |
| − and + of the real age (Anime Age) | `sakuga-button variant="secondary"` | `sk-round` |
| Persona copy (dev only) | `sakuga-button variant="secondary"` | none |
| Reset (เริ่มใหม่) | `sakuga-button variant="secondary"` | `sk-icon`, `sk-armed` while armed |
| ตั้งค่า presets (quiz, games, daily) | `sakuga-radio` | none |

These stay plain: the theme switch, `AnimeSwitch`, the sound and reveal buttons (upstream's toggle is painted frames with カチッ! painted in, in fixed colours, and a `sakuga-button` cannot carry `aria-pressed`), the seed chip (`sakuga-copy` says "Copied!"), `QuestionTimer` and the progress chip (`sakuga-progress` shows a percentage), the count and seed fields and the daily's answer field (`sakuga-input` cannot submit the outside form or turn off autocorrect), the province and university select (no type-ahead for 77 provinces), the daily's title cards, its `aria-disabled` and `aria-expanded` text buttons, the mock ads and the game cards.

### Driving an element from React

- **Props.** React 19 sets a custom element's known properties (`value`, `disabled`) and passes the rest as attributes. `disabled` reaches the button inside, which then takes no tap and no Enter. `variant` is read once, when the element is defined, so `BigButton` changes it by remounting (`key`).
- **Events.** `onClick` on the host fires once per press. `onChange` on `<sakuga-radio>` is the element's own `change` event; read the picked value from `event.currentTarget.value`, a string.
- **Names.** An `aria-label` on the host does not reach the button inside. A button with an icon is named by slotted text in `.sr-only`. `title` on the host still gives the tooltip.
- **Keys.** A number key or Enter calls `press(host)`, which clicks the button inside the shadow root. The element runs its own reaction, and React's `onClick` fires as for a tap, so a key shows the same reaction. A key listener on `window` sees a key from inside an element as coming from the host; `fromButton(event)` tells whether a focused button had it.
- **The ending press.** `hit(host)` calls the element's `impact()`, the primary press's full hit with ปัง!, on either variant, and arms the result landing. `impact()` centres ปัง! on the button and cannot move it, so a button too near the screen's edge for the word (ข้ามข้อนี้) gets the same kind of hit drawn by byou, with the word kept on screen.
- **Before it is defined.** Sakuga loads after hydration. Until then the element is plain markup: CSS draws the same look from the same variables (`:not(:defined)` in `controls.css`), a tap on a button reaches its `onClick`, and a tap on a preset picks it (`SettingPicker`). The buttons join the tab order once defined: on the static build served locally, the chunk is fetched about 50 ms after `DOMContentLoaded`; a slow connection adds its download. Number keys and Enter work throughout.

## The sound words

`scripts/fx-words.py` draws each word as path data:

1. It makes a static instance of Playpen Sans Thai at weight 800.
2. It shapes the word with HarfBuzz, so Thai marks stack on their base.
3. It turns and grows each cluster (a consonant with its marks, or a sign) a little about its own centre, bounces it off the baseline, and slants the whole word forward. The jitter is seeded per word, so a rerun gives the same word.
4. It lifts each mark above the base a little more than the font does. Without this, the thick outline fuses a tone mark with the vowel under it, as in ติ๊ and ตึ้.
5. It writes `[width, height, path]` per word into `src/lib/sakuga/words.ts`.

To change a word, edit `WORDS` in the script and run `uv run scripts/fx-words.py`. `words.test.ts` checks that every word a moment uses exists and is a closed path inside its box.

Once the vendored file has run, `loadSakuga` registers every byou word under its own id, and each upstream word key a component draws under a Thai word (`UPSTREAM_WORDS`): `don`, the button's impact, is ปัง!, and `pon`, the radio's pick, is ป๊อก. It registers after every file has run, because each upstream file registers its own words when it loads.

| id | Word | Where |
| --- | --- | --- |
| `pang` | ปัง! | a primary button's press (เริ่มเลย, เล่นอีกครั้ง), the press that ends a play; the night-market ad |
| `ting` | ติ๊ง! | a copied seed code or share link; `AnimeSwitch` turning on; the cafe ad |
| `fiw` | ฟิ้ว | the sketchbook ad |
| `pok` | ป๊อก | a preset picked; turning sound on; the ramen and manga ads |
| `kruen` | ครืน… | not used yet |
| `tueng` | ตึ้ง!! | a result landing; the figure ad |

Upstream sizes its words for a desktop gallery (ปัง! on a button is 176px wide). `tune.sfxSize` is set to 0.55, so the elements' words land at about 97px on a phone. byou's own moments give their word sizes in screen pixels and keep each word inside the viewport. The core bakes a word once per colour pair into an offscreen canvas, so a word on screen costs one `drawImage` a frame. A word lands a size too big on a spring, wobbles while it stays, and leaves by shrinking.

A word no longer steps around text, as the fork's did. Upstream's elements put their words where they put them; byou's moments pick spots beside their element.

## Loading

`SakugaLoader` calls `loadSakuga()` in an effect, so it runs once per page load, after hydration, never on the server. `loadSakuga` imports the vendored file with a dynamic `import()`, a separate chunk. A failed load leaves the controls plain and working, and the next call tries again.

With `prefers-reduced-motion: reduce`, the core draws nothing, and byou skips its squashes and pops. Every state change still happens. The one thing that still shows is a primary press's 190 ms ink flash, a colour change, not motion.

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

Nothing loops, nothing runs on hover, and every effect is gone within about 1 s.

The elements draw their own reaction:

- **A secondary press** (answers, ข้อต่อไป, ส่ง, chips, steps, reset): the button squashes, and three ticks fly off its top-right corner.
- **A primary press** (เริ่มเลย, เล่นอีกครั้ง, ดูคะแนน, ดูผล): ticks on the press, then the hit: a one-frame ink inversion, a burst behind the button, shards, clouds either side, ปัง! above, and smoke rings.
- **A preset picked**: the dot springs in, wedges fly off it, two puffs drift away, and a hollow ป๊อก pops up.

The play moments fire from the play logic, beside the sound cue of the same moment (`sound.md`):

| Moment | Export | What draws |
| --- | --- | --- |
| The answer, or ดูคะแนน, ดูผล or the last ข้ามข้อนี้, that ends a play | `hit` | The element's full hit with ปัง!, whatever its variant, and a flag that the result should land |
| A play that ends with no press (a timeout, the reveal switched off) | `expectLanding` | Nothing; the result lands |
| The result heading shows | `resultLanding` (from `ResultHeading`) | 700 ms later, once ปัง! has mostly gone: a burst just past the end of the heading's last line, a fan of ticks, and a hollow ตึ้ง!! on the burst, kept inside the viewport. Only within 1.5 s of a finish, so a result restored after a refresh does not land |

The controls with no element draw through `SakugaFX`:

| Moment | Export | What draws |
| --- | --- | --- |
| A press on a mock ad, released inside it | `pressEffect` | At the press point: a small impact star, one puff, and the ad's sound word above it (52px wide) |
| A mock ad's entrance | `entranceSparkle` | One sparkle on the art tile's top-right corner, 320 ms after the entrance starts |
| A seed code or share link copied | `copyEffect` | The chip squashes and springs back; ติ๊ง! just above it, a glint on its right end, three ticks off its top-right corner |
| A daily title card picked, as it mends (`TitleCard`, `styles.md`) | `mendEffect` | 240 ms in, as the pieces snap shut: the card pops a size up and back, a glint where it had cracked, and three ticks off its top-right corner |
| A daily title card unpicked, as it breaks | `breakEffect` | A small blast at the crack's impact: a jagged star, five wedges flying off away from the name, a wisp of smoke, and a 260 ms shake of the card. ไม่เลือกเลย breaks the cards 30 ms apart, each with the star alone, so the row reads as a chain |
| − or + beside the count field | `popValue` (`play-settings.tsx`) | The button's own press, and the number pops 122% and springs back |
| The dice beside the seed code | `popValue`, `tumble` (`play-settings.tsx`) | The button's own press; the die tumbles a full turn and the new code pops |
| The เฉลยทุกข้อ switch's knob reaching its end (`AnimeSwitch`) | `switchEffect` | Turning on: a small impact at the right end, three wedges and ติ๊ง! above the knob. Turning off: one small puff at the left end |
| A drawn switch's knob setting off (the theme switch and `AnimeSwitch`) | `dashEffect` | 70 ms in, four speed lines streak out behind the knob |
| The knob slamming into the far end, as the new theme starts to show | `slamEffect` | A small impact star at the end it hit, three wedges off that end; then to light a ring of rays like a sun flare, to dark three stars around the switch |
| The sound button | `soundEffect` | The button squashes and springs back. Turning on: three ticks to the right, like sound waves, and a small ป๊อก below. Turning off: one small puff |

No effect depends on whether an answer was right. The quiz's reveal stays the only thing that shows that.

byou's squashes and pops are Web Animations, skipped under reduced motion. A double-click or a key shows no `:active` state, so CSS alone could not show the press.

Both drawn switches move their knob with the keyframes in `knob.ts`: a crouch, a smear across, a slam squashed into the far end, and a spring back to round. The theme switch plays the dash and the settle as two animations around its view transition. `AnimeSwitch` changes state at once and plays `flipFrames`, the whole flip measured from the knob's new end. The theme switch's slam fires once its view transition is ready, after `data-theme` has changed, so it draws in the new theme inside the growing circle (`theme.md`).

## Checking a change

The effects are canvas drawing, so a unit test cannot see them. Drive the page in a real browser and shoot the viewport at chosen moments, about 110 ms after a press for its reaction and 900 ms after a finish for the landing. Check these points in both themes and at 390px:

- The hit frame is clear, and ปัง! is whole on screen.
- The words are Thai and in the theme's colours.
- ตึ้ง!! lands after ปัง! has gone, not on top of it.
- Each effect leaves by shrinking.
- The Thai marks sit right at size.
- The page does not scroll sideways (`scrollWidth` equals the viewport width).
