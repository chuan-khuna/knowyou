/**
 * byou's one door to Sakuga VFX v2: the vendored core and components in
 * `vendor/sakuga-vfx.js` (written by scripts/vendor-sakuga.ts).
 *
 * `loadSakuga` runs once, after hydration, from `SakugaLoader` in the root
 * layout, and never on the server. It loads the bundle, which defines
 * `<sakuga-button>` and `<sakuga-radio>` and sets `window.SakugaFX`. Then it
 * registers byou's Thai words over every upstream word key, draws the effects
 * in the page's tokens (again on each theme change), and sizes the words.
 *
 * The other exports are moments. `press` and `hit` drive a `<sakuga-button>`
 * from the play logic. The rest draw through `SakugaFX` for the controls
 * that have no Sakuga element. Each reads its element's box when called and
 * draws once Sakuga is ready, so a button the press unmounts still gets its
 * effect where it was. Upstream draws nothing under reduced motion.
 */

import { WORDS, type WordId } from "@/lib/sakuga/words";

export type { WordId } from "@/lib/sakuga/words";

/** The upstream word keys the vendored components draw, and the Thai word each one shows. */
export const UPSTREAM_WORDS = {
  don: "pang", // sakuga-button's impact
  pon: "pok", // sakuga-radio's pick
  kacha: "pok", // sakuga-stepper's step
  buon: "kruen", // sakuga-dial entering Turbo
  dododo: "kruen", // sakuga-dial's Overdrive burst
  byun: "fiw", // sakuga-dial's demo sweep, which a readonly dial never plays
} as const satisfies Record<string, WordId>;

/** Upstream's words are sized for a desktop gallery (ปัง! on a button is 176px wide); this brings them to byou's. */
const WORD_SCALE = 0.55;
/** ปัง! from a button's `impact()`, on screen: upstream's 176 at WORD_SCALE. */
const IMPACT_WORD_PX = 176 * WORD_SCALE;
/** How far either side of a button's centre `impact()` draws ปัง!. */
const IMPACT_ROOM = IMPACT_WORD_PX / 2 + 24;
/** The effects palette, as CSS custom properties on :root (tokens.css), resolved to colour strings for the canvas. */
const PALETTE_VARS = {
  fill: "--sk-fx-fill",
  shade: "--sk-fx-shade",
  shadeDeep: "--sk-fx-shade-deep",
  line: "--sk-fx-line",
  accent: "--sk-fx-accent",
  ink: "--sk-fx-ink",
} as const;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
/** How long after the press that ends a play its result may still land. */
const LANDING_WINDOW_MS = 1500;
/** The result lands once the ending press's ปัง! has mostly gone, so the two words never stack. */
const LANDING_DELAY_MS = 700;
/** Matches the CSS twinkle on a mock ad's art tile, so the sparkle lands as the tile settles. */
const SPARKLE_DELAY_MS = 320;
/** How long a mending title card takes to close before it snaps whole, in ms. Matches the mend in daily.css. */
const MEND_SNAP_MS = 240;

type Palette = Record<keyof typeof PALETTE_VARS, string> & { sfx: [string, string] };
type Colour = { col?: string; edge?: string };

/** The part of `window.SakugaFX` byou uses. */
interface SakugaFX {
  readonly version: number;
  readonly P: Palette;
  readonly tune: { sfxSize: number };
  registerWords(words: Record<string, readonly [number, number, string]>): void;
  puff(x: number, y: number, o?: { n?: number; size?: number; vx?: number; vy?: number; life?: number }): void;
  burst(x: number, y: number, o?: { r?: number; spikes?: number; life?: number }): void;
  ticks(x: number, y: number, o?: { n?: number; r?: number; len?: number; dir?: number; fan?: number; life?: number }): void;
  lines(x: number, y: number, o?: { n?: number; dir?: number; len?: number; spread?: number; life?: number }): void;
  kira(x: number, y: number, o?: { r?: number; life?: number }): void;
  sfx(name: string, x: number, y: number, o?: { size?: number; rot?: number; life?: number } & Colour): void;
}

/** A defined `<sakuga-button>`: `impact()` plays the primary press's hit on either variant. */
export interface SakugaButtonElement extends HTMLElement {
  impact(): void;
}

/** A defined `<sakuga-toggle>`. */
export interface SakugaToggleElement extends HTMLElement {
  checked: boolean;
}

/** A defined `<sakuga-stepper>`: its value is a whole number in its range. */
export interface SakugaStepperElement extends HTMLElement {
  value: number;
}

/** A defined `<sakuga-dial>`, from 0 to 2. Setting `value` once it is set up sweeps the needle there. */
export interface SakugaDialElement extends HTMLElement {
  value: number;
}

declare global {
  interface Window {
    SakugaFX?: SakugaFX;
  }
}

let ready: Promise<SakugaFX | null> | null = null;

/** Loads Sakuga once: defines its elements, then registers byou's words and palette. Safe to call again. */
export function loadSakuga(): Promise<SakugaFX | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  return (ready ??= import("@/lib/sakuga/vendor/sakuga-vfx").then(
    () => {
      const fx = window.SakugaFX!;
      // Every vendored file has run by now, so no later file's registerWords can put a katakana word back.
      fx.registerWords({
        ...WORDS,
        ...Object.fromEntries(Object.entries(UPSTREAM_WORDS).map(([key, id]) => [key, WORDS[id]])),
      });
      fx.tune.sfxSize = WORD_SCALE;
      syncPalette(fx);
      const resync = () => syncPalette(fx);
      new MutationObserver(resync).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      matchMedia("(prefers-color-scheme: dark)").addEventListener("change", resync);
      return fx;
    },
    () => {
      ready = null;
      return null;
    },
  ));
}

/** Sets `SakugaFX.P` from the page's tokens, read through a hidden probe, since the canvas takes only colour strings. */
function syncPalette(fx: SakugaFX): void {
  const probe = document.createElement("span");
  probe.hidden = true;
  document.body.append(probe);
  for (const [key, name] of Object.entries(PALETTE_VARS) as [keyof typeof PALETTE_VARS, string][]) {
    probe.style.color = `var(${name})`;
    fx.P[key] = getComputedStyle(probe).color;
  }
  probe.remove();
  // Solid words are the line colour edged in the card colour.
  fx.P.sfx = [fx.P.line, fx.P.fill];
}

function calm(): boolean {
  return matchMedia(REDUCED_MOTION).matches;
}

/** `el`'s box in page coordinates, which the core draws in. */
function pageBox(el: Element) {
  const box = el.getBoundingClientRect();
  const left = box.left + scrollX;
  const top = box.top + scrollY;
  return { left, top, right: left + box.width, bottom: top + box.height, cx: left + box.width / 2, cy: top + box.height / 2, width: box.width, height: box.height };
}

type PageBox = ReturnType<typeof pageBox>;

/** Reads `el`'s box now, then draws `effect` once Sakuga is ready. */
function draw(el: Element | null | undefined, effect: (fx: SakugaFX, box: PageBox) => void): void {
  if (!el?.isConnected) return;
  const box = pageBox(el);
  void loadSakuga().then((fx) => {
    if (fx) effect(fx, box);
  });
}

/**
 * Sound word `id`, `px` wide on screen, centred at page point (x, y) but kept
 * inside the viewport. Upstream scales every word by WORD_SCALE; byou's own
 * sizes are screen pixels, so this undoes it.
 */
function word(fx: SakugaFX, id: WordId, x: number, y: number, px: number, opts: { rot?: number; life?: number; hollow?: boolean } = {}): void {
  const [w, h] = WORDS[id];
  const halfW = px / 2 + 6;
  const halfH = (px * h) / w / 2 + 6;
  const cx = Math.min(Math.max(x, scrollX + halfW), scrollX + innerWidth - halfW);
  const cy = Math.min(Math.max(y, scrollY + halfH), scrollY + innerHeight - halfH);
  const colour = opts.hollow ? { col: fx.P.fill, edge: fx.P.line } : {};
  fx.sfx(id, cx, cy, { size: px / fx.tune.sfxSize, rot: opts.rot, life: opts.life, ...colour });
}

/** A quick spring squash on a control that draws its own press, for a key press with no `:active`. */
function squash(el: Element): void {
  if (calm()) return;
  el.animate(
    [{ scale: "1" }, { scale: "1.06 0.86", offset: 0.25 }, { scale: "0.97 1.04", offset: 0.6 }, { scale: "1" }],
    { duration: 320, easing: "ease-out" },
  );
}

// ───────── a sakuga-button from the play logic ─────────

/**
 * Presses a `<sakuga-button>` as a tap would, for a key that answers or moves
 * on without touching it: it clicks the button inside, so the element plays
 * its own reaction and the click reaches React's handler. Before Sakuga has
 * defined the element, the host itself is clicked.
 */
export function press(host: Element | null | undefined): void {
  if (!(host instanceof HTMLElement)) return;
  const inner = host.shadowRoot?.querySelector("button");
  (inner ?? host).click();
}

/**
 * The press that ends a play: the button's full hit, with ปัง!, whatever its
 * variant, and the result heading lands when it shows (`resultLanding`).
 * `impact()` centres ปัง! on the button and can't move it, so a button too
 * near the screen's edge for the word, such as ข้ามข้อนี้, gets the same hit
 * drawn here, with the word kept on screen.
 */
export function hit(host: Element | null | undefined): void {
  expectLanding();
  if (!(host instanceof HTMLElement) || !host.isConnected) return;
  const box = host.getBoundingClientRect();
  const centre = box.left + box.width / 2;
  if ("impact" in host && centre >= IMPACT_ROOM && centre <= innerWidth - IMPACT_ROOM) {
    (host as SakugaButtonElement).impact();
    return;
  }
  squash(host);
  draw(host, (fx, page) => {
    fx.burst(page.cx, page.cy, { r: 44, spikes: 14 });
    fx.puff(page.cx, page.cy, { n: 6, size: 12, life: 0.8 });
    fx.ticks(page.cx, page.cy, { n: 6, r: 30, len: 20, life: 0.45 });
    word(fx, "pang", page.cx, page.cy - 70, IMPACT_WORD_PX, { rot: -0.12, life: 1.05 });
  });
}

/** True when a key event started on a button, even one inside a Sakuga element's shadow root. */
export function fromButton(event: Event): boolean {
  return event.composedPath()[0] instanceof HTMLButtonElement;
}

// ───────── the result landing ─────────

let landingAt = 0;

/** A play just finished, with no press to hit (a timeout, the reveal switched off): its result should land. */
export function expectLanding(): void {
  landingAt = performance.now();
}

/**
 * The result heading just showed: a burst just past the end of its last line,
 * a fan of ticks, and a hollow ตึ้ง!! on the burst, if a play finished a
 * moment ago. A result restored after a refresh shows no landing.
 */
export function resultLanding(el: Element | null): void {
  if (!el || !landingAt || performance.now() - landingAt > LANDING_WINDOW_MS) return;
  landingAt = 0;
  setTimeout(() => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const lines = range.getClientRects();
    const end = lines[lines.length - 1];
    draw(el, (fx, box) => {
      const r = 38;
      // Past the end of the last line, so it frames the words; kept inside the viewport.
      const x = end ? Math.min(end.right + scrollX + r * 1.2, scrollX + innerWidth - r - 6) : box.cx;
      const y = end ? end.top + scrollY + end.height / 2 : box.cy;
      fx.burst(x, y, { r, spikes: 13, life: 0.4 });
      fx.ticks(x, y, { n: 5, r: r + 4, len: 12, dir: -Math.PI / 2, fan: 0.55, life: 0.45 });
      word(fx, "tueng", x, y - r * 0.7, 96, { rot: -0.12, life: 1, hollow: true });
    });
  }, LANDING_DELAY_MS);
}

// ───────── the controls with no Sakuga element ─────────

/** A press on a mock ad at page point (x, y): a small impact, a puff of smoke, and `id` above it. */
export function pressEffect(el: Element, x: number, y: number, id: WordId): void {
  draw(el, (fx) => {
    fx.burst(x, y, { r: 30, spikes: 11 });
    fx.puff(x + 16, y - 4, { n: 4, size: 9, vy: -14, life: 0.7 });
    word(fx, id, x - 4, y - 36, 52, { life: 0.8 });
  });
}

/** One sparkle on the top-right corner of `el`, once it has settled into place. */
export function entranceSparkle(el: Element): void {
  setTimeout(() => draw(el, (fx, box) => fx.kira(box.right - 8, box.top + 8, { r: 8 })), SPARKLE_DELAY_MS);
}

/** A successful copy from `el`: it squashes, ติ๊ง! lands just above it, and its right end glints and throws a small fan of ticks. */
export function copyEffect(el: Element): void {
  squash(el);
  draw(el, (fx, box) => {
    word(fx, "ting", box.cx, box.top - 18, 44, { life: 0.8 });
    fx.kira(box.right - 4, box.cy, { r: 7 });
    fx.ticks(box.right, box.top, { dir: -1, n: 3, r: 5, len: 12, fan: 0.36, life: 0.5 });
  });
}

/** A drawn switch's knob setting off, moving `dir` (1 right, -1 left): speed lines streak out behind it as it smears. */
export function dashEffect(knob: Element, dir: number): void {
  draw(knob, (fx, box) => {
    setTimeout(() => fx.lines(dir > 0 ? box.left + 2 : box.right - 2, box.cy, { n: 4, dir: dir > 0 ? Math.PI : 0, len: 16, spread: 6, life: 0.24 }), 70);
  });
}

/**
 * The theme switch's knob slamming into the far end, as the new theme starts
 * to show: a small impact at the end it hit, wedges flying off that end, then
 * a sun flare (to light) or a few stars (to dark).
 */
export function slamEffect(knob: Element, dark: boolean): void {
  draw(knob, (fx, box) => {
    const edge = dark ? box.right : box.left;
    fx.burst(edge, box.cy, { r: 12, spikes: 9, life: 0.26 });
    fx.ticks(edge, box.cy, { n: 3, r: 10, len: 9, dir: dark ? 0 : Math.PI, fan: 0.55, life: 0.4 });
    if (dark) {
      fx.kira(box.left - 14, box.top - 2, { r: 6, life: 0.55 });
      fx.kira(box.cx - 26, box.bottom + 4, { r: 5, life: 0.5 });
      fx.kira(box.cx + 2, box.top - 12, { r: 8, life: 0.6 });
    } else {
      fx.ticks(box.cx, box.cy, { dir: -Math.PI / 2, n: 5, r: 15, len: 8, fan: 0.6, life: 0.45 });
    }
  });
}

/** A drawn switch's knob reaching its end: turning on, a small impact, wedges off the end and ติ๊ง! above; turning off, one small puff. */
export function switchEffect(knob: Element, on: boolean): void {
  draw(knob, (fx, box) => {
    if (on) {
      fx.burst(box.right, box.cy, { r: 11, spikes: 9, life: 0.26 });
      fx.ticks(box.right, box.cy, { n: 3, r: 10, len: 9, dir: 0, fan: 0.55, life: 0.4 });
      word(fx, "ting", box.cx - 4, box.top - 20, 46, { life: 0.7 });
    } else {
      fx.puff(box.left - 2, box.cy - 2, { n: 3, size: 7, vx: -10, vy: -10, life: 0.5 });
    }
  });
}

/** The sound switch: it squashes; turning on throws sound waves and a small ป๊อก, turning off one small puff. */
export function soundEffect(el: Element, on: boolean): void {
  squash(el);
  draw(el, (fx, box) => {
    if (on) {
      fx.ticks(box.right - 10, box.cy, { dir: 0, n: 3, r: 8, len: 9, fan: 0.5, life: 0.45 });
      word(fx, "pok", box.cx, box.bottom + 10, 36, { life: 0.6 });
    } else {
      fx.puff(box.cx + 8, box.cy - 4, { n: 3, size: 7, vy: -12, life: 0.5 });
    }
  });
}

/** A point on an element as fractions of its box: (0, 0) its top-left corner, (1, 1) its bottom-right. */
export interface BoxPoint {
  x: number;
  y: number;
}

/**
 * A picked title card on the daily breaking again: a small blast at the
 * crack's impact `at` causes it. A jagged star, wedges flying off away from
 * the name, a wisp of smoke, and a quick shake of the card. The card's own
 * chips fly in CSS (daily.css). Starts `delay` ms in; gone about 0.35 s later.
 * A `quiet` blast, for one card of many breaking at once, is the star alone,
 * smaller, so a row of them reads as a chain and not a mess.
 */
export function breakEffect(el: Element, at: BoxPoint, { delay = 0, quiet = false } = {}): void {
  if (calm()) return;
  el.animate([{ rotate: "0deg" }, { rotate: "-2.4deg", offset: 0.2 }, { rotate: "1.8deg", offset: 0.45 }, { rotate: "-0.8deg", offset: 0.7 }, { rotate: "0deg" }], {
    duration: 260,
    delay,
    easing: "ease-out",
  });
  after(delay, () =>
    draw(el, (fx, box) => {
      const x = box.left + at.x * box.width;
      const y = box.top + at.y * box.height;
      // Up from an impact near the top edge, down from one near the bottom, tilted toward the card's nearer end, away from its name.
      const outward = at.x < 0.5 ? -1 : 1;
      const dir = (at.y < 0.5 ? -Math.PI / 2 : Math.PI / 2) + outward * (at.y < 0.5 ? -0.5 : 0.5);
      if (quiet) return fx.burst(x, y, { r: 10, spikes: 9, life: 0.24 });
      fx.burst(x, y, { r: 13, spikes: 10, life: 0.28 });
      fx.ticks(x, y, { n: 5, r: 15, len: 9, dir, fan: 0.75, life: 0.34 });
      fx.puff(x + outward * 8, y, { n: 3, size: 6, vx: outward * 16, vy: at.y < 0.5 ? -12 : 12, life: 0.4 });
    }),
  );
}

/** Runs `run` after `ms`, or now when `ms` is 0, so a lone toggle's effect reads the card as it was pressed. */
function after(ms: number, run: () => void): void {
  if (ms > 0) setTimeout(run, ms);
  else run();
}

/**
 * An unpicked title card mending whole: as its pieces close (daily.css), it
 * snaps, a size up and back, and a glint goes off where it had cracked, with
 * three ticks off its top-right corner. Starts `delay` ms in.
 */
export function mendEffect(el: Element, at: BoxPoint, delay = 0): void {
  if (calm()) return;
  el.animate([{ scale: "1" }, { scale: "1.06 1.08", offset: 0.35 }, { scale: "0.98", offset: 0.7 }, { scale: "1" }], {
    duration: 200,
    delay: delay + MEND_SNAP_MS,
    easing: "ease-out",
  });
  setTimeout(() => {
    draw(el, (fx, box) => {
      fx.kira(box.left + at.x * box.width, box.top + at.y * box.height, { r: 8, life: 0.45 });
      fx.ticks(box.right - 6, box.top + 6, { n: 3, r: 6, len: 10, dir: -0.8, fan: 0.45, life: 0.4 });
    });
  }, delay + MEND_SNAP_MS);
}
