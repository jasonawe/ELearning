import { BEAD_PATTERNS } from "../data/patterns.js";
import { CHARM_STYLES } from "../data/progression.js";
import { store } from "../store/index.js";
import { escapeHtml } from "../utils/dom.js";
import { getBeadInfo } from "../utils/image-to-bead.js";

export function renderMiniPatternHtml(patternId, placedMap, isIroned, customGrid, size = 9) {
  let html = `<div class="mini-pattern ${isIroned ? "ironed" : ""}" style="grid-template-columns: repeat(${size}, 1fr); grid-template-rows: repeat(${size}, 1fr);">`;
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
      <div class="board-3d-pivot is-ironed has-custom-clasp ${ui.autoSpin3d ? "auto-spin" : ""}" id="hero-3d-pivot"
           style="transform: scale(${(ui.zoom3d || 1).toFixed(2)}) rotateX(${ui.rotX}deg) rotateY(${ui.rotY}deg);">
        ${renderCharmClaspSvg(charm)}
        <div class="grid-3d">${cells}</div>
      </div>
      <div class="hero-3d-toolbar">
        <button class="glass-mini-btn" id="btn-hero-next-pat">🎲 换挂件</button>
        <button class="glass-mini-btn" id="btn-hero-charm">${charm.icon} ${charm.name}</button>
        <button class="glass-mini-btn" id="btn-hero-glow">${ui.heroNightGlow ? "☀️ 开灯" : "🌙 夜光"}</button>
        <button class="glass-mini-btn" id="btn-hero-fullscreen-3d" title="全屏放大并手势旋转缩放">⛶ 全屏放大</button>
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
      const colorInfo = code ? getBeadInfo(code) : null;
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
      <div class="stage-3d-badge">🧊 拖动360°旋转 · 滚轮/双指缩放 · ${escapeHtml(titleText)}</div>
      <div class="board-3d-pivot ${isIroned ? "is-ironed" : ""} ${charm ? "has-custom-clasp" : ""} ${ui.autoSpin3d ? "auto-spin" : ""}"
           id="board-3d-pivot"
           style="transform: scale(${(ui.zoom3d || 1).toFixed(2)}) rotateX(${ui.rotX}deg) rotateY(${ui.rotY}deg);">
        <div class="board-3d-base"></div>
        ${charm ? renderCharmClaspSvg(charm) : `<div class="keychain-3d-ring"></div>`}
        <div class="grid-3d" style="grid-template-columns: repeat(${size}, 1fr); grid-template-rows: repeat(${size}, 1fr);">${cells3d}</div>
      </div>
      <div class="controls-3d-bar">
        <button class="btn btn-ghost btn-sm" id="btn-3d-zoom-in">🔍 放大</button>
        <button class="btn btn-ghost btn-sm" id="btn-3d-zoom-out">🔎 缩小</button>
        <button class="btn btn-ghost btn-sm" id="btn-3d-spin">${ui.autoSpin3d ? "⏸️ 暂停旋转" : "🔄 自动旋转"}</button>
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
  let pinchStartDist = 0;
  let pinchStartZoom = ui.zoom3d || 1;

  const applyTransform = () => {
    const z = (ui.zoom3d || 1).toFixed(2);
    pivot.style.transform = `scale(${z}) rotateX(${ui.rotX.toFixed(1)}deg) rotateY(${ui.rotY.toFixed(1)}deg)`;
  };

  const pauseAutoSpin = () => {
    if (ui.autoSpin3d) {
      ui.autoSpin3d = false;
      pivot.classList.remove("auto-spin");
      const spinBtn = container.querySelector("#btn-3d-spin");
      if (spinBtn) spinBtn.textContent = "🔄 自动旋转";
    }
  };

  const setZoom = (nextZoom) => {
    pauseAutoSpin();
    ui.zoom3d = Math.max(0.6, Math.min(2.2, nextZoom));
    applyTransform();
  };

  const onDown = (clientX, clientY) => {
    dragging = true;
    lastX = clientX;
    lastY = clientY;
    pauseAutoSpin();
  };

  const onMove = (clientX, clientY) => {
    if (!dragging) return;
    const dx = clientX - lastX;
    const dy = clientY - lastY;
    lastX = clientX;
    lastY = clientY;
    ui.rotY += dx * 0.75;
    ui.rotX = Math.max(-75, Math.min(75, ui.rotX - dy * 0.75));
    applyTransform();
  };

  stage.addEventListener("mousedown", (e) => {
    if (e.target.closest("button")) return;
    onDown(e.clientX, e.clientY);
  });
  window.addEventListener("mousemove", (e) => onMove(e.clientX, e.clientY), listenerOpts);
  window.addEventListener("mouseup", () => {
    dragging = false;
  }, listenerOpts);

  // 鼠标滚轮缩放
  stage.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.12 : -0.12;
      setZoom((ui.zoom3d || 1) + delta);
    },
    { passive: false }
  );

  // 单指旋转 + 双指捏合缩放
  const getTouchDist = (t1, t2) => Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);

  stage.addEventListener(
    "touchstart",
    (e) => {
      if (e.target.closest("button")) return;
      if (e.touches.length === 2) {
        dragging = false;
        pinchStartDist = getTouchDist(e.touches[0], e.touches[1]);
        pinchStartZoom = ui.zoom3d || 1;
        pauseAutoSpin();
      } else if (e.touches[0]) {
        onDown(e.touches[0].clientX, e.touches[0].clientY);
      }
    },
    { passive: true }
  );
  stage.addEventListener(
    "touchmove",
    (e) => {
      if (e.touches.length === 2 && pinchStartDist > 0) {
        e.preventDefault();
        const dist = getTouchDist(e.touches[0], e.touches[1]);
        setZoom(pinchStartZoom * (dist / pinchStartDist));
      } else if (dragging && e.touches[0]) {
        onMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    },
    { passive: false }
  );
  stage.addEventListener("touchend", () => {
    dragging = false;
    pinchStartDist = 0;
  });

  container.querySelector("#btn-3d-zoom-in")?.addEventListener("click", () => {
    setZoom((ui.zoom3d || 1) + 0.2);
  });
  container.querySelector("#btn-3d-zoom-out")?.addEventListener("click", () => {
    setZoom((ui.zoom3d || 1) - 0.2);
  });

  const spinBtn = container.querySelector("#btn-3d-spin");
  if (spinBtn) {
    spinBtn.addEventListener("click", () => {
      ui.autoSpin3d = !ui.autoSpin3d;
      pivot.classList.toggle("auto-spin", ui.autoSpin3d);
      if (!ui.autoSpin3d) applyTransform();
      spinBtn.textContent = ui.autoSpin3d ? "⏸️ 暂停旋转" : "🔄 自动旋转";
    });
  }

  const resetBtn = container.querySelector("#btn-3d-reset");
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      ui.rotX = 28;
      ui.rotY = -24;
      ui.zoom3d = 1;
      ui.autoSpin3d = false;
      pivot.classList.remove("auto-spin");
      applyTransform();
      if (spinBtn) spinBtn.textContent = "🔄 自动旋转";
    });
  }
}
