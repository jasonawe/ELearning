import { BEAD_PATTERNS } from "../data/patterns.js";
import { store } from "../store/index.js";
import { getCurrentUnit, getUnitBoard, getUnitStageStatus } from "../store/selectors.js";
import { speak } from "../services/audio.js";
import { spawnCardHoverBeads } from "../services/fx-canvas.js";
import { escapeHtml } from "../utils/dom.js";
import { getPatternRequiredCells } from "../utils/helpers.js";
import { printUnitSheet } from "./print-sheet.js";
import { getStageDef, STAGES } from "./stages/index.js";
import { renderStage3dMode } from "./stages/stage-3d.js";

export function openUnit(unitId, stage = "cards") {
  store.resetStageUi();
  store.setUi({
    page: "unit",
    unitId,
    stage,
    cardIdx: 0,
    cardFlipped: false
  });
  const unit = getCurrentUnit(store.getState(), store.getUi());
  STAGES.forEach((s) => {
    if (s.init) s.init(unit);
  });
  store.notify("view");
}

export function switchStage(stageId) {
  const unit = getCurrentUnit(store.getState(), store.getUi());
  const stageDef = getStageDef(stageId);
  store.resetStageUi();
  store.setUi({ stage: stageDef.id });
  if (stageDef.init) stageDef.init(unit);
  store.notify("view");
}

export function renderUnit(main, scope) {
  const state = store.getState();
  const ui = store.getUi();
  const unit = getCurrentUnit(state, ui);
  const pat = BEAD_PATTERNS[unit.patternId];
  const board = getUnitBoard(state, unit.id);
  const reqCount = getPatternRequiredCells(unit.patternId).length;
  const placedCount = Object.keys(board.placed || {}).length;

  const patternsHtml = (unit.focusPatterns || [])
    .map(
      (p, idx) => `
      <div class="pattern-line" data-speak-pattern="${idx}" title="点击听核心句型朗读">
        🔊 ${escapeHtml(p.pre)} <span class="pattern-slot">${escapeHtml(p.key)}</span> ${escapeHtml(p.post || "")}
      </div>
    `
    )
    .join("");

  const trapHtml = unit.trap
    ? `
      <div class="focus-card focus-trap-card">
        <div class="focus-card-title">🚦 易错红绿灯（别踩坑！）</div>
        <div class="trap-compare">
          <div class="trap-wrong">❌ ${escapeHtml(unit.trap.wrong)}</div>
          <div class="trap-right">✅ ${escapeHtml(unit.trap.right)}</div>
        </div>
        <div class="trap-why">💡 ${escapeHtml(unit.trap.why)}</div>
      </div>
    `
    : "";

  const projectHtml = unit.project
    ? `
      <div class="focus-card focus-project-card">
        <div class="focus-card-title">🌟 新教材 Project 小任务</div>
        <div class="focus-project-text">${escapeHtml(unit.project)}</div>
      </div>
    `
    : "";

  const stageStatus = getUnitStageStatus(state, unit);
  const tabsHtml = STAGES.map((s) => {
    const icon = s.isBeadTab ? (stageStatus.allCleared ? (pat ? pat.emoji : s.icon) : "🔒") : s.icon;
    let label = s.label;
    if (s.isBeadTab) {
      label = stageStatus.allCleared
        ? `${s.label} (${placedCount}/${reqCount})`
        : `${s.label} (${stageStatus.doneCount}/5解锁)`;
    } else if (stageStatus[s.id]) {
      label = `${s.label} ✅`;
    }
    return `
      <button class="stage-tab ${s.isBeadTab ? "bead-tab" : ""} ${ui.stage === s.id ? "active" : ""}" data-stage="${s.id}">
        <span class="tab-icon">${icon}</span>
        <span>${label}</span>
      </button>
    `;
  }).join("");

  const firstPattern = (unit.focusPatterns || [])[0];
  const summaryPreview = firstPattern
    ? `${firstPattern.pre} ${firstPattern.key} ${firstPattern.post || ""}`
    : `${unit.zhTitle} 核心重点`;

  main.innerHTML = `
    <div class="unit-header-bar">
      <div class="unit-header-info">
        <button class="btn btn-ghost btn-sm" id="btn-back-home">⬅️ 返回地图</button>
        <h2>${unit.emoji} ${unit.number} · ${escapeHtml(unit.title)}（${escapeHtml(unit.zhTitle)}）</h2>
      </div>
      <div class="unit-header-actions">
        ${
          ui.stage !== "bead"
            ? `<button class="btn btn-primary btn-sm" id="btn-classic-stage-mode">
                 ${(state.stageMode || "3d") === "3d" ? "📋 关卡经典模式" : "🧊 关卡 3D 模式"}
               </button>`
            : ""
        }
        <button class="btn btn-secondary btn-sm" id="btn-unit-to-3d">🏝️ 3D 单元岛</button>
        <button class="btn btn-ghost btn-sm" id="btn-print-unit">🖨️ 打印默写纸</button>
      </div>
    </div>

    <div class="focus-summary-bar" id="btn-toggle-focus">
      <span class="focus-summary-badge">🔑 本单元重点</span>
      <span class="focus-summary-text">${escapeHtml(summaryPreview)}</span>
      <span class="focus-summary-toggle">${ui.focusDrawerOpen ? "收起详情 ▲" : "展开句型 / 易错点 / 任务 ▼"}</span>
    </div>

    <section class="focus-dashboard ${ui.focusDrawerOpen ? "" : "collapsed"}">
      <div class="focus-card focus-patterns-card">
        <div class="focus-card-title">🔑 本单元必背核心句型（点句子朗读）</div>
        ${patternsHtml}
      </div>
      ${trapHtml}
      ${projectHtml}
    </section>

    <nav class="stage-tabs" aria-label="闯关模式">${tabsHtml}</nav>

    <section class="stage-panel" id="stage-panel"></section>
  `;

  document.getElementById("btn-back-home").addEventListener("click", () => {
    store.setUi({ page: "home" }, "view");
  });

  document.getElementById("btn-toggle-focus").addEventListener("click", () => {
    store.setUi({ focusDrawerOpen: !ui.focusDrawerOpen }, "view");
  });

  document.getElementById("btn-classic-stage-mode")?.addEventListener("click", () => {
    store.actions.toggleStageMode();
  });

  document.getElementById("btn-unit-to-3d")?.addEventListener("click", () => {
    store.actions.setHomeMode("3d");
    store.setUi({ page: "unit", unitId: unit.id, unit3dStageOpen: false }, "view");
  });

  document.getElementById("btn-print-unit").addEventListener("click", () => printUnitSheet(unit));

  main.querySelectorAll("[data-speak-pattern]").forEach((el) => {
    el.addEventListener("click", () => {
      const p = unit.focusPatterns[Number(el.dataset.speakPattern)];
      if (p) speak(`${p.pre} ${p.key} ${p.post || ""}`.replace(/→/g, " "));
    });
  });

  main.querySelectorAll("[data-stage]").forEach((btn) => {
    btn.addEventListener("click", () => switchStage(btn.dataset.stage));
  });

  const panel = document.getElementById("stage-panel");
  const currentStage = getStageDef(ui.stage);
  if ((state.stageMode || "3d") === "3d" && currentStage.id !== "bead") {
    renderStage3dMode(currentStage.id, panel, unit, { scope, switchStage });
  } else {
    currentStage.render(panel, unit, { scope, switchStage });
  }

  // 去掉眩晕倾斜，改为稳健的拼豆元素悬停飘豆特效（节流不打扰阅读）
  let lastCardSparkAt = 0;
  let lastHoveredCard = null;
  main.addEventListener(
    "mouseover",
    (e) => {
      const card = e.target.closest(".flip-scene, .quick-word-tile, .ps-card");
      if (!card || card === lastHoveredCard) return;
      lastHoveredCard = card;
      const now = Date.now();
      if (now - lastCardSparkAt > 750) {
        lastCardSparkAt = now;
        const accent = card.classList.contains("ps-phrase-card")
          ? "#82C2A8"
          : card.classList.contains("ps-sentence-card") || card.classList.contains("is-key")
          ? "#D995AA"
          : "#8BB0D2";
        spawnCardHoverBeads(card.getBoundingClientRect(), accent);
      }
    },
    { signal: scope.signal }
  );
  main.addEventListener(
    "mouseleave",
    () => {
      lastHoveredCard = null;
    },
    { signal: scope.signal }
  );
}
