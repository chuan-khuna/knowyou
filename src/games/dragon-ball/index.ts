/**
 * The Dragon Ball quiz and Dragon Ball's daily title: the module's only entry
 * point. Code outside src/games/dragon-ball imports from here;
 * boundaries.test.ts fails on any deeper import. The quiz and the daily are
 * the shared ones in src/games/quiz and src/games/daily.
 *
 * Quiz questions cover Dragon Ball and Dragon Ball Z, manga and TV anime
 * canon, from the start to the end of the Majin Buu arc. No filler, films, GT,
 * Super or Daima. The daily's open questions also take Dragon Ball Super,
 * manga and TV anime; still no film-only characters, GT, Heroes or Daima.
 */

import { parseOpenQuestions, type DailyTitle } from "@/games/daily";
import { createQuiz, parseGlossary, parseQuestions } from "@/games/quiz";
import { SCORE_BANDS } from "@/games/dragon-ball/bands";
import glossary from "@/games/dragon-ball/glossary.json";
import openQuestions from "@/games/dragon-ball/open-questions.json";
import questions from "@/games/dragon-ball/questions.json";

export const dragonBallQuiz = createQuiz({
  id: "dragon-ball",
  bank: parseQuestions(questions),
  glosses: parseGlossary(glossary),
  bands: SCORE_BANDS,
});

/** Dragon Ball's open questions for the daily. */
export const dragonBallDaily: DailyTitle = {
  id: "dragon-ball",
  name: "Dragon Ball",
  questions: parseOpenQuestions(openQuestions),
};
