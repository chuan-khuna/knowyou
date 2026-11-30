import { expect, test } from "bun:test";
import { Glob } from "bun";
import { join, relative } from "node:path";

const root = join(import.meta.dir, "../../..");
const moduleDir = "src/games/prince-of-tennis/";
/** The module's entry points: the quiz from index.ts and the daily title from daily.ts. */
const ENTRIES = ["@/games/prince-of-tennis", "@/games/prince-of-tennis/daily"];

test("nothing outside the prince-of-tennis module imports past its entry points", async () => {
  const offenders: string[] = [];
  for (const pattern of ["src/**/*.{ts,tsx}", "scripts/**/*.ts"]) {
    for await (const file of new Glob(pattern).scan({ cwd: root })) {
      const path = relative(root, join(root, file)).replaceAll("\\", "/");
      if (path.startsWith(moduleDir)) continue;
      const source = await Bun.file(join(root, file)).text();
      for (const [, spec] of source.matchAll(/from\s+["']([^"']+)["']/g)) {
        if (ENTRIES.includes(spec!)) continue;
        if (/games\/prince-of-tennis\/./.test(spec!) || /^\.\.?\/.*prince-of-tennis\/./.test(spec!)) offenders.push(`${path} -> ${spec}`);
      }
    }
  }
  expect(offenders).toEqual([]);
});

/** All daily.ts may import: the daily module, the quiz module for its glossary parser, the open questions and the glossary. */
const DAILY_IMPORTS = ["@/games/daily", "@/games/quiz", "@/games/prince-of-tennis/open-questions.json", "@/games/prince-of-tennis/glossary.json"];

test("daily.ts imports only the daily and quiz modules, the open questions and the glossary, so the daily's page ships no quiz bank", async () => {
  const source = await Bun.file(join(root, moduleDir, "daily.ts")).text();
  const imports = [...source.matchAll(/from\s+["']([^"']+)["']/g)].map(([, spec]) => spec);
  expect(imports.filter((spec) => !DAILY_IMPORTS.includes(spec!))).toEqual([]);
});
