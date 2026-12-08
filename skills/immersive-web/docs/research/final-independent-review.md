# 最终独立整站验收报告（final-independent-review）

> 审查角色：独立验收者（未参与实现）。审查日期：2026-12-07（Asia/Singapore, UTC+8）。
> 审查对象：`immersive-web-skills/lab/` 构建产物，入口 `http://127.0.0.1:8765/lab/index.html`，基线 `/lab/baseline.html`。
> 约束遵守：只读源码与既有测试，未修改任何实现文件、测试文件或构建脚本；本报告与 `evidence/final-independent-review/` 下的独立证据为本次新增产物。
> 口径提醒：本环境为 headless Chromium + SwiftShader 软件 WebGL，FPS / 帧耗时仅作本环境证据，**不构成真机性能认证**；未为通过而放宽既有需求。

---

## 1. 总结论

**不阻断交付（Pass，带 1 项重要性能风险待真机复测 + 若干次要打磨项）。**

- 五个路由（motion / world / story / game / mobile）在桌面 1280×800 与移动触摸 390×844 下均可进入、可交互、可清理；三场景（桌面、移动、基线）`pageErrors / consoleErrors / requestFailures` 全部为 0，双视口无横向溢出。
- 既有 `evidence/playwright-report.json` 的 12 项 acceptance 与 `pass: true` 经独立复跑复核，功能结论一致；唯一一处取样口径差异（游戏暂停冻结）已用修正后的双样本方法复核通过（见 5.2）。
- **未发现阻断级缺陷**。最重要的遗留项是 world 3D 模块在本软件渲染环境帧耗时明显偏高，需在带 GPU 的真机/桌面环境复测后再定论（见 4.1 P1）。

## 2. 审查方法与环境

### 2.1 独立实测

- 浏览器：Chromium `146.0.7680.31`（`/usr/local/bin/chromium`，headless，`--enable-unsafe-swiftshader`）。
- 自动化：Playwright 脚本（独立编写，非复用 `test.cjs` 断言），直连运行中的 8765 服务。
- 视口：桌面 `1280×800`；移动 `390×844`，`isMobile + hasTouch + deviceScaleFactor 2`。
- 覆盖路径：首页 → motion（播放/暂停/切幕×2）→ world（环绕拖拽、WASD、画质切换、第一人称、重置、离路停止）→ story（choice1 A → offer B → 结局，重播）→ game（开始/右移/冲刺/暂停/重开/离路停止/键盘隔离）→ mobile（探索、滚动、声音开关、底部栏与粘性进度条）；另跑基线页对照。

### 2.2 证据文件（`evidence/final-independent-review/`）

| 文件 | 内容 |
|---|---|
| `final-independent-review-evidence.json` | 桌面/移动/基线三场景指标、检查项、FPS 采样、清理与隔离核查 |
| `final-focus-evidence.json` | story 全链路节点/分支/结局指标；游戏暂停与重开核查 |
| `final-focus2-pause-freeze.json` | 暂停生效后双样本时钟与玩家冻结复核 |
| `fin-01-home.png` … `fin-07-mobile-scrolled.png` | 独立实测截图 7 张 |
| `fin2-story-echo.png`、`fin2-game-restart.png`、`fin-baseline-home.png` | 补充截图 3 张 |

### 2.3 既有证据交叉核对

- `evidence/playwright-report.json`：desktop / mobile / baseline 三场景错误数 0；acceptance 12 项全 true；`pass: true`。
- `evidence/world-opt-report.json`：world high/low 帧耗时与离路停止探针；`errors: []`。
- 本次独立数据与上述两份报告口径一致（数值波动源于软件渲染采样），未发现证据与实际行为相矛盾之处。

## 3. 逐模块验收结果

### 3.1 公共外壳与依赖

| 检查项 | 结果 | 证据 |
|---|---|---|
| GSAP / Three.js 加载 | ✅ `gsap: true`、`three: true`；依赖错误横幅未显示 | `final-independent-review-evidence.json` → desktop.checks.dependencyBanner = false |
| 路由控制器齐全 | ✅ `Labs.motion / world / story / game / mobile` 五个控制器均暴露 `init / start / stop / reset / getMetrics` | 源码 `lab/src/*.partial.html`；桌面实测 `routes` 五键齐全 |
| 指标可序列化 | ✅ `getMetrics()` 返回值可 `JSON.parse(JSON.stringify(...))` | 桌面实测 |
| 导航切换 | ✅ 五路由顺序往返正常，`shell.routes = 5`；离路模块被 `stop()` | desktop.metrics.final.shell |
| 横向溢出（桌面/移动） | ✅ 1280/1280、390/390，`overflow: false` | desktop / mobile.checks.overflow |
| 运行时错误 | ✅ 三场景 pageErrors 0、consoleErrors 0、requestFailures 0 | 同上三场景 collectors |

### 3.2 motion（电影转场）

| 检查项 | 结果 | 证据 |
|---|---|---|
| 进入即编排 | ✅ init 后 start，第一幕“湖面雾廊”，`initialized=true` | metrics.motionAfterEnter |
| 播放/暂停 | ✅ 暂停后 `playing=false`，进度冻结，状态文案“已暂停：湖面雾廊” | metrics.motionPlaying / afterPause 口径见既有报告 |
| 场景跳转 | ✅ 下一幕 ×2：幕 02“俯冲穿越门框” → 幕 03“星光档案厅”，HUD 标题/镜头说明同步 | metrics.motionNext1 / motionNext2；截图 `fin-02-motion-playing.png` |
| 重播 | ✅ reset 后 start，回到第一幕、进度归零、恢复播放；`state.replays` 累加、`lastAction='replay'` 不被覆写 | 源码 `motion.partial.html` L705–712；既有报告 |
| 本环境帧耗 | ✅ 60fps / 16.67ms，无 >50ms 帧 | metrics.fpsMotion |
| 离路清理 | ✅ `lastAction: stop`，`playing=false`；rAF 取消 | metrics.final.motion |

### 3.3 world（三维天灯庭）

| 检查项 | 结果 | 证据 |
|---|---|---|
| 场景渲染 | ✅ 柱廊、灯笼、中央门洞、浮尘粒子、月光均正常绘制，无黑屏/空画布 | `fin-03-world-low.png`；既有 `skilled-04-world.png`、`skilled-04b-world-low.png` |
| 环绕交互 | ✅ 拖拽环视、WASD 移动响应；方向按钮在位 | 桌面实测拖拽 + KeyW |
| 画质高→低 | ✅ 对象 66→63、绘制调用 61→58、灯笼 12→6；状态文本与按钮文案同步为“画质：低” | metrics.worldOrbit / worldLow |
| 第一人称 | ✅ `world-enter` 后 `mode: fps`；可重置回环绕 | desktop.checks.firstPersonMode = "fps" |
| 离路清理 | ✅ 离开后 `running=false`、`lastAction: stop`，键盘状态清空 | desktop.checks.cleanup.worldStopped；metrics.final.world |
| 帧耗时（本环境） | ⚠️ 见 4.1 P1 | metrics.fpsWorldHigh / fpsWorldLow |

### 3.4 story（互动叙事）

| 检查项 | 结果 | 证据 |
|---|---|---|
| 节点推进 | ✅ intro → greet → notice → choice1 →（A 问灯的来历）→ offer →（B 未说出口的告别）→ echo | `final-focus-evidence.json` → story-graph.metrics |
| 分支记录 | ✅ 结局 `choiceCount=2`，`branchPath=["问灯的来历","未说出口的告别"]`，`ended=true`，`progress=1` | metrics.atEcho |
| 表情差分 | ✅ 惊讶（notice）→ 柔和（ask-years）→ 忧虑（farewell）→ 柔和（echo），与节点表一致 | 既有截图 05 / 05b / 05c / 05d；`fin2-story-echo.png` |
| 选择按钮 | ✅ choice 节点 A/B 双按钮渲染，继续按钮在选择节点禁用；非选择节点可推进 | `fin-04-story-choices.png` |
| 重播 | ✅ 结局重播回 intro，`choiceCount=0`、`ended=false`、分支清空 | metrics.afterReplay |
| 离路清理 | ✅ 离开后 `active=false`、`lastAction: stop` | metrics.final.story |

### 3.5 game（网页游戏）

| 检查项 | 结果 | 证据 |
|---|---|---|
| 开局与操作 | ✅ 开始后 `status=playing`、`running=true`；右移玩家 x 变化；冲刺动作可触发 | metrics.gamePlaying |
| 暂停冻结 | ✅ 暂停后 `status=paused`、`running=false`；暂停生效后双样本时钟 44.38→44.38、玩家 x 480→480 均冻结 | `final-focus2-pause-freeze.json` |
| 重开 | ✅ 重开后 `status=playing`、`score=0`、`lives=3`、`running=true` | checks.gameRestart / focus.restart |
| 离路清理 | ✅ 离开后 `running=false`、`lastAction: stop`；方向键状态清空 | checks.cleanup.gameStopped |
| 键盘隔离 | ✅ 离开游戏后按 ArrowLeft，玩家 x 不变 | checks.keyboardIsolated = true |
| 本环境帧耗 | ✅ 60fps / 16.67ms，无 >50ms 帧 | metrics.fpsGame |

### 3.6 mobile（移动沉浸页）

| 检查项 | 结果 | 证据 |
|---|---|---|
| 探索揭示 | ✅ 点按光点后 `explored=1`、`chaptersRevealed=3`、`progress=0.8126`、`scrollY=1711` | metrics.mobile |
| 声音开关 | ✅ 切换后 `soundOn=true`、`lastAction: sound:on`；aria-label 随状态更新 | metrics.soundAfterToggle；源码 422 行 |
| 底部导航 | ✅ `.main-nav` `position: fixed`，贴底 `navBottomGap=0`，`navTop=798` | checks.layout |
| 粘性进度条 | ✅ `.mobile-progress-row` 粘性定位，`progressTop=62`，`stickyProgress=true` | checks.layout |
| 移动视口溢出 | ✅ 390/390，无横向溢出 | checks.overflow |
| 离路清理 | ✅ `stop()` 取消 rAF 并 disconnect IntersectionObserver | 源码 mobile.stop；metrics.final.mobile |

## 4. 问题清单（按严重度排列）

### 4.1 重要（Major，建议交付前处理或留档复测）

**P1 · world 3D 在本环境帧耗时偏高，相对基线差距明显，需真机复测**
- 现象：high 档 7.1–8.8fps / 114–148ms；low 档 13.1–16.4fps / 61–76ms，low 档仍有 17/24 帧 >50ms（本环境采样）。同环境基线 world 为 48.2fps / 20.74ms（既有报告）与 60fps / 16.67ms（本次实测）。
- 证据：`playwright-report.json` → fpsWorld / fpsWorldLow；`world-opt-report.json` → high/low；`final-independent-review-evidence.json` → fpsWorldHigh / fpsWorldLow。
- 判断：软件 SwiftShader 不能代表真机 GPU，**不能据此判定真机卡顿**；但同环境下 skill-guided world 与基线 world 的相对差距较大，且 low 档帧时间仍 >60ms，交付前应在带 GPU 的桌面/手机上复测一次，确认 low 档可接受。当前不阻断实验室验收。
- 备注：画质切换已按对象数/绘制调用/灯笼数做了分级降级，方向正确。

### 4.2 次要（Minor，打磨项，不阻断）

- **M1 · game“开始”按钮运行中未置灰**：内部以 `status === idle/over` 守卫点击，行为安全，但按钮视觉仍为可点态；“重开”与“开始”功能重叠。建议运行中禁用开始按钮或明确文案分工。
- **M2 · game `stop()` 不回写 status/HUD 文案**：离路后 `metrics.status` 仍保留 `playing`，权威状态以 `running=false` 为准；返回时 `start()` 按 status 恢复，行为正常，仅状态口径不一致。建议 stop 时同步状态文案。
- **M3 · story 章节计数与进度口径并存**：结局显示“幕 8/10 · 进度 100%”（可达路径 8 节点，`nodeCount=10`），纯展示口径，无功能影响。
- **M4 · world 离路不 dispose 渲染资源**：stop 仅取消 rAF 与清空按键，renderer/geometry 单实例保留供返回复用；单页实验室生命周期内可接受，未做多轮往返的内存取证（见 5.2 未验证项）。
- **M5 · story 结局时序**：回响盒出现时打字机仍在收尾（截图可见光标），纯 cosmetic。

## 5. 已验证项与未验证项

### 5.1 已验证（本次独立实测或源码核对）

- 五路由进入、核心交互、离路停止；桌面与移动双视口无溢出；三场景无运行时/控制台/请求错误。
- motion 播放/暂停/三幕跳转/重播；story 双分支选择到结局并重播；game 暂停时钟与玩家冻结、重开计分清零、键盘隔离；mobile 章节揭示、声音开关、固定底部栏、粘性进度条。
- 五控制器接口签名与指标字段齐备；world 高/低画质对象与调用数下降；first-person 模式切换。
- motion 当前源码已核对（先前独立审查记录的问题在当前版本均已整改）：`SCENE_LABELS` 为唯一标签调度源，跳转走 `tl.seek(SCENE_LABELS[...])`，幕次判定 `actAt` 从 `tl.labels` 派生；`matchMedia` 注册 `change` 监听（含 `addListener` 回退），偏好变更后重建时间轴并保留当前幕次与播放状态；`state.replays` 计数、重播 `lastAction='replay'`；`timelineDuration` 取自 `tl.duration()`，无写死的总时长常量。
- 降级守卫存在：motion 检测 `typeof gsap`（先前运行时验证过降级画面）；world 检测 `typeof THREE` 与 WebGL 上下文失败；game 检测 Canvas 上下文；story/mobile 有 reduced-motion 分支。
- 源码作用域：模块样式限定各自 section 选择器，无全局重置；无外链图片/字体/模型/音频，无网络提交或凭证读取。

### 5.2 未验证 / 受限项

- **真机 GPU 性能**：本报告 FPS 全部来自 headless 软件 WebGL，不等于手机/独显表现；world P1 必须在真机环境复测。
- **WebAudio 实际发声与听感**：声音开关状态已实测（mobile 切换后 `soundOn=true`、`lastAction: sound:on`）；但真实发声、混音与听感未做听音验证。`audioStarts=0` 仅表示自动化流程未启动环境音，不代表开关失效。
- **reduced-motion 运行时切换**：motion 已验证——源码注册 `matchMedia` `change` 监听，偏好变更后重建时间轴并保留幕次/播放状态；先前 motion 独立回归已实测 reduce → no-preference → reduce 往返。world / story / game / mobile 仅在源码层核对了 reduced 分支，本轮未做同等的运行时偏好切换模拟。
- **world / game 降级路径未本轮运行时触发**：源码守卫与 fallback 文案已核对，但未在本次环境中人为卸载 THREE / 破坏 Canvas 走一遍降级画面。
- **多轮路由往返的内存泄漏**：仅做单趟遍历，未做长周期轮换与堆内存取证（对应 4.2 M4）。
- **story 其余分支组合**：仅验证 A→B 路径；B→A、B→B 等组合未逐条走通。
- **game 结算画面**：未跑到时间耗尽或生命耗尽的 over 状态；暂停/重开之外的终局分支未触发。
- **基线页深度交互**：仅核对加载、无错误、无溢出与 motion/world 帧采样；基线各模块按钮未逐一点击。

## 6. 复现命令

```bash
# 既有验收（产物证据来源，未改动）
node lab/test.cjs

# 本次独立实测脚本（位于 /tmp，证据写入 evidence/final-independent-review/）
node /tmp/final-review/run-final-review.cjs   # 桌面五路由 + 移动 + 基线
node /tmp/final-review/run-focus.cjs         # story 全链路 + game 暂停/重开
node /tmp/final-review/run-focus2.cjs        # 暂停后双样本冻结复核
```

## 7. 交付判断

- **阻断项：0。** 功能完整性、错误清洁度、布局适配、清理与隔离均通过独立复核，与既有 acceptance 结论一致。
- **交付前建议**：优先补一次 world 的真机/GPU 帧率复测（P1）；M1–M5 可作为后续打磨清单，不阻塞本次实验室版本交付。
