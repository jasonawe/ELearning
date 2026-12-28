import { BEAD_PATTERNS } from "../data/patterns.js";

export function todayStr(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function getPatternRequiredCells(patternId) {
  const pattern = BEAD_PATTERNS[patternId];
  const cells = [];
  if (!pattern) return cells;
  pattern.grid.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      if (row[c] !== ".") {
        cells.push({ r, c, key: `${r},${c}`, code: row[c] });
      }
    }
  });
  return cells;
}
