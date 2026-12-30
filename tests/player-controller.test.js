import { describe, expect, it } from "vitest";
import { createPlayerController } from "../src/utils/player-controller.js";

function createMockPlayer() {
  return {
    position: { x: 0, y: 0.08, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    userData: {
      leftFoot: { position: { z: 0 } },
      rightFoot: { position: { z: 0 } }
    }
  };
}

function createVec(x = 0, z = 0) {
  return {
    x,
    z,
    lengthSq() {
      return this.x * this.x + this.z * this.z;
    },
    normalize() {
      const len = Math.hypot(this.x, this.z) || 1;
      this.x /= len;
      this.z /= len;
      return this;
    }
  };
}

describe("src/utils/player-controller 角色高自由度控制器", () => {
  it("支持一段跳、二段跳空翻、三连按无缝起飞", () => {
    const ctrl = createPlayerController({ baseY: 0.08 });
    const player = createMockPlayer();

    expect(ctrl.triggerJump()).toBe("jump");
    expect(ctrl.getState().isGrounded).toBe(false);

    ctrl.update({ player, moveVec: createVec(), dt: 0.05, t: 0.05 });
    expect(player.position.y).toBeGreaterThan(0.3);

    expect(ctrl.triggerJump()).toBe("double-jump");
    expect(ctrl.triggerJump()).toBe("fly-start");
    expect(ctrl.getState().isFlying).toBe(true);
  });

  it("支持自由飞行升降与边界扩展，以及冲刺加速", () => {
    const ctrl = createPlayerController({ baseY: 0.08, baseSpeed: 8 });
    const player = createMockPlayer();

    // 正常行走一步
    ctrl.update({ player, moveVec: createVec(1, 0), dt: 0.05, t: 0.05 });
    const normalDx = player.position.x;
    expect(normalDx).toBeCloseTo(0.4, 2);

    // 开启冲刺后移速明显更快
    ctrl.toggleSprint(true);
    const prevX = player.position.x;
    ctrl.update({ player, moveVec: createVec(1, 0), dt: 0.05, t: 0.1 });
    expect(player.position.x - prevX).toBeGreaterThan(normalDx * 1.5);

    // 开启自由飞行并拉升高度
    ctrl.toggleFly(true);
    ctrl.setFlyVertical("up", true);
    for (let i = 0; i < 10; i++) {
      ctrl.update({ player, moveVec: createVec(), dt: 0.05, t: 0.2 + i * 0.05 });
    }
    expect(ctrl.getState().isFlying).toBe(true);
    expect(player.position.y).toBeGreaterThan(2.0);
  });

  it("支持炫舞/欢呼/空翻趣味动作", () => {
    const ctrl = createPlayerController({ baseY: 0.08 });
    const player = createMockPlayer();

    expect(ctrl.triggerEmote()).toBe("spin");
    const yawBefore = player.rotation.y;
    ctrl.update({ player, moveVec: createVec(), dt: 0.05, t: 0.05 });
    expect(player.rotation.y).toBeGreaterThan(yawBefore);

    expect(ctrl.triggerEmote()).toBe("cheer");
    expect(ctrl.triggerEmote()).toBe("flip");
  });
});
