import { BOOKS_DATA } from "../../data/books/index.js";
import { BEAD_PATTERNS } from "../../data/patterns.js";
import { CHARM_STYLES } from "../../data/progression.js";
import { store } from "../../store/index.js";
import { playSfx } from "../../services/audio.js";
import { exportBeadCardPng } from "../../utils/bead-canvas.js";
import { closeModal, escapeHtml, openModal, showToast } from "../../utils/dom.js";
import { bind3dStageEvents, build3dBoardHtml, renderMiniPatternHtml } from "../bead-3d.js";
import { openBeadStudio } from "../bead-studio.js";

function inferGridSize(grid, explicitSize) {
  if (explicitSize && explicitSize >= 9) return explicitSize;
  let maxIdx = 8;
  Object.keys(grid || {}).forEach((k) => {
    const [r, c] = k.split(",").map(Number);
    if (r > maxIdx) maxIdx = r;
    if (c > maxIdx) maxIdx = c;
  });
  if (maxIdx >= 16) return 20;
  if (maxIdx >= 12) return 16;
  if (maxIdx >= 9) return 12;
  return 9;
}

function openGallery3dPreview(item) {
  const ui = store.getUi();
  const charm = CHARM_STYLES[ui.charmIdx % CHARM_STYLES.length];
  const nightGlow = Boolean(ui.studioNightGlow);

  const modalScope = openModal(
    `🧊 3D 拼豆挂件 · ${item.title}`,
    `${build3dBoardHtml(item.placed, true, item.title, {
      size: item.size,
      charm,
      nightGlow
    })}
     <div style="display:flex; flex-wrap:wrap; justify-content:center; gap:8px; margin-top:14px;">
       <button class="btn btn-ghost btn-sm" id="btn-gal-charm">${charm.icon} ${charm.name}</button>
       <button class="btn ${nightGlow ? "btn-primary" : "btn-ghost"} btn-sm" id="btn-gal-glow">${nightGlow ? "☀️ 开灯" : "🌙 夜光"}</button>
       <button class="btn btn-warning btn-sm" id="btn-gal-export">📸 导出 PNG 卡</button>
       <button class="btn btn-primary btn-sm" id="btn-gal-fullscreen">⛶ 全屏 3D 放大</button>
       <button class="btn btn-ghost btn-sm" id="btn-back-gallery">⬅️ 返回作品墙</button>
     </div>`
  );

  bind3dStageEvents(document.getElementById("modal-body"), modalScope);

  document.getElementById("btn-gal-charm")?.addEventListener("click", () => {
    store.setUi({ charmIdx: (ui.charmIdx + 1) % CHARM_STYLES.length });
    playSfx("pop");
    openGallery3dPreview(item);
  });

  document.getElementById("btn-gal-glow")?.addEventListener("click", () => {
    store.setUi({ studioNightGlow: !ui.studioNightGlow });
    playSfx("pop");
    openGallery3dPreview(item);
  });

  document.getElementById("btn-gal-export")?.addEventListener("click", () => {
    exportBeadCardPng({
      grid: item.placed,
      size: item.size,
      title: item.title.replace(/^[^\w\u4e00-\u9fa5]+/, "").trim() || "我的拼豆作品",
      charm: charm.icon,
      nightGlow: ui.studioNightGlow
    });
    playSfx("correct");
    showToast("📸 已导出高清 PNG 纪念卡！");
  });

  document.getElementById("btn-gal-fullscreen")?.addEventListener("click", () => {
    closeModal();
    openBeadStudio({
      patternId: item.patternId || ui.studioPatternId,
      mode: "3d",
      readonly: true,
      readonlyItem: {
        grid: item.placed,
        size: item.size,
        title: item.title
      }
    });
  });

  document.getElementById("btn-back-gallery")?.addEventListener("click", openClassicGalleryModal);
}

export function openGalleryModal() {
  const ui = store.getUi();
  const nextReturn = ui.page === "gallery" ? ui.galleryReturnPage || "home" : ui.page || "home";
  closeModal();
  store.setUi(
    {
      page: "gallery",
      galleryReturnPage: nextReturn
    },
    "view"
  );
}

export function openClassicGalleryModal() {
  const state = store.getState();
  const items = [];

  Object.values(BOOKS_DATA).forEach((book) => {
    book.units.forEach((u) => {
      const b = state.unitBoards[u.id];
      if (b && b.ironed) {
        const pat = BEAD_PATTERNS[u.patternId];
        items.push({
          title: `${pat.emoji} ${pat.name}`,
          sub: `${u.number} · ${u.zhTitle}`,
          placed: b.placed,
          patternId: u.patternId,
          customGrid: null,
          size: 9
        });
      }
    });
  });

  (state.freeArtworks || []).forEach((art) => {
    const size = inferGridSize(art.grid, art.size);
    items.push({
      title: `🎨 ${art.title}`,
      sub: `原创 ${size}×${size} · ${art.date}`,
      placed: art.grid,
      patternId: null,
      customGrid: art.grid,
      size
    });
  });

  const html =
    items.length > 0
      ? `<p style="font-size:0.88rem; color:var(--muted); margin-bottom:14px;">💡 点击任意一枚作品，即可 <b>3D 旋转放大欣赏 / 换异形挂扣 / 全屏查看 / 导出 PNG 卡</b>！</p>
         <div class="gallery-grid">
           ${items
             .map(
               (item, idx) => `
             <div class="keychain-card" data-preview-idx="${idx}">
               <div class="keychain-ring"></div>
               ${renderMiniPatternHtml(item.patternId, item.placed, true, item.customGrid, item.size)}
               <div class="keychain-title">${escapeHtml(item.title)}</div>
               <div class="keychain-sub">${escapeHtml(item.sub)}</div>
               <div class="keychain-actions">
                 <button class="btn btn-primary btn-sm" data-preview-idx="${idx}">🧊 3D 放大</button>
                 <button class="btn btn-ghost btn-sm" data-fullscreen-idx="${idx}">⛶ 全屏</button>
               </div>
             </div>
           `
             )
             .join("")}
         </div>`
      : `<div style="text-align:center; padding:32px 10px; color:var(--muted);">
           <div style="font-size:3rem; margin-bottom:8px;">🎨</div>
           <p style="font-weight:700;">作品墙还是空的哦！</p>
           <p style="font-size:0.9rem; margin-top:6px;">去「🫧 拼豆工坊」或单元「第 6 关 · 3D拼豆台」完成并熨烫你的第一枚 3D 拼豆挂件吧！</p>
         </div>`;

  openModal("🎨 我的拼豆作品墙", html);

  const body = document.getElementById("modal-body");
  body.querySelectorAll("[data-preview-idx]").forEach((el) => {
    el.addEventListener("click", (e) => {
      if (e.target.closest("[data-fullscreen-idx]")) return;
      e.stopPropagation();
      const item = items[Number(el.dataset.previewIdx)];
      if (!item) return;
      store.setUi({ autoSpin3d: true, zoom3d: 1 });
      openGallery3dPreview(item);
    });
  });

  body.querySelectorAll("[data-fullscreen-idx]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const item = items[Number(btn.dataset.fullscreenIdx)];
      if (!item) return;
      closeModal();
      openBeadStudio({
        patternId: item.patternId || store.getUi().studioPatternId,
        mode: "3d",
        readonly: true,
        readonlyItem: {
          grid: item.placed,
          size: item.size,
          title: item.title
        }
      });
    });
  });
}
