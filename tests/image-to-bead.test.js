import { describe, expect, it } from "vitest";
import {
  computeBeadBom,
  excludeAndRemapColor,
  findClosestBeadCode,
  mergeNoiseBeads,
  pixelateImageData,
  removeBackgroundFloodFill
} from "../src/utils/image-to-bead.js";

describe("image-to-bead engine", () => {
  it("maps pure red, white, and black to closest MARD palette codes", () => {
    expect(findClosestBeadCode(255, 92, 119)).toBe("R");
    expect(findClosestBeadCode(255, 253, 247)).toBe("W");
    expect(findClosestBeadCode(45, 52, 54)).toBe("D");
  });

  it("extracts dominant color per cell and ignores transparent pixels", () => {
    // 4x4 image pixelated to 2x2: top-left 2x2 red, top-right transparent, bottom-left blue, bottom-right green
    const data = new Uint8ClampedArray(4 * 4 * 4);
    const setPx = (x, y, r, g, b, a = 255) => {
      const i = (y * 4 + x) * 4;
      data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = a;
    };
    for (let y = 0; y < 2; y++) {
      for (let x = 0; x < 2; x++) setPx(x, y, 255, 92, 119, 255); // R
    }
    for (let y = 2; y < 4; y++) {
      for (let x = 0; x < 2; x++) setPx(x, y, 77, 150, 255, 255); // B
      for (let x = 2; x < 4; x++) setPx(x, y, 46, 204, 113, 255); // G
    }
    const grid = pixelateImageData({ data, width: 4, height: 4 }, 2);
    expect(grid["0,0"]).toBe("R");
    expect(grid["0,1"]).toBeUndefined();
    expect(grid["1,0"]).toBe("B");
    expect(grid["1,1"]).toBe("G");
  });

  it("removes connected outer background via border flood fill while preserving inner color", () => {
    // 5x5 grid: outer ring W, inner 3x3 R, center (2,2) W (enclosed, should be kept!)
    const grid = {};
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        grid[`${r},${c}`] = r === 0 || r === 4 || c === 0 || c === 4 ? "W" : "R";
      }
    }
    grid["2,2"] = "W";
    const cleaned = removeBackgroundFloodFill(grid, 5);
    expect(cleaned["0,0"]).toBeUndefined();
    expect(cleaned["0,2"]).toBeUndefined();
    expect(cleaned["1,1"]).toBe("R");
    expect(cleaned["2,2"]).toBe("W");
  });

  it("merges isolated similar-color noise bead into surrounding dominant color", () => {
    const grid = {
      "0,1": "R",
      "1,0": "R",
      "1,1": "X", // 珊瑚橘（与草莓红 R 非常接近）
      "1,2": "R",
      "2,1": "R"
    };
    const denoised = mergeNoiseBeads(grid, 3);
    expect(denoised["1,1"]).toBe("R");
  });

  it("excludes a missing color and remaps it to the closest available bead", () => {
    const grid = { "0,0": "R", "0,1": "R", "1,0": "B" };
    const { grid: next, replacement } = excludeAndRemapColor(grid, "R");
    expect(replacement).not.toBe("R");
    expect(next["0,0"]).toBe(replacement);
    expect(next["0,1"]).toBe(replacement);
    expect(next["1,0"]).toBe("B");
  });

  it("computes sorted MARD BOM counts accurately", () => {
    const bom = computeBeadBom({ "0,0": "R", "0,1": "R", "0,2": "R", "1,0": "W" });
    expect(bom.total).toBe(4);
    expect(bom.items[0].code).toBe("R");
    expect(bom.items[0].mard).toBe("F5");
    expect(bom.items[0].count).toBe(3);
    expect(bom.items[1].code).toBe("W");
    expect(bom.items[1].mard).toBe("H1");
    expect(bom.items[1].count).toBe(1);
  });
});
