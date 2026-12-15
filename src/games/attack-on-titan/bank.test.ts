import { expect, test } from "bun:test";
import { quizIssues } from "@/games/quiz";
import { attackOnTitanQuiz } from "@/games/attack-on-titan";

test("the shipped questions, glosses and bands pass every rule", () => {
  expect(quizIssues(attackOnTitanQuiz)).toEqual([]);
});
