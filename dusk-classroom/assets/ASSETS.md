# 《黄昏教室》素材与授权

新版以用户在本次会话提供的棕发高马尾角色立绘为唯一人物参考。原始设定图的上游出处与公开分发权待核实。随附原画包收录本次生成的项目素材。ImageGen 输出适用 OpenAI 对应服务条款。 [OpenAI 使用条款](https://openai.com/policies/terms-of-use/)

| 运行素材 | 来源与制作 | 授权记录 |
| --- | --- | --- |
| `xu-zhi-golden.webp` | ImageGen 参照用户立绘重绘透明站姿。保留棕色高马尾、双黄蝴蝶结、金色交叉发夹、琥珀色眼睛、耳机、奶油开衫、校徽、格裙和兔子包挂。右手补画剧情里的板擦。 | 用户提供项目参考，本任务生成输出。 |
| `xu-zhi-golden-face.webp` | 以透明立绘的同一张脸为输入，让 ImageGen 分别画闭眼、侧视、小圆嘴和张口笑。用原立绘的发丝、鼻尖和下颌作为定位参照，只合成眼部和嘴部的局部贴图。 | 本任务生成输出。 |
| `classroom-golden-wide.webp` | ImageGen 绘制浅金夕阳下的教室，画入窗帘、浅木课桌、课本、窗边植物和剧情所需的粉笔猫。 | 本任务生成输出。 |
| `classroom-golden-portrait.webp` | ImageGen 以横版教室为参照，重画适合竖屏的机位，延续黑板猫、桌椅、窗边光线和画风。 | 本任务生成输出。 |
| `bow-ornament.webp` | ImageGen 以领结的浅金丝带为造型来源绘制框饰。运行贴图经抠图、缩放和 WebP 压缩。 | 本任务生成输出。 |
| `classroom-golden-theme.mp3` | 原创《放学后的粉笔猫》。86 BPM，20 小节，钢琴与钢片琴配器，使用 [渲染脚本](../tools/render-music.py) 合成波形、空间反射及循环尾音。 | 本任务原创音符及合成音色。 |
| 登场脚步、点击、选项和钥匙声 | [Web Audio 合成](../sound.js)。第五课交接前的星空声场沿用该课的 [声音模块](../../space-worlds/room-audio.js)。 | 第六课音效为本任务原创。第五课音频随原分支继承。 |
| `classroom-song-golden.woff` | Noto Serif CJK SC Regular 2.003。源于 Debian `fonts-noto-cjk` `1:20240730+repack1-1` 的 `NotoSerifCJK-Regular.ttc` 第 2 号面（从 0 开始），用 FontTools 生成对白及 UI 所需字形子集。 | SIL Open Font License 1.1。 [许可证](OFL.txt) · [上游字体](https://github.com/notofonts/noto-cjk/tree/Serif2.003/Serif) |

插画均来自本次 ImageGen 生成，运行用的图像、字体和音频由站点本地提供。解压交付的 `dusk-golden-art-sources.zip` 后，用 `python3 dusk-classroom/tools/prepare-art.py <原画目录>` 可重建运行贴图。贴图工具使用 Pillow、NumPy 和 SciPy。配乐工具额外使用 FFmpeg。

| 原画文件 | SHA-256 |
| --- | --- |
| `classroom-wide.png` | `283dc1efbd4c781cd8119708a3850ad19619a7212cf70ef198a0e435cf35a5a2` |
| `classroom-portrait.png` | `3972186269565b99d03d8e3d3e12b97bb3c6076aed55b9895a03cd213a5991d0` |
| `xu-zhi.png` | `a7c642cd8493271f20478309c6cb175ec7edf5607c00137ad2ab93ede1143ae6` |
| `xu-zhi-blink.png` | `62b014e0e342d96fcecface3e6de00fba71a9819e322317e1a9f9f06d688ed44` |
| `xu-zhi-glance.png` | `353084b7504c8cb537517f55574bb7f2f51e9707354603d857120182c557317b` |
| `xu-zhi-smile.png` | `55a2aa592bbd71876cf190f60476c7966329610e4d998c8c6b0a20517432f89b` |
| `bow-ornament.png` | `0970eb0299524ab670ecc5cc6f80ea6efbfa5d37b78b266145710087c8c11780` |

## 角色动作与 A 声线

| 新增资源 | 来源与制作 | 授权记录 |
| --- | --- | --- |
| `actor-performance.webp` 与 `actor-art.js` | 由已验收透明原画、ImageGen 衣袖原画（`exec-3ecec8c0-4b8f-4617-bf61-0ffe7a6493a6.png`）和独立手势打包。举拳、板擦与握持手直接取自已验收原画。放松、思考、张掌和拢掌重绘自同一原画。 | 用户提供角色设计。增补图像为本任务生成输出，适用 OpenAI 对应条款。 [OpenAI 使用条款](https://openai.com/policies/terms-of-use/) |
| `voice-dusk-*.mp3` 与 `voice.js` | 本任务的九句日语对白，通过 AivisSpeech Engine 1.3.1 和官方 AIVMX v1.0.0 生成。由原声计算 60 Hz 嘴部开合值。 | 模型采用 ACML 1.0。声音由上戸恵里提供，模型由こずかた学園项目及 Aivis Project 制作。署名采用 `AivisSpeech: みちのくあいり`。 [官方模型卡](https://hub.aivis-project.com/aivm-models/1b2830f4-8cf1-4184-a0d9-3a1bace3a844) · [ACML 1.0](https://github.com/Aivis-Project/ACML/blob/master/ACML-1.0.md) |

随动作用的 `dusk-motion-sources.zip` 提供原画、关节配准图、四类新手势与语音原档及台词。可用 `python3 dusk-classroom/tools/prepare-performance.py <已验收立绘> <衣袖原画> <手势素材目录>` 重建动作图集。现有背景与对白框素材的来源见上表。

## 《放学后的五分钟》

| 运行素材 | 来源与制作 | 许可 |
| --- | --- | --- |
| `five/window.webp`、`five/puff.webp` | ImageGen 参照已认可的许栀透明原画做望窗与鼓颊。后续只合成头颈或指定脸部遮罩内的绘制内容。 | 项目生成输出，人物初始参考图的公开分发权仍待核实。 [OpenAI 使用条款](https://openai.com/policies/terms-of-use/) |
| `five/chalk.webp`、`five/withdraw*.webp` 与 `five/cg-mouth-*.webp` | ImageGen 参照已有教室与双端剧情 CG 制作粉笔和收手插镜。透明嘴部贴片和收手关键帧使用原插画同一画面坐标。 | 项目生成输出。 [OpenAI 使用条款](https://openai.com/policies/terms-of-use/) |
| `five/{touch,catch,grip,pull,sweep,raise,lift,offer}*.webp` 与 `five/meta-mouth-*.webp` | 基于当前人物 ImageGen 姿态绘制与局部编辑。统一 1024 × 1536 坐标，前指、身体、嘴套分别输出。触点在关键姿势上实测，供运行时对齐实际界面。 | 项目生成输出。 [OpenAI 使用条款](https://openai.com/policies/terms-of-use/) |
| `five/starlight.webp` | 独立试玩序幕沿用星空主题现有 `space-assets/station.webp`。从第五课内进入时，使用原读页的实际画面。 | 沿用网站已有星空素材。 |
| `voice-five-*.mp3` 与 `voice.js` | AivisSpeech Engine 1.3.1 本地生成，日文口语适配正式中文剧本。60 Hz 口型从最终 MP3 的解码波形计算。署名为 **AivisSpeech: みちのくあいり**。 | 模型 ACML 1.0，版本 1.0.0。音源由上戸恵里提供，模型由こずかた学園プロジェクト与 Aivis Project 制作。 [官方模型卡](https://hub.aivis-project.com/aivm-models/1b2830f4-8cf1-4184-a0d9-3a1bace3a844) · [ACML 1.0](https://github.com/Aivis-Project/ACML/blob/master/ACML-1.0.md) |
| `classroom-song-golden.woff` | 在原 Noto Serif CJK SC 2.003 子集中补齐正式台词和按钮文字，共 378 个字符。 | SIL Open Font License 1.1。 [许可证](OFL.txt) |

## 最终演出精修

| 运行素材 | 来源与制作 | 许可 |
| --- | --- | --- |
| `polish/expression.webp`、`polish/expression-speech.webp`、`polish/meta-*.webp` | ImageGen 以批准正脸编辑两张四格表情和一张四格嘴型。按发夹、发根、刘海和嘴角定位，重新导出八组表情、四种开口和终幕嘴型。生成文件分别为 `exec-2a447787-adc6-44fe-a12a-f859338406a3.png`、`exec-6db247ff-a0c5-4bbe-9122-df5031810b44.png` 和 `exec-424fc91a-af68-4dfe-8bb2-f951b7e0092d.png`。 | 项目生成输出。最初人物设定图的公开分发权待核实。 [OpenAI 使用条款](https://openai.com/policies/terms-of-use/) |
| `polish/ask-lower.webp` | ImageGen 编辑批准伸手姿势，生成回收手腕的中间原画 `exec-92da4372-3971-4fd9-9f31-ac51cb77bf6d.png`。只在原立绘左侧袖口、手和包的遮挡处合成。脸和其余轮廓沿用批准画稿。 | 项目生成输出。 [OpenAI 使用条款](https://openai.com/policies/terms-of-use/) |
| `polish/chalk-hand.webp` 和 `polish/chalk-stub.webp` | 复用上一轮的原创透明持笔画稿 `exec-5b8b408f-0e08-4e10-b68c-5be09b1496eb.png`。以完整手为单位在原黑板上做关键帧，粉笔笔尖与两道新笔迹共用同一坐标。 | 项目生成输出。 [OpenAI 使用条款](https://openai.com/policies/terms-of-use/) |
| `direction/rest-rig.webp` 与 `rig-assist.js` | 从仓库原有 `dusk-model-lab/assets/xu-zhi-linked.glb` 和同源可编辑原画提取校服、下颈、前发、马尾、丝带分层及形态键。WebGL 只在正面放松姿势输出呼吸和发梢跟随。 | 项目既有 Blender 自制模型及批准人物画稿。 [Blender 许可](https://www.blender.org/about/license/) |
| `beyond-the-afternoon-score.mp3` 与 `beyond-the-afternoon-cue.mp3` | 秋蝉本次提供的原创《Beyond the Afternoon》。原附件 `beyond-the-afternoon.mp3` SHA-256 为 `41c2b4476ecc1f566afc1e6e688ce5f82cf3ba59e62af69c2b60c296d74e795a`。主曲保留完整结构，减 7.3 dB 后转码。终幕提示取自 159.30–162.95 秒并短淡入淡出。 | 本次项目委托接入，原始附件保留。未附额外公开发行条款。 |
