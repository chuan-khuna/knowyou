# Theme switch

How the page picks light or dark, and the switch in the top strip. Code: `src/lib/theme.ts`, `src/lib/theme-script.ts`, `src/components/theme-toggle.tsx`, `src/components/anime-switch.tsx`, and the colour tokens in `src/styles/tokens.css`. Spec: `.scratch/theme-switch/spec.md`.

## How the colours follow the theme

- Each colour token that differs in dark mode is one `light-dark(light, dark)` value in `tokens.css`. There is no `prefers-color-scheme` block.
- `:root` has `color-scheme: light dark`, so with no choice stored the page follows the device, and keeps following it if the device setting changes.
- The switch stores a choice and sets `data-theme="light"` or `"dark"` on `<html>`. `:root[data-theme=…]` pins `color-scheme` to that one scheme.
- Lightning CSS, inside the Tailwind build, compiles `light-dark()` to `--lightningcss-light` and `--lightningcss-dark` fallbacks and sets them wherever `color-scheme` is set. The `data-theme` rules outrank the media-query rule it emits, so a stored choice wins over the device.

## No flash on load

The root layout puts `THEME_INIT_SCRIPT` in `<head>`. It reads `knowyou:theme` from localStorage and sets `data-theme` before the body paints. `<html>` has `suppressHydrationWarning`, because the attribute is not in the server render. The key and the script live in `theme-script.ts`, which has no React import, so the layout (a server component) can import it.

## The switch

- It is an `AnimeSwitch`, upstream's painted `<sakuga-toggle>` (`drawn-effects.md`), shown at 0.46 size, about 50 by 25px. A small moon icon sits before it, and both are one `<label>`, so a tap on the moon flips it too. Its accessible name and `title` are โหมดมืด, its role is `switch`, and `aria-checked` is true in dark mode.
- Off is a grey track with the knob on the left; on is upstream's purple track with the knob on the right and a glint. The frames are painted, in upstream's fixed colours, and do not follow the theme. The user chose this on 2026-12-15.
- One tap flips light and dark. There is no "auto" state; before the first tap the switch shows the device's scheme.
- A flip plays the toggle's own frames: the knob smears across with a torn tail, slams into the end with カチッ!, and the track floods and settles. Turning off plays the dash back. As it starts, the theme changes, and the new theme shows as a circle that grows from the switch until it reaches the farthest corner of the window, in 500 ms, ease-out. The switch wraps the change in `document.startViewTransition`, inside `flushSync`, and animates `clip-path` on `::view-transition-new(root)` once the transition is ready. `base.css` turns off the default cross-fade on the root snapshots, so the old theme stays still beneath the circle. The new page is live under its snapshot, so the switch keeps playing inside the circle.
- Chrome sends pointer events to `<html>` while a view transition runs, so taps during the reveal are dropped. A flip that does land mid-reveal skips the running transition, and its own reveal shows the theme it chose.
- With `prefers-reduced-motion: reduce`, the theme changes at once and the switch shows its end frame. In a browser without `startViewTransition`, the theme changes at once as the switch plays. A change from another tab or from the device's scheme applies at once.
- The switch sets the theme it shows (`setTheme` in `theme.ts`): on is dark.
- The choice is stored under `knowyou:theme`, survives a refresh, and follows other open tabs through the `storage` event. With localStorage blocked it lasts until the page closes.
- It makes no sound.
- The server render shows the switch off; the client corrects it after hydration, as the sound switch does. Until Sakuga loads, the host shows its resting frame from the same sprite sheet (`controls.css`).

## Where it shows

On the home page, beside the sound switch, and in `Shell`'s top strip on every game and quiz screen. `Shell` takes `crowded`: the quiz question and reveal screens and the daily pass it, which hides the switch below `sm` (640px). Those strips already hold the progress chip, the reveal switch, the reset button and the sound switch, and a fifth control pushed the sound switch off a phone screen. Below 352px a crowded strip also hides the switches' icons. The switch stays on the quiz intro and result, on the guessing games, and from `sm` up.
