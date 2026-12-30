// 工坊等级、现实奖品预设、主题与学习常量
export const WORKSHOP_LEVELS = [
  {
    "level": 1,
    "title": "拼豆小萌新",
    "icon": "🌱",
    "minXp": 0
  },
  {
    "level": 2,
    "title": "英语小匠人",
    "icon": "🎀",
    "minXp": 30
  },
  {
    "level": 3,
    "title": "像素魔术师",
    "icon": "✨",
    "minXp": 80
  },
  {
    "level": 4,
    "title": "3D 挂件大师",
    "icon": "👑",
    "minXp": 150
  },
  {
    "level": 5,
    "title": "传奇工坊公主",
    "icon": "🦄",
    "minXp": 240
  }
];

export const DEFAULT_PRIZES = [
  {
    "id": "p1",
    "icon": "🎨",
    "name": "实体拼豆自由创作 15 分钟",
    "desc": "熨烫 1 件 3D 作品（单元挂件或自由创作均可）即可兑换！",
    "costIroned": 1,
    "costRare": 0
  },
  {
    "id": "p2",
    "icon": "🧋",
    "name": "自选一杯奶茶 / 草莓小甜品",
    "desc": "熨烫 2 件 3D 作品 + 2 颗稀有闪豆即可兑换甜蜜奖励",
    "costIroned": 2,
    "costRare": 2
  },
  {
    "id": "p3",
    "icon": "🫧",
    "name": "1 包马卡龙 / 珠光新色号拼豆",
    "desc": "熨烫 3 件 3D 作品 + 4 颗稀有闪豆，挑选心仪新色豆",
    "costIroned": 3,
    "costRare": 4
  },
  {
    "id": "p4",
    "icon": "🎀",
    "name": "可爱手账贴纸 / 文具盲袋",
    "desc": "连击开盲盒、达每日目标或消灭错题攒满 5 颗稀有闪豆即可领！",
    "costIroned": 0,
    "costRare": 5
  }
];

export const THEMES = [
  { id: "sakura", label: "🌸 樱花粉", cls: "theme-sakura" },
  { id: "taro", label: "💜 香芋紫", cls: "theme-taro" },
  { id: "matcha", label: "🍵 薄荷绿", cls: "theme-matcha" },
  { id: "sky", label: "☁️ 天空蓝", cls: "theme-sky" },
  { id: "lemon", label: "🍋 柠檬黄", cls: "theme-lemon" },
  { id: "orange", label: "🍊 橘子汽水", cls: "theme-orange" },
  { id: "dopamine", label: "🌈 多巴胺彩虹", cls: "theme-dopamine" }
];

export const CHARM_STYLES = [
  { id: "ring", icon: "⭕", name: "金色圆环扣", color: "#F4B400" },
  { id: "star", icon: "⭐", name: "闪亮星星扣", color: "#FFCA28" },
  { id: "heart", icon: "💖", name: "甜心爱心扣", color: "#FF5C8A" },
  { id: "flower", icon: "🌸", name: "樱花花朵扣", color: "#FF85B3" },
  { id: "diamond", icon: "💎", name: "水晶菱形扣", color: "#38BDF8" },
  { id: "cat", icon: "🐱", name: "萌系猫耳扣", color: "#A78BFA" }
];

export const BEAD_SHAPES = [
  { id: "round", icon: "⚪", name: "经典圆豆" },
  { id: "square", icon: "🟦", name: "复古方豆" },
  { id: "star", icon: "⭐", name: "梦幻星豆" },
  { id: "heart", icon: "💖", name: "甜心爱豆" }
];

export const STAGE_3D_BACKGROUNDS = [
  {
    id: "galaxy",
    icon: "🪐",
    name: "银河太阳系",
    swatch: "linear-gradient(135deg, #0B1026, #3B1D5A 55%, #0EA5E9)",
    cssBg:
      "radial-gradient(ellipse at 24% 20%, rgba(251, 191, 36, 0.22) 0%, transparent 42%), radial-gradient(ellipse at 76% 32%, rgba(168, 85, 247, 0.28) 0%, transparent 52%), radial-gradient(ellipse at 50% 80%, rgba(56, 189, 248, 0.22) 0%, transparent 50%), radial-gradient(circle at 50% 45%, #121738 0%, #060818 100%)",
    isDark: true
  },
  {
    id: "aurora",
    icon: "🌌",
    name: "极光梦境",
    swatch: "linear-gradient(135deg, #2B4C7E, #4B2E83)",
    cssBg:
      "radial-gradient(circle at 22% 18%, rgba(86, 204, 242, 0.34) 0%, transparent 46%), radial-gradient(circle at 82% 78%, rgba(196, 132, 252, 0.34) 0%, transparent 50%), radial-gradient(circle at 50% 45%, #232B52 0%, #13162D 100%)",
    isDark: true
  },
  {
    id: "twilight",
    icon: "🌆",
    name: "紫霞晚风",
    swatch: "linear-gradient(135deg, #6E3B6E, #2E1F47)",
    cssBg:
      "radial-gradient(circle at 78% 20%, rgba(244, 143, 177, 0.34) 0%, transparent 46%), radial-gradient(circle at 20% 82%, rgba(167, 139, 250, 0.28) 0%, transparent 48%), radial-gradient(circle at 50% 45%, #462B5C 0%, #1F1633 100%)",
    isDark: true
  },
  {
    id: "ocean",
    icon: "🌊",
    name: "深海微光",
    swatch: "linear-gradient(135deg, #1E6B7B, #0F2940)",
    cssBg:
      "radial-gradient(circle at 50% 18%, rgba(103, 232, 249, 0.28) 0%, transparent 48%), radial-gradient(circle at 80% 85%, rgba(56, 189, 248, 0.22) 0%, transparent 45%), radial-gradient(circle at 50% 50%, #174663 0%, #0C1E30 100%)",
    isDark: true
  },
  {
    id: "studio",
    icon: "🎬",
    name: "黑曜暗棚",
    swatch: "linear-gradient(135deg, #3A3F52, #171923)",
    cssBg:
      "radial-gradient(circle at 50% 38%, #363C4F 0%, #1E2230 58%, #12151E 100%)",
    isDark: true
  },
  {
    id: "sakura",
    icon: "🌸",
    name: "莫兰迪玫",
    swatch: "linear-gradient(135deg, #CFA8B8, #9C788B)",
    cssBg:
      "radial-gradient(circle at 30% 25%, rgba(255, 240, 246, 0.28) 0%, transparent 50%), radial-gradient(circle at 50% 45%, #C7A1B3 0%, #967285 100%)",
    isDark: false
  },
  {
    id: "cream",
    icon: "🍦",
    name: "奶油画室",
    swatch: "linear-gradient(135deg, #EFE9DE, #D8CFC0)",
    cssBg: "radial-gradient(circle at 50% 42%, #F5F0E6 0%, #DFD6C7 100%)",
    isDark: false
  }
];

export const BEAD_COLORS = [
  "#FF5C77", "#FF9F43", "#F5B700", "#2ECC71",
  "#1ABC9C", "#4D96FF", "#9B6BFF", "#FF6B9D"
];

export const DAILY_GOAL = 15;
export const REVIEW_DAYS = [1, 3, 7, 15];

// 拼豆幸运盲盒奖池（支持真实拆箱动效与稀有度掉落）
export const BLIND_BOX_REWARDS = [
  {
    id: "ssr_galaxy",
    rarity: "SSR",
    weight: 12,
    icon: "🦄",
    title: "星光银河盲盒",
    beads: 10,
    rare: 2,
    color: "#C98A9E",
    quote: "哇塞！抽中传说级星光银河豆，糯米兔都惊呆啦！"
  },
  {
    id: "sr_macaron",
    rarity: "SR",
    weight: 28,
    icon: "🎀",
    title: "马卡龙双倍豆袋",
    beads: 8,
    rare: 1,
    color: "#9B8EC4",
    quote: "超级幸运！马卡龙学习豆和稀有闪豆一次抱回家！"
  },
  {
    id: "r_pearl",
    rarity: "R",
    weight: 35,
    icon: "🫧",
    title: "奶油珠光闪豆盒",
    beads: 5,
    rare: 1,
    color: "#769EC4",
    quote: "闪闪发光的珠光稀有豆，离现实大奖又近一步啦！"
  },
  {
    id: "n_energy",
    rarity: "N",
    weight: 25,
    icon: "🍬",
    title: "元气拼豆补充包",
    beads: 8,
    rare: 0,
    color: "#6FB397",
    quote: "满满一袋元气彩豆，快去 3D 拼豆台拼出新作品吧！"
  }
];


// 英语拼豆创作挑战卡（紧扣 2026 深圳沪教版五上单元主题，玩拼豆顺便练英语！）
export const BEAD_MISSIONS = [
  {
    id: "m1",
    emoji: "🍎",
    unit: "Unit 2 · Healthy living",
    en: "Make a healthy red apple with a green leaf!",
    zh: "拼一颗带绿叶的健康红苹果！",
    requiredColors: ["R", "G"],
    minBeads: 8,
    sayEn: "An apple a day keeps the doctor away!"
  },
  {
    id: "m2",
    emoji: "🏮",
    unit: "Unit 7 · Chinese festivals",
    en: "Design a red and yellow lantern for the Spring Festival!",
    zh: "为春节设计一盏红黄配色的喜庆灯笼！",
    requiredColors: ["R", "Y"],
    minBeads: 10,
    sayEn: "Happy Spring Festival!"
  },
  {
    id: "m3",
    emoji: "🌍",
    unit: "Unit 6 · Environment",
    en: "Create a blue and green Earth to protect the environment!",
    zh: "用蓝豆和绿豆拼一颗保护环境的地球！",
    requiredColors: ["B", "G"],
    minBeads: 10,
    sayEn: "Let's protect the Earth together!"
  },
  {
    id: "m4",
    emoji: "🐰",
    unit: "Unit 1 · Hobbies and interests",
    en: "Make a cute white rabbit with pink ears!",
    zh: "拼一只粉红耳朵的可爱小白兔！",
    requiredColors: ["W", "K"],
    minBeads: 10,
    sayEn: "Making Perler beads is my favourite hobby!"
  },
  {
    id: "m5",
    emoji: "😊",
    unit: "Unit 8 · Feelings",
    en: "Draw a bright yellow happy face to cheer up your friend!",
    zh: "画一张明黄色的开心笑脸，鼓励你的好朋友振作起来！",
    requiredColors: ["Y"],
    minBeads: 8,
    sayEn: "Cheer up! I feel happy and relaxed!"
  },
  {
    id: "m6",
    emoji: "🌈",
    unit: "Bonus · Perler Bead Studio",
    en: "Make a colourful rainbow using at least 4 different colours!",
    zh: "用至少 4 种不同颜色拼一道彩虹！",
    requiredColors: [],
    minColors: 4,
    minBeads: 12,
    sayEn: "I am proud of my colourful bead art!"
  }
];
