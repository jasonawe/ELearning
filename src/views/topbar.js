import { THEMES } from "../data/progression.js";
import { store } from "../store/index.js";
import { countIronedTotal, getCurrentBook } from "../store/selectors.js";
import { playSfx } from "../services/audio.js";
import { showToast } from "../utils/dom.js";

export function applyTheme() {
  const state = store.getState();
  THEMES.forEach((item) => document.body.classList.remove(item.cls));
  const t = THEMES.find((x) => x.id === state.theme) || THEMES[0];
  document.body.classList.add(t.cls);
  const btn = document.getElementById("btn-theme");
  if (btn) btn.textContent = t.label;
}

export function updateTopbar() {
  applyTheme();
  const state = store.getState();
  const ui = store.getUi();
  const book = getCurrentBook(state);
  document.getElementById("book-select").value = state.bookId;
  document.getElementById("book-subtitle").textContent = book.subtitle;
  document.getElementById("bead-balance").textContent = state.beads;
  const rareEl = document.getElementById("rare-balance");
  if (rareEl) rareEl.textContent = state.rareBeads;
  document.getElementById("mistake-count").textContent = state.mistakes.length;
  document.getElementById("gallery-count").textContent = countIronedTotal(state);
  document.getElementById("speed-icon").textContent = state.slowSpeech ? "🐢" : "🐇";
  document.getElementById("speed-label").textContent = state.slowSpeech ? "慢速" : "正常";

  const isStudio = ui.page === "bead-studio";
  const isCollapsed = !isStudio && ui.topbarCollapsed;
  document.body.classList.toggle("page-bead-studio", isStudio);
  document.body.classList.toggle("page-unit", ui.page === "unit");
  document.body.classList.toggle("topbar-collapsed", isCollapsed);

  const restoreBtn = document.getElementById("btn-topbar-restore");
  if (restoreBtn) {
    restoreBtn.classList.toggle("hidden", !isCollapsed);
  }
  const unitToggleBtn = document.getElementById("btn-toggle-unit-topbar");
  if (unitToggleBtn) {
    unitToggleBtn.textContent = isCollapsed ? "▶ 展开导航" : "◀ 收起导航";
  }
}

export function bindTopbarEvents({
  openPrizesModal,
  openGalleryModal,
  openMistakesModal,
  openBeadStudio
}) {
  document.getElementById("btn-go-home")?.addEventListener("click", () => {
    store.setUi({ page: "home", topbarCollapsed: false }, "view");
  });

  document.getElementById("book-select")?.addEventListener("change", (e) => {
    if (store.actions.setBook(e.target.value)) {
      showToast(`已切换教材：${getCurrentBook(store.getState()).name}`);
    }
  });

  document.getElementById("btn-speed")?.addEventListener("click", () => {
    const slow = store.actions.toggleSlowSpeech();
    showToast(slow ? "🐢 已切换为慢速跟读模式" : "🐇 已切换为正常语速");
  });

  document.getElementById("btn-theme")?.addEventListener("click", () => {
    const next = store.actions.cycleTheme();
    playSfx("pop");
    showToast(`已切换柔雾主题：${next.label}`);
  });

  document.getElementById("btn-bead-studio")?.addEventListener("click", () => {
    openBeadStudio({ mode: "free" });
  });

  document.getElementById("btn-sidebar-collapse")?.addEventListener("click", () => {
    store.setUi({ topbarCollapsed: true }, "topbar");
    playSfx("pop");
  });

  document.getElementById("btn-topbar-restore")?.addEventListener("click", () => {
    store.setUi({ topbarCollapsed: false }, "topbar");
    playSfx("pop");
  });

  document.getElementById("btn-prizes")?.addEventListener("click", openPrizesModal);
  document.getElementById("btn-gallery")?.addEventListener("click", openGalleryModal);
  document.getElementById("btn-mistakes")?.addEventListener("click", openMistakesModal);
}
