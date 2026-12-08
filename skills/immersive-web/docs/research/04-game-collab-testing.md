# 04 · 网页游戏 × 多 Agent 协作 × Playwright 自动化测试与视觉验收研究

> 调研日期：2026-12-07（UTC+8）
> 范围：网页游戏循环 / 输入统一 / 碰撞物理 / 动画状态机 / 反馈与多端输入；多 Agent 任务拆分、契约、隔离、交叉审查与质量防扩散；Playwright 截图 / 录屏 / trace、帧率采样、移动端模拟、WebGL 与音频自动化局限、回归测试策略。
> 口径说明：文中"已核实"指在调研当日通过 npm registry 元数据、GitHub raw LICENSE 原文或官方文档页面直接确认；"建议 / 分析"为基于工程经验给出的方案起点，需在目标设备与项目基线上校准，不作为已证实事实。

---

## 0. 摘要与结论

1. **游戏技术栈推荐（2D）**：渲染 / 框架首选 **Phaser 4（MIT）** 或 **PixiJS 8（MIT）+ 自研轻量游戏层**；物理在简单 2D 刚体场景用 **matter-js（MIT）**，高性能 / 需要可选确定性时用 **Rapier 2D（Apache-2.0）**。**3D** 用 **three.js（MIT）** 或 **Babylon.js（Apache-2.0）**，物理用 **Rapier 3D（Apache-2.0）**。
2. **输入统一**：以 W3C **Pointer Events（Recommendation）** 归一鼠标 / 触摸 / 触控笔，Keyboard API 处理按键，Gamepad API 仅作渐进增强（当前为 Working Draft，实现差异大，见 §7.1）。
3. **测试栈**：**Playwright Test（Apache-2.0）** 作为唯一浏览器自动化与视觉回归框架；视觉对比底层使用 **pixelmatch（ISC）**；可选 **@playwright/mcp（Apache-2.0）** 供 Agent 调用浏览器。
4. **Agent 协作**：Agent 之间走 **A2A 协议（Apache-2.0）**，Agent 内部连工具 / 数据走 **MCP**；采用"编排者—工作者"模式，**契约先行、上下文隔离、产物独立目录、交叉审查 + 去重门禁**。
5. **可落地的高质量开源 Skill**：仅纳入已核实许可证与安装方式的官方产物——**pixijs/pixijs-skills（MIT，PixiJS 官方）**、**anthropics/claude-cookbooks（MIT，官方示例）**、**@playwright/mcp（Apache-2.0，官方）**。第三方社区 Skill 未做维护性与许可证核验，不纳入默认清单。
6. **自动化边界必须写明**：headless 下 WebGL / WebGPU 多为软件渲染、rAF 可能被节流、音频无音轨且无法评测听感、触屏只模拟事件类型不模拟真实手指。**视觉氛围、演出节奏、音效听感、低端机真机流畅度**必须保留人工复核（§7.2）。

---

## 1. 调研范围、方法与核实口径

- **核实渠道**：npm registry 包元数据（license / version）、GitHub raw `LICENSE` 原文头部、Playwright 官方文档站点、W3C / WHATWG 规范页面（HTTP 200 可访问）。
- **未采用的渠道**：GitHub REST API（当日 IP 被限流 403）；因此仓库活跃度 / star 数不作为本次推荐依据，许可证以 LICENSE 原文与 npm 元数据为准。
- **阈值性质**：§6 给出的数值是工程常见起点，**不是行业强制标准**；正式项目应在目标机型上先跑基线，再把基线统计值写入 CI 门禁。

---

## 2. 推荐技术栈（含许可证与来源）

### 2.1 选型总表

| 分层 | 首选 | 备选 | 许可证（已核实） | 来源 |
| --- | --- | --- | --- | --- |
| 2D 框架 / 渲染 | Phaser 4（npm latest 4.2.1） | PixiJS 8（npm 8.23.0） | MIT | https://github.com/photonstorm/phaser ；https://phaser.io/download/license ；https://github.com/pixijs/pixijs |
| 3D 渲染 | three.js（npm 0.187.0） | Babylon.js（npm 9.38.1） | MIT / Apache-2.0 | https://github.com/mrdoob/three.js ；https://github.com/BabylonJS/Babylon.js |
| 2D 物理 | matter-js（npm 0.20.0） | cannon-es（0.20.0, MIT）、planck（1.5.1, MIT） | MIT | https://github.com/liabru/matter-js |
| 高性能 / 可选确定性物理 | Rapier 2D / 3D（npm 0.21.0） | — | Apache-2.0 | https://rapier.rs/docs/ ；https://www.npmjs.com/package/@dimforge/rapier2d |
| 浏览器自动化 / 视觉回归 | Playwright Test（npm 1.65.x） | — | Apache-2.0 | https://github.com/microsoft/playwright ；https://playwright.dev |
| 视觉对比底层 | pixelmatch（npm 8.0.0，Playwright 内部使用） | — | ISC | https://github.com/mapbox/pixelmatch |
| Agent 浏览器工具（可选） | @playwright/mcp（npm 0.0.86） | — | Apache-2.0 | https://github.com/microsoft/playwright-mcp |
| Agent 间通信 | A2A Protocol v1.x | — | Apache-2.0 | https://github.com/a2aproject/A2A ；https://a2a-protocol.org |
| Agent 连工具 / 数据 | MCP | — | MIT → Apache-2.0 过渡中；文档 CC-BY-4.0 | https://github.com/modelcontextprotocol/modelcontextprotocol |

> 许可证备注：Rapier 提供普通版、SIMD 版与 `-deterministic` 版；跨平台确定性需要显式选用 deterministic 包，普通包仅保证同机确定性（来源：Rapier npm 包说明）。
> matter-js 注意：npm `matter-js@0.20.0`（liabru）为 MIT；搜索中出现的另一个同名组织仓库走 Apache-2.0，引入前需核对实际安装包，避免混同。

### 2.2 分层说明

#### 2.2.1 游戏循环（Game Loop）

- 标准做法：**rAF 驱动渲染 + 固定步长累加器（fixed timestep accumulator）推进逻辑 / 物理 + 渲染插值**。经典参考：Glenn Fiedler《Fix Your Timestep!》（文章，无软件许可证，概念引用）https://gafferongames.com/post/fix_your_timestep/
- 职责分离建议：循环层只负责"取时间片 → 补逻辑步 → 渲染最新插值状态"，不写业务规则；逻辑步长固定（如 1/60s 或 1/120s 物理），渲染帧率跟随显示器。
- 防失控：单帧内补偿步数设上限（如最多 3–5 步），避免掉帧后"死亡螺旋"式追帧；长帧直接丢弃多余时间片，不做回追。

#### 2.2.2 输入统一（Input Unification）

- **归一化入口**：Pointer Events 统一 `pointerdown / pointermove / pointerup / pointercancel`，携带 `pointerType`（mouse / touch / pen）与坐标；键盘走 `keydown / keyup`；Gamepad 走 `gamepadconnected / gamepaddisconnected` + 轮询。
- **动作映射层**：原始事件不直接驱动玩法，先翻译成逻辑动作（`move-left / jump / confirm / aim`），动作表可按键鼠布局 / 触屏布局切换。
- **事件完整性**：必须处理 `pointercancel`、失焦（`blur`）时清空按键状态，避免"卡键"；触屏场景处理滚动 / 缩放手势与游戏手势的冲突（`touch-action`）。
- 标准依据：
  - Pointer Events Level 3（W3C Recommendation）：https://www.w3.org/TR/pointerevents3/
  - Gamepad API（W3C Working Draft）：https://www.w3.org/TR/gamepad/
  - rAF 定义（WHATWG HTML Living Standard）：https://html.spec.whatwg.org/multipage/imagebitmap-and-animations.html#animation-frames

#### 2.2.3 碰撞 / 物理

- **引擎职责**：刚体创建、质量 / 阻尼 / 约束、碰撞回调、传感器（trigger）、射线 / 区域查询；物理状态与渲染姿态解耦，渲染层只读取物理结果。
- **碰撞分层建议**：宽相（broadphase）剔除 → 窄相（narrowphase）求接触 → 求解器积分；玩法需要的触发器单独成组，不与视觉装饰碰撞体混放。
- **确定性与回归**：需要联机 / 回放确定性时，选用 deterministic 构建并固定浮点精度；自动化回归应以**实体状态断言**（位置 / 速度 / 触发事件）为准，而不是逐帧像素对比。
- 可选库：matter-js（轻量 2D，API 直观）、cannon-es / planck（2D 备选）、Rapier（2D/3D，性能优先）。

#### 2.2.4 动画状态机（Animation FSM）

- 自研轻量 FSM 即可满足多数 2D 需求：状态集合、进入 / 退出钩子、迁移条件表、过渡（transition / blend）参数；不建议在玩法代码里散落 `if-else` 判断当前姿态。
- 状态机输出"当前姿态 + 混合权重 + 进度"，由渲染层播放精灵帧 / 图集序列；状态机不直接操作渲染节点。
- 边界情况：迁移优先级、打断（interrupt）规则、空状态兜底；测试用例覆盖"快速连点 / 连续切换不丢事件、不进入死锁或非法姿态"。
- 重型骨骼动画（Spine / DragonBones 类）属第三方或商业方案，许可证与授权需单独评估，**不纳入默认开源栈**。

#### 2.2.5 反馈（Feedback）

- **听觉**：Web Audio API 合成短音效 / 解码音频片段；规范 https://www.w3.org/TR/webaudio/ 。注意浏览器自动播放策略：首次交互前 `AudioContext` 可能处于 `suspended`，需在首次手势后 resume。
- **触觉**：Vibration API 仅移动端有效，作为渐进增强；规范 https://www.w3.org/TR/vibration/ 。
- **视觉**：屏震、闪色、粒子、飘字等反馈队列订阅游戏事件，与玩法逻辑解耦；可独立开关 / 调强度。

#### 2.2.6 触屏与键鼠适配

- 同一套动作映射，两套布局：键鼠绑定 + 触屏热区；视口缩放、DPR、安全区（刘海 / 圆角）在平台层统一处理。
- 触控热区尺寸、按钮间距、误触规避见 §6.2；横屏 / 竖屏与多分辨率裁切在 §7.2 列入人工复核。

### 2.3 已核实的官方规范与开源 Skill / 示例

| 名称 | 类型 | 许可证（核实方式） | 可执行性核实 | 来源 |
| --- | --- | --- | --- | --- |
| W3C Pointer Events Level 3 | 官方规范（REC） | W3C 文档许可证，在线引用 | 页面 200；浏览器广泛支持 | https://www.w3.org/TR/pointerevents3/ |
| W3C Gamepad API | 官方规范（WD） | W3C 文档许可证 | 页面 200；成熟度低，需降级方案 | https://www.w3.org/TR/gamepad/ |
| W3C Web Audio API | 官方规范 | W3C 文档许可证 | 页面 200 | https://www.w3.org/TR/webaudio/ |
| W3C Vibration API | 官方规范 | W3C 文档许可证 | 页面 200；桌面无效 | https://www.w3.org/TR/vibration/ |
| pixijs/pixijs-skills | 官方 Agent Skill 集合 | MIT（raw LICENSE 原文已读：Copyright © 2026 PixiJS） | README 提供 `npx skills add https://github.com/pixijs/pixijs-skills`；仓库结构为 `skills/pixijs/SKILL.md` 路由 + `references/` 主题文件；随库版本同步；兼容 skills CLI（Claude Code / Cursor / Codex / Windsurf / Copilot 等 40+ Agent） | https://github.com/pixijs/pixijs-skills ；https://pixijs.com/llms |
| microsoft/playwright-mcp | 官方 MCP 服务器 | Apache-2.0（npm `@playwright/mcp@0.0.86` 元数据） | npm 可安装；供 Agent 驱动浏览器 / 检索页面 | https://github.com/microsoft/playwright-mcp |
| anthropics/claude-cookbooks | 官方示例集 | MIT（raw LICENSE 原文已读：Copyright © 2023 Anthropic） | 含 `managed_agents/`、`patterns/agents/prompts/` 等编排者—工作者提示词与 notebook 示例，可作模式参考 | https://github.com/anthropics/claude-cookbooks |
| anthropics/single-agent-loop-kit | 官方精简 / 合并 Skill 的审计工具 | Apache-2.0（raw LICENSE 原文已读，分支 master） | 用于审计子 Agent 拆分是否合理（合并 / 折叠为 Skill / 保留），可多 Agent 团队健康度参考 | https://github.com/anthropics/single-agent-loop-kit |

> 未纳入：社区 Skill 市场条目（如第三方 QA 测试 Skill、FPS 测量包）本次未核验许可证与维护状态，引用前需补核验。

---

## 3. 模块边界

### 3.1 游戏侧模块划分与职责

| 模块 | 职责 | 不允许做的事 | 对外接口 |
| --- | --- | --- | --- |
| `core/loop` | 时间片采集、固定步长累加、补步上限、渲染插值 | 不写玩法规则、不直接操作输入设备 | `start() / stop() / onUpdate(step) / onRender(alpha)` |
| `input/` | 归一原始事件 → 逻辑动作；按键状态表；布局切换 | 不含渲染、不判定胜负 | 动作事件流 `ActionMap`、当前按下快照 |
| `physics/` | 刚体、约束、碰撞 / 传感器回调、场景查询 | 不持有渲染节点、不播放音效 | 刚体句柄、碰撞事件、查询结果 |
| `animation/` | 姿态 FSM、迁移规则、过渡混合 | 不直接改场景图、不读原始输入 | 当前姿态 + 权重 + 进度 |
| `feedback/` | 音频 / 震动 / 视觉反馈队列 | 不改变游戏状态 | 订阅玩法事件，按类型派发 |
| `state/` `entities/` | 实体数据、玩法规则、存档 / 种子 | 不直接接触 DOM / Canvas | 状态快照（可序列化） |
| `platform/` | 视口、DPR、安全区、键鼠 / 触屏布局适配 | 不写玩法 | 布局配置、坐标换算 |

### 3.2 测试侧模块划分

| 模块 | 职责 |
| --- | --- |
| `fixtures/` | 设备矩阵、种子场景、确定性存档 / 初始状态、Mock 资源 |
| `samplers/` | 注入页面的 FPS / 帧时间 / 内存采样器（§5.3） |
| `visual/` | 基线快照、区域裁剪、mask / style 去噪、差异归档 |
| `drivers/` | 键鼠 / 触摸轨迹驱动、场景脚本编排（进入关卡 → 执行动作 → 断言） |
| `reports/` | 截图、视频、trace.zip、采样指标归集与命名 |
| `contracts/` | 游戏对外可测接口清单（状态快照、事件钩子），供测试与 Agent 共用 |

### 3.3 与本项目既有模块契约的对齐

本报告服务的工程已在 `research/module-contract.md` 中约定全局契约（其他 Agent 维护，本报告不修改），游戏模块落地必须对齐：

- **控制器接口**：游戏模块挂在 `window.Labs.game`，实现 `init() / start() / stop() / reset() / getMetrics()`；`init` 幂等，`stop()` 后 rAF 不得继续高频绘制，事件监听不得重复注册，`reset()` 回到可重复测试的初始状态。
- **测试锚点**：`game-canvas`、`game-start`、`game-pause`、`game-restart`、`game-score`、`game-lives`、`game-state`、`game-left`、`game-right`、`game-action`；自动化用例优先引用这些稳定 `data-testid`，不依赖 CSS 路径。
- **视口矩阵**：1280×800 桌面、390×844 移动，无横向溢出；§5.5 的项目矩阵按这两个视口落地。
- **指标通道**：模块写入 `window.__LAB_METRICS__.game`，至少含初始化状态、交互次数与模块特定指标；§5.3 采样器的 FPS / 帧时间可并入该通道，供 `getMetrics()` 序列化。
- **依赖锁定**：页面经 jsDelivr 加载 GSAP 3.13.0 与 Three.js 0.160.1；本报告 §2.1 中 three.js 0.187.0 等 npm latest 版本仅作许可证与选型参考，**实际版本以契约锁定为准**。
- **素材与音频约束**：不加载外部图片 / 字体 / 模型 / 音频；声音由主 shell 的 Web Audio 生成，游戏模块只触发反馈事件；音频自动化断言通过 shell 音频节点与指标通道进行。
- **无障碍与降级**：尊重 `prefers-reduced-motion`，提供暂停 / 静音；反馈不只依赖颜色；Canvas 必须有文本状态；依赖加载失败显示可理解降级提示，不得白屏。

### 3.4 Agent 协作边界

| 角色 | 边界 | 产物位置 |
| --- | --- | --- |
| Planner（编排者） | 拆任务、定契约、排依赖、汇总合成；**不写实现代码** | 任务单 + 契约文件 |
| Worker（工作者） | 只接契约内子任务；独立上下文；不读其他 Worker 的中间产物 | 独立产物目录 + 自检报告 |
| Reviewer（审查者） | 交叉审查实现与契约一致性、去重、低质拦截；不返工实现 | 审查结论 + 阻断 / 通过标记 |
| Registry（登记处） | 产物清单、接口登记、重复占用检查 | 全局可读、追加式记录 |

---

## 4. 多 Agent 协作方案

### 4.1 任务拆分

- **按模块边界拆**：拆分粒度对齐 §3.1 的模块，子任务必须能独立验收；跨模块任务先出接口契约再分派。
- **拆分判据**：子任务有明确输入、明确输出（产物 + 自检证据）、与其他子任务无共享可变状态；需要共享的东西通过契约 / 快照传递，而非互相读工作区。
- **成本与并行度**：编排者—工作者模式适合广度优先的调研 / 并行实现；Anthropic 工程实践指出多 Agent 并行会带来显著 token 放大（约数量级差异），需设会话预算与任务上限（参考：https://www.anthropic.com/engineering/multi-agent-research-system ，文章无许可证，概念引用）。
- **不适用场景**：强耦合、需要在同一上下文反复对照修改的小任务，拆成多 Agent 反而增加协调成本；可先用 `single-agent-loop-kit` 的审计思路判断合并 / 折叠。

### 4.2 接口契约

- **契约先行**：分派前落地契约文件（TypeScript 类型 / JSON Schema / 事件表），包含：输入结构、输出结构、错误形态、可测钩子、验收阈值（对齐 §6）。
- **契约即测试基线**：测试侧按契约生成状态快照断言；契约变更必须走 Reviewer 审查并同步更新基线。
- **协议分层**：Agent 之间互操作走 A2A（能力发现、任务委派、结果交换，保持内部上下文不暴露）；Agent 访问工具 / 数据走 MCP。两者互补，不互相替代（来源：A2A 官方 FAQ 与介绍页）。

### 4.3 并行隔离

- **上下文隔离**：每个 Worker 独立会话 / 上下文，只收到契约与必要背景，避免主上下文被中间产物污染。
- **文件隔离**：产物写入各自目录；公共只读材料（规范、基线、设计稿）放在共享只读区；禁止 Worker 直接改写其他 Worker 目录。
- **运行隔离**：测试并行以 Playwright 浏览器 Context 为单位（每个测试全新 Context，等价全新浏览器配置文件）；Agent 进程 / 沙箱之间不共享登录态与临时状态。
- **确定性隔离**：需要回放 / 对照的场景固定随机种子、固定资源版本；并行任务不得依赖同一可变全局状态。

### 4.4 交叉审查

- **双角色审查**：实现者自检（对照契约与阈值）→ 另一 Worker 或独立 Reviewer 交叉审查（实现是否符合契约、是否漏边界、证据是否可复现）。
- **审查清单**：契约一致性；模块边界是否越界；阈值证据（截图 / 采样数据 / trace）；许可证与第三方依赖；可复现步骤。
- **阻断机制**：审查不通过不进入汇总；争议项由 Planner 裁决，记录结论与理由。

### 4.5 防止重复与低质扩散

- **登记去重**：分派前在 Registry 检索是否已有同类产物 / 实现；新产物登记名称、范围、来源、许可证。
- **单一事实源**：公共工具、采样器、断言封装只维护一份，放在测试侧公共模块；Worker 引用而非复制。
- **低质拦截门禁**：无自检证据、无阈值对照、契约不符、许可证不明的产物一律打回；禁止把半成品快照当作可交付成果扩散。
- **版本与回滚**：产物目录保留基线与变更记录；被推翻的方案标记作废，不被后续任务重复引用。

---

## 5. 可复用脚本与配置设计

> 以下为骨架设计，语言以 TypeScript 为主；参数为建议起点，按项目基线调整。

### 5.1 固定步长游戏循环

```ts
// core/loop.ts —— 固定逻辑步长 + 渲染插值，不含玩法规则
const FIXED_STEP = 1 / 60;      // 逻辑步长；物理可单独取 1/120
const MAX_STEPS = 5;            // 单帧补偿上限，防死亡螺旋

export function createLoop(opts: {
  update: (dt: number) => void;
  render: (alpha: number) => void;
}) {
  let raf = 0;
  let last = 0;
  let accumulator = 0;
  let running = false;

  function frame(now: number) {
    if (!running) return;
    const frameTime = Math.min((now - last) / 1000, 0.25); // 长帧封顶，不回追
    last = now;
    accumulator += frameTime;

    let steps = 0;
    while (accumulator >= FIXED_STEP && steps < MAX_STEPS) {
      opts.update(FIXED_STEP);
      accumulator -= FIXED_STEP;
      steps++;
    }
    if (steps === MAX_STEPS) accumulator = 0; // 丢弃欠账，避免越追越远

    opts.render(accumulator / FIXED_STEP);    // 渲染插值系数 alpha
    raf = requestAnimationFrame(frame);
  }

  return {
    start() { running = true; last = performance.now(); raf = requestAnimationFrame(frame); },
    stop() { running = false; cancelAnimationFrame(raf); },
  };
}
```

### 5.2 输入统一层

```ts
// input/controller.ts —— 原始事件 → 逻辑动作，不碰渲染
export type Action = 'move-left' | 'move-right' | 'jump' | 'confirm' | 'aim';

const KEY_MAP: Record<string, Action> = {
  ArrowLeft: 'move-left', KeyA: 'move-left',
  ArrowRight: 'move-right', KeyD: 'move-right',
  Space: 'jump', Enter: 'confirm',
};

export class Controller {
  private pressed = new Set<Action>();
  onAction?: (action: Action, down: boolean) => void;

  attach(el: HTMLElement | Window) {
    el.addEventListener('keydown', (e) => {
      const a = KEY_MAP[e.code]; if (!a) return;
      this.set(a, true); e.preventDefault();
    });
    el.addEventListener('keyup', (e) => {
      const a = KEY_MAP[e.code]; if (!a) return;
      this.set(a, false);
    });
    el.addEventListener('blur', () => this.pressed.clear());
    // Pointer 归一：pointerType 区分 mouse / touch / pen，坐标经 platform 层换算
    el.addEventListener('pointerdown', (e) => this.pointerToAction(e, true));
    el.addEventListener('pointerup', (e) => this.pointerToAction(e, false));
    el.addEventListener('pointercancel', () => this.pressed.clear());
  }

  private pointerToAction(e: PointerEvent, down: boolean) {
    // 示例：按下左 / 右半屏 → 移动动作；实际热区由触屏布局配置给出
    const action: Action = e.clientX < window.innerWidth / 2 ? 'move-left' : 'move-right';
    this.set(action, down);
  }

  private set(a: Action, down: boolean) {
    down ? this.pressed.add(a) : this.pressed.delete(a);
    this.onAction?.(a, down);
  }

  snapshot() { return new Set(this.pressed); }
}
```

### 5.3 FPS / 帧时间采样器（注入页面）

通过 `context.addInitScript` 在页面脚本前注入，环形缓冲记录每帧时间戳，输出平均 / 百分位 / 最低 1% / 卡顿次数；不依赖外部测量包。

```ts
// samplers/fps-probe.ts —— 注入到页面内运行
export interface FpsSample {
  frames: number;
  avgFps: number;
  p95FrameMs: number;
  p99FrameMs: number;
  low1pctFps: number;   // 1% 低帧对应帧率
  stalls: number;      // 单帧超过阈值的次数
  frameMs: number[];
}

(function installProbe() {
  const buf: number[] = [];
  let last = 0;
  const MAX = 600;

  function tick(now: number) {
    if (last > 0) buf.push(now - last);
    last = now;
    if (buf.length > MAX) buf.shift();
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  (window as any).__fpsProbe = {
    sample(stallMs = 33.3): FpsSample {
      const ms = [...buf].sort((a, b) => a - b);
      const at = (q: number) => ms[Math.min(ms.length - 1, Math.floor(q * ms.length))];
      const avg = buf.reduce((s, x) => s + x, 0) / Math.max(1, buf.length);
      const sortedFps = buf.map((x) => 1000 / Math.max(x, 0.01)).sort((a, b) => a - b);
      const low1 = sortedFps[Math.floor(0.01 * sortedFps.length)];
      return {
        frames: buf.length,
        avgFps: 1000 / avg,
        p95FrameMs: at(0.95),
        p99FrameMs: at(0.99),
        low1pctFps: low1,
        stalls: buf.filter((x) => x > stallMs).length,
        frameMs: [...buf],
      };
    },
  };
})();
```

测试侧采集：

```ts
const sample = await page.evaluate(() => (window as any).__fpsProbe.sample(33.3));
expect(sample.avgFps).toBeGreaterThanOrEqual(58);   // 桌面起点，见 §6.1
expect(sample.low1pctFps).toBeGreaterThanOrEqual(50);
expect(sample.stalls).toBeLessThanOrEqual(2);
```

> 口径警告：headless / 后台标签页 rAF 可能被节流（实测可见低至约 1 FPS 级），采样结果只在**前台、固定视口、相同启动参数**下可比；任何 FPS 门禁必须注明运行口径，真机流畅度另测（§7.1）。

### 5.4 Playwright 视觉回归骨架

```ts
// visual/game.spec.ts —— 锚点对齐模块契约 game-*
import { test, expect } from '@playwright/test';

test('游戏首屏关键帧视觉回归', async ({ page }) => {
  await page.goto('/index.html#view-game');
  await page.getByTestId('game-start').click();
  await expect(page.getByTestId('game-state')).toBeVisible();

  // 仅裁剪画布区域，排除得分 / 生命数等易变 HUD；必要时用 mask 盖住动态层
  const stage = page.getByTestId('game-canvas');

  await expect(stage).toHaveScreenshot('game-keyframe.png', {
    animations: 'disabled',           // 停掉 CSS 动画 / 过渡 / Web Animations，有限动画播完、无限动画回到初态
    threshold: 0.1,                   // 像素感知色差容差（pixelmatch），默认 0.2
    maxDiffPixelRatio: 0.001,         // 允许差异像素占比上限
    maxDiffPixels: 200,               // 允许差异像素绝对数上限（按画幅标定）
    caret: 'hide',
  });

  // 状态结构断言：分数 / 生命数 / 游戏状态可序列化，不依赖像素
  const metrics = await page.evaluate(() => window.__LAB_METRICS__.game);
  expect(metrics).toMatchObject({ initialized: true });
});
```

- 基线首次运行自动生成，提交进版本库；变更用 `--update-snapshots` 刷新并人工复核差异。
- 跨浏览器 / 平台基线分目录存放（截图文件名自带浏览器 + 平台后缀），不跨环境共用基线（官方文档明确：OS、浏览器、字体、硬件、headless 模式都会造成渲染差异）。
- 动态全屏场景不做整帧像素对比：改拍**关键帧 / 区域裁剪**，或对可序列化状态做结构快照断言（`toMatchSnapshot` 文本 / 二进制）。

### 5.5 移动端模拟项目矩阵

```ts
// playwright.config.ts —— 视口对齐模块契约：1280×800 桌面、390×844 移动
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  projects: [
    {
      name: 'desktop-1280x800',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'mobile-390x844',
      use: {
        ...devices['iPhone 13'],
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  use: {
    trace: 'on-first-retry',          // 失败重试首次记录 trace
    video: 'on-first-retry',           // 失败场景保留录屏
    screenshot: 'only-on-failure',
  },
});
```

可模拟项（官方文档核实）：`viewport`、`deviceScaleFactor`、`isMobile`、`hasTouch`、`userAgent`、`geolocation`、`locale`、`timezone`、`colorScheme`、`reducedMotion`、离线 `offline`。**不可模拟**：真实 GPU 渲染差异、手指接触面积 / 握持误触、真机网络抖动细节（见 §7.1）。

### 5.6 trace / 录屏 / 截图归集

- **trace**：`on-first-retry`（推荐）/ `retain-on-failure` / `on`；`trace.zip` 含动作时间线、DOM 前后快照、截图胶片、源码定位、console / 网络日志；本地 `npx playwright show-trace trace.zip` 或拖入 trace.playwright.dev（不上传外部数据）。
- **录屏**：`video` 模式 `off / on / retain-on-failure / on-first-retry`；视频在 Context 关闭时落盘，默认缩放到 800×800 内；**无音轨**。
- **截图**：`page.screenshot()` 支持 `fullPage / clip / mask / style / type / quality / scale / omitBackground / animations / caret`；元素截图用 `locator.screenshot()`。
- **归档命名**：按 `项目-浏览器-平台-用例-关键帧` 组织，基线目录随测试文件存放（`*.spec.ts-snapshots/`），变更可在版本库中审查。

---

## 6. 验收阈值（建议起点，需基线校准）

> 以下数值为 CI 门禁起点。正式立项后，先在目标机型 / 浏览器上采集基线分布，再把门禁阈值设在基线波动带之外；所有阈值须记录测量口径（设备、headless/headful、视口、网络条件、采样时长）。

### 6.1 性能

| 指标 | 桌面 Chrome（60Hz 屏）起点 | 中端移动起点 | 说明 |
| --- | --- | --- | --- |
| 平均 FPS | ≥ 58 | ≥ 30 | 采样窗口 ≥ 10s，前台固定视口 |
| 1% low FPS | ≥ 50 | ≥ 24 | 防止偶发卡顿拉低体感 |
| 单帧脚本 + 物理累计 | ≤ 12 ms | ≤ 28 ms | 60Hz 预算 16.6ms / 30Hz 预算 33.3ms |
| 单次 GC 停顿 | ≤ 50 ms | ≤ 50 ms | 超过记为卡顿事件 |
| 首屏可交互 TTI | ≤ 3 s（4G / 中等机型） | 同左 | 含主资源加载与首帧可操作 |
| 主包体积（休闲游戏起点） | JS + WASM 解压后 ≤ 2 MB | 同左 | 按品类与平台政策调整 |
| 长会话内存 | 30 min 堆增幅 < 20% 且可回收，无单调上涨 | 同左 | 观察曲线，不看单点 |

### 6.2 交互

| 指标 | 建议阈值 | 说明 |
| --- | --- | --- |
| 输入 → 状态可见延迟 | ≤ 100 ms（硬上限 150 ms） | 从事件触发到玩法反馈出现 |
| 指针落点误差 | ≤ 1 CSS px | 截图 / 坐标对照 |
| 触控热区 | ≥ 44 × 44 CSS px，相邻热区间距 ≥ 8 px | 常见移动端可点尺寸起点 |
| 事件完整性 | 快速连点 / 连续切换不丢事件、不卡键、不进入非法姿态 | 状态机迁移全覆盖 |
| 失焦恢复 | 窗口失焦后按键状态清空，回焦不残留按下 | 防"卡键" |

### 6.3 视觉

| 场景 | threshold（pixelmatch） | maxDiffPixelRatio | maxDiffPixels | 备注 |
| --- | --- | --- | --- | --- |
| 静态 UI / 首屏定稿 | 0.05 | 0 | 0（或 ≤ 画幅 0.05%） | 严格对比 |
| 玩法关键帧（区域裁剪） | 0.1 | ≤ 0.001 | 按画幅标定（如 1280×720 ≤ 200 px） | 动态元素已 mask / 禁用动画 |
| 动态全屏画面 | 不做整帧像素对比 | — | — | 用关键帧 + 状态结构快照替代 |
| 跨浏览器 / 平台 | 各环境独立基线 | — | — | 不跨环境共用基线 |

> `threshold` 为同像素可感知色差（0 严格 ~ 1 宽松），Playwright 默认 0.2；`maxDiffPixels` 为允许差异像素绝对数，`maxDiffPixelRatio` 为占比，二者按项目画幅二选一或并用。

---

## 7. 自动化局限与人工视觉复核清单

### 7.1 自动化覆盖不到 / 不可靠的部分

1. **WebGL / WebGPU 渲染差异**
   - headless 与无 GPU 的 CI 多走 SwiftShader 类软件渲染，抗锯齿、混合、着色器路径、扩展可用情况与真机 GPU 不同；截图能抓到画面，但颜色 / 锯齿 / 后期结果可能不一致。
   - 软件渲染下测出的帧率不能代表真机 GPU 性能；着色器编译失败、扩展缺失需在真机复核。
2. **rAF 节流导致的帧率失真**
   - 后台 / 被遮挡 / headless 窗口中 rAF 可能被节流到极低频率；此时 FPS 读数低是环境限制，不是游戏 bug。帧率断言必须固定口径，并与真机测量分开。
3. **音频自动化能力有限**
   - Playwright 录屏**不含音轨**；Chromium 默认带 `--mute-audio` 启动；无法评测听感、响度平衡、音色、BGM 切入切出时机与音画同步错位。
   - 可自动化的仅限：`AudioContext` 是否 resume、节点图是否连通、`AnalyserNode` 电平 / 时长是否触发；听感类断言必须人工。
4. **Gamepad API 成熟度低**
   - 规范仍为 Working Draft，浏览器实现差异大；无标准的真实手柄事件注入通道，测试只能走合成事件或降级到键鼠映射；手柄手感与摇杆曲线无法自动化验收。
5. **触屏模拟不真实**
   - `hasTouch / isMobile` 只改变事件类型与视口行为，不模拟真实手指接触面积、多指手势、握持误触、滚动惯性与边缘遮挡。
6. **震动 / 触觉**
   - Vibration API 在桌面与 headless 无效；自动化只能断言调用是否触发，触感强度 / 节奏需真机人工确认。
7. **渲染环境敏感性**
   - OS、浏览器版本、字体与字体回退、DPR、电源模式（电池 / 适配器）、headless 模式都会改变截图结果；基线必须在与生成环境一致的环境中比对。
8. **物理与确定性**
   - 跨平台浮点运算、求解器顺序可能带来状态漂移；物理回归应以状态 / 事件断言为准，不依赖逐帧像素一致。
9. **异步时序波动**
   - 资源加载、网络回包时序有波动；测试用确定性等待（状态钩子 / 选择器可操作）与种子场景，禁止裸 `sleep` 当同步手段。

### 7.2 必须人工视觉 / 体验复核的项目

- **首屏与新手引导**：第一眼观感、引导步骤清晰度、信息层级。
- **关键演出 / 过场**：动画节奏、缓动曲线、镜头运动、特效氛围与爆发点是否到位。
- **音效与配乐听感**：音色、音量平衡、静音策略、BGM / 音效切入切出、音画同步。
- **触屏手感**：按钮跟手度、按压反馈、误触率、滑动跟手性；横屏握持时的热区位置。
- **低端机真机表现**：流畅度、发热、掉帧降质策略、后台恢复。
- **排版与字体**：字体回退、换行截断、多语言 / 长文案溢出、文字与背景对比度。
- **多分辨率裁切**：刘海 / 圆角安全区、横竖屏切换、拉伸与留白。
- **色彩与无障碍**：明暗模式、配色舒适度、对比度、`prefers-reduced-motion` 下的降级表现。
- **真机 WebGL 表现**：目标显卡 / 机型上的着色器效果、贴图清晰度、后期特效。
- **跨端一致性抽检**：自动化分环境基线之外，按版本做一次真机 / 真浏览器并排对照。

---

## 8. 来源与许可证清单

| # | 名称 | URL | 许可证 / 状态 | 核实方式与日期 |
| --- | --- | --- | --- | --- |
| 1 | Phaser 框架 | https://github.com/photonstorm/phaser ；https://phaser.io/download/license | MIT | npm `phaser@4.2.1` 元数据 + 官网许可证页；2026-12-07 |
| 2 | PixiJS 渲染库 | https://github.com/pixijs/pixijs | MIT | npm `pixi.js@8.23.0` 元数据；2026-12-07 |
| 3 | PixiJS 官方 Skills | https://github.com/pixijs/pixijs-skills ；https://pixijs.com/llms | MIT（© 2026 PixiJS） | raw LICENSE 原文头部 + README 安装命令 / 目录结构；2026-12-07 |
| 4 | three.js | https://github.com/mrdoob/three.js | MIT | npm `three@0.187.0` 元数据；2026-12-07 |
| 5 | Babylon.js | https://github.com/BabylonJS/Babylon.js | Apache-2.0 | npm `babylonjs@9.38.1` 元数据；2026-12-07 |
| 6 | matter-js | https://github.com/liabru/matter-js | MIT | npm `matter-js@0.20.0` 元数据；2026-12-07 |
| 7 | Rapier 物理引擎 | https://rapier.rs/docs/ ；https://www.npmjs.com/package/@dimforge/rapier2d | Apache-2.0 | npm `@dimforge/rapier2d@0.21.0` 元数据 + 官网文档；2026-12-07 |
| 8 | cannon-es | https://github.com/pmndrs/cannon-es | MIT | npm `cannon-es@0.20.0` 元数据；2026-12-07 |
| 9 | planck.js | https://github.com/piquasso/planck.js | MIT | npm `planck@1.5.1` 元数据；2026-12-07 |
| 10 | Excalibur 引擎 | https://github.com/excaliburjs/Excalibur | BSD-2-Clause | npm `excalibur@1.0.1` 元数据；2026-12-07 |
| 11 | Playwright | https://github.com/microsoft/playwright ；https://playwright.dev | Apache-2.0 | npm `playwright@1.65.1` 元数据 + 官方文档站；2026-12-07 |
| 12 | pixelmatch | https://github.com/mapbox/pixelmatch | ISC | npm `pixelmatch@8.0.0` 元数据；Playwright 视觉对比底层；2026-12-07 |
| 13 | Playwright MCP | https://github.com/microsoft/playwright-mcp | Apache-2.0 | npm `@playwright/mcp@0.0.86` 元数据；2026-12-07 |
| 14 | A2A Protocol | https://github.com/a2aproject/A2A ；https://a2a-protocol.org | Apache-2.0 | raw LICENSE 原文（Apache 2.0, January 2004）+ 官网；2026-12-07 |
| 15 | MCP（Model Context Protocol） | https://github.com/modelcontextprotocol/modelcontextprotocol | MIT → Apache-2.0 过渡中；文档 CC-BY-4.0 | raw LICENSE 说明原文；2026-12-07 |
| 16 | Anthropic claude-cookbooks | https://github.com/anthropics/claude-cookbooks | MIT（© 2023 Anthropic） | raw LICENSE 原文 + `managed_agents/` 路径 200；2026-12-07 |
| 17 | Anthropic single-agent-loop-kit | https://github.com/anthropics/single-agent-loop-kit | Apache-2.0 | raw LICENSE 原文（master 分支）；2026-12-07 |
| 18 | Pointer Events Level 3 | https://www.w3.org/TR/pointerevents3/ | W3C 文档许可证；状态 Recommendation | 页面 200 + 成熟度标记；2026-12-07 |
| 19 | Gamepad API | https://www.w3.org/TR/gamepad/ | W3C 文档许可证；状态 Working Draft | 页面 200 + 成熟度标记；2026-12-07 |
| 20 | Web Audio API | https://www.w3.org/TR/webaudio/ | W3C 文档许可证 | 页面 200；2026-12-07 |
| 21 | Vibration API | https://www.w3.org/TR/vibration/ | W3C 文档许可证 | 页面 200；2026-12-07 |
| 22 | HTML Living Standard（rAF） | https://html.spec.whatwg.org/multipage/imagebitmap-and-animations.html#animation-frames | WHATWG 开放规范 | 页面 200；2026-12-07 |
| 23 | Fix Your Timestep!（Fiedler） | https://gafferongames.com/post/fix_your_timestep/ | 文章，无软件许可证；概念引用 | 页面可访问；2026-12-07 |
| 24 | Anthropic: Building effective agents | https://www.anthropic.com/engineering/building-effective-agents | 文章，无软件许可证；概念引用 | 工程实践参考；2026-12-07 |
| 25 | Anthropic: How we built our multi-agent research system | https://www.anthropic.com/engineering/multi-agent-research-system | 文章，无软件许可证；概念引用 | 编排者—工作者模式与成本教训参考；2026-12-07 |

### 官方文档关键条目（Playwright）

- 视觉对比：https://playwright.dev/docs/test-snapshots （`threshold` 默认 0.2、`maxDiffPixels`、`maxDiffPixelRatio`、基线分环境存放、`stylePath` 去噪）
- 截图：https://playwright.dev/docs/screenshots ；API：https://playwright.dev/docs/api/class-page#page-screenshot （`animations: disabled|allow`、`caret`、`clip`、`fullPage`、`mask`、`scale`、`style`）
- 录屏：https://playwright.dev/docs/videos （`off / on / retain-on-failure / on-first-retry`，无音轨）
- Trace：https://playwright.dev/docs/trace-viewer （动作 / DOM 快照 / 截图胶片 / 源码 / console / 网络 / 附件 diff）
- 设备模拟：https://playwright.dev/docs/emulation （viewport、deviceScaleFactor、isMobile、hasTouch、geolocation、locale、timezone、colorScheme、reducedMotion、offline）

---

## 9. 未核实项与风险

1. **anthropics/skills 仓库**：根目录未提供 LICENSE 文件；README 声明 Apache-2.0，抽查子目录 `LICENSE.txt` 为 Apache-2.0 全文，许可证需逐技能核对（与 `01-upstream-audit.md` 的结论一致）。本报告未将其纳入推荐清单；若后续引用具体技能，须保留 Apache-2.0 署名并核对该技能目录内的许可证。
2. **GitHub 仓库元数据未取**：REST API 当日限流 403，仓库 star、最近提交、归档状态未作为依据；推荐仅基于许可证、官方文档与 npm 元数据。
3. **Phaser 版本差异**：npm latest 为 4.x；Phaser 3 与 4 存在 API 差异，落地时需锁定版本并核对对应文档；本报告许可证结论对 3 / 4 均为 MIT。
4. **第三方社区 Skill / 测量包**：未做许可证、维护性与安全性核验，不作为推荐；引入前补 §2.3 同样的核实流程。
5. **阈值需基线校准**：§6 数值为工程起点，不是验收标准本身；门禁上线前必须用目标环境基线复核，避免把环境波动误判为缺陷或反之。
6. **确定性要求另立项**：联机 / 回放确定性涉及浮点、求解器顺序、输入序列化，超出普通 E2E 范围；如有该需求，需单独设计确定性测试与回归基线。
