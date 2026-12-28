import { BEAD_PALETTE } from "../data/palette.js";
import { BEAD_PATTERNS } from "../data/patterns.js";

export function applyBeadStroke(grid, { r, c, size = 9, color, mirror = false }) {
  const next = Object.assign({}, grid);
  const paint = (row, col) => {
    if (row < 0 || row >= size || col < 0 || col >= size) return;
    const key = `${row},${col}`;
    if (color === ".") {
      delete next[key];
    } else {
      next[key] = color;
    }
  };
  paint(r, c);
  if (mirror) {
    paint(r, size - 1 - c);
  }
  return next;
}

export function floodFillGrid(grid, { r, c, size = 9, color }) {
  if (r < 0 || r >= size || c < 0 || c >= size) return Object.assign({}, grid);
  const startKey = `${r},${c}`;
  const targetColor = grid[startKey] || ".";
  if (targetColor === color) return Object.assign({}, grid);

  const next = Object.assign({}, grid);
  const visited = new Set();
  const queue = [[r, c]];

  while (queue.length > 0) {
    const [cr, cc] = queue.shift();
    const key = `${cr},${cc}`;
    if (visited.has(key)) continue;
    visited.add(key);

    const cur = next[key] || ".";
    if (cur !== targetColor) continue;

    if (color === ".") {
      delete next[key];
    } else {
      next[key] = color;
    }

    if (cr > 0) queue.push([cr - 1, cc]);
    if (cr < size - 1) queue.push([cr + 1, cc]);
    if (cc > 0) queue.push([cr, cc - 1]);
    if (cc < size - 1) queue.push([cr, cc + 1]);
  }
  return next;
}

export function importPatternToGrid(patternId, targetSize = 9) {
  const pat = BEAD_PATTERNS[patternId];
  if (!pat) return {};
  const offset = Math.floor((targetSize - pat.grid.length) / 2);
  const grid = {};
  pat.grid.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      const code = row[c];
      if (code !== ".") {
        const nr = r + offset;
        const nc = c + offset;
        if (nr >= 0 && nr < targetSize && nc >= 0 && nc < targetSize) {
          grid[`${nr},${nc}`] = code;
        }
      }
    }
  });
  return grid;
}

export function createHistory(initialGrid = {}, maxSteps = 40) {
  let stack = [Object.assign({}, initialGrid)];
  let index = 0;

  return {
    push(grid) {
      stack = stack.slice(0, index + 1);
      stack.push(Object.assign({}, grid));
      if (stack.length > maxSteps) {
        stack.shift();
      } else {
        index++;
      }
      return this.current();
    },
    undo() {
      if (index > 0) index--;
      return this.current();
    },
    redo() {
      if (index < stack.length - 1) index++;
      return this.current();
    },
    reset(grid = {}) {
      stack = [Object.assign({}, grid)];
      index = 0;
      return this.current();
    },
    canUndo: () => index > 0,
    canRedo: () => index < stack.length - 1,
    current: () => Object.assign({}, stack[index])
  };
}

export function exportBeadCardPng({ grid, size = 9, title = "我的拼豆作品", charm = "🎀", nightGlow = false }) {
  const canvas = document.createElement("canvas");
  const w = 720;
  const h = 840;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // 背景渐变
  const grad = ctx.createLinearGradient(0, 0, w, h);
  if (nightGlow) {
    grad.addColorStop(0, "#12152E");
    grad.addColorStop(1, "#2A1F4D");
  } else {
    grad.addColorStop(0, "#FFF3F8");
    grad.addColorStop(0.5, "#FFF9EE");
    grad.addColorStop(1, "#EEF6FF");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 卡片底框
  ctx.fillStyle = nightGlow ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.88)";
  ctx.beginPath();
  ctx.roundRect(48, 48, w - 96, h - 96, 36);
  ctx.fill();

  // 顶部标题与挂扣
  ctx.textAlign = "center";
  ctx.font = "bold 36px system-ui, -apple-system, sans-serif";
  ctx.fillStyle = nightGlow ? "#FFE8F2" : "#2D2A32";
  ctx.fillText(`${charm} ${title}`, w / 2, 118);

  // 绘制拼豆网格
  const boardPx = 520;
  const startX = (w - boardPx) / 2;
  const startY = 160;
  const cell = boardPx / size;
  const radius = cell * 0.44;

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const code = grid[`${r},${c}`];
      const info = code ? BEAD_PALETTE[code] : null;
      const cx = startX + c * cell + cell / 2;
      const cy = startY + r * cell + cell / 2;
      if (info) {
        if (nightGlow) {
          ctx.shadowColor = info.hex;
          ctx.shadowBlur = 14;
        } else {
          ctx.shadowColor = "rgba(45,42,50,0.16)";
          ctx.shadowBlur = 6;
          ctx.shadowOffsetY = 3;
        }
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fillStyle = info.hex;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;

        // 立体高光与豆孔
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 0.34, 0, Math.PI * 2);
        ctx.fillStyle = nightGlow ? "rgba(255,255,255,0.28)" : "rgba(255,253,247,0.72)";
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(cx, cy, 3, 0, Math.PI * 2);
        ctx.fillStyle = nightGlow ? "rgba(255,255,255,0.12)" : "rgba(180,170,190,0.28)";
        ctx.fill();
      }
    }
  }

  // 底部落款
  ctx.font = "600 22px system-ui, -apple-system, sans-serif";
  ctx.fillStyle = nightGlow ? "#B8C4F0" : "#8D7B99";
  ctx.fillText(`拼豆英语工坊 · ${size}×${size} 像素纪念卡 · ${new Date().toLocaleDateString()}`, w / 2, 745);

  const dataUrl = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = `${title.replace(/\s+/g, "_")}.png`;
  a.click();
  return dataUrl;
}
