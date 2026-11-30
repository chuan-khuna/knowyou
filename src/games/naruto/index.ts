/**
 * The Naruto quiz and Naruto's daily title: the module's only entry point.
 * Code outside src/games/naruto imports from here; boundaries.test.ts fails on
 * any deeper import. The quiz and the daily are the shared ones in
 * src/games/quiz and src/games/daily.
 *
 * Questions cover Naruto and Naruto Shippuden, up to the end of the Fourth
 * Shinobi World War. The open questions keep to the Naruto manga: no Boruto,
 * no anime filler.
 */

import { parseOpenQuestions, type DailyTitle } from "@/games/daily";
import { createQuiz, parseGlossary, parseQuestions } from "@/games/quiz";
import { SCORE_BANDS } from "@/games/naruto/bands";
import glossary from "@/games/naruto/glossary.json";
import openQuestions from "@/games/naruto/open-questions.json";
import questions from "@/games/naruto/questions.json";

export const narutoQuiz = createQuiz({
  id: "naruto",
  bank: parseQuestions(questions),
  glosses: parseGlossary(glossary),
  bands: SCORE_BANDS,
});

/** Naruto's open questions for the daily, from the Naruto manga. */
export const narutoDaily: DailyTitle = {
  id: "naruto",
  name: "Naruto",
  questions: parseOpenQuestions(openQuestions),
};
