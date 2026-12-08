# 许栀动态立绘修复实验

`/dusk-model-lab/` 支持三种检查环境。修复前后的 16 秒用同一头肩近景、背景和时间索引播放。多方向动作展示新版左右转头、抬头低头、左右歪头、回弹和复合动作，也允许手动组合。教室对白在已认可的教室环境重播原 A 声线的一句对白。手机可在同一帧切换前后版本。

## 模型与编辑

本实验的网页和可编辑模型使用 Blender 与 glTF。旧版为 `a641b1b` 的 `/dusk-model/`。旧头部和颈部接受不同变形，因此在实际侧看关键帧分离。补绘后，发冠、系点与上颈共享头部驱动，发尾的跟随随离根部的距离增加。颈部下沿继续连接胸口和衣领原画。利用浅色底与深色底复核发束边缘。原生 Inochi Creator 试件单独交付。 [Cubism 分层](https://docs.live2d.com/en/cubism-editor-tutorials/psd/) · [变形器](https://docs.live2d.com/en/cubism-editor-tutorials/deformer/) · [父子层级](https://docs.live2d.com/en/cubism-editor-manual/system-of-parent-child-relation/)

源包含六张修复的注册图层、源贴图、原时间轴及新动作组。解决衣领和发束残迹时延用同一画布、动作幅度和镜头尺寸。下列命令在 Blender 4.3.2 重建可编辑模型及网页 GLB。

```sh
python3 dusk-model-lab/tools/prepare_art.py <旧贴图目录> <修复原画目录> <构建贴图目录>
blender -b -t 2 --python-exit-code 1 --python dusk-model-lab/tools/build_repair.py -- <旧版.blend> <构建贴图目录>/scene.json <输出目录>
```

将生成的 `xu-zhi-linked.glb` 放入 `dusk-model-lab/assets/`。工具目录中的 `poses.json` 为播放范围、动作和角度检查点。网页构建沿用 Three.js 0.179.1 与 esbuild 0.25.10。

```sh
npm install --no-save --no-package-lock three@0.179.1 esbuild@0.25.10
npx esbuild dusk-model-lab/tools/lab-viewer.js --bundle --format=esm --minify --legal-comments=eof --outfile=dusk-model-lab/vendor/lab-viewer.js
sed -i 's/[[:blank:]]*$//' dusk-model-lab/vendor/lab-viewer.js
python3 -m http.server 3000
```

素材沿用许栀的已有原画，补绘采用本项目生成素材。工具许可与原图授权记录随交付归档。 [原角色与音频素材许可](../dusk-classroom/assets/ASSETS.md) · [Three.js 许可](vendor/THREE-LICENSE.txt) · [Blender 许可](https://www.blender.org/about/license/) · [OpenAI 使用条款](https://openai.com/policies/terms-of-use/)
