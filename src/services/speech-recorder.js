import { store } from "../store/index.js";
import { escapeHtml, showToast } from "../utils/dom.js";
import { getAudioCtx, playSfx } from "./audio.js";
import { burstBeadParticles } from "./fx-canvas.js";
import { computeSpeakDurationMs, evaluatePronunciation } from "./speech-scoring.js";

let activeRecognition = null;
let activeMicCleanup = null;
let lastAudioObjectUrl = null;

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

  if (res.offlineMode) {
    const secStr = ((res.spokenMs || 0) / 1000).toFixed(1);
    const errReasonMap = {
      unsupported: "当前浏览器不支持内置语音识别，建议换用正版 Chrome 或 Edge 浏览器。",
      network:
        "浏览器语音服务返回网络错误（常见原因：1. 使用了 Brave / Arc 等无 Google 语音密钥的浏览器；2. VPN 规则模式未代理语音连接，请切到「全局/TUN 模式」或改用正版 Chrome）。",
      "not-allowed": "浏览器或系统未授予语音识别权限，请在浏览器地址栏左侧允许麦克风权限。",
      "service-not-allowed": "系统或浏览器禁用了语音识别服务（Safari 请在 macOS「系统设置 → 键盘」开启听写）。",
      "audio-capture": "未能捕获到麦克风音频，请检查麦克风设备是否正常连接。",
      "no-speech": "语音识别未检测到清晰英文，请靠近麦克风大声读完后再点停止。",
      "no-result": "录音已结束但语音服务未返回识别文字，可能是网速较慢或声音偏轻，请大声再试一次。"
    };
    const reasonText =
      errReasonMap[res.speechError] ||
      `浏览器语音识别未返回结果（原因：${escapeHtml(res.speechError || "未知")}），可回放对比标准音自查。`;
    return `
      <div class="speech-score-card score-mid">
        <div class="score-hero-row">
          <div class="score-ring-wrap">
            <svg class="score-ring-svg" viewBox="0 0 86 86">
              <circle class="score-ring-bg" cx="43" cy="43" r="36"></circle>
              <circle class="score-ring-fg" cx="43" cy="43" r="36"
                      stroke="${res.rankColor}"
                      stroke-dasharray="226.2"
                      stroke-dashoffset="${(226.2 * (1 - res.loudness / 100)).toFixed(1)}"></circle>
            </svg>
            <div class="score-ring-center">
              <span class="score-ring-num" style="font-size:1.35rem;">🎙️</span>
              <span class="score-rank-tag" style="background:${res.rankColor}">原声自查</span>
            </div>
          </div>

          <div style="flex:1;">
            <div style="font-weight:900; font-size:1.02rem; margin-bottom:4px;">${res.stars} ${escapeHtml(res.comment)}</div>
            <div style="font-size:0.8rem; color:var(--muted); font-weight:700; line-height:1.45;">
              ⚠️ <b>本次未打分</b>：${reasonText}
            </div>
          </div>
        </div>

        <div class="sub-metrics-grid" style="grid-template-columns: repeat(2, 1fr);">
          <div class="sub-metric-box">
            <div class="sub-metric-head"><span>🔊 录音音量</span><span>${res.loudness}%</span></div>
            <div class="sub-metric-bar"><div class="sub-metric-fill" style="width:${res.loudness}%; background:#CE849B;"></div></div>
          </div>
          <div class="sub-metric-box">
            <div class="sub-metric-head"><span>⏱️ 录音时长</span><span>${secStr} 秒</span></div>
            <div class="sub-metric-bar"><div class="sub-metric-fill" style="width:${Math.min(100, Math.round((res.spokenMs || 0) / 30))}%; background:#769EC4;"></div></div>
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
          <button class="btn btn-mic btn-sm" id="btn-score-retry">🎤 重新录制</button>
        </div>
      </div>
    `;
  }

  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - (res.score || 0) / 100);
  const diffHtml = res.wordDiffs
    .map((d) => {
      const cls = d.hit === true ? "word-hit" : d.hit === false ? "word-miss" : "";
      return `<span class="${cls}">${escapeHtml(d.word)}</span>`;
    })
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

  const maxDuration = computeSpeakDurationMs(targetText);
  const wordCount = String(targetText || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const isSentence = wordCount >= 2;
  const silenceAutoStopMs = isSentence ? 3000 : 1800;

  let finished = false;
  const startedAt = Date.now();
  let hasSpoken = false;
  let lastVoiceAt = startedAt;
  let peakVolume = 0.04;
  const recAlternatives = [];
  const finalSegments = [];
  let latestInterim = "";
  let speechError = null;
  let recordedAudioUrl = null;
  let mediaRecorder = null;
  const audioChunks = [];
  let micStream = null;
  let rafId = null;
  let autoStopTimer = null;
  let countdownTimer = null;

  const waveHost = document.getElementById("mic-wave-host");
  if (waveHost) {
    waveHost.innerHTML = `
      <div class="mic-live-wave mic-live-wave-inline">
        <div class="mic-live-info">
          <div style="font-size:0.88rem; font-weight:900; color:#BE185D;">
            🎙️ 正在录音：「${escapeHtml(targetText)}」 · ⏱️ <b id="mic-countdown-sec">${Math.ceil(maxDuration / 1000)}</b>s
          </div>
          <div id="mic-live-transcript" style="font-size:0.8rem; color:#4338CA; font-weight:700;"></div>
        </div>
        <div class="wave-bars" id="live-wave-bars">
          ${Array.from({ length: 12 }, () => `<span class="wave-bar"></span>`).join("")}
        </div>
        <button class="btn btn-primary btn-sm" id="btn-finish-speak">⏹️ 读完啦，立即打分！</button>
      </div>
    `;
  }

  countdownTimer = setInterval(() => {
    if (finished) return;
    const remainSec = Math.max(0, Math.ceil((maxDuration - (Date.now() - startedAt)) / 1000));
    const el = document.getElementById("mic-countdown-sec");
    if (el) el.textContent = String(remainSec);
  }, 250);

  const stopMediaAndGetUrl = () =>
    new Promise((resolve) => {
      if (rafId) cancelAnimationFrame(rafId);
      if (autoStopTimer) clearTimeout(autoStopTimer);
      if (countdownTimer) clearInterval(countdownTimer);
      if (waveHost) waveHost.innerHTML = "";
      const finishTracks = () => {
        if (micStream) micStream.getTracks().forEach((t) => t.stop());
        micStream = null;
      };
      if (mediaRecorder && mediaRecorder.state !== "inactive") {
        mediaRecorder.onstop = () => {
          if (audioChunks.length > 0) {
            if (lastAudioObjectUrl) {
              try {
                URL.revokeObjectURL(lastAudioObjectUrl);
              } catch {
                // ignore
              }
            }
            const blob = new Blob(audioChunks, { type: mediaRecorder.mimeType || "audio/webm" });
            recordedAudioUrl = URL.createObjectURL(blob);
            lastAudioObjectUrl = recordedAudioUrl;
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
      const recToStop = activeRecognition;
      activeRecognition = null;
      await new Promise((resolve) => {
        // VPN 场景下 Google 语音最终结果返回约需 500~1400ms，留足等待窗口
        const timer = setTimeout(resolve, 1500);
        recToStop.onend = () => {
          clearTimeout(timer);
          resolve();
        };
        try {
          recToStop.stop();
        } catch {
          clearTimeout(timer);
          resolve();
        }
      });
    }

    // 汇总所有已识别的最终片段与实时临时片段
    const combinedTranscript = [...finalSegments, latestInterim].join(" ").trim();
    if (combinedTranscript && recAlternatives.length === 0) {
      recAlternatives.push({ transcript: combinedTranscript, confidence: 0.85 });
    } else if (isSentence && combinedTranscript) {
      recAlternatives.unshift({ transcript: combinedTranscript, confidence: 0.88 });
    }

    const spokenMs = Date.now() - startedAt;
    const audioUrl = await stopMediaAndGetUrl();
    const result = evaluatePronunciation(targetText, recAlternatives, peakVolume, spokenMs);
    result.audioUrl = audioUrl;
    if (result.offlineMode) {
      result.speechError = speechError || "no-result";
    }
    store.setUi({ lastSpeechResult: result });

    if (result.offlineMode) {
      playSfx("pop");
    } else if (result.score >= 80) {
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
    if (countdownTimer) clearInterval(countdownTimer);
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
            const nowMs = Date.now();
            if (avg > 0.08) {
              hasSpoken = true;
              lastVoiceAt = nowMs;
            } else if (
              hasSpoken &&
              nowMs - startedAt >= 1200 &&
              nowMs - lastVoiceAt >= silenceAutoStopMs
            ) {
              finalizeEvaluation();
              return;
            }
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

  // 2. 并行尝试浏览器语音转文字（单词与句子均开启 interimResults，实时显示识别结果并兼容 VPN 延迟）
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    speechError = "unsupported";
  } else {
    const rec = new SpeechRec();
    activeRecognition = rec;
    rec.lang = "en-US";
    rec.continuous = isSentence;
    rec.interimResults = true;
    rec.maxAlternatives = 5;
    rec.onresult = (event) => {
      finalSegments.length = 0;
      let interim = "";
      let gotFinalWord = false;
      for (let i = 0; i < event.results.length; i++) {
        const r = event.results[i];
        if (r.isFinal) {
          finalSegments.push(r[0].transcript);
          if (!isSentence) {
            gotFinalWord = true;
            for (let j = 0; j < r.length; j++) {
              recAlternatives.push({
                transcript: r[j].transcript,
                confidence: r[j].confidence
              });
            }
          }
        } else {
          interim += r[0].transcript;
        }
      }
      latestInterim = interim.trim();
      const preview = [...finalSegments, latestInterim].join(" ").trim();
      if (preview) {
        hasSpoken = true;
        lastVoiceAt = Date.now();
      }
      const liveEl = document.getElementById("mic-live-transcript");
      if (liveEl && preview) {
        liveEl.textContent = `👂 已识别：${preview}`;
      }
      if (!isSentence && gotFinalWord) {
        finalizeEvaluation();
      }
    };
    rec.onerror = (ev) => {
      // 记录真实错误码（network / not-allowed / service-not-allowed / no-speech / audio-capture）但不中断录音
      if (ev && ev.error && ev.error !== "aborted") {
        speechError = ev.error;
      }
    };
    try {
      rec.start();
    } catch {
      speechError = "service-not-allowed";
    }
  }

  autoStopTimer = setTimeout(() => finalizeEvaluation(), maxDuration);
}
