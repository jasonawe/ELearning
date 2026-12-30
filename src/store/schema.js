import { BOOKS_DATA } from "../data/books/index.js";
import { STAGE_3D_BACKGROUNDS, THEMES } from "../data/progression.js";
import { todayStr } from "../utils/helpers.js";

export const SCHEMA_VERSION = 1;

export function defaultPersistedState(today = todayStr()) {
  return {
    schemaVersion: SCHEMA_VERSION,
    bookId: "shenzhen_2026_5a",
    homeMode: "3d",
    stageMode: "3d",
    beadShape: "round",
    worldBg: "cream",
    theme: "sakura",
    beads: 12,
    rareBeads: 1,
    blindBoxes: 1,
    blindBoxHistory: [],
    unitBoxClaimed: {},
    xp: 0,
    slowSpeech: false,
    bgmEnabled: true,
    mastered: {},
    wordReviews: {},
    dailyDate: today,
    dailyBeads: 0,
    dailyBonusClaimed: false,
    streakDays: 1,
    matchBest: {},
    mistakes: [],
    unitBoards: {},
    unitProgress: {},
    worldProgress: {},
    freeArtworks: [],
    freeDrafts: [],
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
    // 拼豆创作台（默认 3D 交互拼豆！）
    beadMode: "3d",
    freeColor: "R",
    freeGrid: {},
    isPointerDown: false,
    // 首页 & 3D 展台
    heroPatternIdx: 0,
    heroNightGlow: true,
    hero3dBg: "galaxy",
    charmIdx: 0,
    openTiers: { 0: true, 1: false, 2: false },
    rotX: 24,
    rotY: -22,
    zoom3d: 1,
    autoSpin3d: true,
    // 详情页 1080p 紧凑布局 & 顶栏收起
    topbarCollapsed: false,
    focusDrawerOpen: false,
    // 独立全屏拼豆工坊状态（默认全 3D 立体堆叠工坊！）
    studioPatternId: "bunny",
    studioMode: "3d", // "3d" | "free" | "photo" | "atlas"
    studioFull3d: true,
    studio3dEdit: true,
    studio3dReadonly: false,
    studioReadonlyItem: null,
    workshopStackMode: "free", // "free" | "layer"
    workshopActiveLayer: 0,
    workshopDrawerOpen: true,
    workshopCleanView: false,
    workshopIronPreview: false,
    workshopTemplateId: "",
    activeDraftId: null,
    freeDraftTitle: "我的 3D 拼豆作品",
    studioSize: 9, // 9 | 12 | 16 | 20
    studioBoardScale: 100, // 60 - 100 (%)
    studioTool: "brush", // "brush" | "fill" | "eraser"
    studioMirror: false,
    studioNightGlow: true,
    studio3dBg: "cream",
    studioReturnPage: "home",
    worldSceneId: "sz26_u1",
    unit3dStageOpen: false
  };
}

function isPlainObject(v) {
  return Boolean(v) && typeof v === "object" && !Array.isArray(v);
}

export function migrateState(raw, today = todayStr()) {
  const base = defaultPersistedState(today);
  const merged = isPlainObject(raw) ? Object.assign({}, base, raw) : base;

  merged.schemaVersion = SCHEMA_VERSION;
  if (!BOOKS_DATA[merged.bookId]) merged.bookId = "shenzhen_2026_5a";
  if (merged.homeMode !== "3d" && merged.homeMode !== "classic") merged.homeMode = "3d";
  if (merged.stageMode !== "3d" && merged.stageMode !== "classic") merged.stageMode = "3d";
  if (!["round", "square", "star", "heart"].includes(merged.beadShape)) merged.beadShape = "round";
  if (!STAGE_3D_BACKGROUNDS.some((b) => b.id === merged.worldBg)) merged.worldBg = "cream";
  if (!THEMES.some((t) => t.id === merged.theme)) merged.theme = "sakura";
  if (!Number.isFinite(merged.beads) || merged.beads < 0) merged.beads = base.beads;
  if (!Number.isFinite(merged.rareBeads) || merged.rareBeads < 0) merged.rareBeads = base.rareBeads;
  if (!Number.isFinite(merged.blindBoxes) || merged.blindBoxes < 0) merged.blindBoxes = base.blindBoxes;
  if (!Array.isArray(merged.blindBoxHistory)) merged.blindBoxHistory = [];
  if (!isPlainObject(merged.unitBoxClaimed)) merged.unitBoxClaimed = {};
  if (!Number.isFinite(merged.xp) || merged.xp < 0) merged.xp = 0;
  if (typeof merged.slowSpeech !== "boolean") merged.slowSpeech = false;
  if (typeof merged.bgmEnabled !== "boolean") merged.bgmEnabled = true;
  if (!isPlainObject(merged.mastered)) merged.mastered = {};
  if (!isPlainObject(merged.wordReviews)) merged.wordReviews = {};
  if (!isPlainObject(merged.matchBest)) merged.matchBest = {};
  if (!Array.isArray(merged.mistakes)) merged.mistakes = [];
  if (!isPlainObject(merged.unitBoards)) merged.unitBoards = {};
  if (!isPlainObject(merged.unitProgress)) merged.unitProgress = {};
  if (!isPlainObject(merged.worldProgress)) merged.worldProgress = {};
  if (!Array.isArray(merged.freeArtworks)) merged.freeArtworks = [];
  if (!Array.isArray(merged.freeDrafts)) merged.freeDrafts = [];
  if (!Array.isArray(merged.vouchers)) merged.vouchers = [];

  if (merged.dailyDate !== today) {
    merged.dailyDate = today;
    merged.dailyBeads = 0;
    merged.dailyBonusClaimed = false;
  } else {
    if (!Number.isFinite(merged.dailyBeads) || merged.dailyBeads < 0) merged.dailyBeads = 0;
    if (typeof merged.dailyBonusClaimed !== "boolean") merged.dailyBonusClaimed = false;
  }
  if (!Number.isFinite(merged.streakDays) || merged.streakDays < 1) {
    merged.streakDays = 1;
  }

  return merged;
}
