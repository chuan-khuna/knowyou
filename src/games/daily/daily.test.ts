import { describe, expect, test } from "bun:test";
import {
  MAX_POINTS,
  QUESTION_MS,
  RESULT_BANDS,
  createDaily,
  dailySeed,
  parseMixedQuestions,
  parseOpenQuestions,
  type AskedQuestion,
  type Daily,
  type DailyLog,
  type DailyPlay,
} from "@/games/daily";
import type { Gloss } from "@/games/quiz";

/** The same six answers for every question, so a test can answer whichever question the draw puts first. */
const ANSWERS = {
  rarity1: [
    ["อุลคิโอร่า ชิฟเฟอร์", "อุลคิโอร่า", "Ulquiorra Cifer", "Ulquiorra"],
    ["กริมจอว์ เจเกอร์แจ๊คส์", "กริมจอว์", "Grimmjow Jaegerjaquez", "Grimmjow"],
  ],
  rarity2: [["ฮิตสึกายะ โทชิโร่", "โทชิโร่", "Tōshirō Hitsugaya", "Hitsugaya Tōshirō"]],
  rarity3: [["ชักคาโฮ", "Shakkahō", "Red Flame Cannon"]],
  rarity4: [["ซาเอลอัปโปโร กรานซ์", "Szayelaporro Granz", "Szayelaporro"]],
  rarity5: [["อาโรนิเอโร่ อาร์รูรูเอรี", "Aaroniero Arruruerie", "Aaroniero"]],
};

function fixtureTitle(id: string, count: number, answers: Record<string, string[][]> = ANSWERS, glosses: Readonly<Record<string, Gloss>> = {}) {
  const raw = Array.from({ length: count }, (_, i) => ({
    id: `q${String(i).padStart(2, "0")}`,
    question: `บอกชื่อตัวละคร 1 คน (${i})`,
    source: `https://example.org/${i}`,
    ...answers,
  }));
  return { id, name: id.toUpperCase(), questions: parseOpenQuestions(raw), glosses };
}

const daily = createDaily([fixtureTitle("alpha", 14), fixtureTitle("beta", 7)]);
const T0 = Date.parse("2026-12-01T09:00:00+07:00");
const fresh = () => daily.start(["alpha"], 0, T0);

function asking(play: DailyPlay): AskedQuestion {
  if (play.phase !== "asking") throw new Error("expected a play still asking");
  return play.question;
}

/** The question on screen after one try at `text`, a second into the play. */
function afterTry(text: string): AskedQuestion {
  return asking(daily.play(daily.answer(fresh(), text, T0 + 1000), T0 + 1000));
}

describe("marking", () => {
  test.each([
    ["the canonical Thai name", "อุลคิโอร่า ชิฟเฟอร์", "อุลคิโอร่า ชิฟเฟอร์"],
    ["a short Thai name", "โทชิโร่", "ฮิตสึกายะ โทชิโร่"],
    ["Thai with the space dropped and punctuation added", "อุลคิโอร่า-ชิฟเฟอร์!", "อุลคิโอร่า ชิฟเฟอร์"],
    ["romaji with macrons", "Tōshirō Hitsugaya", "ฮิตสึกายะ โทชิโร่"],
    ["romaji without macrons, in any case", "toshiro HITSUGAYA", "ฮิตสึกายะ โทชิโร่"],
    ["romaji with odd spacing and dots", "  hitsugaya.toshiro ", "ฮิตสึกายะ โทชิโร่"],
    ["an English name", "red flame cannon", "ชักคาโฮ"],
  ])("accepts %s", (_, text, canonical) => {
    const question = afterTry(text);
    expect(question.status).toBe("hit");
    if (question.status !== "hit") return;
    expect(question.hit.answer.names[0]).toBe(canonical);
  });

  test("a hit scores its rarity's points and locks the question", () => {
    const question = afterTry("Aaroniero");
    expect(question).toMatchObject({ status: "hit", points: 31 });
    const later = daily.play(daily.answer(daily.answer(fresh(), "Aaroniero", T0 + 1000), "Ulquiorra", T0 + 2000), T0 + 2000);
    expect(asking(later)).toMatchObject({ status: "hit", points: 31 });
    expect(asking(later).tries).toHaveLength(1);
  });

  test("a near miss in romaji scores nothing, keeps the question open and suggests the name", () => {
    const question = afterTry("Grimjow");
    expect(question).toMatchObject({ status: "open", points: 0 });
    expect(question.tries).toEqual([
      { kind: "miss", text: "Grimjow", at: T0 + 1000, suggestions: [{ text: "Grimmjow", name: "กริมจอว์ เจเกอร์แจ๊คส์" }] },
    ]);
  });

  test("a near miss in Thai suggests the Thai name, and submitting the suggestion scores", () => {
    const missed = daily.answer(fresh(), "อุลคิโอรา", T0 + 1000);
    const miss = asking(daily.play(missed, T0 + 1000)).tries[0]!;
    expect(miss.kind === "miss" && miss.suggestions).toEqual([{ text: "อุลคิโอร่า", name: "อุลคิโอร่า ชิฟเฟอร์" }]);
    const hit = asking(daily.play(daily.answer(missed, "อุลคิโอร่า", T0 + 2000), T0 + 2000));
    expect(hit).toMatchObject({ status: "hit", points: 1 });
  });

  test("a wrong name far from every answer suggests nothing", () => {
    const question = afterTry("Kenpachi Zaraki");
    expect(question.tries).toEqual([{ kind: "miss", text: "Kenpachi Zaraki", at: T0 + 1000, suggestions: [] }]);
  });
});

/** Akatsuki, with two Uchihas: each lists its full name in one order only, and Itachi lists his given name too. */
const AKATSUKI = {
  rarity1: [["อุจิวะ อิทาจิ", "อิทาจิ", "Itachi Uchiha", "Itachi"], ["โฮชิงากิ คิซาเมะ", "Kisame Hoshigaki"]],
  rarity2: [["เดดาระ", "Deidara"], ["ซาโซริ", "Sasori"]],
  rarity3: [["อุจิวะ โอบิโตะ", "Obito Uchiha"]],
  rarity4: [],
  rarity5: [["คาคุสึ", "Kakuzu"]],
};

/** The play's first question after one try at `text`, from a daily whose every question has `answers`. */
function firstTry(answers: Record<string, string[][]>, text: string): AskedQuestion {
  const one = createDaily([fixtureTitle("one", 7, answers)]);
  return asking(one.play(one.answer(one.start(["one"], 0, T0), text, T0 + 1000), T0 + 1000));
}

/** The canonical names a miss at `text` offers, in order; throws on a hit. */
function offered(answers: Record<string, string[][]>, text: string): string[] {
  const question = firstTry(answers, text);
  const miss = question.tries.at(-1);
  if (question.status !== "open" || miss?.kind !== "miss") throw new Error(`"${text}" scored`);
  return miss.suggestions.map((s) => s.name);
}

describe("name parts and order", () => {
  test.each([
    ["Thai, given name first", "อิทาจิ อุจิวะ", "อุจิวะ อิทาจิ"],
    ["romaji, family name first", "Uchiha Itachi", "อุจิวะ อิทาจิ"],
    ["romaji, family name first, in any case and spacing", " uchiha  OBITO ", "อุจิวะ โอบิโตะ"],
    ["Thai, family name last", "คิซาเมะ โฮชิงากิ", "โฮชิงากิ คิซาเมะ"],
  ])("a full name in the other order scores: %s", (_, text, canonical) => {
    const question = firstTry(AKATSUKI, text);
    expect(question.status).toBe("hit");
    expect(question.status === "hit" && question.hit.answer.names[0]).toBe(canonical);
  });

  test.each([
    ["in Thai", "อุจิวะ", ["อุจิวะ อิทาจิ", "อุจิวะ โอบิโตะ"]],
    ["in romaji", "Uchiha", ["Itachi Uchiha", "Obito Uchiha"]],
  ])("a family name two answers share offers both and scores neither, %s", (_, text, chips) => {
    const question = firstTry(AKATSUKI, text);
    expect(question.status).toBe("open");
    // Each chip carries the name the bank lists with that part, so picking it scores.
    expect(question.tries).toEqual([
      {
        kind: "miss",
        text,
        at: T0 + 1000,
        suggestions: [
          { text: chips[0]!, name: "อุจิวะ อิทาจิ" },
          { text: chips[1]!, name: "อุจิวะ โอบิโตะ" },
        ],
      },
    ]);
  });

  test("picking a family name's chip scores its answer", () => {
    const one = createDaily([fixtureTitle("one", 7, AKATSUKI)]);
    const missed = one.answer(one.start(["one"], 0, T0), "Uchiha", T0 + 1000);
    const miss = asking(one.play(missed, T0 + 1000)).tries[0]!;
    const obito = miss.kind === "miss" ? miss.suggestions.find((s) => s.name === "อุจิวะ โอบิโตะ")! : null;
    expect(asking(one.play(one.answer(missed, obito!.text, T0 + 2000), T0 + 2000))).toMatchObject({ status: "hit", points: 7 });
  });

  test("a given name only one answer carries is offered, not scored, unless the bank lists it", () => {
    expect(offered(AKATSUKI, "Obito")).toEqual(["อุจิวะ โอบิโตะ"]);
    expect(offered(AKATSUKI, "โอบิโตะ")).toEqual(["อุจิวะ โอบิโตะ"]);
    expect(offered(AKATSUKI, "Kisame")).toEqual(["โฮชิงากิ คิซาเมะ"]);
    for (const listed of ["อิทาจิ", "Itachi"]) expect(firstTry(AKATSUKI, listed)).toMatchObject({ status: "hit", points: 1 });
  });

  test("a part shorter than 2 letters is ignored", () => {
    const hunters = {
      rarity1: [["ซองจินอู", "Sung Jinwoo", "Jinwoo"], ["ชาแฮอิน", "Cha Hae-In"]],
      rarity2: [["อีจูฮี", "Lee Joohee", "I Juhui"]],
      rarity3: [["อีโบรา", "Lee Bora", "I Bora"]],
      rarity4: [["ยูจินโฮ", "Yoo Jinho"]],
      rarity5: [["โกกุนฮี", "Go Gunhee"]],
    };
    expect(offered(hunters, "I")).toEqual([]);
    expect(offered(hunters, "Lee")).toEqual(["อีจูฮี", "อีโบรา"]);
    expect(offered(hunters, "Go")).toEqual(["โกกุนฮี"]);
  });

  test("a family name more answers share than the chips hold offers none of them, so no chip is a free pick from the group", () => {
    const clan = {
      rarity1: [["อุจิวะ ซาสึเกะ", "Sasuke Uchiha"], ["อุจิวะ อิทาจิ", "Itachi Uchiha"]],
      rarity2: [["อุจิวะ ชิซุย", "Shisui Uchiha"]],
      rarity3: [],
      rarity4: [["อุจิวะ คางามิ", "Kagami Uchiha"]],
      rarity5: [["อุจิวะ ฮิคาคุ", "Hikaku Uchiha"], ["อุจิวะ เท็กกะ", "Tekka Uchiha"]],
    };
    expect(offered(clan, "Uchiha")).toEqual([]);
    expect(offered(clan, "อุจิวะ")).toEqual([]);
    expect(offered(clan, "Shisui")).toEqual(["อุจิวะ ชิซุย"]);
    expect(offered(clan, "Uchiha Shisu")).toEqual(["อุจิวะ ชิซุย"]);
  });

  test("the chips' order is the same whichever rarity each answer has", () => {
    const shuffled = { rarity1: AKATSUKI.rarity5, rarity2: AKATSUKI.rarity3, rarity3: AKATSUKI.rarity1, rarity4: [], rarity5: AKATSUKI.rarity2 };
    for (const text of ["Uchiha", "อุจิวะ", "Uchiha Itachii", "Itachi Uchia"]) expect(offered(shuffled, text)).toEqual(offered(AKATSUKI, text));
    expect(offered(AKATSUKI, "Uchiha")).toEqual(["อุจิวะ อิทาจิ", "อุจิวะ โอบิโตะ"]);
  });

  test("close names come before farther ones, then in Thai order of the canonical name, never by rarity", () => {
    const near = {
      rarity1: [["ซาโซริ", "Sasori"]],
      rarity2: [["ซาโซระ", "Sasoru"]],
      rarity3: [["ชาโซริ", "Shasori"]],
      rarity4: [["คาคุสึ", "Kakuzu"]],
      rarity5: [["อาซาโซริ", "Asasori"], ["เดดาระ", "Deidara"]],
    };
    // Sasori and Sasoru are each one edit from "Sasor": Thai order puts ซาโซระ (R) before ซาโซริ (N).
    expect(offered(near, "Sasor")).toEqual(["ซาโซระ", "ซาโซริ"]);
    // Sasori is one edit from "Sasorii", the other three two: Thai order puts ชาโซริ (SR) before ซาโซระ (R), and อาซาโซริ misses the cut.
    expect(offered(near, "Sasorii")).toEqual(["ซาโซริ", "ชาโซริ", "ซาโซระ"]);
  });

  test("a name read in the other order never shadows another answer's listed name", () => {
    // Two answers whose names are each other's reverse: the bank refuses this, so the questions are built by hand.
    const answers = [
      { names: ["ไคโตะ โซระ", "Kaito Sora"], rarity: 1 },
      { names: ["โซระ ไคโตะ", "Sora Kaito"], rarity: 5 },
    ] as const;
    const questions = Array.from({ length: 7 }, (_, i) => ({ id: `q${i}`, question: "บอกชื่อ 1 คน", source: "https://example.org", answers }));
    const one = createDaily([{ id: "one", name: "ONE", questions, glosses: {} }]);
    for (const [text, canonical] of [["Sora Kaito", "โซระ ไคโตะ"], ["Kaito Sora", "ไคโตะ โซระ"], ["โซระ ไคโตะ", "โซระ ไคโตะ"]]) {
      const question = asking(one.play(one.answer(one.start(["one"], 0, T0), text!, T0 + 1000), T0 + 1000));
      expect(question.status === "hit" && question.hit.answer.names[0]).toBe(canonical!);
    }
  });
});

describe("the timer and the tries", () => {
  test("a question left open for 40 seconds times out with 0 points, and a late try is ignored", () => {
    const late = daily.answer(fresh(), "Ulquiorra", T0 + 35_000);
    const question = asking(daily.play(late, T0 + 40_000));
    expect(question).toMatchObject({ number: 1, status: "timeout", points: 0, tries: [] });
  });

  test("the same question is still open a moment before its deadline", () => {
    expect(asking(daily.play(fresh(), T0 + QUESTION_MS - 1)).status).toBe("open");
  });

  test("next after a timeout opens the next question with its own 30 seconds", () => {
    const moved = daily.next(fresh(), T0 + 40_000);
    const question = asking(daily.play(moved, T0 + 41_000));
    expect(question).toMatchObject({ number: 2, status: "open", openedAt: T0 + 40_000, deadline: T0 + 70_000 });
  });

  test("next is ignored while the question is still open", () => {
    const question = asking(daily.play(daily.next(fresh(), T0 + 1000), T0 + 1000));
    expect(question).toMatchObject({ number: 1, status: "open" });
  });

  test("a skip locks the question with 0 points and later tries are ignored", () => {
    const skipped = daily.answer(daily.skip(fresh(), T0 + 5000), "Ulquiorra", T0 + 6000);
    expect(asking(daily.play(skipped, T0 + 6000))).toMatchObject({ number: 1, status: "skipped", points: 0, tries: [] });
    expect(asking(daily.play(daily.next(skipped, T0 + 7000), T0 + 7000))).toMatchObject({ number: 2, status: "open" });
  });
});

describe("a whole play", () => {
  test("seven questions end in the total and its result band", () => {
    let log: DailyLog = fresh();
    let at = T0;
    const step = (ms: number) => (at += ms);
    for (const text of ["Aaroniero", "Szayelaporro", "Shakkahō", "Tōshirō Hitsugaya", "Ulquiorra"]) {
      log = daily.answer(log, "wrong guess", step(2000));
      log = daily.answer(log, text, step(2000));
      log = daily.next(log, step(1000));
    }
    log = daily.next(daily.skip(log, step(3000)), at);
    log = daily.next(log, step(QUESTION_MS));

    const play = daily.play(log, at);
    expect(play.phase).toBe("finished");
    if (play.phase !== "finished") return;
    expect(play.asked.map((q) => [q.status, q.points])).toEqual([
      ["hit", 31],
      ["hit", 15],
      ["hit", 7],
      ["hit", 3],
      ["hit", 1],
      ["skipped", 0],
      ["timeout", 0],
    ]);
    expect(play.total).toBe(57);
    expect(play.band.title).toBe("สายดูจบทุกภาค");
  });

  test("seven UR answers make the maximum, 217", () => {
    let log: DailyLog = fresh();
    for (let i = 1; i <= 7; i++) log = daily.next(daily.answer(log, "Aaroniero Arruruerie", T0 + i * 1000), T0 + i * 1000);
    const play = daily.play(log, T0 + 8000);
    expect(play).toMatchObject({ phase: "finished", total: MAX_POINTS });
    expect(MAX_POINTS).toBe(217);
  });

  test("every total from 0 to 217 falls in exactly one result band", () => {
    for (let total = 0; total <= MAX_POINTS; total++) {
      expect(RESULT_BANDS.filter((b) => total >= b.min && total <= b.max)).toHaveLength(1);
    }
  });
});

/** `count` mixed questions, each with the same six answers from Bleach, Naruto and Haikyu!!. */
function fixtureMixed(count: number) {
  const raw = Array.from({ length: count }, (_, i) => ({
    id: `m${String(i).padStart(2, "0")}`,
    question: `บอกชื่อตัวละครผมสีทอง 1 คน (${i})`,
    sources: {
      bleach: { "ฮิราโกะ ชินจิ": "https://bleach.fandom.com/wiki/Shinji_Hirako", "คิระ อิซุรุ": "https://bleach.fandom.com/wiki/Izuru_Kira" },
      naruto: { "อุซึมากิ นารูโตะ": "https://naruto.fandom.com/wiki/Naruto_Uzumaki", "ยามานากะ อิโนะ": "https://naruto.fandom.com/wiki/Ino_Yamanaka" },
      haikyu: { "สึกิชิมะ เค": "https://haikyuu.fandom.com/wiki/Kei_Tsukishima", "โคซึเมะ เคนมะ": "https://haikyuu.fandom.com/wiki/Kenma_Kozume" },
    },
    rarity1: [["อุซึมากิ นารูโตะ", "Naruto Uzumaki", "Naruto"]],
    rarity2: [["สึกิชิมะ เค", "Kei Tsukishima", "Tsukishima"], ["ยามานากะ อิโนะ", "Ino Yamanaka", "Ino"]],
    rarity3: [["โคซึเมะ เคนมะ", "Kenma Kozume", "Kenma"], ["ฮิราโกะ ชินจิ", "Shinji Hirako", "Shinji"]],
    rarity4: [],
    rarity5: [["คิระ อิซุรุ", "Izuru Kira", "Kira"]],
  }));
  return parseMixedQuestions(raw, [
    { id: "bleach", name: "BLEACH" },
    { id: "naruto", name: "NARUTO" },
    { id: "haikyu", name: "HAIKYU" },
  ]);
}

describe("the draw", () => {
  /** Eight titles of 20 questions, as the home page's anime will be once Dragon Ball's are in, and 20 mixed questions. */
  const ANIME = ["bleach", "dragon-ball", "haikyu", "kuroko-no-basket", "naruto", "prince-of-tennis", "reborn", "solo-leveling"];
  const anime = createDaily(
    ANIME.map((id) => fixtureTitle(id, 20)),
    fixtureMixed(20),
  );
  /** 1 December 2026 in Bangkok, the day after launch. */
  const DEC_1 = dailySeed(Date.parse("2026-12-01T09:00:00+07:00"));

  /** The seven a play asks, in order, as title:question. */
  const drawn = (selection: readonly string[], seed: number, from: Daily = anime) => {
    let log = from.start(selection, seed, T0);
    for (let i = 1; i <= 7; i++) log = from.next(from.skip(log, T0 + i), T0 + i);
    return from.play(log, T0 + 8).asked.map((q) => `${q.title.id}:${q.id}`);
  };
  /** How many of the seven each title asks, by title id. */
  const shares = (selection: readonly string[], seed: number) =>
    Object.fromEntries(selection.map((id) => [id, drawn(selection, seed).filter((q) => q.startsWith(`${id}:`)).length]));

  test("all anime on 1 Dec 2026 asks one question from each of six of the eight titles and one mixed question (golden)", () => {
    expect(drawn(ANIME, DEC_1)).toEqual([
      "kuroko-no-basket:q16",
      "bleach:q03",
      "reborn:q14",
      "dragon-ball:q04",
      "mixed:m02",
      "haikyu:q12",
      "naruto:q15",
    ]);
  });

  test("one title on 1 Dec 2026 asks seven of its questions (golden)", () => {
    expect(drawn(["naruto"], DEC_1)).toEqual(["naruto:q08", "naruto:q13", "naruto:q10", "naruto:q17", "naruto:q14", "naruto:q07", "naruto:q05"]);
  });

  test("two titles on 1 Dec 2026 ask four and three (golden)", () => {
    expect(drawn(["bleach", "naruto"], DEC_1)).toEqual(["bleach:q15", "naruto:q11", "bleach:q10", "naruto:q00", "bleach:q14", "bleach:q08", "naruto:q04"]);
  });

  test("a selection is a set: the same titles in any order give the same play, kept sorted in the log", () => {
    expect(drawn(["naruto", "bleach", "reborn"], DEC_1)).toEqual(drawn(["reborn", "bleach", "naruto"], DEC_1));
    expect(drawn([...ANIME].reverse(), DEC_1)).toEqual(drawn(ANIME, DEC_1));
    expect(anime.start(["reborn", "bleach", "naruto"], DEC_1, T0).selection).toEqual(["bleach", "naruto", "reborn"]);
  });

  test.each([1, 2, 3, 4, 5, 6, 7])("%i of the eight titles share the seven as evenly as they go", (count) => {
    const selection = ANIME.slice(0, count);
    for (let seed = 0; seed < 10; seed++) {
      const counts = Object.values(shares(selection, seed));
      expect(counts.reduce((a, b) => a + b, 0)).toBe(7);
      expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
    }
  });

  test("the seed, not the selection's order, picks which title asks the extra question", () => {
    const withFour = (seed: number) => Object.entries(shares(["bleach", "naruto"], seed)).find(([, n]) => n === 4)![0];
    const picks = [0, 1, 2, 3].map(withFour);
    expect(new Set(picks)).toEqual(new Set(["bleach", "naruto"]));
  });

  test("all anime asks exactly one mixed question and one question each of six titles, every day", () => {
    for (let seed = 0; seed < 40; seed++) {
      const asked = drawn(ANIME, seed);
      expect(asked.filter((q) => q.startsWith("mixed:"))).toHaveLength(1);
      expect(Object.values(shares(ANIME, seed)).sort()).toEqual([0, 0, 1, 1, 1, 1, 1, 1]);
    }
  });

  test("with eight titles in all anime, each sits out exactly two of any eight days in a row", () => {
    const out = [3, 4, 5, 6, 7, 8, 9, 10].flatMap((seed) => ANIME.filter((id) => shares(ANIME, seed)[id] === 0));
    for (const id of ANIME) expect(out.filter((x) => x === id)).toHaveLength(2);
  });

  test.each([
    ["seven of the eight titles", ANIME.slice(1)],
    ["two titles", ["bleach", "naruto"]],
    ["one title", ["naruto"]],
  ])("%s never ask a mixed question", (_, selection) => {
    for (let seed = 0; seed < 20; seed++) expect(drawn(selection, seed).some((q) => q.startsWith("mixed:"))).toBe(false);
  });

  test("day after day, all anime asks no mixed question again until the other 19 have been asked", () => {
    const mixedOf = (seed: number) => drawn(ANIME, seed).find((q) => q.startsWith("mixed:"));
    const days = Array.from({ length: 40 }, (_, seed) => mixedOf(seed));
    expect(new Set(days.slice(0, 20)).size).toBe(20);
    expect(days.slice(20)).toEqual(days.slice(0, 20));
  });

  test("a mixed question's answers carry their titles, and a hit scores and says its title", () => {
    const seed = DEC_1;
    let log = anime.start(ANIME, seed, T0);
    for (let n = 1; ; n++) {
      const question = asking(anime.play(log, T0 + n * 1000));
      if (question.title.id === "mixed") break;
      log = anime.next(anime.skip(log, T0 + n * 1000), T0 + n * 1000);
    }
    const at = T0 + 20_000;
    const question = asking(anime.play(anime.answer(log, "Shinji", at), at));
    expect(question.title).toEqual({ id: "mixed", name: "หลายเรื่อง" });
    expect(question.answers.map((a) => ("title" in a ? `${a.names[0]} · ${a.title.name}` : a.names[0]))).toEqual([
      "อุซึมากิ นารูโตะ · NARUTO",
      "สึกิชิมะ เค · HAIKYU",
      "ยามานากะ อิโนะ · NARUTO",
      "โคซึเมะ เคนมะ · HAIKYU",
      "ฮิราโกะ ชินจิ · BLEACH",
      "คิระ อิซุรุ · BLEACH",
    ]);
    expect(question).toMatchObject({ status: "hit", points: 7 });
    expect(question.status === "hit" && "title" in question.hit.answer && question.hit.answer.title.name).toBe("BLEACH");
  });

  test.each([
    ["all anime", ANIME],
    ["two titles", ["haikyu", "reborn"]],
    ["one title", ["bleach"]],
  ])("day after day, %s asks no question of a title again until its other 19 have been asked", (_, selection) => {
    // Each title's asks, one list per day; any run of days asking at most 20 of a title asks no question twice.
    const days = Array.from({ length: 40 }, (_, seed) => drawn(selection, seed));
    for (const id of selection) {
      const perDay = days.map((asked) => asked.filter((q) => q.startsWith(`${id}:`)));
      for (let from = 0; from < perDay.length; from++) {
        const run: string[] = [];
        for (let to = from; to < perDay.length && run.length + perDay[to]!.length <= 20; to++) run.push(...perDay[to]!);
        expect(new Set(run).size).toBe(run.length);
        if (from + 25 < perDay.length) expect(run.length).toBeGreaterThanOrEqual(20 - 7);
      }
      expect(new Set(perDay.flat()).size).toBe(20);
    }
  });

  test("the seven come in a seeded order, so the first question isn't always the same title's", () => {
    const firsts = new Set([0, 1, 2, 3, 4, 5, 6, 7].map((seed) => drawn(ANIME, seed)[0]!.split(":")[0]));
    expect(firsts.size).toBeGreaterThan(1);
  });

  test("a play from a 7-question title asks each of its questions once, from that title", () => {
    const ids = drawn(["beta"], 3, daily);
    expect(new Set(ids).size).toBe(7);
    expect(ids.every((q) => q.startsWith("beta:"))).toBe(true);
    expect(daily.play(daily.start(["beta"], 3, T0), T0).asked[0]!.title).toEqual({ id: "beta", name: "BETA" });
  });

  test("an unknown, empty or repeated selection, a title too small for a play, or a mixed answer from no title of the daily, is refused", () => {
    expect(() => daily.start(["gamma"], 0, T0)).toThrow("no title gamma");
    expect(() => daily.start([], 0, T0)).toThrow("at least one title");
    expect(() => daily.start(["alpha", "alpha"], 0, T0)).toThrow("selected twice");
    expect(() => createDaily([fixtureTitle("tiny", 6)])).toThrow("tiny has 6 open questions");
    const titles = ["bleach", "naruto"].map((id) => fixtureTitle(id, 7));
    expect(() => createDaily(titles, fixtureMixed(1))).toThrow("mixed question m00 has an answer from haikyu, which the daily lacks");
  });
});

describe("prompt terms", () => {
  const gloss = (english: string): Gloss => ({ romaji: english, kanji: "語", english });
  /** Bleach glosses ผมสีทอง, Naruto glosses ตัวละคร, Haikyu!! glosses nothing the prompts name. */
  const titles = [
    fixtureTitle("bleach", 7, ANSWERS, { ผมสีทอง: gloss("Blond hair") }),
    fixtureTitle("naruto", 7, ANSWERS, { ตัวละคร: gloss("Character"), ละคร: gloss("Drama") }),
    fixtureTitle("haikyu", 7, ANSWERS, { สมาชิก: gloss("Member") }),
  ];
  const glossed = createDaily(titles, fixtureMixed(1));
  const asked = (selection: readonly string[]) => {
    let log = glossed.start(selection, 0, T0);
    for (let i = 1; i <= 7; i++) log = glossed.next(glossed.skip(log, T0 + i), T0 + i);
    return glossed.play(log, T0 + 8).asked;
  };

  test("a title's question shows the terms its prompt names from that title's glossary only", () => {
    const naruto = asked(["naruto"])[0]!;
    expect(naruto.question).toStartWith("บอกชื่อตัวละคร 1 คน");
    expect(naruto.terms).toEqual([{ label: "ตัวละคร", gloss: gloss("Character") }]);
    expect(asked(["bleach"])[0]!.terms).toEqual([]);
  });

  test("a mixed question shows the terms its prompt names from every title's glossary, in prompt order", () => {
    const mixed = asked(["bleach", "haikyu", "naruto"]).find((q) => q.title.id === "mixed")!;
    expect(mixed.question).toStartWith("บอกชื่อตัวละครผมสีทอง 1 คน");
    expect(mixed.terms).toEqual([
      { label: "ตัวละคร", gloss: gloss("Character") },
      { label: "ผมสีทอง", gloss: gloss("Blond hair") },
    ]);
  });

  test("the daily reads any prompt the way a play does, for the coverage command", () => {
    expect(glossed.terms("mixed", "บอกชื่อตัวละครผมสีทอง 1 คน").map((t) => t.label)).toEqual(["ตัวละคร", "ผมสีทอง"]);
    expect(glossed.terms("bleach", "บอกชื่อตัวละครผมสีทอง 1 คน").map((t) => t.label)).toEqual(["ผมสีทอง"]);
    expect(() => glossed.terms("gamma", "บอกชื่อ")).toThrow("no title gamma");
  });
});

describe("today's seed", () => {
  test.each([
    ["the launch day's first moment in Bangkok", "2026-11-30T00:00:00+07:00", 0],
    ["the launch day's last moment in Bangkok", "2026-11-30T23:59:59+07:00", 0],
    ["midnight in Bangkok, still the evening before in UTC", "2026-11-30T17:00:00Z", 1],
    ["a week after launch", "2026-12-07T12:00:00+07:00", 7],
    ["a time before launch", "2026-11-01T12:00:00+07:00", 0],
  ])("%s", (_, time, seed) => {
    expect(dailySeed(Date.parse(time))).toBe(seed);
  });
});
