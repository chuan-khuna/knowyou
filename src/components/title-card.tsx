import type { CSSProperties } from "react";
import { CARD_H, CARD_W, TONE, crackOf } from "@/lib/crack";

/**
 * A title on the daily's ขั้นสูง picker, drawn as an anime card. Picked, it cracks:
 * the whole card swaps for its two pieces in ink, one piece breaks off, hairlines
 * run out of the impact and chips fly. Unpicked, it mends the same way back.
 * The motion is all CSS transitions in daily.css; the shapes come from crackOf.
 */
export function TitleCard({ id, name, on, onClick }: { id: string; name: string; on: boolean; onClick: (el: HTMLButtonElement) => void }) {
  const crack = crackOf(id);
  const clip = (part: string) => `title-card-${id}-${part}`;
  const face = (part: string) => (
    <g clipPath={`url(#${clip(part)})`}>
      <path className="title-card-tone" d={TONE} />
      <rect className="title-card-frame" x={5} y={5} width={CARD_W - 10} height={CARD_H - 10} rx={9} />
    </g>
  );
  return (
    <button type="button" className="title-card" aria-pressed={on} data-side={crack.side} onClick={(event) => onClick(event.currentTarget)}>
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
      <span className="title-card-name">{name}</span>
    </button>
  );
}
