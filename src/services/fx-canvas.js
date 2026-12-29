import { BEAD_COLORS } from "../data/progression.js";

const MORANDI_BEAD_COLORS = [
  "#D995AA", // 干枯玫瑰豆
  "#8BB0D2", // 雾霾蓝豆
  "#82C2A8", // 鼠尾草绿豆
  "#E2B37D", // 暖麦金豆
  "#ACA0D0", // 香芋奶紫豆
  "#E0A594", // 杏仁桃豆
  "#F0D58C"  // 奶油黄豆
];

let fxCanvas = null;
let fxCtx = null;
let fxParticles = [];
let fxAnimating = false;
let initialized = false;

function resizeFxCanvas() {
  if (!fxCanvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  fxCanvas.width = Math.floor(window.innerWidth * dpr);
  fxCanvas.height = Math.floor(window.innerHeight * dpr);
  fxCanvas.style.width = `${window.innerWidth}px`;
  fxCanvas.style.height = `${window.innerHeight}px`;
  if (fxCtx) fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function draw3dHollowBead(ctx, p) {
  const r = p.r;
  const holeR = r * 0.36;
  const squash = Math.max(0.36, Math.abs(Math.cos(p.tilt)));
  const thickness = r * 0.55 * (1 - squash * 0.55);

  ctx.save();
  ctx.globalAlpha = Math.max(0, p.alpha);
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);

  // 1. 拼豆 3D 圆柱侧壁厚度（底部暗面）
  ctx.save();
  ctx.translate(0, thickness);
  ctx.scale(1, squash);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.arc(0, 0, holeR, 0, Math.PI * 2, true);
  ctx.fillStyle = p.sideColor;
  ctx.fill("evenodd");
  ctx.restore();

  // 2. 拼豆顶面（带真实穿透中空孔洞）
  ctx.save();
  ctx.scale(1, squash);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.arc(0, 0, holeR, 0, Math.PI * 2, true);
  ctx.fillStyle = p.color;
  ctx.fill("evenodd");

  // 3. 拼豆中空孔洞内壁柔和阴影环
  ctx.beginPath();
  ctx.arc(0, 0, holeR + 0.6, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(45, 36, 56, 0.24)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // 4. 拼豆顶面弧形清漆高光
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, -Math.PI * 0.85, -Math.PI * 0.25);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.68)";
  ctx.lineWidth = Math.max(1.2, r * 0.18);
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function darkenHex(hex, factor = 0.78) {
  const m = String(hex || "#CE849B").replace("#", "");
  if (m.length !== 6) return "rgba(80, 68, 92, 0.55)";
  const r = Math.round(parseInt(m.slice(0, 2), 16) * factor);
  const g = Math.round(parseInt(m.slice(2, 4), 16) * factor);
  const b = Math.round(parseInt(m.slice(4, 6), 16) * factor);
  return `rgb(${r}, ${g}, ${b})`;
}

function tickFx() {
  if (!fxCtx || !fxCanvas) return;
  fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);

  fxParticles.forEach((p) => {
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.985;
    p.vy += p.gravity;
    p.tilt += p.vTilt;
    p.rot += p.vRot;
    p.alpha -= p.decay;
    draw3dHollowBead(fxCtx, p);
  });

  fxParticles = fxParticles.filter((p) => p.alpha > 0.02 && p.y < window.innerHeight + 50);
  if (fxParticles.length > 0) {
    requestAnimationFrame(tickFx);
  } else {
    fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    fxAnimating = false;
  }
}

function startFxLoop() {
  if (!fxAnimating && fxCtx) {
    fxAnimating = true;
    requestAnimationFrame(tickFx);
  }
}

const CLICK_FX_SELECTOR = [
  ".btn",
  ".stage-tab",
  ".option-btn",
  ".match-tile",
  ".qw-speak-btn",
  ".listen-hero-btn",
  ".story-word",
  ".word-chip",
  ".unit-card",
  ".reward-step-card",
  ".review-chip-btn",
  ".glass-mini-btn"
].join(", ");

export function spawnClickBeadSpark(x, y, count = 6) {
  if (!fxCtx) return;
  // 限制同屏最大粒子数，保持 60fps 丝滑
  if (fxParticles.length > 90) return;

  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.65;
    const speed = 2.0 + Math.random() * 3.4;
    const color = MORANDI_BEAD_COLORS[Math.floor(Math.random() * MORANDI_BEAD_COLORS.length)];
    fxParticles.push({
      x: x + (Math.random() - 0.5) * 10,
      y: y + (Math.random() - 0.5) * 10,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2.6,
      gravity: 0.2,
      r: 4.8 + Math.random() * 2.6,
      color,
      sideColor: darkenHex(color, 0.76),
      tilt: Math.random() * Math.PI,
      vTilt: (Math.random() - 0.5) * 0.24,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.14,
      alpha: 0.95,
      decay: 0.026
    });
  }
  startFxLoop();
}

export function spawnCardHoverBeads(rect, colorHex = null) {
  if (!fxCtx || !rect || fxParticles.length > 85) return;
  const count = 4;
  for (let i = 0; i < count; i++) {
    const color =
      i % 2 === 0 && colorHex
        ? colorHex
        : MORANDI_BEAD_COLORS[Math.floor(Math.random() * MORANDI_BEAD_COLORS.length)];
    fxParticles.push({
      x: rect.left + rect.width * (0.2 + Math.random() * 0.6),
      y: rect.top + 10 + Math.random() * 14,
      vx: (Math.random() - 0.5) * 1.8,
      vy: -1.8 - Math.random() * 1.8,
      gravity: 0.11,
      r: 4.4 + Math.random() * 2.2,
      color,
      sideColor: darkenHex(color, 0.76),
      tilt: Math.random() * Math.PI,
      vTilt: (Math.random() - 0.5) * 0.2,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.12,
      alpha: 0.9,
      decay: 0.024
    });
  }
  startFxLoop();
}

export function initFxCanvas() {
  if (initialized) return;
  initialized = true;
  fxCanvas = document.getElementById("fx-canvas");
  fxCtx = fxCanvas ? fxCanvas.getContext("2d") : null;
  resizeFxCanvas();
  window.addEventListener("resize", resizeFxCanvas);

  // 全局 3D 拼豆点击微爆特效：点任意 3D 按钮/卡片/单词都会弹出迷你中空彩豆
  document.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const hit = e.target?.closest?.(CLICK_FX_SELECTOR);
    if (!hit || hit.disabled) return;
    spawnClickBeadSpark(e.clientX, e.clientY, 6);
  });
}

export function burstBeadParticles(
  count = 22,
  originX = window.innerWidth / 2,
  originY = window.innerHeight * 0.42
) {
  if (!fxCtx) return;
  const palette = [...MORANDI_BEAD_COLORS, ...BEAD_COLORS.slice(0, 4)];
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
    const speed = 3.5 + Math.random() * 6.2;
    const color = palette[Math.floor(Math.random() * palette.length)];
    fxParticles.push({
      x: originX + (Math.random() - 0.5) * 40,
      y: originY + (Math.random() - 0.5) * 20,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 4.4,
      gravity: 0.24,
      r: 6.5 + Math.random() * 4.2,
      color,
      sideColor: darkenHex(color, 0.76),
      tilt: Math.random() * Math.PI,
      vTilt: (Math.random() - 0.5) * 0.22,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.12,
      alpha: 1,
      decay: 0.015
    });
  }
  startFxLoop();
}
