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
| `surfaces.css` | The confidence meter, paper sheets, the cue, the guess figure, the quiz's right and wrong colours, links, the mock ads (`.mock-ad`, its tones, its `--fx-tone` for the drawn effects, and its motion, which sits inside `prefers-reduced-motion: no-preference`) |
| `map.css` | The province map, live and on the result |
| `daily.css` | The daily's question screen: the title tag, the timer, the answer field, the miss and its "did you mean" chips, the tries so far, the rarity badge (`.rarity`, tinted by `--color-rarity-1` to `--color-rarity-5` from `tokens.css`) and the hit panel; ขั้นสูง's title cards (`.title-card`); then the result's reveal list, where a mixed question's answer says its title (`.reveal-name-title`) |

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

- **Whole.** Card stock with the drawn look: the 2px line, the flat drop (a `drop-shadow` filter on the SVG, so it follows the pieces), a screentone that fades from the top-right corner, and a thin inner frame. The name is Mali, centred.
- **Picked (`aria-pressed`).** The card cracks, like a manga impact frame. It swaps at once for two ink pieces. The piece on one side breaks off and tilts 2° about its outer bottom corner, so a wedge opens at the fracture. Tapered hairlines run out of an impact near the top or bottom edge, away from the name. Two chips fly off the fracture and leave notches. The card sits half sunk, as a picked preset does.
- **Seeded.** `crackOf(id)` in `src/lib/crack.ts` draws the fracture, the side, the impact, the hairlines and the chips from the title's id, so a title always cracks the same way and no two titles match.
- **The name stays whole.** It sits above the SVG and never splits. A halo in the card's own colour clears any crack under its letters.
- **Motion.** All CSS transitions, so a mend is the crack run back. The crack is about 400 ms: the hairlines grow from the impact, the piece springs off, the chips fly and fade. The mend is about 360 ms: the piece and the chips come back, the hairlines shrink, then the whole card fades in over the pieces. With reduced motion the transitions are left out, and the card shows cracked or whole at once. The pick keeps its ticks (`pickEffect`) and plays no sound.
- **Colours.** The whole card uses `--color-card` and `--color-line`. The pieces use `--color-ink` with `--color-paper` marks, so by night they are light with dark cracks.

## Rules

- **Colours and faces come only from `tokens.css`.** No colour or `font-family` literal goes anywhere else (Hallmark gate 48).
- **Component files load in the order `globals.css` lists them.** Every rule sits in `@layer components`, so a rule in a later file beats an equal rule in an earlier one.
- **An override sits after the rule it overrides.** Keep a variant (`.game-card` on `.stock`) and a media query (`.option-key` at 40rem) in the same file as its base rule, after it. Putting one in an earlier file silently loses to the base rule.

## Linting

Hallmark's `sloplint` groups files by folder and does not follow a CSS import inside a `.tsx` file. Run on `src/app` alone, it cannot see `src/styles/base.css` and reports gate 34 ("no overflow-x: clip on html and body") against `layout.tsx`. The rule is in `base.css`, and the built pages compute `overflow-x: clip` on both `html` and `body` (checked on 2026-11-25). Treat that one finding as a false positive. The render tier, run with `--render --url`, checks the real page.
