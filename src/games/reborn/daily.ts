/**
 * Reborn's daily title, the module's second entry point beside index.ts. It
 * imports the title's glossary and the shared quiz module's parser, never the
 * quiz bank, so the daily's page doesn't ship the quiz questions;
 * boundaries.test.ts holds it to that.
 */

import { parseOpenQuestions, type DailyTitle } from "@/games/daily";
import { parseGlossary } from "@/games/quiz";
import glossary from "@/games/reborn/glossary.json";
import openQuestions from "@/games/reborn/open-questions.json";

/** Reborn's open questions for the daily, from the same scope as the quiz. */
export const rebornDaily: DailyTitle = {
  id: "reborn",
  name: "Reborn",
  questions: parseOpenQuestions(openQuestions),
  glosses: parseGlossary(glossary),
};
