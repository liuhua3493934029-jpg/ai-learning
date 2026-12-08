---
name: immersive-3d-scenes
display_name: "沉浸三维场景"
description: 构建和优化沉浸式 Three.js、WebGL/WebGPU 场景、第一人称探索、3D 网页游戏与 2D/3D 混合页面。涉及相机、光照、材质、粒子、外部模型、着色器、拖拽/漫游控制、移动端降级、渲染性能、资源释放或 3D 实测时使用。
---

# 沉浸三维场景

## 执行流程

1. 明确空间叙事与交互：观察、环视、漫游或第一人称。先定义尺度、相机、出生点、边界和退出方式。
2. 用场景层级组织环境、建筑、角色、粒子、灯光和 UI。先灰盒构图，再增加材质、光影和后期。
3. 默认 Three.js WebGLRenderer；WebGPU 只在实测支持且收益明确时启用，并提供 WebGL 回退。锁定版本，不混用不同版本 examples 模块。
4. 外部模型先核验许可证、单位和坐标，再本地加载；提供加载进度和失败提示。不得热链不明模型。
5. 统一 Pointer Events 与键盘；处理 pointercancel、blur、触屏拖动、页面滚动冲突。第一人称必须有明确进入/退出，不强制锁定鼠标。
6. 移动端限制 DPR（通常 1–1.5）、阴影、粒子、透明层和后期；低画质应是真实减少绘制成本，而非只改标签。
7. 停止时 cancelAnimationFrame；销毁时 dispose 几何体、材质、纹理和 renderer，并移除监听器。

## 性能与脚本

记录 draw calls、triangles、textures、平均 FPS 和 p95 帧时间。将实测 JSON 传给 `python3 scripts/performance_budget.py metrics.json --profile mobile`。脚本的预算是起点，不替代目标真机校准。

优先级：减少 draw calls/透明 overdraw → 合批/实例化 → 降阴影与后期 → 降 DPR/粒子。不要只凭平均 FPS 判断卡顿。

## 正反例与失败

正面：前中后景清晰、灯光有叙事方向、低画质仍保持构图、离开路由后渲染停止。
反面：无目的堆几何体、每盏灯都投影、全屏多层透明粒子、WebGPU 不可用时白屏、只提供桌面 WASD。

常见失败：资源路径跨域、色彩空间错误、材质过曝、相机穿墙、DPR 失控、重复初始化、renderer.info 被误当整页性能。验收包含真实渲染截图、拖拽/键盘/触屏操作、画质切换、路由离开、WebGL 失败降级和移动端溢出检查。

详见 [references/workflow.md](references/workflow.md)、[references/acceptance.md](references/acceptance.md)、[references/sources.md](references/sources.md)。
