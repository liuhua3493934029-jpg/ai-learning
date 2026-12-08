# 实验模块接口契约

## 目标
最终构建单个可发布的 `index.html`，五个实验模块由不同 Agent 独立开发，主 Agent 负责 shell、路由、音频、整合与验收。源码片段保存在 `lab/src/`，构建产物为 `lab/index.html`。

## 全局依赖
- 页面先加载 GSAP 3.13.0 和 Three.js 0.160.1 的 jsDelivr 脚本，再加载模块脚本。
- 可使用全局 `gsap`、`THREE`；依赖加载失败必须显示可理解的降级提示，不得白屏。
- 不加载外部图片、字体、模型或音频。视觉素材使用模块内原创 SVG、CSS、Canvas 或程序化 3D；声音由主 shell 的 Web Audio 生成。
- 禁止修改其他模块文件，禁止全局重置 `* { margin:0 }` 之类会影响 shell 的样式。模块样式限定在自己的 section 选择器内。

## 文件与路由
| 模块 | 文件 | section | 全局控制器 |
|---|---|---|---|
| 电影转场 | src/motion.partial.html | `view-motion` | `Labs.motion` |
| 3D 场景 | src/world.partial.html | `view-world` | `Labs.world` |
| 互动叙事 | src/story.partial.html | `view-story` | `Labs.story` |
| 网页游戏 | src/game.partial.html | `view-game` | `Labs.game` |
| 移动沉浸页 | src/mobile.partial.html | `view-mobile` | `Labs.mobile` |

每个片段包含一个 `<section class="view" id="...">` 和一个 `<script>`。脚本定义控制器，不自动覆盖路由。

## 控制器接口
```js
window.Labs = window.Labs || {};
window.Labs.motion = {
  init() {},       // 幂等；首次初始化 DOM/动画/监听器
  start() {},      // 路由进入时调用；恢复动画/渲染
  stop() {},       // 路由离开时调用；暂停循环，释放临时状态
  reset() {},      // 恢复可重复测试的初始状态
  getMetrics() { return {}; } // 可序列化指标
};
```

## 自动化测试锚点
- 所有主要按钮有稳定 `data-testid`。
- motion：`motion-play`、`motion-next`、`motion-scene`、`motion-progress`
- world：`world-canvas`、`world-enter`、`world-reset`、`world-quality`、`world-status`
- story：`story-next`、`story-choice-a`、`story-choice-b`、`story-expression`、`story-dialogue`
- game：`game-canvas`、`game-start`、`game-pause`、`game-restart`、`game-score`、`game-lives`、`game-state`、`game-left`、`game-right`、`game-action`
- mobile：`mobile-progress`、`mobile-explore`、`mobile-sound`

## 质量与约束
- 所有模块支持 1280×800 桌面和 390×844 移动视口，无横向溢出。
- 尊重 `prefers-reduced-motion`，提供明确暂停/静音；动画不能阻塞导航。
- 交互反馈不只依赖颜色；按钮可键盘聚焦；Canvas 提供文本状态。
- requestAnimationFrame 在 `stop()` 后不得继续高频绘制；事件监听不得重复注册。
- 每模块写入 `window.__LAB_METRICS__[name]`，至少包含初始化、交互次数和模块特定指标。
- 禁止添加外链跳转、网络提交、下载、凭证读取或隐藏行为。
