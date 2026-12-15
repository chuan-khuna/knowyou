/**
 * Vendors Sakuga VFX v2 from a pinned upstream commit into one bundle,
 * src/lib/sakuga/vendor/sakuga-vfx.js: upstream's MIT notice and the commit,
 * then the core once, then each component with its stamped copy of the core
 * removed. Upstream's katakana WORDS table is emptied; src/lib/sakuga registers
 * byou's Thai words over it. Its one hard-coded effect colour, the white fill of
 * a hollow word, follows the palette's fill instead, so ป๊อก reads in dark too.
 *
 *   bun scripts/vendor-sakuga.ts                 write the bundle
 *   bun scripts/vendor-sakuga.ts --check         exit 1 if the bundle on disk differs
 *   bun scripts/vendor-sakuga.ts --allow-young   accept a commit younger than MIN_AGE_DAYS
 *
 * The output depends only on the commit, so a rerun gives the same bytes.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const REPO = "finktheartist/sakuga-vfx";
/** "Add 19 new v2 Sakuga VFX controls, core v2 …", 2026-12-10. */
const COMMIT = "44754e024fcfe0364a6ff9fe8fc2e2ed7f9faac0";
/** The components byou uses, in load order after the core. */
const COMPONENTS = ["button", "radio"] as const;
/** The repo's release-age rule (bunfig.toml), applied to the vendored commit. */
const MIN_AGE_DAYS = 7;
const OUT = join(import.meta.dir, "..", "src/lib/sakuga/vendor/sakuga-vfx.js");

const WORDS_TABLE = /(\/\/ >>> words[^\n]*\nconst WORDS = )\{[\s\S]*?\}(;\n\/\/ <<< words)/;
const STAMPED_CORE = /\/\/ >>> sakuga core[\s\S]*?\/\/ <<< sakuga core\n/;
const HOLLOW_WHITE = /(const hollow = \(\) => \(\{ col: )'#ffffff'(, edge: P\.ink \}\))/;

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

async function build(): Promise<string> {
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

  const header = [
    "/*! @license Sakuga VFX v2, vendored for byou by scripts/vendor-sakuga.ts. Do not edit by hand.",
    ` * Source: https://github.com/${REPO} at commit ${COMMIT} (${date}).`,
    ` * Files: core.js, ${COMPONENTS.map((name) => `${name}/${name}.js`).join(", ")}. Each component's stamped copy of`,
    " * the core is removed, and upstream's katakana WORDS table is emptied: src/lib/sakuga registers byou's Thai words.",
    " * hollow() fills with the palette's P.fill, not white, so a hollow word follows the theme.",
    " *",
    ...license.trim().split("\n").map((line) => (line ? ` * ${line}` : " *")),
    " */",
  ].join("\n");

  const parts = [
    `// ── core.js ──\n${replaceOnce(replaceOnce(core.trim(), WORDS_TABLE, "$1{}$2", "core.js words"), HOLLOW_WHITE, "$1P.fill$2", "core.js hollow")}`,
    ...COMPONENTS.map((name, i) => {
      const body = replaceOnce(components[i]!, STAMPED_CORE, "", `${name}.js core`).trim();
      if (!body.includes("component(window.SakugaFX);")) throw new Error(`${name}.js: no component(window.SakugaFX) call`);
      return `// ── ${name}/${name}.js ──\n${body}`;
    }),
  ];
  return `${header}\n${parts.join("\n\n")}\n`;
}

const bundle = await build();
if (process.argv.includes("--check")) {
  let current = "";
  try {
    current = readFileSync(OUT, "utf8");
  } catch {
    // A missing bundle is out of date.
  }
  if (current !== bundle) {
    console.error(`${OUT} is out of date: run bun scripts/vendor-sakuga.ts`);
    process.exit(1);
  }
  console.log(`${OUT} matches ${COMMIT.slice(0, 7)}`);
} else {
  writeFileSync(OUT, bundle);
  console.log(`wrote ${OUT} (${(bundle.length / 1024).toFixed(0)} KB) from ${COMMIT.slice(0, 7)}`);
}
