# 多 Agent 协作协议

## 任务单
```json
{"id":"world","reads":["contract.md"],"writes":["src/world.html"],"deliverable":"src/world.html","acceptance":["rendered","touch controlled","no errors"],"dependencies":[]}
```
每项只能有一个明确写入所有者；共享 shell/测试报告由主 Agent 写入。

## 分派前
- 固定依赖版本、命名、DOM id、数据测试锚点、状态控制器、视觉 token、性能预算。
- 检查相同主题是否已有 Worker；后续修改优先回到原 Worker，不创建重复上下文。
- 分派失败/达到并发上限要记录，空闲后补派或主 Agent 补位；不能假装该分区已完成。

## Worker 返回
实际文件路径、完成项、测试命令与结果、依赖/许可证、未解决项。禁止只写建议就声称已创建文件；主 Agent 必须读完整产物。

## Reviewer
不参与实现，按契约重跑关键步骤；缺陷包含环境、步骤、预期、实际、证据、严重度。Reviewer 不直接越权改 Worker 文件，除非契约另行授权。

## 集成与防扩散
主 Agent 负责去重、冲突裁决、最终浏览器测试。无来源、无证据、全局污染、重复循环、接口不符均阻断。将实测缺陷转为技能中的失败模式和检查项，而不是继续堆叠新 Skill。
