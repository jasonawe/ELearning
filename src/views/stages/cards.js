import { store } from "../../store/index.js";
import { playSfx, speak } from "../../services/audio.js";
import { renderSpeechScoreHtml, startSpeakCheck, stopActiveSpeech } from "../../services/speech-recorder.js";
import {
  escapeHtml,
  renderHighlightedExample,
  renderHighlightedWord,
  showToast
} from "../../utils/dom.js";
import { rewardBeads } from "../feedback.js";

export function renderStageCards(panel, unit, { scope, switchStage }) {
  const state = store.getState();
  const ui = store.getUi();
  scope.onCleanup(stopActiveSpeech);

  const total = unit.words.length;
  if (ui.cardIdx >= total) ui.cardIdx = 0;
  const w = unit.words[ui.cardIdx];
  const key = `${unit.id}:${w.word}`;
  const isDone = !!state.mastered[key];

  if (ui.showQuickWall) {
    const tilesHtml = unit.words
      .map(
        (item, i) => `
        <div class="quick-word-tile ${item.keyWord ? "is-key" : ""}" data-jump-word="${i}">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
            <span style="font-size:1.15rem; font-weight:900;">${item.emoji} ${renderHighlightedWord(item.word, item.highlight)}</span>
            ${item.keyWord ? `<span class="key-star-badge" style="margin:0;">⭐ 必考</span>` : ""}
          </div>
          <div style="color:#D9486B; font-weight:800; font-size:0.9rem; margin-bottom:4px;">${escapeHtml(item.zh)} <span style="color:var(--muted); font-weight:600; font-size:0.8rem;">${escapeHtml(item.ipa)}</span></div>
          ${item.formula ? `<div style="font-size:0.78rem; color:#3730A3; font-weight:700;">${escapeHtml(item.formula)}</div>` : ""}
        </div>
      `
      )
      .join("");

    panel.innerHTML = `
      <div>
        <div class="card-counter">
          <span>📋 本单元重点词速记墙（共 ${total} 词 · 荧光标出必考拼写点 · 点击任意卡片发音并细看）</span>
          <button class="btn btn-primary btn-sm" id="btn-toggle-wall">🃏 切回 3D 单卡模式</button>
        </div>
        <div class="quick-wall-grid">${tilesHtml}</div>
      </div>
    `;

    document.getElementById("btn-toggle-wall").addEventListener("click", () => {
      store.setUi({ showQuickWall: false }, "view");
    });
    panel.querySelectorAll("[data-jump-word]").forEach((tile) => {
      tile.addEventListener("click", () => {
        const idx = Number(tile.dataset.jumpWord);
        store.setUi({ cardIdx: idx, cardFlipped: false, showQuickWall: false }, "view");
        speak(unit.words[idx].word);
      });
    });
    return;
  }

  const scoreHtml = renderSpeechScoreHtml(w.word);

  panel.innerHTML = `
    <div class="flashcard-wrap ${scoreHtml ? "has-score-layout" : ""}">
      <div class="card-counter">
        <span>第 ${ui.cardIdx + 1} / ${total} 个单词 · ${isDone ? "✅ 已掌握" : "🫧 学会可领 +2 颗豆"}</span>
        <button class="btn btn-ghost btn-sm" id="btn-toggle-wall">📋 全单元重点速记墙</button>
      </div>

      <div id="mic-wave-host"></div>

      <div class="cards-main-row ${scoreHtml ? "has-score" : ""}">
        <div class="flip-scene">
          <div class="flip-card-3d ${ui.cardFlipped ? "is-flipped" : ""}" id="flip-card-3d">
            <div class="flip-face">
              ${w.keyWord ? `<div class="key-star-badge">⭐ 单元核心必考词</div>` : ""}
              <div class="word-emoji">${w.emoji}</div>
              <div class="word-en">${renderHighlightedWord(w.word, w.highlight)}</div>
              <div class="word-chunks">自然拼读：${escapeHtml(w.chunks)}</div>
              <div class="word-ipa-row">
                <span>${escapeHtml(w.pos)}</span>
                <span>${escapeHtml(w.ipa)}</span>
                <button class="btn btn-secondary btn-sm" id="btn-speak-word">🔊 听发音</button>
                <button class="btn btn-mic btn-sm" id="btn-mic-word">🎤 我来读</button>
              </div>
              ${w.formula ? `<div class="formula-banner">${escapeHtml(w.formula)}</div>` : ""}
              <div class="flip-hint-pill">🔄 点卡片 3D 翻转看中文、高亮例句和易错妙招</div>
            </div>

            <div class="flip-face flip-face-back">
              <div style="font-size:1.15rem; font-weight:800; color:var(--muted); margin-bottom:4px;">${w.emoji} ${renderHighlightedWord(w.word, w.highlight)}</div>
              <div class="word-zh">${escapeHtml(w.zh)}</div>

              <div class="word-example-box" id="box-speak-example" title="点击朗读例句" style="width:100%;">
                <div class="word-example-en">🔊 ${renderHighlightedExample(w.example, w.word)}</div>
                <div class="word-example-zh">${escapeHtml(w.exampleZh)}</div>
              </div>

              <div class="word-tip" style="width:100%;">✨ 记忆小妙招：${escapeHtml(w.tip)}</div>
              <div class="flip-hint-pill">🔄 再点一下翻回英文正面</div>
            </div>
          </div>
        </div>

        ${scoreHtml ? `<div class="cards-score-col">${scoreHtml}</div>` : ""}
      </div>

      <div class="flashcard-controls">
        <button class="btn btn-ghost" id="btn-prev-card" ${ui.cardIdx === 0 ? "disabled" : ""}>⬅️ 上一个</button>
        <button class="btn ${isDone ? "btn-ghost" : "btn-success"}" id="btn-master-word">
          ${isDone ? "⭐ 已学会（点此重读）" : "✅ 我学会啦！+2颗豆"}
        </button>
        <button class="btn btn-primary" id="btn-next-card">
          ${ui.cardIdx === total - 1 ? "🎧 进入第3关：听音抓豆" : "下一个 ➡️"}
        </button>
      </div>
    </div>
  `;

  document.getElementById("btn-toggle-wall").addEventListener("click", () => {
    store.setUi({ showQuickWall: true }, "view");
  });

  const flipEl = document.getElementById("flip-card-3d");
  flipEl.addEventListener("click", () => {
    ui.cardFlipped = !ui.cardFlipped;
    flipEl.classList.toggle("is-flipped", ui.cardFlipped);
    playSfx("pop");
  });

  document.getElementById("btn-speak-word").addEventListener("click", (e) => {
    e.stopPropagation();
    speak(w.word);
  });

  const handleMic = (btn) => {
    startSpeakCheck(w.word, btn, (res) => {
      if (res.score >= 75) {
        store.actions.markWordMastered(unit.id, w.word);
        rewardBeads(res.score >= 90 ? 3 : 2, `🎤 发音 ${res.score} 分！${w.word}`);
      }
      store.notify("view");
    });
  };

  document.getElementById("btn-mic-word").addEventListener("click", (e) => {
    e.stopPropagation();
    handleMic(e.currentTarget);
  });

  const compareListenBtn = document.getElementById("btn-score-compare-listen");
  if (compareListenBtn) {
    compareListenBtn.addEventListener("click", () => speak(w.word));
  }
  const playMineBtn = document.getElementById("btn-score-play-mine");
  if (playMineBtn && ui.lastSpeechResult?.audioUrl) {
    playMineBtn.addEventListener("click", () => {
      const audio = new Audio(ui.lastSpeechResult.audioUrl);
      audio.play().catch(() => showToast("录音播放失败，请重试～"));
    });
  }
  const scoreRetryBtn = document.getElementById("btn-score-retry");
  if (scoreRetryBtn) {
    scoreRetryBtn.addEventListener("click", (e) => handleMic(e.currentTarget));
  }

  document.getElementById("box-speak-example").addEventListener("click", (e) => {
    e.stopPropagation();
    speak(w.example);
  });

  document.getElementById("btn-prev-card").addEventListener("click", () => {
    if (ui.cardIdx > 0) {
      store.setUi({ cardIdx: ui.cardIdx - 1, cardFlipped: false }, "view");
    }
  });

  document.getElementById("btn-master-word").addEventListener("click", () => {
    speak(w.word);
    if (!store.getState().mastered[key]) {
      store.actions.markWordMastered(unit.id, w.word);
      playSfx("correct");
      rewardBeads(2, `学会了 ${w.word}！`);
      store.notify("view");
    } else {
      playSfx("pop");
    }
  });

  document.getElementById("btn-next-card").addEventListener("click", () => {
    if (ui.cardIdx < total - 1) {
      const nextIdx = ui.cardIdx + 1;
      store.setUi({ cardIdx: nextIdx, cardFlipped: false }, "view");
      speak(unit.words[nextIdx].word);
    } else {
      switchStage("listen");
    }
  });
}
