# 证据目录说明

本目录保存机器可读的测试与完整性证据，便于核对 `TEST_REPORT.md` 与 `KNOWN_ISSUES.md` 中的结论。

| 文件 | 内容 |
|---|---|
| `playwright-report.json` | 最终整站回归：桌面、移动触摸、基线三组场景的检查项、指标与 12 项验收结果 |
| `world-opt-report.json` | 3D 场景高低画质性能专项采样与离路清理 |
| `artifact-integrity.json` | 截图、录屏、trace、原创音频的存在性、体积、尺寸与时长核验 |
| `install-final-smoke.json` | 13 项技能隔离导入、哈希一致性与拒绝覆盖保护 |
| `capture-final/*/metrics.json` | 通用 QA 捕获脚本的桌面与移动复测 |
| `final-independent-review/*.json` | 独立整站复核的路由、交互、清理与暂停冻结数据 |
| `motion-independent-review/*.json` | 电影转场的独立审查数据（含 reduced-motion 与降级） |
| `3d-budget-sample.json`、`partition-sample.json` | 技能内脚本的样例输出 |

## 未随仓库提交的二进制证据

截图、录屏与 Playwright trace 合计约 76 MB，不适合放入 Git 历史，已随完整 ZIP 发布在 Releases：

`immersive-web-skills-v1.0.0.zip`

ZIP 内的对应路径与本目录结构一致，清单与 SHA-256 见 Release 说明及仓库根 `skills/immersive-web/VERSION`。

## 口径提醒

所有帧率与帧时间均为 headless Chromium（软件 WebGL）采样，用于相对比较，不代表真机 GPU 表现；录屏无音轨，真实听感未验收。
