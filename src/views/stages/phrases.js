import { playSfx, speak } from "../../services/audio.js";
import { escapeHtml, renderHighlightedWord } from "../../utils/dom.js";

export function renderStagePhrases(panel, unit, { switchStage }) {
  const phrases = unit.phrases || [];
  const sentences = unit.keySentences || [];

  const padNum = (n) => String(n + 1).padStart(2, "0");

  const phrasesHtml =
    phrases.length > 0
      ? phrases
          .map(
            (p, i) => `
        <article class="ps-card ps-phrase-card" data-speak-phrase="${i}">
          <div class="ps-card-top">
            <div class="ps-title-wrap">
              <span class="ps-index-pill ps-index-phrase">${padNum(i)}</span>
              <div class="ps-en">${renderHighlightedWord(p.en, p.highlight)}</div>
            </div>
            <button class="qw-speak-btn ps-speak-btn" type="button" data-speak-phrase-only="${i}" title="朗读短语" aria-label="朗读短语 ${escapeHtml(p.en)}">
              🔊
            </button>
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
              <span class="ps-index-pill ps-index-sent">必背 ${padNum(i)}</span>
              <div class="ps-en ps-sent-en">${escapeHtml(s.en)}</div>
            </div>
            <button class="qw-speak-btn ps-speak-btn ps-speak-rose" type="button" data-speak-keysent-btn="${i}" title="朗读句型" aria-label="朗读句型">
              🔊
            </button>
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
    <div class="phrases-studio-grid ps-grid">
      <section class="ps-col ps-col-phrases">
        <div class="ps-col-header">
          <div class="ps-col-title">
            <span class="ps-col-orb">🧩</span>
            <div>
              <h3>高频短语搭配</h3>
              <p>点 🔊 听短语，点下方例句听整句跟读</p>
            </div>
          </div>
          <span class="ps-count-pill">${phrases.length} 组</span>
        </div>
        <div class="ps-card-list">${phrasesHtml}</div>
      </section>

      <section class="ps-col ps-col-sentences">
        <div class="ps-col-header">
          <div class="ps-col-title">
            <span class="ps-col-orb ps-col-orb-rose">💬</span>
            <div>
              <h3>必背核心句型</h3>
              <p>点 🔊 反复跟读，牢记下方必考语法点</p>
            </div>
          </div>
          <span class="ps-count-pill ps-count-rose">${sentences.length} 句</span>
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

  panel.querySelectorAll("[data-speak-phrase-only]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const p = phrases[Number(btn.dataset.speakPhraseOnly)];
      if (!p) return;
      pulseBtn(btn);
      speak(p.en);
    });
  });

  panel.querySelectorAll("[data-speak-phrase-ex]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      const p = phrases[Number(el.dataset.speakPhraseEx)];
      if (!p) return;
      speak(p.example || p.en);
      playSfx("pop");
    });
  });

  panel.querySelectorAll("[data-speak-phrase]").forEach((el) => {
    el.addEventListener("click", () => {
      const p = phrases[Number(el.dataset.speakPhrase)];
      if (!p) return;
      pulseBtn(el.querySelector(".ps-speak-btn"));
      speak(p.en);
    });
  });

  panel.querySelectorAll("[data-speak-keysent-btn]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const s = sentences[Number(btn.dataset.speakKeysentBtn)];
      if (!s) return;
      pulseBtn(btn);
      speak(s.en);
    });
  });

  panel.querySelectorAll("[data-speak-keysent]").forEach((el) => {
    el.addEventListener("click", () => {
      const s = sentences[Number(el.dataset.speakKeysent)];
      if (!s) return;
      pulseBtn(el.querySelector(".ps-speak-btn"));
      speak(s.en);
    });
  });

  document.getElementById("btn-phrases-next").addEventListener("click", () => {
    switchStage("listen");
  });
}
