# 项目协作说明

本仓库是静态学习网站「学习手记」：原生 HTML / CSS / JavaScript，无构建步骤、无第三方运行资源，通过 GitHub Pages 发布。站点结构、三套主题、数据模型与测试方式以 `AGENTS.md`（本文）、`VALIDATION.md`、`FIVE_THEME_VALIDATION.md` 为准；`README.md` 是面向公开仓库的精简说明，只有一行，不含站点文档。

## 技能（Skills）

本仓库在 `.agents/skills/` 内置技能，遵循通用 Agent 技能目录约定。Codex 会把项目根目录下的 `.agents/skills` 识别为项目级技能根目录；DeepSeek Harness 同样把 `<项目根>/.agents/skills` 作为项目级技能根目录。技能首次在会话中出现后可直接调用。

### frontend-design

- 位置：`.agents/skills/frontend-design/SKILL.md`
- 来源：Anthropic 官方技能仓库 <https://github.com/anthropics/skills/tree/main/skills/frontend-design>
- 版本：上游 commit `e4bb5d960d87126ff3b3a8af1a104b7db67560ba`；`SKILL.md` 与 `LICENSE.txt` 与上游逐字一致，未做任何修改，许可证全文见 `.agents/skills/frontend-design/LICENSE.txt`。
- 何时使用：新建页面或组件、重做视觉方向、确定配色与排印体系、需要避免「模板感」的设计判断，以及交互动效的节奏与克制取舍时使用。
- 何时不用：纯功能或数据逻辑改动、纯 bug 修复、仅调整既有主题的少量间距或文案时不需要动用该技能。
- 调用方式：技能列表中已出现 `frontend-design` 时，直接按其指令执行；如果当前客户端没有自动发现该技能，就先完整读取 `.agents/skills/frontend-design/SKILL.md`，再把其中要求当作本次任务的设计约束，而不是可选建议。
- 与本项目的配合：
  - 三套主题（`classic`、`space`、`form`）是既有视觉资产。除任务明确要求外，不替换主题的基色、字体体系与标志性构图。
  - 改动某个主题前先读对应的 CSS / JS（`space.css`、`space.js`、`form.css`、`form-performance.css` 等），沿用其命名、变量与层级约定。
  - 保持「无构建步骤」：不引入打包器、前端框架、远程字体或远程运行资源，站点只提供原生静态文件。
  - 保留既有存储键与学习数据（`ai_learning_tracker_v2`、`ai_learning_visual_theme`、`ai_learning_form_cover`），不重置用户进度。
  - 改完在 `tests/` 下运行相关回归脚本（逐套 `node tests/<name>.cjs`，需设 `CHROMIUM_PATH=/path/to/chromium`；批量入口为 `python3 tests/run-regression.py <输出目录>`），并说明哪些浏览器路径已验证、哪些未验证。

## 维护约定

- 技能内容属于上游第三方资产，不要在本地「顺手优化」；需要更新时由维护者在本地运行同步脚本刷新本目录并提交。
- 不在仓库中写入本机私有配置、账号凭据、绝对路径或个人数据。
- 本次技能相关改动应与站点代码改动分开提交，便于回溯。
