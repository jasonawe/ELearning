import { BEAD_PALETTE } from "../data/palette.js";
import { BEAD_PATTERNS } from "../data/patterns.js";
import { CHARM_STYLES } from "../data/progression.js";
import { store } from "../store/index.js";
import { escapeHtml } from "../utils/dom.js";

export function renderMiniPatternHtml(patternId, placedMap, isIroned, customGrid) {
  let html = `<div class="mini-pattern ${isIroned ? "ironed" : ""}">`;
  const pattern = patternId ? BEAD_PATTERNS[patternId] : null;
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const key = `${r},${c}`;
      let code = ".";
      let isPlaced = false;
      if (customGrid) {
        code = customGrid[key] || ".";
        isPlaced = code !== ".";
      } else if (placedMap && placedMap[key]) {
        code = placedMap[key];
        isPlaced = true;
      } else if (isIroned && pattern) {
        code = pattern.grid[r][c];
        isPlaced = code !== ".";
      }
      const paletteItem = BEAD_PALETTE[code];
      if (paletteItem && isPlaced) {
        html += `<span class="mini-px placed-px" style="background:${paletteItem.hex}"></span>`;
      } else if (pattern && pattern.grid[r][c] !== ".") {
        const ghostColor = BEAD_PALETTE[pattern.grid[r][c]];
        html += `<span class="mini-px ghost-px" style="background:${ghostColor ? ghostColor.hex : "#ccc"}"></span>`;
      } else {
        html += `<span class="mini-px"></span>`;
      }
    }
  }
  html += `</div>`;
  return html;
}

export function buildHero3dShowcaseHtml(patternId) {
  const ui = store.getUi();
  const pat = BEAD_PATTERNS[patternId] || BEAD_PATTERNS.bunny;
  const charm = CHARM_STYLES[ui.charmIdx % CHARM_STYLES.length];
  let cells = "";
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const code = pat.grid[r][c];
      const info = code !== "." ? BEAD_PALETTE[code] : null;
      if (info) {
        cells += `
          <div class="cell-3d">
            <div class="bead-3d-stack">
              <div class="bead-3d-layer l0" style="background:${info.hex}"></div>
              <div class="bead-3d-layer l1" style="background:${info.hex}"></div>
              <div class="bead-3d-layer l2" style="background:${info.hex}"></div>
              <div class="bead-3d-layer l3" style="background:${info.hex}"></div>
              <div class="bead-3d-layer l4" style="background:${info.hex}; color:${info.hex}"></div>
            </div>
          </div>
        `;
      } else {
        cells += `<div class="cell-3d"></div>`;
      }
    }
  }
  return `
    <div class="hero-3d-stage ${ui.heroNightGlow ? "night-glow" : ""}" id="hero-3d-stage" title="拖动可 360° 旋转看立体拼豆">
      <div class="stage-3d-badge">${pat.ssr ? "🌟 SSR 萌系限定 · " : "🧊 3D 挂件 · "}${pat.emoji} ${pat.name}</div>
      <div class="board-3d-pivot is-ironed ${ui.autoSpin3d ? "auto-spin" : ""}" id="hero-3d-pivot"
           style="transform: rotateX(${ui.rotX}deg) rotateY(${ui.rotY}deg);">
        <div class="keychain-3d-ring"></div>
        <div class="charm-top-icon">${charm}</div>
        <div class="grid-3d">${cells}</div>
      </div>
      <div class="hero-3d-toolbar">
        <button class="glass-mini-btn" id="btn-hero-next-pat">🎲 换挂件</button>
        <button class="glass-mini-btn" id="btn-hero-charm">${charm} 换挂扣</button>
        <button class="glass-mini-btn" id="btn-hero-glow">${ui.heroNightGlow ? "☀️ 开灯" : "🌙 夜光"}</button>
      </div>
    </div>
  `;
}

export function build3dBoardHtml(placedMap, isIroned, titleText, options = {}) {
  const ui = store.getUi();
  const size = options.size || 9;
  const charm = options.charm || "";
  const nightGlow = Boolean(options.nightGlow);
  let cells3d = "";
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const key = `${r},${c}`;
      const code = placedMap[key];
      const colorInfo = code ? BEAD_PALETTE[code] : null;
      if (colorInfo) {
        const hex = colorInfo.hex;
        cells3d += `
          <div class="cell-3d">
            <div class="bead-3d-stack">
              <div class="bead-3d-layer l0" style="background:${hex}"></div>
              <div class="bead-3d-layer l1" style="background:${hex}"></div>
              <div class="bead-3d-layer l2" style="background:${hex}"></div>
              <div class="bead-3d-layer l3" style="background:${hex}"></div>
              <div class="bead-3d-layer l4" style="background:${hex}; color:${hex}"></div>
            </div>
          </div>
        `;
      } else {
        cells3d += `<div class="cell-3d">${isIroned ? "" : `<span class="peg-pin-3d"></span>`}</div>`;
      }
    }
  }

  return `
    <div class="scene-3d-stage ${nightGlow ? "night-glow" : ""} ${size > 9 ? "size-12" : ""}" id="scene-3d-stage">
      <div class="stage-3d-badge">🧊 拖动可 360° 旋转看立体厚度 · ${escapeHtml(titleText)}</div>
      <div class="board-3d-pivot ${isIroned ? "is-ironed" : ""} ${ui.autoSpin3d ? "auto-spin" : ""}"
           id="board-3d-pivot"
           style="transform: rotateX(${ui.rotX}deg) rotateY(${ui.rotY}deg);">
        <div class="board-3d-base"></div>
        <div class="keychain-3d-ring"></div>
        ${charm ? `<div class="charm-top-icon">${charm}</div>` : ""}
        <div class="grid-3d" style="grid-template-columns: repeat(${size}, 1fr); grid-template-rows: repeat(${size}, 1fr);">${cells3d}</div>
      </div>
      <div class="controls-3d-bar">
        <button class="btn btn-ghost btn-sm" id="btn-3d-spin">${ui.autoSpin3d ? "⏸️ 暂停自动旋转" : "🔄 开启自动旋转"}</button>
        <button class="btn btn-ghost btn-sm" id="btn-3d-reset">🎯 重置视角</button>
      </div>
    </div>
  `;
}

export function bind3dStageEvents(container, scope) {
  const ui = store.getUi();
  const stage = container.querySelector("#scene-3d-stage");
  const pivot = container.querySelector("#board-3d-pivot");
  if (!stage || !pivot) return;

  const listenerOpts = scope ? { signal: scope.signal } : undefined;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  const onDown = (clientX, clientY) => {
    dragging = true;
    lastX = clientX;
    lastY = clientY;
    if (ui.autoSpin3d) {
      ui.autoSpin3d = false;
      pivot.classList.remove("auto-spin");
      const spinBtn = container.querySelector("#btn-3d-spin");
      if (spinBtn) spinBtn.textContent = "🔄 开启自动旋转";
    }
  };

  const onMove = (clientX, clientY) => {
    if (!dragging) return;
    const dx = clientX - lastX;
    const dy = clientY - lastY;
    lastX = clientX;
    lastY = clientY;
    ui.rotY += dx * 0.75;
    ui.rotX = Math.max(-75, Math.min(75, ui.rotX - dy * 0.75));
    pivot.style.transform = `rotateX(${ui.rotX.toFixed(1)}deg) rotateY(${ui.rotY.toFixed(1)}deg)`;
  };

  stage.addEventListener("mousedown", (e) => {
    if (e.target.closest("button")) return;
    onDown(e.clientX, e.clientY);
  });
  window.addEventListener("mousemove", (e) => onMove(e.clientX, e.clientY), listenerOpts);
  window.addEventListener("mouseup", () => {
    dragging = false;
  }, listenerOpts);

  stage.addEventListener(
    "touchstart",
    (e) => {
      if (e.target.closest("button") || !e.touches[0]) return;
      onDown(e.touches[0].clientX, e.touches[0].clientY);
    },
    { passive: true }
  );
  stage.addEventListener(
    "touchmove",
    (e) => {
      if (!dragging || !e.touches[0]) return;
      onMove(e.touches[0].clientX, e.touches[0].clientY);
    },
    { passive: true }
  );
  stage.addEventListener("touchend", () => {
    dragging = false;
  });

  const spinBtn = container.querySelector("#btn-3d-spin");
  if (spinBtn) {
    spinBtn.addEventListener("click", () => {
      ui.autoSpin3d = !ui.autoSpin3d;
      pivot.classList.toggle("auto-spin", ui.autoSpin3d);
      if (!ui.autoSpin3d) {
        pivot.style.transform = `rotateX(${ui.rotX}deg) rotateY(${ui.rotY}deg)`;
      }
      spinBtn.textContent = ui.autoSpin3d ? "⏸️ 暂停自动旋转" : "🔄 开启自动旋转";
    });
  }

  const resetBtn = container.querySelector("#btn-3d-reset");
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      ui.rotX = 28;
      ui.rotY = -24;
      ui.autoSpin3d = false;
      pivot.classList.remove("auto-spin");
      pivot.style.transform = `rotateX(${ui.rotX}deg) rotateY(${ui.rotY}deg)`;
      if (spinBtn) spinBtn.textContent = "🔄 开启自动旋转";
    });
  }
}
