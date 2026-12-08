# 03 · 动效转场、GSAP 时间轴/滚动动画、Three.js / WebGL / WebGPU、第一人称探索与移动性能研究

> 调研截止：2026-12-07（Asia/Singapore, UTC+8）。本文只收录可回溯到官方文档、源码或已核实第三方资料的结论；经验阈值与第三方实践均已显式标注。
> 覆盖范围：电影级转场、GSAP 时间轴与滚动动画、Three.js / WebGL / WebGPU、第一人称探索、光照 / 材质 / 粒子、外部模型、2D/3D 混合、移动端降级与性能预算。
> 配套产物：本目录仅产出本报告，不改动其他目录。

---

## 0. 结论速览（先读这段）

- **DOM / SVG / 滚动叙事 / 编排型动效**：选 **GSAP 3.15.x**（`npm install gsap`）。时间轴、ScrollTrigger、Flip、Draggable 等全部插件已随公共 npm 包免费提供，含商用。注意：**GSAP 不是开源软件**，本体采用 Webflow 发布的 Standard "No Charge" 专有许可（2025-04-30 生效，2025-05-30 修订），唯一被禁止的用途是“做一个与 Webflow 可视化动画构建器竞争的无代码动画工具”。
- **3D 渲染**：选 **three.js r187（MIT）**。新场景优先用 `WebGPURenderer`：它在运行时自动探测 WebGPU，不可用时回退到内置 **WebGL 2** 后端，也可用 `forceWebGL: true` 强制走 WebGL2；`WebGLRenderer` 仍在维护，纯 WebGL 场景可直接选用。WebGL 1 自 r163 起不再支持。
- **WebGPU 现状（2026-12，以 MDN 为准）**：MDN 仍标注 **Limited availability / 非 Baseline**。Chrome/Edge 桌面、Safari 26（macOS/iOS/iPadOS/visionOS 26）、Chrome Android 121、Opera Android 81、Samsung 25、WebView Android 121 可用；Firefox 141 起部分支持（Windows；Apple Silicon macOS 后续版本），**Firefox for Android 不支持**，Linux / 老旧硬件覆盖不均。生产环境必须保留 WebGL 2 回退与 `navigator.gpu` 特性探测。
- **第一人称**：桌面用 `PointerLockControls`（基于 Pointer Lock API）；**iOS/iPadOS Safari 不支持 Pointer Lock**，Android Chromium 移动端支持状态存在分歧，触摸设备必须提供拖拽 / 虚拟摇杆回退。
- **外部模型**：glTF 2.0 / GLB 为 Web 首选格式；几何压缩用 Draco（Apache-2.0），纹理用 KTX2 / Basis Universal（Apache-2.0），可选 meshopt；由 `GLTFLoader` 装配 `DRACOLoader` / `KTX2Loader`。
- **性能立场**：先测量再优化。用 `renderer.info`（draw calls / triangles / textures / 内存计数）+ 浏览器 Profiler 在目标低端机上取证；预算见第 6 节，均为起始阈值而非官方硬性指标。

### 0.1 项目契约基线（对齐 `research/module-contract.md`）

本报告同时区分两套版本口径，避免把上游最新 API 误用到锁定基线上：

- **契约锁定基线**：最终产物为单个 `index.html`，经 jsDelivr 内联加载 **GSAP 3.13.0** 与 **Three.js 0.160.1**，脚本使用全局 `gsap` / `THREE`，最终页面不跑 npm 安装、import map 或打包器。
- **上游现状（2026-12-07 快照）**：GSAP latest **3.15.1**（4.0 仍 beta）、three **0.187.0**；本报告第 3 节模板中出现的 `Timer`、`await renderer.init()`、`forceWebGL`、`SpriteNodeMaterial`/TSL compute、`compileAsync` 等按上游版本描述，**落到 0.160.1 基线前必须逐项核对**（已核实差异见 0.2）。
- **素材约束**：五个模块禁止外链图片 / 字体 / 模型 / 音频；3D 一律程序化生成。第 3.5 节 glTF / Draco / KTX2 装配仅为通用沉浸式 Web 项目的参考范式，**本实验室模块不加载外部模型文件**。

### 0.2 基线版本已核实差异（three 0.160.1，2026-12-07 直读包内源码）

| 能力 | 0.160.1 基线实际情况 | 上游 r187 现状 |
|---|---|---|
| 时钟 | 仅 `THREE.Clock`；`THREE.Timer` **不存在**（404）；`Clock` 未标废弃 | `Timer` 取代 `Clock`；`Clock` 自 r183 废弃 |
| WebGPURenderer 位置 | `examples/jsm/renderers/webgpu/WebGPURenderer.js`（addon）；构造时经 `WebGPU.isAvailable()` 探测，不可用自动回退 WebGL2 后端并 `console.warn`；无 `forceWebGL` 选项、无 `await init()` 阶段 | 已进入 `src/renderers/webgpu/`；支持 `forceWebGL`；`renderer.init()` 异步初始化后再使用 |
| 可用能力（0.160.1 已核实存在） | `InstancedMesh`、`BatchedMesh`、`LOD`、`DRACOLoader`、`KTX2Loader`、`CSS2DRenderer`、`PointerLockControls`、`compileAsync`、`setAnimationLoop` | 同左，另增后续 API |
| 废弃 API 提示 | `PCFSoftShadowMap`、`renderAsync` 在 0.160.1 尚未废弃；第 7.2 节相关废弃条目属上游后续版本，**不要在基线上照搬** | 见 7.2 各条目对应版本号 |

---

## 1. 技术选型

### 1.1 选型总表

| 层次 / 需求 | 推荐方案 | 备选 | 选型理由与边界 |
|---|---|---|---|
| 通用 JS 动画引擎（补间、时间轴、编排） | GSAP 3.15.x（`gsap` npm 包，Standard No Charge 许可） | Web Animations API（WAAPI）、CSS 动画、Motion（React 向，MIT） | 复杂序列、运行时暂停/倒放/seek、ScrollTrigger 滚动驱动、SVG 形变是 GSAP 强项；纯 CSS 过渡或一次性微交互用 CSS/WAAPI 即可 |
| 滚动驱动动画 / 钉住 /  scrub 联动 | GSAP **ScrollTrigger**（随公共 npm 包，免费插件） | 原生 IntersectionObserver + 进度映射、Lenis（平滑滚动） | ScrollTrigger 提供 pin、scrub、batch、snap、horizontal、containerAnimation；与时间轴绑定 |
| 布局态切换 / FLIP 动画 | GSAP **Flip** | 手写 First-Last-Invert-Play | `Flip.getState()` → 改 DOM → `Flip.from()` 完成列表/展开折叠过渡 |
| 3D 渲染引擎 | three.js r187（MIT） | Babylon.js（Apache-2.0）、PlayCanvas（MIT）、原生 WebGL2/WebGPU | three.js 生态、示例与加载器最完整；Babylon 功能更全但体量与概念更重；原生 API 成本高，仅在极致定制时考虑 |
| 渲染后端 | 新场景：`WebGPURenderer`（自动 WebGPU→WebGL2 回退）；纯 WebGL：`WebGLRenderer` | 原生 WebGL2 上下文 | `WebGPURenderer` 同时面向 WebGPU 与 WebGL2 后端；TSL 节点材质可跨后端编译到 WGSL/GLSL |
| 自定义着色 | WebGPURenderer：TSL 节点材质（`three/tsl`）；WebGLRenderer：`ShaderMaterial` / `onBeforeCompile` | 原生 GLSL / WGSL | `ShaderMaterial` 与 `onBeforeCompile` 为 WebGLRenderer 侧能力；WebGLRenderer 经 `WebGLNodesHandler` 迁移辅助可渲染部分节点材质，但缺 VSM 阴影、MRT、透射与 WebGPU 后处理栈 |
| 第一人称控制（桌面） | `PointerLockControls` | 自写 Pointer Events + 欧拉/四元数俯仰偏航 | 基于 Pointer Lock API，提供 `lock` / `unlock` / `change` 事件 |
| 第一人称控制（触摸） | 指针/触摸拖拽俯仰偏航 + 虚拟摇杆位移 | 陀螺仪（需权限，体验不稳） | Pointer Lock 在 iOS/iPadOS 不可用；必须做输入通道降级 |
| 模型格式 | glTF 2.0（`.gltf` / `.glb`） | FBX、OBJ、glTF-Draco、glTF-meshopt | glTF 为 Web 高效交付格式，可携带网格、材质、纹理、骨骼、形变目标、动画、灯光、相机 |
| 几何压缩 | Draco（`KHR_draco_mesh_compression`） | meshopt（`KHR_meshopt_compression` / `EXT_meshopt_compression`） | Draco 显著缩小几何体积，代价是客户端解码时间；decoder 复用单例 |
| 纹理压缩 | KTX2 / Basis Universal（ETC1S / UASTC） | WebP / AVIF / 普通 PNG/JPG | KTX2 转码到 GPU 块压缩格式并在显存保持压缩；无匹配格式时回退 RGBA |
| 粒子（中小规模） | `THREE.Points` / `Sprite` + `BufferGeometry` | 实例化精灵 | 数万粒子以内 CPU 更新即可；单帧避免逐对象分配 |
| 粒子（大规模 / GPU 模拟） | WebGPU compute：TSL `instancedArray` 存储缓冲 + `renderer.compute()` | CPU 循环 + 每帧缓冲重传 | 一次 dispatch 更新全部粒子；回退到 WebGL2 后端时仍可运行，但 compute 能力受限 |
| 2D/3D 混合 | DOM 覆盖层 + `CSS2DRenderer` / `CSS3DRenderer`；多 canvas / scissor 分层 | 3D 内 Sprite 文本、贴纹理 HUD | 网页 UI 优先用 DOM（可访问性、样式可控）；3D 锚定标签用 CSS2/3D 渲染器 |
| 后处理 | three.js `EffectComposer`（addons） | 自写 RenderTarget 链 | 注意 WebGPU 与 WebGL 后处理栈差异；MSAA、pixel ratio 在 composer 上单独配置 |

### 1.2 关键 API 与包路径（上游 r187 核实；基线 0.160.1 差异见 0.2）

- 核心包：`three`（MIT）；addons 经 import map `three/addons/` → `examples/jsm/`。**注意：契约基线通过 CDN 全局脚本加载 0.160.1，不使用 import map 与 npm。**
- WebGPU 构建：`build/three.webgpu.js`（`three/webgpu`）、`build/three.tsl.js`（`three/tsl`）已在 r187 包内核实存在；`build/three.module.js` 为 WebGL/通用模块构建。
- 加载器：`three/addons/loaders/GLTFLoader.js`、`DRACOLoader.js`、`KTX2Loader.js`。
- 控制：`three/addons/controls/PointerLockControls.js`、`OrbitControls.js`。
- 混合渲染：`three/addons/renderers/CSS2DRenderer.js`、`CSS3DRenderer.js`。
- 工具：`three/addons/utils/BufferGeometryUtils.js`（`mergeGeometries`）。

---

## 2. 标准流程

### 2.1 项目阶段流水线

1. **目标与设备画像**：确定支持的设备档位、网络环境、是否需要 WebGPU；记录 `prefers-reduced-motion` 政策与可访问性要求。
2. **资产准备**：DCC 工具导出 glTF 2.0；几何 Draco 压缩；纹理 KTX2（或 WebP/AVIF）；按屏幕尺寸定贴图分辨率；制作 LOD；烘焙静态光照。
3. **脚手架**：上游工程可用 import map / 打包器；初始化 renderer；resize 处理器；`renderer.setAnimationLoop()` 主循环。**基线口径**：0.160.1 用 `THREE.Clock` 取 delta；`WebGPURenderer` 构造即完成探测回退；`Timer` / `await renderer.init()` 为 r187 写法，见 0.2。
4. **场景搭建**：相机、雾、环境贴图（`scene.environment` / PMREM）、材质、灯光、阴影；静态场景关闭矩阵自动更新。
5. **动效编排**：GSAP 主时间轴 → 子时间轴/标签定位；ScrollTrigger 挂在顶层 tween/timeline；相机转场、fov/位移动画与 3D 场景解耦到状态层。
6. **交互接入**：指针锁定 / 触摸回退；raycast 拾取（收窄拾取列表与图层）；键盘/触屏替代输入。
7. **2D/3D 混合层**：DOM HUD、3D 锚定标签（CSS2/3DRenderer）；层级与 `renderOrder` 约定。
8. **测量与优化**：`renderer.info` 取证 → 合并/实例化/LOD/纹理压缩/阴影策略 → 低端机复测。
9. **降级与质量档**：特性探测 → 高/中/低档位；离屏暂停循环；路由切换时完整 dispose。
10. **验收**：按第 8 节量化指标在真机上闭环；验证 reduced-motion 路径与 WebGL2 回退路径。

### 2.2 GSAP 侧纪律（依据官方 gsap-skills）

- 多步序列用 `gsap.timeline()` + 位置参数 / 标签，不要用一串 `delay` 串联。
- 时间轴构造器传 `defaults: { duration, ease }` 让子 tween 继承。
- **ScrollTrigger 只挂在顶层 tween / timeline 上**，不要嵌在含 ScrollTrigger 的子动画里。
- 框架内：React 用 `useGSAP`（`@gsap/react`）+ `scope`；其余框架在挂载后创建、卸载时 `ctx.revert()`。
- SSR：不在服务端执行 gsap / ScrollTrigger 调用。

---

## 3. 可执行模板 / 脚本建议

> **基线适配提醒**：以下片段按上游 three r187 / GSAP 3.15.x 写法给出通用骨架；契约锁定的 three 0.160.1 + GSAP 3.13.0 基线不支持其中部分 API（差异见 0.2）。落地时：
> - 最终 `index.html` 以全局 `THREE` / `gsap` 调用，不写 `import`、不挂 import map；
> - 0.160.1 用 `THREE.Clock` 取 delta，无 `THREE.Timer`；
> - 0.160.1 的 `WebGPURenderer` 从 addon 引入，构造即完成探测与回退，无 `await init()`；
> - 所有 API 在写入模块前，对照 0.160.1 包内源码或官方文档复核。

### 3.1 浏览器 import map（无打包器；仅上游工程参考，契约基线不采用）

通用 WebGL / 模块构建：

```html
<script type="importmap">
{
  "imports": {
    "three": "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js",
    "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/"
  }
}
</script>
```

WebGPURenderer / TSL 场景需同时映射 `three/webgpu` 与 `three/tsl`（`three.tsl.js` 内部引用 `three/webgpu`，缺映射会失败）：

```html
<script type="importmap">
{
  "imports": {
    "three": "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.webgpu.js",
    "three/webgpu": "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.webgpu.js",
    "three/tsl": "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.tsl.js",
    "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/"
  }
}
</script>
```

### 3.2 渲染器引导（含 WebGPU 探测与 WebGL2 回退）

上游 r187：`WebGPURenderer` 默认先尝试 WebGPU，失败自动回退 WebGL 2 后端；`forceWebGL: true` 可强制 WebGL2；`await renderer.init()` 必须在使用 renderer 前完成，回退后端在 `init()` 期间替换 `renderer.backend`。**基线 0.160.1：构造函数内即完成 `WebGPU.isAvailable()` 探测与 WebGL2 回退，无 `forceWebGL`、无异步 `init()`，见 0.2。**

```js
// 上游 r187 写法示例；0.160.1 基线按注释适配
import * as THREE from "three/webgpu";

const renderer = new THREE.WebGPURenderer({ antialias: true });
// r187: await renderer.init(); // 0.160.1 无此阶段，构造后即可用
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // 高 DPI 下封顶填充率
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// 探测实际后端（r187 在 init 之后可读；0.160.1 读 renderer.backend）
const backend = renderer.backend;
const isWebGPU = backend?.isWebGPUBackend === true;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.1, 1000);
camera.position.set(0, 1.6, 5);

// 0.160.1 基线写法（本项目契约版本）：
const clock = new THREE.Clock();
function animate() {
  const delta = clock.getDelta();
  // 场景更新 + renderer.render(scene, camera)
}
// 上游 r187 等价写法：const timer = new THREE.Timer(); timer.connect(document); timer.update(); timer.getDelta();
renderer.setAnimationLoop(animate); // 不要手写 rAF；WebXR 帧与 init 都依赖它

window.addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
```

显式特性探测（写在回退决策层）：

```js
const hasWebGPU = typeof navigator.gpu !== "undefined";
const gl2 = document.createElement("canvas").getContext("webgl2");
const hasWebGL2 = !!gl2;
// 无 WebGPU 时：WebGPURenderer 内部已回退 WebGL2；连 WebGL2 都没有再走静态图 / 2D 降级
```

### 3.3 GSAP 主时间轴 + ScrollTrigger（滚动叙事 / 转场）

```js
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const tl = gsap.timeline({
  defaults: { duration: 0.6, ease: "power2.out" },
  scrollTrigger: {
    trigger: ".scene",
    start: "top center",
    end: "bottom center",
    scrub: 1, // 数值 = 播放头追上滚动的秒数缓冲；true 为直接绑定
    // toggleActions: "play reverse play reverse",
  },
});

tl.addLabel("intro", 0)
  .to(".panel-a", { x: 100, rotation: 5 }, "intro")
  .to(".panel-b", { autoAlpha: 0 }, "<") // 与上一动画同起点
  .from(".panel-c", { y: 40, stagger: 0.1 }, "+=0.1");

// 布局变化（图片加载、字体回流等）后再刷新；避免每次 resize 都无条件 refresh
ScrollTrigger.refresh();
```

批量入场（替代裸 IntersectionObserver 的常见模式）：

```js
ScrollTrigger.batch(".card", {
  start: "top 80%",
  interval: 0.1,
  batchMax: 4,
  onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, stagger: 0.1, overwrite: true }),
  onLeaveBack: (batch) => gsap.set(batch, { autoAlpha: 0, y: 20, overwrite: true }),
});
```

### 3.4 React 接入（useGSAP + 作用域 + 清理）

```jsx
import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

export function Hero() {
  const root = useRef(null);
  useGSAP(() => {
    gsap.from(".item", { autoAlpha: 0, y: 24, stagger: 0.1 });
    // 事件回调里创建的动画要用 contextSafe 包裹，否则卸载时不会被 revert
  }, { scope: root, dependencies: [] });
  return <div ref={root} className="hero">{/* ... */}</div>;
}
```

非 `@gsap/react` 环境，在 `useEffect` 内用 `gsap.context(scope)` 并在清理里 `ctx.revert()`。

### 3.5 模型装配：glTF + Draco + KTX2（通用参考；本实验室模块不加载外部模型）

> 契约禁止外链模型文件，五个模块的 3D 均为程序化生成；本片段仅作为后续沉浸式 Web 项目接入外部资产时的标准范式留存。

```js
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";

const draco = new DRACOLoader();
draco.setDecoderPath("examples/jsm/libs/draco/"); // 生产环境指向自托管 decoder 路径
// 复用单例 decoder，避免重复创建解码实例

const ktx2 = new KTX2Loader()
  .setTranscoderPath("examples/jsm/libs/basis/")
  .detectSupport(renderer);

const loader = new GLTFLoader()
  .setDRACOLoader(draco)
  .setKTX2Loader(ktx2);

const gltf = await loader.loadAsync("/models/scene.glb");
scene.add(gltf.scene);

// 用完释放 decoder（页面级卸载时）
// draco.dispose();
```

### 3.6 资源释放辅助（路由切换 / 场景卸载）

`Object3D.dispose()` 只释放该对象的 renderer 侧状态，**不会**遍历子节点，也不会释放几何 / 材质 / 纹理；`material.dispose()` 也不释放其纹理。

```js
function disposeObject(root) {
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.geometry?.dispose();
    const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of materials) {
      for (const value of Object.values(mat)) {
        if (value?.isTexture) value.dispose();
      }
      mat.dispose();
    }
    obj.dispose();
  });
}

// teardown：
disposeObject(scene);
renderer.setAnimationLoop(null);
renderer.dispose();
// 若 canvas 一并丢弃：renderer.forceContextLoss();
```

### 3.7 第一人称骨架（桌面 Pointer Lock + 触摸回退占位）

```js
import { PointerLockControls } from "three/addons/controls/PointerLockControls.js";

const controls = new PointerLockControls(camera, document.body);
// 桌面：点击进入指针锁定；iOS/iPadOS 不支持 Pointer Lock，需走触摸拖拽分支
document.querySelector("#enter").addEventListener("click", () => controls.lock());
controls.addEventListener("lock", () => { /* 显示 HUD / 隐藏菜单 */ });
controls.addEventListener("unlock", () => { /* 恢复菜单 */ });

// 移动设备：监听 pointermove/touch，按位移增量改相机俯仰偏航；
// 位移输入用虚拟摇杆或 WASD/方向键；务必在触摸设备上禁用 Pointer Lock 调用。
```

### 3.8 减少动效偏好（可访问性闸门）

```js
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function applyMotionPolicy() {
  if (reduceMotion.matches) {
    // 跳过转场/视差/自动巡游；展示静态帧或直接呈现最终态
    gsap.globalTimeline.pause(); // 或按项目策略禁用重动效场景
  }
}
reduceMotion.addEventListener?.("change", applyMotionPolicy);
applyMotionPolicy();
```

### 3.9 大规模粒子（WebGPU compute，TSL）

```js
import * as THREE from "three/webgpu";
import { Fn, hash, instanceIndex, instancedArray, time, TWO_PI, vec3, cos, sin } from "three/tsl";

const count = 100_000;
const positionBuffer = instancedArray(count, "vec3"); // GPU 侧存储缓冲

const simulate = Fn(() => {
  const rand = hash(instanceIndex);
  const angle = rand.mul(TWO_PI).add(time);
  positionBuffer.element(instanceIndex).assign(
    vec3(cos(angle).mul(8), sin(rand.mul(97).add(time.mul(2))).mul(2).add(2), sin(angle).mul(8))
  );
});
const computePass = simulate().compute(count);

const material = new THREE.SpriteNodeMaterial();
material.positionNode = positionBuffer.toAttribute();
const particles = new THREE.Sprite(material);
particles.count = count;
particles.frustumCulled = false; // 包围球只在原点，不能按小精灵剔除
scene.add(particles);

function animate() {
  renderer.compute(computePass); // GPU 更新缓冲后再绘制
  renderer.render(scene, camera);
}
```

> 回退注意：compute 路径依赖 WebGPU 能力；落到 WebGL2 后端时需准备粒子数降级或 CPU 更新分支。**基线提醒**：0.160.1 的 TSL / compute 节点 API 与 r187 有差异，落地前对照该版本源码复核；本实验室模块按契约使用程序化中小规模粒子即可，不引入 GPU compute 大规模模拟。

---

## 4. 依赖与许可证

### 4.1 依赖清单（2026-12-07 核实）

| 依赖 | 上游版本（2026-12-07 快照） | 契约锁定基线 | 许可证 | 备注 |
|---|---|---|---|---|
| `gsap` | npm latest **3.15.1**（2026-11-30 发布）；`4.0.0-beta.5` 为 beta 通道 | **3.13.0**（CDN 全局脚本） | **Standard "No Charge" GSAP License**（Webflow 发布，专有，**非开源**）；npm `license` 字段原文：`Standard 'no charge' license: https://gsap.com/standard-license.` | 含全部插件，商用免费；见 4.2 许可细则。3.13 起全插件免费，基线 3.13.0 已覆盖 |
| `@gsap/react` | React 桥接包 | 基线未引入（纯全局脚本，非 React 工程） | 随 GSAP 许可 | `useGSAP` hook 与 contextSafe 仅在 React 工程使用 |
| `three` | npm **0.187.0**（2026-10-30） | **0.160.1**（CDN 全局脚本） | **MIT**（Copyright © 2010-2026 three.js authors，包内 LICENSE 已核实） | addons（`examples/jsm/`）同为 MIT；基线 API 差异见 0.2 |
| Draco decoder | three 包内 `examples/jsm/libs/draco/`；上游 google/draco | 随 0.160.1 addons 内置 decoder | **Apache-2.0** | WASM/JS 双解码，按能力选择；decoder 单例复用 |
| Basis Universal / KTX2 transcoder | three 包内 `examples/jsm/libs/basis/`；上游 BinomialLLC/basis_universal | 随 0.160.1 addons 内置 transcoder | **Apache-2.0** | WASM transcoder；旧浏览器不支持 WASM 时需回退普通纹理 |
| glTF 规范 | Khronos glTF 2.0 | 不随包分发 | 开放规范，免版权费 | 扩展见 `GLTFLoader` 官方文档列表 |

### 4.2 GSAP 许可核查（2025 后变化，重点）

**时间线与事实（来自官方许可页与发布说明）：**

- 2024 年秋：Webflow 收购 GreenSock / GSAP（原团队继续维护）。
- **2025-04-29**：GSAP 3.13 发布，宣布 GSAP 100% 免费，含原 Club 专属插件（SplitText、MorphSVG 等），商用纳入标准许可。
- **2025-04-30**：现行 Standard "No Charge" 许可生效；**2025-05-30** 最后修订。
- 旧私有仓库 `npm.greensock.com` 迁移截止 **2025-06-01**；现在全部从公共 npm 包安装，**不再需要 `.npmrc`、auth token、私有 registry 或 Club 会员**。

**许可要点（许可页原文归纳）：**

- 授予：非独占、全球许可，仅用于 Permitted Uses——在任何网站、Web 应用或数字界面上实现 / 使用 GSAP 产品，**含商业项目**；与 Webflow 在其他业务领域竞争的公司也可用。
- 禁止用途（Prohibited Uses）：将 GSAP 用于“让用户以无代码方式构建可视化动画、且鼓励/诱导/实质协助产出与 Webflow 可视化动画构建能力竞争的解决方案”的工具。
- 限制：未经书面同意不得用于禁止用途；不得为制作竞争产品而逆向工程；不得移除或篡改专有声明 / 品牌。
- 知识产权：GSAP 产品 IP 归 Webflow 独有，许可不转移所有权。
- 终止：违规可被终止并要求停止使用、销毁副本。
- 修订：Webflow 可在官网发布修订条款；继续使用即视为接受修订；不接受新版本条款者不得使用生效日之后发布的版本，旧版本按当时条款继续使用。
- FAQ 明确：**AI 工具生成 GSAP 代码不属于 Prohibited Use**；不直接竞争 Webflow 能力的小众可视化工具一般允许，存疑应联系官方确认。

**ScrollTrigger 使用条件：**

- ScrollTrigger 是免费插件，随公共 `gsap` 包提供，**无需许可证密钥 / 会员 / token**；使用前 `gsap.registerPlugin(ScrollTrigger)` 注册一次。
- 许可边界与 GSAP 本体一致（Standard No Charge）；它本身历史上就不是 Club 付费插件。
- 工程条件：ScrollTrigger 只挂顶层 tween/timeline；DOM 布局变化后按需 `ScrollTrigger.refresh()`；组件卸载必须 revert / kill，避免游离触发器。

**易混点提醒：**

- gsap-skills 仓库内 SKILL.md 前置元数据写的 `license: MIT` 指**技能文本自身**；GSAP 库本体**不是 MIT、不是 OSI 开源**，评审时以 npm `license` 字段与官方许可页为准。
- 不要在项目文档里沿用“Club GSAP 付费插件 / 私有 registry / token”这类 2025 年前的旧说明。

### 4.3 第三方可移植参考（非官方，需自行核验后采用）

- `greensock/gsap-skills`（官方 AI 技能集，MIT 文本许可）：核心 / 时间轴 / ScrollTrigger / 插件 / utils / React / 性能 / 框架 共 8 个 SKILL.md，是本报告 GSAP 部分的一手依据。
- `CloudAI-X/threejs-skills`（第三方，目标 r186）：fundamentals / performance / loaders / materials / lighting / shaders / postprocessing 等技能拆分。本次已对照 r187 源码核实：`Clock` 自 r183 废弃（源码含 `@deprecated since r183` 告警）、`PCFSoftShadowMap` 自 r186 废弃（constants.js 标注）；`renderAsync` r181 废弃一说来自该第三方技能，未在本次源码中逐条复核。其余实践需结合官方文档复核。

---

## 5. 移动端降级

### 5.1 能力探测与分层

| 探测项 | 手段 | 降级动作 |
|---|---|---|
| WebGPU | `navigator.gpu` 是否存在；`requestAdapter()` 是否返回 adapter | 不可用 → `WebGPURenderer` 内置 WebGL2 后端；无 WebGL2 → 静态海报 / 2D 方案 |
| WebGL2 | `canvas.getContext("webgl2")` | 失败 → 不进入 3D 场景，展示占位图与文案 |
| 触摸 / 指针 | `matchMedia("(pointer: coarse)")`、`ontouchstart` | 切换控制方案：触摸拖拽 / 摇杆，禁用 Pointer Lock 调用 |
| 性能档位 | `deviceMemory`、`hardwareConcurrency`、屏幕尺寸、UA、实测帧率 | 划分高 / 中 / 低档位，分别套资源与画质策略 |
| 动效偏好 | `prefers-reduced-motion` | 关闭转场、视差、自动巡游，呈现最终静态态 |
| WASM | 特性探测 / 解码失败回调 | KTX2 / Draco 解码失败时回退普通 PNG/JPG 与未压缩几何 |

### 5.2 质量档位建议（起始策略，按真机实测调整）

- **高档（桌面 / 旗舰机）**：完整后处理、阴影开启、KTX2 纹理、全量粒子与 LOD0。
- **中档（主流手机）**：pixel ratio 封顶 1.5–2；阴影降分辨率或仅主光源；粒子减半；关闭重型后处理；纹理 ≤1024。
- **低档（老旧机 / 省电模式）**：pixel ratio 1；关阴影 / 用烘焙光照；LOD1–2；粒子降至数千；简化材质（避免 transmission / 多层透明）；离屏即停循环。

### 5.3 移动端专项注意

- **填充率优先**：绘制缓冲像素 = 宽×ratio × 高×ratio，pixel ratio 平方级影响片元成本；务必 `Math.min(devicePixelRatio, 2)`，低档再降。
- **透明层与 overdraw**：透明物体后向前排序；堆叠透明层无法互相剔除；少用全屏透明覆盖层；`info` 看不到 overdraw，只能从帧时间观察。
- **阴影成本**：每个投影光源每帧重绘投影体；静态场景可 `shadowMap.autoUpdate = false` + `needsUpdate = true` 冻结；收紧阴影相机范围。
- **内存**：纹理在显存占大头；路由切换完整 dispose（含纹理）；`ImageBitmap` 不会被自动 GC，需特殊释放；长场景关注 `info.memory` 是否随时间爬升。
- **输入回退**：Pointer Lock 在 iOS/iPadOS 全版本不可用（WebKit 未启用）；Android Chromium 移动端支持资料分歧，不要假设桌面交互可直接复用；所有第一人称操作必须有触摸 / 键盘替代。
- **省电与后台**：标签页隐藏时暂停 rAF / 循环；上游 `Timer.connect(document)` 可在隐藏时冻结 delta（0.160.1 基线用 `Clock`，在 `stop()` 里停循环即可）；恢复后不补跑长动画。
- **网络**：模型与纹理按需加载，LoadingManager 进度可见；首屏只加载当前场景资源，远处场景懒加载。

---

## 6. 性能预算

> 以下为**工程起始阈值**，不是 three.js 或浏览器官方硬性指标；所有项目以真机 `renderer.info` 与 Profiler 实测为准。桌面 60Hz 单帧预算约 16.7 ms，web.dev 建议主线程自有工作控制在约 10 ms 内。

### 6.1 帧与主线程

| 指标 | 桌面目标 | 移动目标 | 测量方式 |
|---|---|---|---|
| 持续帧率 | ≥ 55 FPS（60Hz 屏） | ≥ 30 FPS，避免持续掉帧 | 连续 60 帧平均帧间隔；`Clock`/`Timer.getDelta()` 累计平均 |
| 单帧主线程 JS | ≤ 10–12 ms | ≤ 16–20 ms | `performance.now()` 包住 render 调用；Profiler 主线程任务 |
| 长任务 | 无 > 50 ms 任务 | 同左 | Chrome DevTools Performance 长任务标记 |
| 帧间隔抖动 | 无周期性尖峰 | 同左 | 观察 GC 停顿；循环内零分配 |

### 6.2 GPU 场景规模（经验起始值）

| 指标 | 桌面起始值 | 移动起始值 | 说明 |
|---|---|---|---|
| Draw calls | < 200–300 / 帧 | < 100 / 帧 | `renderer.info.render.calls`（WebGPU 为 `drawCalls`）；阴影通道计入 calls |
| 三角形 | < 150k–200k / 帧 | < 50k / 帧 | 论坛与实践经验区间，按场景复杂度调整 |
| 动态灯光 | 按需，阴影光源从严 | 动态光 ≤ 2–3，其余烘焙 | 每盏投影光独立通道 |
| 纹理 | 贴图按屏幕尺寸，普通纹理 ≤2048 | ≤1024（法线图可放宽到 2048） | KTX2 保持压缩；RGBA8 约 4 字节/像素，含 mip 链 ×1.333 |
| 粒子 | 数万以内 CPU 更新 | 数千；大规模走 GPU compute | 单帧复用向量/矩阵，禁止 `new THREE.Vector3()` |

> 项目内基线样本（`evidence/3d-budget-sample.json`，另一模块采样）：72 draw calls / 84k triangles / 12 textures / 平均 42 FPS / p95 帧 33.2 ms，可作为中档移动设备的对照起点；上表阈值在此样本基础上按目标机型收紧或放宽。

### 6.3 主要优化杠杆（按收益排序）

1. **减 draw calls**：静态同材质几何 `mergeGeometries` 合并；重复物体 `InstancedMesh`；异构几何 `BatchedMesh`；远处 `LOD`。
2. **减填充率**：封顶 pixel ratio；减少透明层数与全屏覆盖；降低阴影贴图尺寸。
3. **减 CPU 工作**：静态物体 `matrixAutoUpdate = false` 并 `updateMatrix()` 烘焙；raycast 收窄列表 + 图层过滤；循环外分配复用。
4. **减着色器停顿**：加载期 `await renderer.compileAsync(scene, camera)` 预热程序；避免运行时切换编译进 shader 的材质开关（`transparent` / `side` / `blending` / `flatShading` / 贴图有无等）。
5. **减内存压力**：及时 dispose 几何 / 材质 / 纹理；贴图压缩；监控 `info.memory`。
6. **剔除正确性**：CPU 改顶点后 `computeBoundingSphere()`；shader 内改顶点的单体关闭 `frustumCulled`，不要场景级全关。

---

## 7. 正反面案例

### 7.1 正面实践（应照搬）

- **时间轴编排**：主时间轴 + 标签 + 位置参数；子时间轴嵌套；`defaults` 继承时长与缓动；需要时 `tl.play("outro")` / `tweenFromTo()`。
- **滚动联动**：ScrollTrigger 挂顶层；`scrub` 用小数值缓冲；`batch` 批量入场；布局变更后防抖 `refresh()`。
- **跟随型高频属性**：鼠标跟随用 `gsap.quickTo()` 复用单条 tween，而不是每次事件新建 tween。
- **几何合并 / 实例化**：200 块静态岩石合并为 1 个 draw call；500 棵树 `InstancedMesh` 1 个 draw call；按簇合并以保留剔除粒度。
- **纹理压缩**：KTX2/BasisU 转码到 ASTC/BC7/ETC2 等块压缩；加载后设正确 `colorSpace`。
- **静态阴影冻结**：`shadowMap.autoUpdate = false`，`needsUpdate = true` 渲染一次后冻结。
- **预热编译**：`compileAsync` 在首帧前完成 shader 构建，避免首帧卡顿。
- **资源释放**：卸载遍历 dispose 几何 / 材质 / 纹理；`Object3D.dispose()` 只释放 renderer 状态，需自行遍历子树。
- **混合排版**：网页 UI 走 DOM，3D 锚定标签用 CSS2/3DRenderer；可访问性与样式可控。

### 7.2 反面案例（应避免）

- 用 `width/height/top/left/margin` 做位移动画触发布局；应改用 `x/y/scale/rotation` 与 `opacity`。
- 给所有元素“预防性”加 `will-change` / `force3D`；图层晋升占显存，移动端 Safari 压力尤大，只给实际动画元素加。
- 成百上千条重叠 tween / ScrollTrigger 不做低端机验证；卸载不 revert，游离动画与触发器继续跑。
- 每帧 `new Vector3/Matrix4` 产生垃圾，周期性 GC 尖峰；应循环外复用。
- `pointermove` 里对整棵场景树 `intersectObjects(scene.children, true)`；应收窄拾取列表与图层。
- 场景级 `frustumCulled = false`，或改完顶点不更新包围球导致可见物体被错误剔除。
- 堆叠多层全屏透明 overlay 造成 overdraw；透明双面材质翻倍绘制（必要时 `forceSinglePass`）。
- 直接使用未压缩 4K 纹理；忘记 `texture.dispose()` 导致显存只涨不降。
- 在 `WebGPURenderer` 上使用 `ShaderMaterial` / `onBeforeCompile` 作为主定制方案；这些是 WebGLRenderer 侧能力。
- 使用上游后续版本才废弃的 API：`Clock`（r183 起废弃，改用 `Timer`）、`renderAsync`（r181 起废弃）、`PCFSoftShadowMap`（r186 起废弃，用 `PCFShadowMap`）。**注意：这些废弃提示均不适用 0.160.1 基线**（见 0.2），在基线上继续用 `Clock` 与现有阴影 API，升级 three 版本时再按对应版本号迁移。
- 假设 WebGPU 全网可用，不做 `navigator.gpu` 探测与 WebGL2 回退；或在 WebGL1 已不支持（r163 起）的前提下仍按 WebGL1 写兼容。
- SSR 期间执行 gsap / ScrollTrigger 调用；未用 `useGSAP` / `context` 做作用域与清理。

---

## 8. 可量化验收

### 8.1 性能验收（真机，含至少一台目标低端 Android 与一台 iOS）

| # | 验收项 | 门槛 | 取证 |
|---|---|---|---|
| 1 | 持续帧率 | 桌面 ≥55 FPS；移动 ≥30 FPS，5 分钟漫游无持续掉帧 | 60 帧平均帧间隔 + Profiler 帧轨 |
| 2 | 主线程预算 | 自有 JS 单帧 ≤10 ms（桌面）/ ≤16 ms（移动）；无 >50 ms 长任务 | `performance.now()` 计时 + Performance 面板 |
| 3 | Draw calls | 落在第 6.2 节预算内；阴影通道计入 | `renderer.info.render.calls` / `drawCalls` |
| 4 | 三角形 / 纹理数 | 落在预算内；`info.memory.textures` 计数随加载符合预期 | `renderer.info` 读数截图 |
| 5 | 内存稳定性 | 10 分钟往返漫游后几何 / 纹理内存计数增长 ≤5%，无泄漏爬升 | 卸载前后 `info.memory` 对比 |
| 6 | 首帧 | 资源加载完成后 `compileAsync` 预热，首帧无 shader 编译卡顿 | 首帧时间 + Profiler |
| 7 | 回退路径 | 在仅 WebGL2 设备上完整走通回退；上游 r187 可用 `forceWebGL` 强制 WebGL2 验证；0.160.1 无此选项，以构造回退日志与 `renderer.backend` 判断为准 | 两套后端各跑一遍核心路径 |

### 8.2 功能与兼容验收

- 场景在 WebGPU 后端与 WebGL2 后端均渲染正确；材质 / 灯光 / 阴影表现一致或差异可控。
- 第一人称：桌面鼠标锁定进入/退出正常；触摸设备可拖拽视角与位移，无 Pointer Lock 报错。
- 模型（通用项目验收项；本实验室模块按契约不加载外部模型）：glTF/GLB 加载成功；Draco / KTX2 解码失败时有回退；动画、骨骼、贴图正常。
- 滚动动画：触发位置、pin、scrub、snap 在 resize / 字体回流后正确；`refresh()` 后无错位。
- 资源释放：路由切换后无残留 tween / ScrollTrigger / GPU 资源。

### 8.3 可访问性与体验验收

- `prefers-reduced-motion: reduce` 下重动效（转场、视差、自动巡游）被关闭，内容可达。
- 动画不遮挡关键信息；文字有 DOM 可读副本，不把信息只做进 3D 场景。
- 输入有键盘 / 触摸替代；焦点状态可见。

### 8.4 交付检查清单

- [ ] 依赖版本、许可证登记齐全（GSAP Standard No Charge、three MIT、Draco/Basis Apache-2.0）
- [ ] 基线全局脚本路径正确：CDN 加载 three 0.160.1 / GSAP 3.13.0，addon 按全局变量或单独脚本引入；不残留 import map / npm 写法
- [ ] 渲染器初始化 → resize → 主循环 → 卸载释放链路完整
- [ ] 性能预算在真机达标并留证
- [ ] WebGPU / WebGL2 / 静态降级三级路径均验证
- [ ] reduced-motion 路径与触摸输入回退验证

---

## 9. 来源 URL

### 9.1 GSAP 官方

- GSAP 标准许可（Standard "No Charge"，生效 2025-04-30，修订 2025-05-30）：https://gsap.com/community/standard-license/
- GSAP 3.13 发布说明（100% 免费、私有仓库迁移截止 2025-06-01）：https://gsap.com/blog/3-13/
- Webflow 宣布 GSAP 100% 免费：https://webflow.com/blog/gsap-becomes-free
- Webflow 更新页：https://webflow.com/updates/gsap-becomes-free
- GSAP 核心文档：https://gsap.com/docs/v3/GSAP/
- ScrollTrigger 文档：https://gsap.com/docs/v3/Plugins/ScrollTrigger/
- Flip 文档：https://gsap.com/docs/v3/Plugins/Flip/
- GSAP 官方 AI 技能仓库（8 个 SKILL.md + llms.txt 索引）：https://github.com/greensock/gsap-skills
  - 技能目录：`skills/gsap-core`、`gsap-timeline`、`gsap-scrolltrigger`、`gsap-plugins`、`gsap-utils`、`gsap-react`、`gsap-performance`、`gsap-frameworks`

### 9.2 three.js 官方文档与源码

- three.js 文档站：https://threejs.org/docs/
- WebGPURenderer（自动 WebGPU→WebGL2 回退、`forceWebGL`、选项表）：https://threejs.org/docs/pages/WebGPURenderer.html.md
- WebGLRenderer（WebGL2；WebGL1 自 r163 不支持）：https://threejs.org/docs/pages/WebGLRenderer.html.md
- GLTFLoader（支持的 glTF 2.0 扩展列表）：https://threejs.org/docs/pages/GLTFLoader.html.md
- three.js 示例目录：https://threejs.org/examples/
- three.js 源码（r187，npm 包 `three@0.187.0`）：https://cdn.jsdelivr.net/npm/three@0.187.0/src/renderers/webgpu/WebGPURenderer.js
- PointerLockControls 源码：https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/controls/PointerLockControls.js
- DRACOLoader 源码：https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/loaders/DRACOLoader.js
- KTX2Loader 源码：https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/loaders/KTX2Loader.js

### 9.3 WebGPU / WebGL / 浏览器兼容

- MDN WebGPU API（Limited availability 标注 + 兼容矩阵）：https://developer.mozilla.org/en-US/docs/Web/API/WebGPU_API
- MDN GPUSupportedFeatures：https://developer.mozilla.org/en-US/docs/Web/API/GPUSupportedFeatures
- MDN Pointer Lock API（兼容矩阵；iOS/iPadOS 不支持）：https://developer.mozilla.org/en-US/docs/Web/API/Pointer_Lock_API
- WebKit 缺陷跟踪：Pointer Lock 未支持 iPadOS/iOS/visionOS：https://bugs.webkit.org/show_bug.cgi?id=272168
- WebGPU 规范（WGSL / 接口）：https://www.w3.org/TR/webgpu/
- WebGPU Compatibility Mode（`featureLevel: "compatibility"`）：https://developer.mozilla.org/en-US/docs/Web/API/WebGPU_API#webgpu_compatibility_mode

### 9.4 规范 / 格式 / 压缩

- Khronos glTF 2.0 规范仓库：https://github.com/KhronosGroup/glTF/tree/main/specification/2.0
- glTF 官方概览：https://www.khronos.org/gltf/
- Google Draco（Apache-2.0）：https://github.com/google/draco
- Basis Universal / KTX2（Apache-2.0）：https://github.com/BinomialLLC/basis_universal
- KTX 规范：https://github.khronos.org/KTX-Specification/

### 9.5 动效性能与可访问性参考

- web.dev 高性能 CSS 动画（transform/opacity、compositor、will-change）：https://web.developers.google.cn/articles/animations-guide
- MDN `prefers-reduced-motion`：https://developer.mozilla.org/en-US/Web/CSS/@media/prefers-reduced-motion
- MDN 用 three.js 构建基础 3D 示例：https://developer.mozilla.org/en-US/docs/Games/Techniques/3D_on_the_web/Building_up_a_basic_demo_with_Three.js

### 9.6 第三方参考（非官方，结论需复核）

- CloudAI-X/threejs-skills（r186 目标，fundamentals / performance 等技能）：https://github.com/CloudAI-X/threejs-skills
- WebGPU 2026 支持现状综述（第三方，用于交叉核对 MDN 矩阵）：https://explorxr.com/posts/webgpu-vs-webgl/

### 9.7 项目内部契约

- 模块接口契约（基线版本、素材约束、控制器接口、测试锚点）：`research/module-contract.md`（本仓库内部文件，无外链）

---

### 附：本报告未决 / 需后续核实项

- Firefox for Android 持续不支持 WebGPU；Linux 下 Firefox / 老旧 GPU 覆盖不均，发布前需按目标市场复测。
- Android Chromium 移动端 Pointer Lock 的实际可用性：MDN 标注与第三方实测资料存在分歧，以目标机型真机验证为准。
- GSAP 4.0 仍处 beta（npm `beta` 通道，`4.0.0-beta.5`）；本项目契约基线锁定 **3.13.0**，上游 latest 为 3.15.1；4.0 许可条款以届时官方发布为准。
