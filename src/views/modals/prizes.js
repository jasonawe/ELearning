import { DAILY_GOAL, DEFAULT_PRIZES } from "../../data/progression.js";
import { store } from "../../store/index.js";
import { countClearedUnits, countIronedTotal } from "../../store/selectors.js";
import { playSfx } from "../../services/audio.js";
import { burstBeadParticles } from "../../services/fx-canvas.js";
import { escapeHtml, openModal, showToast } from "../../utils/dom.js";

export function openPrizesModal() {
  const state = store.getState();
  const ironedCount = countIronedTotal(state);
  const clearedUnits = countClearedUnits(state);
  const prizes = DEFAULT_PRIZES || [];

  const prizeCardsHtml = prizes
    .map((p) => {
      const canRedeem = ironedCount >= p.costIroned && state.rareBeads >= p.costRare;
      const reqParts = [];
      if (p.costIroned > 0) reqParts.push(`🔥 ${p.costIroned} 件 3D 作品`);
      if (p.costRare > 0) reqParts.push(`✨ ${p.costRare} 颗稀有闪豆`);
      return `
        <div class="prize-card">
          <div>
            <div style="font-size:1.8rem; margin-bottom:4px;">${p.icon}</div>
            <div style="font-weight:900; font-size:1rem; margin-bottom:4px;">${escapeHtml(p.name)}</div>
            <div style="font-size:0.84rem; color:var(--muted);">${escapeHtml(p.desc)}</div>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding-top:8px; border-top:1px dashed #FBCFE8;">
            <span style="font-size:0.8rem; font-weight:800; color:#BE185D;">需要：${reqParts.join(" + ")}</span>
            <button class="btn ${canRedeem ? "btn-primary" : "btn-ghost"} btn-sm" data-redeem-prize="${p.id}" ${canRedeem ? "" : "disabled"}>
              ${canRedeem ? "🎟️ 立即兑换" : "努力攒豆中"}
            </button>
          </div>
        </div>
      `;
    })
    .join("");

  const vouchersHtml =
    state.vouchers.length > 0
      ? `<div style="margin-top:18px;">
           <h3 style="font-size:0.98rem; font-weight:900; margin-bottom:8px;">🎟️ 我已兑换的奖品券（拿给爸爸妈妈核销！）</h3>
           ${state.vouchers
             .map(
               (v) => `
             <div class="voucher-ticket">
               <span><b>${v.icon} ${escapeHtml(v.name)}</b></span>
               <span style="font-size:0.8rem; color:#BE185D; font-weight:800;">已盖章 · ${escapeHtml(v.date)}</span>
             </div>
           `
             )
             .join("")}
         </div>`
      : "";

  openModal(
    "🎁 奖励规则 & 现实奖品兑换屋",
    `
      <div class="workbench-card" style="background:linear-gradient(135deg,#FFF5F8,#FFFBEB); border-color:#FBCFE8; margin-bottom:14px;">
        <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
          <span class="pill" style="background:#fff; border-color:#FBCFE8; font-size:0.8rem;">🫧 库存学习豆 <b>${state.beads}</b></span>
          <span class="pill" style="background:#fff; border-color:#FBCFE8; font-size:0.8rem;">✨ 稀有闪豆 <b>${state.rareBeads}</b></span>
          <span class="pill" style="background:#fff; border-color:#FBCFE8; font-size:0.8rem;">🎁 待拆盲盒 <b>${state.blindBoxes || 0}</b></span>
          <span class="pill" style="background:#fff; border-color:#FBCFE8; font-size:0.8rem;">🔥 已熨烫 3D 作品 <b>${ironedCount}</b></span>
          <span class="pill" style="background:#fff; border-color:#FBCFE8; font-size:0.8rem;">🏅 已通关单元 <b>${clearedUnits}</b></span>
        </div>

        <h3 style="margin-bottom:6px;">✨ 最新奖励与闯关规则</h3>
        <div style="font-size:0.84rem; color:#5B4B66; line-height:1.72;">
          <div>1️⃣ <b>学英语赚拼豆（1 豆 = +2 经验）</b>：学会单词 <b>+2</b>、听音选对 <b>+3</b>、消消乐通关 <b>+6</b>、字母拼豆 <b>+4</b>、拼句 <b>+5</b>、微阅读答对 <b>+4</b>、在线跟读打分达标 <b>+2~3</b>、智能复习 <b>+3</b>、英语配色挑战 <b>+5</b>。</div>
          <div>2️⃣ <b>拆 🎁 拼豆盲盒 & 赚 ✨ 稀有闪豆</b>：听音连对 <b>3 题</b>、每日攒满 <b>${DAILY_GOAL} 豆</b> 达成连胜或单单元 <b>1–5 关通关</b> 都会掉落可拆开的 <b>🎁 拼豆盲盒</b>（随机爆 SSR/SR/R 大量学习豆与稀有闪豆）；消消乐快速通关（<b>+1 稀有豆</b>）、消灭 <b>🎯 错题悬赏</b>（<b>+4 豆 + 1 稀有豆</b>）。</div>
          <div>3️⃣ <b>通关 1–5 关解锁图鉴 · 学习豆拼 3D 作品</b>：完成单元 <b>第 1–5 关全部任务</b>（背词、短语/句型听读、听音、拼词、对话与阅读）后解锁本单元 <b>「6. 3D 拼豆台」</b> 与对应图鉴；在 <b>「🫧 拼豆工坊」</b> 自由创作也消耗学习豆（擦除/删草稿全额退豆），<b>🔥 熨烫定型</b> 后永久锁定展示并计入 3D 作品总数。</div>
          <div>4️⃣ <b>兑换现实奖品券</b>：满足 <b>🔥 已熨烫 3D 作品数</b>（含单元挂件 + 自由创作作品）和 <b>✨ 稀有闪豆</b> 即可兑换（仅扣稀有闪豆，3D 作品永久保留在作品墙与首页 3D 展台！）。</div>
        </div>
      </div>

      <h3 style="font-size:1rem; font-weight:900;">🎀 可兑换的现实奖品清单</h3>
      <div class="prize-grid">${prizeCardsHtml}</div>
      ${vouchersHtml}
    `
  );

  const body = document.getElementById("modal-body");
  body.querySelectorAll("[data-redeem-prize]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const res = store.actions.redeemPrize(btn.dataset.redeemPrize);
      if (!res.ok) return;
      playSfx("iron");
      burstBeadParticles(36);
      showToast(`🎟️ 兑换成功！快拿「${res.prize.name}」找爸爸妈妈兑现吧！`);
      openPrizesModal();
    });
  });
}
