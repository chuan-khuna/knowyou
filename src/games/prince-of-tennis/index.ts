/**
 * The Prince of Tennis quiz and Prince of Tennis's daily title: the module's
 * only entry point. Code outside src/games/prince-of-tennis imports from here;
 * boundaries.test.ts fails on any deeper import. The quiz and the daily are
 * the shared ones in src/games/quiz and src/games/daily.
 *
 * Questions ask about moves, schools and story events only: no birthdays,
 * numbers, scores or personal trivia.
 */

import { parseOpenQuestions, type DailyTitle } from "@/games/daily";
import { createQuiz, parseGlossary, parseQuestions } from "@/games/quiz";
import { SCORE_BANDS } from "@/games/prince-of-tennis/bands";
import glossary from "@/games/prince-of-tennis/glossary.json";
import openQuestions from "@/games/prince-of-tennis/open-questions.json";
import questions from "@/games/prince-of-tennis/questions.json";

export const princeOfTennisQuiz = createQuiz({
  id: "prince-of-tennis",
  bank: parseQuestions(questions),
  glosses: parseGlossary(glossary),
  bands: SCORE_BANDS,
});

/** Prince of Tennis's open questions for the daily, from the same scope as the quiz. */
export const princeOfTennisDaily: DailyTitle = {
  id: "prince-of-tennis",
  name: "Prince of Tennis",
  questions: parseOpenQuestions(openQuestions),
};
