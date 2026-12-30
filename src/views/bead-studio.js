import { BEAD_PALETTE } from "../data/palette.js";
import { BEAD_PATTERNS } from "../data/patterns.js";
import { BEAD_MISSIONS, CHARM_STYLES, STAGE_3D_BACKGROUNDS } from "../data/progression.js";
import { store } from "../store/index.js";
import { countClearedUnits, getCurrentBook, getPatternUnlockInfo, getUnitBoard } from "../store/selectors.js";
import { playSfx, speak } from "../services/audio.js";
import { burstBeadParticles } from "../services/fx-canvas.js";
import {
  applyBeadStroke,
  createHistory,
  exportBeadBlueprintPng,
  exportBeadCardPng,
  floodFillGrid,
  importPatternToGrid
} from "../utils/bead-canvas.js";
import {
  computeBeadBom,
  convertImageFileToBeadGrid,
  excludeAndRemapColor,
  FULL_PHOTO_PALETTE,
  getBeadInfo,
  loadImageFile,
  mergeNoiseBeads,
  pixelateImageElement,
  pixelateImagePro,
  removeBackgroundFloodFill
} from "../utils/image-to-bead.js";
import { escapeHtml, showToast } from "../utils/dom.js";
import { getPatternRequiredCells } from "../utils/helpers.js";
import { bind3dStageEvents, build3dBoardHtml, renderMiniPatternHtml } from "./bead-3d.js";
import { renderFull3dWorkshop } from "./bead-workshop-3d.js";

const studioHistory = createHistory({});
let lastUploadedPhoto = null; // { img, previewUrl }
const photoState = {
  img: null,
  previewUrl: "",
  granularity: 36,
  similarity: 28,
  mode: "dominant", // "dominant" | "average"
  autoRemoveBg: true,
  showMard: true,
  excludedCodes: [],
  grid: {},
  cols: 36,
  rows: 36
};

function recomputePhotoGrid() {
  if (!photoState.img) return;
  const res = pixelateImagePro(photoState.img, {
    granularity: photoState.granularity,
    mode: photoState.mode,
    similarity: photoState.similarity,
    autoRemoveBg: photoState.autoRemoveBg,
    excludedCodes: photoState.excludedCodes,
    useFullPalette: true
  });
  photoState.grid = res.grid;
  photoState.cols = res.cols;
  photoState.rows = res.rows;
}

function drawPhotoCanvas(canvas) {
  if (!canvas || !photoState.img) return;
  const { grid, cols, rows, showMard } = photoState;
  const maxDim = Math.max(cols, rows);
  const cellPx = Math.max(14, Math.min(24, Math.floor(660 / maxDim)));
  canvas.width = cols * cellPx;
  canvas.height = rows * cellPx;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = "#F8FAFC";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cellPx;
      const y = r * cellPx;
      const code = grid[`${r},${c}`];
      const info = code ? getBeadInfo(code) : null;

      if (info) {
        ctx.fillStyle = info.hex;
        ctx.fillRect(x, y, cellPx, cellPx);

        if (showMard && cellPx >= 16) {
          const hex = info.hex.replace("#", "");
          const n = parseInt(hex, 16);
          const lum = ((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114;
          ctx.fillStyle = lum < 145 ? "#FFFFFF" : "#1E293B";
          ctx.font = `bold ${cellPx >= 20 ? 9 : 7}px system-ui, sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(info.mard || code, x + cellPx / 2, y + cellPx / 2);
        }
      } else {
        ctx.fillStyle = (r + c) % 2 === 0 ? "#F8FAFC" : "#F1F5F9";
        ctx.fillRect(x, y, cellPx, cellPx);
      }

      ctx.strokeStyle = "rgba(148,163,184,0.35)";
      ctx.lineWidth = 0.7;
      ctx.strokeRect(x, y, cellPx, cellPx);
    }
  }

  ctx.strokeStyle = "rgba(51,65,85,0.55)";
  ctx.lineWidth = 1.4;
  for (let c = 0; c <= cols; c += 5) {
    ctx.beginPath();
    ctx.moveTo(c * cellPx, 0);
    ctx.lineTo(c * cellPx, canvas.height);
    ctx.stroke();
  }
  for (let r = 0; r <= rows; r += 5) {
    ctx.beginPath();
    ctx.moveTo(0, r * cellPx);
    ctx.lineTo(canvas.width, r * cellPx);
    ctx.stroke();
  }
}

export function openBeadStudio({
  patternId = null,
  mode = null,
  edit3d = null,
  readonly = null,
  readonlyItem = null,
  returnPage = null
} = {}) {
  const ui = store.getUi();
  const nextReturn = returnPage || (ui.page === "bead-studio" ? ui.studioReturnPage : ui.page);
  const nextMode = mode || ui.studioMode || "3d";
  const nextPatId = patternId || ui.studioPatternId || "bunny";
  const isReadonly = readonly !== null ? Boolean(readonly) : edit3d === false;
  const nextEdit3d = isReadonly
    ? false
    : edit3d !== null
    ? Boolean(edit3d)
    : nextMode === "3d";
  store.setUi(
    {
      page: "bead-studio",
      studioReturnPage: nextReturn,
      studioPatternId: nextPatId,
      studioMode: nextMode,
      studio3dEdit: nextEdit3d,
      studio3dReadonly: isReadonly,
      studioReadonlyItem: isReadonly ? readonlyItem : null
    },
    "view"
  );
}

function findUnitIdForPattern(patternId) {
  const book = getCurrentBook(store.getState());
  const found = book.units.find((u) => u.patternId === patternId);
  return found ? found.id : `studio_${patternId}`;
}

function applyStudioBoardZoom(scalePct) {
  const clamped = Math.max(50, Math.min(320, Math.round(scalePct)));
  const ui = store.getUi();
  ui.studioBoardScale = clamped;
  const valEl = document.getElementById("studio-scale-val");
  if (valEl) valEl.textContent = `${clamped}%`;
  const dockVal = document.getElementById("studio-zoom-val");
  if (dockVal) dockVal.textContent = `${clamped}%`;
  const slider = document.getElementById("studio-board-scale");
  if (slider) slider.value = String(clamped);

  const basePx = Math.min(window.innerHeight * 0.74, 680);
  const frame = document.getElementById("studio-board-frame");
  if (frame) {
    const px = Math.round(basePx * (clamped / 100));
    frame.style.width = `${px}px`;
    frame.style.height = `${px}px`;
  }
  const proCanvas = document.getElementById("photo-pro-canvas");
  if (proCanvas && proCanvas.width > 0 && proCanvas.height > 0) {
    const fitRatio = Math.min(basePx / proCanvas.width, basePx / proCanvas.height);
    const w = Math.round(proCanvas.width * fitRatio * (clamped / 100));
    const h = Math.round(proCanvas.height * fitRatio * (clamped / 100));
    proCanvas.style.width = `${w}px`;
    proCanvas.style.height = `${h}px`;
  }
}

export function renderBeadStudio(main, scope) {
  const uiEarly = store.getUi();
  if (uiEarly.studioFull3d !== false && uiEarly.studioMode === "3d" && !uiEarly.studio3dReadonly) {
    renderFull3dWorkshop(main, scope, {
      onExit() {
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
        store.setUi({ page: uiEarly.studioReturnPage || "home" }, "view");
      },
      onSwitchClassic() {
        store.setUi({ studioFull3d: false }, "view");
        showToast("📋 已切换至经典分栏工坊（含 2D 画板、照片转图纸与图鉴），右上角可随时切回全 3D！");
      }
    });
    return;
  }

  // 保留左侧图鉴、右侧工具栏、用豆清单及放大后主画布的滚动位置，防止点击按钮跳回顶部/左上角
  const prevInspectorScroll = main.querySelector(".studio-inspector")?.scrollTop || 0;
  const prevSidebarScroll = main.querySelector(".studio-pat-list")?.scrollTop || 0;
  const prevBomScroll = main.querySelector(".bom-list")?.scrollTop || 0;
  const prevStageEl = main.querySelector(".studio-stage-center");
  const prevStageScrollLeft = prevStageEl?.scrollLeft || 0;
  const prevStageScrollTop = prevStageEl?.scrollTop || 0;

  const state = store.getState();
  const ui = store.getUi();
  const patternIds = Object.keys(BEAD_PATTERNS);
  const activePatId = BEAD_PATTERNS[ui.studioPatternId] ? ui.studioPatternId : patternIds[0];
  const pat = BEAD_PATTERNS[activePatId];
  const boardKey = findUnitIdForPattern(activePatId);
  const board = getUnitBoard(state, boardKey);
  const requiredCells = getPatternRequiredCells(activePatId);
  const placedCount = requiredCells.filter((c) => board.placed[c.key]).length;
  const isComplete = placedCount === requiredCells.length && requiredCells.length > 0;
  const charm = CHARM_STYLES[ui.charmIdx % CHARM_STYLES.length];
  const size = ui.studioMode === "free" ? ui.studioSize : 9;

  // 收集全部已熨烫与原创作品（供「📚 图鉴与作品」只读欣赏）
  const savedWorks = [];
  Object.values(getCurrentBook(state).units || []).forEach((u) => {
    const b = state.unitBoards?.[u.id];
    if (b && b.ironed) {
      const p = BEAD_PATTERNS[u.patternId];
      if (p) {
        savedWorks.push({
          id: `unit_${u.id}`,
          title: `${p.emoji} ${p.name}`,
          sub: `${u.number} 通关熨烫挂件`,
          grid: b.placed,
          patternId: u.patternId,
          size: 9
        });
      }
    }
  });
  (state.freeArtworks || []).forEach((art) => {
    savedWorks.push({
      id: art.id,
      title: `🎨 ${art.title}`,
      sub: `原创 ${art.size || 9}×${art.size || 9} · ${art.date}`,
      grid: art.grid,
      patternId: null,
      size: art.size || 9
    });
  });

  const unlockedCount = patternIds.filter((pid) => getPatternUnlockInfo(state, pid).unlocked).length;
  const clearedUnitsCount = countClearedUnits(state);

  // 中央主画布 / 照片转图纸 Canvas / 3D 展台 / 图鉴与作品只读墙
  let centerHtml = "";
  let active3dEditAction = null;
  if (ui.studioMode === "atlas") {
    const atlasCardsHtml = patternIds
      .map((pid) => {
        const p = BEAD_PATTERNS[pid];
        const info = getPatternUnlockInfo(state, pid);
        const uKey = findUnitIdForPattern(pid);
        const b = state.unitBoards?.[uKey];
        return `
          <article class="atlas-card ${info.unlocked ? "unlocked" : "locked"}" data-atlas-pat="${pid}">
            <div class="atlas-preview-wrap">
              ${renderMiniPatternHtml(pid, b ? b.placed : null, info.unlocked)}
              ${info.unlocked ? `<span class="atlas-status-pill is-open">🔓 已解锁</span>` : `<span class="atlas-status-pill is-lock">🔒 待通关</span>`}
            </div>
            <div class="atlas-title">${p.emoji} ${escapeHtml(p.name)}</div>
            <div class="atlas-req">${escapeHtml(info.requirementText)}</div>
            <button type="button" class="btn ${info.unlocked ? "btn-primary" : "btn-ghost"} btn-sm" style="width:100%; margin-top:6px;">
              ${info.unlocked ? "👁️ 3D 只读欣赏" : "🔒 通关解锁"}
            </button>
          </article>
        `;
      })
      .join("");

    const worksHtml =
      savedWorks.length > 0
        ? savedWorks
            .map(
              (w, idx) => `
          <article class="atlas-card unlocked" data-atlas-work="${idx}">
            <div class="atlas-preview-wrap">
              ${renderMiniPatternHtml(w.patternId, w.grid, true, w.patternId ? null : w.grid, w.size)}
              <span class="atlas-status-pill is-open">🔥 作品</span>
            </div>
            <div class="atlas-title">${escapeHtml(w.title)}</div>
            <div class="atlas-req">${escapeHtml(w.sub)}</div>
            <button type="button" class="btn btn-warning btn-sm" style="width:100%; margin-top:6px;">👁️ 3D 只读欣赏</button>
          </article>
        `
            )
            .join("")
        : `<div class="atlas-empty">还没有保存的熨烫作品哦！去「🧊 3D 立体拼豆」或单元第 6 关完成你的第一枚 3D 挂件吧～</div>`;

    const drafts = state.freeDrafts || [];
    const draftsHtml =
      drafts.length > 0
        ? drafts
            .map(
              (d) => `
          <article class="atlas-card unlocked" data-atlas-draft="${d.id}">
            <div class="atlas-preview-wrap">
              ${renderMiniPatternHtml(null, d.grid, false, d.grid, d.size || 9)}
              <span class="atlas-status-pill" style="background:linear-gradient(180deg,#8BB0D2,#6F96BA);">📝 草稿</span>
            </div>
            <div class="atlas-title">${escapeHtml(d.title)}</div>
            <div class="atlas-req">${d.size || 9}×${d.size || 9} · ${Object.keys(d.grid || {}).length} 颗豆 · ${escapeHtml(d.updatedAt || "")}</div>
            <div style="display:flex; gap:6px; width:100%; margin-top:6px;">
              <button type="button" class="btn btn-primary btn-sm" style="flex:1;" data-load-draft="${d.id}">✏️ 继续编辑</button>
              <button type="button" class="btn btn-ghost btn-sm" data-del-draft="${d.id}" title="删除草稿并退还拼豆">🗑️</button>
            </div>
          </article>
        `
            )
            .join("")
        : `<div class="atlas-empty">暂无草稿～在「🧊 3D 立体拼豆」或「🎨 2D 自由画板」里点「💾 保存草稿」就能随时存下来以后继续拼！</div>`;

    centerHtml = `
      <div class="atlas-page">
        <section class="atlas-section">
          <div class="atlas-section-head">
            <div>
              <h3>📝 我的创作草稿（${drafts.length} 份 · 可继续编辑或删除退豆）</h3>
              <p>草稿尚未熨烫，可随时打开继续修改、命名或熨烫定型；删除草稿会全额退还已放拼豆！</p>
            </div>
          </div>
          <div class="atlas-grid">${draftsHtml}</div>
        </section>

        <section class="atlas-section">
          <div class="atlas-section-head">
            <div>
              <h3>🎨 我的已熨烫作品墙（${savedWorks.length} 件 · 不可修改）</h3>
              <p>包含你所有熨烫定型的单元挂件与自由创作熨烫作品，也会同步展示在首页 3D 展台，仅支持 3D 只读欣赏！</p>
            </div>
          </div>
          <div class="atlas-grid">${worksHtml}</div>
        </section>

        <section class="atlas-section">
          <div class="atlas-section-head">
            <div>
              <h3>🏆 单元通关图纸图鉴（已解锁 ${unlockedCount} / ${patternIds.length} 款）</h3>
              <p>每通关 1 个英语单元即可解锁对应图纸！点击已解锁图鉴可 3D 旋转欣赏（只读不可编辑） · 当前已通关 <b>${clearedUnitsCount}</b> 个单元</p>
            </div>
          </div>
          <div class="atlas-grid">${atlasCardsHtml}</div>
        </section>
      </div>
    `;
  } else if (ui.studioMode === "photo") {
    centerHtml = photoState.img
      ? `
        <div class="photo-canvas-wrap">
          <canvas id="photo-pro-canvas" class="photo-pro-canvas" title="点击任意格子可用当前画笔色手动精修（或橡皮擦除）"></canvas>
          <div class="photo-hover-bar" id="photo-hover-bar">
            📐 ${photoState.cols}×${photoState.rows} 格 · 移动鼠标看英文色名与 MARD 色号，点击格子可精修
          </div>
        </div>
      `
      : `
        <div class="photo-canvas-wrap">
          <div class="photo-empty-drop" id="photo-empty-drop">
            <div style="font-size:3.6rem;">📸🫧</div>
            <h3 style="font-size:1.25rem; font-weight:900; color:#1E1B4B;">上传任意卡通图 / 照片 → 秒变高清拼豆底稿！</h3>
            <p style="font-size:0.9rem; color:var(--muted); max-width:380px;">
              深度融合 <b>72 色真实 MARD 色号</b> + <b>主导色去灰边</b> + <b>BFS 区域杂色合并</b> + <b>最高 52 格高清渲染</b>，一键导出可打印带色号图纸与采购清单！
            </p>
            <button type="button" class="btn btn-primary" id="btn-photo-drop-pick">📁 选择一张图片开始生成</button>
          </div>
        </div>
      `;
  } else if (ui.studioMode === "3d") {
    const isReadonly = Boolean(ui.studio3dReadonly);
    const is3dEdit = !isReadonly && Boolean(ui.studio3dEdit);
    const roItem = ui.studioReadonlyItem;
    const hasPhoto = !is3dEdit && !isReadonly && Boolean(photoState.img) && Object.keys(photoState.grid || {}).length > 0;
    const hasFree = Object.keys(ui.freeGrid || {}).length > 0;
    const displayGrid = isReadonly
      ? roItem?.grid || importPatternToGrid(activePatId, 9)
      : is3dEdit
      ? ui.freeGrid
      : hasPhoto
      ? photoState.grid
      : hasFree
      ? ui.freeGrid
      : Object.keys(board.placed).length > 0
      ? board.placed
      : importPatternToGrid(activePatId, 9);
    const displayCols = isReadonly
      ? roItem?.size || 9
      : is3dEdit
      ? ui.studioSize
      : hasPhoto
      ? photoState.cols
      : hasFree
      ? ui.studioSize
      : 9;
    const displayRows = isReadonly
      ? roItem?.size || 9
      : is3dEdit
      ? ui.studioSize
      : hasPhoto
      ? photoState.rows
      : hasFree
      ? ui.studioSize
      : 9;
    const displayTitle = isReadonly
      ? `👁️ 只读欣赏 · ${roItem?.title || `${pat.emoji} ${pat.name}`}`
      : is3dEdit
      ? `3D 自由拼豆（${displayCols}×${displayRows}）`
      : hasPhoto
      ? `照片定制 3D（${displayCols}×${displayRows}）`
      : hasFree
      ? `我的 3D 作品（${displayCols}×${displayRows}）`
      : `${pat.emoji} ${pat.name}`;

    centerHtml = build3dBoardHtml(
      displayGrid,
      isReadonly ? true : is3dEdit ? false : true,
      displayTitle,
      {
        cols: displayCols,
        rows: displayRows,
        charm,
        bgId: ui.studio3dBg || "aurora",
        nightGlow: (STAGE_3D_BACKGROUNDS.find((b) => b.id === (ui.studio3dBg || "aurora")) || STAGE_3D_BACKGROUNDS[0]).isDark,
        autoSpin: is3dEdit ? false : ui.autoSpin3d,
        interactive: is3dEdit,
        activeColor: ui.freeColor,
        tool: ui.studioTool === "eraser" ? "eraser" : "brush",
        onCellAction: (r, c, action) => {
          if (active3dEditAction) active3dEditAction(r, c, action);
        }
      }
    );
  } else {
    let cellsHtml = "";
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const key = `${r},${c}`;
        if (ui.studioMode === "pattern") {
          const guideCode = pat.grid[r][c];
          const placedCode = board.placed[key];
          if (placedCode && BEAD_PALETTE[placedCode]) {
            cellsHtml += `<div class="peg-cell placed" data-studio-cell="${key}" style="background:${BEAD_PALETTE[placedCode].hex}"></div>`;
          } else if (guideCode !== "." && BEAD_PALETTE[guideCode]) {
            const hex = BEAD_PALETTE[guideCode].hex;
            cellsHtml += `<div class="peg-cell has-guide" data-studio-cell="${key}" style="background:${hex}33" title="点这里放一颗${BEAD_PALETTE[guideCode].name}"></div>`;
          } else {
            cellsHtml += `<div class="peg-cell" data-studio-cell="${key}"></div>`;
          }
        } else {
          const code = ui.freeGrid[key];
          const info = code ? getBeadInfo(code) : null;
          if (info) {
            cellsHtml += `<div class="peg-cell placed ${ui.studioShowMard ? "show-mard" : ""}" data-studio-free="${key}" style="background:${info.hex}" title="${info.mard || code} ${info.name}">${ui.studioShowMard ? `<span class="cell-mard-code">${info.mard || code}</span>` : ""}</div>`;
          } else {
            cellsHtml += `<div class="peg-cell" data-studio-free="${key}"></div>`;
          }
        }
      }
    }
    const boardPx = Math.round(Math.min(window.innerHeight * 0.74, 680) * ((ui.studioBoardScale || 100) / 100));
    const sizeTierCls = size >= 52 ? "studio-grid-xl" : size >= 29 ? "studio-grid-large" : "";
    centerHtml = `
      <div class="pegboard-frame studio-board-frame" id="studio-board-frame" style="width:${boardPx}px; height:${boardPx}px;">
        <div class="pegboard-grid studio-grid-${size} ${sizeTierCls} ${ui.studioMode === "pattern" && board.ironed ? "ironed" : ""}"
             id="studio-pegboard-grid"
             style="grid-template-columns: repeat(${size}, 1fr); grid-template-rows: repeat(${size}, 1fr);">
          ${cellsHtml}
        </div>
      </div>
    `;
  }

  // 72 色豪华 MARD 拼豆盒（支持按色系一键筛选）
  const colorGroup = ui.studioColorGroup || "all";
  const COLOR_GROUPS = [
    { id: "all", label: "全部72" },
    { id: "pink", label: "红粉" },
    { id: "yellow", label: "橙黄" },
    { id: "green", label: "绿青" },
    { id: "blue", label: "蓝紫" },
    { id: "neutral", label: "肤棕灰" }
  ];
  const matchColorGroup = (code, info) => {
    if (colorGroup === "all") return true;
    const m = String(info.mard || "");
    if (colorGroup === "pink") return m.startsWith("F") || code === "5";
    if (colorGroup === "yellow") return m.startsWith("A");
    if (colorGroup === "green") return m.startsWith("B") || code === "G" || code === "T" || code === "2" || code === "U";
    if (colorGroup === "blue") return m.startsWith("C") || m.startsWith("D") || m.startsWith("E");
    if (colorGroup === "neutral") return m.startsWith("G") || m.startsWith("H");
    return true;
  };

  const paletteEntries = Object.entries(FULL_PHOTO_PALETTE).filter(([code, info]) => code !== "." && info && matchColorGroup(code, info));
  const paletteButtons = paletteEntries
    .map(
      ([code, info]) => `
      <button class="swatch-btn ${ui.freeColor === code && ui.studioTool !== "eraser" ? "active" : ""}"
              style="background:${info.hex}"
              data-studio-swatch="${code}"
              title="${info.mard || code} · ${info.en || ""}（${info.name}）"></button>
    `
    )
    .join("");
  const colorGroupTabsHtml = COLOR_GROUPS.map(
    (g) => `<button type="button" class="color-tab-pill ${colorGroup === g.id ? "active" : ""}" data-color-group="${g.id}">${g.label}</button>`
  ).join("");

  // 实时统计当前画板用豆清单 (MARD BOM)
  const activeBomGrid =
    ui.studioMode === "free"
      ? ui.freeGrid
      : Object.keys(board.placed).length > 0
      ? board.placed
      : importPatternToGrid(activePatId, 9);
  const bom = computeBeadBom(activeBomGrid);
  const bomListHtml =
    bom.items.length > 0
      ? `<div class="bom-list">
          ${bom.items
            .map(
              (item) => `
            <div class="bom-row">
              <div class="bom-left">
                <span class="bom-dot" style="background:${item.hex}"></span>
                <span class="bom-mard-tag">${escapeHtml(item.mard)}</span>
                <span>${escapeHtml(item.name)}</span>
              </div>
              <div style="display:flex; align-items:center; gap:6px;">
                <b>×${item.count}</b>
                ${ui.studioMode === "free" ? `<button class="bom-exclude-btn" data-exclude-color="${item.code}" title="家里缺这个色？一键替换为最接近色号">缺色替</button>` : ""}
              </div>
            </div>
          `
            )
            .join("")}
        </div>`
      : `<p style="font-size:0.8rem; color:var(--muted); margin-top:6px;">画上豆子或上传图片后，这里会自动统计 MARD 色号和用量～</p>`;

  // 当前选中的颜色英文名 + 英语拼豆挑战任务
  const activeColorInfo = getBeadInfo(ui.freeColor) || BEAD_PALETTE.R;
  const speakColorOn = ui.studioSpeakColor !== false; // 默认开启英语报色！
  const missionIdx = (ui.studioMissionIdx || 0) % BEAD_MISSIONS.length;
  const mission = BEAD_MISSIONS[missionIdx];

  // 右侧工具面板
  let rightPanelHtml = "";
  if (ui.studioMode === "free") {
    rightPanelHtml = `
      <div class="studio-card" style="background:linear-gradient(155deg,#FFF8E7,#FFF0F6); border-color:#FBCFE8;">
        <h4>🎯 英语拼豆挑战 · <span style="color:#BE185D;">${escapeHtml(mission.unit)}</span></h4>
        <div style="font-size:0.9rem; font-weight:900; color:#1E1B4B; margin:6px 0 4px;">${mission.emoji} ${escapeHtml(mission.en)}</div>
        ${ui.studioShowMissionZh ? `<div style="font-size:0.8rem; color:var(--muted); margin-bottom:6px;">${escapeHtml(mission.zh)}</div>` : ""}
        <div class="studio-btn-row" style="margin-top:6px;">
          <button class="btn btn-secondary btn-sm" id="btn-mission-speak">🔊 听英语任务</button>
          <button class="btn btn-ghost btn-sm" id="btn-mission-zh">${ui.studioShowMissionZh ? "🙈 藏中文" : "👀 看提示"}</button>
          <button class="btn btn-success btn-sm" id="btn-mission-check">✅ 交作品 +5豆</button>
          <button class="btn btn-ghost btn-sm" id="btn-mission-next">🎲 换题</button>
        </div>
      </div>

      <div class="studio-card" style="background:linear-gradient(155deg,#FFF5FA,#F0F7FF); border-color:#DDD6FE;">
        <h4>📸 Photo → Beads 图片转底稿</h4>
        <div class="studio-btn-row">
          <button type="button" class="btn btn-primary btn-sm" id="btn-studio-upload">📁 上传任意图片</button>
          <input type="file" id="input-studio-image" accept="image/png,image/jpeg,image/webp,image/gif,image/*" style="display:none;" />
          <button class="btn btn-ghost btn-sm" id="btn-studio-rmbg" title="边界洪水填充剥离外部背景">✂️ 去背景</button>
          <button class="btn btn-ghost btn-sm" id="btn-studio-denoise" title="BFS 合并孤立杂色点">✨ 清杂色</button>
        </div>
        ${
          lastUploadedPhoto
            ? `<div class="studio-photo-preview">
                 <img src="${lastUploadedPhoto.previewUrl}" alt="原图预览" />
                 <span>已载入原图 · 切换下方格数可实时重算</span>
               </div>`
            : `<p style="font-size:0.76rem; color:var(--muted); margin-top:6px;">支持 JPG/PNG/WebP，上传后自动按 20×20 生成，点「✂️ 去背景」可剥离纯色底</p>`
        }
      </div>

      <div class="studio-card">
        <h4>📐 Pegboard 格数 & 显示</h4>
        <div class="studio-btn-row">
          <button class="btn ${ui.studioSize === 9 ? "btn-primary" : "btn-ghost"} btn-sm" data-studio-size="9">9×9</button>
          <button class="btn ${ui.studioSize === 12 ? "btn-primary" : "btn-ghost"} btn-sm" data-studio-size="12">12×12</button>
          <button class="btn ${ui.studioSize === 16 ? "btn-primary" : "btn-ghost"} btn-sm" data-studio-size="16">16×16</button>
          <button class="btn ${ui.studioSize === 20 ? "btn-primary" : "btn-ghost"} btn-sm" data-studio-size="20">20×20</button>
          <button class="btn ${ui.studioSize === 24 ? "btn-primary" : "btn-ghost"} btn-sm" data-studio-size="24">24×24</button>
          <button class="btn ${ui.studioSize === 29 ? "btn-primary" : "btn-ghost"} btn-sm" data-studio-size="29" title="标准大号拼豆板">29×29</button>
          <button class="btn ${ui.studioSize === 32 ? "btn-primary" : "btn-ghost"} btn-sm" data-studio-size="32">32×32</button>
          <button class="btn ${ui.studioSize === 40 ? "btn-primary" : "btn-ghost"} btn-sm" data-studio-size="40">40×40</button>
          <button class="btn ${ui.studioSize === 52 ? "btn-primary" : "btn-ghost"} btn-sm" data-studio-size="52" title="超大号双拼豆板">52×52</button>
          <button class="btn ${ui.studioSize === 64 ? "btn-primary" : "btn-ghost"} btn-sm" data-studio-size="64" title="巨幅创作拼豆板">64×64</button>
        </div>
        <div class="studio-btn-row" style="margin-top:8px;">
          <button class="btn ${speakColorOn ? "btn-primary" : "btn-ghost"} btn-sm" id="btn-studio-speak-color">🔊 英语报色${speakColorOn ? "：开" : "：关"}</button>
          <button class="btn ${ui.studioShowMard ? "btn-secondary" : "btn-ghost"} btn-sm" id="btn-studio-mard">🏷️ MARD色号${ui.studioShowMard ? "：开" : "：关"}</button>
        </div>
        <label class="studio-scale-row">
          <span>🔍 拼豆盘缩放：<b id="studio-scale-val">${ui.studioBoardScale || 100}%</b>（支持放大精修）</span>
          <input type="range" id="studio-board-scale" min="50" max="320" step="10" value="${ui.studioBoardScale || 100}" />
        </label>
      </div>

      <div class="studio-card">
        <h4>🛠️ Tools 创作工具</h4>
        <div class="studio-btn-row">
          <button class="btn ${ui.studioTool === "brush" ? "btn-primary" : "btn-ghost"} btn-sm" data-studio-tool="brush">🖌️ Brush 画笔</button>
          <button class="btn ${ui.studioTool === "fill" ? "btn-warning" : "btn-ghost"} btn-sm" data-studio-tool="fill">🪣 Fill 填色</button>
          <button class="btn ${ui.studioTool === "eraser" ? "btn-secondary" : "btn-ghost"} btn-sm" data-studio-tool="eraser">🧽 Eraser 橡皮</button>
        </div>
        <div class="studio-btn-row" style="margin-top:8px;">
          <button class="btn ${ui.studioMirror ? "btn-success" : "btn-ghost"} btn-sm" id="btn-studio-mirror">🪞 Mirror 对称${ui.studioMirror ? "：开" : "：关"}</button>
          <button class="btn btn-ghost btn-sm" id="btn-studio-undo" ${studioHistory.canUndo() ? "" : "disabled"}>↩️ Undo</button>
          <button class="btn btn-ghost btn-sm" id="btn-studio-redo" ${studioHistory.canRedo() ? "" : "disabled"}>↪️ Redo</button>
        </div>
      </div>

      <div class="studio-card">
        <h4>🎨 72色拼豆盒 · <span style="color:#4F46E5;">${escapeHtml(activeColorInfo.en || "")} (${activeColorInfo.mard || ""})</span></h4>
        <div class="color-group-tabs">${colorGroupTabsHtml}</div>
        <div class="studio-palette-grid">${paletteButtons}</div>
      </div>

      <div class="studio-card">
        <h4>🧾 用豆清单（${bom.items.length} 色 · 共 ${bom.total} 颗）</h4>
        ${bomListHtml}
      </div>

      <div class="studio-card">
        <h4>✨ Save & Export 保存与导出</h4>
        <div class="studio-btn-row">
          <button class="btn btn-ghost btn-sm" id="btn-studio-import">📥 导入当前图纸</button>
          <button class="btn btn-ghost btn-sm" id="btn-studio-clear">🧹 清空</button>
        </div>
        <div class="studio-btn-row" style="margin-top:8px;">
          <button class="btn btn-primary btn-sm" id="btn-studio-save">🔥 熨烫收藏</button>
          <button class="btn btn-secondary btn-sm" id="btn-studio-blueprint">📐 带色号图纸</button>
          <button class="btn btn-warning btn-sm" id="btn-studio-export">📸 双语纪念卡</button>
        </div>
      </div>
    `;
  } else if (ui.studioMode === "pattern") {
    rightPanelHtml = `
      <div class="studio-card">
        <h4>${pat.emoji} ${escapeHtml(pat.name)}</h4>
        <div style="font-size:0.86rem; color:var(--muted); margin:6px 0;">进度：<b>${placedCount} / ${requiredCells.length}</b> 颗豆 · 库存：<b>${state.beads}</b> 颗</div>
        <div class="progress-bar" style="margin-bottom:12px;">
          <div class="progress-fill" style="width:${Math.round((placedCount / Math.max(1, requiredCells.length)) * 100)}%; background:linear-gradient(90deg,#FF6B9D,#9B6BFF)"></div>
        </div>
        <div class="studio-btn-row">
          ${!isComplete ? `<button class="btn btn-warning btn-sm" id="btn-studio-auto5" ${state.beads <= 0 ? "disabled" : ""}>✨ 一键撒 5 颗豆</button>` : ""}
          ${isComplete && !board.ironed ? `<button class="btn btn-primary btn-sm" id="btn-studio-iron">🔥 垫纸熨烫定型</button>` : ""}
          <button class="btn btn-ghost btn-sm" id="btn-studio-import">🎨 导入自由画板改色</button>
        </div>
        <label class="studio-scale-row">
          <span>🔍 拼豆盘缩放：<b id="studio-scale-val">${ui.studioBoardScale || 100}%</b>（支持放大精修）</span>
          <input type="range" id="studio-board-scale" min="50" max="320" step="10" value="${ui.studioBoardScale || 100}" />
        </label>
      </div>

      <div class="studio-card" style="background:#FFF8E8;">
        <p style="font-size:0.84rem; color:#7A5100; font-weight:700; line-height:1.6;">
          💡 点击左侧图鉴可随时切换全部 14 套官方/SSR 拼豆图纸；消耗学英语攒下的拼豆即可完成并熨烫！
        </p>
      </div>
    `;
  } else if (ui.studioMode === "photo") {
    const photoBom = computeBeadBom(photoState.grid);
    const photoBomHtml =
      photoBom.items.length > 0
        ? `<div class="bom-list" style="max-height:220px;">
            ${photoBom.items
              .map(
                (item) => `
              <div class="bom-row">
                <div class="bom-left">
                  <span class="bom-dot" style="background:${item.hex}"></span>
                  <span class="bom-mard-tag">${escapeHtml(item.mard)}</span>
                  <span title="${escapeHtml(item.en)}">${escapeHtml(item.name)}</span>
                </div>
                <div style="display:flex; align-items:center; gap:6px;">
                  <b>×${item.count}</b>
                  <button class="bom-exclude-btn" data-photo-exclude="${item.code}" title="排除此色并重映射">排除</button>
                </div>
              </div>
            `
              )
              .join("")}
          </div>`
        : `<p style="font-size:0.8rem; color:var(--muted); margin-top:6px;">上传图片后自动统计全部 MARD 色号与用量～</p>`;

    rightPanelHtml = `
      <div class="studio-card" style="background:linear-gradient(155deg,#FFF5FA,#F0F7FF); border-color:#DDD6FE;">
        <h4>📸 高清照片转拼豆（对标专业生成器）</h4>
        <div class="studio-btn-row">
          <button type="button" class="btn btn-primary btn-sm" id="btn-photo-upload">📁 ${photoState.img ? "更换图片" : "上传图片"}</button>
          <input type="file" id="input-photo-pro" accept="image/*" style="display:none;" />
          ${photoState.excludedCodes.length ? `<button class="btn btn-ghost btn-sm" id="btn-photo-restore-colors">♻️ 恢复排除(${photoState.excludedCodes.length})</button>` : ""}
        </div>
        ${
          photoState.previewUrl
            ? `<div class="studio-photo-preview">
                 <img src="${photoState.previewUrl}" alt="原图" />
                 <span>原图已加载 · ${photoState.cols}×${photoState.rows} 格（共 ${photoBom.total} 颗豆）</span>
               </div>`
            : ""
        }
      </div>

      <div class="studio-card">
        <h4>🎛️ 核心像素化参数（实时生效）</h4>
        <label class="studio-scale-row" style="margin-top:0;">
          <span>📐 精细度（长边格数）：<b id="photo-gran-val">${photoState.granularity} 格</b></span>
          <input type="range" id="input-photo-gran" min="16" max="100" step="2" value="${photoState.granularity}" />
        </label>
        <label class="studio-scale-row">
          <span>✨ BFS 杂色合并阈值：<b id="photo-sim-val">${photoState.similarity}</b></span>
          <input type="range" id="input-photo-sim" min="0" max="70" step="2" value="${photoState.similarity}" />
        </label>
        <div class="studio-btn-row" style="margin-top:10px;">
          <button class="btn ${photoState.mode === "dominant" ? "btn-primary" : "btn-ghost"} btn-sm" data-photo-mode="dominant">🌟 卡通主导色</button>
          <button class="btn ${photoState.mode === "average" ? "btn-secondary" : "btn-ghost"} btn-sm" data-photo-mode="average">📷 写实均值</button>
        </div>
        <div class="studio-btn-row" style="margin-top:8px;">
          <button class="btn ${photoState.autoRemoveBg ? "btn-success" : "btn-ghost"} btn-sm" id="btn-photo-rmbg">✂️ 自动去背景${photoState.autoRemoveBg ? "：开" : "：关"}</button>
          <button class="btn ${photoState.showMard ? "btn-secondary" : "btn-ghost"} btn-sm" id="btn-photo-mard">🏷️ 显示色号${photoState.showMard ? "：开" : "：关"}</button>
        </div>
      </div>

      <div class="studio-card">
        <h4>🧾 MARD 用豆清单（${photoBom.items.length} 色 · ${photoBom.total} 颗）</h4>
        ${photoBomHtml}
      </div>

      <div class="studio-card">
        <h4>📐 导出可打印实体图纸</h4>
        <div class="studio-btn-row">
          <button class="btn btn-primary btn-sm" id="btn-photo-export-bp" ${photoBom.total === 0 ? "disabled" : ""}>📐 导出带色号图纸 + 采购清单 PNG</button>
        </div>
      </div>
    `;
  } else if (ui.studioMode === "atlas") {
    rightPanelHtml = "";
  } else {
    const isReadonly = Boolean(ui.studio3dReadonly);
    const is3dEdit = !isReadonly && Boolean(ui.studio3dEdit);
    const count3d = Object.keys(ui.freeGrid || {}).length;
    const curBgId = ui.studio3dBg || "aurora";
    const bgPickerHtml = `
      <div class="studio-card">
        <h4>🖼️ 3D 展台背景（6款默认）</h4>
        <div class="bg-3d-grid">
          ${STAGE_3D_BACKGROUNDS.map(
            (bg) => `
            <button type="button" class="bg-3d-chip ${curBgId === bg.id ? "active" : ""}" data-3d-bg="${bg.id}">
              <span class="bg-3d-dot" style="background:${bg.swatch};"></span>
              <span>${bg.icon} ${bg.name}</span>
            </button>
          `
          ).join("")}
        </div>
      </div>
    `;

    rightPanelHtml = isReadonly
      ? `
      <div class="studio-card" style="background:linear-gradient(160deg,#FFFBF5,#F5F1FA);">
        <h4>👁️ 作品只读欣赏</h4>
        <p style="font-size:0.8rem; color:var(--muted); margin-bottom:10px;">
          当前为图鉴/作品只读模式（不可编辑），可 360° 旋转、换挂扣与背景欣赏！
        </p>
        <div class="studio-btn-row">
          <button class="btn btn-ghost btn-sm" id="btn-3d-back-atlas">⬅️ 返回图鉴与作品</button>
          <button class="btn btn-primary btn-sm" id="btn-3d-start-free">🎨 去自由创作</button>
        </div>
      </div>

      ${bgPickerHtml}

      <div class="studio-card">
        <h4>🧊 3D 挂件装饰台</h4>
        <div class="studio-btn-row">
          <button class="btn btn-ghost btn-sm" id="btn-studio-charm">${charm.icon} ${charm.name}</button>
          <button class="btn btn-warning btn-sm" id="btn-studio-export">📸 导出高清 PNG 纪念卡</button>
        </div>
      </div>
    `
      : `
      <div class="studio-card">
        <h4>🧊 3D 自由创作（消耗学习豆）</h4>
        <div class="studio-btn-row">
          <button class="btn ${is3dEdit ? "btn-primary" : "btn-ghost"} btn-sm" id="btn-3d-mode-edit">🎨 3D 自由拼豆</button>
          <button class="btn ${!is3dEdit ? "btn-warning" : "btn-ghost"} btn-sm" id="btn-3d-mode-preview">🔥 3D 熨烫预览</button>
        </div>
        <p style="font-size:0.78rem; color:var(--muted); margin-top:8px;">
          ${
            is3dEdit
              ? `每放 1 颗豆消耗 1 颗学习库存豆（擦除/清空全额退豆）！已放 <b id="studio-3d-count">${count3d}</b> 颗 · 剩余 <b id="studio-3d-remain">${state.beads}</b> 颗`
              : "拖动 360° 欣赏你的原创 3D 作品，满意后可永久收藏到作品集！"
          }
        </p>
      </div>

      ${bgPickerHtml}

      ${
        is3dEdit
          ? `
        <div class="studio-card">
          <h4>🛠️ 3D 拼豆工具（${ui.studioSize}×${ui.studioSize}）</h4>
          <div class="studio-btn-row" style="margin-bottom:8px;">
            <button class="btn ${ui.studioTool !== "eraser" ? "btn-primary" : "btn-ghost"} btn-sm" id="btn-3d-tool-brush">✏️ 放豆</button>
            <button class="btn ${ui.studioTool === "eraser" ? "btn-warning" : "btn-ghost"} btn-sm" id="btn-3d-tool-eraser">🧽 擦豆</button>
            <button class="btn ${ui.studioMirror ? "btn-secondary" : "btn-ghost"} btn-sm" id="btn-3d-mirror">🪞 镜像</button>
          </div>
          <div class="studio-btn-row" style="margin-bottom:8px;">
            ${[9, 12, 16, 20, 29, 40, 52, 64]
              .map(
                (sz) =>
                  `<button class="btn ${ui.studioSize === sz ? "btn-secondary" : "btn-ghost"} btn-sm" data-3d-size="${sz}">${sz}×${sz}</button>`
              )
              .join("")}
          </div>
          <div class="studio-btn-row">
            <button class="btn btn-ghost btn-sm" id="btn-3d-undo">↩️ 撤销退豆</button>
            <button class="btn btn-ghost btn-sm" id="btn-3d-clear">🧹 清空退豆</button>
          </div>
        </div>

        <div class="studio-card">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <h4 style="margin:0;">🌈 72色拼豆盒</h4>
            <span style="font-size:0.74rem; color:var(--muted);" id="studio-3d-cur-color">${getBeadInfo(ui.freeColor)?.name || "正红"}</span>
          </div>
          <div class="color-group-tabs" style="margin-bottom:8px;">
            ${COLOR_GROUPS.map(
              (g) =>
                `<button class="color-tab-pill ${colorGroup === g.id ? "active" : ""}" data-3d-color-group="${g.id}">${g.label}</button>`
            ).join("")}
          </div>
          <div class="studio-palette-grid">${paletteButtons}</div>
        </div>

        <div class="studio-card">
          <h4>📝 作品命名 · 草稿与熨烫</h4>
          <input
            type="text"
            id="input-studio-work-title"
            class="studio-title-input"
            maxlength="24"
            placeholder="给作品起个名字..."
            value="${escapeHtml(ui.freeDraftTitle || "我的 3D 拼豆作品")}"
          />
          <div class="studio-btn-row" style="margin-top:8px;">
            <button class="btn btn-secondary btn-sm" id="btn-3d-save-draft">💾 保存草稿${ui.activeDraftId ? "（更新）" : ""}</button>
            <button class="btn btn-ghost btn-sm" id="btn-3d-new-blank" title="新建空白画布（不影响已存草稿）">➕ 新建</button>
          </div>
          <div class="studio-btn-row" style="margin-top:8px;">
            <button class="btn btn-warning btn-sm" id="btn-3d-save-work" style="width:100%;">🔥 熨烫定型（加入作品墙·不可修改）</button>
          </div>
        </div>
      `
          : `
        <div class="studio-card">
          <h4>🧊 3D 挂件预览台</h4>
          <input
            type="text"
            id="input-studio-work-title"
            class="studio-title-input"
            maxlength="24"
            placeholder="给作品起个名字..."
            value="${escapeHtml(ui.freeDraftTitle || "我的 3D 拼豆作品")}"
          />
          <div class="studio-btn-row" style="margin-top:8px;">
            <button class="btn btn-ghost btn-sm" id="btn-studio-charm">${charm.icon} ${charm.name}</button>
            <button class="btn btn-secondary btn-sm" id="btn-3d-save-draft">💾 存草稿</button>
          </div>
          <div class="studio-btn-row" style="margin-top:8px;">
            <button class="btn btn-warning btn-sm" id="btn-3d-save-work" style="width:100%;">🔥 正式熨烫定型（不可修改）</button>
          </div>
        </div>
      `
      }
    `;
  }

  main.innerHTML = `
    <div class="bead-studio-shell">
      <header class="studio-topbar">
        <div class="studio-topbar-left">
          <button class="btn btn-ghost btn-sm" id="btn-studio-exit">⬅️ 退出工坊</button>
          <h2 class="studio-heading">🫧 全屏拼豆创作工坊</h2>
        </div>

        <div class="studio-mode-tabs">
          <button class="btn ${ui.studioMode === "3d" && !ui.studio3dReadonly ? "btn-warning" : "btn-ghost"} btn-sm" data-studio-mode="3d">🧊 3D 立体拼豆</button>
          <button class="btn ${ui.studioMode === "free" ? "btn-secondary" : "btn-ghost"} btn-sm" data-studio-mode="free">🎨 2D 自由画板</button>
          <button class="btn ${ui.studioMode === "photo" ? "btn-success" : "btn-ghost"} btn-sm" data-studio-mode="photo">📸 照片转图纸</button>
          <button class="btn ${ui.studioMode === "atlas" || ui.studio3dReadonly ? "btn-primary" : "btn-ghost"} btn-sm" data-studio-mode="atlas">📚 图鉴与作品 (${unlockedCount}/${patternIds.length})</button>
        </div>

        <div class="studio-topbar-right">
          ${
            ui.studioMode === "free" || ui.studioMode === "photo"
              ? `<div class="studio-topbar-zoom" title="缩放/拖拽画布（也支持按住空格+左键拖动、Cmd/Ctrl+滚轮缩放）">
                   <button type="button" id="btn-zoom-pan" class="${ui.studioPanMode ? "active-pan" : ""}">✋ 拖拽</button>
                   <button type="button" id="btn-zoom-out">➖</button>
                   <span id="studio-zoom-val">${ui.studioBoardScale || 100}%</span>
                   <button type="button" id="btn-zoom-in">➕</button>
                   <button type="button" id="btn-zoom-fit">适配</button>
                 </div>`
              : ""
          }
          <span class="studio-bead-chip" id="studio-bead-chip" title="通过学英语闯关赚取的可用拼豆库存">🫧 <span id="studio-bead-num">${state.beads}</span> · ✨${state.rareBeads}</span>
          <button class="btn btn-primary btn-sm" id="btn-studio-enter-full3d" title="进入 100% 全屏沉浸式 3D 多层立体拼豆工坊">🧊 全 3D 立体工坊</button>
          <button class="btn btn-ghost btn-sm" id="btn-studio-fullscreen">⛶ ${document.fullscreenElement ? "退出全屏" : "浏览器全屏"}</button>
        </div>
      </header>

      <div class="studio-body studio-no-sidebar ${ui.studioMode === "atlas" ? "studio-full-atlas" : ""}">
        <section class="studio-stage-center ${ui.studioPanMode ? "pan-mode" : ""}" id="studio-stage-center">
          ${centerHtml}
        </section>

        ${ui.studioMode === "atlas" ? "" : `<aside class="studio-inspector">${rightPanelHtml}</aside>`}
      </div>
    </div>
  `;

  // 立即恢复所有滚动位置（右侧工具栏、左侧图鉴、用豆清单、放大后的主画布）
  const newInspector = main.querySelector(".studio-inspector");
  if (newInspector && prevInspectorScroll > 0) newInspector.scrollTop = prevInspectorScroll;
  const newSidebar = main.querySelector(".studio-pat-list");
  if (newSidebar && prevSidebarScroll > 0) newSidebar.scrollTop = prevSidebarScroll;
  const newBom = main.querySelector(".bom-list");
  if (newBom && prevBomScroll > 0) newBom.scrollTop = prevBomScroll;
  const newStage = main.querySelector(".studio-stage-center");
  if (newStage && (prevStageScrollLeft > 0 || prevStageScrollTop > 0)) {
    newStage.scrollLeft = prevStageScrollLeft;
    newStage.scrollTop = prevStageScrollTop;
  }

  // 顶栏事件
  document.getElementById("btn-studio-exit").addEventListener("click", () => {
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    store.setUi({ page: ui.studioReturnPage || "home" }, "view");
  });

  document.getElementById("btn-studio-toggle-sidebar")?.addEventListener("click", () => {
    store.setUi({ studioSidebarCollapsed: !ui.studioSidebarCollapsed }, "view");
    playSfx("pop");
  });
  document.getElementById("btn-sidebar-close")?.addEventListener("click", () => {
    store.setUi({ studioSidebarCollapsed: true }, "view");
    playSfx("pop");
  });

  document.getElementById("btn-studio-enter-full3d")?.addEventListener("click", () => {
    playSfx("pop");
    store.setUi({ studioFull3d: true, studioMode: "3d", studio3dReadonly: false }, "view");
    showToast("🧊 已进入全 3D 沉浸式多层立体拼豆工坊！");
  });

  document.getElementById("btn-studio-fullscreen").addEventListener("click", () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => showToast("当前浏览器不支持原生全屏"));
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });

  const syncBeadCounters = (placedCountNow = null) => {
    const curState = store.getState();
    const numEl = document.getElementById("studio-bead-num");
    if (numEl) numEl.textContent = String(curState.beads);
    const remainEl = document.getElementById("studio-3d-remain");
    if (remainEl) remainEl.textContent = String(curState.beads);
    if (placedCountNow !== null) {
      const countEl = document.getElementById("studio-3d-count");
      if (countEl) countEl.textContent = String(placedCountNow);
    }
  };

  const commitFreeGridWithBeads = (nextGrid) => {
    const curUi = store.getUi();
    const prevCount = Object.keys(curUi.freeGrid || {}).length;
    const nextCount = Object.keys(nextGrid || {}).length;
    const diff = nextCount - prevCount;
    if (diff !== 0) {
      const res = store.actions.adjustBeads(-diff);
      if (!res.ok) {
        playSfx("wrong");
        showToast(`🫧 库存拼豆不足（还剩 ${res.beads} 颗，需要 ${diff} 颗）！快去学英语闯关赚彩豆吧～`);
        return { ok: false };
      }
    }
    store.setUi({ freeGrid: nextGrid });
    if (curUi.activeDraftId) {
      store.actions.saveFreeDraft(
        curUi.freeDraftTitle || "未命名拼豆草稿",
        nextGrid,
        curUi.studioSize,
        curUi.activeDraftId
      );
    }
    syncBeadCounters(nextCount);
    return { ok: true, count: nextCount };
  };

  main.querySelectorAll("[data-studio-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextMode = btn.dataset.studioMode;
      store.setUi(
        {
          studioMode: nextMode,
          studio3dReadonly: false,
          studioReadonlyItem: null,
          studio3dEdit: nextMode === "3d"
        },
        "view"
      );
    });
  });

  if (ui.studioMode === "atlas") {
    main.querySelectorAll("[data-load-draft]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const draftId = btn.dataset.loadDraft;
        const draft = (store.getState().freeDrafts || []).find((d) => d.id === draftId);
        if (!draft) return;
        const curUi = store.getUi();
        // 若当前有未保存的临时画板，先退还临时豆子避免重复扣费
        if (!curUi.activeDraftId && Object.keys(curUi.freeGrid || {}).length > 0) {
          store.actions.adjustBeads(Object.keys(curUi.freeGrid).length);
        }
        const loadedGrid = Object.assign({}, draft.grid);
        studioHistory.reset(loadedGrid);
        store.setUi(
          {
            studioMode: "3d",
            studio3dEdit: true,
            studio3dReadonly: false,
            studioReadonlyItem: null,
            studioSize: draft.size || 9,
            freeGrid: loadedGrid,
            activeDraftId: draft.id,
            freeDraftTitle: draft.title
          },
          "view"
        );
        playSfx("pop");
        showToast(`📝 已打开草稿「${draft.title}」，可继续 3D 拼豆或熨烫！`);
      });
    });

    main.querySelectorAll("[data-del-draft]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const draftId = btn.dataset.delDraft;
        const res = store.actions.deleteFreeDraft(draftId, true);
        if (res.ok) {
          if (store.getUi().activeDraftId === draftId) {
            studioHistory.reset({});
            store.setUi({ activeDraftId: null, freeGrid: {} });
          }
          playSfx("pop");
          showToast(`🗑️ 已删除草稿并退还 ${res.refunded} 颗拼豆！`);
          store.notify("view");
        }
      });
    });

    main.querySelectorAll("[data-atlas-pat]").forEach((card) => {
      card.addEventListener("click", () => {
        const pid = card.dataset.atlasPat;
        const p = BEAD_PATTERNS[pid];
        const info = getPatternUnlockInfo(state, pid);
        if (!info.unlocked) {
          playSfx("wrong");
          showToast(`🔒 「${p.name}」尚未解锁：${info.requirementText}！`);
          return;
        }
        playSfx("pop");
        store.setUi(
          {
            studioMode: "3d",
            studioPatternId: pid,
            studio3dReadonly: true,
            studio3dEdit: false,
            autoSpin3d: true,
            studioReadonlyItem: {
              grid: importPatternToGrid(pid, 9),
              size: 9,
              title: `${p.emoji} ${p.name}`
            }
          },
          "view"
        );
      });
    });

    main.querySelectorAll("[data-atlas-work]").forEach((card) => {
      card.addEventListener("click", () => {
        const w = savedWorks[Number(card.dataset.atlasWork)];
        if (!w) return;
        playSfx("pop");
        store.setUi(
          {
            studioMode: "3d",
            studio3dReadonly: true,
            studio3dEdit: false,
            autoSpin3d: true,
            studioReadonlyItem: {
              grid: w.grid,
              size: w.size || 9,
              title: w.title
            }
          },
          "view"
        );
      });
    });
  }

  // 实时调节拼豆盘显示大小（50%–220% 丝滑缩放，支持滑块、右下角按钮、Ctrl/⌘+滚轮、✋ 抓手拖拽平移 & 📂 拖入本地图片）
  const stageCenterEl = document.getElementById("studio-stage-center");
  const scaleInput = document.getElementById("studio-board-scale");
  if (scaleInput) {
    scaleInput.addEventListener("input", (e) => applyStudioBoardZoom(Number(e.target.value)));
  }
  document.getElementById("btn-zoom-pan")?.addEventListener("click", () => {
    store.setUi({ studioPanMode: !ui.studioPanMode }, "view");
    playSfx("pop");
  });
  document.getElementById("btn-zoom-out")?.addEventListener("click", () => {
    applyStudioBoardZoom((store.getUi().studioBoardScale || 100) - 20);
  });
  document.getElementById("btn-zoom-in")?.addEventListener("click", () => {
    applyStudioBoardZoom((store.getUi().studioBoardScale || 100) + 20);
  });
  document.getElementById("btn-zoom-fit")?.addEventListener("click", () => {
    applyStudioBoardZoom(100);
  });

  if (stageCenterEl && ui.studioMode !== "3d") {
    stageCenterEl.addEventListener(
      "wheel",
      (e) => {
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
          const delta = e.deltaY < 0 ? 15 : -15;
          applyStudioBoardZoom((store.getUi().studioBoardScale || 100) + delta);
        }
      },
      { passive: false }
    );

    // ✋ 抓手拖拽平移画布（支持开启「✋ 拖拽」模式、按住空格+左键、或鼠标中键拖动）
    let spaceHeld = false;
    let isPanning = false;
    let panStartX = 0, panStartY = 0, panScrollL = 0, panScrollT = 0;

    window.addEventListener(
      "keydown",
      (e) => {
        if (e.code === "Space" && !e.target.matches("input,textarea")) {
          e.preventDefault();
          spaceHeld = true;
          stageCenterEl.classList.add("pan-mode");
        }
      },
      { signal: scope.signal }
    );
    window.addEventListener(
      "keyup",
      (e) => {
        if (e.code === "Space") {
          spaceHeld = false;
          if (!store.getUi().studioPanMode) stageCenterEl.classList.remove("pan-mode");
        }
      },
      { signal: scope.signal }
    );

    stageCenterEl.addEventListener("mousedown", (e) => {
      if (e.target.closest(".studio-zoom-dock, button")) return;
      const shouldPan = store.getUi().studioPanMode || spaceHeld || e.button === 1;
      if (!shouldPan) return;
      e.preventDefault();
      isPanning = true;
      panStartX = e.clientX;
      panStartY = e.clientY;
      panScrollL = stageCenterEl.scrollLeft;
      panScrollT = stageCenterEl.scrollTop;
      stageCenterEl.classList.add("is-panning");
    });

    window.addEventListener(
      "mousemove",
      (e) => {
        if (!isPanning) return;
        stageCenterEl.scrollLeft = panScrollL - (e.clientX - panStartX);
        stageCenterEl.scrollTop = panScrollT - (e.clientY - panStartY);
      },
      { signal: scope.signal }
    );

    window.addEventListener(
      "mouseup",
      () => {
        if (isPanning) {
          isPanning = false;
          stageCenterEl.classList.remove("is-panning");
        }
      },
      { signal: scope.signal }
    );

    // 📂 支持直接从桌面/访达拖拽图片丢进画布生成拼豆底稿
    stageCenterEl.addEventListener("dragover", (e) => {
      e.preventDefault();
      stageCenterEl.classList.add("drag-file-over");
    });
    stageCenterEl.addEventListener("dragleave", () => {
      stageCenterEl.classList.remove("drag-file-over");
    });
    stageCenterEl.addEventListener("drop", async (e) => {
      e.preventDefault();
      stageCenterEl.classList.remove("drag-file-over");
      const file = e.dataTransfer?.files?.[0];
      if (!file || !file.type.startsWith("image/")) return;
      try {
        let active3dEditAction = null;
  if (ui.studioMode === "photo") {
          const { img, previewUrl } = await loadImageFile(file);
          if (photoState.previewUrl) URL.revokeObjectURL(photoState.previewUrl);
          photoState.img = img;
          photoState.previewUrl = previewUrl;
          photoState.excludedCodes = [];
          recomputePhotoGrid();
          playSfx("iron");
          burstBeadParticles(28);
          showToast(`📸 拖入成功！已生成 ${photoState.cols}×${photoState.rows} 高清拼豆底稿`);
          store.notify("view");
        } else {
          const targetSize = ui.studioSize < 16 ? 20 : ui.studioSize;
          const { grid: generated, img, previewUrl } = await convertImageFileToBeadGrid(file, targetSize, {
            autoRemoveBg: false,
            cleanNoise: true
          });
          if (lastUploadedPhoto?.previewUrl) URL.revokeObjectURL(lastUploadedPhoto.previewUrl);
          lastUploadedPhoto = { img, previewUrl };
          studioHistory.push(generated);
          store.setUi({ studioMode: "free", studioSize: targetSize, freeGrid: generated }, "view");
          playSfx("iron");
          burstBeadParticles(28);
          showToast(`📸 拖入成功！已生成 ${targetSize}×${targetSize} 拼豆底稿`);
        }
      } catch (err) {
        showToast(err?.message || "拖入图片转换失败，请使用 JPG/PNG/WebP 格式");
      }
    });
  }

  // 图鉴切换
  main.querySelectorAll("[data-studio-pat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      store.setUi({ studioPatternId: btn.dataset.studioPat }, "view");
      playSfx("pop");
    });
  });

  if (ui.studioMode === "photo") {
    const proCanvas = document.getElementById("photo-pro-canvas");
    if (proCanvas && photoState.img) {
      drawPhotoCanvas(proCanvas);
      applyStudioBoardZoom(ui.studioBoardScale || 100);

      const getCellFromEvent = (e) => {
        const rect = proCanvas.getBoundingClientRect();
        const c = Math.floor(((e.clientX - rect.left) / rect.width) * photoState.cols);
        const r = Math.floor(((e.clientY - rect.top) / rect.height) * photoState.rows);
        if (r < 0 || r >= photoState.rows || c < 0 || c >= photoState.cols) return null;
        return { r, c, key: `${r},${c}` };
      };

      proCanvas.addEventListener("mousemove", (e) => {
        const hit = getCellFromEvent(e);
        const bar = document.getElementById("photo-hover-bar");
        if (!hit || !bar) return;
        const code = photoState.grid[hit.key];
        const info = code ? getBeadInfo(code) : null;
        bar.textContent = info
          ? `📍 (${hit.c + 1}, ${hit.r + 1}) · ${info.mard} · ${info.en}（${info.name}）`
          : `📍 (${hit.c + 1}, ${hit.r + 1}) · 背景空位（点击可补豆）`;
      });

      proCanvas.addEventListener("click", (e) => {
        const hit = getCellFromEvent(e);
        if (!hit) return;
        const curCode = photoState.grid[hit.key];
        if (curCode) {
          const info = getBeadInfo(curCode);
          if (info?.en && speakColorOn) speak(info.en);
        }
        const nextCode = curCode === ui.freeColor ? null : ui.freeColor;
        if (nextCode) photoState.grid[hit.key] = nextCode;
        else delete photoState.grid[hit.key];
        playSfx("pop");
        store.notify("view");
      });
    }

    const proInput = document.getElementById("input-photo-pro");
    const openPicker = () => {
      if (proInput) {
        proInput.value = "";
        proInput.click();
      }
    };
    document.getElementById("btn-photo-upload")?.addEventListener("click", openPicker);
    document.getElementById("btn-photo-drop-pick")?.addEventListener("click", (e) => {
      e.stopPropagation();
      openPicker();
    });
    document.getElementById("photo-empty-drop")?.addEventListener("click", openPicker);

    proInput?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const { img, previewUrl } = await loadImageFile(file);
        if (photoState.previewUrl) URL.revokeObjectURL(photoState.previewUrl);
        photoState.img = img;
        photoState.previewUrl = previewUrl;
        photoState.excludedCodes = [];
        recomputePhotoGrid();
        playSfx("iron");
        burstBeadParticles(28);
        const bomRes = computeBeadBom(photoState.grid);
        showToast(`📸 已生成 ${photoState.cols}×${photoState.rows} 高清拼豆底稿（${bomRes.items.length} 色 · ${bomRes.total} 颗豆）！`);
        store.notify("view");
      } catch (err) {
        showToast(err?.message || "图片加载失败，请换一张 JPG/PNG 试试～");
      } finally {
        e.target.value = "";
      }
    });

    document.getElementById("input-photo-gran")?.addEventListener("change", (e) => {
      photoState.granularity = Number(e.target.value);
      recomputePhotoGrid();
      store.notify("view");
    });
    document.getElementById("input-photo-gran")?.addEventListener("input", (e) => {
      const el = document.getElementById("photo-gran-val");
      if (el) el.textContent = `${e.target.value} 格`;
    });

    document.getElementById("input-photo-sim")?.addEventListener("change", (e) => {
      photoState.similarity = Number(e.target.value);
      recomputePhotoGrid();
      store.notify("view");
    });
    document.getElementById("input-photo-sim")?.addEventListener("input", (e) => {
      const el = document.getElementById("photo-sim-val");
      if (el) el.textContent = e.target.value;
    });

    main.querySelectorAll("[data-photo-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        photoState.mode = btn.dataset.photoMode;
        recomputePhotoGrid();
        playSfx("pop");
        store.notify("view");
      });
    });

    document.getElementById("btn-photo-rmbg")?.addEventListener("click", () => {
      photoState.autoRemoveBg = !photoState.autoRemoveBg;
      recomputePhotoGrid();
      playSfx("pop");
      store.notify("view");
    });

    document.getElementById("btn-photo-mard")?.addEventListener("click", () => {
      photoState.showMard = !photoState.showMard;
      playSfx("pop");
      store.notify("view");
    });

    main.querySelectorAll("[data-photo-exclude]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const code = btn.dataset.photoExclude;
        if (!photoState.excludedCodes.includes(code)) {
          photoState.excludedCodes.push(code);
        }
        const { grid: nextGrid, replacement } = excludeAndRemapColor(
          photoState.grid,
          code,
          photoState.excludedCodes,
          true
        );
        photoState.grid = nextGrid;
        playSfx("pop");
        const newInfo = getBeadInfo(replacement);
        showToast(`🔄 已排除并自动重映射为 ${newInfo?.mard || replacement}（${newInfo?.name || ""}）`);
        store.notify("view");
      });
    });

    document.getElementById("btn-photo-restore-colors")?.addEventListener("click", () => {
      photoState.excludedCodes = [];
      recomputePhotoGrid();
      playSfx("pop");
      showToast("♻️ 已恢复全部 MARD 色号并重新生成！");
      store.notify("view");
    });

    document.getElementById("btn-photo-export-bp")?.addEventListener("click", () => {
      const photoBom = computeBeadBom(photoState.grid);
      if (photoBom.total === 0) return;
      exportBeadBlueprintPng({
        grid: photoState.grid,
        cols: photoState.cols,
        rows: photoState.rows,
        title: "照片定制拼豆图纸",
        bom: photoBom
      });
      playSfx("correct");
      showToast("📐 已导出高清带 MARD 色号坐标与采购清单 PNG！");
    });
  }

  if (ui.studioMode === "3d") {
    const viewer3d = bind3dStageEvents(main, scope);

    active3dEditAction = (r, c, action) => {
      const curUi = store.getUi();
      if (curUi.studio3dReadonly) return;
      const key = `${r},${c}`;
      const existing = curUi.freeGrid?.[key];
      const shouldErase = action === "erase" || (action === "place" && existing === curUi.freeColor);
      const color = shouldErase ? "." : curUi.freeColor;
      const nextGrid = applyBeadStroke(curUi.freeGrid, {
        r,
        c,
        size: curUi.studioSize,
        color,
        mirror: Boolean(curUi.studioMirror)
      });
      const committed = commitFreeGridWithBeads(nextGrid);
      if (!committed.ok) return;
      studioHistory.push(nextGrid);
      viewer3d?.updateBeads(nextGrid);
      playSfx("pop");
    };

    document.getElementById("btn-3d-back-atlas")?.addEventListener("click", () => {
      store.setUi({ studioMode: "atlas", studio3dReadonly: false, studioReadonlyItem: null }, "view");
      playSfx("pop");
    });

    document.getElementById("btn-3d-start-free")?.addEventListener("click", () => {
      store.setUi({ studioMode: "3d", studio3dReadonly: false, studioReadonlyItem: null, studio3dEdit: true, autoSpin3d: false }, "view");
      playSfx("pop");
    });

    document.getElementById("btn-3d-mode-edit")?.addEventListener("click", () => {
      store.setUi({ studio3dEdit: true, studio3dReadonly: false, autoSpin3d: false }, "view");
      playSfx("pop");
    });

    const switchToIronedPreview = () => {
      if (Object.keys(store.getUi().freeGrid || {}).length === 0) {
        showToast("先在 3D 钉板上放几颗豆子再预览熨烫效果吧～");
        return;
      }
      store.setUi({ studio3dEdit: false, autoSpin3d: true }, "view");
      playSfx("iron");
      burstBeadParticles(26);
    };

    document.getElementById("btn-3d-mode-preview")?.addEventListener("click", switchToIronedPreview);
    document.getElementById("btn-3d-iron-now")?.addEventListener("click", switchToIronedPreview);

    const titleInput = document.getElementById("input-studio-work-title");
    titleInput?.addEventListener("input", (e) => {
      store.setUi({ freeDraftTitle: e.target.value });
    });

    document.getElementById("btn-3d-save-draft")?.addEventListener("click", () => {
      const curUi = store.getUi();
      const curGrid = curUi.freeGrid || {};
      if (Object.keys(curGrid).length === 0) {
        showToast("画板还是空的，先放几颗豆子再存草稿吧～");
        return;
      }
      const rawTitle = (titleInput?.value || curUi.freeDraftTitle || "我的 3D 拼豆草稿").trim() || "我的 3D 拼豆草稿";
      const saved = store.actions.saveFreeDraft(rawTitle, curGrid, curUi.studioSize, curUi.activeDraftId);
      store.setUi({ activeDraftId: saved.id, freeDraftTitle: saved.title }, "view");
      playSfx("correct");
      showToast(`💾 草稿「${saved.title}」已保存！以后可随时打开继续拼～`);
    });

    document.getElementById("btn-3d-new-blank")?.addEventListener("click", () => {
      const curUi = store.getUi();
      if (!curUi.activeDraftId && Object.keys(curUi.freeGrid || {}).length > 0) {
        store.actions.adjustBeads(Object.keys(curUi.freeGrid).length);
      }
      studioHistory.reset({});
      store.setUi(
        {
          activeDraftId: null,
          freeDraftTitle: "我的 3D 拼豆作品",
          freeGrid: {},
          studio3dEdit: true,
          studio3dReadonly: false
        },
        "view"
      );
      playSfx("pop");
      showToast("✨ 已新建空白 3D 画布，开始新作品吧！");
    });

    document.getElementById("btn-3d-save-work")?.addEventListener("click", () => {
      const curUi = store.getUi();
      const curGrid = curUi.freeGrid || {};
      if (Object.keys(curGrid).length < 3) {
        showToast("至少放 3 颗豆子才能熨烫定型哦～");
        return;
      }
      const rawTitle = (titleInput?.value || curUi.freeDraftTitle || "").trim();
      const title = rawTitle || prompt("给你的 3D 原创拼豆作品起个名字吧：", "我的 3D 拼豆挂件") || "我的 3D 拼豆挂件";
      const art = store.actions.saveFreeArtwork(
        title,
        curGrid,
        new Date().toLocaleDateString(),
        curUi.studioSize,
        curUi.activeDraftId
      );
      studioHistory.reset({});
      store.setUi(
        {
          freeGrid: {},
          activeDraftId: null,
          freeDraftTitle: "我的 3D 拼豆作品",
          studioMode: "3d",
          studio3dEdit: false,
          studio3dReadonly: true,
          autoSpin3d: true,
          studioReadonlyItem: {
            grid: art.grid,
            size: art.size,
            title: `🎨 ${art.title}`
          }
        },
        "view"
      );
      playSfx("iron");
      burstBeadParticles(36);
      showToast(`🔥 「${art.title}」已正式熨烫定型（不可修改），并同步至作品墙与首页 3D 展台！`);
    });

    document.getElementById("btn-3d-tool-brush")?.addEventListener("click", () => {
      store.setUi({ studioTool: "brush" });
      viewer3d?.setBrush(store.getUi().freeColor, "brush");
      document.getElementById("btn-3d-tool-brush")?.classList.replace("btn-ghost", "btn-primary");
      document.getElementById("btn-3d-tool-eraser")?.classList.replace("btn-warning", "btn-ghost");
      playSfx("pop");
    });

    document.getElementById("btn-3d-tool-eraser")?.addEventListener("click", () => {
      store.setUi({ studioTool: "eraser" });
      viewer3d?.setBrush(store.getUi().freeColor, "eraser");
      document.getElementById("btn-3d-tool-eraser")?.classList.replace("btn-ghost", "btn-warning");
      document.getElementById("btn-3d-tool-brush")?.classList.replace("btn-primary", "btn-ghost");
      playSfx("pop");
    });

    document.getElementById("btn-3d-mirror")?.addEventListener("click", (e) => {
      const next = !store.getUi().studioMirror;
      store.setUi({ studioMirror: next });
      e.currentTarget.classList.toggle("btn-secondary", next);
      e.currentTarget.classList.toggle("btn-ghost", !next);
      playSfx("pop");
    });

    main.querySelectorAll("[data-3d-size]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextSz = Number(btn.dataset["3dSize"]);
        if (nextSz === ui.studioSize) return;
        const committed = commitFreeGridWithBeads({});
        if (!committed.ok) return;
        studioHistory.reset({});
        store.setUi({ studioSize: nextSz, freeGrid: {} }, "view");
        playSfx("pop");
      });
    });

    document.getElementById("btn-3d-undo")?.addEventListener("click", () => {
      if (!studioHistory.canUndo()) return;
      const prev = studioHistory.undo();
      const committed = commitFreeGridWithBeads(prev);
      if (!committed.ok) return;
      viewer3d?.updateBeads(prev);
      playSfx("pop");
    });

    document.getElementById("btn-3d-clear")?.addEventListener("click", () => {
      const committed = commitFreeGridWithBeads({});
      if (!committed.ok) return;
      studioHistory.push({});
      viewer3d?.updateBeads({});
      playSfx("pop");
      showToast("🧹 已清空 3D 钉板并全额退还库存拼豆！");
    });

    main.querySelectorAll("[data-3d-color-group]").forEach((btn) => {
      btn.addEventListener("click", () => {
        store.setUi({ studioColorGroup: btn.dataset["3dColorGroup"] }, "view");
      });
    });

    main.querySelectorAll("[data-studio-swatch]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const code = btn.dataset.studioSwatch;
        const info = getBeadInfo(code);
        store.setUi({ freeColor: code, studioTool: "brush" });
        viewer3d?.setBrush(code, "brush");
        main.querySelectorAll("[data-studio-swatch].active").forEach((el) => el.classList.remove("active"));
        btn.classList.add("active");
        const curLbl = document.getElementById("studio-3d-cur-color");
        if (curLbl && info) curLbl.textContent = `${info.name}（${info.mard || code}）`;
        document.getElementById("btn-3d-tool-brush")?.classList.replace("btn-ghost", "btn-primary");
        document.getElementById("btn-3d-tool-eraser")?.classList.replace("btn-warning", "btn-ghost");
        if (speakColorOn && info?.en) speak(info.en);
        playSfx("pop");
      });
    });

    main.querySelectorAll("[data-3d-bg]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const bgId = btn.dataset["3dBg"];
        const preset = STAGE_3D_BACKGROUNDS.find((b) => b.id === bgId);
        if (!preset) return;
        store.setUi({ studio3dBg: preset.id, studioNightGlow: preset.isDark }, "view");
        playSfx("pop");
      });
    });

    document.getElementById("btn-studio-charm")?.addEventListener("click", () => {
      store.setUi({ charmIdx: (ui.charmIdx + 1) % CHARM_STYLES.length }, "view");
      playSfx("pop");
    });
    document.getElementById("btn-studio-glow")?.addEventListener("click", () => {
      store.setUi({ studioNightGlow: !ui.studioNightGlow }, "view");
      playSfx("pop");
    });
  }

  // 导出带 MARD 色号坐标与采购清单的实体拼豆图纸 PNG
  document.getElementById("btn-studio-blueprint")?.addEventListener("click", () => {
    const gridToExport = ui.studioMode === "free" ? ui.freeGrid : activeBomGrid;
    const exportSize = ui.studioMode === "free" ? ui.studioSize : 9;
    const exportBom = computeBeadBom(gridToExport);
    if (exportBom.total === 0) {
      showToast("画板还是空的，先画几颗豆子或上传一张图片吧～");
      return;
    }
    const title = ui.studioMode === "free" ? "自定义拼豆图纸" : pat.name;
    exportBeadBlueprintPng({ grid: gridToExport, size: exportSize, title, bom: exportBom });
    playSfx("correct");
    showToast("📐 已导出带 MARD 色号坐标与采购清单的高清实体图纸！");
  });

  // 导出 PNG 纪念卡
  document.getElementById("btn-studio-export")?.addEventListener("click", () => {
    const hasFree = Object.keys(ui.freeGrid || {}).length > 0;
    const gridToExport =
      ui.studioMode === "free" || (ui.studioMode === "3d" && hasFree)
        ? ui.freeGrid
        : Object.keys(board.placed).length > 0
        ? board.placed
        : importPatternToGrid(activePatId, 9);
    const exportSize = ui.studioMode === "free" || (ui.studioMode === "3d" && hasFree) ? ui.studioSize : 9;
    const title = ui.studioMode === "free" || hasFree ? "我的拼豆作品" : pat.name;
    exportBeadCardPng({
      grid: gridToExport,
      size: exportSize,
      title,
      charm: charm.icon,
      nightGlow: ui.studioNightGlow
    });
    playSfx("correct");
    showToast("📸 已导出高清 PNG 拼豆纪念卡！");
  });

  // 导入当前图纸到自由画板
  document.getElementById("btn-studio-import")?.addEventListener("click", () => {
    const imported = importPatternToGrid(activePatId, ui.studioSize);
    studioHistory.push(imported);
    store.setUi({ studioMode: "free", freeGrid: imported }, "view");
    playSfx("correct");
    showToast(`📥 已将「${pat.name}」导入 ${ui.studioSize}×${ui.studioSize} 自由画板，可随意改色！`);
  });

  if (ui.studioMode === "pattern") {
    main.querySelectorAll("[data-studio-cell]").forEach((cell) => {
      cell.addEventListener("click", () => {
        if (board.ironed) return;
        const [r, c] = cell.dataset.studioCell.split(",").map(Number);
        const guideCode = pat.grid[r][c];
        if (guideCode === ".") return;
        const res = store.actions.placeBead(boardKey, cell.dataset.studioCell, guideCode);
        if (!res.ok && res.reason === "no_beads") {
          playSfx("wrong");
          showToast("库存拼豆用完啦！先回去学英语赚豆吧～");
          return;
        }
        if (res.ok) {
          playSfx("pop");
          store.notify("view");
        }
      });
    });

    document.getElementById("btn-studio-auto5")?.addEventListener("click", () => {
      const remaining = requiredCells.filter((c) => !board.placed[c.key]);
      const count = Math.min(5, remaining.length, store.getState().beads);
      if (count <= 0) return;
      for (let i = 0; i < count; i++) {
        store.actions.placeBead(boardKey, remaining[i].key, remaining[i].code);
      }
      playSfx("pop");
      burstBeadParticles(16);
      store.notify("view");
    });

    document.getElementById("btn-studio-iron")?.addEventListener("click", () => {
      store.actions.ironUnitBoard(boardKey);
      playSfx("iron");
      burstBeadParticles(42);
      store.setUi({ studioMode: "3d", autoSpin3d: true }, "view");
      showToast(`🔥 恭喜！「${pat.name}」已熨烫定型并收入作品墙！`);
    });
  }

  if (ui.studioMode === "free") {
    // 🎯 英语拼豆挑战任务事件
    document.getElementById("btn-mission-speak")?.addEventListener("click", () => {
      speak(mission.en);
    });
    document.getElementById("btn-mission-zh")?.addEventListener("click", () => {
      store.setUi({ studioShowMissionZh: !ui.studioShowMissionZh }, "view");
    });
    document.getElementById("btn-mission-next")?.addEventListener("click", () => {
      store.setUi({ studioMissionIdx: (missionIdx + 1) % BEAD_MISSIONS.length, studioShowMissionZh: false }, "view");
      playSfx("pop");
    });
    document.getElementById("btn-mission-check")?.addEventListener("click", () => {
      const curBom = computeBeadBom(ui.freeGrid);
      const usedSet = new Set(curBom.items.map((x) => x.code));
      const hasEnoughBeads = curBom.total >= (mission.minBeads || 8);
      const hasMinColors = !mission.minColors || curBom.items.length >= mission.minColors;
      const hasReqColors = (mission.requiredColors || []).every((c) => usedSet.has(c));
      if (!hasEnoughBeads || !hasMinColors || !hasReqColors) {
        playSfx("wrong");
        const missing = (mission.requiredColors || [])
          .filter((c) => !usedSet.has(c))
          .map((c) => BEAD_PALETTE[c]?.en || c)
          .join(", ");
        showToast(
          missing
            ? `还需要用到 ${missing} 颜色的豆子哦（且总数 ≥ ${mission.minBeads} 颗）！`
            : `再多拼几颗豆子（需 ≥ ${mission.minBeads} 颗${mission.minColors ? `、至少 ${mission.minColors} 种颜色` : ""}）就能交作品领奖啦！`
        );
        return;
      }
      store.actions.addBeads(5, 0, false);
      playSfx("iron");
      burstBeadParticles(32);
      speak(mission.sayEn);
      showToast(`🎉 英语拼豆挑战成功！+5 颗拼豆！“${mission.sayEn}”`);
      store.setUi({ studioMissionIdx: (missionIdx + 1) % BEAD_MISSIONS.length, studioShowMissionZh: false }, "view");
    });

    document.getElementById("btn-studio-speak-color")?.addEventListener("click", () => {
      store.setUi({ studioSpeakColor: !speakColorOn }, "view");
      playSfx("pop");
    });

    // 📸 上传任意图片智能生成拼豆底稿（用按钮显式触发 file input，兼容所有浏览器）
    const fileInput = document.getElementById("input-studio-image");
    document.getElementById("btn-studio-upload")?.addEventListener("click", () => {
      if (fileInput) {
        fileInput.value = "";
        fileInput.click();
      }
    });

    fileInput?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const targetSize = ui.studioSize < 16 ? 20 : ui.studioSize;
      try {
        const { grid: generated, img, previewUrl } = await convertImageFileToBeadGrid(file, targetSize, {
          autoRemoveBg: false,
          cleanNoise: true
        });
        if (lastUploadedPhoto?.previewUrl) {
          URL.revokeObjectURL(lastUploadedPhoto.previewUrl);
        }
        lastUploadedPhoto = { img, previewUrl };
        studioHistory.push(generated);
        store.setUi({ studioSize: targetSize, freeGrid: generated }, "view");
        playSfx("iron");
        burstBeadParticles(28);
        const resBom = computeBeadBom(generated);
        showToast(`📸 已转为 ${targetSize}×${targetSize} 拼豆底稿（${resBom.items.length} 色 · ${resBom.total} 颗豆）！`);
      } catch (err) {
        showToast(err?.message || "图片转换失败，请换一张 JPG/PNG 图片试试～");
      } finally {
        e.target.value = "";
      }
    });

    document.getElementById("btn-studio-rmbg")?.addEventListener("click", () => {
      const cleaned = removeBackgroundFloodFill(ui.freeGrid, ui.studioSize);
      studioHistory.push(cleaned);
      store.setUi({ freeGrid: cleaned }, "view");
      playSfx("pop");
      showToast("✂️ 已自动剥离外部背景！");
    });

    document.getElementById("btn-studio-denoise")?.addEventListener("click", () => {
      const denoised = mergeNoiseBeads(ui.freeGrid, ui.studioSize);
      studioHistory.push(denoised);
      store.setUi({ freeGrid: denoised }, "view");
      playSfx("pop");
      showToast("✨ 已合并清理孤立杂色点！");
    });

    document.getElementById("btn-studio-mard")?.addEventListener("click", () => {
      store.setUi({ studioShowMard: !ui.studioShowMard }, "view");
      playSfx("pop");
    });

    main.querySelectorAll("[data-exclude-color]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const code = btn.dataset.excludeColor;
        const { grid: remapped, replacement } = excludeAndRemapColor(ui.freeGrid, code);
        studioHistory.push(remapped);
        store.setUi({ freeGrid: remapped }, "view");
        playSfx("pop");
        const oldInfo = BEAD_PALETTE[code];
        const newInfo = BEAD_PALETTE[replacement];
        showToast(`🔄 已将 ${oldInfo?.mard || code} 替换为最接近的 ${newInfo?.mard || replacement}（${newInfo?.name || ""}）`);
      });
    });

    main.querySelectorAll("[data-studio-size]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextSize = Number(btn.dataset.studioSize);
        if (nextSize === ui.studioSize) return;
        if (lastUploadedPhoto?.img) {
          const regenerated = pixelateImageElement(lastUploadedPhoto.img, nextSize, {
            autoRemoveBg: false,
            cleanNoise: true
          });
          studioHistory.push(regenerated);
          store.setUi({ studioSize: nextSize, freeGrid: regenerated }, "view");
          showToast(`📐 已将原图重新生成为 ${nextSize}×${nextSize} 拼豆底稿！`);
        } else {
          studioHistory.reset({});
          store.setUi({ studioSize: nextSize, freeGrid: {} }, "view");
        }
      });
    });

    main.querySelectorAll("[data-studio-tool]").forEach((btn) => {
      btn.addEventListener("click", () => {
        store.setUi({ studioTool: btn.dataset.studioTool }, "view");
      });
    });

    document.getElementById("btn-studio-mirror")?.addEventListener("click", () => {
      store.setUi({ studioMirror: !ui.studioMirror }, "view");
      playSfx("pop");
    });

    document.getElementById("btn-studio-undo")?.addEventListener("click", () => {
      if (!studioHistory.canUndo()) return;
      const prev = studioHistory.undo();
      const committed = commitFreeGridWithBeads(prev);
      if (!committed.ok) return;
      store.notify("view");
      playSfx("pop");
    });

    document.getElementById("btn-studio-redo")?.addEventListener("click", () => {
      if (!studioHistory.canRedo()) return;
      const next = studioHistory.redo();
      const committed = commitFreeGridWithBeads(next);
      if (!committed.ok) return;
      store.notify("view");
      playSfx("pop");
    });

    main.querySelectorAll("[data-color-group]").forEach((btn) => {
      btn.addEventListener("click", () => {
        store.setUi({ studioColorGroup: btn.dataset.colorGroup }, "view");
      });
    });

    main.querySelectorAll("[data-studio-swatch]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const code = btn.dataset.studioSwatch;
        const info = getBeadInfo(code);
        const nextTool = ui.studioTool === "eraser" ? "brush" : ui.studioTool;
        store.setUi({ freeColor: code, studioTool: nextTool }, "view");
        if (speakColorOn && info?.en) {
          speak(info.en);
          showToast(`🎨 ${info.en} · ${info.name}（${info.mard || code}）`);
        }
      });
    });

    const applyAt = (key, pushSnapshot = true) => {
      const [r, c] = key.split(",").map(Number);
      const curUi = store.getUi();
      const color = curUi.studioTool === "eraser" ? "." : curUi.freeColor;
      const nextGrid =
        curUi.studioTool === "fill"
          ? floodFillGrid(curUi.freeGrid, { r, c, size, color })
          : applyBeadStroke(curUi.freeGrid, { r, c, size, color, mirror: curUi.studioMirror });
      const committed = commitFreeGridWithBeads(nextGrid);
      if (!committed.ok) {
        ui.isPointerDown = false;
        return;
      }
      if (pushSnapshot) studioHistory.push(nextGrid);
      playSfx("pop");
      store.notify("view");
    };

    main.querySelectorAll("[data-studio-free]").forEach((cell) => {
      cell.addEventListener("mousedown", () => {
        ui.isPointerDown = ui.studioTool !== "fill";
        applyAt(cell.dataset.studioFree, true);
      });
      cell.addEventListener("mouseenter", () => {
        if (ui.isPointerDown && ui.studioTool !== "fill") {
          applyAt(cell.dataset.studioFree, false);
        }
      });
    });

    window.addEventListener(
      "mouseup",
      () => {
        if (ui.isPointerDown) {
          ui.isPointerDown = false;
          studioHistory.push(store.getUi().freeGrid);
        }
      },
      { signal: scope.signal }
    );

    document.getElementById("btn-studio-clear")?.addEventListener("click", () => {
      if (lastUploadedPhoto?.previewUrl) URL.revokeObjectURL(lastUploadedPhoto.previewUrl);
      lastUploadedPhoto = null;
      const committed = commitFreeGridWithBeads({});
      if (!committed.ok) return;
      studioHistory.push({});
      store.notify("view");
      showToast("🧹 已清空画板并全额退还库存拼豆！");
    });

    document.getElementById("btn-studio-save")?.addEventListener("click", () => {
      const curUi = store.getUi();
      if (Object.keys(curUi.freeGrid).length < 3) {
        showToast("先在底板上多放 3 颗豆子再熨烫定型吧～");
        return;
      }
      const title =
        prompt("给你的原创拼豆作品起个名字（熨烫后将不可修改）：", curUi.freeDraftTitle || "我的像素挂件") ||
        "我的像素挂件";
      const art = store.actions.saveFreeArtwork(
        title,
        curUi.freeGrid,
        new Date().toLocaleDateString(),
        curUi.studioSize,
        curUi.activeDraftId
      );
      studioHistory.reset({});
      store.setUi(
        {
          freeGrid: {},
          activeDraftId: null,
          freeDraftTitle: "我的 3D 拼豆作品",
          studioMode: "3d",
          studio3dEdit: false,
          studio3dReadonly: true,
          autoSpin3d: true,
          studioReadonlyItem: {
            grid: art.grid,
            size: art.size,
            title: `🎨 ${art.title}`
          }
        },
        "view"
      );
      playSfx("iron");
      burstBeadParticles(36);
      showToast(`🔥 「${art.title}」已熨烫定型（不可修改），并加入作品墙与首页 3D 展台！`);
    });
  }
}
