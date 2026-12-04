import { expect, test } from "bun:test";
import { quizIssues } from "@/games/quiz";
import { ISAN_QUESTION_MS, isanNativeQuiz } from "@/games/isan-native";

test("the shipped questions and bands pass every rule", () => {
  expect(quizIssues(isanNativeQuiz)).toEqual([]);
});

test("every question gives 30 seconds", () => {
  expect(ISAN_QUESTION_MS).toBe(30_000);
  expect(isanNativeQuiz.questionMs).toBe(ISAN_QUESTION_MS);
});

test("every question carries a note, the word's context shown with its answer", () => {
  const bare = Object.entries(isanNativeQuiz.bank).filter(([, q]) => !q.note?.trim());
  expect(bare.map(([id]) => id)).toEqual([]);
});
