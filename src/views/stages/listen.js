import { store } from "../../store/index.js";
import { playSfx, speak } from "../../services/audio.js";
import { burstBeadParticles } from "../../services/fx-canvas.js";
import { escapeHtml, showToast } from "../../utils/dom.js";
import { shuffle } from "../../utils/helpers.js";
import { rewardBeads } from "../feedback.js";
import { openBlindBoxModal } from "../modals/blindbox.js";

export function initListenStage(unit) {
  store.setUi({
    quizList: shuffle(unit.words),
    quizIdx: 0,
    quizCombo: 0,
    quizAnswered: false,
    matchTiles: [],
    matchSelected: null,
    matchDone: false
  });
}

function initMatchGame(unit) {
  const sample = shuffle(unit.words).slice(0, Math.min(6, unit.words.length));
  const tiles = [];
  sample.forEach((w, idx) => {
    tiles.push({ id: `en_${idx}`, pairId: idx, type: "en", text: `${w.emoji} ${w.word}`, word: w.word, matched: false });
    tiles.push({ id: `zh_${idx}`, pairId: idx, type: "zh", text: w.zh, word: w.word, matched: false });
  });
  store.setUi({
    matchTiles: shuffle(tiles),
    matchSelected: null,
    matchStartTime: Date.now(),
    matchElapsed: 0,
    matchDone: false
  });
}

function bindListenModeSwitch(unit) {
  document.getElementById("btn-mode-quiz")?.addEventListener("click", () => {
    store.setUi({ listenMode: "quiz" });
    initListenStage(unit);
    store.notify("view");
  });
  document.getElementById("btn-mode-match")?.addEventListener("click", () => {
    store.setUi({ listenMode: "match" });
    initMatchGame(unit);
    store.notify("view");
  });
}

export function renderStageListen(panel, unit, { scope, switchStage }) {
  const state = store.getState();
  const ui = store.getUi();

  const modeSwitchHtml = `
    <div class="mode-switch-bar">
      <button class="btn ${ui.listenMode === "quiz" ? "btn-primary" : "btn-ghost"} btn-sm" id="btn-mode-quiz">🎧 听音四选一</button>
      <button class="btn ${ui.listenMode === "match" ? "btn-warning" : "btn-ghost"} btn-sm" id="btn-mode-match">⚡ 拼豆配对消消乐</button>
    </div>
  `;

  if (ui.listenMode === "match") {
    if (!ui.matchTiles.length) initMatchGame(unit);
    const best = state.matchBest[unit.id];
    const remainingPairs = ui.matchTiles.filter((t) => !t.matched).length / 2;

    if (ui.matchDone) {
      panel.innerHTML = `
        ${modeSwitchHtml}
        <div class="quiz-wrap" style="padding:24px 0;">
          <div style="font-size:3.5rem; margin-bottom:8px;">⚡🏆</div>
          <h3 style="font-size:1.5rem; margin-bottom:6px;">配对消消乐通关！用时 ${ui.matchElapsed.toFixed(1)} 秒！</h3>
          <p style="color:var(--muted); margin-bottom:20px;">本单元最快纪录：<b>${best ? best.toFixed(1) + " 秒" : "--"}</b>（25秒内或破纪录额外送稀有闪豆！）</p>
          <div class="flashcard-controls">
            <button class="btn btn-warning" id="btn-match-again">⚡ 再刷一次破纪录</button>
            <button class="btn btn-primary" id="btn-match-next">🫧 去第 4 关：字母拼豆板</button>
          </div>
        </div>
      `;
      bindListenModeSwitch(unit);
      document.getElementById("btn-match-again").addEventListener("click", () => {
        initMatchGame(unit);
        store.notify("view");
      });
      document.getElementById("btn-match-next").addEventListener("click", () => switchStage("spell"));
      return;
    }

    // 计时器交由 scope 托管，切关或重绘自动清理
    scope.setInterval(() => {
      if (ui.matchDone) return;
      ui.matchElapsed = (Date.now() - ui.matchStartTime) / 1000;
      const tEl = document.getElementById("match-timer-val");
      if (tEl) tEl.textContent = `${ui.matchElapsed.toFixed(1)}s`;
    }, 100);

    panel.innerHTML = `
      ${modeSwitchHtml}
      <div class="match-hud">
        <span>⚡ 点中「英文 + 中文」配对即可消除！</span>
        <span>剩余：<b>${remainingPairs}</b> 对</span>
        <span>⏱️ <b id="match-timer-val">${ui.matchElapsed.toFixed(1)}s</b></span>
        <span>🏆 最快：<b>${best ? best.toFixed(1) + "s" : "暂无"}</b></span>
        <button class="btn btn-ghost btn-sm" id="btn-match-restart">🔄 重新洗牌</button>
      </div>
      <div class="match-grid">
        ${ui.matchTiles
          .map(
            (t) => `
          <button class="match-tile type-${t.type} ${t.matched ? "matched" : ""} ${ui.matchSelected === t.id ? "selected" : ""}"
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
      initMatchGame(unit);
      store.notify("view");
    });

    panel.querySelectorAll("[data-match-tile]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tile = ui.matchTiles.find((t) => t.id === btn.dataset.matchTile);
        if (!tile || tile.matched) return;
        if (tile.type === "en") speak(tile.word);

        if (!ui.matchSelected) {
          store.setUi({ matchSelected: tile.id }, "view");
          playSfx("pop");
          return;
        }
        if (ui.matchSelected === tile.id) {
          store.setUi({ matchSelected: null }, "view");
          return;
        }

        const first = ui.matchTiles.find((t) => t.id === ui.matchSelected);
        if (first && first.pairId === tile.pairId && first.type !== tile.type) {
          first.matched = true;
          tile.matched = true;
          ui.matchSelected = null;
          playSfx("correct");
          burstBeadParticles(12);
          store.actions.markWordMastered(unit.id, tile.word);

          const allDone = ui.matchTiles.every((t) => t.matched);
          if (allDone) {
            ui.matchDone = true;
            store.actions.markUnitTask(unit.id, "listen");
            ui.matchElapsed = (Date.now() - ui.matchStartTime) / 1000;
            const elapsedRounded = Number(ui.matchElapsed.toFixed(1));
            const isRecord = store.actions.recordMatchBest(unit.id, elapsedRounded);
            const bonusRare = isRecord || ui.matchElapsed <= 25 ? 1 : 0;
            playSfx("iron");
            rewardBeads(6, isRecord ? `🏆 新纪录 ${ui.matchElapsed.toFixed(1)}s！` : "消消乐通关！", bonusRare);
          }
          store.notify("view");
        } else {
          playSfx("wrong");
          btn.classList.add("wrong-shake");
          ui.matchSelected = null;
          scope.setTimeout(() => store.notify("view"), 320);
        }
      });
    });
    return;
  }

  if (!ui.quizList.length) initListenStage(unit);

  if (ui.quizIdx >= ui.quizList.length) {
    store.actions.markUnitTask(unit.id, "listen");
    panel.innerHTML = `
      ${modeSwitchHtml}
      <div class="quiz-wrap" style="padding: 28px 0;">
        <div style="font-size:3.5rem; margin-bottom:10px;">🎉</div>
        <h3 style="font-size:1.5rem; margin-bottom:8px;">太厉害啦！本单元听音挑战全部通关！</h3>
        <p style="color:var(--muted); margin-bottom:22px;">你的小耳朵超灵敏，还可以试试旁边的「⚡ 拼豆配对消消乐」刷纪录！</p>
        <div class="flashcard-controls">
          <button class="btn btn-ghost" id="btn-quiz-retry">🔄 再玩一轮</button>
          <button class="btn btn-warning" id="btn-try-match">⚡ 玩配对消消乐</button>
          <button class="btn btn-primary" id="btn-go-spell">🫧 去第 4 关：字母拼豆板</button>
        </div>
      </div>
    `;
    bindListenModeSwitch(unit);
    document.getElementById("btn-quiz-retry").addEventListener("click", () => {
      initListenStage(unit);
      store.notify("view");
    });
    document.getElementById("btn-try-match").addEventListener("click", () => {
      store.setUi({ listenMode: "match" });
      initMatchGame(unit);
      store.notify("view");
    });
    document.getElementById("btn-go-spell").addEventListener("click", () => switchStage("spell"));
    return;
  }

  const target = ui.quizList[ui.quizIdx];
  const distractors = shuffle(unit.words.filter((w) => w.word !== target.word)).slice(0, 3);
  const options = shuffle([target, ...distractors]);

  panel.innerHTML = `
    ${modeSwitchHtml}
    <div class="quiz-wrap">
      <div class="quiz-top-meta">
        <span>第 ${ui.quizIdx + 1} / ${ui.quizList.length} 题</span>
        <span class="combo-badge">🔥 连击 ${ui.quizCombo}（每3连击掉盲盒！）</span>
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
  scope.setTimeout(() => speak(target.word), 180);
  document.getElementById("btn-quiz-play").addEventListener("click", () => speak(target.word));

  const optBtns = panel.querySelectorAll(".option-btn");
  optBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (ui.quizAnswered) return;
      ui.quizAnswered = true;
      const picked = btn.dataset.word;
      optBtns.forEach((b) => (b.disabled = true));

      if (picked === target.word) {
        btn.classList.add("correct");
        ui.quizCombo++;
        store.actions.markWordMastered(unit.id, target.word);
        playSfx("correct");
        const gotBlindBox = ui.quizCombo > 0 && ui.quizCombo % 3 === 0;
        if (gotBlindBox) {
          store.actions.addBlindBox(1);
          rewardBeads(3, `🎁 ${ui.quizCombo}连击掉落 1 个拼豆盲盒！快去拆箱吧！`);
          scope.setTimeout(() => {
            openBlindBoxModal({ sourceHint: `🔥 听音 ${ui.quizCombo} 连击掉落拼豆盲盒！` });
          }, 420);
        } else {
          rewardBeads(3, `${target.word} = ${target.zh}`);
        }
      } else {
        btn.classList.add("wrong");
        ui.quizCombo = 0;
        playSfx("wrong");
        store.actions.recordMistake(unit.id, target);
        optBtns.forEach((b) => {
          if (b.dataset.word === target.word) b.classList.add("correct");
        });
        showToast(`再听一次：${target.word}（${target.zh}），已收入错题悬赏榜`);
      }

      scope.setTimeout(() => {
        store.setUi({ quizIdx: ui.quizIdx + 1, quizAnswered: false }, "view");
      }, 1150);
    });
  });
}
