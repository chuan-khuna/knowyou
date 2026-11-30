import type { Gloss } from "@/games/quiz";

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
  /** Thai, such as "บอกชื่อสมาชิกแสงอุษา 1 คน". */
  readonly question: string;
  /** An https page that names every answer. */
  readonly source: string;
  /** Most common first, in the bank's order within a rarity. */
  readonly answers: readonly OpenAnswer[];
}

/** One title's open questions and glossary. A title module builds it from its open-questions.json and glossary.json. */
export interface DailyTitle {
  /** The title's route slug, such as "bleach". */
  readonly id: string;
  /** The name on the question's title tag, such as "Bleach". */
  readonly name: string;
  readonly questions: readonly OpenQuestion[];
  /** The title's quiz glossary, which the terms a prompt names, such as แสงอุษา, are shown from. */
  readonly glosses: Readonly<Record<string, Gloss>>;
}

/** What a question, or a mixed question's answer, is tagged with: a title's id and name. */
export type TitleTag = Pick<DailyTitle, "id" | "name">;

/** A mixed question's tag, where a title's question shows its title: หลายเรื่อง, several titles. */
export const MIXED: TitleTag = { id: "mixed", name: "หลายเรื่อง" };

/** A mixed question's right answer: one title's, confirmed by a page on that title's wiki. */
export interface MixedAnswer extends OpenAnswer {
  /** The title the answer comes from, which the reveal tags it with. */
  readonly title: TitleTag;
  /** An https page that names the answer and says it fits the question. */
  readonly source: string;
}

/**
 * An open question whose right answers come from several titles, such as
 * "บอกชื่อตัวละครผมสีทอง 1 คน". No one page names them all, so each answer
 * carries its own. The daily's mixed-questions.json holds them.
 */
export interface MixedQuestion {
  readonly id: string;
  readonly question: string;
  /** Most common first, in the bank's order within a rarity. */
  readonly answers: readonly MixedAnswer[];
}
