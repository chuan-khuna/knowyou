# Styles

All CSS lives in `src/styles/`. `src/app/layout.tsx` imports one file, `src/styles/globals.css`, which imports the rest in a fixed order.

## Files

| File | Holds |
|---|---|
| `globals.css` | The Hallmark stamp (it must stay on the first lines), then the imports below, in order |
| `tokens.css` | Every colour, face, size, line height, radius and shadow, as a Tailwind `@theme` block; each colour that changes in dark mode is a `light-dark()` pair (`theme.md`) |
| `base.css` | Element defaults, and the root view-transition reset for the theme switch (`theme.md`), in the `base` layer |
| `layout.css` | Page chrome: the shell, the top strip, the question head, the sticky play-again band; the drawn effects' canvas (`.anime-fx`) |
| `controls.css` | The drawn controls: card-stock buttons and their variants (`.stock`, `.option`, `.num` presets, `.game-card`), the settings row and its switch (`.toggle-row`, `.switch`), the number and seed fields (`.stepper`), and the province select (`.select`); also the icon button, the theme switch (`.theme-switch`) and the seed chip. `.icon-button`, `.theme-switch`, `.switch` and `.seed-chip` set `--fx-tone` for the drawn effects (`drawn-effects.md`) |
| `surfaces.css` | The confidence meter, the question timer of the daily and a timed quiz (`.timer`), paper sheets, the cue, the guess figure, the quiz's right and wrong colours, links, the mock ads (`.mock-ad`, its tones, its `--fx-tone` for the drawn effects, and its motion, which sits inside `prefers-reduced-motion: no-preference`) |
| `map.css` | The province map, live and on the result |
| `daily.css` | The daily's question screen: the title tag, the answer field, the miss and its "did you mean" chips, the tries so far, the rarity badge (`.rarity`, tinted by `--color-rarity-1` to `--color-rarity-5` from `tokens.css`) and the hit panel; ขั้นสูง's title cards (`.title-card`) and the picker's disabled actions (`.text-button[aria-disabled]`); then the result's reveal list, where a mixed question's answer says its title (`.reveal-name-title`) |

## The drawn look

The controls share one look with the mock ads and the theme switch:

- A 2px `--color-line` border. The line is ink 80% into paper, the same line the drawn effects outline with.
- A flat shadow in `--color-drop`, 3px right and 4px down, with no blur. The drop is a grey-blue by day and a night blue by night, so it still shows on the dark page.
- On a `.stock` button, hover lifts the control 1px off a 4px 5px shadow. A press sinks it into the shadow, so the shadow goes to zero, and squashes it to 101.5% by 97%. Release springs back on `--ease-spring`.
- A picked preset (`aria-pressed`) is ink, half sunk.
- Right and wrong options colour their border and shadow in mint or coral.
- Fields (`.stepper`, `.select`) get the line and shadow but no press.
- `--color-knob` is a drawn switch's knob: white by day, lifted off the track by night.

## The daily's title cards

ขั้นสูง on `/rarest` picks titles with `.title-card` buttons (`src/components/title-card.tsx`), not `.stock`, so the quiz's presets keep their look. Each card is an inline SVG at a fixed 160 by 70 aspect ratio, so its paths never stretch:

- **Unpicked: cracked and muted.** A narrow stub has broken off one end and tilts 3° about its outer bottom corner, so a wedge opens at the fracture. Tapered hairlines run out of an impact near the top or bottom edge, and the fracture shows two notches where chips flew off. The card is muted but never faded: the face is `--color-paper-3`, the outline, the cracks and the screentone are `--color-muted`, the tone is fainter and the drop softer. The name stays at `--color-ink-2`, 7:1 against the face by day and 9:1 by night.
- **Hover and focus.** The cracked card lifts to full card stock (`--color-card`, `--color-line`) in one 120 ms transition of registered custom properties. It does not move, and the SVG takes no pointer events, so the pointer can cross the pieces, the gap and the stub without the hover blinking. The focus ring is the global one.
- **Picked (`aria-pressed`): whole ink.** The pieces mend into one whole card in `--color-ink` with `--color-paper` marks, so by night it is light with dark marks. It sits half sunk, as a picked preset does.
- **Seeded.** `crackOf(id)` in `src/lib/crack.ts` draws the fracture, the side, the impact, the hairlines and the chips from the title's id, so a title always cracks the same way and no two titles match.
- **The name never moves and no crack reaches it.** The name sits centred in `NAME` (33 and 10 units in from each edge of the viewBox), placed by percent insets, so its box is the same at every width. The fracture, the hairlines and the chips all stay in the side band between `NAME` and the stub's end of the card. `crack.test.ts` checks this for every title id, and a two-line name fits the box at 360, 390, 640 and 1280 px.
- **Motion.** The mend is the moment the pick lands, about 440 ms: the pieces and chips close in 240 ms, speeding up into the snap, the hairlines shrink, then the whole ink card swaps in and the card pops a size up and back with a glint where it had cracked (`mendEffect`). The break on unpick is quicker, about 320 ms: a small blast at the impact (`breakEffect`) causes it, the card shakes, the hairlines grow, the stub springs off and the chips fly. A card drawn cracked on load never blasts; only a press does. With reduced motion the transitions and the effects are left out, and the card shows cracked or whole at once. Neither plays a sound, as no preset pick does (`sound.md`).
- **เลือกทั้งหมด and ไม่เลือกเลย.** They sit on the heading's line, right-aligned, and each is `aria-disabled` while it would change nothing. They mend or break the cards that change one after another, 30 ms apart (`cardMotion` sets `--stagger`, which every delay waits first).

## Rules

- **Colours and faces come only from `tokens.css`.** No colour or `font-family` literal goes anywhere else (Hallmark gate 48).
- **Component files load in the order `globals.css` lists them.** Every rule sits in `@layer components`, so a rule in a later file beats an equal rule in an earlier one.
- **An override sits after the rule it overrides.** Keep a variant (`.game-card` on `.stock`) and a media query (`.option-key` at 40rem) in the same file as its base rule, after it. Putting one in an earlier file silently loses to the base rule.

## Linting

Hallmark's `sloplint` groups files by folder and does not follow a CSS import inside a `.tsx` file. Run on `src/app` alone, it cannot see `src/styles/base.css` and reports gate 34 ("no overflow-x: clip on html and body") against `layout.tsx`. The rule is in `base.css`, and the built pages compute `overflow-x: clip` on both `html` and `body` (checked on 2026-11-25). Treat that one finding as a false positive. The render tier, run with `--render --url`, checks the real page.
