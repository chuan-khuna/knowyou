/**
 * The Attack on Titan quiz: the module's one entry point. Code outside
 * src/games/attack-on-titan imports from here only; boundaries.test.ts fails on
 * any deeper import. The quiz is the shared one in src/games/quiz.
 *
 * Questions cover the whole manga, chapters 1 to 139 with the volume 34 extra
 * pages, and the anime where it adapts them. No OADs, spin-offs, novels,
 * live-action or recap films, games or stage plays.
 */

import { createQuiz, parseGlossary, parseQuestions } from "@/games/quiz";
import { SCORE_BANDS } from "@/games/attack-on-titan/bands";
import glossary from "@/games/attack-on-titan/glossary.json";
import questions from "@/games/attack-on-titan/questions.json";

export const attackOnTitanQuiz = createQuiz({
  id: "attack-on-titan",
  bank: parseQuestions(questions),
  glosses: parseGlossary(glossary),
  bands: SCORE_BANDS,
});
