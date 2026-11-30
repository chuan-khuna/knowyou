/**
 * Haikyu!!'s daily title, the module's second entry point beside index.ts. It
 * imports the title's glossary and the shared quiz module's parser, never the
 * quiz bank, so the daily's page doesn't ship the quiz questions;
 * boundaries.test.ts holds it to that.
 */

import { parseOpenQuestions, type DailyTitle } from "@/games/daily";
import { parseGlossary } from "@/games/quiz";
import glossary from "@/games/haikyu/glossary.json";
import openQuestions from "@/games/haikyu/open-questions.json";

/** Haikyu!!'s open questions for the daily, from the same scope as the quiz. */
export const haikyuDaily: DailyTitle = {
  id: "haikyu",
  name: "Haikyu!!",
  questions: parseOpenQuestions(openQuestions),
  glosses: parseGlossary(glossary),
};
