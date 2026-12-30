import { store } from "../store/index.js";
import { showToast } from "../utils/dom.js";

let audioCtx = null;

export function getAudioCtx() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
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
  } else if (type === "click") {
    playTone(680, now, 0.055, "sine", 0.11);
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
    /Serena|Martha|Kate|Sonia|Libby/i,
    /Karen/i,
    /Samantha|Moira|Tessa|Fiona|Victoria|Aria|Jenny|Zira/i,
    /Google UK English Female/i
  ],
  girl: [
    /Karen/i,
    /Moira/i,
    /Serena|Martha|Kate|Libby/i,
    /Samantha|Tessa|Fiona|Aria|Ana/i,
    /Google UK English Female/i
  ],
  male: [
    /Daniel/i,
    /Arthur|Oliver|Ryan|Guy|George|Alex|Aaron|David/i,
    /Google UK English Male/i
  ],
  boy: [
    /Daniel/i,
    /Alex|Aaron|Oliver|Ryan/i,
    /Google UK English Male/i
  ]
};

const MALE_EXCLUDE = /Daniel|Alex|Aaron|Arthur|Oliver|Gordon|Guy|Ryan|George|David|Mark|Rishi|Male/i;

function pickVoiceFromPool(pool, role) {
  const patterns = ROLE_VOICE_PATTERNS[role] || ROLE_VOICE_PATTERNS.female;
  const isFemaleRole = role === "female" || role === "girl";
  for (const pattern of patterns) {
    const match = pool.find(
      (v) => pattern.test(v.name) && (!isFemaleRole || !MALE_EXCLUDE.test(v.name))
    );
    if (match) return match;
  }
  return isFemaleRole
    ? pool.find((v) => !MALE_EXCLUDE.test(v.name)) || pool[0]
    : pool[0];
}

function pickVoiceForRole(role = "female", { localOnly = false } = {}) {
  if (!("speechSynthesis" in window)) return null;
  const cacheKey = localOnly ? `${role}:local` : role;
  if (voiceCache[cacheKey]) return voiceCache[cacheKey];

  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;

  const cleanEnVoices = voices.filter(
    (v) => /^en([-_]|$)/i.test(v.lang) && !NOVELTY_EXCLUDE.test(v.name)
  );
  if (!cleanEnVoices.length) return null;

  // 优先选择系统本地离线音色（localService），避免 Chrome 远程 Google TTS 断流导致静默无声
  const localEnVoices = cleanEnVoices.filter((v) => v.localService);
  if (localEnVoices.length > 0) {
    const picked = pickVoiceFromPool(localEnVoices, role);
    if (picked) {
      voiceCache[cacheKey] = picked;
      return picked;
    }
  }
  if (localOnly) return null;

  const fallback = pickVoiceFromPool(cleanEnVoices, role);
  voiceCache[cacheKey] = fallback;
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

let activeUtterance = null;
let speakSeq = 0;
let pendingSpeakTimer = null;

export function stopSpeaking() {
  speakSeq++;
  if (pendingSpeakTimer) {
    clearTimeout(pendingSpeakTimer);
    pendingSpeakTimer = null;
  }
  activeUtterance = null;
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

/**
 * 将较长英文段落按句子切分为 <= 140 字符的片段，彻底规避 Chrome 超过 ~15 秒自动静音截断 Bug
 */
function splitIntoSpeechChunks(text) {
  if (text.length <= 140) return [text];
  const sentences = text.match(/[^.!?。！？]+[.!?。！？]*/g) || [text];
  const chunks = [];
  let buf = "";
  for (const s of sentences) {
    const trimmed = s.trim();
    if (!trimmed) continue;
    if (buf && (buf + " " + trimmed).length > 140) {
      chunks.push(buf);
      buf = trimmed;
    } else {
      buf = buf ? `${buf} ${trimmed}` : trimmed;
    }
  }
  if (buf) chunks.push(buf);
  return chunks.length ? chunks : [text];
}

export function speak(text, options = {}) {
  const cleanText = String(text || "").trim();
  if (!cleanText) return;
  if (!("speechSynthesis" in window)) {
    showToast("当前浏览器不支持语音朗读，建议用 Chrome 或 Safari 打开哦");
    return;
  }

  const synth = window.speechSynthesis;
  const seq = ++speakSeq;
  if (pendingSpeakTimer) {
    clearTimeout(pendingSpeakTimer);
    pendingSpeakTimer = null;
  }

  const profile = inferVoiceProfile(options);
  const baseRate =
    typeof options.rate === "number"
      ? options.rate
      : store.getState().slowSpeech
        ? 0.72
        : 0.9;
  const finalRate = Math.max(0.55, Math.min(1.15, baseRate + (typeof options.rate === "number" ? 0 : profile.rateBoost)));
  const chunks = splitIntoSpeechChunks(cleanText);

  const speakChunkAt = (idx, useFallbackDefault = false) => {
    if (seq !== speakSeq || idx >= chunks.length) {
      if (seq === speakSeq) activeUtterance = null;
      return;
    }
    if (synth.paused) synth.resume();
    const utter = new SpeechSynthesisUtterance(chunks[idx]);
    const enVoice = useFallbackDefault ? null : pickVoiceForRole(profile.role);
    if (enVoice) utter.voice = enVoice;
    utter.lang = enVoice ? enVoice.lang : "en-US";
    utter.rate = finalRate;
    utter.pitch = profile.pitch;
    utter.volume = 1;
    utter.onend = () => {
      if (seq !== speakSeq) return;
      if (idx + 1 < chunks.length) {
        speakChunkAt(idx + 1, useFallbackDefault);
      } else if (activeUtterance === utter) {
        activeUtterance = null;
      }
    };
    utter.onerror = (ev) => {
      if (activeUtterance === utter) activeUtterance = null;
      const err = ev?.error || "";
      if (!useFallbackDefault && err !== "canceled" && err !== "interrupted" && seq === speakSeq) {
        // 远程音色异常时自动降级到系统默认英文音色重试一次
        speakChunkAt(idx, true);
      }
    };
    activeUtterance = utter;
    synth.speak(utter);
  };

  if (synth.speaking || synth.pending) {
    synth.cancel();
    // Chrome/macOS 连续 cancel 后立即 speak 容易静默吞音，错开 40ms 即可稳定发声
    pendingSpeakTimer = setTimeout(() => {
      pendingSpeakTimer = null;
      speakChunkAt(0, false);
    }, 40);
  } else {
    speakChunkAt(0, false);
  }
}
