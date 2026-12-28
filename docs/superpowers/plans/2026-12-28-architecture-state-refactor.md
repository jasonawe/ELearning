# 拼豆英语工坊（ELearning）代码组织与状态管理重构实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将现有的 4 文件单块式代码（`index.html`、`data.js`、`app.js`、`styles.css`）重构为轻量 Vite + 原生 ES Modules + 集中式 Store + 视图生命周期清理 + Vitest 单元测试的清晰架构，同时保持 100% 功能与 `localStorage` 存档向后兼容。

**Architecture:** 保留零运行时第三方依赖的原生 DOM 渲染方式，引入最小化 `vite` 与 `vitest` 作为开发工具链；按职责拆分为 `src/data/`、`src/store/`、`src/services/`、`src/utils/`、`src/views/`、`src/styles/`。所有持久化数据变更收敛到纯净无 DOM 依赖的 `src/store/actions.js` 并自动落盘与分层通知；所有视图级 `window` 监听与定时器通过 `src/utils/lifecycle.js` 的 `AbortController` 作用域统一回收。

**Tech Stack:** Native ES2022 Modules, Vite, Vitest, HTML5 / CSS3 (no UI framework, no TypeScript).

**Spec:** [2026-12-28-architecture-state-refactor-design.md](../specs/2026-12-28-architecture-state-refactor-design.md)

## Global Constraints

- 运行时 0 第三方库依赖；仅在 `devDependencies` 中引入 `vite` 和 `vitest`。
- 必须保持 `localStorage` 键名 `bead_english_studio_v1` 及全部既有字段名完全兼容（`bookId`, `theme`, `beads`, `rareBeads`, `xp`, `slowSpeech`, `mastered`, `wordReviews`, `dailyDate`, `dailyBeads`, `dailyBonusClaimed`, `streakDays`, `matchBest`, `mistakes`, `unitBoards`, `freeArtworks`, `vouchers`）。
- 保持原生 ES Modules JS（不引入 TypeScript、React、Vue 等框架）。
- 视觉、文案、音效、玩法规则与评分公式零退化；6 个单元关卡（`cards`, `phrases`, `listen`, `spell`, `theatre`, `bead`）与 4 个弹窗（`gallery`, `mistakes`, `review`, `prizes`）完整保留。
- 迁移验证完成后，移除根目录旧的 `app.js`、`data.js`、`styles.css`，避免双份代码。

## Review Focus

- **损坏或部分缺失的旧存档**：`localStorage` 中包含非法 JSON、未知 `bookId`、或缺少新增字段（如 `rareBeads`/`wordReviews`/`vouchers`）时，`loadState` 不应抛错，应平滑回退并补齐默认值（由 Task 2 测试钉死）。
- **跨日状态重置与每日目标连胜边界**：存档日期 `dailyDate` 晚于/早于当天时自动清零当日豆数并重置 `dailyBonusClaimed`；同一天内重复超过 `DAILY_GOAL`（15 豆）不得重复发放 +5 豆 / +1 稀有闪豆奖励（由 Task 2 测试钉死）。
- **奖品兑换余额不足或挂件不足防越权**：`redeemPrize` 在 `rareBeads < costRare` 或 `countIronedTotal() < costIroned` 时必须拒绝兑换且不扣减任何库存（由 Task 2 测试钉死）。
- **国内网络下 SpeechRecognition 无返回时的本地声学兜底**：`evaluatePronunciation` 在 `alternatives` 为空数组时，必须依据 `peakVolume` 与 `spokenMs` 稳定返回 0–100 分及逐词对比结果，不得出现 `NaN` 或异常（由 Task 3 测试钉死）。
- **视图重绘与切页时的事件/定时器泄漏**：`createScope().dispose()` 必须中止所有关联 `AbortSignal` 并执行全部 `onCleanup` 回调，即使某个回调抛错也不影响其余清理执行（由 Task 4 测试钉死）。

---

### Task 1: 初始化 Vite + Vitest 工程与拆分静态数据模块 (`src/data/`)

**Files:**
- Create: `package.json`
- Create: `vite.config.js`
- Modify: `.gitignore`
- Create: `src/data/palette.js`
- Create: `src/data/patterns.js`
- Create: `src/data/progression.js`
- Create: `src/data/books/shenzhen-2026-5a.js`
- Create: `src/data/books/shenzhen-old-5a.js`
- Create: `src/data/books/index.js`
- Test: `tests/data.test.js`

**Interfaces:**
- Consumes: 现有 `data.js` 中的全部常量与教材数据。
- Produces:
  - `src/data/palette.js`: `export const BEAD_PALETTE`
  - `src/data/patterns.js`: `export const BEAD_PATTERNS`
  - `src/data/progression.js`: `export const WORKSHOP_LEVELS`, `export const DEFAULT_PRIZES`, `export const THEMES`, `export const CHARM_STYLES`, `export const BEAD_COLORS`, `export const DAILY_GOAL = 15`, `export const REVIEW_DAYS = [1, 3, 7, 15]`
  - `src/data/books/index.js`: `export const BOOKS_DATA`（注册 `shenzhen_2026_5a` 与 `shenzhen_old_5a`）

- [ ] **Step 1: 创建 `package.json`、`vite.config.js`，更新 `.gitignore`（忽略 `node_modules/`、`dist/`），并安装 `vite`、`vitest`**

`package.json` scripts 至少包含：`"dev": "vite"`, `"build": "vite build"`, `"preview": "vite preview"`, `"test": "vitest run"`。
Run: `npm install`
Expected: `node_modules` 安装完成且无错误。

- [ ] **Step 2: 编写数据完整性测试 `tests/data.test.js`**

断言：
- `BEAD_PALETTE` 包含全部 13 个色码键（含 `.`）。
- `BEAD_PATTERNS` 包含全部 14 个 9×9 图案（含 `kite`..`heart` 以及 `bunny`/`boba`/`ribbon`），每个图案 `grid.length === 9` 且每行长度为 9。
- `BOOKS_DATA` 包含 `shenzhen_2026_5a` 与 `shenzhen_old_5a`，每个单元的 `patternId` 均存在于 `BEAD_PATTERNS` 中。
- `WORKSHOP_LEVELS`、`DEFAULT_PRIZES`、`THEMES`、`CHARM_STYLES` 非空且字段完整。

- [ ] **Step 3: 运行测试确认失败**

Run: `npx vitest run tests/data.test.js`
Expected: FAIL（模块尚不存在）。

- [ ] **Step 4: 从 `data.js` 与 `app.js` 常量区拆分实现 `src/data/*.js` 与 `src/data/books/*.js`**

完整保留原 `data.js` 中的全部拼豆色卡、14 个图案（注意原 `data.js` 末尾 `Object.assign(window.BEAD_PATTERNS, { bunny, boba, ribbon })` 直接合并进 `BEAD_PATTERNS`）、两套教材全部单元与词汇/短语/句型/对话/阅读数据。

- [ ] **Step 5: 运行测试确认通过**

Run: `npx vitest run tests/data.test.js`
Expected: PASS。

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json vite.config.js .gitignore src/data tests/data.test.js
git commit -m "feat: 初始化 Vite/Vitest 并拆分 src/data 静态数据模块"
```

---

### Task 2: 实现集中式状态管理 (`src/store/`) 与单元测试

**Files:**
- Create: `src/utils/helpers.js`
- Create: `src/store/schema.js`
- Create: `src/store/storage.js`
- Create: `src/store/selectors.js`
- Create: `src/store/actions.js`
- Create: `src/store/index.js`
- Test: `tests/store.test.js`

**Interfaces:**
- Consumes: `src/data/books/index.js`, `src/data/patterns.js`, `src/data/progression.js`
- Produces:
  - `src/utils/helpers.js`: `todayStr(date?)`, `shuffle(arr)`, `getPatternRequiredCells(patternId)`
  - `src/store/storage.js`: `STORAGE_KEY = "bead_english_studio_v1"`, `createStorage(backend?)` → `{ load(), save(state) }`
  - `src/store/schema.js`: `SCHEMA_VERSION = 1`, `defaultPersistedState(today?)`, `defaultUiState()`, `migrateState(raw, today?)`
  - `src/store/index.js`: `createStore({ storage?, now? })` 与默认单例 `store`，暴露 `getState()`, `getUi()`, `setUi(patch)`, `resetStageUi(stage?)`, `subscribe(channel, fn)`（`channel`: `"topbar" | "view" | "all"`）, `notify(channel)`, `actions`
  - `src/store/actions.js`: 纯状态变更方法：`addBeads(count, rareBonus?, skipDaily?)`, `markWordMastered(unitId, word)`, `completeReviewWord(key, currentStage)`, `recordMistake(unitId, wordObj)`, `removeMistake(unitId, word)`, `placeBead(unitId, key, colorCode)`, `ironUnitBoard(unitId, patternId)`, `saveFreeArtwork(title, grid)`, `redeemPrize(prizeId)`, `setBook(bookId)`, `cycleTheme()`, `toggleSlowSpeech()`, `recordMatchBest(unitId, seconds)`
  - `src/store/selectors.js`: `getCurrentBook(state)`, `getCurrentUnit(state, ui)`, `getUnitBoard(state, unitId)`, `getDueReviewWords(state, now?)`, `getCurrentLevelInfo(state)`, `countIronedTotal(state)`

- [ ] **Step 1: 编写 `tests/store.test.js` 覆盖核心业务规则与 Review Focus 边界**

测试用例：
1. 损坏 JSON / 缺失字段 / 未知 `bookId` 的旧存档加载时自动回退并补齐默认值。
2. 跨日加载时自动重置 `dailyBeads = 0` 与 `dailyBonusClaimed = false`，保留 `streakDays`。
3. `addBeads` 正常累加 `beads`/`xp`/`rareBeads`；达到 `DAILY_GOAL`（15）时触发一次 `dailyJustFinished: true`、连胜 +1、额外 +5 豆 +1 稀有闪豆；同日再次 `addBeads` 不重复触发。
4. `markWordMastered` 初始化 `wordReviews` 第 0 阶段；`getDueReviewWords` 优先返回到期词，无到期词时回退最多 5 个已学词；`completeReviewWord` 推进阶段并更新 `nextAt`。
5. `recordMistake` 去重写入、`removeMistake` 移除并自动触发持久化。
6. `placeBead` / `ironUnitBoard` / `saveFreeArtwork` 正确更新 `unitBoards`、`freeArtworks` 与 `countIronedTotal`。
7. `redeemPrize` 在库存或挂件不足时返回 `{ ok: false }` 且不扣减；满足条件时扣减 `rareBeads` 并写入 `vouchers`。
8. `subscribe("topbar", ...)` 与 `subscribe("view", ...)` 按频道正确触发。

- [ ] **Step 2: 运行测试确认失败**

Run: `npx vitest run tests/store.test.js`
Expected: FAIL。

- [ ] **Step 3: 实现 `src/utils/helpers.js` 与 `src/store/{schema,storage,selectors,actions,index}.js`**

确保 `actions` 内不引用任何 `document`/`window` API，返回结构化结果对象供视图层播放音效/粒子/Toast。

- [ ] **Step 4: 运行测试确认全部通过**

Run: `npx vitest run tests/store.test.js`
Expected: PASS。

- [ ] **Step 5: Commit**

```bash
git add src/utils/helpers.js src/store tests/store.test.js
git commit -m "feat: 实现集中式 Store、存档迁移与核心状态单元测试"
```

---

### Task 3: 拆分服务层 (`src/services/`) 与跟读打分算法单元测试

**Files:**
- Create: `src/services/speech-scoring.js`
- Create: `src/services/audio.js`
- Create: `src/services/fx-canvas.js`
- Create: `src/services/speech-recorder.js`
- Test: `tests/speech-scoring.test.js`

**Interfaces:**
- Consumes: `src/store/index.js`, `src/data/progression.js`, `src/utils/dom.js`（仅 `speech-recorder.js` 调用 `escapeHtml`/`showToast`）
- Produces:
  - `src/services/speech-scoring.js`: `levenshtein(a, b)`, `evaluatePronunciation(targetText, alternatives, peakVolume?, spokenMs?)`
  - `src/services/audio.js`: `getAudioCtx()`, `playSfx(type)`, `speak(text)`
  - `src/services/fx-canvas.js`: `initFxCanvas()`, `burstBeadParticles(count?, originX?, originY?)`
  - `src/services/speech-recorder.js`: `renderSpeechScoreHtml(targetText, lastResult)`, `startSpeakCheck(targetText, btnEl, onResult)`, `stopActiveSpeech()`

- [ ] **Step 1: 编写 `tests/speech-scoring.test.js`**

测试用例：
1. `levenshtein` 对相同字符串返回 0，对典型拼写差异返回精确编辑距离。
2. `evaluatePronunciation` 在完全匹配 `alternatives` 时返回高分（≥ 90）、全绿 `wordDiffs`。
3. `evaluatePronunciation` 在部分匹配时正确标红漏读/错读词。
4. `evaluatePronunciation` 在 `alternatives = []`（国内网络兜底场景）时，依据 `peakVolume` 和 `spokenMs` 返回合法 0–100 整数分、不出现 `NaN`、给出鼓励评语与有效 `wordDiffs`。

- [ ] **Step 2: 运行测试确认失败**

Run: `npx vitest run tests/speech-scoring.test.js`
Expected: FAIL。

- [ ] **Step 3: 实现 `src/services/speech-scoring.js` 并运行测试确认通过**

Run: `npx vitest run tests/speech-scoring.test.js`
Expected: PASS。

- [ ] **Step 4: 迁移实现 `src/services/audio.js`、`src/services/fx-canvas.js`、`src/services/speech-recorder.js`**

- `audio.js` 从 `store.getState().slowSpeech` 读取语速。
- `speech-recorder.js` 暴露 `stopActiveSpeech()` 供生命周期清理在切关/重绘时终止未结束的麦克风与识别实例。

- [ ] **Step 5: Commit**

```bash
git add src/services tests/speech-scoring.test.js
git commit -m "feat: 拆分音频、粒子特效与跟读打分服务模块"
```

---

### Task 4: 实现视图生命周期工具 (`src/utils/lifecycle.js`) 与 DOM 工具 (`src/utils/dom.js`)

**Files:**
- Create: `src/utils/lifecycle.js`
- Create: `src/utils/dom.js`
- Test: `tests/lifecycle.test.js`

**Interfaces:**
- Consumes: 无（纯工具模块）
- Produces:
  - `src/utils/lifecycle.js`: `createScope()` → `{ signal, onCleanup(fn), setInterval(fn, ms), setTimeout(fn, ms), dispose() }`
  - `src/utils/dom.js`: `escapeHtml(str)`, `showToast(msg)`, `renderHighlightedWord(word, highlight)`, `renderHighlightedExample(example, word)`, `openModal(title, bodyHtml)`, `closeModal()`, `bindModalCloseEvents()`

- [ ] **Step 1: 编写 `tests/lifecycle.test.js`**

测试用例：
1. `dispose()` 中止 `scope.signal`（`signal.aborted === true`）。
2. `dispose()` 按顺序执行所有 `onCleanup` 回调，且某个回调抛错时不阻断后续清理回调。
3. 重复调用 `dispose()` 幂等（回调只执行一次）。
4. `scope.setInterval` / `scope.setTimeout` 在 `dispose()` 时自动清理。

- [ ] **Step 2: 运行测试确认失败**

Run: `npx vitest run tests/lifecycle.test.js`
Expected: FAIL。

- [ ] **Step 3: 实现 `src/utils/lifecycle.js` 与 `src/utils/dom.js`**

- [ ] **Step 4: 运行测试确认通过**

Run: `npx vitest run tests/lifecycle.test.js`
Expected: PASS。

- [ ] **Step 5: Commit**

```bash
git add src/utils/lifecycle.js src/utils/dom.js tests/lifecycle.test.js
git commit -m "feat: 新增视图生命周期清理工具与 DOM 辅助函数"
```

---

### Task 5: 拆分视图层 — 顶栏、首页、3D 展台、弹窗与打印纸 (`src/views/`)

**Files:**
- Create: `src/views/bead-3d.js`
- Create: `src/views/topbar.js`
- Create: `src/views/home.js`
- Create: `src/views/print-sheet.js`
- Create: `src/views/modals/index.js`
- Create: `src/views/modals/gallery.js`
- Create: `src/views/modals/mistakes.js`
- Create: `src/views/modals/review.js`
- Create: `src/views/modals/prizes.js`
- Create: `src/views/feedback.js`

**Interfaces:**
- Consumes: `src/store/`, `src/data/`, `src/services/`, `src/utils/`
- Produces:
  - `src/views/feedback.js`: `rewardBeads(count, reason, rareBonus?, skipDaily?)`（统一调用 `store.actions.addBeads` + 触发粒子/音效/Toast，避免各视图重复写奖励副作用）
  - `src/views/bead-3d.js`: `renderMiniPatternHtml(patternId, placedMap, isIroned, customGrid)`, `buildHero3dShowcaseHtml(patternId)`, `build3dBoardHtml(placedMap, isIroned, titleText)`, `bind3dStageEvents(container, scope)`
  - `src/views/topbar.js`: `applyTheme()`, `updateTopbar()`, `bindTopbarEvents(handlers)`
  - `src/views/home.js`: `renderHome(main, scope, { openUnit, openReviewModal, openPrizesModal })`
  - `src/views/print-sheet.js`: `printUnitSheet(unit)`
  - `src/views/modals/index.js`: 导出 `openGalleryModal`, `openMistakesModal`, `openReviewModal`, `openPrizesModal`

- [ ] **Step 1: 实现 `src/views/feedback.js` 与 `src/views/bead-3d.js`**

特别注意：`bind3dStageEvents(container, scope)` 中所有挂载在 `window` 上的 `mousemove`/`mouseup`/`touchmove`/`touchend` 监听必须传入 `{ signal: scope.signal }`，彻底消除旧代码的监听器泄漏。

- [ ] **Step 2: 实现 `src/views/topbar.js`、`src/views/home.js`、`src/views/print-sheet.js`**

特别注意：`home.js` 中首页 3D 展示窗拖拽旋转的 `window` 监听同样传入 `{ signal: scope.signal }`。

- [ ] **Step 3: 实现 `src/views/modals/{gallery,mistakes,review,prizes,index}.js`**

所有存档变更统一走 `store.actions`（如 `redeemPrize`、`completeReviewWord`、`removeMistake`、`rewardBeads`），不再直接改 `state` 或手动调 `saveState()`。

- [ ] **Step 4: 运行既有单测确保无破坏**

Run: `npx vitest run`
Expected: PASS。

- [ ] **Step 5: Commit**

```bash
git add src/views/feedback.js src/views/bead-3d.js src/views/topbar.js src/views/home.js src/views/print-sheet.js src/views/modals
git commit -m "feat: 拆分顶栏、首页、3D展台与弹窗视图模块"
```

---

### Task 6: 拆分 6 个单元关卡 (`src/views/stages/`) 与单元外壳 (`src/views/unit.js`)

**Files:**
- Create: `src/views/stages/cards.js`
- Create: `src/views/stages/phrases.js`
- Create: `src/views/stages/listen.js`
- Create: `src/views/stages/spell.js`
- Create: `src/views/stages/theatre.js`
- Create: `src/views/stages/bead.js`
- Create: `src/views/stages/index.js`
- Create: `src/views/unit.js`

**Interfaces:**
- Consumes: `src/store/`, `src/data/`, `src/services/`, `src/utils/`, `src/views/bead-3d.js`, `src/views/feedback.js`, `src/views/print-sheet.js`
- Produces:
  - `src/views/stages/index.js`: `STAGES` 注册表数组（每项 `{ id, icon, label, init?(unit), render(panel, unit, ctx) }`）与 `getStageDef(id)`
  - `src/views/unit.js`: `openUnit(unitId, stage?)`, `renderUnit(main, scope)`

- [ ] **Step 1: 实现 `cards.js`、`phrases.js`、`listen.js`**

- `listen.js` 的配对消消乐计时器使用 `scope.setInterval(...)` 管理，切关/重绘自动清理。
- `cards.js` 与 `phrases.js` 的跟读按钮在 `scope.onCleanup(stopActiveSpeech)` 中确保切换卡片/关卡时自动停止录音。

- [ ] **Step 2: 实现 `spell.js`、`theatre.js`、`bead.js`**

- `spell.js` 的全局 `window.addEventListener("keydown", ..., { signal: scope.signal })` 接入当前视图作用域，不再常驻全局监听。
- `bead.js` 的自由画板 `window` `pointerup`/`mouseup` 监听同样接入 `{ signal: scope.signal }`；落豆、熨烫、保存自由作品统一走 `store.actions`。

- [ ] **Step 3: 实现 `src/views/stages/index.js` 注册表与 `src/views/unit.js`**

- [ ] **Step 4: Commit**

```bash
git add src/views/stages src/views/unit.js
git commit -m "feat: 拆分单元外壳与6大关卡模块并接入关卡注册表"
```

---

### Task 7: 拆分样式模块 (`src/styles/`)、接入 `src/main.js` 与 `index.html`、清理旧文件

**Files:**
- Create: `src/styles/tokens.css`
- Create: `src/styles/base.css`
- Create: `src/styles/topbar.css`
- Create: `src/styles/home.css`
- Create: `src/styles/unit.css`
- Create: `src/styles/stages.css`
- Create: `src/styles/bead-3d.css`
- Create: `src/styles/modals.css`
- Create: `src/styles/print.css`
- Create: `src/styles/responsive.css`
- Create: `src/styles/index.css`
- Create: `src/main.js`
- Modify: `index.html`
- Delete: `app.js`, `data.js`, `styles.css`

**Interfaces:**
- Consumes: `src/store/`, `src/services/fx-canvas.js`, `src/views/topbar.js`, `src/views/home.js`, `src/views/unit.js`, `src/views/modals/index.js`, `src/utils/lifecycle.js`, `src/styles/index.css`
- Produces: 完整的 Vite 单页应用入口 `src/main.js` 与 `index.html`

- [ ] **Step 1: 按原有层叠顺序将 `styles.css` 拆分至 `src/styles/*.css`，并在 `src/styles/index.css` 中按序 `@import`**

- [ ] **Step 2: 实现 `src/main.js` 并更新 `index.html`**

- `index.html` 移除 `<link rel="stylesheet" href="styles.css">` 与 `<script src="data.js">` / `<script src="app.js">`，改为 `<script type="module" src="/src/main.js"></script>`。
- `src/main.js` 导入 `./styles/index.css`，初始化 `initFxCanvas()`、绑定顶栏与弹窗关闭事件、订阅 `store.subscribe("topbar", updateTopbar)` 和 `store.subscribe("view", renderMain)`，其中 `renderMain()` 在每次渲染前调用 `currentScope?.dispose()` 再创建新的 `createScope()`。

- [ ] **Step 3: 删除根目录旧的 `app.js`、`data.js`、`styles.css`**

- [ ] **Step 4: 运行全套单元测试与 Vite 生产构建验证**

Run: `npm test && npm run build`
Expected: 所有 Vitest 用例全部 PASS，`vite build` 零错误生成 `dist/`。

- [ ] **Step 5: 启动本地 dev server 并通过浏览器回归验证**

验证项：
1. 首页正常渲染（Hero 3D 展台拖拽旋转、夜光切换、阶梯地图展开、教材切换、3 套主题切换、语速切换）。
2. 进入任意单元，依次切换 6 个关卡（单词卡翻转/跟读面板、短语搭配、听音抓豆 & 消消乐、字母拼豆板与键盘输入、情景小剧场与组句、拼豆创作台 2D/自由/3D）。
3. 打开 4 个弹窗（作品墙、错题悬赏、智能闪复习、奖品屋）。
4. 控制台零错误，刷新页面后 `localStorage["bead_english_studio_v1"]` 进度正常保留。

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "refactor: 完成样式拆分、Vite入口切换并移除旧单文件"
```
