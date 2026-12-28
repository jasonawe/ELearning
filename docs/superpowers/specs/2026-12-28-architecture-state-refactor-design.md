# 拼豆英语工坊（ELearning）代码组织与状态管理重构设计

- **日期**：2026-12-28
- **状态**：待确认
- **规模**：中型重构项目（现有 4 文件 / 7,292 行 → Vite + 原生 ES Modules + 集中式 Store + Vitest 单元测试）

---

## 1. 背景与目标

### 为什么做这次重构
当前项目全部逻辑集中在 [app.js](../../app.js)（3,166 行单一 IIFE）、数据集中在 [data.js](../../data.js)（966 行挂在 `window.*`）、样式集中在 [styles.css](../../styles.css)（3,079 行）。核心痛点：
1. **文件过大、边界模糊**：人和 AI 每次定位或新增一个关卡、教材、弹窗，都需要扫描上千行代码，容易误伤无关逻辑。
2. **状态流转分散**：持久化存档 `state` 与界面临时态 `view` 在 400+ 处被直接读写，`saveState()` 散落在 13 处，局部更新与全量 `render()` 混用。
3. **生命周期与事件泄漏**：`renderHome` 与 3D 展台每次重绘都会向 `window` 重复注册 `mousemove`/`mouseup` 监听且无清理机制；切关时依赖手动调用 `stopMatchTimer()` 等散落逻辑。
4. **缺少自动化回归保护**：核心学习/激励规则（拼豆结算、每日连胜、艾宾浩斯复习调度、跟读打分算法）没有单元测试，后续加功能难以验证不破坏旧逻辑。

### 目标（Goals）
- **清晰的模块化目录**：将 JS、数据、CSS 按职责拆分为职责单一、约 100–400 行的小文件，显式 `import`/`export`。
- **易扩展的注册机制**：新增教材只需在 `src/data/books/` 新增一个数据文件并在 `books/index.js` 注册；新增关卡只需在 `src/views/stages/` 新增渲染模块并在 `stages/index.js` 注册。
- **集中式状态管理（Store）**：彻底分离持久化状态（`persisted`）与界面临时态（`ui`），所有持久化写入统一走 `actions` 并自动落盘 `localStorage`，顶部栏与主视图通过订阅机制响应变更。
- **统一的视图清理机制**：引入基于 `AbortController` / cleanup 列表的视图生命周期管理，切换页面、单元、关卡或重绘前自动清理旧的 `window` 监听与定时器。
- **核心逻辑单测覆盖**：引入 Vitest，对 Store actions、存档迁移、艾宾浩斯复习、奖品兑换和跟读打分纯函数建立单元测试。

### 非目标（Non-Goals）
- 不引入 Vue / React / Svelte 等前端框架，保持原生 DOM 渲染。
- 不迁移 TypeScript（保持现代原生 ES Modules，可用 JSDoc 注释标注核心数据结构）。
- 不做视觉改版，不改变现有玩法规则、打分公式、音效或文案。
- 不引入后端服务或云同步。

### 禁忌（Anti-Goals）
- **不能破坏老用户存档**：必须继续使用 `localStorage` 键名 `bead_english_studio_v1` 并保持所有既有字段兼容。
- **不能引入重型运行时依赖**：运行时 0 第三方库依赖（`vite` 和 `vitest` 仅作 `devDependencies`）。
- **不能遗漏或退化任何现有功能**：首页 3D 魔法展台、阶梯地图、6 个单元关卡（单词卡、短语搭配、听音抓豆/配对消消乐、字母拼豆板、情景小剧场、拼豆创作台 2D/自由/3D）、跟读打分（含本地声学兜底）、4 个弹窗（作品墙、错题悬赏、智能闪复习、奖品屋）、主题切换、语速切换、打印默写纸均须完整保留。

---

## 2. 方案对比与选型

| 方案 | 说明 | 权衡 | 结论 |
| --- | --- | --- | --- |
| 方案 A：零构建多 `<script>` + `window.Studio` 命名空间 | 保留双击 `index.html` 离线打开 | 零 Node 依赖，但文件加载顺序靠手动维护，不利于 AI 追踪引用且不便跑单测 | 放弃 |
| **方案 B：轻量 Vite + 原生 ES Modules + 集中式 Store + Vitest** | 不换框架，标准 `import`/`export` 模块化 + 开发热更新 + 单测 | 依赖清晰、最利好人和 AI 长期迭代、可自动化验证核心逻辑；需 `npm run dev` 启动（且麦克风跟读本就需要 `localhost`） | **已选定** |
| 方案 C：Vite + Vue/React 重写 | 组件化重写视图层 | 现有 3,100+ 行高定制 DOM/Canvas/3D CSS/Web Audio 重写成本与回归风险过高 | 放弃 |

---

## 3. 目标目录结构

```text
Elearning/
├── index.html                  # Vite 入口 HTML，仅引入 /src/main.js
├── package.json                # devDependencies: vite, vitest
├── vite.config.js              # 最小 Vite + Vitest 配置
├── src/
│   ├── main.js                 # 应用启动入口：初始化 store、fx、顶部事件绑定、首次渲染
│   ├── store/
│   │   ├── index.js            # 集中式 Store（getState/getUi/subscribe/dispatch 或 actions）
│   │   ├── schema.js           # 默认存档、schemaVersion、旧存档兼容与跨日重置逻辑
│   │   ├── storage.js          # localStorage 读写封装（支持测试时注入内存 storage）
│   │   ├── actions.js          # 所有持久化状态变更（addBeads/markWordMastered/recordMistake/redeemPrize 等）
│   │   └── selectors.js        # 纯派生查询（getCurrentBook/getCurrentUnit/getDueReviewWords/getCurrentLevelInfo/countIronedTotal 等）
│   ├── data/
│   │   ├── palette.js          # BEAD_PALETTE
│   │   ├── patterns.js         # BEAD_PATTERNS（含 bunny/boba/ribbon 等全部图案）
│   │   ├── progression.js      # WORKSHOP_LEVELS、DEFAULT_PRIZES、THEMES、CHARM_STYLES、常量
│   │   └── books/
│   │       ├── index.js        # BOOKS_DATA 注册表
│   │       ├── shenzhen-2026-5a.js
│   │       └── shenzhen-old-5a.js
│   ├── services/
│   │   ├── audio.js            # Web Audio 音效 (playSfx) 与 SpeechSynthesis 朗读 (speak)
│   │   ├── speech-scoring.js   # 纯算法：levenshtein、evaluatePronunciation、评分文本规范化
│   │   ├── speech-recorder.js  # 麦克风采集、声波绘制、MediaRecorder 回放与打分协调
│   │   └── fx-canvas.js        # Canvas 3D 彩豆粒子特效引擎
│   ├── utils/
│   │   ├── dom.js              # escapeHtml、showToast、openModal/closeModal、renderHighlightedWord/Example
│   │   ├── lifecycle.js        # 视图清理作用域（createScope: 管理 AbortController、timers、cleanup 回调）
│   │   └── helpers.js          # todayStr、shuffle、getPatternRequiredCells
│   ├── views/
│   │   ├── topbar.js           # 顶部导航栏渲染更新与事件绑定
│   │   ├── home.js             # 首页 Hero 3D 展台 + 奖励条 + 阶梯式成长地图
│   │   ├── unit.js             # 单元外壳 + 关卡切换导航
│   │   ├── bead-3d.js          # 公共 3D 立体拼豆渲染器、迷你预览与拖拽旋转绑定
│   │   ├── print-sheet.js      # 打印本单元默写纸
│   │   ├── modals/
│   │   │   ├── index.js        # 弹窗容器开关与统一导出
│   │   │   ├── gallery.js      # 作品墙弹窗
│   │   │   ├── mistakes.js     # 错题悬赏榜弹窗
│   │   │   ├── review.js       # 艾宾浩斯智能闪复习弹窗
│   │   │   └── prizes.js       # 奖品屋与兑换券弹窗
│   │   └── stages/
│   │       ├── index.js        # 关卡注册表（stage id → meta + init + render）
│   │       ├── cards.js        # 单词豆豆卡 + 重点速记墙 + 跟读打分面板
│   │       ├── phrases.js      # 短语搭配与核心句型 Studio
│   │       ├── listen.js       # 听音抓豆豆 & 拼豆配对消消乐
│   │       ├── spell.js        # 字母拼豆板（含键盘快捷键监听，接入 lifecycle 清理）
│   │       ├── theatre.js      # 情景小剧场 & 句型拼豆链
│   │       └── bead.js         # 拼豆创作台（2D 图纸 / 自由画板 / 3D 旋转）
│   └── styles/
│       ├── index.css           # 按原层叠顺序 @import 各模块样式
│       ├── tokens.css          # CSS 变量与 3 套主题（sakura / taro / matcha）
│       ├── base.css            # 全局基础样式、按钮、Toast
│       ├── topbar.css
│       ├── home.css
│       ├── unit.css
│       ├── stages.css          # 单词卡、短语、听音/消消乐、拼词、小剧场、跟读仪表盘
│       ├── bead-3d.css         # 拼豆创作台与 3D 立体展台
│       ├── modals.css
│       ├── print.css
│       └── responsive.css
└── tests/
    ├── store.test.js           # 存档加载/迁移、拼豆与连胜结算、错题、兑换奖品、艾宾浩斯调度
    └── speech-scoring.test.js  # levenshtein 与 evaluatePronunciation 打分与兜底逻辑
```

*(原根目录下的 `app.js`、`data.js`、`styles.css` 在重构完成后移除，避免双份代码造成混淆。)*

---

## 4. 状态管理设计（`src/store/`）

### 4.1 状态分层
1. **持久化状态 `persisted`**（落盘到 `localStorage["bead_english_studio_v1"]`）：
   - 保持全部现有字段名与结构不变：`bookId`, `theme`, `beads`, `rareBeads`, `xp`, `slowSpeech`, `mastered`, `wordReviews`, `dailyDate`, `dailyBeads`, `dailyBonusClaimed`, `streakDays`, `matchBest`, `mistakes`, `unitBoards`, `freeArtworks`, `vouchers`。
   - 新增可选字段 `schemaVersion: 1`，加载旧存档时由 `migrateState(raw)` 无感补齐默认值与跨日重置（若 `dailyDate !== todayStr()` 则清零当日豆数并重置 `dailyBonusClaimed`）。
2. **界面临时态 `ui`**（仅驻留内存，不落盘）：
   - 导航态：`page` (`"home" | "unit"`), `unitId`, `stage`
   - 首页态：`heroPatternIdx`, `heroNightGlow`, `charmIdx`, `openTiers`
   - 关卡态：各关卡的临时态按子对象归组（如 `ui.cards`、`ui.listen`、`ui.spell`、`ui.theatre`、`ui.bead`、`ui.speech`），切换单元或关卡时只需调用对应重置函数，避免上个单元的残留状态串台。

### 4.2 更新与订阅机制
- **单一写入入口**：持久化字段只能通过 `src/store/actions.js` 暴露的语义化方法修改（例如 `addBeads`, `markWordMastered`, `completeReviewWord`, `recordMistake`, `removeMistake`, `placeBead`, `ironUnitBoard`, `saveFreeArtwork`, `redeemPrize`, `setBook`, `cycleTheme`, `toggleSlowSpeech`, `recordMatchBest`）。
- **自动持久化**：每个 action 修改 `persisted` 后由 Store 统一调用 `storage.save()`，彻底消除业务代码里手动散落的 `saveState()`。
- **分层订阅通知**：
  - `store.subscribe("topbar", fn)`：任何影响顶栏数据的变更自动触发 `updateTopbar()`。
  - `store.subscribe("view", fn)`：导航或需要重绘主区域的变更触发 `renderMain()`。
  - Action 返回结构化结果对象（例如 `addBeads` 返回 `{ dailyJustFinished, streakDays, count, rareBonus }`），由调用方或统一副作用钩子触发音效、粒子、Toast，**保持 `store/actions.js` 纯净、无 DOM 依赖，便于 Vitest 直接测试**。

---

## 5. 视图生命周期与事件清理（`src/utils/lifecycle.js`）

针对当前 `window.addEventListener("mousemove" | "mouseup" | "keydown")` 重复绑定与定时器泄漏问题：
- `renderMain()` 在每次切换或重绘主视图前，先销毁上一个 `viewScope`，再创建新的 `viewScope` 传给当前页面/关卡渲染函数。
- `viewScope` 提供：
  - `scope.signal`（`AbortSignal`）：所有挂载在 `window`/`document` 上的监听统一传入 `{ signal: scope.signal }`，重绘或切页时自动卸载。
  - `scope.onCleanup(fn)`：注册定时器清理（如 `stopMatchTimer`）、正在进行的语音录音/音频流停止等回调。
- 弹窗关闭时同样走独立的 `modalScope` 清理（如需要）。

---

## 6. 校验与测试策略

1. **单元测试（Vitest）**：
   - `tests/store.test.js`：使用注入的内存 storage 测试 `load/migrate`、跨日重置、`addBeads` 达成每日目标触发连胜与额外奖励、`markWordMastered` 与 `getDueReviewWords` 遗忘曲线推进、`recordMistake` 去重、`redeemPrize` 校验条件与扣减稀有豆。
   - `tests/speech-scoring.test.js`：测试 `levenshtein`、完全匹配/部分匹配/空识别结果下的本地声学兜底打分。
2. **构建验证**：`npm run build`（Vite 生产构建）零报错、零未解析导入。
3. **浏览器回归验证**：启动 `npm run dev`，手动/浏览器检查首页、3 套主题、6 个单元关卡、4 个弹窗、控制台无报错、刷新后 `localStorage` 存档正常保留。

---

## 7. 留给实现阶段决定的细节

- `src/styles/` 中具体哪些规则归入 `stages.css` 与 `bead-3d.css`（前提：保持原有 CSS 选择器与层叠顺序，视觉零回归）。
- `src/store/actions.js` 中各 action 的具体参数签名与返回值字段名（前提：纯函数/无 DOM 依赖，覆盖全部现有持久化操作）。
- `tests/` 中具体测试用例的细分场景。
