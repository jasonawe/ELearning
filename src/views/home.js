import { BOOKS_DATA } from "../data/books/index.js";
import { BEAD_PATTERNS } from "../data/patterns.js";
import { CHARM_STYLES, DAILY_GOAL, STAGE_3D_BACKGROUNDS } from "../data/progression.js";
import { store } from "../store/index.js";
import {
  getCurrentBook,
  getCurrentLevelInfo,
  getDueReviewWords,
  getUnitBoard
} from "../store/selectors.js";
import { playSfx } from "../services/audio.js";
import { spawnCardHoverBeads } from "../services/fx-canvas.js";
import { escapeHtml } from "../utils/dom.js";
import { getPatternRequiredCells } from "../utils/helpers.js";
import { buildHero3dShowcaseHtml, mountHero3dShowcase, renderMiniPatternHtml } from "./bead-3d.js";
import { openBeadStudio } from "./bead-studio.js";

function buildHomeShowcaseItems(state) {
  const owned = [];
  // 1. 自由创作已熨烫的原创作品（最新优先）
  (state.freeArtworks || []).forEach((art) => {
    owned.push({
      id: art.id,
      title: `🎨 ${art.title}`,
      badge: `🔥 我的作品 · ${art.title}`,
      placedMap: art.grid || {},
      size: art.size || 9,
      patternId: null,
      isDemo: false
    });
  });

  // 2. 单元已熨烫通关挂件
  Object.values(BOOKS_DATA).forEach((bk) => {
    (bk.units || []).forEach((u) => {
      const b = state.unitBoards?.[u.id];
      if (b && b.ironed) {
        const p = BEAD_PATTERNS[u.patternId];
        if (p) {
          owned.push({
            id: `unit_${u.id}`,
            title: `${p.emoji} ${p.name}`,
            badge: `🏆 ${u.number} 作品 · ${p.emoji} ${p.name}`,
            placedMap: b.placed || {},
            size: 9,
            patternId: u.patternId,
            isDemo: false
          });
        }
      }
    });
  });

  // 3. 附带 1 个官方示例 Demo（垂耳奶油兔）
  const demoPat = BEAD_PATTERNS.bunny;
  const demoMap = {};
  demoPat.grid.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      if (row[c] !== ".") demoMap[`${r},${c}`] = row[c];
    }
  });
  owned.push({
    id: "demo_bunny",
    title: `${demoPat.emoji} ${demoPat.name}`,
    badge: `✨ 示例 Demo · ${demoPat.emoji} ${demoPat.name}`,
    placedMap: demoMap,
    size: 9,
    patternId: "bunny",
    isDemo: true
  });

  return owned;
}

export function renderHome(
  main,
  scope,
  { openUnit, openReviewModal, openPrizesModal, openMistakesModal, openGalleryModal, openBlindBoxModal }
) {
  const state = store.getState();
  const ui = store.getUi();
  const book = getCurrentBook(state);
  const { cur: lvl, next: nextLvl, pct: lvlPct } = getCurrentLevelInfo(state);
  const showcaseItems = buildHomeShowcaseItems(state);
  const curShowcase = showcaseItems[ui.heroPatternIdx % showcaseItems.length] || showcaseItems[0];

  const nextUnit =
    book.units.find((u) => u.words.some((w) => !state.mastered[`${u.id}:${w.word}`])) || book.units[0];
  const nextUnitDone = nextUnit.words.filter((w) => state.mastered[`${nextUnit.id}:${w.word}`]).length;
  const nextUnitPct = Math.round((nextUnitDone / Math.max(1, nextUnit.words.length)) * 100);

  const tiers =
    book.units.length >= 6
      ? [
          { idx: 0, badge: "第 1 阶梯", color: "#C98A9E", title: "启程篇 · 日常与生活", sub: "Unit 1 – Unit 3（爱好 · 健康 · 方向）", units: book.units.slice(0, 3) },
          { idx: 1, badge: "第 2 阶梯", color: "#7C9EC2", title: "探索篇 · 旅行与自然", sub: "Unit 4 – Unit 6（中国旅行 · 生物 · 环保）", units: book.units.slice(3, 6) },
          { idx: 2, badge: "第 3 阶梯", color: "#9A8EC0", title: "大师篇 · 文化、情绪与拼豆彩蛋", sub: "Unit 7 – Unit 8 + 拼豆英语小词典", units: book.units.slice(6) }
        ]
      : [{ idx: 0, badge: "精选阶梯", color: "#C98A9E", title: "老版教材对照单元", sub: "快速复习核心单元", units: book.units }];

  const renderCleanCard = (u, idx) => {
    const doneWords = u.words.filter((w) => state.mastered[`${u.id}:${w.word}`]).length;
    const pct = Math.round((doneWords / u.words.length) * 100);
    const board = getUnitBoard(state, u.id);
    const reqCount = getPatternRequiredCells(u.patternId).length;
    const placedCount = Object.keys(board.placed || {}).length;
    const pat = BEAD_PATTERNS[u.patternId];

    return `
      <article class="unit-card holo-card" data-open-unit="${u.id}" style="--i:${idx}; --uc:${u.color}; --ucl:${u.colorLight || "#FFF5F8"};">
        <div class="holo-sheen-clip" aria-hidden="true">
          <div class="holo-sheen"></div>
          <div class="holo-spot"></div>
        </div>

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

        <div class="level-bar-card level-bar-clickable" id="btn-hero-progress" role="button" tabindex="0" title="点击进入 ${nextUnit.number} ${escapeHtml(nextUnit.zhTitle)} 详情">
          <div class="level-bar-top">
            <span>${lvl.icon} Lv.${lvl.level} ${lvl.title}</span>
            <span style="color:var(--muted);">${nextLvl ? `距「${nextLvl.title}」还差 ${Math.max(0, nextLvl.minXp - state.xp)} 经验` : "🎉 已达最高段位！"}</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" style="width:${lvlPct}%; background:linear-gradient(90deg,#FF6B9D,#9B6BFF)"></div>
          </div>
          <div class="level-bar-foot">
            <span>当前学习：<b>${nextUnit.emoji} ${nextUnit.number} ${escapeHtml(nextUnit.zhTitle)}</b>（${nextUnitDone}/${nextUnit.words.length} 词 · ${nextUnitPct}%）</span>
            <span class="level-bar-go">进入详情 →</span>
          </div>
        </div>
      </div>

      ${buildHero3dShowcaseHtml(curShowcase)}
    </section>

    <section class="reward-strip">
      <div class="reward-step-card" id="card-reward-1">
        <div class="reward-step-icon" style="background:#FFF0F5;">🎁</div>
        <div>
          <div class="reward-step-title">① 拆拼豆幸运盲盒${(state.blindBoxes || 0) > 0 ? `（待拆 ${state.blindBoxes} 个！）` : ""}</div>
          <div class="reward-step-desc">听音 3 连击、达每日目标或通关单元掉 <b>🎁 盲盒</b>，点我亲手拆出 <b>✨ 稀有闪豆</b>！</div>
        </div>
      </div>

      <div class="reward-step-card" id="card-reward-2">
        <div class="reward-step-icon" style="background:#EEF5FF;">🧊</div>
        <div>
          <div class="reward-step-title">② 通关解锁图鉴 · 熨烫 3D 作品</div>
          <div class="reward-step-desc">通关单元 1–5 关解锁 <b>3D 拼豆台</b>；自由创作也能用学习豆拼出并熨烫定型！</div>
        </div>
      </div>

      <div class="reward-step-card" id="card-reward-3">
        <div class="reward-step-icon" style="background:#FFF7DF;">🎟️</div>
        <div>
          <div class="reward-step-title">③ 兑换现实大礼（点我看规则）</div>
          <div class="reward-step-desc">凭 <b>🔥 已熨烫 3D 作品 + ✨ 稀有闪豆</b> 换实体拼豆时光、奶茶甜品与新色豆！</div>
        </div>
      </div>
    </section>

    <section class="roadmap-wrap">${tiersHtml}</section>
  `;

  const heroProgressEl = document.getElementById("btn-hero-progress");
  if (heroProgressEl) {
    heroProgressEl.addEventListener("click", () => openUnit(nextUnit.id));
    heroProgressEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openUnit(nextUnit.id);
      }
    });
  }
  document.getElementById("btn-hero-review").addEventListener("click", openReviewModal);
  document.getElementById("card-reward-1").addEventListener("click", () => {
    if (openBlindBoxModal) openBlindBoxModal();
    else openMistakesModal();
  });
  document.getElementById("card-reward-2").addEventListener("click", openGalleryModal);
  document.getElementById("card-reward-3").addEventListener("click", openPrizesModal);

  mountHero3dShowcase(main, scope);

  document.getElementById("btn-hero-fullscreen-3d")?.addEventListener("click", (e) => {
    e.stopPropagation();
    const curBg = ui.hero3dBg || "aurora";
    const bgObj = STAGE_3D_BACKGROUNDS.find((b) => b.id === curBg) || STAGE_3D_BACKGROUNDS[0];
    store.setUi({
      studio3dBg: bgObj.id,
      studioNightGlow: bgObj.isDark,
      zoom3d: 1.35,
      autoSpin3d: false
    });
    openBeadStudio({
      patternId: curShowcase.patternId || "bunny",
      mode: "3d",
      readonly: true,
      readonlyItem: {
        grid: curShowcase.placedMap,
        size: curShowcase.size,
        title: curShowcase.title
      },
      returnPage: "home"
    });
  });

  document.getElementById("btn-hero-next-pat").addEventListener("click", (e) => {
    e.stopPropagation();
    if (showcaseItems.length <= 1) {
      playSfx("pop");
      return;
    }
    store.setUi(
      { heroPatternIdx: (ui.heroPatternIdx + 1) % showcaseItems.length, autoSpin3d: true },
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
    const curIdx = STAGE_3D_BACKGROUNDS.findIndex((b) => b.id === (ui.hero3dBg || "aurora"));
    const nextBg = STAGE_3D_BACKGROUNDS[(curIdx + 1) % STAGE_3D_BACKGROUNDS.length];
    store.setUi({ hero3dBg: nextBg.id, heroNightGlow: nextBg.isDark }, "view");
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

  const bindBeadCardHover = (card, accentHex = null) => {
    let lastSparkAt = 0;
    card.addEventListener("mouseenter", () => {
      const now = Date.now();
      if (now - lastSparkAt > 700) {
        lastSparkAt = now;
        spawnCardHoverBeads(card.getBoundingClientRect(), accentHex);
      }
    });
  };

  if (heroProgressEl) {
    bindBeadCardHover(heroProgressEl, nextUnit.color || "#D995AA");
  }

  const rewardColors = ["#D995AA", "#8BB0D2", "#E2B37D"];
  main.querySelectorAll(".reward-step-card").forEach((card, i) => {
    bindBeadCardHover(card, rewardColors[i % rewardColors.length]);
  });

  main.querySelectorAll("[data-open-unit]").forEach((card) => {
    card.addEventListener("click", () => openUnit(card.dataset.openUnit));
    const unitAccent = card.style.getPropertyValue("--uc").trim() || null;
    bindBeadCardHover(card, unitAccent);
  });
}
