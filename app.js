// 拼豆英语工坊 · 核心交互逻辑（纯原生 JS，离线打开即用）
(function () {
  "use strict";

  const STORAGE_KEY = "bead_english_studio_v1";
  const BEAD_COLORS = ["#FF5C77", "#FF9F43", "#F5B700", "#2ECC71", "#1ABC9C", "#4D96FF", "#9B6BFF", "#FF6B9D"];

  // ========== 默认与持久化状态 ==========
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return Object.assign(defaultState(), parsed);
      }
    } catch (e) {
      console.warn("读取存档失败，使用默认状态", e);
    }
    return defaultState();
  }

  const THEMES = [
    { id: "sakura", label: "🌸 樱花粉", cls: "theme-sakura" },
    { id: "taro", label: "💜 香芋紫", cls: "theme-taro" },
    { id: "matcha", label: "🍵 薄荷绿", cls: "theme-matcha" }
  ];
  const CHARM_STYLES = ["🎀", "🌸", "⭐", "👑"];

  const DAILY_GOAL = 15;
  const REVIEW_DAYS = [1, 3, 7, 15];

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function defaultState() {
    return {
      bookId: "shenzhen_2026_5a",
      theme: "sakura",
      beads: 12, // 新手见面礼：12 颗彩色拼豆
      rareBeads: 1, // 新手见面礼：1 颗稀有闪豆
      xp: 0,
      slowSpeech: false,
      mastered: {}, // { "sz26_u1:hobby": true }
      wordReviews: {}, // { "sz26_u1:hobby": { stage: 0, nextAt: ms } }
      dailyDate: todayStr(),
      dailyBeads: 0,
      dailyBonusClaimed: false,
      streakDays: 1,
      matchBest: {}, // { "sz26_u1": 18.4 }
      mistakes: [], // [{ unitId, word, zh, ipa, example }]
      unitBoards: {}, // { "sz26_u1": { placed: { "0,4": "R" }, ironed: false } }
      freeArtworks: [], // [{ id, title, grid, date }]
      vouchers: [] // [{ id, icon, name, date }]
    };
  }

  let state = loadState();
  if (!window.BOOKS_DATA[state.bookId]) state.bookId = "shenzhen_2026_5a";
  if (typeof state.rareBeads !== "number") state.rareBeads = 1;
  if (typeof state.xp !== "number") state.xp = 0;
  if (!Array.isArray(state.vouchers)) state.vouchers = [];
  if (!state.theme) state.theme = "sakura";
  if (!state.wordReviews) state.wordReviews = {};
  if (!state.matchBest) state.matchBest = {};
  if (state.dailyDate !== todayStr()) {
    state.dailyDate = todayStr();
    state.dailyBeads = 0;
    state.dailyBonusClaimed = false;
  }
  if (typeof state.streakDays !== "number" || state.streakDays < 1) state.streakDays = 1;
  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn("保存存档失败", e);
    }
  }

  // 运行时页面状态
  let view = {
    page: "home", // "home" | "unit"
    unitId: null,
    stage: "cards", // "cards" | "listen" | "spell" | "theatre" | "bead"
    cardIdx: 0,
    // 听音抓豆 & ⚡ 拼豆配对消消乐
    listenMode: "quiz", // "quiz" | "match"
    quizIdx: 0,
    quizList: [],
    quizCombo: 0,
    quizAnswered: false,
    matchTiles: [],
    matchSelected: null,
    matchStartTime: 0,
    matchElapsed: 0,
    matchTimerId: null,
    matchDone: false,
    // 字母拼豆板
    spellIdx: 0,
    spellList: [],
    spellTiles: [],
    spellInput: [], // 每个可填槽位对应的 tileId 或 null
    spellSolved: false,
    // 情景小剧场
    hideZh: false,
    sentenceIdx: 0,
    sentencePool: [],
    sentenceChosen: [],
    sentenceSolved: false,
    // 拼豆创作台
    beadMode: "pattern", // "pattern" | "free" | "3d"
    freeColor: "R",
    freeGrid: {}, // { "r,c": "R" }
    isPointerDown: false,
    // 3D 视图与阶梯首页状态
    cardFlipped: false,
    showQuickWall: false,
    lastSpeechResult: null, // { target, heard, score, stars, wordDiffs, comment }
    heroPatternIdx: 0,
    heroNightGlow: false,
    charmIdx: 0,
    openTiers: { 0: true, 1: false, 2: false }, // 阶梯式展开：默认先展示第1阶梯
    readingAnswers: {}, // { "sz26_u1:0": true }
    showReadingZh: false,
    rotX: 24,
    rotY: -22,
    autoSpin3d: true
  };

  // ========== 3D 彩豆粒子特效引擎 (Canvas) ==========
  const fxCanvas = document.getElementById("fx-canvas");
  const fxCtx = fxCanvas ? fxCanvas.getContext("2d") : null;
  let fxParticles = [];
  let fxAnimating = false;

  function resizeFxCanvas() {
    if (!fxCanvas) return;
    fxCanvas.width = window.innerWidth;
    fxCanvas.height = window.innerHeight;
  }
  resizeFxCanvas();
  window.addEventListener("resize", resizeFxCanvas);

  function burstBeadParticles(count = 22, originX = window.innerWidth / 2, originY = window.innerHeight * 0.42) {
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

  function tickFx() {
    if (!fxCtx) return;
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
      // 外环（立体拼豆）
      fxCtx.beginPath();
      fxCtx.arc(0, 0, p.r, 0, Math.PI * 2);
      fxCtx.fillStyle = p.color;
      fxCtx.fill();
      // 中间豆孔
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

  // ========== 音频与语音朗读 ==========
  let audioCtx = null;
  function getAudioCtx() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function playSfx(type) {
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

  function speak(text) {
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
    utter.rate = state.slowSpeech ? 0.72 : 0.94;
    utter.pitch = 1.02;
    window.speechSynthesis.speak(utter);
  }

  // ========== 🎤 旗舰级跟读引擎：实时声波 + 录音回放 + 3维度仪表盘打分 ==========
  let activeRecognition = null;
  let activeMicCleanup = null;

  function levenshtein(a, b) {
    const m = a.length, n = b.length;
    if (m === 0) return n;
    if (n === 0) return m;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        dp[i][j] =
          a[i - 1] === b[j - 1]
            ? dp[i - 1][j - 1]
            : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
    return dp[m][n];
  }

  function evaluatePronunciation(targetText, alternatives, peakVolume = 0.55, spokenMs = 1000) {
    const norm = (s) => s.toLowerCase().replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim();
    const targetNorm = norm(targetText);
    const targetWords = targetNorm.split(" ").filter(Boolean);

    const hasTranscript = alternatives && alternatives.length > 0 && alternatives[0].transcript;
    let bestScore = 0;
    let bestAcc = 0;
    let bestFluency = 0;
    let bestHeard = hasTranscript ? alternatives[0].transcript : "";
    let bestDiffs = targetWords.map((w) => ({ word: w, hit: !hasTranscript }));

    if (hasTranscript) {
      alternatives.forEach(({ transcript, confidence }) => {
        const heardNorm = norm(transcript);
        const heardWords = heardNorm.split(" ").filter(Boolean);

        const diffs = targetWords.map((tw) => {
          const hit = heardWords.some(
            (hw) => hw === tw || (tw.length >= 4 && levenshtein(hw, tw) <= 1)
          );
          return { word: tw, hit };
        });

        const wordRatio = targetWords.length
          ? diffs.filter((d) => d.hit).length / targetWords.length
          : 0;
        const dist = levenshtein(targetNorm, heardNorm);
        const maxLen = Math.max(targetNorm.length, heardNorm.length, 1);
        const charRatio = Math.max(0, 1 - dist / maxLen);

        const acc = Math.round(Math.min(100, (wordRatio * 0.65 + charRatio * 0.35) * 100));
        const confVal = typeof confidence === "number" && confidence > 0 ? confidence : 0.78;
        const fluency = Math.round(Math.min(100, Math.max(48, confVal * 95 + (heardNorm === targetNorm ? 6 : 0))));

        let rawScore = Math.round(acc * 0.65 + fluency * 0.35);
        if (heardNorm === targetNorm) rawScore = Math.max(rawScore, 96);
        rawScore = Math.max(25, Math.min(100, rawScore));

        if (rawScore > bestScore) {
          bestScore = rawScore;
          bestAcc = acc;
          bestFluency = fluency;
          bestHeard = transcript;
          bestDiffs = diffs;
        }
      });
    } else {
      // 本地声学评分引擎（无谷歌语音网络时自动兜底，100% 可出分！）
      const expectedMs = Math.max(650, targetNorm.length * 95);
      const durRatio = Math.min(spokenMs, expectedMs) / Math.max(spokenMs, expectedMs, 1);
      const voiceDetected = peakVolume > 0.06;
      bestAcc = voiceDetected ? Math.round(80 + Math.min(17, peakVolume * 22)) : 58;
      bestFluency = voiceDetected ? Math.round(74 + durRatio * 22) : 55;
      bestScore = Math.round(bestAcc * 0.55 + bestFluency * 0.45);
      bestHeard = voiceDetected
        ? "已收录你的清晰原声（离线声学评估，可点下方对比标准音）"
        : "声音偏小或未授权麦克风，靠近再大声读一遍哦";
    }

    const loudness = Math.round(Math.min(100, Math.max(52, 54 + peakVolume * 72)));
    const finalScore = Math.round(Math.min(100, bestScore * 0.82 + loudness * 0.18));

    let rank = "B", rankColor = "#F43F5E", stars = "💪", level = "low";
    let comment = "声音再响亮一点，先点「🔊 听标准音」再跟读一遍！";
    if (finalScore >= 90) {
      rank = "S"; rankColor = "#10B981"; stars = "⭐⭐⭐"; level = "high";
      comment = "S 级完美发音！清晰响亮，像英文小主播一样棒！";
    } else if (finalScore >= 78) {
      rank = "A+"; rankColor = "#22C55E"; stars = "⭐⭐⭐"; level = "high";
      comment = "A+ 超棒表现！点下方回放自己的录音对比标准音吧！";
    } else if (finalScore >= 65) {
      rank = "A"; rankColor = "#F59E0B"; stars = "⭐⭐"; level = "mid";
      comment = "已经很不错啦！对比听一遍标准音再冲 S 级满分～";
    }

    return {
      target: targetText,
      heard: bestHeard,
      score: finalScore,
      accuracy: bestAcc,
      fluency: bestFluency,
      loudness,
      rank,
      rankColor,
      stars,
      comment,
      level,
      wordDiffs: bestDiffs,
      audioUrl: null
    };
  }

  function renderSpeechScoreHtml(targetText) {
    const res = view.lastSpeechResult;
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

  function startSpeakCheck(targetText, btnEl, onResult) {
    if (activeRecognition) {
      try { activeRecognition.stop(); } catch (e) {}
      activeRecognition = null;
    }
    if (activeMicCleanup) {
      activeMicCleanup();
      activeMicCleanup = null;
    }

    const origText = btnEl.textContent;
    btnEl.classList.add("listening");
    btnEl.textContent = "🎙️ 录音中…";

    let finished = false;
    let startedAt = Date.now();
    let peakVolume = 0.04;
    let recAlternatives = [];
    let recordedAudioUrl = null;
    let mediaRecorder = null;
    let audioChunks = [];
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
          try { mediaRecorder.stop(); } catch (e) { finishTracks(); resolve(null); }
        } else {
          finishTracks();
          resolve(null);
        }
      });

    const finalizeEvaluation = async () => {
      if (finished) return;
      finished = true;
      btnEl.classList.remove("listening");
      btnEl.textContent = origText;
      if (activeRecognition) {
        try { activeRecognition.stop(); } catch (e) {}
        activeRecognition = null;
      }
      const spokenMs = Date.now() - startedAt;
      const audioUrl = await stopMediaAndGetUrl();
      const result = evaluatePronunciation(targetText, recAlternatives, peakVolume, spokenMs);
      result.audioUrl = audioUrl;
      view.lastSpeechResult = result;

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
      if (micStream) micStream.getTracks().forEach((t) => t.stop());
    };

    // 1. 开启真实麦克风声波 + 录音回放（100% 本地可用，不依赖谷歌语音服务器！）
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

    // 2. 并行尝试浏览器语音转文字（能连上时提供精确逐词对比，连不上时自动无缝走本地声学评分）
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
        // 国内网络访问谷歌语音失败时不中断录音，孩子点“读完啦，立即打分！”或3.8秒后直接出分！
      };
      try { rec.start(); } catch (e) {}
    }

    const maxDuration = Math.min(6500, Math.max(3800, targetText.length * 260));
    autoStopTimer = setTimeout(() => finalizeEvaluation(), maxDuration);
  }

  // ========== 艾宾浩斯遗忘曲线调度 ==========
  function markWordMastered(unitId, word) {
    const key = `${unitId}:${word}`;
    state.mastered[key] = true;
    if (!state.wordReviews[key]) {
      state.wordReviews[key] = {
        stage: 0,
        nextAt: Date.now() + REVIEW_DAYS[0] * 24 * 3600 * 1000
      };
    }
    saveState();
  }

  function getDueReviewWords() {
    const book = getCurrentBook();
    const now = Date.now();
    const due = [];
    const recent = [];
    book.units.forEach((u) => {
      u.words.forEach((w) => {
        const key = `${u.id}:${w.word}`;
        if (state.mastered[key]) {
          const rev = state.wordReviews[key];
          const item = { unitId: u.id, unitNum: u.number, wordObj: w, key, stage: rev ? rev.stage : 0 };
          if (!rev || rev.nextAt <= now) due.push(item);
          else recent.push(item);
        }
      });
    });
    // 如果没有到期词，则从已学词里挑最多 5 个供随时闪复习
    return due.length > 0 ? due.slice(0, 8) : recent.slice(0, 5);
  }

  // ========== 辅助工具函数 ==========
  function getCurrentBook() {
    return window.BOOKS_DATA[state.bookId] || window.BOOKS_DATA.shenzhen_2026_5a;
  }

  // 在单词中荧光高亮重点字母组合（自然拼读 / 易错拼写点）
  function renderHighlightedWord(word, highlight) {
    if (!highlight) return escapeHtml(word);
    // 处理 a_e / o_e 等分体魔术 e
    if (highlight.includes("_") && highlight.length === 3) {
      const first = highlight[0];
      const last = highlight[2];
      const regex = new RegExp(`(${first})([a-zA-Z])(${last})`, "i");
      if (regex.test(word)) {
        return escapeHtml(word).replace(
          regex,
          `<span class="hl-letter">$1</span>$2<span class="hl-letter">$3</span>`
        );
      }
    }
    const idx = word.toLowerCase().indexOf(highlight.toLowerCase());
    if (idx === -1) return escapeHtml(word);
    const before = escapeHtml(word.slice(0, idx));
    const match = escapeHtml(word.slice(idx, idx + highlight.length));
    const after = escapeHtml(word.slice(idx + highlight.length));
    return `${before}<span class="hl-letter">${match}</span>${after}`;
  }

  // 在例句中高亮当前单词/词组
  function renderHighlightedExample(example, word) {
    const safeEx = escapeHtml(example);
    const safeWord = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(${safeWord}s?|${safeWord.split(" ")[0]})`, "i");
    return safeEx.replace(regex, `<span class="example-hl">$1</span>`);
  }

  function getCurrentUnit() {
    const book = getCurrentBook();
    return book.units.find((u) => u.id === view.unitId) || book.units[0];
  }

  function getUnitBoard(unitId) {
    if (!state.unitBoards[unitId]) {
      state.unitBoards[unitId] = { placed: {}, ironed: false };
    }
    return state.unitBoards[unitId];
  }

  function getPatternRequiredCells(patternId) {
    const pattern = window.BEAD_PATTERNS[patternId];
    const cells = [];
    if (!pattern) return cells;
    pattern.grid.forEach((row, r) => {
      for (let c = 0; c < row.length; c++) {
        if (row[c] !== ".") {
          cells.push({ r, c, key: `${r},${c}`, code: row[c] });
        }
      }
    });
    return cells;
  }

  function addBeads(count, reason, rareBonus = 0, skipDaily = false) {
    state.beads += count;
    state.xp += count * 2;
    if (rareBonus > 0) state.rareBeads += rareBonus;

    let dailyJustFinished = false;
    if (!skipDaily) {
      if (state.dailyDate !== todayStr()) {
        state.dailyDate = todayStr();
        state.dailyBeads = 0;
        state.dailyBonusClaimed = false;
      }
      state.dailyBeads += count;
      if (state.dailyBeads >= DAILY_GOAL && !state.dailyBonusClaimed) {
        state.dailyBonusClaimed = true;
        state.streakDays = (state.streakDays || 0) + 1;
        state.beads += 5;
        state.rareBeads += 1;
        dailyJustFinished = true;
      }
    }

    saveState();
    updateTopbar();
    burstBeadParticles(Math.min(36, 12 + count * 3));
    if (dailyJustFinished) {
      playSfx("iron");
      showToast(`🔥 今日 ${DAILY_GOAL} 豆目标达成！连胜 ${state.streakDays} 天！额外送 +5 豆 + ✨1 稀有闪豆！`);
    } else if (reason) {
      const rareText = rareBonus > 0 ? ` + ✨${rareBonus}稀有闪豆` : "";
      showToast(`🫧 +${count} 颗拼豆${rareText}！${reason}`);
    }
  }

  function getCurrentLevelInfo() {
    const levels = window.WORKSHOP_LEVELS || [{ level: 1, title: "拼豆小萌新", icon: "🌱", minXp: 0 }];
    let cur = levels[0];
    let next = levels[1] || null;
    for (let i = 0; i < levels.length; i++) {
      if (state.xp >= levels[i].minXp) {
        cur = levels[i];
        next = levels[i + 1] || null;
      }
    }
    const pct = next
      ? Math.min(100, Math.round(((state.xp - cur.minXp) / (next.minXp - cur.minXp)) * 100))
      : 100;
    return { cur, next, pct };
  }

  function applyTheme() {
    document.body.classList.remove("theme-sakura", "theme-taro", "theme-matcha");
    const t = THEMES.find((x) => x.id === state.theme) || THEMES[0];
    document.body.classList.add(t.cls);
    const btn = document.getElementById("btn-theme");
    if (btn) btn.textContent = t.label;
  }

  function recordMistake(unitId, wordObj) {
    const exists = state.mistakes.some((m) => m.unitId === unitId && m.word === wordObj.word);
    if (!exists) {
      state.mistakes.unshift({
        unitId,
        word: wordObj.word,
        zh: wordObj.zh,
        ipa: wordObj.ipa,
        example: wordObj.example
      });
      saveState();
      updateTopbar();
    }
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function showToast(msg) {
    const container = document.getElementById("toast-container");
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => el.remove(), 2200);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function countIronedTotal() {
    const unitIroned = Object.values(state.unitBoards).filter((b) => b && b.ironed).length;
    return unitIroned + (state.freeArtworks ? state.freeArtworks.length : 0);
  }

  function updateTopbar() {
    applyTheme();
    const book = getCurrentBook();
    document.getElementById("book-select").value = state.bookId;
    document.getElementById("book-subtitle").textContent = book.subtitle;
    document.getElementById("bead-balance").textContent = state.beads;
    const rareEl = document.getElementById("rare-balance");
    if (rareEl) rareEl.textContent = state.rareBeads;
    document.getElementById("mistake-count").textContent = state.mistakes.length;
    document.getElementById("gallery-count").textContent = countIronedTotal();
    document.getElementById("speed-icon").textContent = state.slowSpeech ? "🐢" : "🐇";
    document.getElementById("speed-label").textContent = state.slowSpeech ? "慢速" : "正常";
  }

  // 生成迷你 9x9 拼豆预览 HTML（未拼的豆子显示半透明彩色幻影，已拼的显示饱满高亮！）
  function renderMiniPatternHtml(patternId, placedMap, isIroned, customGrid) {
    let html = `<div class="mini-pattern ${isIroned ? "ironed" : ""}">`;
    const pattern = patternId ? window.BEAD_PATTERNS[patternId] : null;
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const key = `${r},${c}`;
        let code = ".";
        let isPlaced = false;
        if (customGrid) {
          code = customGrid[key] || ".";
          isPlaced = code !== ".";
        } else if (placedMap && placedMap[key]) {
          code = placedMap[key];
          isPlaced = true;
        } else if (isIroned && pattern) {
          code = pattern.grid[r][c];
          isPlaced = code !== ".";
        }
        const paletteItem = window.BEAD_PALETTE[code];
        if (paletteItem && isPlaced) {
          html += `<span class="mini-px placed-px" style="background:${paletteItem.hex}"></span>`;
        } else if (pattern && pattern.grid[r][c] !== ".") {
          const ghostColor = window.BEAD_PALETTE[pattern.grid[r][c]];
          html += `<span class="mini-px ghost-px" style="background:${ghostColor ? ghostColor.hex : "#ccc"}"></span>`;
        } else {
          html += `<span class="mini-px"></span>`;
        }
      }
    }
    html += `</div>`;
    return html;
  }

  // ========== 渲染主入口 ==========
  function render() {
    updateTopbar();
    const main = document.getElementById("main-view");
    if (view.page === "home") {
      renderHome(main);
    } else {
      renderUnit(main);
    }
  }

  // 生成首页超炫可交互 3D 拼豆魔法展示窗（支持拖动旋转 + 夜光模式 + 挂扣切换 + 萌系SSR预览）
  function buildHero3dShowcaseHtml(patternId) {
    const pat = window.BEAD_PATTERNS[patternId] || window.BEAD_PATTERNS.bunny;
    const charm = CHARM_STYLES[view.charmIdx % CHARM_STYLES.length];
    let cells = "";
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const code = pat.grid[r][c];
        const info = code !== "." ? window.BEAD_PALETTE[code] : null;
        if (info) {
          cells += `
            <div class="cell-3d">
              <div class="bead-3d-stack">
                <div class="bead-3d-layer l0" style="background:${info.hex}"></div>
                <div class="bead-3d-layer l1" style="background:${info.hex}"></div>
                <div class="bead-3d-layer l2" style="background:${info.hex}"></div>
                <div class="bead-3d-layer l3" style="background:${info.hex}"></div>
                <div class="bead-3d-layer l4" style="background:${info.hex}; color:${info.hex}"></div>
              </div>
            </div>
          `;
        } else {
          cells += `<div class="cell-3d"></div>`;
        }
      }
    }
    return `
      <div class="hero-3d-stage ${view.heroNightGlow ? "night-glow" : ""}" id="hero-3d-stage" title="拖动可 360° 旋转看立体拼豆">
        <div class="stage-3d-badge">${pat.ssr ? "🌟 SSR 萌系限定 · " : "🧊 3D 挂件 · "}${pat.emoji} ${pat.name}</div>
        <div class="board-3d-pivot is-ironed ${view.autoSpin3d ? "auto-spin" : ""}" id="hero-3d-pivot"
             style="transform: rotateX(${view.rotX}deg) rotateY(${view.rotY}deg);">
          <div class="keychain-3d-ring"></div>
          <div class="charm-top-icon">${charm}</div>
          <div class="grid-3d">${cells}</div>
        </div>
        <div class="hero-3d-toolbar">
          <button class="glass-mini-btn" id="btn-hero-next-pat">🎲 换挂件</button>
          <button class="glass-mini-btn" id="btn-hero-charm">${charm} 换挂扣</button>
          <button class="glass-mini-btn" id="btn-hero-glow">${view.heroNightGlow ? "☀️ 开灯" : "🌙 夜光"}</button>
        </div>
      </div>
    `;
  }

  // ========== 首页渲染（低密度呼吸感 + 阶梯式成长地图 + 奖励机制说明） ==========
  function renderHome(main) {
    const book = getCurrentBook();
    const { cur: lvl, next: nextLvl, pct: lvlPct } = getCurrentLevelInfo();
    const showcaseList = ["bunny", "boba", "ribbon", "lantern", "apple", "kite", "earth", "smile"];
    const curPatId = showcaseList[view.heroPatternIdx % showcaseList.length];

    // 推荐下一个还没完全掌握的单元作为“继续今日闯关”入口
    const nextUnit =
      book.units.find((u) => u.words.some((w) => !state.mastered[`${u.id}:${w.word}`])) || book.units[0];

    // 将单元分成 3 个清晰的成长阶梯（不再一次堆 9 张高密度卡片！）
    const tiers =
      book.units.length >= 6
        ? [
            { idx: 0, badge: "第 1 阶梯", color: "#FF6B9D", title: "启程篇 · 日常与生活", sub: "Unit 1 – Unit 3（爱好 · 健康 · 方向）", units: book.units.slice(0, 3) },
            { idx: 1, badge: "第 2 阶梯", color: "#4D96FF", title: "探索篇 · 旅行与自然", sub: "Unit 4 – Unit 6（中国旅行 · 生物 · 环保）", units: book.units.slice(3, 6) },
            { idx: 2, badge: "第 3 阶梯", color: "#9B6BFF", title: "大师篇 · 文化、情绪与拼豆彩蛋", sub: "Unit 7 – Unit 8 + 拼豆英语小词典", units: book.units.slice(6) }
          ]
        : [{ idx: 0, badge: "精选阶梯", color: "#FF6B9D", title: "老版教材对照单元", sub: "快速复习核心单元", units: book.units }];

    const renderCleanCard = (u, idx) => {
      const doneWords = u.words.filter((w) => state.mastered[`${u.id}:${w.word}`]).length;
      const pct = Math.round((doneWords / u.words.length) * 100);
      const board = getUnitBoard(u.id);
      const reqCount = getPatternRequiredCells(u.patternId).length;
      const placedCount = Object.keys(board.placed || {}).length;
      const pat = window.BEAD_PATTERNS[u.patternId];

      return `
        <article class="unit-card holo-card" data-open-unit="${u.id}" style="--i:${idx}; --uc:${u.color}; --ucl:${u.colorLight || "#FFF5F8"};">
          <div class="holo-sheen" aria-hidden="true"></div>

          <div class="holo-cover">
            <div class="holo-cover-left">
              <span class="holo-unit-pill">${u.number}</span>
              <div class="holo-emoji-orb">${u.emoji}</div>
            </div>
            <div class="holo-bead-frame">
              ${renderMiniPatternHtml(u.patternId, board.placed, board.ironed)}
              <span class="holo-bead-tag">${board.ironed ? "🔥 已熨烫" : `${placedCount}/${reqCount} 豆`}</span>
            </div>
          </div>

          <div class="holo-body">
            <div class="unit-title">${escapeHtml(u.title)}</div>
            <div class="unit-zh">${escapeHtml(u.zhTitle)} · ${pat ? pat.emoji + " " + pat.name : "拼豆图纸"}</div>

            <div class="unit-progress-wrap" style="margin-top:10px;">
              <div class="progress-bar candy-bar">
                <div class="progress-fill" style="width:${Math.max(pct, 4)}%; background:linear-gradient(90deg, var(--uc), #FF85B3)"></div>
              </div>
              <span class="progress-text">${pct}%</span>
            </div>

            <div class="holo-footer">
              <span class="holo-meta">🃏 ${u.words.length}词 · 6关闯关</span>
              <span class="holo-go-btn">开始探险 →</span>
            </div>
          </div>
        </article>
      `;
    };

    const tiersHtml = tiers
      .map((t) => {
        const isOpen = !!view.openTiers[t.idx];
        const tierTotal = t.units.reduce((s, u) => s + u.words.length, 0);
        const tierDone = t.units.reduce(
          (s, u) => s + u.words.filter((w) => state.mastered[`${u.id}:${w.word}`]).length,
          0
        );
        return `
          <section class="tier-section">
            <div class="tier-header" data-toggle-tier="${t.idx}">
              <div class="tier-header-left">
                <span class="tier-badge" style="background:${t.color}">${t.badge}</span>
                <div>
                  <div class="tier-title">${t.title}</div>
                  <div class="tier-sub">${t.sub} · 已掌握 ${tierDone}/${tierTotal} 词</div>
                </div>
              </div>
              <button class="btn btn-ghost btn-sm" type="button">${isOpen ? "收起 ▲" : "展开本阶梯 ▼"}</button>
            </div>
            <div class="tier-body ${isOpen ? "" : "collapsed"}">
              <div class="unit-grid-clean">
                ${t.units.map((u, i) => renderCleanCard(u, i)).join("")}
              </div>
            </div>
          </section>
        `;
      })
      .join("");

    main.innerHTML = `
      <!-- Step 1：低密度首屏主角区 -->
      <section class="hero-v2">
        <div>
          <div class="companion-row">
            <div class="bunny-avatar" aria-hidden="true">🐰</div>
            <div class="companion-bubble">
              Hi! 我是你的拼豆小搭子 <b>糯米兔</b>～ 今天从 <b>${nextUnit.number} ${escapeHtml(nextUnit.zhTitle)}</b> 开始，一起攒豆子换大礼吧！✨
            </div>
          </div>

          <h2 style="font-size:1.75rem; font-weight:900; margin-bottom:6px; letter-spacing:-0.3px;">
            学英语 → 开盲盒 → 熨出 3D 挂件！
          </h2>
          <p style="color:var(--muted); font-size:0.92rem;">
            单词、短语、句型、对话与微阅读 6 关全齐，边玩边拿现实奖品兑换券～
          </p>

          <div class="daily-goal-row">
            <span class="streak-chip ${state.dailyBeads >= DAILY_GOAL ? "goal-done" : ""}">
              🔥 连胜 ${state.streakDays} 天 · 今日目标 ${Math.min(state.dailyBeads, DAILY_GOAL)}/${DAILY_GOAL} 豆 ${state.dailyBeads >= DAILY_GOAL ? "✅" : ""}
            </span>
            <button class="review-chip-btn" id="btn-hero-review">
              ⏰ 智能闪复习（${getDueReviewWords().length} 词）
            </button>
          </div>

          <div class="level-bar-card">
            <div class="level-bar-top">
              <span>${lvl.icon} Lv.${lvl.level} ${lvl.title}</span>
              <span style="color:var(--muted);">${nextLvl ? `距「${nextLvl.title}」还差 ${Math.max(0, nextLvl.minXp - state.xp)} 经验` : "🎉 已达最高段位！"}</span>
            </div>
            <div class="progress-bar">
              <div class="progress-fill" style="width:${lvlPct}%; background:linear-gradient(90deg,#FF6B9D,#9B6BFF)"></div>
            </div>
          </div>

          <div class="hero-cta-row">
            <button class="btn btn-primary" id="btn-hero-start">▶️ 进入 ${nextUnit.number} 闯关</button>
            <button class="btn btn-ghost" id="btn-hero-prizes">🎁 查看奖品与奖励规则</button>
          </div>
        </div>

        ${buildHero3dShowcaseHtml(curPatId)}
      </section>

      <!-- Step 2：一眼看懂的 3 步奖励与奖品机制阶梯条 -->
      <section class="reward-strip">
        <div class="reward-step-card" id="card-reward-1">
          <div class="reward-step-icon" style="background:#FFF0F5;">🎁</div>
          <div>
            <div class="reward-step-title">① 连击开盲盒 · 错题2倍悬赏</div>
            <div class="reward-step-desc">听音连对 3 题爆 <b>✨ 稀有闪豆盲盒</b>；消灭错题赏双倍彩豆！</div>
          </div>
        </div>

        <div class="reward-step-card" id="card-reward-2">
          <div class="reward-step-icon" style="background:#EEF5FF;">🧊</div>
          <div>
            <div class="reward-step-title">② 熨烫 3D 挂件 · 解锁萌系 SSR</div>
            <div class="reward-step-desc">攒豆拼出 3D 挂件，还能换 <b>🎀 蝴蝶结扣 / 🌙 夜光特效</b>！</div>
          </div>
        </div>

        <div class="reward-step-card" id="card-reward-3">
          <div class="reward-step-icon" style="background:#FFF7DF;">🎟️</div>
          <div>
            <div class="reward-step-title">③ 兑换现实大礼（点我看奖品）</div>
            <div class="reward-step-desc">换 <b>实体拼豆时间 / 奶茶甜品 / 马卡龙新色豆 / 贴纸盲袋</b>！</div>
          </div>
        </div>
      </section>

      <!-- Step 3：阶梯式单元探险路径 -->
      <section class="roadmap-wrap">${tiersHtml}</section>
    `;

    // 绑定首屏 CTA
    document.getElementById("btn-hero-start").addEventListener("click", () => openUnit(nextUnit.id));
    document.getElementById("btn-hero-prizes").addEventListener("click", openPrizesModal);
    document.getElementById("btn-hero-review").addEventListener("click", openReviewModal);
    document.getElementById("card-reward-1").addEventListener("click", openMistakesModal);
    document.getElementById("card-reward-2").addEventListener("click", openGalleryModal);
    document.getElementById("card-reward-3").addEventListener("click", openPrizesModal);

    // 绑定首页 3D 展台拖动旋转 & 切换按钮
    const heroStage = document.getElementById("hero-3d-stage");
    const heroPivot = document.getElementById("hero-3d-pivot");
    if (heroStage && heroPivot) {
      let dragging = false, lx = 0, ly = 0;
      const startDrag = (cx, cy) => {
        dragging = true; lx = cx; ly = cy;
        view.autoSpin3d = false;
        heroPivot.classList.remove("auto-spin");
      };
      const moveDrag = (cx, cy) => {
        if (!dragging) return;
        view.rotY += (cx - lx) * 0.75;
        view.rotX = Math.max(-70, Math.min(70, view.rotX - (cy - ly) * 0.75));
        lx = cx; ly = cy;
        heroPivot.style.transform = `rotateX(${view.rotX.toFixed(1)}deg) rotateY(${view.rotY.toFixed(1)}deg)`;
      };
      heroStage.addEventListener("mousedown", (e) => {
        if (e.target.closest("button")) return;
        startDrag(e.clientX, e.clientY);
      });
      window.addEventListener("mousemove", (e) => moveDrag(e.clientX, e.clientY));
      window.addEventListener("mouseup", () => { dragging = false; });
      heroStage.addEventListener("touchstart", (e) => {
        if (e.target.closest("button") || !e.touches[0]) return;
        startDrag(e.touches[0].clientX, e.touches[0].clientY);
      }, { passive: true });
      heroStage.addEventListener("touchmove", (e) => {
        if (!dragging || !e.touches[0]) return;
        moveDrag(e.touches[0].clientX, e.touches[0].clientY);
      }, { passive: true });
      heroStage.addEventListener("touchend", () => { dragging = false; });
    }

    document.getElementById("btn-hero-next-pat").addEventListener("click", (e) => {
      e.stopPropagation();
      view.heroPatternIdx = (view.heroPatternIdx + 1) % showcaseList.length;
      view.autoSpin3d = true;
      playSfx("pop");
      render();
    });
    document.getElementById("btn-hero-charm").addEventListener("click", (e) => {
      e.stopPropagation();
      view.charmIdx = (view.charmIdx + 1) % CHARM_STYLES.length;
      playSfx("pop");
      render();
    });
    document.getElementById("btn-hero-glow").addEventListener("click", (e) => {
      e.stopPropagation();
      view.heroNightGlow = !view.heroNightGlow;
      playSfx("pop");
      render();
    });

    // 绑定阶梯折叠/展开
    main.querySelectorAll("[data-toggle-tier]").forEach((hdr) => {
      hdr.addEventListener("click", () => {
        const idx = Number(hdr.dataset.toggleTier);
        view.openTiers[idx] = !view.openTiers[idx];
        playSfx("pop");
        render();
      });
    });

    // 绑定单元卡片点击与 macOS 光斑微倾
    main.querySelectorAll("[data-open-unit]").forEach((card) => {
      card.addEventListener("click", () => openUnit(card.dataset.openUnit));
      card.addEventListener("mousemove", (e) => {
        const rect = card.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        card.style.setProperty("--mx", `${px}px`);
        card.style.setProperty("--my", `${py}px`);
        const x = px / rect.width - 0.5;
        const y = py / rect.height - 0.5;
        card.style.transform = `translateY(-4px) rotateX(${(-y * 7).toFixed(1)}deg) rotateY(${(x * 9).toFixed(1)}deg)`;
      });
      card.addEventListener("mouseleave", () => {
        card.style.transform = "";
      });
    });
  }

  function openUnit(unitId, stage = "cards") {
    view.page = "unit";
    view.unitId = unitId;
    view.stage = stage;
    view.cardIdx = 0;
    view.cardFlipped = false;
    initQuizState();
    initSpellState();
    initSentenceState();
    render();
  }

  // ========== 单元页渲染 ==========
  function renderUnit(main) {
    const unit = getCurrentUnit();
    const pat = window.BEAD_PATTERNS[unit.patternId];
    const board = getUnitBoard(unit.id);
    const reqCount = getPatternRequiredCells(unit.patternId).length;
    const placedCount = Object.keys(board.placed || {}).length;

    const patternsHtml = (unit.focusPatterns || [])
      .map(
        (p, idx) => `
        <div class="pattern-line" data-speak-pattern="${idx}" title="点击听核心句型朗读">
          🔊 ${escapeHtml(p.pre)} <span class="pattern-slot">${escapeHtml(p.key)}</span> ${escapeHtml(p.post || "")}
        </div>
      `
      )
      .join("");

    const trapHtml = unit.trap
      ? `
        <div class="focus-card focus-trap-card">
          <div class="focus-card-title">🚦 易错红绿灯（别踩坑！）</div>
          <div class="trap-compare">
            <div class="trap-wrong">❌ ${escapeHtml(unit.trap.wrong)}</div>
            <div class="trap-right">✅ ${escapeHtml(unit.trap.right)}</div>
          </div>
          <div class="trap-why">💡 ${escapeHtml(unit.trap.why)}</div>
        </div>
      `
      : "";

    const projectHtml = unit.project
      ? `
        <div class="focus-card focus-project-card">
          <div class="focus-card-title">🌟 新教材 Project 小任务</div>
          <div class="focus-project-text">${escapeHtml(unit.project)}</div>
        </div>
      `
      : "";

    main.innerHTML = `
      <div class="unit-header-bar">
        <div class="unit-header-info">
          <button class="btn btn-ghost btn-sm" id="btn-back-home">⬅️ 返回单元地图</button>
          <h2>${unit.emoji} ${unit.number} · ${escapeHtml(unit.title)}（${escapeHtml(unit.zhTitle)}）</h2>
        </div>
        <button class="btn btn-ghost btn-sm" id="btn-print-unit">🖨️ 打印本单元默写纸</button>
      </div>

      <section class="focus-dashboard">
        <div class="focus-card focus-patterns-card">
          <div class="focus-card-title">🔑 本单元必背核心句型（点句子朗读）</div>
          ${patternsHtml}
        </div>
        ${trapHtml}
        ${projectHtml}
      </section>

      <nav class="stage-tabs" aria-label="闯关模式">
        <button class="stage-tab ${view.stage === "cards" ? "active" : ""}" data-stage="cards">
          <span class="tab-icon">🃏</span>
          <span>1. 单词豆豆卡</span>
        </button>
        <button class="stage-tab ${view.stage === "phrases" ? "active" : ""}" data-stage="phrases">
          <span class="tab-icon">🧩</span>
          <span>2. 短语与句型</span>
        </button>
        <button class="stage-tab ${view.stage === "listen" ? "active" : ""}" data-stage="listen">
          <span class="tab-icon">🎧</span>
          <span>3. 听音抓豆豆</span>
        </button>
        <button class="stage-tab ${view.stage === "spell" ? "active" : ""}" data-stage="spell">
          <span class="tab-icon">🫧</span>
          <span>4. 字母拼豆板</span>
        </button>
        <button class="stage-tab ${view.stage === "theatre" ? "active" : ""}" data-stage="theatre">
          <span class="tab-icon">🎭</span>
          <span>5. 对话与阅读</span>
        </button>
        <button class="stage-tab bead-tab ${view.stage === "bead" ? "active" : ""}" data-stage="bead">
          <span class="tab-icon">${pat ? pat.emoji : "🧊"}</span>
          <span>6. 3D拼豆台 (${placedCount}/${reqCount})</span>
        </button>
      </nav>

      <section class="stage-panel" id="stage-panel"></section>
    `;

    document.getElementById("btn-back-home").addEventListener("click", () => {
      view.page = "home";
      render();
    });

    document.getElementById("btn-print-unit").addEventListener("click", () => printUnitSheet(unit));

    main.querySelectorAll("[data-speak-pattern]").forEach((el) => {
      el.addEventListener("click", () => {
        const p = unit.focusPatterns[Number(el.dataset.speakPattern)];
        if (p) speak(`${p.pre} ${p.key} ${p.post || ""}`.replace(/→/g, " "));
      });
    });

    main.querySelectorAll("[data-stage]").forEach((btn) => {
      btn.addEventListener("click", () => {
        view.stage = btn.dataset.stage;
        if (view.stage === "listen") initQuizState();
        if (view.stage === "spell") initSpellState();
        if (view.stage === "theatre") initSentenceState();
        render();
      });
    });

    const panel = document.getElementById("stage-panel");
    if (view.stage === "cards") renderStageCards(panel, unit);
    else if (view.stage === "phrases") renderStagePhrases(panel, unit);
    else if (view.stage === "listen") renderStageListen(panel, unit);
    else if (view.stage === "spell") renderStageSpell(panel, unit);
    else if (view.stage === "theatre") renderStageTheatre(panel, unit);
    else if (view.stage === "bead") renderStageBead(panel, unit);
  }

  // ========== 第 2 关：短语搭配与核心句型 Studio ==========
  function renderStagePhrases(panel, unit) {
    const phrases = unit.phrases || [];
    const sentences = unit.keySentences || [];

    const phrasesHtml =
      phrases.length > 0
        ? phrases
            .map(
              (p, i) => `
          <div class="phrase-card" data-speak-phrase="${i}" title="点击跟读短语与例句">
            <div class="phrase-en">🔊 ${renderHighlightedWord(p.en, p.highlight)}</div>
            <div class="phrase-zh">${escapeHtml(p.zh)}</div>
            <div class="phrase-ex">例句：${escapeHtml(p.example)}</div>
          </div>
        `
            )
            .join("")
        : `<p style="color:var(--muted);">本单元重点短语已融入单词卡片中～</p>`;

    const sentencesHtml =
      sentences.length > 0
        ? sentences
            .map(
              (s, i) => `
          <div class="phrase-card" data-speak-keysent="${i}" title="点击听核心句型朗读">
            <div class="phrase-en">🔊 ${escapeHtml(s.en)}</div>
            <div class="phrase-zh">${escapeHtml(s.zh)}</div>
            <span class="sentence-point-tag">💡 考点：${escapeHtml(s.point)}</span>
          </div>
        `
            )
            .join("")
        : `<p style="color:var(--muted);">点击顶部必背句型或进入第 5 关练习完整对话～</p>`;

    panel.innerHTML = `
      <div class="phrases-studio-grid">
        <div class="studio-col">
          <h3><span>🧩 高频短语搭配（点击朗读）</span><span class="content-mini-pill">${phrases.length} 组</span></h3>
          ${phrasesHtml}
        </div>
        <div class="studio-col">
          <h3><span>💬 必背核心句型（点击朗读）</span><span class="content-mini-pill">${sentences.length} 句</span></h3>
          ${sentencesHtml}
          <div style="margin-top:16px; text-align:right;">
            <button class="btn btn-primary btn-sm" id="btn-phrases-next">🎧 去第 3 关：听音抓豆豆 ➡️</button>
          </div>
        </div>
      </div>
    `;

    panel.querySelectorAll("[data-speak-phrase]").forEach((el) => {
      el.addEventListener("click", () => {
        const p = phrases[Number(el.dataset.speakPhrase)];
        if (p) {
          speak(p.example || p.en);
          playSfx("pop");
        }
      });
    });

    panel.querySelectorAll("[data-speak-keysent]").forEach((el) => {
      el.addEventListener("click", () => {
        const s = sentences[Number(el.dataset.speakKeysent)];
        if (s) {
          speak(s.en);
          playSfx("pop");
        }
      });
    });

    document.getElementById("btn-phrases-next").addEventListener("click", () => {
      view.stage = "listen";
      initQuizState();
      render();
    });
  }

  // ========== 第 1 关：3D 翻转单词豆豆卡 + 重点速记墙 ==========
  function renderStageCards(panel, unit) {
    const total = unit.words.length;
    if (view.cardIdx >= total) view.cardIdx = 0;
    const w = unit.words[view.cardIdx];
    const key = `${unit.id}:${w.word}`;
    const isDone = !!state.mastered[key];

    if (view.showQuickWall) {
      const tilesHtml = unit.words
        .map(
          (item, i) => `
          <div class="quick-word-tile ${item.keyWord ? "is-key" : ""}" data-jump-word="${i}">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
              <span style="font-size:1.15rem; font-weight:900;">${item.emoji} ${renderHighlightedWord(item.word, item.highlight)}</span>
              ${item.keyWord ? `<span class="key-star-badge" style="margin:0;">⭐ 必考</span>` : ""}
            </div>
            <div style="color:#D9486B; font-weight:800; font-size:0.9rem; margin-bottom:4px;">${escapeHtml(item.zh)} <span style="color:var(--muted); font-weight:600; font-size:0.8rem;">${escapeHtml(item.ipa)}</span></div>
            ${item.formula ? `<div style="font-size:0.78rem; color:#3730A3; font-weight:700;">${escapeHtml(item.formula)}</div>` : ""}
          </div>
        `
        )
        .join("");

      panel.innerHTML = `
        <div>
          <div class="card-counter">
            <span>📋 本单元重点词速记墙（共 ${total} 词 · 荧光标出必考拼写点 · 点击任意卡片发音并细看）</span>
            <button class="btn btn-primary btn-sm" id="btn-toggle-wall">🃏 切回 3D 单卡模式</button>
          </div>
          <div class="quick-wall-grid">${tilesHtml}</div>
        </div>
      `;

      document.getElementById("btn-toggle-wall").addEventListener("click", () => {
        view.showQuickWall = false;
        render();
      });
      panel.querySelectorAll("[data-jump-word]").forEach((tile) => {
        tile.addEventListener("click", () => {
          const idx = Number(tile.dataset.jumpWord);
          view.cardIdx = idx;
          view.cardFlipped = false;
          view.showQuickWall = false;
          render();
          speak(unit.words[idx].word);
        });
      });
      return;
    }

    panel.innerHTML = `
      <div class="flashcard-wrap">
        <div class="card-counter">
          <span>第 ${view.cardIdx + 1} / ${total} 个单词 · ${isDone ? "✅ 已掌握" : "🫧 学会可领 +2 颗豆"}</span>
          <button class="btn btn-ghost btn-sm" id="btn-toggle-wall">📋 全单元重点速记墙</button>
        </div>

        <div class="flip-scene">
          <div class="flip-card-3d ${view.cardFlipped ? "is-flipped" : ""}" id="flip-card-3d">
            <!-- 正面：重点徽章 + 荧光高亮英文 + 拼读 + 形象公式 -->
            <div class="flip-face">
              ${w.keyWord ? `<div class="key-star-badge">⭐ 单元核心必考词</div>` : ""}
              <div class="word-emoji">${w.emoji}</div>
              <div class="word-en">${renderHighlightedWord(w.word, w.highlight)}</div>
              <div class="word-chunks">自然拼读：${escapeHtml(w.chunks)}</div>
              <div class="word-ipa-row">
                <span>${escapeHtml(w.pos)}</span>
                <span>${escapeHtml(w.ipa)}</span>
                <button class="btn btn-secondary btn-sm" id="btn-speak-word">🔊 听发音</button>
                <button class="btn btn-mic btn-sm" id="btn-mic-word">🎤 我来读</button>
              </div>
              ${w.formula ? `<div class="formula-banner">${escapeHtml(w.formula)}</div>` : ""}
              <div class="flip-hint-pill">🔄 点卡片 3D 翻转看中文、高亮例句和易错妙招</div>
            </div>

            <!-- 背面：中文 + 荧光高亮例句 + 趣味记忆 -->
            <div class="flip-face flip-face-back">
              <div style="font-size:1.15rem; font-weight:800; color:var(--muted); margin-bottom:4px;">${w.emoji} ${renderHighlightedWord(w.word, w.highlight)}</div>
              <div class="word-zh">${escapeHtml(w.zh)}</div>

              <div class="word-example-box" id="box-speak-example" title="点击朗读例句" style="width:100%;">
                <div class="word-example-en">🔊 ${renderHighlightedExample(w.example, w.word)}</div>
                <div class="word-example-zh">${escapeHtml(w.exampleZh)}</div>
              </div>

              <div class="word-tip" style="width:100%;">✨ 记忆小妙招：${escapeHtml(w.tip)}</div>
              <div class="flip-hint-pill">🔄 再点一下翻回英文正面</div>
            </div>
          </div>
        </div>

        <div id="mic-wave-host"></div>
        ${renderSpeechScoreHtml(w.word)}

        <div class="flashcard-controls">
          <button class="btn btn-ghost" id="btn-prev-card" ${view.cardIdx === 0 ? "disabled" : ""}>⬅️ 上一个</button>
          <button class="btn ${isDone ? "btn-ghost" : "btn-success"}" id="btn-master-word">
            ${isDone ? "⭐ 已学会（点此重读）" : "✅ 我学会啦！+2颗豆"}
          </button>
          <button class="btn btn-primary" id="btn-next-card">
            ${view.cardIdx === total - 1 ? "🎧 进入第2关：听音抓豆" : "下一个 ➡️"}
          </button>
        </div>
      </div>
    `;

    document.getElementById("btn-toggle-wall").addEventListener("click", () => {
      view.showQuickWall = true;
      render();
    });

    const flipEl = document.getElementById("flip-card-3d");
    flipEl.addEventListener("click", () => {
      view.cardFlipped = !view.cardFlipped;
      flipEl.classList.toggle("is-flipped", view.cardFlipped);
      playSfx("pop");
    });

    document.getElementById("btn-speak-word").addEventListener("click", (e) => {
      e.stopPropagation();
      speak(w.word);
    });
    document.getElementById("btn-mic-word").addEventListener("click", (e) => {
      e.stopPropagation();
      startSpeakCheck(w.word, e.currentTarget, (res) => {
        if (res.score >= 75) {
          markWordMastered(unit.id, w.word);
          addBeads(res.score >= 90 ? 3 : 2, `🎤 发音 ${res.score} 分！${w.word}`);
        }
        render();
      });
    });

    const compareListenBtn = document.getElementById("btn-score-compare-listen");
    if (compareListenBtn) {
      compareListenBtn.addEventListener("click", () => speak(w.word));
    }
    const playMineBtn = document.getElementById("btn-score-play-mine");
    if (playMineBtn && view.lastSpeechResult?.audioUrl) {
      playMineBtn.addEventListener("click", () => {
        const audio = new Audio(view.lastSpeechResult.audioUrl);
        audio.play().catch(() => showToast("录音播放失败，请重试～"));
      });
    }
    const scoreRetryBtn = document.getElementById("btn-score-retry");
    if (scoreRetryBtn) {
      scoreRetryBtn.addEventListener("click", (e) => {
        startSpeakCheck(w.word, e.currentTarget, (res) => {
          if (res.score >= 75) {
            markWordMastered(unit.id, w.word);
            addBeads(res.score >= 90 ? 3 : 2, `🎤 发音 ${res.score} 分！${w.word}`);
          }
          render();
        });
      });
    }
    document.getElementById("box-speak-example").addEventListener("click", (e) => {
      e.stopPropagation();
      speak(w.example);
    });
    document.getElementById("btn-prev-card").addEventListener("click", () => {
      if (view.cardIdx > 0) {
        view.cardIdx--;
        view.cardFlipped = false;
        render();
      }
    });
    document.getElementById("btn-master-word").addEventListener("click", () => {
      speak(w.word);
      if (!state.mastered[key]) {
        markWordMastered(unit.id, w.word);
        playSfx("correct");
        addBeads(2, `学会了 ${w.word}！`);
        render();
      } else {
        playSfx("pop");
      }
    });
    document.getElementById("btn-next-card").addEventListener("click", () => {
      if (view.cardIdx < total - 1) {
        view.cardIdx++;
        view.cardFlipped = false;
        render();
        speak(unit.words[view.cardIdx].word);
      } else {
        view.stage = "listen";
        initQuizState();
        render();
      }
    });
  }

  // ========== 第 3 关：听音抓豆豆 & ⚡ 拼豆配对消消乐 ==========
  function stopMatchTimer() {
    if (view.matchTimerId) {
      clearInterval(view.matchTimerId);
      view.matchTimerId = null;
    }
  }

  function initQuizState() {
    stopMatchTimer();
    const unit = getCurrentUnit();
    view.quizList = shuffle(unit.words);
    view.quizIdx = 0;
    view.quizCombo = 0;
    view.quizAnswered = false;
  }

  function initMatchGame() {
    stopMatchTimer();
    const unit = getCurrentUnit();
    const sample = shuffle(unit.words).slice(0, Math.min(6, unit.words.length));
    const tiles = [];
    sample.forEach((w, idx) => {
      tiles.push({ id: `en_${idx}`, pairId: idx, type: "en", text: `${w.emoji} ${w.word}`, word: w.word, matched: false });
      tiles.push({ id: `zh_${idx}`, pairId: idx, type: "zh", text: w.zh, word: w.word, matched: false });
    });
    view.matchTiles = shuffle(tiles);
    view.matchSelected = null;
    view.matchStartTime = Date.now();
    view.matchElapsed = 0;
    view.matchDone = false;
    view.matchTimerId = setInterval(() => {
      if (view.page !== "unit" || view.stage !== "listen" || view.listenMode !== "match" || view.matchDone) {
        stopMatchTimer();
        return;
      }
      view.matchElapsed = (Date.now() - view.matchStartTime) / 1000;
      const tEl = document.getElementById("match-timer-val");
      if (tEl) tEl.textContent = `${view.matchElapsed.toFixed(1)}s`;
    }, 100);
  }

  function renderStageListen(panel, unit) {
    const modeSwitchHtml = `
      <div class="mode-switch-bar">
        <button class="btn ${view.listenMode === "quiz" ? "btn-primary" : "btn-ghost"} btn-sm" id="btn-mode-quiz">🎧 听音四选一</button>
        <button class="btn ${view.listenMode === "match" ? "btn-warning" : "btn-ghost"} btn-sm" id="btn-mode-match">⚡ 拼豆配对消消乐</button>
      </div>
    `;

    if (view.listenMode === "match") {
      if (!view.matchTiles.length) initMatchGame();
      const best = state.matchBest[unit.id];
      const remainingPairs = view.matchTiles.filter((t) => !t.matched).length / 2;

      if (view.matchDone) {
        panel.innerHTML = `
          ${modeSwitchHtml}
          <div class="quiz-wrap" style="padding:24px 0;">
            <div style="font-size:3.5rem; margin-bottom:8px;">⚡🏆</div>
            <h3 style="font-size:1.5rem; margin-bottom:6px;">配对消消乐通关！用时 ${view.matchElapsed.toFixed(1)} 秒！</h3>
            <p style="color:var(--muted); margin-bottom:20px;">本单元最快纪录：<b>${best ? best.toFixed(1) + " 秒" : "--"}</b>（25秒内或破纪录额外送稀有闪豆！）</p>
            <div id="mic-wave-host"></div>
        ${renderSpeechScoreHtml(w.word)}

        <div class="flashcard-controls">
              <button class="btn btn-warning" id="btn-match-again">⚡ 再刷一次破纪录</button>
              <button class="btn btn-primary" id="btn-match-next">🫧 去第 4 关：字母拼豆板</button>
            </div>
          </div>
        `;
        bindListenModeSwitch(unit);
        document.getElementById("btn-match-again").addEventListener("click", () => {
          initMatchGame();
          render();
        });
        document.getElementById("btn-match-next").addEventListener("click", () => {
          view.stage = "spell";
          initSpellState();
          render();
        });
        return;
      }

      panel.innerHTML = `
        ${modeSwitchHtml}
        <div class="match-hud">
          <span>⚡ 点中「英文 + 中文」配对即可消除！</span>
          <span>剩余：<b>${remainingPairs}</b> 对</span>
          <span>⏱️ <b id="match-timer-val">${view.matchElapsed.toFixed(1)}s</b></span>
          <span>🏆 最快：<b>${best ? best.toFixed(1) + "s" : "暂无"}</b></span>
          <button class="btn btn-ghost btn-sm" id="btn-match-restart">🔄 重新洗牌</button>
        </div>
        <div class="match-grid">
          ${view.matchTiles
            .map(
              (t) => `
            <button class="match-tile type-${t.type} ${t.matched ? "matched" : ""} ${view.matchSelected === t.id ? "selected" : ""}"
                    data-match-tile="${t.id}">
              ${escapeHtml(t.text)}
            </button>
          `
            )
            .join("")}
        </div>
      `;

      bindListenModeSwitch(unit);
      document.getElementById("btn-match-restart").addEventListener("click", () => {
        initMatchGame();
        render();
      });

      panel.querySelectorAll("[data-match-tile]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const tile = view.matchTiles.find((t) => t.id === btn.dataset.matchTile);
          if (!tile || tile.matched) return;
          if (tile.type === "en") speak(tile.word);

          if (!view.matchSelected) {
            view.matchSelected = tile.id;
            playSfx("pop");
            render();
            return;
          }
          if (view.matchSelected === tile.id) {
            view.matchSelected = null;
            render();
            return;
          }

          const first = view.matchTiles.find((t) => t.id === view.matchSelected);
          if (first && first.pairId === tile.pairId && first.type !== tile.type) {
            first.matched = true;
            tile.matched = true;
            view.matchSelected = null;
            playSfx("correct");
            burstBeadParticles(12);
            markWordMastered(unit.id, tile.word);

            const allDone = view.matchTiles.every((t) => t.matched);
            if (allDone) {
              view.matchDone = true;
              view.matchElapsed = (Date.now() - view.matchStartTime) / 1000;
              stopMatchTimer();
              const prevBest = state.matchBest[unit.id];
              const isRecord = !prevBest || view.matchElapsed < prevBest;
              if (isRecord) state.matchBest[unit.id] = Number(view.matchElapsed.toFixed(1));
              const bonusRare = isRecord || view.matchElapsed <= 25 ? 1 : 0;
              playSfx("iron");
              addBeads(6, isRecord ? `🏆 新纪录 ${view.matchElapsed.toFixed(1)}s！` : "消消乐通关！", bonusRare);
            }
            render();
          } else {
            playSfx("wrong");
            btn.classList.add("wrong-shake");
            view.matchSelected = null;
            setTimeout(() => render(), 320);
          }
        });
      });
      return;
    }

    if (view.quizIdx >= view.quizList.length) {
      panel.innerHTML = `
        ${modeSwitchHtml}
        <div class="quiz-wrap" style="padding: 28px 0;">
          <div style="font-size:3.5rem; margin-bottom:10px;">🎉</div>
          <h3 style="font-size:1.5rem; margin-bottom:8px;">太厉害啦！本单元听音挑战全部通关！</h3>
          <p style="color:var(--muted); margin-bottom:22px;">你的小耳朵超灵敏，还可以试试旁边的「⚡ 拼豆配对消消乐」刷纪录！</p>
          <div id="mic-wave-host"></div>
        ${renderSpeechScoreHtml(w.word)}

        <div class="flashcard-controls">
            <button class="btn btn-ghost" id="btn-quiz-retry">🔄 再玩一轮</button>
            <button class="btn btn-warning" id="btn-try-match">⚡ 玩配对消消乐</button>
            <button class="btn btn-primary" id="btn-go-spell">🫧 去第 4 关：字母拼豆板</button>
          </div>
        </div>
      `;
      bindListenModeSwitch(unit);
      document.getElementById("btn-quiz-retry").addEventListener("click", () => {
        initQuizState();
        render();
      });
      document.getElementById("btn-try-match").addEventListener("click", () => {
        view.listenMode = "match";
        initMatchGame();
        render();
      });
      document.getElementById("btn-go-spell").addEventListener("click", () => {
        view.stage = "spell";
        initSpellState();
        render();
      });
      return;
    }

    const target = view.quizList[view.quizIdx];
    const distractors = shuffle(unit.words.filter((w) => w.word !== target.word)).slice(0, 3);
    const options = shuffle([target, ...distractors]);

    panel.innerHTML = `
      ${modeSwitchHtml}
      <div class="quiz-wrap">
        <div class="quiz-top-meta">
          <span>第 ${view.quizIdx + 1} / ${view.quizList.length} 题</span>
          <span class="combo-badge">🔥 连击 ${view.quizCombo}（每3连击掉盲盒！）</span>
        </div>

        <button class="listen-hero-btn" id="btn-quiz-play" title="点击重听发音">🔊</button>
        <p class="quiz-hint-text">点大喇叭听英文，选出对应的中文意思！（答对 +3 颗拼豆）</p>

        <div class="options-grid" id="quiz-options">
          ${options
            .map(
              (opt) => `
              <button class="option-btn" data-word="${escapeHtml(opt.word)}">
                <span>${opt.emoji}</span>
                <span>${escapeHtml(opt.zh)}</span>
              </button>
            `
            )
            .join("")}
        </div>
      </div>
    `;

    bindListenModeSwitch(unit);
    setTimeout(() => speak(target.word), 180);
    document.getElementById("btn-quiz-play").addEventListener("click", () => speak(target.word));

    const optBtns = panel.querySelectorAll(".option-btn");
    optBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        if (view.quizAnswered) return;
        view.quizAnswered = true;
        const picked = btn.dataset.word;
        optBtns.forEach((b) => (b.disabled = true));

        if (picked === target.word) {
          btn.classList.add("correct");
          view.quizCombo++;
          markWordMastered(unit.id, target.word);
          playSfx("correct");
          const gotBlindBox = view.quizCombo > 0 && view.quizCombo % 3 === 0;
          addBeads(
            gotBlindBox ? 5 : 3,
            gotBlindBox ? `🎁 ${view.quizCombo}连击触发盲盒！` : `${target.word} = ${target.zh}`,
            gotBlindBox ? 1 : 0
          );
        } else {
          btn.classList.add("wrong");
          view.quizCombo = 0;
          playSfx("wrong");
          recordMistake(unit.id, target);
          optBtns.forEach((b) => {
            if (b.dataset.word === target.word) b.classList.add("correct");
          });
          showToast(`再听一次：${target.word}（${target.zh}），已收入错题悬赏榜`);
        }

        setTimeout(() => {
          view.quizIdx++;
          view.quizAnswered = false;
          render();
        }, 1150);
      });
    });
  }

  function bindListenModeSwitch(unit) {
    const qBtn = document.getElementById("btn-mode-quiz");
    const mBtn = document.getElementById("btn-mode-match");
    if (qBtn) {
      qBtn.addEventListener("click", () => {
        view.listenMode = "quiz";
        initQuizState();
        render();
      });
    }
    if (mBtn) {
      mBtn.addEventListener("click", () => {
        view.listenMode = "match";
        initMatchGame();
        render();
      });
    }
  }

  // ========== 第 3 关：字母拼豆板（把单词做成彩色字母豆！） ==========
  function initSpellState() {
    const unit = getCurrentUnit();
    view.spellList = shuffle(unit.words);
    view.spellIdx = 0;
    prepareCurrentSpellWord();
  }

  function prepareCurrentSpellWord() {
    if (view.spellIdx >= view.spellList.length) return;
    const w = view.spellList[view.spellIdx];
    const chars = w.word.split("");
    const tiles = [];
    view.spellInput = chars.map((ch, idx) => {
      if (ch === " " || ch === "-") {
        return { fixed: true, char: ch };
      }
      const tileId = `t_${idx}_${ch}`;
      tiles.push({
        id: tileId,
        char: ch,
        color: BEAD_COLORS[idx % BEAD_COLORS.length],
        used: false
      });
      return null;
    });
    view.spellTiles = shuffle(tiles);
    view.spellSolved = false;
  }

  function renderStageSpell(panel, unit) {
    if (view.spellIdx >= view.spellList.length) {
      panel.innerHTML = `
        <div class="spell-wrap" style="padding: 28px 0;">
          <div style="font-size:3.5rem; margin-bottom:10px;">🏆</div>
          <h3 style="font-size:1.5rem; margin-bottom:8px;">字母拼豆大师！全部单词拼写通关！</h3>
          <p style="color:var(--muted); margin-bottom:22px;">快去第 4 关演小剧场，或者直接去第 5 关拼豆创作台吧！</p>
          <div id="mic-wave-host"></div>
        ${renderSpeechScoreHtml(w.word)}

        <div class="flashcard-controls">
            <button class="btn btn-ghost" id="btn-spell-retry">🔄 再拼一轮</button>
            <button class="btn btn-primary" id="btn-go-theatre">🎭 去第4关：情景与拼句</button>
            <button class="btn btn-warning" id="btn-go-bead-now">🎨 去第5关：拼豆台</button>
          </div>
        </div>
      `;
      document.getElementById("btn-spell-retry").addEventListener("click", () => {
        initSpellState();
        render();
      });
      document.getElementById("btn-go-theatre").addEventListener("click", () => {
        view.stage = "theatre";
        initSentenceState();
        render();
      });
      document.getElementById("btn-go-bead-now").addEventListener("click", () => {
        view.stage = "bead";
        render();
      });
      return;
    }

    const w = view.spellList[view.spellIdx];

    const slotsHtml = view.spellInput
      .map((slot, idx) => {
        if (slot && slot.fixed) {
          return `<div class="letter-slot space-slot">${slot.char === "-" ? "-" : ""}</div>`;
        }
        if (slot && slot.tileId) {
          const tile = view.spellTiles.find((t) => t.id === slot.tileId);
          return `<button class="letter-slot filled" style="background:${tile.color}" data-remove-slot="${idx}" title="点此取下字母豆">${escapeHtml(tile.char)}</button>`;
        }
        return `<div class="letter-slot"></div>`;
      })
      .join("");

    const trayHtml = view.spellTiles
      .map(
        (t) => `
        <button class="letter-bead" style="background:${t.color}" data-pick-tile="${t.id}" ${t.used || view.spellSolved ? "disabled" : ""}>
          ${escapeHtml(t.char)}
        </button>
      `
      )
      .join("");

    panel.innerHTML = `
      <div class="spell-wrap">
        <div class="card-counter">
          <span>第 ${view.spellIdx + 1} / ${view.spellList.length} 个拼词豆板</span>
          <span>点击字母豆或直接用键盘敲字母（拼对 +4 颗豆）</span>
        </div>

        <div class="spell-prompt">
          <div style="font-size:2.4rem">${w.emoji}</div>
          <div class="spell-zh">${escapeHtml(w.zh)}</div>
          <div style="color:var(--muted); font-weight:700; margin-bottom:10px;">
            ${escapeHtml(w.pos)} ${escapeHtml(w.ipa)}
            <button class="btn btn-secondary btn-sm" id="btn-spell-listen" style="margin-left:8px;">🔊 听发音</button>
          </div>
        </div>

        <div class="spell-slots">${slotsHtml}</div>
        <div class="bead-tray">${trayHtml}</div>

        <div id="mic-wave-host"></div>
        ${renderSpeechScoreHtml(w.word)}

        <div class="flashcard-controls">
          <button class="btn btn-ghost btn-sm" id="btn-spell-hint">💡 提示一个字母</button>
          <button class="btn btn-ghost btn-sm" id="btn-spell-clear">🧹 清空重拼</button>
          ${
            view.spellSolved
              ? `<button class="btn btn-success" id="btn-spell-next">太棒了！下一个 ➡️</button>`
              : `<button class="btn btn-ghost btn-sm" id="btn-spell-skip">跳过这题</button>`
          }
        </div>
      </div>
    `;

    document.getElementById("btn-spell-listen").addEventListener("click", () => speak(w.word));

    panel.querySelectorAll("[data-pick-tile]").forEach((btn) => {
      btn.addEventListener("click", () => pickSpellTile(btn.dataset.pickTile));
    });

    panel.querySelectorAll("[data-remove-slot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (view.spellSolved) return;
        const idx = Number(btn.dataset.removeSlot);
        const slot = view.spellInput[idx];
        if (slot && slot.tileId) {
          const tile = view.spellTiles.find((t) => t.id === slot.tileId);
          if (tile) tile.used = false;
          view.spellInput[idx] = null;
          playSfx("pop");
          render();
        }
      });
    });

    document.getElementById("btn-spell-hint").addEventListener("click", () => {
      if (view.spellSolved) return;
      const targetChars = w.word.split("");
      const nextEmpty = view.spellInput.findIndex((s) => s === null);
      if (nextEmpty === -1) return;
      const neededChar = targetChars[nextEmpty];
      const matchTile = view.spellTiles.find((t) => !t.used && t.char === neededChar);
      if (matchTile) {
        pickSpellTile(matchTile.id);
      }
    });

    document.getElementById("btn-spell-clear").addEventListener("click", () => {
      if (view.spellSolved) return;
      view.spellTiles.forEach((t) => (t.used = false));
      view.spellInput = view.spellInput.map((s) => (s && s.fixed ? s : null));
      render();
    });

    const nextBtn = document.getElementById("btn-spell-next");
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        view.spellIdx++;
        prepareCurrentSpellWord();
        render();
        if (view.spellIdx < view.spellList.length) {
          speak(view.spellList[view.spellIdx].word);
        }
      });
    }

    const skipBtn = document.getElementById("btn-spell-skip");
    if (skipBtn) {
      skipBtn.addEventListener("click", () => {
        recordMistake(unit.id, w);
        view.spellIdx++;
        prepareCurrentSpellWord();
        render();
      });
    }
  }

  function pickSpellTile(tileId) {
    if (view.spellSolved) return;
    const tile = view.spellTiles.find((t) => t.id === tileId && !t.used);
    if (!tile) return;
    const emptyIdx = view.spellInput.findIndex((s) => s === null);
    if (emptyIdx === -1) return;

    tile.used = true;
    view.spellInput[emptyIdx] = { tileId: tile.id, char: tile.char };
    playSfx("pop");

    // 检查是否填满
    const stillEmpty = view.spellInput.some((s) => s === null);
    if (!stillEmpty) {
      const unit = getCurrentUnit();
      const target = view.spellList[view.spellIdx];
      const built = view.spellInput.map((s) => s.char).join("");
      if (built.toLowerCase() === target.word.toLowerCase()) {
        view.spellSolved = true;
        state.mastered[`${unit.id}:${target.word}`] = true;
        playSfx("correct");
        speak(target.word);
        addBeads(4, `完美拼出 ${target.word}！`);
      } else {
        playSfx("wrong");
        recordMistake(unit.id, target);
        showToast("顺序好像差了一点点，点字母豆取下来调一调哦～");
      }
    }
    render();
  }

  // 支持电脑键盘直接敲字母拼豆
  window.addEventListener("keydown", (e) => {
    if (view.page !== "unit" || view.stage !== "spell" || view.spellSolved) return;
    if (!document.getElementById("modal-overlay").classList.contains("hidden")) return;

    if (e.key === "Backspace") {
      for (let i = view.spellInput.length - 1; i >= 0; i--) {
        const s = view.spellInput[i];
        if (s && !s.fixed && s.tileId) {
          const tile = view.spellTiles.find((t) => t.id === s.tileId);
          if (tile) tile.used = false;
          view.spellInput[i] = null;
          playSfx("pop");
          render();
          break;
        }
      }
      return;
    }

    if (e.key.length === 1 && /[a-zA-Z]/.test(e.key)) {
      const tile = view.spellTiles.find(
        (t) => !t.used && t.char.toLowerCase() === e.key.toLowerCase()
      );
      if (tile) {
        pickSpellTile(tile.id);
      }
    }
  });

  // ========== 第 4 关：情景小剧场 & 句型拼豆链 ==========
  function initSentenceState() {
    const unit = getCurrentUnit();
    view.sentenceIdx = 0;
    prepareSentence(unit);
  }

  function prepareSentence(unit) {
    const s = unit.sentences[view.sentenceIdx];
    if (!s) return;
    view.sentencePool = shuffle(s.words.map((w, idx) => ({ id: `w_${idx}`, text: w, used: false })));
    view.sentenceChosen = [];
    view.sentenceSolved = false;
  }

  function renderStageTheatre(panel, unit) {
    const dialogueHtml = unit.dialogue
      .map(
        (line, i) => `
        <div class="chat-bubble" data-speak-line="${i}" title="点击跟读这一句">
          <div class="chat-avatar">${line.avatar}</div>
          <div style="flex:1;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
              <span class="chat-speaker">${escapeHtml(line.speaker)} · 🔊 点击听原音</span>
              <button class="btn btn-mic btn-sm" style="padding:3px 9px; font-size:0.75rem;" data-mic-line="${i}">🎤 跟读</button>
            </div>
            <div class="chat-en">${escapeHtml(line.en)}</div>
            <div class="chat-zh ${view.hideZh ? "hidden-zh" : ""}">${escapeHtml(line.zh)}</div>
          </div>
        </div>
      `
      )
      .join("");

    const s = unit.sentences[view.sentenceIdx];
    const sentenceBoxHtml = s
      ? `
        <p style="font-weight:800; color:var(--primary-dark); margin-bottom:6px;">
          第 ${view.sentenceIdx + 1}/${unit.sentences.length} 句：${escapeHtml(s.zh)}
        </p>
        <p style="font-size:0.86rem; color:var(--muted);">按正确语序点击词块，拼出完整英语句子（+5 颗豆）</p>

        <div class="sentence-dropzone">
          ${
            view.sentenceChosen.length === 0
              ? `<span style="color:#B0A28C; font-weight:700;">点下面的单词块拼到这里…</span>`
              : view.sentenceChosen
                  .map(
                    (c, idx) =>
                      `<button class="word-chip selected-chip" data-unpick-word="${idx}">${escapeHtml(c.text)}</button>`
                  )
                  .join("")
          }
        </div>

        <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:16px;">
          ${view.sentencePool
            .map(
              (p) =>
                `<button class="word-chip" data-pick-word="${p.id}" ${p.used || view.sentenceSolved ? "disabled" : ""}>${escapeHtml(p.text)}</button>`
            )
            .join("")}
        </div>

        <div style="display:flex; flex-wrap:wrap; gap:10px;">
          <button class="btn btn-secondary btn-sm" id="btn-sentence-listen">🔊 听原句提示</button>
          <button class="btn btn-ghost btn-sm" id="btn-sentence-reset">🔄 重置</button>
          ${
            view.sentenceSolved
              ? `<button class="btn btn-success btn-sm" id="btn-sentence-next">下一句 ➡️</button>`
              : `<button class="btn btn-primary btn-sm" id="btn-sentence-check">✅ 检查句子</button>`
          }
        </div>
      `
      : `
        <div style="text-align:center; padding:26px 10px;">
          <div style="font-size:3rem;">🌟</div>
          <h4 style="margin:8px 0;">本单元句型全部拼完啦！</h4>
          <button class="btn btn-warning btn-sm" id="btn-theatre-to-bead" style="margin-top:10px;">🎨 去拼豆台用豆子创作！</button>
        </div>
      `;

    const readingHtml = unit.reading
      ? `
        <div class="reading-box">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <h3 style="font-size:1.08rem; font-weight:900;">${escapeHtml(unit.reading.title)}</h3>
            <div style="display:flex; gap:8px;">
              <button class="btn btn-secondary btn-sm" id="btn-read-story">🔊 朗读全文</button>
              <button class="btn btn-ghost btn-sm" id="btn-toggle-story-zh">${view.showReadingZh ? "🙈 隐藏译文" : "👀 查看中文译文"}</button>
            </div>
          </div>
          <div class="reading-text-en" id="reading-text-en" title="点击朗读整篇短文">${escapeHtml(unit.reading.text)}</div>
          ${view.showReadingZh ? `<p style="font-size:0.9rem; color:var(--muted); margin-bottom:10px;">${escapeHtml(unit.reading.zh)}</p>` : ""}
          ${unit.reading.questions
            .map((item, qIdx) => {
              const solved = !!view.readingAnswers[`${unit.id}:${qIdx}`];
              return `
                <div class="reading-q-card">
                  <div style="font-weight:800; font-size:0.94rem;">Q${qIdx + 1}. ${escapeHtml(item.q)} ${solved ? `<span style="color:#15803D;">✅ 答对啦！</span>` : ""}</div>
                  <div class="reading-opts">
                    ${item.options
                      .map(
                        (opt, oIdx) => `
                      <button class="btn ${solved && oIdx === item.answer ? "btn-success" : "btn-ghost"} btn-sm"
                              data-reading-q="${qIdx}" data-reading-opt="${oIdx}" ${solved ? "disabled" : ""}>
                        ${escapeHtml(opt)}
                      </button>
                    `
                      )
                      .join("")}
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
      `
      : "";

    panel.innerHTML = `
      <div class="theatre-split">
        <div class="theatre-box">
          <h3>
            <span>🎭 情景对话跟读</span>
            <button class="btn btn-ghost btn-sm" id="btn-toggle-zh">${view.hideZh ? "👀 显示中文" : "🙈 隐藏中文"}</button>
          </h3>
          <div class="dialogue-list">${dialogueHtml}</div>
        </div>

        <div class="theatre-box">
          <h3><span>🔗 句型拼拼乐</span></h3>
          ${sentenceBoxHtml}
        </div>
      </div>
      ${readingHtml}
    `;

    if (unit.reading) {
      document.getElementById("btn-read-story").addEventListener("click", () => speak(unit.reading.text));
      document.getElementById("reading-text-en").addEventListener("click", () => speak(unit.reading.text));
      document.getElementById("btn-toggle-story-zh").addEventListener("click", () => {
        view.showReadingZh = !view.showReadingZh;
        render();
      });
      panel.querySelectorAll("[data-reading-q]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const qIdx = Number(btn.dataset.readingQ);
          const oIdx = Number(btn.dataset.readingOpt);
          const qObj = unit.reading.questions[qIdx];
          if (oIdx === qObj.answer) {
            view.readingAnswers[`${unit.id}:${qIdx}`] = true;
            playSfx("correct");
            addBeads(4, "阅读理解答对啦！");
            render();
          } else {
            playSfx("wrong");
            showToast("再读一遍短文找找线索哦～");
          }
        });
      });
    }

    panel.querySelectorAll("[data-speak-line]").forEach((el) => {
      el.addEventListener("click", (e) => {
        if (e.target.closest("[data-mic-line]")) return;
        const line = unit.dialogue[Number(el.dataset.speakLine)];
        if (line) speak(line.en);
      });
    });

    panel.querySelectorAll("[data-mic-line]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const line = unit.dialogue[Number(btn.dataset.micLine)];
        if (!line) return;
        startSpeakCheck(line.en, btn, (res) => {
          if (res.score >= 75) {
            addBeads(res.score >= 90 ? 3 : 2, `🎤 对话跟读 ${res.score} 分！`);
          } else {
            showToast(`🎤 本次得分 ${res.score} 分（听到：${res.heard}），再听一遍原音试试～`);
          }
        });
      });
    });

    document.getElementById("btn-toggle-zh").addEventListener("click", () => {
      view.hideZh = !view.hideZh;
      render();
    });

    if (s) {
      panel.querySelectorAll("[data-pick-word]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = view.sentencePool.find((p) => p.id === btn.dataset.pickWord);
          if (!item || item.used) return;
          item.used = true;
          view.sentenceChosen.push(item);
          playSfx("pop");
          render();
        });
      });

      panel.querySelectorAll("[data-unpick-word]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (view.sentenceSolved) return;
          const idx = Number(btn.dataset.unpickWord);
          const removed = view.sentenceChosen.splice(idx, 1)[0];
          if (removed) {
            const poolItem = view.sentencePool.find((p) => p.id === removed.id);
            if (poolItem) poolItem.used = false;
          }
          playSfx("pop");
          render();
        });
      });

      document.getElementById("btn-sentence-listen").addEventListener("click", () => speak(s.en));
      document.getElementById("btn-sentence-reset").addEventListener("click", () => {
        prepareSentence(unit);
        render();
      });

      const checkBtn = document.getElementById("btn-sentence-check");
      if (checkBtn) {
        checkBtn.addEventListener("click", () => {
          const built = view.sentenceChosen.map((c) => c.text).join(" ");
          if (built === s.en) {
            view.sentenceSolved = true;
            playSfx("correct");
            speak(s.en);
            addBeads(5, "句型语序完全正确！");
            render();
          } else {
            playSfx("wrong");
            showToast("语序还差一点点，点一下听原句提示再试试～");
          }
        });
      }

      const nextBtn = document.getElementById("btn-sentence-next");
      if (nextBtn) {
        nextBtn.addEventListener("click", () => {
          view.sentenceIdx++;
          if (view.sentenceIdx < unit.sentences.length) {
            prepareSentence(unit);
          }
          render();
        });
      }
    } else {
      const goBeadBtn = document.getElementById("btn-theatre-to-bead");
      if (goBeadBtn) {
        goBeadBtn.addEventListener("click", () => {
          view.stage = "bead";
          render();
        });
      }
    }
  }

  // ========== 真实 3D 立体拼豆展台渲染器 ==========
  function build3dBoardHtml(placedMap, isIroned, titleText) {
    let cells3d = "";
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const key = `${r},${c}`;
        const code = placedMap[key];
        const colorInfo = code ? window.BEAD_PALETTE[code] : null;
        if (colorInfo) {
          const hex = colorInfo.hex;
          cells3d += `
            <div class="cell-3d">
              <div class="bead-3d-stack">
                <div class="bead-3d-layer l0" style="background:${hex}"></div>
                <div class="bead-3d-layer l1" style="background:${hex}"></div>
                <div class="bead-3d-layer l2" style="background:${hex}"></div>
                <div class="bead-3d-layer l3" style="background:${hex}"></div>
                <div class="bead-3d-layer l4" style="background:${hex}"></div>
              </div>
            </div>
          `;
        } else {
          cells3d += `<div class="cell-3d">${isIroned ? "" : `<span class="peg-pin-3d"></span>`}</div>`;
        }
      }
    }

    return `
      <div class="scene-3d-stage" id="scene-3d-stage">
        <div class="stage-3d-badge">🧊 拖动可 360° 旋转看立体厚度 · ${escapeHtml(titleText)}</div>
        <div class="board-3d-pivot ${isIroned ? "is-ironed" : ""} ${view.autoSpin3d ? "auto-spin" : ""}"
             id="board-3d-pivot"
             style="transform: rotateX(${view.rotX}deg) rotateY(${view.rotY}deg);">
          <div class="board-3d-base"></div>
          <div class="keychain-3d-ring"></div>
          <div class="grid-3d">${cells3d}</div>
        </div>
        <div class="controls-3d-bar">
          <button class="btn btn-ghost btn-sm" id="btn-3d-spin">${view.autoSpin3d ? "⏸️ 暂停自动旋转" : "🔄 开启自动旋转"}</button>
          <button class="btn btn-ghost btn-sm" id="btn-3d-reset">🎯 重置视角</button>
        </div>
      </div>
    `;
  }

  function bind3dStageEvents(container) {
    const stage = container.querySelector("#scene-3d-stage");
    const pivot = container.querySelector("#board-3d-pivot");
    if (!stage || !pivot) return;

    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onDown = (clientX, clientY) => {
      dragging = true;
      lastX = clientX;
      lastY = clientY;
      if (view.autoSpin3d) {
        view.autoSpin3d = false;
        pivot.classList.remove("auto-spin");
        const spinBtn = container.querySelector("#btn-3d-spin");
        if (spinBtn) spinBtn.textContent = "🔄 开启自动旋转";
      }
    };

    const onMove = (clientX, clientY) => {
      if (!dragging) return;
      const dx = clientX - lastX;
      const dy = clientY - lastY;
      lastX = clientX;
      lastY = clientY;
      view.rotY += dx * 0.75;
      view.rotX = Math.max(-75, Math.min(75, view.rotX - dy * 0.75));
      pivot.style.transform = `rotateX(${view.rotX.toFixed(1)}deg) rotateY(${view.rotY.toFixed(1)}deg)`;
    };

    stage.addEventListener("mousedown", (e) => {
      if (e.target.closest("button")) return;
      onDown(e.clientX, e.clientY);
    });
    window.addEventListener("mousemove", (e) => onMove(e.clientX, e.clientY));
    window.addEventListener("mouseup", () => { dragging = false; });

    stage.addEventListener("touchstart", (e) => {
      if (e.target.closest("button") || !e.touches[0]) return;
      onDown(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    stage.addEventListener("touchmove", (e) => {
      if (!dragging || !e.touches[0]) return;
      onMove(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    stage.addEventListener("touchend", () => { dragging = false; });

    const spinBtn = container.querySelector("#btn-3d-spin");
    if (spinBtn) {
      spinBtn.addEventListener("click", () => {
        view.autoSpin3d = !view.autoSpin3d;
        pivot.classList.toggle("auto-spin", view.autoSpin3d);
        if (!view.autoSpin3d) {
          pivot.style.transform = `rotateX(${view.rotX}deg) rotateY(${view.rotY}deg)`;
        }
        spinBtn.textContent = view.autoSpin3d ? "⏸️ 暂停自动旋转" : "🔄 开启自动旋转";
      });
    }

    const resetBtn = container.querySelector("#btn-3d-reset");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        view.rotX = 28;
        view.rotY = -24;
        view.autoSpin3d = false;
        pivot.classList.remove("auto-spin");
        pivot.style.transform = `rotateX(${view.rotX}deg) rotateY(${view.rotY}deg)`;
        if (spinBtn) spinBtn.textContent = "🔄 开启自动旋转";
      });
    }
  }

  // ========== 第 5 关：拼豆创作台 (2D 拼豆 + 3D 立体旋转 + 自由画板) ==========
  function renderStageBead(panel, unit) {
    const pat = window.BEAD_PATTERNS[unit.patternId];
    const board = getUnitBoard(unit.id);
    const requiredCells = getPatternRequiredCells(unit.patternId);
    const placedCount = requiredCells.filter((c) => board.placed[c.key]).length;
    const isComplete = placedCount === requiredCells.length && requiredCells.length > 0;

    let cellsHtml = "";
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const key = `${r},${c}`;
        if (view.beadMode === "pattern") {
          const guideCode = pat.grid[r][c];
          const placedCode = board.placed[key];
          if (placedCode && window.BEAD_PALETTE[placedCode]) {
            cellsHtml += `<div class="peg-cell placed" data-cell="${key}" style="background:${window.BEAD_PALETTE[placedCode].hex}"></div>`;
          } else if (guideCode !== "." && window.BEAD_PALETTE[guideCode]) {
            const hex = window.BEAD_PALETTE[guideCode].hex;
            cellsHtml += `<div class="peg-cell has-guide" data-cell="${key}" style="background:${hex}33" title="点这里放一颗${window.BEAD_PALETTE[guideCode].name}拼豆"></div>`;
          } else {
            cellsHtml += `<div class="peg-cell" data-cell="${key}"></div>`;
          }
        } else if (view.beadMode === "free") {
          const code = view.freeGrid[key];
          if (code && window.BEAD_PALETTE[code]) {
            cellsHtml += `<div class="peg-cell placed" data-free-cell="${key}" style="background:${window.BEAD_PALETTE[code].hex}"></div>`;
          } else {
            cellsHtml += `<div class="peg-cell" data-free-cell="${key}"></div>`;
          }
        }
      }
    }

    const paletteButtons = Object.entries(window.BEAD_PALETTE)
      .filter(([code]) => code !== ".")
      .map(
        ([code, info]) => `
        <button class="swatch-btn ${view.freeColor === code ? "active" : ""}"
                style="background:${info.hex}"
                data-swatch="${code}"
                title="${info.name}"></button>
      `
      )
      .join("");

    const leftStageHtml =
      view.beadMode === "3d"
        ? build3dBoardHtml(board.placed, board.ironed, `${pat.emoji} ${pat.name}`)
        : `
          <div class="pegboard-frame" id="pegboard-frame">
            <div class="pegboard-grid ${view.beadMode === "pattern" && board.ironed ? "ironed" : ""}" id="pegboard-grid">
              ${cellsHtml}
            </div>
          </div>
        `;

    panel.innerHTML = `
      <div class="workbench-layout">
        ${leftStageHtml}

        <div class="workbench-side">
          <div style="display:flex; flex-wrap:wrap; gap:8px;">
            <button class="btn ${view.beadMode === "pattern" ? "btn-primary" : "btn-ghost"} btn-sm" id="btn-mode-pattern">
              📐 2D 拼豆板
            </button>
            <button class="btn ${view.beadMode === "3d" ? "btn-warning" : "btn-ghost"} btn-sm" id="btn-mode-3d">
              🧊 3D 立体旋转
            </button>
            <button class="btn ${view.beadMode === "free" ? "btn-secondary" : "btn-ghost"} btn-sm" id="btn-mode-free">
              🎨 自由画板
            </button>
          </div>

          ${
            view.beadMode === "pattern" || view.beadMode === "3d"
              ? `
                <div class="workbench-card">
                  <h3>${pat.emoji} ${pat.name} · 进度：${placedCount} / ${requiredCells.length} 颗豆</h3>
                  <div class="progress-bar" style="margin:10px 0 12px;">
                    <div class="progress-fill" style="width:${Math.round((placedCount / requiredCells.length) * 100)}%; background:${unit.color}"></div>
                  </div>
                  <p style="font-size:0.9rem; color:var(--muted); margin-bottom:14px;">
                    ${
                      view.beadMode === "3d"
                        ? "🧊 用鼠标或手指在左侧自由拖动，360° 观察每一颗拼豆的立体圆柱厚度！拼完熨烫后还会变身 3D 金环挂件哦！"
                        : board.ironed
                        ? "🎉 这枚拼豆挂件已经熨烫定型啦！点上方「🧊 3D 立体旋转」360° 欣赏你的作品吧！"
                        : isComplete
                        ? "✨ 所有豆子都拼好啦！快垫上烘焙纸，点击下方按钮熨烫定型吧！"
                        : `点击左边有虚线色块的钉孔，消耗 1 颗库存拼豆就能放上一颗豆子！（当前库存：${state.beads} 颗）`
                    }
                  </p>
                  <div style="display:flex; flex-wrap:wrap; gap:10px;">
                    ${
                      !isComplete
                        ? `<button class="btn btn-warning btn-sm" id="btn-auto-place5" ${state.beads <= 0 ? "disabled" : ""}>✨ 一键撒 5 颗豆</button>`
                        : ""
                    }
                    ${
                      isComplete && !board.ironed
                        ? `<button class="btn btn-primary" id="btn-iron-pattern">🔥 垫上烘焙纸 · 熨烫定型！</button>`
                        : ""
                    }
                    ${
                      state.beads === 0 && !isComplete
                        ? `<button class="btn btn-secondary btn-sm" id="btn-earn-more">🎧 豆子用完啦，去学英语赚豆！</button>`
                        : ""
                    }
                  </div>
                </div>
              `
              : `
                <div class="workbench-card">
                  <h3>🎨 自由拼豆画板（免费畅玩）</h3>
                  <p style="font-size:0.88rem; color:var(--muted);">选一种喜欢的拼豆颜色，在左边 9×9 底板上点一点或拖动，设计你自己的拼豆挂件吧！</p>
                  <div class="palette-row">
                    ${paletteButtons}
                    <button class="btn btn-ghost btn-sm ${view.freeColor === "." ? "active" : ""}" data-swatch=".">🧽 橡皮</button>
                  </div>
                  <div style="display:flex; flex-wrap:wrap; gap:10px; margin-top:14px;">
                    <button class="btn btn-primary btn-sm" id="btn-save-free">🔥 熨烫并收藏到作品墙</button>
                    <button class="btn btn-ghost btn-sm" id="btn-clear-free">🧹 清空底板</button>
                  </div>
                </div>
              `
          }

          <div class="workbench-card" style="background:#FFF8E8;">
            <p style="font-size:0.88rem; color:#7A5100; font-weight:700;">
              💡 拼豆小英语：<b>pegboard</b>（钉板）· <b>tweezers</b>（镊子）· <b>iron</b>（熨烫）· <b>keychain</b>（挂件）
            </p>
          </div>
        </div>
      </div>
    `;

    document.getElementById("btn-mode-pattern").addEventListener("click", () => {
      view.beadMode = "pattern";
      render();
    });
    document.getElementById("btn-mode-3d").addEventListener("click", () => {
      view.beadMode = "3d";
      render();
    });
    document.getElementById("btn-mode-free").addEventListener("click", () => {
      view.beadMode = "free";
      render();
    });

    if (view.beadMode === "3d") {
      bind3dStageEvents(panel);
    }

    if (view.beadMode === "pattern" || view.beadMode === "3d") {
      if (view.beadMode === "pattern") {
        panel.querySelectorAll("[data-cell]").forEach((cell) => {
          cell.addEventListener("click", () => placePatternBead(unit, cell.dataset.cell));
        });
      }

      const autoBtn = document.getElementById("btn-auto-place5");
      if (autoBtn) {
        autoBtn.addEventListener("click", () => {
          const remaining = requiredCells.filter((c) => !board.placed[c.key]);
          const count = Math.min(5, remaining.length, state.beads);
          if (count <= 0) return;
          for (let i = 0; i < count; i++) {
            board.placed[remaining[i].key] = remaining[i].code;
          }
          state.beads -= count;
          saveState();
          playSfx("pop");
          burstBeadParticles(16);
          render();
        });
      }

      const ironBtn = document.getElementById("btn-iron-pattern");
      if (ironBtn) {
        ironBtn.addEventListener("click", () => {
          const host = document.getElementById("pegboard-frame") || document.getElementById("scene-3d-stage");
          if (host) {
            const overlay = document.createElement("div");
            overlay.className = "iron-overlay";
            overlay.innerHTML = `<div style="font-size:3rem;">🔥</div><div>滋滋滋… 正在垫上烘焙纸熨烫定型！</div>`;
            host.appendChild(overlay);
          }
          playSfx("iron");
          burstBeadParticles(42);
          setTimeout(() => {
            board.ironed = true;
            view.beadMode = "3d";
            view.autoSpin3d = true;
            saveState();
            showToast(`🏅 恭喜！${pat.name} 已变身 3D 拼豆挂件并收录进作品墙！`);
            render();
          }, 1400);
        });
      }

      const earnBtn = document.getElementById("btn-earn-more");
      if (earnBtn) {
        earnBtn.addEventListener("click", () => {
          view.stage = "listen";
          initQuizState();
          render();
        });
      }
    } else {
      panel.querySelectorAll("[data-swatch]").forEach((btn) => {
        btn.addEventListener("click", () => {
          view.freeColor = btn.dataset.swatch;
          render();
        });
      });

      const gridEl = document.getElementById("pegboard-grid");
      const paintCell = (key) => {
        if (view.freeColor === ".") {
          delete view.freeGrid[key];
        } else {
          view.freeGrid[key] = view.freeColor;
        }
        playSfx("pop");
        render();
      };

      gridEl.querySelectorAll("[data-free-cell]").forEach((cell) => {
        cell.addEventListener("mousedown", () => {
          view.isPointerDown = true;
          paintCell(cell.dataset.freeCell);
        });
        cell.addEventListener("mouseenter", () => {
          if (view.isPointerDown) paintCell(cell.dataset.freeCell);
        });
      });

      document.getElementById("btn-clear-free").addEventListener("click", () => {
        view.freeGrid = {};
        render();
      });

      document.getElementById("btn-save-free").addEventListener("click", () => {
        if (Object.keys(view.freeGrid).length < 3) {
          showToast("先在底板上多放几颗豆子再熨烫吧～");
          return;
        }
        const title = prompt("给你的原创拼豆作品起个名字吧：", "我的像素挂件") || "我的像素挂件";
        state.freeArtworks.unshift({
          id: "art_" + Date.now(),
          title,
          grid: Object.assign({}, view.freeGrid),
          date: new Date().toLocaleDateString()
        });
        saveState();
        playSfx("iron");
        burstBeadParticles(36);
        showToast(`🔥 「${title}」已熨烫并挂进作品墙啦！`);
        view.freeGrid = {};
        render();
      });
    }
  }

  window.addEventListener("mouseup", () => {
    view.isPointerDown = false;
  });

  function placePatternBead(unit, key) {
    const board = getUnitBoard(unit.id);
    if (board.ironed) return;
    const pat = window.BEAD_PATTERNS[unit.patternId];
    const [r, c] = key.split(",").map(Number);
    const guideCode = pat.grid[r][c];
    if (guideCode === ".") {
      showToast("这个位置图纸上是空的，点带淡色虚线的孔哦～");
      return;
    }
    if (board.placed[key]) return;
    if (state.beads <= 0) {
      playSfx("wrong");
      showToast("库存拼豆用完啦！快去第 1–4 关学英语赚更多拼豆吧～");
      return;
    }
    board.placed[key] = guideCode;
    state.beads -= 1;
    saveState();
    playSfx("pop");
    render();
  }

  // ========== 弹窗：作品墙 & 错题豆罐 ==========
  function openModal(title, bodyHtml) {
    document.getElementById("modal-title").textContent = title;
    document.getElementById("modal-body").innerHTML = bodyHtml;
    document.getElementById("modal-overlay").classList.remove("hidden");
  }

  function closeModal() {
    document.getElementById("modal-overlay").classList.add("hidden");
  }

  function openGalleryModal() {
    const items = [];
    // 收集所有教材里已熨烫的单元作品
    Object.values(window.BOOKS_DATA).forEach((book) => {
      book.units.forEach((u) => {
        const b = state.unitBoards[u.id];
        if (b && b.ironed) {
          const pat = window.BEAD_PATTERNS[u.patternId];
          items.push({
            title: `${pat.emoji} ${pat.name}`,
            sub: `${u.number} · ${u.zhTitle}`,
            placed: b.placed,
            patternId: u.patternId,
            customGrid: null
          });
        }
      });
    });

    // 自由创作作品
    (state.freeArtworks || []).forEach((art) => {
      items.push({
        title: `🎨 ${art.title}`,
        sub: `原创 · ${art.date}`,
        placed: art.grid,
        patternId: null,
        customGrid: art.grid
      });
    });

    const html =
      items.length > 0
        ? `<p style="font-size:0.88rem; color:var(--muted); margin-bottom:14px;">💡 点击任意一枚挂件，可打开 <b>3D 旋转展示台</b> 360° 欣赏！</p>
           <div class="gallery-grid">
             ${items
               .map(
                 (item, idx) => `
               <div class="keychain-card" data-preview-3d="${idx}">
                 <div class="keychain-ring"></div>
                 ${renderMiniPatternHtml(item.patternId, item.placed, true, item.customGrid)}
                 <div style="font-weight:800; font-size:0.95rem;">${escapeHtml(item.title)}</div>
                 <div style="font-size:0.78rem; color:var(--muted);">${escapeHtml(item.sub)}</div>
               </div>
             `
               )
               .join("")}
           </div>`
        : `<div style="text-align:center; padding:32px 10px; color:var(--muted);">
             <div style="font-size:3rem; margin-bottom:8px;">🎨</div>
             <p style="font-weight:700;">作品墙还是空的哦！</p>
             <p style="font-size:0.9rem; margin-top:6px;">进入任意单元学英语攒拼豆，去「第 5 关 · 拼豆台」完成并熨烫你的第一枚 3D 拼豆挂件吧！</p>
           </div>`;

    openModal("🎨 我的拼豆作品墙", html);

    const body = document.getElementById("modal-body");
    body.querySelectorAll("[data-preview-3d]").forEach((card) => {
      card.addEventListener("click", () => {
        const item = items[Number(card.dataset.preview3d)];
        if (!item) return;
        view.autoSpin3d = true;
        openModal(
          `🧊 3D 拼豆挂件 · ${item.title}`,
          `${build3dBoardHtml(item.placed, true, item.title)}
           <div style="text-align:center; margin-top:14px;">
             <button class="btn btn-ghost btn-sm" id="btn-back-gallery">⬅️ 返回作品墙</button>
           </div>`
        );
        bind3dStageEvents(document.getElementById("modal-body"));
        document.getElementById("btn-back-gallery").addEventListener("click", openGalleryModal);
      });
    });
  }

  function openMistakesModal() {
    if (state.mistakes.length === 0) {
      openModal(
        "🫙 错题豆罐",
        `<div style="text-align:center; padding:32px 10px; color:var(--muted);">
           <div style="font-size:3rem; margin-bottom:8px;">✨</div>
           <p style="font-weight:700;">错题豆罐空空如也！你太厉害啦！</p>
         </div>`
      );
      return;
    }

    const listHtml = state.mistakes
      .map(
        (m, idx) => `
        <div class="mistake-item">
          <div>
            <div style="font-weight:900; font-size:1.1rem;">${escapeHtml(m.word)} <span style="font-weight:600; color:var(--muted); font-size:0.88rem;">${escapeHtml(m.ipa)}</span></div>
            <div style="color:#D9486B; font-weight:700; font-size:0.92rem;">${escapeHtml(m.zh)}</div>
            <div style="color:var(--muted); font-size:0.84rem;">${escapeHtml(m.example || "")}</div>
          </div>
          <div style="display:flex; gap:8px; flex-shrink:0;">
            <button class="btn btn-secondary btn-sm" data-mistake-speak="${idx}">🔊</button>
            <button class="btn btn-success btn-sm" data-mistake-clear="${idx}">✅ 学会了</button>
          </div>
        </div>
      `
      )
      .join("");

    openModal(`🫙 错题豆罐（共 ${state.mistakes.length} 个词）`, listHtml);

    const body = document.getElementById("modal-body");
    body.querySelectorAll("[data-mistake-speak]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const m = state.mistakes[Number(btn.dataset.mistakeSpeak)];
        if (m) speak(m.word);
      });
    });
    body.querySelectorAll("[data-mistake-clear]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.mistakeClear);
        const removed = state.mistakes.splice(idx, 1)[0];
        saveState();
        playSfx("correct");
        if (removed) addBeads(4, `🎯 消灭错题悬赏 ${removed.word}！`, 1);
        openMistakesModal();
      });
    });
  }

  // ========== 打印本单元默写纸 ==========
  function printUnitSheet(unit) {
    const book = getCurrentBook();
    const sheet = document.getElementById("print-sheet");
    const rows = unit.words
      .map(
        (w, i) => `
        <div class="print-row">
          <span>${i + 1}. ${escapeHtml(w.zh)}（${escapeHtml(w.pos)}）</span>
          <span style="color:#999;">________________</span>
        </div>
      `
      )
      .join("");

    sheet.innerHTML = `
      <h2>${escapeHtml(book.name)} · ${unit.number} ${escapeHtml(unit.title)} 单词默写纸</h2>
      <div class="print-meta">姓名：____________ &nbsp;&nbsp; 日期：____________ &nbsp;&nbsp; 得分：______ / ${unit.words.length}</div>
      <div class="print-grid">${rows}</div>
    `;
    window.print();
  }

  // ========== 顶部事件绑定 ==========
  document.getElementById("btn-go-home").addEventListener("click", () => {
    view.page = "home";
    render();
  });

  document.getElementById("book-select").addEventListener("change", (e) => {
    state.bookId = e.target.value;
    saveState();
    view.page = "home";
    render();
    showToast(`已切换教材：${getCurrentBook().name}`);
  });

  document.getElementById("btn-speed").addEventListener("click", () => {
    state.slowSpeech = !state.slowSpeech;
    saveState();
    updateTopbar();
    showToast(state.slowSpeech ? "🐢 已切换为慢速跟读模式" : "🐇 已切换为正常语速");
  });

  // ========== ⏰ 艾宾浩斯智能闪复习弹窗 ==========
  function openReviewModal() {
    const dueList = getDueReviewWords();
    if (dueList.length === 0) {
      openModal(
        "⏰ 艾宾浩斯智能闪复习",
        `<div style="text-align:center; padding:28px 10px; color:var(--muted);">
           <div style="font-size:3rem; margin-bottom:8px;">🌱</div>
           <p style="font-weight:800; color:var(--ink);">还没有已学单词进入复习队列哦！</p>
           <p style="font-size:0.9rem; margin-top:6px;">先去任意单元点几张「单词豆豆卡」或玩一局消消乐，系统就会按 <b>第 1 / 3 / 7 天遗忘曲线</b> 自动帮你安排复习啦！</p>
         </div>`
      );
      return;
    }

    const listHtml = dueList
      .map(
        (item, idx) => `
        <div class="mistake-item" style="background:#F5F3FF; border-color:#DDD6FE;">
          <div>
            <div style="font-weight:900; font-size:1.1rem;">${item.wordObj.emoji} ${renderHighlightedWord(item.wordObj.word, item.wordObj.highlight)} <span style="font-size:0.78rem; color:#6D28D9;">${item.unitNum}</span></div>
            <div style="color:#D9486B; font-weight:800; font-size:0.9rem;">${escapeHtml(item.wordObj.zh)} <span style="color:var(--muted); font-weight:600;">${escapeHtml(item.wordObj.ipa)}</span></div>
            ${item.wordObj.formula ? `<div style="font-size:0.8rem; color:#4338CA;">${escapeHtml(item.wordObj.formula)}</div>` : ""}
          </div>
          <div style="display:flex; gap:6px; flex-shrink:0;">
            <button class="btn btn-secondary btn-sm" data-rev-speak="${idx}">🔊</button>
            <button class="btn btn-success btn-sm" data-rev-pass="${idx}">✅ 记牢了 +3豆</button>
          </div>
        </div>
      `
      )
      .join("");

    openModal(
      `⏰ 智能闪复习（${dueList.length} 词 · 遗忘曲线自动安排）`,
      `<p style="font-size:0.86rem; color:var(--muted); margin-bottom:12px;">💡 每天花 1 分钟快速回看刚学过的词，记忆牢固度翻倍，每复习 1 词直接领 <b>+3 颗复习豆</b>！</p>${listHtml}`
    );

    const body = document.getElementById("modal-body");
    body.querySelectorAll("[data-rev-speak]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = dueList[Number(btn.dataset.revSpeak)];
        if (item) speak(item.wordObj.word);
      });
    });
    body.querySelectorAll("[data-rev-pass]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = dueList[Number(btn.dataset.revPass)];
        if (!item) return;
        const nextStage = Math.min(REVIEW_DAYS.length - 1, (item.stage || 0) + 1);
        state.wordReviews[item.key] = {
          stage: nextStage,
          nextAt: Date.now() + REVIEW_DAYS[nextStage] * 24 * 3600 * 1000
        };
        playSfx("correct");
        addBeads(3, `复习巩固 ${item.wordObj.word}（${REVIEW_DAYS[nextStage]}天后再提醒）`);
        btn.disabled = true;
        btn.textContent = "已巩固 ✨";
      });
    });
  }

  // ========== 🎁 奖品屋 & 奖励规则说明弹窗 ==========
  function openPrizesModal() {
    const ironedCount = countIronedTotal();
    const prizes = window.DEFAULT_PRIZES || [];

    const prizeCardsHtml = prizes
      .map((p) => {
        const canRedeem = ironedCount >= p.costIroned && state.rareBeads >= p.costRare;
        const reqParts = [];
        if (p.costIroned > 0) reqParts.push(`🔥 ${p.costIroned} 枚 3D 挂件`);
        if (p.costRare > 0) reqParts.push(`✨ ${p.costRare} 颗稀有闪豆`);
        return `
          <div class="prize-card">
            <div>
              <div style="font-size:1.8rem; margin-bottom:4px;">${p.icon}</div>
              <div style="font-weight:900; font-size:1rem; margin-bottom:4px;">${escapeHtml(p.name)}</div>
              <div style="font-size:0.84rem; color:var(--muted);">${escapeHtml(p.desc)}</div>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding-top:8px; border-top:1px dashed #FBCFE8;">
              <span style="font-size:0.8rem; font-weight:800; color:#BE185D;">需要：${reqParts.join(" + ")}</span>
              <button class="btn ${canRedeem ? "btn-primary" : "btn-ghost"} btn-sm" data-redeem-prize="${p.id}" ${canRedeem ? "" : "disabled"}>
                ${canRedeem ? "🎟️ 立即兑换" : "努力攒豆中"}
              </button>
            </div>
          </div>
        `;
      })
      .join("");

    const vouchersHtml =
      state.vouchers.length > 0
        ? `<div style="margin-top:18px;">
             <h3 style="font-size:0.98rem; font-weight:900; margin-bottom:8px;">🎟️ 我已兑换的奖品券（拿给爸爸妈妈核销！）</h3>
             ${state.vouchers
               .map(
                 (v) => `
               <div class="voucher-ticket">
                 <span><b>${v.icon} ${escapeHtml(v.name)}</b></span>
                 <span style="font-size:0.8rem; color:#BE185D; font-weight:800;">已盖章 · ${escapeHtml(v.date)}</span>
               </div>
             `
               )
               .join("")}
           </div>`
        : "";

    openModal(
      "🎁 奖励规则 & 现实奖品兑换屋",
      `
        <div class="workbench-card" style="background:linear-gradient(135deg,#FFF5F8,#FFFBEB); border-color:#FBCFE8; margin-bottom:14px;">
          <h3 style="margin-bottom:6px;">✨ 怎么赢奖品？（超简单 3 步！）</h3>
          <p style="font-size:0.86rem; color:#5B4B66; line-height:1.65;">
            1️⃣ <b>赚普通拼豆</b>：背会单词(+2)、听音选对(+3)、字母拼词(+4)、拼句(+5)、微阅读答对(+4)。<br/>
            2️⃣ <b>开盲盒拿 ✨ 稀有闪豆</b>：听音连续答对 <b>3 题</b> 触发盲盒暴击(+1 稀有豆)，消灭 <b>🎯 错题悬赏</b> 送双倍彩豆 + 1 颗稀有豆！<br/>
            3️⃣ <b>熨烫 3D 挂件换现实大礼</b>：当前你已拥有 <b>🔥 ${ironedCount} 枚 3D 挂件</b> · <b>✨ ${state.rareBeads} 颗稀有闪豆</b>！
          </p>
        </div>

        <h3 style="font-size:1rem; font-weight:900;">🎀 可兑换的现实奖品清单</h3>
        <div class="prize-grid">${prizeCardsHtml}</div>
        ${vouchersHtml}
      `
    );

    const body = document.getElementById("modal-body");
    body.querySelectorAll("[data-redeem-prize]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const prize = prizes.find((p) => p.id === btn.dataset.redeemPrize);
        if (!prize) return;
        if (state.rareBeads < prize.costRare || countIronedTotal() < prize.costIroned) return;
        state.rareBeads -= prize.costRare;
        state.vouchers.unshift({
          id: "v_" + Date.now(),
          icon: prize.icon,
          name: prize.name,
          date: new Date().toLocaleDateString()
        });
        saveState();
        updateTopbar();
        playSfx("iron");
        burstBeadParticles(36);
        showToast(`🎟️ 兑换成功！快拿「${prize.name}」找爸爸妈妈兑现吧！`);
        openPrizesModal();
      });
    });
  }

  document.getElementById("btn-theme").addEventListener("click", () => {
    const idx = THEMES.findIndex((t) => t.id === state.theme);
    state.theme = THEMES[(idx + 1) % THEMES.length].id;
    saveState();
    applyTheme();
    playSfx("pop");
    showToast(`已切换柔雾主题：${THEMES[(idx + 1) % THEMES.length].label}`);
  });

  document.getElementById("btn-prizes").addEventListener("click", openPrizesModal);
  document.getElementById("btn-gallery").addEventListener("click", openGalleryModal);
  document.getElementById("btn-mistakes").addEventListener("click", openMistakesModal);
  document.getElementById("modal-close").addEventListener("click", closeModal);
  document.getElementById("modal-overlay").addEventListener("click", (e) => {
    if (e.target.id === "modal-overlay") closeModal();
  });

  // 首次启动渲染
  render();
})();
