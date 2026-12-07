# 黄昏教室 · 许栀动作演示

`/dusk-model/` 是独立的人物模型演示。点击「播放」可看完一次约 16 秒的表演。进度条可暂停拖动，三个片段按钮分别跳到转头、伸手和收手。演示使用原有日语配音、横竖版教室及角色美术。

## 可编辑工程

- `xu-zhi.blend` 是 Blender 4.3.2 工程，贴图已打包。按 24 帧/秒制作，包含原画视口相机、时间轴节拍标记、可编辑的网格形态与曲线。画面左侧是许栀的右臂。`Wrist control` 控制所有手部替换画的同一腕点。
- `xuzhi-layered-art.ora` 是 1024 × 1536 的分层原画，含制服、马尾、缎带、颈部和书包补绘、三个袖形及整手差分。源包也带面部 OpenRaster 和可重画的眼白、虹膜与孔径遮罩。另附便于打开素材层的 PSD。
- `art/scene.json` 是模型重建用的裁切图层、袖子截面、腕点、手型时序及表情时序。`art/turn-landmarks.json` 保留基于单独绘制参考的 28 对转头定位点。
- Blender 时间轴可定位 `Blackboard`、`Lift elbow`、`Palm open` 标记。在 `02 | Shoulder to wrist` 中可编辑肩肘袖笼关键形态。在 `03 | Hand drawings and face exposures` 中可以更改手腕轨迹、换手和表情。隐藏的握粉笔画可作为下一段动作的起点。

Three.js 加载导出的 glTF 动画。整只袖子在同一张连续网格上移动，三组已配准的织物绘画沿用同一网格和贴图坐标。四张整手画共享腕控制器，按帧换绘。马尾和缎带有按阻尼计算的跟随与收势。导出时压缩网页模型，测得形变误差小于 0.07 个原画像素。音频由浏览器的媒体时钟驱动同期口型。

检测到软件 WebGL 且人物区较宽时，人物画布会以 80% 像素密度显示。原画尺寸、网格和关键帧保持完整。

目前覆盖正脸、小幅侧转、表情和一段伸手及收手。手指采用整手差分，口型为音量包络及人工元音分段。独立虹膜已收入原画包，演示实际使用视线差分。额外角度和抓握、触碰需要制作相应的原画与动作。

## 从源包重建

`<源包>` 为解包目录，使用 Blender 4.3.2 自带的 NumPy。将产出的 `xu-zhi.glb` 和源包 `art/` 内的 `sleeve-fold-mid.png`、`sleeve-fold-open.png` 放入本页 `assets/`。

```sh
blender -b --python-exit-code 1 --python dusk-model/tools/build_model.py -- '<源包>/art/scene.json' '<输出目录>'
```

网页源码位于 `tools/model-viewer.js`。浏览器模块用 Three.js 0.179.1 和 esbuild 0.25.10 构建。运行页面需要静态 HTTP 服务。

```sh
npm install --no-save --no-package-lock three@0.179.1 esbuild@0.25.10
npx esbuild dusk-model/tools/model-viewer.js --bundle --format=esm --minify --legal-comments=eof --outfile=dusk-model/vendor/model-viewer.js
sed -i 's/[[:blank:]]*$//' dusk-model/vendor/model-viewer.js
python3 -m http.server 3000
```

[素材与许可](ASSETS.md)
