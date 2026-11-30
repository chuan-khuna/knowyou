import { describe, expect, test } from "bun:test";
import { dailySeed, readDailyShareQuery, selectionName, thaiDate } from "@/games/daily";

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

describe("a share link already sent", () => {
  const titles = ["bleach", "haikyu", "naruto"].map((id) => ({ id, name: id }));

  test("opens the play it names: the seed code and the titles, in the daily's order", () => {
    expect(readDailyShareQuery(titles, "?seed=00003F&t=naruto,bleach")).toEqual({ seed: 123, selection: ["bleach", "naruto"] });
  });

  test("names all anime when it leaves the titles out", () => {
    expect(readDailyShareQuery(titles, "?seed=000001")).toEqual({ seed: 1, selection: ["bleach", "haikyu", "naruto"] });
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
