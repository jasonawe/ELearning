// 视图生命周期清理作用域：统一托管 AbortSignal、定时器与自定义清理回调

export function createScope() {
  const controller = new AbortController();
  const cleanups = [];
  let disposed = false;

  function onCleanup(fn) {
    if (typeof fn !== "function") return;
    if (disposed) {
      try {
        fn();
      } catch {
        // ignore
      }
      return;
    }
    cleanups.push(fn);
  }

  function scopedSetInterval(fn, ms) {
    const id = setInterval(fn, ms);
    onCleanup(() => clearInterval(id));
    return id;
  }

  function scopedSetTimeout(fn, ms) {
    const id = setTimeout(fn, ms);
    onCleanup(() => clearTimeout(id));
    return id;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    controller.abort();
    while (cleanups.length > 0) {
      const fn = cleanups.shift();
      try {
        fn();
      } catch (e) {
        console.warn("清理回调执行失败:", e);
      }
    }
  }

  return {
    signal: controller.signal,
    onCleanup,
    setInterval: scopedSetInterval,
    setTimeout: scopedSetTimeout,
    dispose
  };
}
