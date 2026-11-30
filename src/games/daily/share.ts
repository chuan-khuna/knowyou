/**
 * The words a finished daily is shown and shared with: its date as Thai fans
 * write it, its title selection, and the spoiler-free share line. The line
 * names no answer, so a group chat sees how rare a play was without learning
 * the names.
 */

import { seedCode } from "@/games/quiz";
import { MAX_POINTS, type FinishedDailyPlay } from "@/games/daily/daily";
import { RARITY, type DailyTitle } from "@/games/daily/question";

/** A question that scored nothing: a miss, a skip or a timeout. */
export const NO_SCORE_MARK = "⬛";

const THAI_DATE = new Intl.DateTimeFormat("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "2-digit" });

/** A date as Thai fans write it, by Bangkok time: 30 พ.ย. 69. */
export function thaiDate(at: number): string {
  return THAI_DATE.format(at);
}

/** The titles a selection names, in its order: "Bleach", or "Bleach, Naruto". */
export function selectionName(titles: readonly Pick<DailyTitle, "id" | "name">[], selection: readonly string[]): string {
  return selection.map((id) => titles.find((title) => title.id === id)?.name ?? id).join(", ");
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
