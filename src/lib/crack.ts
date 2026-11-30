/**
 * The crack an unpicked title card shows on /rarest: a fracture from the top edge to
 * the bottom edge that breaks a narrow stub off one end, hairline cracks from an
 * impact on the fracture, and chips knocked out of the fracture. Seeded by the
 * title's id, so a title always cracks the same way and two titles crack differently.
 *
 * Every path is in the card's viewBox, CARD_W by CARD_H. The card keeps that aspect
 * ratio on the page, so the paths never stretch. The name sits in NAME, centred on
 * the card, and the whole crack stays in the band between NAME and the stub's end
 * of the card, so it never reaches the name at any width.
 */

export const CARD_W = 160;
export const CARD_H = 70;
const R = 14;
/** Where the name sits, centred on the card: as wide as the side bands allow, tall enough for two lines. */
export const NAME = { left: 33, top: 10, right: CARD_W - 33, bottom: CARD_H - 10 } as const;
/** The room every crack leaves before the name's band. */
const CLEAR = 2;

type Point = readonly [number, number];

export interface Crack {
  /** The side the stub breaks off. */
  readonly side: "left" | "right";
  /** The whole card's outline, closed. */
  readonly card: string;
  /** Each piece closed, for its fill, its outline and its clip: [the piece that stays, the stub that breaks off]. */
  readonly pieces: readonly [string, string];
  /** Hairline cracks from the impact, each a filled wedge that tapers to a point. */
  readonly rays: readonly string[];
  /** The chips knocked out of the piece that stays, each a closed triangle, with the way it flies. */
  readonly chips: readonly { readonly d: string; readonly dx: number; readonly dy: number; readonly turn: number }[];
  readonly impact: Point;
}

/** FNV-1a, then mulberry32: the same id always draws the same numbers. */
function random(id: string): () => number {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 0x01000193);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const n = (v: number) => Math.round(v * 10) / 10;
const pt = ([x, y]: Point) => `${n(x)} ${n(y)}`;
const line = (points: readonly Point[]) => `M${points.map(pt).join("L")}`;
const reach = (points: readonly Point[]) => Math.hypot(points.at(-1)![0] - points[0]![0], points.at(-1)![1] - points[0]![1]);

/** A crack along `points` as a closed wedge, `width` wide at its start and sharp at its end. */
function taper(points: readonly Point[], width: number): string {
  const last = points.length - 1;
  const left: Point[] = [];
  const right: Point[] = [];
  points.forEach(([x, y], i) => {
    const [ax, ay] = points[Math.max(0, i - 1)]!;
    const [bx, by] = points[Math.min(last, i + 1)]!;
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const half = (width / 2) * (1 - i / last);
    left.push([x - ((by - ay) / len) * half, y + ((bx - ax) / len) * half]);
    right.push([x + ((by - ay) / len) * half, y - ((bx - ax) / len) * half]);
  });
  return `${line([...left, ...right.slice(0, -1).reverse()])}Z`;
}

/** Drawn as if the stub is on the left: how far right a crack may reach, at any height. */
const BAND = NAME.left - CLEAR;

/** `points` up to where they would leave the left band, cut at its edge. */
function clear(points: readonly Point[]): Point[] {
  const kept: Point[] = [points[0]!];
  for (const [bx, by] of points.slice(1)) {
    const [ax, ay] = kept.at(-1)!;
    if (bx <= BAND) {
      kept.push([bx, by]);
      continue;
    }
    const t = (BAND - ax) / (bx - ax);
    kept.push([BAND, ay + (by - ay) * t]);
    break;
  }
  return kept;
}

export function crackOf(id: string): Crack {
  const rand = random(id);
  const between = (lo: number, hi: number) => lo + rand() * (hi - lo);
  const side = rand() < 0.5 ? "left" : "right";
  // Drawn as if the stub on the left breaks off, then mirrored for the right.
  const flip = ([x, y]: Point): Point => (side === "left" ? [x, y] : [CARD_W - x, y]);

  // The fracture keeps to the left band: its turns and the chips' notches stay short of NAME.left.
  const top = between(R + 4, 23);
  const bottom = Math.min(23, Math.max(R + 4, top + between(-5, 5)));
  // A zigzag: each turn kicks the other way from the last.
  const fracture: Point[] = [[top, 0]];
  const steps = 4;
  let kick = rand() < 0.5 ? -1 : 1;
  for (let i = 1; i < steps; i++) {
    const t = i / steps + between(-0.05, 0.05);
    fracture.push([top + (bottom - top) * t + kick * between(1.5, 3), CARD_H * t]);
    kick = -kick;
  }
  fracture.push([bottom, CARD_H]);
  // The impact sits near the top or the bottom edge.
  const low = rand() < 0.5;
  const impactAt = low ? steps - 1 : 1;
  const impact = fracture[impactAt]!;

  // Chips come out of the piece that stays, on the two fracture segments either side
  // of the impact, so the stub keeps a straight edge and the gap shows notches. They
  // fly out past the stub, toward the edge the impact is near.
  const chipAt = [impactAt - 1, impactAt];
  const staying: Point[] = [fracture[0]!];
  const chips: { d: string; dx: number; dy: number; turn: number }[] = [];
  for (let i = 0; i < steps; i++) {
    const [ax, ay] = fracture[i]!;
    const [bx, by] = fracture[i + 1]!;
    if (chipAt.includes(i)) {
      const u: Point = [ax + (bx - ax) * 0.3, ay + (by - ay) * 0.3];
      const v: Point = [ax + (bx - ax) * 0.68, ay + (by - ay) * 0.68];
      const len = Math.hypot(bx - ax, by - ay);
      // Into the piece that stays: to the right of a fracture that runs down.
      const depth = between(2, 3);
      const w: Point = [(u[0] + v[0]) / 2 + ((by - ay) / len) * depth, (u[1] + v[1]) / 2 - ((bx - ax) / len) * depth];
      staying.push(u, w, v);
      chips.push({ d: `${line([u, w, v].map(flip))}Z`, dx: (side === "left" ? -1 : 1) * between(6, 10), dy: (low ? 1 : -1) * between(8, 13), turn: (side === "left" ? -1 : 1) * between(40, 110) });
    }
    staying.push(fracture[i + 1]!);
  }

  // The outer rim of each piece, clockwise from where the fracture meets the top edge.
  // Mirroring turns a clockwise corner anticlockwise.
  const sweep = side === "left" ? 1 : 0;
  const arc = (x: number, y: number) => `A${R} ${R} 0 0 ${sweep} ${pt(flip([x, y]))}`;
  const away = `L${pt(flip([CARD_W - R, 0]))}${arc(CARD_W, R)}L${pt(flip([CARD_W, CARD_H - R]))}${arc(CARD_W - R, CARD_H)}L${pt(flip([bottom, CARD_H]))}`;
  const near = `L${pt(flip([R, CARD_H]))}${arc(0, CARD_H - R)}L${pt(flip([0, R]))}${arc(R, 0)}L${pt(flip([top, 0]))}`;
  const stayRim = `M${pt(flip([top, 0]))}${away}`;
  const breakRim = `M${pt(flip([bottom, CARD_H]))}${near}`;
  const stayEdge = line([...staying].reverse().map(flip));
  const breakEdge = line(fracture.map(flip));

  // Hairlines: tapered cracks out of the impact, fanned across the band toward the
  // stub's end and the edge the impact is near (up from a high impact, down from a low
  // one). Each stops where it would leave the band. The longest forks.
  const fan = (angle: number) => (low ? -angle : angle);
  const count = 5;
  const rays: { points: Point[]; width: number }[] = [];
  for (let i = 0; i < count; i++) {
    const a = -Math.PI - 0.5 + ((i + 0.5) / count) * (Math.PI / 2 + 0.75) + between(-0.15, 0.15);
    rays.push({ points: clear(walk(impact, fan(a), between(12, 20))), width: 1.9 });
  }
  const longest = rays.reduce((best, ray) => (reach(ray.points) > reach(best.points) ? ray : best));
  const fork = longest.points[1]!;
  const [fx, fy] = longest.points.at(-1)!;
  const heading = Math.atan2(fy - fork[1], fx - fork[0]) + (rand() < 0.5 ? -1 : 1) * between(0.45, 0.75);
  rays.push({ points: clear(walk(fork, heading, reach(longest.points) * between(0.35, 0.5))), width: 1.1 });

  function walk(from: Point, angle: number, length: number): Point[] {
    const points: Point[] = [from];
    let [x, y] = from;
    let heading = angle;
    for (let s = 0; s < 3; s++) {
      x += Math.cos(heading) * (length / 3);
      y += Math.sin(heading) * (length / 3);
      points.push([x, y]);
      heading += between(-0.5, 0.5);
    }
    return points;
  }

  const card = `M${R} 0L${CARD_W - R} 0A${R} ${R} 0 0 1 ${CARD_W} ${R}L${CARD_W} ${CARD_H - R}A${R} ${R} 0 0 1 ${CARD_W - R} ${CARD_H}L${R} ${CARD_H}A${R} ${R} 0 0 1 0 ${CARD_H - R}L0 ${R}A${R} ${R} 0 0 1 ${R} 0Z`;
  return {
    side,
    card,
    pieces: [`${stayRim}${stayEdge.replace(/^M/, "L")}Z`, `${breakRim}${breakEdge.replace(/^M/, "L")}Z`],
    rays: rays.filter((ray) => reach(ray.points) > 3).map((ray) => taper(ray.points.map(flip), ray.width)),
    chips,
    impact: flip(impact),
  };
}

/**
 * A screentone in the card's top-right corner: dots on a 45° grid that shrink away
 * from the corner, as a manga panel's tone fades out. One path for every card.
 */
export const TONE: string = (() => {
  const step = 4.4;
  const reach = 86;
  const out: string[] = [];
  for (let row = 0; row * step * 0.5 <= CARD_H + step; row++) {
    const y = row * step * 0.5;
    for (let x = (row % 2) * (step / 2); x <= CARD_W + step; x += step) {
      const fade = 1 - Math.hypot(CARD_W - x, y) / reach;
      const r = 1.45 * fade;
      if (r < 0.3) continue;
      out.push(`M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0`);
    }
  }
  return out.join("");
})();
