import { store } from "../../store/index.js";
import { isSpeaking, playSfx, speak, stopSpeaking } from "../../services/audio.js";
import { renderSpeechScoreHtml, startSpeakCheck, stopActiveSpeech } from "../../services/speech-recorder.js";
import { mountStage3dScene } from "../../services/three-stage-3d.js";
import { escapeHtml, showToast } from "../../utils/dom.js";
import { shuffle } from "../../utils/helpers.js";
import { rewardBeads } from "../feedback.js";
import { openBlindBoxModal } from "../modals/blindbox.js";
import { initListenStage } from "./listen.js";
import { initSpellStage } from "./spell.js";

/**
 * 统一渲染第 1~5 关的「🧊 真·3D 拼豆互动模式」（保留老模式一键切换）
 */
export function renderStage3dMode(stageId, panel, unit, { scope, switchStage }) {
  scope.onCleanup(stopActiveSpeech);

  if (stageId === "cards") return renderCards3d(panel, unit, { scope, switchStage });
  if (stageId === "phrases") return renderPhrases3d(panel, unit, { scope, switchStage });
  if (stageId === "listen") return renderListen3d(panel, unit, { scope, switchStage });
  if (stageId === "spell") return renderSpell3d(panel, unit, { scope, switchStage });
  if (stageId === "theatre") return renderTheatre3d(panel, unit, { scope, switchStage });
}

/* ==================== 1. 单词豆豆卡 3D 旋转展示台 ==================== */
function renderCards3d(panel, unit, { scope }) {
  const state = store.getState();
  const ui = store.getUi();
  const total = unit.words.length;
  if (ui.cardIdx >= total) ui.cardIdx = 0;
  const w = unit.words[ui.cardIdx];
  const isDone = !!state.mastered[`${unit.id}:${w.word}`];
  const scoreHtml = renderSpeechScoreHtml(w.word);

  panel.innerHTML = `
    <div class="stage-3d-shell">
      <div class="stage-3d-meta">
        <span>🃏 3D 单词豆豆卡 · 第 <b>${ui.cardIdx + 1}/${total}</b> 词 · ${isDone ? "✅ 已掌握" : "🫧 学会领 +2 豆"}</span>
        <span style="color:var(--muted); font-size:0.8rem;">👆 点击 3D 卡片可立体翻转看中文与例句</span>
      </div>

      <div class="stage-3d-canvas" id="stage-3d-canvas"></div>
      <div id="mic-wave-host"></div>
      ${scoreHtml}

      <div class="stage-3d-controls">
        <button type="button" class="btn btn-ghost btn-sm" id="s3d-card-prev">⬅️ 上一个</button>
        <button type="button" class="btn btn-secondary btn-sm" id="s3d-card-speak">🔊 听发音</button>
        <button type="button" class="btn btn-mic btn-sm" id="s3d-card-mic">🎤 我来读</button>
        <button type="button" class="btn btn-ghost btn-sm" id="s3d-card-flip">🔄 3D 翻转</button>
        <button type="button" class="btn btn-success btn-sm" id="s3d-card-master">${isDone ? "✅ 已掌握" : "✅ 学会了 +2豆"}</button>
        <button type="button" class="btn btn-primary btn-sm" id="s3d-card-next">下一个 ➡️</button>
      </div>
    </div>
  `;

  const host = document.getElementById("stage-3d-canvas");
  const api = mountStage3dScene(host, {
    mode: "cards",
    accent: unit.color || "#CE849B",
    flipped: !!ui.cardFlipped,
    front: {
      badge: w.keyWord ? "⭐ 必考重点词" : `${unit.number} 核心词`,
      emoji: w.emoji,
      title: w.word,
      sub: `${w.pos || ""} ${w.ipa || ""}`,
      footer: w.chunks ? `自然拼读：${w.chunks}` : "点击 3D 卡片翻看中文释义"
    },
    back: {
      badge: "💡 中文释义与例句",
      emoji: "",
      title: w.zh,
      sub: w.formula || w.tip || "",
      footer: w.example || ""
    },
    onClickItem(id) {
      if (id === "flip") {
        ui.cardFlipped = !ui.cardFlipped;
        api.setFlipped(ui.cardFlipped);
        playSfx("pop");
        if (ui.cardFlipped && w.example) speak(w.example);
        else speak(w.word);
      }
    }
  });
  scope.onCleanup(() => api.dispose());

  document.getElementById("s3d-card-prev")?.addEventListener("click", () => {
    store.setUi({ cardIdx: (ui.cardIdx - 1 + total) % total, cardFlipped: false }, "view");
    speak(unit.words[(ui.cardIdx - 1 + total) % total].word);
  });
  document.getElementById("s3d-card-next")?.addEventListener("click", () => {
    store.setUi({ cardIdx: (ui.cardIdx + 1) % total, cardFlipped: false }, "view");
    speak(unit.words[(ui.cardIdx + 1) % total].word);
  });
  document.getElementById("s3d-card-speak")?.addEventListener("click", () => speak(w.word));
  document.getElementById("s3d-card-flip")?.addEventListener("click", () => {
    ui.cardFlipped = !ui.cardFlipped;
    api.setFlipped(ui.cardFlipped);
    playSfx("pop");
  });
  document.getElementById("s3d-card-master")?.addEventListener("click", () => {
    if (!isDone) {
      store.actions.markWordMastered(unit.id, w.word);
      playSfx("correct");
      rewardBeads(2, `学会了 ${w.word}！`);
    } else {
      playSfx("pop");
    }
    store.setUi({ cardIdx: (ui.cardIdx + 1) % total, cardFlipped: false }, "view");
  });
  document.getElementById("s3d-card-mic")?.addEventListener("click", (e) => {
    startSpeakCheck(w.word, e.currentTarget, (res) => {
      if (!res.offlineMode && res.score >= 75) {
        store.actions.markWordMastered(unit.id, w.word);
        rewardBeads(res.score >= 90 ? 3 : 2, `🎤 发音 ${res.score} 分！${w.word}`);
      }
      store.notify("view");
    });
  });

  // 评分卡片内回放/重读/关闭按钮
  document.getElementById("btn-score-close")?.addEventListener("click", () => {
    store.setUi({ lastSpeechResult: null }, "view");
  });
  document.getElementById("btn-score-compare-listen")?.addEventListener("click", () => speak(w.word));
  document.getElementById("btn-score-play-mine")?.addEventListener("click", () => {
    const url = store.getUi().lastSpeechResult?.audioUrl;
    if (url) {
      stopSpeaking();
      new Audio(url).play().catch(() => showToast("录音播放失败，请重试～"));
    }
  });
  document.getElementById("btn-score-retry")?.addEventListener("click", () => {
    document.getElementById("s3d-card-mic")?.click();
  });
}

/* ==================== 2. 短语与句型 3D 立体展廊 ==================== */
function renderPhrases3d(panel, unit, { scope }) {
  const ui = store.getUi();
  const state = store.getState();
  const items = [
    ...(unit.phrases || []).map((p, i) => ({
      key: `p_${i}`,
      type: "高频短语",
      en: p.en,
      zh: p.zh,
      extra: p.example || ""
    })),
    ...(unit.keySentences || []).map((s, i) => ({
      key: `s_${i}`,
      type: "核心句型",
      en: s.en,
      zh: s.zh,
      extra: s.point ? `语法要点：${s.point}` : ""
    }))
  ];
  if (!items.length) return;
  const idx = (ui.phrase3dIdx || 0) % items.length;
  const cur = items[idx];
  const heardMap = state.unitProgress?.[unit.id]?.phrasesHeard || {};
  const isDone = !!heardMap[cur.key];
  const doneCount = items.filter((it) => !!heardMap[it.key]).length;
  const scoreHtml = renderSpeechScoreHtml(cur.en);

  panel.innerHTML = `
    <div class="stage-3d-shell">
      <div class="stage-3d-meta">
        <span>🧩 3D 短语与句型 · 第 <b>${idx + 1}/${items.length}</b> 条（已练 <b>${doneCount}/${items.length}</b>） ${isDone ? "✅" : ""}</span>
        <span style="color:var(--muted); font-size:0.8rem;">👆 点击 3D 展板听标准音，再点 🎤 跟读</span>
      </div>

      <div class="stage-3d-canvas" id="stage-3d-canvas"></div>
      <div id="mic-wave-host"></div>
      ${scoreHtml}

      <div class="stage-3d-controls">
        <button type="button" class="btn btn-ghost btn-sm" id="s3d-ph-prev">⬅️ 上一条</button>
        <button type="button" class="btn btn-secondary btn-sm" id="s3d-ph-speak">🔊 听标准音</button>
        <button type="button" class="btn btn-mic btn-sm" id="s3d-ph-mic">🎤 跟读</button>
        <button type="button" class="btn btn-primary btn-sm" id="s3d-ph-next">下一条 ➡️</button>
      </div>
    </div>
  `;

  const markHeard = () => {
    store.actions.markUnitTask(unit.id, "phrase", cur.key);
  };

  const api = mountStage3dScene(document.getElementById("stage-3d-canvas"), {
    mode: "phrases",
    accent: cur.type === "高频短语" ? "#79B89D" : "#CE849B",
    card: {
      badge: `${cur.type} · ${idx + 1}/${items.length}`,
      emoji: cur.type === "高频短语" ? "🧩" : "💬",
      title: cur.en,
      sub: cur.zh,
      footer: cur.extra
    },
    onClickItem() {
      speak(cur.en);
      markHeard();
      store.notify("view");
    }
  });
  scope.onCleanup(() => api.dispose());

  document.getElementById("s3d-ph-prev")?.addEventListener("click", () => {
    store.setUi({ phrase3dIdx: (idx - 1 + items.length) % items.length }, "view");
  });
  document.getElementById("s3d-ph-next")?.addEventListener("click", () => {
    markHeard();
    store.setUi({ phrase3dIdx: (idx + 1) % items.length }, "view");
  });
  document.getElementById("s3d-ph-speak")?.addEventListener("click", () => {
    speak(cur.en);
    markHeard();
    store.notify("view");
  });
  document.getElementById("s3d-ph-mic")?.addEventListener("click", (e) => {
    startSpeakCheck(cur.en, e.currentTarget, (res) => {
      markHeard();
      if (!res.offlineMode && res.score >= 75) {
        rewardBeads(res.score >= 90 ? 3 : 2, `🎤 跟读 ${res.score} 分！`);
      }
      store.notify("view");
    });
  });

  document.getElementById("btn-score-close")?.addEventListener("click", () => {
    store.setUi({ lastSpeechResult: null }, "view");
  });
  document.getElementById("btn-score-compare-listen")?.addEventListener("click", () => speak(cur.en));
  document.getElementById("btn-score-play-mine")?.addEventListener("click", () => {
    const url = store.getUi().lastSpeechResult?.audioUrl;
    if (url) {
      stopSpeaking();
      new Audio(url).play().catch(() => showToast("录音播放失败，请重试～"));
    }
  });
  document.getElementById("btn-score-retry")?.addEventListener("click", () => {
    document.getElementById("s3d-ph-mic")?.click();
  });
}

/* ==================== 3. 听音抓豆豆 3D 拼豆抓宝台 ==================== */
function renderListen3d(panel, unit, { scope, switchStage }) {
  const ui = store.getUi();
  if (!ui.quizList.length) initListenStage(unit);

  if (ui.quizIdx >= ui.quizList.length) {
    store.actions.markUnitTask(unit.id, "listen");
    panel.innerHTML = `
      <div class="quiz-wrap" style="padding:26px 0;">
        <div style="font-size:3.2rem;">🎉</div>
        <h3 style="margin:8px 0;">3D 听音抓豆豆全部通关啦！</h3>
        <div class="flashcard-controls" style="margin-top:14px;">
          <button type="button" class="btn btn-ghost" id="s3d-listen-retry">🔄 再玩一轮</button>
          <button type="button" class="btn btn-primary" id="s3d-listen-next">🫧 去第 4 关：3D 字母拼豆板</button>
        </div>
      </div>
    `;
    document.getElementById("s3d-listen-retry")?.addEventListener("click", () => {
      initListenStage(unit);
      store.notify("view");
    });
    document.getElementById("s3d-listen-next")?.addEventListener("click", () => switchStage("spell"));
    return;
  }

  const target = ui.quizList[ui.quizIdx];
  const distractors = shuffle(unit.words.filter((w) => w.word !== target.word)).slice(0, 3);
  const options = shuffle([target, ...distractors]);

  panel.innerHTML = `
    <div class="stage-3d-shell">
      <div class="stage-3d-meta">
        <span>🎧 3D 听音抓豆豆 · 第 <b>${ui.quizIdx + 1}/${ui.quizList.length}</b> 题</span>
        <span class="combo-badge">🔥 连击 ${ui.quizCombo}（3连击掉 🎁 盲盒！）</span>
      </div>
      <div class="stage-3d-canvas" id="stage-3d-canvas"></div>
      <div class="stage-3d-controls">
        <button type="button" class="btn btn-secondary btn-sm" id="s3d-listen-play">🔊 重听英文发音</button>
        <span style="font-size:0.82rem; color:var(--muted); font-weight:700;">👆 直接点击 3D 舞台中对应的拼豆柱抓取！</span>
      </div>
    </div>
  `;

  scope.setTimeout(() => speak(target.word), 200);
  let answered = false;

  const api = mountStage3dScene(document.getElementById("stage-3d-canvas"), {
    mode: "listen",
    accent: unit.color || "#769EC4",
    options,
    correctWord: target.word,
    onClickItem(id, val) {
      if (id === "replay") {
        speak(target.word);
        return;
      }
      if (id !== "option" || answered) return;
      answered = true;
      if (val === target.word) {
        ui.quizCombo++;
        store.actions.markWordMastered(unit.id, target.word);
        playSfx("correct");
        const gotBox = ui.quizCombo > 0 && ui.quizCombo % 3 === 0;
        if (gotBox) {
          store.actions.addBlindBox(1);
          rewardBeads(3, `🎁 ${ui.quizCombo}连击掉落 1 个拼豆盲盒！`);
          scope.setTimeout(() => openBlindBoxModal({ sourceHint: `🔥 3D 听音 ${ui.quizCombo} 连击掉落盲盒！` }), 380);
        } else {
          rewardBeads(3, `${target.word} = ${target.zh}`);
        }
      } else {
        ui.quizCombo = 0;
        playSfx("wrong");
        store.actions.recordMistake(unit.id, target);
        showToast(`再听一次：${target.word}（${target.zh}），已收入错题罐`);
      }
      scope.setTimeout(() => {
        store.setUi({ quizIdx: ui.quizIdx + 1, quizAnswered: false }, "view");
      }, 900);
    }
  });
  scope.onCleanup(() => api.dispose());
  document.getElementById("s3d-listen-play")?.addEventListener("click", () => speak(target.word));
}

/* ==================== 4. 字母拼豆板 3D 立体钉板 ==================== */
function renderSpell3d(panel, unit, { scope, switchStage }) {
  const ui = store.getUi();
  if (!ui.spellList.length) initSpellStage(unit);

  if (ui.spellIdx >= ui.spellList.length) {
    store.actions.markUnitTask(unit.id, "spell");
    panel.innerHTML = `
      <div class="quiz-wrap" style="padding:26px 0;">
        <div style="font-size:3.2rem;">🫧🎉</div>
        <h3 style="margin:8px 0;">3D 字母拼豆板全部通关！</h3>
        <div class="flashcard-controls" style="margin-top:14px;">
          <button type="button" class="btn btn-ghost" id="s3d-spell-retry">🔄 再拼一轮</button>
          <button type="button" class="btn btn-primary" id="s3d-spell-next">🎭 去第 5 关：3D 对话小剧场</button>
        </div>
      </div>
    `;
    document.getElementById("s3d-spell-retry")?.addEventListener("click", () => {
      initSpellStage(unit);
      store.notify("view");
    });
    document.getElementById("s3d-spell-next")?.addEventListener("click", () => switchStage("theatre"));
    return;
  }

  const w = ui.spellList[ui.spellIdx];
  const slotsWithColor = ui.spellInput.map((s) => {
    if (!s || s.fixed) return s;
    const t = ui.spellTiles.find((x) => x.id === s.tileId);
    return { ...s, color: t?.color || "#D995AA" };
  });

  panel.innerHTML = `
    <div class="stage-3d-shell">
      <div class="stage-3d-meta">
        <span>🫧 3D 字母拼豆板 · 第 <b>${ui.spellIdx + 1}/${ui.spellList.length}</b> 词：<b>${w.emoji} ${escapeHtml(w.zh)}</b> (${escapeHtml(w.ipa || "")})</span>
        <span style="color:var(--muted); font-size:0.8rem;">👆 点击前排 3D 字母豆放到钉板上，或直接键盘打字！</span>
      </div>
      <div class="stage-3d-canvas" id="stage-3d-canvas"></div>
      <div class="stage-3d-controls">
        <button type="button" class="btn btn-secondary btn-sm" id="s3d-spell-listen">🔊 听发音</button>
        <button type="button" class="btn btn-ghost btn-sm" id="s3d-spell-hint">💡 提示 1 字母</button>
        <button type="button" class="btn btn-ghost btn-sm" id="s3d-spell-clear">🧹 清空重拼</button>
        ${
          ui.spellSolved
            ? `<button type="button" class="btn btn-success btn-sm" id="s3d-spell-nextword">太棒了！下一个 ➡️</button>`
            : `<button type="button" class="btn btn-ghost btn-sm" id="s3d-spell-skip">跳过</button>`
        }
      </div>
    </div>
  `;

  const pickTile = (tileId) => {
    if (ui.spellSolved) return;
    const tile = ui.spellTiles.find((t) => t.id === tileId && !t.used);
    if (!tile) return;
    const emptyIdx = ui.spellInput.findIndex((s) => s === null);
    if (emptyIdx === -1) return;
    tile.used = true;
    ui.spellInput[emptyIdx] = { tileId: tile.id, char: tile.char };
    playSfx("pop");

    if (!ui.spellInput.some((s) => s === null)) {
      const built = ui.spellInput.map((s) => s.char).join("");
      if (built.toLowerCase() === w.word.toLowerCase()) {
        ui.spellSolved = true;
        store.actions.markWordMastered(unit.id, w.word);
        playSfx("correct");
        speak(w.word);
        rewardBeads(4, `完美拼出 ${w.word}！`);
      } else {
        playSfx("wrong");
        store.actions.recordMistake(unit.id, w);
        showToast("顺序差一点点，点钉板上的 3D 字母豆取下重调哦～");
      }
    }
    store.notify("view");
  };

  const api = mountStage3dScene(document.getElementById("stage-3d-canvas"), {
    mode: "spell",
    accent: unit.color || "#D8A267",
    slots: slotsWithColor,
    tiles: ui.spellTiles,
    solved: ui.spellSolved,
    onClickItem(id, val) {
      if (id === "pick") pickTile(val);
      if (id === "remove" && !ui.spellSolved) {
        const slot = ui.spellInput[val];
        if (slot && slot.tileId) {
          const tile = ui.spellTiles.find((t) => t.id === slot.tileId);
          if (tile) tile.used = false;
          ui.spellInput[val] = null;
          playSfx("pop");
          store.notify("view");
        }
      }
    }
  });
  scope.onCleanup(() => api.dispose());

  document.getElementById("s3d-spell-listen")?.addEventListener("click", () => speak(w.word));
  document.getElementById("s3d-spell-clear")?.addEventListener("click", () => {
    ui.spellTiles.forEach((t) => (t.used = false));
    ui.spellInput = ui.spellInput.map((s) => (s && s.fixed ? s : null));
    store.notify("view");
  });
  document.getElementById("s3d-spell-hint")?.addEventListener("click", () => {
    const nextEmpty = ui.spellInput.findIndex((s) => s === null);
    if (nextEmpty === -1) return;
    const needed = w.word[nextEmpty];
    const tile = ui.spellTiles.find((t) => !t.used && t.char === needed);
    if (tile) pickTile(tile.id);
  });
  const advanceSpell = () => {
    ui.spellIdx++;
    if (ui.spellIdx < ui.spellList.length) {
      const nw = ui.spellList[ui.spellIdx];
      const tiles = [];
      ui.spellInput = nw.word.split("").map((ch, i) => {
        if (ch === " " || ch === "-") return { fixed: true, char: ch };
        tiles.push({ id: `t_${i}_${ch}`, char: ch, color: ["#E398AD", "#769EC4", "#79B89D", "#D8A267", "#9B8EC4"][i % 5], used: false });
        return null;
      });
      ui.spellTiles = shuffle(tiles);
      ui.spellSolved = false;
      speak(nw.word);
    }
    store.notify("view");
  };
  document.getElementById("s3d-spell-nextword")?.addEventListener("click", advanceSpell);
  document.getElementById("s3d-spell-skip")?.addEventListener("click", advanceSpell);
}

/* ==================== 5. 对话与阅读 3D 拼豆小剧场 ==================== */
function renderTheatre3d(panel, unit, { scope }) {
  const ui = store.getUi();
  const state = store.getState();
  const lines = unit.dialogue || [];
  const lineIdx = (ui.theatre3dLineIdx || 0) % Math.max(1, lines.length);
  const curLine = lines[lineIdx] || { speaker: "Mochi", avatar: "🐰", en: unit.title, zh: unit.zhTitle };
  const readingQs = unit.reading?.questions || [];
  const prog = state.unitProgress?.[unit.id] || {};
  const readingSolved = prog.readingSolved || {};

  panel.innerHTML = `
    <div class="stage-3d-shell">
      <div class="stage-3d-meta">
        <span>🎭 3D 拼豆小剧场 · 对话第 <b>${lineIdx + 1}/${lines.length}</b> 句</span>
        <span style="color:var(--muted); font-size:0.8rem;">👆 点击 3D 角色听台词，底部可同步完成阅读问答</span>
      </div>
      <div class="stage-3d-canvas" id="stage-3d-canvas"></div>
      <div id="mic-wave-host"></div>

      <div class="stage-3d-controls">
        <button type="button" class="btn btn-ghost btn-sm" id="s3d-th-prev">⬅️ 上一句</button>
        <button type="button" class="btn btn-secondary btn-sm" id="s3d-th-speak">🔊 听这句台词</button>
        <button type="button" class="btn btn-mic btn-sm" id="s3d-th-mic">🎤 跟读台词</button>
        <button type="button" class="btn btn-primary btn-sm" id="s3d-th-next">下一句 ➡️</button>
      </div>

      ${
        unit.reading
          ? `<div class="s3d-mini-quiz" style="max-height:52vh; overflow-y:auto;">
               <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
                 <span style="font-weight:900; font-size:0.88rem;">📖 ${escapeHtml(unit.reading.title.replace(/^📖\s*/, ""))}</span>
                 <button type="button" class="btn btn-secondary btn-sm" id="s3d-read-story" style="padding:3px 9px; font-size:0.74rem;">🔊 听全文</button>
               </div>
               <div style="font-size:0.82rem; line-height:1.55; color:#3F384D; background:#fff; padding:8px 10px; border-radius:12px; border:1px solid #EEE6F2; margin-bottom:8px;">
                 ${escapeHtml(unit.reading.text)}
               </div>
               ${readingQs
                 .map((q, qIdx) => {
                   const solved = !!readingSolved[String(qIdx)];
                   return `
                     <div style="margin-bottom:8px;">
                       <div style="font-size:0.82rem; font-weight:800; margin-bottom:4px;">Q${qIdx + 1}. ${escapeHtml(q.q)} ${solved ? `<span style="color:#2F7558;">✅</span>` : ""}</div>
                       <div style="display:flex; flex-wrap:wrap; gap:6px;">
                         ${q.options
                           .map(
                             (opt, oIdx) => `
                           <button type="button" class="btn ${solved && oIdx === q.answer ? "btn-success" : "btn-ghost"} btn-sm"
                                   data-s3d-rq="${qIdx}" data-s3d-ro="${oIdx}" ${solved ? "disabled" : ""}>${escapeHtml(opt)}</button>
                         `
                           )
                           .join("")}
                       </div>
                     </div>
                   `;
                 })
                 .join("")}
             </div>`
          : ""
      }
    </div>
  `;

  const api = mountStage3dScene(document.getElementById("stage-3d-canvas"), {
    mode: "theatre",
    accent: unit.color || "#9B8EC4",
    activeSide: lineIdx % 2,
    speaker: curLine.speaker,
    lineEn: curLine.en,
    lineZh: curLine.zh,
    onClickItem() {
      speak(curLine.en, { avatar: curLine.avatar, speaker: curLine.speaker });
    }
  });
  scope.onCleanup(() => api.dispose());

  document.getElementById("s3d-th-prev")?.addEventListener("click", () => {
    const prevIdx = (lineIdx - 1 + lines.length) % lines.length;
    store.setUi({ theatre3dLineIdx: prevIdx }, "view");
    if (lines[prevIdx]) speak(lines[prevIdx].en, { avatar: lines[prevIdx].avatar, speaker: lines[prevIdx].speaker });
  });
  document.getElementById("s3d-th-next")?.addEventListener("click", () => {
    const nextIdx = (lineIdx + 1) % lines.length;
    if (nextIdx === 0) store.actions.markUnitTask(unit.id, "theatreSentences");
    store.setUi({ theatre3dLineIdx: nextIdx }, "view");
    if (lines[nextIdx]) speak(lines[nextIdx].en, { avatar: lines[nextIdx].avatar, speaker: lines[nextIdx].speaker });
  });
  document.getElementById("s3d-th-speak")?.addEventListener("click", () => {
    speak(curLine.en, { avatar: curLine.avatar, speaker: curLine.speaker });
  });
  document.getElementById("s3d-th-mic")?.addEventListener("click", (e) => {
    startSpeakCheck(curLine.en, e.currentTarget, (res) => {
      if (!res.offlineMode && res.score >= 75) {
        rewardBeads(res.score >= 90 ? 3 : 2, `🎤 3D 剧场跟读 ${res.score} 分！`);
      } else if (res.offlineMode) {
        showToast("🎧 已录下原声，点「听这句台词」对比自查哦～");
      }
    });
  });

  const readStoryBtn = document.getElementById("s3d-read-story");
  readStoryBtn?.addEventListener("click", () => {
    if (!unit.reading?.text) return;
    if (readStoryBtn.dataset.reading === "1" && isSpeaking()) {
      stopSpeaking();
      readStoryBtn.dataset.reading = "0";
      readStoryBtn.textContent = "🔊 听全文";
      return;
    }
    readStoryBtn.dataset.reading = "1";
    readStoryBtn.textContent = "⏹ 停止朗读";
    speak(unit.reading.text);
  });

  panel.querySelectorAll("[data-s3d-rq]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const qIdx = Number(btn.dataset.s3dRq);
      const oIdx = Number(btn.dataset.s3dRo);
      const qObj = readingQs[qIdx];
      if (oIdx === qObj.answer) {
        store.actions.markUnitTask(unit.id, "reading", qIdx);
        playSfx("correct");
        rewardBeads(4, "阅读理解答对啦！");
        store.notify("view");
      } else {
        playSfx("wrong");
        showToast("再想想看，或切到经典模式查看完整课文哦～");
      }
    });
  });
}
