/**
 * A daily play is a log of what the player did: the title selection, the
 * seed, when it started and each try, skip and next with its time. The drawn
 * questions, each try's mark, the locks, the timeouts, the phase and the total
 * are all derived from the log, the bank and a clock passed in, so a play
 * replays exactly and nothing here reads the time itself.
 */

import { bandFor, type ScoreBand } from "@/games/quiz";
import { RESULT_BANDS } from "@/games/daily/bands";
import { nearest, normalizeName, type Spelling } from "@/games/daily/names";
import { RARITY, type DailyTitle, type OpenAnswer, type OpenQuestion } from "@/games/daily/question";

export const QUESTIONS_PER_DAILY = 7;
/** How long each question stays open, in ms. */
export const QUESTION_MS = 30_000;
/** Seven UR answers. */
export const MAX_POINTS = QUESTIONS_PER_DAILY * RARITY[5].points;

export type DailyEvent =
  | { readonly kind: "try"; readonly text: string; readonly at: number }
  | { readonly kind: "skip"; readonly at: number }
  | { readonly kind: "next"; readonly at: number };

export interface DailyLog {
  /** Title ids, such as ["bleach"]. */
  readonly selection: readonly string[];
  readonly seed: number;
  /** When the first question opened, in ms since the epoch. */
  readonly startedAt: number;
  /** In the order they happened. */
  readonly events: readonly DailyEvent[];
}

/** A close name offered after a miss. */
export interface Suggestion {
  /** The name as the bank spells it; submitting it scores. */
  readonly text: string;
  /** The answer's canonical Thai name. */
  readonly name: string;
}

export type DailyTry =
  | { readonly kind: "miss"; readonly text: string; readonly at: number; readonly suggestions: readonly Suggestion[] }
  | { readonly kind: "hit"; readonly text: string; readonly at: number; readonly answer: OpenAnswer; readonly points: number };

export type HitTry = Extract<DailyTry, { kind: "hit" }>;

interface AskedBase extends OpenQuestion {
  /** 1-based. */
  readonly number: number;
  readonly title: { readonly id: string; readonly name: string };
  /** When the question opened: the play's start, or the `next` that moved past the one before. */
  readonly openedAt: number;
  /** `openedAt` plus QUESTION_MS. A try at or after it is ignored. */
  readonly deadline: number;
  /** Every try that counted, in order. A hit is always the last. */
  readonly tries: readonly DailyTry[];
  /** The hit's points, or 0. */
  readonly points: number;
}

/** A question the play has reached. Only the one on screen can be open; a hit, a skip or the deadline locks it. */
export type AskedQuestion =
  | (AskedBase & { readonly status: "open" })
  | (AskedBase & { readonly status: "hit"; readonly hit: HitTry })
  | (AskedBase & { readonly status: "skipped" })
  | (AskedBase & { readonly status: "timeout" });

interface DailyPlayBase {
  readonly log: DailyLog;
  /** The questions reached so far, in order. While asking, the last is the one on screen. */
  readonly asked: readonly AskedQuestion[];
  /** Points so far. */
  readonly total: number;
}

export interface AskingDailyPlay extends DailyPlayBase {
  readonly phase: "asking";
  /** The question on screen: open, or locked and waiting for `next`. */
  readonly question: AskedQuestion;
}

export interface FinishedDailyPlay extends DailyPlayBase {
  readonly phase: "finished";
  readonly band: ScoreBand;
}

export type DailyPlay = AskingDailyPlay | FinishedDailyPlay;

export interface Daily {
  readonly titles: readonly DailyTitle[];
  /** A new play's log. Throws on an empty selection, or a title that is unknown or listed twice. */
  start(selection: readonly string[], seed: number, at: number): DailyLog;
  /** Records a typed answer. A try on a locked question or after its deadline is ignored. */
  answer(log: DailyLog, text: string, at: number): DailyLog;
  /** Records a skip, which locks the open question with 0 points. */
  skip(log: DailyLog, at: number): DailyLog;
  /** Records a move past the question on screen, which counts only once it is locked. */
  next(log: DailyLog, at: number): DailyLog;
  /** The play the log describes at `now`. Throws when the selection names a title the daily lacks. */
  play(log: DailyLog, now: number): DailyPlay;
}

interface Marking {
  readonly byKey: ReadonlyMap<string, OpenAnswer>;
  readonly spellings: readonly Spelling[];
}

/** Throws when a title is listed twice or has fewer open questions than a play asks. */
export function createDaily(titles: readonly DailyTitle[]): Daily {
  const cycles = new Map<string, { title: DailyTitle; cycle: readonly OpenQuestion[] }>();
  for (const title of titles) {
    if (cycles.has(title.id)) throw new Error(`title ${title.id} is listed twice`);
    if (title.questions.length < QUESTIONS_PER_DAILY) {
      throw new Error(`title ${title.id} has ${title.questions.length} open questions, a daily asks ${QUESTIONS_PER_DAILY}`);
    }
    cycles.set(title.id, { title, cycle: cycleOf(title) });
  }

  const markings = new Map<OpenQuestion, Marking>();
  const markingOf = (question: OpenQuestion): Marking => {
    let marking = markings.get(question);
    if (!marking) {
      const spellings = question.answers.flatMap((answer) => answer.names.map((text) => ({ key: normalizeName(text), text, answer })));
      markings.set(question, (marking = { byKey: new Map(spellings.map((s) => [s.key, s.answer])), spellings }));
    }
    return marking;
  };

  const mark = (question: OpenQuestion, text: string, at: number): DailyTry => {
    const { byKey, spellings } = markingOf(question);
    const answer = byKey.get(normalizeName(text));
    if (answer) return { kind: "hit", text, at, answer, points: RARITY[answer.rarity].points };
    const suggestions = nearest(text, spellings).map((s) => ({ text: s.text, name: s.answer.names[0] }));
    return { kind: "miss", text, at, suggestions };
  };

  /**
   * Seven questions spread over the selection in its order, the first titles
   * taking any extra. A seed is a position in each title's cycle: a title
   * that gives `take` questions a play starts at `seed * take`, so day after
   * day walks the cycle without a repeat until it wraps.
   */
  const draw = (selection: readonly string[], seed: number) => {
    if (selection.length === 0) throw new Error("a daily needs at least one title");
    if (new Set(selection).size !== selection.length) throw new Error("a title is selected twice");
    return selection.flatMap((id, i) => {
      const entry = cycles.get(id);
      if (!entry) throw new Error(`the daily has no title ${id}`);
      const take = Math.floor(QUESTIONS_PER_DAILY / selection.length) + (i < QUESTIONS_PER_DAILY % selection.length ? 1 : 0);
      const { title, cycle } = entry;
      const from = (seed * take) % cycle.length;
      return Array.from({ length: take }, (_, j) => ({ title, question: cycle[(from + j) % cycle.length]! }));
    });
  };

  const play = (log: DailyLog, now: number): DailyPlay => {
    const drawn = draw(log.selection, log.seed);
    const asked: AskedQuestion[] = [];
    let openedAt = log.startedAt;
    let tries: DailyTry[] = [];
    let lock: HitTry | "skipped" | null = null;

    const settle = (at: number): AskedQuestion => {
      const { title, question } = drawn[asked.length]!;
      const deadline = openedAt + QUESTION_MS;
      const base = { ...question, number: asked.length + 1, title: { id: title.id, name: title.name }, openedAt, deadline, tries };
      if (lock === "skipped") return { ...base, status: "skipped", points: 0 };
      if (lock) return { ...base, status: "hit", hit: lock, points: lock.points };
      return { ...base, status: at >= deadline ? "timeout" : "open", points: 0 };
    };

    for (const event of log.events) {
      if (asked.length === drawn.length) break;
      const open = lock === null && event.at < openedAt + QUESTION_MS;
      if (event.kind === "try" && open) {
        const result = mark(drawn[asked.length]!.question, event.text, event.at);
        tries = [...tries, result];
        if (result.kind === "hit") lock = result;
      } else if (event.kind === "skip" && open) {
        lock = "skipped";
      } else if (event.kind === "next" && !open) {
        asked.push(settle(event.at));
        openedAt = event.at;
        tries = [];
        lock = null;
      }
    }

    const question = asked.length < drawn.length ? settle(now) : null;
    if (question) asked.push(question);
    const total = asked.reduce((sum, q) => sum + q.points, 0);
    if (question) return { phase: "asking", log, asked, total, question };
    return { phase: "finished", log, asked, total, band: bandFor(RESULT_BANDS, total) };
  };

  return {
    titles,
    start: (selection, seed, at) => {
      draw(selection, seed);
      return { selection: [...selection], seed, startedAt: at, events: [] };
    },
    answer: (log, text, at) => ({ ...log, events: [...log.events, { kind: "try", text, at }] }),
    skip: (log, at) => ({ ...log, events: [...log.events, { kind: "skip", at }] }),
    next: (log, at) => ({ ...log, events: [...log.events, { kind: "next", at }] }),
    play,
  };
}

/**
 * The title's questions in one fixed order, its cycle: sorted by a hash of
 * the title and question ids, so the bank file's order doesn't matter and a
 * new question slots in without reordering the rest.
 */
function cycleOf(title: DailyTitle): readonly OpenQuestion[] {
  return title.questions
    .map((question) => ({ question, key: hash(`${title.id}:${question.id}`) }))
    .sort((a, b) => a.key - b.key || (a.question.id < b.question.id ? -1 : 1))
    .map(({ question }) => question);
}

/** FNV-1a over the UTF-16 code units, then murmur3's finalizer to spread the bits. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}
