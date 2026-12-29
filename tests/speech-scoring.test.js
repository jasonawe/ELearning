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

  it("读错词（如把 do exercise 读成 hello）时给出明确低分（C 级）且不给绿字", () => {
    const res = evaluatePronunciation(
      "do exercise",
      [{ transcript: "hello", confidence: 0.95 }],
      0.8,
      1200
    );
    expect(res.score).toBeLessThanOrEqual(25);
    expect(res.rank).toBe("C");
    expect(res.wordDiffs.every((d) => d.hit === false)).toBe(true);
  });

  it("国内网络无 SpeechRecognition 返回（alternatives 为空）时诚实标注离线录音模式，不伪造分数与准确度", () => {
    const loud = evaluatePronunciation("What do you like doing?", [], 0.45, 2100);
    expect(loud.offlineMode).toBe(true);
    expect(loud.accuracy).toBeNull();
    expect(loud.fluency).toBeNull();
    expect(loud.score).toBeNull();
    expect(loud.voiceDetected).toBe(true);
    expect(loud.loudness).toBeGreaterThan(60);
    expect(loud.wordDiffs).toHaveLength(5);
    expect(loud.wordDiffs.every((d) => d.hit === null)).toBe(true);

    const quiet = evaluatePronunciation("hobby", [], 0.02, 500);
    expect(quiet.offlineMode).toBe(true);
    expect(quiet.score).toBeNull();
    expect(quiet.voiceDetected).toBe(false);
    expect(quiet.loudness).toBeLessThan(loud.loudness);

    // 纯空格识别结果也应自动回退离线录音模式
    const blank = evaluatePronunciation("hobby", [{ transcript: "   ", confidence: 0 }], 0.45, 1000);
    expect(blank.offlineMode).toBe(true);
    expect(blank.score).toBeNull();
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
