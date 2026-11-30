import type { CSSProperties } from "react";
import { breakEffect, mendEffect } from "@/lib/anime-fx";
import { CARD_H, CARD_W, NAME, TONE, crackOf } from "@/lib/crack";

/** NAME as insets in percent of the card, which keeps the viewBox's aspect ratio. */
const NAME_INSET: CSSProperties = {
  top: `${(NAME.top / CARD_H) * 100}%`,
  right: `${((CARD_W - NAME.right) / CARD_W) * 100}%`,
  bottom: `${((CARD_H - NAME.bottom) / CARD_H) * 100}%`,
  left: `${(NAME.left / CARD_W) * 100}%`,
};

/**
 * The motion for one title card's toggle. Breaking sets off a blast at the
 * crack's impact; mending snaps with a glint where it had cracked. In a bulk
 * pick or clear, `stagger` starts it that many ms in, so the change ripples
 * across the cards (the CSS transitions wait `--stagger`, the drawn effects as
 * long), and the blast is a quiet one.
 */
export function cardMotion(el: HTMLElement, id: string, breaking: boolean, stagger?: number): void {
  const delay = stagger ?? 0;
  el.style.setProperty("--stagger", `${delay}ms`);
  // Once the motion is over, a hover's colour change no longer waits.
  if (delay > 0) setTimeout(() => el.style.removeProperty("--stagger"), delay + 500);
  const [x, y] = crackOf(id).impact;
  const impact = { x: x / CARD_W, y: y / CARD_H };
  if (breaking) breakEffect(el, impact, { delay, quiet: stagger !== undefined });
  else mendEffect(el, impact, delay);
}

/**
 * A title on the daily's ขั้นสูง picker, drawn as an anime card. Unpicked, it is
 * cracked: a stub has broken off one end, hairlines run out of the impact and
 * the fracture shows notches. Picking it mends it into one whole ink card with
 * a snap; unpicking sets off a small blast at the impact and breaks it again.
 * The motion is CSS transitions in daily.css plus the drawn effects; the shapes
 * come from crackOf. The name sits centred in NAME, which no crack enters, so it never moves.
 */
export function TitleCard({ id, name, on, onToggle }: { id: string; name: string; on: boolean; onToggle: () => void }) {
  const crack = crackOf(id);
  const clip = (part: string) => `title-card-${id}-${part}`;
  const face = (part: string) => (
    <g clipPath={`url(#${clip(part)})`}>
      <path className="title-card-tone" d={TONE} />
      <rect className="title-card-frame" x={5} y={5} width={CARD_W - 10} height={CARD_H - 10} rx={9} />
    </g>
  );
  return (
    <button
      type="button"
      className="title-card"
      aria-pressed={on}
      data-side={crack.side}
      data-title={id}
      onClick={(event) => {
        cardMotion(event.currentTarget, id, on);
        onToggle();
      }}
    >
      <svg className="title-card-art" viewBox={`0 0 ${CARD_W} ${CARD_H}`} aria-hidden="true">
        <defs>
          <clipPath id={clip("card")}>
            <path d={crack.card} />
          </clipPath>
          {crack.pieces.map((d, k) => (
            <clipPath key={k} id={clip(`piece-${k}`)}>
              <path d={d} />
            </clipPath>
          ))}
        </defs>
        <g className="title-card-broken">
          {crack.pieces.map((d, k) => (
            <g key={k} className={k === 0 ? "title-card-piece title-card-piece--stay" : "title-card-piece title-card-piece--break"}>
              <path className="title-card-fill" d={d} />
              {face(`piece-${k}`)}
              <g clipPath={`url(#${clip(`piece-${k}`)})`}>
                <path className="title-card-rays" d={crack.rays.join("")} style={{ transformOrigin: `${crack.impact[0]}px ${crack.impact[1]}px` }} />
              </g>
              <path className="title-card-rim" d={d} />
            </g>
          ))}
          {crack.chips.map((chip, i) => (
            <path
              key={i}
              className="title-card-chip"
              d={chip.d}
              style={{ "--chip-x": `${chip.dx}px`, "--chip-y": `${chip.dy}px`, "--chip-turn": `${chip.turn}deg` } as CSSProperties}
            />
          ))}
        </g>
        <g className="title-card-whole">
          <path className="title-card-fill" d={crack.card} />
          {face("card")}
          <path className="title-card-rim" d={crack.card} />
        </g>
      </svg>
      <span className="title-card-name" style={NAME_INSET}>
        {name}
      </span>
    </button>
  );
}
