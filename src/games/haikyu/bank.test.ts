import { expect, test } from "bun:test";
import { createDaily, dailyIssues } from "@/games/daily";
import { quizIssues } from "@/games/quiz";
import { haikyuQuiz } from "@/games/haikyu";
import { haikyuDaily } from "@/games/haikyu/daily";
import openQuestions from "@/games/haikyu/open-questions.json";

test("the shipped questions, glosses and bands pass every rule", () => {
  expect(quizIssues(haikyuQuiz, haikyuDaily.questions.map((q) => q.question))).toEqual([]);
});

test("the shipped open questions pass every rule and fill a daily", () => {
  expect(dailyIssues(openQuestions)).toEqual([]);
  expect(() => createDaily([haikyuDaily])).not.toThrow();
});
