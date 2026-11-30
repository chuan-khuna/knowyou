/**
 * The words a daily is shown with: its date as Thai fans write it and its
 * title selection; and the link that opens a given play, which the result
 * once shared and which still opens the same play.
 */

import { seedFromCode } from "@/games/quiz";
import type { DailyTitle } from "@/games/daily/question";

const THAI_DATE = new Intl.DateTimeFormat("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "2-digit" });

/** A date as Thai fans write it, by Bangkok time: 30 พ.ย. 69. */
export function thaiDate(at: number): string {
  return THAI_DATE.format(at);
}

/** What a selection of every title is called. */
export const ALL_ANIME = "อนิเมะทุกเรื่อง";

type Titles = readonly Pick<DailyTitle, "id" | "name">[];

const isAll = (titles: Titles, selection: readonly string[]) => titles.every((title) => selection.includes(title.id));

/** The titles a selection names, in the daily's order whatever the selection's: "Bleach, Naruto", or อนิเมะทุกเรื่อง for every title. */
export function selectionName(titles: Titles, selection: readonly string[]): string {
  if (isAll(titles, selection)) return ALL_ANIME;
  return titles
    .filter((title) => selection.includes(title.id))
    .map((title) => title.name)
    .join(", ");
}

/**
 * The seed and title selection a share link names, or null when its seed
 * code is missing or malformed. Titles the daily lacks are dropped; a link
 * with no `t`, or none the daily has, means all anime.
 */
export function readDailyShareQuery(titles: Titles, search: string): { seed: number; selection: string[] } | null {
  const params = new URLSearchParams(search);
  const seed = seedFromCode(params.get("seed") ?? "");
  if (seed === null) return null;
  const named = new Set((params.get("t") ?? "").split(","));
  const selection = titles.map((title) => title.id).filter((id) => named.has(id));
  return { seed, selection: selection.length > 0 ? selection : titles.map((title) => title.id) };
}
