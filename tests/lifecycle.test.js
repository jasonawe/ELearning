import { describe, it, expect, vi } from "vitest";
import { createScope } from "../src/utils/lifecycle.js";

describe("src/utils/lifecycle 视图生命周期清理作用域", () => {
  it("dispose 会中止 AbortSignal 并按序执行所有 onCleanup 回调", () => {
    const scope = createScope();
    const order = [];
    expect(scope.signal.aborted).toBe(false);

    scope.onCleanup(() => order.push("first"));
    scope.onCleanup(() => order.push("second"));
    scope.dispose();

    expect(scope.signal.aborted).toBe(true);
    expect(order).toEqual(["first", "second"]);
  });

  it("单个 cleanup 回调抛错不影响后续清理，且重复 dispose 幂等", () => {
    const scope = createScope();
    const second = vi.fn();
    scope.onCleanup(() => {
      throw new Error("boom");
    });
    scope.onCleanup(second);

    expect(() => scope.dispose()).not.toThrow();
    expect(second).toHaveBeenCalledTimes(1);

    scope.dispose();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it("通过 scope 注册的定时器在 dispose 时自动清除", () => {
    vi.useFakeTimers();
    try {
      const scope = createScope();
      const tick = vi.fn();
      const delayed = vi.fn();
      scope.setInterval(tick, 100);
      scope.setTimeout(delayed, 200);

      vi.advanceTimersByTime(150);
      expect(tick).toHaveBeenCalledTimes(1);
      expect(delayed).toHaveBeenCalledTimes(0);

      scope.dispose();
      vi.advanceTimersByTime(500);
      expect(tick).toHaveBeenCalledTimes(1);
      expect(delayed).toHaveBeenCalledTimes(0);
    } finally {
      vi.useRealTimers();
    }
  });
});
