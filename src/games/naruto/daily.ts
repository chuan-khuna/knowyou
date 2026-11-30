/**
 * Naruto's daily title, the module's second entry point beside index.ts. It
 * imports nothing of the quiz, so the daily's page doesn't ship the quiz bank;
 * boundaries.test.ts holds it to that.
 */

import { parseOpenQuestions, type DailyTitle } from "@/games/daily";
import openQuestions from "@/games/naruto/open-questions.json";

/** Naruto's open questions for the daily, from the Naruto manga: no Boruto, no anime filler. */
export const narutoDaily: DailyTitle = {
  id: "naruto",
  name: "Naruto",
  questions: parseOpenQuestions(openQuestions),
};
