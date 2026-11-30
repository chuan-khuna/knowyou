import { describe, expect, test } from "bun:test";
// The @/ alias maps to src/ only, so a script's test reaches its script by path.
import { mentions, pageText, proposeRarity } from "./quiz-sources";

describe("mentions", () => {
  const page = pageText("Ichigo uses the Getsuga Tenshō. Shun Shun Rikka is Orihime's power; Bazz-B fights in the channel.");

  test("ignores case, long-vowel marks, spaces and hyphens", () => {
    expect(mentions(page, "getsuga tensho")).toBe(true);
    expect(mentions(page, "Shunshun Rikka")).toBe(true);
    expect(mentions(page, "Bazz B")).toBe(true);
    expect(mentions(page, "ICHIGO")).toBe(true);
  });

  test("matches whole words only", () => {
    expect(mentions(page, "Orihime")).toBe(true);
    expect(mentions(page, "Nel")).toBe(false);
    expect(mentions(page, "Tensh")).toBe(false);
  });

  test("finds nothing for a name the page lacks or a name with no letters", () => {
    expect(mentions(page, "Kenpachi")).toBe(false);
    expect(mentions(page, "อิจิโกะ")).toBe(false);
    expect(mentions(page, " - ")).toBe(false);
  });
});

describe("proposeRarity", () => {
  const counts = [90, 80, 50, 50, 40, 30, 20, 10, 5, 0];

  test("ranks by how many answers have more pages: most-mentioned N, least UR", () => {
    expect(counts.map((count) => proposeRarity(count, counts))).toEqual([1, 1, 2, 2, 3, 3, 3, 4, 4, 5]);
  });

  test("gives tied answers the same rarity", () => {
    expect(proposeRarity(7, [7, 7, 7, 7, 7, 7])).toBe(1);
  });

  test("calls an answer no page mentions UR", () => {
    expect(proposeRarity(0, [0, 0, 0])).toBe(5);
  });
});
