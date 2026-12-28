import { store } from "../store/index.js";
import { escapeHtml, showToast } from "../utils/dom.js";
import { getAudioCtx, playSfx } from "./audio.js";
import { burstBeadParticles } from "./fx-canvas.js";
import { evaluatePronunciation } from "./speech-scoring.js";

let activeRecognition = null;
let activeMicCleanup = null;

export function stopActiveSpeech() {
  if (activeRecognition) {
    try {
      activeRecognition.stop();
    } catch {
      // ignore
    }
    activeRecognition = null;
  }
  if (activeMicCleanup) {
    activeMicCleanup();
    activeMicCleanup = null;
  }
}

export function renderSpeechScoreHtml(targetText, lastResult = store.getUi().lastSpeechResult) {
  const res = lastResult;
  if (!res || res.target !== targetText) return "";

  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - res.score / 100);
  const diffHtml = res.wordDiffs
    .map((d) => `<span class="${d.hit ? "word-hit" : "word-miss"}">${escapeHtml(d.word)}</span>`)
    .join(" ");

  return `
    <div class="speech-score-card score-${res.level}">
      <div class="score-hero-row">
        <div class="score-ring-wrap">
          <svg class="score-ring-svg" viewBox="0 0 86 86">
            <circle class="score-ring-bg" cx="43" cy="43" r="${radius}"></circle>
            <circle class="score-ring-fg" cx="43" cy="43" r="${radius}"
                    stroke="${res.rankColor}"
                    stroke-dasharray="${circumference.toFixed(1)}"
                    stroke-dashoffset="${offset.toFixed(1)}"></circle>
          </svg>
          <div class="score-ring-center">
            <span class="score-ring-num">${res.score}</span>
            <span class="score-rank-tag" style="background:${res.rankColor}">${res.rank} 级</span>
          </div>
        </div>

        <div style="flex:1;">
          <div style="font-weight:900; font-size:1.05rem; margin-bottom:4px;">${res.stars} ${escapeHtml(res.comment)}</div>
          <div style="font-size:0.82rem; color:var(--muted); font-weight:700;">
            ${res.score >= 75 ? "🎉 已获得发音拼豆奖励，可以回放自己的声音对比标准音哦！" : "💡 建议先点「听标准音」再点「听我的录音」找找差别～"}
          </div>
        </div>
      </div>

      <div class="sub-metrics-grid">
        <div class="sub-metric-box">
          <div class="sub-metric-head"><span>🎯 准确度</span><span>${res.accuracy}%</span></div>
          <div class="sub-metric-bar"><div class="sub-metric-fill" style="width:${res.accuracy}%; background:#10B981;"></div></div>
        </div>
        <div class="sub-metric-box">
          <div class="sub-metric-head"><span>🌊 流畅度</span><span>${res.fluency}%</span></div>
          <div class="sub-metric-bar"><div class="sub-metric-fill" style="width:${res.fluency}%; background:#4D96FF;"></div></div>
        </div>
        <div class="sub-metric-box">
          <div class="sub-metric-head"><span>🔊 响亮自信</span><span>${res.loudness}%</span></div>
          <div class="sub-metric-bar"><div class="sub-metric-fill" style="width:${res.loudness}%; background:#FF6B9D;"></div></div>
        </div>
      </div>

      <div class="score-compare-grid">
        <div class="compare-col">
          <div class="compare-label">✅ 标准读音诊断（绿=准 / 红=再练）</div>
          <div class="compare-text">${diffHtml}</div>
        </div>
        <div class="compare-col">
          <div class="compare-label">🎤 系统听到的发音</div>
          <div class="compare-text">“${escapeHtml(res.heard || "(未识别到清晰英文)")}”</div>
        </div>
      </div>

      <div class="score-actions">
        <div style="display:flex; flex-wrap:wrap; gap:8px;">
          <button class="btn btn-secondary btn-sm" id="btn-score-compare-listen">🔊 听标准音</button>
          ${
            res.audioUrl
              ? `<button class="btn btn-warning btn-sm" id="btn-score-play-mine">🎧 听我刚才的录音</button>`
              : ""
          }
        </div>
        <button class="btn btn-mic btn-sm" id="btn-score-retry">🎤 再读一次冲 S 级</button>
      </div>
    </div>
  `;
}

export function startSpeakCheck(targetText, btnEl, onResult) {
  stopActiveSpeech();

  const origText = btnEl.textContent;
  btnEl.classList.add("listening");
  btnEl.textContent = "🎙️ 录音中…";

  let finished = false;
  const startedAt = Date.now();
  let peakVolume = 0.04;
  const recAlternatives = [];
  let recordedAudioUrl = null;
  let mediaRecorder = null;
  const audioChunks = [];
  let micStream = null;
  let rafId = null;
  let autoStopTimer = null;

  const waveHost = document.getElementById("mic-wave-host");
  if (waveHost) {
    waveHost.innerHTML = `
      <div class="mic-live-wave">
        <div style="font-size:0.88rem; font-weight:900; color:#BE185D;">🎙️ 请大声读出「${escapeHtml(targetText)}」</div>
        <div class="wave-bars" id="live-wave-bars">
          ${Array.from({ length: 12 }, () => `<span class="wave-bar"></span>`).join("")}
        </div>
        <button class="btn btn-primary btn-sm" id="btn-finish-speak">⏹️ 读完啦，立即打分！</button>
      </div>
    `;
  }

  const stopMediaAndGetUrl = () =>
    new Promise((resolve) => {
      if (rafId) cancelAnimationFrame(rafId);
      if (autoStopTimer) clearTimeout(autoStopTimer);
      if (waveHost) waveHost.innerHTML = "";
      const finishTracks = () => {
        if (micStream) micStream.getTracks().forEach((t) => t.stop());
        micStream = null;
      };
      if (mediaRecorder && mediaRecorder.state !== "inactive") {
        mediaRecorder.onstop = () => {
          if (audioChunks.length > 0) {
            const blob = new Blob(audioChunks, { type: mediaRecorder.mimeType || "audio/webm" });
            recordedAudioUrl = URL.createObjectURL(blob);
          }
          finishTracks();
          resolve(recordedAudioUrl);
        };
        try {
          mediaRecorder.stop();
        } catch {
          finishTracks();
          resolve(null);
        }
      } else {
        finishTracks();
        resolve(null);
      }
    });

  const finalizeEvaluation = async () => {
    if (finished) return;
    finished = true;
    activeMicCleanup = null;
    btnEl.classList.remove("listening");
    btnEl.textContent = origText;
    if (activeRecognition) {
      try {
        activeRecognition.stop();
      } catch {
        // ignore
      }
      activeRecognition = null;
    }
    const spokenMs = Date.now() - startedAt;
    const audioUrl = await stopMediaAndGetUrl();
    const result = evaluatePronunciation(targetText, recAlternatives, peakVolume, spokenMs);
    result.audioUrl = audioUrl;
    store.setUi({ lastSpeechResult: result });

    if (result.score >= 80) {
      playSfx("iron");
      burstBeadParticles(28);
    } else if (result.score >= 65) {
      playSfx("correct");
    } else {
      playSfx("wrong");
    }
    if (onResult) onResult(result);
  };

  const finishBtn = document.getElementById("btn-finish-speak");
  if (finishBtn) {
    finishBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      finalizeEvaluation();
    });
  }

  activeMicCleanup = () => {
    finished = true;
    if (rafId) cancelAnimationFrame(rafId);
    if (autoStopTimer) clearTimeout(autoStopTimer);
    if (waveHost) waveHost.innerHTML = "";
    if (mediaRecorder) {
      mediaRecorder.onstop = null;
      mediaRecorder.ondataavailable = null;
      if (mediaRecorder.state !== "inactive") {
        try {
          mediaRecorder.stop();
        } catch {
          // ignore
        }
      }
      mediaRecorder = null;
    }
    if (micStream) micStream.getTracks().forEach((t) => t.stop());
    micStream = null;
  };

  // 1. 开启真实麦克风声波 + 录音回放
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((stream) => {
        if (finished) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        micStream = stream;
        const ctx = getAudioCtx();
        if (ctx) {
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 64;
          source.connect(analyser);
          const data = new Uint8Array(analyser.frequencyBinCount);
          const updateWave = () => {
            if (finished) return;
            analyser.getByteFrequencyData(data);
            let sum = 0;
            const bars = document.querySelectorAll("#live-wave-bars .wave-bar");
            bars.forEach((bar, i) => {
              const v = data[i + 1] || 0;
              sum += v;
              bar.style.height = `${Math.max(8, Math.min(34, 8 + v * 0.16))}px`;
            });
            const avg = sum / (bars.length * 255 || 1);
            if (avg > peakVolume) peakVolume = avg;
            rafId = requestAnimationFrame(updateWave);
          };
          updateWave();
        }
        if (typeof MediaRecorder !== "undefined") {
          mediaRecorder = new MediaRecorder(stream);
          mediaRecorder.ondataavailable = (ev) => {
            if (ev.data && ev.data.size > 0) audioChunks.push(ev.data);
          };
          mediaRecorder.start();
        }
      })
      .catch(() => {
        showToast("🎤 请允许浏览器麦克风权限，以便录制和评估你的发音～");
      });
  }

  // 2. 并行尝试浏览器语音转文字
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SpeechRec) {
    const rec = new SpeechRec();
    activeRecognition = rec;
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.maxAlternatives = 5;
    rec.onresult = (event) => {
      for (let i = 0; i < event.results[0].length; i++) {
        recAlternatives.push({
          transcript: event.results[0][i].transcript,
          confidence: event.results[0][i].confidence
        });
      }
      finalizeEvaluation();
    };
    rec.onerror = () => {
      // 国内网络访问谷歌语音失败时不中断录音
    };
    try {
      rec.start();
    } catch {
      // ignore
    }
  }

  const maxDuration = Math.min(6500, Math.max(3800, targetText.length * 260));
  autoStopTimer = setTimeout(() => finalizeEvaluation(), maxDuration);
}
