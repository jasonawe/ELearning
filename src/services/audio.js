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

export function speak(text) {
  if (!("speechSynthesis" in window)) {
    showToast("当前浏览器不支持语音朗读，建议用 Chrome 或 Safari 打开哦");
    return;
  }
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();
  const enVoice =
    voices.find((v) => v.lang === "en-GB" && /Daniel|Samantha|Google|Serena|Martha/i.test(v.name)) ||
    voices.find((v) => v.lang.startsWith("en-GB")) ||
    voices.find((v) => v.lang.startsWith("en-US")) ||
    voices.find((v) => v.lang.startsWith("en"));
  if (enVoice) utter.voice = enVoice;
  utter.lang = enVoice ? enVoice.lang : "en-GB";
  utter.rate = store.getState().slowSpeech ? 0.72 : 0.94;
  utter.pitch = 1.02;
  window.speechSynthesis.speak(utter);
}
