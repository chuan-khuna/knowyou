/**
 * The Prince of Tennis quiz: one of the module's two entry points, with daily.ts for
 * its daily title. Code outside src/games/prince-of-tennis imports from these two only;
 * boundaries.test.ts fails on any deeper import. The quiz is the shared one in
 * src/games/quiz.
 *
 * Questions ask about moves, schools and story events only: no birthdays,
 * numbers, scores or personal trivia.
 */

import { createQuiz, parseGlossary, parseQuestions } from "@/games/quiz";
import { SCORE_BANDS } from "@/games/prince-of-tennis/bands";
import glossary from "@/games/prince-of-tennis/glossary.json";
import questions from "@/games/prince-of-tennis/questions.json";

export const princeOfTennisQuiz = createQuiz({
  id: "prince-of-tennis",
  bank: parseQuestions(questions),
  glosses: parseGlossary(glossary),
  bands: SCORE_BANDS,
});
