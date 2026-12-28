import { BEAD_COLORS } from "../data/progression.js";

let fxCanvas = null;
let fxCtx = null;
let fxParticles = [];
let fxAnimating = false;
let initialized = false;

function resizeFxCanvas() {
  if (!fxCanvas) return;
  fxCanvas.width = window.innerWidth;
  fxCanvas.height = window.innerHeight;
}

function tickFx() {
  if (!fxCtx || !fxCanvas) return;
  fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
  fxParticles.forEach((p) => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.26;
    p.tilt += p.vTilt;
    p.alpha -= 0.015;

    fxCtx.save();
    fxCtx.globalAlpha = Math.max(0, p.alpha);
    fxCtx.translate(p.x, p.y);
    fxCtx.scale(1, Math.max(0.32, Math.abs(Math.cos(p.tilt))));
    fxCtx.beginPath();
    fxCtx.arc(0, 0, p.r, 0, Math.PI * 2);
    fxCtx.fillStyle = p.color;
    fxCtx.fill();
    fxCtx.beginPath();
    fxCtx.arc(0, 0, p.r * 0.36, 0, Math.PI * 2);
    fxCtx.fillStyle = "rgba(255,251,242,0.88)";
    fxCtx.fill();
    fxCtx.restore();
  });
  fxParticles = fxParticles.filter((p) => p.alpha > 0.02 && p.y < fxCanvas.height + 40);
  if (fxParticles.length > 0) {
    requestAnimationFrame(tickFx);
  } else {
    fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    fxAnimating = false;
  }
}

export function initFxCanvas() {
  if (initialized) return;
  initialized = true;
  fxCanvas = document.getElementById("fx-canvas");
  fxCtx = fxCanvas ? fxCanvas.getContext("2d") : null;
  resizeFxCanvas();
  window.addEventListener("resize", resizeFxCanvas);
}

export function burstBeadParticles(
  count = 22,
  originX = window.innerWidth / 2,
  originY = window.innerHeight * 0.42
) {
  if (!fxCtx) return;
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
    const speed = 3.5 + Math.random() * 6.5;
    fxParticles.push({
      x: originX + (Math.random() - 0.5) * 40,
      y: originY + (Math.random() - 0.5) * 20,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 4.5,
      r: 7 + Math.random() * 5,
      color: BEAD_COLORS[Math.floor(Math.random() * BEAD_COLORS.length)],
      tilt: Math.random() * Math.PI,
      vTilt: (Math.random() - 0.5) * 0.22,
      alpha: 1
    });
  }
  if (!fxAnimating) {
    fxAnimating = true;
    requestAnimationFrame(tickFx);
  }
}
