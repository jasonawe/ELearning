import "./styles/index.css";

import { store } from "./store/index.js";
import { initFxCanvas } from "./services/fx-canvas.js";
import { bindModalCloseEvents } from "./utils/dom.js";
import { createScope } from "./utils/lifecycle.js";
import { bindTopbarEvents, updateTopbar } from "./views/topbar.js";
import { renderHome } from "./views/home.js";
import { openUnit, renderUnit } from "./views/unit.js";
import {
  openGalleryModal,
  openMistakesModal,
  openPrizesModal,
  openReviewModal
} from "./views/modals/index.js";

let currentViewScope = null;

function renderMain() {
  if (currentViewScope) {
    currentViewScope.dispose();
  }
  currentViewScope = createScope();

  updateTopbar();
  const main = document.getElementById("main-view");
  if (!main) return;

  const ui = store.getUi();
  if (ui.page === "home") {
    renderHome(main, currentViewScope, {
      openUnit,
      openReviewModal,
      openPrizesModal,
      openMistakesModal,
      openGalleryModal
    });
  } else {
    renderUnit(main, currentViewScope);
  }
}

initFxCanvas();
bindModalCloseEvents();
bindTopbarEvents({
  openPrizesModal,
  openGalleryModal,
  openMistakesModal
});

store.subscribe("topbar", updateTopbar);
store.subscribe("view", renderMain);

renderMain();
