// 全屏 3D 拼豆作品展馆视图（100vw × 100vh Three.js 立体展台走廊 + 悬浮磨砂控制条 + 保留经典列表切换）
import { BOOKS_DATA } from "../data/books/index.js";
import { BEAD_PATTERNS } from "../data/patterns.js";
import { BEAD_SHAPES, CHARM_STYLES, STAGE_3D_BACKGROUNDS } from "../data/progression.js";
import { store } from "../store/index.js";
import { playSfx } from "../services/audio.js";
import { mountGallery3dScene } from "../services/three-gallery-3d.js";
import { exportBeadCardPng, importPatternToGrid } from "../utils/bead-canvas.js";
import { getVoxelGridStats, parseBeadKey } from "../utils/bead-voxel.js";
import { escapeHtml, showToast } from "../utils/dom.js";
import { renderBgmButtonHtml } from "../services/bgm.js";
import { renderFullscreenButtonHtml } from "../utils/fullscreen.js";
import { openBeadStudio } from "./bead-studio.js";
import { openClassicGalleryModal } from "./modals/gallery.js";

function inferGridSize(grid, explicitSize) {
  if (explicitSize && explicitSize >= 9) return explicitSize;
  let maxIdx = 8;
  Object.keys(grid || {}).forEach((k) => {
    const pos = parseBeadKey(k);
    if (!pos) return;
    if (pos.r > maxIdx) maxIdx = pos.r;
    if (pos.c > maxIdx) maxIdx = pos.c;
  });
  if (maxIdx >= 16) return 20;
  if (maxIdx >= 12) return 16;
  if (maxIdx >= 9) return 12;
  return 9;
}

export function collectGalleryExhibits(state) {
  const items = [];

  Object.values(BOOKS_DATA).forEach((book) => {
    book.units.forEach((u) => {
      const b = state.unitBoards?.[u.id];
      if (b && b.ironed) {
        const pat = BEAD_PATTERNS[u.patternId];
        if (!pat) return;
        items.push({
          id: `unit_${u.id}`,
          title: `${pat.emoji} ${pat.name}`,
          sub: `${u.number} · ${u.zhTitle}`,
          placed: b.placed,
          patternId: u.patternId,
          size: 9,
          isDemo: false
        });
      }
    });
  });

  (state.freeArtworks || []).forEach((art) => {
    const size = inferGridSize(art.grid, art.size);
    const stats = getVoxelGridStats(art.grid);
    items.push({
      id: art.id,
      title: `${stats.is3dStacked ? "🧊" : "🎨"} ${art.title}`,
      sub: stats.is3dStacked
        ? `3D 立体 ${stats.maxLayer + 1} 层 · ${art.date || ""}`
        : `原创 ${size}×${size} · ${art.date || ""}`,
      placed: art.grid,
      patternId: null,
      size,
      isDemo: false
    });
  });

  return items;
}

export function openGallery3d(returnPage = null) {
  const ui = store.getUi();
  const nextReturn = returnPage || (ui.page === "gallery" ? ui.galleryReturnPage : ui.page) || "home";
  store.setUi(
    {
      page: "gallery",
      galleryReturnPage: nextReturn
    },
    "view"
  );
}

export function renderGallery3d(main, scope) {
  const state = store.getState();
  const ui = store.getUi();

  const realItems = collectGalleryExhibits(state);
  const exhibits =
    realItems.length > 0
      ? realItems
      : [
          {
            id: "demo_bunny",
            title: "✨ 示例展品 · 🐰 软萌小兔",
            sub: "完成单元或 3D 工坊熨烫即可收藏你的专属作品！",
            placed: importPatternToGrid("bunny", 9),
            patternId: "bunny",
            size: 9,
            isDemo: true
          }
        ];

  const activeIdx = Math.max(0, Math.min(exhibits.length - 1, Number(ui.galleryActiveIdx) || 0));
  const curItem = exhibits[activeIdx];
  const curShape = BEAD_SHAPES.find((s) => s.id === (state.beadShape || "round")) || BEAD_SHAPES[0];
  const curCharm = CHARM_STYLES[(ui.charmIdx || 0) % CHARM_STYLES.length];
  const curBgId = state.worldBg || ui.gallery3dBg || "galaxy";
  const curBg = STAGE_3D_BACKGROUNDS.find((b) => b.id === curBgId) || STAGE_3D_BACKGROUNDS[0];

  const exhibitPillsHtml = exhibits
    .map(
      (ex, idx) => `
      <button type="button"
              class="btn ${idx === activeIdx ? "btn-primary" : "btn-ghost"} btn-sm"
              data-gal-idx="${idx}">
        ${escapeHtml(ex.title)}
      </button>
    `
    )
    .join("");

  main.innerHTML = `
    <section class="ws3d-shell gal3d-shell">
      <div class="ws3d-canvas-host" id="gal3d-canvas-host"></div>

      <!-- 顶部极简磨砂悬浮栏 -->
      <header class="ws3d-topbar">
        <div class="ws3d-topbar-left">
          <button type="button" class="btn btn-ghost btn-sm" id="btn-gal3d-back">← 返回</button>
          <div class="ws3d-brand-pill">
            <span>🏛️</span>
            <b>我的 3D 拼豆作品展馆</b>
          </div>
          <span class="ws3d-stat-pill">
            ${realItems.length > 0 ? `🎨 已收藏 <b>${realItems.length}</b> 件 3D 作品` : "✨ 示例展台 · 等待你的第 1 件作品"}
          </span>
        </div>

        <div class="ws3d-topbar-right">
          <button type="button" class="btn btn-ghost btn-sm" id="btn-gal3d-shape" title="切换展馆全部作品的拼豆造型">
            ${curShape.icon} ${escapeHtml(curShape.name)}
          </button>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-gal3d-charm" title="切换挂件金属扣颜色">
            ${curCharm.icon} ${escapeHtml(curCharm.name)}
          </button>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-gal3d-bg" title="切换展馆 3D 灯光与主题背景">
            ${curBg.icon} ${escapeHtml(curBg.name)}
          </button>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-gal3d-overview" title="拉远镜头环视整座 3D 作品展馆">
            🔭 全景环视
          </button>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-gal3d-classic" title="打开经典 2D 列表弹窗">
            📋 经典列表
          </button>
          ${renderBgmButtonHtml()}
          ${renderFullscreenButtonHtml()}
        </div>
      </header>

      <!-- 底部当前展品信息与快捷切换坞 -->
      <div class="gal3d-bottom-wrap">
        <div class="gal3d-info-pill" id="gal3d-info-pill">
          <b id="gal3d-cur-title">${escapeHtml(curItem.title)}</b>
          <span id="gal3d-cur-sub">${escapeHtml(curItem.sub)}</span>
          <span class="gal3d-counter" id="gal3d-counter">${activeIdx + 1} / ${exhibits.length}</span>
        </div>

        <div class="ws3d-bottom-dock gal3d-dock">
          ${
            exhibits.length > 1
              ? `<div class="ws3d-dock-group">
                   <button type="button" class="btn btn-ghost btn-sm" id="btn-gal3d-prev">◀ 上一件</button>
                   <button type="button" class="btn btn-ghost btn-sm" id="btn-gal3d-next">下一件 ▶</button>
                 </div>
                 <div class="ws3d-dock-divider"></div>`
              : ""
          }
          <div class="ws3d-dock-group gal3d-pills-row">
            ${exhibitPillsHtml}
          </div>
          <div class="ws3d-dock-divider"></div>
          <div class="ws3d-dock-group">
            <button type="button" class="btn btn-warning btn-sm" id="btn-gal3d-export">📸 导出纪念卡</button>
            <button type="button" class="btn btn-primary btn-sm" id="btn-gal3d-studio">🫧 去 3D 工坊创作</button>
          </div>
        </div>
      </div>
    </section>
  `;

  let focusedIdx = activeIdx;

  const updateInfoBar = (idx) => {
    focusedIdx = idx;
    ui.galleryActiveIdx = idx;
    const item = exhibits[idx];
    if (!item) return;
    const titleEl = document.getElementById("gal3d-cur-title");
    const subEl = document.getElementById("gal3d-cur-sub");
    const countEl = document.getElementById("gal3d-counter");
    if (titleEl) titleEl.textContent = item.title;
    if (subEl) subEl.textContent = item.sub;
    if (countEl) countEl.textContent = `${idx + 1} / ${exhibits.length}`;
    main.querySelectorAll("[data-gal-idx]").forEach((btn) => {
      const isAct = Number(btn.dataset.galIdx) === idx;
      btn.classList.toggle("btn-primary", isAct);
      btn.classList.toggle("btn-ghost", !isAct);
    });
  };

  const galleryApi = mountGallery3dScene(document.getElementById("gal3d-canvas-host"), exhibits, {
    bgId: curBgId,
    beadShape: curShape.id,
    charmColor: curCharm.color,
    activeIndex: activeIdx,
    onSelectIndex(idx) {
      playSfx("click");
      updateInfoBar(idx);
    }
  });
  scope.onCleanup(() => galleryApi?.dispose());

  // 按钮事件
  document.getElementById("btn-gal3d-back")?.addEventListener("click", () => {
    playSfx("pop");
    store.setUi({ page: ui.galleryReturnPage || "home" }, "view");
  });
  document.getElementById("btn-gal3d-shape")?.addEventListener("click", () => {
    playSfx("pop");
    const next = store.actions.cycleBeadShape();
    showToast(`${next.icon} 已切换展馆拼豆造型：${next.name}！`);
  });
  document.getElementById("btn-gal3d-charm")?.addEventListener("click", () => {
    playSfx("pop");
    const nextIdx = ((ui.charmIdx || 0) + 1) % CHARM_STYLES.length;
    const nextCharm = CHARM_STYLES[nextIdx];
    store.setUi({ charmIdx: nextIdx }, "view");
    showToast(`${nextCharm.icon} 已切换挂扣配色：${nextCharm.name}`);
  });
  document.getElementById("btn-gal3d-bg")?.addEventListener("click", () => {
    playSfx("pop");
    const nextBg = store.actions.cycleWorldBg();
    showToast(`${nextBg.icon} 已切换 3D 场景主题：${nextBg.name}`);
  });
  document.getElementById("btn-gal3d-overview")?.addEventListener("click", () => {
    playSfx("click");
    galleryApi?.overviewCamera();
  });
  document.getElementById("btn-gal3d-classic")?.addEventListener("click", () => {
    playSfx("pop");
    openClassicGalleryModal();
  });

  document.getElementById("btn-gal3d-prev")?.addEventListener("click", () => {
    playSfx("click");
    const next = (focusedIdx - 1 + exhibits.length) % exhibits.length;
    updateInfoBar(next);
    galleryApi?.focusExhibit(next, false);
  });
  document.getElementById("btn-gal3d-next")?.addEventListener("click", () => {
    playSfx("click");
    const next = (focusedIdx + 1) % exhibits.length;
    updateInfoBar(next);
    galleryApi?.focusExhibit(next, false);
  });
  main.querySelectorAll("[data-gal-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.galIdx);
      playSfx("click");
      updateInfoBar(idx);
      galleryApi?.focusExhibit(idx, false);
    });
  });

  document.getElementById("btn-gal3d-export")?.addEventListener("click", () => {
    const item = exhibits[focusedIdx];
    if (!item) return;
    const cleanTitle = item.title.replace(/^[^\w\u4e00-\u9fa5]+/, "").trim() || "我的拼豆作品";
    const snapUrl = galleryApi?.captureSnapshotDataUrl?.();
    if (snapUrl) {
      const img = new Image();
      img.onload = () => {
        const card = document.createElement("canvas");
        card.width = 960;
        card.height = 1120;
        const ctx = card.getContext("2d");
        // 卡片底色
        const grad = ctx.createLinearGradient(0, 0, 960, 1120);
        if (curBg.isDark) {
          grad.addColorStop(0, "#151936");
          grad.addColorStop(1, "#2A1F47");
        } else {
          grad.addColorStop(0, "#FFF9F5");
          grad.addColorStop(1, "#F3E8EE");
        }
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 960, 1120);

        // 圆角裁剪绘制实时 3D 展馆画面
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(48, 48, 864, 820, 36);
        ctx.clip();
        const scale = Math.max(864 / img.width, 820 / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, 48 + (864 - dw) / 2, 48 + (820 - dh) / 2, dw, dh);
        ctx.restore();

        ctx.strokeStyle = curBg.isDark ? "rgba(253,230,138,0.55)" : "rgba(206,132,155,0.45)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(48, 48, 864, 820, 36);
        ctx.stroke();

        ctx.fillStyle = curBg.isDark ? "#FFFDFB" : "#342F42";
        ctx.font = "900 44px 'PingFang SC', system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(item.title, 480, 946, 840);

        ctx.fillStyle = curBg.isDark ? "#CBD5E1" : "#766F85";
        ctx.font = "700 26px 'PingFang SC', system-ui, sans-serif";
        ctx.fillText(`${item.sub} · ${curShape.name} · ${curBg.name}`, 480, 998, 840);

        ctx.fillStyle = curBg.isDark ? "#FDE68A" : "#CE849B";
        ctx.font = "800 22px system-ui, sans-serif";
        ctx.fillText("✨ Bead English Studio · 3D Keepsake Card ✨", 480, 1056);

        const a = document.createElement("a");
        a.download = `${cleanTitle}-3D纪念卡.png`;
        a.href = card.toDataURL("image/png");
        a.click();
        playSfx("correct");
        showToast("📸 已导出高清 3D 实景纪念卡 PNG！");
      };
      img.src = snapUrl;
      return;
    }

    exportBeadCardPng({
      grid: item.placed,
      size: item.size,
      title: cleanTitle,
      charm: curCharm.icon,
      nightGlow: Boolean(curBg.isDark)
    });
    playSfx("correct");
    showToast("📸 已导出高清 PNG 纪念卡！");
  });

  document.getElementById("btn-gal3d-studio")?.addEventListener("click", () => {
    playSfx("pop");
    openBeadStudio({ mode: "3d", edit3d: true, returnPage: "gallery" });
  });
}
