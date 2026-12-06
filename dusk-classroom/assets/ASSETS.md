# 《黄昏教室》素材与授权

| 使用文件 | 来源与制作 | 授权记录 |
| --- | --- | --- |
| `classroom-sakura-wide.webp` | 用 ImageGen 重绘黄昏教室。以原教室布局确定机位，以用户选定人物立绘统一线条、金粉窗光和灰紫阴影。 | 本任务生成输出，适用 OpenAI 对应服务条款。 [OpenAI 使用条款](https://openai.com/policies/terms-of-use/) |
| `classroom-sakura-portrait.webp` | 用新版横幅原画作 ImageGen 参考，重绘同一间教室的触屏机位。保留窗外樱树、纱帘和黑板猫的位置关系。 | 同上。 |
| `xu-zhi-sakura.webp` | 本次会话中用户指定的粉发许栀设定图。ImageGen 按该设定生成正面透明立绘，保留樱花发饰、针织开衫、领结和书包，在右手加入对白中的板擦。 | 用户提供的项目参考与本次生成输出。输出适用 OpenAI 对应条款。 |
| `xu-zhi-sakura-face.webp` | 用新版立绘的面部裁图生成闭眼轻笑、侧视和说话嘴型。眼部与嘴部独立裁切、对位、调色并羽化。 | 本任务生成输出，适用 OpenAI 对应条款。 |
| `sakura-ornament.webp` / `sakura-petal.webp` | ImageGen 生成的淡粉樱花纹样及独立单瓣，分别用于对白框和窗边环境动效。 | 本任务生成输出，适用 OpenAI 对应条款。 |
| `xu-zhi-open-hand.png` | 参照同一立绘生成的独立针织袖口和接物手掌，随原画包交付，供后续角色动作制作。 | 本任务生成输出，适用 OpenAI 对应条款。 |
| `classroom-theme.mp3` | 原创 16 小节的循环乐曲。音符、拨奏包络、空气底噪及空间反射通过 `../tools/render-music.py` 合成。 | 本任务原创。使用的乐器声音由该脚本合成。 |
| `../sound.js` 中的音效 | 登场脚步、推进、选择和钥匙声由 Web Audio 合成。 | 本任务原创。 |
| `classroom-song.woff` | Noto Serif CJK SC Regular 2.003。源自 Debian `fonts-noto-cjk` `1:20240730+repack1-1` 的 `NotoSerifCJK-Regular.ttc` 第 2 号面（从 0 开始）。用 FontTools 为本课的汉字和标点生成 WOFF 子集。 | SIL Open Font License 1.1。 [许可证](OFL.txt) · [上游字体](https://github.com/notofonts/noto-cjk/tree/Serif2.003/Serif) |

原画和备用手部稿保存在随验收交付的 `dusk-sakura-art-sources.zip`。可用 `python3 dusk-classroom/tools/prepare-art.py <原画目录>` 重建运行贴图。开发时用到 Pillow、NumPy、SciPy 与 FFmpeg。预览在浏览器中直接运行。

| 原画文件 | SHA-256 |
| --- | --- |
| `classroom-wide.png` | `267ed100cd876ff6f61c80c699cfc010b4bce4d00dd558c52ceedfcf7a3241f3` |
| `classroom-portrait.png` | `70d46313d90fb9c931d6559b892fa4fdffa743aa411cfbd7a78b81151b1966b1` |
| `xu-zhi.png` | `9d1e674595c0d857c2161305fa0d5c18a81d229df7d8d2d31aecf8194bb2da99` |
| `xu-zhi-laugh.png` | `9f8828c1570f033c0d93a1775b2661afa551ec5ec3f9806d6c3ba1bee9f5f847` |
| `xu-zhi-glance.png` | `b734c4b5fa04131d0370f227f4d864e767bdcdbcf1f516b4f32c1568e2e34889` |
| `sakura-ornament.png` | `7156331f81552fe97b6eca3d29ed76be2b8fb34bca9f85e8ff30cbdfc41c67ea` |
| `sakura-petal.png` | `6172e65580a1b92cf7ada291d9b568186787eafc341ca786175cf795ebe99e10` |
| `xu-zhi-open-hand.png` | `aa687ba55f00f5a5411134c6a1d4333f8ebb1864b8ae2bedc341f5e62e464dd2` |
