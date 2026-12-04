/**
 * The Isan native quiz, คุณเป็นคนอีสานเนทีฟรึป่าว: the module's only entry point.
 * Code outside src/games/isan-native imports from here; boundaries.test.ts fails on
 * any deeper import. The quiz is the shared one in src/games/quiz, with a time limit.
 *
 * Questions cover everyday words, false friends, food and the kitchen, kin words, the
 * twelve merit months, phaya and the elders' words, in their central-Isan meanings.
 * No sound, tone or script questions, and no word whose meaning varies by locality.
 */

import { createQuiz, parseQuestions } from "@/games/quiz";
import { SCORE_BANDS } from "@/games/isan-native/bands";
import questions from "@/games/isan-native/questions.json";

/** Each question's time limit: 30 seconds, as the daily gives. */
export const ISAN_QUESTION_MS = 30_000;

export const isanNativeQuiz = createQuiz({
  id: "isan-native",
  bank: parseQuestions(questions),
  // Its options are Thai and Isan words, with no Japanese or Korean names to gloss.
  glosses: {},
  bands: SCORE_BANDS,
  questionMs: ISAN_QUESTION_MS,
});
