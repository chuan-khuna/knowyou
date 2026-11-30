import type { OpenAnswer } from "@/games/daily/question";

/**
 * Marking reads names through `normalizeName`, and a miss offers close names
 * through `nearest`: Damerau-Levenshtein (optimal string alignment) over
 * normalized text, with a cap that grows with the input, as in Walrus.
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

export const MAX_SUGGESTIONS = 3;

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

/** One name a question accepts, normalized once, and the answer it names. */
export interface Spelling {
  readonly key: string;
  readonly text: string;
  readonly answer: OpenAnswer;
}

/**
 * Up to MAX_SUGGESTIONS answers with a name close to `input`, each by its
 * closest name: nearest first, then the more common rarity, then the
 * canonical name.
 */
export function nearest(input: string, spellings: readonly Spelling[]): { text: string; answer: OpenAnswer }[] {
  const chars = [...normalizeName(input)];
  const cap = maxDistance(chars.length);
  if (cap === 0) return [];
  const best = new Map<OpenAnswer, { text: string; distance: number }>();
  for (const { key, text, answer } of spellings) {
    const distance = osaDistance(chars, [...key], cap);
    const held = best.get(answer);
    if (distance <= cap && (!held || distance < held.distance)) best.set(answer, { text, distance });
  }
  return [...best]
    .sort(([a, x], [b, y]) => x.distance - y.distance || a.rarity - b.rarity || compare(a.names[0], b.names[0]))
    .slice(0, MAX_SUGGESTIONS)
    .map(([answer, { text }]) => ({ text, answer }));
}

/** Code-unit order, the same in every browser, unlike a locale's. */
function compare(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
