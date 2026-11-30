import { describe, expect, test } from "bun:test";
import {
  MAX_POINTS,
  QUESTION_MS,
  RESULT_BANDS,
  createDaily,
  dailySeed,
  parseOpenQuestions,
  type AskedQuestion,
  type Daily,
  type DailyLog,
  type DailyPlay,
} from "@/games/daily";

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

function fixtureTitle(id: string, count: number) {
  const raw = Array.from({ length: count }, (_, i) => ({
    id: `q${String(i).padStart(2, "0")}`,
    question: `บอกชื่อตัวละคร 1 คน (${i})`,
    source: `https://example.org/${i}`,
    ...ANSWERS,
  }));
  return { id, name: id.toUpperCase(), questions: parseOpenQuestions(raw) };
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

describe("the draw", () => {
  /** Eight titles of 20 questions, as the home page's anime will be once Dragon Ball's are in. */
  const ANIME = ["bleach", "dragon-ball", "haikyu", "kuroko-no-basket", "naruto", "prince-of-tennis", "reborn", "solo-leveling"];
  const anime = createDaily(ANIME.map((id) => fixtureTitle(id, 20)));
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

  test("all anime on 1 Dec 2026 asks one question from each of seven of the eight titles (golden)", () => {
    expect(drawn(ANIME, DEC_1)).toEqual([
      "kuroko-no-basket:q16",
      "bleach:q03",
      "reborn:q14",
      "haikyu:q12",
      "naruto:q15",
      "prince-of-tennis:q18",
      "solo-leveling:q18",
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
    expect(anime.start(["reborn", "bleach", "naruto"], DEC_1, T0).selection).toEqual(["bleach", "naruto", "reborn"]);
  });

  test.each([1, 2, 3, 4, 5, 6, 7, 8])("%i titles share the seven as evenly as they go", (count) => {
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

  test("with eight titles, each sits out exactly one of any eight days in a row", () => {
    const out = [3, 4, 5, 6, 7, 8, 9, 10].map((seed) => ANIME.find((id) => shares(ANIME, seed)[id] === 0));
    expect(new Set(out)).toEqual(new Set(ANIME));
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

  test("an unknown, empty or repeated selection, or a title too small for a play, is refused", () => {
    expect(() => daily.start(["gamma"], 0, T0)).toThrow("no title gamma");
    expect(() => daily.start([], 0, T0)).toThrow("at least one title");
    expect(() => daily.start(["alpha", "alpha"], 0, T0)).toThrow("selected twice");
    expect(() => createDaily([fixtureTitle("tiny", 6)])).toThrow("tiny has 6 open questions");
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
