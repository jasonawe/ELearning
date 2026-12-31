import { getBeadWorldScene } from "../data/bead-worlds.js";
import { BEAD_PALETTE } from "../data/palette.js";
import { STAGE_3D_BACKGROUNDS, TOWN_EXPANSION_TIERS, TOWN_PREFAB_ITEMS } from "../data/progression.js";
import { store } from "../store/index.js";
import { playSfx, speak } from "../services/audio.js";
import { burstBeadParticles } from "../services/fx-canvas.js";
import { startSpeakCheck, stopActiveSpeech } from "../services/speech-recorder.js";
import { mountBeadWorldScene } from "../services/three-bead-world.js";
import { importPatternToGrid } from "../utils/bead-canvas.js";
import { escapeHtml, showToast } from "../utils/dom.js";
import { renderBgmButtonHtml } from "../services/bgm.js";
import { renderFullscreenButtonHtml } from "../utils/fullscreen.js";
import { bindPlayerActionPad, renderPlayerActionPadHtml } from "../utils/player-controller.js";
import { rewardBeads } from "./feedback.js";
import { collectGalleryExhibits } from "./gallery-3d.js";
import { openBlindBoxModal } from "./modals/blindbox.js";

export function openBeadWorld(sceneId = "sz26_u1") {
  store.setUi(
    {
      page: "bead-world",
      worldSceneId: sceneId || "sz26_u1"
    },
    "view"
  );
}

export function renderBeadWorld(main, scope) {
  const state = store.getState();
  const ui = store.getUi();
  const sceneConfig = getBeadWorldScene(ui.worldSceneId || "sz26_u1");
  const prog = state.worldProgress?.[sceneConfig.id] || {
    collected: {},
    npcsDone: {},
    boxClaimed: false
  };

  const collectedSet = new Set(Object.keys(prog.collected || {}));
  const npcsDoneSet = new Set(Object.keys(prog.npcsDone || {}));
  const totalWords = sceneConfig.collectibles.length;
  const totalNpcs = sceneConfig.npcs.length;
  const curWorldBg = STAGE_3D_BACKGROUNDS.find((b) => b.id === (state.worldBg || "cream")) || STAGE_3D_BACKGROUNDS[0];

  const expLevel = Number(prog.expansionLevel) || 0;
  const curTier = TOWN_EXPANSION_TIERS[expLevel] || TOWN_EXPANSION_TIERS[0];
  const nextTier = TOWN_EXPANSION_TIERS[expLevel + 1] || null;

  const userExhibits = collectGalleryExhibits(state);
  const placeableArtworks =
    userExhibits.length > 0
      ? userExhibits
      : [
          {
            id: "demo_bunny",
            title: "🐰 示例小兔雕塑",
            placed: importPatternToGrid("bunny", 9),
            size: 9
          }
        ];

  const quickColors = Object.entries(BEAD_PALETTE)
    .filter(([code]) => code !== ".")
    .slice(0, 16);

  let isBuildMode = false;
  let buildTool = "block"; // "block" | "prefab" | "artwork" | "demolish"
  let buildColor = "R";
  let buildPrefabId = TOWN_PREFAB_ITEMS[0].id;
  let buildArtworkIdx = 0;
  let buildRotY = 0;

  scope.onCleanup(stopActiveSpeech);

  main.innerHTML = `
    <section class="bw-shell">
      <div class="bw-canvas-host" id="bw-canvas-host"></div>

      <!-- 顶部悬浮 HUD -->
      <div class="bw-hud-top">
        <div class="bw-hud-left">
          <button type="button" class="btn btn-ghost btn-sm" id="btn-bw-back">← 返回首页</button>
          <div class="bw-title-pill">
            <span>${sceneConfig.emoji}</span>
            <b>${escapeHtml(curTier.name)} (${curTier.gridSize}×${curTier.gridSize})</b>
            <span class="bw-en-sub">${escapeHtml(sceneConfig.title)}</span>
          </div>
          <span class="bw-stat-pill" id="bw-stat-beads">🫧 <b>${state.beads}</b> 豆</span>
        </div>

        <div class="bw-hud-right">
          <span class="bw-stat-pill" id="bw-stat-words">✨ 词汇 <b>${collectedSet.size}/${totalWords}</b></span>
          <span class="bw-stat-pill" id="bw-stat-npcs">💬 对话 <b>${npcsDoneSet.size}/${totalNpcs}</b></span>
          ${
            nextTier
              ? `<button type="button" class="btn btn-warning btn-sm" id="btn-bw-expand" title="消耗拼豆扩建小镇领地（最大支持 126×126 无界大世界！）">
                   🗺️ 扩建→${nextTier.gridSize}×${nextTier.gridSize} (${nextTier.costBeads}豆)
                 </button>`
              : `<span class="bw-stat-pill">🏆 ${curTier.gridSize}×${curTier.gridSize} 无界大世界</span>`
          }
          <button type="button" class="btn btn-ghost btn-sm" id="btn-bw-camera-mode" title="切换第一视角 / 第三视角（快捷键 V），第一视角拖拽即可环顾四周！">
            👁️ 第一视角
          </button>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-bw-build-toggle" title="切换自由建造模式：砌拼豆、摆小屋/樱花树/路灯、摆自己的 3D 作品雕塑">
            🏗️ 建造模式
          </button>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-bw-world-bg" title="切换 3D 场景背景主题">${curWorldBg.icon} ${escapeHtml(curWorldBg.name)}</button>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-bw-reset-cam">🧭 重置视角</button>
          <button type="button" class="btn btn-primary btn-sm" id="btn-bw-blindbox">🎁 盲盒 (${state.blindBoxes || 0})</button>
          ${renderBgmButtonHtml()}
          ${renderFullscreenButtonHtml()}
        </div>
      </div>

      <!-- 左下角操作提示 + 触控/鼠标方向盘（探索模式） -->
      <div class="bw-controls-dock" id="bw-explore-dock">
        <div class="bw-dpad" aria-label="方向控制">
          <button type="button" class="bw-dpad-btn up" data-vkey="w">▲</button>
          <button type="button" class="bw-dpad-btn left" data-vkey="a">◀</button>
          <button type="button" class="bw-dpad-btn down" data-vkey="s">▼</button>
          <button type="button" class="bw-dpad-btn right" data-vkey="d">▶</button>
        </div>
        ${renderPlayerActionPadHtml()}
        <div class="bw-hint-text">
          <div><b>WASD / 点地面</b> 走动 · <b>空格</b> 二段跳 · <b>F</b> 自由飞行 · 点右上角 <b>🏗️ 建造模式</b> 盖房子！</div>
          <div><b>Shift</b> 冲刺 · <b>1/2/3</b> 炫舞 · <b>点发光词汇/NPC</b> 互动</div>
        </div>
      </div>

      <!-- 右侧可自动收纳的建造工具抽屉（建造模式专属） -->
      <aside class="bw-builder-drawer hidden" id="bw-builder-dock">
        <div class="bw-drawer-head">
          <button type="button" class="bw-drawer-tab" id="btn-bw-drawer-toggle" title="展开/收起建造工具栏">
            <span>🏗️</span>
            <span id="bw-drawer-tab-label">收起 ▸</span>
          </button>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-bw-drawer-pin" title="开启后点击画布建造或移开鼠标会自动收纳工具栏">
            📌 自动收纳:开
          </button>
        </div>

        <div class="bw-drawer-body" id="bw-drawer-body">
          <div class="bw-builder-row">
            <button type="button" class="btn btn-primary btn-sm" data-bw-tool="block">🧱 砌拼豆(1豆)</button>
            <button type="button" class="btn btn-ghost btn-sm" data-bw-tool="prefab">🏠 摆建筑</button>
            <button type="button" class="btn btn-ghost btn-sm" data-bw-tool="artwork">🎨 3D作品</button>
            <button type="button" class="btn btn-ghost btn-sm" data-bw-tool="demolish">🔨 拆除</button>
          </div>
          <div class="bw-builder-row">
            <button type="button" class="btn btn-ghost btn-sm" id="btn-bw-rotate" style="flex:1;">🔄 旋转 90°</button>
            <button type="button" class="btn btn-ghost btn-sm" id="btn-bw-clear-builds" style="flex:1;">🧹 清空退豆</button>
          </div>
          <div class="bw-builder-tray" id="bw-builder-tray"></div>
          <div class="bw-builder-hint" id="bw-builder-hint">
            💡 点地面放方块，点顶部叠层；移开鼠标或点画布自动收纳，悬停右侧标签随时展开！
          </div>
        </div>
      </aside>

      <!-- 底部近距离互动提示条 / 词汇卡片 / NPC 对话弹窗 -->
      <div class="bw-bottom-overlay" id="bw-bottom-overlay"></div>
    </section>
  `;

  const canvasHost = document.getElementById("bw-canvas-host");
  const overlayEl = document.getElementById("bw-bottom-overlay");
  let activeDialog = null; // { type: "word" | "npc", ... }

  const updateHudCounts = () => {
    const curState = store.getState();
    const curProg = curState.worldProgress?.[sceneConfig.id] || { collected: {}, npcsDone: {} };
    const wCount = Object.keys(curProg.collected || {}).length;
    const nCount = Object.keys(curProg.npcsDone || {}).length;
    const wEl = document.getElementById("bw-stat-words");
    const nEl = document.getElementById("bw-stat-npcs");
    const bbEl = document.getElementById("btn-bw-blindbox");
    const beadsEl = document.getElementById("bw-stat-beads");
    if (wEl) wEl.innerHTML = `✨ 词汇 <b>${wCount}/${totalWords}</b>`;
    if (nEl) nEl.innerHTML = `💬 对话 <b>${nCount}/${totalNpcs}</b>`;
    if (bbEl) bbEl.textContent = `🎁 盲盒 (${curState.blindBoxes || 0})`;
    if (beadsEl) beadsEl.innerHTML = `🫧 <b>${curState.beads}</b> 豆`;
  };

  const renderProximityBar = (target) => {
    if (activeDialog) return;
    if (!target) {
      overlayEl.innerHTML = "";
      return;
    }
    const label =
      target.interactType === "npc"
        ? `${target.npc.avatar} 按 E 或点我与「${escapeHtml(target.npc.name)}」英语对话`
        : `${target.item.emoji} 按 E 或点我收集词汇：${escapeHtml(target.item.word)}（${escapeHtml(target.item.zh)}）`;
    overlayEl.innerHTML = `
      <button type="button" class="bw-prox-btn" id="btn-bw-prox">
        ✨ ${label}
      </button>
    `;
    overlayEl.querySelector("#btn-bw-prox")?.addEventListener("click", () => {
      worldApi.triggerNearest();
    });
  };

  const showWordCard = (item, justCollected) => {
    activeDialog = { type: "word", item };
    overlayEl.innerHTML = `
      <div class="bw-dialog-card bw-word-card">
        <div class="bw-dialog-head">
          <div class="bw-dialog-speaker">
            <span class="bw-avatar-orb">${item.emoji}</span>
            <div>
              <div class="bw-word-title">${escapeHtml(item.word)} <span class="bw-word-ipa">${escapeHtml(item.ipa)}</span></div>
              <div class="bw-word-zh">${escapeHtml(item.zh)} ${justCollected ? `<span class="bw-new-pill">✨ 首次收集 +2 豆</span>` : `<span class="bw-done-pill">✅ 已收录</span>`}</div>
            </div>
          </div>
          <button type="button" class="icon-btn" id="btn-bw-close-dialog" aria-label="关闭">✕</button>
        </div>
        <div class="bw-word-ex">💬 ${escapeHtml(item.example)}</div>
        <div id="mic-wave-host"></div>
        <div class="bw-dialog-actions">
          <button type="button" class="btn btn-secondary btn-sm" id="btn-bw-speak-word">🔊 听单词</button>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-bw-speak-ex">🔊 听例句</button>
          <button type="button" class="btn btn-mic btn-sm" id="btn-bw-mic-word">🎤 跟读词</button>
          <button type="button" class="btn btn-primary btn-sm" id="btn-bw-continue">继续探索 →</button>
        </div>
      </div>
    `;

    overlayEl.querySelector("#btn-bw-speak-word")?.addEventListener("click", () => speak(item.word));
    overlayEl.querySelector("#btn-bw-speak-ex")?.addEventListener("click", () => speak(item.example));
    overlayEl.querySelector("#btn-bw-mic-word")?.addEventListener("click", (e) => {
      startSpeakCheck(item.word, e.currentTarget, (res) => {
        if (res.offlineMode) {
          showToast("🎧 已录下原声，点「听单词」对比自查哦～");
        } else if (res.score >= 75) {
          rewardBeads(res.score >= 90 ? 3 : 2, `🎤 3D 小镇跟读 ${res.score} 分！`);
          updateHudCounts();
        } else {
          showToast(`🎤 本次 ${res.score} 分，再听一遍试试～`);
        }
      });
    });
    const closeCard = () => {
      stopActiveSpeech();
      activeDialog = null;
      overlayEl.innerHTML = "";
    };
    overlayEl.querySelector("#btn-bw-close-dialog")?.addEventListener("click", closeCard);
    overlayEl.querySelector("#btn-bw-continue")?.addEventListener("click", closeCard);
  };

  const showNpcDialogue = (npc, stepIdx = 0, feedback = null) => {
    activeDialog = { type: "npc", npc, stepIdx };
    const step = npc.steps[stepIdx];
    if (!step) return;

    overlayEl.innerHTML = `
      <div class="bw-dialog-card bw-npc-card">
        <div class="bw-dialog-head">
          <div class="bw-dialog-speaker">
            <span class="bw-avatar-orb">${npc.avatar}</span>
            <div>
              <div class="bw-npc-name">${escapeHtml(npc.name)} <span class="bw-npc-role">${escapeHtml(npc.role)} · ${stepIdx + 1}/${npc.steps.length}</span></div>
              <div class="bw-npc-en">${escapeHtml(step.npcEn)}</div>
              <div class="bw-npc-zh">${escapeHtml(step.npcZh)}</div>
            </div>
          </div>
          <div style="display:flex; gap:6px; align-items:center;">
            <button type="button" class="btn btn-secondary btn-sm" id="btn-bw-npc-speak">🔊 听Ta说</button>
            <button type="button" class="icon-btn" id="btn-bw-close-dialog" aria-label="关闭">✕</button>
          </div>
        </div>

        ${
          feedback
            ? `<div class="bw-npc-feedback ${feedback.ok ? "is-ok" : "is-warn"}">
                 <div><b>${feedback.ok ? "✅ 答对啦！" : "💡 小提示："}</b>${escapeHtml(feedback.replyEn)}</div>
                 <div style="font-size:0.8rem; opacity:0.86; margin-top:2px;">${escapeHtml(feedback.replyZh)}</div>
               </div>`
            : ""
        }

        <div id="mic-wave-host"></div>

        <div class="bw-choices-list">
          ${
            feedback?.ok
              ? `<button type="button" class="btn btn-success" id="btn-bw-npc-next">
                   ${stepIdx + 1 < npc.steps.length ? "继续下一句对话 ➡️" : "🎉 完成本段对话任务！"}
                 </button>`
              : step.choices
                  .map(
                    (c, idx) => `
                  <div class="bw-choice-row">
                    <button type="button" class="bw-choice-btn" data-npc-choice="${idx}">
                      <span class="bw-choice-en">${escapeHtml(c.en)}</span>
                      <span class="bw-choice-zh">${escapeHtml(c.zh)}</span>
                    </button>
                    <button type="button" class="btn btn-ghost btn-sm bw-choice-speak" data-choice-speak="${idx}" title="先听这句">🔊</button>
                  </div>
                `
                  )
                  .join("")
          }
        </div>
      </div>
    `;

    overlayEl.querySelector("#btn-bw-npc-speak")?.addEventListener("click", () => {
      speak(step.npcEn, { avatar: npc.avatar, speaker: npc.name });
    });

    overlayEl.querySelectorAll("[data-choice-speak]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const c = step.choices[Number(btn.dataset.choiceSpeak)];
        if (c) speak(c.en);
      });
    });

    overlayEl.querySelectorAll("[data-npc-choice]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const c = step.choices[Number(btn.dataset.npcChoice)];
        if (!c) return;
        if (c.correct) {
          playSfx("correct");
          speak(c.replyEn, { avatar: npc.avatar, speaker: npc.name });
          showNpcDialogue(npc, stepIdx, { ok: true, replyEn: c.replyEn, replyZh: c.replyZh });
        } else {
          playSfx("wrong");
          speak(c.replyEn, { avatar: npc.avatar, speaker: npc.name });
          showNpcDialogue(npc, stepIdx, { ok: false, replyEn: c.replyEn, replyZh: c.replyZh });
        }
      });
    });

    overlayEl.querySelector("#btn-bw-npc-next")?.addEventListener("click", () => {
      if (stepIdx + 1 < npc.steps.length) {
        const nextStep = npc.steps[stepIdx + 1];
        speak(nextStep.npcEn, { avatar: npc.avatar, speaker: npc.name });
        showNpcDialogue(npc, stepIdx + 1, null);
      } else {
        const res = store.actions.completeWorldNpc(sceneConfig.id, npc.id, totalWords, totalNpcs);
        worldApi.markNpcDone(npc.id);
        activeDialog = null;
        overlayEl.innerHTML = "";
        if (res.newlyDone) {
          rewardBeads(5, `💬 完成与 ${npc.name} 的英语对话！`);
        } else {
          showToast(`💬 和 ${npc.name} 复习完对话啦！`);
        }
        updateHudCounts();
        if (res.sceneJustCleared) {
          playSfx("iron");
          burstBeadParticles(48);
          openBlindBoxModal({
            sourceHint: `🏆 通关 3D 拼豆小镇「${sceneConfig.zhTitle}」，奖励 1 个拼豆盲盒！`
          });
        }
      }
    });

    overlayEl.querySelector("#btn-bw-close-dialog")?.addEventListener("click", () => {
      stopActiveSpeech();
      activeDialog = null;
      overlayEl.innerHTML = "";
    });
  };

  const worldApi = mountBeadWorldScene(canvasHost, sceneConfig, {
    collectedIds: collectedSet,
    completedNpcIds: npcsDoneSet,
    gridSize: curTier.gridSize,
    customBlocks: prog.customBlocks || {},
    placedProps: prog.placedProps || [],
    onProximityChange: renderProximityBar,
    onCollect(item) {
      speak(item.word);
      const res = store.actions.collectWorldWord(sceneConfig.id, sceneConfig.unitId, item.id, totalWords, totalNpcs);
      worldApi.markCollected(item.id);
      if (res.newlyCollected) {
        playSfx("correct");
        rewardBeads(2, `✨ 3D 小镇收集词汇：${item.word}！`);
      } else {
        playSfx("pop");
      }
      updateHudCounts();
      showWordCard(item, res.newlyCollected);
      if (res.sceneJustCleared) {
        setTimeout(() => {
          playSfx("iron");
          burstBeadParticles(48);
          openBlindBoxModal({
            sourceHint: `🏆 通关 3D 拼豆小镇「${sceneConfig.zhTitle}」，奖励 1 个拼豆盲盒！`
          });
        }, 650);
      }
    },
    onTalkNpc(npc) {
      playSfx("pop");
      speak(npc.steps[0].npcEn, { avatar: npc.avatar, speaker: npc.name });
      showNpcDialogue(npc, 0, null);
    },
    onBuildBlock(gx, gz, y, mode) {
      const key = `${gx},${gz},${y}`;
      if (mode === "erase") {
        const res = store.actions.removeTownBlock(sceneConfig.id, key);
        if (res.ok) {
          playSfx("click");
          worldApi.syncCustomBlocks(store.getState().worldProgress?.[sceneConfig.id]?.customBlocks || {});
          updateHudCounts();
        }
      } else {
        const res = store.actions.placeTownBlock(sceneConfig.id, key, buildColor);
        if (!res.ok) {
          playSfx("wrong");
          showToast("库存拼豆用完啦！快去学英语或拆除旧方块赚豆吧～");
          return;
        }
        playSfx("pop");
        worldApi.syncCustomBlocks(store.getState().worldProgress?.[sceneConfig.id]?.customBlocks || {});
        updateHudCounts();
      }
    },
    onBuildProp(gx, gz, rotY) {
      if (buildTool === "artwork") {
        const art = placeableArtworks[buildArtworkIdx] || placeableArtworks[0];
        if (!art) return;
        const res = store.actions.placeTownProp(sceneConfig.id, {
          type: "artwork",
          gx,
          gz,
          rotY,
          artworkTitle: art.title,
          artworkGrid: art.placed,
          artworkSize: art.size
        });
        if (res.ok) {
          playSfx("correct");
          burstBeadParticles(14);
          worldApi.syncPlacedProps(store.getState().worldProgress?.[sceneConfig.id]?.placedProps || []);
          updateHudCounts();
          showToast(`🎨 已在小镇摆放 3D 雕塑「${art.title}」！`);
        }
      } else {
        const def = TOWN_PREFAB_ITEMS.find((p) => p.id === buildPrefabId) || TOWN_PREFAB_ITEMS[0];
        const res = store.actions.placeTownProp(sceneConfig.id, {
          type: def.id,
          gx,
          gz,
          rotY
        });
        if (!res.ok) {
          playSfx("wrong");
          showToast(`摆放「${def.name}」需要 ${def.cost} 颗拼豆，当前库存 ${store.getState().beads} 颗哦～`);
          return;
        }
        playSfx("pop");
        worldApi.syncPlacedProps(store.getState().worldProgress?.[sceneConfig.id]?.placedProps || []);
        updateHudCounts();
        showToast(`${def.icon} 已建造「${def.name}」！（- ${def.cost} 豆）`);
      }
    },
    onRemoveProp(propId) {
      const res = store.actions.removeTownProp(sceneConfig.id, propId);
      if (res.ok) {
        playSfx("click");
        worldApi.syncPlacedProps(store.getState().worldProgress?.[sceneConfig.id]?.placedProps || []);
        updateHudCounts();
        showToast(res.refund > 0 ? `🔨 已拆除并退还 ${res.refund} 颗拼豆！` : "🔨 已收起该 3D 雕塑！");
      }
    },
    onCameraModeChange(mode) {
      const camBtn = document.getElementById("btn-bw-camera-mode");
      if (camBtn) {
        camBtn.textContent = mode === "first" ? "🎥 第三视角" : "👁️ 第一视角";
        camBtn.classList.toggle("btn-primary", mode === "first");
        camBtn.classList.toggle("btn-ghost", mode !== "first");
      }
    }
  });

  scope.onCleanup(() => worldApi.dispose());

  // 右侧建造抽屉自动收纳控制
  const builderDock = document.getElementById("bw-builder-dock");
  const exploreDock = document.getElementById("bw-explore-dock");
  const builderTray = document.getElementById("bw-builder-tray");
  const builderHint = document.getElementById("bw-builder-hint");
  const buildToggleBtn = document.getElementById("btn-bw-build-toggle");
  const drawerToggleBtn = document.getElementById("btn-bw-drawer-toggle");
  const drawerTabLabel = document.getElementById("bw-drawer-tab-label");
  const drawerPinBtn = document.getElementById("btn-bw-drawer-pin");

  let drawerCollapsed = false;
  let drawerAutoCollapse = true;
  let autoCollapseTimer = null;

  const clearAutoCollapseTimer = () => {
    if (autoCollapseTimer) {
      clearTimeout(autoCollapseTimer);
      autoCollapseTimer = null;
    }
  };

  const setDrawerCollapsed = (collapsed) => {
    drawerCollapsed = Boolean(collapsed);
    builderDock?.classList.toggle("is-collapsed", drawerCollapsed);
    if (drawerTabLabel) {
      drawerTabLabel.textContent = drawerCollapsed ? "◀ 建造栏" : "收起 ▸";
    }
  };

  const scheduleAutoCollapse = (delayMs = 1800) => {
    clearAutoCollapseTimer();
    if (!isBuildMode || !drawerAutoCollapse || drawerCollapsed) return;
    autoCollapseTimer = scope.setTimeout(() => {
      autoCollapseTimer = null;
      if (isBuildMode && drawerAutoCollapse) setDrawerCollapsed(true);
    }, delayMs);
  };

  builderDock?.addEventListener("pointerenter", () => {
    clearAutoCollapseTimer();
    if (isBuildMode && drawerCollapsed) {
      setDrawerCollapsed(false);
    }
  });
  builderDock?.addEventListener("pointerleave", () => {
    scheduleAutoCollapse(1600);
  });
  canvasHost?.addEventListener("pointerdown", () => {
    if (isBuildMode && drawerAutoCollapse && !drawerCollapsed) {
      setDrawerCollapsed(true);
    }
  });
  drawerToggleBtn?.addEventListener("click", () => {
    clearAutoCollapseTimer();
    playSfx("click");
    setDrawerCollapsed(!drawerCollapsed);
  });
  drawerPinBtn?.addEventListener("click", () => {
    drawerAutoCollapse = !drawerAutoCollapse;
    clearAutoCollapseTimer();
    playSfx("click");
    drawerPinBtn.textContent = drawerAutoCollapse ? "📌 自动收纳:开" : "📌 已固定展开";
    drawerPinBtn.classList.toggle("btn-warning", !drawerAutoCollapse);
    drawerPinBtn.classList.toggle("btn-ghost", drawerAutoCollapse);
    if (!drawerAutoCollapse) setDrawerCollapsed(false);
  });

  const renderBuilderTray = () => {
    if (!builderTray) return;
    main.querySelectorAll("[data-bw-tool]").forEach((btn) => {
      const active = btn.dataset.bwTool === buildTool;
      btn.classList.toggle("btn-primary", active);
      btn.classList.toggle("btn-ghost", !active);
    });

    if (buildTool === "block") {
      builderTray.innerHTML = quickColors
        .map(
          ([code, info]) => `
          <button type="button"
                  class="bw-color-dot ${buildColor === code ? "active" : ""}"
                  style="background:${info.hex};"
                  data-bw-color="${code}"
                  title="${escapeHtml(info.name)} (${escapeHtml(info.en || "")})"></button>
        `
        )
        .join("");
      if (builderHint) {
        builderHint.textContent = "💡 砌拼豆：点地面放第 1 层，点已有方块顶部向上叠盖房屋/城墙，右键秒拆退豆！";
      }
      builderTray.querySelectorAll("[data-bw-color]").forEach((btn) => {
        btn.addEventListener("click", () => {
          buildColor = btn.dataset.bwColor;
          worldApi.setBuildState({ colorCode: buildColor });
          playSfx("click");
          renderBuilderTray();
        });
      });
    } else if (buildTool === "prefab") {
      builderTray.innerHTML = TOWN_PREFAB_ITEMS.map(
        (p) => `
        <button type="button" class="btn ${buildPrefabId === p.id ? "btn-warning" : "btn-ghost"} btn-sm" data-bw-prefab="${p.id}">
          ${p.icon} ${escapeHtml(p.name)} (${p.cost}豆)
        </button>
      `
      ).join("");
      if (builderHint) {
        builderHint.textContent = "💡 摆建筑：选中下方建筑/家具后点击任意地面即可放置，点「🔄 旋转 90°」可调整朝向！";
      }
      builderTray.querySelectorAll("[data-bw-prefab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          buildPrefabId = btn.dataset.bwPrefab;
          playSfx("click");
          renderBuilderTray();
        });
      });
    } else if (buildTool === "artwork") {
      builderTray.innerHTML = placeableArtworks
        .map(
          (art, idx) => `
        <button type="button" class="btn ${buildArtworkIdx === idx ? "btn-warning" : "btn-ghost"} btn-sm" data-bw-art="${idx}">
          ${escapeHtml(art.title)}
        </button>
      `
        )
        .join("");
      if (builderHint) {
        builderHint.textContent = "💡 摆我的 3D 作品（免费）：选中你在工坊/单元熨烫的作品，点击小镇广场即可立起专属 3D 雕塑！";
      }
      builderTray.querySelectorAll("[data-bw-art]").forEach((btn) => {
        btn.addEventListener("click", () => {
          buildArtworkIdx = Number(btn.dataset.bwArt);
          playSfx("click");
          renderBuilderTray();
        });
      });
    } else {
      builderTray.innerHTML = `<span class="bw-demolish-tip">🔨 直接点击自己砌的拼豆方块或摆放的建筑/雕塑即可拆除并 100% 退还拼豆</span>`;
      if (builderHint) builderHint.textContent = "💡 公园原本的草地、NPC 与英语词汇点受保护不会被误拆哦～";
    }
  };

  // 顶部与建造按钮绑定
  document.getElementById("btn-bw-back")?.addEventListener("click", () => {
    store.setUi({ page: "home" }, "view");
  });
  document.getElementById("btn-bw-expand")?.addEventListener("click", () => {
    const res = store.actions.expandTown(sceneConfig.id);
    if (!res.ok) {
      if (res.reason === "no_beads") {
        playSfx("wrong");
        showToast(`扩建至 ${nextTier.gridSize}×${nextTier.gridSize} 需要 ${res.needed} 颗拼豆，当前 ${res.beads} 颗，去学英语攒豆吧！`);
      }
      return;
    }
    playSfx("iron");
    burstBeadParticles(48);
    showToast(`🎉 扩建成功！小镇升级为 ${res.tier.gridSize}×${res.tier.gridSize}「${res.tier.name}」，快去新地块盖房子吧！`);
  });
  document.getElementById("btn-bw-camera-mode")?.addEventListener("click", () => {
    playSfx("pop");
    const nextMode = worldApi.getCameraMode() === "first" ? "third" : "first";
    worldApi.setCameraMode(nextMode);
    showToast(
      nextMode === "first"
        ? "👁️ 已进入第一视角！拖拽画面环顾四周，WASD 沿视线漫步/飞行，按 V 随时切回"
        : "🎥 已切换回第三视角全景跟随！"
    );
  });
  buildToggleBtn?.addEventListener("click", () => {
    isBuildMode = !isBuildMode;
    playSfx("pop");
    worldApi.setBuildState({ mode: isBuildMode ? "build" : "explore", tool: buildTool, colorCode: buildColor, rotY: buildRotY });
    buildToggleBtn.textContent = isBuildMode ? "🚶 返回探索" : "🏗️ 建造模式";
    buildToggleBtn.classList.toggle("btn-primary", isBuildMode);
    buildToggleBtn.classList.toggle("btn-secondary", !isBuildMode);
    builderDock?.classList.toggle("hidden", !isBuildMode);
    if (isBuildMode) {
      setDrawerCollapsed(false);
      activeDialog = null;
      overlayEl.innerHTML = "";
      renderBuilderTray();
      showToast("🏗️ 已进入建造模式！右侧建造栏支持点击画布/移开鼠标自动收纳，悬停即展开～");
    } else {
      clearAutoCollapseTimer();
    }
  });
  main.querySelectorAll("[data-bw-tool]").forEach((btn) => {
    btn.addEventListener("click", () => {
      buildTool = btn.dataset.bwTool;
      worldApi.setBuildState({ tool: buildTool });
      playSfx("click");
      renderBuilderTray();
    });
  });
  document.getElementById("btn-bw-rotate")?.addEventListener("click", () => {
    buildRotY = (buildRotY + Math.PI / 2) % (Math.PI * 2);
    worldApi.setBuildState({ rotY: buildRotY });
    playSfx("click");
    showToast(`🔄 摆放朝向已旋转至 ${Math.round((buildRotY * 180) / Math.PI)}°`);
  });
  document.getElementById("btn-bw-clear-builds")?.addEventListener("click", () => {
    const res = store.actions.clearTownBuilds(sceneConfig.id);
    worldApi.syncCustomBlocks({});
    worldApi.syncPlacedProps([]);
    updateHudCounts();
    playSfx("pop");
    showToast(res.refunded > 0 ? `🧹 已清空自建内容并全额退还 ${res.refunded} 颗拼豆！` : "🧹 小镇目前没有自建内容哦～");
  });
  document.getElementById("btn-bw-world-bg")?.addEventListener("click", () => {
    playSfx("pop");
    const next = store.actions.cycleWorldBg();
    showToast(`${next.icon} 已切换 3D 场景主题：${next.name}！`);
  });
  document.getElementById("btn-bw-reset-cam")?.addEventListener("click", () => {
    worldApi.resetCamera();
    playSfx("pop");
  });
  document.getElementById("btn-bw-blindbox")?.addEventListener("click", () => {
    openBlindBoxModal();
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
