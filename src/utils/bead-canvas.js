import { BEAD_PALETTE } from "../data/palette.js";
import { BEAD_PATTERNS } from "../data/patterns.js";
import { getBeadInfo } from "./image-to-bead.js";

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

  // 底部双语英语夸夸印章与落款
  const usedColors = Array.from(
    new Set(
      Object.values(grid || {})
        .map((c) => BEAD_PALETTE[c]?.en)
        .filter(Boolean)
    )
  ).slice(0, 3);
  const beadCount = Object.keys(grid || {}).length;
  ctx.font = "bold 22px system-ui, -apple-system, sans-serif";
  ctx.fillStyle = nightGlow ? "#FFD93D" : "#BE185D";
  ctx.fillText(`✨ Wonderful! I am proud of my ${beadCount}-bead art!`, w / 2, 728);

  ctx.font = "600 18px system-ui, -apple-system, sans-serif";
  ctx.fillStyle = nightGlow ? "#B8C4F0" : "#8D7B99";
  const colorSub = usedColors.length ? `Colours: ${usedColors.join(", ")} · ` : "";
  ctx.fillText(`${colorSub}${size}×${size} · ${new Date().toLocaleDateString()}`, w / 2, 762);

  const dataUrl = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = `${title.replace(/\s+/g, "_")}.png`;
  a.click();
  return dataUrl;
}


function isDarkHex(hex) {
  const clean = String(hex || "#000000").replace("#", "");
  const num = parseInt(clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return r * 0.299 + g * 0.587 + b * 0.114 < 145;
}

/**
 * 导出「带 MARD 色号坐标与实体用豆清单」的高清打印图纸 PNG（支持正方形与 N×M 任意比例）
 */
export function exportBeadBlueprintPng({ grid, size = 16, cols = size, rows = size, title = "拼豆实体图纸", bom }) {
  const items = bom?.items || [];
  const total = bom?.total || 0;
  const maxDim = Math.max(cols, rows);
  const bomCols = maxDim >= 32 ? 5 : 4;
  const bomRows = Math.max(1, Math.ceil(items.length / bomCols));
  const cellPx = maxDim >= 42 ? 26 : maxDim >= 30 ? 30 : maxDim >= 20 ? 34 : 44;
  const padLeft = 56;
  const padTop = 96;
  const boardW = cols * cellPx;
  const boardH = rows * cellPx;
  const w = Math.max(820, boardW + padLeft * 2);
  const bomTop = padTop + boardH + 48;
  const h = bomTop + 66 + bomRows * 38 + 40;

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = "#1E1B4B";
  ctx.font = "bold 26px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`📐 ${title}（${cols}×${rows} · 共 ${total} 颗豆 · MARD 色号）`, w / 2, 48);

  const startX = Math.floor((w - boardW) / 2);
  const startY = padTop;

  ctx.font = "bold 12px system-ui, sans-serif";
  ctx.fillStyle = "#64748B";
  for (let c = 0; c < cols; c++) {
    ctx.textAlign = "center";
    ctx.fillText(String(c + 1), startX + c * cellPx + cellPx / 2, startY - 10);
  }
  for (let r = 0; r < rows; r++) {
    ctx.textAlign = "right";
    ctx.fillText(String(r + 1), startX - 10, startY + r * cellPx + cellPx / 2 + 4);
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = startX + c * cellPx;
      const y = startY + r * cellPx;
      const code = grid[`${r},${c}`];
      const info = code ? getBeadInfo(code) : null;

      ctx.fillStyle = info ? info.hex : "#F8FAFC";
      ctx.fillRect(x, y, cellPx, cellPx);

      ctx.strokeStyle = "#CBD5E1";
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, cellPx, cellPx);

      if (info) {
        ctx.fillStyle = isDarkHex(info.hex) ? "#FFFFFF" : "#1E293B";
        ctx.font = `bold ${cellPx <= 28 ? 9 : 11}px system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(info.mard || code, x + cellPx / 2, y + cellPx / 2);
      }
    }
  }

  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 2;
  for (let c = 0; c <= cols; c += 5) {
    ctx.beginPath();
    ctx.moveTo(startX + c * cellPx, startY);
    ctx.lineTo(startX + c * cellPx, startY + boardH);
    ctx.stroke();
  }
  for (let r = 0; r <= rows; r += 5) {
    ctx.beginPath();
    ctx.moveTo(startX, startY + r * cellPx);
    ctx.lineTo(startX + boardW, startY + r * cellPx);
    ctx.stroke();
  }
  ctx.strokeRect(startX, startY, boardW, boardH);

  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillStyle = "#1E1B4B";
  ctx.font = "bold 19px system-ui, sans-serif";
  ctx.fillText(`🧾 实体拼豆用豆清单（共 ${items.length} 种 MARD 色号 · 总计 ${total} 颗）`, 40, bomTop);

  const colW = (w - 80) / bomCols;
  items.forEach((item, idx) => {
    const col = idx % bomCols;
    const row = Math.floor(idx / bomCols);
    const ix = 40 + col * colW;
    const iy = bomTop + 34 + row * 36;

    ctx.beginPath();
    ctx.arc(ix + 10, iy - 5, 9, 0, Math.PI * 2);
    ctx.fillStyle = item.hex;
    ctx.fill();
    ctx.strokeStyle = "#94A3B8";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = "#1E293B";
    ctx.font = "bold 13px system-ui, sans-serif";
    ctx.fillText(`${item.mard} ${item.name} × ${item.count}`, ix + 24, iy);
  });

  const dataUrl = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = `${title.replace(/\s+/g, "_")}_MARD图纸.png`;
  a.click();
  return dataUrl;
}
