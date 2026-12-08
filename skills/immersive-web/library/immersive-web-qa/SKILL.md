---
name: immersive-web-qa
display_name: "沉浸网页验收"
description: 对沉浸式网站、3D/WebGL、动画转场、互动叙事和网页游戏执行 Playwright 浏览器实测、截图、录屏、trace、帧率/帧时间采样、移动端模拟、视觉缺陷检查、声画同步边界说明与自动回归。涉及独立验收、性能数据、基线对比、截图证据、交互回归或发布门禁时使用。
---

# 沉浸网页验收

## 测试流程

1. 从用户目标写出可观察验收条件：路由、交互前后状态、关键视觉帧、性能口径、移动视口、错误处理和许可证。
2. 启动本地静态服务；使用固定浏览器版本、视口、DPR、网络/seed 和启动参数。记录 headless 与软件渲染限制。
3. Playwright 优先稳定 `data-testid`，避免脆弱 CSS 路径。等待明确状态，不用裸 sleep 代替可观察同步。
4. 保存首页和关键状态截图、完整交互录屏、失败 trace、console/pageerror/requestfailed、序列化状态和帧时间数据。
5. 用 `node scripts/capture.cjs URL OUTPUT_DIR [--mobile]` 做通用冒烟捕获；复杂项目编写场景专用测试，不能只跑首页。
6. 至少执行桌面 1280×800、移动 390×844、键盘与触摸、路由反复切换、暂停/重开、reduced-motion、依赖失败和横向溢出检查。
7. 视觉基线按浏览器/OS/环境分开。动态全屏用关键帧、区域裁剪和状态断言；不要对随机动画做整页零差异比较。
8. 独立人工复核构图、节奏、表情差分、文字遮挡、触屏手感和真实音频听感。未做真机/人工项必须列入未解决问题。

## 门禁与误区

阻断：未解释异常、主要按钮失效、移动横向溢出、路由离开持续高频渲染、不可重播、核心状态不可测、证据文件缺失。
性能阈值先采基线再设门禁；软件 WebGL FPS 不代表真机。平均 FPS 需与 p95/p99 帧时间和长帧数一起报告。
Playwright 录屏无音轨；触屏模拟不等于真机；截图不等于审美通过；构建成功不等于技能已注册或可调用。

## 正反例

正面：报告能把每个结论定位到测试步骤、截图/视频和原始 JSON；失败经修复后同一脚本复测。
反面：只贴精修首页；删除失败用例；把不同环境的 FPS 直接排名；用录屏证明声画听感；把人工推测写成自动断言。

详见 [references/workflow.md](references/workflow.md)、[references/acceptance.md](references/acceptance.md)、[references/sources.md](references/sources.md)。
