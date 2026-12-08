---
name: agentic-web-production
display_name: "多智能体协作"
description: 为复杂沉浸式网站、互动叙事和网页游戏组织多 Agent 调研、并行开发、独立审查与整合。涉及任务拆分、模块接口、文件写入隔离、成果登记、防止重复工作、交叉审查、阻断低质量子任务、多模型环境能力说明或协作验收时使用。
---

# 多智能体协作

## 协作流程

1. 主 Agent 先固定目标、共享架构、模块接口、目录边界、验收标准和统一技术版本。没有契约不并行写代码。
2. 只把可独立输入/独立输出/独立验收的任务并行化；串行依赖和最终整合由主 Agent 执行。
3. 任务单包含输入、写入范围、交付物、接口、测试锚点、许可证约束和禁止事项。不同 Worker 不写同一文件。
4. 将任务清单保存为 JSON，运行 `python3 scripts/check_partitions.py manifest.json` 检查重复 ID、写入重叠和缺失验收。
5. 每个 Worker 自检实际产物；独立 Reviewer 对照契约和浏览器证据审查。无证据、许可证不明或接口不符的成果不得进入集成。
6. 主 Agent 读完交付物后统一去重、解决冲突、运行整合测试。不得把 Worker 的“完成”声明当成验收结论。
7. 环境不提供模型选择时不得虚构模型名称；Worker 数量以并发上限为准，失败分派要补行执行或后续补派。

## 防止重复与低质扩散

维护模块/来源/写入路径登记表；公共工具只保留一份；失败方案标记作废及原因；交叉审查关注接口越界、全局样式污染、重复 rAF、未释放资源和主观视觉宣称。

## 正反例与失败

正面：五个模块并行，各自输出独立 fragment；主 shell 统一路由；独立测试 Agent 读取真实页面并提出可复现缺陷。
反面：多个 Agent 同时改 index.html；把同一调研重复分派；子 Agent 只给建议却声称已实测；主 Agent 不读文件就拼接总结。

验收不仅检查模块各自运行，还检查整合后的路由、资源清理、样式冲突、移动端、依赖版本和许可证。记录分派失败、未完成分区和人工补位，不掩盖协作缺口。

详见 [references/workflow.md](references/workflow.md)、[references/acceptance.md](references/acceptance.md)、[references/sources.md](references/sources.md)。
