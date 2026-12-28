import { store } from "../../store/index.js";
import { playSfx, speak } from "../../services/audio.js";
import { escapeHtml, openModal } from "../../utils/dom.js";
import { rewardBeads } from "../feedback.js";

export function openMistakesModal() {
  const state = store.getState();
  if (state.mistakes.length === 0) {
    openModal(
      "🫙 错题豆罐",
      `<div style="text-align:center; padding:32px 10px; color:var(--muted);">
         <div style="font-size:3rem; margin-bottom:8px;">✨</div>
         <p style="font-weight:700;">错题豆罐空空如也！你太厉害啦！</p>
       </div>`
    );
    return;
  }

  const listHtml = state.mistakes
    .map(
      (m, idx) => `
      <div class="mistake-item">
        <div>
          <div style="font-weight:900; font-size:1.1rem;">${escapeHtml(m.word)} <span style="font-weight:600; color:var(--muted); font-size:0.88rem;">${escapeHtml(m.ipa)}</span></div>
          <div style="color:#D9486B; font-weight:700; font-size:0.92rem;">${escapeHtml(m.zh)}</div>
          <div style="color:var(--muted); font-size:0.84rem;">${escapeHtml(m.example || "")}</div>
        </div>
        <div style="display:flex; gap:8px; flex-shrink:0;">
          <button class="btn btn-secondary btn-sm" data-mistake-speak="${idx}">🔊</button>
          <button class="btn btn-success btn-sm" data-mistake-clear="${idx}">✅ 学会了</button>
        </div>
      </div>
    `
    )
    .join("");

  openModal(`🫙 错题豆罐（共 ${state.mistakes.length} 个词）`, listHtml);

  const body = document.getElementById("modal-body");
  body.querySelectorAll("[data-mistake-speak]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const m = store.getState().mistakes[Number(btn.dataset.mistakeSpeak)];
      if (m) speak(m.word);
    });
  });
  body.querySelectorAll("[data-mistake-clear]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.mistakeClear);
      const removed = store.actions.removeMistake(idx);
      playSfx("correct");
      if (removed) rewardBeads(4, `🎯 消灭错题悬赏 ${removed.word}！`, 1);
      openMistakesModal();
    });
  });
}
