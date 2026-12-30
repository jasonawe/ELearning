import { BEAD_WORLD_SCENES } from "../data/bead-worlds.js";
import { BEAD_PATTERNS } from "../data/patterns.js";
import { BEAD_SHAPES, STAGE_3D_BACKGROUNDS } from "../data/progression.js";
import { store } from "../store/index.js";
import { getCurrentUnit, getUnitBoard, getUnitStageStatus } from "../store/selectors.js";
import { playSfx, speak } from "../services/audio.js";
import { mountUnitIslandScene } from "../services/three-unit-island.js";
import { escapeHtml, openModal, playTeleportTransition, showToast } from "../utils/dom.js";
import { renderBgmButtonHtml } from "../services/bgm.js";
import { renderFullscreenButtonHtml } from "../utils/fullscreen.js";
import { bindPlayerActionPad, renderPlayerActionPadHtml } from "../utils/player-controller.js";
import { getPatternRequiredCells } from "../utils/helpers.js";
import { createScope } from "../utils/lifecycle.js";
import { openBeadWorld } from "./bead-world.js";
import { printUnitSheet } from "./print-sheet.js";
import { getStageDef, STAGES } from "./stages/index.js";
import { renderStage3dMode } from "./stages/stage-3d.js";
import { switchStage } from "./unit.js";

const STAGE_COLORS = {
  cards: "#D995AA",
  phrases: "#79B89D",
  listen: "#769EC4",
  spell: "#D8A267",
  theatre: "#9B8EC4",
  bead: "#E398AD"
};

function openFocusModal(unit) {
  const patternsHtml = (unit.focusPatterns || [])
    .map(
      (p, idx) => `
      <div class="pattern-line" data-focus-speak="${idx}" style="cursor:pointer;">
        🔊 ${escapeHtml(p.pre)} <span class="pattern-slot">${escapeHtml(p.key)}</span> ${escapeHtml(p.post || "")}
      </div>
    `
    )
    .join("");

  const trapHtml = unit.trap
    ? `
      <div class="focus-card focus-trap-card" style="margin-top:12px;">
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
      <div class="focus-card focus-project-card" style="margin-top:12px;">
        <div class="focus-card-title">🌟 新教材 Project 小任务</div>
        <div class="focus-project-text">${escapeHtml(unit.project)}</div>
      </div>
    `
    : "";

  openModal(
    `🔑 ${unit.number} 本单元重点与易错点`,
    `
      <div class="focus-card focus-patterns-card">
        <div class="focus-card-title">🔑 必背核心句型（点击朗读）</div>
        ${patternsHtml}
      </div>
      ${trapHtml}
      ${projectHtml}
    `
  );

  document.getElementById("modal-body")?.querySelectorAll("[data-focus-speak]").forEach((el) => {
    el.addEventListener("click", () => {
      const p = unit.focusPatterns[Number(el.dataset.focusSpeak)];
      if (p) speak(`${p.pre} ${p.key} ${p.post || ""}`.replace(/→/g, " "));
    });
  });
}

export function renderUnit3dWorld(main, scope) {
  const state = store.getState();
  const ui = store.getUi();
  const unit = getCurrentUnit(state, ui);
  const pat = BEAD_PATTERNS[unit.patternId];
  const board = getUnitBoard(state, unit.id);
  const reqCount = getPatternRequiredCells(unit.patternId).length;
  const placedCount = Object.keys(board.placed || {}).length;
  const stageStatus = getUnitStageStatus(state, unit);
  const has3dPark = !!BEAD_WORLD_SCENES[unit.id];
  const curBeadShape = BEAD_SHAPES.find((s) => s.id === (state.beadShape || "round")) || BEAD_SHAPES[0];
  const curWorldBg = STAGE_3D_BACKGROUNDS.find((b) => b.id === (state.worldBg || "cream")) || STAGE_3D_BACKGROUNDS[0];

  const stations = STAGES.map((s) => {
    const isBead = !!s.isBeadTab;
    const locked = isBead && !stageStatus.allCleared;
    const done = isBead ? !!board.ironed : !!stageStatus[s.id];
    const icon = isBead ? (stageStatus.allCleared ? (pat ? pat.emoji : s.icon) : "🔒") : s.icon;
    let sub = done ? "✅ 已通关" : "点击或走近开始学习";
    if (isBead) {
      sub = locked
        ? `完成前 5 关解锁 (${stageStatus.doneCount}/5)`
        : board.ironed
          ? "🔥 已熨烫定型"
          : `已解锁 · 已拼 ${placedCount}/${reqCount} 豆`;
    }
    return {
      id: s.id,
      icon,
      label: s.label,
      sub,
      done,
      locked,
      color: STAGE_COLORS[s.id] || unit.color || "#CE849B"
    };
  });

  const stageOpen = !!ui.unit3dStageOpen;
  const activeStageDef = getStageDef(ui.stage);
  const isStage3d = (state.stageMode || "3d") === "3d" && activeStageDef.id !== "bead";

  const stageTabsHtml = stations
    .map(
      (st) => `
      <button type="button" class="u3d-mini-tab ${ui.stage === st.id ? "active" : ""}" data-u3d-tab="${st.id}">
        <span>${st.icon}</span>
        <span>${escapeHtml(st.label)}${st.done ? " ✅" : ""}</span>
      </button>
    `
    )
    .join("");

  if (stageOpen) {
    // 直接全屏沉浸式进入关卡（彻底去掉弹窗感！顶部极简悬浮栏，点「回到 3D 单元岛」即可返回）
    main.innerHTML = `
      <section class="u3d-fullscreen-stage ${isStage3d ? "is-3d-stage" : "is-classic-stage"}">
        <div class="u3d-fs-topbar">
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" id="btn-u3d-close-stage">🏝️ 回到 ${unit.number} 3D 岛</button>
            <div class="u3d-mini-tabs">${stageTabsHtml}</div>
          </div>
          <div style="display:flex; gap:8px; align-items:center; flex-shrink:0;">
            ${
              activeStageDef.id !== "bead"
                ? `<button type="button" class="btn btn-secondary btn-sm" id="btn-u3d-stage-mode" title="在全屏 3D 舞台与老版本经典界面间切换">
                     ${isStage3d ? "📋 切经典模式" : "🧊 切全屏 3D"}
                   </button>`
                : ""
            }
            ${renderBgmButtonHtml()}
            ${renderFullscreenButtonHtml()}
          </div>
        </div>
        <div class="u3d-fs-body ${isStage3d ? "is-3d-body" : "stage-panel"}" id="u3d-stage-panel"></div>
      </section>
    `;

    const panel = document.getElementById("u3d-stage-panel");
    const stageScope = createScope();
    scope.onCleanup(() => stageScope.dispose());

    const renderCtx = {
      scope: stageScope,
      switchStage: (nextStageId) => {
        store.setUi({ unit3dStageOpen: true });
        switchStage(nextStageId);
      }
    };
    if (isStage3d) {
      renderStage3dMode(activeStageDef.id, panel, unit, renderCtx);
    } else {
      activeStageDef.render(panel, unit, renderCtx);
    }

    document.getElementById("btn-u3d-stage-mode")?.addEventListener("click", () => {
      const next = store.actions.toggleStageMode();
      playSfx("pop");
      showToast(next === "3d" ? "🧊 已切换为全屏 3D 拼豆互动模式！" : "📋 已切换为老版本经典学习模式！");
    });

    document.getElementById("btn-u3d-close-stage")?.addEventListener("click", () => {
      playSfx("pop");
      store.setUi({ unit3dStageOpen: false }, "view");
    });

    main.querySelectorAll("[data-u3d-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        playSfx("pop");
        store.setUi({ unit3dStageOpen: true });
        switchStage(btn.dataset.u3dTab);
      });
    });
    return;
  }

  main.innerHTML = `
    <section class="bw-shell bw-unit-island">
      <div class="bw-canvas-host" id="bw-unit-canvas"></div>

      <!-- 顶部磨砂悬浮栏 -->
      <div class="bw-hud-top">
        <div class="bw-hud-left">
          <button type="button" class="btn btn-primary btn-sm" id="btn-u3d-home">🏝️ 传送回首页</button>
          <div class="bw-title-pill">
            <span>${unit.emoji}</span>
            <b>${unit.number} · ${escapeHtml(unit.zhTitle)}</b>
            <span class="bw-en-sub">${escapeHtml(unit.title)}</span>
          </div>
          <span class="bw-stat-pill">🏆 闯关 <b>${stageStatus.doneCount}/5</b>${stageStatus.allCleared ? " ✅" : ""}</span>
        </div>

        <div class="bw-hud-right">
          <button type="button" class="btn btn-ghost btn-sm" id="btn-u3d-world-bg" title="切换 3D 场景背景主题：银河太阳系 / 森林河流 / 元素世界 / 莫兰迪玫 / 奶油画室">${curWorldBg.icon} ${escapeHtml(curWorldBg.name)}</button>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-u3d-bead-shape" title="切换拼豆形状：圆豆 / 方豆 / 星豆 / 爱豆">${curBeadShape.icon} ${escapeHtml(curBeadShape.name)}</button>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-u3d-focus">🔑 单元重点</button>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-u3d-print">🖨️ 默写纸</button>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-u3d-reset-cam">🧭 重置视角</button>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-u3d-classic" title="切换回老版本经典单元页">📋 经典单元页</button>
          ${renderBgmButtonHtml()}
          ${renderFullscreenButtonHtml()}
        </div>
      </div>

      <!-- 左下角触控方向盘 -->
      <div class="bw-controls-dock">
        <div class="bw-dpad" aria-label="方向控制">
          <button type="button" class="bw-dpad-btn up" data-vkey="w">▲</button>
          <button type="button" class="bw-dpad-btn left" data-vkey="a">◀</button>
          <button type="button" class="bw-dpad-btn down" data-vkey="s">▼</button>
          <button type="button" class="bw-dpad-btn right" data-vkey="d">▶</button>
        </div>
        ${renderPlayerActionPadHtml()}
        <div class="bw-hint-text">
          <div><b>走碰或点击 1–6 关站点</b> 闯关 · <b>空格</b> 二段跳 · <b>F</b> 自由飞行</div>
          <div><b>Shift</b> 冲刺 · <b>1/2/3</b> 炫舞 · 走入南侧 <b>🏝️ 拱门</b> 返回首页</div>
        </div>
      </div>

      <!-- 底部近距离互动提示 -->
      <div class="bw-bottom-overlay" id="bw-unit-prox"></div>
    </section>
  `;

  const canvasHost = document.getElementById("bw-unit-canvas");
  const proxEl = document.getElementById("bw-unit-prox");

  const teleportBackHome = () => {
    playSfx("pop");
    playTeleportTransition("🏝️ 正在传送回 3D 拼豆主岛…", () => {
      store.setUi({ page: "home", unit3dStageOpen: false }, "view");
    });
  };

  const openStageOverlay = (stageId) => {
    playSfx("pop");
    store.setUi({ unit3dStageOpen: true });
    switchStage(stageId);
  };

  const renderProx = (data) => {
    if (store.getUi().unit3dStageOpen) {
      proxEl.innerHTML = "";
      return;
    }
    if (!data) {
      proxEl.innerHTML = "";
      return;
    }
    let text = "";
    if (data.type === "home") {
      text = "🏝️ 走入拱门即可自动传送回 3D 首页";
    } else if (data.type === "park") {
      text = `🌍 走近晶石即可自动传送至 ${unit.number} 3D 阳光公园`;
    } else if (data.type === "stage") {
      text = `${data.station.icon} 走近光圈即可自动打开「${data.station.label}」`;
    }
    proxEl.innerHTML = `<button type="button" class="bw-prox-btn" id="btn-u3d-prox">🌀 ${escapeHtml(text)}</button>`;
    proxEl.querySelector("#btn-u3d-prox")?.addEventListener("click", () => islandApi.triggerNearest());
  };

  const islandApi = mountUnitIslandScene(canvasHost, unit, {
    stations,
    has3dPark,
    onProximityChange: renderProx,
    onSelectStation(st) {
      openStageOverlay(st.id);
    },
    onTeleportHome: teleportBackHome,
    onEnterPark() {
      playSfx("pop");
      playTeleportTransition(`🌍 正在传送至 ${unit.number} 3D 拼豆公园…`, () => {
        openBeadWorld(unit.id);
      });
    },
    onSpeakText(text, label) {
      playSfx("pop");
      speak(text);
      if (label) showToast(`🔊 ${label}`);
    }
  });
  scope.onCleanup(() => islandApi.dispose());

  // 顶部与岛屿按钮事件
  document.getElementById("btn-u3d-home")?.addEventListener("click", teleportBackHome);
  document.getElementById("btn-u3d-world-bg")?.addEventListener("click", () => {
    playSfx("pop");
    const next = store.actions.cycleWorldBg();
    showToast(`${next.icon} 已切换 3D 场景主题：${next.name}！`);
  });
  document.getElementById("btn-u3d-bead-shape")?.addEventListener("click", () => {
    playSfx("pop");
    const next = store.actions.cycleBeadShape();
    showToast(`${next.icon} 已切换拼豆造型：${next.name}！`);
  });
  document.getElementById("btn-u3d-focus")?.addEventListener("click", () => openFocusModal(unit));
  document.getElementById("btn-u3d-print")?.addEventListener("click", () => printUnitSheet(unit));
  document.getElementById("btn-u3d-reset-cam")?.addEventListener("click", () => {
    islandApi.resetCamera();
    playSfx("pop");
  });
  document.getElementById("btn-u3d-classic")?.addEventListener("click", () => {
    playSfx("pop");
    store.setUi({ unit3dStageOpen: false });
    store.actions.setHomeMode("classic");
    store.setUi({ page: "unit", unitId: unit.id }, "view");
    showToast("📋 已切换至经典单元页，右上角可随时切回 3D 单元岛！");
  });

  main.querySelectorAll("[data-vkey]").forEach((btn) => {
    const dir = btn.dataset.vkey;
    const startMove = (e) => {
      e.preventDefault();
      islandApi.setVirtualKey(dir, true);
    };
    const endMove = () => islandApi.setVirtualKey(dir, false);
    btn.addEventListener("pointerdown", startMove);
    btn.addEventListener("pointerup", endMove);
    btn.addEventListener("pointerleave", endMove);
    btn.addEventListener("pointercancel", endMove);
  });
  bindPlayerActionPad(main, islandApi, scope);
}
