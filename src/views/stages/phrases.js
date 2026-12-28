import { playSfx, speak } from "../../services/audio.js";
import { escapeHtml, renderHighlightedWord } from "../../utils/dom.js";

export function renderStagePhrases(panel, unit, { switchStage }) {
  const phrases = unit.phrases || [];
  const sentences = unit.keySentences || [];

  const phrasesHtml =
    phrases.length > 0
      ? phrases
          .map(
            (p, i) => `
        <div class="phrase-card" data-speak-phrase="${i}" title="点击跟读短语与例句">
          <div class="phrase-en">🔊 ${renderHighlightedWord(p.en, p.highlight)}</div>
          <div class="phrase-zh">${escapeHtml(p.zh)}</div>
          <div class="phrase-ex">例句：${escapeHtml(p.example)}</div>
        </div>
      `
          )
          .join("")
      : `<p style="color:var(--muted);">本单元重点短语已融入单词卡片中～</p>`;

  const sentencesHtml =
    sentences.length > 0
      ? sentences
          .map(
            (s, i) => `
        <div class="phrase-card" data-speak-keysent="${i}" title="点击听核心句型朗读">
          <div class="phrase-en">🔊 ${escapeHtml(s.en)}</div>
          <div class="phrase-zh">${escapeHtml(s.zh)}</div>
          <span class="sentence-point-tag">💡 考点：${escapeHtml(s.point)}</span>
        </div>
      `
          )
          .join("")
      : `<p style="color:var(--muted);">点击顶部必背句型或进入第 5 关练习完整对话～</p>`;

  panel.innerHTML = `
    <div class="phrases-studio-grid">
      <div class="studio-col">
        <h3><span>🧩 高频短语搭配（点击朗读）</span><span class="content-mini-pill">${phrases.length} 组</span></h3>
        ${phrasesHtml}
      </div>
      <div class="studio-col">
        <h3><span>💬 必背核心句型（点击朗读）</span><span class="content-mini-pill">${sentences.length} 句</span></h3>
        ${sentencesHtml}
        <div style="margin-top:16px; text-align:right;">
          <button class="btn btn-primary btn-sm" id="btn-phrases-next">🎧 去第 3 关：听音抓豆豆 ➡️</button>
        </div>
      </div>
    </div>
  `;

  panel.querySelectorAll("[data-speak-phrase]").forEach((el) => {
    el.addEventListener("click", () => {
      const p = phrases[Number(el.dataset.speakPhrase)];
      if (p) {
        speak(p.example || p.en);
        playSfx("pop");
      }
    });
  });

  panel.querySelectorAll("[data-speak-keysent]").forEach((el) => {
    el.addEventListener("click", () => {
      const s = sentences[Number(el.dataset.speakKeysent)];
      if (s) {
        speak(s.en);
        playSfx("pop");
      }
    });
  });

  document.getElementById("btn-phrases-next").addEventListener("click", () => {
    switchStage("listen");
  });
}
