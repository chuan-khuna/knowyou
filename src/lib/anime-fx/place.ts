/** A box in page coordinates. */
export interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

export interface Point {
  readonly x: number;
  readonly y: number;
}

const overlaps = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** The box `extent` takes when its point is at `at`. */
export const placed = (extent: Box, at: Point): Box => ({ left: at.x + extent.left, top: at.y + extent.top, right: at.x + extent.right, bottom: at.y + extent.bottom });

/** The smallest box holding every box in `boxes`. */
export const union = (boxes: readonly Box[]): Box => ({
  left: Math.min(...boxes.map((b) => b.left)),
  top: Math.min(...boxes.map((b) => b.top)),
  right: Math.max(...boxes.map((b) => b.right)),
  bottom: Math.max(...boxes.map((b) => b.bottom)),
});

/**
 * The point nearest `want` where `extent`, a box around the point (its left
 * and top negative), stays inside `bounds` and overlaps nothing in `taken`.
 * Spots are tried on a grid `step` px apart, out to `reach` px away, nearest
 * first and the higher first on a tie. Null when every spot in reach is taken.
 */
export function clearSpot(want: Point, extent: Box, taken: readonly Box[], bounds: Box, reach: number, step = 6): Point | null {
  const room = placed({ left: extent.left - reach, top: extent.top - reach, right: extent.right + reach, bottom: extent.bottom + reach }, want);
  const near = taken.filter((b) => overlaps(b, room));
  const n = Math.floor(reach / step);
  const spots: Point[] = [];
  for (let i = -n; i <= n; i++) {
    for (let j = -n; j <= n; j++) {
      if ((i * i + j * j) * step * step <= reach * reach) spots.push({ x: want.x + j * step, y: want.y + i * step });
    }
  }
  const away = (p: Point) => (p.x - want.x) ** 2 + (p.y - want.y) ** 2;
  spots.sort((a, b) => away(a) - away(b) || a.y - b.y);
  for (const spot of spots) {
    const box = placed(extent, spot);
    if (box.left < bounds.left || box.top < bounds.top || box.right > bounds.right || box.bottom > bounds.bottom) continue;
    if (!near.some((b) => overlaps(b, box))) return spot;
  }
  return null;
}
