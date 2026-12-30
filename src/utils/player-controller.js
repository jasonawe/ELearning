import { playSfx } from "../services/audio.js";
import { showToast } from "./dom.js";

const EMOTE_SEQUENCE = [
  { id: "spin", label: "💃 开心转圈" },
  { id: "cheer", label: "🙌 蹦跳欢呼" },
  { id: "flip", label: "🤸 空中前空翻" }
];

/**
 * 统一的 3D 角色高自由度控制器：
 * 支持：跳跃 & 二段跳前空翻 & 长按滑翔、自由飞行（可飞越建筑与云端）、
 * 疾跑冲刺、趣味动作表情（转圈/欢呼/空翻）、以及键盘 + 屏幕按钮同步控制。
 */
export function createPlayerController({
  baseY = 0.08,
  baseSpeed = 7.6,
  sprintMultiplier = 1.85,
  flySpeedMultiplier = 1.35,
  maxFlyHeight = 14,
  onStateChange = () => {}
} = {}) {
  const state = {
    y: baseY,
    vy: 0,
    isGrounded: true,
    jumpCount: 0,
    isFlying: false,
    shiftHeld: false,
    sprintToggle: false,
    spaceHeld: false,
    flyUpHeld: false,
    flyDownHeld: false,
    walkPhase: 0,
    flipAngle: 0,
    flipping: false,
    emoteType: "",
    emoteTimer: 0,
    emoteCycleIdx: 0
  };

  function getPublicState() {
    return {
      isFlying: state.isFlying,
      isSprinting: state.shiftHeld || state.sprintToggle,
      sprintToggle: state.sprintToggle,
      isGrounded: state.isGrounded,
      y: state.y
    };
  }

  function emitState() {
    onStateChange(getPublicState());
  }

  function triggerJump() {
    if (state.isFlying) {
      // 飞行状态下点跳快速上升一小段
      state.vy = 4.2;
      playSfx("pop");
      return "fly-boost";
    }
    if (state.isGrounded || state.jumpCount === 0) {
      state.isGrounded = false;
      state.jumpCount = 1;
      state.vy = 9.2;
      playSfx("pop");
      emitState();
      return "jump";
    }
    if (state.jumpCount === 1) {
      state.jumpCount = 2;
      state.vy = 8.4;
      state.flipping = true;
      state.flipAngle = 0;
      playSfx("correct");
      emitState();
      return "double-jump";
    }
    // 空中三连按空格：无缝展开自由飞行！
    state.isFlying = true;
    state.vy = 2.6;
    state.flipping = false;
    state.flipAngle = 0;
    playSfx("iron");
    showToast("🪽 已展开自由飞行！空格/Q 上升 · C 下降 · F 降落");
    emitState();
    return "fly-start";
  }

  function toggleFly(force) {
    const next = typeof force === "boolean" ? force : !state.isFlying;
    if (state.isFlying === next) return state.isFlying;
    state.isFlying = next;
    if (next) {
      state.isGrounded = false;
      state.jumpCount = 0;
      state.y = Math.max(state.y, baseY + 1.1);
      state.vy = 1.6;
      playSfx("iron");
      showToast("🪽 自由飞行开启！可飞越建筑与云端俯瞰全岛");
    } else {
      state.flyUpHeld = false;
      state.flyDownHeld = false;
      state.vy = Math.min(state.vy, 0);
      playSfx("pop");
      showToast("🦶 已收起翅膀，平滑降落");
    }
    emitState();
    return state.isFlying;
  }

  function toggleSprint(force) {
    const next = typeof force === "boolean" ? force : !state.sprintToggle;
    state.sprintToggle = next;
    playSfx("click");
    emitState();
    return state.sprintToggle;
  }

  function triggerEmote(kind) {
    let chosen = kind;
    if (!chosen) {
      chosen = EMOTE_SEQUENCE[state.emoteCycleIdx % EMOTE_SEQUENCE.length].id;
      state.emoteCycleIdx = (state.emoteCycleIdx + 1) % EMOTE_SEQUENCE.length;
    }
    state.emoteType = chosen;
    state.emoteTimer = chosen === "flip" ? 0.72 : 1.05;
    if (chosen === "flip") {
      state.flipping = true;
      state.flipAngle = 0;
      if (state.isGrounded && !state.isFlying) {
        state.isGrounded = false;
        state.vy = 7.2;
      }
      playSfx("correct");
    } else if (chosen === "cheer") {
      if (state.isGrounded && !state.isFlying) {
        state.isGrounded = false;
        state.vy = 6.0;
      }
      playSfx("iron");
    } else {
      playSfx("pop");
    }
    return chosen;
  }

  function setFlyVertical(dir, active) {
    if (dir === "up") state.flyUpHeld = Boolean(active);
    if (dir === "down") state.flyDownHeld = Boolean(active);
  }

  function handleKeyDown(e) {
    const tag = e.target?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return false;
    const k = e.key.toLowerCase();

    if (e.code === "Space" || k === " ") {
      e.preventDefault();
      if (!e.repeat) {
        triggerJump();
      }
      state.spaceHeld = true;
      return true;
    }
    if (k === "shift") {
      if (!state.shiftHeld) {
        state.shiftHeld = true;
        emitState();
      }
      return true;
    }
    if (k === "f" && !e.repeat) {
      toggleFly();
      return true;
    }
    if (k === "q") {
      state.flyUpHeld = true;
      return true;
    }
    if (k === "c" || k === "control") {
      state.flyDownHeld = true;
      return true;
    }
    if ((k === "1" || k === "r") && !e.repeat) {
      triggerEmote("spin");
      return true;
    }
    if (k === "2" && !e.repeat) {
      triggerEmote("cheer");
      return true;
    }
    if (k === "3" && !e.repeat) {
      triggerEmote("flip");
      return true;
    }
    return false;
  }

  function handleKeyUp(e) {
    const k = e.key.toLowerCase();
    if (e.code === "Space" || k === " ") {
      state.spaceHeld = false;
    }
    if (k === "shift") {
      if (state.shiftHeld) {
        state.shiftHeld = false;
        emitState();
      }
    }
    if (k === "q") state.flyUpHeld = false;
    if (k === "c" || k === "control") state.flyDownHeld = false;
  }

  function update({ player, moveVec, dt, t, clampPosition }) {
    const sprinting = state.shiftHeld || state.sprintToggle;
    const moving = moveVec && moveVec.lengthSq() > 0.001;

    // 1. 水平移动
    if (moving) {
      moveVec.normalize();
      const speedMult = (sprinting ? sprintMultiplier : 1) * (state.isFlying ? flySpeedMultiplier : 1);
      const step = baseSpeed * speedMult * dt;
      const nx = player.position.x + moveVec.x * step;
      const nz = player.position.z + moveVec.z * step;
      if (clampPosition) {
        const clamped = clampPosition(nx, nz, state.isFlying);
        if (clamped) {
          player.position.x = clamped.x;
          player.position.z = clamped.z;
        }
      } else {
        player.position.x = nx;
        player.position.z = nz;
      }

      // 朝向平滑跟随移动方向
      const targetYaw = Math.atan2(moveVec.x, moveVec.z);
      let diff = targetYaw - player.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.rotation.y += diff * Math.min(1, dt * 13);
    }

    // 2. 垂直物理（飞行 vs 跳跃/滑翔/重力）
    if (state.isFlying) {
      const wantUp = state.flyUpHeld || state.spaceHeld;
      const wantDown = state.flyDownHeld;
      const targetVy = wantUp ? 6.8 : wantDown ? -6.8 : 0;
      state.vy += (targetVy - state.vy) * Math.min(1, dt * 9);
      state.y += state.vy * dt;

      if (state.y <= baseY + 0.05 && wantDown) {
        state.y = baseY;
        state.vy = 0;
        state.isFlying = false;
        state.isGrounded = true;
        state.jumpCount = 0;
        emitState();
      } else {
        state.y = Math.max(baseY + 0.45, Math.min(maxFlyHeight, state.y));
      }
    } else if (!state.isGrounded || state.y > baseY + 0.001 || state.vy > 0) {
      const gravity = -24;
      state.vy += gravity * dt;
      // 空中下落时按住空格：柔缓滑翔！
      if (state.spaceHeld && state.vy < -2.6) {
        state.vy = -2.6;
      }
      state.y += state.vy * dt;
      if (state.y <= baseY) {
        state.y = baseY;
        state.vy = 0;
        state.isGrounded = true;
        state.jumpCount = 0;
        state.flipping = false;
        state.flipAngle = 0;
        emitState();
      }
    }

    // 3. 姿态、步态、翻滚与动作表情
    let visualOffsetY = 0;
    let targetPitchX = 0;
    let targetRollZ = 0;

    if (state.isFlying) {
      visualOffsetY = Math.sin(t * 3.4) * 0.14;
      targetPitchX = moving ? (sprinting ? 0.32 : 0.2) : 0.06;
    } else if (!state.isGrounded) {
      targetPitchX = moving ? 0.12 : 0;
    } else if (moving) {
      state.walkPhase += dt * (sprinting ? 18 : 12);
      visualOffsetY = Math.abs(Math.sin(state.walkPhase)) * (sprinting ? 0.2 : 0.14);
      targetPitchX = sprinting ? 0.16 : 0.05;
    } else {
      visualOffsetY = Math.sin(t * 2.4) * 0.03;
    }

    // 脚步动画
    if (player.userData.leftFoot && player.userData.rightFoot) {
      if (state.isGrounded && moving) {
        const stride = sprinting ? 0.2 : 0.14;
        player.userData.leftFoot.position.z = Math.sin(state.walkPhase) * stride;
        player.userData.rightFoot.position.z = -Math.sin(state.walkPhase) * stride;
      } else if (state.isFlying) {
        player.userData.leftFoot.position.z = -0.08 + Math.sin(t * 5) * 0.05;
        player.userData.rightFoot.position.z = -0.08 - Math.sin(t * 5) * 0.05;
      } else {
        player.userData.leftFoot.position.z *= 0.82;
        player.userData.rightFoot.position.z *= 0.82;
      }
    }

    // 动作表情更新
    if (state.emoteTimer > 0) {
      state.emoteTimer = Math.max(0, state.emoteTimer - dt);
      if (state.emoteType === "spin") {
        player.rotation.y += dt * Math.PI * 3.6;
        visualOffsetY += Math.abs(Math.sin(state.emoteTimer * 12)) * 0.18;
      } else if (state.emoteType === "cheer") {
        targetRollZ = Math.sin(state.emoteTimer * 22) * 0.22;
      }
      if (state.emoteTimer === 0) {
        state.emoteType = "";
      }
    }

    // 空翻旋转
    if (state.flipping) {
      state.flipAngle += dt * Math.PI * 3.2;
      if (state.flipAngle >= Math.PI * 2) {
        state.flipAngle = 0;
        state.flipping = false;
      }
      player.rotation.x = state.flipAngle;
    } else {
      player.rotation.x += (targetPitchX - player.rotation.x) * Math.min(1, dt * 10);
    }
    player.rotation.z += (targetRollZ - player.rotation.z) * Math.min(1, dt * 12);

    player.position.y = state.y + visualOffsetY;

    return {
      y: player.position.y,
      isFlying: state.isFlying,
      isGrounded: state.isGrounded,
      isSprinting: sprinting
    };
  }

  return {
    triggerJump,
    toggleFly,
    toggleSprint,
    triggerEmote,
    setFlyVertical,
    handleKeyDown,
    handleKeyUp,
    update,
    getState: getPublicState
  };
}

/**
 * 渲染 3D 世界左下角的角色高自由度动作按钮组（跳 / 飞行 / 加速 / 炫舞 + 飞行升降）
 */
export function renderPlayerActionPadHtml() {
  return `
    <div class="bw-action-pad" aria-label="角色自由动作控制">
      <div class="bw-action-row">
        <button type="button" class="bw-act-btn" data-pact="jump" title="跳跃 / 二段跳空翻 / 三连起飞（空格键）">⬆️ 跳</button>
        <button type="button" class="bw-act-btn" data-pact="fly" title="开启或关闭自由飞行模式（F 键）">🪽 飞行</button>
        <button type="button" class="bw-act-btn" data-pact="sprint" title="切换疾跑冲刺模式（或按住 Shift）">⚡ 加速</button>
        <button type="button" class="bw-act-btn" data-pact="emote" title="开心转圈 / 欢呼 / 空翻（1/2/3 或 R 键）">💃 炫舞</button>
      </div>
      <div class="bw-action-row bw-fly-alt-row hidden" data-fly-alt-row="1">
        <button type="button" class="bw-act-btn bw-act-alt" data-fly-dir="up" title="上升高度（空格 / Q）">🔼 上升</button>
        <button type="button" class="bw-act-btn bw-act-alt" data-fly-dir="down" title="下降高度（C 键）">🔽 下降</button>
      </div>
    </div>
  `;
}

/**
 * 绑定 3D 世界动作按钮组到对应世界 API
 */
export function bindPlayerActionPad(rootEl, api, scope) {
  if (!rootEl || !api) return;
  const flyBtn = rootEl.querySelector('[data-pact="fly"]');
  const sprintBtn = rootEl.querySelector('[data-pact="sprint"]');
  const altRow = rootEl.querySelector('[data-fly-alt-row="1"]');

  const syncUi = (st) => {
    if (!st) return;
    if (flyBtn) {
      flyBtn.classList.toggle("is-active", Boolean(st.isFlying));
      flyBtn.textContent = st.isFlying ? "🪽 降落" : "🪽 飞行";
    }
    if (sprintBtn) {
      sprintBtn.classList.toggle("is-active", Boolean(st.isSprinting));
      sprintBtn.textContent = st.isSprinting ? "⚡ 冲刺中" : "⚡ 加速";
    }
    if (altRow) {
      altRow.classList.toggle("hidden", !st.isFlying);
    }
  };

  if (typeof api.onPlayerStateChange === "function") {
    api.onPlayerStateChange(syncUi);
  }
  if (typeof api.getPlayerState === "function") {
    syncUi(api.getPlayerState());
  }

  const evtOpts = scope?.signal ? { signal: scope.signal } : undefined;

  rootEl.querySelectorAll("[data-pact]").forEach((btn) => {
    const act = btn.dataset.pact;
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      api.triggerPlayerAction?.(act);
    }, evtOpts);
  });

  rootEl.querySelectorAll("[data-fly-dir]").forEach((btn) => {
    const dir = btn.dataset.flyDir;
    const start = (e) => {
      e.preventDefault();
      e.stopPropagation();
      api.setFlyVertical?.(dir, true);
    };
    const end = () => api.setFlyVertical?.(dir, false);
    btn.addEventListener("pointerdown", start, evtOpts);
    btn.addEventListener("pointerup", end, evtOpts);
    btn.addEventListener("pointerleave", end, evtOpts);
    btn.addEventListener("pointercancel", end, evtOpts);
  });
}
