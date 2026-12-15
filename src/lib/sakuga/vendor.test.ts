import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { UPSTREAM_WORDS } from "@/lib/sakuga";

const bundle = readFileSync(join(import.meta.dir, "vendor/sakuga-vfx.js"), "utf8");
/** The bundle's code with its comments taken out. */
const code = bundle.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");

describe("the vendored Sakuga bundle", () => {
  test("names its pinned commit and keeps upstream's MIT notice", () => {
    expect(bundle).toMatch(/^\/\*! @license Sakuga VFX v2/);
    expect(bundle).toMatch(/github\.com\/finktheartist\/sakuga-vfx at commit [0-9a-f]{40}/);
    expect(bundle).toContain("MIT License");
    expect(bundle).toContain("Copyright (c) 2026 Justin Finkelman");
  });

  test("every word key a component draws has a Thai word, and the map names no other key", () => {
    const keys = new Set([...code.matchAll(/sfx\('([a-z]+)'/g)].map((match) => match[1]));
    expect([...keys].sort()).toEqual(Object.keys(UPSTREAM_WORDS).sort());
  });

  test("ships no katakana outside comments", () => {
    expect(code).not.toMatch(/[゠-ヿ]/);
  });

  test("fills a hollow word from the palette, not with white", () => {
    expect(code).toContain("const hollow = () => ({ col: P.fill, edge: P.ink })");
  });
});
