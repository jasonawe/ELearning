import { playSfx } from "../services/audio.js";
import { showToast } from "./dom.js";

export function isFullscreen() {
  if (typeof document === "undefined") return false;
  return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
}

export async function toggleFullscreen() {
  if (typeof document === "undefined") return false;
  try {
    if (!isFullscreen()) {
      const el = document.documentElement;
      if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen();
      } else {
        showToast("当前浏览器不支持一键全屏，可按 F11 或 Ctrl+Cmd+F 切换全屏");
        return false;
      }
      playSfx("pop");
      return true;
    } else {
      if (document.exitFullscreen) {
        await document.exitFullscreen();
      } else if (document.webkitExitFullscreen) {
        await document.webkitExitFullscreen();
      }
      playSfx("pop");
      return false;
    }
  } catch {
    showToast("全屏切换被浏览器拦截，请点击页面后再试或按 F11");
    return isFullscreen();
  }
}

export function renderFullscreenButtonHtml(extraClass = "btn btn-ghost btn-sm", id = "") {
  const fs = isFullscreen();
  const idAttr = id ? ` id="${id}"` : "";
  return `<button type="button" class="${extraClass}"${idAttr} data-fullscreen-toggle="1" title="${fs ? "退出全屏（Esc）" : "切换浏览器全屏显示"}">${fs ? "🗗 退出全屏" : "⛶ 全屏"}</button>`;
}

export function syncAllFullscreenButtons() {
  if (typeof document === "undefined") return;
  const fs = isFullscreen();
  document.querySelectorAll("[data-fullscreen-toggle]").forEach((btn) => {
    const ico = btn.querySelector(".nav-ico");
    const lbl = btn.querySelector(".nav-lbl");
    if (ico && lbl) {
      ico.textContent = fs ? "🗗" : "⛶";
      lbl.textContent = fs ? "退出全屏" : "全屏";
    } else {
      btn.textContent = fs ? "🗗 退出全屏" : "⛶ 全屏";
    }
    btn.title = fs ? "退出全屏（Esc）" : "切换浏览器全屏显示";
  });
}

let initialized = false;

export function initFullscreenListener() {
  if (initialized || typeof document === "undefined") return;
  initialized = true;

  document.addEventListener("click", (e) => {
    const btn = e.target.closest?.("[data-fullscreen-toggle]");
    if (!btn) return;
    e.stopPropagation();
    toggleFullscreen();
  });

  document.addEventListener("fullscreenchange", syncAllFullscreenButtons);
  document.addEventListener("webkitfullscreenchange", syncAllFullscreenButtons);
  syncAllFullscreenButtons();
}
