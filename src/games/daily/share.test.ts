import { describe, expect, test } from "bun:test";
import {
  createDaily,
  dailySeed,
  dailyShareQuery,
  parseOpenQuestions,
  readDailyShareQuery,
  selectionName,
  shareText,
  thaiDate,
  type DailyLog,
  type FinishedDailyPlay,
} from "@/games/daily";

const ANSWERS = {
  rarity1: [
    ["อุลคิโอร่า ชิฟเฟอร์", "Ulquiorra Cifer", "Ulquiorra"],
    ["กริมจอว์ เจเกอร์แจ๊คส์", "Grimmjow Jaegerjaquez", "Grimmjow"],
  ],
  rarity2: [["ฮิตสึกายะ โทชิโร่", "Tōshirō Hitsugaya", "Toshiro"]],
  rarity3: [["ชักคาโฮ", "Shakkahō", "Red Flame Cannon"]],
  rarity4: [["ซาเอลอัปโปโร กรานซ์", "Szayelaporro Granz", "Szayelaporro"]],
  rarity5: [["อาโรนิเอโร่ อาร์รูรูเอรี", "Aaroniero Arruruerie", "Aaroniero"]],
};

const questions = parseOpenQuestions(
  Array.from({ length: 7 }, (_, i) => ({ id: `q${i}`, question: `บอกชื่อตัวละคร 1 คน (${i})`, source: `https://example.org/${i}`, ...ANSWERS })),
);
const daily = createDaily([{ id: "bleach", name: "Bleach", questions, glosses: {} }]);
const T0 = Date.parse("2026-12-01T09:00:00+07:00");
const LINK = "https://byou.example/rarest";

/** Plays seven questions: each entry is an answer that hits, "skip", or a miss left to time out. */
function finish(seed: number, moves: readonly string[]): FinishedDailyPlay {
  let log: DailyLog = daily.start(["bleach"], seed, T0);
  let at = T0;
  for (const move of moves) {
    if (move === "skip") log = daily.skip(log, (at += 1000));
    else if (move.startsWith("miss:")) {
      log = daily.answer(log, move.slice(5), (at += 1000));
      at += 31_000;
    } else log = daily.answer(log, move, (at += 1000));
    log = daily.next(log, (at += 1000));
  }
  const play = daily.play(log, at);
  if (play.phase !== "finished") throw new Error("expected a finished play");
  return play;
}

describe("the share line", () => {
  const play = finish(1296, ["Aaroniero", "Ulquiorra", "Szayelaporro", "skip", "miss:Grimjow", "Toshiro", "Shakkahō"]);
  const text = shareText(play, "Bleach", LINK);

  test("gives the date, a mark per question, the points and title, the selection and seed code, and the link", () => {
    expect(text).toBe(
      ["ตอบให้แรร์ · 1 ธ.ค. 69", "🟥⬜🟨⬛⬛🟦🟪", "57/217 แต้ม · สายดูจบทุกภาค", "Bleach · รหัส 000100", LINK].join("\n"),
    );
  });

  test("names no answer, not even the ones the player typed", () => {
    for (const answer of play.asked.flatMap((q) => q.answers)) {
      for (const name of answer.names) expect(text).not.toContain(name);
    }
    for (const tried of ["Grimjow", "Toshiro", "Shakkahō"]) expect(text).not.toContain(tried);
  });

  test("marks a play that scored nothing with seven blanks", () => {
    const blank = finish(0, Array(7).fill("skip"));
    expect(shareText(blank, "Bleach", LINK).split("\n").slice(1, 3)).toEqual(["⬛⬛⬛⬛⬛⬛⬛", "0/217 แต้ม · แฟนผ่านทาง"]);
  });
});

describe("the shown words", () => {
  test("the date is Bangkok's, so 23:30 UTC is already the next day", () => {
    expect(thaiDate(Date.parse("2026-11-30T23:30:00Z"))).toBe("1 ธ.ค. 69");
  });

  const titles = [
    { id: "bleach", name: "Bleach" },
    { id: "haikyu", name: "Haikyu!!" },
    { id: "naruto", name: "Naruto" },
  ];

  test("a selection names its titles in the daily's order, whatever order it lists them in", () => {
    expect(selectionName(titles, ["naruto", "bleach"])).toBe("Bleach, Naruto");
    expect(selectionName(titles, ["haikyu"])).toBe("Haikyu!!");
  });

  test("a selection of every title is all anime", () => {
    expect(selectionName(titles, ["naruto", "haikyu", "bleach"])).toBe("อนิเมะทุกเรื่อง");
  });
});

describe("the share link", () => {
  const titles = ["bleach", "haikyu", "naruto"].map((id) => ({ id, name: id }));

  test("carries the seed code and the titles, sorted, with bare commas", () => {
    expect(dailyShareQuery(titles, { seed: 123, selection: ["naruto", "bleach"] })).toBe("?seed=00003F&t=bleach,naruto");
  });

  test("leaves the titles out for all anime", () => {
    expect(dailyShareQuery(titles, { seed: 1, selection: ["bleach", "haikyu", "naruto"] })).toBe("?seed=000001");
  });

  test("reads back the play it names", () => {
    for (const selection of [["haikyu"], ["bleach", "naruto"], ["bleach", "haikyu", "naruto"]]) {
      expect(readDailyShareQuery(titles, dailyShareQuery(titles, { seed: 777, selection }))).toEqual({ seed: 777, selection });
    }
  });

  test("a seed code is a day's number, so a link with 000001 opens the daily of the day after launch", () => {
    expect(readDailyShareQuery(titles, "?seed=000001")!.seed).toBe(dailySeed(Date.parse("2026-12-01T12:00:00+07:00")));
  });

  test("drops titles the daily lacks, and falls back to all anime when none are left", () => {
    expect(readDailyShareQuery(titles, "?seed=00000A&t=naruto,dragon-ball")).toEqual({ seed: 10, selection: ["naruto"] });
    expect(readDailyShareQuery(titles, "?seed=00000A&t=dragon-ball")).toEqual({ seed: 10, selection: ["bleach", "haikyu", "naruto"] });
  });

  test("is null without a good seed code", () => {
    expect(readDailyShareQuery(titles, "?t=bleach")).toBeNull();
    expect(readDailyShareQuery(titles, "?seed=TOOLONG1&t=bleach")).toBeNull();
    expect(readDailyShareQuery(titles, "")).toBeNull();
  });
});
