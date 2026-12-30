import { BEAD_SHAPES, STAGE_3D_BACKGROUNDS } from "../data/progression.js";
import { store } from "../store/index.js";
import { countIronedTotal, getCurrentLevelInfo, getDueReviewWords } from "../store/selectors.js";
import { playSfx } from "../services/audio.js";
import { mountMyWorldScene } from "../services/three-my-world.js";
import { escapeHtml, playTeleportTransition, showToast } from "../utils/dom.js";
import { renderBgmButtonHtml } from "../services/bgm.js";
import { renderFullscreenButtonHtml } from "../utils/fullscreen.js";
import { bindPlayerActionPad, renderPlayerActionPadHtml } from "../utils/player-controller.js";

export function openMyWorld3d() {
  store.setUi({ page: "my-world" }, "view");
}

export function renderMyWorld3d(
  main,
  scope,
  { openReviewModal, openMistakesModal, openGalleryModal, openPrizesModal, openBlindBoxModal }
) {
  const state = store.getState();
  const { cur: lvl } = getCurrentLevelInfo(state);
  const dueCount = getDueReviewWords(state).length;
  const mistakeCount = state.mistakes.length;
  const ironedCount = countIronedTotal(state);
  const bbCount = state.blindBoxes || 0;
  const curBeadShape = BEAD_SHAPES.find((s) => s.id === (state.beadShape || "round")) || BEAD_SHAPES[0];
  const curWorldBg = STAGE_3D_BACKGROUNDS.find((b) => b.id === (state.worldBg || "cream")) || STAGE_3D_BACKGROUNDS[0];

  const stations = [
    {
      id: "review",
      icon: "⏰",
      title: "智能闪复习",
      sub: dueCount > 0 ? `待复习 ${dueCount} 个词 · 每词 +3 豆` : "遗忘曲线自动安排复习",
      color: "#9B8EC4",
      open: openReviewModal
    },
    {
      id: "mistakes",
      icon: "🫙",
      title: "错题豆罐",
      sub: mistakeCount > 0 ? `悬赏 ${mistakeCount} 词 · 消灭 +4豆+1稀有豆` : "错题罐空空如也！超棒",
      color: "#D8A267",
      open: openMistakesModal
    },
    {
      id: "gallery",
      icon: "🎨",
      title: "我的拼豆作品墙",
      sub: `已收藏 ${ironedCount} 件 3D 熨烫作品`,
      color: "#6FB397",
      open: openGalleryModal
    },
    {
      id: "prizes",
      icon: "🎟️",
      title: "奖品兑换屋",
      sub: `奖励规则 · 已领 ${state.vouchers.length} 张奖品券`,
      color: "#D995AA",
      open: openPrizesModal
    },
    {
      id: "blindbox",
      icon: "🎁",
      title: "拼豆幸运盲盒",
      sub: bbCount > 0 ? `✨ 有 ${bbCount} 个待拆盲盒！快点我` : "听音3连击/通关赢盲盒",
      color: "#C98A9E",
      open: () => openBlindBoxModal()
    }
  ];

  main.innerHTML = `
    <section class="bw-shell bw-my-world">
      <div class="bw-canvas-host" id="bw-myworld-canvas"></div>

      <!-- 极简顶部悬浮栏 -->
      <div class="bw-hud-top">
        <div class="bw-hud-left">
          <button type="button" class="btn btn-primary btn-sm" id="btn-mw-home">🏝️ 传送回 3D 首页</button>
          <div class="bw-title-pill">
            <span>🏡</span>
            <b>我的拼豆世界 3D</b>
            <span class="bw-en-sub">${lvl.icon} Lv.${lvl.level} ${escapeHtml(lvl.title)}</span>
          </div>
          <span class="bw-stat-pill">🫧 <b>${state.beads}</b> · ✨ <b>${state.rareBeads}</b> · 🎁 <b>${bbCount}</b></span>
        </div>

        <div class="bw-hud-right">
          <button type="button" class="btn btn-ghost btn-sm" id="btn-mw-world-bg" title="切换 3D 场景背景主题">${curWorldBg.icon} ${escapeHtml(curWorldBg.name)}</button>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-mw-bead-shape" title="切换拼豆形状：圆豆 / 方豆 / 星豆 / 爱豆">${curBeadShape.icon} ${escapeHtml(curBeadShape.name)}</button>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-mw-reset-cam">🧭 重置视角</button>
          ${renderBgmButtonHtml()}
          ${renderFullscreenButtonHtml()}
        </div>
      </div>

      <!-- 左下角虚拟方向盘 -->
      <div class="bw-controls-dock">
        <div class="bw-dpad" aria-label="方向控制">
          <button type="button" class="bw-dpad-btn up" data-vkey="w">▲</button>
          <button type="button" class="bw-dpad-btn left" data-vkey="a">◀</button>
          <button type="button" class="bw-dpad-btn down" data-vkey="s">▼</button>
          <button type="button" class="bw-dpad-btn right" data-vkey="d">▶</button>
        </div>
        ${renderPlayerActionPadHtml()}
        <div class="bw-hint-text">
          <div><b>走近 5 座 3D 建筑</b> 互动 · <b>空格</b> 跳/二段跳 · <b>F</b> 自由飞行</div>
          <div><b>Shift</b> 冲刺 · <b>1/2/3</b> 炫舞 · 走到南侧 <b>🏝️ 传送门</b> 回首页</div>
        </div>
      </div>

      <!-- 底部近距离互动提示 -->
      <div class="bw-bottom-overlay" id="bw-mw-prox"></div>
    </section>
  `;

  const canvasHost = document.getElementById("bw-myworld-canvas");
  const proxEl = document.getElementById("bw-mw-prox");

  const teleportBackHome = () => {
    playSfx("pop");
    playTeleportTransition("🏝️ 正在传送回 3D 拼豆首页…", () => {
      store.setUi({ page: "home" }, "view");
    });
  };

  const renderProx = (data) => {
    if (!data) {
      proxEl.innerHTML = "";
      return;
    }
    const text =
      data.type === "home"
        ? "🏝️ 走入拱门即可自动传送回 3D 首页"
        : `${data.station.icon} 走近即可自动打开「${data.station.title}」`;
    proxEl.innerHTML = `<button type="button" class="bw-prox-btn" id="btn-mw-prox">🌀 ${escapeHtml(text)}</button>`;
    proxEl.querySelector("#btn-mw-prox")?.addEventListener("click", () => worldApi.triggerNearest());
  };

  const worldApi = mountMyWorldScene(canvasHost, {
    stations,
    onProximityChange: renderProx,
    onSelectStation(st) {
      playSfx("pop");
      if (st && typeof st.open === "function") st.open();
    },
    onTeleportHome: teleportBackHome
  });
  scope.onCleanup(() => worldApi.dispose());

  document.getElementById("btn-mw-home")?.addEventListener("click", teleportBackHome);
  document.getElementById("btn-mw-world-bg")?.addEventListener("click", () => {
    playSfx("pop");
    const next = store.actions.cycleWorldBg();
    showToast(`${next.icon} 已切换 3D 场景主题：${next.name}！`);
  });
  document.getElementById("btn-mw-bead-shape")?.addEventListener("click", () => {
    playSfx("pop");
    const next = store.actions.cycleBeadShape();
    showToast(`${next.icon} 已切换拼豆造型：${next.name}！`);
  });
  document.getElementById("btn-mw-reset-cam")?.addEventListener("click", () => {
    worldApi.resetCamera();
    playSfx("pop");
  });

  main.querySelectorAll("[data-vkey]").forEach((btn) => {
    const dir = btn.dataset.vkey;
    const startMove = (e) => {
      e.preventDefault();
      worldApi.setVirtualKey(dir, true);
    };
    const endMove = () => worldApi.setVirtualKey(dir, false);
    btn.addEventListener("pointerdown", startMove);
    btn.addEventListener("pointerup", endMove);
    btn.addEventListener("pointerleave", endMove);
    btn.addEventListener("pointercancel", endMove);
  });
  bindPlayerActionPad(main, worldApi, scope);
}
