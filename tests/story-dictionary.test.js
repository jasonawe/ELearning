import { describe, expect, it } from "vitest";
import { BOOKS_DATA } from "../src/data/books/index.js";
import { lookupStoryWord, splitStorySentences } from "../src/data/story-dictionary.js";

describe("src/data/story-dictionary Extend 绘本分句与点词即译", () => {
  const firstBook = Object.values(BOOKS_DATA)[0];

  it("splitStorySentences 能将长篇 Extend 课文按句拆分并配对中文", () => {
    const u2 = firstBook.units[1];
    const items = splitStorySentences(u2.reading.text, u2.reading.zh);
    expect(items.length).toBeGreaterThanOrEqual(6);
    expect(items[0].en).toContain("Jim and Matt live");
    expect(items[0].zh).toContain("吉姆和马特");
  });

  it("lookupStoryWord 优先命中本单元词，且能翻译课文高频生词", () => {
    const u2 = firstBook.units[1];
    const unitHit = lookupStoryWord("strong", u2);
    expect(unitHit.isUnitWord).toBe(true);
    expect(unitHit.zh).toContain("强壮");

    const dictHit = lookupStoryWord("chocolate,", u2);
    expect(dictHit.zh).toContain("巧克力");
    expect(dictHit.ipa).toBeTruthy();
  });
});
