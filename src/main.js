import "./styles/index.css";

import { BEAD_PATTERNS } from "./data/patterns.js";
import { store } from "./store/index.js";
import { getCurrentBook, getCurrentUnit } from "./store/selectors.js";
import { stopSpeaking } from "./services/audio.js";
import { initBgmListener, syncAllBgmButtons } from "./services/bgm.js";
import { initFxCanvas } from "./services/fx-canvas.js";
import { bindModalCloseEvents, closeModal } from "./utils/dom.js";
import { initFullscreenListener, syncAllFullscreenButtons } from "./utils/fullscreen.js";
import { createScope } from "./utils/lifecycle.js";
import { buildHashFromUi, parseHashToRoute } from "./utils/router.js";
import { bindTopbarEvents, updateTopbar } from "./views/topbar.js";
import { renderHome } from "./views/home.js";
import { renderHome3dWorld } from "./views/home-3d-world.js";
import { openUnit, renderUnit } from "./views/unit.js";
import { renderUnit3dWorld } from "./views/unit-3d-world.js";
import { openBeadStudio, renderBeadStudio } from "./views/bead-studio.js";
import { openBeadWorld, renderBeadWorld } from "./views/bead-world.js";
import { renderGallery3d } from "./views/gallery-3d.js";
import { renderMyWorld3d } from "./views/my-world-3d.js";
import { getStageDef, STAGES } from "./views/stages/index.js";
import {
  openBlindBoxModal,
  openGalleryModal,
  openMistakesModal,
  openPrizesModal,
  openReviewModal
} from "./views/modals/index.js";

let currentViewScope = null;
let lastSyncedHash = "";
let lastAudioRouteKey = "";
let isApplyingHash = false;

function getRouteValidationOptions() {
  const book = getCurrentBook(store.getState());
  return {
    validUnitIds: book.units.map((u) => u.id),
    validStageIds: STAGES.map((s) => s.id),
    validPatternIds: Object.keys(BEAD_PATTERNS)
  };
}

function updateDocumentTitle(ui) {
  if (ui.page === "home") {
    document.title = "拼豆英语工坊 · 五年级上册互动自学";
  } else if (ui.page === "my-world") {
    document.title = "🏡 我的拼豆世界 3D · 拼豆英语工坊";
  } else if (ui.page === "gallery") {
    document.title = "🏛️ 我的 3D 拼豆作品展馆 · 拼豆英语工坊";
  } else if (ui.page === "bead-world") {
    document.title = "🌍 3D 拼豆探索小镇 · 拼豆英语工坊";
  } else if (ui.page === "bead-studio") {
    const modeMap = {
      pattern: "按图纸拼豆",
      free: "自由画板",
      photo: "照片转图纸",
      "3d": "3D 立体挂件"
    };
    document.title = `${modeMap[ui.studioMode] || "拼豆工坊"} · 拼豆英语工坊`;
  } else if (ui.page === "unit") {
    const unit = getCurrentUnit(store.getState(), ui);
    const stageDef = getStageDef(ui.stage);
    document.title = `${unit.number} ${stageDef.label} · 拼豆英语工坊`;
  }
}

function syncHashFromState(replace = false) {
  const ui = store.getUi();
  const nextHash = buildHashFromUi(ui);
  updateDocumentTitle(ui);
  if (window.location.hash === nextHash) {
    lastSyncedHash = nextHash;
    return;
  }
  lastSyncedHash = nextHash;
  if (replace) {
    window.history.replaceState(null, "", nextHash);
  } else {
    window.location.hash = nextHash;
  }
}

function applyHashRoute(hash, { silent = false } = {}) {
  const route = parseHashToRoute(hash, getRouteValidationOptions());
  isApplyingHash = true;
  try {
    closeModal();
    if (route.page === "unit") {
      store.resetStageUi();
      store.setUi({
        page: "unit",
        unitId: route.unitId,
        stage: route.stage,
        cardIdx: 0,
        cardFlipped: false
      });
      const unit = getCurrentUnit(store.getState(), store.getUi());
      STAGES.forEach((s) => {
        if (s.init) s.init(unit);
      });
    } else if (route.page === "my-world") {
      store.setUi({ page: "my-world" });
    } else if (route.page === "gallery") {
      store.setUi({ page: "gallery" });
    } else if (route.page === "bead-world") {
      store.setUi({
        page: "bead-world",
        worldSceneId: route.worldSceneId || "sz26_u1"
      });
    } else if (route.page === "bead-studio") {
      const patch = {
        page: "bead-studio",
        studioMode: route.studioMode
      };
      if (route.studioPatternId) {
        patch.studioPatternId = route.studioPatternId;
      }
      store.setUi(patch);
    } else {
      store.setUi({ page: "home" });
    }
    if (!silent) {
      store.notify("view");
    }
  } finally {
    isApplyingHash = false;
  }
}

function renderMain() {
  const uiNow = store.getUi();
  const routeKey = `${uiNow.page}:${uiNow.unitId || ""}:${uiNow.stage || ""}:${uiNow.unit3dStageOpen ? 1 : 0}`;
  if (lastAudioRouteKey && lastAudioRouteKey !== routeKey) {
    stopSpeaking();
  }
  lastAudioRouteKey = routeKey;
  if (currentViewScope) {
    currentViewScope.dispose();
  }
  currentViewScope = createScope();

  if (!isApplyingHash) {
    syncHashFromState(false);
  } else {
    updateDocumentTitle(store.getUi());
    lastSyncedHash = buildHashFromUi(store.getUi());
  }

  updateTopbar();
  const main = document.getElementById("main-view");
  if (!main) return;

  const ui = store.getUi();
  if (ui.page === "home") {
    const homeProps = {
      openUnit,
      openReviewModal,
      openPrizesModal,
      openMistakesModal,
      openGalleryModal,
      openBlindBoxModal
    };
    if ((store.getState().homeMode || "3d") === "3d") {
      renderHome3dWorld(main, currentViewScope, homeProps);
    } else {
      renderHome(main, currentViewScope, homeProps);
    }
  } else if (ui.page === "my-world") {
    renderMyWorld3d(main, currentViewScope, {
      openReviewModal,
      openMistakesModal,
      openGalleryModal,
      openPrizesModal,
      openBlindBoxModal
    });
  } else if (ui.page === "gallery") {
    renderGallery3d(main, currentViewScope);
  } else if (ui.page === "bead-world") {
    renderBeadWorld(main, currentViewScope);
  } else if (ui.page === "bead-studio") {
    renderBeadStudio(main, currentViewScope);
  } else {
    if ((store.getState().homeMode || "3d") === "3d") {
      renderUnit3dWorld(main, currentViewScope);
    } else {
      renderUnit(main, currentViewScope);
    }
  }
  syncAllFullscreenButtons();
  syncAllBgmButtons();
}

initFxCanvas();
initFullscreenListener();
initBgmListener();
bindModalCloseEvents();
bindTopbarEvents({
  openBlindBoxModal,
  openPrizesModal,
  openGalleryModal,
  openMistakesModal,
  openBeadStudio,
  openBeadWorld
});

window.addEventListener("hashchange", () => {
  if (window.location.hash === lastSyncedHash) return;
  applyHashRoute(window.location.hash);
});

store.subscribe("topbar", updateTopbar);
store.subscribe("view", renderMain);

// 启动时根据当前 URL Hash 恢复对应页面（支持刷新保留进度 & 直接分享链接）
if (window.location.hash && window.location.hash !== "#/") {
  applyHashRoute(window.location.hash, { silent: true });
}
syncHashFromState(true);
renderMain();
