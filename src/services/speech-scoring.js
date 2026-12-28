// 纯算法：跟读发音评分（编辑距离 + 逐词对比 + 离线本地声学兜底）

export function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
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

export function computeSpeakDurationMs(targetText) {
  const norm = String(targetText || "")
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const wordCount = norm ? norm.split(" ").length : 1;
  if (wordCount <= 1) {
    return Math.min(8000, Math.max(6000, norm.length * 450));
  }
  return Math.min(25000, Math.max(12000, wordCount * 1800 + 5000));
}

export function evaluatePronunciation(targetText, alternatives, peakVolume = 0.55, spokenMs = 1000) {
  const norm = (s) =>
    String(s || "")
      .toLowerCase()
      .replace(/[^a-z\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  const targetNorm = norm(targetText);
  const targetWords = targetNorm.split(" ").filter(Boolean);

  const validAlts = Array.isArray(alternatives)
    ? alternatives.filter((a) => a && typeof a.transcript === "string" && a.transcript.trim().length > 0)
    : [];
  const hasTranscript = validAlts.length > 0;
  let bestScore = 0;
  let bestAcc = 0;
  let bestFluency = 0;
  let bestHeard = hasTranscript ? validAlts[0].transcript.trim() : "";
  let bestDiffs = targetWords.map((w) => ({ word: w, hit: null }));

  if (hasTranscript) {
    validAlts.forEach(({ transcript, confidence }) => {
      const heardNorm = norm(transcript);
      const heardWords = heardNorm.split(" ").filter(Boolean);

      const diffs = targetWords.map((tw) => {
        const maxDist = tw.length >= 7 ? 2 : tw.length >= 3 ? 1 : 0;
        const hit = heardWords.some(
          (hw) => hw === tw || (maxDist > 0 && levenshtein(hw, tw) <= maxDist)
        );
        return { word: tw, hit };
      });

      const wordRatio = targetWords.length
        ? diffs.filter((d) => d.hit).length / targetWords.length
        : 0;
      const dist = levenshtein(targetNorm, heardNorm);
      const maxLen = Math.max(targetNorm.length, heardNorm.length, 1);
      const charRatio = Math.max(0, 1 - dist / maxLen);

      const acc = Math.round(Math.min(100, (wordRatio * 0.7 + charRatio * 0.3) * 100));
      const confVal = typeof confidence === "number" && confidence > 0 ? confidence : 0.82;
      let fluency = Math.round(
        Math.min(100, Math.max(42, confVal * 98 + (heardNorm === targetNorm ? 6 : 0)))
      );
      if (wordRatio === 0 && acc < 25) {
        fluency = Math.round(fluency * (acc / 100));
      }

      let rawScore = Math.round(acc * 0.66 + fluency * 0.34);
      if (heardNorm === targetNorm) rawScore = Math.max(rawScore, 96);
      else if (wordRatio === 1) rawScore = Math.max(rawScore, 88);
      rawScore = Math.max(0, Math.min(100, rawScore));

      if (rawScore >= bestScore) {
        bestScore = rawScore;
        bestAcc = acc;
        bestFluency = fluency;
        bestHeard = transcript.trim();
        bestDiffs = diffs;
      }
    });
  } else {
    // 离线声学兜底（浏览器语音识别不可用时诚实标注离线模式，不伪造准确度绿字）
    const expectedMs = Math.max(650, targetNorm.length * 95);
    const durRatio = Math.min(spokenMs, expectedMs) / Math.max(spokenMs, expectedMs, 1);
    const voiceDetected = peakVolume > 0.06;
    bestAcc = null;
    bestFluency = voiceDetected ? Math.round(72 + durRatio * 20) : 50;
    bestScore = voiceDetected ? Math.round(70 + Math.min(15, peakVolume * 20)) : 52;
    bestHeard = voiceDetected
      ? "离线声学评估：当前网络未连上语音转文字，无法校验词准不准，请点下方对比标准音自查"
      : "声音偏小或未授权麦克风，靠近再大声读一遍哦";
  }

  const loudness = Math.round(Math.min(100, Math.max(48, 52 + peakVolume * 75)));
  let finalScore = hasTranscript
    ? Math.round(Math.min(100, bestScore * 0.84 + (bestAcc >= 25 ? loudness * 0.16 : 0)))
    : Math.round(Math.min(88, bestScore * 0.8 + loudness * 0.2));

  if (hasTranscript && bestAcc < 25) {
    finalScore = Math.min(finalScore, 24);
  }

  let rank = "B";
  let rankColor = "#F43F5E";
  let stars = "💪";
  let level = "low";
  let comment = "读得不太对哦！先点「🔊 听标准音」再跟着读一遍吧～";

  if (!hasTranscript) {
    rank = "录";
    rankColor = "#6366F1";
    stars = "🎧";
    level = "mid";
    comment = "已录下你的原声！当前为离线模式，点下方对比听标准音和自己的录音吧～";
  } else if (finalScore >= 90) {
    rank = "S";
    rankColor = "#10B981";
    stars = "⭐⭐⭐";
    level = "high";
    comment = "S 级完美发音！清晰响亮，像英文小主播一样棒！";
  } else if (finalScore >= 78) {
    rank = "A+";
    rankColor = "#22C55E";
    stars = "⭐⭐⭐";
    level = "high";
    comment = "A+ 超棒表现！点下方回放自己的录音对比标准音吧！";
  } else if (finalScore >= 65) {
    rank = "A";
    rankColor = "#F59E0B";
    stars = "⭐⭐";
    level = "mid";
    comment = "已经很不错啦！对比听一遍标准音再冲 S 级满分～";
  } else if (finalScore < 35) {
    rank = "C";
    rankColor = "#EF4444";
    stars = "🔄";
    level = "low";
    comment = `好像读成别的词啦（听到 “${bestHeard}”），听一遍标准音再试试！`;
  }

  return {
    target: targetText,
    heard: bestHeard,
    offlineMode: !hasTranscript,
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
