const DAY_MS = 24 * 60 * 60 * 1000;
/** Asia/Bangkok is UTC+7 all year. */
const BANGKOK_OFFSET_MS = 7 * 60 * 60 * 1000;
/** The daily's first day, by Bangkok date. Set it to the day the daily ships. */
const LAUNCH_DAY = Date.parse("2026-11-30T00:00:00Z") / DAY_MS;

/**
 * Today's daily seed: the days since launch by Bangkok date, so the daily
 * changes at midnight Thailand time. A time before launch gives 0.
 */
export function dailySeed(now: number): number {
  return Math.max(0, Math.floor((now + BANGKOK_OFFSET_MS) / DAY_MS) - LAUNCH_DAY);
}
