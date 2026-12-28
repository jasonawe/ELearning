import { BOOKS_DATA } from "../data/books/index.js";
import { THEMES } from "../data/progression.js";
import { todayStr } from "../utils/helpers.js";

export const SCHEMA_VERSION = 1;

export function defaultPersistedState(today = todayStr()) {
  return {
    schemaVersion: SCHEMA_VERSION,
    bookId: "shenzhen_2026_5a",
    theme: "sakura",
    beads: 12,
    rareBeads: 1,
    xp: 0,
    slowSpeech: false,
    mastered: {},
    wordReviews: {},
    dailyDate: today,
    dailyBeads: 0,
    dailyBonusClaimed: false,
    streakDays: 1,
    matchBest: {},
    mistakes: [],
    unitBoards: {},
    freeArtworks: [],
    vouchers: []
  };
}

export function defaultUiState() {
  return {
    page: "home",
    unitId: null,
    stage: "cards",
    cardIdx: 0,
    cardFlipped: false,
    showQuickWall: false,
    lastSpeechResult: null,
    // 听音抓豆 & 配对消消乐
    listenMode: "quiz",
    quizIdx: 0,
    quizList: [],
    quizCombo: 0,
    quizAnswered: false,
    matchTiles: [],
    matchSelected: null,
    matchStartTime: 0,
    matchElapsed: 0,
    matchDone: false,
    // 字母拼豆板
    spellIdx: 0,
    spellList: [],
    spellTiles: [],
    spellInput: [],
    spellSolved: false,
    // 情景小剧场
    hideZh: false,
    sentenceIdx: 0,
    sentencePool: [],
    sentenceChosen: [],
    sentenceSolved: false,
    readingAnswers: {},
    showReadingZh: false,
    // 拼豆创作台
    beadMode: "pattern",
    freeColor: "R",
    freeGrid: {},
    isPointerDown: false,
    // 首页 & 3D 展台
    heroPatternIdx: 0,
    heroNightGlow: false,
    charmIdx: 0,
    openTiers: { 0: true, 1: false, 2: false },
    rotX: 24,
    rotY: -22,
    autoSpin3d: true
  };
}

export function migrateState(raw, today = todayStr()) {
  const base = defaultPersistedState(today);
  const merged = raw && typeof raw === "object" ? Object.assign({}, base, raw) : base;

  merged.schemaVersion = SCHEMA_VERSION;
  if (!BOOKS_DATA[merged.bookId]) merged.bookId = "shenzhen_2026_5a";
  if (!THEMES.some((t) => t.id === merged.theme)) merged.theme = "sakura";
  if (typeof merged.beads !== "number" || Number.isNaN(merged.beads)) merged.beads = base.beads;
  if (typeof merged.rareBeads !== "number" || Number.isNaN(merged.rareBeads)) merged.rareBeads = 1;
  if (typeof merged.xp !== "number" || Number.isNaN(merged.xp)) merged.xp = 0;
  if (typeof merged.slowSpeech !== "boolean") merged.slowSpeech = false;
  if (!merged.mastered || typeof merged.mastered !== "object") merged.mastered = {};
  if (!merged.wordReviews || typeof merged.wordReviews !== "object") merged.wordReviews = {};
  if (!merged.matchBest || typeof merged.matchBest !== "object") merged.matchBest = {};
  if (!Array.isArray(merged.mistakes)) merged.mistakes = [];
  if (!merged.unitBoards || typeof merged.unitBoards !== "object") merged.unitBoards = {};
  if (!Array.isArray(merged.freeArtworks)) merged.freeArtworks = [];
  if (!Array.isArray(merged.vouchers)) merged.vouchers = [];

  if (merged.dailyDate !== today) {
    merged.dailyDate = today;
    merged.dailyBeads = 0;
    merged.dailyBonusClaimed = false;
  }
  if (typeof merged.streakDays !== "number" || merged.streakDays < 1) {
    merged.streakDays = 1;
  }

  return merged;
}
