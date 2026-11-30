import { describe, expect, test } from "bun:test";
import { dailyIssues, mixedIssues, parseMixedQuestions, parseOpenQuestions } from "@/games/daily";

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

  test("reports a name that, read in the other order, is another answer's name", () => {
    const raw = [{ ...question, rarity4: [["ชิฟเฟอร์ อุลคิ", "Cifer Ulquiorra"]] }];
    expect(dailyIssues(raw)).toEqual([
      'espada-member: "Ulquiorra Cifer" read in the other order is "Cifer Ulquiorra"',
      'espada-member: "Cifer Ulquiorra" read in the other order is "Ulquiorra Cifer"',
    ]);
  });

  test("accepts one answer listing its name in both orders", () => {
    expect(dailyIssues([{ ...question, rarity4: [["ฮิตสึกายะ โทชิโร่", "โทชิโร่ ฮิตสึกายะ", "Tōshirō Hitsugaya", "Hitsugaya Tōshirō"]] }])).toEqual([]);
  });

  test("reports a name with no letters or digits", () => {
    expect(dailyIssues([{ ...question, rarity4: [["ยามี่", "!!"]] }])).toEqual(['espada-member: "!!" has no letters or digits']);
  });
});

const TITLES = [
  { id: "bleach", name: "Bleach" },
  { id: "naruto", name: "Naruto" },
  { id: "haikyu", name: "Haikyu!!" },
];

const mixed = {
  id: "blond-hair",
  question: "บอกชื่อตัวละครผมสีทอง 1 คน",
  sources: {
    naruto: {
      "อุซึมากิ นารูโตะ": "https://naruto.fandom.com/wiki/Naruto_Uzumaki",
      "ยามานากะ อิโนะ": "https://naruto.fandom.com/wiki/Ino_Yamanaka",
    },
    haikyu: {
      "สึกิชิมะ เค": "https://haikyuu.fandom.com/wiki/Kei_Tsukishima",
      "โคซึเมะ เคนมะ": "https://haikyuu.fandom.com/wiki/Kenma_Kozume",
    },
    bleach: {
      "ฮิราโกะ ชินจิ": "https://bleach.fandom.com/wiki/Shinji_Hirako",
      "คิระ อิซุรุ": "https://bleach.fandom.com/wiki/Izuru_Kira",
    },
  },
  rarity1: [["อุซึมากิ นารูโตะ", "Naruto Uzumaki"]],
  rarity2: [["สึกิชิมะ เค", "Kei Tsukishima"], ["ยามานากะ อิโนะ", "Ino Yamanaka"]],
  rarity3: [["โคซึเมะ เคนมะ", "Kenma Kozume"], ["ฮิราโกะ ชินจิ", "Shinji Hirako"]],
  rarity4: [],
  rarity5: [["คิระ อิซุรุ", "Izuru Kira"]],
};

describe("reading mixed-questions.json", () => {
  test("tags each answer with its title and its own page, most common first", () => {
    const [parsed] = parseMixedQuestions([mixed], TITLES);
    expect(parsed!.answers.map((a) => [a.names[0], a.rarity, a.title.name, a.source])).toEqual([
      ["อุซึมากิ นารูโตะ", 1, "Naruto", "https://naruto.fandom.com/wiki/Naruto_Uzumaki"],
      ["สึกิชิมะ เค", 2, "Haikyu!!", "https://haikyuu.fandom.com/wiki/Kei_Tsukishima"],
      ["ยามานากะ อิโนะ", 2, "Naruto", "https://naruto.fandom.com/wiki/Ino_Yamanaka"],
      ["โคซึเมะ เคนมะ", 3, "Haikyu!!", "https://haikyuu.fandom.com/wiki/Kenma_Kozume"],
      ["ฮิราโกะ ชินจิ", 3, "Bleach", "https://bleach.fandom.com/wiki/Shinji_Hirako"],
      ["คิระ อิซุรุ", 5, "Bleach", "https://bleach.fandom.com/wiki/Izuru_Kira"],
    ]);
    expect(mixedIssues([mixed], TITLES)).toEqual([]);
  });

  const { naruto, haikyu, bleach } = mixed.sources;
  test.each([
    ["one source in place of the map", [{ ...mixed, source: "https://naruto.fandom.com/wiki/Blond" }], "blond-hair: unknown field source"],
    ["no sources", [{ ...mixed, sources: undefined }], "blond-hair: sources must map each title's id to its answers' pages"],
    ["a title the daily lacks", [{ ...mixed, sources: { naruto, bleach, "dragon-ball": haikyu } }], "blond-hair: sources names dragon-ball, which is not a daily title"],
    ["an answer with no page", [{ ...mixed, sources: { naruto, bleach, haikyu: { "สึกิชิมะ เค": haikyu["สึกิชิมะ เค"] } } }], 'blond-hair: "โคซึเมะ เคนมะ" has no page in sources'],
    ["a page for a name no answer starts with", [{ ...mixed, sources: { naruto, bleach, haikyu: { ...haikyu, Tsukishima: "https://haikyuu.fandom.com/wiki/Kei_Tsukishima" } } }], 'blond-hair: sources has "Tsukishima", which no answer names first'],
    ["an answer under two titles", [{ ...mixed, sources: { naruto, haikyu, bleach: { ...bleach, "สึกิชิมะ เค": "https://bleach.fandom.com/wiki/Kei" } } }], 'blond-hair: "สึกิชิมะ เค" is in sources twice'],
    ["a page that isn't https", [{ ...mixed, sources: { naruto, haikyu, bleach: { ...bleach, "คิระ อิซุรุ": "http://bleach.fandom.com/wiki/Izuru_Kira" } } }], 'blond-hair: sources.bleach "คิระ อิซุรุ" must be an https URL'],
    ["a title that isn't a map of pages", [{ ...mixed, sources: { naruto, haikyu, bleach: ["https://bleach.fandom.com/wiki/Izuru_Kira"] } }], "blond-hair: sources.bleach must map each answer's first name to its page"],
    ["answers from one title", [{ ...mixed, sources: { naruto: { ...naruto, ...haikyu, ...bleach } } }], "blond-hair: answers from 1 title, needs 2"],
    ["fewer than 6 answers, as a title's question", [{ ...mixed, rarity5: [], sources: { naruto, haikyu, bleach: { "ฮิราโกะ ชินจิ": bleach["ฮิราโกะ ชินจิ"] } } }], "blond-hair: 5 answers, needs 6"],
    ["a prompt that coins a name, as a title's question", [{ ...mixed, question: "ตั้งชื่อตัวละครผมสีทอง 1 คน" }], "blond-hair: question says ตั้งชื่อ, ask with บอกชื่อ"],
  ])("reports %s", (_, raw, issue) => {
    expect(mixedIssues(raw, TITLES).join("\n")).toContain(issue);
    expect(() => parseMixedQuestions(raw, TITLES)).toThrow(issue);
  });

  test("reports two titles' answers whose names read the same once normalized", () => {
    const raw = [{ ...mixed, rarity5: [["คิระ อิซุรุ", "Izuru Kira", "Kenma"]], rarity3: [["โคซึเมะ เคนมะ", "Kenma Kozume", "kenma"], mixed.rarity3[1]] }];
    expect(mixedIssues(raw, TITLES)).toEqual(['blond-hair: "kenma" and "Kenma" read the same']);
  });
});
