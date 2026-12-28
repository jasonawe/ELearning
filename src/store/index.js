import { createActions } from "./actions.js";
import { defaultUiState, migrateState } from "./schema.js";
import { createStorage } from "./storage.js";
import { todayStr } from "../utils/helpers.js";

export function createStore(options = {}) {
  const storage = options.storage || createStorage();
  const now = options.now || (() => Date.now());
  const today = options.today || (() => todayStr());

  const state = migrateState(storage.load(), today());
  const ui = defaultUiState();

  const listeners = {
    topbar: new Set(),
    view: new Set()
  };

  function persist() {
    storage.save(state);
  }

  function notify(channel = "all") {
    if (channel === "topbar" || channel === "all") {
      listeners.topbar.forEach((fn) => fn(state, ui));
    }
    if (channel === "view" || channel === "all") {
      listeners.view.forEach((fn) => fn(state, ui));
    }
  }

  function subscribe(channel, fn) {
    if (channel === "all") {
      listeners.topbar.add(fn);
      listeners.view.add(fn);
      return () => {
        listeners.topbar.delete(fn);
        listeners.view.delete(fn);
      };
    }
    if (!listeners[channel]) {
      throw new Error(`Unknown store channel: ${channel}`);
    }
    listeners[channel].add(fn);
    return () => listeners[channel].delete(fn);
  }

  function setUi(patch, renderChannel = null) {
    Object.assign(ui, patch);
    if (renderChannel) notify(renderChannel);
  }

  function resetStageUi() {
    ui.lastSpeechResult = null;
    ui.cardFlipped = false;
    ui.quizAnswered = false;
    ui.matchSelected = null;
    ui.isPointerDown = false;
  }

  const actions = createActions({ state, ui, persist, notify, now, today });

  return {
    getState: () => state,
    getUi: () => ui,
    setUi,
    resetStageUi,
    subscribe,
    notify,
    actions
  };
}

export const store = createStore();
