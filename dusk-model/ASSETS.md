# 角色、环境与工具来源

| 项目 | 制作与授权 |
| --- | --- |
| 许栀原画、服装和道具 | 使用上一版认可的立绘及对应的放松姿势。用户提供人物视觉基准。原始设定图公开分发权沿用项目既有记录，仍待核实。 [既有美术档案](../dusk-classroom/assets/ASSETS.md) |
| 颈部、衣身、肩包、马尾和缎带 | 从认可的原画分层，使用同一角色的 ImageGen 绘画补齐原先被遮挡的颈部、书包和衣服。源包保留图层、原始生成图与来源文件标识。 [OpenAI 使用条款](https://openai.com/policies/terms-of-use/) |
| 伸手、抬臂和手势 | ImageGen 图像 `exec-675c7583-f865-4896-a455-7763fcf15ca0.png`、`exec-a5e6426d-2515-42cc-911b-1b809010f43a.png`、`exec-b0bf2ac2-8f5a-4ca2-8320-43281f77609a.png`、`exec-fb12316b-815a-4c91-b6df-baa1ebf93b47.png`。校准制服，补绘腕部和袖口，并保留全手替换画。 [OpenAI 使用条款](https://openai.com/policies/terms-of-use/) |
| 眼口、转头和独立虹膜 | 基于认可立绘分离图层，使用 ImageGen 重绘半闭眼、视线、嘴形和侧转观察画，再对齐到原画。源包的 `provenance/face.md` 逐项记录生成文件。 [OpenAI 使用条款](https://openai.com/policies/terms-of-use/) |
| 教室和缎带装饰 | 沿用 `classroom-golden-wide.webp`、`classroom-golden-portrait.webp` 和 `bow-ornament.webp`。 [既有美术档案](../dusk-classroom/assets/ASSETS.md) |
| 日语语音 | 复用已选 A 声线的原始 `voice-dusk-closing-3.mp3`，署名 `AivisSpeech: みちのくあいり`。模型 v1.0.0 由こずかた学園及 Aivis Project 制作，声音由上戸恵里提供，许可为 ACML 1.0。 [官方模型卡](https://hub.aivis-project.com/aivm-models/1b2830f4-8cf1-4184-a0d9-3a1bace3a844) · [ACML 1.0](https://github.com/Aivis-Project/ACML/blob/master/ACML-1.0.md) |
| 界面字形 | Noto Serif CJK SC 2.003，SIL Open Font License 1.1。由项目现有的同一字体补齐动作控制字段所需字形。 [许可](../dusk-classroom/assets/OFL.txt) · [字体上游](https://github.com/notofonts/noto-cjk/tree/Serif2.003/Serif) |

| 工具 | 实际使用和许可 |
| --- | --- |
| Blender 4.3.2 | 制作、动画、工程打包、glTF 导出和透明底渲染。Blender 采用 GPL。 [Blender 许可](https://www.blender.org/about/license/) · [glTF 导出](https://docs.blender.org/manual/en/latest/addons/import_export/scene_gltf2.html) |
| GIMP 3.0.4 | 打开和验证 OpenRaster，导出及回读 PSD。GPL-3.0-or-later。 [GIMP 许可](https://www.gimp.org/about/COPYING/) |
| Three.js 0.179.1、esbuild 0.25.10 | 加载和播放导出的 glTF 及构建独立运行模块。MIT。 [Three.js 许可](vendor/THREE-LICENSE.txt) · [esbuild 许可](https://github.com/evanw/esbuild/blob/v0.25.10/LICENSE.md) |
| Python、Pillow、NumPy、SciPy | 原画遮罩、像素配准、袖笼参数和导出重建误差。 [PSF](https://docs.python.org/3/license.html) · [Pillow](https://pillow.readthedocs.io/en/stable/about.html#license) · [NumPy](https://numpy.org/doc/stable/license.html) · [SciPy](https://scipy.org/license/) |
| Chromium、Playwright 与 FFmpeg | 在真实浏览器输出双视口画面，录取浏览器播放声音，逐帧检查和封装成片。 [Chromium](https://www.chromium.org/Home/chromium-security/security-faq/#i-would-like-to-know-what-software-license-chromium-is-released-under) · [Playwright Apache-2.0](https://github.com/microsoft/playwright/blob/main/LICENSE) · [FFmpeg 许可](https://ffmpeg.org/legal.html) |

制作前核查了 Cubism 的分层和导出流程。当前机器为 Debian，Cubism Editor 的官方兼容系统为 Windows 和 macOS，Web SDK 需要编辑器导出的模型。正式交付采用 Blender 与 glTF。核查中另实测可启动 Linux 版 Inochi Creator 0.8.6。 [分层工作流](https://docs.live2d.com/en/cubism-editor-manual/divide-the-material/) · [系统要求](https://www.live2d.com/en/cubism/download/spec/) · [编辑器许可](https://www.live2d.com/eula/live2D-editor-software-license-agreement_en.html) · [Web 模型格式](https://docs.live2d.com/en/cubism-sdk-manual/model-web/) · [Inochi Creator BSD-2-Clause](https://github.com/Inochi2D/inochi-creator/blob/v0.8.6/LICENSE)
