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
    "name": "实体拼豆自由创作 30 分钟",
    "desc": "周末专属手作时光，妈妈不催作业！",
    "costIroned": 1,
    "costRare": 0
  },
  {
    "id": "p2",
    "icon": "🧋",
    "name": "自选一杯奶茶 / 草莓小甜品",
    "desc": "完成 2 枚 3D 挂件即可兑换甜蜜奖励",
    "costIroned": 2,
    "costRare": 2
  },
  {
    "id": "p3",
    "icon": "🫧",
    "name": "1 包马卡龙 / 珠光新色号拼豆",
    "desc": "线上下单或逛文具店挑选心仪新色豆",
    "costIroned": 3,
    "costRare": 4
  },
  {
    "id": "p4",
    "icon": "🎀",
    "name": "可爱手账贴纸 / 文具盲袋",
    "desc": "消灭错题攒满 5 颗稀有闪豆即可领！",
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

export const BEAD_COLORS = [
  "#FF5C77", "#FF9F43", "#F5B700", "#2ECC71",
  "#1ABC9C", "#4D96FF", "#9B6BFF", "#FF6B9D"
];

export const DAILY_GOAL = 15;
export const REVIEW_DAYS = [1, 3, 7, 15];
