import { store } from "../store/index.js";
import { showToast } from "../utils/dom.js";

let audioCtx = null;

export function getAudioCtx() {
  if (typeof window === "undefined") return null;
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
    /Google UK English Female/i,
    /Google US English/i,
    /Serena|Martha|Kate|Sonia|Libby/i,
    /Karen/i,
    /Samantha|Moira|Tessa|Fiona|Victoria|Aria|Jenny|Zira/i
  ],
  girl: [
    /Google UK English Female/i,
    /Google US English/i,
    /Karen/i,
    /Moira/i,
    /Serena|Martha|Kate|Libby/i,
    /Samantha|Tessa|Fiona|Aria|Ana/i
  ],
  male: [
    /Google UK English Male/i,
    /Daniel/i,
    /Arthur|Oliver|Ryan|Guy|George|Alex|Aaron|David/i
  ],
  boy: [
    /Google UK English Male/i,
    /Daniel/i,
    /Alex|Aaron|Oliver|Ryan/i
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

  // 优先匹配 Google 高品质英文音色（有 VPN 时最自然），其次本地离线音色
  if (!localOnly) {
    const googleEnVoices = cleanEnVoices.filter((v) => /Google/i.test(v.name));
    if (googleEnVoices.length > 0) {
      const gPicked = pickVoiceFromPool(googleEnVoices, role);
      if (gPicked) {
        voiceCache[cacheKey] = gPicked;
        return gPicked;
      }
    }
  }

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
let activeAudioEl = null;
let speakSeq = 0;
let pendingSpeakTimer = null;
let speakingListener = null;

export function setSpeakingListener(fn) {
  speakingListener = typeof fn === "function" ? fn : null;
}

function notifySpeaking(active) {
  if (speakingListener) {
    try {
      speakingListener(Boolean(active));
    } catch {
      // ignore
    }
  }
}

export function isSpeaking() {
  if (activeAudioEl && !activeAudioEl.paused && !activeAudioEl.ended) return true;
  if (activeUtterance) return true;
  if (typeof window !== "undefined" && "speechSynthesis" in window && window.speechSynthesis.speaking) return true;
  return false;
}

export function stopSpeaking() {
  speakSeq++;
  if (pendingSpeakTimer) {
    clearTimeout(pendingSpeakTimer);
    pendingSpeakTimer = null;
  }
  if (activeAudioEl) {
    try {
      activeAudioEl.onended = null;
      activeAudioEl.onerror = null;
      activeAudioEl.pause();
      activeAudioEl.src = "";
    } catch {
      // ignore
    }
    activeAudioEl = null;
  }
  activeUtterance = null;
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
  notifySpeaking(false);
}

/**
 * 将较长英文段落按句子切分为 <= 140 字符的片段，保证每段语音清晰不断音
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

function buildOnlineTtsUrls(chunk, isSlow) {
  const words = chunk.replace(/[.!?,;:'"]/g, "").trim().split(/\s+/).filter(Boolean);
  const spd = isSlow ? 2 : 3;
  const googleUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en-GB&q=${encodeURIComponent(chunk)}`;
  const baiduUrl = `https://fanyi.baidu.com/gettts?lan=uk&text=${encodeURIComponent(chunk)}&spd=${spd}&source=web`;
  // 优先使用 Google Translate 英式自然语音（有 VPN 秒开、音质最佳）；自动热备有道真人词典与百度英式语音
  if (words.length <= 3 && chunk.length <= 32 && !/[.!?]/.test(chunk)) {
    const youdaoUrl = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(chunk)}&type=1`;
    return [
      { url: googleUrl, rate: isSlow ? 0.8 : 1.0, timeoutMs: 2200 },
      { url: youdaoUrl, rate: isSlow ? 0.8 : 1.0, timeoutMs: 2600 },
      { url: baiduUrl, rate: 1.0, timeoutMs: 3000 }
    ];
  }
  return [
    { url: googleUrl, rate: isSlow ? 0.82 : 1.0, timeoutMs: 2200 },
    { url: baiduUrl, rate: 1.0, timeoutMs: 3000 }
  ];
}

function speakWithBrowserSynth(chunks, startIdx, seq, profile, finalRate) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const synth = window.speechSynthesis;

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

    let started = false;
    const watchdog = setTimeout(() => {
      if (!started && seq === speakSeq && !useFallbackDefault) {
        try {
          synth.cancel();
        } catch {
          // ignore
        }
        speakChunkAt(idx, true);
      }
    }, 550);

    utter.onstart = () => {
      started = true;
      clearTimeout(watchdog);
    };
    utter.onend = () => {
      clearTimeout(watchdog);
      if (seq !== speakSeq) return;
      if (idx + 1 < chunks.length) {
        speakChunkAt(idx + 1, useFallbackDefault);
      } else if (activeUtterance === utter) {
        activeUtterance = null;
        notifySpeaking(false);
      }
    };
    utter.onerror = (ev) => {
      clearTimeout(watchdog);
      if (activeUtterance === utter) activeUtterance = null;
      const err = ev?.error || "";
      if (!useFallbackDefault && err !== "canceled" && err !== "interrupted" && seq === speakSeq) {
        speakChunkAt(idx, true);
      } else if (seq === speakSeq) {
        notifySpeaking(false);
      }
    };
    activeUtterance = utter;
    synth.speak(utter);
  };

  if (synth.speaking || synth.pending) {
    synth.cancel();
    pendingSpeakTimer = setTimeout(() => {
      pendingSpeakTimer = null;
      speakChunkAt(startIdx, false);
    }, 40);
  } else {
    speakChunkAt(startIdx, false);
  }
}

export function speak(text, options = {}) {
  const cleanText = String(text || "").trim();
  if (!cleanText) return;

  stopSpeaking();
  const seq = speakSeq;
  notifySpeaking(true);

  const profile = inferVoiceProfile(options);
  const isSlow = typeof options.rate === "number" ? options.rate <= 0.78 : Boolean(store.getState().slowSpeech);
  const baseRate = typeof options.rate === "number" ? options.rate : isSlow ? 0.72 : 0.9;
  const finalRate = Math.max(0.55, Math.min(1.15, baseRate + (typeof options.rate === "number" ? 0 : profile.rateBoost)));
  const chunks = splitIntoSpeechChunks(cleanText);

  // 离线环境直接使用系统语音合成
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    speakWithBrowserSynth(chunks, 0, seq, profile, finalRate);
    return;
  }

  // 在线优先播放真实英式 MP3 音频（彻底规避 macOS/Chrome speechSynthesis 静默卡死问题），失败自动无缝降级到系统语音
  const playOnlineChunk = (idx, urlIdx = 0) => {
    if (seq !== speakSeq || idx >= chunks.length) {
      if (seq === speakSeq) {
        activeAudioEl = null;
        notifySpeaking(false);
      }
      return;
    }
    const sources = buildOnlineTtsUrls(chunks[idx], isSlow);
    if (urlIdx >= sources.length) {
      speakWithBrowserSynth(chunks, idx, seq, profile, finalRate);
      return;
    }

    const srcObj = sources[urlIdx];
    const audio = new Audio();
    audio.preload = "auto";
    audio.referrerPolicy = "no-referrer";
    audio.playbackRate = srcObj.rate;
    audio.src = srcObj.url;
    activeAudioEl = audio;

    let handled = false;
    let loadTimer = null;
    const clearLoadTimer = () => {
      if (loadTimer) {
        clearTimeout(loadTimer);
        loadTimer = null;
      }
    };
    const tryNextSource = () => {
      clearLoadTimer();
      if (handled || seq !== speakSeq) return;
      handled = true;
      try {
        audio.onended = null;
        audio.onerror = null;
        audio.onplaying = null;
        audio.pause();
        audio.src = "";
      } catch {
        // ignore
      }
      playOnlineChunk(idx, urlIdx + 1);
    };

    loadTimer = setTimeout(tryNextSource, srcObj.timeoutMs || 2400);

    audio.onplaying = () => {
      clearLoadTimer();
    };
    audio.onended = () => {
      clearLoadTimer();
      if (seq !== speakSeq) return;
      if (activeAudioEl === audio) activeAudioEl = null;
      playOnlineChunk(idx + 1, 0);
    };
    audio.onerror = tryNextSource;

    const p = audio.play();
    if (p && typeof p.catch === "function") {
      p.catch(tryNextSource);
    }
  };

  playOnlineChunk(0, 0);
}
