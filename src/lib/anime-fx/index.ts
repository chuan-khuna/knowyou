/**
 * byou's drawn effects: one export per moment. The core (`core.ts`, forked
 * from Sakuga VFX) draws on one fixed canvas that takes no pointer events,
 * and loads on the first effect, so a page that never fires one never
 * downloads it. With a reduced-motion preference nothing loads and nothing
 * draws.
 *
 * Each moment reads its element's colours and box when it is called, while
 * the element is still on the page, and draws once the core is ready. So a
 * button that the press unmounts (an answer, เริ่มเลย) still gets its effect
 * where it was.
 *
 * Colours are the page's tokens plus one tone, the `--fx-tone` of the element
 * an effect belongs to (`controls.css`, `surfaces.css`), read at every effect,
 * so an effect always draws in the theme showing at that moment.
 *
 * A sound word, and the impact it sits on, never covers text or a control:
 * it lands at the free spot nearest where its moment wants it, judged a frame
 * later against the page as it then is (`placeClear`).
 */

import type { Palette } from "@/lib/anime-fx/core";
import { clearSpot, union, type Box } from "@/lib/anime-fx/place";
import type { WordId } from "@/lib/anime-fx/words";

export type { WordId } from "@/lib/anime-fx/words";

type Core = typeof import("@/lib/anime-fx/core");

/** The effects' palette as CSS colours, resolved inside the element an effect belongs to. */
const PALETTE: Palette = {
  fill: "var(--color-card)",
  shade: "color-mix(in oklch, var(--fx-tone, var(--color-accent-2)) 20%, var(--color-card))",
  line: "var(--color-line)",
  accent: "color-mix(in oklch, var(--fx-tone, var(--color-accent-2)) 55%, var(--color-card))",
};
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
/** Matches the CSS twinkle on a mock ad's art tile, so the sparkle lands as the tile settles. */
const SPARKLE_DELAY_MS = 320;
/** How long after the press that ends a play its result may still land. */
const LANDING_WINDOW_MS = 1500;
/** The result lands just after the press's burst has peaked. */
const LANDING_DELAY_MS = 180;
/** What a sound word and its impact keep clear of, besides text. */
const CONTROLS = "button, a[href], input, select, textarea, [role='button'], [role='switch']";
/** The room they leave around the text and controls they keep clear of, in px. */
const CLEAR_GAP = 4;
/** How far a start or a result landing may move from where it was wanted to find room, in px. */
const LANDING_REACH = 200;
/** เริ่มเลย's impact around its point: the burst's star (1.35 × its radius of 40) and the two puffs as they drift out. */
const START_IMPACT: Box = { left: -80, top: -54, right: 80, bottom: 54 };

type WordOptions = { size: number } & NonNullable<Parameters<Core["word"]>[4]>;

let core: Promise<Core | null> | null = null;

function calm(): boolean {
  return typeof window === "undefined" || matchMedia(REDUCED_MOTION).matches;
}

function loadCore(): Promise<Core | null> {
  return (core ??= import("@/lib/anime-fx/core").catch(() => {
    core = null;
    return null;
  }));
}

/** Starts fetching the core, for a screen that will fire an effect soon. */
export function warmEffects(): void {
  if (!calm()) void loadCore();
}

/** Resolves PALETTE inside `from` to plain colour strings the canvas takes. */
function paletteOf(from: Element): Palette {
  const probe = document.createElement("span");
  probe.hidden = true;
  from.append(probe);
  const read = (colour: string) => {
    probe.style.color = colour;
    return getComputedStyle(probe).color;
  };
  const palette = { fill: read(PALETTE.fill), shade: read(PALETTE.shade), line: read(PALETTE.line), accent: read(PALETTE.accent) };
  probe.remove();
  return palette;
}

/** `el`'s box in page coordinates, which the core draws in. */
function pageBox(el: Element) {
  const box = el.getBoundingClientRect();
  const left = box.left + scrollX;
  const top = box.top + scrollY;
  return { left, top, right: left + box.width, bottom: top + box.height, cx: left + box.width / 2, cy: top + box.height / 2, width: box.width };
}

type PageBox = ReturnType<typeof pageBox>;

/** Reads `el`'s colours and box now, then draws `effect` once the core is ready. */
function draw(el: Element | null | undefined, effect: (fx: Core, P: Palette, box: PageBox) => void): void {
  if (!el || !el.isConnected || calm()) return;
  const P = paletteOf(el);
  const box = pageBox(el);
  void loadCore().then((fx) => {
    if (fx) effect(fx, P, box);
  });
}

/** A quick spring squash on a button that has no `:active` to show it, as after a double-click or Enter. */
function squash(el: Element): void {
  if (calm()) return;
  el.animate(
    [{ scale: "1" }, { scale: "1.06 0.86", offset: 0.25 }, { scale: "0.97 1.04", offset: 0.6 }, { scale: "1" }],
    { duration: 320, easing: "ease-out" },
  );
}

/** Every control and line of text showing in the viewport, in page coordinates, except those inside `own`. */
function takenBoxes(own?: Element): Box[] {
  const boxes: Box[] = [];
  const keep = (r: Box) => {
    if (r.right - r.left < 2 || r.bottom - r.top < 2 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return;
    boxes.push({ left: r.left + scrollX, top: r.top + scrollY, right: r.right + scrollX, bottom: r.bottom + scrollY });
  };
  for (const control of document.body.querySelectorAll(CONTROLS)) {
    if (!own?.contains(control)) keep(control.getBoundingClientRect());
  }
  const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = texts.nextNode(); node; node = texts.nextNode()) {
    const parent = node.parentElement;
    if (!parent || !node.nodeValue?.trim() || own?.contains(parent)) continue;
    // Each line is cut to its element's box, so screen-reader-only text, in a 1px box, takes no room.
    const clip = parent.getBoundingClientRect();
    range.selectNodeContents(node);
    for (const line of range.getClientRects()) {
      keep({ left: Math.max(line.left, clip.left), top: Math.max(line.top, clip.top), right: Math.min(line.right, clip.right), bottom: Math.min(line.bottom, clip.bottom) });
    }
  }
  return boxes;
}

/** One part of an effect: the box it takes around the effect's point, and how it draws there. */
interface Part {
  readonly extent: Box;
  readonly draw: (x: number, y: number) => void;
}

/** Sound word `id`, `dy` below the effect's point, as a part: it takes its box at its biggest, as it lands. */
function wordPart(fx: Core, P: Palette, id: WordId, dy: number, opts: WordOptions): Part {
  const { w, h } = fx.wordReach(id, opts);
  return { extent: { left: -w, top: dy - h, right: w, bottom: dy + h }, draw: (x, y) => fx.word(P, id, x, y + dy, opts) };
}

/**
 * Draws a sound word, and the impact it sits on, at the free spot nearest
 * `want`: where neither covers text or a control and both stay inside the
 * viewport. It waits a frame, so a press that swaps the screen (เริ่มเลย,
 * เล่นอีกครั้ง) is judged against the screen that replaced it. When the pair
 * has no room within `reach`, the impact stays at `want`, brief as it is,
 * and the word lands alone at its own free spot, or not at all. Text and
 * controls inside `own` don't count, so a mock ad's word lands on the ad.
 */
function placeClear(want: PagePoint, word: Part, reach: number, { impact, own }: { impact?: Part; own?: Element } = {}): void {
  requestAnimationFrame(() => {
    const taken = takenBoxes(own);
    const view = { left: scrollX, top: scrollY, right: scrollX + innerWidth, bottom: scrollY + innerHeight };
    const spotFor = (parts: readonly Part[]) => {
      const { left, top, right, bottom } = union(parts.map((part) => part.extent));
      return clearSpot(want, { left: left - CLEAR_GAP, top: top - CLEAR_GAP, right: right + CLEAR_GAP, bottom: bottom + CLEAR_GAP }, taken, view, reach);
    };
    // The word draws last, on top of its impact.
    const pair = impact ? spotFor([impact, word]) : null;
    impact?.draw(pair?.x ?? want.x, pair?.y ?? want.y);
    const spot = pair ?? spotFor([word]);
    if (spot) word.draw(spot.x, spot.y);
  });
}

/** A sound word on its own, at the free spot nearest (x, y) within twice its size. */
function soundWord(fx: Core, P: Palette, id: WordId, x: number, y: number, opts: WordOptions, own?: Element): void {
  placeClear({ x, y }, wordPart(fx, P, id, 0, opts), opts.size * 2, { own });
}

/** A point in page coordinates. */
export interface PagePoint {
  x: number;
  y: number;
}

/**
 * Where a press landed, from its click event: the pointer for a tap or click,
 * nothing for a key press (Enter, Space), which has no point.
 */
export function pressPoint(event: { pageX: number; pageY: number; detail: number }): PagePoint | undefined {
  return event.detail > 0 ? { x: event.pageX, y: event.pageY } : undefined;
}

// ───────── a play ─────────

/** An answer that moves the play on: a few ticks and one small puff off the press point, or the button's right end for a key. */
export function answerEffect(el: Element | null | undefined, at?: PagePoint): void {
  draw(el, (fx, P, box) => {
    const x = at?.x ?? box.right - 28;
    const y = at?.y ?? box.cy;
    fx.ticks(P, x, y, { n: 3, r: 12, len: 8, dir: -Math.PI / 2, fan: 0.5, life: 0.36 });
    fx.puff(P, x + 10, y - 2, { n: 3, size: 7, vy: -14, life: 0.5 });
  });
}

/**
 * The press that ends a play: the answer's own small effect, and the result
 * heading lands when it shows (`resultLanding`). The hit and its word belong
 * to the result, so the screen never shows two words at once.
 */
export function finishEffect(el: Element | null | undefined, at?: PagePoint): void {
  if (!at && el) squash(el);
  answerEffect(el, at);
  expectLanding();
}

/**
 * เริ่มเลย or เล่นอีกครั้ง: the button squashes, a burst goes off where it was
 * pressed, and ปัง! lands above it. The press swaps the screen, so the burst
 * and the word land on the next screen, at the free spot nearest the press.
 */
export function startEffect(el: Element | null | undefined, at?: PagePoint): void {
  if (el) squash(el);
  draw(el, (fx, P, box) => {
    const impact = (x: number, y: number) => {
      fx.burst(P, x, y, { r: 40, spikes: 12 });
      fx.puff(P, x - 46, y + 4, { n: 4, size: 9, vx: -22, vy: -10, life: 0.65 });
      fx.puff(P, x + 46, y + 4, { n: 4, size: 9, vx: 22, vy: -10, life: 0.65 });
    };
    const want = { x: at?.x ?? box.cx, y: at?.y ?? box.cy };
    placeClear(want, wordPart(fx, P, "pang", -58, { size: 80, life: 0.8 }), LANDING_REACH, { impact: { extent: START_IMPACT, draw: impact } });
  });
}

/** ข้อต่อไป after a reveal: the button squashes and throws a few ticks off its right end. */
export function nextEffect(el: Element | null | undefined): void {
  if (el) squash(el);
  draw(el, (fx, P, box) => {
    fx.ticks(P, box.right - 12, box.top + 6, { n: 3, r: 6, len: 10, dir: -0.8, fan: 0.45, life: 0.4 });
  });
}

// ───────── the result landing ─────────

let landingAt = 0;

/** A play just finished: its result heading should land when it shows. */
export function expectLanding(): void {
  landingAt = performance.now();
}

/**
 * The result heading just showed: a larger burst and ตึ้ง!! on it, if a play
 * finished a moment ago. A result restored after a refresh shows no landing.
 */
export function resultLanding(el: Element | null): void {
  if (!el || !landingAt || performance.now() - landingAt > LANDING_WINDOW_MS) return;
  landingAt = 0;
  setTimeout(() => {
    // The burst goes off just past the end of the heading's last line, so it frames the words instead of covering them.
    const range = document.createRange();
    range.selectNodeContents(el);
    const lines = range.getClientRects();
    const end = lines[lines.length - 1];
    draw(el, (fx, P, box) => {
      const r = 38;
      const impact = (x: number, y: number) => {
        fx.burst(P, x, y, { r, spikes: 13, life: 0.4 });
        fx.ticks(P, x, y, { n: 5, r: r + 4, len: 12, dir: -Math.PI / 2, fan: 0.55, life: 0.45 });
      };
      const x = end ? Math.min(end.right + scrollX + r * 1.2, scrollX + innerWidth - r - 6) : box.cx;
      const want = { x, y: end ? end.top + scrollY + end.height / 2 : box.cy };
      // The word sits on the impact, as manga letters a hit. When the heading fills its line, the pair moves to the nearest free spot.
      const word = wordPart(fx, P, "tueng", -r * 0.7, { size: 96, rot: -0.12, life: 1, hollow: true });
      const star = r * 1.35;
      placeClear(want, word, LANDING_REACH, { impact: { extent: { left: -star, top: -star, right: star, bottom: star }, draw: impact } });
    });
  }, LANDING_DELAY_MS);
}

// ───────── the page chrome ─────────

/** A press on a mock ad at page point (x, y): a small impact, a puff of smoke, and `word` above it. */
export function pressEffect(el: Element, x: number, y: number, word: WordId): void {
  draw(el, (fx, P) => {
    fx.burst(P, x, y, { r: 30, spikes: 11 });
    fx.puff(P, x + 16, y - 4, { n: 4, size: 9, vy: -14, life: 0.7 });
    soundWord(fx, P, word, x - 4, y - 36, { size: 52, life: 0.8 }, el);
  });
}

/** One sparkle on the top-right corner of `el`, once it has settled into place. */
export function entranceSparkle(el: Element): void {
  setTimeout(() => draw(el, (fx, P, box) => fx.kira(P, box.right - 8, box.top + 8, { r: 8 })), SPARKLE_DELAY_MS);
}

/** A successful copy from `el`: it squashes, ติ๊ง! lands just above it, and its right end glints and throws a small fan of ticks. */
export function copyEffect(el: Element): void {
  squash(el);
  draw(el, (fx, P, box) => {
    soundWord(fx, P, "ting", box.cx, box.top - 18, { size: 44, life: 0.8 });
    fx.kira(P, box.right - 4, box.cy, { r: 7 });
    fx.ticks(P, box.right, box.top, { dir: -1, n: 3, r: 5, len: 12, fan: 0.36, life: 0.5 });
  });
}

/** The theme switch's knob setting off, moving `dir` (1 right, -1 left): speed lines streak out behind it as it smears. */
export function dashEffect(knob: Element, dir: number): void {
  draw(knob, (fx, P, box) => {
    setTimeout(() => fx.lines(P, dir > 0 ? box.left + 2 : box.right - 2, box.cy, { n: 4, dir: dir > 0 ? Math.PI : 0, len: 16, spread: 6, life: 0.24 }), 70);
  });
}

/**
 * The theme switch's knob slamming into the far end, as the new theme starts
 * to show: a small impact at the end it hit, wedges flying off that end, then
 * a sun flare (to light) or a few stars (to dark).
 */
export function slamEffect(knob: Element, dark: boolean): void {
  draw(knob, (fx, P, box) => {
    const dir = dark ? 1 : -1;
    const edge = dark ? box.right : box.left;
    fx.burst(P, edge, box.cy, { r: 12, spikes: 9, life: 0.26 });
    fx.ticks(P, edge, box.cy, { n: 3, r: 10, len: 9, dir: dark ? 0 : Math.PI, fan: 0.55, life: 0.4 });
    if (dark) {
      fx.kira(P, box.left - 14, box.top - 2, { r: 6, life: 0.55 });
      fx.kira(P, box.cx - 26, box.bottom + 4, { r: 5, life: 0.5 });
      fx.kira(P, box.cx + 2 * dir, box.top - 12, { r: 8, life: 0.6 });
    } else {
      fx.ticks(P, box.cx, box.cy, { dir: -Math.PI / 2, n: 5, r: 15, len: 8, fan: 0.6, life: 0.45 });
    }
  });
}

/** A drawn switch's knob reaching its end: turning on, a small impact, wedges off the end and ติ๊ง! above; turning off, one small puff. */
export function switchEffect(knob: Element, on: boolean): void {
  draw(knob, (fx, P, box) => {
    if (on) {
      fx.burst(P, box.right, box.cy, { r: 11, spikes: 9, life: 0.26 });
      fx.ticks(P, box.right, box.cy, { n: 3, r: 10, len: 9, dir: 0, fan: 0.55, life: 0.4 });
      soundWord(fx, P, "ting", box.cx - 4, box.top - 20, { size: 46, life: 0.7 });
    } else {
      fx.puff(P, box.left - 2, box.cy - 2, { n: 3, size: 7, vx: -10, vy: -10, life: 0.5 });
    }
  });
}

/** A field's value changing under a press: it pops a size up and springs back. */
function pop(el: Element | null | undefined): void {
  if (!el || calm()) return;
  el.animate([{ scale: "1" }, { scale: "1.22", offset: 0.3 }, { scale: "0.96", offset: 0.65 }, { scale: "1" }], { duration: 300, easing: "ease-out" });
}

/** − or + beside a number field: the button squashes, wedges fly off its outer side, and the number pops. */
export function stepEffect(button: Element, field: Element | null, dir: -1 | 1): void {
  squash(button);
  pop(field);
  draw(button, (fx, P, box) => {
    const x = dir > 0 ? box.right - 4 : box.left + 4;
    fx.ticks(P, x, box.cy, { n: 3, r: 6, len: 9, dir: dir > 0 ? 0 : Math.PI, fan: 0.5, life: 0.36 });
  });
}

/** The dice beside the seed code: the die tumbles a full turn, the new code pops, and a glint and a puff go off at the die. */
export function rollEffect(button: Element, field: Element | null): void {
  pop(field);
  if (!calm()) {
    button.querySelector("svg")?.animate(
      [{ rotate: "0deg", scale: "1" }, { rotate: "200deg", scale: "1.3", offset: 0.5 }, { rotate: "380deg", scale: "0.9", offset: 0.8 }, { rotate: "360deg", scale: "1" }],
      { duration: 420, easing: "ease-out" },
    );
  }
  draw(button, (fx, P, box) => {
    fx.puff(P, box.left + 4, box.bottom - 4, { n: 3, size: 6, vx: -10, vy: -8, life: 0.45 });
    fx.kira(P, box.right - 2, box.top + 2, { r: 8, life: 0.5 });
  });
}

/** A preset picked among several: three ticks fly off its top-right corner. */
export function pickEffect(el: Element): void {
  draw(el, (fx, P, box) => {
    fx.ticks(P, box.right - 6, box.top + 6, { n: 3, r: 6, len: 10, dir: -0.8, fan: 0.45, life: 0.4 });
  });
}

/** A point on an element as fractions of its box: (0, 0) its top-left corner, (1, 1) its bottom-right. */
export interface BoxPoint {
  x: number;
  y: number;
}

/** How long a mending title card takes to close before it snaps whole, in ms. Matches the mend in daily.css. */
const MEND_SNAP_MS = 240;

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
  later(delay, () => draw(el, (fx, P, box) => {
    const x = box.left + at.x * box.width;
    const y = box.top + at.y * (box.bottom - box.top);
    // Up from an impact near the top edge, down from one near the bottom, tilted toward the card's nearer end, away from its name.
    const outward = at.x < 0.5 ? -1 : 1;
    const dir = (at.y < 0.5 ? -Math.PI / 2 : Math.PI / 2) + outward * (at.y < 0.5 ? -0.5 : 0.5);
    if (quiet) return fx.burst(P, x, y, { r: 10, spikes: 9, life: 0.24 });
    fx.burst(P, x, y, { r: 13, spikes: 10, life: 0.28 });
    fx.ticks(P, x, y, { n: 5, r: 15, len: 9, dir, fan: 0.75, life: 0.34 });
    fx.puff(P, x + outward * 8, y, { n: 3, size: 6, vx: outward * 16, vy: at.y < 0.5 ? -12 : 12, life: 0.4 });
  }));
}

/** Runs `run` after `ms`, or now when `ms` is 0, so a lone toggle's effect reads the card as it was pressed. */
function later(ms: number, run: () => void): void {
  if (ms > 0) setTimeout(run, ms);
  else run();
}

/**
 * An unpicked title card mending whole: as its pieces close (daily.css), it
 * snaps, a size up and back, and a glint goes off where it had cracked, with
 * the pick's ticks off its top-right corner. Starts `delay` ms in.
 */
export function mendEffect(el: Element, at: BoxPoint, delay = 0): void {
  if (calm()) return;
  el.animate([{ scale: "1" }, { scale: "1.06 1.08", offset: 0.35 }, { scale: "0.98", offset: 0.7 }, { scale: "1" }], {
    duration: 200,
    delay: delay + MEND_SNAP_MS,
    easing: "ease-out",
  });
  setTimeout(() => {
    draw(el, (fx, P, box) => {
      fx.kira(P, box.left + at.x * box.width, box.top + at.y * (box.bottom - box.top), { r: 8, life: 0.45 });
      fx.ticks(P, box.right - 6, box.top + 6, { n: 3, r: 6, len: 10, dir: -0.8, fan: 0.45, life: 0.4 });
    });
  }, delay + MEND_SNAP_MS);
}

/** The sound switch: it squashes; turning on throws sound waves and a small ป๊อก, turning off one small puff. */
export function soundEffect(el: Element, on: boolean): void {
  squash(el);
  draw(el, (fx, P, box) => {
    if (on) {
      fx.ticks(P, box.right - 10, box.cy, { dir: 0, n: 3, r: 8, len: 9, fan: 0.5, life: 0.45 });
      soundWord(fx, P, "pok", box.cx, box.bottom + 10, { size: 36, life: 0.6 });
    } else {
      fx.puff(P, box.cx + 8, box.cy - 4, { n: 3, size: 7, vy: -12, life: 0.5 });
    }
  });
}
