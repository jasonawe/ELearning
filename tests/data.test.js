import { describe, it, expect } from "vitest";
import { BEAD_PALETTE } from "../src/data/palette.js";
import { BEAD_PATTERNS } from "../src/data/patterns.js";
import { BOOKS_DATA } from "../src/data/books/index.js";
import {
  WORKSHOP_LEVELS,
  DEFAULT_PRIZES,
  THEMES,
  CHARM_STYLES,
  BEAD_COLORS,
  DAILY_GOAL,
  REVIEW_DAYS
} from "../src/data/progression.js";

describe("src/data 静态数据完整性", () => {
  it("BEAD_PALETTE 包含全部 37 个色码键（含透明点 . 与 36 种拼豆色）", () => {
    expect(Object.keys(BEAD_PALETTE)).toHaveLength(37);
    expect(BEAD_PALETTE["."]).toBeNull();
    expect(BEAD_PALETTE.R).toMatchObject({ name: "草莓红", hex: "#FF5C77", mard: "F5" });
    expect(BEAD_PALETTE.M).toBeDefined();
    expect(BEAD_PALETTE.U).toBeDefined();
    expect(BEAD_PALETTE.Q).toBeDefined();
  });

  it("BEAD_PATTERNS 包含全部 14 个 9x9 图案且每行 9 列", () => {
    const expectedIds = [
      "kite", "apple", "compass", "train", "sprout", "earth", "lantern",
      "smile", "rainbow", "plane", "heart", "bunny", "boba", "ribbon"
    ];
    for (const id of expectedIds) {
      const pat = BEAD_PATTERNS[id];
      expect(pat, `missing pattern ${id}`).toBeDefined();
      expect(pat.grid).toHaveLength(9);
      for (const row of pat.grid) {
        expect(row).toHaveLength(9);
      }
    }
  });

  it("BOOKS_DATA 包含两套教材且所有单元引用的 patternId 均有效", () => {
    expect(Object.keys(BOOKS_DATA)).toEqual(["shenzhen_2026_5a", "shenzhen_old_5a"]);
    for (const book of Object.values(BOOKS_DATA)) {
      expect(book.units.length).toBeGreaterThan(0);
      for (const unit of book.units) {
        expect(BEAD_PATTERNS[unit.patternId], `invalid patternId ${unit.patternId} in ${unit.id}`).toBeDefined();
        expect(unit.words.length).toBeGreaterThan(0);
      }
    }
  });

  it("成长与奖励常量完整", () => {
    expect(WORKSHOP_LEVELS.length).toBeGreaterThanOrEqual(5);
    expect(DEFAULT_PRIZES.length).toBeGreaterThanOrEqual(4);
    expect(THEMES).toHaveLength(7);
    expect(CHARM_STYLES).toHaveLength(6);
    expect(BEAD_COLORS).toHaveLength(8);
    expect(DAILY_GOAL).toBe(15);
    expect(REVIEW_DAYS).toEqual([1, 3, 7, 15]);
  });
});
