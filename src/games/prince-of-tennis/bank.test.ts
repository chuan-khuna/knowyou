import { expect, test } from "bun:test";
import { createDaily, dailyIssues } from "@/games/daily";
import { quizIssues } from "@/games/quiz";
import { princeOfTennisQuiz } from "@/games/prince-of-tennis";
import { princeOfTennisDaily } from "@/games/prince-of-tennis/daily";
import openQuestions from "@/games/prince-of-tennis/open-questions.json";

test("the shipped questions, glosses and bands pass every rule", () => {
  expect(quizIssues(princeOfTennisQuiz, princeOfTennisDaily.questions.map((q) => q.question))).toEqual([]);
});

test("the shipped open questions pass every rule and fill a daily", () => {
  expect(dailyIssues(openQuestions)).toEqual([]);
  expect(() => createDaily([princeOfTennisDaily])).not.toThrow();
});
