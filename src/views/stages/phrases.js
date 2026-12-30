import { store } from "../../store/index.js";
import { playSfx, speak } from "../../services/audio.js";
import { renderSpeechScoreHtml, startSpeakCheck, stopActiveSpeech } from "../../services/speech-recorder.js";
import { escapeHtml, renderHighlightedWord, showToast } from "../../utils/dom.js";
import { rewardBeads } from "../feedback.js";

export function renderStagePhrases(panel, unit, { scope, switchStage }) {
  scope.onCleanup(stopActiveSpeech);
  const state = store.getState();
  const ui = store.getUi();
  const heardMap = state.unitProgress?.[unit.id]?.phrasesHeard || {};
  const phrases = unit.phrases || [];
  const sentences = unit.keySentences || [];
  const phrasesHeardCount = phrases.filter((_, i) => !!heardMap[`p_${i}`]).length;
  const sentsHeardCount = sentences.filter((_, i) => !!heardMap[`s_${i}`]).length;

  const padNum = (n) => String(n + 1).padStart(2, "0");

  const activeSpeechTarget = ui.lastSpeechResult?.target || "";
  const isTargetInStage =
    phrases.some((p) => p.en === activeSpeechTarget) ||
    sentences.some((s) => s.en === activeSpeechTarget);
  const speechScoreHtml = isTargetInStage ? renderSpeechScoreHtml(activeSpeechTarget) : "";

  const phrasesHtml =
    phrases.length > 0
      ? phrases
          .map(
            (p, i) => `
        <article class="ps-card ps-phrase-card" data-speak-phrase="${i}">
          <div class="ps-card-top">
            <div class="ps-title-wrap">
              <span class="ps-index-pill ps-index-phrase">${padNum(i)}${heardMap[`p_${i}`] ? " ✅" : ""}</span>
              <div class="ps-en">${renderHighlightedWord(p.en, p.highlight)}</div>
            </div>
            <div style="display:flex; gap:6px; flex-shrink:0;">
              <button class="qw-speak-btn ps-speak-btn" type="button" data-speak-phrase-only="${i}" title="听短语发音" aria-label="朗读短语 ${escapeHtml(p.en)}">
                🔊
              </button>
              <button class="qw-speak-btn ps-speak-btn ps-speak-rose" type="button" data-mic-phrase="${i}" title="跟读短语并录音对比" aria-label="跟读短语 ${escapeHtml(p.en)}">
                🎤
              </button>
            </div>
          </div>
          <div class="ps-zh-bar">${escapeHtml(p.zh)}</div>
          ${
            p.example
              ? `
            <div class="ps-example-box" data-speak-phrase-ex="${i}" title="点击听例句朗读">
              <span class="ps-ex-tag">🔊 例句</span>
              <span class="ps-ex-text">${escapeHtml(p.example)}</span>
            </div>
          `
              : ""
          }
        </article>
      `
          )
          .join("")
      : `<div class="ps-empty">本单元重点短语已融入单词卡片中～</div>`;

  const sentencesHtml =
    sentences.length > 0
      ? sentences
          .map(
            (s, i) => `
        <article class="ps-card ps-sentence-card" data-speak-keysent="${i}">
          <div class="ps-card-top">
            <div class="ps-title-wrap">
              <span class="ps-index-pill ps-index-sent">必背 ${padNum(i)}${heardMap[`s_${i}`] ? " ✅" : ""}</span>
              <div class="ps-en ps-sent-en">${escapeHtml(s.en)}</div>
            </div>
            <div style="display:flex; gap:6px; flex-shrink:0;">
              <button class="qw-speak-btn ps-speak-btn" type="button" data-speak-keysent-btn="${i}" title="听句型发音" aria-label="朗读句型">
                🔊
              </button>
              <button class="qw-speak-btn ps-speak-btn ps-speak-rose" type="button" data-mic-keysent="${i}" title="跟读句型并录音对比" aria-label="跟读句型">
                🎤
              </button>
            </div>
          </div>
          <div class="ps-zh-bar ps-sent-zh">${escapeHtml(s.zh)}</div>
          ${
            s.point
              ? `
            <div class="ps-point-box">
              <span class="ps-point-badge">💡 必考语法点</span>
              <span class="ps-point-text">${escapeHtml(s.point)}</span>
            </div>
          `
              : ""
          }
        </article>
      `
          )
          .join("")
      : `<div class="ps-empty">点击顶部必背句型或进入第 5 关练习完整对话～</div>`;

  panel.innerHTML = `
    <div id="mic-wave-host"></div>
    ${speechScoreHtml ? `<div style="margin-bottom:16px;">${speechScoreHtml}</div>` : ""}
    <div class="phrases-studio-grid ps-grid">
      <section class="ps-col ps-col-phrases">
        <div class="ps-col-header">
          <div class="ps-col-title">
            <span class="ps-col-orb">🧩</span>
            <div>
              <h3>高频短语搭配</h3>
              <p>先点 🔊 听标准音，再点 🎤 开口跟读练发音！</p>
            </div>
          </div>
          <span class="ps-count-pill">${phrasesHeardCount}/${phrases.length} 已练</span>
        </div>
        <div class="ps-card-list">${phrasesHtml}</div>
      </section>

      <section class="ps-col ps-col-sentences">
        <div class="ps-col-header">
          <div class="ps-col-title">
            <span class="ps-col-orb ps-col-orb-rose">💬</span>
            <div>
              <h3>必背核心句型</h3>
              <p>点 🔊 听读、点 🎤 跟读，牢记下方必考语法点</p>
            </div>
          </div>
          <span class="ps-count-pill ps-count-rose">${sentsHeardCount}/${sentences.length} 已练</span>
        </div>
        <div class="ps-card-list">${sentencesHtml}</div>
        <div class="ps-footer-cta">
          <button class="btn btn-primary btn-sm" id="btn-phrases-next">🎧 去第 3 关：听音抓豆豆 ➡️</button>
        </div>
      </section>
    </div>
  `;

  const pulseBtn = (btn) => {
    if (!btn) return;
    btn.classList.add("is-speaking");
    setTimeout(() => btn.classList.remove("is-speaking"), 520);
  };

  const markHeard = (key) => {
    const wasHeard = !!store.getState().unitProgress?.[unit.id]?.phrasesHeard?.[key];
    store.actions.markUnitTask(unit.id, "phrase", key);
    if (!wasHeard) store.notify("view");
  };

  const runFollowRead = (text, taskKey, btn) => {
    startSpeakCheck(text, btn, (res) => {
      store.actions.markUnitTask(unit.id, "phrase", taskKey);
      if (!res.offlineMode && res.score >= 75) {
        rewardBeads(res.score >= 90 ? 3 : 2, `🎤 跟读 ${res.score} 分！`);
      }
      store.notify("view");
    });
  };

  panel.querySelectorAll("[data-speak-phrase-only]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const idx = Number(btn.dataset.speakPhraseOnly);
      const p = phrases[idx];
      if (!p) return;
      pulseBtn(btn);
      speak(p.en);
      markHeard(`p_${idx}`);
    });
  });

  panel.querySelectorAll("[data-mic-phrase]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const idx = Number(btn.dataset.micPhrase);
      const p = phrases[idx];
      if (!p) return;
      runFollowRead(p.en, `p_${idx}`, btn);
    });
  });

  panel.querySelectorAll("[data-speak-phrase-ex]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      const idx = Number(el.dataset.speakPhraseEx);
      const p = phrases[idx];
      if (!p) return;
      speak(p.example || p.en);
      playSfx("pop");
      markHeard(`p_${idx}`);
    });
  });

  panel.querySelectorAll("[data-speak-phrase]").forEach((el) => {
    el.addEventListener("click", () => {
      const idx = Number(el.dataset.speakPhrase);
      const p = phrases[idx];
      if (!p) return;
      pulseBtn(el.querySelector("[data-speak-phrase-only]"));
      speak(p.en);
      markHeard(`p_${idx}`);
    });
  });

  panel.querySelectorAll("[data-speak-keysent-btn]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const idx = Number(btn.dataset.speakKeysentBtn);
      const s = sentences[idx];
      if (!s) return;
      pulseBtn(btn);
      speak(s.en);
      markHeard(`s_${idx}`);
    });
  });

  panel.querySelectorAll("[data-mic-keysent]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const idx = Number(btn.dataset.micKeysent);
      const s = sentences[idx];
      if (!s) return;
      runFollowRead(s.en, `s_${idx}`, btn);
    });
  });

  panel.querySelectorAll("[data-speak-keysent]").forEach((el) => {
    el.addEventListener("click", () => {
      const idx = Number(el.dataset.speakKeysent);
      const s = sentences[idx];
      if (!s) return;
      pulseBtn(el.querySelector("[data-speak-keysent-btn]"));
      speak(s.en);
      markHeard(`s_${idx}`);
    });
  });

  if (speechScoreHtml && activeSpeechTarget) {
    document.getElementById("btn-score-close")?.addEventListener("click", () => {
      store.setUi({ lastSpeechResult: null }, "view");
    });
    document.getElementById("btn-score-compare-listen")?.addEventListener("click", () => {
      speak(activeSpeechTarget);
    });
    document.getElementById("btn-score-play-mine")?.addEventListener("click", () => {
      const url = store.getUi().lastSpeechResult?.audioUrl;
      if (url) {
        new Audio(url).play().catch(() => showToast("录音播放失败，请重试～"));
      }
    });
    document.getElementById("btn-score-retry")?.addEventListener("click", (e) => {
      const pIdx = phrases.findIndex((p) => p.en === activeSpeechTarget);
      const sIdx = sentences.findIndex((s) => s.en === activeSpeechTarget);
      const key = pIdx >= 0 ? `p_${pIdx}` : sIdx >= 0 ? `s_${sIdx}` : "p_0";
      runFollowRead(activeSpeechTarget, key, e.currentTarget);
    });
  }

  document.getElementById("btn-phrases-next").addEventListener("click", () => {
    switchStage("listen");
  });
}
