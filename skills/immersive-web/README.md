# 沉浸式网站开发 Skills 归档（v1.1.0）

本目录是「沉浸式网站开发 Skills」技能库的公开归档：1 个总控技能、8 个领域模块、4 个 GSAP 官方低层技能，加 1 个 Live2D 角色工作室，共 14 项，附文档、测试证据与可复现脚本。

## 它是什么，不是什么

- **是**：可移植的技能目录集合，按 Agent Skills 目录约定组织，可直接导入支持该约定的宿主。
- **不是**：本站点运行时的技能根目录。站点现有技能仍位于 `.agents/skills/`（当前为 `frontend-design`），本归档不参与站点运行，也不改变站点三套主题、课程数据与页面结构。

## 目录结构

```text
skills/immersive-web/
├── README.md                 本文件
├── VERSION                   版本、日期、上游固定提交
├── LIBRARY.md                14 项技能索引与推荐调用顺序
├── INSTALL.md                安装、校验、显式/隐式调用与跨平台说明
├── LICENSES.md               来源、许可证与排除项
├── SANITIZATION.md           本机路径处理与完整性说明
├── MANIFEST.sha256           本目录文件哈希清单
├── install.py                选择性安装器（拒绝覆盖同名目录）
├── library/                  13 个技能目录，逐字节保留原文件
├── lab/                      实验站源码、构建脚本与验收脚本（不含构建产物页面）
├── TEST_REPORT.md            实测与验收报告
├── COMPARISON.md             基线与优化前后对比
├── KNOWN_ISSUES.md           遗留问题与后续方向
├── docs/research/            上游审计、架构、模块契约与独立审查
└── evidence/                 机器可读的测试与完整性证据（JSON）
```

## 技能清单

| 技能 | 中文名 | 类型 |
|---|---|---|
| `immersive-web` | 沉浸网站总控 | 总调度 |
| `immersive-art-direction` | 沉浸艺术设计 | 领域模块 |
| `cinematic-web-motion` | 电影网页动效 | 领域模块 |
| `immersive-3d-scenes` | 沉浸三维场景 | 领域模块 |
| `web-game-foundations` | 网页游戏工坊 | 领域模块 |
| `interactive-narrative` | 互动叙事演出 | 领域模块 |
| `immersive-audio` | 沉浸音频设计 | 领域模块 |
| `agentic-web-production` | 多智能体协作 | 领域模块 |
| `immersive-web-qa` | 沉浸网页验收 | 领域模块 |
| `gsap-core` / `gsap-timeline` / `gsap-scrolltrigger` / `gsap-performance` | — | GSAP 官方低层技能（MIT） |

调用顺序与触发条件见 `LIBRARY.md`；每个技能的具体流程只在其 `SKILL.md` 中，按需读取，不要一次载入整个库。

## 安装

```bash
# 安装全部 13 项到宿主技能目录（已存在同名目录时整体拒绝，不覆盖）
python3 skills/immersive-web/install.py --target <your-skills-dir>

# 只安装所需模块
python3 skills/immersive-web/install.py --target <your-skills-dir> \
  --skill immersive-web --skill cinematic-web-motion --skill immersive-web-qa

# 仅检查计划
python3 skills/immersive-web/install.py --target <your-skills-dir> --dry-run
```

校验方式、隐式触发条件与不同宿主的目录差异见 `INSTALL.md`。复制目录不等于宿主已注册，需在新会话做一次显式调用确认。

## 版本与来源

- 版本 `v1.0.0`，归档日期 2026-12-08。
- GSAP 官方技能固定提交 `aed9cfd3277740755f6bfc1155c7aa645403b760`，`SKILL.md` 与上游逐字节一致，仅新增豆包中文显示配置并保留 `LICENSE`。
- 9 个自研技能、实验源码与文档为本项目原创；来源参考逐项标注在 `LICENSES.md` 与各技能 `references/sources.md`。

## 许可证要点

- GSAP **官方 Skills 文档**为 MIT；GSAP **动画库本体**采用 Webflow Standard “No Charge” 专有许可，两者不是同一许可。
- 本归档**不包含** GSAP 库文件（`gsap.min.js` 等），实验页运行时通过 jsDelivr 加载 GSAP 3.13.0 与 Three.js 0.160.1，因此不涉及库本体的再分发。
- 视觉、SVG、程序化 3D 与音频均为原创，无第三方角色、字体或图片素材。
- 完整条款、版本与排除项（Live2D 专有 Core、付费 API、未明许可插件等）见 `LICENSES.md`。

## 完整交付包（含截图、录屏与 trace）

仓库不便承载约 83 MB 的二进制证据包，完整 ZIP 发布在本仓库 Releases：

- 版本页：<https://github.com/liuhua3493934029-jpg/ai-learning/releases/tag/immersive-web-skills-v1.0.0>
- 资产：`immersive-web-skills-v1.0.0.zip`
- 校验：见 Release 说明中的 SHA-256，与本目录 `VERSION` 记录一致

ZIP 内含与本地交付一致的 13 项技能、实验构建产物、截图、录屏、trace、原始证据 JSON 与原始清单。

## 验证完整性

```bash
cd skills/immersive-web && shasum -a 256 -c MANIFEST.sha256
```

`MANIFEST.sha256` 覆盖本目录除自身外的全部文件。`library/` 下文件与归档时的技能源逐字节一致；文档与证据 JSON 仅替换了本机绝对路径，替换规则与逐文件前后哈希见 `SANITIZATION.md`。

## 已知限制

软件 WebGL 环境下 3D 场景帧率偏低（约 7–13 FPS），不能代表真机表现；真实手机 GPU、实际听感、跨浏览器与技能面板 UI 均未认证。完整清单见 `KNOWN_ISSUES.md`。
