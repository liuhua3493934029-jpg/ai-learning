---
name: cinematic-web-motion
display_name: "电影网页动效"
description: 设计并实现沉浸式网站的电影级场景转场、镜头运动、第一人称运镜、空间叙事、无缝场景衔接、GSAP 动画时间轴和滚动驱动动画。用户要求电影感、多幕过场、视差、遮罩转场、镜头节奏、ScrollTrigger、动效性能或减少动态效果适配时使用。
---

# 电影网页动效

## 工作流程

1. 先写镜头表：场景、景别、起点/终点、运动方向、时长、缓动、叙事目的、退出条件。每个转场必须改变空间关系或信息状态，不能只做淡入淡出。
2. 分层搭建背景、中景、主体、遮挡物和颗粒/雾。用遮罩、透视、缩放、景深和遮挡建立运镜，而非同时乱动所有元素。
3. 创建一个可暂停、可寻址、可销毁的主 GSAP timeline，用 label 组织镜头；避免散落的 `setTimeout` 和多套互相打架的动画。
4. 低层 API 按需读取 `../gsap-core/SKILL.md`、`../gsap-timeline/SKILL.md`、`../gsap-scrolltrigger/SKILL.md`、`../gsap-performance/SKILL.md`。
5. 路由离开/组件卸载时暂停并清理 timeline、ScrollTrigger 和监听器。页面隐藏时停止非必要动画。
6. reduced-motion 下取消大幅推拉、旋转和视差，以即时状态或短淡变保留内容顺序。提供播放/暂停/重播和手动跳转。

## 选型依据

- CSS：单元素 hover、短状态切换。
- GSAP timeline：多对象、多阶段、需暂停/倒放/精确同步的镜头。
- ScrollTrigger：滚动位置驱动叙事；只 pin 必要区域，布局变化后才刷新。
- WebGL/Three.js：透视空间本身需要连续相机移动时；不要用 3D 模拟本可用分层 2D 完成的效果。

模板见 [assets/gsap-timeline-template.js](assets/gsap-timeline-template.js)。

## 正反例与失败

正面：门框作为天然遮罩完成无缝场景切换；推近时主体、雾和远景速度不同；转场结束焦点和滚动位置明确。
反面：全屏长时间白闪；不断缩放导致晕动；滚动劫持；每个 tween 都设置 ScrollTrigger；离屏动画仍运行。

常见失败：布局属性动画造成重排、滤镜面积过大、未清理触发器、时间轴重复创建、异步资源晚到导致跳帧。验收至少覆盖整段播放、暂停、跳转、重播、路由离开、移动视口和 reduced-motion，并保存关键帧截图与录屏。

详见 [references/workflow.md](references/workflow.md)、[references/acceptance.md](references/acceptance.md)、[references/sources.md](references/sources.md)。
