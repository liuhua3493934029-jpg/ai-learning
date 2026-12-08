# 来源与移植边界

核实日期：2026-12-07。完整审计见项目 `research/01-upstream-audit.md`。

- GreenSock 官方 Skills：https://github.com/greensock/gsap-skills ，MIT：https://github.com/greensock/gsap-skills/blob/main/LICENSE 。本次固定提交 `aed9cfd3277740755f6bfc1155c7aa645403b760`，安装 core/timeline/scrolltrigger/performance 四项，保留各目录 LICENSE，仅增加豆包显示配置。
- MengTo/Skills：https://github.com/MengTo/Skills ，MIT：https://github.com/MengTo/Skills/blob/main/LICENSE 。仅参考 Three.js 资源释放与自包含 demo 思路；未整包安装，未复制付费媒体技能。
- MiniMax-AI/skills：https://github.com/MiniMax-AI/skills ，MIT：https://github.com/MiniMax-AI/skills/blob/main/LICENSE 。仅参考 shader 分类与动效选型；含 MINIMAX_API_KEY 的云端脚本未安装。
- anthropics/skills：https://github.com/anthropics/skills 。根目录无统一 LICENSE；设计类按各自 `LICENSE.txt` 为 Apache-2.0。参考 https://github.com/anthropics/skills/tree/main/skills/frontend-design 和 spec，未假定整库同许可。
- openai/plugins：https://github.com/openai/plugins 。根目录无统一 LICENSE；SaaS/OAuth、未明许可和 MCP 后端插件不安装。game-studio 仅作流程参考，不复制脚本。
- Agent Skills 结构遵循当前环境 `skill-creator-for-work` 的目录、渐进披露和中文显示配置要求；平台私有工具均不作为技能硬依赖。

本总控及新生成脚本不捆绑第三方二进制，不读取凭证，不自动联网安装。跨平台移植时保留 SKILL.md、agents 配置、references、assets、scripts 和许可证文件。
