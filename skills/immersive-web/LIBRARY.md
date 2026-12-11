# 技能索引

本库共 14 个技能：1 个总控、9 个领域模块、4 个上游 GSAP 低层技能。归档结构见 `README.md`。所有技能采用渐进披露，先读命中的 SKILL.md，再按需读取 references；不要一次加载整个库。

## 调度入口

| 技能 | 用途 | 可执行资源 |
|---|---|---|
| `immersive-web` | 沉浸网站总调度、技术路线、模块选择、总门禁 | `route_task.py` 关键词辅助路由 |

## 领域模块

| 技能 | 主要触发 | 可执行资源 |
|---|---|---|
| `immersive-art-direction` | 构图、排版、色彩、光影、原创素材、反模板化 | `contrast_audit.py` 对比度检查 |
| `cinematic-web-motion` | 电影转场、运镜、GSAP 时间轴、滚动叙事 | GSAP 时间轴模板、镜头工作流 |
| `immersive-3d-scenes` | Three.js、WebGL/WebGPU、第一人称、粒子、模型 | `performance_budget.py` 性能预算校验 |
| `web-game-foundations` | 游戏循环、碰撞、状态机、输入、反馈 | `game-loop.js` 固定步长循环 |
| `interactive-narrative` | Galgame、立绘差分、分支、漫画、Live2D 替代 | 剧情 Schema、示例、`validate_story.py` |
| `immersive-audio` | BGM、环境/交互音、同步、淡入淡出、授权 | `generate_audio.py` 原创 PCM 原型生成 |
| `agentic-web-production` | 并行开发、写入隔离、交叉审查、去重 | `check_partitions.py` 任务重叠校验 |
| `immersive-web-qa` | Playwright、截图、录屏、性能、移动和回归 | `capture.cjs` 浏览器冒烟捕获 |
| `nb3-live2d-studio` | Live2D 拆件绑骨、WebGL2 渲染、贝塞尔形变、Physics3、面捕驱动、角色工作室 | `rig` 校验与引擎实现（`implementation/`） |

## 已安装上游低层技能

| 技能 | 用途 | 来源/许可 |
|---|---|---|
| `gsap-core` | 补间、缓动和基础动画 | GreenSock 官方 Skills，MIT |
| `gsap-timeline` | 标签、嵌套、播放控制、序列 | 同上 |
| `gsap-scrolltrigger` | 滚动触发、pin/scrub、清理 | 同上 |
| `gsap-performance` | transform/opacity、批处理、清理 | 同上 |

上游固定提交：`aed9cfd3277740755f6bfc1155c7aa645403b760`。GSAP **技能文档**的 MIT 与 GSAP **动画库本体**的 Standard “No Charge” 专有许可不同，详见 `LICENSES.md`。

## 推荐使用顺序

1. 读取 `library/immersive-web/SKILL.md`。
2. 运行总控路由脚本，按真实任务修正选择。
3. 读取领域 SKILL.md；只在需要细节时读取其 references。
4. 实现后必须进入 `immersive-web-qa`，不能把代码运行成功当视觉验收。
5. 把实测缺陷回填到现有模块，不新增重复技能。

实验项目与测试证据见 `lab/`、`evidence/`；测试报告见 `TEST_REPORT.md`，前后对比见 `COMPARISON.md`，遗留问题见 `KNOWN_ISSUES.md`。
