import { BEAD_PATTERNS } from "../data/patterns.js";
import { CHARM_STYLES, DAILY_GOAL } from "../data/progression.js";
import { store } from "../store/index.js";
import {
  getCurrentBook,
  getCurrentLevelInfo,
  getDueReviewWords,
  getUnitBoard
} from "../store/selectors.js";
import { playSfx } from "../services/audio.js";
import { escapeHtml } from "../utils/dom.js";
import { getPatternRequiredCells } from "../utils/helpers.js";
import { buildHero3dShowcaseHtml, renderMiniPatternHtml } from "./bead-3d.js";
import { openBeadStudio } from "./bead-studio.js";

const SHOWCASE_LIST = ["bunny", "boba", "ribbon", "lantern", "apple", "kite", "earth", "smile"];

export function renderHome(
  main,
  scope,
  { openUnit, openReviewModal, openPrizesModal, openMistakesModal, openGalleryModal }
) {
  const state = store.getState();
  const ui = store.getUi();
  const book = getCurrentBook(state);
  const { cur: lvl, next: nextLvl, pct: lvlPct } = getCurrentLevelInfo(state);
  const curPatId = SHOWCASE_LIST[ui.heroPatternIdx % SHOWCASE_LIST.length];

  const nextUnit =
    book.units.find((u) => u.words.some((w) => !state.mastered[`${u.id}:${w.word}`])) || book.units[0];

  const tiers =
    book.units.length >= 6
      ? [
          { idx: 0, badge: "第 1 阶梯", color: "#FF6B9D", title: "启程篇 · 日常与生活", sub: "Unit 1 – Unit 3（爱好 · 健康 · 方向）", units: book.units.slice(0, 3) },
          { idx: 1, badge: "第 2 阶梯", color: "#4D96FF", title: "探索篇 · 旅行与自然", sub: "Unit 4 – Unit 6（中国旅行 · 生物 · 环保）", units: book.units.slice(3, 6) },
          { idx: 2, badge: "第 3 阶梯", color: "#9B6BFF", title: "大师篇 · 文化、情绪与拼豆彩蛋", sub: "Unit 7 – Unit 8 + 拼豆英语小词典", units: book.units.slice(6) }
        ]
      : [{ idx: 0, badge: "精选阶梯", color: "#FF6B9D", title: "老版教材对照单元", sub: "快速复习核心单元", units: book.units }];

  const renderCleanCard = (u, idx) => {
    const doneWords = u.words.filter((w) => state.mastered[`${u.id}:${w.word}`]).length;
    const pct = Math.round((doneWords / u.words.length) * 100);
    const board = getUnitBoard(state, u.id);
    const reqCount = getPatternRequiredCells(u.patternId).length;
    const placedCount = Object.keys(board.placed || {}).length;
    const pat = BEAD_PATTERNS[u.patternId];

    return `
      <article class="unit-card holo-card" data-open-unit="${u.id}" style="--i:${idx}; --uc:${u.color}; --ucl:${u.colorLight || "#FFF5F8"};">
        <div class="holo-sheen" aria-hidden="true"></div>

        <div class="holo-cover">
          <div class="holo-cover-left">
            <span class="holo-unit-pill">${u.number}</span>
            <div class="holo-emoji-orb">${u.emoji}</div>
          </div>
          <div class="holo-bead-frame">
            ${renderMiniPatternHtml(u.patternId, board.placed, board.ironed)}
            <span class="holo-bead-tag">${board.ironed ? "🔥 已熨烫" : `${placedCount}/${reqCount} 豆`}</span>
          </div>
        </div>

        <div class="holo-body">
          <div class="unit-title">${escapeHtml(u.title)}</div>
          <div class="unit-zh">${escapeHtml(u.zhTitle)} · ${pat ? pat.emoji + " " + pat.name : "拼豆图纸"}</div>

          <div class="unit-progress-wrap" style="margin-top:10px;">
            <div class="progress-bar candy-bar">
              <div class="progress-fill" style="width:${Math.max(pct, 4)}%; background:linear-gradient(90deg, var(--uc), #FF85B3)"></div>
            </div>
            <span class="progress-text">${pct}%</span>
          </div>

          <div class="holo-footer">
            <span class="holo-meta">🃏 ${u.words.length}词 · 6关闯关</span>
            <span class="holo-go-btn">开始探险 →</span>
          </div>
        </div>
      </article>
    `;
  };

  const tiersHtml = tiers
    .map((t) => {
      const isOpen = !!ui.openTiers[t.idx];
      const tierTotal = t.units.reduce((s, u) => s + u.words.length, 0);
      const tierDone = t.units.reduce(
        (s, u) => s + u.words.filter((w) => state.mastered[`${u.id}:${w.word}`]).length,
        0
      );
      return `
        <section class="tier-section">
          <div class="tier-header" data-toggle-tier="${t.idx}">
            <div class="tier-header-left">
              <span class="tier-badge" style="background:${t.color}">${t.badge}</span>
              <div>
                <div class="tier-title">${t.title}</div>
                <div class="tier-sub">${t.sub} · 已掌握 ${tierDone}/${tierTotal} 词</div>
              </div>
            </div>
            <button class="btn btn-ghost btn-sm" type="button">${isOpen ? "收起 ▲" : "展开本阶梯 ▼"}</button>
          </div>
          <div class="tier-body ${isOpen ? "" : "collapsed"}">
            <div class="unit-grid-clean">
              ${t.units.map((u, i) => renderCleanCard(u, i)).join("")}
            </div>
          </div>
        </section>
      `;
    })
    .join("");

  main.innerHTML = `
    <section class="hero-v2">
      <div>
        <div class="companion-row">
          <div class="bunny-avatar" aria-hidden="true">🐰</div>
          <div class="companion-bubble">
            Hi! 我是你的拼豆小搭子 <b>糯米兔</b>～ 今天从 <b>${nextUnit.number} ${escapeHtml(nextUnit.zhTitle)}</b> 开始，一起攒豆子换大礼吧！✨
          </div>
        </div>

        <h2 style="font-size:1.75rem; font-weight:900; margin-bottom:6px; letter-spacing:-0.3px;">
          学英语 → 开盲盒 → 熨出 3D 挂件！
        </h2>
        <p style="color:var(--muted); font-size:0.92rem;">
          单词、短语、句型、对话与微阅读 6 关全齐，边玩边拿现实奖品兑换券～
        </p>

        <div class="daily-goal-row">
          <span class="streak-chip ${state.dailyBeads >= DAILY_GOAL ? "goal-done" : ""}">
            🔥 连胜 ${state.streakDays} 天 · 今日目标 ${Math.min(state.dailyBeads, DAILY_GOAL)}/${DAILY_GOAL} 豆 ${state.dailyBeads >= DAILY_GOAL ? "✅" : ""}
          </span>
          <button class="review-chip-btn" id="btn-hero-review">
            ⏰ 智能闪复习（${getDueReviewWords(state).length} 词）
          </button>
        </div>

        <div class="level-bar-card">
          <div class="level-bar-top">
            <span>${lvl.icon} Lv.${lvl.level} ${lvl.title}</span>
            <span style="color:var(--muted);">${nextLvl ? `距「${nextLvl.title}」还差 ${Math.max(0, nextLvl.minXp - state.xp)} 经验` : "🎉 已达最高段位！"}</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" style="width:${lvlPct}%; background:linear-gradient(90deg,#FF6B9D,#9B6BFF)"></div>
          </div>
        </div>

        <div class="hero-cta-row">
          <button class="btn btn-primary" id="btn-hero-start">▶️ 进入 ${nextUnit.number} 闯关</button>
          <button class="btn btn-ghost" id="btn-hero-prizes">🎁 查看奖品与奖励规则</button>
        </div>
      </div>

      ${buildHero3dShowcaseHtml(curPatId)}
    </section>

    <section class="reward-strip">
      <div class="reward-step-card" id="card-reward-1">
        <div class="reward-step-icon" style="background:#FFF0F5;">🎁</div>
        <div>
          <div class="reward-step-title">① 连击开盲盒 · 错题2倍悬赏</div>
          <div class="reward-step-desc">听音连对 3 题爆 <b>✨ 稀有闪豆盲盒</b>；消灭错题赏双倍彩豆！</div>
        </div>
      </div>

      <div class="reward-step-card" id="card-reward-2">
        <div class="reward-step-icon" style="background:#EEF5FF;">🧊</div>
        <div>
          <div class="reward-step-title">② 熨烫 3D 挂件 · 解锁萌系 SSR</div>
          <div class="reward-step-desc">攒豆拼出 3D 挂件，还能换 <b>🎀 蝴蝶结扣 / 🌙 夜光特效</b>！</div>
        </div>
      </div>

      <div class="reward-step-card" id="card-reward-3">
        <div class="reward-step-icon" style="background:#FFF7DF;">🎟️</div>
        <div>
          <div class="reward-step-title">③ 兑换现实大礼（点我看奖品）</div>
          <div class="reward-step-desc">换 <b>实体拼豆时间 / 奶茶甜品 / 马卡龙新色豆 / 贴纸盲袋</b>！</div>
        </div>
      </div>
    </section>

    <section class="roadmap-wrap">${tiersHtml}</section>
  `;

  document.getElementById("btn-hero-start").addEventListener("click", () => openUnit(nextUnit.id));
  document.getElementById("btn-hero-prizes").addEventListener("click", openPrizesModal);
  document.getElementById("btn-hero-review").addEventListener("click", openReviewModal);
  document.getElementById("card-reward-1").addEventListener("click", openMistakesModal);
  document.getElementById("card-reward-2").addEventListener("click", openGalleryModal);
  document.getElementById("card-reward-3").addEventListener("click", openPrizesModal);

  const heroStage = document.getElementById("hero-3d-stage");
  const heroPivot = document.getElementById("hero-3d-pivot");
  if (heroStage && heroPivot) {
    let dragging = false;
    let lx = 0;
    let ly = 0;
    let pinchDist = 0;
    let pinchZoom = ui.zoom3d || 1;
    const applyHeroTransform = () => {
      const z = (ui.zoom3d || 1).toFixed(2);
      heroPivot.style.transform = `scale(${z}) rotateX(${ui.rotX.toFixed(1)}deg) rotateY(${ui.rotY.toFixed(1)}deg)`;
    };
    const startDrag = (cx, cy) => {
      dragging = true;
      lx = cx;
      ly = cy;
      ui.autoSpin3d = false;
      heroPivot.classList.remove("auto-spin");
    };
    const moveDrag = (cx, cy) => {
      if (!dragging) return;
      ui.rotY += (cx - lx) * 0.75;
      ui.rotX = Math.max(-70, Math.min(70, ui.rotX - (cy - ly) * 0.75));
      lx = cx;
      ly = cy;
      applyHeroTransform();
    };
    heroStage.addEventListener("mousedown", (e) => {
      if (e.target.closest("button")) return;
      startDrag(e.clientX, e.clientY);
    });
    window.addEventListener("mousemove", (e) => moveDrag(e.clientX, e.clientY), { signal: scope.signal });
    window.addEventListener("mouseup", () => {
      dragging = false;
    }, { signal: scope.signal });
    heroStage.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        ui.autoSpin3d = false;
        heroPivot.classList.remove("auto-spin");
        ui.zoom3d = Math.max(0.65, Math.min(1.85, (ui.zoom3d || 1) + (e.deltaY < 0 ? 0.1 : -0.1)));
        applyHeroTransform();
      },
      { passive: false }
    );
    heroStage.addEventListener(
      "touchstart",
      (e) => {
        if (e.target.closest("button")) return;
        if (e.touches.length === 2) {
          dragging = false;
          pinchDist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
          pinchZoom = ui.zoom3d || 1;
          ui.autoSpin3d = false;
          heroPivot.classList.remove("auto-spin");
        } else if (e.touches[0]) {
          startDrag(e.touches[0].clientX, e.touches[0].clientY);
        }
      },
      { passive: true }
    );
    heroStage.addEventListener(
      "touchmove",
      (e) => {
        if (e.touches.length === 2 && pinchDist > 0) {
          e.preventDefault();
          const d = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
          ui.zoom3d = Math.max(0.65, Math.min(1.85, pinchZoom * (d / pinchDist)));
          applyHeroTransform();
        } else if (dragging && e.touches[0]) {
          moveDrag(e.touches[0].clientX, e.touches[0].clientY);
        }
      },
      { passive: false }
    );
    heroStage.addEventListener("touchend", () => {
      dragging = false;
      pinchDist = 0;
    });
  }

  document.getElementById("btn-hero-fullscreen-3d")?.addEventListener("click", (e) => {
    e.stopPropagation();
    store.setUi({
      studioNightGlow: ui.heroNightGlow,
      zoom3d: 1.35,
      autoSpin3d: false
    });
    openBeadStudio({ patternId: curPatId, mode: "3d", returnPage: "home" });
  });

  document.getElementById("btn-hero-next-pat").addEventListener("click", (e) => {
    e.stopPropagation();
    store.setUi(
      { heroPatternIdx: (ui.heroPatternIdx + 1) % SHOWCASE_LIST.length, autoSpin3d: true },
      "view"
    );
    playSfx("pop");
  });
  document.getElementById("btn-hero-charm").addEventListener("click", (e) => {
    e.stopPropagation();
    store.setUi({ charmIdx: (ui.charmIdx + 1) % CHARM_STYLES.length }, "view");
    playSfx("pop");
  });
  document.getElementById("btn-hero-glow").addEventListener("click", (e) => {
    e.stopPropagation();
    store.setUi({ heroNightGlow: !ui.heroNightGlow }, "view");
    playSfx("pop");
  });

  main.querySelectorAll("[data-toggle-tier]").forEach((hdr) => {
    hdr.addEventListener("click", () => {
      const idx = Number(hdr.dataset.toggleTier);
      ui.openTiers[idx] = !ui.openTiers[idx];
      playSfx("pop");
      store.notify("view");
    });
  });

  main.querySelectorAll("[data-open-unit]").forEach((card) => {
    card.addEventListener("click", () => openUnit(card.dataset.openUnit));
    card.addEventListener("mousemove", (e) => {
      const rect = card.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      card.style.setProperty("--mx", `${px}px`);
      card.style.setProperty("--my", `${py}px`);
      const x = px / rect.width - 0.5;
      const y = py / rect.height - 0.5;
      card.style.transform = `translateY(-4px) rotateX(${(-y * 7).toFixed(1)}deg) rotateY(${(x * 9).toFixed(1)}deg)`;
    });
    card.addEventListener("mouseleave", () => {
      card.style.transform = "";
    });
  });
}
