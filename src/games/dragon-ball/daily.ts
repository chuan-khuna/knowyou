/**
 * Dragon Ball's daily title, the module's second entry point beside index.ts.
 * It imports the title's glossary and the shared quiz module's parser, never
 * the quiz bank, so the daily's page doesn't ship the quiz questions;
 * boundaries.test.ts holds it to that.
 */

import { parseOpenQuestions, type DailyTitle } from "@/games/daily";
import { parseGlossary } from "@/games/quiz";
import glossary from "@/games/dragon-ball/glossary.json";
import openQuestions from "@/games/dragon-ball/open-questions.json";

/**
 * Dragon Ball's open questions for the daily, from Dragon Ball, Z and Super,
 * manga and TV anime (the user chose to keep Super, which the quiz leaves
 * out). No film-only characters, GT, Heroes or Daima.
 */
export const dragonBallDaily: DailyTitle = {
  id: "dragon-ball",
  name: "Dragon Ball",
  questions: parseOpenQuestions(openQuestions),
  glosses: parseGlossary(glossary),
};
