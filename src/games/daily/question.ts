export const RARITIES = [1, 2, 3, 4, 5] as const;
/** How uncommon a right answer is, from 1 (N, the most common) to 5 (UR, the rarest). */
export type Rarity = (typeof RARITIES)[number];

/** Each rarity's label, points and share-line mark: the one table they all come from. */
export const RARITY: { readonly [R in Rarity]: { readonly label: string; readonly points: number; readonly mark: string } } = {
  1: { label: "N", points: 1, mark: "⬜" },
  2: { label: "R", points: 3, mark: "🟦" },
  3: { label: "SR", points: 7, mark: "🟪" },
  4: { label: "SSR", points: 15, mark: "🟨" },
  5: { label: "UR", points: 31, mark: "🟥" },
};

export interface OpenAnswer {
  /** The canonical Thai name first, then its aliases: other Thai spellings, romaji, English. */
  readonly names: readonly [string, ...string[]];
  readonly rarity: Rarity;
}

export interface OpenQuestion {
  /** Stable, so a saved play survives a reordered bank. */
  readonly id: string;
  /** Thai, such as "ตั้งชื่อสมาชิกแสงอุษา 1 คน". */
  readonly question: string;
  /** An https page that names every answer. */
  readonly source: string;
  /** Most common first, in the bank's order within a rarity. */
  readonly answers: readonly OpenAnswer[];
}

/** One title's open questions. A title module builds it from its open-questions.json. */
export interface DailyTitle {
  /** The title's route slug, such as "bleach". */
  readonly id: string;
  /** The name on the question's title tag, such as "Bleach". */
  readonly name: string;
  readonly questions: readonly OpenQuestion[];
}
