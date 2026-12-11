---
name: interactive-narrative
display_name: "互动叙事演出"
description: 制作 Galgame 式网页演出、互动故事、角色立绘和真实表情差分、Live2D 及替代方案、对话系统、分支剧情、漫画式叙事、人物动作与镜头配合。涉及打字机、选择分支、多结局、角色状态、剧情校验、立绘授权或叙事测试时使用。
---

# 互动叙事演出

## 标准流程

1. 先写角色目标、冲突和选择代价，再写场景节点。每个分支必须改变信息、关系或结局，不是无效按钮。
2. 用数据节点描述 speaker、text、expression、camera、next/choices/ending。复用 [assets/story-schema.json](assets/story-schema.json) 与 [assets/story-example.json](assets/story-example.json)。
3. 运行 `python3 scripts/validate_story.py assets/story-example.json`，再对项目剧情运行；修复未知表情、悬空引用、不可达节点和无出口节点。
4. 立绘差分至少改变眉、眼、嘴中的两项，重要情绪辅以姿态/光影；不得只替换表情标签。统一分辨率、锚点、色温和授权。
5. 镜头、背景、台词和表情由同一节点驱动。打字机可跳过，选择键盘可达，重播清空临时状态。
6. Live2D 仅在已有合法模型、运行时许可和性能预算时采用；默认替代是 SVG/分层 PNG 差分 + 骨骼式分组变换 + GSAP，不冒称真正 Live2D。需要从设定图做出可连续变形、带物理与面捕的角色时，转 `nb3-live2d-studio`（零 SDK WebGL2 管线），本技能只对接其表情/参数接口。
7. 漫画叙事用分镜大小、阅读顺序、遮挡与节奏传达信息；移动端保持阅读方向清晰。

## 正反例与失败

正面：忧虑时眉眼和嘴角同步变化，镜头稍推近，环境光随之收敛；选择后台词与构图都发生变化。
反面：同一立绘配四种文字标签；打字机阻塞阅读；分支后状态串线；使用来源不明角色模型；把自动播放当成交互。

常见失败：重复监听、快速连点跳节点、分支回到错误场景、立绘锚点漂移、移动端文字遮挡、结局后无法重播。验收覆盖全部节点/选择、四种差分截图、快速连点、键盘/触屏、重播和移动布局。

详见 [references/workflow.md](references/workflow.md)、[references/acceptance.md](references/acceptance.md)、[references/sources.md](references/sources.md)。
