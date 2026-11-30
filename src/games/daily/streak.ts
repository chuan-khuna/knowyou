/**
 * The streak: the first finished play of a Bangkok date's daily counts that
 * date, and the streak is the run of counted dates ending today or
 * yesterday. Every other play is practice. Nothing here reads the clock.
 */

import type { DailyLog, FinishedDailyPlay } from "@/games/daily/daily";
import type { Rarity } from "@/games/daily/question";
import { bangkokDate, bangkokDay, dailySeed, dateOfDay } from "@/games/daily/seed";

/** What the result and the share line need of the play that counted a date. */
export interface CountedDay {
  /** When the counted play started, which tells it apart from that date's practice plays. */
  readonly startedAt: number;
  readonly seed: number;
  readonly selection: readonly string[];
  readonly total: number;
  /** Each question's rarity in order, or null where it scored nothing. */
  readonly rarities: readonly (Rarity | null)[];
}

/** The counted plays by Bangkok date, YYYY-MM-DD. */
export type CountedDays = Readonly<Record<string, CountedDay>>;

/**
 * Whether a play is practice: its seed isn't the daily of the Bangkok date it
 * started on, or another play already counted that date. Pass the seed and
 * the time to ask about a play not started yet.
 */
export function isPractice(days: CountedDays, play: Pick<DailyLog, "seed" | "startedAt">): boolean {
  const counted = days[bangkokDate(play.startedAt)];
  return play.seed !== dailySeed(play.startedAt) || (counted !== undefined && counted.startedAt !== play.startedAt);
}

/**
 * `days` with the play's date counted, unless the play is practice. The date
 * is the one the play started on, so a play that runs past midnight counts
 * the day whose daily it is.
 */
export function countPlay(days: CountedDays, play: FinishedDailyPlay): CountedDays {
  if (isPractice(days, play.log)) return days;
  const { startedAt, seed, selection } = play.log;
  const rarities = play.asked.map((q) => (q.status === "hit" ? q.hit.answer.rarity : null));
  return { ...days, [bangkokDate(startedAt)]: { startedAt, seed, selection, total: play.total, rarities } };
}

/** How many Bangkok dates in a row are counted, ending today, or yesterday while today isn't counted yet. */
export function streak(days: CountedDays, now: number): number {
  const counted = (day: number) => days[dateOfDay(day)] !== undefined;
  let day = counted(bangkokDay(now)) ? bangkokDay(now) : bangkokDay(now) - 1;
  let length = 0;
  while (counted(day)) {
    length += 1;
    day -= 1;
  }
  return length;
}
