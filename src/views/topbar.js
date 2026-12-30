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
  const icoEl = document.getElementById("theme-icon");
  const lblEl = document.getElementById("theme-label");
  const parts = String(t.label || "🌸 樱花粉").split(/\s+/);
  if (icoEl && lblEl) {
    icoEl.textContent = parts[0] || "🌸";
    lblEl.textContent = parts.slice(1).join(" ") || t.label;
  } else {
    const btn = document.getElementById("btn-theme");
    if (btn) btn.textContent = t.label;
  }
}

export function updateTopbar() {
  applyTheme();
  const state = store.getState();
  const ui = store.getUi();
  const book = getCurrentBook(state);
  document.getElementById("book-select").value = state.bookId;
  const bookMiniIco = document.getElementById("book-mini-icon");
  if (bookMiniIco) bookMiniIco.textContent = state.bookId === "shenzhen_old_5a" ? "📗" : "📘";
  document.getElementById("book-subtitle").textContent = book.subtitle;
  document.getElementById("bead-balance").textContent = state.beads;
  const rareEl = document.getElementById("rare-balance");
  if (rareEl) rareEl.textContent = state.rareBeads;
  document.getElementById("mistake-count").textContent = state.mistakes.length;
  const bbCountEl = document.getElementById("blindbox-count");
  const bbBtn = document.getElementById("btn-blindbox");
  const bbCount = state.blindBoxes || 0;
  if (bbCountEl) bbCountEl.textContent = bbCount;
  if (bbBtn) bbBtn.classList.toggle("has-boxes", bbCount > 0);
  document.getElementById("gallery-count").textContent = countIronedTotal(state);
  document.getElementById("speed-icon").textContent = state.slowSpeech ? "🐢" : "🐇";
  document.getElementById("speed-label").textContent = state.slowSpeech ? "慢速" : "正常";

  const isStudio = ui.page === "bead-studio";
  const isWorld = ui.page === "bead-world";
  const isMyWorld = ui.page === "my-world";
  const isHome3d = ui.page === "home" && (state.homeMode || "3d") === "3d";
  const isUnit3d = ui.page === "unit" && (state.homeMode || "3d") === "3d";
  const isCollapsed = !isStudio && !isWorld && !isMyWorld && !isHome3d && !isUnit3d && ui.topbarCollapsed;
  document.body.classList.toggle("page-bead-studio", isStudio);
  document.body.classList.toggle("page-bead-world", isWorld);
  document.body.classList.toggle("page-my-world", isMyWorld);
  document.body.classList.toggle("page-home-3d", isHome3d);
  document.body.classList.toggle("page-unit-3d", isUnit3d);
  document.body.classList.toggle("page-unit", ui.page === "unit" && !isUnit3d);
  document.body.classList.toggle("topbar-collapsed", isCollapsed);

  const hmIco = document.getElementById("home-mode-ico");
  const hmLbl = document.getElementById("home-mode-lbl");
  if (hmIco && hmLbl) {
    const curIs3d = (state.homeMode || "3d") === "3d";
    hmIco.textContent = curIs3d ? "📋" : "🏝️";
    hmLbl.textContent = curIs3d ? "经典首页" : "3D首页";
  }

  const collapseIco = document.getElementById("sidebar-collapse-ico");
  const collapseLbl = document.getElementById("sidebar-collapse-lbl");
  const collapseBtn = document.getElementById("btn-sidebar-collapse");
  if (collapseIco) collapseIco.textContent = isCollapsed ? "▶" : "◀";
  if (collapseLbl) collapseLbl.textContent = isCollapsed ? "展开导航" : "收起导航";
  if (collapseBtn) collapseBtn.title = isCollapsed ? "展开左侧导航栏" : "收起为精简图标栏";

  const restoreBtn = document.getElementById("btn-topbar-restore");
  if (restoreBtn) {
    restoreBtn.classList.add("hidden");
  }
}

export function bindTopbarEvents({
  openBlindBoxModal,
  openPrizesModal,
  openGalleryModal,
  openMistakesModal,
  openBeadStudio,
  openBeadWorld
}) {
  document.getElementById("btn-go-home")?.addEventListener("click", () => {
    store.setUi({ page: "home" }, "view");
  });

  document.getElementById("book-select")?.addEventListener("change", (e) => {
    if (store.actions.setBook(e.target.value)) {
      showToast(`已切换教材：${getCurrentBook(store.getState()).name}`);
    }
  });

  document.getElementById("btn-book-cycle")?.addEventListener("click", () => {
    const cur = store.getState().bookId;
    const next = cur === "shenzhen_2026_5a" ? "shenzhen_old_5a" : "shenzhen_2026_5a";
    if (store.actions.setBook(next)) {
      playSfx("pop");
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

  document.getElementById("btn-home-mode")?.addEventListener("click", () => {
    const next = store.actions.toggleHomeMode();
    playSfx("pop");
    showToast(next === "3d" ? "🏝️ 已切换到新版 3D 拼豆岛首页！" : "📋 已切换到老版本经典卡片首页！");
  });

  document.getElementById("btn-bead-world")?.addEventListener("click", () => {
    if (openBeadWorld) openBeadWorld("sz26_u1");
  });

  document.getElementById("btn-bead-studio")?.addEventListener("click", () => {
    openBeadStudio({ mode: "3d", edit3d: true });
  });

  document.getElementById("btn-sidebar-collapse")?.addEventListener("click", () => {
    const next = !store.getUi().topbarCollapsed;
    store.setUi({ topbarCollapsed: next }, "topbar");
    playSfx("pop");
  });

  document.getElementById("btn-topbar-restore")?.addEventListener("click", () => {
    store.setUi({ topbarCollapsed: false }, "topbar");
    playSfx("pop");
  });

  document.getElementById("btn-blindbox")?.addEventListener("click", () => openBlindBoxModal());
  document.getElementById("btn-prizes")?.addEventListener("click", openPrizesModal);
  document.getElementById("btn-gallery")?.addEventListener("click", openGalleryModal);
  document.getElementById("btn-mistakes")?.addEventListener("click", openMistakesModal);
}
