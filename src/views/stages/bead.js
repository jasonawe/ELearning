import { BEAD_PALETTE } from "../../data/palette.js";
import { BEAD_PATTERNS } from "../../data/patterns.js";
import { store } from "../../store/index.js";
import { getUnitBoard, getUnitStageStatus } from "../../store/selectors.js";
import { playSfx } from "../../services/audio.js";
import { burstBeadParticles } from "../../services/fx-canvas.js";
import { showToast } from "../../utils/dom.js";
import { getPatternRequiredCells } from "../../utils/helpers.js";
import { bind3dStageEvents, build3dBoardHtml } from "../bead-3d.js";
import { openBeadStudio } from "../bead-studio.js";

function placePatternBead(unit, key) {
  const state = store.getState();
  const board = getUnitBoard(state, unit.id);
  if (board.ironed) return;
  const pat = BEAD_PATTERNS[unit.patternId];
  const [r, c] = key.split(",").map(Number);
  const guideCode = pat.grid[r][c];
  if (guideCode === ".") {
    showToast("这个位置图纸上是空的，点带淡色虚线的孔哦～");
    return;
  }
  const res = store.actions.placeBead(unit.id, key, guideCode);
  if (!res.ok) {
    if (res.reason === "no_beads") {
      playSfx("wrong");
      showToast("库存拼豆用完啦！快去第 1–5 关学英语赚更多拼豆吧～");
    }
    return;
  }
  playSfx("pop");
  store.notify("view");
}

export function renderStageBead(panel, unit, { scope, switchStage }) {
  const state = store.getState();
  const ui = store.getUi();
  const pat = BEAD_PATTERNS[unit.patternId];
  const board = getUnitBoard(state, unit.id);
  const stageStatus = getUnitStageStatus(state, unit);

  if (!stageStatus.allCleared) {
    const tasks = [
      { id: "cards", icon: "🃏", title: "第 1 关 · 单词豆豆卡", desc: `掌握本单元全部 ${(unit.words || []).length} 个单词`, done: stageStatus.cards },
      { id: "phrases", icon: "🧩", title: "第 2 关 · 短语与句型", desc: "听完本单元所有短语搭配与必背核心句型", done: stageStatus.phrases },
      { id: "listen", icon: "🎧", title: "第 3 关 · 听音抓豆豆", desc: "通关听音四选一或拼豆配对消消乐", done: stageStatus.listen },
      { id: "spell", icon: "🫧", title: "第 4 关 · 字母拼豆板", desc: "完成本单元全部单词拼写挑战", done: stageStatus.spell },
      { id: "theatre", icon: "🎭", title: "第 5 关 · 对话与阅读", desc: "完成句型拼拼乐与 Extend 课文阅读挑战", done: stageStatus.theatre }
    ];

    panel.innerHTML = `
      <div class="bead-lock-gate">
        <div class="bead-lock-icon">🔒</div>
        <h3>完成本单元第 1–5 关全部任务，解锁「${pat.emoji} ${pat.name}」拼豆台与图鉴！</h3>
        <p class="bead-lock-sub">
          当前已完成 <b>${stageStatus.doneCount} / 5</b> 关 · 全部完成后即可解锁本单元 3D 图鉴并亲手拼出挂件哦～
        </p>
        <div class="bead-lock-list">
          ${tasks
            .map(
              (t) => `
            <div class="bead-lock-row ${t.done ? "is-done" : ""}">
              <div class="bead-lock-left">
                <span class="bead-lock-orb">${t.icon}</span>
                <div>
                  <div class="bead-lock-title">${t.title}</div>
                  <div class="bead-lock-desc">${t.desc}</div>
                </div>
              </div>
              ${
                t.done
                  ? `<span class="qw-done-pill" style="font-size:0.8rem; padding:5px 12px;">✅ 已完成</span>`
                  : `<button type="button" class="btn btn-primary btn-sm" data-jump-stage="${t.id}">去完成 →</button>`
              }
            </div>
          `
            )
            .join("")}
        </div>
      </div>
    `;

    panel.querySelectorAll("[data-jump-stage]").forEach((btn) => {
      btn.addEventListener("click", () => switchStage(btn.dataset.jumpStage));
    });
    return;
  }

  const requiredCells = getPatternRequiredCells(unit.patternId);
  const placedCount = requiredCells.filter((c) => board.placed[c.key]).length;
  const isComplete = placedCount === requiredCells.length && requiredCells.length > 0;

  let cellsHtml = "";
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const key = `${r},${c}`;
      if (ui.beadMode === "pattern") {
        const guideCode = pat.grid[r][c];
        const placedCode = board.placed[key];
        if (placedCode && BEAD_PALETTE[placedCode]) {
          cellsHtml += `<div class="peg-cell placed" data-cell="${key}" style="background:${BEAD_PALETTE[placedCode].hex}"></div>`;
        } else if (guideCode !== "." && BEAD_PALETTE[guideCode]) {
          const hex = BEAD_PALETTE[guideCode].hex;
          cellsHtml += `<div class="peg-cell has-guide" data-cell="${key}" style="background:${hex}33" title="点这里放一颗${BEAD_PALETTE[guideCode].name}拼豆"></div>`;
        } else {
          cellsHtml += `<div class="peg-cell" data-cell="${key}"></div>`;
        }
      } else if (ui.beadMode === "free") {
        const code = ui.freeGrid[key];
        if (code && BEAD_PALETTE[code]) {
          cellsHtml += `<div class="peg-cell placed" data-free-cell="${key}" style="background:${BEAD_PALETTE[code].hex}"></div>`;
        } else {
          cellsHtml += `<div class="peg-cell" data-free-cell="${key}"></div>`;
        }
      }
    }
  }

  const paletteButtons = Object.entries(BEAD_PALETTE)
    .filter(([code]) => code !== ".")
    .map(
      ([code, info]) => `
      <button class="swatch-btn ${ui.freeColor === code ? "active" : ""}"
              style="background:${info.hex}"
              data-swatch="${code}"
              title="${info.name}"></button>
    `
    )
    .join("");

  const guideMap = {};
  pat.grid.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      if (row[c] !== ".") guideMap[`${r},${c}`] = row[c];
    }
  });

  const leftStageHtml =
    ui.beadMode === "3d"
      ? build3dBoardHtml(board.placed, board.ironed, `${pat.emoji} ${pat.name}`, {
          interactive: !board.ironed,
          autoSpin: board.ironed,
          guideMap,
          onCellAction: (r, c) => placePatternBead(unit, `${r},${c}`)
        })
      : `
        <div class="pegboard-frame" id="pegboard-frame">
          <div class="pegboard-grid ${ui.beadMode === "pattern" && board.ironed ? "ironed" : ""}" id="pegboard-grid">
            ${cellsHtml}
          </div>
        </div>
      `;

  panel.innerHTML = `
    <div class="workbench-layout">
      ${leftStageHtml}

      <div class="workbench-side">
        <div style="display:flex; flex-wrap:wrap; gap:8px;">
          <button class="btn ${ui.beadMode === "3d" ? "btn-warning" : "btn-ghost"} btn-sm" id="btn-mode-3d">
            🧊 3D 立体拼豆
          </button>
          <button class="btn ${ui.beadMode === "pattern" ? "btn-primary" : "btn-ghost"} btn-sm" id="btn-mode-pattern">
            📐 2D 平面板
          </button>
          <button class="btn ${ui.beadMode === "free" ? "btn-secondary" : "btn-ghost"} btn-sm" id="btn-mode-free">
            🎨 自由画板
          </button>
          <button class="btn btn-primary btn-sm" id="btn-open-fullscreen-bead">
            ⛶ 全屏拼豆工坊
          </button>
        </div>

        ${
          ui.beadMode === "pattern" || ui.beadMode === "3d"
            ? `
              <div class="workbench-card">
                <h3>${pat.emoji} ${pat.name} · 进度：${placedCount} / ${requiredCells.length} 颗豆</h3>
                <div class="progress-bar" style="margin:10px 0 12px;">
                  <div class="progress-fill" style="width:${Math.round((placedCount / requiredCells.length) * 100)}%; background:${unit.color}"></div>
                </div>
                <p style="font-size:0.9rem; color:var(--muted); margin-bottom:14px;">
                  ${
                    board.ironed
                      ? "🎉 这枚 3D 拼豆挂件已经熨烫定型啦！鼠标拖动左侧 360° 欣赏你的作品吧！"
                      : isComplete
                      ? "✨ 所有豆子都拼好啦！快垫上烘焙纸，点击下方按钮熨烫定型吧！"
                      : ui.beadMode === "3d"
                      ? `🧊 直接点击左侧 3D 钉板上带彩色光环的小钉，消耗 1 颗库存拼豆放豆（拖动可 360° 旋转，当前库存：${state.beads} 颗）！`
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
                  <button class="btn btn-ghost btn-sm ${ui.freeColor === "." ? "active" : ""}" data-swatch=".">🧽 橡皮</button>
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
    store.setUi({ beadMode: "pattern" }, "view");
  });
  document.getElementById("btn-mode-3d").addEventListener("click", () => {
    store.setUi({ beadMode: "3d" }, "view");
  });
  document.getElementById("btn-mode-free").addEventListener("click", () => {
    store.setUi({ beadMode: "free" }, "view");
  });
  document.getElementById("btn-open-fullscreen-bead")?.addEventListener("click", () => {
    openBeadStudio({ patternId: unit.patternId, mode: ui.beadMode, returnPage: "unit" });
  });

  if (ui.beadMode === "3d") {
    bind3dStageEvents(panel, scope);
  }

  if (ui.beadMode === "pattern" || ui.beadMode === "3d") {
    if (ui.beadMode === "pattern") {
      panel.querySelectorAll("[data-cell]").forEach((cell) => {
        cell.addEventListener("click", () => placePatternBead(unit, cell.dataset.cell));
      });
    }

    document.getElementById("btn-auto-place5")?.addEventListener("click", () => {
      const remaining = requiredCells.filter((c) => !board.placed[c.key]);
      const count = Math.min(5, remaining.length, store.getState().beads);
      if (count <= 0) return;
      for (let i = 0; i < count; i++) {
        store.actions.placeBead(unit.id, remaining[i].key, remaining[i].code);
      }
      playSfx("pop");
      burstBeadParticles(16);
      store.notify("view");
    });

    document.getElementById("btn-iron-pattern")?.addEventListener("click", () => {
      const host = document.getElementById("pegboard-frame") || document.getElementById("scene-3d-stage");
      if (host) {
        const overlay = document.createElement("div");
        overlay.className = "iron-overlay";
        overlay.innerHTML = `<div style="font-size:3rem;">🔥</div><div>滋滋滋… 正在垫上烘焙纸熨烫定型！</div>`;
        host.appendChild(overlay);
      }
      playSfx("iron");
      burstBeadParticles(42);
      scope.setTimeout(() => {
        store.actions.ironUnitBoard(unit.id);
        store.setUi({ beadMode: "3d", autoSpin3d: true }, "view");
        showToast(`🏅 恭喜！${pat.name} 已变身 3D 拼豆挂件并收录进作品墙！`);
      }, 1400);
    });

    document.getElementById("btn-earn-more")?.addEventListener("click", () => switchStage("listen"));
  } else {
    panel.querySelectorAll("[data-swatch]").forEach((btn) => {
      btn.addEventListener("click", () => {
        store.setUi({ freeColor: btn.dataset.swatch }, "view");
      });
    });

    const gridEl = document.getElementById("pegboard-grid");
    const paintCell = (key) => {
      if (ui.freeColor === ".") {
        delete ui.freeGrid[key];
      } else {
        ui.freeGrid[key] = ui.freeColor;
      }
      playSfx("pop");
      store.notify("view");
    };

    gridEl.querySelectorAll("[data-free-cell]").forEach((cell) => {
      cell.addEventListener("mousedown", () => {
        ui.isPointerDown = true;
        paintCell(cell.dataset.freeCell);
      });
      cell.addEventListener("mouseenter", () => {
        if (ui.isPointerDown) paintCell(cell.dataset.freeCell);
      });
    });

    window.addEventListener(
      "mouseup",
      () => {
        ui.isPointerDown = false;
      },
      { signal: scope.signal }
    );

    document.getElementById("btn-clear-free").addEventListener("click", () => {
      store.setUi({ freeGrid: {} }, "view");
    });

    document.getElementById("btn-save-free").addEventListener("click", () => {
      if (Object.keys(ui.freeGrid).length < 3) {
        showToast("先在底板上多放几颗豆子再熨烫吧～");
        return;
      }
      const title = prompt("给你的原创拼豆作品起个名字吧：", "我的像素挂件") || "我的像素挂件";
      store.actions.saveFreeArtwork(title, ui.freeGrid);
      playSfx("iron");
      burstBeadParticles(36);
      showToast(`🔥 「${title}」已熨烫并挂进作品墙啦！`);
      store.setUi({ freeGrid: {} }, "view");
    });
  }
}
