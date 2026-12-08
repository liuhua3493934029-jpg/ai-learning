---
name: immersive-audio
display_name: "沉浸音频设计"
description: 为沉浸式网站、互动叙事和网页游戏设计背景音乐、环境声、交互音效、Web Audio 声画同步、淡入淡出、暂停恢复、静音与音频授权管理。涉及浏览器自动播放限制、程序化音频、音量分层、音频素材许可或自动化音频验证时使用。
---

# 沉浸音频设计

## 标准流程

1. 建立声音分层：BGM、环境、交互、关键演出。写出每层目的、循环点、相对电平、触发和停止条件。
2. 只在用户手势后创建/resume AudioContext；默认不自动播放。提供全局静音，并保留用户选择。
3. 使用 AudioContext 时钟调度关键音效；视觉事件与音频共享事件 ID/时间线。不要以不精确的嵌套 setTimeout 声称帧级同步。
4. 音量变化用 GainNode 平滑 ramp，避免爆音。路由离开、暂停、后台标签页和重播都要处理节点生命周期。
5. 记录素材名称、作者、来源 URL、许可证、修改方式、获取日期和必要署名。原创程序化音频也记录生成脚本与种子。
6. 可用 `python3 scripts/generate_audio.py output.wav --kind ambient --seconds 4 --seed 20261207` 生成原创 PCM 原型；原型不是最终混音质量保证。

## 技术选型

Web Audio：分层混音、精确调度、短音效和空间化。HTMLAudio：简单长音乐流式播放。外部音频资产优先本地托管、压缩并提供循环/加载失败处理。不要未经许可抓取影视/游戏音乐。

## 正反例与失败

正面：点击进入后声音渐入；收集事件同时触发粒子和短音；静音后所有层停止；许可证台账可定位每个文件。
反面：页面加载即播放；每次交互创建永不释放的 AudioContext；静音只把图标划线；以 Playwright 录屏无声宣称音频通过。

自动验收只能检查 context 状态、节点连通、AnalyserNode 电平、事件时间戳和静音逻辑。Playwright 视频无音轨；听感、响度平衡和真实声画同步必须人工复核，未复核须明确标注。

详见 [references/workflow.md](references/workflow.md)、[references/acceptance.md](references/acceptance.md)、[references/sources.md](references/sources.md)。
