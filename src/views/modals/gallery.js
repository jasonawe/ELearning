import { BOOKS_DATA } from "../../data/books/index.js";
import { BEAD_PATTERNS } from "../../data/patterns.js";
import { store } from "../../store/index.js";
import { escapeHtml, openModal } from "../../utils/dom.js";
import { bind3dStageEvents, build3dBoardHtml, renderMiniPatternHtml } from "../bead-3d.js";

export function openGalleryModal() {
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
          customGrid: null
        });
      }
    });
  });

  (state.freeArtworks || []).forEach((art) => {
    items.push({
      title: `🎨 ${art.title}`,
      sub: `原创 · ${art.date}`,
      placed: art.grid,
      patternId: null,
      customGrid: art.grid
    });
  });

  const html =
    items.length > 0
      ? `<p style="font-size:0.88rem; color:var(--muted); margin-bottom:14px;">💡 点击任意一枚挂件，可打开 <b>3D 旋转展示台</b> 360° 欣赏！</p>
         <div class="gallery-grid">
           ${items
             .map(
               (item, idx) => `
             <div class="keychain-card" data-preview-3d="${idx}">
               <div class="keychain-ring"></div>
               ${renderMiniPatternHtml(item.patternId, item.placed, true, item.customGrid)}
               <div style="font-weight:800; font-size:0.95rem;">${escapeHtml(item.title)}</div>
               <div style="font-size:0.78rem; color:var(--muted);">${escapeHtml(item.sub)}</div>
             </div>
           `
             )
             .join("")}
         </div>`
      : `<div style="text-align:center; padding:32px 10px; color:var(--muted);">
           <div style="font-size:3rem; margin-bottom:8px;">🎨</div>
           <p style="font-weight:700;">作品墙还是空的哦！</p>
           <p style="font-size:0.9rem; margin-top:6px;">进入任意单元学英语攒拼豆，去「第 5 关 · 拼豆台」完成并熨烫你的第一枚 3D 拼豆挂件吧！</p>
         </div>`;

  openModal("🎨 我的拼豆作品墙", html);

  const body = document.getElementById("modal-body");
  body.querySelectorAll("[data-preview-3d]").forEach((card) => {
    card.addEventListener("click", () => {
      const item = items[Number(card.dataset.preview3d)];
      if (!item) return;
      store.setUi({ autoSpin3d: true });
      const modalScope = openModal(
        `🧊 3D 拼豆挂件 · ${item.title}`,
        `${build3dBoardHtml(item.placed, true, item.title)}
         <div style="text-align:center; margin-top:14px;">
           <button class="btn btn-ghost btn-sm" id="btn-back-gallery">⬅️ 返回作品墙</button>
         </div>`
      );
      bind3dStageEvents(document.getElementById("modal-body"), modalScope);
      document.getElementById("btn-back-gallery").addEventListener("click", openGalleryModal);
    });
  });
}
