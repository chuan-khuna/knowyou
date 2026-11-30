import { expect, test } from "bun:test";
import { Glob } from "bun";
import { join, relative } from "node:path";

const root = join(import.meta.dir, "../../..");
const moduleDir = "src/games/daily/";

test("nothing outside the daily module imports its internals", async () => {
  const offenders: string[] = [];
  for (const pattern of ["src/**/*.{ts,tsx}", "scripts/**/*.ts"]) {
    for await (const file of new Glob(pattern).scan({ cwd: root })) {
      const path = relative(root, join(root, file)).replaceAll("\\", "/");
      if (path.startsWith(moduleDir)) continue;
      const source = await Bun.file(join(root, file)).text();
      for (const [, spec] of source.matchAll(/from\s+["']([^"']+)["']/g)) {
        if (/games\/daily\/./.test(spec!) || /^\.\.?\/.*daily\/./.test(spec!)) offenders.push(`${path} -> ${spec}`);
      }
    }
  }
  expect(offenders).toEqual([]);
});

test("the daily module stays pure: no React, no clock, no storage", async () => {
  const offenders: string[] = [];
  for await (const file of new Glob(`${moduleDir}**/*.ts`).scan({ cwd: root })) {
    if (file.endsWith(".test.ts")) continue;
    const source = await Bun.file(join(root, file)).text();
    for (const banned of [/from\s+["']react/, /Date\.now\(/, /new Date\(\)/, /localStorage/, /performance\.now\(/]) {
      if (banned.test(source)) offenders.push(`${file}: ${banned.source}`);
    }
  }
  expect(offenders).toEqual([]);
});
