---
name: web-game-foundations
display_name: "网页游戏工坊"
description: 设计和实现具有完整交互反馈的浏览器小游戏与网页游戏。涉及游戏循环、固定时间步、关卡、角色控制、物理碰撞、动画状态机、分数/生命/胜负、粒子与音效反馈、暂停重开、随机种子、触屏/键鼠适配、可测状态或游戏性能时使用。
---

# 网页游戏工坊

## 标准流程

1. 用一句话定义核心循环、胜负条件和 30 秒体验。先完成可玩灰盒，再增加美术与反馈。
2. 分离 loop、input、state/entities、physics、animation、feedback、platform。原始事件先映射为逻辑动作，不直接改渲染。
3. 使用 rAF + 固定逻辑步长和补步上限；长帧丢弃欠账，避免死亡螺旋。复用 [assets/game-loop.js](assets/game-loop.js)。
4. 碰撞分视觉与逻辑层；传感器/收集物与实体障碍分组。复杂刚体再引入 matter-js 或 Rapier，简单圆形/AABB 不依赖重型引擎。
5. 明确 `ready/running/paused/won/lost` 状态与合法迁移。开始、暂停、重开、失焦和路由离开均须可重复。
6. 反馈订阅游戏事件：粒子、浮字、短震屏、音效、可选振动；提供强度/声音开关，不只靠颜色表达结果。
7. 键盘与触屏共用动作表；处理 pointercancel、blur、触控热区、DPR 和安全区。暴露可序列化状态与固定种子用于回归。

## 选型

Canvas + 轻量自研：单场景休闲游戏。Phaser：完整 2D 游戏框架需求。PixiJS + 自研层：自定义渲染/交互。Three.js + Rapier：3D 玩法。版本与许可证写入项目清单。

## 正反例与失败

正面：命中立即有视觉/听觉反馈；暂停后逻辑和计时都停止；重开恢复种子、分数和生命；失焦不卡键。
反面：用渲染帧率决定移动速度；在渲染代码里判定胜负；按钮仅鼠标可用；随机场景不可复现；游戏结束仍有循环。

验收必须实际游玩：连续输入、快速暂停/重开、碰撞、计分、胜负、触屏、失焦恢复、路由离开和性能采样。自动截图只能补充状态断言，不能证明“好玩”。

详见 [references/workflow.md](references/workflow.md)、[references/acceptance.md](references/acceptance.md)、[references/sources.md](references/sources.md)。
