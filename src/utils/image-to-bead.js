// 高精度纯浏览器端「照片转拼豆底稿」引擎（深度参考开源项目 Zippland/perler-beads Apache-2.0 算法思路）
// 核心流程：主导色/均值像素化 (N×M 保持原图比例) → 真 BFS 连通区域色差合并 → 边界洪水去背景 → 缺色重映射 → MARD 清单
import { BEAD_PALETTE } from "../data/palette.js";

export function hexToRgb(hex) {
  const clean = String(hex || "#000000").replace("#", "");
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255
  };
}

// 欧氏 RGB 距离（与 Zippland/perler-beads 相似度阈值 0–80 刻度一致）
export function rgbDistance(a, b) {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

export function colorDistanceSq(a, b) {
  const rMean = (a.r + b.r) * 0.5;
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return (2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db;
}

// 扩充 36 色过渡 MARD 色号（专门补齐人物肤色、发色深浅棕、阴影灰、淡粉蓝等，让照片/卡通还原度质变！）
export const EXTENDED_MARD_COLORS = {
  "M_H2": { name: "纯白色", en: "Pure White", hex: "#FFFFFF", mard: "H2" },
  "M_H5": { name: "中灰色", en: "Medium Grey", hex: "#7A828C", mard: "H5" },
  "M_H6": { name: "深炭灰", en: "Dark Charcoal", hex: "#4B525C", mard: "H6" },
  "M_H8": { name: "纯黑色", en: "Jet Black", hex: "#141619", mard: "H8" },
  "M_G1": { name: "浅肤色", en: "Fair Skin", hex: "#FFE4D1", mard: "G1" },
  "M_G4": { name: "暖肤色", en: "Warm Skin", hex: "#F7C8A6", mard: "G4" },
  "M_G5": { name: "蜜糖肤", en: "Honey Skin", hex: "#E8A87C", mard: "G5" },
  "M_G8": { name: "浅棕褐", en: "Light Brown", hex: "#B87A4B", mard: "G8" },
  "M_G11": { name: "深咖啡", en: "Dark Coffee", hex: "#5C3A28", mard: "G11" },
  "M_G14": { name: "栗子棕", en: "Chestnut Brown", hex: "#6F4E37", mard: "G14" },
  "M_A1": { name: "淡米黄", en: "Pale Cream", hex: "#FFF9D6", mard: "A1" },
  "M_A3": { name: "鹅蛋黄", en: "Soft Yellow", hex: "#FFE875", mard: "A3" },
  "M_A8": { name: "向日葵黄", en: "Sunflower Yellow", hex: "#F5B700", mard: "A8" },
  "M_A9": { name: "南瓜橙", en: "Pumpkin Orange", hex: "#F97316", mard: "A9" },
  "M_A10": { name: "深橘红", en: "Deep Tangerine", hex: "#EA580C", mard: "A10" },
  "M_F3": { name: "西瓜红", en: "Watermelon Red", hex: "#F43F5E", mard: "F3" },
  "M_F6": { name: "正红色", en: "Classic Red", hex: "#DC2626", mard: "F6" },
  "M_F7": { name: "酒红色", en: "Wine Red", hex: "#991B1B", mard: "F7" },
  "M_F9": { name: "淡樱粉", en: "Soft Sakura", hex: "#FBCFE8", mard: "F9" },
  "M_F11": { name: "豆沙粉", en: "Dusty Rose", hex: "#D48C9E", mard: "F11" },
  "M_B1": { name: "嫩芽绿", en: "Sprout Green", hex: "#BBF7D0", mard: "B1" },
  "M_B3": { name: "苹果绿", en: "Apple Green", hex: "#4ADE80", mard: "B3" },
  "M_B7": { name: "森林绿", en: "Forest Green", hex: "#15803D", mard: "B7" },
  "M_B8": { name: "墨绿色", en: "Deep Pine", hex: "#14532D", mard: "B8" },
  "M_B10": { name: "橄榄绿", en: "Olive Green", hex: "#65A30D", mard: "B10" },
  "M_C1": { name: "淡天蓝", en: "Pale Sky", hex: "#E0F2FE", mard: "C1" },
  "M_C4": { name: "晴空蓝", en: "Clear Blue", hex: "#38BDF8", mard: "C4" },
  "M_C8": { name: "海蓝", en: "Ocean Blue", hex: "#0284C7", mard: "C8" },
  "M_D1": { name: "浅丁香蓝", en: "Periwinkle", hex: "#C7D2FE", mard: "D1" },
  "M_D5": { name: "牛仔蓝", en: "Denim Blue", hex: "#3B82F6", mard: "D5" },
  "M_D9": { name: "藏青蓝", en: "Navy Blue", hex: "#1E3A8A", mard: "D9" },
  "M_D10": { name: "午夜蓝", en: "Midnight Blue", hex: "#172554", mard: "D10" },
  "M_E1": { name: "淡紫雾", en: "Lilac Mist", hex: "#EDE9FE", mard: "E1" },
  "M_E3": { name: "紫罗兰", en: "Violet", hex: "#A855F7", mard: "E3" },
  "M_E6": { name: "梅子紫", en: "Plum Purple", hex: "#6B21A8", mard: "E6" },
  "M_E9": { name: "深茄紫", en: "Eggplant", hex: "#3B0764", mard: "E9" }
};

export const FULL_PHOTO_PALETTE = Object.assign({}, BEAD_PALETTE, EXTENDED_MARD_COLORS);

export function getBeadInfo(code) {
  return FULL_PHOTO_PALETTE[code] || null;
}

const STUDIO_RGB_LIST = Object.entries(BEAD_PALETTE)
  .filter(([code, info]) => code !== "." && info)
  .map(([code, info]) => ({ code, rgb: hexToRgb(info.hex), info }));

const PHOTO_RGB_LIST = Object.entries(FULL_PHOTO_PALETTE)
  .filter(([code, info]) => code !== "." && info)
  .map(([code, info]) => ({ code, rgb: hexToRgb(info.hex), info }));

export function findClosestBeadCode(r, g, b, excludedSet = new Set(), useFullPalette = false) {
  const target = { r, g, b };
  const list = useFullPalette ? PHOTO_RGB_LIST : STUDIO_RGB_LIST;
  let bestCode = "W";
  let bestDist = Infinity;
  for (const item of list) {
    if (excludedSet.has(item.code)) continue;
    const dist = colorDistanceSq(target, item.rgb);
    if (dist < bestDist) {
      bestDist = dist;
      bestCode = item.code;
    }
  }
  return bestCode;
}

/**
 * 像素化核心：支持 N×M 非正方形比例 + 双模式（"dominant" 卡通主导色 / "average" 写实均值）
 */
export function pixelateImageData(
  imageData,
  cols = 16,
  options = {}
) {
  const {
    rows = cols,
    mode = "dominant",
    excludedCodes = [],
    useFullPalette = false
  } = options;
  const { data, width, height } = imageData;
  const excludedSet = new Set(excludedCodes);
  const grid = {};
  const cellW = width / cols;
  const cellH = height / rows;

  for (let row = 0; row < rows; row++) {
    const y0 = Math.floor(row * cellH);
    const y1 = Math.max(y0 + 1, Math.floor((row + 1) * cellH));
    for (let col = 0; col < cols; col++) {
      const x0 = Math.floor(col * cellW);
      const x1 = Math.max(x0 + 1, Math.floor((col + 1) * cellW));

      let opaqueCount = 0;
      let totalCount = 0;
      let sumR = 0, sumG = 0, sumB = 0;
      const buckets = mode === "dominant" ? new Map() : null;

      for (let y = y0; y < y1 && y < height; y++) {
        for (let x = x0; x < x1 && x < width; x++) {
          totalCount++;
          const idx = (y * width + x) * 4;
          if (data[idx + 3] < 110) continue;
          opaqueCount++;
          const r = data[idx], g = data[idx + 1], b = data[idx + 2];
          if (mode === "dominant") {
            const bKey = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
            const cur = buckets.get(bKey);
            if (cur) {
              cur.count++; cur.sr += r; cur.sg += g; cur.sb += b;
            } else {
              buckets.set(bKey, { count: 1, sr: r, sg: g, sb: b });
            }
          } else {
            sumR += r; sumG += g; sumB += b;
          }
        }
      }

      if (opaqueCount === 0 || opaqueCount < totalCount * 0.25) continue;

      let avgR, avgG, avgB;
      if (mode === "dominant") {
        let dominant = null;
        for (const entry of buckets.values()) {
          if (!dominant || entry.count > dominant.count) dominant = entry;
        }
        if (!dominant) continue;
        avgR = Math.round(dominant.sr / dominant.count);
        avgG = Math.round(dominant.sg / dominant.count);
        avgB = Math.round(dominant.sb / dominant.count);
      } else {
        avgR = Math.round(sumR / opaqueCount);
        avgG = Math.round(sumG / opaqueCount);
        avgB = Math.round(sumB / opaqueCount);
      }

      grid[`${row},${col}`] = findClosestBeadCode(avgR, avgG, avgB, excludedSet, useFullPalette);
    }
  }
  return grid;
}

/**
 * 真 · BFS 连通区域颜色合并（对标 Zippland/perler-beads 核心算法）：
 * 从每个未访问格出发，把四邻域中 RGB 距离 < similarityThreshold 的相邻格聚合为同一区域，
 * 将整个区域统一为区域内出现次数最多的主色号，彻底消除杂色噪点！
 */
export function mergeSimilarRegionsBFS(grid, cols, rows = cols, similarityThreshold = 30) {
  if (similarityThreshold <= 0) return Object.assign({}, grid);
  const next = Object.assign({}, grid);
  const visited = new Set();
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];

  const rgbCache = new Map();
  const getRgb = (code) => {
    if (!rgbCache.has(code)) {
      const info = getBeadInfo(code);
      rgbCache.set(code, info ? hexToRgb(info.hex) : null);
    }
    return rgbCache.get(code);
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const startKey = `${r},${c}`;
      if (visited.has(startKey) || !grid[startKey]) continue;
      const startRgb = getRgb(grid[startKey]);
      if (!startRgb) continue;

      const region = [];
      const colorCounts = new Map();
      const queue = [[r, c]];
      visited.add(startKey);

      while (queue.length > 0) {
        const [cr, cc] = queue.shift();
        const k = `${cr},${cc}`;
        const code = grid[k];
        region.push(k);
        colorCounts.set(code, (colorCounts.get(code) || 0) + 1);

        for (const [dr, dc] of dirs) {
          const nr = cr + dr, nc = cc + dc;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
          const nk = `${nr},${nc}`;
          if (visited.has(nk) || !grid[nk]) continue;
          const nRgb = getRgb(grid[nk]);
          if (nRgb && rgbDistance(startRgb, nRgb) <= similarityThreshold) {
            visited.add(nk);
            queue.push([nr, nc]);
          }
        }
      }

      if (region.length > 1) {
        let dominantCode = grid[startKey];
        let maxCnt = 0;
        for (const [code, cnt] of colorCounts.entries()) {
          if (cnt > maxCnt) {
            maxCnt = cnt;
            dominantCode = code;
          }
        }
        for (const k of region) {
          next[k] = dominantCode;
        }
      }
    }
  }
  return next;
}

/**
 * 边界洪水填充自动去背景（支持 N×M + 防误删保护）
 */
export function removeBackgroundFloodFill(grid, cols = 16, rows = cols) {
  const next = Object.assign({}, grid);
  const borderCounts = new Map();
  const borderCells = [];

  for (let c = 0; c < cols; c++) {
    borderCells.push([0, c], [rows - 1, c]);
  }
  for (let r = 1; r < rows - 1; r++) {
    borderCells.push([r, 0], [r, cols - 1]);
  }

  for (const [r, c] of borderCells) {
    const code = next[`${r},${c}`];
    if (code) borderCounts.set(code, (borderCounts.get(code) || 0) + 1);
  }

  let bgCode = null;
  let maxCount = 0;
  for (const [code, cnt] of borderCounts.entries()) {
    if (cnt > maxCount) {
      maxCount = cnt;
      bgCode = code;
    }
  }
  if (!bgCode || maxCount < Math.max(3, Math.floor((cols + rows) * 0.2))) {
    return next;
  }

  const originalCount = Object.keys(next).length;
  const visited = new Set();
  const queue = [];
  for (const [r, c] of borderCells) {
    const key = `${r},${c}`;
    if (!visited.has(key) && next[key] === bgCode) {
      visited.add(key);
      queue.push([r, c]);
    }
  }

  while (queue.length > 0) {
    const [cr, cc] = queue.shift();
    delete next[`${cr},${cc}`];
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const [dr, dc] of dirs) {
      const nr = cr + dr, nc = cc + dc;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      const nKey = `${nr},${nc}`;
      if (!visited.has(nKey) && next[nKey] === bgCode) {
        visited.add(nKey);
        queue.push([nr, nc]);
      }
    }
  }

  const remainingCount = Object.keys(next).length;
  if (originalCount > 0 && remainingCount < Math.max(4, Math.floor(originalCount * 0.12))) {
    return Object.assign({}, grid);
  }
  return next;
}

// 兼容旧单点清理导出
export function mergeNoiseBeads(grid, size = 16) {
  return mergeSimilarRegionsBFS(grid, size, size, 32);
}

/**
 * 缺色一键排除与自动重映射
 */
export function excludeAndRemapColor(grid, excludedCode, allExcludedCodes = [], useFullPalette = false) {
  const excludedSet = new Set([...allExcludedCodes, excludedCode]);
  const info = getBeadInfo(excludedCode);
  if (!info) return { grid: Object.assign({}, grid), replacement: excludedCode };
  const rgb = hexToRgb(info.hex);
  const replacement = findClosestBeadCode(rgb.r, rgb.g, rgb.b, excludedSet, useFullPalette);

  const next = Object.assign({}, grid);
  for (const [key, code] of Object.entries(next)) {
    if (code === excludedCode) {
      next[key] = replacement;
    }
  }
  return { grid: next, replacement };
}

/**
 * 统计拼豆用豆清单 (BOM)：支持 36 色及 72 色扩展 MARD 色号
 */
export function computeBeadBom(grid) {
  const counts = new Map();
  let total = 0;
  for (const code of Object.values(grid || {})) {
    const info = getBeadInfo(code);
    if (!code || !info) continue;
    counts.set(code, (counts.get(code) || 0) + 1);
    total++;
  }
  const items = Array.from(counts.entries())
    .map(([code, count]) => {
      const info = getBeadInfo(code);
      return {
        code,
        mard: info.mard || code,
        name: info.name,
        en: info.en || "",
        hex: info.hex,
        count
      };
    })
    .sort((a, b) => b.count - a.count);
  return { total, items };
}

/**
 * 将已加载的 Image 对象按真实宽高比 N×M 生成高精度拼豆底稿
 */
export function pixelateImagePro(
  img,
  {
    granularity = 36,
    mode = "dominant",
    similarity = 28,
    autoRemoveBg = true,
    excludedCodes = [],
    useFullPalette = true
  } = {}
) {
  const aspect = img.width / Math.max(1, img.height);
  let cols, rows;
  if (aspect >= 1) {
    cols = granularity;
    rows = Math.max(8, Math.round(granularity / aspect));
  } else {
    rows = granularity;
    cols = Math.max(8, Math.round(granularity * aspect));
  }

  const scale = Math.max(6, Math.min(12, Math.floor(360 / Math.max(cols, rows))));
  const canvas = document.createElement("canvas");
  canvas.width = cols * scale;
  canvas.height = rows * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 不可用");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let grid = pixelateImageData(imageData, cols, { rows, mode, excludedCodes, useFullPalette });
  if (similarity > 0) {
    grid = mergeSimilarRegionsBFS(grid, cols, rows, similarity);
  }
  if (autoRemoveBg) {
    grid = removeBackgroundFloodFill(grid, cols, rows);
  }
  return { grid, cols, rows };
}

// 兼容自由画板正方形导入
export function pixelateImageElement(img, size = 16, { autoRemoveBg = false, cleanNoise = true } = {}) {
  const { grid } = pixelateImagePro(img, {
    granularity: size,
    mode: "dominant",
    similarity: cleanNoise ? 28 : 0,
    autoRemoveBg,
    useFullPalette: false
  });
  return grid;
}

export function loadImageFile(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("图片格式不支持（请使用 JPG / PNG / WebP）"));
    };
    img.onload = () => resolve({ img, previewUrl: objectUrl });
    img.src = objectUrl;
  });
}

export async function convertImageFileToBeadGrid(file, size = 16, opts = {}) {
  const { img, previewUrl } = await loadImageFile(file);
  const grid = pixelateImageElement(img, size, opts);
  return { grid, img, previewUrl };
}
