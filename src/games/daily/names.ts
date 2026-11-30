import type { OpenAnswer } from "@/games/daily/question";

/**
 * How a question's answers are read. A typed answer scores when it reads as
 * one of an answer's listed names, or as one read in the other order
 * (อิทาจิ อุจิวะ for อุจิวะ อิทาจิ). A miss offers answers as "did you mean":
 * those with a name part the input reads as (อุจิวะ offers the Uchihas), and
 * those with a name a few edits away, by Damerau-Levenshtein (optimal string
 * alignment) over normalized text with a cap that grows with the input, as in
 * Walrus. Offers never show or follow rarity.
 */

/**
 * The form two names are compared in: NFKC, lowercase, Latin diacritics
 * dropped (ō to o), then only letters, digits and marks kept, so spaces,
 * dots and hyphens never matter and Thai vowels and tone marks stay.
 */
export function normalizeName(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .normalize("NFC")
    .replace(/[^\p{L}\p{N}\p{M}]/gu, "");
}

/** The most answers one miss offers. More would turn recall into picking from a list. */
export const MAX_SUGGESTIONS = 3;

/** The fewest letters a name part needs to offer its answers, so the I of I Bora offers nothing. */
const MIN_PART_LETTERS = 2;

/** A name's space-separated words, each normalized; a word with nothing left is dropped. */
function wordsOf(name: string): string[] {
  return name
    .split(/\s+/)
    .map(normalizeName)
    .filter((word) => word !== "");
}

/** A name of two or more words read in the other order, normalized: Itachi Uchiha reads as uchihaitachi. Null for one word. */
export function reversedName(name: string): string | null {
  const words = wordsOf(name);
  return words.length < 2 ? null : words.reverse().join("");
}

/** The words of a name of two or more words with at least MIN_PART_LETTERS letters, normalized. */
function partsOf(name: string): string[] {
  const words = wordsOf(name);
  if (words.length < 2) return [];
  return words.filter((word) => (word.match(/[\p{L}\p{N}]/gu)?.length ?? 0) >= MIN_PART_LETTERS);
}

/** A name offered after a miss: as the bank lists it, so submitting it scores, and the answer it names. */
export interface Offer<A extends OpenAnswer> {
  readonly text: string;
  readonly answer: A;
}

export interface Marker<A extends OpenAnswer> {
  /** The answer `text` reads as, by a listed name or one read in the other order. */
  mark(text: string): A | undefined;
  /**
   * After a miss, up to MAX_SUGGESTIONS answers: those carrying a name part
   * `text` reads as, when they all fit, then those with a name a few edits
   * away, each by its closest name. Closest first, then in Thai order of the
   * canonical name, so neither rarity nor the bank's order shows.
   */
  suggest(text: string): Offer<A>[];
}

/** Thai collation, so a tie between offers falls by the canonical name. */
const thai = new Intl.Collator("th");

/** Reads `answers`. A name read in the other order never takes the place of another answer's listed name. */
export function createMarker<A extends OpenAnswer>(answers: readonly A[]): Marker<A> {
  const byKey = new Map<string, A>();
  /** Every name and its other order, for close spellings. */
  const spellings: { key: string; text: string; answer: A }[] = [];
  /** Each name part, and for each answer carrying it the first name it is in. */
  const byPart = new Map<string, Map<A, string>>();
  for (const answer of answers) {
    for (const text of answer.names) {
      const key = normalizeName(text);
      if (!byKey.has(key)) byKey.set(key, answer);
      spellings.push({ key, text, answer });
    }
  }
  for (const answer of answers) {
    for (const text of answer.names) {
      const key = reversedName(text);
      if (key === null) continue;
      if (!byKey.has(key)) byKey.set(key, answer);
      spellings.push({ key, text, answer });
      for (const part of partsOf(text)) {
        const carriers = byPart.get(part) ?? new Map<A, string>();
        if (!carriers.has(answer)) carriers.set(answer, text);
        byPart.set(part, carriers);
      }
    }
  }

  return {
    mark: (text) => byKey.get(normalizeName(text)),
    suggest: (text) => {
      const input = normalizeName(text);
      const best = new Map<A, { text: string; distance: number }>();
      const offer = (answer: A, text: string, distance: number) => {
        const held = best.get(answer);
        if (!held || distance < held.distance) best.set(answer, { text, distance });
      };
      // A part more answers carry than the chips hold names a group, such as the Uchihas in a question
      // about the clan, and any three of them would be free answers, so it offers none.
      const carriers = byPart.get(input);
      if (carriers && carriers.size <= MAX_SUGGESTIONS) for (const [answer, name] of carriers) offer(answer, name, 0);
      const chars = [...input];
      const cap = maxDistance(chars.length);
      if (cap > 0) {
        for (const { key, text, answer } of spellings) {
          const distance = osaDistance(chars, [...key], cap);
          if (distance <= cap) offer(answer, text, distance);
        }
      }
      return [...best]
        .sort(([a, x], [b, y]) => x.distance - y.distance || thai.compare(a.names[0], b.names[0]))
        .slice(0, MAX_SUGGESTIONS)
        .map(([answer, { text }]) => ({ text, answer }));
    },
  };
}

/** The largest edit distance still worth suggesting for an input of `n` normalized characters. */
function maxDistance(n: number): number {
  if (n <= 3) return 0;
  if (n <= 6) return 1;
  if (n <= 10) return 2;
  return 3;
}

/** Optimal string alignment distance, or `cap + 1` as soon as it must exceed `cap`. */
function osaDistance(a: readonly string[], b: readonly string[], cap: number): number {
  if (Math.abs(a.length - b.length) > cap) return cap + 1;
  let older: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  let prevMin = 0;
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, older[j - 2]! + 1);
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    // A transposition reads two rows back, so one row above the cap is not yet final.
    if (rowMin > cap && prevMin > cap) return cap + 1;
    older = prev;
    prev = cur;
    prevMin = rowMin;
  }
  return Math.min(prev[b.length]!, cap + 1);
}
