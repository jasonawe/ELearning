import { BOOKS_DATA } from "../data/books/index.js";
import { WORKSHOP_LEVELS } from "../data/progression.js";

export function getCurrentBook(state) {
  return BOOKS_DATA[state.bookId] || BOOKS_DATA.shenzhen_2026_5a;
}

export function getCurrentUnit(state, ui) {
  const book = getCurrentBook(state);
  return book.units.find((u) => u.id === ui.unitId) || book.units[0];
}

export function getUnitBoard(state, unitId) {
  if (!state.unitBoards[unitId] || typeof state.unitBoards[unitId] !== "object") {
    state.unitBoards[unitId] = { placed: {}, ironed: false };
  }
  const board = state.unitBoards[unitId];
  if (!board.placed || typeof board.placed !== "object" || Array.isArray(board.placed)) {
    board.placed = {};
  }
  return board;
}

export function getDueReviewWords(state, now = Date.now()) {
  const book = getCurrentBook(state);
  const due = [];
  const recent = [];
  book.units.forEach((u) => {
    u.words.forEach((w) => {
      const key = `${u.id}:${w.word}`;
      if (state.mastered[key]) {
        const rev = state.wordReviews[key];
        const item = {
          unitId: u.id,
          unitNum: u.number,
          wordObj: w,
          key,
          stage: rev ? rev.stage : 0
        };
        if (!rev || rev.nextAt <= now) due.push(item);
        else recent.push(item);
      }
    });
  });
  return due.length > 0 ? due.slice(0, 8) : recent.slice(0, 5);
}

export function getCurrentLevelInfo(state) {
  const levels = WORKSHOP_LEVELS || [{ level: 1, title: "拼豆小萌新", icon: "🌱", minXp: 0 }];
  let cur = levels[0];
  let next = levels[1] || null;
  for (let i = 0; i < levels.length; i++) {
    if (state.xp >= levels[i].minXp) {
      cur = levels[i];
      next = levels[i + 1] || null;
    }
  }
  const pct = next
    ? Math.min(100, Math.round(((state.xp - cur.minXp) / (next.minXp - cur.minXp)) * 100))
    : 100;
  return { cur, next, pct };
}

export function countIronedTotal(state) {
  const unitIroned = Object.values(state.unitBoards).filter((b) => b && b.ironed).length;
  return unitIroned + (state.freeArtworks ? state.freeArtworks.length : 0);
}
