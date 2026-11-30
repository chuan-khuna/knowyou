import { expect, test } from "bun:test";
import { createDaily, dailyIssues } from "@/games/daily";
import { quizIssues } from "@/games/quiz";
import { dragonBallQuiz } from "@/games/dragon-ball";
import { dragonBallDaily } from "@/games/dragon-ball/daily";
import openQuestions from "@/games/dragon-ball/open-questions.json";

test("the shipped questions, glosses and bands pass every rule", () => {
  expect(quizIssues(dragonBallQuiz, dragonBallDaily.questions.map((q) => q.question))).toEqual([]);
});

test("the shipped open questions pass every rule and fill a daily", () => {
  expect(dailyIssues(openQuestions)).toEqual([]);
  expect(() => createDaily([dragonBallDaily])).not.toThrow();
});
