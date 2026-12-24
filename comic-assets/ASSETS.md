# 《夜线》素材与授权

网页从本仓库读取以下文件。外部下载用于制作，现场翻页和离线预览均使用仓库里的副本。

## 实际使用的网络素材

| 网页文件 | 作者与原件 | 用途与处理 | 授权与来源 |
| --- | --- | --- | --- |
| `art/skyline.webp` | ╬ಠ益ಠ)（Flickr 用户 generalec），*2015-01-17 Skyline in Tokyo* | 裁切、灰度化、色阶分层和 WebP 压缩，用于第 2 页城市插格和第 6 页背景 | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)，[Wikimedia Commons 原件](https://commons.wikimedia.org/wiki/File:2015-01-17_Skyline_in_Tokyo.jpg) |
| `audio/page.mp3`、`audio/open.mp3`、`audio/pull.mp3`、`audio/catch.mp3` | Kenney，`bookFlip2.ogg`、`bookOpen.ogg`、`bookFlip3.ogg`、`bookPlace2.ogg` | 翻页、开封、抽纸和接信。调整速度、滤波和音量后统一编码 | [官方 CC0 素材页](https://kenney.nl/assets/rpg-audio)，[OpenGameArt 下载来源](https://opengameart.org/content/50-rpg-sound-effects) |
| `audio/land.mp3` | Kenney，`footstep_concrete_001.ogg`、`impactGeneric_light_002.ogg` | 落地触地声，叠加合成低频短音后编码 | [官方 CC0 素材页](https://kenney.nl/assets/impact-sounds)，[CC0 Sounds 镜像](https://cc0-sounds.exi.software/collection/kenney_impactsounds/) |
| `audio/wind.mp3` | sqeeeek，*wind_gust_short_sqeeeek.wav* | 取公开试听片段，截短、滤波、增益并淡入淡出 | [Freesound 原件与 CC0](https://freesound.org/people/sqeeeek/sounds/381853/) |
| `audio/turn.mp3`、`audio/jump.mp3` | qubodup，*Swipe Whoosh* | 取公开试听片段，分别加速和减速、滤波、编码为回头与破风音 | [Freesound 原件与 CC0](https://freesound.org/people/qubodup/sounds/60007/) |

Kenney 官方 ZIP 在开发环境返回 403，使用了上表的 CC0 副本。Freesound 使用免登录的公开高质量试听地址。没有购买素材。

## 本课制作的画面

- 银发信使的九种完整姿势使用同一原创角色参考制作。透明 WebP 由完整绘稿抠像和裁切得到。第 2 页眼部插格也取自同一角色绘稿。
- `roofs.webp`、`drop.webp`、`street.webp` 是原创漫画底稿。纸纹、红色速度线、信封及活页使用 CSS 绘制。
- 第 1 页的围巾是 Canvas 动画，衣摆沿完整立绘连续变形。第 5 页在同一张原画的袖口处做分层旋转，再衔接握住信封的完整姿势。其余动作使用完整姿势与分镜、布料、图形层的关键帧。

## 手机转场新增素材

- `art/phone-wallpaper.webp` 是为这次转场生成的原创午夜海岸壁纸。手机桌面的状态栏、应用排布及图标在本项目内制作，图标轮廓复用站内已有符号。
- `bridge/phone-*.mp4` 是本项目用原囚室渲染器重新排演并录制的三种画幅持机镜头，`bridge/phone-offer.json` 保存对应的每帧屏幕四角。兽人、材质与反光来源沿用囚室的 CC0 记录。 [囚室素材及授权](../space-world-assets/ASSETS.md#未知囚室)
- 动效参考只用于研究连续性、速度和遮挡关系。Apple 和 StPageFlip 的界面、截图、演示、代码均未打包到网站。 [参考案例与观察](../docs/comic-handoff/motion-round-1.md#动效参考)

## 第二轮局部精修

- `art/turn-quarter.webp` 与 `art/turn-center.webp` 用本项目已有的银发信使关键帧作参考生成，再抠图并配准，增加四分之三侧脸和正面过渡。原有侧脸、最终姿态、眼部特写与城市画面继续使用原文件。
- 三个 `bridge/phone-*.mp4` 以同一套囚室场景与骨骼重新烘焙，新增镜头滚转以及竖向玻璃的推进。每个画幅为 30 帧每秒的 46 帧近景，与 `bridge/phone-offer.json` 中的屏幕四角逐帧对应。 [囚室素材及授权](../space-world-assets/ASSETS.md#未知囚室)

## 素材筛选记录

- Live2D 有完整角色和参数，但样例和 SDK 的使用条件分别适用。部分联动角色限制商业使用、改作及分发。 [Live2D 样例使用条款](https://www.live2d.com/en/learn/sample/model-terms/)
- Spine 方案会涉及相应编辑器和运行时许可。 [Spine 运行时许可](https://esotericsoftware.com/spine-runtimes-license)
- Han 试用包的像素角色有独立服装层，作者禁止公开重新分发原始素材。Kmaron 的免费资源有多种表情，开放包主要用于 RPG 和视觉小说立绘。两者都未提供这次连续的全身动作组合。 [Han 试用包](https://bluesyu.itch.io/han-free-character-sample) · [Kmaron 角色样例](https://kmaroonn.itch.io/free-sample-2d-rpg-vn-characters)
- OpenGameArt 的 CC0 模块化角色动画包和 CC BY 4.0 哥特角色可用在各自授权范围内，画风与本课高对比线描、近景手部及成人身形差别较大。 [CC0 模块化角色](https://opengameart.org/content/free-cc0-modular-animated-vector-characters-2d) · [2DPIXX 哥特角色](https://opengameart.org/content/2d-character-cartoon-gothic-for-animation)

## 《夜线》连续分镜预览

本版以本项目的银发信使原画（起跳、飞跃、降落、着地、伸手、持信）为形象和动作参考，通过 OpenAI 图像生成工具绘制以下原创分镜，输出 WebP。没有引入外部角色、第三方下载图、字体或新音频。

- `line-pickups.webp` 是三排分镜稿。第 3 页只取第一排屋沿起跳，第 5 页只取最后一排摊掌等信。中排草稿的手部不合格，不用于演出。
- `line-flight.webp`、`line-descent.webp`、`line-impact.webp` 依次为俯视越楼、仰视下落和贴地撑掌。仰视稿独立重绘。
- `line-contact.webp`、`line-letter.webp` 为指尖碰到信封的近景和接稳后端详。信封随后接入原来的课程文件。第 3 至 5 页的旧透明立绘、拼接手臂与前景围巾不再用于播放，文件仍保留以便回退。原版开场、回头、环境和音效的来源见上。
