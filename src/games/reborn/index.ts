/**
 * The Reborn quiz: one of the module's two entry points, with daily.ts for
 * its daily title. Code outside src/games/reborn imports from these two only;
 * boundaries.test.ts fails on any deeper import. The quiz is the shared one in
 * src/games/quiz.
 *
 * Questions cover Katekyo Hitman Reborn!: the whole manga, to the end of the Curse of the Rainbow, and the TV
 * anime where it follows the manga. No anime-only arcs, OVAs, light novels or games.
 */

import { createQuiz, parseGlossary, parseQuestions } from "@/games/quiz";
import { SCORE_BANDS } from "@/games/reborn/bands";
import glossary from "@/games/reborn/glossary.json";
import questions from "@/games/reborn/questions.json";

export const rebornQuiz = createQuiz({
  id: "reborn",
  bank: parseQuestions(questions),
  glosses: parseGlossary(glossary),
  bands: SCORE_BANDS,
});
