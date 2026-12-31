import { BOOKS_DATA } from "../data/books/index.js";
import {
  BEAD_SHAPES,
  BLIND_BOX_REWARDS,
  DAILY_GOAL,
  DEFAULT_PRIZES,
  REVIEW_DAYS,
  STAGE_3D_BACKGROUNDS,
  THEMES,
  TOWN_EXPANSION_TIERS,
  TOWN_PREFAB_ITEMS
} from "../data/progression.js";
import { countIronedTotal, getCurrentBook, getUnitBoard, getUnitStageStatus } from "./selectors.js";

export function createActions({ state, ui, persist, notify, now, today }) {
  return {
    addBeads(count, rareBonus = 0, skipDaily = false) {
      state.beads += count;
      state.xp += count * 2;
      if (rareBonus > 0) state.rareBeads += rareBonus;

      let dailyJustFinished = false;
      if (!skipDaily) {
        const curDay = today();
        if (state.dailyDate !== curDay) {
          state.dailyDate = curDay;
          state.dailyBeads = 0;
          state.dailyBonusClaimed = false;
        }
        state.dailyBeads += count;
        if (state.dailyBeads >= DAILY_GOAL && !state.dailyBonusClaimed) {
          state.dailyBonusClaimed = true;
          state.streakDays = (state.streakDays || 0) + 1;
          state.beads += 5;
          state.rareBeads += 1;
          state.blindBoxes = (state.blindBoxes || 0) + 1;
          dailyJustFinished = true;
        }
      }

      persist();
      notify("topbar");
      return {
        count,
        rareBonus,
        dailyJustFinished,
        streakDays: state.streakDays
      };
    },

    markUnitTask(unitId, taskType, key = null) {
      if (!state.unitProgress || typeof state.unitProgress !== "object") {
        state.unitProgress = {};
      }
      if (!state.unitProgress[unitId]) {
        state.unitProgress[unitId] = {
          phrasesHeard: {},
          listenDone: false,
          spellDone: false,
          theatreSentencesDone: false,
          theatreSentencesSolved: {},
          readingSolved: {}
        };
      }
      const prog = state.unitProgress[unitId];
      if (!prog.phrasesHeard) prog.phrasesHeard = {};
      if (!prog.theatreSentencesSolved) prog.theatreSentencesSolved = {};
      if (!prog.readingSolved) prog.readingSolved = {};

      if (taskType === "phrase" && key !== null) {
        prog.phrasesHeard[String(key)] = true;
      } else if (taskType === "listen") {
        prog.listenDone = true;
      } else if (taskType === "spell") {
        prog.spellDone = true;
      } else if (taskType === "theatreSentence" && key !== null) {
        prog.theatreSentencesSolved[String(key)] = true;
      } else if (taskType === "theatreSentences") {
        prog.theatreSentencesDone = true;
      } else if (taskType === "reading" && key !== null) {
        prog.readingSolved[String(key)] = true;
      }
      if (!state.unitBoxClaimed) state.unitBoxClaimed = {};
      if (!state.unitBoxClaimed[unitId]) {
        const book = getCurrentBook(state);
        const targetUnit = book?.units?.find((u) => u.id === unitId);
        if (targetUnit && getUnitStageStatus(state, targetUnit).allCleared) {
          state.unitBoxClaimed[unitId] = true;
          state.blindBoxes = (state.blindBoxes || 0) + 1;
          notify("topbar");
        }
      }
      persist();
      return prog;
    },

    addBlindBox(count = 1) {
      const n = Math.max(1, Math.trunc(Number(count) || 1));
      state.blindBoxes = (state.blindBoxes || 0) + n;
      persist();
      notify("topbar");
      return state.blindBoxes;
    },

    openBlindBox(rng = Math.random) {
      if ((state.blindBoxes || 0) <= 0) {
        return { ok: false, reason: "empty" };
      }
      state.blindBoxes -= 1;
      const totalWeight = BLIND_BOX_REWARDS.reduce((s, r) => s + r.weight, 0);
      let roll = rng() * totalWeight;
      let picked = BLIND_BOX_REWARDS[BLIND_BOX_REWARDS.length - 1];
      for (const item of BLIND_BOX_REWARDS) {
        roll -= item.weight;
        if (roll <= 0) {
          picked = item;
          break;
        }
      }
      state.beads += picked.beads;
      state.rareBeads += picked.rare;
      state.xp += picked.beads * 2;
      if (!Array.isArray(state.blindBoxHistory)) state.blindBoxHistory = [];
      state.blindBoxHistory.unshift({
        id: "bb_" + now(),
        rarity: picked.rarity,
        icon: picked.icon,
        title: picked.title,
        beads: picked.beads,
        rare: picked.rare,
        date: today()
      });
      if (state.blindBoxHistory.length > 20) {
        state.blindBoxHistory = state.blindBoxHistory.slice(0, 20);
      }
      persist();
      notify("topbar");
      return { ok: true, reward: picked, remaining: state.blindBoxes };
    },

    collectWorldWord(sceneId, unitId, wordId, totalWords = 8, totalNpcs = 3) {
      if (!state.worldProgress || typeof state.worldProgress !== "object") {
        state.worldProgress = {};
      }
      if (!state.worldProgress[sceneId]) {
        state.worldProgress[sceneId] = { collected: {}, npcsDone: {}, boxClaimed: false };
      }
      const prog = state.worldProgress[sceneId];
      if (!prog.collected) prog.collected = {};
      if (!prog.npcsDone) prog.npcsDone = {};

      const newlyCollected = !prog.collected[wordId];
      prog.collected[wordId] = true;
      if (unitId) {
        state.mastered[`${unitId}:${wordId}`] = true;
      }

      let sceneJustCleared = false;
      if (
        !prog.boxClaimed &&
        Object.keys(prog.collected).length >= totalWords &&
        Object.keys(prog.npcsDone).length >= totalNpcs
      ) {
        prog.boxClaimed = true;
        state.blindBoxes = (state.blindBoxes || 0) + 1;
        sceneJustCleared = true;
        notify("topbar");
      }
      persist();
      return { newlyCollected, sceneJustCleared };
    },

    completeWorldNpc(sceneId, npcId, totalWords = 8, totalNpcs = 3) {
      if (!state.worldProgress || typeof state.worldProgress !== "object") {
        state.worldProgress = {};
      }
      if (!state.worldProgress[sceneId]) {
        state.worldProgress[sceneId] = { collected: {}, npcsDone: {}, boxClaimed: false };
      }
      const prog = state.worldProgress[sceneId];
      if (!prog.collected) prog.collected = {};
      if (!prog.npcsDone) prog.npcsDone = {};

      const newlyDone = !prog.npcsDone[npcId];
      prog.npcsDone[npcId] = true;

      let sceneJustCleared = false;
      if (
        !prog.boxClaimed &&
        Object.keys(prog.collected).length >= totalWords &&
        Object.keys(prog.npcsDone).length >= totalNpcs
      ) {
        prog.boxClaimed = true;
        state.blindBoxes = (state.blindBoxes || 0) + 1;
        sceneJustCleared = true;
        notify("topbar");
      }
      persist();
      return { newlyDone, sceneJustCleared };
    },

    expandTown(sceneId) {
      if (!state.worldProgress || typeof state.worldProgress !== "object") {
        state.worldProgress = {};
      }
      if (!state.worldProgress[sceneId]) {
        state.worldProgress[sceneId] = { collected: {}, npcsDone: {}, boxClaimed: false };
      }
      const prog = state.worldProgress[sceneId];
      const curLevel = Number(prog.expansionLevel) || 0;
      const nextTier = TOWN_EXPANSION_TIERS.find((t) => t.level === curLevel + 1);
      if (!nextTier) return { ok: false, reason: "max_level" };
      if (state.beads < nextTier.costBeads) {
        return { ok: false, reason: "no_beads", needed: nextTier.costBeads, beads: state.beads };
      }
      state.beads -= nextTier.costBeads;
      prog.expansionLevel = nextTier.level;
      persist();
      notify("topbar");
      notify("view");
      return { ok: true, tier: nextTier, beads: state.beads };
    },

    placeTownBlock(sceneId, key, colorCode) {
      if (!state.worldProgress || typeof state.worldProgress !== "object") state.worldProgress = {};
      if (!state.worldProgress[sceneId]) state.worldProgress[sceneId] = { collected: {}, npcsDone: {}, boxClaimed: false };
      const prog = state.worldProgress[sceneId];
      if (!prog.customBlocks || typeof prog.customBlocks !== "object") prog.customBlocks = {};

      const existed = Boolean(prog.customBlocks[key]);
      if (existed && prog.customBlocks[key] === colorCode) return { ok: true, changed: false, beads: state.beads };
      if (!existed) {
        if (state.beads < 1) return { ok: false, reason: "no_beads", needed: 1, beads: state.beads };
        state.beads -= 1;
      }
      prog.customBlocks[key] = colorCode;
      persist();
      notify("topbar");
      return { ok: true, changed: true, beads: state.beads };
    },

    removeTownBlock(sceneId, key) {
      const prog = state.worldProgress?.[sceneId];
      if (!prog?.customBlocks?.[key]) return { ok: false };
      delete prog.customBlocks[key];
      state.beads += 1;
      persist();
      notify("topbar");
      return { ok: true, beads: state.beads };
    },

    placeTownProp(sceneId, prop) {
      if (!state.worldProgress || typeof state.worldProgress !== "object") state.worldProgress = {};
      if (!state.worldProgress[sceneId]) state.worldProgress[sceneId] = { collected: {}, npcsDone: {}, boxClaimed: false };
      const prog = state.worldProgress[sceneId];
      if (!Array.isArray(prog.placedProps)) prog.placedProps = [];

      const prefabDef = TOWN_PREFAB_ITEMS.find((p) => p.id === prop.type);
      const cost = prop.type === "artwork" ? 0 : prefabDef ? prefabDef.cost : 2;
      if (cost > 0 && state.beads < cost) {
        return { ok: false, reason: "no_beads", needed: cost, beads: state.beads };
      }
      state.beads -= cost;
      const entry = {
        id: `prop_${now()}_${Math.floor(Math.random() * 1000)}`,
        type: prop.type,
        gx: prop.gx,
        gz: prop.gz,
        rotY: Number(prop.rotY) || 0,
        cost,
        artworkTitle: prop.artworkTitle || "",
        artworkGrid: prop.artworkGrid || null,
        artworkSize: prop.artworkSize || 9
      };
      prog.placedProps.push(entry);
      persist();
      notify("topbar");
      return { ok: true, prop: entry, beads: state.beads };
    },

    removeTownProp(sceneId, propId) {
      const prog = state.worldProgress?.[sceneId];
      if (!Array.isArray(prog?.placedProps)) return { ok: false };
      const idx = prog.placedProps.findIndex((p) => p.id === propId);
      if (idx < 0) return { ok: false };
      const [removed] = prog.placedProps.splice(idx, 1);
      const refund = Number(removed.cost) || 0;
      state.beads += refund;
      persist();
      notify("topbar");
      return { ok: true, refund, beads: state.beads };
    },

    clearTownBuilds(sceneId) {
      const prog = state.worldProgress?.[sceneId];
      if (!prog) return { ok: true, refunded: 0 };
      const blockCount = Object.keys(prog.customBlocks || {}).length;
      const propRefund = (prog.placedProps || []).reduce((sum, p) => sum + (Number(p.cost) || 0), 0);
      const totalRefund = blockCount + propRefund;
      prog.customBlocks = {};
      prog.placedProps = [];
      state.beads += totalRefund;
      persist();
      notify("topbar");
      return { ok: true, refunded: totalRefund, beads: state.beads };
    },

    markWordMastered(unitId, word) {
      const key = `${unitId}:${word}`;
      state.mastered[key] = true;
      if (!state.wordReviews[key]) {
        state.wordReviews[key] = {
          stage: 0,
          nextAt: now() + REVIEW_DAYS[0] * 24 * 3600 * 1000
        };
      }
      persist();
    },

    completeReviewWord(key, currentStage = 0) {
      const nextStage = Math.min(REVIEW_DAYS.length - 1, (currentStage || 0) + 1);
      const nextDays = REVIEW_DAYS[nextStage];
      state.wordReviews[key] = {
        stage: nextStage,
        nextAt: now() + nextDays * 24 * 3600 * 1000
      };
      persist();
      return { nextStage, nextDays };
    },

    recordMistake(unitId, wordObj) {
      const exists = state.mistakes.some((m) => m.unitId === unitId && m.word === wordObj.word);
      if (exists) return false;
      state.mistakes.unshift({
        unitId,
        word: wordObj.word,
        zh: wordObj.zh,
        ipa: wordObj.ipa,
        example: wordObj.example
      });
      persist();
      notify("topbar");
      return true;
    },

    removeMistake(idx) {
      if (idx < 0 || idx >= state.mistakes.length) return null;
      const removed = state.mistakes.splice(idx, 1)[0];
      persist();
      notify("topbar");
      return removed;
    },

    placeBead(unitId, key, colorCode) {
      const board = getUnitBoard(state, unitId);
      if (board.placed[key]) return { ok: false, reason: "already_placed" };
      if (state.beads <= 0) return { ok: false, reason: "no_beads" };
      state.beads -= 1;
      board.placed[key] = colorCode;
      persist();
      notify("topbar");
      return { ok: true, remainingBeads: state.beads };
    },

    // 自由创作（3D / 2D）同步扣减或退还学习赚取的库存拼豆
    adjustBeads(delta) {
      const n = Math.trunc(Number(delta) || 0);
      if (n === 0) return { ok: true, beads: state.beads };
      if (n < 0 && state.beads + n < 0) {
        return { ok: false, reason: "no_beads", beads: state.beads, needed: -n };
      }
      state.beads = Math.max(0, state.beads + n);
      persist();
      notify("topbar");
      return { ok: true, beads: state.beads };
    },

    ironUnitBoard(unitId) {
      const board = getUnitBoard(state, unitId);
      if (board.ironed) return false;
      board.ironed = true;
      persist();
      notify("topbar");
      return true;
    },

    saveFreeArtwork(title, grid, dateStr = new Date().toLocaleDateString(), size = 9, fromDraftId = null) {
      const artwork = {
        id: "free_" + now(),
        title: String(title || "我的拼豆作品").trim() || "我的拼豆作品",
        grid: Object.assign({}, grid),
        size,
        ironed: true,
        date: dateStr
      };
      state.freeArtworks.unshift(artwork);
      if (fromDraftId && Array.isArray(state.freeDrafts)) {
        state.freeDrafts = state.freeDrafts.filter((d) => d.id !== fromDraftId);
      }
      persist();
      notify("topbar");
      return artwork;
    },

    saveFreeDraft(title, grid, size = 9, draftId = null) {
      if (!Array.isArray(state.freeDrafts)) state.freeDrafts = [];
      const cleanTitle = String(title || "未命名拼豆草稿").trim() || "未命名拼豆草稿";
      const nowStr = new Date().toLocaleDateString();
      if (draftId) {
        const existing = state.freeDrafts.find((d) => d.id === draftId);
        if (existing) {
          existing.title = cleanTitle;
          existing.grid = Object.assign({}, grid);
          existing.size = size;
          existing.updatedAt = nowStr;
          persist();
          notify("topbar");
          return existing;
        }
      }
      const draft = {
        id: "draft_" + now(),
        title: cleanTitle,
        grid: Object.assign({}, grid),
        size,
        updatedAt: nowStr
      };
      state.freeDrafts.unshift(draft);
      persist();
      notify("topbar");
      return draft;
    },

    deleteFreeDraft(draftId, refundBeads = true) {
      if (!Array.isArray(state.freeDrafts)) return { ok: false, refunded: 0 };
      const idx = state.freeDrafts.findIndex((d) => d.id === draftId);
      if (idx < 0) return { ok: false, refunded: 0 };
      const [removed] = state.freeDrafts.splice(idx, 1);
      const count = Object.keys(removed.grid || {}).length;
      if (refundBeads && count > 0) {
        state.beads += count;
      }
      persist();
      notify("topbar");
      return { ok: true, refunded: refundBeads ? count : 0 };
    },

    redeemPrize(prizeId, dateStr = new Date().toLocaleDateString()) {
      const prize = DEFAULT_PRIZES.find((p) => p.id === prizeId);
      if (!prize) return { ok: false, reason: "not_found" };
      if (state.rareBeads < prize.costRare || countIronedTotal(state) < prize.costIroned) {
        return { ok: false, reason: "insufficient" };
      }
      state.rareBeads -= prize.costRare;
      const voucher = {
        id: "v_" + now(),
        icon: prize.icon,
        name: prize.name,
        date: dateStr
      };
      state.vouchers.unshift(voucher);
      persist();
      notify("topbar");
      return { ok: true, prize, voucher };
    },

    setBook(bookId) {
      if (!BOOKS_DATA[bookId]) return false;
      state.bookId = bookId;
      ui.page = "home";
      ui.unitId = null;
      persist();
      notify("all");
      return true;
    },

    setHomeMode(mode) {
      const next = mode === "classic" ? "classic" : "3d";
      state.homeMode = next;
      ui.page = "home";
      persist();
      notify("all");
      return next;
    },

    toggleHomeMode() {
      return this.setHomeMode(state.homeMode === "3d" ? "classic" : "3d");
    },

    setStageMode(mode) {
      const next = mode === "classic" ? "classic" : "3d";
      state.stageMode = next;
      persist();
      notify("view");
      return next;
    },

    toggleStageMode() {
      return this.setStageMode(state.stageMode === "3d" ? "classic" : "3d");
    },

    setBeadShape(shapeId) {
      const found = BEAD_SHAPES.find((s) => s.id === shapeId) || BEAD_SHAPES[0];
      state.beadShape = found.id;
      persist();
      notify("view");
      return found;
    },

    cycleBeadShape() {
      const idx = BEAD_SHAPES.findIndex((s) => s.id === (state.beadShape || "round"));
      const next = BEAD_SHAPES[(idx + 1) % BEAD_SHAPES.length];
      return this.setBeadShape(next.id);
    },

    setWorldBg(bgId) {
      const found = STAGE_3D_BACKGROUNDS.find((b) => b.id === bgId) || STAGE_3D_BACKGROUNDS[0];
      state.worldBg = found.id;
      ui.studio3dBg = found.id;
      ui.gallery3dBg = found.id;
      persist();
      notify("view");
      return found;
    },

    cycleWorldBg() {
      const idx = STAGE_3D_BACKGROUNDS.findIndex((b) => b.id === (state.worldBg || "cream"));
      const next = STAGE_3D_BACKGROUNDS[(idx + 1) % STAGE_3D_BACKGROUNDS.length];
      return this.setWorldBg(next.id);
    },

    cycleTheme() {
      const idx = THEMES.findIndex((t) => t.id === state.theme);
      const next = THEMES[(idx + 1) % THEMES.length];
      state.theme = next.id;
      persist();
      notify("topbar");
      return next;
    },

    toggleSlowSpeech() {
      state.slowSpeech = !state.slowSpeech;
      persist();
      notify("topbar");
      return state.slowSpeech;
    },

    toggleBgm() {
      state.bgmEnabled = !state.bgmEnabled;
      persist();
      notify("topbar");
      return state.bgmEnabled;
    },

    setBgmEnabled(enabled) {
      state.bgmEnabled = Boolean(enabled);
      persist();
      notify("topbar");
      return state.bgmEnabled;
    },

    recordMatchBest(unitId, seconds) {
      const prev = state.matchBest[unitId];
      if (!prev || seconds < prev) {
        state.matchBest[unitId] = seconds;
        persist();
        return true;
      }
      return false;
    }
  };
}
