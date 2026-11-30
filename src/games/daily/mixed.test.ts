import { expect, test } from "bun:test";
import { ANIME_DAILY_TITLES, animeDaily } from "@/games/anime-daily";
import { dailySeed, mixedIssues } from "@/games/daily";
import mixedQuestions from "@/games/daily/mixed-questions.json";

test("the shipped mixed questions pass every rule, 20 of them", () => {
  expect(mixedIssues(mixedQuestions, ANIME_DAILY_TITLES)).toEqual([]);
  expect(mixedQuestions).toHaveLength(20);
});

test("the all-anime daily of 1 Dec 2026 asks six titles' questions and one mixed question (golden)", () => {
  const at = Date.parse("2026-12-01T09:00:00+07:00");
  let log = animeDaily.start(
    ANIME_DAILY_TITLES.map((title) => title.id),
    dailySeed(at),
    at,
  );
  for (let i = 1; i <= 7; i++) log = animeDaily.next(animeDaily.skip(log, at + i), at + i);
  const play = animeDaily.play(log, at + 8);
  expect(play.asked.map((q) => `${q.title.name}: ${q.question}`)).toEqual([
    "Kuroko no Basket: บอกชื่อผู้เล่นหรือโค้ชของโจเซย์ 1 คน",
    "Bleach: บอกชื่อคิโดสายบาคุโด 1 อย่าง",
    "Reborn: บอกชื่อกระสุนพิเศษในเรื่อง 1 แบบ",
    "Naruto: บอกชื่อสมาชิกเจ็ดนินจาดาบแห่งหมอก 1 คน",
    "หลายเรื่อง: บอกชื่อโค้ชทีมกีฬา 1 คน",
    "Dragon Ball: บอกชื่อโมโรหรือนักโทษที่แหกคุกไปร่วมกับเขา 1 คน",
    "Haikyu!!: บอกชื่อผู้เล่นหรืออดีตผู้เล่นโองิมินามิที่ปรากฏในแมตช์พบคาราสุโนะ 1 คน",
  ]);
});
