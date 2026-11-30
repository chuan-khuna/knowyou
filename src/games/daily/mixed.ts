import { parseMixedQuestions } from "@/games/daily/bank";
import mixedQuestionsJson from "@/games/daily/mixed-questions.json";
import type { MixedQuestion, TitleTag } from "@/games/daily/question";

/**
 * The daily's own mixed questions, read against the titles their answers come
 * from, so each answer is tagged with its title's name. Throws listing every
 * `mixedIssues`, as a title's bank does.
 */
export function mixedQuestions(titles: readonly TitleTag[]): readonly MixedQuestion[] {
  return parseMixedQuestions(mixedQuestionsJson, titles);
}
