// DOM 与文本高亮、Toast、弹窗基础工具
import { createScope } from "./lifecycle.js";

let activeModalScope = null;

export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function showToast(msg) {
  if (typeof document === "undefined") return;
  const container = document.getElementById("toast-container");
  if (!container) return;
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => el.remove(), 2200);
}

// 在单词中荧光高亮重点字母组合（自然拼读 / 易错拼写点）
export function renderHighlightedWord(word, highlight) {
  if (!highlight) return escapeHtml(word);
  if (highlight.includes("_") && highlight.length === 3) {
    const first = highlight[0];
    const last = highlight[2];
    const regex = new RegExp(`(${first})([a-zA-Z])(${last})`, "i");
    if (regex.test(word)) {
      return escapeHtml(word).replace(
        regex,
        `<span class="hl-letter">$1</span>$2<span class="hl-letter">$3</span>`
      );
    }
  }
  const idx = word.toLowerCase().indexOf(highlight.toLowerCase());
  if (idx === -1) return escapeHtml(word);
  const before = escapeHtml(word.slice(0, idx));
  const match = escapeHtml(word.slice(idx, idx + highlight.length));
  const after = escapeHtml(word.slice(idx + highlight.length));
  return `${before}<span class="hl-letter">${match}</span>${after}`;
}

// 在例句中高亮当前单词/词组
export function renderHighlightedExample(example, word) {
  const safeEx = escapeHtml(example);
  const safeWord = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(${safeWord}s?|${safeWord.split(" ")[0]})`, "i");
  return safeEx.replace(regex, `<span class="example-hl">$1</span>`);
}

export function openModal(title, bodyHtml) {
  if (activeModalScope) {
    activeModalScope.dispose();
  }
  activeModalScope = createScope();
  document.getElementById("modal-title").textContent = title;
  document.getElementById("modal-body").innerHTML = bodyHtml;
  document.getElementById("modal-overlay").classList.remove("hidden");
  return activeModalScope;
}

export function closeModal() {
  if (activeModalScope) {
    activeModalScope.dispose();
    activeModalScope = null;
  }
  document.getElementById("modal-overlay").classList.add("hidden");
}

export function bindModalCloseEvents() {
  document.getElementById("modal-close")?.addEventListener("click", closeModal);
  document.getElementById("modal-overlay")?.addEventListener("click", (e) => {
    if (e.target.id === "modal-overlay") closeModal();
  });
}

// 3D 拼豆传送门柔雾过场动效（首页 ⇄ 单元岛双向传送）
let teleportTimer = null;
export function playTeleportTransition(label, onSwitch) {
  if (teleportTimer) {
    clearTimeout(teleportTimer);
    teleportTimer = null;
  }
  let el = document.getElementById("bead-teleport-veil");
  if (!el) {
    el = document.createElement("div");
    el.id = "bead-teleport-veil";
    el.className = "bead-teleport-veil";
    el.innerHTML = `<div class="bead-teleport-ring"><span class="bt-icon">🌀</span><span class="bt-text"></span></div>`;
    document.body.appendChild(el);
  }
  const textEl = el.querySelector(".bt-text");
  if (textEl) textEl.textContent = label || "正在传送…";
  el.classList.remove("is-leaving");
  el.classList.add("is-active");

  teleportTimer = setTimeout(() => {
    if (typeof onSwitch === "function") onSwitch();
    el.classList.add("is-leaving");
    teleportTimer = setTimeout(() => {
      el.classList.remove("is-active", "is-leaving");
      teleportTimer = null;
    }, 260);
  }, 220);
}
