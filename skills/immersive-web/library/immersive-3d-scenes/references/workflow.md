# 3D 场景工程细节

## 灰盒与相机
- 用人眼高度和米制尺度设定场景；确定出生点、可行走区、边界和重置位置。
- 先验证构图和交互，再增加材质；低画质仍保留主体、光源方向和空间层次。
- 第一人称桌面可 Pointer Lock，触屏必须拖拽/虚拟方向键；iOS 不依赖 Pointer Lock。

## 版本边界
实验基线 three 0.160.1 使用 `THREE.Clock` 与全局 `THREE`。r187 的 `Timer`、`await renderer.init()`、`forceWebGL` 不可直接照搬。WebGPU 在 0.160.1 位于 addon，当前实验默认 WebGLRenderer。

## 外部模型（通用项目）
- 优先 GLB/glTF，核验模型、贴图、动画和字体许可；本地托管，不热链。
- 核对单位、Y-up、原点、材质色彩空间、Draco/KTX2 解码器路径；提供加载和失败状态。
- 静态合批/实例化、LOD、压缩纹理按实测采用，不为了“高级”增加管线。

## 渲染预算与降级
- DPR 移动端先封顶 1–1.5；阴影只给关键光，透明粒子控制层数与屏幕覆盖。
- 低画质真实减少粒子数量、阴影尺寸/更新和后期；记录前后 draw calls 与帧时间。
- WebGL 不可用时显示静态原创海报/2D 场景和操作说明，不能白屏。

## 释放
停止循环；遍历几何、材质、纹理 dispose；renderer.dispose；移除 resize/pointer/keyboard 监听。路由离开后检查 `getMetrics().running === false`。
