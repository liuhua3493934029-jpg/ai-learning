# 实测与验收报告

核实时间：2026-12-07。最终自动回归原始数据：`evidence/playwright-report.json`。

## 1. 结论

最终整站自动验收 `pass = true`，12 项门禁全部通过：依赖加载、无运行时错误、无横向溢出、叙事双分支、游戏暂停、游戏重开、3D 第一人称、路由清理、桌面舞台尺寸、移动底部导航、移动吸顶进度、移动真实滚动。

本结论只覆盖下列实际环境，不外推为真机、跨浏览器或视听体验认证：

- Chromium `146.0.7680.31`，Playwright 自动化。
- 桌面 `1280×800`；移动触摸模拟 `390×844`、DPR 2。
- Linux 云主机、headless 浏览器；3D 可能使用 SwiftShader 软件 WebGL。
- GSAP 3.13.0 与 Three.js 0.160.1 从 jsDelivr 实际加载成功。
- 录屏/trace 会增加开销；FPS 是当前环境的相对证据，不是手机 GPU 基准。

## 2. 技能库验证

| 项目 | 结果 |
|---|---|
| 9 个新技能 | 最后一次同步后，对实际安装目录逐项运行 `check_display_name.py` 与 `quick_validate.py --new`，全部通过 |
| 4 个 GSAP 上游技能 | 对实际安装目录逐项运行普通 `quick_validate.py`，全部通过 |
| 可移植副本 | `skill-library/` 与 `<user-skills-dir>` 的 13 个目录逐文件 SHA-256 树摘要一致 |
| 完整导入 | 安装器在隔离目录一次导入 13 项，源/目标哈希全一致；第二次运行按设计以退出码 2 拒绝覆盖，见 `evidence/install-final-smoke.json` |
| 实际调用 | 独立 Agent 在新上下文读取已安装的 `gsap-timeline`、`gsap-performance`，据此审查并实测转场；不是仅凭复制目录声称可调用 |
| 通用 QA 捕获 | `capture.cjs` 最终桌面与移动复测均无错误、无横向溢出；桌面约 60 FPS，移动首页约 57.8 FPS |
| 面板标题 | 目录内四处中文名一致；技能面板卡片标题未做 UI 核验 |

## 3. 整站功能与视觉验收

| 模块 | 实际操作与断言 | 最终证据 |
|---|---|---|
| 首页 / Shell | 首页进入、五个路由切换、依赖存在、标题、全高布局、移动导航 | `skilled-01-home.png`、`skilled-07-mobile-desktop.png` |
| 电影转场 | 播放；独立审查另覆盖下一幕×2、三幕截图、重播、停止冻结、二次 init、reduced-motion 双向运行时切换、无 GSAP 降级 | `skilled-02-motion.png`、`skilled-03-motion-playing.png`、`motion-independent-review/` |
| 交互 3D | 拖拽环视、键盘移动、高/低画质、第一人称、重置、路由离开停止；对象、绘制调用与灯数可序列化 | `skilled-04-world.png`、`skilled-04b-world-low.png`、`world-opt-report.json` |
| 人物叙事 | 完整经过惊讶、选择 A、柔和、选择 B、忧虑、结局；`choiceCount=2`、`ended=true`、`progress=1`；实时指标快照 | `skilled-05-story.png`、`skilled-05b-story-soft.png`、`skilled-05c-story-worried.png`、`skilled-05d-story-ending.png` |
| 网页游戏 | 开始、方向移动、冲刺、暂停时间冻结、重开归零、路由离开停止、跨路由键盘隔离 | `skilled-06-game.png` |
| 移动长页 | 真实触摸光点、instant 滚动到 `scrollY=1711`、进度 `0.8126`、3 章入场、吸顶进度条 `top=62`、底部导航 `bottomGap=0` | `mobile-01-story.png`、`mobile-02-scrolled.png` |

截图均位于 `evidence/screenshots/`。最终人工看图复核了首页、三幕/播放中转场、3D 高低画质、人物四种状态与结局、游戏、移动首屏和滚动帧；没有把“无报错”当作视觉通过。

## 4. 自动门禁

`playwright-report.json` 的最终字段：

```text
noRuntimeErrors  dependencies  noOverflow
storyBranches    gamePause      gameRestart
firstPerson      cleanup        desktopStages
mobileNav        mobileSticky   mobileScroll
= true；pass = true
```

技能版桌面、技能版移动、基线桌面三组均为：

- `pageErrors = 0`
- `consoleErrors = 0`
- `requestFailures = 0`
- `overflow = false`

## 5. 最终性能采样

| 场景 | 平均 FPS | 平均帧间隔 | p95 帧间隔 | >50 ms 帧 |
|---|---:|---:|---:|---:|
| 技能版转场 | 60.0 | 16.67 ms | 16.8 ms | 0 |
| 技能版 3D 高画质 | 7.1 | 140.19 ms | 183.3 ms | 17/17 |
| 技能版 3D 低画质 | 13.1 | 76.08 ms | 83.4 ms | 23/23 |
| 技能版游戏 | 53.8 | 18.60 ms | 33.3 ms | 0 |
| 技能版移动页 | 43.7 | 22.86 ms | 33.4 ms | 0 |
| 基线转场 | 58.3 | 17.15 ms | 16.7 ms | 0 |
| 基线轻量视觉场景 | 48.2 | 20.74 ms | 33.4 ms | 0 |

3D 专项固定视角复测保留在 `world-opt-report.json`：高画质 8.8 FPS / 59 draw calls / 66 对象，低画质 15.4 FPS / 56 draw calls / 63 对象。它与整站采样时的镜头、录屏和测试阶段不同，不应混为同一次数据。

## 6. 证据完整性与边界

- 最终录屏：`skill-guided-desktop.webm`、`skill-guided-mobile.webm`、`baseline-desktop.webm`。
- 桌面 trace：`evidence/traces/skilled-desktop-trace.zip`。
- 通用捕获：`evidence/capture-final/`。
- 独立审查：`research/motion-independent-review.md`、`research/final-independent-review.md`。
- 旧白块、旧移动导航和旧 3D 视角的诊断截图不用于代表最终效果；打包只保留最终证据和有说明价值的独立审查材料。
- Playwright 录屏无音轨；主整站脚本没有点击声音开关，`audioStarts=0`，独立移动测试另行验证了开关状态。Web Audio 和原创 WAV 已分别实现/生成，但真实发声与听感未验收。
