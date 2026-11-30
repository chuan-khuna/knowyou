import { normalizeName } from "@/games/daily/names";
import { RARITIES, type OpenAnswer, type OpenQuestion } from "@/games/daily/question";

/** The fewest answers an open question may have. */
export const MIN_ANSWERS = 6;
/** The fewest rarities an open question's answers must span, `rarity1` among them. */
const MIN_RARITIES = 3;

const FIELDS = ["id", "question", "source", ...RARITIES.map((r) => `rarity${r}`)];
/** "Coin a name": the wrong verb for a prompt that asks the player to tell one, บอกชื่อ. */
const WRONG_VERB = "ตั้งชื่อ";

/**
 * Every problem with a title's open-questions.json, empty when it is fit to
 * ship: the shape, repeated ids, a prompt that says ตั้งชื่อ (coin a name) for
 * บอกชื่อ (tell the name), too few answers or rarities, a name that two answers
 * (or one answer twice) spell alike once normalized, and a source that isn't
 * an https URL.
 */
export function dailyIssues(raw: unknown): string[] {
  return read(raw).issues;
}

/**
 * Reads a title's open-questions.json into its open questions. Throws listing
 * every `dailyIssues`, so a bad edit fails the tests and the build rather than
 * a play.
 */
export function parseOpenQuestions(raw: unknown): readonly OpenQuestion[] {
  const { questions, issues } = read(raw);
  if (issues.length > 0) throw new Error(`open-questions.json:\n  ${issues.join("\n  ")}`);
  return questions;
}

function read(raw: unknown): { questions: OpenQuestion[]; issues: string[] } {
  if (!Array.isArray(raw)) return { questions: [], issues: ["expected an array of open questions"] };
  const questions: OpenQuestion[] = [];
  const issues: string[] = [];
  const ids = new Set<string>();
  raw.forEach((entry: unknown, i) => {
    const q: Record<string, unknown> = typeof entry === "object" && entry !== null && !Array.isArray(entry) ? (entry as Record<string, unknown>) : {};
    const at = typeof q.id === "string" ? q.id : `question ${i}`;
    const issue = (text: string) => issues.push(`${at}: ${text}`);

    for (const field of Object.keys(q)) if (!FIELDS.includes(field)) issue(`unknown field ${field}`);
    if (typeof q.id !== "string" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(q.id)) issue("id must be lowercase kebab-case");
    else if (ids.has(q.id)) issue("duplicate id");
    else ids.add(q.id);
    if (typeof q.question !== "string" || q.question.trim() === "") issue("question must be text");
    else if (q.question.includes(WRONG_VERB)) issue(`question says ${WRONG_VERB}, ask with บอกชื่อ`);
    if (typeof q.source !== "string" || !isHttpsUrl(q.source)) issue("source must be an https URL");

    const answers: OpenAnswer[] = [];
    for (const rarity of RARITIES) {
      const list = q[`rarity${rarity}`];
      if (!Array.isArray(list) || !list.every(isNameList)) {
        issue(`rarity${rarity} must be a list of answers, each a list of names`);
        continue;
      }
      for (const names of list) answers.push({ names, rarity });
    }
    if (answers.length < MIN_ANSWERS) issue(`${answers.length} answers, needs ${MIN_ANSWERS}`);
    const rarities = new Set(answers.map((a) => a.rarity));
    if (!rarities.has(1)) issue("rarity1 is empty");
    if (rarities.size < MIN_RARITIES) issue(`answers in ${rarities.size} rarities, needs ${MIN_RARITIES}`);

    const spelled = new Map<string, string>();
    for (const name of answers.flatMap((a) => a.names)) {
      const key = normalizeName(name);
      const earlier = spelled.get(key);
      if (key === "") issue(`"${name}" has no letters or digits`);
      else if (earlier !== undefined) issue(`"${earlier}" and "${name}" read the same`);
      else spelled.set(key, name);
    }

    questions.push({ id: at, question: String(q.question), source: String(q.source), answers });
  });
  return { questions, issues };
}

function isNameList(value: unknown): value is [string, ...string[]] {
  return Array.isArray(value) && value.length > 0 && value.every((name) => typeof name === "string" && name.trim() !== "");
}

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}
