import { expect, test } from "bun:test";
import { createDaily, dailyIssues } from "@/games/daily";
import { quizIssues } from "@/games/quiz";
import { rebornQuiz } from "@/games/reborn";
import { rebornDaily } from "@/games/reborn/daily";
import openQuestions from "@/games/reborn/open-questions.json";

test("the shipped questions, glosses and bands pass every rule", () => {
  expect(quizIssues(rebornQuiz, rebornDaily.questions.map((q) => q.question))).toEqual([]);
});

test("the shipped open questions pass every rule and fill a daily", () => {
  expect(dailyIssues(openQuestions)).toEqual([]);
  expect(() => createDaily([rebornDaily])).not.toThrow();
});
