import { describe, it, expect, vi } from "vitest";
import { createStore } from "../src/store/index.js";
import { createStorage, STORAGE_KEY } from "../src/store/storage.js";
import { migrateState, SCHEMA_VERSION } from "../src/store/schema.js";
import {
  getCurrentBook,
  getCurrentUnit,
  getDueReviewWords,
  getCurrentLevelInfo,
  countIronedTotal
} from "../src/store/selectors.js";

function createMemoryBackend(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    dump: () => Object.fromEntries(map)
  };
}

describe("src/store 集中式状态管理", () => {
  it("损坏 JSON、未知 bookId 或缺失字段的旧存档能安全回退并补齐默认值", () => {
    const brokenBackend = createMemoryBackend({ [STORAGE_KEY]: "{not-valid-json" });
    const store1 = createStore({ storage: createStorage(brokenBackend), today: () => "2026-12-28" });
    expect(store1.getState().bookId).toBe("shenzhen_2026_5a");
    expect(store1.getState().beads).toBe(12);
    expect(store1.getState().rareBeads).toBe(1);
    expect(store1.getState().schemaVersion).toBe(SCHEMA_VERSION);

    const legacy = migrateState(
      { bookId: "non_existent", beads: 50, mastered: { "sz26_u1:hobby": true } },
      "2026-12-28"
    );
    expect(legacy.bookId).toBe("shenzhen_2026_5a");
    expect(legacy.beads).toBe(50);
    expect(legacy.rareBeads).toBe(1);
    expect(legacy.vouchers).toEqual([]);
    expect(legacy.wordReviews).toEqual({});
    expect(legacy.theme).toBe("sakura");
  });

  it("migrateState 与 getUnitBoard 能防御 NaN/Infinity/数组伪装对象及缺失 placed 的旧单元存档", () => {
    const weird = migrateState(
      {
        beads: Number.NaN,
        rareBeads: -5,
        xp: Infinity,
        streakDays: Number.NaN,
        dailyDate: "2026-12-28",
        dailyBeads: "5",
        dailyBonusClaimed: "yes",
        mastered: [],
        unitBoards: { sz26_u1: { ironed: true } }
      },
      "2026-12-28"
    );
    expect(weird.beads).toBe(12);
    expect(weird.rareBeads).toBe(1);
    expect(weird.xp).toBe(0);
    expect(weird.streakDays).toBe(1);
    expect(weird.dailyBeads).toBe(0);
    expect(weird.dailyBonusClaimed).toBe(false);
    expect(Array.isArray(weird.mastered)).toBe(false);

    const backend = createMemoryBackend({
      [STORAGE_KEY]: JSON.stringify({ unitBoards: { sz26_u1: { ironed: false } } })
    });
    const store = createStore({ storage: createStorage(backend), today: () => "2026-12-28" });
    expect(store.actions.placeBead("sz26_u1", "0,4", "R")).toEqual({ ok: true, remainingBeads: 11 });
  });

  it("跨日加载时自动清零当日豆数并重置 dailyBonusClaimed，同时保留连胜天数", () => {
    const backend = createMemoryBackend({
      [STORAGE_KEY]: JSON.stringify({
        dailyDate: "2026-12-27",
        dailyBeads: 18,
        dailyBonusClaimed: true,
        streakDays: 4
      })
    });
    const store = createStore({ storage: createStorage(backend), today: () => "2026-12-28" });
    expect(store.getState().dailyDate).toBe("2026-12-28");
    expect(store.getState().dailyBeads).toBe(0);
    expect(store.getState().dailyBonusClaimed).toBe(false);
    expect(store.getState().streakDays).toBe(4);
  });

  it("addBeads 达到每日目标时仅触发一次连胜与额外奖励，并自动持久化", () => {
    const backend = createMemoryBackend();
    const store = createStore({ storage: createStorage(backend), today: () => "2026-12-28" });

    const r1 = store.actions.addBeads(10, 0);
    expect(r1.dailyJustFinished).toBe(false);
    expect(store.getState().beads).toBe(22);
    expect(store.getState().xp).toBe(20);
    expect(store.getState().dailyBeads).toBe(10);

    const r2 = store.actions.addBeads(5, 1);
    expect(r2.dailyJustFinished).toBe(true);
    expect(store.getState().streakDays).toBe(2);
    // 22 + 5 + 5(bonus) = 32; rare: 1 + 1 + 1(bonus) = 3
    expect(store.getState().beads).toBe(32);
    expect(store.getState().rareBeads).toBe(3);
    expect(store.getState().dailyBonusClaimed).toBe(true);

    // 同日再次加豆不应重复触发每日奖励
    const r3 = store.actions.addBeads(10, 0);
    expect(r3.dailyJustFinished).toBe(false);
    expect(store.getState().streakDays).toBe(2);
    expect(store.getState().beads).toBe(42);

    // 验证已持久化到 storage
    const saved = JSON.parse(backend.getItem(STORAGE_KEY));
    expect(saved.beads).toBe(42);
    expect(saved.streakDays).toBe(2);
  });

  it("艾宾浩斯遗忘曲线：markWordMastered、getDueReviewWords 与 completeReviewWord 正确调度", () => {
    let fakeNow = 1_700_000_000_000;
    const store = createStore({
      storage: createStorage(createMemoryBackend()),
      now: () => fakeNow,
      today: () => "2026-12-28"
    });

    store.actions.markWordMastered("sz26_u1", "weekend");
    expect(store.getState().mastered["sz26_u1:weekend"]).toBe(true);
    expect(store.getState().wordReviews["sz26_u1:weekend"].stage).toBe(0);

    // 未到期时作为最近已学词回退展示
    const recent = getDueReviewWords(store.getState(), fakeNow);
    expect(recent).toHaveLength(1);
    expect(recent[0].key).toBe("sz26_u1:weekend");

    // 推进 2 天后到期
    fakeNow += 2 * 24 * 3600 * 1000;
    const due = getDueReviewWords(store.getState(), fakeNow);
    expect(due).toHaveLength(1);

    const res = store.actions.completeReviewWord("sz26_u1:weekend", 0);
    expect(res.nextStage).toBe(1);
    expect(res.nextDays).toBe(3);
    expect(store.getState().wordReviews["sz26_u1:weekend"].stage).toBe(1);
  });

  it("recordMistake 去重写入，removeMistake 移除并自动持久化", () => {
    const backend = createMemoryBackend();
    const store = createStore({ storage: createStorage(backend), today: () => "2026-12-28" });
    const wordObj = { word: "hobby", zh: "爱好", ipa: "/ˈhɒbi/", example: "My hobby is..." };

    expect(store.actions.recordMistake("sz26_u1", wordObj)).toBe(true);
    expect(store.actions.recordMistake("sz26_u1", wordObj)).toBe(false);
    expect(store.getState().mistakes).toHaveLength(1);

    const removed = store.actions.removeMistake(0);
    expect(removed.word).toBe("hobby");
    expect(store.getState().mistakes).toHaveLength(0);
    expect(JSON.parse(backend.getItem(STORAGE_KEY)).mistakes).toHaveLength(0);
  });

  it("拼豆落豆、熨烫与自由创作正确更新库存与挂件计数", () => {
    const store = createStore({ storage: createStorage(createMemoryBackend()), today: () => "2026-12-28" });

    // 初始 12 豆，落 1 颗扣 1 豆
    expect(store.actions.placeBead("sz26_u1", "0,4", "R")).toEqual({ ok: true, remainingBeads: 11 });
    expect(store.getState().unitBoards.sz26_u1.placed["0,4"]).toBe("R");
    // 同一格重复落豆不扣豆
    expect(store.actions.placeBead("sz26_u1", "0,4", "R")).toEqual({ ok: false, reason: "already_placed" });

    expect(store.actions.ironUnitBoard("sz26_u1")).toBe(true);
    expect(countIronedTotal(store.getState())).toBe(1);

    store.actions.saveFreeArtwork("小花", { "0,0": "R" }, "2026/12/28");
    expect(countIronedTotal(store.getState())).toBe(2);
  });

  it("redeemPrize 余额或挂件不足时拒绝兑换，满足条件时扣减稀有豆并生成兑换券", () => {
    const store = createStore({ storage: createStorage(createMemoryBackend()), today: () => "2026-12-28" });
    // p2 需要 2 枚挂件 + 2 稀有豆，当前 0 挂件 + 1 稀有豆
    expect(store.actions.redeemPrize("p2")).toEqual({ ok: false, reason: "insufficient" });
    expect(store.getState().rareBeads).toBe(1);
    expect(store.getState().vouchers).toHaveLength(0);

    // 满足条件：2 枚挂件 + 2 稀有豆
    store.actions.ironUnitBoard("sz26_u1");
    store.actions.ironUnitBoard("sz26_u2");
    store.actions.addBeads(1, 2, true); // rareBeads = 3
    const ok = store.actions.redeemPrize("p2", "2026/12/28");
    expect(ok.ok).toBe(true);
    expect(store.getState().rareBeads).toBe(1);
    expect(store.getState().vouchers).toHaveLength(1);
    expect(store.getState().vouchers[0].name).toContain("奶茶");
  });

  it("订阅机制按 topbar / view 频道触发，selectors 返回正确当前教材与等级", () => {
    const store = createStore({ storage: createStorage(createMemoryBackend()), today: () => "2026-12-28" });
    const onTopbar = vi.fn();
    const onView = vi.fn();
    store.subscribe("topbar", onTopbar);
    store.subscribe("view", onView);

    store.actions.toggleSlowSpeech();
    expect(onTopbar).toHaveBeenCalledTimes(1);
    expect(onView).toHaveBeenCalledTimes(0);

    store.actions.setBook("shenzhen_old_5a");
    expect(getCurrentBook(store.getState()).id).toBe("shenzhen_old_5a");
    expect(getCurrentUnit(store.getState(), store.getUi()).id).toBe("szold_u1");
    expect(onView).toHaveBeenCalledTimes(1);

    expect(getCurrentLevelInfo(store.getState()).cur.level).toBe(1);
  });

  it("拼豆盲盒支持发放、摇奖拆箱、写入历史与空盒拦截", () => {
    const store = createStore({ storage: createStorage(createMemoryBackend()), today: () => "2026-12-30" });
    // 初始赠送 1 个新手盲盒
    expect(store.getState().blindBoxes).toBe(1);

    store.actions.addBlindBox(1);
    expect(store.getState().blindBoxes).toBe(2);

    // rng 返回 0 -> 命中 SSR (+10 豆, +2 稀有豆)
    const beadsBefore = store.getState().beads;
    const rareBefore = store.getState().rareBeads;
    const res1 = store.actions.openBlindBox(() => 0);
    expect(res1.ok).toBe(true);
    expect(res1.reward.rarity).toBe("SSR");
    expect(store.getState().blindBoxes).toBe(1);
    expect(store.getState().beads).toBe(beadsBefore + 10);
    expect(store.getState().rareBeads).toBe(rareBefore + 2);
    expect(store.getState().blindBoxHistory).toHaveLength(1);

    // 拆完第 2 个后再拆应被拦截
    expect(store.actions.openBlindBox(() => 0.99).ok).toBe(true);
    expect(store.getState().blindBoxes).toBe(0);
    expect(store.actions.openBlindBox()).toEqual({ ok: false, reason: "empty" });
  });

  it("拼豆造型支持切换圆豆/方豆/星豆/爱豆并持久化", () => {
    const backend = createMemoryBackend();
    const store = createStore({ storage: createStorage(backend), today: () => "2026-12-30" });
    expect(store.getState().beadShape).toBe("round");

    expect(store.actions.cycleBeadShape().id).toBe("square");
    expect(store.actions.cycleBeadShape().id).toBe("star");
    expect(store.actions.cycleBeadShape().id).toBe("heart");
    expect(store.actions.cycleBeadShape().id).toBe("round");

    expect(store.actions.setBeadShape("star").id).toBe("star");
    expect(JSON.parse(backend.getItem(STORAGE_KEY)).beadShape).toBe("star");

    // 非法造型回退为默认 round
    expect(store.actions.setBeadShape("invalid").id).toBe("round");
  });

  it("全局 3D 场景背景主题支持切换、持久化并安全回退", () => {
    const backend = createMemoryBackend();
    const store = createStore({ storage: createStorage(backend), today: () => "2026-12-30" });
    expect(store.getState().worldBg).toBe("cream");

    expect(store.actions.cycleWorldBg().id).toBe("galaxy");
    expect(store.actions.cycleWorldBg().id).toBe("forest");
    expect(store.actions.cycleWorldBg().id).toBe("elements");
    expect(JSON.parse(backend.getItem(STORAGE_KEY)).worldBg).toBe("elements");

    expect(store.actions.setWorldBg("nonexistent").id).toBe("galaxy");
  });

  it("轻柔背景音乐开关默认开启并支持切换与持久化", () => {
    const backend = createMemoryBackend();
    const store = createStore({ storage: createStorage(backend), today: () => "2026-12-30" });
    expect(store.getState().bgmEnabled).toBe(true);

    expect(store.actions.toggleBgm()).toBe(false);
    expect(JSON.parse(backend.getItem(STORAGE_KEY)).bgmEnabled).toBe(false);

    expect(store.actions.setBgmEnabled(true)).toBe(true);
    expect(JSON.parse(backend.getItem(STORAGE_KEY)).bgmEnabled).toBe(true);
  });

  it("bgm 服务 toggleBgm 能正常来回切换开启与关闭状态", async () => {
    const { isBgmEnabled, toggleBgm } = await import("../src/services/bgm.js");
    const initial = isBgmEnabled();
    const afterOff = toggleBgm();
    expect(afterOff).toBe(!initial);
    expect(isBgmEnabled()).toBe(!initial);

    const afterOn = toggleBgm();
    expect(afterOn).toBe(initial);
    expect(isBgmEnabled()).toBe(initial);
  });

  it("3D 拼豆小镇支持扩建、多层砌拼豆、摆建筑/作品雕塑与全额退豆拆除", () => {
    const backend = createMemoryBackend();
    const store = createStore({ storage: createStorage(backend), today: () => "2026-12-31" });
    // 初始 12 豆，扩建至 32×32 需要 15 豆 -> 拦截
    expect(store.actions.expandTown("sz26_u1").ok).toBe(false);

    // 补齐拼豆并连续扩建至 Level 1 (36×36) -> Level 5 (300×300 无界大世界)
    store.actions.addBeads(300, 0, true);
    const exp1 = store.actions.expandTown("sz26_u1");
    expect(exp1.ok).toBe(true);
    expect(exp1.tier.gridSize).toBe(36);
    expect(store.actions.expandTown("sz26_u1").tier.gridSize).toBe(64);
    expect(store.actions.expandTown("sz26_u1").tier.gridSize).toBe(120);
    expect(store.actions.expandTown("sz26_u1").tier.gridSize).toBe(200);
    const exp5 = store.actions.expandTown("sz26_u1");
    expect(exp5.ok).toBe(true);
    expect(exp5.tier.gridSize).toBe(300);
    expect(store.actions.expandTown("sz26_u1").reason).toBe("max_level");

    // 砌拼豆消耗 1 豆，拆除退还 1 豆
    const beforeBlock = store.getState().beads;
    expect(store.actions.placeTownBlock("sz26_u1", "2,3,0", "R").ok).toBe(true);
    expect(store.getState().beads).toBe(beforeBlock - 1);
    expect(store.actions.removeTownBlock("sz26_u1", "2,3,0").ok).toBe(true);
    expect(store.getState().beads).toBe(beforeBlock);

    // 摆拼豆小屋消耗 5 豆，摆个人 3D 作品雕塑免费，清空全额退豆
    const p1 = store.actions.placeTownProp("sz26_u1", { type: "house", gx: 5, gz: 5, rotY: 0 });
    expect(p1.ok).toBe(true);
    expect(store.getState().beads).toBe(beforeBlock - 5);

    const p2 = store.actions.placeTownProp("sz26_u1", { type: "artwork", gx: -5, gz: 5, rotY: 0, artworkTitle: "小兔" });
    expect(p2.ok).toBe(true);
    expect(store.getState().beads).toBe(beforeBlock - 5);

    const cleared = store.actions.clearTownBuilds("sz26_u1");
    expect(cleared.refunded).toBe(5);
    expect(store.getState().beads).toBe(beforeBlock);
  });
});
