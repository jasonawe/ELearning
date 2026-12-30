// 轻量级 Hash 路由工具：支持页面切换同步 URL、刷新保持当前页、浏览器前进/后退，并兼容 GitHub Pages 静态部署

export const VALID_STUDIO_MODES = ["pattern", "free", "photo", "3d", "atlas"];

export function buildHashFromUi(ui) {
  if (!ui || ui.page === "home") {
    return "#/";
  }
  if (ui.page === "my-world") {
    return "#/my-world";
  }
  if (ui.page === "gallery") {
    return "#/gallery";
  }
  if (ui.page === "bead-world") {
    const sid = ui.worldSceneId || "sz26_u1";
    return `#/world/${encodeURIComponent(sid)}`;
  }
  if (ui.page === "bead-studio") {
    const mode = VALID_STUDIO_MODES.includes(ui.studioMode) ? ui.studioMode : "pattern";
    const pat = ui.studioPatternId ? `?p=${encodeURIComponent(ui.studioPatternId)}` : "";
    return `#/studio/${mode}${pat}`;
  }
  if (ui.page === "unit" && ui.unitId) {
    const stage = ui.stage || "cards";
    return `#/unit/${encodeURIComponent(ui.unitId)}/${encodeURIComponent(stage)}`;
  }
  return "#/";
}

export function parseHashToRoute(hash, options = {}) {
  const {
    validUnitIds = null,
    validStageIds = ["cards", "phrases", "listen", "spell", "theatre", "bead"],
    validStudioModes = VALID_STUDIO_MODES,
    validPatternIds = null
  } = options;

  const raw = String(hash || "").replace(/^#/, "");
  const [pathPart, queryPart = ""] = raw.split("?");
  const segments = pathPart
    .split("/")
    .map((s) => decodeURIComponent(s.trim()))
    .filter(Boolean);

  if (segments.length === 0) {
    return { page: "home" };
  }

  const head = segments[0];
  if (head === "unit" && segments[1]) {
    const unitId = segments[1];
    if (validUnitIds && !validUnitIds.includes(unitId)) {
      return { page: "home" };
    }
    const rawStage = segments[2] || "cards";
    const stage = validStageIds.includes(rawStage) ? rawStage : "cards";
    return {
      page: "unit",
      unitId,
      stage
    };
  }

  if (head === "my-world") {
    return { page: "my-world" };
  }

  if (head === "gallery") {
    return { page: "gallery" };
  }

  if (head === "world") {
    return {
      page: "bead-world",
      worldSceneId: segments[1] || "sz26_u1"
    };
  }

  if (head === "studio") {
    const rawMode = segments[1] || "pattern";
    const studioMode = validStudioModes.includes(rawMode) ? rawMode : "pattern";
    const params = new URLSearchParams(queryPart);
    const p = params.get("p");
    const route = {
      page: "bead-studio",
      studioMode
    };
    if (p && (!validPatternIds || validPatternIds.includes(p))) {
      route.studioPatternId = p;
    }
    return route;
  }

  return { page: "home" };
}
