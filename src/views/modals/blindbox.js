import { BLIND_BOX_REWARDS, DAILY_GOAL } from "../../data/progression.js";
import { store } from "../../store/index.js";
import { playSfx } from "../../services/audio.js";
import { burstBeadParticles } from "../../services/fx-canvas.js";
import { escapeHtml, openModal } from "../../utils/dom.js";

function renderHistoryHtml(history) {
  if (!history || !history.length) return "";
  return `
    <div class="bb-history-wrap">
      <div class="bb-section-title">📦 最近拆箱记录（最新 ${Math.min(6, history.length)} 次）</div>
      <div class="bb-history-list">
        ${history
          .slice(0, 6)
          .map(
            (h) => `
          <div class="bb-history-item">
            <span class="bb-rarity-pill rarity-${escapeHtml(h.rarity).toLowerCase()}">${escapeHtml(h.rarity)}</span>
            <span class="bb-history-name">${h.icon} ${escapeHtml(h.title)}</span>
            <span class="bb-history-gain">+${h.beads}🫧${h.rare > 0 ? ` +${h.rare}✨` : ""}</span>
          </div>
        `
          )
          .join("")}
      </div>
    </div>
  `;
}

export function openBlindBoxModal({ lastReward = null, sourceHint = "" } = {}) {
  const state = store.getState();
  const count = state.blindBoxes || 0;
  const history = state.blindBoxHistory || [];

  const stageHtml = lastReward
    ? `
      <div class="bb-reveal-card rarity-${escapeHtml(lastReward.rarity).toLowerCase()}" style="--bb-accent:${lastReward.color};">
        <div class="bb-reveal-badge">${escapeHtml(lastReward.rarity)} 稀有掉落</div>
        <div class="bb-reveal-icon">${lastReward.icon}</div>
        <h3 class="bb-reveal-title">${escapeHtml(lastReward.title)}</h3>
        <div class="bb-reveal-rewards">
          <span class="bb-reward-chip">🫧 +${lastReward.beads} 颗学习拼豆</span>
          ${lastReward.rare > 0 ? `<span class="bb-reward-chip is-rare">✨ +${lastReward.rare} 颗稀有闪豆</span>` : ""}
        </div>
        <p class="bb-reveal-quote">🐰 糯米兔：“${escapeHtml(lastReward.quote)}”</p>
        <div class="bb-reveal-actions">
          ${
            count > 0
              ? `<button type="button" class="btn btn-primary" id="btn-bb-open-next">🎁 再拆一个盲盒（剩 ${count} 个）</button>`
              : `<span class="bb-empty-note">盲盒已全部拆完，去听音连击或闯关再赢新盲盒吧！</span>`
          }
        </div>
      </div>
    `
    : `
      <div class="bb-stage">
        ${sourceHint ? `<div class="bb-source-banner">✨ ${escapeHtml(sourceHint)}</div>` : ""}
        <button type="button" class="bb-box-btn ${count > 0 ? "is-ready" : "is-empty"}" id="btn-bb-unbox" ${count > 0 ? "" : "disabled"}>
          <div class="bb-box-glow" aria-hidden="true"></div>
          <div class="bb-box-lid">
            <span class="bb-ribbon-bow">🎀</span>
          </div>
          <div class="bb-box-body">
            <span class="bb-box-q">${count > 0 ? "?" : "🔒"}</span>
            <span class="bb-box-dots" aria-hidden="true"></span>
          </div>
        </button>

        <div class="bb-stage-caption">
          ${
            count > 0
              ? `<div class="bb-count-title">你有 <b>${count}</b> 个待拆「拼豆幸运盲盒」！</div>
                 <div class="bb-count-sub">👆 点击上方立体盲盒，立即摇晃拆箱赢学习豆 & ✨稀有闪豆</div>`
              : `<div class="bb-count-title">当前暂无待拆盲盒</div>
                 <div class="bb-count-sub">完成下方任意小目标，就能立刻掉 1 个盲盒哦～</div>`
          }
        </div>
      </div>
    `;

  const poolHtml = `
    <div class="bb-pool-grid">
      ${BLIND_BOX_REWARDS.map(
        (r) => `
        <div class="bb-pool-item">
          <span class="bb-rarity-pill rarity-${r.rarity.toLowerCase()}">${r.rarity}</span>
          <span class="bb-pool-icon">${r.icon}</span>
          <div class="bb-pool-info">
            <div class="bb-pool-name">${escapeHtml(r.title)}</div>
            <div class="bb-pool-gain">+${r.beads}🫧${r.rare > 0 ? ` +${r.rare}✨` : ""}</div>
          </div>
        </div>
      `
      ).join("")}
    </div>
  `;

  const earnWaysHtml = `
    <div class="bb-ways-card">
      <div class="bb-section-title">🎯 怎么获得拼豆盲盒？</div>
      <div class="bb-ways-list">
        <span>🎧 <b>听音抓豆豆</b> 每连对 <b>3 题</b> 掉 1 个盲盒</span>
        <span>🔥 每日攒满 <b>${DAILY_GOAL} 颗学习豆</b> 达成连胜送 1 个盲盒</span>
        <span>🏆 单单元 <b>第 1–5 关全部通关</b> 解锁图鉴送 1 个盲盒</span>
      </div>
    </div>
  `;

  openModal(
    `🎁 拼豆幸运盲盒（剩余 ${count} 个）`,
    `
      ${stageHtml}
      ${earnWaysHtml}
      <div class="bb-section-title" style="margin-top:12px;">✨ 盲盒惊喜奖池</div>
      ${poolHtml}
      ${renderHistoryHtml(history)}
    `
  );

  const body = document.getElementById("modal-body");
  let unboxing = false;

  const triggerUnbox = (btnEl) => {
    if (unboxing) return;
    if ((store.getState().blindBoxes || 0) <= 0) return;
    unboxing = true;
    playSfx("pop");
    if (btnEl) btnEl.classList.add("is-shaking");

    setTimeout(() => {
      if (btnEl) {
        btnEl.classList.remove("is-shaking");
        btnEl.classList.add("is-opening");
      }
      const res = store.actions.openBlindBox();
      if (!res.ok) {
        unboxing = false;
        return;
      }
      playSfx("iron");
      burstBeadParticles(res.reward.rarity === "SSR" ? 56 : 36);
      setTimeout(() => {
        openBlindBoxModal({ lastReward: res.reward });
      }, 260);
    }, 520);
  };

  body.querySelector("#btn-bb-unbox")?.addEventListener("click", (e) => {
    triggerUnbox(e.currentTarget);
  });

  body.querySelector("#btn-bb-open-next")?.addEventListener("click", () => {
    openBlindBoxModal();
  });
}
