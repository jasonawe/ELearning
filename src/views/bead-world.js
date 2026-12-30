import { getBeadWorldScene } from "../data/bead-worlds.js";
import { STAGE_3D_BACKGROUNDS } from "../data/progression.js";
import { store } from "../store/index.js";
import { playSfx, speak } from "../services/audio.js";
import { burstBeadParticles } from "../services/fx-canvas.js";
import { startSpeakCheck, stopActiveSpeech } from "../services/speech-recorder.js";
import { mountBeadWorldScene } from "../services/three-bead-world.js";
import { escapeHtml, showToast } from "../utils/dom.js";
import { renderBgmButtonHtml } from "../services/bgm.js";
import { renderFullscreenButtonHtml } from "../utils/fullscreen.js";
import { bindPlayerActionPad, renderPlayerActionPadHtml } from "../utils/player-controller.js";
import { rewardBeads } from "./feedback.js";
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
            <b>${sceneConfig.number} · ${escapeHtml(sceneConfig.zhTitle)}</b>
            <span class="bw-en-sub">${escapeHtml(sceneConfig.title)}</span>
          </div>
        </div>

        <div class="bw-hud-right">
          <span class="bw-stat-pill" id="bw-stat-words">✨ 词汇 <b>${collectedSet.size}/${totalWords}</b></span>
          <span class="bw-stat-pill" id="bw-stat-npcs">💬 对话 <b>${npcsDoneSet.size}/${totalNpcs}</b></span>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-bw-world-bg" title="切换 3D 场景背景主题">${curWorldBg.icon} ${escapeHtml(curWorldBg.name)}</button>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-bw-reset-cam">🧭 重置视角</button>
          <button type="button" class="btn btn-primary btn-sm" id="btn-bw-blindbox">🎁 盲盒 (${state.blindBoxes || 0})</button>
          ${renderBgmButtonHtml()}
          ${renderFullscreenButtonHtml()}
        </div>
      </div>

      <!-- 左下角操作提示 + 触控/鼠标方向盘 -->
      <div class="bw-controls-dock">
        <div class="bw-dpad" aria-label="方向控制">
          <button type="button" class="bw-dpad-btn up" data-vkey="w">▲</button>
          <button type="button" class="bw-dpad-btn left" data-vkey="a">◀</button>
          <button type="button" class="bw-dpad-btn down" data-vkey="s">▼</button>
          <button type="button" class="bw-dpad-btn right" data-vkey="d">▶</button>
        </div>
        ${renderPlayerActionPadHtml()}
        <div class="bw-hint-text">
          <div><b>WASD / 点地面</b> 走动 · <b>空格</b> 二段跳 · <b>F</b> 自由飞行越池塘</div>
          <div><b>Shift</b> 冲刺 · <b>1/2/3</b> 炫舞 · <b>点发光词汇/NPC</b> 互动</div>
        </div>
      </div>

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
    if (wEl) wEl.innerHTML = `✨ 词汇 <b>${wCount}/${totalWords}</b>`;
    if (nEl) nEl.innerHTML = `💬 对话 <b>${nCount}/${totalNpcs}</b>`;
    if (bbEl) bbEl.textContent = `🎁 盲盒 (${curState.blindBoxes || 0})`;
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
    }
  });

  scope.onCleanup(() => worldApi.dispose());

  // 顶部与虚拟方向键绑定
  document.getElementById("btn-bw-back")?.addEventListener("click", () => {
    store.setUi({ page: "home" }, "view");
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
