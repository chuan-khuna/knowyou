/**
 * Which daily prompts name a glossary term, read the way a play shows them: a title's prompts
 * against its glossary, the mixed questions' against every title's. Content work on the
 * glossaries reruns it to see what is left.
 *
 *   bun scripts/daily-terms.ts [<slug>|mixed ...]
 *     With no slug, every daily title and the mixed questions. For each, prints how many
 *     prompts name a term, then each prompt that does (+, with its terms) and each that
 *     doesn't (-).
 */

import { ANIME_DAILY_TITLES, animeDaily } from "@/games/anime-daily";
import { MIXED, mixedQuestions } from "@/games/daily";

const groups = [
  ...ANIME_DAILY_TITLES.map((title) => ({ id: title.id, questions: title.questions })),
  { id: MIXED.id, questions: mixedQuestions(ANIME_DAILY_TITLES) },
];
const wanted = process.argv.slice(2);
const unknown = wanted.filter((id) => !groups.some((group) => group.id === id));
if (unknown.length > 0) {
  console.error(`unknown: ${unknown.join(" ")}\nslugs: ${groups.map((group) => group.id).join(" ")}`);
  process.exit(1);
}

let named = 0;
let total = 0;
for (const { id, questions } of groups.filter((group) => wanted.length === 0 || wanted.includes(group.id))) {
  const rows = questions.map((question) => ({ question, terms: animeDaily.terms(id, question.question) }));
  const found = rows.filter((row) => row.terms.length > 0);
  console.log(`${id}: ${found.length}/${rows.length} prompts name a glossary term`);
  for (const { question, terms } of found) console.log(`  + ${question.id}  ${question.question}  [${terms.map((t) => t.label).join(", ")}]`);
  for (const { question } of rows.filter((row) => row.terms.length === 0)) console.log(`  - ${question.id}  ${question.question}`);
  named += found.length;
  total += rows.length;
}
if (wanted.length !== 1) console.log(`all: ${named}/${total} prompts name a glossary term`);
