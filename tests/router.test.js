import { describe, expect, it } from "vitest";
import { buildHashFromUi, parseHashToRoute } from "../src/utils/router.js";

describe("src/utils/router Hash 路由序列化与解析", () => {
  it("buildHashFromUi 正确生成首页、单元关卡与拼豆工坊 Hash", () => {
    expect(buildHashFromUi({ page: "home" })).toBe("#/");
    expect(buildHashFromUi({ page: "my-world" })).toBe("#/my-world");
    expect(buildHashFromUi({ page: "gallery" })).toBe("#/gallery");
    expect(buildHashFromUi({ page: "unit", unitId: "u1", stage: "listen" })).toBe("#/unit/u1/listen");
    expect(
      buildHashFromUi({ page: "bead-studio", studioMode: "3d", studioPatternId: "bunny" })
    ).toBe("#/studio/3d?p=bunny");
    expect(buildHashFromUi({ page: "bead-studio", studioMode: "invalid" })).toBe("#/studio/pattern");
  });

  it("parseHashToRoute 正确解析合法路径并对非法路径安全回退", () => {
    const opts = {
      validUnitIds: ["u1", "u2"],
      validPatternIds: ["bunny", "kite"]
    };

    expect(parseHashToRoute("", opts)).toEqual({ page: "home" });
    expect(parseHashToRoute("#/", opts)).toEqual({ page: "home" });
    expect(parseHashToRoute("#/my-world", opts)).toEqual({ page: "my-world" });
    expect(parseHashToRoute("#/gallery", opts)).toEqual({ page: "gallery" });
    expect(parseHashToRoute("#/unit/u2/spell", opts)).toEqual({
      page: "unit",
      unitId: "u2",
      stage: "spell"
    });
    expect(parseHashToRoute("#/unit/u1/unknown", opts)).toEqual({
      page: "unit",
      unitId: "u1",
      stage: "cards"
    });
    expect(parseHashToRoute("#/unit/not-exist/cards", opts)).toEqual({ page: "home" });
    expect(parseHashToRoute("#/studio/photo?p=bunny", opts)).toEqual({
      page: "bead-studio",
      studioMode: "photo",
      studioPatternId: "bunny"
    });
    expect(parseHashToRoute("#/studio/3d?p=nope", opts)).toEqual({
      page: "bead-studio",
      studioMode: "3d"
    });
    expect(parseHashToRoute("#/random/path", opts)).toEqual({ page: "home" });
  });
});
