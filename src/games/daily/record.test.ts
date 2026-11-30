import { describe, expect, test } from "bun:test";
import {
  bangkokDate,
  countPlay,
  createDaily,
  dailySeed,
  encodeDailyRecord,
  isPractice,
  parseDailyRecord,
  parseOpenQuestions,
  streak,
  type DailyRecord,
  type FinishedDailyPlay,
} from "@/games/daily";

const ANSWERS = {
  rarity1: [
    ["อุลคิโอร่า ชิฟเฟอร์", "Ulquiorra"],
    ["กริมจอว์ เจเกอร์แจ๊คส์", "Grimmjow"],
  ],
  rarity2: [["ฮิตสึกายะ โทชิโร่", "Hitsugaya"]],
  rarity3: [["ชักคาโฮ", "Shakkaho"]],
  rarity4: [["ซาเอลอัปโปโร กรานซ์", "Szayelaporro"]],
  rarity5: [["อาโรนิเอโร่ อาร์รูรูเอรี", "Aaroniero"]],
};

const alpha = {
  id: "alpha",
  name: "Alpha",
  questions: parseOpenQuestions(
    Array.from({ length: 7 }, (_, i) => ({ id: `q${i}`, question: `บอกชื่อตัวละคร 1 คน (${i})`, source: `https://example.org/${i}`, ...ANSWERS })),
  ),
  glosses: {},
};
const daily = createDaily([alpha]);

const DAY = 24 * 60 * 60 * 1000;
/** 9:00 on 3 Dec 2026 in Bangkok. */
const T0 = Date.parse("2026-12-03T09:00:00+07:00");

/** A finished play of alpha: `first` typed on question 1, or skipped, then every other question skipped, `step` ms apart. */
function finish(seed: number, startedAt: number, { first, step = 1000 }: { first?: string; step?: number } = {}): FinishedDailyPlay {
  let log = daily.start(["alpha"], seed, startedAt);
  let at = startedAt;
  for (let i = 0; i < 7; i++) {
    at += step;
    log = daily.next(i === 0 && first ? daily.answer(log, first, at) : daily.skip(log, at), at);
  }
  const play = daily.play(log, at);
  if (play.phase !== "finished") throw new Error("expected a finished play");
  return play;
}

/** Today's daily, finished, started at `at`. */
const daily0 = (at: number, first?: string) => finish(dailySeed(at), at, { first });

describe("the saved daily", () => {
  test("a play in progress and the counted days come back as they were saved", () => {
    const play = daily.answer(daily.start(["alpha"], dailySeed(T0), T0), "Grimjow", T0 + 2000);
    const record: DailyRecord = { play, days: countPlay({}, daily0(T0 - DAY, "Aaroniero")) };
    expect(parseDailyRecord(daily, encodeDailyRecord(record))).toEqual(record);
    expect(parseDailyRecord(daily, encodeDailyRecord({ play: null, days: {} }))).toEqual({ play: null, days: {} });
  });

  test("a refresh keeps the question's clock running: 40 seconds in, it has timed out", () => {
    const log = daily.answer(daily.start(["alpha"], dailySeed(T0), T0), "Grimjow", T0 + 5000);
    const restored = parseDailyRecord(daily, encodeDailyRecord({ play: log, days: {} }))!.play!;

    const at20 = daily.play(restored, T0 + 20_000);
    expect(at20.phase === "asking" && at20.question).toMatchObject({ number: 1, status: "open", deadline: T0 + 30_000 });
    const at40 = daily.play(restored, T0 + 40_000);
    expect(at40.phase === "asking" && at40.question).toMatchObject({ number: 1, status: "timeout", points: 0 });
  });

  const good = {
    v: 1,
    play: { selection: ["alpha"], seed: 3, startedAt: T0, events: [{ kind: "try", text: "Ulquiorra", at: T0 + 1000 }] },
    days: { "2026-12-02": { startedAt: T0 - DAY, seed: 2, selection: ["alpha"], total: 31, rarities: [5, null, null, null, null, null, null] } },
  };
  const day = good.days["2026-12-02"];
  const raw = (changes: object) => JSON.stringify({ ...good, ...changes });

  test("the fixture record itself parses", () => {
    expect(parseDailyRecord(daily, raw({}))).not.toBeNull();
  });

  test.each([
    ["missing", null],
    ["not JSON", "{oops"],
    ["not an object", "[1,2]"],
    ["another version", raw({ v: 2 })],
    ["without days", raw({ days: undefined })],
    ["a play that isn't a log", raw({ play: { seed: 3 } })],
    ["a seed that isn't a 32-bit integer", raw({ play: { ...good.play, seed: -1 } })],
    ["an empty selection", raw({ play: { ...good.play, selection: [] } })],
    ["an event of a kind the daily doesn't know", raw({ play: { ...good.play, events: [{ kind: "hint", at: T0 }] } })],
    ["a try without its text", raw({ play: { ...good.play, events: [{ kind: "try", at: T0 }] } })],
    ["an event without a time", raw({ play: { ...good.play, events: [{ kind: "skip" }] } })],
    ["a counted day under another date than its play's", raw({ days: { "2026-12-01": day } })],
    ["a counted day with a rarity past UR", raw({ days: { "2026-12-02": { ...day, rarities: [6, null, null, null, null, null, null] } } })],
    ["a counted day with six questions", raw({ days: { "2026-12-02": { ...day, rarities: [5, null, null, null, null, null] } } })],
    ["a counted day over 217 points", raw({ days: { "2026-12-02": { ...day, total: 218 } } })],
  ])("is dropped when %s", (_, value) => {
    expect(parseDailyRecord(daily, value)).toBeNull();
  });

  test("a play on a title the daily no longer has is dropped, and the streak kept", () => {
    const record = parseDailyRecord(daily, raw({ play: { ...good.play, selection: ["gone"] } }));
    expect(record?.play).toBeNull();
    expect(Object.keys(record!.days)).toEqual(["2026-12-02"]);
  });
});

describe("the streak", () => {
  test("the first finished play of a day counts it, with its seed, selection, total and rarities", () => {
    const days = countPlay({}, daily0(T0, "Aaroniero"));
    expect(days).toEqual({
      "2026-12-03": { startedAt: T0, seed: dailySeed(T0), selection: ["alpha"], total: 31, rarities: [5, null, null, null, null, null, null] },
    });
  });

  test("today and yesterday make a streak of 2", () => {
    const days = countPlay(countPlay({}, daily0(T0 - DAY)), daily0(T0));
    expect(streak(days, T0)).toBe(2);
  });

  test("yesterday's count keeps the streak alive until today ends", () => {
    const days = countPlay(countPlay({}, daily0(T0 - 2 * DAY)), daily0(T0 - DAY));
    expect(streak(days, T0)).toBe(2);
    expect(streak(days, T0 + DAY)).toBe(0);
  });

  test("a missed day breaks it", () => {
    const days = countPlay(countPlay({}, daily0(T0 - 2 * DAY)), daily0(T0));
    expect(streak(days, T0)).toBe(1);
    expect(streak(countPlay({}, daily0(T0 - 2 * DAY)), T0)).toBe(0);
  });

  test("a second play the same day is practice and isn't counted", () => {
    const first = daily0(T0);
    const second = daily0(T0 + 60 * 60 * 1000, "Aaroniero");
    const days = countPlay(countPlay({}, first), second);
    expect(days["2026-12-03"]).toMatchObject({ startedAt: T0, total: 0 });
    expect(streak(days, T0)).toBe(1);
    expect(isPractice(days, first.log)).toBe(false);
    expect(isPractice(days, second.log)).toBe(true);
  });

  test("before today counts, today's daily is not practice; after, the next play is", () => {
    const later = T0 + 60 * 60 * 1000;
    const next = { seed: dailySeed(later), startedAt: later };
    expect(isPractice({}, next)).toBe(false);
    expect(isPractice(countPlay({}, daily0(T0)), next)).toBe(true);
  });

  test("a play with another seed is practice and counts nothing", () => {
    const play = finish(dailySeed(T0) + 5, T0);
    expect(isPractice({}, play.log)).toBe(true);
    expect(countPlay({}, play)).toEqual({});
  });

  test("the day turns at midnight in Bangkok, 17:00 UTC", () => {
    const lateNight = Date.parse("2026-12-03T16:59:00Z");
    const justAfter = Date.parse("2026-12-03T17:01:00Z");
    expect(bangkokDate(lateNight)).toBe("2026-12-03");
    expect(bangkokDate(justAfter)).toBe("2026-12-04");

    const days = countPlay(countPlay({}, daily0(lateNight)), daily0(justAfter));
    expect(Object.keys(days)).toEqual(["2026-12-03", "2026-12-04"]);
    expect(streak(days, justAfter)).toBe(2);
    expect(isPractice(days, finish(dailySeed(lateNight), justAfter).log)).toBe(true);
  });

  test("a play started at 23:59 and finished after midnight counts the day it started", () => {
    const lateNight = Date.parse("2026-12-03T16:59:00Z");
    const play = finish(dailySeed(lateNight), lateNight, { step: 25_000 });
    expect(bangkokDate(play.log.events.at(-1)!.at)).toBe("2026-12-04");
    expect(Object.keys(countPlay({}, play))).toEqual(["2026-12-03"]);
  });
});
