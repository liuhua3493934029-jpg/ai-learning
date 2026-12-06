# 三主题验证说明

> 文件名为历史沿用，未改名以避免破坏外部引用；当前站点只含 classic / space / form 三套主题。

## 范围

本记录对应移除 terrain（山海）、weft（织理）两套主题后的当前 `main`。共享架构、课程数据、进度存储键（`ai_learning_tracker_v2` / `ai_learning_tracker_v1` / `ai_learning_visual_theme` / `ai_learning_form_cover`）、导入导出与备份功能保持原样，仅删除两套主题专属的 CSS、JS、DOM、测试与截图。

## 验证记录

本地 Chromium（SwiftShader 软件图形）回归：

- 三主题有向切换矩阵：6 组往返 × 1440 / 390 / 320 三视口，覆盖共享进度、阅读位置、快速连续切换、短横屏进入与 inactive 绘图隔离。
- 核心冒烟：`space-smoke`、`interaction-smoke`、`form-smoke` 及构形课程系列主体通过；机器可读结果见 `tests/five-theme-release.json`。
- 手动验收：双视口零 console error、零 404、零横向溢出；进度持久化、导出/导入往返通过；旧存储值或外链参数为 terrain / weft 时静默回退 classic。

## 环境限制

- WebKit 可执行文件未安装，webkit 引擎矩阵未运行。
- `form-route-framing`、`form-course-transitions` 在 pristine 基线 `55b686d` 上即在本环境失败，属既有问题；个别构形用例存在 SwiftShader 时序抖动，重跑通过，未放宽断言。

## 变更记录

2026-12-07：移除「山海 · terrain」「织理 · weft」两套主题及其专属资源；保留 classic / space / form。历史五主题发布记录中的已删文件哈希、分组与画面对照条目已从 `tests/five-theme-release.json` 清除。
