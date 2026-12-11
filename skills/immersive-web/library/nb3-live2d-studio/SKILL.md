---
name: nb3-live2d-studio
display_name: "Live2D 拆件绑骨工作室"
description: 从单张角色设定图产出零 SDK 的 WebGL2 可动 Live2D 角色与 Studio 页面（桌面 + 移动）。覆盖 47 层拆件与像素对齐、透明 RGBA 校验、Bézier FFD 形变、Stencil 遮罩、Physics3 耦合钟摆、ARKit 52 本地面捕与隐私点云、表情驱动、移动端手势与打包验收。用户要求 Live2D、动态立绘、虚拟角色/VTuber、角色拆件绑骨、面捕驱动或角色工作室页面，或要把已有立绘改成可动模型时使用。
---

# Live2D 拆件绑骨工作室（本地适配层）

本文件是**适配层**，不是上游文档的复制品。上游原文、references 与实现源码原样保存在 `upstream/` 与 `implementation/`，按 AGPL-3.0-only 分发。方法细节以上游为准，本层只补：目录契约、模型适配、与 immersive-web 的接口、验收门禁、合规与未验证边界。

## 0. 定位与边界

- 产出是**自研 2.5D 变形 + WebGL2** 的网页 Live2D 风格角色，不依赖、也不兼容 Cubism SDK 的 `.moc3` 运行时。不要把本流程说成"支持 Live2D Cubism 模型"。
- 输入是**一张角色设定图**；没有设定图时先确认美术方向，不要凭空生成商业角色。
- 角色素材与生成模型输出的商用权利由使用者负责；上游只提供管线。

## 1. 目录与上游同步

| 路径 | 性质 | 说明 |
|---|---|---|
| `upstream/SKILL.md` | 原样副本 | 六阶段权威流程，**只读** |
| `upstream/references/*.md` | 原样副本 | 拆件规格、渲染与物理、UI 与面捕、打包部署 |
| `implementation/src/engine/*.ts` | 原样副本 | `bezierWarp` / `webglRenderer` / `physics` / `faceTracker` / `speech` / `viseme` |
| `implementation/scripts/rigkit/` | 原样副本 | alpha 提取、色键、拼合校验的参考实现 |
| `implementation/upstream-package.json` | 原样副本 | 上游依赖版本快照 |
| `PROVENANCE.md`、`provenance.json` | 本地 | 来源、commit、许可证、哈希 |
| `SKILL.md`（本文件） | 本地 | 适配层 |

规则：

1. 不改 `upstream/` 与 `implementation/` 里的任何文件；上游更新时整体替换这两个目录，再改本文件。
2. 升级后必须重算哈希并核对：`node scripts/verify-install.mjs`。
3. 上游 commit 记录在 `provenance.json`；报告里引用版本要写 commit，不只写"最新版"。

## 2. 六阶段流程（判据在本层，细节回上游）

执行前先读对应的上游参考，不要只读本文件就开工。

1. **母版与拆件** → `upstream/references/nb3-part-decomposition.md`
   产出 864×1152、3:4 的正面中性母版，再按 47 层（zIndex 0–46）生成单件。完成判据：每个文件是真 PNG + 真 alpha、无假棋盘格、`alphaBounds` 与母版同部位差 ≤2px。
2. **绑骨与渲染** → `upstream/references/webgl2-rig-physics-anime.md`
   4×4 三次 Bézier 曲面 FFD、1D Bézier 路径形变、Stencil 三组遮罩（眼白→虹膜/高光、口腔→舌/齿、身体→颈部阴影），统一 `Body→Neck→Head` 正向运动。完成判据：大角度下无头颈脱离、无对角剪切、无穿帮。
3. **面捕与隐私** → `upstream/references/studio-ui-tracking-mobile.md`
   MediaPipe 资源全部本地化，One-Euro 逐通道滤波，隐私模式用点云线框替代原始视频。完成判据：`faceDetected` 翻转即时同步，不被人为节流卡住。
4. **Studio UI** → 同上
   MD3 + HIG，桌面浮层三栏；移动端 ≤1024px 用底部 5 页签 + 不遮挡的 42dvh 底部抽屉，`100dvh`、`viewport-fit=cover`。完成判据：无多余 logo/副标题/装饰点，抽屉不压暗角色。
5. **视觉验收** → `upstream/references/packaging-qa-cloudflare.md`
   Playwright 开 WebGL，桌面 1440×900、移动 390×844@2x，逐张目视。完成判据：0 pageerror、0 console error、0 4xx/5xx 资源；静态预览下 `/api/*` 的 404 需说明来源，不能当成"零错误"。
6. **打包** → 同上
   `base: './'`、无外部 CDN/字体、`dist/` 内无 `.DS_Store`。部署属对外动作，**需用户明确授权**；本技能默认只做本地静态验收。

## 3. 产物契约（`rig.json`）

本地实现以这份契约为准，不依赖具体渲染代码：

- 画布：`864×1152`，全部部件共用同一坐标系。
- 每件：`id`、`zIndex`（0–46 唯一）、`src`（相对路径 `./model/parts/<id>.png`）、`bounds`（原画布像素）、`pivot`（归一化 0–1）、`meshCols/meshRows`。
- 拆件裁剪留 `8px` 余量，避免 WebGL 线性采样边缘渗色。
- 拼合自检：按 zIndex 合成一张 sanity PNG，目视通过后再写渲染代码。

## 4. 图像模型适配层

上游把拆件绑定在 "Nano Banana 3"（`gemini-3-pro-image-preview`）与 `image-generator` 子代理上。本层把"模型"抽成能力契约，**未实测的能力一律标为未验证**。

能力契约（适配器必须逐项回答）：

| 能力 | 要求 | 不满足时的替代 |
|---|---|---|
| 真 alpha PNG | 外部像素 `alpha == 0`，非绿幕/白底 | 色键回退（`#00FF00`，禁用于绿发/绿衣角色） |
| 画布锁定 | 部件与原图同坐标，不被居中/缩放 | 生成后按母版做质心/地标对齐，再统一缩放到 864×1152 |
| 分层输出 | 一次出 3–6 层或可拆分 | 逐件单次生成 + 人工挑图 |
| 多轮一致性 | 同角色跨件风格稳定 | 固定母版参考图 + 固定提示块 |

实测记录（本机，2026-12-11）：

- **Seedream 5.5（本环境 `image_gen`，`transparent=true`）**：返回 1330×1773 PNG，比例 0.7501，外部像素 `alpha = 0`（73% 透明），alpha 真实可用；但尺寸不等于 864×1152、部件被居中而非坐标锁定，**必须**再做缩放与对齐。结论：可用作"生成单件"的后端，**不能**直接替代画布锁定能力。
- **Nano Banana 3 / GPT Image**：本环境无接入凭证，**未实测**，不声明兼容。公开资料显示 Nano Banana 3（2026-12-08 发布）与 GPT Image 系列均支持透明背景 PNG，但这不等于满足本流程的画布锁定与 47 件一致性要求。

未验证项禁止写成"兼容/可替换"；报告里只能写"按契约可接，待实测"。

## 5. 与 immersive-web 的分工

- `immersive-web`：体验目标、技术路线、验收口径、跨模块编排。
- 本技能：角色从设定图到可动模型的全部管线，以及角色页面的 Studio 交互与验收。
- `interactive-narrative`：剧情节点与表情差分编排；需要真 Live2D 级连续变形时切到本技能，SVG/分层 PNG 差分仍归叙事技能。
- `immersive-web-qa`：跨项目回归与录屏；本技能的视觉门禁是其子集。

## 6. 验收门禁（阻断项）

- 拆件：非真 alpha、假棋盘格、`alphaBounds` 偏差 >2px → 重生成，不进绑骨。
- 渲染：头颈脱离、眼对角剪切、刘海外眉毛/睫毛丢失、颈部阴影溢出、口腔部件穿出。
- 页面：横向溢出、顶部栏遮住呆毛/猫耳、空闲时出现空 PiP 卡、触控目标 <44px。
- 证据：只给静态截图不能声称交互通过；只给录屏不能声称面捕精度通过；未跑 WebGL 的截图不能作为渲染验收。

## 7. 合规

- 上游代码与文档为 **AGPL-3.0-only**：分发本技能或基于它的修改版，必须保留许可证与来源，并向网络交互用户提供对应源码。商用前请让使用者确认义务边界。
- 生成图可能带 SynthID/C2PA 水印，不得声称"无水印"。
- 角色形象、声线、品牌标识的商用授权由使用者负责。

## 8. 已知限制与未验证项

- 未在真实摄像头下验证面捕精度（本机无摄像头）；只验证了页面渲染与 WebGL2 可用。
- 未验证 Cloudflare 部署路径（需账号与授权，本轮不做）。
- 未验证 Nano Banana 3 / GPT Image 的 47 件一致性与画布锁定。
- 预览环境缺少 `/api/presence` 服务端，静态预览会产生 1 条 404；接上 `server/` 才会消失。
