/**
 * The Kuroko no Basket quiz and Kuroko no Basket's daily title: the module's
 * only entry point. Code outside src/games/kuroko-no-basket imports from here;
 * boundaries.test.ts fails on any deeper import. The quiz and the daily are the
 * shared ones in src/games/quiz and src/games/daily.
 *
 * Questions cover the manga, the three TV seasons and the EXTRA GAME sequel.
 * No Last Game film-only changes, novels, games or stage plays.
 */

import { parseOpenQuestions, type DailyTitle } from "@/games/daily";
import { createQuiz, parseGlossary, parseQuestions } from "@/games/quiz";
import { SCORE_BANDS } from "@/games/kuroko-no-basket/bands";
import glossary from "@/games/kuroko-no-basket/glossary.json";
import openQuestions from "@/games/kuroko-no-basket/open-questions.json";
import questions from "@/games/kuroko-no-basket/questions.json";

export const kurokoNoBasketQuiz = createQuiz({
  id: "kuroko-no-basket",
  bank: parseQuestions(questions),
  glosses: parseGlossary(glossary),
  bands: SCORE_BANDS,
});

/** Kuroko no Basket's open questions for the daily, from the same scope as the quiz. */
export const kurokoNoBasketDaily: DailyTitle = {
  id: "kuroko-no-basket",
  name: "Kuroko no Basket",
  questions: parseOpenQuestions(openQuestions),
};
