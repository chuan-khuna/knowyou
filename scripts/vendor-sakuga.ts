/**
 * Vendors Sakuga VFX v2 from a pinned upstream commit into one bundle,
 * src/lib/sakuga/vendor/sakuga-vfx.js: upstream's MIT notice and the commit,
 * then the core once, then each component with its stamped copy of the core
 * removed. The toggle's sprite sheet, a data URI upstream, is written out as
 * public/sakuga/toggle-frames.webp, so the page loads it only when a toggle
 * shows, and the bundle names its URL instead.
 *
 * Each change to upstream's code is in PATCHES below: an exact upstream string,
 * found exactly once, and what replaces it. A string that is missing or found
 * twice stops the script, since upstream changed. The bundle's header lists
 * them all. They are:
 *
 *   core     empty the katakana WORDS table (src/lib/sakuga registers byou's Thai words)
 *   core     fill a hollow word with the palette's fill, not white
 *   core     draw afterimageRoll's ghosts (the stepper's digit roll) in the palette's deep shade, not lavender
 *   toggle   load the sprite sheet from a static file
 *   stepper  take `label`, `decrease-label` and `increase-label` for the spinbutton and its caps
 *   stepper  make min and max settable, so React can set them
 *   stepper  keep a value set before the element is set up
 *   stepper  add Page Up, Page Down, Home and End
 *   stepper  draw a step of any size as a step of one
 *   stepper  repeat a cap while it is held
 *   stepper  a cap's hover follows the palette
 *   dial     `readonly`: no presets, no drag, role meter, no tab stop
 *   dial     `label` names it; `readout` replaces its tag and is read out as its value; the readout is a part
 *   dial     a value set before the element is set up places the needle there
 *   dial     `still`, and reduced motion: no effects and no shake; reduced motion also snaps the needle
 *   dial     its smear, ghost and hover colours follow the palette
 *
 *   bun scripts/vendor-sakuga.ts                 write the bundle and the sheet
 *   bun scripts/vendor-sakuga.ts --check         exit 1 if either file on disk differs
 *   bun scripts/vendor-sakuga.ts --allow-young   accept a commit younger than MIN_AGE_DAYS
 *
 * The output depends only on the commit, so a rerun gives the same bytes.
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const REPO = "finktheartist/sakuga-vfx";
/** "Add 19 new v2 Sakuga VFX controls, core v2 …", 2026-12-10. */
const COMMIT = "44754e024fcfe0364a6ff9fe8fc2e2ed7f9faac0";
/** The components byou uses, in load order after the core. */
const COMPONENTS = ["button", "radio", "toggle", "stepper", "dial"] as const;
/** The repo's release-age rule (bunfig.toml), applied to the vendored commit. */
const MIN_AGE_DAYS = 7;
const ROOT = join(import.meta.dir, "..");
const OUT = join(ROOT, "src/lib/sakuga/vendor/sakuga-vfx.js");
/** The toggle's sprite sheet, and the URL the page serves it at. */
const SHEET_OUT = join(ROOT, "public/sakuga/toggle-frames.webp");
const SHEET_URL = "/sakuga/toggle-frames.webp";

const WORDS_TABLE = /(\/\/ >>> words[^\n]*\nconst WORDS = )\{[\s\S]*?\}(;\n\/\/ <<< words)/;
const STAMPED_CORE = /\/\/ >>> sakuga core[\s\S]*?\/\/ <<< sakuga core\n/;
const SHEET_DATA = /(\/\/ >>> frames[^\n]*\nconst SHEET = )'data:image\/webp;base64,([A-Za-z0-9+/=]+)'(;\n\/\/ <<< frames)/;

type Component = (typeof COMPONENTS)[number];
/** One change to upstream: each edit's `find` must occur exactly once in the file when its turn comes. */
interface Patch {
  readonly why: string;
  readonly edits: readonly (readonly [find: string, replace: string])[];
}

const PATCHES: Record<"core" | Component, readonly Patch[]> = {
  core: [
    {
      why: "a hollow word fills with the palette's P.fill, not white, so it follows the theme",
      edits: [["const hollow = () => ({ col: '#ffffff', edge: P.ink })", "const hollow = () => ({ col: P.fill, edge: P.ink })"]],
    },
    {
      why: "afterimageRoll's ghosts (the stepper's digit roll) are the palette's deep shade at rising opacity, not fixed lavender",
      edits: [
        [
          [
            "      { u: 0.14, col: '#eceaff', sc: 0.84 },",
            "      { u: 0.34, col: '#dcd8ff', sc: 0.89 },",
            "      { u: 0.54, col: '#c7c2ff', sc: 0.94 },",
            "      { u: 0.74, col: '#ada8fb', sc: 0.99 },",
            "      { u: 0.92, col: '#9590f5', sc: 1.03 },",
          ].join("\n"),
          [
            "      { u: 0.14, a: 0.18, sc: 0.84 },",
            "      { u: 0.34, a: 0.32, sc: 0.89 },",
            "      { u: 0.54, a: 0.5, sc: 0.94 },",
            "      { u: 0.74, a: 0.7, sc: 0.99 },",
            "      { u: 0.92, a: 0.92, sc: 1.03 },",
          ].join("\n"),
        ],
        ["g.fillStyle = s.col; g.fillText(fromTxt, 0, 0);", "g.globalAlpha = s.a; g.fillStyle = P.shadeDeep; g.fillText(fromTxt, 0, 0);"],
      ],
    },
  ],
  button: [],
  radio: [],
  toggle: [],
  stepper: [
    {
      why: "`label`, `decrease-label` and `increase-label` name the spinbutton and its caps; the caps default to upstream's English",
      edits: [
        [
          'role="spinbutton" tabindex="0" aria-valuemin',
          `role="spinbutton" tabindex="0"\${this.hasAttribute('label') ? \` aria-label="\${esc(this.getAttribute('label'))}"\` : ''} aria-valuemin`,
        ],
        ['aria-label="Decrease">', `aria-label="\${esc(this.getAttribute('decrease-label') || 'Decrease')}">`],
        ['aria-label="Increase">', `aria-label="\${esc(this.getAttribute('increase-label') || 'Increase')}">`],
      ],
    },
    {
      why: "min and max have setters that write the attributes: React sets a property it finds on the element, and a getter alone throws",
      edits: [
        [
          "  get min() { return +(this.getAttribute('min') ?? 0); }\n  get max() { return +(this.getAttribute('max') ?? 99); }",
          [
            "  get min() { return +(this.getAttribute('min') ?? 0); }",
            "  set min(v) { this.setAttribute('min', v); }",
            "  get max() { return +(this.getAttribute('max') ?? 99); }",
            "  set max(v) { this.setAttribute('max', v); }",
          ].join("\n"),
        ],
      ],
    },
    {
      why: "a value set before the element is set up is kept, not reset from the attribute",
      edits: [["    this._v = +(this.getAttribute('value') ?? 4);", "    this._v = clamp(Math.round(this.value), this.min, this.max);"]],
    },
    {
      why: "Page Up and Page Down step by 10, and Home and End go to min and max, as a spinbutton's keys do",
      edits: [
        [
          "      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); this.step(-1); }",
          [
            "      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); this.step(-1); }",
            "      else if (e.key === 'PageUp') { e.preventDefault(); this.step(10); }",
            "      else if (e.key === 'PageDown') { e.preventDefault(); this.step(-10); }",
            "      else if (e.key === 'Home') { e.preventDefault(); this.step(this.min - this._v); }",
            "      else if (e.key === 'End') { e.preventDefault(); this.step(this.max - this._v); }",
          ].join("\n"),
        ],
      ],
    },
    {
      why: "a step of any size draws as a step of one in its direction, so a jump doesn't fling the wedges and the word off screen",
      edits: [
        [
          "  step(delta) {\n    const prev = this._v;\n    const next = clamp(prev + delta, this.min, this.max);",
          "  step(by) {\n    const prev = this._v;\n    const next = clamp(prev + by, this.min, this.max);\n    const delta = Math.sign(by);",
        ],
      ],
    },
    {
      why: "a held cap repeats, faster the longer it is held, and stops at the end of the range; the click that ends a hold adds no step",
      edits: [
        [
          "    this.bDec.addEventListener('click', () => this.step(-1));\n    this.bInc.addEventListener('click', () => this.step(1));",
          [
            "    const hold = (b, d) => {",
            "      let timer = 0, held = false;",
            "      const stop = () => clearTimeout(timer);",
            "      b.addEventListener('pointerdown', (e) => {",
            "        if (e.button !== 0) return;",
            "        stop(); held = false;",
            "        let n = 0;",
            "        const go = () => {",
            "          if (d > 0 ? this._v >= this.max : this._v <= this.min) return;",
            "          held = true; this.step(d); n++;",
            "          timer = setTimeout(go, Math.max(40, 140 - n * 10));",
            "        };",
            "        timer = setTimeout(go, 420);",
            "      });",
            "      for (const type of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(type, stop);",
            "      b.addEventListener('click', () => { if (held) held = false; else this.step(d); });",
            "    };",
            "    hold(this.bDec, -1);",
            "    hold(this.bInc, 1);",
          ].join("\n"),
        ],
      ],
    },
    {
      why: "a cap's hover is the palette's soft tone, not fixed lavender",
      edits: [[".cap:hover { background: #efeeff; }", ".cap:hover { background: color-mix(in oklch, var(--sk-soft) 50%, transparent); }"]],
    },
  ],
  dial: [
    {
      why: "`readonly`: no presets, no drag, a plain cursor, a touch scrolls the page, and the gauge is a meter with no tab stop",
      edits: [
        ['      <div class="presets">', "      ${this.hasAttribute('readonly') ? '' : `<div class=\"presets\">"],
        [
          '        <button type="button" class="hot" data-demo="1">Overdrive ▶</button>\n      </div>',
          '        <button type="button" class="hot" data-demo="1">Overdrive ▶</button>\n      </div>`}',
        ],
        [
          '<div class="gauge" part="gauge" role="slider" tabindex="0" aria-valuemin',
          "<div class=\"gauge\" part=\"gauge\" ${this.hasAttribute('readonly') ? 'role=\"meter\"' : 'role=\"slider\" tabindex=\"0\"'} aria-valuemin",
        ],
        ["    this.$$('[data-v]').forEach((b) => b.addEventListener('click', () => {", "    if (this.hasAttribute('readonly')) return;\n    this.$$('[data-v]').forEach((b) => b.addEventListener('click', () => {"],
        ["    .gauge:active { cursor: grabbing; }", "    .gauge:active { cursor: grabbing; }\n    :host([readonly]) .gauge { cursor: default; touch-action: auto; }"],
      ],
    },
    {
      why: "`label` names it, `readout` replaces its tag (\"1.4 · Turbo\") with its own text and is read out as its value, and the readout is a part",
      edits: [
        [
          'aria-label="Overdrive dial">',
          "aria-label=\"${fx.esc(this.getAttribute('label') || 'Overdrive dial')}\"${this.hasAttribute('readout') ? ` aria-valuetext=\"${fx.esc(this.getAttribute('readout'))}\"` : ''}>",
        ],
        ['<div class="read">0.4 · Calm</div>', '<div class="read" part="readout">${fx.esc(this.tagFor(this.value))}</div>'],
        ["  tagFor(v) {\n", "  tagFor(v) {\n    if (this.hasAttribute('readout')) return this.getAttribute('readout');\n"],
      ],
    },
    {
      why: "a value set before the element is set up, or its `value` attribute, places the needle and the redline there",
      edits: [
        [
          "  get value() { return this._val ?? 0.4; }\n  set value(v) { this.setValue(v, true); }",
          [
            "  get value() { return this._val ?? clamp(+(this.getAttribute('value') ?? 0.4) || 0, 0, 2); }",
            "  set value(v) { if (this.read) this.setValue(+v, true); else this._val = clamp(+v || 0, 0, 2); }",
          ].join("\n"),
        ],
        ['aria-valuenow="0.4"', 'aria-valuenow="${this.value}"'],
        ["    this._val = 0.4;", "    this._val = this.value;"],
        ["    this.ang = new Spring(this.valToAng(0.4), 260, 14);", "    this.ang = new Spring(this.valToAng(this._val), 260, 14);\n    this.updateRedArc(this._val);"],
      ],
    },
    {
      why: "`still`, and reduced motion: a new value throws no effects, and no heat (no shake, rumble or sparks); reduced motion also snaps the needle",
      edits: [
        ["    if (withFx) {", "    if (withFx && !fx.calm && !this.hasAttribute('still')) {"],
        ["    const heat = clamp((this._val - 0.75) / 1.25);", "    const heat = fx.calm || this.hasAttribute('still') ? 0 : clamp((this._val - 0.75) / 1.25);"],
        ["    const a = this.ang.step(dt);", "    if (fx.calm) { this.ang.x = this.ang.to; this.ang.v = 0; this.trailAng = this.ang.x; }\n    const a = this.ang.step(dt);"],
      ],
    },
    {
      why: "its smear fan, its shaking needle's ghost and a preset's hover follow the palette, not fixed lavender and pink",
      edits: [
        [
          "    .smear-a { fill: #e3e0ff; opacity: 0; }\n    .smear-b { fill: #c6c1ff; opacity: 0; }\n    .smear-c { fill: #a49ef8; opacity: 0; }",
          [
            "    .smear-a { fill: color-mix(in oklch, var(--sk-soft) 50%, var(--sk-card)); opacity: 0; }",
            "    .smear-b { fill: var(--sk-soft); opacity: 0; }",
            "    .smear-c { fill: color-mix(in oklch, var(--sk-soft), var(--sk-ink) 25%); opacity: 0; }",
          ].join("\n"),
        ],
        ["    .shake-ghost { fill: #ff5fa8; opacity: 0; }", "    .shake-ghost { fill: var(--sk-acc); opacity: 0; }"],
        ["    .presets button:hover { background: #efeeff; }", "    .presets button:hover { background: color-mix(in oklch, var(--sk-soft) 50%, var(--sk-card)); }"],
      ],
    },
  ],
};

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response.text();
}

const raw = (path: string) => fetchText(`https://raw.githubusercontent.com/${REPO}/${COMMIT}/${path}`);

async function commitDate(): Promise<string> {
  const body = JSON.parse(await fetchText(`https://api.github.com/repos/${REPO}/commits/${COMMIT}`));
  const date: unknown = body?.commit?.committer?.date;
  if (typeof date !== "string") throw new Error("GitHub gave no commit date");
  return date;
}

function replaceOnce(source: string, pattern: RegExp, replacement: string, what: string): string {
  if (!pattern.test(source)) throw new Error(`${what}: marker not found; upstream changed its layout`);
  return source.replace(pattern, replacement);
}

function applyPatches(source: string, file: string, patches: readonly Patch[]): string {
  let text = source;
  for (const { why, edits } of patches) {
    for (const [find, replace] of edits) {
      const count = text.split(find).length - 1;
      if (count !== 1) throw new Error(`${file}: ${JSON.stringify(find.slice(0, 80))} found ${count} times, not once; upstream changed (patch: ${why})`);
      text = text.replace(find, () => replace);
    }
  }
  return text;
}

async function build(): Promise<{ bundle: string; sheet: Buffer }> {
  const [date, license, core, ...components] = await Promise.all([
    commitDate(),
    raw("LICENSE"),
    raw("core.js"),
    ...COMPONENTS.map((name) => raw(`${name}/${name}.js`)),
  ]);

  const ageDays = (Date.now() - Date.parse(date)) / 86_400_000;
  if (ageDays < MIN_AGE_DAYS && !process.argv.includes("--allow-young")) {
    throw new Error(`commit ${COMMIT.slice(0, 7)} is ${ageDays.toFixed(1)} days old, under ${MIN_AGE_DAYS}; pass --allow-young to vendor it anyway`);
  }
  if (ageDays < MIN_AGE_DAYS) console.warn(`warning: vendoring a commit ${ageDays.toFixed(1)} days old (--allow-young)`);

  let sheet: Buffer | null = null;
  const bodies = COMPONENTS.map((name, i) => {
    let body = replaceOnce(components[i]!, STAMPED_CORE, "", `${name}.js core`);
    if (name === "toggle") {
      const found = body.match(SHEET_DATA);
      if (!found) throw new Error("toggle.js: no webp sprite sheet between the frames markers; upstream changed its layout");
      sheet = Buffer.from(found[2]!, "base64");
      body = body.replace(SHEET_DATA, `$1'${SHEET_URL}'$3`);
    }
    body = applyPatches(body, `${name}.js`, PATCHES[name]).trim();
    if (!body.includes("component(window.SakugaFX);")) throw new Error(`${name}.js: no component(window.SakugaFX) call`);
    return `// ── ${name}/${name}.js ──\n${body}`;
  });
  if (!sheet) throw new Error("no toggle sprite sheet");

  const patchLines = (["core", ...COMPONENTS] as const).flatMap((file) => PATCHES[file].map(({ why }) => ` *   ${file}: ${why}`));
  const header = [
    "/*! @license Sakuga VFX v2, vendored for byou by scripts/vendor-sakuga.ts. Do not edit by hand.",
    ` * Source: https://github.com/${REPO} at commit ${COMMIT} (${date}).`,
    ` * Files: core.js, ${COMPONENTS.map((name) => `${name}/${name}.js`).join(", ")}. Each component's stamped copy of`,
    " * the core is removed, and upstream's katakana WORDS table is emptied: src/lib/sakuga registers byou's Thai words.",
    ` * The toggle's sprite sheet is served from ${SHEET_URL}, not inlined.`,
    " * Patches to upstream's code:",
    ...patchLines,
    " *",
    ...license.trim().split("\n").map((line) => (line ? ` * ${line}` : " *")),
    " */",
  ].join("\n");

  const coreBody = applyPatches(replaceOnce(core.trim(), WORDS_TABLE, "$1{}$2", "core.js words"), "core.js", PATCHES.core);
  const bundle = `${header}\n${[`// ── core.js ──\n${coreBody}`, ...bodies].join("\n\n")}\n`;
  return { bundle, sheet };
}

function readOr(path: string): Buffer | null {
  try {
    return readFileSync(path);
  } catch {
    return null;
  }
}

const { bundle, sheet } = await build();
if (process.argv.includes("--check")) {
  const stale = [
    readOr(OUT)?.toString("utf8") === bundle ? null : OUT,
    readOr(SHEET_OUT)?.equals(sheet) ? null : SHEET_OUT,
  ].filter((path) => path !== null);
  if (stale.length) {
    console.error(`out of date: ${stale.join(", ")}: run bun scripts/vendor-sakuga.ts`);
    process.exit(1);
  }
  console.log(`${OUT} and ${SHEET_OUT} match ${COMMIT.slice(0, 7)}`);
} else {
  writeFileSync(OUT, bundle);
  mkdirSync(dirname(SHEET_OUT), { recursive: true });
  writeFileSync(SHEET_OUT, sheet);
  console.log(`wrote ${OUT} (${(bundle.length / 1024).toFixed(0)} KB) and ${SHEET_OUT} (${(sheet.length / 1024).toFixed(0)} KB) from ${COMMIT.slice(0, 7)}`);
}
