import { store } from "../../store/index.js";
import { getDueReviewWords } from "../../store/selectors.js";
import { playSfx, speak } from "../../services/audio.js";
import { escapeHtml, openModal, renderHighlightedWord } from "../../utils/dom.js";
import { rewardBeads } from "../feedback.js";

export function openReviewModal() {
  const dueList = getDueReviewWords(store.getState());
  if (dueList.length === 0) {
    openModal(
      "⏰ 艾宾浩斯智能闪复习",
      `<div style="text-align:center; padding:28px 10px; color:var(--muted);">
         <div style="font-size:3rem; margin-bottom:8px;">🌱</div>
         <p style="font-weight:800; color:var(--ink);">还没有已学单词进入复习队列哦！</p>
         <p style="font-size:0.9rem; margin-top:6px;">先去任意单元点几张「单词豆豆卡」或玩一局消消乐，系统就会按 <b>第 1 / 3 / 7 天遗忘曲线</b> 自动帮你安排复习啦！</p>
       </div>`
    );
    return;
  }

  const listHtml = dueList
    .map(
      (item, idx) => `
      <div class="mistake-item" style="background:#F5F3FF; border-color:#DDD6FE;">
        <div style="flex:1; cursor:pointer;" data-rev-speak="${idx}" title="点击朗读单词">
          <div style="font-weight:900; font-size:1.1rem;">${item.wordObj.emoji} ${renderHighlightedWord(item.wordObj.word, item.wordObj.highlight)} <span style="font-size:0.78rem; color:#6D28D9;">${item.unitNum}</span></div>
          <div style="color:#D9486B; font-weight:800; font-size:0.9rem;">${escapeHtml(item.wordObj.zh)} <span style="color:var(--muted); font-weight:600;">${escapeHtml(item.wordObj.ipa)}</span></div>
          ${item.wordObj.formula ? `<div style="font-size:0.8rem; color:#4338CA;">${escapeHtml(item.wordObj.formula)}</div>` : ""}
        </div>
        <div style="display:flex; gap:6px; flex-shrink:0;">
          <button type="button" class="btn btn-secondary btn-sm" data-rev-speak="${idx}" title="朗读单词">🔊</button>
          <button type="button" class="btn btn-success btn-sm" data-rev-pass="${idx}">✅ 记牢了 +3豆</button>
        </div>
      </div>
    `
    )
    .join("");

  openModal(
    `⏰ 智能闪复习（${dueList.length} 词 · 遗忘曲线自动安排）`,
    `<p style="font-size:0.86rem; color:var(--muted); margin-bottom:12px;">💡 每天花 1 分钟快速回看刚学过的词，记忆牢固度翻倍，每复习 1 词直接领 <b>+3 颗复习豆</b>！</p>${listHtml}`
  );

  const body = document.getElementById("modal-body");
  body.querySelectorAll("[data-rev-speak]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      const item = dueList[Number(el.dataset.revSpeak)];
      if (item) speak(item.wordObj.word);
    });
  });
  body.querySelectorAll("[data-rev-pass]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = dueList[Number(btn.dataset.revPass)];
      if (!item) return;
      const { nextDays } = store.actions.completeReviewWord(item.key, item.stage);
      playSfx("correct");
      rewardBeads(3, `复习巩固 ${item.wordObj.word}（${nextDays}天后再提醒）`);
      btn.disabled = true;
      btn.textContent = "已巩固 ✨";
    });
  });
}
