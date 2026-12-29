// 纯浏览器端智能图片转拼豆底稿引擎
// 核心算法：主导色提取（消除灰边） + 边界洪水填充去背景 + BFS 杂色合并 + 缺色自动重映射 + 用豆清单统计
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

// 感知加权欧氏距离（比纯 RGB 距离更贴近人眼色差）
export function colorDistanceSq(a, b) {
  const rMean = (a.r + b.r) * 0.5;
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return (2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db;
}

const PALETTE_RGB_LIST = Object.entries(BEAD_PALETTE)
  .filter(([code, info]) => code !== "." && info)
  .map(([code, info]) => ({
    code,
    mard: info.mard || code,
    name: info.name,
    hex: info.hex,
    rgb: hexToRgb(info.hex)
  }));

export function findClosestBeadCode(r, g, b, excludedSet = new Set()) {
  const target = { r, g, b };
  let bestCode = "W";
  let bestDist = Infinity;
  for (const item of PALETTE_RGB_LIST) {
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
 * 主导色提取像素化：对每个格子统计量化后出现频次最高的非透明颜色，
 * 避免传统均值池化导致的边缘发灰发糊。
 */
export function pixelateImageData(imageData, size = 16, { excludedCodes = [] } = {}) {
  const { data, width, height } = imageData;
  const excludedSet = new Set(excludedCodes);
  const grid = {};
  const cellW = width / size;
  const cellH = height / size;

  for (let row = 0; row < size; row++) {
    const y0 = Math.floor(row * cellH);
    const y1 = Math.max(y0 + 1, Math.floor((row + 1) * cellH));
    for (let col = 0; col < size; col++) {
      const x0 = Math.floor(col * cellW);
      const x1 = Math.max(x0 + 1, Math.floor((col + 1) * cellW));

      const buckets = new Map();
      let opaqueCount = 0;
      let totalCount = 0;

      for (let y = y0; y < y1 && y < height; y++) {
        for (let x = x0; x < x1 && x < width; x++) {
          totalCount++;
          const idx = (y * width + x) * 4;
          const alpha = data[idx + 3];
          if (alpha < 110) continue;
          opaqueCount++;
          // 量化到 16 阶，高效聚合主导色
          const qr = data[idx] >> 4;
          const qg = data[idx + 1] >> 4;
          const qb = data[idx + 2] >> 4;
          const bKey = (qr << 8) | (qg << 4) | qb;
          const cur = buckets.get(bKey);
          if (cur) {
            cur.count++;
            cur.sr += data[idx];
            cur.sg += data[idx + 1];
            cur.sb += data[idx + 2];
          } else {
            buckets.set(bKey, { count: 1, sr: data[idx], sg: data[idx + 1], sb: data[idx + 2] });
          }
        }
      }

      if (opaqueCount === 0 || opaqueCount < totalCount * 0.25) continue;

      let dominant = null;
      for (const entry of buckets.values()) {
        if (!dominant || entry.count > dominant.count) dominant = entry;
      }
      if (!dominant) continue;

      const avgR = Math.round(dominant.sr / dominant.count);
      const avgG = Math.round(dominant.sg / dominant.count);
      const avgB = Math.round(dominant.sb / dominant.count);
      grid[`${row},${col}`] = findClosestBeadCode(avgR, avgG, avgB, excludedSet);
    }
  }
  return grid;
}

/**
 * 边界洪水填充自动去背景：
 * 检测四条边上出现最多的底色，从所有边界单元格做 BFS 剥离相连外部背景。
 */
export function removeBackgroundFloodFill(grid, size = 16) {
  const next = Object.assign({}, grid);
  const borderCounts = new Map();
  const borderCells = [];

  for (let i = 0; i < size; i++) {
    borderCells.push([0, i], [size - 1, i], [i, 0], [i, size - 1]);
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
  if (!bgCode || maxCount < Math.max(3, Math.floor(size * 0.3))) {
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
      const nr = cr + dr;
      const nc = cc + dc;
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
      const nKey = `${nr},${nc}`;
      if (!visited.has(nKey) && next[nKey] === bgCode) {
        visited.add(nKey);
        queue.push([nr, nc]);
      }
    }
  }

  // 安全保护：如果去背景导致误删几乎整张图（剩余不足 15%），则保留原图不清空
  const remainingCount = Object.keys(next).length;
  if (originalCount > 0 && remainingCount < Math.max(4, Math.floor(originalCount * 0.15))) {
    return Object.assign({}, grid);
  }
  return next;
}

/**
 * BFS 邻近杂色清理：
 * 把孤立的 1 颗杂色豆合并到周围出现次数最多且色差接近的邻居色，使图案更干净。
 */
export function mergeNoiseBeads(grid, size = 16, maxDistSq = 42000) {
  const next = Object.assign({}, grid);
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const key = `${r},${c}`;
      const code = grid[key];
      if (!code || !BEAD_PALETTE[code]) continue;

      let sameNeighbors = 0;
      const neighborCounts = new Map();
      for (const [dr, dc] of dirs) {
        const nCode = grid[`${r + dr},${c + dc}`];
        if (!nCode) continue;
        if (nCode === code) sameNeighbors++;
        else neighborCounts.set(nCode, (neighborCounts.get(nCode) || 0) + 1);
      }

      // 仅清理四邻域内完全孤立且被同色包围的杂点
      if (sameNeighbors === 0 && neighborCounts.size > 0) {
        let topCode = null;
        let topCnt = 0;
        for (const [nc, cnt] of neighborCounts.entries()) {
          if (cnt > topCnt) {
            topCnt = cnt;
            topCode = nc;
          }
        }
        if (topCode && topCnt >= 2) {
          const d = colorDistanceSq(hexToRgb(BEAD_PALETTE[code].hex), hexToRgb(BEAD_PALETTE[topCode].hex));
          if (d <= maxDistSq) {
            next[key] = topCode;
          }
        }
      }
    }
  }
  return next;
}

/**
 * 缺色一键排除与自动重映射：把被排除色号替换为当前最接近的可用色号
 */
export function excludeAndRemapColor(grid, excludedCode, allExcludedCodes = []) {
  const excludedSet = new Set([...allExcludedCodes, excludedCode]);
  const info = BEAD_PALETTE[excludedCode];
  if (!info) return Object.assign({}, grid);
  const rgb = hexToRgb(info.hex);
  const replacement = findClosestBeadCode(rgb.r, rgb.g, rgb.b, excludedSet);

  const next = Object.assign({}, grid);
  for (const [key, code] of Object.entries(next)) {
    if (code === excludedCode) {
      next[key] = replacement;
    }
  }
  return { grid: next, replacement };
}

/**
 * 统计拼豆用豆清单 (BOM)：按用量从多到少排列
 */
export function computeBeadBom(grid) {
  const counts = new Map();
  let total = 0;
  for (const code of Object.values(grid || {})) {
    if (!code || !BEAD_PALETTE[code]) continue;
    counts.set(code, (counts.get(code) || 0) + 1);
    total++;
  }
  const items = Array.from(counts.entries())
    .map(([code, count]) => {
      const info = BEAD_PALETTE[code];
      return {
        code,
        mard: info.mard || code,
        name: info.name,
        hex: info.hex,
        count
      };
    })
    .sort((a, b) => b.count - a.count);
  return { total, items };
}

/**
 * 将已加载的 Image 对象等比完整放入正方形画布（contain 不裁切主体）并转为拼豆底稿
 */
export function pixelateImageElement(img, size = 16, { autoRemoveBg = false, cleanNoise = true } = {}) {
  const canvas = document.createElement("canvas");
  const sampleSize = Math.min(320, Math.max(size * 10, 128));
  canvas.width = sampleSize;
  canvas.height = sampleSize;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 不可用");

  ctx.clearRect(0, 0, sampleSize, sampleSize);
  const scale = Math.min(sampleSize / img.width, sampleSize / img.height);
  const dw = Math.round(img.width * scale);
  const dh = Math.round(img.height * scale);
  const dx = Math.floor((sampleSize - dw) / 2);
  const dy = Math.floor((sampleSize - dh) / 2);
  ctx.drawImage(img, 0, 0, img.width, img.height, dx, dy, dw, dh);

  const imageData = ctx.getImageData(0, 0, sampleSize, sampleSize);
  let grid = pixelateImageData(imageData, size);
  if (autoRemoveBg) grid = removeBackgroundFloodFill(grid, size);
  if (cleanNoise) grid = mergeNoiseBeads(grid, size);
  return grid;
}

/**
 * 浏览器端读取 File 图片对象并转为指定尺寸的拼豆底稿（返回 grid + image 对象方便切换格数实时重算）
 */
export function convertImageFileToBeadGrid(file, size = 16, { autoRemoveBg = false, cleanNoise = true } = {}) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("图片格式不支持（如 HEIC 请先转为 JPG/PNG）"));
    };
    img.onload = () => {
      try {
        const grid = pixelateImageElement(img, size, { autoRemoveBg, cleanNoise });
        resolve({ grid, img, previewUrl: objectUrl });
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.src = objectUrl;
  });
}
