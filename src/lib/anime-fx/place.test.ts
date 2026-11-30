import { describe, expect, test } from "bun:test";
import { clearSpot, type Box } from "@/lib/anime-fx/place";

const VIEW: Box = { left: 0, top: 0, right: 390, bottom: 844 };
/** A word 80 by 40 px around its point. */
const WORD: Box = { left: -40, top: -20, right: 40, bottom: 20 };
/** A line of text across the page, 100 to 120 px down. */
const LINE: Box = { left: 16, top: 100, right: 374, bottom: 120 };

describe("a sound word's spot", () => {
  test("is the wanted point when nothing is there", () => {
    expect(clearSpot({ x: 200, y: 300 }, WORD, [LINE], VIEW, 120)).toEqual({ x: 200, y: 300 });
  });

  test("moves just clear of the text it would cover, upward on a tie", () => {
    expect(clearSpot({ x: 200, y: 110 }, WORD, [LINE], VIEW, 120)).toEqual({ x: 200, y: 80 });
  });

  test("moves down when the space above is taken too", () => {
    const above: Box = { left: 16, top: 40, right: 374, bottom: 100 };
    expect(clearSpot({ x: 200, y: 110 }, WORD, [above, LINE], VIEW, 120)).toEqual({ x: 200, y: 140 });
  });

  test("stays inside the viewport", () => {
    const spot = clearSpot({ x: 380, y: 300 }, WORD, [], VIEW, 120);
    expect(spot).toEqual({ x: 350, y: 300 });
  });

  test("keeps a box that hangs above its point clear too", () => {
    const above: Box = { left: -40, top: -60, right: 40, bottom: 0 };
    expect(clearSpot({ x: 200, y: 156 }, above, [LINE], VIEW, 120)).toEqual({ x: 200, y: 180 });
  });

  test("is none when every spot in reach is taken", () => {
    const page: Box = { left: 0, top: 0, right: 390, bottom: 844 };
    expect(clearSpot({ x: 200, y: 300 }, WORD, [page], VIEW, 120)).toBeNull();
  });
});
