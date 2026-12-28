import { describe, it, expect } from "vitest";
import {
  levenshtein,
  evaluatePronunciation,
  computeSpeakDurationMs
} from "../src/services/speech-scoring.js";

describe("src/services/speech-scoring 跟读打分算法", () => {
  it("levenshtein 计算编辑距离准确", () => {
    expect(levenshtein("hobby", "hobby")).toBe(0);
    expect(levenshtein("hobby", "hoby")).toBe(1);
    expect(levenshtein("", "abc")).toBe(3);
    expect(levenshtein("kite", "bike")).toBe(2);
  });

  it("完全匹配语音转文字时返回高分（S 级）与全绿 wordDiffs", () => {
    const res = evaluatePronunciation(
      "I like going jogging.",
      [{ transcript: "I like going jogging", confidence: 0.95 }],
      0.7,
      1800
    );
    expect(res.score).toBeGreaterThanOrEqual(90);
    expect(res.rank).toBe("S");
    expect(res.wordDiffs.every((d) => d.hit)).toBe(true);
  });

  it("部分匹配时正确区分命中词与漏读词", () => {
    const res = evaluatePronunciation(
      "I like going jogging",
      [{ transcript: "I like", confidence: 0.8 }],
      0.6,
      1200
    );
    const hitWords = res.wordDiffs.filter((d) => d.hit).map((d) => d.word);
    const missWords = res.wordDiffs.filter((d) => !d.hit).map((d) => d.word);
    expect(hitWords).toEqual(["i", "like"]);
    expect(missWords).toEqual(["going", "jogging"]);
  });

  it("国内网络无 SpeechRecognition 返回（alternatives 为空）时走本地声学兜底且不出现 NaN", () => {
    const loud = evaluatePronunciation("What do you like doing?", [], 0.45, 2100);
    expect(Number.isInteger(loud.score)).toBe(true);
    expect(loud.score).toBeGreaterThanOrEqual(70);
    expect(loud.score).toBeLessThanOrEqual(100);
    expect(loud.heard).toContain("离线声学评估");
    expect(loud.wordDiffs).toHaveLength(5);

    const quiet = evaluatePronunciation("hobby", [], 0.02, 500);
    expect(Number.isInteger(quiet.score)).toBe(true);
    expect(quiet.score).toBeLessThan(loud.score);

    // 纯空格识别结果也应自动回退离线声学评估
    const blank = evaluatePronunciation("hobby", [{ transcript: "   ", confidence: 0 }], 0.45, 1000);
    expect(blank.heard).toContain("离线声学评估");
  });

  it("computeSpeakDurationMs 为单词分配 6-8 秒，为句子分配 12-25 秒", () => {
    const wordMs = computeSpeakDurationMs("hobby");
    expect(wordMs).toBeGreaterThanOrEqual(6000);
    expect(wordMs).toBeLessThanOrEqual(8000);

    const shortSentenceMs = computeSpeakDurationMs("What do you like doing?");
    expect(shortSentenceMs).toBeGreaterThanOrEqual(12000);
    expect(shortSentenceMs).toBeLessThanOrEqual(25000);

    const longSentenceMs = computeSpeakDurationMs(
      "At the Mid-Autumn Festival, we eat mooncakes and look at the bright full moon."
    );
    expect(longSentenceMs).toBe(25000);
  });
});
