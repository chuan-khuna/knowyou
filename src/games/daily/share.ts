/**
 * The words a finished daily is shown and shared with: its date as Thai fans
 * write it, its title selection, the spoiler-free share line and the link
 * that opens the same play. The line names no answer, so a group chat sees
 * how rare a play was without learning the names.
 */

import { seedCode, seedFromCode } from "@/games/quiz";
import { MAX_POINTS, type DailyLog, type FinishedDailyPlay } from "@/games/daily/daily";
import { RARITY, type DailyTitle } from "@/games/daily/question";

/** A question that scored nothing: a miss, a skip or a timeout. */
export const NO_SCORE_MARK = "⬛";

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
 * The query a share link carries: the seed code, then the titles unless the
 * selection is all anime, `?seed=00000A&t=bleach,naruto`. The commas stay
 * bare, so the link reads in a chat.
 */
export function dailyShareQuery(titles: Titles, log: Pick<DailyLog, "seed" | "selection">): string {
  const named = isAll(titles, log.selection) ? "" : `&t=${[...log.selection].sort().join(",")}`;
  return `?seed=${seedCode(log.seed)}${named}`;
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

/**
 * The share line: the daily and its date, one mark per question for the
 * rarity it scored (⬛ for none), the points and result title, the title
 * selection and seed code, and `link`.
 */
export function shareText(play: FinishedDailyPlay, selection: string, link: string): string {
  const marks = play.asked.map((q) => (q.status === "hit" ? RARITY[q.hit.answer.rarity].mark : NO_SCORE_MARK)).join("");
  return [
    `ตอบให้แรร์ · ${thaiDate(play.log.startedAt)}`,
    marks,
    `${play.total}/${MAX_POINTS} แต้ม · ${play.band.title}`,
    `${selection} · รหัส ${seedCode(play.log.seed)}`,
    link,
  ].join("\n");
}
