import { describe, it, expect } from "vitest";
import {
  applyBeadStroke,
  floodFillGrid,
  importPatternToGrid,
  createHistory
} from "../src/utils/bead-canvas.js";

describe("src/utils/bead-canvas 拼豆画板工具", () => {
  it("applyBeadStroke 支持普通落豆、擦除与左右镜像对称绘制", () => {
    const g1 = applyBeadStroke({}, { r: 2, c: 1, size: 9, color: "R", mirror: false });
    expect(g1).toEqual({ "2,1": "R" });

    const g2 = applyBeadStroke({}, { r: 2, c: 1, size: 9, color: "K", mirror: true });
    expect(g2).toEqual({ "2,1": "K", "2,7": "K" });

    const g3 = applyBeadStroke(g2, { r: 2, c: 1, size: 9, color: ".", mirror: true });
    expect(g3).toEqual({});
  });

  it("floodFillGrid 仅填充连通区域且支持橡皮清空连通块", () => {
    // 3x3 网格中用 R 围住左上角 2x2 区域外的边界
    const start = { "0,2": "R", "1,2": "R", "2,0": "R", "2,1": "R", "2,2": "R" };
    const filled = floodFillGrid(start, { r: 0, c: 0, size: 3, color: "B" });
    expect(filled["0,0"]).toBe("B");
    expect(filled["0,1"]).toBe("B");
    expect(filled["1,0"]).toBe("B");
    expect(filled["1,1"]).toBe("B");
    expect(filled["0,2"]).toBe("R");

    const erased = floodFillGrid(filled, { r: 0, c: 0, size: 3, color: "." });
    expect(erased["0,0"]).toBeUndefined();
    expect(erased["1,1"]).toBeUndefined();
    expect(erased["0,2"]).toBe("R");
  });

  it("importPatternToGrid 可将 9x9 图纸导入到 9x9 或居中的 12x12 画布", () => {
    const g9 = importPatternToGrid("kite", 9);
    expect(g9["0,4"]).toBe("R");

    const g12 = importPatternToGrid("kite", 12);
    // 居中偏移 floor((12 - 9)/2) = 1 -> (0+1, 4+1) = (1,5)
    expect(g12["1,5"]).toBe("R");
    expect(g12["0,4"]).toBeUndefined();
  });

  it("createHistory 支持推入快照、撤销与重做，且新操作清空重做栈", () => {
    const h = createHistory({});
    expect(h.canUndo()).toBe(false);
    expect(h.canRedo()).toBe(false);

    h.push({ "0,0": "R" });
    h.push({ "0,0": "R", "0,1": "B" });
    expect(h.canUndo()).toBe(true);
    expect(h.undo()).toEqual({ "0,0": "R" });
    expect(h.canRedo()).toBe(true);
    expect(h.redo()).toEqual({ "0,0": "R", "0,1": "B" });

    h.undo();
    h.push({ "0,0": "G" });
    expect(h.canRedo()).toBe(false);
    expect(h.current()).toEqual({ "0,0": "G" });
  });
});
