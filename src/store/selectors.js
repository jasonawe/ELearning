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

export function getUnitStageStatus(state, unit) {
  if (!unit) {
    return {
      cards: false,
      phrases: false,
      listen: false,
      spell: false,
      theatre: false,
      doneCount: 0,
      allCleared: false
    };
  }
  const prog = state.unitProgress?.[unit.id] || {};
  const phrasesHeard = prog.phrasesHeard || {};
  const readingSolved = prog.readingSolved || {};

  const words = unit.words || [];
  const cards = words.length > 0 && words.every((w) => !!state.mastered?.[`${unit.id}:${w.word}`]);

  const phraseList = unit.phrases || [];
  const sentList = unit.keySentences || [];
  const allPhrasesHeard = phraseList.every((_, i) => !!phrasesHeard[`p_${i}`]);
  const allKeySentHeard = sentList.every((_, i) => !!phrasesHeard[`s_${i}`]);
  const phrases = allPhrasesHeard && allKeySentHeard;

  const listen = !!prog.listenDone;
  const spell = !!prog.spellDone;

  const unscrambles = unit.sentences || [];
  const readingQs = unit.reading?.questions || [];
  const sentSolved = prog.theatreSentencesSolved || {};
  const sentencesOk =
    unscrambles.length === 0 ||
    !!prog.theatreSentencesDone ||
    unscrambles.every((_, i) => !!sentSolved[String(i)]);
  const readingOk = readingQs.every((_, i) => !!readingSolved[String(i)]);
  const theatre = sentencesOk && readingOk;

  const list = [cards, phrases, listen, spell, theatre];
  const doneCount = list.filter(Boolean).length;

  return {
    cards,
    phrases,
    listen,
    spell,
    theatre,
    doneCount,
    allCleared: doneCount === 5
  };
}

export function isUnitCleared(state, unit) {
  return getUnitStageStatus(state, unit).allCleared;
}

export function countClearedUnits(state) {
  const book = getCurrentBook(state);
  return book.units.filter((u) => isUnitCleared(state, u)).length;
}

const BONUS_UNLOCK_ORDER = ["bunny", "boba", "ribbon", "plane", "heart", "smile"];

export function getPatternUnlockInfo(state, patternId) {
  const book = getCurrentBook(state);
  const linkedUnit = book.units.find((u) => u.patternId === patternId);
  if (linkedUnit) {
    const st = getUnitStageStatus(state, linkedUnit);
    return {
      unlocked: st.allCleared,
      unitId: linkedUnit.id,
      unitNumber: linkedUnit.number,
      doneCount: st.doneCount,
      requirementText: st.allCleared
        ? `已通关 ${linkedUnit.number} 全部 1–5 关`
        : `完成 ${linkedUnit.number} 第 1–5 关解锁（已完成 ${st.doneCount}/5 关）`
    };
  }

  const bonusIdx = BONUS_UNLOCK_ORDER.indexOf(patternId);
  const reqUnits = bonusIdx >= 0 ? bonusIdx + 1 : 1;
  const cleared = countClearedUnits(state);
  const unlocked = cleared >= reqUnits;
  return {
    unlocked,
    unitId: null,
    unitNumber: null,
    requirementText: unlocked
      ? `累计通关 ${reqUnits} 个单元已解锁`
      : `累计通关 ${reqUnits} 个单元解锁（当前 ${cleared}/${reqUnits}）`
  };
}
