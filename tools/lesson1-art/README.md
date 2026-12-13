# 第一课：石材与木料细节
`deepen-atlas.py` 在原 1024×1024 图集的八个实体材质格内加小幅度的绘纹（石板、水磨石墙、木柱及木板），保留原 alpha、格边、其他材质、角色、地物和顶点。运行时使用一张同尺寸 WebP、相同像素格式及 mipmap；不增加几何、绘制批次、采样次数或运行时特效。默认传输多约 220 KiB（不重复加载两张），下载与解码开销不视为零。仅轻量材质升级，不重做场景构图。问号参数 `kingdomArt=phase2` 独立换回第二轮纹理；`kingdomArt=original` 同时切回原始光照和原纹理。预览无新图集或离线缺文件时沿用原图。

复现（Python 3、Pillow、NumPy）：

```sh
python tools/lesson1-art/deepen-atlas.py space-world-assets/kingdom/atlas.webp /tmp/atlas-detail.webp
```
