// 3D 多层体素拼豆坐标与立体底稿工具（完全兼容 2D "r,c" 与 3D "r,c,y" 键名）

export const MAX_VOXEL_LAYERS = 16;

export function parseBeadKey(key) {
  if (typeof key !== "string") return null;
  const parts = key.split(",");
  if (parts.length < 2 || parts.length > 3) return null;
  const r = Number(parts[0]);
  const c = Number(parts[1]);
  const y = parts.length === 3 ? Number(parts[2]) : 0;
  if (!Number.isInteger(r) || !Number.isInteger(c) || !Number.isInteger(y)) return null;
  if (r < 0 || c < 0 || y < 0) return null;
  return { r, c, y };
}

export function makeBeadKey(r, c, y = 0) {
  return y > 0 ? `${r},${c},${y}` : `${r},${c}`;
}

export function getVoxelGridStats(grid) {
  let count = 0;
  let maxLayer = 0;
  if (!grid || typeof grid !== "object") {
    return { count: 0, maxLayer: 0, is3dStacked: false };
  }
  for (const [k, v] of Object.entries(grid)) {
    if (!v || v === ".") continue;
    const pos = parseBeadKey(k);
    if (!pos) continue;
    count++;
    if (pos.y > maxLayer) maxLayer = pos.y;
  }
  return { count, maxLayer, is3dStacked: maxLayer > 0 };
}

/**
 * 4 款内置 3D 多层立体拼豆虚影底稿（适合 9×9 / 12×12 居中展示，帮助孩子轻松搭出立体作品）
 */
function buildRainbowArchTemplate(size = 12) {
  const g = {};
  const midR = Math.floor(size / 2);
  const midC = Math.floor(size / 2);
  const colors = ["R", "O", "Y", "G", "B", "P"];
  const archOffsets = [
    [-3, 0],
    [-3, 1],
    [-2, 2],
    [-1, 3],
    [0, 3],
    [1, 3],
    [2, 2],
    [3, 1],
    [3, 0]
  ];
  archOffsets.forEach(([dc, y], idx) => {
    const col = colors[idx % colors.length];
    const c = midC + dc;
    if (c >= 0 && c < size) {
      g[makeBeadKey(midR, c, y)] = col;
      if (midR - 1 >= 0) g[makeBeadKey(midR - 1, c, y)] = col;
    }
  });
  // 两端白云底座
  [-4, -3, 3, 4].forEach((dc) => {
    const c = midC + dc;
    if (c >= 0 && c < size) {
      g[makeBeadKey(midR, c, 0)] = "W";
      if (midR - 1 >= 0) g[makeBeadKey(midR - 1, c, 0)] = "W";
    }
  });
  return g;
}

function buildStrawberryCakeTemplate(size = 12) {
  const g = {};
  const mid = Math.floor(size / 2);
  // 第 0-1 层：奶油蛋糕坯
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      if (Math.abs(dr) === 2 && Math.abs(dc) === 2) continue;
      const r = mid + dr;
      const c = mid + dc;
      g[makeBeadKey(r, c, 0)] = "Y";
      g[makeBeadKey(r, c, 1)] = "W";
    }
  }
  // 第 2 层：草莓糖霜
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      g[makeBeadKey(mid + dr, mid + dc, 2)] = "M";
    }
  }
  // 第 3-4 层：小蜡烛与火焰
  g[makeBeadKey(mid, mid, 3)] = "R";
  g[makeBeadKey(mid, mid, 4)] = "O";
  return g;
}

function buildMiniCastleTemplate(size = 12) {
  const g = {};
  const mid = Math.floor(size / 2);
  // 四角城塔（高 4 层）
  const corners = [
    [-2, -2],
    [-2, 2],
    [2, -2],
    [2, 2]
  ];
  corners.forEach(([dr, dc]) => {
    for (let y = 0; y <= 3; y++) {
      g[makeBeadKey(mid + dr, mid + dc, y)] = y === 3 ? "P" : "W";
    }
  });
  // 城墙（高 2 层，留正门）
  for (let d = -1; d <= 1; d++) {
    for (let y = 0; y <= 1; y++) {
      g[makeBeadKey(mid - 2, mid + d, y)] = "B";
      g[makeBeadKey(mid + d, mid - 2, y)] = "B";
      g[makeBeadKey(mid + d, mid + 2, y)] = "B";
      if (d !== 0 || y === 1) {
        g[makeBeadKey(mid + 2, mid + d, y)] = "B";
      }
    }
  }
  // 中央尖塔
  g[makeBeadKey(mid, mid, 0)] = "W";
  g[makeBeadKey(mid, mid, 1)] = "W";
  g[makeBeadKey(mid, mid, 2)] = "M";
  g[makeBeadKey(mid, mid, 3)] = "Y";
  return g;
}

function buildHeartTowerTemplate(size = 12) {
  const g = {};
  const midR = Math.floor(size / 2);
  const midC = Math.floor(size / 2);
  const rows = [
    [0],
    [-1, 0, 1],
    [-2, -1, 0, 1, 2],
    [-2, -1, 0, 1, 2],
    [-1, 1]
  ];
  rows.forEach((cols, y) => {
    cols.forEach((dc) => {
      g[makeBeadKey(midR, midC + dc, y)] = y >= 3 ? "M" : "R";
    });
  });
  return g;
}

export const VOXEL_3D_TEMPLATES = [
  { id: "cake", icon: "🎂", name: "3D 草莓蛋糕", build: buildStrawberryCakeTemplate },
  { id: "rainbow", icon: "🌈", name: "3D 彩虹桥", build: buildRainbowArchTemplate },
  { id: "castle", icon: "🏰", name: "3D 迷你城堡", build: buildMiniCastleTemplate },
  { id: "heart", icon: "💖", name: "3D 立体爱心", build: buildHeartTowerTemplate }
];
