# 第二课《未知囚室》素材审计

本次只调查第二课。核对了运行清单、实际 GLB 的网格和骨骼、原始兽人文件及浏览器脚本的动画调用。

| 对象 | 实际构成及来源 |
| --- | --- |
| 兽人身体和服装 | **改过的完整网络角色**。Quaternius Ultimate Monsters 的 Orc，经 jevfire 项目打包成 GLB。正式版保留同一个全身网格、原贴图和全部 43 根骨骼，删去分离的武器网格。原包 7,344 个三角面，网页舞台版 6,336 个。运行时改色，为抓手机微调手指比例和姿势。 [作者资源](https://quaternius.com/packs/ultimatemonsters.html) · [原始 GLB 归档](https://github.com/kikoncuo/jevfire/blob/5df83b558bf635e006d31f8f2fc2798d0e3ff051/web/public/assets/orc.glb) · CC0 1.0 |
| 兽人动作 | **原始骨骼动作与自编表演结合**。正式版实际混合 Idle、Walk、Run 和 Yes。歪头、眨眼、咧嘴、靠近与手机递出使用脚本姿势和局部形变。握手机使用原有手臂、右手和手指骨骼。原始 GLB 有 14 段动作，舞台包保留 4 段。 |
| 第一人称手 | **提取过的网络资产**。从 wriks 的 WRAD ARMS 提取右手，文件保留 50 个骨骼节点及原纹理，454 个三角面。伸手、弯指、推门和扭把手为自编动作，袖口和部分前臂由项目制作。 [WRAD ARMS](https://github.com/wwwriks/wrad-arms/tree/f3987244176c33d2c20d4f9e139980af12684d87) · CC0 1.0 |
| 囚室和走廊 | **自建空间加网络材质**。结构、管线与灯光由脚本搭建。颜色、法线和粗糙度取自 Poly Haven 与 ambientCG。 [石墙](https://polyhaven.com/a/stone_brick_wall_001) · [混凝土](https://polyhaven.com/a/concrete_floor_02) · [地面磨损](https://ambientcg.com/view?id=Concrete039) · [木板](https://polyhaven.com/a/weathered_planks) · [织物](https://polyhaven.com/a/fabric_pattern_07) · CC0 1.0 |
| 木门 | **自建模型加网络木材贴图**。门板、门框、把手及受撞后的局部形变由脚本制作。 [Weathered Planks](https://polyhaven.com/a/weathered_planks) · CC0 1.0 |
| 床、马桶、洗手台、灯罩 | **网络模型**。床架从 Poly Haven 完整模型优化到 8,573 个三角面，床垫和床品由项目制作。两件卫浴用 Prop Commons 完整模型并调整反光。工业灯保留 4,446 个三角面，灯座、管线和发光为自制。 [床架](https://polyhaven.com/a/old_bed_frame) · [马桶](https://propcommons.github.io/propcommons/assets/mattashes/toilet/v1/) · [洗手台](https://propcommons.github.io/propcommons/assets/mattashes/pedestal-basin/v1/) · [灯](https://polyhaven.com/a/industrial_wall_lamp) · CC0 1.0 |
| 横屏手机 | **自建模型加网络反射图**。机身、玻璃、按键和镜头由脚本建模。金属反射基于 HDRI，课程按玻璃投影定位。 [Studio Small 09](https://polyhaven.com/a/studio_small_09) · CC0 1.0 |
| 声音 | **现成音效与 Web Audio 合成混用**。Kenney 提供翻页、开关门、把手、脚步和撞击。AntumDeluge 的笑声经剪辑和调音。呼吸、心跳与房间底噪由脚本合成。 [RPG Audio](https://kenney.nl/assets/rpg-audio) · [Impact Sounds](https://kenney.nl/assets/impact-sounds) · [Evil Laugh](https://opengameart.org/content/evil-laugh) · CC0 1.0 |

第二课兽人原本就有完整身体、服装和作者的骨骼动画。第一课旧版把网络头部接到自制几何身体上的情况，在兽人身上没有出现。第二课的混合制作集中在第一人称袖口和手臂，以及囚室、门和手机等需要贴合演出行为的道具。 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)
