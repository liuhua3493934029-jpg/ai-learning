# 外部资源来源与许可证清单

核实日期：2026-12-07。许可证采用当日快照，实际再发布时应复核；本清单是工程记录，不构成法律意见。

## 1. 指定候选仓库审计

| 仓库 | 存在性/实际内容 | 许可证 | 本任务处置 |
|---|---|---|---|
| https://github.com/MengTo/Skills | 274 个 Agent Skill，含 Web/3D/动效与媒体技能 | MIT，https://github.com/MengTo/Skills/blob/main/LICENSE | 仅参考 Three.js 清理、自包含 demo 和视觉流程；未整包安装，付费媒体技能排除 |
| https://github.com/MiniMax-AI/skills | 多平台技能与打包；部分含云端 API 脚本 | 根 MIT，https://github.com/MiniMax-AI/skills/blob/main/LICENSE ；借用部分另附 Apache-2.0 | 仅参考 shader-dev；需要 MINIMAX_API_KEY 的多模态/付费脚本未安装 |
| https://github.com/greensock/gsap-skills | 官方 8 个 GSAP Agent Skills + 索引/示例 | MIT，https://github.com/greensock/gsap-skills/blob/main/LICENSE | 安装 core/timeline/scrolltrigger/performance 四项，精确固定提交并保留 LICENSE |
| https://github.com/anthropics/skills | Skill 示例、规范和模板 | 根目录无统一 LICENSE；README 称 Apache-2.0，设计子目录有独立 Apache-2.0 `LICENSE.txt` | frontend-design/canvas-design 仅作方法参考；不推定全库同许可，不复制文档生成技能 |
| https://github.com/openai/plugins | Codex 插件集合，含 SaaS/OAuth/MCP | 根目录无统一 LICENSE；插件各自许可不一，部分未标注 | 整体不安装；未明许可、凭证和第三方 SaaS 部分排除 |

## 2. 实际纳入的第三方技能

- 来源：https://github.com/greensock/gsap-skills
- 固定提交：`aed9cfd3277740755f6bfc1155c7aa645403b760`
- 许可：MIT，Copyright 2026 GreenSock。
- 分发位置：`skill-library/gsap-core`、`gsap-timeline`、`gsap-scrolltrigger`、`gsap-performance`；每个目录均保留完整 `LICENSE`。
- 修改：SKILL.md 与上游逐字节一致；仅增加 `agents/doubao.yaml` 中文显示配置，并复制根 LICENSE 到各安装目录。
- 安全边界：这四个技能无可执行脚本、无凭证读取、无自动网络安装、无隐藏后端。

## 2.1 Live2D 角色工作室技能

- 来源：https://github.com/Misakago/langcore-live2d-studio　固定提交 `ec1bff5f851ddcb194d3d09a230516acc41e8ac0`
- 许可：**AGPL-3.0-only**，完整文本见 `library/nb3-live2d-studio/LICENSE-AGPL-3.0.txt`
- 分发位置：`library/nb3-live2d-studio/`（`upstream/` 为原样文档，`implementation/` 为原样引擎与 rig 脚本，`SKILL.md` 为本地适配层）
- 义务：修改后分发、或通过网络向他人提供该部分能力时，须提供完整对应源码并保留许可与来源声明。上游文档绑定 Nano Banana 3 等外部生图模型，本归档不含任何模型凭证或付费额度。

## 3. 运行时依赖与许可（实验通过 CDN 加载，不捆绑二进制）

| 资源 | 实验版本 | 许可与限制 |
|---|---:|---|
| GSAP | 3.13.0 | **Standard “No Charge” 专有许可，不是开源 MIT**。官方原文：https://gsap.com/community/standard-license/ 。商用免费、ScrollTrigger 等原 Club 插件随公共包提供；禁止用于与 Webflow 可视化动画构建器竞争的无代码动画工具。FAQ：https://gsap.com/community/standard-license-faq/ |
| Three.js | 0.160.1 | MIT，https://github.com/mrdoob/three.js/blob/dev/LICENSE 。实验使用全局 WebGLRenderer，不照搬 r187 的 Timer/init/forceWebGL API |
| Playwright | 当前环境 1.61.1 | Apache-2.0，https://github.com/microsoft/playwright 。仅测试工具，未随包捆绑浏览器 |

## 4. 参考但未捆绑的框架/规范

| 资源 | 许可/性质 | 用途 |
|---|---|---|
| https://github.com/pixijs/pixijs 与 https://github.com/pixijs/pixijs-skills | MIT | Canvas/PixiJS 后续升级参考 |
| https://github.com/photonstorm/phaser | MIT | 复杂 2D 游戏备选 |
| https://github.com/liabru/matter-js | MIT | 轻量物理备选 |
| https://rapier.rs/docs/ | Apache-2.0 | 2D/3D 物理备选 |
| https://github.com/OpenWebGAL/WebGAL | MPL-2.0，https://www.openwebgal.com/zh-cn/download/ | Galgame 节点和分支流程参考；修改/发布 MPL 文件须保留声明 |
| https://www.live2d.com/sdk/license/ | 专有 Core + 发布许可，模型授权独立 | 当前未采用；不能把小规模豁免扩成所有用途免费 |
| https://github.com/guansss/pixi-live2d-display | MIT 仅封装层 | 仍需专有 Core，当前未采用 |
| https://github.com/DragonBones/DragonBonesJS | MIT 运行时 | 替代动画参考，编辑器状态采用前再核实 |
| https://esotericsoftware.com/spine-purchase | 付费专有 | 当前未采用 |
| https://github.com/a2aproject/A2A | Apache-2.0 | 多 Agent 协议参考 |
| https://github.com/modelcontextprotocol/modelcontextprotocol | MIT→Apache-2.0 过渡，文档 CC-BY-4.0 | 工具协议参考，采用具体版本时复核 |

## 5. 素材与字体

- 实验画面、SVG 立绘、粒子、建筑、山水和游戏素材均为本任务原创程序化内容，无第三方角色/IP、外部图片、模型或字体。
- 实验声音由 Web Audio 振荡器生成；`immersive-audio/scripts/generate_audio.py` 可生成原创 PCM 原型，记录脚本和 seed。
- 未接入付费生图/生音频 API，未上传私人素材。
- 后续素材必须记录作者、URL、许可证、署名、修改和获取日期。CC0：https://creativecommons.org/publicdomain/zero/1.0/ ；CC BY 4.0：https://creativecommons.org/licenses/by/4.0/deed.en ；Freesound 许可说明：https://freesound.org/help/faq/ 。商业包不得混入 CC BY-NC。
- 字体再分发遵循 SIL OFL 的项目须保留版权和许可：https://openfontlicense.org/open-font-license-official-text/ 。

## 6. 新生成内容

本任务新建的 10 个领域/总控技能（含 v1.1 增加的 Live2D 适配层）、脚本、实验和文档未复制上游可执行脚本。上游概念参考在各技能 `references/sources.md` 逐项标注。本包不替用户指定一个对外开源许可证；用户公开发布时可另行选择，但第三方部分必须继续遵循其原许可证。

完整证据见 `research/01-upstream-audit.md`、`02-art-narrative-audio.md`、`03-motion-3d.md`、`04-game-collab-testing.md`。
