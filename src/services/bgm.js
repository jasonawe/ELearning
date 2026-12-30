import { store } from "../store/index.js";
import { showToast } from "../utils/dom.js";
import { getAudioCtx, setSpeakingListener } from "./audio.js";

// 轻柔治愈系 C 大调 8 小节和弦进行（每小节 4 拍，约 72 BPM，八分音符步进）
const STEP_MS = 416; // ~72 BPM eighth note
const NORMAL_GAIN = 0.16;
const DUCKED_GAIN = 0.032;

const NOTE_FREQ = {
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0
};

// 8 小节温暖垫音和弦（每小节 8 个八分音符）
const CHORD_PROGRESSION = [
  ["C4", "E4", "G4", "B4"], // Cmaj7
  ["A3", "C4", "E4", "G4"], // Am7
  ["F3", "A3", "C4", "E4"], // Fmaj7
  ["G3", "B3", "D4", "E4"], // G6
  ["E3", "G3", "B3", "D4"], // Em7
  ["A3", "C4", "E4", "G4"], // Am7
  ["D3", "F3", "A3", "C4"], // Dm7
  ["G3", "B3", "D4", "G4"]  // G
];

// 64 步（8 小节 × 8 步）轻柔八音盒旋律，留白舒缓、不喧宾夺主
const MELODY_STEPS = [
  // Bar 1: Cmaj7
  "E5", null, "G5", null, "E5", "D5", "C5", null,
  // Bar 2: Am7
  "C5", null, "E5", null, "D5", null, "C5", "A4",
  // Bar 3: Fmaj7
  "A4", null, "C5", null, "E5", null, "D5", null,
  // Bar 4: G6
  "D5", null, "E5", "D5", "B4", null, null, null,
  // Bar 5: Em7
  "G5", null, "E5", null, "D5", null, "B4", null,
  // Bar 6: Am7
  "C5", null, "E5", null, "G5", null, "E5", null,
  // Bar 7: Dm7
  "F5", null, "E5", "D5", "C5", null, "A4", null,
  // Bar 8: G
  "D5", null, "C5", null, "B4", null, "D5", null
];

// 极轻的伴奏分解音（增加空气感）
const ARP_STEPS = [
  "G4", null, null, "B4", null, null, "G4", null,
  "E4", null, null, "G4", null, null, "E4", null,
  "C4", null, null, "E4", null, null, "C4", null,
  "D4", null, null, "G4", null, null, "D4", null,
  "B3", null, null, "E4", null, null, "D4", null,
  "E4", null, null, "A4", null, null, "G4", null,
  "A3", null, null, "D4", null, null, "C4", null,
  "B3", null, null, "D4", null, null, "G4", null
];

let bgmMasterGain = null;
let bgmFilter = null;
let stepTimer = null;
let currentStep = 0;
let playing = false;
let isDucked = false;
let isRecordingMuted = false;
let isPageHidden = false;
let initialized = false;

function ensureBgmBus(ctx) {
  if (!ctx) return null;
  if (!bgmMasterGain || bgmMasterGain.context !== ctx) {
    bgmFilter = ctx.createBiquadFilter();
    bgmFilter.type = "lowpass";
    bgmFilter.frequency.setValueAtTime(1350, ctx.currentTime);
    bgmFilter.Q.setValueAtTime(0.6, ctx.currentTime);

    bgmMasterGain = ctx.createGain();
    bgmMasterGain.gain.setValueAtTime(0.0001, ctx.currentTime);

    bgmFilter.connect(bgmMasterGain);
    bgmMasterGain.connect(ctx.destination);
  }
  return { filter: bgmFilter, master: bgmMasterGain };
}

function getTargetGain() {
  if (!isBgmEnabled() || isPageHidden || isRecordingMuted || !playing) return 0.0001;
  return isDucked ? DUCKED_GAIN : NORMAL_GAIN;
}

function applyGainRamp(durationSec = 0.4) {
  if (!bgmMasterGain) return;
  const ctx = bgmMasterGain.context;
  const now = ctx.currentTime;
  const target = getTargetGain();
  try {
    bgmMasterGain.gain.cancelScheduledValues(now);
    bgmMasterGain.gain.setValueAtTime(Math.max(0.0001, bgmMasterGain.gain.value), now);
    bgmMasterGain.gain.exponentialRampToValueAtTime(target, now + durationSec);
  } catch {
    // ignore audio param scheduling edge cases
  }
}

function playSoftBell(ctx, dest, noteName, vol = 0.14, dur = 1.15) {
  const freq = NOTE_FREQ[noteName];
  if (!freq) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const harmonic = ctx.createOscillator();
  const env = ctx.createGain();
  const harmGain = ctx.createGain();

  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, now);

  harmonic.type = "sine";
  harmonic.frequency.setValueAtTime(freq * 2, now);
  harmGain.gain.setValueAtTime(0.14, now);

  // 柔和起音（避免咔哒声）+ 自然音乐盒衰减
  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(vol, now + 0.025);
  env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  osc.connect(env);
  harmonic.connect(harmGain);
  harmGain.connect(env);
  env.connect(dest);

  osc.start(now);
  harmonic.start(now);
  osc.stop(now + dur + 0.05);
  harmonic.stop(now + dur + 0.05);
}

function playWarmPad(ctx, dest, notes, barDurSec = (STEP_MS * 8) / 1000) {
  const now = ctx.currentTime;
  const perNoteVol = 0.038;
  notes.forEach((noteName, idx) => {
    const freq = NOTE_FREQ[noteName];
    if (!freq) return;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = "sine";
    // 轻微温柔失谐，带来柔和的温暖合唱质感
    osc.frequency.setValueAtTime(freq, now);
    osc.detune.setValueAtTime((idx % 2 === 0 ? 1 : -1) * 3, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(perNoteVol, now + 0.65);
    env.gain.setValueAtTime(perNoteVol, now + Math.max(0.7, barDurSec - 0.7));
    env.gain.exponentialRampToValueAtTime(0.0001, now + barDurSec + 0.2);

    osc.connect(env);
    env.connect(dest);
    osc.start(now);
    osc.stop(now + barDurSec + 0.25);
  });
}

function tickStep() {
  if (!playing || !isBgmEnabled() || isPageHidden) return;
  const ctx = getAudioCtx();
  if (!ctx || ctx.state !== "running") return;
  const bus = ensureBgmBus(ctx);
  if (!bus) return;

  const step = currentStep % MELODY_STEPS.length;
  const barIdx = Math.floor(step / 8);

  // 每小节第一拍触发温暖和声垫音
  if (step % 8 === 0) {
    playWarmPad(ctx, bus.filter, CHORD_PROGRESSION[barIdx]);
  }

  // 轻柔主旋律八音盒
  const melodyNote = MELODY_STEPS[step];
  if (melodyNote) {
    playSoftBell(ctx, bus.filter, melodyNote, 0.13, 1.2);
  }

  // 轻盈伴奏分解音
  const arpNote = ARP_STEPS[step];
  if (arpNote) {
    playSoftBell(ctx, bus.filter, arpNote, 0.055, 0.9);
  }

  currentStep = (currentStep + 1) % MELODY_STEPS.length;
}

export function isBgmEnabled() {
  return store.getState().bgmEnabled !== false;
}

export function isBgmPlaying() {
  return playing && isBgmEnabled();
}

export function startBgm() {
  if (typeof window === "undefined" || !isBgmEnabled()) return false;
  const ctx = getAudioCtx();
  if (!ctx) return false;
  ensureBgmBus(ctx);

  if (playing) {
    applyGainRamp(0.4);
    syncAllBgmButtons();
    return true;
  }

  playing = true;
  applyGainRamp(0.9);

  if (stepTimer) clearInterval(stepTimer);
  // 若 AudioContext 已解锁则立即奏响第一拍，否则等 resume 后继续
  if (ctx.state === "running") {
    tickStep();
  } else {
    ctx.resume().then(() => {
      if (playing && isBgmEnabled()) {
        applyGainRamp(0.8);
        tickStep();
      }
    }).catch(() => {});
  }
  stepTimer = setInterval(tickStep, STEP_MS);
  syncAllBgmButtons();
  return true;
}

export function stopBgm() {
  playing = false;
  if (stepTimer) {
    clearInterval(stepTimer);
    stepTimer = null;
  }
  applyGainRamp(0.35);
  syncAllBgmButtons();
}

export function toggleBgm() {
  const next = store.toggleBgm();
  if (next) {
    startBgm();
    showToast("🎵 已开启轻柔背景音乐");
  } else {
    stopBgm();
    showToast("🔇 已关闭背景音乐");
  }
  syncAllBgmButtons();
  return next;
}

/**
 * 英语朗读时自动平滑压低背景音乐音量，避免干扰听力
 */
export function setBgmDucking(ducked) {
  const next = Boolean(ducked);
  if (isDucked === next) return;
  isDucked = next;
  if (playing) {
    applyGainRamp(next ? 0.22 : 0.65);
  }
}

/**
 * 麦克风跟读录音时自动静音背景音乐，避免干扰语音识别
 */
export function setBgmRecordingMute(muted) {
  const next = Boolean(muted);
  if (isRecordingMuted === next) return;
  isRecordingMuted = next;
  if (playing) {
    applyGainRamp(next ? 0.15 : 0.6);
  }
}

export function renderBgmButtonHtml(extraClass = "btn btn-ghost btn-sm", id = "") {
  const on = isBgmEnabled();
  const idAttr = id ? ` id="${id}"` : "";
  return `<button type="button" class="${extraClass}"${idAttr} data-bgm-toggle="1" title="${on ? "关闭轻柔背景音乐" : "开启轻柔背景音乐"}">${on ? "🎵 音乐开" : "🔇 音乐关"}</button>`;
}

export function syncAllBgmButtons() {
  if (typeof document === "undefined") return;
  const on = isBgmEnabled();
  document.querySelectorAll("[data-bgm-toggle]").forEach((btn) => {
    const ico = btn.querySelector(".nav-ico");
    const lbl = btn.querySelector(".nav-lbl");
    if (ico && lbl) {
      ico.textContent = on ? "🎵" : "🔇";
      lbl.textContent = on ? "音乐开" : "音乐关";
    } else {
      btn.textContent = on ? "🎵 音乐开" : "🔇 音乐关";
    }
    btn.title = on ? "关闭轻柔背景音乐" : "开启轻柔背景音乐";
    btn.classList.toggle("is-bgm-on", on);
  });
}

export function initBgmListener() {
  if (initialized || typeof document === "undefined") return;
  initialized = true;

  setSpeakingListener(setBgmDucking);

  // 全局委托点击 BGM 开关按钮
  document.addEventListener("click", (e) => {
    const btn = e.target.closest?.("[data-bgm-toggle]");
    if (!btn) return;
    e.stopPropagation();
    toggleBgm();
  });

  // 浏览器自动播放策略兼容：若用户开启了 BGM，首次交互时自动轻柔淡入
  const unlockAndStart = (e) => {
    if (e?.target?.closest?.("[data-bgm-toggle]")) return;
    if (isBgmEnabled() && !playing) {
      startBgm();
    }
    document.removeEventListener("pointerdown", unlockAndStart, true);
    document.removeEventListener("keydown", unlockAndStart, true);
  };
  document.addEventListener("pointerdown", unlockAndStart, true);
  document.addEventListener("keydown", unlockAndStart, true);

  // 页面切到后台时自动静音，回到前台平滑恢复
  document.addEventListener("visibilitychange", () => {
    isPageHidden = Boolean(document.hidden);
    if (playing) {
      applyGainRamp(isPageHidden ? 0.25 : 0.6);
    }
  });

  syncAllBgmButtons();
}
