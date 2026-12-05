# 星空第五课《不可能的房间》

开发分支 `experiment/impossible-room` 从第四课远端基线 `6aaa5c9` 派生，包含前三课的开发历史和第四课完成版。第五课使用课程库里的《Codex Bootcamp 201》，课程 ID 为 `old-11`。

## 入口与操作

- 第四课的石板阅读末尾可选择「进入第五课」。也可在星空航线选中 Codex Bootcamp 201，或用 `?theme=space&world=room` 打开。
- 桌面可用 WASD 或方向键移动，拖动或锁定鼠标观察，按 E 或点击交互。Esc 释放视角。手机用左侧摇杆、右侧屏幕拖动和交互按钮。准星附近的提示随钥匙、锁孔或出口的位置变化。
- 用钥匙打开小门后，靠近并选择「握住轮盘」。鼠标向右拖动，或触屏向右滑动。松手后可重新握住继续，右方向键也可逐步转动。转至 90° 时自动锁定，并恢复第一人称移动与观察。
- 右上角设置收起了锁定视角、重置、跳过、静音和返回航线。跳过可直接阅读，解谜通关与学习完成分别保存。通关后可直接回到课程，也可重新探索。
- 浏览器偏好减少动态效果时，尘幕、起身与空间旋转采用缩短的演出。三维设备或上下文不可用时仍可打开课程。

## 实现

- [转场](/workspace/ai-learning/space-worlds/room-handoff.js) 将原石板正面投影到绕底边倾倒的平面上，先掉碎屑，后加速扑向镜头。撞击后的镜头姿态独立计算，手绘墙面、地面和石板产生视差，两次声音分别对应石板撞击和镜头落地。预绘好的三维房间在同一片尘幕下接管，镜头贴地停留后撑身、起立。
- [解谜](/workspace/ai-learning/space-worlds/room-logic.js) 记录拾取时钥匙长度与相机射线深度的比值。悬持阶段保留这个比值，落点实际长度等于该比值乘新的射线深度。墙、地面和家具在同一个房间坐标系里计算，钥匙可以重新拾取。锁孔同时检验射线、距离和实际尺寸。
- [房间场景](/workspace/ai-learning/space-worlds/room-scene.js) 使用抹灰、石材、亚麻和局部烘焙的窗光与接触阴影，金属钥匙有独立的反射和尺寸预览。开锁打开小门，舵轮和房间几何共用同一个转角。拖动决定角度及机械轰鸣，家具随倾角滑落。轮盘锁定后镜头落向原右墙，玩家可沿这面新地面行走。
- [星空出口](/workspace/ai-learning/space-worlds/room-celestial.js) 的三维星层和远处天体随视角产生不同的视差。镜头穿过门框持续接近星图载体。课程正文按三维载体四角投影，接近时可见，镜头稳定后在相同位置解锁真实滚动和学习操作。跳过和三维不可用时提供阅读入口。
- [声音](/workspace/ai-learning/space-worlds/room-audio.js) 使用 Web Audio 合成，按碰撞、脚步、钥匙和门的动作点触发。共用星空主题静音设置。切到后台时暂停演出和声音，退出房间时释放绘图与音频资源。
- 房间脚本和美术按需加载，复用现有本地 Three.js。固定的建筑、门上装饰及桌面道具按材质合批并保留索引，覆盖在饰面之后的区域留出真实空缺。桌面硬件渲染保留软阴影，只在投影发生足够变化时更新。手机优先使用烘焙和接触阴影。软件 WebGL 保留材质，用顶点计算漫反射并缩减光照着色开销。画布采用双端像素预算，用单次边缘抗锯齿处理窗框和物体轮廓，穿出门框后沿用星空原有的柔边。静止视角保留已经绘制的画面，离开房间时释放网格、贴图和 WebGL 上下文。离线单文件也包含这些素材。

## 素材

家具、建筑贴图及室内光照使用 Poly Haven 的 CC0 资源。小门里的木舵轮来自 Grab3D 的 CC0 模型，保留独立的转轴和木纹。门后轴座、房间结构、钥匙、出口、星图载体和实时声音为本课原创实现。[素材清单](../room-assets/ASSETS.md)

房间参考《Superliminal》的明亮建筑空间、室内外尺度反差和窗光构图。宇宙场景参考 NASA 的侧光和行星环结构。[《Superliminal》官方商店页](https://store.steampowered.com/app/1049410/Superliminal/) · [NASA Rings Around a Crescent](https://science.nasa.gov/photojournal/rings-around-a-crescent/) · [NASA The Day the Earth Smiled](https://science.nasa.gov/resource/the-day-the-earth-smiled/)

## 验收与恢复

浏览器验收走真实键盘、鼠标和触控输入。测试只预置已完成第四课的石板入口。第五课的移动、拾放、开锁、两次拖动轮盘和开门均由输入事件完成。轮盘松手时验证房间停在同一角度，再验证 90° 锁定、沿原右墙移动和课程进度保存。

```sh
CHROMIUM_PATH=/usr/bin/chromium ROOM_REVIEW_DIR=/tmp/room-review node tests/space-room.cjs
```

最终性能优化前的恢复点为 `f245a6d`。新增舵轮前的恢复点为 `6b644ab`，第五课第一版为 `13be820`，第四课基线为 `6aaa5c9`。第五课的学习完成状态共用 `ai_learning_tracker_v2`，通关记录单独保存在 `ai_learning_space_room_v1`。
