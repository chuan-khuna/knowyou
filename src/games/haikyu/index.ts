/**
 * The Haikyu!! quiz and Haikyu!!'s daily title: the module's only entry point.
 * Code outside src/games/haikyu imports from here; boundaries.test.ts fails on
 * any deeper import. The quiz and the daily are the shared ones in
 * src/games/quiz and src/games/daily.
 *
 * Questions cover the whole manga, chapters 1 to 402, and the anime where it
 * adapts them. No OVAs, recap films, novels, spin-offs, games or stage plays.
 */

import { parseOpenQuestions, type DailyTitle } from "@/games/daily";
import { createQuiz, parseGlossary, parseQuestions } from "@/games/quiz";
import { SCORE_BANDS } from "@/games/haikyu/bands";
import glossary from "@/games/haikyu/glossary.json";
import openQuestions from "@/games/haikyu/open-questions.json";
import questions from "@/games/haikyu/questions.json";

export const haikyuQuiz = createQuiz({
  id: "haikyu",
  bank: parseQuestions(questions),
  glosses: parseGlossary(glossary),
  bands: SCORE_BANDS,
});

/** Haikyu!!'s open questions for the daily, from the same scope as the quiz. */
export const haikyuDaily: DailyTitle = {
  id: "haikyu",
  name: "Haikyu!!",
  questions: parseOpenQuestions(openQuestions),
};
