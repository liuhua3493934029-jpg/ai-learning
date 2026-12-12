# 星空主题场景素材

[catalog.json](catalog.json) 按场景记录本地相对路径。添加新场景时，为模型、纹理和声音各建立一组文件，并在这里登记作者、原始资源、许可证和处理方式。页面从本地读取这些文件，单文件预览会内嵌目录中的资源。

## 童话王国

| 网页实际使用 | 来源 | 授权与处理 |
| --- | --- | --- |
| 国王 King、村民 Farmer | Quaternius [Ultimate Modular Men](https://quaternius.com/packs/ultimatemodularcharacters.html) | CC0 1.0。完整头、颈、身体、服饰及原骨骼。重新着色，国王的原皇冠被加冕道具替代。村民使用原始 Walk。 |
| 公主 Witch | Quaternius [Ultimate Modular Women](https://quaternius.com/packs/ultimatemodularwomen.html) | CC0 1.0。完整体型、衣袖、裙装与骨骼，去掉宽檐帽主体，保留金色头饰。两个王室角色以 Idle_Neutral 为起点，在原骨骼上编排低头、坐姿、手臂及手指动作。 |
| 主街的 Half-Timbered Townhouse、Half-Timbered Tavern 和 Thatched Storybook Cottage | Shuriken Studio [Medieval Village](https://shuriken.studio/kits/medieval-village) | [Shuriken Free Model License](https://shuriken.studio/legal/models)。整栋建筑并入场景，去掉茅草屋自带的方形地块，统一颜色。作者披露制作使用了 AI 工具。 |
| 城堡前方的 Castle Gatehouse，工坊外壳 Blacksmith Workshop 及书房外壳 Half-Timbered Townhouse | Shuriken Studio 同系列素材 [城门](https://shuriken.studio/models/buildings/castle-gatehouse)、[铁匠铺](https://shuriken.studio/models/buildings/blacksmith-workshop)、[木构联排屋](https://shuriken.studio/models/buildings/half-timbered-townhouse) | 同上。使用整座城门。两栋穿窗房沿用作者的墙体、木构和屋顶，按航线切出通道并移除书房原模型的横隔板。可穿行的室内布局与窗框仍由项目制作。高塔、城堡主体和王座厅墙体沿用项目内原场景。 |
| 近景枫树 MapleTree_4、桦树 BirchTree_4 与城堡后坡新林 | Quaternius [Ultimate Stylized Nature](https://quaternius.com/packs/ultimatestylizednature.html) | CC0 1.0。保留整棵树的结构并在烘焙时简化。 |
| 松树 Pine_2、蕨类、花丛、草与岩石 | Quaternius [Stylized Nature MegaKit](https://quaternius.com/packs/stylizednaturemegakit.html) | CC0 1.0。保留材质与轮廓，烘焙色彩、透明及细节级别。 |
| 篱笆、手推车、工坊和书房家具、书册、烛台、旗帜、吊灯与提灯 | Quaternius [Medieval Village MegaKit](https://quaternius.com/packs/medievalvillagemegakit.html) 及 [Fantasy Props MegaKit](https://quaternius.com/packs/fantasypropsmegakit.html) | CC0 1.0。完整道具在烘焙时合批。 |
| 远处风车、水磨、钟楼和外围民居 | Kay Lousberg [KayKit Medieval Hexagon Pack](https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0/tree/84fa4e91af6a88989be7c99e0891cede11f2ca38) | CC0 1.0。整栋建筑，蓝色变体。 |
| 小镇喷泉 fountain-round | Kenney [Fantasy Town Kit 2.0](https://kenney.nl/assets/fantasy-town-kit) | CC0 1.0。保留石砌轮廓，调整尺寸及水面颜色。 |

笔记本及阅读界面、书桌、阳光、远山与大部分远景树林、桥和河流、云海、城堡王座及航线相关结构由项目制作。风、推进、流水、鸟鸣、城堡回声和室内底噪由 Web Audio 合成。

`kingdom/world.bin.gz`、`kingdom/atlas.webp` 和 `kingdom/cast.bin.gz` 是网站单独加载的第一课资源。角色包保存网格、绑定权重，以及从完整骨骼动画取样的旋转和位移。浏览器在相邻取样间插值，正向和反向共用同一组动作。原始模型和 ZIP 无需随站发布。Shuriken 的原始模型仅放在素材工作目录，禁止单独分发。

### 重新烘焙

Quaternius 源文件来自 [FreeModels 归档](https://github.com/agentkaerf/FreeModels/tree/db3df04d1e4714298a09510b26fb6de6645138a2)。将 quater-use.zip、kaykit.zip 和 kenney.zip 放在同一目录，再将 Shuriken 的 Medieval Village GLB 解压到此目录下的 medieval-village。从 Quaternius 归档解出 King.gltf、Witch.gltf、Farmer.gltf 的 Individual Characters/glTF 版本，放在同一角色输入目录。工具依赖 NumPy、Pillow、Three.js r160 和 meshoptimizer 1.3。

```sh
python tools/kingdom-import.py /path/to/packs /tmp/kingdom-kit
node tools/kingdom-bake.cjs /tmp/kingdom-kit space-world-assets/kingdom
node tools/kingdom-cast.mjs /path/to/characters space-world-assets/kingdom/cast.bin.gz
```

### 试用与未采用的素材

- 已取得 [Modular Character Outfits – Fantasy](https://quaternius.com/packs/modularcharacteroutfitsfantasy.html)。Peasant 和 Ranger 有完整角色，采用另一套关节命名，所取服装 glTF 文件没有内置动作。正式版采用同作者 Ultimate Modular 套件中更匹配白发国王、童话服装和原始走路动作的角色。
- 到浏览器独立样板试看过 Ultimate Modular Women 的 Formal，最终采用与王室服装颜色和袖子轮廓更一致的 Witch。
- [Sketchfab FREE Fantasy Castle](https://sketchfab.com/3d-models/free-fantasy-castle-medieval-game-environment-6d2b1820bbd740c69b3d5bffd4b51976) 标注 CC BY 4.0，官方模型下载接口返回 401，需要已授权账户。[Fab Stylized Medieval Castle](https://www.fab.com/listings/cad7c22a-7fac-41e4-9d6a-e85ce6b512af) 是 Fab Standard License 付费项。两者均未进入网页。

## 未知囚室

| 文件 | 作者与来源 | 许可 | 处理方式 |
| --- | --- | --- | --- |
| `orc-stage.glb` | Quaternius，[Ultimate Monsters](https://quaternius.com/packs/ultimatemonsters.html) 的 Orc。采用 [jevfire 打包的 GLB](https://github.com/kikoncuo/jevfire/blob/5df83b558bf635e006d31f8f2fc2798d0e3ff051/web/public/assets/orc.glb) | CC0 1.0 | 运行版保留可见网格、贴图、骨骼和 Idle、Walk、Run、Yes，只剔除演出未用的武器网格和十段动画。原始副本保存在 `orc.glb`。 |
| `iron-bed.glb` | Luca B，[Old Bed Frame](https://polyhaven.com/a/old_bed_frame)，Poly Haven | CC0 1.0 | 保留床架、锈迹和外露铁丝。移除床垫下方的网格，将约 5 万三角面减至约 8600 面，贴图内嵌到 GLB。 |
| `porcelain-toilet.glb`、`pedestal-basin.glb` | mattashes，[Toilet, close-coupled v1](https://propcommons.github.io/propcommons/assets/mattashes/toilet/v1/)、[Basin on a pedestal v1](https://propcommons.github.io/propcommons/assets/mattashes/pedestal-basin/v1/)，Prop Commons | CC0 1.0 | 本地保存原模型。场景里调整尺寸、摆放、陶瓷与金属的反光。 |
| `right-hand.glb` | wriks，[WRAD ARMS](https://github.com/wwwriks/wrad-arms/tree/f3987244176c33d2c20d4f9e139980af12684d87) | CC0 1.0 | 提取右手网格，保留手指骨骼和原贴图。推门、握把手的姿势由场景编排。 |
| `stone*.webp`、`concrete*.webp`、`weathered-wood*.webp`、`woven-normal.webp` | Poly Haven，[Stone Brick Wall 001](https://polyhaven.com/a/stone_brick_wall_001)、[Concrete Floor 02](https://polyhaven.com/a/concrete_floor_02)、[Weathered Planks](https://polyhaven.com/a/weathered_planks)、[Fabric Pattern 07](https://polyhaven.com/a/fabric_pattern_07) | CC0 1.0 | 漫反射、OpenGL 法线与粗糙度贴图转换为 WebP。木纹用于门板，织物法线用于床品和袖口。 |
| `worn-concrete*.webp` | Lennart Demes / ambientCG，[Concrete 039](https://ambientcg.com/view?id=Concrete039) | CC0 1.0 | 走廊和囚室地面使用摄影测量贴图。转成 2048 像素颜色、1280 像素 OpenGL 法线和 1024 像素粗糙度，减弱最低粗糙度区域的镜面反光。 |
| `caged-lamp.glb` | Kuutti Siitonen，[Industrial Wall Lamp](https://polyhaven.com/a/industrial_wall_lamp)，Poly Haven | CC0 1.0 | 4446 个三角面，材质贴图内嵌。以灯罩法线和透明度表现玻璃，灯罩亮度沿用撞门事件。 |
| `phone-reflection.webp` | Sergej Majboroda，[Studio Small 09](https://polyhaven.com/a/studio_small_09)，Poly Haven | CC0 1.0 | 将 1K HDRI 转为 512 × 256 的反射贴图，仅用于手机金属和镜头。 |
| `light-cache.bin.gz` | 由本项目的囚室场景和 `phone-reflection.webp` 烘焙 | CC0 1.0 | 保存顶灯原有的 512 × 512 固定阴影，以及手机使用的半精度反光图。原始灯光和反射贴图可在浏览器内重新计算。兽人的走廊投影仍随动作实时更新。 |
| `page.mp3`、`creak.mp3`、`shut.mp3`、`latch.mp3` | Kenney，[RPG Audio](https://kenney.nl/assets/rpg-audio) 的 bookFlip2、creak2、doorClose_2、metalLatch | CC0 1.0 | 原始 Ogg 转为单声道 MP3。 |
| `step-a.mp3`、`step-b.mp3`、`knock.mp3`、`slam.mp3`、`heavy-step.mp3`、`wall-hit.mp3` | Kenney，[Impact Sounds](https://kenney.nl/assets/impact-sounds) 的 footstep_concrete_001、footstep_concrete_004、impactWood_medium_002、impactWood_heavy_001、footstep_wood_004、impactWood_heavy_004 | CC0 1.0 | 原始 Ogg 转为单声道 MP3，场景按镜头和距离混音。 |
| `orc-chuckle.mp3` | AntumDeluge，[Evil Laugh](https://opengameart.org/content/evil-laugh)，OpenGameArt | CC0 1.0 | 从 `laugh-evil-1.ogg` 截出一小段，调整音色和音量，用在兽人停下来打量观众时。 |

CC0 文件可复用，署名为自愿。许可证全文见 [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/legalcode)。

走廊、囚室布局、灯座与管线、木门和局部变形、床品、右手的袖口与动作、翻页入口、头戴摄影机路线、手机模型与持握动作，以及呼吸、心跳和室内底噪为本项目制作。课程文字和操作来自网站已有课程。

### 素材筛选记录

- 在相同的进门、床边和撞门镜头里比较了旧地面、Concrete 039 和 Concrete 048。039 的磨损和粗糙度变化在掠射光下更容易读到。048 在同样的光线下显得平整干净。见 [Concrete 048](https://ambientcg.com/view?id=Concrete048) 和 [ambientCG 许可](https://docs.ambientcg.com/license/)。
- 实景试渲染了两款 Poly Haven 工业灯。选用的壁灯可以接到原场景顶灯灯座上，护罩和玻璃纹理也能在镜头里辨认。管灯本体适合立装，倒装后镜头里只剩一个小轮廓。见 [Industrial Pipe Lamp](https://polyhaven.com/a/industrial_pipe_lamp) 和 [Poly Haven 许可](https://polyhaven.com/license)。
- Sketchfab 两套候选场景均为 CC BY 4.0，使用时须署名。官方文件下载接口返回 HTTP 401，需要账户认证。公开页面可预览，下载文件和网页运行表现尚未验证。见 Esm 3d designer 的 [Decaying Prison Cell Interior](https://sketchfab.com/3d-models/decaying-prison-cell-interior-8d651244f1f74cfdbf8d4d95e5090e6d)、Andrew Jepson 的 [Medieval Underground Dungeon](https://sketchfab.com/3d-models/medieval-underground-dungeon-modular-asset-kit-4cf57713a01a443b988f5a9ef5c1eda0) 和 [Sketchfab 下载接口](https://sketchfab.com/developers/download-api/downloading-models)。
- Fab 的 Basement Jail Storage or Cell Pack 3 标价销售。免费 Medieval Dungeon 提供 Unreal Engine 项目格式，需要领取后从引擎导出并重新验证材质。见 [付费囚室套件](https://www.fab.com/listings/15e4d621-74b6-4e3a-9bb8-a315672c8e06) 和 [免费地牢项目](https://www.fab.com/listings/c13bd0dc-ac4d-4595-b284-f81386b2e6ef?lang=en)。
- 在囚室近景试渲染了 Grab3D 标注 CC0 的写实兽人。试用的 GLB 约 13.9 MB、30 万个三角面，衣物和肤质细节更多，只有走和跑两段动画，也缺少独立手指关节。现用角色约 7344 个三角面，手部骨骼可以驱动手机握姿。见 [Grab3D Orc](https://grab3d.com/models/characters/orc/)。

## 运行库

`space-worlds/vendor/three-gltf.min.js` 是 [Three.js r160.1](https://www.npmjs.com/package/three/v/0.160.1) 与同版本的 GLTFLoader、RoundedBoxGeometry、SkeletonUtils、BufferGeometryUtils 的本地 IIFE 包，由 esbuild 打包为全局 `SpaceWorld3D`。网站直接读取静态文件。许可证与版权声明见 [THREE-LICENSE.txt](../space-worlds/vendor/THREE-LICENSE.txt)。
