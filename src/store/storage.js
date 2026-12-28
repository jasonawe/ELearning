export const STORAGE_KEY = "bead_english_studio_v1";

function getDefaultBackend() {
  try {
    if (
      typeof globalThis !== "undefined" &&
      globalThis.localStorage &&
      typeof globalThis.localStorage.getItem === "function" &&
      typeof globalThis.localStorage.setItem === "function"
    ) {
      return globalThis.localStorage;
    }
  } catch {
    // 忽略隐私模式或无浏览器环境
  }
  return null;
}

export function createStorage(backend = getDefaultBackend()) {
  return {
    load() {
      if (!backend) return null;
      try {
        const raw = backend.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        console.warn("读取存档失败，使用默认状态", e);
        return null;
      }
    },
    save(state) {
      if (!backend) return false;
      try {
        backend.setItem(STORAGE_KEY, JSON.stringify(state));
        return true;
      } catch (e) {
        console.warn("保存存档失败", e);
        return false;
      }
    }
  };
}
