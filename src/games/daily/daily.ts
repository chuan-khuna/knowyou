/**
 * A daily play is a log of what the player did: the title selection, the
 * seed, when it started and each try, skip and next with its time. The drawn
 * questions, each try's mark, the locks, the timeouts, the phase and the total
 * are all derived from the log, the bank and a clock passed in, so a play
 * replays exactly and nothing here reads the time itself.
 */

import { bandFor, termsIn, type Gloss, type PromptTerm, type ScoreBand } from "@/games/quiz";
import { RESULT_BANDS } from "@/games/daily/bands";
import { createMarker, type Marker } from "@/games/daily/names";
import { MIXED, RARITY, type DailyTitle, type MixedAnswer, type MixedQuestion, type OpenAnswer, type OpenQuestion, type TitleTag } from "@/games/daily/question";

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
  /** The title selection's ids, sorted, such as ["bleach", "naruto"]. */
  readonly selection: readonly string[];
  readonly seed: number;
  /** When the first question opened, in ms since the epoch. */
  readonly startedAt: number;
  /** In the order they happened. */
  readonly events: readonly DailyEvent[];
}

/** A name offered after a miss: close to what was typed, or carrying the given or family name typed. Never its rarity. */
export interface Suggestion {
  /** The name as the bank spells it; submitting it scores. */
  readonly text: string;
  /** The answer's canonical Thai name. */
  readonly name: string;
}

/** A right answer as a play holds it: a title question's, or a mixed question's with its title. */
export type DailyAnswer = OpenAnswer | MixedAnswer;

export type DailyTry =
  | { readonly kind: "miss"; readonly text: string; readonly at: number; readonly suggestions: readonly Suggestion[] }
  | { readonly kind: "hit"; readonly text: string; readonly at: number; readonly answer: DailyAnswer; readonly points: number };

export type HitTry = Extract<DailyTry, { kind: "hit" }>;

interface AskedBase {
  readonly id: string;
  readonly question: string;
  /** Most common first. A mixed question's answers each carry their title. */
  readonly answers: readonly DailyAnswer[];
  /** 1-based. */
  readonly number: number;
  /** The question's title, or `MIXED` for a mixed question. */
  readonly title: TitleTag;
  /** The glossary terms the prompt names, such as แสงอุษา, shown with their original names under it. */
  readonly terms: readonly PromptTerm[];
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
  /**
   * A new play's log. The selection is a set, kept sorted, so the same titles
   * in any order give the same play. Throws on an empty selection, or a title
   * that is unknown or listed twice.
   */
  start(selection: readonly string[], seed: number, at: number): DailyLog;
  /** Records a typed answer. A try on a locked question or after its deadline is ignored. */
  answer(log: DailyLog, text: string, at: number): DailyLog;
  /** Records a skip, which locks the open question with 0 points. */
  skip(log: DailyLog, at: number): DailyLog;
  /** Records a move past the question on screen, which counts only once it is locked. */
  next(log: DailyLog, at: number): DailyLog;
  /** The play the log describes at `now`. Throws when the selection names a title the daily lacks. */
  play(log: DailyLog, now: number): DailyPlay;
  /**
   * The glossary terms a prompt of the title `id` names, as a play shows them: from that title's glossary,
   * or for `MIXED` from every title's, the first title's gloss where two share a term. Throws on an unknown id.
   */
  terms(id: string, prompt: string): readonly PromptTerm[];
}

type DailyQuestion = OpenQuestion | MixedQuestion;

/**
 * A daily over `titles`. With `mixed` questions, every all-anime play asks
 * one of them in place of a title's question. Throws when a title is listed
 * twice or has fewer open questions than a play asks, or when a mixed answer
 * comes from a title the daily lacks.
 */
export function createDaily(titles: readonly DailyTitle[], mixed: readonly MixedQuestion[] = []): Daily {
  const cycles = new Map<string, Cycle>();
  for (const title of titles) {
    if (cycles.has(title.id)) throw new Error(`title ${title.id} is listed twice`);
    if (title.questions.length < QUESTIONS_PER_DAILY) {
      throw new Error(`title ${title.id} has ${title.questions.length} open questions, a daily asks ${QUESTIONS_PER_DAILY}`);
    }
    cycles.set(title.id, { title, questions: cycleOf(title.id, title.questions), turn: hash(title.id) });
  }
  for (const question of mixed) {
    const stray = question.answers.find((answer) => !cycles.has(answer.title.id));
    if (stray) throw new Error(`mixed question ${question.id} has an answer from ${stray.title.id}, which the daily lacks`);
  }
  const mixedCycle = cycleOf(MIXED.id, mixed);

  const glossaries = new Map<string, Readonly<Record<string, Gloss>>>(titles.map((title) => [title.id, title.glosses]));
  const everyGloss: Record<string, Gloss> = {};
  for (const title of titles) for (const [label, gloss] of Object.entries(title.glosses)) everyGloss[label] ??= gloss;
  glossaries.set(MIXED.id, everyGloss);
  // A play is re-read on every tick of the clock, so each prompt is read once.
  const termsRead = new Map<string, readonly PromptTerm[]>();
  const terms = (id: string, prompt: string): readonly PromptTerm[] => {
    const glosses = glossaries.get(id);
    if (!glosses) throw new Error(`the daily has no title ${id}`);
    const key = `${id}\n${prompt}`;
    let found = termsRead.get(key);
    if (!found) termsRead.set(key, (found = termsIn(prompt, glosses)));
    return found;
  };

  const markers = new Map<DailyQuestion, Marker<DailyAnswer>>();
  const markerOf = (question: DailyQuestion): Marker<DailyAnswer> => {
    let marker = markers.get(question);
    if (!marker) markers.set(question, (marker = createMarker<DailyAnswer>(question.answers)));
    return marker;
  };

  const mark = (question: DailyQuestion, text: string, at: number): DailyTry => {
    const marker = markerOf(question);
    const answer = marker.mark(text);
    if (answer) return { kind: "hit", text, at, answer, points: RARITY[answer.rarity].points };
    const suggestions = marker.suggest(text).map((s) => ({ text: s.text, name: s.answer.names[0] }));
    return { kind: "miss", text, at, suggestions };
  };

  /**
   * The play's seven questions. The chosen titles take turns in a fixed order,
   * by a hash of their ids, so the order a selection lists them in never
   * matters, and share the seven as `spread` says. Each title's questions
   * continue its cycle from where the seeds before this one left off, so one
   * selection's seeds in a row walk every cycle with no gap and no repeat: a
   * title's question comes back only after its others. All anime, every
   * title, keeps one of the seven for a mixed question: the seed's place in
   * the mixed cycle, which walks the same way, one a seed. The seven are then
   * put in a seeded order, so the first question isn't always the same title's.
   */
  const draw = (selection: readonly string[], seed: number): readonly { title: TitleTag; question: DailyQuestion }[] => {
    if (selection.length === 0) throw new Error("a daily needs at least one title");
    if (new Set(selection).size !== selection.length) throw new Error("a title is selected twice");
    const chosen = selection.map((id) => {
      const cycle = cycles.get(id);
      if (!cycle) throw new Error(`the daily has no title ${id}`);
      return cycle;
    });
    chosen.sort((a, b) => a.turn - b.turn || (a.title.id < b.title.id ? -1 : 1));
    const mixes = mixedCycle.length > 0 && chosen.length === cycles.size;
    const shares = spread(chosen.length, QUESTIONS_PER_DAILY - (mixes ? 1 : 0), seed);
    const picks: { title: TitleTag; question: DailyQuestion }[] = chosen.flatMap(({ title, questions }, i) => {
      const { take, given } = shares[i]!;
      return Array.from({ length: take }, (_, j) => ({ title, question: questions[(given + j) % questions.length]! }));
    });
    if (mixes) picks.push({ title: MIXED, question: mixedCycle[seed % mixedCycle.length]! });
    return picks
      .map((drawn) => ({ drawn, key: hash(`${seed}:${drawn.title.id}:${drawn.question.id}`) }))
      .sort((a, b) => a.key - b.key)
      .map(({ drawn }) => drawn);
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
      const base = {
        id: question.id,
        question: question.question,
        answers: question.answers,
        number: asked.length + 1,
        title: { id: title.id, name: title.name },
        terms: terms(title.id, question.question),
        openedAt,
        deadline,
        tries,
      };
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
      return { selection: [...selection].sort(), seed, startedAt: at, events: [] };
    },
    answer: (log, text, at) => ({ ...log, events: [...log.events, { kind: "try", text, at }] }),
    skip: (log, at) => ({ ...log, events: [...log.events, { kind: "skip", at }] }),
    next: (log, at) => ({ ...log, events: [...log.events, { kind: "next", at }] }),
    play,
    terms,
  };
}

/** A title in a daily: its questions in cycle order, and its turn among the chosen titles. */
interface Cycle {
  readonly title: DailyTitle;
  readonly questions: readonly OpenQuestion[];
  readonly turn: number;
}

/**
 * How `slots` questions spread over `count` titles on `seed`, as evenly as
 * they go. Every title gives floor(slots / count), and the rest go round the
 * titles in turn, as many each seed as are left over, so which titles give one
 * more moves on with the seed and over `count` seeds in a row every title
 * gives the same. With more titles than slots, the seed picks which titles ask
 * at all. `given` is how many the title gave on every seed before, which is
 * where its cycle goes on from.
 */
function spread(count: number, slots: number, seed: number): { take: number; given: number }[] {
  const base = Math.floor(slots / count);
  const extra = slots % count;
  return Array.from({ length: count }, (_, i) => ({
    take: base + ((((i - seed * extra) % count) + count) % count < extra ? 1 : 0),
    given: seed * base + Math.floor((seed * extra + count - 1 - i) / count),
  }));
}

/**
 * A title's questions, or the mixed questions, in one fixed order, its cycle:
 * sorted by a hash of the title (or `MIXED`) and question ids, so the bank
 * file's order doesn't matter and a new question slots in without reordering
 * the rest.
 */
function cycleOf<Q extends DailyQuestion>(id: string, questions: readonly Q[]): readonly Q[] {
  return questions
    .map((question) => ({ question, key: hash(`${id}:${question.id}`) }))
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
