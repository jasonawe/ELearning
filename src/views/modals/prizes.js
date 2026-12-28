import { DEFAULT_PRIZES } from "../../data/progression.js";
import { store } from "../../store/index.js";
import { countIronedTotal } from "../../store/selectors.js";
import { playSfx } from "../../services/audio.js";
import { burstBeadParticles } from "../../services/fx-canvas.js";
import { escapeHtml, openModal, showToast } from "../../utils/dom.js";

export function openPrizesModal() {
  const state = store.getState();
  const ironedCount = countIronedTotal(state);
  const prizes = DEFAULT_PRIZES || [];

  const prizeCardsHtml = prizes
    .map((p) => {
      const canRedeem = ironedCount >= p.costIroned && state.rareBeads >= p.costRare;
      const reqParts = [];
      if (p.costIroned > 0) reqParts.push(`🔥 ${p.costIroned} 枚 3D 挂件`);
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
        <h3 style="margin-bottom:6px;">✨ 怎么赢奖品？（超简单 3 步！）</h3>
        <p style="font-size:0.86rem; color:#5B4B66; line-height:1.65;">
          1️⃣ <b>赚普通拼豆</b>：背会单词(+2)、听音选对(+3)、字母拼词(+4)、拼句(+5)、微阅读答对(+4)。<br/>
          2️⃣ <b>开盲盒拿 ✨ 稀有闪豆</b>：听音连续答对 <b>3 题</b> 触发盲盒暴击(+1 稀有豆)，消灭 <b>🎯 错题悬赏</b> 送双倍彩豆 + 1 颗稀有豆！<br/>
          3️⃣ <b>熨烫 3D 挂件换现实大礼</b>：当前你已拥有 <b>🔥 ${ironedCount} 枚 3D 挂件</b> · <b>✨ ${state.rareBeads} 颗稀有闪豆</b>！
        </p>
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
