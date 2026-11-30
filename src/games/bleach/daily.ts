/**
 * Bleach's daily title, the module's second entry point beside index.ts. It
 * imports the title's glossary and the shared quiz module's parser, never the
 * quiz bank, so the daily's page doesn't ship the quiz questions;
 * boundaries.test.ts holds it to that.
 */

import { parseOpenQuestions, type DailyTitle } from "@/games/daily";
import { parseGlossary } from "@/games/quiz";
import glossary from "@/games/bleach/glossary.json";
import openQuestions from "@/games/bleach/open-questions.json";

/** Bleach's open questions for the daily, from the same scope as the quiz. */
export const bleachDaily: DailyTitle = {
  id: "bleach",
  name: "Bleach",
  questions: parseOpenQuestions(openQuestions),
  glosses: parseGlossary(glossary),
};
