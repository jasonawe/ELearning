import { describe, expect, it } from "vitest";
import {
  getVoxelGridStats,
  makeBeadKey,
  parseBeadKey,
  VOXEL_3D_TEMPLATES
} from "../src/utils/bead-voxel.js";

describe("src/utils/bead-voxel 3D 多层体素拼豆坐标工具", () => {
  it("makeBeadKey 与 parseBeadKey 兼容 2D (r,c) 与 3D (r,c,y)", () => {
    expect(makeBeadKey(3, 5, 0)).toBe("3,5");
    expect(makeBeadKey(3, 5, 2)).toBe("3,5,2");

    expect(parseBeadKey("3,5")).toEqual({ r: 3, c: 5, y: 0 });
    expect(parseBeadKey("3,5,2")).toEqual({ r: 3, c: 5, y: 2 });
    expect(parseBeadKey("bad")).toBeNull();
    expect(parseBeadKey("-1,2,0")).toBeNull();
  });

  it("getVoxelGridStats 正确统计总颗数、最高层数与是否立体堆叠", () => {
    const flat = { "1,1": "R", "1,2": "B" };
    expect(getVoxelGridStats(flat)).toEqual({ count: 2, maxLayer: 0, is3dStacked: false });

    const stacked = { "1,1": "R", "1,1,1": "Y", "1,1,3": "G" };
    expect(getVoxelGridStats(stacked)).toEqual({ count: 3, maxLayer: 3, is3dStacked: true });
  });

  it("内置 4 款 3D 立体底稿均包含多层结构且坐标合法", () => {
    expect(VOXEL_3D_TEMPLATES.length).toBe(4);
    for (const tpl of VOXEL_3D_TEMPLATES) {
      const grid = tpl.build(12);
      const stats = getVoxelGridStats(grid);
      expect(stats.count).toBeGreaterThan(5);
      expect(stats.is3dStacked).toBe(true);
      expect(stats.maxLayer).toBeGreaterThanOrEqual(2);
    }
  });
});
