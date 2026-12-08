# 沉浸式 Web Skills 架构与技术路线

日期：2026-12-07

## 结论

采用“一个总控、八个领域技能、四个 GSAP 官方低层技能”的分层结构。总控只负责路由和质量门禁；领域技能保存可复用流程、模板、脚本、正反例和验收；低层 GSAP 技能保持上游独立，避免复制到自有大文档。总计 13 个技能，不安装与当前方向无关或依赖凭证/付费云服务的技能。

## 技术方案比较

| 方案 | 优点 | 缺点 | 决策 |
|---|---|---|---|
| 单一大 SKILL.md | 入口简单 | 无关上下文大、不可维护、跨任务污染 | 排除 |
| 大量上游技能原样堆叠 | 初期数量多 | 重复、许可不一、平台依赖、质量不可控 | 排除 |
| 总控 + 领域模块 + 按需 references | 渐进披露、可独立升级和实测 | 需要维护索引与接口 | 采用 |
| 原生 HTML/CSS/JS + GSAP + Three.js | 可直接运行、低工程门槛、适合实验 | 大型应用状态/构建能力有限 | 当前实验采用 |
| React/R3F/完整构建链 | 大型组件工程更系统 | 当前单文件实验复杂度和依赖增加 | 后续按项目采用 |
| Canvas 自研轻量游戏层 | 依赖少、可测、适合小游戏 | 复杂物理/精灵管线需自研 | 当前实验采用 |
| Phaser/PixiJS + 物理引擎 | 完整游戏能力 | 对简单实验过重 | 复杂项目采用 |

## 依赖方向

```text
immersive-web
├── immersive-art-direction
├── cinematic-web-motion ──> gsap-core / timeline / scrolltrigger / performance
├── immersive-3d-scenes
├── web-game-foundations
├── interactive-narrative
├── immersive-audio
├── agentic-web-production
└── immersive-web-qa
```

所有领域技能均须服从 QA 与许可门禁；QA 不反向依赖任何具体美术或游戏框架。

## 当前环境安装机制

- 内置技能：`<builtin-skills-dir>`，只读，不修改。
- 用户技能：`<user-skills-dir>`（解析到 `<user-skills-dir>`），可写。
- 新建技能使用 `skill-creator-for-work/scripts/init_skill.py` 初始化；必须含 `SKILL.md`、`agents/doubao.yaml`、`agents/openai.yaml` 和一致的中文显示名。
- `check_display_name.py` 与 `quick_validate.py --new` 校验新技能；上游 GSAP 技能保留原 frontmatter，增加豆包显示配置后用普通 `quick_validate.py` 校验。
- 文件放入用户目录代表目录级安装完成；隐式触发是否立即出现在当前会话 UI 不能由文件推断。实际调用通过新 Agent 读取已安装 GSAP 技能并据此审查代码验证；卡片标题未在 UI 中核验。

## 可移植设计

- 标准目录：SKILL.md + scripts + references + assets + agents。
- 核心工作流不依赖豆包专有工具；`agents/doubao.yaml` 和 `agents/openai.yaml` 仅作展示适配。
- Python 脚本仅标准库；Node QA 使用 Playwright，允许项目本地依赖或当前预装路径。
- 上游技能与许可证一起打包，记录精确 commit；改编资源保留来源 URL。
- 不自动运行上游安装钩子，不读取 API Key，不捆绑付费 SDK、SaaS OAuth 或来源不明素材。

## 实验架构

五个模块由独立 Agent 并行写入不同 fragment；主 Agent 维护 shell、路由、全局音频和构建脚本。`build.py` 抽取片段 markup/script，检查重复 ID 并生成单文件 `index.html`。统一控制器为 `init/start/stop/reset/getMetrics`，测试使用稳定 `data-testid`。另设同等任务范围的 `baseline.html`，不以禁用浏览器能力或故意错误实现来削弱基线。
