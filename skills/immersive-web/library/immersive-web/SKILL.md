---
name: immersive-web
display_name: "沉浸网站总控"
description: 总调度沉浸式网站、互动叙事、网页游戏、3D/WebGL、电影级转场、移动端互动页面及其多 Agent 开发与验收。用户要求创建、改造、审查或测试高艺术质量前端、沉浸式创意网站、互动故事、第一人称网页场景或网页游戏时使用；根据任务动态加载艺术、动效、3D、游戏、叙事、音频、协作和 QA 子技能，避免一次载入全部知识。
---

# 沉浸网站总控

## 调度流程

1. 明确体验目标、目标设备、交互方式、交付形态、素材授权和不可修改范围。复杂任务先给技术路线与验收口径，不把目标当成既定实现方案。
2. 运行 `python3 scripts/route_task.py "任务描述"` 获取模块建议；按实际任务修正关键词路由结果。
3. 只读取命中模块的 `SKILL.md`，再按模块指引读取 references。永远不要预载全部子技能。
4. 先写艺术方向、模块接口、状态模型、性能预算和验收清单，再实现。正式项目之外建立独立实验目录。
5. 集成后运行浏览器测试；截图、录屏、trace 和性能数据与具体路由/交互步骤对应。代码无错误不等于视觉通过。
6. 记录依赖版本、来源、许可证、已知限制和复测步骤；把实测缺陷回填到相应模块，而非在总控堆积细节。

## 子技能路由

| 任务 | 读取 |
|---|---|
| 视觉语言、排版、素材、反模板化 | `../immersive-art-direction/SKILL.md` |
| 运镜、场景转场、GSAP、滚动动画 | `../cinematic-web-motion/SKILL.md` |
| Three.js、WebGL/WebGPU、第一人称、粒子 | `../immersive-3d-scenes/SKILL.md` |
| 游戏循环、物理、状态机、输入反馈 | `../web-game-foundations/SKILL.md` |
| Galgame、立绘差分、对话、漫画叙事 | `../interactive-narrative/SKILL.md` |
| Live2D、动态立绘、虚拟角色/VTuber、拆件绑骨、面捕驱动、角色工作室页 | `../nb3-live2d-studio/SKILL.md` |
| BGM、环境/交互音、同步、授权 | `../immersive-audio/SKILL.md` |
| 多 Agent 并行、契约、交叉审查 | `../agentic-web-production/SKILL.md` |
| Playwright、录屏、性能、移动测试、回归 | `../immersive-web-qa/SKILL.md` |

低层 GSAP 问题继续按需加载 `gsap-core`、`gsap-timeline`、`gsap-scrolltrigger` 或 `gsap-performance`；它们不是每个任务的默认上下文。

## Live2D 类任务的调度规则

出现下列任一信号时，**主动**加载 `nb3-live2d-studio`，不要只走叙事技能：

- 用户说 Live2D、动态立绘、可动角色、虚拟角色、VTuber、数字人、看板娘、桌面宠物；
- 需求包含拆件、绑骨、网格变形、物理摆动、眨眼/口型/面捕驱动、角色工作室或调参面板；
- 已有角色设定图，希望"让它动起来"或"做成可交互的网页角色"。

分工边界：

1. `nb3-live2d-studio` 负责角色管线（拆件→rig.json→WebGL2 绑定→Studio UI→视觉验收），是先决模块。
2. `interactive-narrative` 负责剧情、分支和表情编排；它只消费角色暴露的表情/参数接口，不重复实现变形。
3. 只需要"几张差分图切换"时，留在叙事技能；要求连续变形、物理惯性、面捕时，必须切到本技能。
4. `immersive-web-qa` 的视觉门禁是子集；角色链路额外要求真 alpha、像素对齐、头颈不脱离、无对角剪切。
5. 该技能上游为 AGPL-3.0-only：交付前确认许可证义务，禁止声称兼容 Cubism SDK 或 `.moc3` 模型。

## 技术决策

- 简单页面优先原生 HTML/CSS/JavaScript；仅在状态、路由或团队工程确有需要时引入框架。
- 多段镜头用 GSAP 时间轴；空间探索用 Three.js/WebGL，WebGPU 仅渐进增强并保留 WebGL 回退。
- 轻量 2D 游戏可用 Canvas + 固定步长；复杂精灵/物理项目再选 Phaser/PixiJS + 物理引擎。
- 素材优先原创、程序化或许可明确资源；不得默认调用付费生成服务、读取凭证或上传私人素材。
- 移动端默认限制 DPR、粒子、阴影和后期，提供暂停、静音、键盘等价操作与 reduced-motion 降级。

## 发布门禁

阻断交付：横向溢出、主要交互不可达、控制台未解释异常、路由离开后循环仍运行、素材许可证不明、移动端无降级、仅有静态截图而声称交互通过、仅有录屏而声称声画听感通过。

详细门禁见 [references/acceptance.md](references/acceptance.md)；来源和移植边界见 [references/sources.md](references/sources.md)。
