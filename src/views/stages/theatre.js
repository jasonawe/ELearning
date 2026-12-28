import { store } from "../../store/index.js";
import { playSfx, speak } from "../../services/audio.js";
import { startSpeakCheck, stopActiveSpeech } from "../../services/speech-recorder.js";
import { escapeHtml, showToast } from "../../utils/dom.js";
import { shuffle } from "../../utils/helpers.js";
import { rewardBeads } from "../feedback.js";

function prepareSentence(unit) {
  const ui = store.getUi();
  const s = unit.sentences[ui.sentenceIdx];
  if (!s) return;
  ui.sentencePool = shuffle(s.words.map((w, idx) => ({ id: `w_${idx}`, text: w, used: false })));
  ui.sentenceChosen = [];
  ui.sentenceSolved = false;
}

export function initTheatreStage(unit) {
  store.setUi({ sentenceIdx: 0 });
  prepareSentence(unit);
}

export function renderStageTheatre(panel, unit, { scope, switchStage }) {
  const ui = store.getUi();
  scope.onCleanup(stopActiveSpeech);

  if (ui.sentenceIdx < unit.sentences.length && !ui.sentencePool.length && !ui.sentenceChosen.length) {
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

  const s = unit.sentences[ui.sentenceIdx];
  const sentenceBoxHtml = s
    ? `
      <p style="font-weight:800; color:var(--primary-dark); margin-bottom:6px;">
        第 ${ui.sentenceIdx + 1}/${unit.sentences.length} 句：${escapeHtml(s.zh)}
      </p>
      <p style="font-size:0.86rem; color:var(--muted);">按正确语序点击词块，拼出完整英语句子（+5 颗豆）</p>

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
            <button class="btn btn-ghost btn-sm" id="btn-toggle-story-zh">${ui.showReadingZh ? "🙈 隐藏译文" : "👀 查看中文译文"}</button>
          </div>
        </div>
        <div class="reading-text-en" id="reading-text-en" title="点击朗读整篇短文">${escapeHtml(unit.reading.text)}</div>
        ${ui.showReadingZh ? `<p style="font-size:0.9rem; color:var(--muted); margin-bottom:10px;">${escapeHtml(unit.reading.zh)}</p>` : ""}
        ${unit.reading.questions
          .map((item, qIdx) => {
            const solved = !!ui.readingAnswers[`${unit.id}:${qIdx}`];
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
    document.getElementById("btn-read-story").addEventListener("click", () => speak(unit.reading.text));
    document.getElementById("reading-text-en").addEventListener("click", () => speak(unit.reading.text));
    document.getElementById("btn-toggle-story-zh").addEventListener("click", () => {
      store.setUi({ showReadingZh: !ui.showReadingZh }, "view");
    });
    panel.querySelectorAll("[data-reading-q]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qIdx = Number(btn.dataset.readingQ);
        const oIdx = Number(btn.dataset.readingOpt);
        const qObj = unit.reading.questions[qIdx];
        if (oIdx === qObj.answer) {
          ui.readingAnswers[`${unit.id}:${qIdx}`] = true;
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
        if (res.score >= 75) {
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
      if (ui.sentenceIdx < unit.sentences.length) {
        prepareSentence(unit);
      }
      store.notify("view");
    });
  } else {
    document.getElementById("btn-theatre-to-bead")?.addEventListener("click", () => switchStage("bead"));
  }
}
