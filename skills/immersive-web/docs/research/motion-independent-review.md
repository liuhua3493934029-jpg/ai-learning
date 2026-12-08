# Motion 模块独立审查报告（motion.partial.html）

> 审查角色：独立审查者（未参与该模块开发）。
> 审查日期：2026-12-07（Asia/Singapore, UTC+8）。
> 审查方式：先完整阅读上游技能，再对照技能规则与模块接口契约做静态核查，并在隔离 harness 中用真实浏览器（Playwright + Chromium）跑可复现场景取证。
> 约束遵守：本次审查未修改任何模块源码、构建脚本或其他片段；项目目录内仅写入本报告与 `evidence/motion-independent-review/` 下的独立证据文件。临时 harness 与脚本位于 `/tmp/motion-review-harness/`，不属于交付物。

---

## 1. 审查对象

- 被审查模块：`lab/src/motion.partial.html`（电影转场模块，section `#view-motion`，控制器 `Labs.motion`）。
- 对照契约：`research/module-contract.md`（控制器接口、自动化锚点、降级、reduced-motion、清理、指标、样式作用域、外链禁令）。
- 对照技能：`gsap-timeline`、`gsap-performance`（见第 2 节）。
- 配套上下文（只读）：`lab/src/shell.template.html`、`lab/build.py`、`lab/test.cjs`、`lab/src/{world,story,game,mobile}.partial.html`。

## 2. 实际调用的技能路径与可读性验证

### 2.1 实际读取的文件

| 技能 | 实际调用路径 | 读取结果 |
|---|---|---|
| GSAP 时间轴 | `<user-skills-dir>/gsap-timeline/SKILL.md` | 完整读取（108 行），frontmatter `name: gsap-timeline`、description 可被新 Agent 按“timelines / sequencing / keyframe / 播放控制”等意图路由；附带 `<user-skills-dir>/gsap-timeline/agents/doubao.yaml`（展示名“GSAP时间轴”、默认提示词）。 |
| GSAP 性能 | `<user-skills-dir>/gsap-performance/SKILL.md` | 完整读取（79 行），frontmatter `name: gsap-performance`、description 可按“performance / FPS / jank / 60fps”意图路由；附带 `<user-skills-dir>/gsap-performance/agents/doubao.yaml`（展示名“GSAP性能优化”）。 |

### 2.2 技能确实可被新 Agent 读取并用于代码决策

- 两个 `SKILL.md` 均为纯文本 Markdown，无加密、无缺失章节、无占位符；规则以 ✅/❌ 清单给出，可直接映射为代码核查项（见第 4 节逐条对照）。
- 一致性核对：与仓库内上游副本逐字节 diff 一致——
  - `research/gsap-skills-upstream/skills/gsap-timeline/SKILL.md` ↔ `<user-skills-dir>/gsap-timeline/SKILL.md`：`diff` 输出 `IDENTICAL`。
  - `research/gsap-skills-upstream/skills/gsap-performance/SKILL.md` ↔ `<user-skills-dir>/gsap-performance/SKILL.md`：`diff` 输出 `IDENTICAL`。
- 技能规则已实际用于本次决策，而非泛读：时间轴创建/位置参数/labels/defaults/播放方法对照 timeline 技能；变换属性、will-change、stagger、清理对照 performance 技能。

## 3. 测试环境、命令与复现步骤

### 3.1 环境

- Node `v22.23.4`；Playwright `1.61.1`（全局模块 `/opt/vm/preinstall/npm-global/lib/node_modules/playwright`）。
- 浏览器：现有 Chromium `136.0.7103.25`（`/opt/vm/preinstall/ms-playwright/chromium-1169/chrome-linux/chrome`，headless，`--enable-unsafe-swiftshader --use-angle=swiftshader` 软件渲染）。
- GSAP：`gsap@3.13.0`（jsDelivr 下载至 `/tmp/motion-review-harness/gsap.min.js`，72,435 字节，浏览器内实测 `gsap.version === "3.13.0"`），与契约锁定基线一致。
- 说明：headless 软件渲染环境下的 FPS 仅作为本环境证据，不构成目标设备 60fps 认证（与 `lab/test.cjs` 中同一注意事项一致）。

### 3.2 复现命令序列

```bash
# 1) 组装隔离 harness（从被审查片段抽取 markup 与 script，正则与 build.py 同源；不改动源码）
cd /tmp/motion-review-harness && node build-harness.cjs   # 产出 normal.html / degraded.html
node build-probe.cjs                                     # 产出 probe.html（包装 gsap.timeline 与 rAF）

# 2) 本地静态服务
python3 -m http.server 8792 --bind 127.0.0.1

# 3) 三组场景实测（正常播放 / reduced-motion / 无 GSAP 降级）
node run-review.cjs

# 4) 时间轴标签、子 tween、活动补间与帧计数探针
node run-probe.cjs

# 5) 桌面 1280×800 与移动 390×844 横向溢出核查
node run-mobile-check.cjs
```

### 3.3 场景设计（对齐 shell 真实调用顺序）

- shell 路由进入模块时调用 `Labs.motion.init()` 再调用 `Labs.motion.start()`；harness 完全按此顺序执行。
- 场景 A（normal-desktop）：init/start → 播放约 1.2s → 暂停 → 下一幕 ×2 → 重播 → stop() → 二次 init 幂等性与单监听器核查 → 指标可序列化核查。
- 场景 B（reduced-motion）：Context `reducedMotion: 'reduce'` 模拟系统偏好；init/start → 下一幕 ×2 → 重播。
- 场景 C（degraded-no-gsap）：不加载 GSAP；init → 核查降级提示、按钮禁用、强制点击不改变状态。
- 探针：包装 `gsap.timeline` 捕获实例，读取 labels、duration、子 tween 数、活动补间数；包装 `requestAnimationFrame` 计数。

### 3.4 证据文件（`evidence/motion-independent-review/`）

| 文件 | 内容 |
|---|---|
| `motion-independent-review-evidence.json` | 三场景指标、按钮状态、UI 文案、冻结核查、FPS 样本、控制台/页面错误记录 |
| `motion-independent-review-probe.json` | 时间轴 labels/时长/子 tween 数/活动补间/rAF 计数 |
| `motion-independent-review-overflow.json` | 桌面与移动视口 scrollWidth/innerWidth/溢出判定 |
| `normal-02-playing.png` | 第一幕播放中截图 |
| `normal-03-scene2.png` | 第二幕“俯冲穿越门框”跳转后截图 |
| `normal-04-scene3.png` | 第三幕“星光档案厅”跳转后截图 |
| `normal-05-replay.png` | 重播回到第一幕截图 |
| `reduced-01.png` | reduced-motion 场景截图 |
| `degraded-01.png` | 无 GSAP 降级提示截图 |
| `mobile-01-390x844.png` | 移动视口截图 |

## 4. 逐项审查结果

### 4.1 时间轴标签（对照 gsap-timeline：Labels）

**通过项**

- 代码内三处 `tl.addLabel(...)`：`t1`@7s、`t2`@12.6s、`act3`@14.5s（源文件 541/562/573 行）。
- 探针运行时确认标签确实挂在 GSAP 时间轴上：`labels = { t1: 7, t2: 12.6, act3: 14.5 }`，时间与源码一致；时间轴共 25 个子 tween，时长 23.5s。

**观察项（非阻断）**

- 三个标签仅作登记，**没有被任何播放或补间位置引用**：补间全部用绝对秒数定位；场景跳转走 `state.tl.seek(ACT_START[next])`（645 行），`tl.play()` 也不带标签参数。按 timeline 技能的建议，标签的价值在于可读、可维护的编排与标签驱动播放（`tl.play("label")` / `tl.seek("label")`）；当前实现中标签属于“文档性标注”，未发挥编排作用。
- 调度存在双数据源：标签时间 `[7, 12.6, 14.5]` 与跳转数组 `ACT_START = [0, 9.5, 15.5]`（394 行）各自维护，后续调整补间时长时二者可能漂移。建议二选一：跳转改为按标签 seek，或删除未使用的标签。

### 4.2 播放 / 暂停 / 重播（对照 gsap-timeline：Controlling Playback）

**通过项（均有运行时证据）**

- 播放/暂停切换：`togglePlay()` → `play()/pause()`；按钮文案在“暂停/播放”间同步，`aria-pressed` 同步更新（504–509 行）。
- 暂停后状态冻结：`afterPause.playing = false`，进度 `0.0722`；间隔 400ms 两次采样进度一致（`frozen: true`），状态栏文案“已暂停：湖面雾廊”。
- 重播：按钮处理器调用 `Labs.motion.reset()` 再 `Labs.motion.start()`；实测 `afterReplay.sceneIndex = 0`、`progress = 0`、`playing = true`，回到第一幕；重播计入交互次数（本次点击 `interactions` 增量 = 1）。
- 播完再播放的边界：`play()/start()` 中 `progress() >= 1` 时先 `restart()` 再 `play()`（617、700 行），不会停在末尾不动。
- 播放方法覆盖技能清单中的 `play / pause / restart / seek / kill`；未使用 `reverse()`（本模块无倒放需求，不视为缺口）。

**观察项（非阻断）**

- 重播链路会覆写 `lastAction`：处理器先置 `'replay'`，`reset()` 置 `'reset'`，`start()` 最终置 `'start'`。实测 `afterReplay.lastAction = "start"`，从指标上无法区分“重播”与“首次启动”；交互次数仍可追溯。建议在 `start()`/`reset()` 中保留最近一次显式动作，或单独记录 replay 计数。

### 4.3 场景跳转

**通过项（均有运行时证据）**

- `nextScene()` 按 `(sceneIndex + 1) % ACTS.length` 循环，`seek(ACT_START[next])`；非播放态 seek 后保持暂停（641–652 行）。
- 实测跳转链：第一幕“湖面雾廊” → 第二幕 `sceneIndex=1`、标题“俯冲穿越门框”、HUD“幕 02”、状态栏“手动切幕：俯冲穿越门框（已暂停）” → 第三幕 `sceneIndex=2`、标题“星光档案厅”、HUD“幕 03”。两张场景截图与 SVG 内容（门框+速度线 / 书架+光柱+浮尘）一致。
- 跳转时镜头说明文字随幕次更新（`els.cameraNote`），进度条 `aria-valuenow` 同步写入。

**观察项**

- 同 4.1：跳转依据 `ACT_START` 数组而非标签；第二幕入口数组值 9.5s 晚于标签 `t1`@7s，第三幕入口 15.5s 晚于标签 `act3`@14.5s，属两套节奏口径。

### 4.4 性能（对照 gsap-performance）

**通过项**

- 动画属性核查：补间仅使用 `opacity / scale / x / y / filter`；未动画化 `width / height / top / left / margin / padding` 等触发布局的属性（源码属性统计：opacity 17、scale 10、x 8、y 2、filter 3）。
- 列表动画使用 `stagger`（26 个浮尘粒子，575 行），符合“同形态动画用 stagger 而非多条独立补间+手动 delay”。
- 全程复用单一时间轴，没有每帧新建 timeline；`will-change` 只加在实际参与动画的 `.motion-cam` 上（40 行），未对所有元素“以防万一”提升层。
- 探针：播放期间活动补间 6 个；结构上不存在数百条并发补间。

**风险/观察项（非阻断，建议低端机复测）**

- `filter: blur()` 在 `.motion-cam` 上做了两段短补间（550–551 行）：filter 动画不走合成器，会触发滤镜/重绘；时长较短且 reduced-motion 下跳过，但低端移动设备仍建议实测帧耗。
- `will-change: transform, filter` 在动画结束后仍保留在该元素上，图层持续提升；技能建议 will-change 仅用于实际动画元素，本元素贯穿整段演出可接受，但播完后可考虑移除。
- 帧频证据受限：探针 2s 内 rAF 回调 24 次（软件渲染 headless），`run-review.cjs` 的 FPS 采样仅 2 帧样本；该环境无法认证 60fps，需在真实目标设备复测。未记录到长时间卡死或页面错误。

### 4.5 清理（对照 gsap-performance：Cleanup；契约：rAF 不得在 stop 后高频绘制、监听不得重复注册）

**通过项（均有运行时证据）**

- `stop()`：暂停时间轴、`cancelAnimationFrame(state.rafId)` 并置空 `rafId`、UI 复位（709–718 行）。实测 `afterStop.playing=false`；间隔 500ms 两次进度采样一致（`frozen: true`），模块渲染循环已停。
- `reset()`：先取消 rAF，`tl.kill()` 后丢弃引用，再重建暂停的新时间轴（720–741 行）。探针在 `stop()` 后全局时间轴活动补间数为 0，无游离补间继续运行。
- 监听器只绑定一次：`listenersBound` 守卫（655–656 行）。实测连续两次 `init()` 后单击一次播放按钮，`interactions` 增量 = 1（`boundOnce: true`），不存在重复注册。
- 降级路径不绑定监听、按钮禁用，无残留事件。

**观察项**

- `stop()` 暂停但不销毁时间轴（与技能“暂停或隐藏不可见动画”允许的做法一致）；单实例有界，再次进入 `start()` 可恢复。探针中 `stop()` 后 rAF 计数仍有少量增长，来自 GSAP 全局 ticker 自身的内部 rAF（框架层行为），模块自身循环已取消。

### 4.6 Reduced-motion（对照契约：尊重 prefers-reduced-motion）

**通过项（均有运行时证据）**

- 初始化时读取 `matchMedia('(prefers-reduced-motion: reduce)')`（416–418、672 行）；实测 reduced 上下文 `metrics.reducedMotion = true`、`degraded = false`。
- reduced 分支实际削减的动画：雾带漂移、廊灯呼吸、水面起伏、门框俯冲缩放、速度线、门扇/书架滑入、浮尘上浮、光柱呼吸、镜头缩放（533–538、547–555、563–568、574–578 行）。
- 实测 DOM 证据：`#motion-speedlines` 的 `opacity` 属性为 `"0"`；`.motion-act1` 计算样式 `transform: matrix(1, 0, 0, 1, 0, 0)`（无缩放/位移）；时间轴时长由 23.5s 降至 17s；幕次跳转与重播在 reduced 下功能正常，无页面错误。

**观察项（非阻断）**

- 偏好仅在 init 时快照一次，未监听 `matchMedia` 的 `change` 事件；页面打开期间系统开关切换不会动态生效。契约要求“尊重”该偏好，加载时生效已满足，建议补 change 监听以增强健壮性。

### 4.7 接口契约符合性（对照 module-contract.md）

| 契约项 | 结果 | 证据 |
|---|---|---|
| section 与控制器命名 | ✅ | `#view-motion`；`window.Labs.motion`，方法 `init / start / stop / reset / getMetrics`（探针 `checks.methods` 实测齐全） |
| `init()` 幂等 | ✅ | `state.initialized` 守卫；二次 init 不抛错、不重复绑定 |
| 指标写入 `__LAB_METRICS__.motion` | ✅ | 含 initialized、interactions、playing、sceneIndex、sceneTitle、progress、timelineDuration、actCount、reducedMotion、degraded、lastAction；`getMetrics()` 输出可 `JSON.parse(JSON.stringify(...))` 序列化 |
| 自动化锚点 | ✅ | 契约要求的 `motion-play / motion-next / motion-scene / motion-progress` 均在；另加 `motion-replay`、`motion-stage`、`motion-camera` |
| 依赖缺失降级，不白屏 | ✅ | 无 GSAP 时 `degraded=true`、根节点加 `motion-degraded`、降级提示 `display:flex` 可见、三按钮全部 `disabled`；强制点击后状态不变、`interactions=0`、无异常 |
| 样式作用域 / 无全局重置 | ✅ | 所有选择器限定 `#view-motion` 前缀；源码中无 `*`、`body`、`html` 全局选择器 |
| 无外链 / 网络提交 / 凭证读取 | ✅ | 片段内唯一 `http://` 字符串为 SVG 命名空间常量；无 `fetch/XHR`、无 `src/href` 外链、无 `localStorage/cookie` |
| 双视口无横向溢出 | ✅ | 1280×800：scrollWidth=innerWidth=1280，`overflow=false`；390×844：scrollWidth=innerWidth=390，`overflow=false`，舞台盒子铺满 |
| 可访问性 | ✅ | 按钮 `focus-visible` 轮廓；进度条 `role=progressbar` + `aria-valuenow`；状态栏 `aria-live=polite`；交互反馈不只依赖颜色（文案/aria-pressed 同步） |
| 动画不阻塞导航 | ✅ | 模块动画封闭在自身时间轴；`stop()` 可立即暂停；无同步长任务；实测切换无页面错误 |

**控制台记录说明**：场景 A 有 1 条 console error——`Failed to load resource: 404`，查 harness 服务日志为浏览器默认请求 `/favicon.ico` 未命中，属 harness 环境产物，与模块代码无关；三场景 `pageErrors` 均为 0，无 `requestfailed`。

## 5. 可复现缺陷与观察项清单

> 分级：阻断 = 影响集成或核心功能不可用；非阻断 = 功能可用，建议后续打磨。本次未发现阻断项。

| 编号 | 级别 | 问题 | 复现 / 证据 | 建议 |
|---|---|---|---|---|
| D1 | 非阻断 · 可维护性 | 时间轴标签已登记但未被播放/跳转引用；标签时间与 `ACT_START` 数组为双数据源，存在漂移风险 | 探针 `probe.json`：labels `{t1:7, t2:12.6, act3:14.5}`；跳转源码 645 行 `seek(ACT_START[next])`；grep 确认无 `play("label")` / `seek("label")` | 跳转改按标签 seek，或删除未用标签；单一调度口径 |
| D2 | 非阻断 · 健壮性 | reduced-motion 偏好仅 init 快照，无 `change` 监听，页面运行中切换系统偏好不响应 | 源码 416–418、672 行；场景 B 证据 `reducedMotion=true` | 增加 `matchMedia(...).addEventListener('change', ...)` 重建时间轴或同步状态 |
| D3 | 非阻断 · 可观测性 | 重播动作被 `reset()/start()` 覆写，`lastAction` 最终为 `'start'`，指标无法区分重播与首启 | `evidence.json`：`afterReplay.lastAction = "start"`；交互次数增量仍正确 | 保留显式最近动作，或单独记录 replay 计数 |
| D4 | 非阻断 · 性能风险 | `filter: blur()` 短补间 + 持续 `will-change: filter`，低端机可能有重绘压力；headless 环境无法认证 60fps | 源码 550–551、40 行；探针播放期 6 个活动补间；FPS 样本受软件渲染限制 | 真实低端移动设备复测帧耗；播完后移除 will-change |
| D5 | 非阻断 · 一致性 | 常量 `TOTAL_DURATION = 21`（395 行）与实际时间轴 23.5s（normal）/ 17s（reduced）不一致；常量仅作兜底与初始指标 | `evidence.json`：`timelineDuration = 23.5 / 17 / 21(降级兜底)` | 时长从 `tl.duration()` 派生，或同步更新常量注释 |

## 6. 集成结论

**不阻断集成。**

- 核心功能（播放/暂停/重播、三幕跳转、降级兜底、清理、reduced-motion、接口契约、双视口布局、可访问性锚点）均在真实浏览器中实测通过，无页面错误、无残留补间、无重复监听、无横向溢出。
- 上游两个 GSAP 技能可被新 Agent 正常读取，内容完整且与仓库上游副本逐字节一致，规则已可直接用于代码决策与后续审查。
- 第 5 节 D1–D5 均为非阻断的打磨项，可在集成后视优先级安排；其中 D1（调度口径统一）与 D4（低端机性能复测）建议优先处理。

## 7. 本次未覆盖 / 限制

- 未在真实硬件与真实网络下复测 60fps 与 GSAP CDN 加载失败的二次场景（降级路径已在本地无 GSAP 条件下验证）。
- 未执行完整 23.5s 时间轴到 `onComplete` 的端到端跑片（`onComplete` 分支经代码走查：`setPlayingUI(false)`、状态文案、`writeMetrics()`，但未等待自然播完取证）。
- 未审查其他四个模块的实现质量；仅做了跨片段 ID/testid 唯一性与样式作用域的静态对照。
- harness 抽取脚本与本报告均位于项目目录之外/之内的指定位置，未对 `lab/` 下任何既有文件做写入或修改。
