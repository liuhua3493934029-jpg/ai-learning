# 《不可能的房间》美术素材

第三方美术来自 Poly Haven 的 [CC0 1.0 公共领域素材库](https://polyhaven.com/license)。文件随站点本地加载。

| 素材及作者 | 使用方式 | 本地文件 |
| --- | --- | --- |
| [Wooden Table 02 · Serhii Khromov](https://polyhaven.com/a/wooden_table_02) | 房内的实木桌。保留完整模型，按实际占地和桌面高度调整尺寸。 | `table.glb` |
| [Painted Wooden Chair 02 · Kirill Sannikov](https://polyhaven.com/a/painted_wooden_chair_02) | 房内的带靠背木椅。保留完整模型、漆面法线与粗糙度。 | `chair.glb` |
| [Ceramic Vase 01 · James Ray Cock](https://polyhaven.com/a/ceramic_vase_01) | 桌上的白釉花瓶。采用低分辨率贴图，保留造型和光泽。 | `vase.glb` |
| [White Plaster 02 · Rob Tuytel](https://polyhaven.com/a/white_plaster_02) | 暖色墙面与窗洞石质框架的微表面。 | `plaster.webp`、`plaster-normal.webp` |
| [Floor Tiles 06 · Rob Tuytel](https://polyhaven.com/a/floor_tiles_06) | 淡化花色后的石质地砖，保留拼缝与表面起伏。 | `floor.webp`、`floor-normal.webp` |
| [Overcast Soil (Pure Sky) · Sergej Majboroda、Jarod Guest](https://polyhaven.com/a/overcast_soil_puresky) | 实拍全天空全景，用于窗外视图及室内表面反射。 | `daylight.webp` |

家具的 glTF 几何未拆解，贴图降采样、重压缩并内嵌为 GLB 文件。地砖、石膏和天空贴图使用 WebP。房间围护结构、窗框、两扇门、钥匙、图框、星空及透视标记由项目原创代码生成。运行时复用仓库已包含的 [Three.js MIT 许可](../space-worlds/vendor/THREE-LICENSE.txt)。

`nebula.webp` 将本课原有的星云算法烘焙为球面贴图，便于在低性能设备即时显示出口外的星空。恒星和发光课程载体继续由实时场景绘制。
