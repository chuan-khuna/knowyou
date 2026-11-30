const DAY_MS = 24 * 60 * 60 * 1000;
/** Asia/Bangkok is UTC+7 all year. */
const BANGKOK_OFFSET_MS = 7 * 60 * 60 * 1000;
/** The daily's first day, by Bangkok date. Set it to the day the daily ships. */
const LAUNCH_DAY = Date.parse("2026-11-30T00:00:00Z") / DAY_MS;

/** The Bangkok date of `at` as a day number: days since 1970-01-01. */
export function bangkokDay(at: number): number {
  return Math.floor((at + BANGKOK_OFFSET_MS) / DAY_MS);
}

/** A day number as YYYY-MM-DD. */
export function dateOfDay(day: number): string {
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

/** The Bangkok date of `at` as YYYY-MM-DD, so 23:59 and 00:01 Thailand time fall on different dates. */
export function bangkokDate(at: number): string {
  return dateOfDay(bangkokDay(at));
}

/**
 * Today's daily seed: the days since launch by Bangkok date, so the daily
 * changes at midnight Thailand time. A time before launch gives 0.
 */
export function dailySeed(now: number): number {
  return Math.max(0, bangkokDay(now) - LAUNCH_DAY);
}
