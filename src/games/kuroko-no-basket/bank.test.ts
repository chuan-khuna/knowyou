import { expect, test } from "bun:test";
import { createDaily, dailyIssues } from "@/games/daily";
import { quizIssues } from "@/games/quiz";
import { kurokoNoBasketQuiz } from "@/games/kuroko-no-basket";
import { kurokoNoBasketDaily } from "@/games/kuroko-no-basket/daily";
import openQuestions from "@/games/kuroko-no-basket/open-questions.json";

test("the shipped questions, glosses and bands pass every rule", () => {
  expect(quizIssues(kurokoNoBasketQuiz, kurokoNoBasketDaily.questions.map((q) => q.question))).toEqual([]);
});

test("the shipped open questions pass every rule and fill a daily", () => {
  expect(dailyIssues(openQuestions)).toEqual([]);
  expect(() => createDaily([kurokoNoBasketDaily])).not.toThrow();
});
