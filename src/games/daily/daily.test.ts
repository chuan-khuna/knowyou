import { describe, expect, test } from "bun:test";
import {
  MAX_POINTS,
  QUESTION_MS,
  RESULT_BANDS,
  createDaily,
  dailySeed,
  parseOpenQuestions,
  type AskedQuestion,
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
    question: `ตั้งชื่อตัวละคร 1 คน (${i})`,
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
  const drawn = (seed: number, selection = ["alpha"]) => {
    let log = daily.start(selection, seed, T0);
    for (let i = 1; i <= 7; i++) log = daily.next(daily.skip(log, T0 + i), T0 + i);
    return daily.play(log, T0 + 8).asked.map((q) => q.id);
  };

  test("seed 0 draws a fixed seven (golden)", () => {
    expect(drawn(0)).toEqual(["q07", "q08", "q12", "q04", "q10", "q11", "q05"]);
  });

  test("the next seed walks on through the cycle, so a 14-question title repeats nothing until it wraps", () => {
    const today = drawn(0);
    const tomorrow = drawn(1);
    expect(new Set([...today, ...tomorrow]).size).toBe(14);
    expect(drawn(2)).toEqual(today);
  });

  test("every question in a play is different and comes from the chosen title", () => {
    const ids = drawn(3, ["beta"]);
    expect(new Set(ids).size).toBe(7);
    const play = daily.play(daily.start(["beta"], 3, T0), T0);
    expect(play.asked[0]!.title).toEqual({ id: "beta", name: "BETA" });
  });

  test("an unknown or empty selection, or a title too small for a play, is refused", () => {
    expect(() => daily.start(["gamma"], 0, T0)).toThrow("no title gamma");
    expect(() => daily.start([], 0, T0)).toThrow("at least one title");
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
