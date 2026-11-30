import { expect, test } from "bun:test";
import { createDaily, dailyIssues } from "@/games/daily";
import { quizIssues } from "@/games/quiz";
import { narutoQuiz } from "@/games/naruto";
import { narutoDaily } from "@/games/naruto/daily";
import openQuestions from "@/games/naruto/open-questions.json";

test("the shipped questions, glosses and bands pass every rule", () => {
  expect(quizIssues(narutoQuiz, narutoDaily.questions.map((q) => q.question))).toEqual([]);
});

test("the shipped open questions pass every rule and fill a daily", () => {
  expect(dailyIssues(openQuestions)).toEqual([]);
  expect(() => createDaily([narutoDaily])).not.toThrow();
});
