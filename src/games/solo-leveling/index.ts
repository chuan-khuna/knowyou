/**
 * The Solo Leveling quiz and Solo Leveling's daily title: the module's only
 * entry point. Code outside src/games/solo-leveling imports from here;
 * boundaries.test.ts fails on any deeper import. The quiz and the daily are
 * the shared ones in src/games/quiz and src/games/daily.
 *
 * Questions cover the main story only: the webtoon chapters 1 to 179, and the
 * anime where it adapts them. No side stories, Ragnarok, games, film-only
 * scenes or web-novel-only details. Glosses are Korean.
 */

import { parseOpenQuestions, type DailyTitle } from "@/games/daily";
import { createQuiz, parseGlossary, parseQuestions } from "@/games/quiz";
import { SCORE_BANDS } from "@/games/solo-leveling/bands";
import glossary from "@/games/solo-leveling/glossary.json";
import openQuestions from "@/games/solo-leveling/open-questions.json";
import questions from "@/games/solo-leveling/questions.json";

export const soloLevelingQuiz = createQuiz({
  id: "solo-leveling",
  bank: parseQuestions(questions),
  glosses: parseGlossary(glossary),
  bands: SCORE_BANDS,
});

/** Solo Leveling's open questions for the daily, from the same scope as the quiz. */
export const soloLevelingDaily: DailyTitle = {
  id: "solo-leveling",
  name: "Solo Leveling",
  questions: parseOpenQuestions(openQuestions),
};
