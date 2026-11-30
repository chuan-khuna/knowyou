/**
 * The daily kept in the browser under one versioned key: the play on screen
 * and the counted days. The play is its log, so a refresh replays it at the
 * new time: a question whose 30 seconds ran out while away is a timeout, and
 * a refresh never buys time. This file only turns the record into a string
 * and back; the screen reads and writes the storage.
 */

import { MAX_POINTS, QUESTIONS_PER_DAILY, type Daily, type DailyEvent, type DailyLog } from "@/games/daily/daily";
import { RARITIES, type Rarity } from "@/games/daily/question";
import { bangkokDate } from "@/games/daily/seed";
import type { CountedDay, CountedDays } from "@/games/daily/streak";

/** The browser storage key. */
export const DAILY_RECORD_KEY = "knowyou:daily";

export interface DailyRecord {
  /** The play on screen, in progress or showing its result. Null on the intro. */
  readonly play: DailyLog | null;
  readonly days: CountedDays;
}

export function encodeDailyRecord(record: DailyRecord): string {
  return JSON.stringify({ v: 1, play: record.play, days: record.days });
}

/**
 * The record in `raw`, or null when it is missing, isn't JSON, has another
 * `v`, or any field is malformed. A well-formed play the daily can no longer
 * draw, such as one on a title it lacks, is dropped and the counted days
 * kept. Never throws.
 */
export function parseDailyRecord(daily: Daily, raw: string | null): DailyRecord | null {
  if (raw === null) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isObject(value) || value.v !== 1 || !isObject(value.days)) return null;

  const play = value.play === null ? null : parseLog(value.play);
  if (play === undefined) return null;
  const days: Record<string, CountedDay> = {};
  for (const [date, entry] of Object.entries(value.days)) {
    const day = parseDay(date, entry);
    if (day === null) return null;
    days[date] = day;
  }
  return { play: play !== null && draws(daily, play) ? play : null, days };
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const isSeed = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 0xffffffff;
/** A time in whole ms since the epoch. */
const isTime = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
const isSelection = (value: unknown): value is string[] =>
  Array.isArray(value) && value.length > 0 && value.every((id) => typeof id === "string") && new Set(value).size === value.length;
const isRarityOrNull = (value: unknown): value is Rarity | null => value === null || RARITIES.some((rarity) => rarity === value);

/** The log, or undefined when it is malformed. */
function parseLog(value: unknown): DailyLog | undefined {
  if (!isObject(value)) return undefined;
  const { selection, seed, startedAt, events } = value;
  if (!isSelection(selection) || !isSeed(seed) || !isTime(startedAt) || !Array.isArray(events)) return undefined;
  const parsed = events.map(parseEvent);
  if (!parsed.every((event) => event !== null)) return undefined;
  return { selection: [...selection], seed, startedAt, events: parsed };
}

function parseEvent(value: unknown): DailyEvent | null {
  if (!isObject(value)) return null;
  const { kind, text, at } = value;
  if (!isTime(at)) return null;
  if (kind === "try") return typeof text === "string" ? { kind, text, at } : null;
  if (kind === "skip" || kind === "next") return { kind, at };
  return null;
}

/** The counted day, or null when it is malformed or its play didn't start on `date`. */
function parseDay(date: string, value: unknown): CountedDay | null {
  if (!isObject(value)) return null;
  const { startedAt, seed, selection, total, rarities } = value;
  if (!isTime(startedAt) || bangkokDate(startedAt) !== date || !isSeed(seed) || !isSelection(selection)) return null;
  if (typeof total !== "number" || !Number.isInteger(total) || total < 0 || total > MAX_POINTS) return null;
  if (!Array.isArray(rarities) || rarities.length !== QUESTIONS_PER_DAILY || !rarities.every(isRarityOrNull)) return null;
  return { startedAt, seed, selection: [...selection], total, rarities: [...rarities] };
}

/** Whether the daily can replay the log: every title in its selection is one the daily has. */
function draws(daily: Daily, log: DailyLog): boolean {
  try {
    daily.play(log, log.startedAt);
    return true;
  } catch {
    return false;
  }
}
