// 全屏沉浸式 3D 多层立体拼豆创作工坊（100vw × 100vh 3D 桌面 + 悬浮磨砂工具条 + Z/Y 轴真立体堆叠）
import { BEAD_SHAPES, STAGE_3D_BACKGROUNDS } from "../data/progression.js";
import { store } from "../store/index.js";
import { playSfx, speak } from "../services/audio.js";
import { burstBeadParticles } from "../services/fx-canvas.js";
import { mountBeadWorkshop3d } from "../services/three-bead-workshop.js";
import {
  getVoxelGridStats,
  makeBeadKey,
  MAX_VOXEL_LAYERS,
  VOXEL_3D_TEMPLATES
} from "../utils/bead-voxel.js";
import { FULL_PHOTO_PALETTE, getBeadInfo } from "../utils/image-to-bead.js";
import { escapeHtml, showToast } from "../utils/dom.js";
import { renderBgmButtonHtml } from "../services/bgm.js";
import { renderFullscreenButtonHtml } from "../utils/fullscreen.js";

const COLOR_GROUPS = [
  { id: "all", label: "全部72" },
  { id: "pink", label: "红粉" },
  { id: "warm", label: "橙黄" },
  { id: "green", label: "绿青" },
  { id: "blue", label: "蓝紫" },
  { id: "neutral", label: "肤棕灰" }
];

function classifyColorGroup(hex) {
  const n = parseInt((hex || "#ffffff").replace("#", ""), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const sat = max === 0 ? 0 : (max - min) / max;
  if (sat < 0.22 || max < 55) return "neutral";
  let hue = 0;
  if (max === r) hue = ((g - b) / (max - min)) * 60;
  else if (max === g) hue = (2 + (b - r) / (max - min)) * 60;
  else hue = (4 + (r - g) / (max - min)) * 60;
  if (hue < 0) hue += 360;
  if (hue >= 315 || hue < 15) return "pink";
  if (hue >= 15 && hue < 70) return "warm";
  if (hue >= 70 && hue < 180) return "green";
  return "blue";
}

const WORKSHOP_SIZES = [
  { size: 9, label: "9×9 迷你板" },
  { size: 12, label: "12×12 标准小板" },
  { size: 16, label: "16×16 进阶板" },
  { size: 20, label: "20×20 中大板" },
  { size: 24, label: "24×24 创作板" },
  { size: 29, label: "29×29 标准大板" },
  { size: 36, label: "36×36 超大双拼板" },
  { size: 48, label: "48×48 巨幅创作板" }
];

export function renderFull3dWorkshop(main, scope, { onExit, onSwitchClassic }) {
  const state = store.getState();
  const ui = store.getUi();

  const size = WORKSHOP_SIZES.some((s) => s.size === ui.studioSize) ? ui.studioSize : 12;
  const curBgId = state.worldBg || ui.studio3dBg || "cream";
  const curBg = STAGE_3D_BACKGROUNDS.find((b) => b.id === curBgId) || STAGE_3D_BACKGROUNDS[0];
  const curShape = BEAD_SHAPES.find((s) => s.id === (state.beadShape || "round")) || BEAD_SHAPES[0];
  const activeColor = ui.freeColor || "R";
  const paletteList = Object.entries(FULL_PHOTO_PALETTE)
    .filter(([code]) => code !== ".")
    .map(([code, info]) => ({ code, ...info }));
  const activeColorInfo = getBeadInfo(activeColor) || paletteList[0];
  const activeTool = ui.studioTool === "eraser" ? "eraser" : "brush";
  const stackMode = ui.workshopStackMode || "free"; // "free" | "layer"
  const activeLayer = Math.max(0, Math.min(MAX_VOXEL_LAYERS - 1, Number(ui.workshopActiveLayer) || 0));
  const drawerOpen = ui.workshopDrawerOpen !== false;
  const cleanView = Boolean(ui.workshopCleanView);
  const speakColorOn = ui.studioSpeakColor !== false;
  const isIronedPreview = Boolean(ui.workshopIronPreview);
  const activeTemplateId = ui.workshopTemplateId || "";
  const activeTemplate = VOXEL_3D_TEMPLATES.find((t) => t.id === activeTemplateId) || null;
  const activeColorGroup = ui.studioColorGroup || "all";

  const stats = getVoxelGridStats(ui.freeGrid);
  const undoStack = (ui._workshopUndoStack = ui._workshopUndoStack || []);
  const drafts = Array.isArray(state.freeDrafts) ? state.freeDrafts : [];
  const draftPickerHtml =
    drafts.length > 0
      ? `<select id="select-ws3d-draft" class="ws3d-title-input" style="margin-top:6px;" aria-label="载入已保存的草稿">
           <option value="">📂 载入已保存草稿（${drafts.length} 份）…</option>
           ${drafts
             .map(
               (d) =>
                 `<option value="${escapeHtml(d.id)}" ${ui.activeDraftId === d.id ? "selected" : ""}>📝 ${escapeHtml(d.title)} (${Object.keys(d.grid || {}).length} 豆)</option>`
             )
             .join("")}
         </select>`
      : "";

  const filteredPalette =
    activeColorGroup === "all"
      ? paletteList
      : paletteList.filter((p) => classifyColorGroup(p.hex) === activeColorGroup);

  const colorSwatchesHtml = filteredPalette
    .map(
      (p) => `
      <button type="button"
              class="ws3d-swatch ${activeColor === p.code ? "active" : ""}"
              style="background:${p.hex};"
              data-ws-color="${p.code}"
              title="${escapeHtml(p.name)} · ${escapeHtml(p.en)} (${p.mard})"></button>
    `
    )
    .join("");

  const colorGroupTabsHtml = COLOR_GROUPS.map(
    (g) => `
      <button type="button" class="ws3d-group-tab ${activeColorGroup === g.id ? "active" : ""}" data-ws-group="${g.id}">
        ${g.label}
      </button>
    `
  ).join("");

  main.innerHTML = `
    <section class="ws3d-shell ${cleanView ? "is-clean-view" : ""}">
      <div class="ws3d-canvas-host" id="ws3d-canvas-host"></div>

      <!-- 顶部极简磨砂悬浮栏 -->
      <header class="ws3d-topbar">
        <div class="ws3d-topbar-left">
          <button type="button" class="btn btn-ghost btn-sm" id="btn-ws3d-exit">← 退出工坊</button>
          <div class="ws3d-brand-pill">
            <span>🧊</span>
            <b>全 3D 立体拼豆工坊</b>
          </div>
          <span class="ws3d-stat-pill" id="ws3d-stat-pill">
            🫧 库存 <b>${state.beads}</b> · 已拼 <b>${stats.count}</b> 颗 · 最高 <b>${stats.maxLayer + 1}</b> 层
          </span>
        </div>

        <div class="ws3d-topbar-right">
          <button type="button" class="btn btn-ghost btn-sm" id="btn-ws3d-shape" title="切换拼豆形状：圆豆 / 方豆 / 星豆 / 爱豆">
            ${curShape.icon} ${escapeHtml(curShape.name)}
          </button>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-ws3d-bg" title="切换 3D 灯光与工坊背景">
            ${curBg.icon} ${escapeHtml(curBg.name)}
          </button>
          <button type="button" class="btn ${activeTemplate ? "btn-warning" : "btn-ghost"} btn-sm" id="btn-ws3d-template" title="切换 3D 立体虚影底稿，跟着虚影轻松堆出立体作品">
            ${activeTemplate ? `${activeTemplate.icon} ${activeTemplate.name}` : "📐 3D 底稿"}
          </button>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-ws3d-clean" title="收起/展开所有悬浮工具条">
            ${cleanView ? "🧰 显示工具" : "👁️ 纯净全屏"}
          </button>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-ws3d-classic" title="切换回经典分栏工坊（含 2D 画板、照片转图纸、图鉴）">
            📋 经典工坊
          </button>
          ${renderBgmButtonHtml()}
          ${renderFullscreenButtonHtml()}
        </div>
      </header>

      <!-- 右侧可收起悬浮调色与保存抽屉 -->
      <aside class="ws3d-drawer ${drawerOpen ? "is-open" : "is-collapsed"}">
        <button type="button" class="ws3d-drawer-toggle" id="btn-ws3d-drawer-toggle" title="展开/收起颜色与作品抽屉">
          <span class="ws3d-active-dot" style="background:${activeColorInfo.hex};"></span>
          <span>${drawerOpen ? "收起 ▸" : `🎨 ${escapeHtml(activeColorInfo.en || activeColorInfo.name)}`}</span>
        </button>

        <div class="ws3d-drawer-body">
          <div class="ws3d-section">
            <div class="ws3d-sec-head">
              <b>🎨 72 色拼豆盒</b>
              <span class="ws3d-en-tag" id="ws3d-active-color-label">${escapeHtml(activeColorInfo.en || "")} (${activeColorInfo.mard || ""})</span>
            </div>
            <div class="ws3d-group-tabs">${colorGroupTabsHtml}</div>
            <div class="ws3d-swatch-grid">${colorSwatchesHtml}</div>
            <div class="ws3d-mini-row" style="margin-top:8px;">
              <button type="button" class="btn ${speakColorOn ? "btn-primary" : "btn-ghost"} btn-sm" id="btn-ws3d-speak" style="width:100%;">
                🔊 英语报色${speakColorOn ? "：开" : "：关"}
              </button>
            </div>
          </div>

          <div class="ws3d-section">
            <div class="ws3d-sec-head">
              <b>✨ 作品草稿与 3D 熨烫</b>
            </div>
            <input type="text"
                   id="input-ws3d-title"
                   class="ws3d-title-input"
                   maxlength="24"
                   value="${escapeHtml(ui.freeDraftTitle || "我的 3D 立体拼豆")}"
                   placeholder="给 3D 立体作品起个名字…" />
            ${draftPickerHtml}
            <div class="ws3d-mini-row" style="margin-top:8px;">
              <button type="button" class="btn btn-secondary btn-sm" id="btn-ws3d-save-draft" style="flex:1;">💾 存草稿</button>
              <button type="button" class="btn ${isIronedPreview ? "btn-warning" : "btn-ghost"} btn-sm" id="btn-ws3d-iron-preview" style="flex:1;">
                ${isIronedPreview ? "✏️ 继续拼" : "✨ 熨烫预览"}
              </button>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="btn-ws3d-iron-save" style="width:100%; margin-top:6px;">
              🔥 熨烫定型并收入作品墙
            </button>
          </div>
        </div>
      </aside>

      <!-- 底部悬停坐标提示 -->
      <div class="ws3d-hover-pill" id="ws3d-hover-pill">
        💡 点击钉板放豆 · 点已有拼豆顶部自动向上堆叠 · 拖拽 360° 旋转 · 右键擦豆退还
      </div>

      <!-- 底部悬浮磨砂操作坞 -->
      <div class="ws3d-bottom-dock">
        <div class="ws3d-dock-group">
          <button type="button" class="btn ${activeTool === "brush" ? "btn-primary" : "btn-ghost"} btn-sm" id="btn-ws3d-brush">🧱 堆叠放豆</button>
          <button type="button" class="btn ${activeTool === "eraser" ? "btn-secondary" : "btn-ghost"} btn-sm" id="btn-ws3d-eraser">🧽 擦除退豆</button>
          <button type="button" class="btn ${ui.studioMirror ? "btn-success" : "btn-ghost"} btn-sm" id="btn-ws3d-mirror">🪞 对称${ui.studioMirror ? "开" : ""}</button>
        </div>

        <div class="ws3d-dock-divider"></div>

        <div class="ws3d-dock-group">
          <button type="button" class="btn ${stackMode === "free" ? "btn-primary" : "btn-ghost"} btn-sm" id="btn-ws3d-mode-free" title="点击已有拼豆的表面自动向上/向旁堆叠">🗼 自由堆叠</button>
          <button type="button" class="btn ${stackMode === "layer" ? "btn-warning" : "btn-ghost"} btn-sm" id="btn-ws3d-mode-layer" title="锁定在指定高度层平面上整齐拼豆">🥞 锁定层</button>
          ${
            stackMode === "layer"
              ? `<button type="button" class="btn btn-ghost btn-sm" id="btn-ws3d-layer-down" ${activeLayer <= 0 ? "disabled" : ""}>▼</button>
                 <span class="ws3d-layer-badge" id="ws3d-layer-badge">第 ${activeLayer + 1} 层</span>
                 <button type="button" class="btn btn-ghost btn-sm" id="btn-ws3d-layer-up" ${activeLayer >= MAX_VOXEL_LAYERS - 1 ? "disabled" : ""}>▲</button>`
              : ""
          }
        </div>

        <div class="ws3d-dock-divider"></div>

        <div class="ws3d-dock-group">
          <select id="select-ws3d-size" class="ws3d-size-select" aria-label="选择 3D 拼豆盘尺寸" title="切换 3D 拼豆盘尺寸（最大支持 48×48 巨幅板）">
            ${WORKSHOP_SIZES.map(
              (item) => `<option value="${item.size}" ${size === item.size ? "selected" : ""}>📐 ${item.label}</option>`
            ).join("")}
          </select>
        </div>

        <div class="ws3d-dock-divider"></div>

        <div class="ws3d-dock-group">
          <button type="button" class="btn btn-ghost btn-sm" id="btn-ws3d-undo" title="撤销上一步并退豆">↩️ 撤销</button>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-ws3d-clear" title="清空画板并全额退还拼豆">🧹 清空</button>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-ws3d-spin">🔄 旋转</button>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-ws3d-reset">🎯 重置</button>
        </div>
      </div>
    </section>
  `;

  const host = document.getElementById("ws3d-canvas-host");
  const statPill = document.getElementById("ws3d-stat-pill");
  const hoverPill = document.getElementById("ws3d-hover-pill");

  const refreshStatsPill = () => {
    const s = store.getState();
    const st = getVoxelGridStats(ui.freeGrid);
    if (statPill) {
      statPill.innerHTML = `🫧 库存 <b>${s.beads}</b> · 已拼 <b>${st.count}</b> 颗 · 最高 <b>${st.maxLayer + 1}</b> 层`;
    }
  };

  const applyVoxelEdit = (r, c, y, mode) => {
    const currentGrid = ui.freeGrid || {};
    const targets = [{ r, c, y }];
    if (ui.studioMirror) {
      const mc = size - 1 - c;
      if (mc !== c) targets.push({ r, c: mc, y });
    }

    const nextGrid = Object.assign({}, currentGrid);
    let deltaBeads = 0; // 正数=消耗，负数=退还
    let changed = false;

    for (const t of targets) {
      const key = makeBeadKey(t.r, t.c, t.y);
      const existed = Boolean(nextGrid[key]);
      if (mode === "erase") {
        if (existed) {
          delete nextGrid[key];
          deltaBeads -= 1;
          changed = true;
        }
      } else {
        const brushCode = ui.freeColor || "R";
        if (existed && nextGrid[key] === brushCode) continue;
        if (!existed) deltaBeads += 1;
        nextGrid[key] = brushCode;
        changed = true;
      }
    }

    if (!changed) return;

    if (deltaBeads > 0) {
      const spend = store.actions.adjustBeads(-deltaBeads);
      if (!spend.ok) {
        playSfx("wrong");
        showToast(`库存拼豆不足（需要 ${deltaBeads} 颗，当前 ${store.getState().beads} 颗），快去学英语赚豆吧！`);
        return;
      }
    } else if (deltaBeads < 0) {
      store.actions.adjustBeads(-deltaBeads);
    }

    undoStack.push({ prevGrid: Object.assign({}, currentGrid), deltaBeads });
    if (undoStack.length > 40) undoStack.shift();

    ui.freeGrid = nextGrid;
    workshopApi?.updateGrid(nextGrid);
    playSfx(mode === "erase" ? "click" : "pop");
    refreshStatsPill();
  };

  const guideMap = activeTemplate ? activeTemplate.build(size) : null;
  let spinning = false;

  const workshopApi = mountBeadWorkshop3d(host, {
    size,
    bgId: curBgId,
    beadShape: curShape.id,
    isIroned: isIronedPreview,
    activeColor,
    tool: activeTool,
    stackMode,
    activeLayer,
    grid: ui.freeGrid || {},
    guideMap,
    onVoxelAction: applyVoxelEdit,
    onHoverChange(target) {
      if (!hoverPill) return;
      if (!target) {
        hoverPill.textContent = "💡 点击钉板放豆 · 点已有拼豆顶部自动向上堆叠 · 拖拽 360° 旋转 · 右键擦豆退还";
        return;
      }
      hoverPill.textContent =
        target.mode === "erase"
          ? `🧽 准备擦除：第 ${target.y + 1} 层 (${target.r + 1}, ${target.c + 1}) · 点击退还 1 颗豆`
          : `🧱 准备放置：第 ${target.y + 1} 层 (${target.r + 1}, ${target.c + 1}) · 消耗 1 颗豆`;
    }
  });
  scope.onCleanup(() => workshopApi?.dispose());

  // 顶部栏交互
  document.getElementById("btn-ws3d-exit")?.addEventListener("click", () => {
    playSfx("pop");
    onExit?.();
  });
  document.getElementById("btn-ws3d-classic")?.addEventListener("click", () => {
    playSfx("pop");
    onSwitchClassic?.();
  });
  document.getElementById("btn-ws3d-shape")?.addEventListener("click", () => {
    playSfx("pop");
    const next = store.actions.cycleBeadShape();
    showToast(`${next.icon} 已切换拼豆造型：${next.name}！`);
  });
  document.getElementById("btn-ws3d-bg")?.addEventListener("click", () => {
    playSfx("pop");
    const nextBg = store.actions.cycleWorldBg();
    showToast(`${nextBg.icon} 已切换 3D 场景主题：${nextBg.name}`);
  });
  document.getElementById("btn-ws3d-template")?.addEventListener("click", () => {
    playSfx("pop");
    const ids = ["", ...VOXEL_3D_TEMPLATES.map((t) => t.id)];
    const idx = ids.indexOf(activeTemplateId);
    const nextId = ids[(idx + 1) % ids.length];
    const nextTpl = VOXEL_3D_TEMPLATES.find((t) => t.id === nextId);
    store.setUi({ workshopTemplateId: nextId }, "view");
    showToast(
      nextTpl
        ? `${nextTpl.icon} 已开启「${nextTpl.name}」3D 立体虚影底稿，跟着虚影往上叠豆吧！`
        : "已关闭 3D 虚影底稿，自由立体创作！"
    );
  });
  document.getElementById("btn-ws3d-clean")?.addEventListener("click", () => {
    playSfx("pop");
    store.setUi({ workshopCleanView: !cleanView }, "view");
  });

  // 右侧抽屉交互
  document.getElementById("btn-ws3d-drawer-toggle")?.addEventListener("click", () => {
    playSfx("click");
    store.setUi({ workshopDrawerOpen: !drawerOpen }, "view");
  });
  main.querySelectorAll("[data-ws-group]").forEach((btn) => {
    btn.addEventListener("click", () => {
      store.setUi({ studioColorGroup: btn.dataset.wsGroup }, "view");
    });
  });
  main.querySelectorAll("[data-ws-color]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const code = btn.dataset.wsColor;
      const info = getBeadInfo(code);
      ui.freeColor = code;
      ui.studioTool = "brush";
      workshopApi?.setBrushColor(code);
      workshopApi?.setTool("brush");
      main.querySelectorAll("[data-ws-color]").forEach((b) => b.classList.toggle("active", b.dataset.wsColor === code));
      const dot = main.querySelector(".ws3d-active-dot");
      if (dot && info) dot.style.background = info.hex;
      const label = document.getElementById("ws3d-active-color-label");
      if (label && info) label.textContent = `${info.en || ""} (${info.mard || ""})`;
      playSfx("click");
      if (speakColorOn && info?.en) speak(info.en);
    });
  });
  document.getElementById("btn-ws3d-speak")?.addEventListener("click", () => {
    store.setUi({ studioSpeakColor: !speakColorOn }, "view");
  });
  document.getElementById("input-ws3d-title")?.addEventListener("input", (e) => {
    ui.freeDraftTitle = e.target.value;
  });
  document.getElementById("select-ws3d-draft")?.addEventListener("change", (e) => {
    const id = e.target.value;
    if (!id) return;
    const found = (store.getState().freeDrafts || []).find((d) => d.id === id);
    if (!found) return;
    undoStack.length = 0;
    playSfx("pop");
    store.setUi(
      {
        freeGrid: Object.assign({}, found.grid || {}),
        studioSize: found.size || 12,
        activeDraftId: found.id,
        freeDraftTitle: found.title || "我的 3D 立体拼豆",
        workshopIronPreview: false
      },
      "view"
    );
    showToast(`📂 已载入 3D 草稿「${found.title}」，可继续立体创作！`);
  });
  document.getElementById("btn-ws3d-save-draft")?.addEventListener("click", () => {
    const count = getVoxelGridStats(ui.freeGrid).count;
    if (count < 1) {
      showToast("先放几颗 3D 拼豆再保存草稿哦～");
      return;
    }
    const title = (document.getElementById("input-ws3d-title")?.value || "").trim() || "我的 3D 立体拼豆";
    const saved = store.actions.saveFreeDraft(title, ui.freeGrid, size, ui.activeDraftId || null);
    ui.activeDraftId = saved.id;
    ui.freeDraftTitle = saved.title;
    playSfx("correct");
    showToast(`💾 已保存 3D 立体草稿「${saved.title}」（${count} 颗豆）！`);
  });
  document.getElementById("btn-ws3d-iron-preview")?.addEventListener("click", () => {
    playSfx("pop");
    store.setUi({ workshopIronPreview: !isIronedPreview }, "view");
  });
  document.getElementById("btn-ws3d-iron-save")?.addEventListener("click", () => {
    const count = getVoxelGridStats(ui.freeGrid).count;
    if (count < 3) {
      showToast("至少放 3 颗 3D 拼豆再熨烫定型哦～");
      return;
    }
    const title = (document.getElementById("input-ws3d-title")?.value || "").trim() || "我的 3D 立体拼豆";
    store.actions.saveFreeArtwork(
      title,
      ui.freeGrid,
      new Date().toLocaleDateString(),
      size,
      ui.activeDraftId || null
    );
    playSfx("iron");
    burstBeadParticles(42);
    showToast(`🔥 3D 立体作品「${title}」已熨烫定型并收入作品墙！`);
    undoStack.length = 0;
    store.setUi(
      {
        freeGrid: {},
        activeDraftId: null,
        freeDraftTitle: "我的 3D 立体拼豆",
        workshopIronPreview: false
      },
      "view"
    );
  });

  // 底部操作坞交互
  document.getElementById("btn-ws3d-brush")?.addEventListener("click", () => {
    store.setUi({ studioTool: "brush" }, "view");
  });
  document.getElementById("btn-ws3d-eraser")?.addEventListener("click", () => {
    store.setUi({ studioTool: "eraser" }, "view");
  });
  document.getElementById("btn-ws3d-mirror")?.addEventListener("click", () => {
    playSfx("pop");
    store.setUi({ studioMirror: !ui.studioMirror }, "view");
  });
  document.getElementById("btn-ws3d-mode-free")?.addEventListener("click", () => {
    playSfx("pop");
    store.setUi({ workshopStackMode: "free" }, "view");
  });
  document.getElementById("btn-ws3d-mode-layer")?.addEventListener("click", () => {
    playSfx("pop");
    store.setUi({ workshopStackMode: "layer" }, "view");
  });
  document.getElementById("btn-ws3d-layer-down")?.addEventListener("click", () => {
    playSfx("click");
    store.setUi({ workshopActiveLayer: Math.max(0, activeLayer - 1) }, "view");
  });
  document.getElementById("btn-ws3d-layer-up")?.addEventListener("click", () => {
    playSfx("click");
    store.setUi({ workshopActiveLayer: Math.min(MAX_VOXEL_LAYERS - 1, activeLayer + 1) }, "view");
  });
  document.getElementById("select-ws3d-size")?.addEventListener("change", (e) => {
    const nextSize = Number(e.target.value);
    if (!nextSize || nextSize === size) return;
    playSfx("pop");
    store.setUi({ studioSize: nextSize }, "view");
    showToast(`📐 已切换 3D 钉板尺寸为 ${nextSize}×${nextSize}！`);
  });
  document.getElementById("btn-ws3d-undo")?.addEventListener("click", () => {
    if (!undoStack.length) {
      showToast("已经撤销到最初状态啦～");
      return;
    }
    const last = undoStack.pop();
    if (last.deltaBeads !== 0) {
      store.actions.adjustBeads(last.deltaBeads);
    }
    ui.freeGrid = last.prevGrid;
    workshopApi?.updateGrid(ui.freeGrid);
    playSfx("click");
    refreshStatsPill();
  });
  document.getElementById("btn-ws3d-clear")?.addEventListener("click", () => {
    const count = getVoxelGridStats(ui.freeGrid).count;
    if (count === 0) return;
    store.actions.adjustBeads(count);
    undoStack.length = 0;
    ui.freeGrid = {};
    workshopApi?.updateGrid({});
    playSfx("pop");
    refreshStatsPill();
    showToast(`🧹 已清空 3D 画板，并全额退还 ${count} 颗拼豆！`);
  });
  document.getElementById("btn-ws3d-spin")?.addEventListener("click", (e) => {
    spinning = !spinning;
    workshopApi?.setAutoSpin(spinning);
    e.currentTarget.textContent = spinning ? "⏸️ 停转" : "🔄 旋转";
  });
  document.getElementById("btn-ws3d-reset")?.addEventListener("click", () => {
    spinning = false;
    workshopApi?.resetCamera();
    const spBtn = document.getElementById("btn-ws3d-spin");
    if (spBtn) spBtn.textContent = "🔄 旋转";
    playSfx("click");
  });
}
