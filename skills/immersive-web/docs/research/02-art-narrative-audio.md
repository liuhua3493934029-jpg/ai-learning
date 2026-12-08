# 02 沉浸式 Web：前端艺术设计 · 人物与叙事 · 音频设计 技术与规范研究

- 调研日期：2026-12-07（UTC+8；所有许可证与价格为当日检索快照，后续上游变更需重新核对）
- 调研范围：三个独立方向——① 前端艺术设计（视觉构图 / 排版 / 反模板化）；② 人物与叙事（Galgame 立绘与表情差分、Live2D 及无授权替代方案、漫画叙事）；③ 音频设计（Web Audio 声画同步、授权管理）。
- 调研方法：以官方规范（W3C/CSSWG/Khronos/SIL/SPDX）、官方文档（MDN、引擎官网）、仓库内 LICENSE 与 npm 元数据为准；关键事实附一手 URL；未读到许可证原文的条目标注"待核实"，不做推定。
- 项目约束背景（来自 `research/module-contract.md`）：最终产物为单个 `index.html`，仅内联加载 GSAP 3.13.0 与 Three.js 0.160.1；禁止外链图片 / 字体 / 模型 / 音频；视觉素材使用模块内原创 SVG、CSS、Canvas 或程序化 3D；声音由主 shell 的 Web Audio 生成。本报告中涉及外部素材库、专有 SDK 接入的结论，仅适用于"后续项目 / 自有技能库"，**不进入当前 lab 产物**。

## 口径与分类规则

| 分类 | 定义 | 本报告中的判定方式 |
|---|---|---|
| 🟢 可执行脚本 / 库 / 模板 | 可被安装、引用或运行的代码、运行时、工程模板、Agent Skill 包（含 `SKILL.md` + 参考文件 + 校验脚本） | 仓库存在、许可证可核、有可运行产物或可复用代码路径 |
| 🟡 规范 / 文档 / 教程 | 标准草案、官方指南、API 参考、示例工程；提供规则与做法，本身不含可执行能力 | 规范文本或官方文档 URL |
| 🔴 纯提示词 / 经验建议 | 纯文本设计原则、风格描述、构图话术、叙事手感；不含可执行产物，必须二次落地为代码、模板或资产才可复用 | 无脚本、无模板、无规范约束力 |

**事实与主观判断分离规则**：凡属规范条款、许可证义务、API 行为、价格与授权门槛，列为"事实"并附 URL；凡属审美取向、叙事节奏、氛围感、风格偏好，列为"方法论 / 经验"，不作为事实陈述，也不给出唯一审美结论。

---

## 一、结论速览

| 方向 | 首选可执行技术栈 | 许可证要点 | 当前 lab 可否直接落地 | 主要风险 |
|---|---|---|---|---|
| 前端艺术设计 | CSS Flexbox/Grid + 设计令牌；2D 场景 PixiJS（MIT）；3D 场景 Three.js（MIT，契约锁定 0.160.1）；面板容器 CSS Scroll Snap | 框架均为宽松开源；字体走 OFL 或原创内联 | 可落地：布局、排版令牌、Canvas/SVG 程序化视觉；PixiJS 不进当前契约（契约仅给 GSAP + Three.js） | 把成品 UI 模板当成艺术风格；全局写死像素值；移动端渲染失速 |
| 人物与叙事 | WebGAL（MPL-2.0，Web 端 VN 引擎）；静态分层差分立绘；动态路线三选一：Live2D SDK（专有 Core）/ DragonBonesJS（MIT 运行时）/ glTF 2.0 蒙皮 + 形态目标 | Live2D 为专有 SDK，发布授权按主体规模区分；模型资产授权独立于 SDK；Spine 为付费专有 | 当前 lab 仅可落地：差分状态机 + DOM/Canvas 立绘切换 + 分镜脚本结构；外部引擎、模型、骨骼方案不进 lab | 授权误判（SDK 免费 ≠ 模型免费；MIT 封装 ≠ 全栈开源）；差分图层命名混乱；叙事节奏无技术约束 |
| 音频设计 | Web Audio API（W3C 规范）；播放封装 Howler.js（MIT）；交互音乐 Tone.js（MIT）；双时钟 + 前瞻调度；素材台账 + SPDX/CC 标注 | CC0 无义务；CC BY 须署名；CC BY-NC 禁商用；库本身不含任何素材 | 可落地：shell 内 Web Audio 程序化音效、调度队列、手势内 resume；外部素材包不进 lab | 时钟混用导致漂移；自动播放被拦截；NC 素材误入商业包；授权记录随版本丢失 |

> 本次调研未在音频、叙事两个方向发现经过核实的、可直接移植的第三方 Agent Skill 包；已核实的可移植 Skill 仅 PixiJS 官方技能包（见 2.3 节）。其余子技能需依据下列规范与库自行编写。

---

## 二、方向一：前端艺术设计（视觉构图 · 排版 · 反模板化）

### 2.1 推荐技术栈及理由

**布局层（🟡 规范 + 🟢 原生能力）**
- **CSS Flexbox**：一维布局，适合导航栏、行内元素排列、单项居中与伸缩。
- **CSS Grid**：二维布局，适合页面骨架、分区分栏、面板网格。
- **Multi-column**：长文本报纸式分栏（叙事长文场景）。
- 选型依据为 MDN 布局指南对两种模型适用维度的划分：Flexbox 面向一维，Grid 面向二维。
  - https://developer.mozilla.org/en-US/docs/Web/CSS/Guides
  - https://developer.mozilla.org/zh-CN/docs/Learn_web_development/Core/CSS_layout/Introduction

**排版层（🟡 规范 + 🟢 字体机制）**
- `@font-face` 加载字体；字体许可证优先选 SIL OFL 1.1 或原创内联字形。
- 字号、行高、字距、间距以设计令牌（CSS 自定义属性）集中管理，断点间按令牌换算，不逐元素写死像素值。
- OFL 允许将字体作为 webfont 通过 `@font-face` 加载（属许可范围内的嵌入 / 分发方式）；义务是保留版权与许可声明、不得单独售卖字体、修改版不得使用保留字体名（RFN）。
  - OFL 1.1 官方文本：https://openfontlicense.org/open-font-license-official-text/
  - OFL webfont 使用说明：https://openfontlicense.org/how-to-use-ofl-fonts/
  - OFL FAQ：https://openfontlicense.org/ofl-faq/

**渲染层（🟢 开源库）**
- **Three.js**（MIT）：3D 场景、程序化几何体、着色器；当前契约已锁定 0.160.1。
  - 仓库：https://github.com/mrdoob/three.js
- **PixiJS**（MIT）：2D WebGL/WebGPU/Canvas 渲染引擎，场景图、精灵、滤镜、遮罩；适合 2D 互动画面与游戏化视觉。当前契约未列入，仅作后续项目备选。
  - 仓库：https://github.com/pixijs/pixijs
  - 官方指南：https://pixijs.com/7.x/guides/basics/what-pixijs-is
- **可移植 Skill（🟢，已核实）**：`pixijs/pixijs-skills`，MIT，Agent Skills 标准格式；含 `SKILL.md` 路由文件、分主题 references 与静默失败陷阱清单，随库版本同步；支持 `npx skills add https://github.com/pixijs/pixijs-skills`。
  - 仓库：https://github.com/pixijs/pixijs-skills

**面板 / 分镜容器（🟡 规范）**
- **CSS Scroll Snap**：纵向 / 横向吸附定位，用于分页面板、条漫式章节切换。`mandatory` 为强制吸附，`proximity` 为就近吸附。
  - MDN：https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll_snap/Basic_concepts
  - CSSWG 草案：https://drafts.csswg.org/css-scroll-snap-1/

**"反模板化"的工程抓手（方法论，非规范）**
- 可工程化的部分：版式令牌化（色板、字阶、间距阶、圆角阶可替换）、组件与内容分离、断点响应式重建；这些是"避免复制成品页面"的手段。
- 不可工程化的部分：画面气质、风格取舍属于设计判断，本报告不将其写成规范结论，也不指定唯一风格。

### 2.2 最小可复用工作流

1. 列出信息层级（主标题 / 正文 / 台词 / 按钮 / 状态提示）与各自优先级。
2. 画布局骨架：确定一维 / 二维分区，标注每个区块的内容与尺寸约束。
3. 定义设计令牌：颜色、字阶、行高、间距阶、圆角、阴影；令牌先于组件出现。
4. 静态落地：语义化 HTML + CSS，先无脚本跑通排版与响应式。
5. 按需接入渲染层：3D 用 Three.js；2D 互动画面再评估 PixiJS。
6. 校验：双视口（1280×800 / 390×844）无横向溢出；字号在窄屏回退可读；令牌覆盖率达标；尊重 `prefers-reduced-motion`。

### 2.3 资源 URL 与许可证

| 资源 | 形态 | 许可证 | URL | 备注 |
|---|---|---|---|---|
| MDN CSS Guides | 🟡 规范/文档 | —（文档，无许可证问题） | https://developer.mozilla.org/en-US/docs/Web/CSS/Guides | Flexbox/Grid/对齐等指南入口 |
| SIL OFL 1.1 | 🟡 字体许可证 | OFL 1.1 | https://openfontlicense.org/open-font-license-official-text/ | webfont 嵌入义务与限制见官方文本 |
| Three.js | 🟢 渲染库 | MIT（仓库 LICENSE） | https://github.com/mrdoob/three.js | 契约锁定 0.160.1 |
| PixiJS | 🟢 渲染库 | MIT（仓库 LICENSE） | https://github.com/pixijs/pixijs | WebGL/WebGPU/Canvas；当前 lab 不引入 |
| pixijs-skills | 🟢 Agent Skill 包 | MIT（仓库 LICENSE，Copyright 2026 PixiJS） | https://github.com/pixijs/pixijs-skills | SKILL.md 路由 + references + 陷阱清单 |
| CSS Scroll Snap（MDN） | 🟡 文档 | — | https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll_snap/Basic_concepts | mandatory/proximity 行为与风险 |
| CSS Scroll Snap Module Level 1 | 🟡 标准草案 | — | https://drafts.csswg.org/css-scroll-snap-1/ | 属性定义与吸附模型 |

### 2.4 依赖和限制

- **浏览器基线**：Grid/Flex/Scroll Snap 在现代浏览器可用；老旧内核需提供回退布局与可读降级，不得白屏。
- **WebGPU 回退**：PixiJS 虽支持 WebGPU 并回退 WebGL；当前契约未引入 PixiJS，Three.js 侧需按目标浏览器检查 WebGL 支持。
- **字体义务**：OFL 字体随产物分发时须保留版权 / 许可声明；字体子集化只保留所用字形；不得单独售卖字体文件。
- **令牌兼容**：CSS 自定义属性在极旧浏览器不生效，关键尺寸需提供回退值。
- **性能约束**：Canvas/WebGL 场景在移动端需控制绘制密度、纹理尺寸与 rAF 频率；`stop()` 后不得继续高频绘制（契约要求）。

### 2.5 可落地为哪些子技能

| 子技能 | 落地形态 | 当前 lab 适用 |
|---|---|---|
| `layout-grid-builder` | Grid/Flex 骨架生成规则 + 断点模板 | 适用 |
| `typography-token-setup` | 字阶 / 行高 / 间距令牌清单与校验脚本 | 适用 |
| `design-token-audit` | 扫描写死像素值、缺失令牌、未授权字体引用 | 适用 |
| `renderer-bootstrap` | Three.js 场景初始化 / 资源释放 / 降级提示模板 | 适用（Three.js） |
| `scroll-panel-layout` | Scroll Snap 分页面板模板 + 超高内容防困住规则 | 适用 |
| `pixi-2d-scene-bootstrap` | PixiJS 场景图 / 精灵 / 滤镜模板 | 暂不适用（契约外），留作后续 |

### 2.6 正反案例

**正面（有规范或工程证据支撑）**
- MDN 布局指南区分 Flexbox 与 Grid 的适用维度，可作为选型依据。
- pixijs-skills 的结构可作自有 Skill 书写参照：路由型 `SKILL.md` + 分主题参考文件 + 静默失败陷阱清单。
- Scroll Snap 的 `proximity` 模式用于面板切换，可避免强制吸附带来的卡死。

**反面（已记录的失败模式对应案例）**
- 直接复制某成品落地页的像素尺寸与配色，脱离自身内容层级——属套模板，不可复用。
- `scroll-snap-type: mandatory` 用于高度超容器的内容时，用户可能无法滚动查看完整内容（MDN 明确提示该风险）。
- 在组件内全局写死颜色 / 字号，后续换肤或适配断点时只能逐元素改。

### 2.7 可量化验收标准

- 双视口（1280×800、390×844）下无横向溢出；所有主区块在两视口可读。
- 设计令牌覆盖率：颜色、字阶、间距类取值 100% 引用令牌（或在模板回退清单中登记例外）。
- 字体引用清单：每个字体记录来源、许可证、是否子集化；当前 lab 不允许外链字体。
- 渲染循环：进入 `stop()` / 路由离开后 rAF 停止；无重复注册的事件监听。
- 可访问性：按钮可键盘聚焦；反馈不只依赖颜色；Canvas 提供文本状态；尊重 `prefers-reduced-motion`。

### 2.8 失败模式

- **审美先行、规范缺位**：先定"氛围感"再补工程结构，导致布局不可维护。
- **把组件库当艺术风格**：套用现成 UI 套件的默认外观，与内容定位脱节；这是选型问题，不是技术问题。
- **性能失速**：移动端纹理 / 粒子 / 滤镜过重，rAF 掉帧且未在离开视图后释放。
- **字体合规风险**：使用未核对许可证的字体，或将字体文件单独再分发。
- **响应式退化**：只在桌面视口验证，窄屏下文字溢出、面板错位。

---

## 三、方向二：人物与叙事（立绘差分 · Live2D 及替代 · 漫画叙事）

### 3.1 推荐技术栈及理由

**叙事引擎（🟢 开源 / 🟡 参考实现）**
- **WebGAL**：Web 端视觉小说引擎，脚本 DSL + 可视化编辑器（WebGAL Terre），内置 UI 预设，特效基于 Pixi.js；支持导出 Web 与桌面 / 移动端包。MPL-2.0 许可，可免费用于商业与非商业项目；发布作品时须保留 WebGAL 相关版权声明，游戏版权归作者。
  - 仓库：https://github.com/OpenWebGAL/WebGAL
  - 官网：https://www.openwebgal.com/en/
  - 文档：https://docs.openwebgal.com/
  - 许可与附加条款说明：https://www.openwebgal.com/zh-cn/download/
- **Ren'Py**：成熟 VN 引擎，开源、可商用；许可证为混合状态——主体 MIT，部分代码衍生自 LGPL，分发须满足 LGPL 义务。Python 栈，面向桌面 / 移动，非 Web 原生；本报告仅作叙事结构与脚本能力的参考实现，不移植进当前 Web 产物。
  - 许可证文档：https://www.renpy.org/doc/html/license.html
  - 官网：https://www.renpy.org/

**立绘与表情差分（🟢 分层模式 + 引擎接线）**
- 成熟做法为**分层立绘**：底图（身体 / 服装基准）+ 可替换部件层（表情、口型、服装、姿势），引擎按标签切换图层 / 图集条目。
- 差分矩阵以"表情 × 服装 × 姿势 × 朝向"建表；每个差分条目有稳定命名与资源引用，避免引擎侧悬空引用。
- 当前 lab 约束下：立绘以原创 SVG / Canvas / DOM 分层实现，差分由前端状态机切换；不引入外部立绘素材。

**动态立绘三条路线（按授权与依赖分级）**

| 路线 | 形态 | 许可证 / 授权状态 | 适用判断 |
|---|---|---|---|
| Live2D Cubism SDK for Web | 🟢 专有 SDK + 封装库 | SDK 下载须同意两份协议：Live2D Proprietary Software（Cubism Core、MotionSync Core）与 Live2D Open Software；发布授权见 3.4 | 仅在确认授权门槛后评估；当前 lab 不接入 |
| DragonBones 2D 骨骼 | 🟢 开源运行时 + 编辑器导出 JSON | DragonBonesJS 运行时 MIT；编辑器维护状态本次未核实 | 无 Live2D 授权约束时的 2D 骨骼备选 |
| glTF 2.0 蒙皮 + 形态目标 | 🟢 开放标准 + 渲染管线 | glTF 为 Khronos 开放标准；形态目标（morph target）可用于面部表情 | 3D 角色路线；需 WebGL 渲染管线与模型制作流程 |

- **Live2D 封装库（🟢 注意许可证边界）**：`pixi-live2d-display` 为 MIT 封装层，但运行仍依赖 Live2D 专有 Cubism Core；封装层 MIT 不等于整套运行时开源。
  - 仓库：https://github.com/guansss/pixi-live2d-display
- **DragonBonesJS 运行时**：TypeScript/JavaScript 运行时，MIT 许可证。
  - 仓库：https://github.com/DragonBones/DragonBonesJS
  - 官网：https://dragonbones.github.io/en/
- **glTF 形态目标教程（🟡 官方教程）**：Khronos 官方教程说明 morph target 通过顶点差值与权重叠加变形，常用于角色面部表情；skin 为骨骼蒙皮。
  - 教程：https://github.khronos.org/glTF-Tutorials/gltfTutorial/gltfTutorial_017_SimpleMorphTarget.html
  - 教程索引：https://github.khronos.org/glTF-Tutorials/gltfTutorial/

**漫画叙事（🟡 技术实现 + 🔴 创作方法论）**
- 技术实现：分格用 Grid/Flex 划分；气泡为 DOM 或 SVG 元素，绑定台词与说话人；垂直条漫用纵向滚动 + Scroll Snap 控制章节停顿；阅读顺序由 DOM 顺序与网格排布决定。
- 创作方法论（🔴 经验，非规范）：分格大小、景别切换、留白停顿、节奏松紧属叙事设计判断；本报告不将其写成固定规则，也不指定唯一叙事风格。

### 3.2 最小可复用工作流

1. 角色设定表：身份、表情集合、服装 / 姿势集合、朝向。
2. 差分矩阵建表：表情 × 服装 × 姿势 × 朝向，逐格登记资源引用与命名。
3. 素材分层：底图 + 可替换部件；导出图集或分层文件，记录图层对应关系。
4. 引擎 / 状态机接线：台词触发背景 → 立绘 → 差分切换 → 特效 / 音效位。
5. 动态方案选型：静态差分（最轻）→ 2D 骨骼（DragonBones）→ Live2D（需授权确认）→ glTF 3D（需模型管线）；按项目约束与授权门槛逐级评估。
6. 分镜脚本：场景 → 台词 → 说话人 → 立绘 / 差分 → 背景 → 音效 / BGM 位，逐镜可追溯。

### 3.3 资源 URL 与许可证

| 资源 | 形态 | 许可证 / 授权 | URL | 备注 |
|---|---|---|---|---|
| WebGAL | 🟢 Web VN 引擎 | MPL-2.0；发布须保留版权声明，作品版权归作者 | https://github.com/OpenWebGAL/WebGAL | 官网 https://www.openwebgal.com/en/ ；文档 https://docs.openwebgal.com/ |
| Ren'Py | 🟢 参考引擎 | 主体 MIT，部分 LGPL（分发须满足 LGPL） | https://www.renpy.org/doc/html/license.html | Python 栈，非 Web 原生，仅作参考 |
| Live2D Cubism SDK for Web | 🟢 专有 SDK | Proprietary Core + Open Software 双协议；发布授权按主体规模区分 | https://www.live2d.com/en/sdk/download/web/ | 概述 https://www.live2d.com/en/sdk/about/ ；发布许可 https://www.live2d.com/sdk/license/ |
| pixi-live2d-display | 🟢 封装库 | MIT（封装层）；依赖专有 Cubism Core | https://github.com/guansss/pixi-live2d-display | 封装 MIT ≠ 运行时全开源 |
| Spine | 🟢 专有付费编辑器 | 商业付费；见官方购买页 | https://esotericsoftware.com/spine-purchase | 非开源；价格为当日快照 |
| DragonBonesJS | 🟢 骨骼运行时 | MIT（仓库 LICENSE） | https://github.com/DragonBones/DragonBonesJS | 编辑器维护状态待核实 |
| glTF Morph Target 教程 | 🟡 官方教程 | —（Khronos 教程） | https://github.khronos.org/glTF-Tutorials/gltfTutorial/gltfTutorial_017_SimpleMorphTarget.html | 表情变形的标准做法参考 |

### 3.4 依赖和限制

- **Live2D 授权事实（来自官方页面）**
  - SDK 可零初始费用下载并开始开发；在发布使用 SDK 制作的内容时，需签订 SDK 发布许可（出版许诺契约）并支付相应许可费。
  - 个人及小规模事业者免除许可签约与付费（**可扩展应用除外**）；中规模以上主体的特定临时促销用途，经 Live2D 审查可能免除。
  - SDK 内部分为专有软件（Cubism Core、MotionSync Core）与开放软件两部分，分别适用两份协议。
  - **模型 / 素材授权独立于 SDK**：官方协议文本注明部分 Live2D 素材、网络资源、示例素材可能附加额外条款；第三方渠道获得的 `.moc3` 模型与贴图，须逐模型核对其自身授权，不能因 SDK 可下载即视为模型可用。
- **Spine 授权事实（官方购买页，2026-12-07 快照）**：专有付费编辑器，Essential 与 Professional 为命名用户单独授权；年收入超过 50 万美元的企业需企业授权；不属开源方案。
- **DragonBones**：运行时 MIT 可移植；编辑器当前维护活跃度、对新版浏览器 / 引擎的兼容，本次未核实，采用前需二次确认。
- **glTF 路线**：形态目标适合面部表情，骨骼蒙皮适合身体动作；需要 WebGL 渲染管线与模型制作 / 导出流程；当前契约仅提供 Three.js，3D 模型须程序化或内联原创。
- **WebGAL 义务**：MPL-2.0 为文件级 copyleft；对 MPL 覆盖文件的修改须按条款开放，项目自有剧情 / 美术资产版权归作者；发布作品须保留 WebGAL 版权声明。
- **Ren'Py 义务**：混合 MIT/LGPL；若分发 Ren'Py 产物，须按其许可证文档满足 LGPL 分发义务（保留许可文本、可获取对应依赖等）。

### 3.5 可落地为哪些子技能

| 子技能 | 落地形态 | 当前 lab 适用 |
|---|---|---|
| `sprite-differential-matrix` | 差分矩阵表 + 命名 / 引用校验脚本，检查悬空引用与缺失差分 | 适用（以 SVG/Canvas 分层实现） |
| `vn-script-outline` | 分镜脚本结构模板（场景 / 台词 / 说话人 / 立绘 / 差分 / 音效位） | 适用 |
| `dialogue-state-machine` | 台词推进、立绘 / 差分切换、分支选择的前端状态机模板 | 适用 |
| `live2d-license-check` | 接入前的授权核对清单（SDK 协议、模型授权、主体规模、可扩展应用排除项） | 暂不适用，留作后续项目检查单 |
| `skeletal-anim-pipeline` | DragonBones 导出 JSON → Web 运行时接线模板 | 暂不适用，留作后续 |
| `gltf-character-setup` | glTF 蒙皮 / 形态目标加载与表情权重控制模板 | 暂不适用，留作后续 |
| `comic-panel-layout` | 分格网格 + 气泡绑定 + 阅读顺序模板 | 适用（纯 DOM/CSS） |

### 3.6 正反案例

**正面（有工程 / 规范证据）**
- WebGAL 提供脚本 + 可视化编辑器 + 可导出 Web 包，是 Web 端 VN 流程的可执行参考；官方站点列有使用其制作的公开作品。
- Khronos 官方 morph target 教程给出了面部表情用形态目标实现的标准路径与示例结构。
- DragonBones 提供多语言运行时（JS/C#/C++/AS），JSON 数据格式便于跨引擎接线。

**反面（对应失败模式）**
- 把 MIT 封装库（如 `pixi-live2d-display`）误判为整套开源运行时，忽略其依赖的专有 Core。
- 直接搬运商店 / 社群渠道的 Live2D 模型或立绘素材，未核对模型自身授权。
- 差分图层无统一命名，切换表情时引擎找不到对应部件，出现错位或空帧。
- 漫画分格用绝对定位脱离文档流，窄屏下气泡与画面错位、阅读顺序混乱。

### 3.7 可量化验收标准

- 差分矩阵覆盖率：设定表中每个"表情 × 服装 × 姿势"组合均有资源引用或明确登记的省略项；无悬空引用。
- 接线完整性：每条台词均绑定说话人、立绘 / 差分状态、背景；分支选择有稳定测试锚点（对应契约 `story-next`、`story-choice-a/b`、`story-expression`、`story-dialogue`）。
- 授权留痕：凡引入外部引擎 / 模型 / 骨骼方案，逐条记录 SDK 协议版本、模型授权来源、主体规模判断、审查 / 付费状态；当前 lab 产物中外部资产数为 0。
- 排版校验：分镜面板在双视口下气泡不溢出、不与立绘主体重叠到不可读；阅读顺序与 DOM 顺序一致。
- 资源释放：立绘 / 背景图集在路由离开后释放引用，不留内存泄漏。

### 3.8 失败模式

- **授权误判**：三类常见混淆——SDK 可免费开发 ≠ 模型可免费使用；封装层 MIT ≠ 运行时全栈开源；个人 / 小规模豁免 ≠ 所有主体豁免（可扩展应用除外）。
- **方案绑定过早**：未评估授权与管线成本就锁定 Live2D，后续受模型制作与发布许可制约。
- **差分管理失控**：图层命名随意、差分无矩阵登记，角色一多就无法维护。
- **叙事节奏无技术约束**：分格 / 停顿全凭手感，缺少分镜脚本与可追溯结构，迭代时无法定位问题镜。
- **重资源未懒加载**：立绘图集 / 模型一次性载入，首屏与切换卡顿。
- **非 Web 引擎直接移植**：把 Ren'Py 脚本或桌面引擎资产直接搬到浏览器，忽略运行时差异。

---

## 四、方向三：音频设计（声画同步 · 授权管理）

### 4.1 推荐技术栈及理由

**底层规范（🟡 标准）**
- **Web Audio API**：W3C 规范，提供音频路由图、参数调度、采样级时间控制；适合音效、氛围、交互式音乐。
  - 规范：https://webaudio.github.io/web-audio-api/
  - MDN 入口：https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API

**播放封装（🟢 开源库）**
- **Howler.js**（MIT）：现代 Web 音频库，默认 Web Audio API，回退 HTML5 Audio；支持播放 / 暂停 / 定位 / 淡入淡出 / 循环与 audio sprite（音效雪碧图）。
  - 仓库：https://github.com/goldfire/howler.js
- **Tone.js**（MIT，npm 元数据标注）：面向浏览器交互音乐的 Web Audio 框架，提供全局 transport、事件调度、预建合成器与效果器。
  - 官网：https://tonejs.github.io/
  - 仓库：https://github.com/Tonejs/Tone.js

**同步模型（🟡 规范 + 🟢 调度模式）**
- **双时钟模型**：音频时钟（`AudioContext.currentTime`）与系统 / 表演时钟（`performance.now()` / `Date.now()`）不同源；音频事件调度必须基于音频时钟，画面对齐通过时钟映射完成。
  - `currentTime` 规范与行为：https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/currentTime
- **前瞻调度器（lookahead scheduler）**：定时器提前检查下一时间段内需要触发的音符 / 音效，推入队列并按 `currentTime` 精确调度；MDN 高级技术篇给出了简化实现，方法源自 Chris Wilson《A Tale of Two Clocks》(2013)。
  - MDN Advanced techniques：https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Advanced_techniques
  - 文章（web.dev 规范镜像）：https://web.dev/articles/audio-scheduling ；国内镜像 https://web.developers.google.cn/articles/audio-scheduling
- **跨时钟对齐**：`AudioContext.getOutputTimestamp()` 返回 `contextTime`（音频时钟）与 `performanceTime`（`performance.now()` 时钟）的估计映射，用于声画对齐。
  - MDN：https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/getOutputTimestamp
- **媒体元素同步**：`<audio>` / `<video>` 的 `currentTime` 为媒体播放位置；与音频时钟对齐时需通过时间映射，不能直接相减比较。

**授权管理（🟡 许可证标准 + 🟢 台账工程）**
- 素材台账逐件记录：来源 URL、作者、许可证（SPDX 标识符或 CC 协议）、署名义务、是否 NC、修改 / 衍生情况、入库日期。
- 许可证标识采用 SPDX 短标识符；CC 协议以官方 deed / 法律文本为准。
  - SPDX License List：https://spdx.org/licenses/
  - SPDX IDs 用法：https://spdx.dev/ids/

### 4.2 最小可复用工作流

1. 音频清单：BGM、SE（音效）、语音、氛围层，逐项标注时长、触发场景与循环需求。
2. 授权分级入库：CC0 / CC BY / CC BY-NC / 自购授权 / 自研；逐件登记台账字段。
3. 解码与打包：短音效合为 audio sprite；长音频按需懒加载；记录编码格式与采样率。
4. 上下文启动：在用户手势内创建或 `resume()` `AudioContext`；首屏不自动发声。
5. 调度队列：前瞻调度器基于 `currentTime` 排队触发；画面事件通过 `getOutputTimestamp` 映射对齐。
6. 校验：测量声画偏差；检查自动播放拦截告警；导出署名页（CC BY 义务）。
7. 当前 lab 约束：声音由主 shell Web Audio 程序化生成，不引入外部音频文件；台账流程为后续项目预留。

### 4.3 资源 URL 与许可证

| 资源 | 形态 | 许可证 / 授权 | URL | 备注 |
|---|---|---|---|---|
| Web Audio API 规范 | 🟡 标准 | —（W3C 规范） | https://webaudio.github.io/web-audio-api/ | 节点、参数调度、时钟定义 |
| MDN Web Audio API | 🟡 文档 | — | https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API | 概念与接口入口 |
| Howler.js | 🟢 播放库 | MIT（仓库 LICENSE） | https://github.com/goldfire/howler.js | Web Audio 默认，HTML5 Audio 回退；audio sprite |
| Tone.js | 🟢 音乐框架 | MIT（npm 元数据；仓库 https://github.com/Tonejs/Tone.js ） | https://tonejs.github.io/ | transport / 调度 / 合成器 / 效果器 |
| MDN Advanced techniques | 🟡 教程/示例 | — | https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Advanced_techniques | 前瞻调度器简化实现 |
| getOutputTimestamp | 🟡 文档 | — | https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/getOutputTimestamp | 音频时钟 ↔ 表演时钟映射 |
| MDN Web Audio 最佳实践 | 🟡 文档 | — | https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices | 自动播放策略与手势 resume |
| Autoplay 指南 | 🟡 文档 | — | https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay | Permissions-Policy `autoplay` |
| MDN webaudio-examples | 🟢 示例工程 | 随文档示例 | https://mdn.github.io/webaudio-examples/ | output-timestamp、step sequencer 等可运行示例 |
| CC0 1.0 Universal | 🟡 公共领域 dedication | CC0 1.0 | https://creativecommons.org/publicdomain/zero/1.0/ | 可商用，无署名义务（不影响商标 / 形象权等，不提供担保） |
| CC BY 4.0 | 🟡 许可证 | CC BY 4.0 | https://creativecommons.org/licenses/by/4.0/deed.en | 可商用 / 改编，须署名 + 链接许可 + 注明修改 |
| Freesound | 🟡 素材源规则 | 站内三档：CC0 / CC BY / CC BY-NC | https://freesound.org/help/faq/ | NC 档不可用于商业作品 |
| Kenney | 🟢 素材源 | 素材包页标注 CC0 1.0 Universal；以具体包页为准 | https://kenney.nl/ | 当前 lab 不引入外部音频 |
| OpenGameArt | 🟢 素材源 | 逐件标注许可证，下载前逐件核对 | https://opengameart.org/ | 许可证集合未在本次逐条核实 |
| SPDX License List | 🟡 标识标准 | — | https://spdx.org/licenses/ | 标准化短标识符与规范 URL |

### 4.4 依赖和限制

- **自动播放策略（事实，来自 MDN）**：浏览器限制自动发声；在用户手势（通常为 click）内创建的 context 自动进入 `running`；手势外创建的 context 为 `suspended`，须在用户交互后调用 `resume()` 启动。服务端可用 `Permissions-Policy` 的 `autoplay` 指令控制 iframe 域内自动播放。
- **时钟不同源（事实，来自规范 / MDN）**：`currentTime` 是音频渲染时钟，与 `Date.now()` / `performance.now()` 的系统时钟不同源；context 挂起时停止前进；其推进粒度为一个 render quantum（128 采样帧，44.1kHz 约 2.9ms，48kHz 约 2.7ms）。禁止用系统时钟直接推算音频触发时刻。
- **授权条款边界（事实，来自 CC 官方文本与 Freesound FAQ）**
  - CC0：权利人在法律允许范围内放弃版权及邻接权，可复制 / 修改 / 发行 / 表演甚至商用，无需请求许可；但不影响他人持有的专利、商标、形象权 / 隐私权；不提供担保；使用时不得暗示权利人背书。
  - CC BY：允许商用与改编，条件为适当署名、提供许可链接、注明修改；不得施加许可未允许的额外限制。
  - CC BY-NC：须署名，且作品不得用于营利目的；商业项目中不得使用 NC 素材。
- **编码与平台差异**：浏览器支持的音频编码不一；移动端输出延迟、采样率与喇叭频响有差异；跨端需实测。
- **库不含素材**：Howler.js、Tone.js 为代码库，不附带任何音乐 / 音效素材；素材授权须单独解决。
- **台账可追溯**：素材入库时记录条款，发布时导出对应署名清单；后续版本替换素材需同步更新台账。

### 4.5 可落地为哪些子技能

| 子技能 | 落地形态 | 当前 lab 适用 |
|---|---|---|
| `audio-manifest-schema` | 素材台账字段定义（来源 / 作者 / 许可证 / NC 标记 / 署名义务 / 修改记录） | 适用（内部记录结构） |
| `audio-sprite-packer` | 短音效合并 sprite 与时间点清单模板 | 后续项目适用；lab 内为程序化生成 |
| `two-clock-scheduler` | 前瞻调度器模板（音频时钟排队 + 定时器检查） | 适用（shell Web Audio） |
| `av-sync-checker` | 基于 `getOutputTimestamp` 的声画偏差测量与记录脚本 | 适用 |
| `autoplay-gesture-bootstrap` | 手势内创建 / resume context 的启动模板与降级提示 | 适用 |
| `attribution-export` | 按台账生成署名页 / 致谢清单（CC BY 义务） | 后续项目适用 |
| `license-audit-cli` | 扫描包内音频文件，对照台账检查缺失授权与 NC 误入 | 后续项目适用 |

### 4.6 正反案例

**正面（有规范 / 示例证据）**
- MDN 高级技术篇与 webaudio-examples 提供可运行的调度器、时间戳示例；`output-timestamp` 示例可直接用于跨时钟对齐验证。
- Howler.js 的 sprite 机制适合批量短音效管理；Tone.js 的 transport 适合需要节拍 / 段落调度的交互音乐。
- SPDX 短标识符可让许可证信息机器可读，便于构建期校验。

**反面（对应失败模式）**
- 用 `setTimeout` / `Date.now()` 驱动节拍与音效触发，主线程抖动后音画逐渐漂移。
- 将 CC BY-NC 素材打入商业发布包，违反非商业条款。
- 首屏自动创建 context 未做手势 resume，导致全程静音且无报错提示。
- 素材只记"免费 / 可商用"，未记录具体许可证与署名义务，发布时无法出具署名清单。

### 4.7 可量化验收标准

- 同步偏差：以 `getOutputTimestamp` 映射为基准测量声画事件偏差；阈值按场景设定（节拍 / 配音类场景需逐镜记录实测偏差值），偏差超阈值的事件须可定位到调度条目。
- 台账完整率：入库音频 100% 具备来源、作者、许可证、NC 标记、署名义务字段；缺字段条目数为 0。
- 授权红线：商业包内 CC BY-NC 素材数为 0；CC BY 素材均有对应署名条目。
- 自动播放：无手势状态下 context 保持 `suspended`；交互后成功 `running`；控制台无自动播放拦截未处理告警。
- 性能与体积：音效 sprite / 懒加载策略明确；音频资源不阻塞首屏交互；rAF 与调度定时器在离开视图后停止。
- 可访问性：提供明确静音开关；音量控制不只依赖系统音量；状态有文本反馈。

### 4.8 失败模式

- **时钟混用**：音频触发用系统时钟、画面用音频时钟，长期运行后漂移累积。
- **调度抖动**：调度逻辑集中在主线程 rAF，长任务阻塞导致节拍不齐；缺少前瞻队列缓冲。
- **资源阻塞**：音频全量预加载，首屏等待解码；移动端内存与带宽压力大。
- **授权丢失**：素材条款只在入库时口头确认，版本迭代后无人复核；署名清单未随产物发布。
- **编码不兼容**：只提供单一格式，部分浏览器 / 设备无法解码。
- **上下文状态遗漏**：`suspended` / `closed` 状态未处理，切后台再回来音频不恢复。

---

## 五、跨方向：可执行产物 vs 纯提示词 对照

| 领域 | 🟢 可执行（脚本 / 库 / 模板 / 规范） | 🔴 纯提示词（不可直接复用，需二次落地） |
|---|---|---|
| 艺术设计 | Flexbox/Grid 布局规则；设计令牌清单；Three.js/PixiJS 渲染库；Scroll Snap 面板模板；pixijs-skills 技能包 | "高级感配色""氛围感排版""留白要有呼吸感"等风格话术；无代码、无模板 |
| 人物叙事 | WebGAL 引擎与脚本 DSL；Ren'Py 参考引擎；分层差分矩阵与状态机；DragonBonesJS 运行时；glTF 蒙皮 / 形态目标管线；分镜脚本结构模板 | 角色人设描述、表情形容词、"让角色更生动"的演绎要求；未落地为图层 / 差分 / 台词结构 |
| 音频 | Web Audio 规范；Howler/Tone 库；双时钟前瞻调度器；audio sprite；素材台账与 SPDX 标识；署名导出模板 | "配乐要煽情""音效要清脆"等情绪描述；未落地为触发点位、时长与资源条目 |

> 判定原则：只有能被安装运行、被脚本校验、或对应到规范条款的内容，才计入可复用资产；风格与情绪描述必须先转化为令牌、图层、脚本条目或调度事件，才可进入技能库。

## 六、与项目契约的衔接说明

1. 当前 lab 单页产物只内联 GSAP 3.13.0 与 Three.js 0.160.1；本报告列出的 PixiJS、WebGAL、Howler、Tone、DragonBones、Live2D SDK 均**不进入当前 lab 构建**，仅作为后续项目与自有技能库的备选。
2. 当前 lab 的人物 / 背景 / 声音必须为模块内原创 SVG、CSS、Canvas、程序化 3D 或 shell 内 Web Audio 程序化生成；外部素材库（CC0 包、Freesound、Kenney、OpenGameArt）的授权结论不适用于本次产物。
3. 子技能分两类标注了适用性：可在当前 lab 落地的（布局 / 令牌 / 差分状态机 / 调度器 / 台账结构），与需外部资产或授权流程的（外部引擎接入、模型 / 骨骼管线、素材署名导出）。

## 七、调研边界与未决项

1. **许可证时效**：所有许可证、价格与授权门槛为 2026-12-07 当日快照；上游变更（尤其 Live2D 条款、Spine 价格、仓库 LICENSE 更换）需在采用前重新核对。
2. **未核实项**：DragonBones 编辑器当前维护活跃度与新版兼容性未在本次调研中确认；OpenGameArt 站内允许的许可证集合未逐条核实，下载前须逐件查看素材标注。
3. **未覆盖方向**：本报告未展开 WebGL 着色器艺术、WebXR、p5.js / 生成艺术工具链；音频方向未覆盖语音识别 / 语音合成（TTS/ASR）的授权与合规。
4. **法律边界**：本报告为工程调研，不构成法律意见；商用前的许可证合规（尤其专有 SDK 发布授权、CC 条款适用范围）应结合具体作品与司法辖区确认。
5. **方法限制**：仓库元数据（stars、推送时间等）未纳入结论；结论以规范文本、官方文档与仓库内 LICENSE / 包元数据为准，未做安装执行与联网交易。

## 附录：一手证据索引

**规范与标准**
- Web Audio API 1.1 规范：https://webaudio.github.io/web-audio-api/
- CSS Scroll Snap Module Level 1（CSSWG）：https://drafts.csswg.org/css-scroll-snap-1/
- SPDX License List：https://spdx.org/licenses/ ；SPDX IDs：https://spdx.dev/ids/
- SIL OFL 1.1 官方文本：https://openfontlicense.org/open-font-license-official-text/

**官方文档 / 教程**
- MDN CSS Guides：https://developer.mozilla.org/en-US/docs/Web/CSS/Guides
- MDN CSS 布局入门（中文）：https://developer.mozilla.org/zh-CN/docs/Learn_web_development/Core/CSS_layout/Introduction
- MDN Scroll Snap 基础概念：https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll_snap/Basic_concepts
- MDN `BaseAudioContext.currentTime`：https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/currentTime
- MDN Web Audio 高级技术（调度）：https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Advanced_techniques
- MDN `getOutputTimestamp()`：https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/getOutputTimestamp
- MDN Web Audio 最佳实践：https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices
- MDN 自动播放指南：https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay
- MDN webaudio-examples：https://mdn.github.io/webaudio-examples/
- Khronos glTF Morph Target 教程：https://github.khronos.org/glTF-Tutorials/gltfTutorial/gltfTutorial_017_SimpleMorphTarget.html
- Chris Wilson, A Tale of Two Clocks：https://web.dev/articles/audio-scheduling （镜像 https://web.developers.google.cn/articles/audio-scheduling ）

**开源仓库 / 库**
- Three.js（MIT）：https://github.com/mrdoob/three.js
- PixiJS（MIT）：https://github.com/pixijs/pixijs
- pixijs-skills（MIT）：https://github.com/pixijs/pixijs-skills
- WebGAL（MPL-2.0）：https://github.com/OpenWebGAL/WebGAL ；官网 https://www.openwebgal.com/en/ ；文档 https://docs.openwebgal.com/
- Ren'Py 许可证（主体 MIT，部分 LGPL）：https://www.renpy.org/doc/html/license.html
- pixi-live2d-display（MIT 封装层）：https://github.com/guansss/pixi-live2d-display
- DragonBonesJS（MIT 运行时）：https://github.com/DragonBones/DragonBonesJS
- Howler.js（MIT）：https://github.com/goldfire/howler.js
- Tone.js（MIT）：https://github.com/Tonejs/Tone.js ；官网 https://tonejs.github.io/

**专有 / 授权官方页面**
- Live2D Cubism SDK for Web 下载与协议：https://www.live2d.com/en/sdk/download/web/
- Live2D SDK 概述与许可条款：https://www.live2d.com/en/sdk/about/
- Live2D SDK 发布许可：https://www.live2d.com/sdk/license/
- Spine 购买与授权：https://esotericsoftware.com/spine-purchase

**素材授权来源**
- CC0 1.0 Universal：https://creativecommons.org/publicdomain/zero/1.0/
- CC BY 4.0：https://creativecommons.org/licenses/by/4.0/deed.en
- Freesound 许可 FAQ：https://freesound.org/help/faq/
- Kenney：https://kenney.nl/
- OpenGameArt：https://opengameart.org/
