import { describe, expect, test } from "bun:test";
import { ANIME_DAILY_TITLES } from "@/games/anime-daily";
import { CARD_H, CARD_W, crackOf } from "@/lib/crack";

const ids = ANIME_DAILY_TITLES.map((title) => title.id);
const numbers = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

describe("crackOf", () => {
  test("cracks a title the same way every time", () => {
    for (const id of ids) expect(crackOf(id)).toEqual(crackOf(id));
  });

  test("cracks every daily title differently", () => {
    const looks = new Set(ids.map((id) => crackOf(id).pieces.join("")));
    expect(looks.size).toBe(ids.length);
  });

  test("breaks each card into two pieces with hairlines and chips, all drawn in numbers", () => {
    for (const id of ids) {
      const crack = crackOf(id);
      expect(crack.rays.length).toBeGreaterThanOrEqual(4);
      expect(crack.chips.length).toBe(2);
      for (const d of [crack.card, ...crack.pieces, ...crack.rays, ...crack.chips.map((chip) => chip.d)]) {
        expect(numbers(d).every(Number.isFinite)).toBe(true);
      }
    }
  });

  test("puts the impact near the top or bottom edge, clear of the name in the middle", () => {
    for (const id of ids) {
      const [x, y] = crackOf(id).impact;
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(CARD_W);
      expect(Math.abs(y - CARD_H / 2)).toBeGreaterThan(CARD_H * 0.15);
    }
  });
});
