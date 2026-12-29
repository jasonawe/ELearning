import { store } from "../../store/index.js";
import { lookupStoryWord, normalizeWordToken, splitStorySentences } from "../../data/story-dictionary.js";
import { playSfx, speak } from "../../services/audio.js";
import { startSpeakCheck, stopActiveSpeech } from "../../services/speech-recorder.js";
import { escapeHtml, showToast } from "../../utils/dom.js";
import { shuffle } from "../../utils/helpers.js";
import { rewardBeads } from "../feedback.js";

function renderClickableStorySentence(sentence, unitTokenSet) {
  return sentence.replace(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g, (match) => {
    const norm = normalizeWordToken(match);
    const isUnit = unitTokenSet.has(norm);
    return `<button type="button" class="story-word ${isUnit ? "is-unit-word" : ""}" data-story-word="${escapeHtml(match)}">${escapeHtml(match)}</button>`;
  });
}

function getFirstUnsolvedSentenceIdx(unit) {
  const prog = store.getState().unitProgress?.[unit.id] || {};
  if (prog.theatreSentencesDone) return unit.sentences.length;
  const solvedMap = prog.theatreSentencesSolved || {};
  const idx = unit.sentences.findIndex((_, i) => !solvedMap[String(i)]);
  return idx === -1 ? unit.sentences.length : idx;
}

function prepareSentence(unit) {
  const ui = store.getUi();
  const s = unit.sentences[ui.sentenceIdx];
  if (!s) {
    ui.sentencePool = [];
    ui.sentenceChosen = [];
    ui.sentenceSolved = false;
    return;
  }
  ui.sentencePool = shuffle(s.words.map((w, idx) => ({ id: `w_${idx}`, text: w, used: false })));
  ui.sentenceChosen = [];
  ui.sentenceSolved = false;
}

export function initTheatreStage(unit) {
  store.setUi({ sentenceIdx: getFirstUnsolvedSentenceIdx(unit), sentenceReplayMode: false });
  prepareSentence(unit);
}

export function renderStageTheatre(panel, unit, { scope, switchStage }) {
  const ui = store.getUi();
  scope.onCleanup(stopActiveSpeech);

  if (!ui.sentencePool.length && !ui.sentenceChosen.length && ui.sentenceIdx < unit.sentences.length) {
    if (!ui.sentenceReplayMode) {
      ui.sentenceIdx = getFirstUnsolvedSentenceIdx(unit);
    }
    prepareSentence(unit);
  }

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
          <div class="chat-zh ${ui.hideZh ? "hidden-zh" : ""}">${escapeHtml(line.zh)}</div>
        </div>
      </div>
    `
    )
    .join("");

  const prog = store.getState().unitProgress?.[unit.id] || {};
  const persistedReadingSolved = prog.readingSolved || {};
  const persistedSentSolved = prog.theatreSentencesSolved || {};
  const persistedSentencesDone =
    !!prog.theatreSentencesDone ||
    (unit.sentences.length > 0 && unit.sentences.every((_, i) => !!persistedSentSolved[String(i)]));
  const solvedSentCount = persistedSentencesDone
    ? unit.sentences.length
    : unit.sentences.filter((_, i) => !!persistedSentSolved[String(i)]).length;

  const s = ui.sentenceIdx < unit.sentences.length ? unit.sentences[ui.sentenceIdx] : null;
  const isCurrentSentSaved = s ? !!persistedSentSolved[String(ui.sentenceIdx)] : false;
  const sentenceBoxHtml = s
    ? `
      <p style="font-weight:800; color:var(--primary-dark); margin-bottom:6px;">
        第 ${ui.sentenceIdx + 1}/${unit.sentences.length} 句（已完成 ${solvedSentCount}/${unit.sentences.length} 句）：${escapeHtml(s.zh)} ${isCurrentSentSaved ? `<span style="color:#3A785D;">✅</span>` : ""}
      </p>
      <p style="font-size:0.86rem; color:var(--muted);">按正确语序点击词块，拼出完整英语句子（每句自动保存进度 · +5 颗豆）</p>

      <div class="sentence-dropzone">
        ${
          ui.sentenceChosen.length === 0
            ? `<span style="color:#B0A28C; font-weight:700;">点下面的单词块拼到这里…</span>`
            : ui.sentenceChosen
                .map(
                  (c, idx) =>
                    `<button class="word-chip selected-chip" data-unpick-word="${idx}">${escapeHtml(c.text)}</button>`
                )
                .join("")
        }
      </div>

      <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:16px;">
        ${ui.sentencePool
          .map(
            (p) =>
              `<button class="word-chip" data-pick-word="${p.id}" ${p.used || ui.sentenceSolved ? "disabled" : ""}>${escapeHtml(p.text)}</button>`
          )
          .join("")}
      </div>

      <div style="display:flex; flex-wrap:wrap; gap:10px;">
        <button class="btn btn-secondary btn-sm" id="btn-sentence-listen">🔊 听原句提示</button>
        <button class="btn btn-ghost btn-sm" id="btn-sentence-reset">🔄 重置</button>
        ${
          ui.sentenceSolved
            ? `<button class="btn btn-success btn-sm" id="btn-sentence-next">${ui.sentenceIdx + 1 >= unit.sentences.length ? "完成全部句型 ✅" : "下一句 ➡️"}</button>`
            : `<button class="btn btn-primary btn-sm" id="btn-sentence-check">✅ 检查句子</button>`
        }
      </div>
    `
    : `
      <div style="text-align:center; padding:26px 10px;">
        <div style="font-size:3rem;">🌟</div>
        <h4 style="margin:8px 0;">本单元句型全部拼完啦！（${unit.sentences.length}/${unit.sentences.length} 已保存）</h4>
        <div style="display:flex; flex-wrap:wrap; justify-content:center; gap:10px; margin-top:12px;">
          <button class="btn btn-ghost btn-sm" id="btn-sentence-replay">🔄 再练一轮</button>
          <button class="btn btn-warning btn-sm" id="btn-theatre-to-bead">🎨 去拼豆台用豆子创作！</button>
        </div>
      </div>
    `;

  const storySentences = unit.reading
    ? splitStorySentences(unit.reading.text, unit.reading.zh)
    : [];
  const unitTokenSet = new Set();
  (unit.words || []).forEach((w) => {
    w.word
      .toLowerCase()
      .split(/[^a-z]+/)
      .forEach((t) => t.length >= 3 && unitTokenSet.add(t));
  });

  const readingHtml = unit.reading
    ? `
      <section class="reading-box story-book-box">
        <div class="story-header">
          <div class="story-header-left">
            <span class="story-book-orb">📖</span>
            <div>
              <h3>${escapeHtml(unit.reading.title.replace(/^📖\s*/, ""))}</h3>
              <p class="story-sub-tip">👆 点任意<b>不认识的英文词</b>，糯米兔立刻帮你读音+翻译！带下划线的是本单元词哦～</p>
            </div>
          </div>
          <div class="story-header-actions">
            <button class="btn btn-secondary btn-sm" id="btn-read-story-step">▶ 逐句伴读</button>
            <button class="btn btn-ghost btn-sm" id="btn-toggle-story-zh">${ui.showReadingZh ? "🙈 隐藏译文" : "👀 全部译文"}</button>
          </div>
        </div>

        <div class="story-word-helper hidden" id="story-word-helper" aria-live="polite"></div>

        <div class="story-cards-list">
          ${storySentences
            .map(
              (item, sIdx) => `
            <article class="story-sent-card" data-story-sent-idx="${sIdx}">
              <div class="story-sent-head">
                <span class="story-sent-num">${String(sIdx + 1).padStart(2, "0")}</span>
                <div class="story-sent-en">${renderClickableStorySentence(item.en, unitTokenSet)}</div>
                <div class="story-sent-btns">
                  <button type="button" class="story-mini-btn" data-speak-story-sent="${sIdx}" title="听这一句">🔊</button>
                  ${item.zh ? `<button type="button" class="story-mini-btn story-mini-zh" data-toggle-sent-zh="${sIdx}" title="查看这一句中文">译</button>` : ""}
                </div>
              </div>
              ${
                item.zh
                  ? `<div class="story-sent-zh ${ui.showReadingZh ? "" : "collapsed"}" data-sent-zh-box="${sIdx}">${escapeHtml(item.zh)}</div>`
                  : ""
              }
            </article>
          `
            )
            .join("")}
        </div>

        ${
          ui.showReadingZh
            ? `<div class="story-full-zh"><b>📝 全文参考译文：</b>${escapeHtml(unit.reading.zh)}</div>`
            : ""
        }

        <div class="story-quiz-wrap">
          <div class="story-quiz-title">🧠 读完小挑战（每答对 1 题 +4 颗豆）</div>
          ${unit.reading.questions
            .map((item, qIdx) => {
              const solved = !!ui.readingAnswers[`${unit.id}:${qIdx}`] || !!persistedReadingSolved[String(qIdx)];
              return `
                <div class="reading-q-card">
                  <div style="font-weight:800; font-size:0.94rem;">Q${qIdx + 1}. ${escapeHtml(item.q)} ${solved ? `<span style="color:#3A785D;">✅ 答对啦！</span>` : ""}</div>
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
      </section>
    `
    : "";

  panel.innerHTML = `
    <div class="theatre-split">
      <div class="theatre-box">
        <h3>
          <span>🎭 情景对话跟读</span>
          <button class="btn btn-ghost btn-sm" id="btn-toggle-zh">${ui.hideZh ? "👀 显示中文" : "🙈 隐藏中文"}</button>
        </h3>
        <div id="mic-wave-host"></div>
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
    let stepReadTimer = null;
    let isStepReading = false;
    const stepBtn = document.getElementById("btn-read-story-step");
    const helperEl = document.getElementById("story-word-helper");

    const stopStepRead = () => {
      isStepReading = false;
      if (stepReadTimer) {
        clearTimeout(stepReadTimer);
        stepReadTimer = null;
      }
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      panel.querySelectorAll(".story-sent-card.is-reading").forEach((c) => c.classList.remove("is-reading"));
      if (stepBtn) stepBtn.textContent = "▶ 逐句伴读";
    };
    scope.onCleanup(stopStepRead);

    const playStepAt = (idx) => {
      if (!isStepReading || idx >= storySentences.length) {
        stopStepRead();
        return;
      }
      panel.querySelectorAll(".story-sent-card.is-reading").forEach((c) => c.classList.remove("is-reading"));
      const card = panel.querySelector(`[data-story-sent-idx="${idx}"]`);
      if (card) {
        card.classList.add("is-reading");
        card.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
      const text = storySentences[idx].en;
      speak(text);
      const estMs = Math.max(2400, Math.min(7200, text.split(/\s+/).length * 460 + 900));
      stepReadTimer = setTimeout(() => playStepAt(idx + 1), estMs);
    };

    stepBtn?.addEventListener("click", () => {
      if (isStepReading) {
        stopStepRead();
      } else {
        isStepReading = true;
        stepBtn.textContent = "⏹ 停止伴读";
        playStepAt(0);
      }
    });

    document.getElementById("btn-toggle-story-zh")?.addEventListener("click", () => {
      store.setUi({ showReadingZh: !ui.showReadingZh }, "view");
    });

    // 点词即译：点击任意英文单词，立即读音并弹出糯米兔词典卡片
    panel.querySelectorAll("[data-story-word]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const raw = btn.dataset.storyWord;
        const info = lookupStoryWord(raw, unit);
        if (!info || !helperEl) return;

        panel.querySelectorAll(".story-word.is-active").forEach((el) => el.classList.remove("is-active"));
        btn.classList.add("is-active");
        speak(raw);
        playSfx("pop");

        helperEl.classList.remove("hidden");
        helperEl.innerHTML = `
          <div class="swh-left">
            <span class="swh-avatar">🐰</span>
            <div>
              <div class="swh-top-row">
                <span class="swh-word">${escapeHtml(info.word)}</span>
                ${info.ipa ? `<span class="swh-ipa">${escapeHtml(info.ipa)}</span>` : ""}
                <span class="swh-tag ${info.isUnitWord ? "is-unit" : ""}">${info.isUnitWord ? "⭐ 本单元词" : "📖 课文词典"}</span>
              </div>
              <div class="swh-zh">${escapeHtml(info.zh)}</div>
              ${info.tip ? `<div class="swh-tip">💡 ${escapeHtml(info.tip)}</div>` : ""}
            </div>
          </div>
          <div class="swh-actions">
            <button type="button" class="btn btn-secondary btn-sm" id="btn-swh-slow">🐢 慢速读</button>
            <button type="button" class="btn btn-ghost btn-sm" id="btn-swh-normal">🔊 再读一遍</button>
            <button type="button" class="btn btn-ghost btn-sm" id="btn-swh-close" aria-label="关闭词典">✕</button>
          </div>
        `;

        helperEl.querySelector("#btn-swh-slow")?.addEventListener("click", () => speak(info.word, { rate: 0.7 }));
        helperEl.querySelector("#btn-swh-normal")?.addEventListener("click", () => speak(info.word));
        helperEl.querySelector("#btn-swh-close")?.addEventListener("click", () => {
          helperEl.classList.add("hidden");
          btn.classList.remove("is-active");
        });
      });
    });

    panel.querySelectorAll("[data-speak-story-sent]").forEach((btn) => {
      btn.addEventListener("click", () => {
        stopStepRead();
        const idx = Number(btn.dataset.speakStorySent);
        const item = storySentences[idx];
        if (!item) return;
        const card = panel.querySelector(`[data-story-sent-idx="${idx}"]`);
        card?.classList.add("is-reading");
        setTimeout(() => card?.classList.remove("is-reading"), 2200);
        speak(item.en);
      });
    });

    panel.querySelectorAll("[data-toggle-sent-zh]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.toggleSentZh);
        const zhBox = panel.querySelector(`[data-sent-zh-box="${idx}"]`);
        if (zhBox) {
          zhBox.classList.toggle("collapsed");
          btn.classList.toggle("active", !zhBox.classList.contains("collapsed"));
        }
      });
    });

    panel.querySelectorAll("[data-reading-q]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qIdx = Number(btn.dataset.readingQ);
        const oIdx = Number(btn.dataset.readingOpt);
        const qObj = unit.reading.questions[qIdx];
        if (oIdx === qObj.answer) {
          ui.readingAnswers[`${unit.id}:${qIdx}`] = true;
          store.actions.markUnitTask(unit.id, "reading", qIdx);
          playSfx("correct");
          rewardBeads(4, "阅读理解答对啦！");
          store.notify("view");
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
      if (line) speak(line.en, { avatar: line.avatar, speaker: line.speaker });
    });
  });

  panel.querySelectorAll("[data-mic-line]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const line = unit.dialogue[Number(btn.dataset.micLine)];
      if (!line) return;
      startSpeakCheck(line.en, btn, (res) => {
        if (res.offlineMode) {
          showToast("🎧 已录下原声（当前网络无法语音打分，请听原音对比自查～）");
        } else if (res.score >= 75) {
          rewardBeads(res.score >= 90 ? 3 : 2, `🎤 对话跟读 ${res.score} 分！`);
        } else {
          showToast(`🎤 本次得分 ${res.score} 分（听到：${res.heard}），再听一遍原音试试～`);
        }
      });
    });
  });

  document.getElementById("btn-toggle-zh").addEventListener("click", () => {
    store.setUi({ hideZh: !ui.hideZh }, "view");
  });

  if (s) {
    panel.querySelectorAll("[data-pick-word]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = ui.sentencePool.find((p) => p.id === btn.dataset.pickWord);
        if (!item || item.used) return;
        item.used = true;
        ui.sentenceChosen.push(item);
        playSfx("pop");
        store.notify("view");
      });
    });

    panel.querySelectorAll("[data-unpick-word]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (ui.sentenceSolved) return;
        const idx = Number(btn.dataset.unpickWord);
        const removed = ui.sentenceChosen.splice(idx, 1)[0];
        if (removed) {
          const poolItem = ui.sentencePool.find((p) => p.id === removed.id);
          if (poolItem) poolItem.used = false;
        }
        playSfx("pop");
        store.notify("view");
      });
    });

    document.getElementById("btn-sentence-listen").addEventListener("click", () => speak(s.en));
    document.getElementById("btn-sentence-reset").addEventListener("click", () => {
      prepareSentence(unit);
      store.notify("view");
    });

    document.getElementById("btn-sentence-check")?.addEventListener("click", () => {
      const built = ui.sentenceChosen.map((c) => c.text).join(" ");
      if (built === s.en) {
        ui.sentenceSolved = true;
        store.actions.markUnitTask(unit.id, "theatreSentence", ui.sentenceIdx);
        const updatedSolved = store.getState().unitProgress?.[unit.id]?.theatreSentencesSolved || {};
        if (unit.sentences.every((_, i) => !!updatedSolved[String(i)])) {
          store.actions.markUnitTask(unit.id, "theatreSentences");
        }
        playSfx("correct");
        speak(s.en);
        rewardBeads(5, "句型语序完全正确！");
        store.notify("view");
      } else {
        playSfx("wrong");
        showToast("语序还差一点点，点一下听原句提示再试试～");
      }
    });

    document.getElementById("btn-sentence-next")?.addEventListener("click", () => {
      ui.sentenceIdx++;
      if (ui.sentenceIdx >= unit.sentences.length) {
        store.actions.markUnitTask(unit.id, "theatreSentences");
      } else {
        prepareSentence(unit);
      }
      store.notify("view");
    });
  } else {
    document.getElementById("btn-sentence-replay")?.addEventListener("click", () => {
      store.setUi({ sentenceIdx: 0, sentenceReplayMode: true });
      prepareSentence(unit);
      store.notify("view");
    });
    document.getElementById("btn-theatre-to-bead")?.addEventListener("click", () => switchStage("bead"));
  }
}
