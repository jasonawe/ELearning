import { BOOKS_DATA } from "../data/books/index.js";
import { DAILY_GOAL, DEFAULT_PRIZES, REVIEW_DAYS, THEMES } from "../data/progression.js";
import { countIronedTotal, getUnitBoard } from "./selectors.js";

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

    saveFreeArtwork(title, grid, dateStr = new Date().toLocaleDateString(), size = 9) {
      const artwork = {
        id: "free_" + now(),
        title,
        grid: Object.assign({}, grid),
        size,
        date: dateStr
      };
      state.freeArtworks.unshift(artwork);
      persist();
      notify("topbar");
      return artwork;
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
