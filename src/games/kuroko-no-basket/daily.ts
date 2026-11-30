/**
 * Kuroko no Basket's daily title, the module's second entry point beside index.ts. It
 * imports nothing of the quiz, so the daily's page doesn't ship the quiz bank;
 * boundaries.test.ts holds it to that.
 */

import { parseOpenQuestions, type DailyTitle } from "@/games/daily";
import openQuestions from "@/games/kuroko-no-basket/open-questions.json";

/** Kuroko no Basket's open questions for the daily, from the same scope as the quiz. */
export const kurokoNoBasketDaily: DailyTitle = {
  id: "kuroko-no-basket",
  name: "Kuroko no Basket",
  questions: parseOpenQuestions(openQuestions),
};
