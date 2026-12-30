import { BEAD_WORLD_SCENES } from "../data/bead-worlds.js";
import { BEAD_SHAPES, DAILY_GOAL, STAGE_3D_BACKGROUNDS } from "../data/progression.js";
import { store } from "../store/index.js";
import {
  getCurrentBook,
  getCurrentLevelInfo,
  getDueReviewWords,
  getUnitBoard,
  getUnitStageStatus,
  countIronedTotal
} from "../store/selectors.js";
import { playSfx, speak } from "../services/audio.js";
import { mountHomeHubScene } from "../services/three-home-hub.js";
import { escapeHtml, playTeleportTransition, showToast } from "../utils/dom.js";
import { renderBgmButtonHtml } from "../services/bgm.js";
import { renderFullscreenButtonHtml } from "../utils/fullscreen.js";
import { bindPlayerActionPad, renderPlayerActionPadHtml } from "../utils/player-controller.js";
import { openBeadStudio } from "./bead-studio.js";
import { openBeadWorld } from "./bead-world.js";
import { openMyWorld3d } from "./my-world-3d.js";

export function renderHome3dWorld(main, scope, { openUnit }) {
  const state = store.getState();
  const book = getCurrentBook(state);
  const { cur: lvl } = getCurrentLevelInfo(state);
  const bbCount = state.blindBoxes || 0;
  const curBeadShape = BEAD_SHAPES.find((s) => s.id === (state.beadShape || "round")) || BEAD_SHAPES[0];
  const curWorldBg = STAGE_3D_BACKGROUNDS.find((b) => b.id === (state.worldBg || "cream")) || STAGE_3D_BACKGROUNDS[0];

  const hubUnits = book.units.map((u) => {
    const doneWords = u.words.filter((w) => state.mastered[`${u.id}:${w.word}`]).length;
    const totalWords = u.words.length;
    const pct = Math.round((doneWords / Math.max(1, totalWords)) * 100);
    const stageStatus = getUnitStageStatus(state, u);
    const board = getUnitBoard(state, u.id);
    return {
      id: u.id,
      number: u.number,
      title: u.title,
      zhTitle: u.zhTitle,
      emoji: u.emoji,
      color: u.color || "#CE849B",
      doneWords,
      totalWords,
      pct,
      doneStages: stageStatus.doneCount,
      allCleared: stageStatus.allCleared,
      ironed: !!board.ironed,
      has3dScene: !!BEAD_WORLD_SCENES[u.id]
    };
  });

  main.innerHTML = `
    <section class="bw-shell bw-home-hub">
      <div class="bw-canvas-host" id="bw-home-canvas"></div>

      <!-- 顶部莫兰迪磨砂悬浮主栏 -->
      <div class="bw-hud-top">
        <div class="bw-hud-left">
          <div class="bw-title-pill bw-brand-pill">
            <span>🫧</span>
            <b>拼豆英语工坊 · 3D 小岛</b>
            <span class="bw-en-sub">${lvl.icon} Lv.${lvl.level} ${escapeHtml(lvl.title)}</span>
          </div>
          <span class="bw-stat-pill">🫧 <b>${state.beads}</b> · ✨ <b>${state.rareBeads}</b></span>
          <span class="bw-stat-pill">🔥 连胜 <b>${state.streakDays}</b>天 (${Math.min(state.dailyBeads, DAILY_GOAL)}/${DAILY_GOAL})</span>
          <select id="bw-home-book-select" class="bw-book-select" aria-label="切换教材版本">
            <option value="shenzhen_2026_5a" ${state.bookId === "shenzhen_2026_5a" ? "selected" : ""}>📘 2026新版 五上</option>
            <option value="shenzhen_old_5a" ${state.bookId === "shenzhen_old_5a" ? "selected" : ""}>📗 老版 五上对照</option>
          </select>
        </div>

        <div class="bw-hud-right">
          <button type="button" class="btn btn-ghost btn-sm" id="btn-hub-world-bg" title="切换 3D 场景背景主题：银河太阳系 / 森林河流 / 元素世界 / 莫兰迪玫 / 奶油画室">
            ${curWorldBg.icon} ${escapeHtml(curWorldBg.name)}
          </button>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-hub-bead-shape" title="切换拼豆形状：经典圆豆 / 复古方豆 / 梦幻星豆 / 甜心爱豆">
            ${curBeadShape.icon} ${escapeHtml(curBeadShape.name)}
          </button>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-hub-classic" title="切换回老版本经典卡片首页">📋 经典首页</button>
          ${renderBgmButtonHtml()}
          ${renderFullscreenButtonHtml()}
        </div>
      </div>

      <!-- 左下角触控方向盘与提示 -->
      <div class="bw-controls-dock">
        <div class="bw-dpad" aria-label="方向控制">
          <button type="button" class="bw-dpad-btn up" data-vkey="w">▲</button>
          <button type="button" class="bw-dpad-btn left" data-vkey="a">◀</button>
          <button type="button" class="bw-dpad-btn down" data-vkey="s">▼</button>
          <button type="button" class="bw-dpad-btn right" data-vkey="d">▶</button>
        </div>
        ${renderPlayerActionPadHtml()}
        <div class="bw-hint-text">
          <div><b>走碰或点击传送门</b> 进单元 · <b>空格</b> 跳/二段跳 · <b>F</b> 自由飞行</div>
          <div>WASD / 点地面漫步 · <b>Shift</b> 疾跑 · <b>1/2/3</b> 炫舞空翻 · 拖拽转视角</div>
        </div>
      </div>

      <!-- 右下角快捷重置视角 -->
      <div class="bw-hub-corner-tools">
        <button type="button" class="btn btn-ghost btn-sm" id="btn-hub-reset-cam">🧭 重置视角</button>
      </div>

      <!-- 底部传送门交互卡片 -->
      <div class="bw-bottom-overlay" id="bw-hub-overlay"></div>
    </section>
  `;

  const canvasHost = document.getElementById("bw-home-canvas");
  const overlayEl = document.getElementById("bw-hub-overlay");
  let activeCard = null;

  const showUnitPortalCard = (u) => {
    activeCard = u.id;
    overlayEl.innerHTML = `
      <div class="bw-dialog-card bw-unit-portal-card">
        <div class="bw-dialog-head">
          <div class="bw-dialog-speaker">
            <span class="bw-avatar-orb">${u.emoji}</span>
            <div>
              <div class="bw-word-title">${escapeHtml(u.number)} · ${escapeHtml(u.title)}</div>
              <div class="bw-word-zh">
                ${escapeHtml(u.zhTitle)}
                <span class="${u.allCleared ? "bw-done-pill" : "bw-new-pill"}">
                  ${u.allCleared ? "✅ 1–5 关已通关 · 3D 拼豆台已解锁" : `已掌握 ${u.doneWords}/${u.totalWords} 词 · 闯关 ${u.doneStages}/5`}
                </span>
              </div>
            </div>
          </div>
          <button type="button" class="icon-btn" id="btn-hub-close-card" aria-label="关闭">✕</button>
        </div>

        <div class="bw-dialog-actions" style="margin-top:12px;">
          <button type="button" class="btn btn-primary btn-sm" id="btn-portal-enter-unit">▶️ 进入 ${escapeHtml(u.number)} 6 关闯关</button>
          ${
            u.has3dScene
              ? `<button type="button" class="btn btn-secondary btn-sm" id="btn-portal-enter-world">🌍 进入本单元 3D 拼豆公园</button>`
              : ""
          }
        </div>
      </div>
    `;

    overlayEl.querySelector("#btn-portal-enter-unit")?.addEventListener("click", () => {
      playSfx("pop");
      playTeleportTransition(`${u.emoji} 正在传送至 ${u.number} · ${u.zhTitle} 3D 岛…`, () => {
        store.setUi({ unit3dStageOpen: false });
        openUnit(u.id);
      });
    });
    overlayEl.querySelector("#btn-portal-enter-world")?.addEventListener("click", () => {
      playSfx("pop");
      playTeleportTransition(`🌍 正在传送至 ${u.number} 3D 拼豆公园…`, () => {
        openBeadWorld(u.id);
      });
    });
    overlayEl.querySelector("#btn-hub-close-card")?.addEventListener("click", () => {
      activeCard = null;
      overlayEl.innerHTML = "";
    });
  };

  const renderProximity = (portal) => {
    if (!portal) {
      overlayEl.innerHTML = "";
      return;
    }
    let text = "";
    if (portal.type === "unit") {
      text = `${portal.unit.emoji} 再走近一点即可自动传送至 ${portal.unit.number} · ${portal.unit.zhTitle}`;
    } else if (portal.type === "world") {
      text = `🌍 再走近一点即可自动传送至 Unit 1 3D 阳光公园`;
    } else if (portal.type === "studio") {
      text = `🫧 再走近一点即可进入「3D 拼豆创作工坊」`;
    } else if (portal.type === "myworld") {
      text = `🏡 再走近一点即可自动传送至「我的拼豆世界 3D」`;
    }
    overlayEl.innerHTML = `<button type="button" class="bw-prox-btn" id="btn-hub-prox">🌀 ${escapeHtml(text)}</button>`;
    overlayEl.querySelector("#btn-hub-prox")?.addEventListener("click", () => hubApi.triggerNearest());
  };

  const teleportToMyWorld = () => {
    playSfx("pop");
    playTeleportTransition("🏡 正在传送至「我的拼豆世界 3D」…", () => {
      openMyWorld3d();
    });
  };

  const handleSelectPortal = (portal) => {
    if (!portal) return;
    playSfx("pop");
    if (portal.type === "unit") {
      const u = portal.unit;
      playTeleportTransition(`${u.emoji} 正在传送至 ${u.number} · ${u.zhTitle} 3D 岛…`, () => {
        store.setUi({ unit3dStageOpen: false });
        openUnit(u.id);
      });
    } else if (portal.type === "world") {
      playTeleportTransition("🌍 正在传送至 Unit 1 3D 阳光拼豆公园…", () => {
        openBeadWorld("sz26_u1");
      });
    } else if (portal.type === "studio") {
      openBeadStudio({ mode: "3d", edit3d: true, returnPage: "home" });
    } else if (portal.type === "myworld") {
      teleportToMyWorld();
    }
  };

  const hubApi = mountHomeHubScene(canvasHost, {}, {
    units: hubUnits,
    blindBoxCount: bbCount,
    onProximityChange: renderProximity,
    onSelectPortal: handleSelectPortal,
    onSpeakText(text, label) {
      playSfx("pop");
      speak(text);
      if (label) showToast(`🔊 ${label}`);
    }
  });
  scope.onCleanup(() => hubApi.dispose());

  // 顶部快捷事件
  document.getElementById("bw-home-book-select")?.addEventListener("change", (e) => {
    if (store.actions.setBook(e.target.value)) {
      showToast(`已切换教材：${getCurrentBook(store.getState()).name}`);
    }
  });
  document.getElementById("btn-hub-world-bg")?.addEventListener("click", () => {
    playSfx("pop");
    const next = store.actions.cycleWorldBg();
    showToast(`${next.icon} 已切换 3D 场景主题：${next.name}！`);
  });
  document.getElementById("btn-hub-bead-shape")?.addEventListener("click", () => {
    playSfx("pop");
    const next = store.actions.cycleBeadShape();
    showToast(`${next.icon} 已切换拼豆造型：${next.name}！`);
  });
  document.getElementById("btn-hub-classic")?.addEventListener("click", () => {
    playSfx("pop");
    store.actions.setHomeMode("classic");
    showToast("📋 已切换至经典卡片首页（老版本），左侧可随时切回 3D 拼豆岛！");
  });
  document.getElementById("btn-hub-reset-cam")?.addEventListener("click", () => {
    hubApi.resetCamera();
    playSfx("pop");
  });

  main.querySelectorAll("[data-vkey]").forEach((btn) => {
    const dir = btn.dataset.vkey;
    const startMove = (e) => {
      e.preventDefault();
      hubApi.setVirtualKey(dir, true);
    };
    const endMove = () => hubApi.setVirtualKey(dir, false);
    btn.addEventListener("pointerdown", startMove);
    btn.addEventListener("pointerup", endMove);
    btn.addEventListener("pointerleave", endMove);
    btn.addEventListener("pointercancel", endMove);
  });
  bindPlayerActionPad(main, hubApi, scope);
}
