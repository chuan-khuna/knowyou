/**
 * The anime daily: seven open questions a day, 30 seconds each, where any
 * right answer scores and a rarer one scores more. The module's only entry
 * point; code outside src/games/daily imports from here, and
 * boundaries.test.ts fails on any deeper import. A title is data: its
 * open-questions.json, read by `parseOpenQuestions` into a `DailyTitle`. The
 * daily's own data is its mixed questions, in mixed-questions.json.
 */

export { RESULT_BANDS } from "@/games/daily/bands";
export { MIN_ANSWERS, dailyIssues, mixedIssues, parseMixedQuestions, parseOpenQuestions } from "@/games/daily/bank";
export {
  MAX_POINTS,
  QUESTIONS_PER_DAILY,
  QUESTION_MS,
  createDaily,
  type AskedQuestion,
  type AskingDailyPlay,
  type Daily,
  type DailyAnswer,
  type DailyEvent,
  type DailyLog,
  type DailyPlay,
  type DailyTry,
  type FinishedDailyPlay,
  type HitTry,
  type Suggestion,
} from "@/games/daily/daily";
export { mixedQuestions } from "@/games/daily/mixed";
export { MAX_SUGGESTIONS, normalizeName } from "@/games/daily/names";
export {
  MIXED,
  RARITIES,
  RARITY,
  type DailyTitle,
  type MixedAnswer,
  type MixedQuestion,
  type OpenAnswer,
  type OpenQuestion,
  type Rarity,
  type TitleTag,
} from "@/games/daily/question";
export { DAILY_RECORD_KEY, encodeDailyRecord, parseDailyRecord, type DailyRecord } from "@/games/daily/record";
export { bangkokDate, dailySeed } from "@/games/daily/seed";
export { ALL_ANIME, NO_SCORE_MARK, dailyShareQuery, readDailyShareQuery, selectionName, shareText, thaiDate } from "@/games/daily/share";
export { countPlay, isPractice, streak, type CountedDay, type CountedDays } from "@/games/daily/streak";
