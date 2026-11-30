/**
 * The Bleach quiz and Bleach's daily title: the module's only entry point.
 * Code outside src/games/bleach imports from here; boundaries.test.ts fails on
 * any deeper import. The quiz and the daily are the shared ones in
 * src/games/quiz and src/games/daily.
 *
 * Questions cover the manga, the 366-episode TV anime and the Thousand-Year
 * Blood War anime; where TYBW differs, the manga wins. No anime filler, films,
 * novels, games or musicals.
 */

import { parseOpenQuestions, type DailyTitle } from "@/games/daily";
import { createQuiz, parseGlossary, parseQuestions } from "@/games/quiz";
import { SCORE_BANDS } from "@/games/bleach/bands";
import glossary from "@/games/bleach/glossary.json";
import openQuestions from "@/games/bleach/open-questions.json";
import questions from "@/games/bleach/questions.json";

export const bleachQuiz = createQuiz({
  id: "bleach",
  bank: parseQuestions(questions),
  glosses: parseGlossary(glossary),
  bands: SCORE_BANDS,
});

/** Bleach's open questions for the daily, from the same scope as the quiz. */
export const bleachDaily: DailyTitle = {
  id: "bleach",
  name: "Bleach",
  questions: parseOpenQuestions(openQuestions),
};
