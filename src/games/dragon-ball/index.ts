/**
 * The Dragon Ball quiz: one of the module's two entry points, with daily.ts
 * for its daily title. Code outside src/games/dragon-ball imports from these
 * two only; boundaries.test.ts fails on any deeper import. The quiz is the
 * shared one in src/games/quiz.
 *
 * Questions cover Dragon Ball and Dragon Ball Z, manga and TV anime canon, from the start to the end of the
 * Majin Buu arc. No filler, films, GT, Super or Daima.
 */

import { createQuiz, parseGlossary, parseQuestions } from "@/games/quiz";
import { SCORE_BANDS } from "@/games/dragon-ball/bands";
import glossary from "@/games/dragon-ball/glossary.json";
import questions from "@/games/dragon-ball/questions.json";

export const dragonBallQuiz = createQuiz({
  id: "dragon-ball",
  bank: parseQuestions(questions),
  glosses: parseGlossary(glossary),
  bands: SCORE_BANDS,
});
