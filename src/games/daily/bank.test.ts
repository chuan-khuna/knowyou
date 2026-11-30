import { describe, expect, test } from "bun:test";
import { dailyIssues, parseOpenQuestions } from "@/games/daily";

const question = {
  id: "espada-member",
  question: "บอกชื่อเอสปาด้า 1 คน",
  source: "https://bleach.fandom.com/wiki/Espada",
  rarity1: [["อุลคิโอร่า ชิฟเฟอร์", "Ulquiorra Cifer"], ["กริมจอว์ เจเกอร์แจ๊คส์", "Grimmjow"]],
  rarity2: [["คอยโยตี้ สตาร์ค", "Coyote Starrk"]],
  rarity3: [["เทียร์ ฮาลิเบล", "Tier Harribel"], ["โนอิตร้า กิลก้า", "Nnoitra Gilga"]],
  rarity4: [],
  rarity5: [["อาโรนิเอโร่ อาร์รูรูเอรี", "Aaroniero Arruruerie"]],
};

describe("reading open-questions.json", () => {
  test("reads each rarity's answers in order, most common first", () => {
    const [parsed] = parseOpenQuestions([question]);
    expect(parsed!.answers.map((a) => [a.names[0], a.rarity])).toEqual([
      ["อุลคิโอร่า ชิฟเฟอร์", 1],
      ["กริมจอว์ เจเกอร์แจ๊คส์", 1],
      ["คอยโยตี้ สตาร์ค", 2],
      ["เทียร์ ฮาลิเบล", 3],
      ["โนอิตร้า กิลก้า", 3],
      ["อาโรนิเอโร่ อาร์รูรูเอรี", 5],
    ]);
    expect(dailyIssues([question])).toEqual([]);
  });

  test.each([
    ["something other than a list", { question }, "expected an array of open questions"],
    ["a repeated id", [question, question], "espada-member: duplicate id"],
    ["an id that isn't kebab-case", [{ ...question, id: "Espada_Member" }], "Espada_Member: id must be lowercase kebab-case"],
    ["an empty question", [{ ...question, question: " " }], "espada-member: question must be text"],
    ["a prompt that coins a name instead of telling one", [{ ...question, question: "ตั้งชื่อเอสปาด้า 1 คน" }], "espada-member: question says ตั้งชื่อ, ask with บอกชื่อ"],
    ["a rarity that isn't a list of name lists", [{ ...question, rarity4: ["Yammy"] }], "espada-member: rarity4 must be a list of answers, each a list of names"],
    ["an answer with no names", [{ ...question, rarity4: [[]] }], "espada-member: rarity4 must be a list of answers"],
    ["a misspelled field", [{ ...question, rarty4: [] }], "espada-member: unknown field rarty4"],
    ["fewer than 6 answers", [{ ...question, rarity5: [] }], "espada-member: 5 answers, needs 6"],
    ["an empty rarity1", [{ ...question, rarity1: [], rarity4: [["a", "b"], ["c"]] }], "espada-member: rarity1 is empty"],
    ["answers in only two rarities", [{ ...question, rarity2: [], rarity5: [], rarity3: [...question.rarity3, ["x"], ["y"]] }], "answers in 2 rarities, needs 3"],
    ["an http source", [{ ...question, source: "http://bleach.fandom.com/wiki/Espada" }], "espada-member: source must be an https URL"],
    ["a source that isn't a URL", [{ ...question, source: "Espada" }], "espada-member: source must be an https URL"],
  ])("reports %s", (_, raw, issue) => {
    expect(dailyIssues(raw).join("\n")).toContain(issue);
    expect(() => parseOpenQuestions(raw)).toThrow(issue);
  });

  test("reports two answers' names that read the same once normalized", () => {
    const raw = [{ ...question, rarity4: [["อุลคิ", "ulquiorra-cifer"]] }];
    expect(dailyIssues(raw)).toEqual(['espada-member: "Ulquiorra Cifer" and "ulquiorra-cifer" read the same']);
  });

  test("reports one answer listing a name twice, with and without macrons", () => {
    const raw = [{ ...question, rarity4: [["ฮิตสึกายะ โทชิโร่", "Tōshirō", "Toshiro"]] }];
    expect(dailyIssues(raw)).toEqual(['espada-member: "Tōshirō" and "Toshiro" read the same']);
  });

  test("reports a name with no letters or digits", () => {
    expect(dailyIssues([{ ...question, rarity4: [["ยามี่", "!!"]] }])).toEqual(['espada-member: "!!" has no letters or digits']);
  });
});
