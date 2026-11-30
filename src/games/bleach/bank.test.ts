import { expect, test } from "bun:test";
import { createDaily, dailyIssues } from "@/games/daily";
import { quizIssues } from "@/games/quiz";
import { bleachQuiz } from "@/games/bleach";
import { bleachDaily } from "@/games/bleach/daily";
import openQuestions from "@/games/bleach/open-questions.json";

test("the shipped questions, glosses and bands pass every rule", () => {
  expect(quizIssues(bleachQuiz, bleachDaily.questions.map((q) => q.question))).toEqual([]);
});

test("the shipped open questions pass every rule and fill a daily", () => {
  expect(dailyIssues(openQuestions)).toEqual([]);
  expect(() => createDaily([bleachDaily])).not.toThrow();
});
