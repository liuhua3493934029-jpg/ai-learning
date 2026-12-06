# 《黄昏教室》素材与授权

| 使用文件 | 来源与制作 | 授权记录 |
| --- | --- | --- |
| `classroom-wide.webp` | 本任务用 OpenAI ImageGen 生成。横幅机位、夕阳窗光和黑板猫来自同一张空教室原画。 | 本任务生成输出，适用 OpenAI 对应服务条款。 [OpenAI 使用条款](https://openai.com/policies/terms-of-use/) |
| `classroom-portrait.webp` | 用横幅原画作 ImageGen 参考，为触屏竖幅重构同一间教室。 | 同上。 |
| `xu-zhi.webp` | 本任务用 ImageGen 原创许栀。生成具透明通道的立绘，以教室原画统一侧光和色调。 | 同上。 |
| `xu-zhi-face.webp` | 用原立绘的面部裁图生成闭眼轻笑、侧视和说话嘴型。眼部与嘴部独立裁切、对位、调色并羽化。 | 同上。 |
| `classroom-theme.mp3` | 原创 16 小节的循环乐曲。音符、拨奏包络、空气底噪及空间反射通过 `../tools/render-music.py` 合成。 | 本任务原创。使用的乐器声音由该脚本合成。 |
| `../sound.js` 中的音效 | 登场脚步、推进、选择和钥匙声由 Web Audio 合成。 | 本任务原创。 |
| `classroom-song.woff` | Noto Serif CJK SC Regular 2.003。源自 Debian `fonts-noto-cjk` `1:20240730+repack1-1` 的 `NotoSerifCJK-Regular.ttc` 第 2 号面（从 0 开始）。用 FontTools 为本课的汉字和标点生成 WOFF 子集。 | SIL Open Font License 1.1。 [许可证](OFL.txt) · [上游字体](https://github.com/notofonts/noto-cjk/tree/Serif2.003/Serif) |

五张原画保存在随验收交付的 `dusk-art-sources.zip`，解压后可用 `python3 dusk-classroom/tools/prepare-art.py <原画目录>` 重建运行贴图。开发时用到 Pillow、NumPy、SciPy 与 FFmpeg。预览在浏览器中直接运行。

| 原画文件 | SHA-256 |
| --- | --- |
| `classroom-wide.png` | `7a9661fcc3f88fc5cdcd473ae524b4d0cbb1974a9bc026f8af63c2dafed99128` |
| `classroom-portrait.png` | `f1d60dfd0820b3a09018bd73931d5fd87f7098d9981072a40b24e40ee5141d99` |
| `xu-zhi.png` | `39aabcd767550bc09f5ddd1327c678e4794942bc9cef9bf11a07366af6368155` |
| `xu-zhi-laugh.png` | `270844edc4f7fcbb71b097831eff8ddb460ab255d630db3ae27de24696b8a877` |
| `xu-zhi-glance.png` | `a48045124f9077e3e8b13c6fe9ebf0fcfd73079025efa4da9eab089c3fe67522` |
