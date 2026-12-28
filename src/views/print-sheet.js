import { store } from "../store/index.js";
import { getCurrentBook } from "../store/selectors.js";
import { escapeHtml } from "../utils/dom.js";

export function printUnitSheet(unit) {
  const book = getCurrentBook(store.getState());
  const sheet = document.getElementById("print-sheet");
  const rows = unit.words
    .map(
      (w, i) => `
      <div class="print-row">
        <span>${i + 1}. ${escapeHtml(w.zh)}（${escapeHtml(w.pos)}）</span>
        <span style="color:#999;">________________</span>
      </div>
    `
    )
    .join("");

  sheet.innerHTML = `
    <h2>${escapeHtml(book.name)} · ${unit.number} ${escapeHtml(unit.title)} 单词默写纸</h2>
    <div class="print-meta">姓名：____________ &nbsp;&nbsp; 日期：____________ &nbsp;&nbsp; 得分：______ / ${unit.words.length}</div>
    <div class="print-grid">${rows}</div>
  `;
  window.print();
}
