import { normalizeName, reversedName } from "@/games/daily/names";
import { RARITIES, type MixedAnswer, type MixedQuestion, type OpenAnswer, type OpenQuestion, type TitleTag } from "@/games/daily/question";

/** The fewest answers an open question may have. */
export const MIN_ANSWERS = 6;
/** The fewest rarities an open question's answers must span, `rarity1` among them. */
const MIN_RARITIES = 3;
/** The fewest titles a mixed question's answers must come from. */
const MIN_TITLES = 2;

const RARITY_FIELDS = RARITIES.map((r) => `rarity${r}`);
/** "Coin a name": the wrong verb for a prompt that asks the player to tell one, บอกชื่อ. */
const WRONG_VERB = "ตั้งชื่อ";

/**
 * Every problem with a title's open-questions.json, empty when it is fit to
 * ship: the shape, repeated ids, a prompt that says ตั้งชื่อ (coin a name) for
 * บอกชื่อ (tell the name), too few answers or rarities, a name that two answers
 * (or one answer twice) spell alike once normalized, a name that read in the
 * other order spells another answer's, and a source that isn't an https URL.
 */
export function dailyIssues(raw: unknown): string[] {
  return read(raw, titleQuestion).issues;
}

/**
 * Reads a title's open-questions.json into its open questions. Throws listing
 * every `dailyIssues`, so a bad edit fails the tests and the build rather than
 * a play.
 */
export function parseOpenQuestions(raw: unknown): readonly OpenQuestion[] {
  return parsed(read(raw, titleQuestion), "open-questions.json");
}

/**
 * Every problem with the daily's mixed-questions.json, read against the titles
 * its answers may come from: each of `dailyIssues`' rules but the one source,
 * and in its place a `sources` map from each title's id to a map from each of
 * its answers' canonical (first) name to an https page. Every answer must be
 * in it exactly once, under a title in `titles`, with no other names, and the
 * answers must come from at least two titles.
 */
export function mixedIssues(raw: unknown, titles: readonly TitleTag[]): string[] {
  return read(raw, mixedQuestion(titles)).issues;
}

/**
 * Reads the daily's mixed-questions.json, tagging each answer with its title.
 * Throws listing every `mixedIssues`.
 */
export function parseMixedQuestions(raw: unknown, titles: readonly TitleTag[]): readonly MixedQuestion[] {
  return parsed(read(raw, mixedQuestion(titles)), "mixed-questions.json");
}

function parsed<Q>({ questions, issues }: { questions: Q[]; issues: string[] }, file: string): readonly Q[] {
  if (issues.length > 0) throw new Error(`${file}:\n  ${issues.join("\n  ")}`);
  return questions;
}

type Issue = (text: string) => void;

/** One kind of bank entry: the fields it has beside the answers, and how to read them into a question. */
interface Kind<Q> {
  readonly fields: readonly string[];
  readonly finish: (entry: Record<string, unknown>, base: { id: string; question: string; answers: OpenAnswer[] }, issue: Issue) => Q;
}

/** A title's open question: one `source` that names every answer. */
const titleQuestion: Kind<OpenQuestion> = {
  fields: ["source"],
  finish: (entry, base, issue) => {
    if (typeof entry.source !== "string" || !isHttpsUrl(entry.source)) issue("source must be an https URL");
    return { ...base, source: String(entry.source) };
  },
};

/** A mixed question: a `sources` map that gives each answer its title and its own page. */
function mixedQuestion(titles: readonly TitleTag[]): Kind<MixedQuestion> {
  const known = new Map(titles.map((title) => [title.id, title]));
  return {
    fields: ["sources"],
    finish: (entry, base, issue) => {
      const pages = new Map<string, { title: TitleTag; source: string }>();
      const sources = isRecord(entry.sources) ? entry.sources : null;
      if (!sources) issue("sources must map each title's id to its answers' pages");
      for (const [id, byName] of Object.entries(sources ?? {})) {
        const title = known.get(id);
        if (!title) issue(`sources names ${id}, which is not a daily title`);
        if (!isRecord(byName)) {
          issue(`sources.${id} must map each answer's first name to its page`);
          continue;
        }
        for (const [name, source] of Object.entries(byName)) {
          if (typeof source !== "string" || !isHttpsUrl(source)) issue(`sources.${id} "${name}" must be an https URL`);
          if (pages.has(name)) issue(`"${name}" is in sources twice`);
          // An unknown title is already an issue; keeping its answers' pages spares an issue per answer.
          else pages.set(name, { title: title ?? { id, name: id }, source: String(source) });
        }
      }
      const firsts = new Set(base.answers.map((answer) => answer.names[0]));
      for (const name of pages.keys()) if (!firsts.has(name)) issue(`sources has "${name}", which no answer names first`);

      const answers: MixedAnswer[] = [];
      for (const answer of base.answers) {
        const page = pages.get(answer.names[0]);
        if (page) answers.push({ ...answer, ...page });
        else if (sources) issue(`"${answer.names[0]}" has no page in sources`);
      }
      const from = new Set(answers.map((answer) => answer.title.id));
      if (from.size < MIN_TITLES) issue(`answers from ${from.size} title${from.size === 1 ? "" : "s"}, needs ${MIN_TITLES}`);
      return { id: base.id, question: base.question, answers };
    },
  };
}

function read<Q>(raw: unknown, kind: Kind<Q>): { questions: Q[]; issues: string[] } {
  if (!Array.isArray(raw)) return { questions: [], issues: ["expected an array of open questions"] };
  const fields = ["id", "question", ...kind.fields, ...RARITY_FIELDS];
  const questions: Q[] = [];
  const issues: string[] = [];
  const ids = new Set<string>();
  raw.forEach((entry: unknown, i) => {
    const q: Record<string, unknown> = isRecord(entry) ? entry : {};
    const at = typeof q.id === "string" ? q.id : `question ${i}`;
    const issue = (text: string) => issues.push(`${at}: ${text}`);

    for (const field of Object.keys(q)) if (!fields.includes(field)) issue(`unknown field ${field}`);
    if (typeof q.id !== "string" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(q.id)) issue("id must be lowercase kebab-case");
    else if (ids.has(q.id)) issue("duplicate id");
    else ids.add(q.id);
    if (typeof q.question !== "string" || q.question.trim() === "") issue("question must be text");
    else if (q.question.includes(WRONG_VERB)) issue(`question says ${WRONG_VERB}, ask with บอกชื่อ`);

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

    const spelled = new Map<string, { name: string; answer: OpenAnswer }>();
    for (const answer of answers) {
      for (const name of answer.names) {
        const key = normalizeName(name);
        const earlier = spelled.get(key);
        if (key === "") issue(`"${name}" has no letters or digits`);
        else if (earlier !== undefined) issue(`"${earlier.name}" and "${name}" read the same`);
        else spelled.set(key, { name, answer });
      }
    }
    // A name read in the other order scores too, so it must not read as another answer's name.
    const turned = new Map<string, { name: string; answer: OpenAnswer }>();
    for (const answer of answers) {
      for (const name of answer.names) {
        const key = reversedName(name);
        if (key === null) continue;
        const clash = [spelled.get(key), turned.get(key)].find((other) => other !== undefined && other.answer !== answer);
        if (clash) issue(`"${name}" read in the other order is "${clash.name}"`);
        else if (!turned.has(key)) turned.set(key, { name, answer });
      }
    }

    questions.push(kind.finish(q, { id: at, question: String(q.question), answers }, issue));
  });
  return { questions, issues };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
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
