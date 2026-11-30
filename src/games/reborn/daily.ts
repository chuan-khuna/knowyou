/**
 * Reborn's daily title, the module's second entry point beside index.ts. It
 * imports nothing of the quiz, so the daily's page doesn't ship the quiz bank;
 * boundaries.test.ts holds it to that.
 */

import { parseOpenQuestions, type DailyTitle } from "@/games/daily";
import openQuestions from "@/games/reborn/open-questions.json";

/** Reborn's open questions for the daily, from the same scope as the quiz. */
export const rebornDaily: DailyTitle = {
  id: "reborn",
  name: "Reborn",
  questions: parseOpenQuestions(openQuestions),
};
