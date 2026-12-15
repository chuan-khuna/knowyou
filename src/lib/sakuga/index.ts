/**
 * byou's one door to Sakuga VFX v2: the vendored core and components in
 * `vendor/sakuga-vfx.js` (written by scripts/vendor-sakuga.ts).
 *
 * `loadSakuga` runs once, after hydration, from `SakugaLoader` in the root
 * layout, and never on the server. It loads the bundle, which defines the
 * `sakuga-*` elements byou uses and sets `window.SakugaFX`. Then it
 * registers byou's Thai words over every upstream word key, draws the effects
 * in the page's tokens (again on each theme change), and sizes the words.
 *
 * The other exports are moments. `press` and `hit` drive a Sakuga element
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
/**
 * The result lands once the ending press's ปัง! has mostly gone, so the two
 * words never stack: ปัง! lives 1.05 s and holds its size until 0.89 s, so at
 * 1 s it is half its size and shrinking, gone before the slam.
 */
const LANDING_DELAY_MS = 1000;
/** Upstream's dialog: the drop lasts this long before the slam. */
const DROP_MS = 145;
/** After the slam, the content shows as the slab rebounds (upstream's 95 ms), and a dial sweeps once it has. */
const REVEAL_MS = 95;
const SWEEP_MS = 180;
/** Matches the CSS twinkle on a mock ad's art tile, so the sparkle lands as the tile settles. */
const SPARKLE_DELAY_MS = 320;
/** How long a mending title card takes to close before it snaps whole, in ms. Matches the mend in daily.css. */
const MEND_SNAP_MS = 240;

type Palette = Record<keyof typeof PALETTE_VARS, string> & { sfx: [string, string] };
type Colour = { col?: string; edge?: string };

/** Upstream's spring: `step(dt)` moves `x` toward `to` and returns it. */
interface Spring {
  x: number;
  v: number;
  to: number;
  step(dt: number): number;
}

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
  readonly Spring: new (x: number, k: number, d: number) => Spring;
  /** Runs `run` after `ms` on the core's clock, in step with its frames. */
  later(ms: number, run: () => void): void;
  smearTrail(x: number, y: number, w: number, h: number, o?: { dir?: number; tail?: number; travel?: number; life?: number; vertical?: boolean }): void;
  groundSlamSmoke(x: number, y: number, o?: { halfW?: number; height?: number; life?: number; bolts?: boolean }): void;
  yutaponCubes(
    x: number,
    y: number,
    o?: { n?: number; speed?: number; size?: number; life?: number; grav?: number; spread?: number; dir?: number; arc?: number; focal?: number },
  ): void;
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
 * Presses a `<sakuga-button>` or `<sakuga-toggle>` as a tap would, for a key
 * or a label that presses it without touching it: it clicks the button
 * inside, so the element plays its own reaction and the click reaches React's
 * handler. Before Sakuga has defined the element, the host itself is clicked.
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
/** Settles when the armed landing's slam has landed, or when it won't land. */
let landed: { promise: Promise<void>; settle: () => void } | null = null;

/** A play just finished, with no press to hit (a timeout, the reveal switched off): its result should land. */
export function expectLanding(): void {
  landed?.settle();
  let settle = () => {};
  const promise = new Promise<void>((resolve) => (settle = resolve));
  landed = { promise, settle };
  landingAt = performance.now();
}

/**
 * True while a result that shows now will land: a play finished within the
 * last 1.5 s and motion is allowed. Safe to read while rendering, so a dial
 * can start at rest and sweep once the result has landed (`afterLanding`).
 */
export function landingDue(): boolean {
  return landingAt > 0 && performance.now() - landingAt <= LANDING_WINDOW_MS && !calm();
}

/** Settles once the result that is landing has slammed down and shows its content. */
export function afterLanding(): Promise<void> {
  return landed?.promise ?? Promise.resolve();
}

/**
 * A result's card just showed (`ResultCard`). If a play finished a moment
 * ago, the card lands like upstream's Ground-Slam Dialog. It stays hidden
 * until the ending press's ปัง! has mostly gone. Then it drops from above as
 * a tall narrow slab, its content hidden, trailing a vertical smear and ฟิ้ว.
 * After 145 ms it slams flat into a pancake, with ground-slam smoke, crater
 * bolts, cubes and ตึ้ง!!, and springs back, its content showing as it
 * rebounds. A result restored after a refresh, or with reduced motion, shows
 * as it is. Call it before paint, so a card that will land never shows first.
 */
export function resultLanding(card: HTMLElement | null): void {
  if (!card || !landingDue()) return;
  landingAt = 0;
  const done = landed;
  card.dataset.landing = "waiting";
  setTimeout(() => {
    void loadSakuga().then((fx) => {
      if (fx && card.isConnected) return slam(fx, card, () => done?.settle());
      delete card.dataset.landing;
      done?.settle();
    });
  }, LANDING_DELAY_MS);
}

/** The drop and the slam, upstream's dialog `open()` with its springs, effects and timing, on `card`. */
function slam(fx: SakugaFX, card: HTMLElement, onLanded: () => void): void {
  const box = pageBox(card);
  const spring = (x: number, k: number, d: number, to: number) => Object.assign(new fx.Spring(x, k, d), { to });
  // The drop: a tall narrow slab, turned and tipped, falling fast from above.
  const y = Object.assign(spring(-148, 380, 18, 0), { v: 680 });
  const sx = spring(0.56, 440, 14, 0.64);
  const sy = spring(1.48, 440, 14, 1.38);
  const rx = spring(8, 320, 13, 6);
  const ry = spring(-28, 340, 14, -24);
  let slammed = false;
  card.dataset.landing = "dropping";
  fx.smearTrail(box.cx, box.top - 54, box.width * 0.52, 96, { dir: 1, tail: 196, travel: 76, life: 0.145, vertical: true });
  word(fx, "fiw", box.cx - box.width * 0.4, box.top - 50, 104 * WORD_SCALE, { rot: -0.14, life: 0.14 });

  fx.later(DROP_MS, () => {
    // The slam: squashed flat and wide, tipped back, then springing up to rest.
    slammed = true;
    Object.assign(sx, { x: 1.24, to: 1 });
    Object.assign(sy, { x: 0.5, to: 1 });
    Object.assign(rx, { x: 14, to: 0 });
    Object.assign(ry, { x: 0, to: 0 });
    const floor = box.bottom - 2;
    fx.groundSlamSmoke(box.cx, floor, { halfW: box.width * 0.48, height: 142, life: 0.4, bolts: true });
    for (const [side, dir] of [[-1, -1.85], [1, -1.29]] as const) {
      fx.yutaponCubes(box.cx + side * box.width * 0.21, floor - 76, { n: 3, speed: 245, size: 14, life: 0.4, grav: 250, spread: 30, dir, arc: 1.05, focal: 175 });
    }
    // Upstream's place, 92px above the card, kept on screen: a result's card is near the top of the page.
    word(fx, "tueng", box.cx, Math.max(box.top - 92, scrollY + 44), 156 * WORD_SCALE, { rot: -0.06, life: 0.38 });
    fx.later(REVEAL_MS, () => (card.dataset.landing = "landed"));
    fx.later(SWEEP_MS, onLanded);
  });

  let last = performance.now();
  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const [ty, sX, sY, rX, rY] = [y, sx, sy, rx, ry].map((s) => s.step(dt)) as [number, number, number, number, number];
    if (slammed && Math.abs(ty) < 0.2 && Math.abs(sX - 1) < 0.002 && Math.abs(sY - 1) < 0.002 && Math.abs(rX) < 0.06 && Math.abs(rY) < 0.06) {
      card.style.transform = "";
      delete card.dataset.landing;
      return;
    }
    card.style.transform = `perspective(520px) translateY(${ty.toFixed(1)}px) rotateY(${rY.toFixed(2)}deg) rotateX(${rX.toFixed(2)}deg) scale(${sX.toFixed(3)}, ${sY.toFixed(3)})`;
    requestAnimationFrame(frame);
  };
  // The first frame now, so the card never paints at rest before it drops.
  frame(last);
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
