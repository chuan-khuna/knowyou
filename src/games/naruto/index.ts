/**
 * The Naruto quiz: one of the module's two entry points, with daily.ts for
 * its daily title. Code outside src/games/naruto imports from these two only;
 * boundaries.test.ts fails on any deeper import. The quiz is the shared one in
 * src/games/quiz.
 *
 * Questions cover Naruto and Naruto Shippuden, up to the end of the Fourth
 * Shinobi World War.
 */

import { createQuiz, parseGlossary, parseQuestions } from "@/games/quiz";
import { SCORE_BANDS } from "@/games/naruto/bands";
import glossary from "@/games/naruto/glossary.json";
import questions from "@/games/naruto/questions.json";

export const narutoQuiz = createQuiz({
  id: "naruto",
  bank: parseQuestions(questions),
  glosses: parseGlossary(glossary),
  bands: SCORE_BANDS,
});
