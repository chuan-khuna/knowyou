/**
 * The Reborn quiz and Reborn's daily title: the module's only entry point.
 * Code outside src/games/reborn imports from here; boundaries.test.ts fails on
 * any deeper import. The quiz and the daily are the shared ones in
 * src/games/quiz and src/games/daily.
 *
 * Questions cover Katekyo Hitman Reborn!: the whole manga, to the end of the Curse of the Rainbow, and the TV
 * anime where it follows the manga. No anime-only arcs, OVAs, light novels or games.
 */

import { parseOpenQuestions, type DailyTitle } from "@/games/daily";
import { createQuiz, parseGlossary, parseQuestions } from "@/games/quiz";
import { SCORE_BANDS } from "@/games/reborn/bands";
import glossary from "@/games/reborn/glossary.json";
import openQuestions from "@/games/reborn/open-questions.json";
import questions from "@/games/reborn/questions.json";

export const rebornQuiz = createQuiz({
  id: "reborn",
  bank: parseQuestions(questions),
  glosses: parseGlossary(glossary),
  bands: SCORE_BANDS,
});

/** Reborn's open questions for the daily, from the same scope as the quiz. */
export const rebornDaily: DailyTitle = {
  id: "reborn",
  name: "Reborn",
  questions: parseOpenQuestions(openQuestions),
};
