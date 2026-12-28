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

const voiceCache = {};

const NOVELTY_EXCLUDE =
  /Bubbles|Boing|Bahh|Bells|Wobble|Trinoids|Zarvox|Whisper|Cellos|Organ|Bad News|Good News|Jester|Superstar|Kathy|Albert|Ralph|Fred|Junior|Reed|Rocko|Eddy|Grandpa|Grandma|Shelley|Sandy|Flo/i;

const ROLE_VOICE_PATTERNS = {
  female: [
    /Google UK English Female/i,
    /Serena|Martha|Kate|Sonia|Libby/i,
    /Karen/i,
    /Samantha|Aria|Jenny|Moira|Tessa|Fiona|Victoria|Zira/i
  ],
  girl: [
    /Karen/i,
    /Moira/i,
    /Google UK English Female/i,
    /Serena|Martha|Kate|Libby/i,
    /Samantha|Tessa|Fiona|Aria|Ana/i
  ],
  male: [
    /Google UK English Male/i,
    /Daniel/i,
    /Arthur|Oliver|Ryan|Guy|George|Alex|Aaron|David/i
  ],
  boy: [
    /Daniel/i,
    /Google UK English Male/i,
    /Alex|Aaron|Oliver|Ryan/i
  ]
};

const MALE_EXCLUDE = /Daniel|Alex|Aaron|Arthur|Oliver|Gordon|Guy|Ryan|George|David|Mark|Rishi|Male/i;

function pickVoiceForRole(role = "female") {
  if (!("speechSynthesis" in window)) return null;
  if (voiceCache[role]) return voiceCache[role];

  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;

  const cleanEnVoices = voices.filter(
    (v) => /^en([-_]|$)/i.test(v.lang) && !NOVELTY_EXCLUDE.test(v.name)
  );
  if (!cleanEnVoices.length) return null;

  const patterns = ROLE_VOICE_PATTERNS[role] || ROLE_VOICE_PATTERNS.female;
  const isFemaleRole = role === "female" || role === "girl";

  for (const pattern of patterns) {
    const match = cleanEnVoices.find(
      (v) => pattern.test(v.name) && (!isFemaleRole || !MALE_EXCLUDE.test(v.name))
    );
    if (match) {
      voiceCache[role] = match;
      return match;
    }
  }

  const fallback = isFemaleRole
    ? cleanEnVoices.find((v) => !MALE_EXCLUDE.test(v.name)) || cleanEnVoices[0]
    : cleanEnVoices[0];
  voiceCache[role] = fallback;
  return fallback;
}

function inferVoiceProfile({ avatar = "", speaker = "" } = {}) {
  const av = String(avatar);
  const sp = String(speaker).toLowerCase();

  if (av.includes("👦") || /\b(boy|xiaoliang|jinjin|adam|joe|tom|ben)\b/.test(sp)) {
    return { role: "boy", pitch: 1.04, rateBoost: 0.01 };
  }
  if (av.includes("👨") || /\b(dad|father|mr\b|uncle)\b/.test(sp)) {
    return { role: "male", pitch: 0.96, rateBoost: -0.02 };
  }
  if (av.includes("👧") || /\b(girl|xiaoyue|tingting|xiaowen|shasha|li na|lisa|kitty|alice|lily|katie)\b/.test(sp)) {
    return { role: "girl", pitch: 1.03, rateBoost: 0.01 };
  }
  if (av.includes("👩") || av.includes("👱") || /\b(mum|mom|mother|ms\b|mrs\b|teacher|aunt)\b/.test(sp)) {
    return { role: "female", pitch: 1.0, rateBoost: 0 };
  }
  return { role: "female", pitch: 1.0, rateBoost: 0 };
}

if (typeof window !== "undefined" && "speechSynthesis" in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    Object.keys(voiceCache).forEach((k) => delete voiceCache[k]);
    pickVoiceForRole("female");
    pickVoiceForRole("girl");
    pickVoiceForRole("male");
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
  const enVoice = pickVoiceForRole(profile.role);
  if (enVoice) utter.voice = enVoice;
  utter.lang = enVoice ? enVoice.lang : "en-GB";
  const baseRate = store.getState().slowSpeech ? 0.72 : 0.9;
  utter.rate = Math.max(0.65, Math.min(1.02, baseRate + profile.rateBoost));
  utter.pitch = profile.pitch;
  window.speechSynthesis.speak(utter);
}
