# 上游仓库与许可证独立审计报告（01-upstream-audit）

- 审计日期：2026-12-07（UTC+8，访问日期统一记为 2026-12-07）
- 审计范围：任务指定的 5 个上游仓库逐一核实存在性、结构、README、LICENSE、代表性 SKILL.md 与脚本；另补不超过 5 个与沉浸式 Web 开发相关的高质量开源资源。
- 审计方法：通过 GitHub 公开仓库数据与仓库内文件直读核对；元数据（stars、forks、创建/推送时间）为 2026-12-07 当日检索快照，许可证状态以仓库内实际文件为准，未读到许可证原文即明确标注“不明/缺失”，不做推测。
- 项目约束背景（来自 `research/module-contract.md`）：最终产物为单个 `index.html`，仅内联加载 GSAP 3.13.0 与 Three.js 0.160.1，禁止外链图片/字体/模型/音频、禁止网络提交与凭证读取。本报告的“是否值得安装”判断以此约束为前提。

## 术语与分类口径

| 类型 | 定义 |
|---|---|
| Agent Skill | 标准技能包：目录化的 `SKILL.md`（frontmatter + 工作流/约束/配方），可附带 REFERENCES、模板、示例与辅助脚本，供编码 Agent 按触发条件加载。 |
| 提示词（Prompt） | 纯文本指令/设计原则/文案框架，不含可执行能力，只能作为上下文参考。 |
| 插件（Plugin） | 带清单文件（如 `.codex-plugin/plugin.json`、`plugin.json`、`marketplace.json`）、可被特定 Agent/平台安装，可能内含 skills、MCP server、命令、钩子、资源。 |
| 代码示例（Code sample） | 演示用片段、最小 demo 工程，不是可安装的技能或插件。 |

---

## 一、结论速览

| # | 仓库 URL | 是否存在 | 形态 | 许可证状态 | 沉浸式 Web 相关度 | 处置档位 |
|---|---|---|---|---|---|---|
| 1 | https://github.com/MengTo/Skills | 存在（公开、未归档） | Agent Skill 集合（274 个技能，Markdown + demo HTML + 可选脚本） | MIT，根目录 `LICENSE` | 高（3D/WebGL/动效/滚动叙事） | 部分可直接复用，部分需改编，媒体类排除 |
| 2 | https://github.com/MiniMax-AI/skills | 存在（公开、未归档） | 多平台 Agent Skill 打包 + 1 个插件；含平台清单目录 | MIT，根目录 `LICENSE`；借用部分另附 Apache-2.0 文本 | 中（shader-dev 高相关；frontend-dev 部分相关） | shader-dev 需改编；多模态生成类排除 |
| 3 | https://github.com/greensock/gsap-skills | 存在（公开、未归档） | 官方 Agent Skill 集合（8 个技能 + 索引 + 示例工程） | MIT，根目录 `LICENSE`；技能 frontmatter 标注 MIT | 高（动画/ScrollTrigger/React/性能） | 可直接复用 |
| 4 | https://github.com/anthropics/skills | 存在（公开、未归档） | Agent Skill 示例库 + 规范 + 模板 | **根目录无 LICENSE 文件**；README 声明 Apache 2.0，抽查子目录 `LICENSE.txt` 为 Apache-2.0；逐技能为准 | 中（设计/生成艺术相关） | 需改编；文档类排除 |
| 5 | https://github.com/openai/plugins | 存在（公开、未归档） | Codex 插件示例集合（62 个本地插件目录，另 3 个远程 git 源登记于市场清单） | **根目录无 LICENSE 文件**；仅 3 个插件自带 LICENSE；其余以 manifest `license` 字段为准，混合 MIT / 第三方条款 / 未标注 | 低-中（仅 game-studio、build-web-apps、hyperframes 部分相关） | 整体排除；个别 skill 文本可参考 |

> 说明：任务给出的 5 个地址在 2026-12-07 均未出现“仓库不存在”的情况；未发现公开的官方迁移公告，但补充资源中实测到一处旧地址 404（见第四节 Lenis 条目）。

---

## 二、逐仓库详审

### 2.1 MengTo/Skills

- 仓库地址：https://github.com/MengTo/Skills
- 存在性：存在，公开，未归档；默认分支 `main`。检索快照（2026-12-07）：约 9,567 stars、1,095 forks，创建于 2026-02-03，最近推送 2026-12-07。
- README：https://github.com/MengTo/Skills/blob/main/README.md
- 许可证：**MIT License**，原文位置 https://github.com/MengTo/Skills/blob/main/LICENSE ，版权行 `Copyright (c) 2026 Meng To`。
- 形态分类：**Agent Skill 集合**。目录契约 `agent-skills/<category>/<skill-name>/`，必备 `SKILL.md`，可选 `REFERENCES.md` / `ARTICLE.md` / `assets/` / `scripts/` / `demo/`（`demo/index.html` + `demo/PROMPT.md`）。README 自述快照含 274 个技能，分 12 类（3d、codex、game-combat、game-development、illustration、mac-development、media、procedural-film、ui、video-editing、web-design、workflow）。
- 平台绑定：低。格式为纯 Markdown 文件夹契约，README 明确面向 Codex、Claude Code、Cursor 及“其他 Agent”，不依赖特定平台私有清单；仅少数技能分支绑定 macOS（Instruments/MetricKit 性能分析、SwiftUI WKWebView 宿主）。
- 代表性已读证据：
  - 技能 `agent-skills/web-design/threejs/SKILL.md`（https://github.com/MengTo/Skills/blob/main/agent-skills/web-design/threejs/SKILL.md ）：Three.js 场景/相机/渲染器心智模型、加载器与控件、SPA 资源释放清单、最小可运行旋转立方体代码、`prefers-reduced-motion` 要求；技能本体不调用任何付费服务。
  - 维护脚本 `scripts/validate-skill-demos.mjs`（https://github.com/MengTo/Skills/blob/main/scripts/validate-skill-demos.mjs ）：仅使用 Node 内置模块（`node:child_process`、`node:fs`、`node:path`、`node:vm`），本地校验 demo 自包含性、隐私绝对路径、邮箱引用、资源目录逃逸、内联 JS 语法；无网络请求、无三方 npm 依赖。
- 外部付费/账号依赖（按 README 与技能索引归纳）：
  - 沉浸式 Web 技术类（Three.js、GSAP、Matter.js、Cobe、Vanta、Unicorn Studio、shader 光标轨迹等）依赖公开 Web 技术与公开 npm/CDN 包，无强制付费账号。
  - 媒体/视频/数字人类类技能明确绑定外部 SaaS：HeyGen 数字人与克隆音色、ElevenLabs TTS、RunPod 租 GPU、Seedream/Seedance 生成、Fil 发布链、Aura/Unsplash 素材、Tripo 模型、Higgsfield、Sync Lipsync 等；这类技能离开对应付费账号不可用。
- 供应链/脚本风险：已抽查的校验脚本为本地只读/本地校验，风险低；其余 `scripts/`（demo 回填、截图画廊、Neuform 同步等 `.mjs`）未逐行审计，安装前应单独过一遍。demo HTML 被校验规则要求自包含、不得引用远程 URL。
- 移植难度：低。技能为 Markdown 工作流 + 片段代码，可整目录拷贝后按自有 frontmatter 契约微调；demo 为独立 HTML。
- 是否值得直接安装：**分档处理**。纯 Web/3D/动效类技能可纳入自有技能库；媒体生成、视频发布、数字人类类不纳入；macOS 原生类与本项目无关。

### 2.2 MiniMax-AI/skills

- 仓库地址：https://github.com/MiniMax-AI/skills
- 存在性：存在，公开，未归档；默认分支 `main`。检索快照（2026-12-07）：约 13,974 stars、1,213 forks，创建于 2026-03-17，最近推送 2026-11-10。
- README：https://github.com/MiniMax-AI/skills/blob/main/README.md （中文版 `README_zh.md`）
- 许可证：**MIT License**，原文位置 https://github.com/MiniMax-AI/skills/blob/main/LICENSE ，版权行 `Copyright (c) 2026 MiniMax`。另存 `LICENSES/Apache-2.0.txt`（https://github.com/MiniMax-AI/skills/blob/main/LICENSES/Apache-2.0.txt ），为借用 Anthropic 部分的 Apache-2.0 文本；`CREDITS.md`（https://github.com/MiniMax-AI/skills/blob/main/CREDITS.md ）列明衍生来源：taste-skill（Leonxlnx）、anthropic canvas-design / algorithmic-art（Apache-2.0）、expo/skills（MIT）、flutter-expert（MIT）。
- 形态分类：**多平台 Agent Skill 打包 + 插件**。`skills/` 下 17 个技能目录；`plugins/pptx-plugin/` 为插件；仓库根含 `.claude-plugin/`、`.codex/`、`.cursor-plugin/`、`.opencode/`、`.claude/` 等平台清单与安装说明。
- 平台绑定：中。安装方式与各 CLI 绑定（`claude plugin marketplace add`、Cursor 克隆目录、Codex/OpenCode 软链）；技能 Markdown 本身可移植。
- 代表性已读证据：
  - `skills/shader-dev/SKILL.md`（https://github.com/MiniMax-AI/skills/blob/main/skills/shader-dev/SKILL.md ）：36 个 GLSL 技术（ray marching、SDF、流体、粒子、体积云、后处理、WebGL2 适配规则等），ShaderToy 兼容并给出 WebGL2 着色器改造清单与性能预算；frontmatter 标注 `license: MIT`；不依赖付费 API。配套 `techniques/` 与 `reference/` 双层文档。
  - `skills/frontend-dev/SKILL.md`（https://github.com/MiniMax-AI/skills/blob/main/skills/frontend-dev/SKILL.md ）：设计-动效-文案-生成艺术五段式工作流；动效部分选型矩阵覆盖 Framer Motion、GSAP+ScrollTrigger、Lottie、Three.js/R3F、CSS 滚动驱动；但其“资产生成”阶段强制调用 `scripts/minimax_tts.py / minimax_music.py / minimax_video.py / minimax_image.py`。
  - 脚本 `skills/frontend-dev/scripts/minimax_image.py`（https://github.com/MiniMax-AI/skills/blob/main/skills/frontend-dev/scripts/minimax_image.py ）：读取环境变量 `MINIMAX_API_KEY`、`MINIMAX_API_BASE`，用 `requests` 调用 MiniMax 云端图像/编辑接口，超时 600s；密钥不落盘，走环境变量，但离开 MiniMax 账号与计费额度即不可用。
- 外部付费/账号依赖：TTS、音乐、视频、图像、语音/视频/图像理解（vision-analysis）、多模态工具包等技能均以 MiniMax 云端 API 为前置条件；文档生成类（pdf/pptx/xlsx/docx）依赖本地 Python/.NET 工具链，与沉浸式 Web 无关。
- 供应链/脚本风险：已读 Python 脚本为标准 CLI + `requests`，无混淆/无隐藏外联；但属于“带凭证调用外部服务”的脚本，按项目契约（禁网络提交、禁凭证读取）不得进入本地技能库。
- 移植难度：shader-dev 移植难度低（纯 Markdown + GLSL 模板，去掉平台调用即可）；frontend-dev 的动效选型与性能规则可抽取，资产生成部分需整段剔除。
- 是否值得直接安装：**否（整包）**。`shader-dev` 可作为 GLSL/Shader 参考改编；`frontend-dev` 仅动效与无障碍规则可参考；其余多模态与文档类排除。

### 2.3 greensock/gsap-skills

- 仓库地址：https://github.com/greensock/gsap-skills
- 存在性：存在，公开，未归档；默认分支 `main`。检索快照（2026-12-07）：约 19,642 stars、1,283 forks，创建于 2026-03-04，最近推送 2026-07-29。
- README：https://github.com/greensock/gsap-skills/blob/main/README.md
- 许可证：**MIT License**，原文位置 https://github.com/greensock/gsap-skills/blob/main/LICENSE ，版权行 `Copyright (c) 2026 GreenSock`；各技能 frontmatter 标注 `license: MIT`。
- 形态分类：**官方 Agent Skill 集合**。`skills/` 下 8 个技能：`gsap-core`、`gsap-timeline`、`gsap-scrolltrigger`、`gsap-plugins`、`gsap-utils`、`gsap-react`、`gsap-performance`、`gsap-frameworks`；另含 `skills/llms.txt` 技能索引（https://github.com/greensock/gsap-skills/blob/main/skills/llms.txt ）与 `examples/`（vanilla / React / Vue / Nuxt 最小示例）。
- 平台绑定：低。Agent Skills 标准格式，README 支持 `npx skills add`、Claude Code marketplace、Cursor 远程规则、OpenCode/Codex/Antigravity/Pi 目录拷贝；技能文本不依赖特定平台私有能力。
- 代表性已读证据：
  - `skills/gsap-scrolltrigger/SKILL.md`（https://github.com/greensock/gsap-skills/blob/main/skills/gsap-scrolltrigger/SKILL.md ）：触发/起止位置、scrub、pin、batch、scrollerProxy、横向滚动 `containerAnimation`、刷新与清理、Do/Don't 清单；代码面向公开 npm `gsap` 包。
  - README 与 llms.txt 均说明：GSAP 在 Webflow 收购后全部插件（含原 Club 专属的 SplitText、MorphSVG 等）免费商用，安装走公开 `gsap` npm 包，**无需 `.npmrc`、私有 registry 或认证 token**。
- 外部付费/账号依赖：无。动画本体为公开开源库；技能不含 MCP server、不含远程脚本。
- 供应链/脚本风险：仓库以文档与示例为主，无可执行后端脚本；README 自评级风险 **LOW**（动画库攻击面小）。抽查未见安装后自动执行的钩子。
- 移植难度：低。Markdown 技能 + 框架无关片段，可整目录纳入；React 技能引用 `@gsap/react`，纯 HTML 项目可跳过。
- 是否值得直接安装：**是**。与本项目 GSAP 3.13 动效/滚动叙事模块直接对口，建议整包纳入。

### 2.4 anthropics/skills

- 仓库地址：https://github.com/anthropics/skills
- 存在性：存在，公开，未归档；默认分支 `main`。检索快照（2026-12-07）：约 205,394 stars、24,073 forks，创建于 2025-09-22，最近推送 2026-12-04。
- README：https://github.com/anthropics/skills/blob/main/README.md
- 许可证状态（重点核对）：
  - **仓库根目录未提供统一 LICENSE 文件**：根目录实际条目仅 `.claude-plugin/`、`.gitignore`、`README.md`、`THIRD_PARTY_NOTICES.md`、`skills/`、`spec/`、`template/`；直读根路径 `LICENSE` 返回 404。GitHub 仓库元数据亦未返回许可证字段。
  - README 文字声明：“Many skills in this repo are open source (Apache 2.0)”，并称 docx/pdf/pptx/xlsx 文档技能同为 Apache 2.0。
  - 抽查子目录许可证原文：`skills/frontend-design/LICENSE.txt`（https://github.com/anthropics/skills/blob/main/skills/frontend-design/LICENSE.txt ）、`skills/algorithmic-art/LICENSE.txt`（https://github.com/anthropics/skills/blob/main/skills/algorithmic-art/LICENSE.txt ）、`skills/canvas-design/LICENSE.txt`（https://github.com/anthropics/skills/blob/main/skills/canvas-design/LICENSE.txt ）均为 Apache License 2.0 全文，附录版权行 `Copyright 2026 Anthropic, PBC.`。
  - **结论**：该仓库许可证不能按“整包某一许可证”对待；复用任一技能前必须核对其自身目录的 `LICENSE.txt`；根级许可证文件缺失这一事实本身应在内部记录。
  - 第三方组件通知：`THIRD_PARTY_NOTICES.md`（https://github.com/anthropics/skills/blob/main/THIRD_PARTY_NOTICES.md ）列明 imageio / imageio-ffmpeg（BSD-2-Clause）、**FFmpeg 7.0.2（GPLv3）**、Pillow（MIT-CMU/HPND）及一批 OFL 字体。FFmpeg 为 GPLv3 组件，若再分发捆绑产物需留意 copyleft 约束；本项目不引入这些二进制运行时。
- 形态分类：**Agent Skill 示例库 + 规范 + 模板**。`skills/` 19 个技能目录（含 frontend-design、canvas-design、algorithmic-art、web-artifacts-builder、webapp-testing、docx/pdf/pptx/xlsx、mcp-builder、skill-creator 等）；`spec/agent-skills-spec.md` 为 Agent Skills 规范；`template/SKILL.md` 为起步模板。
- 平台绑定：低（Markdown 契约）；README 给出 Claude Code marketplace 安装方式，技能文本本身可跨 Agent 使用。
- 代表性已读证据：
  - `skills/frontend-design/SKILL.md`（https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md ）：纯设计原则与两阶段流程（先出设计方案再落地），含排版、配色、结构语义、克制与自检清单；无可执行脚本、无付费依赖。
  - `skills/algorithmic-art/` 含 `templates/` 与 Apache-2.0 `LICENSE.txt`，定位 p5.js 生成艺术工作流。
- 外部付费/账号依赖：抽查的设计类技能无付费依赖；文档技能依赖 Python 工具链与二进制（见第三方通知）。
- 供应链/脚本风险：本次未在设计类技能中发现外联脚本；仓库自述技能为“演示与教育用途”，实际行为可能与 Claude 内实现不同，关键场景需自测。
- 移植难度：中低。提示词/原则可抽取改编；规范与模板可作为自有技能书写标准参考。
- 是否值得直接安装：**否（整包）**。设计与生成艺术类技能需按 Apache-2.0 署名义务改编后使用；文档处理类与本项目无关，排除。

### 2.5 openai/plugins

- 仓库地址：https://github.com/openai/plugins
- 存在性：存在，公开，未归档；默认分支 `main`。检索快照（2026-12-07）：约 8,594 stars、1,158 forks，创建于 2026-03-04，最近推送 2026-11-18。
- README：https://github.com/openai/plugins/blob/main/README.md
- 许可证状态（重点核对）：
  - **仓库根目录未提供 LICENSE 文件**：根目录实际条目仅 `.agents/`、`.github/`、`.gitignore`、`README.md`、`plugins/`；无 LICENSE/COPYING/LICENSE.md。
  - 全仓仅 3 个插件目录自带 LICENSE 文件：`plugins/boltz-api-cli/LICENSE`、`plugins/expo/LICENSE`、`plugins/mixpanel-headless/LICENSE`（GitHub 路径解析结果，2026-12-07）。
  - 其余插件许可证以各自 `.codex-plugin/plugin.json` 的 `license` 字段为准，抽查结果不一致：
    - `plugins/build-web-apps/.codex-plugin/plugin.json`（https://github.com/openai/plugins/blob/main/plugins/build-web-apps/.codex-plugin/plugin.json ）：`"license": "MIT"`。
    - `plugins/game-studio/.codex-plugin/plugin.json`（https://github.com/openai/plugins/blob/main/plugins/game-studio/.codex-plugin/plugin.json ）：`"license": "MIT"`。
    - `plugins/figma/.codex-plugin/plugin.json`（https://github.com/openai/plugins/blob/main/plugins/figma/.codex-plugin/plugin.json ）：`"license": "LicenseRef-Figma-Developer-Terms"`，属第三方开发者条款，**不是 OSI 认可的开源许可证**。
  - **结论**：未在 manifest 标注许可证、目录内也无 LICENSE 的插件，按“默认保留所有权利”对待，不可直接搬运或再分发。整包不建议作为安装来源。
- 形态分类：**Codex 插件示例集合**。`plugins/` 下 62 个本地目录；标准结构含 `.codex-plugin/plugin.json` 清单 + `skills/`，可选 `agents/`、`commands/`、`hooks.json`、`.app.json`、`.mcp.json`、`assets/`；市场清单 `/.agents/plugins/marketplace.json`（https://github.com/openai/plugins/blob/main/.agents/plugins/marketplace.json ）登记本地插件与远程 git 源插件，认证策略分 `ON_INSTALL` / `ON_USE`，部分插件标注 `products: ["CODEX"]`。
- 平台绑定：**高**。清单格式、认证时机、产品标识均围绕 OpenAI Codex；插件大量为第三方 SaaS 集成（Figma、Notion、Stripe、Slack、Shopify、Twilio、Linear、GitHub、Datadog、Sentry、Vercel、Supabase 等），安装需要对应账号与 OAuth 授权。
- 代表性已读证据：
  - `build-web-apps`：6 个技能目录（frontend-app-builder、frontend-testing-debugging、react-best-practices、shadcn-best-practices、stripe-best-practices、supabase-best-practices）。
  - `game-studio`：清单关键词 Phaser、threejs、react-three-fiber、gltf、rapier、webgl；`scripts/` 含 `build_sprite_edit_canvas.py`、`normalize_sprite_strip.py`、`render_sprite_preview_sheet.py`；抽查 `normalize_sprite_strip.py`（https://github.com/openai/plugins/blob/main/plugins/game-studio/scripts/normalize_sprite_strip.py ）仅依赖 Pillow（缺失时提示 `pip install pillow`），本地精灵图切片/居中/导出，无网络行为。
  - `creative-production`：含 `.mcp.json`（`node ./mcp/server.bundle.mjs` 启动本地 MCP server）、`mcp/`、`requirements.txt`（`Pillow>=10.0`）、`scripts/`；属 MCP 后端型插件，供应链面大于纯文档技能。
  - `hyperframes`：技能含 gsap、hyperframes-cli、hyperframes-registry、hyperframes、website-to-hyperframes，其中 CLI/registry 依赖外部工具链，未深入审计。
- 外部付费/账号依赖：第三方集成插件普遍要求 SaaS 账号；Stripe/Shopify/Twilio 等涉及支付或业务凭证。
- 供应链/脚本风险：插件可携带 MCP server bundle、Python 依赖与脚本；在未逐插件审计前，整包安装会引入不明执行面。按项目契约（禁网络提交、禁凭证读取），这类插件不应进入本地环境。
- 移植难度：高。技能文本可摘读，但清单/认证/MCP 结构与 Codex 强耦合；脱离 Codex 后需重写打包层。
- 是否值得直接安装：**否**。仅 `build-web-apps`、`game-studio` 中与前端/浏览器游戏相关的技能文本可作为思路参考；第三方 SaaS 插件与未标许可证插件全部排除。

---

## 三、补充：与沉浸式 Web 开发相关的高质量开源资源（5 个，均已核实）

> 以下为工程依赖库，不是 Agent Skill；列入本表用于后续技能内的技术选型与 API 对照。许可证原文位置均为 2026-12-07 直读核对。

### 3.1 mrdoob/three.js
- 地址：https://github.com/mrdoob/three.js
- 存在性：存在，公开，未归档；默认分支 `dev`。快照（2026-12-07）：约 120,585 stars，主题含 webgl、webgl2、webgpu、webxr、3d、virtual-reality、augmented-reality。
- 许可证：**MIT**，原文位置 https://github.com/mrdoob/three.js/blob/dev/LICENSE ，版权行 `Copyright © 2010-2026 three.js authors`。
- 定位：浏览器 3D 引擎本体（场景/相机/渲染器/材质/加载器/控件），是本项目 3D 场景模块的基础库。
- 备注：项目契约锁定 Three.js 0.160.1 CDN 版本；引入新 API 前需核对该版本是否包含。

### 3.2 pmndrs/react-three-fiber
- 地址：https://github.com/pmndrs/react-three-fiber
- 存在性：存在，公开，未归档；默认分支 `master`。快照（2026-12-07）：约 34,198 stars。
- 许可证：**MIT**，原文位置 https://github.com/pmndrs/react-three-fiber/blob/master/LICENSE ，版权行 `Copyright (c) 2019-2025 Poimandres`。
- 定位：Three.js 的 React 渲染器。本项目为单 HTML 片段、无 React 构建链，**当前不直接引入**；仅在评估 React 技术方案时参考。

### 3.3 pmndrs/drei
- 地址：https://github.com/pmndrs/drei
- 存在性：存在，公开，未归档；默认分支 `master`。快照（2026-12-07）：约 10,243 stars。
- 许可证：**MIT**，原文位置 https://github.com/pmndrs/drei/blob/master/LICENSE ，版权行 `Copyright (c) 2020 react-spring`。
- 定位：R3F 常用辅助组件库（控件、光影、加载器、后处理封装等）。同上，依赖 React 栈，本项目暂不直接使用。

### 3.4 motiondivision/motion
- 地址：https://github.com/motiondivision/motion
- 存在性：存在，公开，未归档；默认分支 `main`。快照（2026-12-07）：约 36,167 stars，定位 React 与 JavaScript 现代动画库（原 Framer Motion 线）。
- 许可证：**MIT**，原文位置 https://github.com/motiondivision/motion/blob/main/LICENSE.md （注意：文件名是 `LICENSE.md`，非 `LICENSE`），版权行 `Copyright (c) 2024 Motion B.V.`。
- 定位：弹簧动画、布局动画、手势交互参考。本项目动效以 GSAP 为主，该库仅作动效模式对照，不进产物。

### 3.5 darkroomengineering/lenis
- 地址：https://github.com/darkroomengineering/lenis
- 存在性：存在，公开，未归档；默认分支 `main`。快照（2026-12-07）：约 17,681 stars，定位平滑滚动（vanilla / React / Vue）。
- 许可证：**MIT**，原文位置 https://github.com/darkroomengineering/lenis/blob/main/LICENSE ，版权行 `Copyright (c) 2024 darkroom.engineering`。
- 迁移记录：旧地址 `https://github.com/studio-freight/lenis` 于 2026-12-07 直读返回 **404 Not Found**（仓库已迁出该命名空间）；引用旧链接会失效，应改用上面的 darkroomengineering 地址。
- 定位：平滑滚动/滚动惯性参考；本项目滚动叙事优先用 GSAP ScrollTrigger，lenis 仅作备选思路。

---

## 四、分类处置表

| 档位 | 仓库 / 条目 | 说明 |
|---|---|---|
| **可直接复用** | greensock/gsap-skills 全 8 个技能 | 官方维护、MIT、无付费依赖、无可执行后端；与项目 GSAP 动效/滚动模块对口。 |
| **可直接复用（技术库依赖）** | three.js（MIT） | 引擎本体，按契约锁定 0.160.1 版本使用。 |
| **需改编** | MengTo/Skills 中 Web/3D/动效类技能（threejs、gsap、滚动/粒子/着色器轨迹等方向） | Markdown 工作流可移植；纳入前按自有 frontmatter 契约改写，并核对 demo 是否自包含。 |
| **需改编** | MiniMax-AI/skills `shader-dev` | GLSL 技术路由 + WebGL2 适配规则可整体借鉴；去掉任何平台调用，仅保留纯技术内容。 |
| **需改编** | anthropics/skills `frontend-design`、`algorithmic-art`、`canvas-design` | 设计原则/生成艺术流程提示词可改编；逐技能核对子目录 LICENSE.txt，保留 Apache-2.0 署名。 |
| **需改编（思路参考）** | openai/plugins `build-web-apps`、`game-studio` 内技能文本 | 前端最佳实践、浏览器游戏流程可摘读；不复制插件清单、MCP 与脚本层。 |
| **仅参考** | MengTo/Skills 设计流程、截图/评分工作流；MiniMax `frontend-dev` 动效选型矩阵与性能/无障碍规则；anthropics `spec/agent-skills-spec.md` 与 `template/SKILL.md` | 作为自有技能书写规范与验收清单的对照，不直接打包。 |
| **排除** | MiniMax 多模态生成类（TTS/音乐/视频/图像/语音理解/数字人周边） | 强制 MiniMax 云端 API 与付费额度，含凭证环境变量，违反项目禁网络/禁凭证约束。 |
| **排除** | openai/plugins 第三方 SaaS 集成插件、未标注许可证插件、MCP 后端型插件（如 creative-production） | 平台耦合高、许可证状态不清、引入不明执行面；不安装、不搬运。 |
| **排除** | anthropics 文档技能（docx/pdf/pptx/xlsx） | 工具链重、与沉浸式 Web 无关；且仓库含 GPLv3 FFmpeg 第三方通知，再分发需谨慎。 |
| **排除** | MengTo 媒体/视频发布/数字人类技能、macOS 原生技能 | 绑定外部付费 SaaS 或特定操作系统，与本项目无关。 |
| **排除（技术库暂不引入）** | react-three-fiber、drei、motion、lenis | 许可证虽宽松，但依赖 React 栈或与既定 GSAP 方案重叠；当前产物不打包，仅留作备选。 |

---

## 五、建议纳入的具体技能路径

### 5.1 优先整包纳入（MIT、无付费依赖）
- greensock/gsap-skills（仓库根：https://github.com/greensock/gsap-skills ）
  - `skills/gsap-core/SKILL.md`
  - `skills/gsap-timeline/SKILL.md`
  - `skills/gsap-scrolltrigger/SKILL.md`
  - `skills/gsap-plugins/SKILL.md`
  - `skills/gsap-utils/SKILL.md`
  - `skills/gsap-react/SKILL.md`（纯 HTML 项目可跳过 React 部分）
  - `skills/gsap-performance/SKILL.md`
  - `skills/gsap-frameworks/SKILL.md`
  - 索引：`skills/llms.txt`

### 5.2 改编后纳入（路径经 README 索引定位，纳入前需二次核对目录存在性）
- MengTo/Skills（https://github.com/MengTo/Skills ）
  - 已直读核实：`agent-skills/web-design/threejs/SKILL.md`
  - README 索引列名、待入库前核对：`agent-skills/web-design/gsap/SKILL.md`、`agent-skills/web-design/matterjs/SKILL.md`、`agent-skills/3d/3d-sky-background/SKILL.md`、`agent-skills/3d/hover-particle-dissolve/SKILL.md`、`agent-skills/web-design/add-shader-cursor-trail/SKILL.md`
- MiniMax-AI/skills（https://github.com/MiniMax-AI/skills ）
  - 已直读核实：`skills/shader-dev/SKILL.md`，配套 `skills/shader-dev/techniques/` 与 `skills/shader-dev/reference/`
- anthropics/skills（https://github.com/anthropics/skills ）
  - 已直读核实：`skills/frontend-design/SKILL.md`；`skills/algorithmic-art/SKILL.md`、`skills/canvas-design/SKILL.md`（三者目录均附带 Apache-2.0 `LICENSE.txt`）

### 5.3 仅作对照，不打包
- 规范与模板：anthropics/skills `spec/agent-skills-spec.md`、`template/SKILL.md`
- 动效/性能规则摘读：MiniMax `skills/frontend-dev/SKILL.md` 第 2 节动效引擎与性能规则（剔除第 3 节资产生成脚本）
- 工程依赖版本基线：three.js（MIT，契约锁定 0.160.1）；GSAP 本体走公开 npm/CDN，无私有源与 token 要求。

---

## 六、审计边界与未决项

1. 本次为抽查式审计：MengTo 274 个技能、MiniMax 17 个技能、openai 62 个本地插件目录未逐文件通读；已读代表性 SKILL.md 与脚本，结论按已读证据给出，未读部分不推定安全或可用。
2. 许可证核对以 2026-12-07 当日仓库状态为准；后续上游变更需重新核对，尤其是 anthropics/skills 与 openai/plugins 两个根级缺 LICENSE 的仓库。
3. openai/plugins 中 manifest 未标注、目录内无 LICENSE 的插件，本报告按“默认保留所有权利”处理；如需使用某一具体插件，应先联系上游或在其仓库内确认许可证。
4. 本次未对任何技能/插件做安装执行、未读取凭证、未发起网络交易；所有判断基于静态阅读与公开元数据。
5. 补充资源仅选 5 个；WebGL 后处理、WebXR、p5.js 等方向未展开，如需第二轮可再补。
