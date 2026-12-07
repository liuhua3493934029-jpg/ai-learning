# 三主题验证记录

本记录对应移除「山海 · terrain」「织理 · weft」之后的当前 `main`。验证在本地 HTTP 环境完成，没有修改远端、没有合并 PR、没有部署 GitHub Pages。测试在仓库副本与临时目录中运行，未覆盖作者保留的 `tests/screenshots/` 与性能样本。

## 结论

本地 Chromium（软件图形 SwiftShader）下三套核心回归与构形系列主体通过：

- `tests/space-smoke.cjs`：课程完整性、进度、v1 迁移、备份往返、非法导入拒绝、主题持久化、阅读位置、图形资源复用、减少动态效果、响应式、WebGL 降级与恢复。
- `tests/interaction-smoke.cjs`：44px 目标、可见键盘焦点、键盘三主题切换、课程重绘后的焦点恢复、弹窗键盘路径、真实触控、存储拒绝降级与交互耗时。
- `tests/theme-legacy-fallback.cjs`：**已删主题的兼容性回归**（95 项断言）。覆盖存储值 `terrain`/`weft`、外链 `?theme=terrain|weft`、两者混合、8 种损坏/未知值（空串、大小写错、尾随空格、`null`/`undefined`/`0`）——均静默回退 classic、存储归一化、地址栏参数清除、零报错；首次访问无偏好时不写存储；打包版静态 `data-theme="form"` 被保留；打包版遇上旧存储值仍回退 classic；三套有效值照常生效。已纳入 `tests/run-regression.py` 的 `published` 组，可复跑。
- `tests/five-theme-integration.cjs`：三主题有向切换矩阵（classic / space / form 共 6 组往返，1440 / 390 / 320 三视口合计 18 组）、共享进度、阅读位置、备份/导入/取消、绘图隔离与无横向溢出。
- `tests/form-*.cjs`：构形课程、封面、键盘、长标题、短横屏、原生缩放、离线单文件预览等回归主体通过。

环境：Node v22.23.4、Python 3.12.11、Playwright 全局包、Chromium 可执行文件 `/usr/local/bin/chromium`（`--no-sandbox`）。运行期间页面 JavaScript 运行错误、console error 与本地资源 4xx/5xx 均为 0。

## 手动验收（本环境实测）

- 1440×900 与 390×844 两个视口冷启动：0 console error、0 资源 404、横向溢出 `scrollWidth - innerWidth = 0`，主题选择器为三枚。
- 三主题两两切换 6 组往返（classic↔space、classic↔form、space↔form）：互不污染，当前主题高亮唯一，课程卡纵向位移绝对值 ≤ 0.31px，无横向溢出，进度记录不被主题切换改写。
- 进度读写：完成切换后百分比持久化、刷新保持；导出备份含已完成课程；重置后重新导入备份恢复进度。
- 旧值回退：预置 `localStorage.ai_learning_visual_theme = terrain` / `weft` 冷启动，以及外链 `?theme=terrain` / `?theme=weft`，均静默落到 `classic`，存储值归一化为 `classic`，地址栏主题参数被清除，无报错、不白屏。

## 数据与功能

- 22 条课程记录：主线 10、进阶 6、归档 4、跳过 2；初始主线完成 3/10，即 30%。
- 完成/撤销、刷新保存、五种分类、22 个外链的 `target=_blank` 与 `noopener noreferrer` 均通过。
- v1 数组迁移、v2 备份导入导出、非法备份拒绝、重置取消与确认均通过。
- 主题偏好独立保存；刷新后保持当前主题；重复点击当前主题不改变滚动位置。
- 星空在经典/构形下不渲染，学习操作仍可用；减少动态效果时使用静止构图。

## 已知环境问题与未覆盖项

- `form-route-framing`、`form-course-transitions` 在本环境失败；在 pristine 基线 `55b686d` 快照上同样失败，属既有环境敏感问题，不是本次移除主题引入。未放宽任何断言阈值。
- `form-short-courses` 偶发可见性/时序抖动，单独复跑可通过；与 `space-smoke.cjs` 中卡片纵向位移 <3px 断言同属 SwiftShader 下的时序波动，重跑确认，未改阈值。
- 本环境未安装 WebKit 可执行文件，webkit 引擎矩阵未运行；浏览器测试数据来自云环境软件图形，不代表真实手机帧率。

## 历史说明

本仓库曾在历史整合中包含 DeepSeek「山海」（terrain）与 Kimi「织理」（weft）两套主题。2026-12-07 按授权彻底移除两套主题及其专属 CSS/JS、`weft-smoke` 测试、性能样本与 16 张主题截图；早期四主题/五主题整合的冲突处理、四路主题色映射、织理滚动性能等数据属于已移除主题，当前站不复存在。旧版作者样本仅保留 classic / space 截图。
