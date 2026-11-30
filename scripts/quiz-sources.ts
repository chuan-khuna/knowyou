/**
 * Saves a title's source pages as plain text, checks its banks against them, and proposes
 * open-question rarities from them. The method is docs/documents/how-to-create-quiz.md; the
 * text stays in tmp/, which git ignores. Every command takes `--tmp <dir>` (default `tmp`).
 *
 *   bun scripts/quiz-sources.ts fetch <slug> <https://host/wiki/Page> ...
 *     Saves each page to tmp/<slug>/<Page>.txt. The first line is `URL: <page url>`.
 *     Works for any MediaWiki: a fandom wiki (api.php) or Wikipedia (w/api.php).
 *
 *   bun scripts/quiz-sources.ts check <slug>...
 *     For every question in src/games/<slug>/questions.json, finds the saved page for its
 *     source and requires its evidence quote in that page's text. For every open question in
 *     src/games/<slug>/open-questions.json, requires some name of each answer in the text of
 *     that answer's source page. The slug `mixed` checks the daily's mixed questions,
 *     src/games/daily/mixed-questions.json: each answer's page must be saved in its own
 *     title's folder, tmp/<title>/. Exits 1 on any miss.
 *
 *   bun scripts/quiz-sources.ts rarity <slug>
 *     For every open question, counts the saved pages of each answer's title that mention
 *     it and prints the rarity `proposeRarity` gives beside the bank's. Never edits the bank.
 *     `rarity mixed` ranks answers from different titles by the share of their own title's
 *     pages that name them at least 3 times, as folders and their navigation boxes differ.
 */

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ANIME_DAILY_TITLES } from "@/games/anime-daily";
import { RARITY, normalizeName, parseMixedQuestions, parseOpenQuestions, type OpenAnswer, type Rarity } from "@/games/daily";

const USER_AGENT = "byou-quiz-sources/1.0";

/** Whitespace, quote marks and dashes vary between the page and a quote copied from it. */
function normalize(text: string): string {
  return text
    .normalize("NFC")
    .replace(/[‘’ʼ]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[‐-―]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

/** A page URL without its fragment or query, with the title decoded, so links to one page compare equal. */
function pageKey(url: string): string {
  const u = new URL(url);
  return `${u.host}${decodeURIComponent(u.pathname).replace(/ /g, "_")}`;
}

function htmlToText(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<sup[^>]*class="[^"]*reference[^"]*"[\s\S]*?<\/sup>/gi, "")
    .replace(/<br\s*\/?>|<\/(p|div|li|tr|h[1-6]|dd|dt|table)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n\n")
    .trim();
}

async function fetchPage(tmp: string, slug: string, pageUrl: string): Promise<void> {
  const u = new URL(pageUrl);
  const title = decodeURIComponent(u.pathname.replace(/^\/wiki\//, ""));
  const api = u.host.endsWith("wikipedia.org") ? `https://${u.host}/w/api.php` : `https://${u.host}/api.php`;
  const query = new URLSearchParams({ action: "parse", page: title, prop: "text", redirects: "1", format: "json", formatversion: "2" });
  const res = await fetch(`${api}?${query}`, { headers: { "User-Agent": USER_AGENT } });
  const body = (await res.json()) as { parse?: { title: string; text: string }; error?: { info: string } };
  if (!body.parse) throw new Error(`${pageUrl}: ${body.error?.info ?? res.status}`);
  const finalUrl = `https://${u.host}/wiki/${body.parse.title.replace(/ /g, "_")}`;
  const dir = join(tmp, slug);
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `${body.parse.title.replace(/[/\\:]/g, "_")}.txt`);
  writeFileSync(file, `URL: ${finalUrl}\n\n${htmlToText(body.parse.text)}\n`);
  console.log(`${file}  ${finalUrl}${finalUrl === pageUrl ? "" : `  (from ${pageUrl})`}`);
}

/** Each saved page's text after its `URL:` line, by the page key of that URL. Notes and drafts have no such line. */
function savedPages(tmp: string, slug: string): Map<string, string> {
  const dir = join(tmp, slug);
  const pages = new Map<string, string>();
  if (!existsSync(dir)) return pages;
  for (const name of readdirSync(dir).filter((n) => n.endsWith(".txt"))) {
    const text = readFileSync(join(dir, name), "utf8");
    const url = /^URL: (\S+)/.exec(text)?.[1];
    if (url) pages.set(pageKey(url), text.slice(text.indexOf("\n") + 1));
  }
  return pages;
}

/**
 * A page's text in the form names are matched in: its words, each through `normalizeName`,
 * run together, with a mark at every word's start and end.
 */
export interface PageText {
  readonly letters: string;
  readonly bounds: Uint8Array;
}

export function pageText(text: string): PageText {
  const words = text
    .split(/[^\p{L}\p{N}\p{M}]+/u)
    .map(normalizeName)
    .filter((word) => word !== "");
  const letters = words.join("");
  const bounds = new Uint8Array(letters.length + 1);
  let at = 0;
  for (const word of words) {
    bounds[at] = 1;
    at += word.length;
  }
  bounds[at] = 1;
  return { letters, bounds };
}

/**
 * Whether the page names `name`: its normalized letters run from a word's start to a word's
 * end, so case, long-vowel marks, spaces and hyphens never matter ("Gokakyu" finds "Gōkakyū",
 * "Shunshun Rikka" finds "Shun Shun Rikka"), but "Nel" never finds "channel".
 */
export function mentions(page: PageText, name: string): boolean {
  return timesNamed(page, name, 1) > 0;
}

/** How many times the page names `name`, as `mentions` finds it, counting no further than `upTo`. */
function timesNamed(page: PageText, name: string, upTo: number): number {
  const key = normalizeName(name);
  if (key === "") return 0;
  let times = 0;
  for (let i = page.letters.indexOf(key); i !== -1 && times < upTo; i = page.letters.indexOf(key, i + 1)) {
    if (page.bounds[i] && page.bounds[i + key.length]) times++;
  }
  return times;
}

/**
 * How often a page must name a mixed question's answer to count toward its rarity. A
 * navigation box names a whole cast once on each of its pages, and the boxes differ between
 * wikis (Reborn's puts a minor character on half its pages), so a page counts only when it
 * names the answer often enough to be about it.
 */
const MIXED_TIMES = 3;

/**
 * Where R, SR, SSR and UR start, as the share of a question's answers mentioned on more pages.
 * Close to the spread of Bleach's hand-set rarities: about 18% N, 29% R, 26% SR, 18% SSR, 9% UR.
 */
const RARITY_CUTS = [0.15, 0.4, 0.65, 0.85];

/**
 * The rarity an answer's page count suggests among `counts`, its question's counts: by the
 * share of answers mentioned on more pages, so the most-mentioned answer is N and tied
 * answers share a rarity. An answer no page mentions is UR. Navigation boxes put a group's
 * every name on each of its pages, so a rank says more than a ratio of counts. A count may
 * be a share of a folder's pages, so answers from folders of different sizes compare.
 */
export function proposeRarity(count: number, counts: readonly number[]): Rarity {
  if (count <= 0) return 5;
  const share = counts.filter((other) => other > count).length / counts.length;
  return (1 + RARITY_CUTS.filter((cut) => share >= cut).length) as Rarity;
}

/** The slug that names the daily's mixed questions to `check` and `rarity`. */
const MIXED = "mixed";

/** An open question as the checks read it: each answer with its title's folder and the page it must appear on. */
interface SourcedQuestion {
  readonly id: string;
  readonly answers: readonly (OpenAnswer & { readonly title: string; readonly source: string })[];
}

/** A title's open questions, or with `mixed` the daily's mixed questions, each answer with its title and page. */
function sourcedQuestions(slug: string): readonly SourcedQuestion[] {
  if (slug === MIXED) {
    return parseMixedQuestions(readBank("daily", "mixed-questions.json"), ANIME_DAILY_TITLES).map((q) => ({
      id: q.id,
      answers: q.answers.map((answer) => ({ ...answer, title: answer.title.id })),
    }));
  }
  return parseOpenQuestions(readBank(slug, "open-questions.json")).map((q) => ({
    id: q.id,
    answers: q.answers.map((answer) => ({ ...answer, title: slug, source: q.source })),
  }));
}

function readBank(slug: string, file: string): unknown {
  return JSON.parse(readFileSync(join("src", "games", slug, file), "utf8"));
}

function checkQuotes(slug: string, pages: Map<string, string>): number {
  const questions = readBank(slug, "questions.json") as { id: string; source: string; evidence?: string }[];
  const misses: string[] = [];
  for (const q of questions) {
    const page = pages.get(pageKey(q.source));
    if (page === undefined) misses.push(`${q.id}: no saved page for ${q.source}`);
    else if (!q.evidence) misses.push(`${q.id}: no evidence`);
    else if (!normalize(page).includes(normalize(q.evidence))) misses.push(`${q.id}: quote not on ${q.source}: "${q.evidence}"`);
  }
  for (const miss of misses) console.log(miss);
  console.log(`${slug}: ${questions.length - misses.length}/${questions.length} quotes found`);
  return misses.length;
}

/** Each title's saved pages, read once. */
function pageFolders(tmp: string): (title: string) => Map<string, string> {
  const folders = new Map<string, Map<string, string>>();
  return (title) => {
    let pages = folders.get(title);
    if (!pages) folders.set(title, (pages = savedPages(tmp, title)));
    return pages;
  };
}

function checkAnswers(tmp: string, slug: string): number {
  const questions = sourcedQuestions(slug);
  const folder = pageFolders(tmp);
  const texts = new Map<string, PageText | undefined>();
  const text = (title: string, source: string) => {
    const key = `${title}:${pageKey(source)}`;
    if (!texts.has(key)) {
      const raw = folder(title).get(pageKey(source));
      texts.set(key, raw === undefined ? undefined : pageText(raw));
    }
    return texts.get(key);
  };
  // A set, so a missing page prints once per question, not once per answer.
  const misses = new Set<string>();
  let passed = 0;
  for (const q of questions) {
    const before = misses.size;
    for (const answer of q.answers) {
      const page = text(answer.title, answer.source);
      if (!page) misses.add(`${q.id}: no saved page in tmp/${answer.title} for ${answer.source}`);
      else if (!answer.names.some((name) => mentions(page, name))) misses.add(`${q.id}: no name on ${answer.source}: ${answer.names.join(" / ")}`);
    }
    if (misses.size === before) passed++;
  }
  for (const miss of misses) console.log(miss);
  const where = slug === MIXED ? "its own page in its title's folder" : "their source page";
  console.log(`${slug}: ${passed}/${questions.length} open questions have every answer on ${where}`);
  return misses.size;
}

function check(tmp: string, slug: string): number {
  if (slug === MIXED) return checkAnswers(tmp, slug);
  const banks = ["questions.json", "open-questions.json"].filter((file) => existsSync(join("src", "games", slug, file)));
  if (banks.length === 0) {
    console.log(`${slug}: no questions.json or open-questions.json in src/games/${slug}`);
    return 1;
  }
  let misses = 0;
  if (banks.includes("questions.json")) misses += checkQuotes(slug, savedPages(tmp, slug));
  if (banks.includes("open-questions.json")) misses += checkAnswers(tmp, slug);
  return misses;
}

/** The first name an English page could hold, to show beside the Thai one. */
function latinName(answer: OpenAnswer): string {
  return answer.names.find((name) => /[a-z]/i.test(name)) ?? "";
}

function rarity(tmp: string, slug: string): void {
  const questions = sourcedQuestions(slug);
  const folder = pageFolders(tmp);
  const texts = new Map<string, PageText[]>();
  const pagesOf = (title: string) => {
    let pages = texts.get(title);
    if (!pages) texts.set(title, (pages = [...folder(title).values()].map(pageText)));
    return pages;
  };
  const mixed = slug === MIXED;
  const head = mixed
    ? `per answer: the share of its title's saved pages that name it ${MIXED_TIMES} times or more`
    : `${pagesOf(slug).length} saved pages; per answer: pages that mention it`;
  console.log(`${slug}: ${head}, bank rarity, proposed rarity\n`);
  let answers = 0;
  let same = 0;
  let near = 0;
  for (const q of questions) {
    const rows = q.answers.map((answer) => {
      const pages = pagesOf(answer.title);
      const times = mixed ? MIXED_TIMES : 1;
      const count = pages.filter((page) => answer.names.some((name) => timesNamed(page, name, times) >= times)).length;
      return { answer, count, share: count / pages.length };
    });
    const shares = rows.map((row) => row.share);
    console.log(q.id);
    for (const { answer, count, share } of rows.sort((a, b) => b.share - a.share)) {
      const proposed = proposeRarity(share, shares);
      const off = Math.abs(proposed - answer.rarity);
      const mark = off === 0 ? " " : off === 1 ? "~" : "!";
      const measure = mixed ? `${(share * 100).toFixed(1).padStart(5)}%` : String(count).padStart(4);
      const title = mixed ? `${answer.title.padEnd(17)}` : "";
      console.log(`  ${measure}  ${RARITY[answer.rarity].label.padEnd(3)}  ${RARITY[proposed].label.padEnd(3)} ${mark} ${title}${answer.names[0]}  ${latinName(answer)}`);
      answers++;
      if (off === 0) same++;
      if (off <= 1) near++;
    }
    console.log();
  }
  console.log(`${slug}: proposed = bank for ${same}/${answers} answers, within one rarity for ${near}/${answers} (~ one off, ! more)`);
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const tmpAt = args.indexOf("--tmp");
  const tmp = tmpAt === -1 ? "tmp" : args.splice(tmpAt, 2)[1];
  const [command, ...rest] = args;
  if (tmp && command === "fetch" && rest.length > 1) {
    const [slug, ...urls] = rest as [string, ...string[]];
    for (const url of urls) {
      try {
        await fetchPage(tmp, slug, url);
      } catch (error) {
        console.error(String(error));
        process.exitCode = 1;
      }
    }
  } else if (tmp && command === "check" && rest.length > 0) {
    const misses = rest.reduce((sum, slug) => sum + check(tmp, slug), 0);
    process.exitCode = misses === 0 ? 0 : 1;
  } else if (tmp && command === "rarity" && rest.length === 1) {
    rarity(tmp, rest[0]!);
  } else {
    console.error("usage: bun scripts/quiz-sources.ts [--tmp <dir>] fetch <slug> <page url>... | check <slug>... | rarity <slug>");
    process.exitCode = 2;
  }
}
