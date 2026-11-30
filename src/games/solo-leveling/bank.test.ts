import { expect, test } from "bun:test";
import { createDaily, dailyIssues } from "@/games/daily";
import { quizIssues } from "@/games/quiz";
import { soloLevelingDaily, soloLevelingQuiz } from "@/games/solo-leveling";
import openQuestions from "@/games/solo-leveling/open-questions.json";

test("the shipped questions, glosses and bands pass every rule", () => {
  expect(quizIssues(soloLevelingQuiz)).toEqual([]);
});

test("the shipped open questions pass every rule and fill a daily", () => {
  expect(dailyIssues(openQuestions)).toEqual([]);
  expect(() => createDaily([soloLevelingDaily])).not.toThrow();
});
