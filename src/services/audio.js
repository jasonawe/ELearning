import { store } from "../store/index.js";
import { showToast } from "../utils/dom.js";

let audioCtx = null;

export function getAudioCtx() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

export function playSfx(type) {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const playTone = (freq, start, dur, wave = "sine", vol = 0.14) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur);
  };

  if (type === "pop") {
    playTone(540, now, 0.08, "triangle", 0.16);
    playTone(760, now + 0.04, 0.08, "sine", 0.12);
  } else if (type === "correct") {
    playTone(523.25, now, 0.11, "triangle", 0.15);
    playTone(659.25, now + 0.09, 0.11, "triangle", 0.15);
    playTone(783.99, now + 0.18, 0.2, "triangle", 0.16);
  } else if (type === "wrong") {
    playTone(260, now, 0.14, "sawtooth", 0.08);
    playTone(210, now + 0.12, 0.18, "sawtooth", 0.08);
  } else if (type === "iron") {
    [523, 659, 784, 1046].forEach((f, i) => {
      playTone(f, now + i * 0.11, 0.25, "triangle", 0.16);
    });
  }
}

let cachedFemaleVoice = null;
let cachedMaleVoice = null;

const MALE_PATTERNS = [
  /Google UK English Male/i,
  /Daniel|Arthur|Oliver|Ryan|Guy|George/i,
  /Alex|Aaron|Fred|David|Mark|Male/i
];

const FEMALE_PATTERNS = [
  /Google UK English Female/i,
  /Sonia|Libby|Aria|Jenny|Michelle|Ana/i,
  /Serena|Martha|Kate|Stephanie/i,
  /Samantha|Ava|Zoe|Nicky|Allison|Susan|Victoria/i,
  /Karen|Moira|Tessa|Fiona|Veena|Zira/i,
  /Female|Woman/i
];

const MALE_EXCLUDE = /Daniel|Alex|Fred|Aaron|Arthur|Oliver|Gordon|Ralph|Albert|Bruce|Junior|Reed|Rocko|Eddy|Grandpa|Guy|Ryan|George|David|Mark|Male/i;

function pickVoiceByGender(gender = "female") {
  if (!("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;

  const enVoices = voices.filter((v) => /^en([-_]|$)/i.test(v.lang));
  if (!enVoices.length) return null;

  if (gender === "male") {
    for (const pattern of MALE_PATTERNS) {
      const match = enVoices.find((v) => pattern.test(v.name));
      if (match) {
        cachedMaleVoice = match;
        return match;
      }
    }
    cachedMaleVoice = enVoices[0];
    return cachedMaleVoice;
  }

  for (const pattern of FEMALE_PATTERNS) {
    const match = enVoices.find((v) => pattern.test(v.name) && !MALE_EXCLUDE.test(v.name));
    if (match) {
      cachedFemaleVoice = match;
      return match;
    }
  }

  const nonMale = enVoices.find((v) => !MALE_EXCLUDE.test(v.name));
  cachedFemaleVoice = nonMale || enVoices[0];
  return cachedFemaleVoice;
}

function inferVoiceProfile({ avatar = "", speaker = "" } = {}) {
  const av = String(avatar);
  const sp = String(speaker).toLowerCase();

  if (av.includes("👦") || /\b(boy|xiaoliang|jinjin|adam|joe|tom|ben)\b/.test(sp)) {
    return { gender: "male", pitch: 1.18, rateBoost: 0.02 };
  }
  if (av.includes("👨") || /\b(dad|father|mr\b|uncle)\b/.test(sp)) {
    return { gender: "male", pitch: 0.92, rateBoost: -0.02 };
  }
  if (av.includes("👧") || /\b(girl|xiaoyue|tingting|xiaowen|shasha|li na|lisa|kitty|alice|lily|katie)\b/.test(sp)) {
    return { gender: "female", pitch: 1.16, rateBoost: 0.02 };
  }
  if (av.includes("👩") || av.includes("👱") || /\b(mum|mom|mother|ms\b|mrs\b|teacher|aunt)\b/.test(sp)) {
    return { gender: "female", pitch: 1.04, rateBoost: 0 };
  }
  return { gender: "female", pitch: 1.06, rateBoost: 0 };
}

if (typeof window !== "undefined" && "speechSynthesis" in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    cachedFemaleVoice = null;
    cachedMaleVoice = null;
    pickVoiceByGender("female");
    pickVoiceByGender("male");
  };
}

export function speak(text, options = {}) {
  if (!("speechSynthesis" in window)) {
    showToast("当前浏览器不支持语音朗读，建议用 Chrome 或 Safari 打开哦");
    return;
  }
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  const profile = inferVoiceProfile(options);
  const enVoice =
    (profile.gender === "male" ? cachedMaleVoice : cachedFemaleVoice) ||
    pickVoiceByGender(profile.gender);
  if (enVoice) utter.voice = enVoice;
  utter.lang = enVoice ? enVoice.lang : "en-GB";
  const baseRate = store.getState().slowSpeech ? 0.72 : 0.9;
  utter.rate = Math.max(0.65, Math.min(1.05, baseRate + profile.rateBoost));
  utter.pitch = profile.pitch;
  window.speechSynthesis.speak(utter);
}
