import { describe, expect, test } from "bun:test";
import { ANIME_DAILY_TITLES } from "@/games/anime-daily";
import { CARD_H, CARD_W, NAME, crackOf } from "@/lib/crack";

const ids = ANIME_DAILY_TITLES.map((title) => title.id);
const numbers = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

/** A path's corners in order: M and L give a point, A its end point. Arcs here are the card's corners, outside any name. */
function corners(d: string): [number, number][] {
  const out: [number, number][] = [];
  for (const [, command, args] of d.matchAll(/([MLAZ])([^MLAZ]*)/g)) {
    const v = numbers(args!);
    if (command === "A") out.push([v[5]!, v[6]!]);
    else for (let i = 0; i + 1 < v.length; i += 2) out.push([v[i]!, v[i + 1]!]);
  }
  return out;
}

/** Every point along a path's straight runs, a tenth of a unit apart. */
function along(d: string): [number, number][] {
  const points = corners(d);
  const out: [number, number][] = [];
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1]!;
    const [bx, by] = points[i]!;
    const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 10));
    for (let k = 0; k <= steps; k++) out.push([ax + ((bx - ax) * k) / steps, ay + ((by - ay) * k) / steps]);
  }
  return out;
}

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

  test("centres the name's box on the card, wide enough for two lines of the longest name", () => {
    expect(NAME.left + NAME.right).toBe(CARD_W);
    expect(NAME.top + NAME.bottom).toBe(CARD_H);
    // "Kuroko no" (the longest line, Mali 600) needs about 0.56 of a 390 px card's width.
    expect(NAME.right - NAME.left).toBeGreaterThanOrEqual(CARD_W * 0.58);
    expect(NAME.bottom - NAME.top).toBeGreaterThanOrEqual(CARD_H * 0.7);
  });

  test("keeps the fracture, every hairline and every chip in the side band, clear of the name at any height", () => {
    for (const id of ids) {
      const crack = crackOf(id);
      for (const d of [...crack.pieces, ...crack.rays, ...crack.chips.map((chip) => chip.d)]) {
        // A piece's rim runs along the top and bottom edges, past the name's box: only what is level with it counts.
        const into = along(d).filter(([x, y]) => x > NAME.left && x < NAME.right && y > NAME.top && y < NAME.bottom);
        expect({ id, into }).toEqual({ id, into: [] });
      }
      for (const d of [...crack.rays, ...crack.chips.map((chip) => chip.d)]) {
        const xs = along(d).map(([x]) => x);
        if (crack.side === "left") expect(Math.max(...xs)).toBeLessThan(NAME.left);
        else expect(Math.min(...xs)).toBeGreaterThan(NAME.right);
      }
    }
  });

  test("puts the impact in the side band, beside the name", () => {
    for (const id of ids) {
      const crack = crackOf(id);
      const [x] = crack.impact;
      if (crack.side === "left") expect(x).toBeLessThan(NAME.left);
      else expect(x).toBeGreaterThan(NAME.right);
    }
  });
});
