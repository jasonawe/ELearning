import { BEAD_COLORS } from "../../data/progression.js";
import { store } from "../../store/index.js";
import { playSfx, speak } from "../../services/audio.js";
import { escapeHtml, showToast } from "../../utils/dom.js";
import { shuffle } from "../../utils/helpers.js";
import { rewardBeads } from "../feedback.js";

function prepareCurrentSpellWord() {
  const ui = store.getUi();
  if (ui.spellIdx >= ui.spellList.length) return;
  const w = ui.spellList[ui.spellIdx];
  const chars = w.word.split("");
  const tiles = [];
  ui.spellInput = chars.map((ch, idx) => {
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
  ui.spellTiles = shuffle(tiles);
  ui.spellSolved = false;
}

export function initSpellStage(unit) {
  store.setUi({
    spellList: shuffle(unit.words),
    spellIdx: 0
  });
  prepareCurrentSpellWord();
}

export function renderStageSpell(panel, unit, { scope, switchStage }) {
  const ui = store.getUi();
  if (!ui.spellList.length) initSpellStage(unit);

  const buildSlotsHtml = () =>
    ui.spellInput
      .map((slot, idx) => {
        if (slot && slot.fixed) {
          return `<div class="letter-slot space-slot">${slot.char === "-" ? "-" : ""}</div>`;
        }
        if (slot && slot.tileId) {
          const tile = ui.spellTiles.find((t) => t.id === slot.tileId);
          return `<button class="letter-slot filled" style="background:${tile.color}" data-remove-slot="${idx}" title="点此取下字母豆">${escapeHtml(tile.char)}</button>`;
        }
        return `<div class="letter-slot"></div>`;
      })
      .join("");

  const buildActionBtnHtml = () =>
    ui.spellSolved
      ? `<button class="btn btn-success" id="btn-spell-next">太棒了！下一个 ➡️</button>`
      : `<button class="btn btn-ghost btn-sm" id="btn-spell-skip">跳过这题</button>`;

  // 局部无刷新更新：仅更新拼豆槽、字母豆禁用态与右侧操作按钮，不重绘外层页面
  const syncBoardInPlace = () => {
    const slotsEl = panel.querySelector("#spell-slots");
    if (slotsEl) slotsEl.innerHTML = buildSlotsHtml();

    panel.querySelectorAll("[data-pick-tile]").forEach((btn) => {
      const tile = ui.spellTiles.find((t) => t.id === btn.dataset.pickTile);
      if (tile) btn.disabled = tile.used || ui.spellSolved;
    });

    const actionWrap = panel.querySelector("#spell-action-slot");
    if (actionWrap) {
      actionWrap.innerHTML = buildActionBtnHtml();
      bindWordActionButtons();
    }
  };

  const pickSpellTile = (tileId) => {
    if (ui.spellSolved) return;
    const tile = ui.spellTiles.find((t) => t.id === tileId && !t.used);
    if (!tile) return;
    const emptyIdx = ui.spellInput.findIndex((s) => s === null);
    if (emptyIdx === -1) return;

    tile.used = true;
    ui.spellInput[emptyIdx] = { tileId: tile.id, char: tile.char };
    playSfx("pop");

    const stillEmpty = ui.spellInput.some((s) => s === null);
    if (!stillEmpty) {
      const target = ui.spellList[ui.spellIdx];
      const built = ui.spellInput.map((s) => s.char).join("");
      if (built.toLowerCase() === target.word.toLowerCase()) {
        ui.spellSolved = true;
        store.actions.markWordMastered(unit.id, target.word);
        playSfx("correct");
        speak(target.word);
        rewardBeads(4, `完美拼出 ${target.word}！`);
      } else {
        playSfx("wrong");
        store.actions.recordMistake(unit.id, target);
        showToast("顺序好像差了一点点，点字母豆取下来调一调哦～");
      }
    }
    syncBoardInPlace();
  };

  const bindWordActionButtons = () => {
    panel.querySelector("#btn-spell-next")?.addEventListener("click", () => {
      ui.spellIdx++;
      prepareCurrentSpellWord();
      renderWordView();
      if (ui.spellIdx < ui.spellList.length) {
        speak(ui.spellList[ui.spellIdx].word);
      }
    });

    panel.querySelector("#btn-spell-skip")?.addEventListener("click", () => {
      const curWord = ui.spellList[ui.spellIdx];
      if (curWord) store.actions.recordMistake(unit.id, curWord);
      ui.spellIdx++;
      prepareCurrentSpellWord();
      renderWordView();
    });
  };

  const renderWordView = () => {
    if (ui.spellIdx >= ui.spellList.length) {
      store.actions.markUnitTask(unit.id, "spell");
      panel.innerHTML = `
        <div class="spell-wrap" style="padding: 28px 0;">
          <div style="font-size:3.5rem; margin-bottom:10px;">🏆</div>
          <h3 style="font-size:1.5rem; margin-bottom:8px;">字母拼豆大师！全部单词拼写通关！</h3>
          <p style="color:var(--muted); margin-bottom:22px;">快去第 5 关演小剧场，或者直接去第 6 关 3D 拼豆创作台吧！</p>
          <div class="flashcard-controls">
            <button class="btn btn-ghost" id="btn-spell-retry">🔄 再拼一轮</button>
            <button class="btn btn-primary" id="btn-go-theatre">🎭 去第 5 关：对话与阅读</button>
            <button class="btn btn-warning" id="btn-go-bead-now">🎨 去第 6 关：拼豆台</button>
          </div>
        </div>
      `;
      panel.querySelector("#btn-spell-retry").addEventListener("click", () => {
        initSpellStage(unit);
        renderWordView();
      });
      panel.querySelector("#btn-go-theatre").addEventListener("click", () => switchStage("theatre"));
      panel.querySelector("#btn-go-bead-now").addEventListener("click", () => switchStage("bead"));
      return;
    }

    const w = ui.spellList[ui.spellIdx];
    const trayHtml = ui.spellTiles
      .map(
        (t) => `
        <button class="letter-bead" style="background:${t.color}" data-pick-tile="${t.id}" ${t.used || ui.spellSolved ? "disabled" : ""}>
          ${escapeHtml(t.char)}
        </button>
      `
      )
      .join("");

    panel.innerHTML = `
      <div class="spell-wrap">
        <div class="card-counter">
          <span>第 ${ui.spellIdx + 1} / ${ui.spellList.length} 个拼词豆板</span>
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

        <div class="spell-slots" id="spell-slots">${buildSlotsHtml()}</div>
        <div class="bead-tray" id="bead-tray">${trayHtml}</div>

        <div class="flashcard-controls">
          <button class="btn btn-ghost btn-sm" id="btn-spell-hint">💡 提示一个字母</button>
          <button class="btn btn-ghost btn-sm" id="btn-spell-clear">🧹 清空重拼</button>
          <span id="spell-action-slot">${buildActionBtnHtml()}</span>
        </div>
      </div>
    `;

    panel.querySelector("#btn-spell-listen").addEventListener("click", () => speak(w.word));

    panel.querySelector("#bead-tray").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-pick-tile]");
      if (btn) pickSpellTile(btn.dataset.pickTile);
    });

    panel.querySelector("#spell-slots").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-remove-slot]");
      if (!btn || ui.spellSolved) return;
      const idx = Number(btn.dataset.removeSlot);
      const slot = ui.spellInput[idx];
      if (slot && slot.tileId) {
        const tile = ui.spellTiles.find((t) => t.id === slot.tileId);
        if (tile) tile.used = false;
        ui.spellInput[idx] = null;
        playSfx("pop");
        syncBoardInPlace();
      }
    });

    panel.querySelector("#btn-spell-hint").addEventListener("click", () => {
      if (ui.spellSolved) return;
      const targetChars = w.word.split("");
      const nextEmpty = ui.spellInput.findIndex((s) => s === null);
      if (nextEmpty === -1) return;
      const neededChar = targetChars[nextEmpty];
      const matchTile = ui.spellTiles.find((t) => !t.used && t.char === neededChar);
      if (matchTile) pickSpellTile(matchTile.id);
    });

    panel.querySelector("#btn-spell-clear").addEventListener("click", () => {
      if (ui.spellSolved) return;
      ui.spellTiles.forEach((t) => (t.used = false));
      ui.spellInput = ui.spellInput.map((s) => (s && s.fixed ? s : null));
      syncBoardInPlace();
    });

    bindWordActionButtons();
  };

  renderWordView();

  // 键盘输入监听绑定在当前视图 scope 上，离开拼词关自动清理
  window.addEventListener(
    "keydown",
    (e) => {
      if (ui.spellSolved || ui.spellIdx >= ui.spellList.length) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const overlay = document.getElementById("modal-overlay");
      if (overlay && !overlay.classList.contains("hidden")) return;

      if (e.key === "Backspace") {
        for (let i = ui.spellInput.length - 1; i >= 0; i--) {
          const s = ui.spellInput[i];
          if (s && !s.fixed && s.tileId) {
            const tile = ui.spellTiles.find((t) => t.id === s.tileId);
            if (tile) tile.used = false;
            ui.spellInput[i] = null;
            playSfx("pop");
            syncBoardInPlace();
            break;
          }
        }
        return;
      }

      if (e.key.length === 1 && /[a-zA-Z]/.test(e.key)) {
        const tile = ui.spellTiles.find(
          (t) => !t.used && t.char.toLowerCase() === e.key.toLowerCase()
        );
        if (tile) {
          pickSpellTile(tile.id);
        }
      }
    },
    { signal: scope.signal }
  );
}
