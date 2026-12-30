import { BEAD_PATTERNS } from "../data/patterns.js";
import { BEAD_SHAPES, CHARM_STYLES, STAGE_3D_BACKGROUNDS } from "../data/progression.js";
import { store } from "../store/index.js";
import { playSfx } from "../services/audio.js";
import { mountThreeBeadViewer } from "../services/three-bead-viewer.js";
import { escapeHtml, showToast } from "../utils/dom.js";
import { getBeadInfo } from "../utils/image-to-bead.js";

let lastHero3dConfig = null;
let lastBoard3dConfig = null;
const activeViewers = new WeakMap();

export function renderMiniPatternHtml(patternId, placedMap, isIroned, customGrid, size = 9) {
  const gapStyle = size >= 24 ? "gap:0;" : size >= 16 ? "gap:0.5px;" : "";
  let html = `<div class="mini-pattern ${isIroned ? "ironed" : ""}" style="grid-template-columns: repeat(${size}, 1fr); grid-template-rows: repeat(${size}, 1fr); ${gapStyle}">`;
  const pattern = patternId ? BEAD_PATTERNS[patternId] : null;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const key = `${r},${c}`;
      let code = ".";
      let isPlaced = false;
      if (customGrid) {
        code = customGrid[key] || ".";
        isPlaced = code !== ".";
      } else if (placedMap && placedMap[key]) {
        code = placedMap[key];
        isPlaced = true;
      } else if (isIroned && pattern && pattern.grid[r] && pattern.grid[r][c]) {
        code = pattern.grid[r][c];
        isPlaced = code !== ".";
      }
      const paletteItem = getBeadInfo(code);
      if (paletteItem && isPlaced) {
        html += `<span class="mini-px placed-px" style="background:${paletteItem.hex}"></span>`;
      } else if (pattern && pattern.grid[r] && pattern.grid[r][c] && pattern.grid[r][c] !== ".") {
        const ghostColor = getBeadInfo(pattern.grid[r][c]);
        html += `<span class="mini-px ghost-px" style="background:${ghostColor ? ghostColor.hex : "#ccc"}"></span>`;
      } else {
        html += `<span class="mini-px"></span>`;
      }
    }
  }
  html += `</div>`;
  return html;
}

function renderCharmClaspSvg(charmObj) {
  const id = typeof charmObj === "string" ? "ring" : charmObj?.id || "ring";
  const color = typeof charmObj === "string" ? "#F4B400" : charmObj?.color || "#F4B400";

  const shapes = {
    ring: `<circle cx="32" cy="32" r="21" fill="none" stroke="${color}" stroke-width="8"/>
           <circle cx="32" cy="32" r="21" fill="none" stroke="rgba(255,255,255,0.6)" stroke-width="2.5" stroke-dasharray="18 50"/>`,
    star: `<polygon points="32,6 39.5,22 57,24.2 44,36.5 47.4,54 32,45.5 16.6,54 20,36.5 7,24.2 24.5,22" fill="none" stroke="${color}" stroke-width="6.5" stroke-linejoin="round"/>
           <polygon points="32,12 37.5,24 50,25.6 40.8,34.4 43.2,47 32,40.8 20.8,47 23.2,34.4 14,25.6 26.5,24" fill="rgba(255,255,255,0.28)"/>`,
    heart: `<path d="M32 54 C14 42 7 31 7 21 C7 13 13.5 8 20.5 8 C25.5 8 29.6 10.8 32 15 C34.4 10.8 38.5 8 43.5 8 C50.5 8 57 13 57 21 C57 31 50 42 32 54 Z" fill="none" stroke="${color}" stroke-width="7" stroke-linejoin="round"/>`,
    flower: `<g fill="none" stroke="${color}" stroke-width="5.5">
               <circle cx="32" cy="15" r="9"/><circle cx="48" cy="26" r="9"/><circle cx="42" cy="45" r="9"/>
               <circle cx="22" cy="45" r="9"/><circle cx="16" cy="26" r="9"/>
             </g>
             <circle cx="32" cy="31" r="7" fill="#FFF7DF" stroke="${color}" stroke-width="3.5"/>`,
    diamond: `<polygon points="32,5 56,32 32,59 8,32" fill="none" stroke="${color}" stroke-width="7" stroke-linejoin="round"/>
              <polygon points="32,14 47,32 32,50 17,32" fill="rgba(255,255,255,0.28)"/>`,
    cat: `<path d="M15 26 L13 9 L26 18 A19 19 0 0 1 38 18 L51 9 L49 26 A20 20 0 1 1 15 26 Z" fill="none" stroke="${color}" stroke-width="6.5" stroke-linejoin="round"/>`
  };

  return `
    <div class="keychain-3d-clasp" title="${escapeHtml(charmObj?.name || "挂扣")}">
      <svg viewBox="0 0 64 64" class="clasp-svg" aria-hidden="true">
        ${shapes[id] || shapes.ring}
      </svg>
    </div>
  `;
}

export function get3dBgPreset(bgId, fallbackDark = false) {
  if (fallbackDark) {
    return STAGE_3D_BACKGROUNDS.find((b) => b.id === "aurora") || STAGE_3D_BACKGROUNDS[0];
  }
  return STAGE_3D_BACKGROUNDS.find((b) => b.id === bgId) || STAGE_3D_BACKGROUNDS[0];
}

export function buildHero3dShowcaseHtml(showcaseOrPatId) {
  const ui = store.getUi();
  const charm = CHARM_STYLES[ui.charmIdx % CHARM_STYLES.length];
  const bgPreset = get3dBgPreset(ui.hero3dBg || "aurora");
  const isNight = Boolean(bgPreset.isDark);

  let placedMap = {};
  let cols = 9;
  let rows = 9;
  let badgeText = "";

  if (showcaseOrPatId && typeof showcaseOrPatId === "object") {
    placedMap = showcaseOrPatId.placedMap || {};
    cols = showcaseOrPatId.size || 9;
    rows = showcaseOrPatId.size || 9;
    badgeText = showcaseOrPatId.badge || showcaseOrPatId.title || "🧊 3D 拼豆作品";
  } else {
    const pat = BEAD_PATTERNS[showcaseOrPatId] || BEAD_PATTERNS.bunny;
    pat.grid.forEach((row, r) => {
      for (let c = 0; c < row.length; c++) {
        if (row[c] !== ".") placedMap[`${r},${c}`] = row[c];
      }
    });
    cols = pat.grid[0]?.length || 9;
    rows = pat.grid.length || 9;
    badgeText = `${pat.ssr ? "✨ 示例 Demo · " : "🧊 Three.js 3D · "}${pat.emoji} ${pat.name}`;
  }

  lastHero3dConfig = {
    placedMap,
    cols,
    rows,
    isIroned: true,
    charm,
    nightGlow: isNight,
    autoSpin: Boolean(ui.autoSpin3d)
  };
  return `
    <div class="hero-3d-stage ${isNight ? "night-glow" : ""}" id="hero-3d-stage" style="background:${bgPreset.cssBg};" title="拖动可 360° 旋转 · 滚轮缩放">
      <div class="stage-3d-badge">${escapeHtml(badgeText)}</div>
      <div class="three-mount-box" id="three-hero-mount"></div>
      <div class="hero-3d-toolbar">
        <button class="glass-mini-btn" id="btn-hero-next-pat">🎲 换展品</button>
        <button class="glass-mini-btn" id="btn-hero-charm">${charm.icon} ${charm.name}</button>
        <button class="glass-mini-btn" id="btn-hero-glow">${bgPreset.icon} ${bgPreset.name}</button>
        <button class="glass-mini-btn" id="btn-hero-fullscreen-3d" title="全屏放大并手势旋转缩放">⛶ 全屏放大</button>
      </div>
    </div>
  `;
}

export function mountHero3dShowcase(container, scope) {
  const mountEl = container?.querySelector("#three-hero-mount");
  if (!mountEl || !lastHero3dConfig) return null;
  const viewer = mountThreeBeadViewer(mountEl, lastHero3dConfig);
  if (viewer && scope?.onCleanup) {
    scope.onCleanup(() => viewer.dispose());
  }
  return viewer;
}

export function build3dBoardHtml(placedMap, isIroned, titleText, options = {}) {
  const ui = store.getUi();
  const cols = options.cols || options.size || 9;
  const rows = options.rows || options.size || 9;
  const charm = options.charm || "";
  const bgPreset = get3dBgPreset(options.bgId || ui.studio3dBg, Boolean(options.nightGlow && !options.bgId));
  const nightGlow = Boolean(bgPreset.isDark || options.nightGlow);

  lastBoard3dConfig = {
    placedMap,
    cols,
    rows,
    isIroned: Boolean(isIroned),
    charm,
    nightGlow,
    autoSpin: options.autoSpin !== undefined ? Boolean(options.autoSpin) : Boolean(ui.autoSpin3d),
    interactive: Boolean(options.interactive),
    activeColor: options.activeColor || "R",
    tool: options.tool || "brush",
    guideMap: options.guideMap || null,
    onCellAction: options.onCellAction || null
  };

  const badgeHint = options.interactive
    ? `🧊 3D 交互拼豆 · 左键点钉放豆 · 右键擦豆 · 拖动旋转 · ${escapeHtml(titleText)}`
    : `🧊 3D 物理渲染 · 拖动旋转 · 滚轮缩放 · ${escapeHtml(titleText)}`;

  const curShapeId = store.getState().beadShape || "round";
  const curBeadShape = BEAD_SHAPES.find((s) => s.id === curShapeId) || BEAD_SHAPES[0];

  return `
    <div class="scene-3d-stage ${nightGlow ? "night-glow" : ""}" id="scene-3d-stage" style="background:${bgPreset.cssBg};">
      <div class="stage-3d-badge">${badgeHint}</div>
      <div class="three-mount-box three-mount-main" id="three-board-mount"></div>
      <div class="controls-3d-bar">
        <button class="btn btn-ghost btn-sm" id="btn-3d-bead-shape" title="切换拼豆形状：圆豆 / 方豆 / 星豆 / 爱豆">${curBeadShape.icon} ${escapeHtml(curBeadShape.name)}</button>
        <button class="btn btn-ghost btn-sm" id="btn-3d-zoom-in">🔍 放大</button>
        <button class="btn btn-ghost btn-sm" id="btn-3d-zoom-out">🔎 缩小</button>
        <button class="btn btn-ghost btn-sm" id="btn-3d-spin">${lastBoard3dConfig.autoSpin ? "⏸️ 暂停旋转" : "🔄 自动旋转"}</button>
        <button class="btn btn-ghost btn-sm" id="btn-3d-reset">🎯 重置视角</button>
      </div>
    </div>
  `;
}

export function bind3dStageEvents(container, scope) {
  const ui = store.getUi();
  const mountEl = container?.querySelector("#three-board-mount");
  if (!mountEl || !lastBoard3dConfig) return;

  const prev = activeViewers.get(container);
  if (prev) {
    prev.dispose();
    activeViewers.delete(container);
  }

  const viewer = mountThreeBeadViewer(mountEl, lastBoard3dConfig);
  if (!viewer) return;
  activeViewers.set(container, viewer);
  if (scope?.onCleanup) {
    scope.onCleanup(() => {
      viewer.dispose();
      activeViewers.delete(container);
    });
  }

  container.querySelector("#btn-3d-bead-shape")?.addEventListener("click", () => {
    playSfx("pop");
    const next = store.actions.cycleBeadShape();
    showToast(`${next.icon} 已切换拼豆造型：${next.name}！`);
  });
  container.querySelector("#btn-3d-zoom-in")?.addEventListener("click", () => viewer.zoomBy(0.82));
  container.querySelector("#btn-3d-zoom-out")?.addEventListener("click", () => viewer.zoomBy(1.22));

  const spinBtn = container.querySelector("#btn-3d-spin");
  if (spinBtn) {
    spinBtn.addEventListener("click", () => {
      ui.autoSpin3d = !ui.autoSpin3d;
      viewer.setAutoSpin(ui.autoSpin3d);
      spinBtn.textContent = ui.autoSpin3d ? "⏸️ 暂停旋转" : "🔄 自动旋转";
    });
  }

  container.querySelector("#btn-3d-reset")?.addEventListener("click", () => {
    ui.autoSpin3d = false;
    viewer.resetView();
    if (spinBtn) spinBtn.textContent = "🔄 自动旋转";
  });

  return viewer;
}
